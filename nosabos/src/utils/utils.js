import { applyUserGradedOutcome } from "./performanceEloModel";
import { nextGoalPreparationXp, getGoalPreparationXp } from "./lessonProgress";
import { practiceXpAttribution } from "./learningIntelligenceModel";
import { currentGoalFocus, recordGradedOutcome } from "./learningIntelligence";
import { currentRepairFocus } from "../hooks/useRepairFocusStore";
import useRepairLessonStore from "../hooks/useRepairLessonStore";
// src/utils/xp.js
import { doc, runTransaction, serverTimestamp } from "firebase/firestore";
import { database } from "../firebaseResources/firebaseResources";
import useUserStore from "../hooks/useUserStore";
import {
  DAILY_GOAL_PET_HEALTH_GAIN,
  applyDailyGoalPetDelta,
  buildDailyGoalResetFields,
  getConfiguredDailyGoalXp,
  getDailyGoalPetHealth,
  getEffectiveDailyGoalXp,
  hasDailyGoalResetExpired,
} from "./dailyGoalPet";
import { PLATE_XP_SOURCE_FIELDS } from "./dailyPlate";
import {
  buildDailyXpRecent,
  getLocalCalendarDayKey,
  getNextGoalSummary,
  monthKeyFromDayKey,
  pruneDayEntries,
} from "./userDataSchema";

function getStoredLocalNpub() {
  if (typeof window === "undefined") return "";
  try {
    return (window.localStorage.getItem("local_npub") || "").trim();
  } catch {
    return "";
  }
}

function getUserNpub(user = {}) {
  return (
    user?.id ||
    user?.local_npub ||
    getStoredLocalNpub() ||
    ""
  ).trim();
}

function syncAwardedXpToLocalStore({
  npub,
  totals,
  delta,
  targetLang,
  dailyXp,
  dailyGoalXp,
  todayKey,
  petHealth,
  activityField,
  activityCount,
  skillTreeLessonId,
  lessonEarnedXp,
}) {
  try {
    const store = useUserStore.getState?.();
    if (!store?.patchUser) return;

    const currentUser = store.user || {};
    const currentNpub = getUserNpub(currentUser);
    if (npub && (currentNpub || totals) && npub !== currentNpub) return;

    const patch = {};
    const nextDailyXp = Number(dailyXp);
    const nextDailyGoalXp = Number(dailyGoalXp);
    const nextPetHealth = Number(petHealth);
    const currentXp = Number(currentUser?.xp || 0);
    const currentTodayXp = Number(
      currentUser?.dailyXpRecent?.[todayKey] ??
        currentUser?.dailyXpHistory?.[todayKey],
    );
    const langKey =
      typeof targetLang === "string" && targetLang.trim()
        ? targetLang.trim().toLowerCase()
        : "";
    const syncedDailyXp =
      todayKey && Number.isFinite(currentTodayXp)
        ? Math.max(currentTodayXp, nextDailyXp)
        : nextDailyXp;

    if (Number.isFinite(currentXp)) patch.xp = totals ? Math.max(currentXp, totals.xp) : currentXp + delta;
    if (langKey) {
      const currentProgress = currentUser.progress || {};
      const currentProgressTotal = Number(currentProgress.totalXp || 0);
      const currentLanguageXp = Number(
        currentProgress.languageXp?.[langKey] || 0,
      );
      patch.progress = {
        ...currentProgress,
        totalXp: totals
          ? Math.max(currentProgressTotal || 0, totals.progressXp)
          : (currentProgressTotal || 0) + delta,
        languageXp: {
          ...(currentProgress.languageXp || {}),
          [langKey]: totals
            ? Math.max(currentLanguageXp || 0, totals.languageXp)
            : (currentLanguageXp || 0) + delta,
        },
      };
      if (
        skillTreeLessonId &&
        lessonEarnedXp != null && Number.isFinite(Number(lessonEarnedXp))
      ) {
        const currentLanguageLessons = currentProgress.languageLessons || {};
        const currentLessonMap = currentLanguageLessons[langKey] || {};
        patch.progress.languageLessons = {
          ...currentLanguageLessons,
          [langKey]: {
            ...currentLessonMap,
            [skillTreeLessonId]: {
              ...(currentLessonMap[skillTreeLessonId] || {}),
              targetLang: langKey,
              lessonId: skillTreeLessonId,
              earnedXp: totals
                ? Math.max(0, Number(lessonEarnedXp), Number(currentLessonMap[skillTreeLessonId]?.earnedXp) || 0)
                : Math.max(0, Number(lessonEarnedXp)),
            },
          },
        };
      }
      if (activityField && Number.isFinite(activityCount) && todayKey) {
        const currentLangActivity = pruneDayEntries(
          currentProgress?.[activityField]?.[langKey] || {},
          todayKey,
        );
        const currentCount = Number(currentLangActivity?.[todayKey]) || 0;
        patch.progress[activityField] = {
          ...(currentProgress?.[activityField] || {}),
          [langKey]: {
            ...currentLangActivity,
            [todayKey]: Math.max(currentCount, activityCount),
          },
        };
      }
    }
    if (Number.isFinite(syncedDailyXp)) patch.dailyXp = syncedDailyXp;
    if (Number.isFinite(nextDailyGoalXp)) patch.dailyGoalXp = nextDailyGoalXp;
    if (Number.isFinite(nextPetHealth)) patch.dailyGoalPetHealth = nextPetHealth;
    if (todayKey && Number.isFinite(syncedDailyXp)) {
      patch.dailyXpRecent = buildDailyXpRecent(
        {
          ...(currentUser.dailyXpRecent || currentUser.dailyXpHistory || {}),
          [todayKey]: syncedDailyXp,
        },
        todayKey,
      );
    }

    if (Object.keys(patch).length) store.patchUser(patch);
  } catch (error) {
    console.warn("Failed to sync awarded XP to local user store:", error);
  }
}

