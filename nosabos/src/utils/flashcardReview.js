import {
  DEFAULT_SUPPORT_LANGUAGE,
  getLanguageLocale,
  normalizeSupportLanguage,
} from "../constants/languages";
import { getLocalCalendarDayKey } from "./userDataSchema.js";

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export const FLASHCARD_DAILY_TARGET = 12;

export const FLASHCARD_REVIEW_STATES = {
  NEW: "new",
  DUE: "due",
  LEARNING: "learning",
  SCHEDULED: "scheduled",
};

export const FLASHCARD_SCHEDULER_STATES = {
  NEW: "new",
  LEARNING: "learning",
  REVIEW: "review",
  RELEARNING: "relearning",
};

export const FLASHCARD_ANKI_PRESET = {
  learningStepsMinutes: [1, 10],
  relearningStepsMinutes: [10],
  graduatingIntervalDays: 1,
  easyIntervalDays: 4,
  startingEase: 2.5,
  hardIntervalMultiplier: 1.2,
  easyBonus: 1.3,
  againEasePenalty: 0.2,
  hardEasePenalty: 0.15,
  easyEaseBonus: 0.15,
  lapseIntervalMultiplier: 0.25,
  minimumIntervalDays: 1,
};

// FSRS-4.5 default parameters (standard open-source weights trained on large
// Anki review logs) with a 90% target retention rate.
export const FSRS_DEFAULTS = {
  requestRetention: 0.9,
  maximumIntervalDays: 3650,
  // w[0..3]: initial stability for again, hard, good, easy (days)
  // w[4..7]: initial difficulty, difficulty slope, difficulty delta, mean reversion
  // w[8..10]: recall stability gain factors
  // w[11..14]: post-lapse stability factors
  // w[15..16]: hard penalty, easy bonus on recall
  w: [
    0.4, 1.2, 3.17, 5.8,
    4.93, 0.94, 0.86, 0.01,
    1.49, 0.14, 0.94,
    2.18, 0.05, 0.34, 1.26,
    0.29, 2.61,
  ],
};

const FSRS_RATING_GRADE = {
  again: 1,
  hard: 2,
  good: 3,
  easy: 4,
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function hashFuzzSeed(seed) {
  const str = String(seed || "");
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

/**
 * Apply mild ±7% interval fuzz on mature intervals (>= 4 days) so cards
 * learned in the same session don't pile up on the exact same future day.
 */
export function applyIntervalFuzz(intervalDays, { seed = null } = {}) {
  const base = Math.max(1, Math.round(Number(intervalDays) || 1));
  if (base < 4) return base;
  const maxDelta = Math.max(1, Math.round(base * 0.07));
  const roll = seed != null ? hashFuzzSeed(seed) : Math.random();
  const offset = Math.round((roll * 2 - 1) * maxDelta);
  return Math.max(2, Math.min(FSRS_DEFAULTS.maximumIntervalDays, base + offset));
}

/**
 * FSRS power-law forgetting curve: probability of recall R(t, S) after
 * `elapsedDays` given stability `stabilityDays` (days until R = 90%).
 */
export function computeFsrsRetrievability(elapsedDays, stabilityDays) {
  const s = Math.max(0.1, Number(stabilityDays) || 0.1);
  const t = Math.max(0, Number(elapsedDays) || 0);
  // Factor = 1/9 so R(S, S) = (1 + 1/9)^(-1) = 0.9
  return clamp(Math.pow(1 + t / (9 * s), -1), 0.01, 1);
}

/**
 * Convert FSRS stability S into the next review interval (in days) for the
 * configured target retention (90% → interval ≈ S).
 */
function fsrsIntervalFromStability(
  stabilityDays,
  requestRetention = FSRS_DEFAULTS.requestRetention,
) {
  const s = Math.max(0.1, Number(stabilityDays) || 0.1);
  const r = clamp(requestRetention, 0.7, 0.97);
  const raw = 9 * s * (1 / r - 1);
  return clamp(Math.round(raw), 1, FSRS_DEFAULTS.maximumIntervalDays);
}

function deriveInitialFsrsDifficulty(rating) {
  const w = FSRS_DEFAULTS.w;
  const g = FSRS_RATING_GRADE[rating] || 3;
  return clamp(w[4] - (g - 3) * w[5], 1, 10);
}

function deriveInitialFsrsStability(rating) {
  const w = FSRS_DEFAULTS.w;
  const g = FSRS_RATING_GRADE[rating] || 3;
  return Math.max(0.1, w[g - 1]);
}

function migrateLegacyDifficulty(easeFactor = 2.5, lapseCount = 0) {
  // Map SM-2 easeFactor [1.3..3.5] cleanly onto FSRS difficulty [1..10].
  const ef = clamp(Number(easeFactor) || 2.5, 1.3, 3.5);
  const base = 5.0 + (2.5 - ef) * 3.2 + Math.min(2, Number(lapseCount) || 0) * 0.45;
  return clamp(base, 1, 10);
}

function mirrorEaseFromDifficulty(difficulty) {
  // Keep legacy `easeFactor` field smoothly synced for any UI/analytics readers.
  const d = clamp(Number(difficulty) || 5, 1, 10);
  return clamp(Number((2.5 + (5 - d) * 0.18).toFixed(2)), 1.3, 3.5);
}

function nextFsrsDifficulty(currentDifficulty, rating) {
  const w = FSRS_DEFAULTS.w;
  const g = FSRS_RATING_GRADE[rating] || 3;
  const d0 = deriveInitialFsrsDifficulty("good");
  const nextD = currentDifficulty - w[6] * (g - 3);
  // Mean reversion prevents permanent "ease hell".
  return clamp(w[7] * d0 + (1 - w[7]) * nextD, 1, 10);
}

function nextFsrsRecallStability(difficulty, stability, retrievability, rating) {
  const w = FSRS_DEFAULTS.w;
  const hardPenalty = rating === "hard" ? w[15] : 1;
  const easyBonus = rating === "easy" ? w[16] : 1;
  const gain =
    Math.exp(w[8]) *
    (11 - difficulty) *
    Math.pow(Math.max(0.1, stability), -w[9]) *
    (Math.exp((1 - retrievability) * w[10]) - 1) *
    hardPenalty *
    easyBonus;
  return clamp(stability * (1 + gain), 0.1, FSRS_DEFAULTS.maximumIntervalDays);
}

function nextFsrsForgetStability(difficulty, stability, retrievability) {
  const w = FSRS_DEFAULTS.w;
  const nextS =
    w[11] *
    Math.pow(difficulty, -w[12]) *
    (Math.pow(Math.max(0.1, stability) + 1, w[13]) - 1) *
    Math.exp((1 - retrievability) * w[14]);
  // Post-lapse stability never exceeds pre-lapse stability, and keeps a sane floor.
  return clamp(Math.min(stability * 0.85, nextS), 0.5, FSRS_DEFAULTS.maximumIntervalDays);
}

/**
 * Identify a "leech" card (repeated lapses or very high difficulty) so
 * FlashcardPractice can surface a gentle in-card hint without detouring modes.
 */
export function isLeechFlashcardSnapshot(snapshot = {}) {
  if (!snapshot) return false;
  const lapses = Math.max(0, Number(snapshot.lapseCount) || 0);
  const difficulty = Number(snapshot.fsrsDifficulty);
  if (lapses >= 4) return true;
  if (Number.isFinite(difficulty) && difficulty >= 8.6 && lapses >= 2) {
    return true;
  }
  return false;
}

function coerceDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function roundMinutes(value) {
  return Math.max(1, Math.round(value));
}

function isoAfterMinutes(now, minutes) {
  return new Date(now.getTime() + minutes * MINUTE_MS).toISOString();
}

function isoAfterDays(now, days) {
  return new Date(now.getTime() + days * DAY_MS).toISOString();
}

function normalizeIntervalDays(progress = {}) {
  if (Number.isFinite(Number(progress?.intervalDays))) {
    return Math.max(0, Number(progress.intervalDays));
  }

  if (Number.isFinite(Number(progress?.intervalHours))) {
    return Math.max(0, Number(progress.intervalHours) / 24);
  }

  return 0;
}

function normalizeSchedulerState(progress = {}) {
  if (Object.values(FLASHCARD_SCHEDULER_STATES).includes(progress?.schedulerState)) {
    return progress.schedulerState;
  }

  if (progress?.completed === true) {
    return FLASHCARD_SCHEDULER_STATES.REVIEW;
  }

  if (progress?.nextReviewAt) {
    return FLASHCARD_SCHEDULER_STATES.LEARNING;
  }

  return FLASHCARD_SCHEDULER_STATES.NEW;
}

function deriveMasteryStage(schedulerState, intervalDays) {
  if (schedulerState === FLASHCARD_SCHEDULER_STATES.NEW) return 0;
  if (
    schedulerState === FLASHCARD_SCHEDULER_STATES.LEARNING ||
    schedulerState === FLASHCARD_SCHEDULER_STATES.RELEARNING
  ) {
    return 1;
  }
  if (intervalDays < 1) return 1;
  if (intervalDays < 4) return 2;
  if (intervalDays < 10) return 3;
  if (intervalDays < 30) return 4;
  if (intervalDays < 90) return 5;
  return 6;
}

function buildLearningDelayMinutes({
  schedulerState,
  stepIndex,
  rating,
  steps,
}) {
  const safeSteps = Array.isArray(steps) && steps.length > 0 ? steps : [1];
  const firstStep = safeSteps[0];
  // A new card starts on the first step, so Good moves it to the second one and
  // always waits longer than Hard.
  const normalizedIndex = clamp(Number(stepIndex) || 0, 0, safeSteps.length - 1);

  if (rating === "again") {
    return {
      schedulerState:
        schedulerState === FLASHCARD_SCHEDULER_STATES.RELEARNING
          ? FLASHCARD_SCHEDULER_STATES.RELEARNING
          : FLASHCARD_SCHEDULER_STATES.LEARNING,
      stepIndex: 0,
      delayMinutes: firstStep,
      graduates: false,
    };
  }

  if (rating === "hard") {
    if (normalizedIndex <= 0 && safeSteps.length > 1) {
      return {
        schedulerState:
          schedulerState === FLASHCARD_SCHEDULER_STATES.RELEARNING
            ? FLASHCARD_SCHEDULER_STATES.RELEARNING
            : FLASHCARD_SCHEDULER_STATES.LEARNING,
        stepIndex: 0,
        delayMinutes: roundMinutes((safeSteps[0] + safeSteps[1]) / 2),
        graduates: false,
      };
    }

    return {
      schedulerState:
        schedulerState === FLASHCARD_SCHEDULER_STATES.RELEARNING
          ? FLASHCARD_SCHEDULER_STATES.RELEARNING
          : FLASHCARD_SCHEDULER_STATES.LEARNING,
      stepIndex: Math.max(0, normalizedIndex),
      delayMinutes: safeSteps[Math.max(0, normalizedIndex)],
      graduates: false,
    };
  }

  if (rating === "good") {
    const nextIndex = normalizedIndex + 1;
    if (nextIndex < safeSteps.length) {
      return {
        schedulerState:
          schedulerState === FLASHCARD_SCHEDULER_STATES.RELEARNING
            ? FLASHCARD_SCHEDULER_STATES.RELEARNING
            : FLASHCARD_SCHEDULER_STATES.LEARNING,
        stepIndex: nextIndex,
        delayMinutes: safeSteps[nextIndex],
        graduates: false,
      };
    }

    return {
      schedulerState: FLASHCARD_SCHEDULER_STATES.REVIEW,
      stepIndex: null,
      delayMinutes: null,
      graduates: true,
    };
  }

  return {
    schedulerState: FLASHCARD_SCHEDULER_STATES.REVIEW,
    stepIndex: null,
    delayMinutes: null,
    graduates: true,
  };
}

export function getLocalDayKey(value) {
  const date = coerceDate(value);
  if (!date) return null;
  return getLocalCalendarDayKey(date) || null;
}

export function getFlashcardReviewSnapshot(progress = {}, now = new Date()) {
  const schedulerState = normalizeSchedulerState(progress);
  const nextReviewDate = coerceDate(progress?.nextReviewAt);
  const lastReviewedDate = coerceDate(
    progress?.lastReviewedAt || progress?.completedAt,
  );
  const intervalDays = normalizeIntervalDays(progress);
  const reviewCount = Math.max(0, Number(progress?.reviewCount) || 0);
  const lapseCount = Math.max(0, Number(progress?.lapseCount) || 0);
  const successfulReviews = Math.max(
    0,
    Number(progress?.successfulReviews) ||
      (schedulerState !== FLASHCARD_SCHEDULER_STATES.NEW ? 1 : 0),
  );
  const consecutiveCorrect = Math.max(
    0,
    Number(progress?.consecutiveCorrect) || 0,
  );
  const easeFactor = clamp(
    Number(progress?.easeFactor) || FLASHCARD_ANKI_PRESET.startingEase,
    1.3,
    3.5,
  );
  const learningStepIndex = Math.max(0, Number(progress?.learningStepIndex) || 0);
  const postLapseIntervalDays = Math.max(
    FLASHCARD_ANKI_PRESET.minimumIntervalDays,
    Number(progress?.postLapseIntervalDays) || intervalDays || 1,
  );
  const completed =
    schedulerState === FLASHCARD_SCHEDULER_STATES.REVIEW ||
    schedulerState === FLASHCARD_SCHEDULER_STATES.RELEARNING ||
    progress?.completed === true;

  // FSRS memory state (seamlessly derived from legacy SM-2 fields if absent).
  const fsrsDifficulty = Number.isFinite(Number(progress?.fsrsDifficulty))
    ? clamp(Number(progress.fsrsDifficulty), 1, 10)
    : schedulerState === FLASHCARD_SCHEDULER_STATES.NEW
      ? deriveInitialFsrsDifficulty("good")
      : migrateLegacyDifficulty(easeFactor, lapseCount);

  const fsrsStability = Number.isFinite(Number(progress?.fsrsStability))
    ? Math.max(0.1, Number(progress.fsrsStability))
    : schedulerState === FLASHCARD_SCHEDULER_STATES.NEW
      ? 0
      : Math.max(0.4, intervalDays || postLapseIntervalDays || 1);

  const elapsedDays =
    lastReviewedDate && now instanceof Date
      ? Math.max(0, (now.getTime() - lastReviewedDate.getTime()) / DAY_MS)
      : 0;
  const fsrsRetrievability =
    schedulerState === FLASHCARD_SCHEDULER_STATES.NEW || fsrsStability <= 0
      ? 1
      : computeFsrsRetrievability(elapsedDays, fsrsStability);

  let reviewState = FLASHCARD_REVIEW_STATES.NEW;
  if (schedulerState !== FLASHCARD_SCHEDULER_STATES.NEW) {
    if (!nextReviewDate || nextReviewDate.getTime() <= now.getTime()) {
      reviewState = FLASHCARD_REVIEW_STATES.DUE;
    } else if (
      schedulerState === FLASHCARD_SCHEDULER_STATES.LEARNING ||
      schedulerState === FLASHCARD_SCHEDULER_STATES.RELEARNING
    ) {
      reviewState = FLASHCARD_REVIEW_STATES.LEARNING;
    } else {
      reviewState = FLASHCARD_REVIEW_STATES.SCHEDULED;
    }
  }

  const masteryStage = deriveMasteryStage(schedulerState, intervalDays);

  const snapshot = {
    ...progress,
    completed,
    schedulerState,
    nextReviewDate,
    lastReviewedDate,
    intervalDays,
    intervalHours: Number((intervalDays * 24).toFixed(2)),
    reviewCount,
    lapseCount,
    successfulReviews,
    consecutiveCorrect,
    easeFactor,
    fsrsDifficulty: Number(fsrsDifficulty.toFixed(2)),
    fsrsStability: Number(fsrsStability.toFixed(2)),
    fsrsRetrievability: Number(fsrsRetrievability.toFixed(4)),
    elapsedDays: Number(elapsedDays.toFixed(2)),
    learningStepIndex,
    postLapseIntervalDays,
    masteryStage,
    reviewState,
    isDue: reviewState === FLASHCARD_REVIEW_STATES.DUE,
  };
  snapshot.isLeech = isLeechFlashcardSnapshot(snapshot);
  return snapshot;
}

export function mapXpToReviewOutcome(xpReward = 5) {
  const xp = Number(xpReward) || 5;
  if (xp >= 7) return "easy";
  if (xp <= 4) return "hard";
  return "good";
}

export function buildFlashcardReviewUpdate(
  progress = {},
  rating = "good",
  now = new Date(),
  options = {},
) {
  const { skipFuzz = false, fuzzSeed = null } = options || {};
  const snapshot = getFlashcardReviewSnapshot(progress, now);
  const preset = FLASHCARD_ANKI_PRESET;
  const nowIso = now.toISOString();
  const reviewCount = snapshot.reviewCount + 1;

  let schedulerState = snapshot.schedulerState;
  let completed = snapshot.completed;
  let completedAt = progress?.completedAt || null;
  let fsrsDifficulty = snapshot.fsrsDifficulty;
  let fsrsStability = snapshot.fsrsStability;
  let easeFactor = snapshot.easeFactor;
  let lapseCount = snapshot.lapseCount;
  let successfulReviews = snapshot.successfulReviews;
  let consecutiveCorrect = snapshot.consecutiveCorrect;
  let intervalDays = snapshot.intervalDays;
  let learningStepIndex = snapshot.learningStepIndex;
  let nextReviewAt = progress?.nextReviewAt || null;
  let postLapseIntervalDays = snapshot.postLapseIntervalDays;

  const finalizeDayInterval = (rawDays) => {
    const rounded = clamp(
      Math.round(rawDays),
      preset.minimumIntervalDays,
      FSRS_DEFAULTS.maximumIntervalDays,
    );
    if (skipFuzz || rounded < 4) return rounded;
    return applyIntervalFuzz(rounded, {
      seed: fuzzSeed ?? `${progress?.cardId || "card"}:${reviewCount}:${nowIso}`,
    });
  };

  if (schedulerState === FLASHCARD_SCHEDULER_STATES.NEW) {
    const learningUpdate = buildLearningDelayMinutes({
      schedulerState,
      stepIndex: 0,
      rating,
      steps: preset.learningStepsMinutes,
    });

    if (learningUpdate.graduates) {
      // Immediate graduation (e.g., Easy on a known word → ~4–6 days via FSRS)
      schedulerState = FLASHCARD_SCHEDULER_STATES.REVIEW;
      completed = true;
      completedAt = completedAt || nowIso;
      fsrsDifficulty = deriveInitialFsrsDifficulty(rating);
      fsrsStability =
        rating === "easy"
          ? Math.max(preset.easyIntervalDays, deriveInitialFsrsStability("easy"))
          : Math.max(
              preset.graduatingIntervalDays,
              deriveInitialFsrsStability("good"),
            );
      intervalDays = finalizeDayInterval(
        rating === "easy"
          ? Math.max(preset.easyIntervalDays, fsrsIntervalFromStability(fsrsStability))
          : preset.graduatingIntervalDays,
      );
      nextReviewAt = isoAfterDays(now, intervalDays);
      learningStepIndex = 0;
      successfulReviews += 1;
      consecutiveCorrect += 1;
      easeFactor = mirrorEaseFromDifficulty(fsrsDifficulty);
    } else {
      // Initial learning phase: keep difficulty neutral on Hard so first-exposure
      // friction does not permanently scar the card (Anki/FSRS best practice).
      schedulerState = learningUpdate.schedulerState;
      completed = false;
      completedAt = null;
      learningStepIndex = learningUpdate.stepIndex;
      nextReviewAt = isoAfterMinutes(now, learningUpdate.delayMinutes);
      intervalDays = learningUpdate.delayMinutes / (24 * 60);
      fsrsDifficulty =
        rating === "again"
          ? deriveInitialFsrsDifficulty("again")
          : deriveInitialFsrsDifficulty("good");
      fsrsStability = deriveInitialFsrsStability(rating);
      easeFactor = mirrorEaseFromDifficulty(fsrsDifficulty);
      if (rating === "again") {
        consecutiveCorrect = 0;
      } else {
        successfulReviews += 1;
        consecutiveCorrect += 1;
      }
    }
  } else if (
    schedulerState === FLASHCARD_SCHEDULER_STATES.LEARNING ||
    schedulerState === FLASHCARD_SCHEDULER_STATES.RELEARNING
  ) {
    const isRelearning =
      schedulerState === FLASHCARD_SCHEDULER_STATES.RELEARNING;
    const steps = isRelearning
      ? preset.relearningStepsMinutes
      : preset.learningStepsMinutes;
    const learningUpdate = buildLearningDelayMinutes({
      schedulerState,
      stepIndex: learningStepIndex,
      rating,
      steps,
    });

    if (learningUpdate.graduates) {
      schedulerState = FLASHCARD_SCHEDULER_STATES.REVIEW;
      completed = true;
      completedAt = completedAt || nowIso;
      if (isRelearning) {
        fsrsStability = Math.max(
          postLapseIntervalDays,
          snapshot.fsrsStability || postLapseIntervalDays,
        );
        if (rating === "easy") {
          fsrsDifficulty = nextFsrsDifficulty(fsrsDifficulty, "easy");
          fsrsStability = Math.max(
            fsrsStability * 1.25,
            postLapseIntervalDays + 1,
          );
          intervalDays = finalizeDayInterval(
            Math.max(
              preset.minimumIntervalDays + 1,
              fsrsIntervalFromStability(fsrsStability),
            ),
          );
        } else {
          intervalDays = finalizeDayInterval(
            Math.max(preset.minimumIntervalDays, postLapseIntervalDays),
          );
        }
      } else {
        // Graduating out of initial learning into FSRS review
        fsrsDifficulty = deriveInitialFsrsDifficulty(rating);
        fsrsStability =
          rating === "easy"
            ? Math.max(preset.easyIntervalDays, deriveInitialFsrsStability("easy"))
            : deriveInitialFsrsStability("good");
        intervalDays = finalizeDayInterval(
          rating === "easy"
            ? Math.max(preset.easyIntervalDays, fsrsIntervalFromStability(fsrsStability))
            : Math.max(
                preset.graduatingIntervalDays,
                fsrsIntervalFromStability(fsrsStability),
              ),
        );
      }
      nextReviewAt = isoAfterDays(now, intervalDays);
      learningStepIndex = 0;
      successfulReviews += 1;
      consecutiveCorrect += 1;
      easeFactor = mirrorEaseFromDifficulty(fsrsDifficulty);
    } else {
      // Still stepping through short-term learning/relearning — do not penalize
      // difficulty on Hard during initial learning.
      schedulerState = learningUpdate.schedulerState;
      completed = isRelearning;
      learningStepIndex = learningUpdate.stepIndex;
      nextReviewAt = isoAfterMinutes(now, learningUpdate.delayMinutes);
      intervalDays = learningUpdate.delayMinutes / (24 * 60);
      if (rating === "again") {
        consecutiveCorrect = 0;
      } else {
        successfulReviews += 1;
        consecutiveCorrect += 1;
      }
    }
  } else {
    // Mature REVIEW state — full FSRS-4.5 update using actual elapsed time &
    // retrievability R(t, S) (eliminates ease hell, rewards overdue recall,
    // handles early reviews accurately, and preserves partial stability on lapse).
    const priorStability = Math.max(
      0.5,
      snapshot.fsrsStability || snapshot.intervalDays || 1,
    );
    const retrievability = computeFsrsRetrievability(
      snapshot.elapsedDays,
      priorStability,
    );

    if (rating === "again") {
      lapseCount += 1;
      consecutiveCorrect = 0;
      fsrsDifficulty = nextFsrsDifficulty(fsrsDifficulty, "again");
      fsrsStability = nextFsrsForgetStability(
        fsrsDifficulty,
        priorStability,
        retrievability,
      );
      postLapseIntervalDays = Math.max(
        preset.minimumIntervalDays,
        fsrsIntervalFromStability(fsrsStability),
      );
      easeFactor = mirrorEaseFromDifficulty(fsrsDifficulty);

      if (preset.relearningStepsMinutes.length > 0) {
        schedulerState = FLASHCARD_SCHEDULER_STATES.RELEARNING;
        completed = true;
        intervalDays = postLapseIntervalDays;
        learningStepIndex = 0;
        nextReviewAt = isoAfterMinutes(now, preset.relearningStepsMinutes[0]);
      } else {
        schedulerState = FLASHCARD_SCHEDULER_STATES.REVIEW;
        completed = true;
        intervalDays = finalizeDayInterval(postLapseIntervalDays);
        nextReviewAt = isoAfterDays(now, intervalDays);
      }
    } else {
      schedulerState = FLASHCARD_SCHEDULER_STATES.REVIEW;
      completed = true;
      fsrsDifficulty = nextFsrsDifficulty(fsrsDifficulty, rating);

      // Compute FSRS recall stability. Guard monotonicity across hard < good < easy
      // even on very early reviews so button previews always feel intuitive.
      const baseGoodStability = nextFsrsRecallStability(
        fsrsDifficulty,
        priorStability,
        retrievability,
        "good",
      );
      const rawNextStability = nextFsrsRecallStability(
        fsrsDifficulty,
        priorStability,
        retrievability,
        rating,
      );
      const currentInt = Math.max(
        preset.minimumIntervalDays,
        Math.round(snapshot.intervalDays || priorStability),
      );
      const goodDays = Math.max(
        currentInt + 1,
        fsrsIntervalFromStability(baseGoodStability),
      );

      let targetDays;
      if (rating === "hard") {
        fsrsStability = Math.max(priorStability * 1.05, rawNextStability);
        targetDays = Math.min(
          Math.max(preset.minimumIntervalDays, goodDays - 1),
          Math.max(
            preset.minimumIntervalDays,
            fsrsIntervalFromStability(fsrsStability),
          ),
        );
        if (currentInt >= 2 && targetDays < currentInt) {
          targetDays = currentInt;
        }
      } else if (rating === "easy") {
        fsrsStability = Math.max(baseGoodStability * 1.25, rawNextStability);
        targetDays = Math.max(
          goodDays + 1,
          fsrsIntervalFromStability(fsrsStability),
        );
      } else {
        fsrsStability = Math.max(priorStability * 1.15, baseGoodStability);
        targetDays = goodDays;
      }

      intervalDays = finalizeDayInterval(targetDays);
      nextReviewAt = isoAfterDays(now, intervalDays);
      easeFactor = mirrorEaseFromDifficulty(fsrsDifficulty);
      successfulReviews += 1;
      consecutiveCorrect += 1;
    }
  }

  const nextMastery = deriveMasteryStage(schedulerState, intervalDays);
  const nextIsLeech = isLeechFlashcardSnapshot({
    lapseCount,
    fsrsDifficulty,
  });

  return {
    completed,
    completedAt,
    updatedAt: nowIso,
    lastReviewedAt: nowIso,
    lastReviewOutcome: rating,
    nextReviewAt,
    intervalDays: Number(intervalDays.toFixed(2)),
    intervalHours: Number((intervalDays * 24).toFixed(2)),
    easeFactor: Number(easeFactor.toFixed(2)),
    fsrsStability: Number(fsrsStability.toFixed(2)),
    fsrsDifficulty: Number(fsrsDifficulty.toFixed(2)),
    schedulerVersion: "fsrs-4.5",
    isLeech: nextIsLeech,
    schedulerState,
    learningStepIndex:
      schedulerState === FLASHCARD_SCHEDULER_STATES.NEW
        ? 0
        : Number(learningStepIndex) || 0,
    postLapseIntervalDays: Number(postLapseIntervalDays.toFixed(2)),
    masteryStage: nextMastery,
    lapseCount,
    reviewCount,
    successfulReviews,
    consecutiveCorrect,
  };
}

/**
 * Apply a gentle, bounded cross-mode SRS signal from Companion Memory without
 * inflating flashcard reviewCount, successfulReviews, or achievement counters.
 *
 * - outcome: "slip"      → modestly decays stability & brings nextReviewAt sooner
 * - outcome: "reinforce" → gently boosts stability & nudges an imminent review slightly forward
 */
export function applyImplicitSrsSignal(
  progress = {},
  { outcome = "slip", now = new Date() } = {},
) {
  const snapshot = getFlashcardReviewSnapshot(progress, now);
  const nowIso = now.toISOString();

  // Never mutate a brand-new unstarted library card with an implicit reinforce.
  if (
    snapshot.schedulerState === FLASHCARD_SCHEDULER_STATES.NEW &&
    outcome !== "slip"
  ) {
    return null;
  }

  let fsrsStability = Math.max(
    0.4,
    snapshot.fsrsStability || snapshot.intervalDays || 1,
  );
  let fsrsDifficulty = snapshot.fsrsDifficulty;
  let nextReviewAt = progress?.nextReviewAt || nowIso;
  let intervalDays = snapshot.intervalDays || 1;
  let schedulerState = snapshot.schedulerState;

  if (outcome === "slip") {
    fsrsStability = clamp(fsrsStability * 0.65, 0.4, FSRS_DEFAULTS.maximumIntervalDays);
    fsrsDifficulty = clamp(fsrsDifficulty + 0.35, 1, 10);
    if (schedulerState === FLASHCARD_SCHEDULER_STATES.NEW) {
      schedulerState = FLASHCARD_SCHEDULER_STATES.LEARNING;
    }
    // Pull the review sooner (due right away so it surfaces naturally in Today's Focus)
    nextReviewAt = nowIso;
    intervalDays = Math.min(intervalDays || 1, Math.max(0.25, fsrsStability));
  } else if (outcome === "reinforce") {
    fsrsStability = clamp(fsrsStability * 1.15, 0.5, FSRS_DEFAULTS.maximumIntervalDays);
    fsrsDifficulty = clamp(fsrsDifficulty - 0.15, 1, 10);
    // Only push forward modestly if it's already due or due within 24h so we
    // don't accidentally over-delay mature cards from a single speech hit.
    const nextDate = snapshot.nextReviewDate;
    const msUntilDue = nextDate ? nextDate.getTime() - now.getTime() : 0;
    if (msUntilDue < DAY_MS) {
      const nudgeDays = clamp(Math.round(fsrsStability * 0.5), 1, 7);
      nextReviewAt = isoAfterDays(now, nudgeDays);
      intervalDays = Math.max(intervalDays, nudgeDays);
    }
  }

  return {
    ...progress,
    schedulerState,
    fsrsStability: Number(fsrsStability.toFixed(2)),
    fsrsDifficulty: Number(fsrsDifficulty.toFixed(2)),
    easeFactor: mirrorEaseFromDifficulty(fsrsDifficulty),
    intervalDays: Number(intervalDays.toFixed(2)),
    intervalHours: Number((intervalDays * 24).toFixed(2)),
    nextReviewAt,
    schedulerVersion: "fsrs-4.5",
    lastImplicitSignalAt: nowIso,
    lastImplicitSignalOutcome: outcome,
    updatedAt: nowIso,
  };
}

export function getSchedulerRatingOptions(progress = {}, now = new Date()) {
  const ratings = ["again", "hard", "good", "easy"];
  return ratings.map((rating) => {
    const patch = buildFlashcardReviewUpdate(progress, rating, now, {
      skipFuzz: true,
    });
    return {
      rating,
      patch,
      delayLabel: formatShortDelay(patch.nextReviewAt, now),
    };
  });
}

export function getCardsReviewedTodayCount(progressMap = {}, now = new Date()) {
  const todayKey = getLocalDayKey(now);
  return Object.values(progressMap).filter((progress) => {
    const reviewedKey = getLocalDayKey(
      progress?.lastReviewedAt || progress?.completedAt,
    );
    return reviewedKey && reviewedKey === todayKey;
  }).length;
}

export function getFlashcardStudyStreak(progressMap = {}, now = new Date()) {
  const reviewedDays = new Set(
    Object.values(progressMap)
      .map((progress) =>
        getLocalDayKey(progress?.lastReviewedAt || progress?.completedAt),
      )
      .filter(Boolean),
  );

  let streak = 0;
  const cursor = new Date(now);
  cursor.setHours(0, 0, 0, 0);

  while (reviewedDays.has(getLocalDayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export function formatRelativeReviewTime(
  nextReviewAt,
  language = "en",
  now = new Date(),
) {
  const reviewDate = coerceDate(nextReviewAt);
  const lang = normalizeSupportLanguage(language, DEFAULT_SUPPORT_LANGUAGE);
  if (!reviewDate) {
    if (lang === "es") return "Sin programar";
    if (lang === "pt") return "Não agendado";
    if (lang === "it") return "Non programmato";
    if (lang === "fr") return "Non programmé";
    if (lang === "de") return "Nicht geplant";
    if (lang === "hi") return "निर्धारित नहीं";
    if (lang === "ja") return "未スケジュール";
    if (lang === "ar") return "غير مجدول";
    if (lang === "zh") return "未安排";
    return "Unscheduled";
  }

  const locale = getLanguageLocale(lang);
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const diffMs = reviewDate.getTime() - now.getTime();
  const absDiffMs = Math.abs(diffMs);

  if (absDiffMs < HOUR_MS) {
    const minutes = Math.max(1, Math.round(diffMs / MINUTE_MS));
    return formatter.format(minutes, "minute");
  }

  if (absDiffMs < DAY_MS) {
    const hours = Math.max(1, Math.round(diffMs / HOUR_MS));
    return formatter.format(hours, "hour");
  }

  const days = Math.max(1, Math.round(diffMs / DAY_MS));
  return formatter.format(days, "day");
}

function isSameLocalDay(dateA, dateB) {
  return (
    dateA.getFullYear() === dateB.getFullYear() &&
    dateA.getMonth() === dateB.getMonth() &&
    dateA.getDate() === dateB.getDate()
  );
}

export function formatAbsoluteReviewTime(
  nextReviewAt,
  language = "en",
  now = new Date(),
) {
  const reviewDate = coerceDate(nextReviewAt);
  const lang = normalizeSupportLanguage(language, DEFAULT_SUPPORT_LANGUAGE);
  if (!reviewDate) {
    if (lang === "es") return "Sin programar";
    if (lang === "pt") return "Não agendado";
    if (lang === "it") return "Non programmato";
    if (lang === "fr") return "Non programmé";
    if (lang === "de") return "Nicht geplant";
    if (lang === "hi") return "निर्धारित नहीं";
    if (lang === "ja") return "未スケジュール";
    if (lang === "ar") return "غير مجدول";
    if (lang === "zh") return "未安排";
    return "Unscheduled";
  }

  const locale = getLanguageLocale(lang);
  const timeLabel = new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
  }).format(reviewDate);

  if (isSameLocalDay(reviewDate, now)) {
    if (lang === "es") return `Hoy a las ${timeLabel}`;
    if (lang === "pt") return `Hoje as ${timeLabel}`;
    if (lang === "it") return `Oggi alle ${timeLabel}`;
    if (lang === "fr") return `Aujourd'hui a ${timeLabel}`;
    if (lang === "de") return `Heute um ${timeLabel}`;
    if (lang === "hi") return `आज ${timeLabel} बजे`;
    if (lang === "ja") return `今日 ${timeLabel}`;
    if (lang === "ar") return `اليوم الساعة ${timeLabel}`;
    if (lang === "zh") return `今天 ${timeLabel}`;
    return `Today at ${timeLabel}`;
  }

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (isSameLocalDay(reviewDate, tomorrow)) {
    if (lang === "es") return `Mañana a las ${timeLabel}`;
    if (lang === "pt") return `Amanha as ${timeLabel}`;
    if (lang === "it") return `Domani alle ${timeLabel}`;
    if (lang === "fr") return `Demain a ${timeLabel}`;
    if (lang === "de") return `Morgen um ${timeLabel}`;
    if (lang === "hi") return `कल ${timeLabel} बजे`;
    if (lang === "ja") return `明日 ${timeLabel}`;
    if (lang === "ar") return `بكرة الساعة ${timeLabel}`;
    if (lang === "zh") return `明天 ${timeLabel}`;
    return `Tomorrow at ${timeLabel}`;
  }

  const dateLabel = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    ...(reviewDate.getFullYear() !== now.getFullYear()
      ? { year: "numeric" }
      : {}),
  }).format(reviewDate);

  if (lang === "es") return `${dateLabel} a las ${timeLabel}`;
  if (lang === "pt") return `${dateLabel} as ${timeLabel}`;
  if (lang === "it") return `${dateLabel} alle ${timeLabel}`;
  if (lang === "fr") return `${dateLabel} a ${timeLabel}`;
  if (lang === "de") return `${dateLabel} um ${timeLabel}`;
  if (lang === "hi") return `${dateLabel} ${timeLabel} बजे`;
  if (lang === "ja") return `${dateLabel} ${timeLabel}`;
  if (lang === "ar") return `${dateLabel} الساعة ${timeLabel}`;
  if (lang === "zh") return `${dateLabel} ${timeLabel}`;
  return `${dateLabel} at ${timeLabel}`;
}

export function formatShortDelay(nextReviewAt, now = new Date()) {
  const reviewDate = coerceDate(nextReviewAt);
  if (!reviewDate) return "now";

  const diffMs = Math.max(0, reviewDate.getTime() - now.getTime());
  if (diffMs < HOUR_MS) {
    return `${Math.max(1, Math.round(diffMs / MINUTE_MS))}m`;
  }
  if (diffMs < DAY_MS) {
    return `${Math.max(1, Math.round(diffMs / HOUR_MS))}h`;
  }
  return `${Math.max(1, Math.round(diffMs / DAY_MS))}d`;
}