export async function awardXp(
  npub,
  amount,
  targetLang = "es",
  sourceOrOptions = "",
) {
  if (!npub || !amount) return null;
  const options =
    sourceOrOptions && typeof sourceOrOptions === "object"
      ? sourceOrOptions
      : { source: sourceOrOptions };
  const goalPractice = currentGoalFocus();
  const repairPractice = currentRepairFocus();
  const { source, skillTreeLessonId } = practiceXpAttribution(options, goalPractice, repairPractice);
  const idempotencyKey = typeof options.idempotencyKey === "string"
    ? options.idempotencyKey.trim().slice(0, 180)
    : "";
  // Another save that must land together with this XP, or not at all:
  // { read(tx), write(tx, readResult), progressFields, onSaved() }.
  const { alongside } = options;
  const ref = doc(database, "users", npub);
  const delta = Math.max(1, Math.round(amount));
  const now = new Date();
  const todayKey = getLocalCalendarDayKey(now);
  // Tagged sources ("lesson"/"speak") also count one action toward the
  // matching daily-plate course; untagged awards only move XP.
  const activityField = PLATE_XP_SOURCE_FIELDS[source] || null;
  const monthKey = monthKeyFromDayKey(todayKey);
  const monthRef = doc(database, "users", npub, "xpHistory", monthKey);
  let shouldCelebrateGoal = false;
  let celebrationPetHealth = null;
  let awardedDailyXp = null;
  let awardedDailyGoalXp = null;
  let awardedTodayKey = "";
  let awardedPetHealth = null;
  let awardedLangKey = "";
  let awardedLanguageXp = null;
  let awardedActivityCount = null;
  let awardedLessonXp = null;
  let goalPreparationXp = null;
  // A lesson receipt survives other awards and shares the transaction with XP and Elo.
  const attemptId = options.lessonAttemptId;
  const attemptRef = attemptId ? doc(database, "users", npub, "lessonAwardReceipts", attemptId) : null;
  let scoreFields;
  let lessonTotals;
  let previousLessonCredit;
  let duplicateAward = false;

  await runTransaction(database, async (tx) => {
    // Firestore re-runs this callback on contention: start every attempt from
    // a clean slate so a discarded attempt's results (e.g. a goal celebration
    // or Score fields) never leak into the committed outcome.
    shouldCelebrateGoal = false;
    celebrationPetHealth = null;
    awardedDailyXp = null;
    awardedDailyGoalXp = null;
    awardedTodayKey = "";
    awardedPetHealth = null;
    awardedLangKey = "";
    awardedLanguageXp = null;
    awardedActivityCount = null;
    awardedLessonXp = null;
    goalPreparationXp = null;
    scoreFields = undefined;
    lessonTotals = undefined;
    previousLessonCredit = undefined;
    const [snap, monthSnap, attemptSnap, alongsideRead] = await Promise.all([
      tx.get(ref), tx.get(monthRef), attemptRef && tx.get(attemptRef),
      alongside?.read(tx),
    ]);
    const data = snap.exists() ? snap.data() : {};
    duplicateAward = Boolean(attemptSnap?.exists() || (idempotencyKey && data?.xpAwardReceipts?.[idempotencyKey]));
    if (duplicateAward && !attemptRef) return;
    const monthData = monthSnap.exists() ? monthSnap.data() : {};
    const langKey =
      (typeof targetLang === "string" && targetLang.trim().toLowerCase()) ||
      (typeof data?.progress?.targetLang === "string" &&
        data.progress.targetLang.trim().toLowerCase()) ||
      "es";
    awardedLangKey = langKey;
    const lessonProgressRef = skillTreeLessonId
      ? doc(
          database,
          "users",
          npub,
          "languageLessons",
          `${langKey}_${skillTreeLessonId}`,
        )
      : null;
    const lessonProgressSnap = lessonProgressRef
      ? await tx.get(lessonProgressRef)
      : null;
    const lessonProgressData = lessonProgressSnap?.exists()
      ? lessonProgressSnap.data()
      : null;
    const existingProgress = data?.progress || {};
    const existingLangXp = existingProgress?.languageXp?.[langKey] || 0;
    if (attemptRef) {
      const increment = duplicateAward ? 0 : delta;
      lessonTotals = {
        xp: (data.xp || 0) + increment,
        progressXp: (existingProgress.totalXp || 0) + increment,
        languageXp: existingLangXp + increment,
      };
    }
    if (duplicateAward) {
      // A lost acknowledgement can leave the screen's balance behind the wallet.
      previousLessonCredit = attemptSnap.data().amount;
      awardedDailyXp = data.dailyXpRecent?.[todayKey];
      awardedDailyGoalXp = getEffectiveDailyGoalXp(data);
      awardedTodayKey = todayKey;
      awardedPetHealth = getDailyGoalPetHealth(data);
      awardedActivityCount = existingProgress[activityField]?.[langKey]?.[todayKey];
      awardedLessonXp = lessonProgressData?.earnedXp;
      const bucket = data.learningIntelligence?.[langKey];
      if (bucket?.elo) {
        scoreFields = { elo: bucket.elo, performanceSummary: bucket.performanceSummary, version: bucket.version };
      }
      if (goalPractice && bucket?.dailyGoal?.blueprint?.goalId === goalPractice.blueprint.goalId &&
          bucket.dailyGoal.blueprint.dayKey === goalPractice.blueprint.dayKey) {
        goalPreparationXp = getGoalPreparationXp(bucket, goalPractice.blueprint);
      }
      return;
    }
    awardedLanguageXp = existingLangXp + delta;

    // Daily window check/reset
    const needsReset = hasDailyGoalResetExpired(data.dailyResetAt, now);

    const base = {};
    if (needsReset) {
      Object.assign(base, buildDailyGoalResetFields(data, now));
    }

    const currentDailyXp = Number(base.dailyXp ?? data.dailyXp ?? 0) || 0;
    const currentPetHealth = getDailyGoalPetHealth({ ...data, ...base });
    const currentHasCelebrated = Boolean(
      base.dailyHasCelebrated ?? data.dailyHasCelebrated
    );

    const nextDaily = currentDailyXp + delta;
    const nextTotal = (data.xp || 0) + delta;
    const nextProgress = {
      ...existingProgress,
      totalXp: (existingProgress?.totalXp || 0) + delta,
      languageXp: {
        ...(existingProgress?.languageXp || {}),
        [langKey]: existingLangXp + delta,
      },
    };

    let nextActivityMap = null;
    if (activityField) {
      const langActivity = pruneDayEntries(
        existingProgress?.[activityField]?.[langKey] || {},
        todayKey,
      );
      const nextActivityCount = (Number(langActivity?.[todayKey]) || 0) + 1;
      nextActivityMap = { ...langActivity, [todayKey]: nextActivityCount };
      nextProgress[activityField] = {
        ...(existingProgress?.[activityField] || {}),
        [langKey]: nextActivityMap,
      };
      awardedActivityCount = nextActivityCount;
    }

    // Celebrate once per day upon reaching goal
    const configuredGoal = getConfiguredDailyGoalXp(data);
    const goal = getEffectiveDailyGoalXp(data);
    const reached = goal > 0 && nextDaily >= goal && !currentHasCelebrated;
    const nextPetHealth = reached
      ? applyDailyGoalPetDelta(currentPetHealth, DAILY_GOAL_PET_HEALTH_GAIN)
      : currentPetHealth;
    awardedPetHealth = nextPetHealth;
    if (reached) {
      shouldCelebrateGoal = true;
      celebrationPetHealth = nextPetHealth;
    }

    awardedDailyXp = nextDaily;
    awardedDailyGoalXp = goal;
    awardedTodayKey = todayKey;
    const existingDailyXpRecent =
      data?.dailyXpRecent && typeof data.dailyXpRecent === "object"
        ? data.dailyXpRecent
        : data?.dailyXpHistory && typeof data.dailyXpHistory === "object"
          ? data.dailyXpHistory
          : {};
    const nextDailyXpRecent = buildDailyXpRecent(
      { ...existingDailyXpRecent, [todayKey]: nextDaily },
      todayKey,
    );
    const existingGoalDays = Array.isArray(monthData?.goalDays)
      ? monthData.goalDays
      : [];
    const nextGoalDays = reached
      ? Array.from(new Set([...existingGoalDays, todayKey])).sort()
      : existingGoalDays;
    const goalSummary = reached ? getNextGoalSummary(data, todayKey) : null;

    tx.set(
      monthRef,
      {
        monthKey,
        days: { ...(monthData?.days || {}), [todayKey]: nextDaily },
        goalDays: nextGoalDays,
        updatedAt: now.toISOString(),
      },
      { merge: true },
    );

    const nextXpAwardReceipts = idempotencyKey
      ? {
          ...Object.fromEntries(
            Object.entries(data?.xpAwardReceipts || {})
              .sort((left, right) => String(left[1]).localeCompare(String(right[1])))
              .slice(-99),
          ),
          [idempotencyKey]: now.toISOString(),
        }
      : null;

    const rootFields = {
      ...base,
      ...(configuredGoal <= 0 && goal > 0 ? { dailyGoalXp: goal } : {}),
      xp: nextTotal,
      dailyXp: nextDaily,
      updatedAt: now.toISOString(),
      dailyGoalPetHealth: nextPetHealth,
      ...(reached ? {
        dailyGoalPetReachedDates: [...new Set([...(Array.isArray(data.dailyGoalPetReachedDates) ? data.dailyGoalPetReachedDates : []), todayKey])].sort().slice(-400),
        dailyGoalPetStartedFull: (base.dailyGoalPetStartedFull ?? data.dailyGoalPetStartedFull) === true && currentPetHealth === 100 && nextPetHealth === 100,
      } : {}),
      dailyXpRecent: nextDailyXpRecent,
      ...(nextXpAwardReceipts ? { xpAwardReceipts: nextXpAwardReceipts } : {}),
      ...(reached
        ? {
            dailyHasCelebrated: true,
            lastDailyGoalHitAt: serverTimestamp(),
            ...goalSummary,
            dailyGoalPetLastOutcome: "achieved",
            dailyGoalPetLastDelta: DAILY_GOAL_PET_HEALTH_GAIN,
            dailyGoalPetLastUpdatedAt: now.toISOString(),
          }
        : {}),
    };

    goalPreparationXp = nextGoalPreparationXp({
      bucket: data.learningIntelligence?.[langKey], focus: goalPractice,
      npub, targetLang: langKey, dayKey: todayKey,
      lessonId: options.skillTreeLessonId, amount: delta,
    });

    if (attemptRef) {
      tx.set(attemptRef, { amount: delta, targetLang: langKey, awardedAt: now.toISOString() });
      if (options.gradedOutcome) {
        const { elo, performanceSummary, version } = applyUserGradedOutcome(
          data.learningIntelligence?.[langKey] || {}, data, langKey,
          { ...options.gradedOutcome, id: attemptId, success: true },
        );
        scoreFields = { elo, performanceSummary, version };
      }
    }

    if (snap.exists()) {
      const hasProgressObject =
        data?.progress &&
        typeof data.progress === "object" &&
        !Array.isArray(data.progress);
      // Use one tx.update (not set(..., { merge: true })) so pruned maps
      // (dailyXpRecent, xpAwardReceipts, and daily activity windows) replace
      // their map field in Firestore instead of deep-merging old keys forever.
      tx.update(ref, {
        ...rootFields,
        ...(scoreFields && {
          [`learningIntelligence.${langKey}.elo`]: scoreFields.elo,
          [`learningIntelligence.${langKey}.performanceSummary`]: scoreFields.performanceSummary,
          [`learningIntelligence.${langKey}.version`]: scoreFields.version,
        }),
        ...(hasProgressObject
          ? {
              "progress.totalXp": nextProgress.totalXp,
              [`progress.languageXp.${langKey}`]: existingLangXp + delta,
              ...(activityField
                ? { [`progress.${activityField}.${langKey}`]: nextActivityMap }
                : {}),
              ...Object.fromEntries(
                Object.entries(alongside?.progressFields || {}).map(
                  ([field, value]) => [`progress.${field}`, value],
                ),
              ),
            }
          : { progress: { ...nextProgress, ...alongside?.progressFields } }),
        ...(goalPreparationXp !== null
          ? {
              [`learningIntelligence.${langKey}.dailyGoal.preparationXp`]:
                goalPreparationXp,
            }
          : {}),
      });
    } else {
      tx.set(
        ref,
        {
          local_npub: npub,
          ...rootFields,
          progress: { ...nextProgress, ...alongside?.progressFields },
          ...(scoreFields && { learningIntelligence: { [langKey]: scoreFields } }),
        },
        { merge: true },
      );
    }

    // Skill Tree activity credits the active lesson document in the same
    // transaction as the shared XP wallet. Tutor, flashcards, conversations,
    // and other unscoped awards never touch this counter.
    if (
      lessonProgressRef &&
      lessonProgressData?.status === "in_progress"
    ) {
      const existingLessonXp = Number(lessonProgressData.earnedXp);
      awardedLessonXp =
        (Number.isFinite(existingLessonXp) ? Math.max(0, existingLessonXp) : 0) +
        delta;
      tx.set(
        lessonProgressRef,
        {
          targetLang: langKey,
          lessonId: skillTreeLessonId,
          earnedXp: awardedLessonXp,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    }
    alongside?.write(tx, alongsideRead);
  });

  // Before the XP reaches the screen, so whatever it triggers sees both.
  alongside?.onSaved?.();

  if (duplicateAward && !attemptRef) {
    return { amount: 0, npub, source, targetLang, duplicate: true };
  }

  syncAwardedXpToLocalStore({
    npub,
    totals: lessonTotals,
    delta: duplicateAward ? 0 : delta,
    targetLang: awardedLangKey,
    dailyXp: awardedDailyXp,
    dailyGoalXp: awardedDailyGoalXp,
    todayKey: awardedTodayKey,
    petHealth: awardedPetHealth,
    activityField,
    activityCount: awardedActivityCount,
    skillTreeLessonId,
    lessonEarnedXp: awardedLessonXp,
  });

  if (goalPreparationXp !== null) {
    const store = useUserStore.getState();
    const bucket = store.user?.learningIntelligence?.[awardedLangKey];
    // A response may arrive after a goal/account switch or a newer award.
    if (getUserNpub(store.user) === npub && bucket?.activeGoal?.id === goalPractice.blueprint.goalId &&
        bucket.dailyGoal?.blueprint?.dayKey === goalPractice.blueprint.dayKey) {
      store.patchUser({ learningIntelligence: {
        ...store.user.learningIntelligence,
        [awardedLangKey]: { ...bucket, dailyGoal: { ...bucket.dailyGoal,
          preparationXp: Math.max(getGoalPreparationXp(bucket, goalPractice.blueprint), goalPreparationXp),
        } },
      } });
    }
  }

  if (scoreFields) {
    const store = useUserStore.getState();
    const intelligence = store.user?.learningIntelligence;
    const bucket = intelligence?.[awardedLangKey];
    if (getUserNpub(store.user) === npub &&
        (bucket?.elo?.totalGraded || 0) <= scoreFields.elo.totalGraded) {
      store.patchUser({ learningIntelligence: {
        ...intelligence, [awardedLangKey]: { ...bucket, ...scoreFields },
      } });
    }
  }

  // Saved but never confirmed is still a right answer, so duplicates count here
  // too; the attempt id keeps one answer from counting twice.
  useRepairLessonStore.getState().addXp({
    lessonId: options.skillTreeLessonId,
    amount: duplicateAward ? previousLessonCredit : delta,
    attemptId,
  });

  if (duplicateAward) {
    return { amount: 0, npub, source, targetLang, duplicate: true, previousLessonCredit };
  }

  // Only callers with an actual graded answer opt in. Quest bonuses, lesson
  // completion rewards, and other XP awards are not performance evidence.
  if (options.gradedOutcome && !attemptRef) {
    try {
      await recordGradedOutcome({
        npub,
        id: options.gradedOutcome.id,
        targetLang: awardedLangKey,
        success: true,
        questionLevel: options.gradedOutcome.questionLevel,
        worth: options.gradedOutcome.worth,
        support: options.gradedOutcome.support || "independent",
        mode: options.gradedOutcome.mode || source || "practice",
        concept: options.gradedOutcome.concept || "",
      });
    } catch (error) {
      console.warn("Score save failed after graded XP:", error);
    }
  }

  const result = {
    amount: delta,
    npub,
    source,
    skillTreeLessonId,
    lessonEarnedXp: awardedLessonXp,
    targetLang: awardedLangKey,
    languageXp: awardedLanguageXp,
    dailyXp: awardedDailyXp,
    dailyGoalXp: awardedDailyGoalXp,
    todayKey: awardedTodayKey,
    shouldCelebrateGoal,
    petHealth: celebrationPetHealth ?? awardedPetHealth,
    petDelta: shouldCelebrateGoal ? DAILY_GOAL_PET_HEALTH_GAIN : 0,
  };

  // Optional UI pings
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("xp:awarded", {
        detail: {
          amount: result.amount,
          npub: result.npub,
          source: result.source,
          skillTreeLessonId: result.skillTreeLessonId,
          lessonEarnedXp: result.lessonEarnedXp,
          targetLang: result.targetLang,
          languageXp: result.languageXp,
          dailyXp: result.dailyXp,
          dailyGoalXp: result.dailyGoalXp,
          todayKey: result.todayKey,
        },
      })
    );
    if (shouldCelebrateGoal) {
      window.dispatchEvent(
        new CustomEvent("daily:goalAchieved", {
          detail: {
            petHealth: celebrationPetHealth,
            petDelta: DAILY_GOAL_PET_HEALTH_GAIN,
          },
        })
      );
    }
  }

  return result;
}
