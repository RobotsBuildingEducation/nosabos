// src/components/DailyPlateHome.jsx
//
// The landing surface for pathMode "plate". Shows today's composed session
// (Tutor lesson → skill-tree lesson → flash cards), a single "Start daily
// practice" CTA, and at-a-glance daily-goal context (pet + activity
// heatmap) via standalone copies in PlatePetPanel / PlateActivityHeatmap.
// Deliberately plain (no entrance animations, no imports from other
// component files' internals) — App.jsx's conductor drives the guided
// session; this screen is where it starts and ends.
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { Box, Button, HStack, Text, VStack } from "@chakra-ui/react";
import { CheckCircleIcon } from "@chakra-ui/icons";
import { FiHeadphones, FiPlay, FiRotateCcw } from "react-icons/fi";
import { motion, useReducedMotion } from "framer-motion";

import { WaveBar } from "./WaveBar";
import PlatePetPanel from "./PlatePetPanel";
import PlateScoreJourney from "./PlateScoreJourney";
import PlateActivityHeatmap from "./PlateActivityHeatmap";
import FeatureErrorBoundary from "./FeatureErrorBoundary.jsx";
const AchievementCelebrationModal = lazy(() => import("./AchievementCelebrationModal.jsx"));
import useSoundSettings from "../hooks/useSoundSettings";
import useHandsFreeVoiceStore, {
  useHandsFreeVoiceAdapter,
} from "../hooks/useHandsFreeVoiceStore";
import { useThemeStore } from "../useThemeStore";
import { APP_DAILY_QUEST_RADIUS, APP_SQUIRCLE_SHAPE } from "../theme";
import { selectSound } from "../constants/sounds";
import {
  getDailyPlateDayKey,
  getDailyPlateSnapshot,
  getNextPlateCourse,
  hasSeenFirstQuest,
  isPastFirstQuest,
} from "../utils/dailyPlate";
import {
  getCompanionDayKey,
  getCompanionNotes,
  getMemoryWeeklyStats,
  getReusableMemory,
  getStoredBlueprint,
  getStoredRepairPlan,
  getStoredQuestExplanation,
  getYesterdayKey,
  isNoteDueForVerification,
  storeQuestExplanation,
} from "../utils/companionMemory";
import {
  buildQuestBubble,
  companionMemorySummary,
  memoryWeeklyRecapSentence,
} from "../utils/companionMemoryCopy";
import {
  PLATE_CLEARED_COPY,
  PLATE_COURSE_META,
  PLATE_NEXT_COPY,
  PLATE_TITLE_COPY,
  plateUiCopy,
} from "../utils/dailyPlateCopy";
import { activeGoalFor } from "../utils/learningIntelligenceModel";
import {
  generateAndStorePlateHeadline,
  getPlateTaskSummary,
  getStoredPlateHeadline,
} from "../utils/dailyPlateHeadline";
import { loadLearningPath } from "../data/skillTree/index.js";
import {
  isScoreCalibrating,
  scoreForUser,
  skillProfileForUser,
} from "../utils/performanceEloModel";
import {
  hasImmersionPlacement,
  nextLocalMidnight,
} from "../utils/dailyImmersion";

const START_COPY = {
  en: "Start tasks",
  es: "Comenzar tareas",
  pt: "Começar tarefas",
  fr: "Commencer les tâches",
  it: "Inizia le attività",
  de: "Aufgaben starten",
  ja: "タスクを始める",
  zh: "开始任务",
  ru: "Начать задания",
  ar: "ابدأ المهام",
  hi: "कार्य शुरू करें",
};

const CONTINUE_COPY = {
  en: "Continue practice",
  es: "Continuar práctica",
  pt: "Continuar prática",
  fr: "Continuer la pratique",
  it: "Continua la pratica",
  de: "Weiterüben",
  ja: "練習を続ける",
  zh: "继续练习",
  ru: "Продолжить практику",
  ar: "واصل التدريب",
  hi: "अभ्यास जारी रखें",
};

const SUBTITLE_COPY = {
  en: "Complete your tasks to earn an XP bonus",
  es: "Completa tus tareas y gana un bono de XP",
  pt: "Conclua suas tarefas e ganhe um bônus de XP",
  fr: "Termine tes tâches pour gagner un bonus d'XP",
  it: "Completa le attività e ottieni un bonus di XP",
  de: "Schließe deine Aufgaben ab, um einen XP-Bonus zu erhalten",
  ja: "タスクを達成してXPボーナスを獲得しよう",
  zh: "完成所有任务可获得经验值奖励",
  ru: "Выполни задания и получи XP-бонус",
  ar: "أكمل مهامك واحصل على مكافأة XP",
  hi: "अपने कार्य पूरे करें और XP बोनस पाएं",
};

const RESET_COPY = {
  en: "Reset plate",
  es: "Reiniciar plato",
  pt: "Reiniciar prato",
  fr: "Réinitialiser le plateau",
  it: "Reimposta piatto",
  de: "Tafel zurücksetzen",
  ja: "プレートをリセット",
  zh: "重置任务盘",
  ru: "Сбросить тарелку",
  ar: "إعادة ضبط الطبق",
  hi: "प्लेट रीसेट करें",
};

export default function DailyPlateHome({
  user,
  targetLang = "es",
  appLanguage = "en",
  dailyXp = 0,
  dailyGoalXp = 0,
  languageXp = 0,
  sessionActive = false,
  isStartingPractice = false,
  onStartPractice,
  onResetPlate,
  onTestTransition,
  onTestFinale,
  questKinds,
  onCompanionContinue,
  // Daily-goal modal data, mirrored here for at-a-glance context
  petHealth,
  completedGoalDates = [],
  dailyXpHistory = {},
  // Companion name/type + customize handler for the pet panel's pencil button.
  petName = "",
  petType = "ghost",
  companionLevel = 1,
  onCustomizePet,
  journeyTestControl,
  immersion,
}) {
  const playSound = useSoundSettings((s) => s.playSound);
  const isLightTheme = useThemeStore((s) => s.themeMode) === "light";
  const reduceMotion = useReducedMotion();
  const [showActivity, setShowActivity] = useState(false);

  // Completed-quest styling — stronger teal so a done row reads clearly on
  // both the cream (light) and navy (dark) page backgrounds.
  const completedBg = isLightTheme
    ? "rgba(49, 151, 149, 0.16)"
    : "rgba(45, 212, 191, 0.18)";
  const completedBorder = isLightTheme ? "teal.500" : "teal.300";
  const completedAccent = isLightTheme ? "teal.700" : "teal.200";
  const completedIconBg = isLightTheme
    ? "rgba(49, 151, 149, 0.22)"
    : "rgba(45, 212, 191, 0.24)";

  const [now, setNow] = useState(() => new Date());
  const [isResettingPlate, setIsResettingPlate] = useState(false);
  const [isAchievementModalOpen, setIsAchievementModalOpen] = useState(false);
  const [achievementModalMounted, setAchievementModalMounted] = useState(false);
  useEffect(() => {
    if (isAchievementModalOpen) setAchievementModalMounted(true);
  }, [isAchievementModalOpen]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const applyPlateViewAction = (action) => {
      if (action === "show_activity") {
        setIsAchievementModalOpen(false);
        setShowActivity(true);
      } else if (action === "hide_activity") {
        setShowActivity(false);
      } else if (action === "edit_companion") {
        setIsAchievementModalOpen(false);
        setShowActivity(false);
      } else if (action === "open_achievements") {
        setAchievementModalMounted(true);
        setIsAchievementModalOpen(true);
      } else if (action === "close_overlays") {
        setIsAchievementModalOpen(false);
        setShowActivity(false);
      }
    };
    if (window.__nosabosPendingPlateAction) {
      const pending = window.__nosabosPendingPlateAction;
      window.__nosabosPendingPlateAction = null;
      applyPlateViewAction(pending);
      if (pending === "edit_companion") {
        setTimeout(() => {
          window.dispatchEvent(
            new CustomEvent("nosabos:daily-plate-view", {
              detail: { action: "edit_companion" },
            }),
          );
        }, 50);
      }
    }
    const handlePlateView = (event) => {
      const action = event?.detail?.action;
      if (action) applyPlateViewAction(action);
    };
    window.addEventListener("nosabos:daily-plate-view", handlePlateView);
    return () => {
      window.removeEventListener("nosabos:daily-plate-view", handlePlateView);
    };
  }, []);

  useEffect(() => {
    const syncDay = () => {
      const current = new Date();
      setNow((prev) =>
        getDailyPlateDayKey(prev) === getDailyPlateDayKey(current)
          ? prev
          : current,
      );
    };
    let midnightId;
    const scheduleMidnight = () => {
      clearTimeout(midnightId);
      midnightId = setTimeout(
        () => {
          syncDay();
          scheduleMidnight();
        },
        Math.max(1, nextLocalMidnight(new Date()).getTime() - Date.now()),
      );
    };
    scheduleMidnight();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        syncDay();
        scheduleMidnight();
      }
    };
    const handleFocus = () => {
      syncDay();
      scheduleMidnight();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleFocus);
    return () => {
      clearTimeout(midnightId);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  const snapshot = useMemo(
    () => getDailyPlateSnapshot(user, targetLang, now, questKinds),
    [user, targetLang, now, questKinds],
  );
  const { courses, isCleared } = snapshot;
  const nextCourse = getNextPlateCourse(snapshot);

  // Personalized Daily Plate Headline (promises a meaningful moment based on today's tasks)
  const storedHeadline = useMemo(
    () =>
      getStoredPlateHeadline(user, targetLang, snapshot.dayKey, appLanguage),
    [user, targetLang, snapshot.dayKey, appLanguage],
  );

  const headlineKey = `${targetLang}:${appLanguage}:${snapshot.dayKey}`;
  const [headlineData, setHeadlineData] = useState(() => ({
    key: headlineKey,
    text: storedHeadline || "",
    isGenerating: !storedHeadline && !isCleared,
  }));

  // Synchronously reset state during render if key changed (React pattern for prop change state reset)
  // This eliminates any 1-frame flash of the previous language or text.
  if (headlineData.key !== headlineKey) {
    setHeadlineData({
      key: headlineKey,
      text: storedHeadline || "",
      isGenerating: !storedHeadline && !isCleared,
    });
  }

  const userRef = useRef(user);
  userRef.current = user;
  const coursesRef = useRef(courses);
  coursesRef.current = courses;

  useEffect(() => {
    if (storedHeadline) {
      setHeadlineData((prev) => {
        if (
          prev.key === headlineKey &&
          prev.text === storedHeadline &&
          !prev.isGenerating
        ) {
          return prev;
        }
        return { key: headlineKey, text: storedHeadline, isGenerating: false };
      });
      return;
    }

    if (isCleared) {
      setHeadlineData((prev) => {
        if (prev.key === headlineKey && !prev.isGenerating) return prev;
        return { ...prev, isGenerating: false };
      });
      return;
    }

    let cancelled = false;

    async function fetchHeadline() {
      let levelUnits = [];
      try {
        const currentUser = userRef.current;
        const userLevel = currentUser?.progress?.level || "Pre-A1";
        const cefrLevel = [
          "Pre-A1",
          "A1",
          "A2",
          "B1",
          "B2",
          "C1",
          "C2",
        ].includes(userLevel)
          ? userLevel
          : userLevel === "beginner"
            ? "Pre-A1"
            : userLevel === "intermediate"
              ? "B1"
              : userLevel === "advanced"
                ? "C1"
                : "Pre-A1";
        levelUnits = await loadLearningPath(targetLang, cefrLevel);
      } catch {
        /* fallback to generic course titles if path loading fails */
      }

      if (cancelled) return;

      const currentUser = userRef.current;
      const currentCourses = coursesRef.current;
      const taskSummary = getPlateTaskSummary(
        currentCourses,
        currentUser,
        targetLang,
        levelUnits,
      );
      const npub =
        currentUser?.id || currentUser?.local_npub || currentUser?.identity || "";

      const text = await generateAndStorePlateHeadline({
        npub,
        targetLang,
        appLanguage,
        dayKey: snapshot.dayKey,
        taskSummary,
        onStream: (streamedText) => {
          if (cancelled) return;
          setHeadlineData((prev) => {
            if (prev.key !== headlineKey) return prev;
            return {
              ...prev,
              text: streamedText,
            };
          });
        },
      });

      if (cancelled) return;
      setHeadlineData((prev) => {
        if (prev.key !== headlineKey) return prev;
        return {
          key: headlineKey,
          text: text || prev.text,
          isGenerating: false,
        };
      });
    }

    fetchHeadline();

    return () => {
      cancelled = true;
    };
  }, [headlineKey, storedHeadline, isCleared, targetLang, appLanguage, snapshot.dayKey]);

  const hasPendingOnboardingModals =
    user?.paperPencilModalShown !== true ||
    user?.gettingStartedModalShown !== true ||
    !hasImmersionPlacement(user, targetLang);

  // The bubble's "Continue" dismissal persists per day (keyed by language + day)
  // so a refresh doesn't re-show a bubble the user already continued past —
  // EXCEPT while the initial onboarding modals (Paper & Pencil -> Install App ->
  // Proficiency) are still incomplete. Until all three modals are completed, a
  // refresh re-renders the pet message so pressing Continue returns the learner
  // to whichever modal they haven't completed yet.
  const bubbleDismissKey = `companionBubbleDismissed:${targetLang}:${snapshot.dayKey}`;
  const [bubbleDismissed, setBubbleDismissed] = useState(() => {
    if (hasPendingOnboardingModals) return false;
    try {
      return (
        typeof window !== "undefined" &&
        window.localStorage.getItem(bubbleDismissKey) === "1"
      );
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (hasPendingOnboardingModals) {
      try {
        if (typeof window !== "undefined") {
          window.localStorage.removeItem(bubbleDismissKey);
        }
      } catch {
        /* ignore storage errors */
      }
      setBubbleDismissed(false);
      return;
    }
    try {
      setBubbleDismissed(
        typeof window !== "undefined" &&
          window.localStorage.getItem(bubbleDismissKey) === "1",
      );
    } catch {
      setBubbleDismissed(false);
    }
    // Re-evaluate only when the day/language key changes (or on initial mount).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bubbleDismissKey]);
  useEffect(() => {
    if (hasPendingOnboardingModals || !bubbleDismissed) return;
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(bubbleDismissKey, "1");
      }
    } catch {
      /* ignore quota/availability errors */
    }
  }, [bubbleDismissKey, bubbleDismissed, hasPendingOnboardingModals]);
  const dismissBubble = () => {
    setBubbleDismissed(true);
    if (!hasPendingOnboardingModals) {
      try {
        window.localStorage.setItem(bubbleDismissKey, "1");
      } catch {
        /* ignore quota/availability errors — dismissal still holds this session */
      }
    }
    onCompanionContinue?.();
  };

  /* --- Companion quest bubble ------------------------------------------
     The manga-like note that frames the quest. On the very first quest it's a
     warm welcome (introducing the companion, no memory personalization — the
     caveat is honored); from the next quest on it's memory-aware framing. */
  const repairPlan = useMemo(
    () => getStoredRepairPlan(user, targetLang, snapshot.dayKey),
    [user, targetLang, snapshot.dayKey],
  );
  // A repair plan for today can only derive from a previous day's captures, so
  // its presence proves the intro quest is behind the user even when the
  // first-quest-day stamp is wrong (e.g. clobbered by a raced new-day boot) —
  // never greet a repair day with the welcome message.
  const pastFirst =
    isPastFirstQuest(user, snapshot.dayKey) || Boolean(repairPlan);
  // The user has an established quest (so we're not flashing a bubble before the
  // first plate is even composed). On the first quest this is true + !pastFirst.
  const hasQuest = hasSeenFirstQuest(user) || Boolean(repairPlan);
  const reusableMemory = useMemo(
    () => getReusableMemory(user, targetLang, now),
    [user, targetLang, now],
  );
  const repairConcept =
    repairPlan?.items?.[0]?.concept || reusableMemory[0]?.concept || "";
  const repairCount = repairPlan?.items?.length || reusableMemory.length;
  // Notes now carry over up to 14 days, so the bubble must not claim every
  // slip is "from yesterday", and a due follow-up check gets its own lead.
  const repairLeadTiming = useMemo(() => {
    const leadItem = repairPlan?.items?.[0] || null;
    const notes = getCompanionNotes(user, targetLang);
    const leadNote =
      (leadItem?.memoryId && notes.find((n) => n.id === leadItem.memoryId)) ||
      reusableMemory[0] ||
      null;
    const todayKey = getCompanionDayKey(now);
    const isCheck =
      Boolean(leadItem?.isVerificationCheck) ||
      Boolean(leadNote && isNoteDueForVerification(leadNote, todayKey));
    const yesterdayKey = getYesterdayKey(now);
    const isOlder = Boolean(
      leadNote?.createdDayKey && yesterdayKey && leadNote.createdDayKey < yesterdayKey,
    );
    return { isCheck, isOlder };
  }, [repairPlan, user, targetLang, reusableMemory, now]);
  const weeklyRecap = useMemo(
    () =>
      memoryWeeklyRecapSentence(
        appLanguage,
        getMemoryWeeklyStats(user, targetLang, now),
      ),
    [appLanguage, user, targetLang, now],
  );
  const activeGoal = useMemo(
    () => activeGoalFor(user, targetLang),
    [user, targetLang],
  );
  const taskList = useMemo(
    () =>
      courses
        .map((course) => {
          const meta = PLATE_COURSE_META[course.kind];
          return meta ? plateUiCopy(appLanguage, meta.label) : null;
        })
        .filter(Boolean)
        .join(", "),
    [courses, appLanguage],
  );
  const leadKind = !pastFirst
    ? activeGoal
      ? "welcomeGoal"
      : "welcome"
    : repairConcept
      ? repairLeadTiming.isCheck
        ? "verify"
        : repairCount > 1
          ? "repairMulti"
          : repairLeadTiming.isOlder
            ? "repairEarlier"
            : "repair"
      : "fresh";
  const bubble = useMemo(
    () =>
      buildQuestBubble({
        lang: appLanguage,
        leadKind,
        concept: repairConcept,
        goal: activeGoal?.text || "",
        taskList,
        cleared: isCleared && pastFirst && Boolean(repairConcept),
      }),
    [
      appLanguage,
      leadKind,
      repairConcept,
      activeGoal?.text,
      taskList,
      isCleared,
      pastFirst,
    ],
  );
  // On returning days, prefer the AI-composed message from the batch blueprint
  // (it's written from the day's whole note feed); fall back to the
  // deterministic bubble when there's no blueprint yet or it failed. The first
  // quest always uses the deterministic welcome (caveat: never personalized).
  const blueprint = useMemo(
    () => getStoredBlueprint(user, targetLang, snapshot.dayKey),
    [user, targetLang, snapshot.dayKey],
  );
  const aiLong =
    blueprint?.status === "ready" ? blueprint?.message?.long || "" : "";

  // Welcome on the first quest; memory framing afterward. Cleared with nothing
  // repaired → the "complete" banner says it all, so no bubble.
  const baseBubbleText =
    hasQuest && (!isCleared || (pastFirst && repairConcept))
      ? pastFirst && aiLong
        ? aiLong
        : bubble.long
      : "";
  // Returning days close the bubble with the week's memory payoff ("you
  // repaired 7 and locked in 4 for good") when there is one to celebrate.
  const bubbleText =
    baseBubbleText && pastFirst && weeklyRecap
      ? `${baseBubbleText} ${weeklyRecap}`
      : baseBubbleText;

  // Keep the task list locked until the learner acknowledges the companion.
  const showBubble = !!bubbleText && !bubbleDismissed;
  const tasksLocked = showBubble;

  // Persist the day's explanation to the user doc once (quest history /
  // diary / notifications can read it later). Active-quest framing only — the
  // cleared recap isn't stored as "why this quest existed".
  const explanationWrittenRef = useRef("");
  useEffect(() => {
    // Only persist the "why this quest" rationale for returning quests, not the
    // first-quest welcome.
    if (!pastFirst || isCleared) return;
    const { dayKey, langKey } = snapshot;
    if (!dayKey || !langKey) return;
    const onceKey = `${langKey}:${dayKey}`;
    if (explanationWrittenRef.current === onceKey) return;
    explanationWrittenRef.current = onceKey;
    if (getStoredQuestExplanation(user, targetLang, dayKey)) return;
    storeQuestExplanation({
      targetLang,
      dayKey,
      explanation: {
        questDayKey: dayKey,
        targetLang: langKey,
        questKinds: courses.map((course) => course.kind),
        repairMemoryIds: repairPlan?.memoryIds || [],
        shortBubbleText: bubble.short,
        explanation: bubble.long,
        companionMood: leadKind === "fresh" ? "neutral" : "focused",
        sourceMemorySummary: repairConcept
          ? companionMemorySummary(appLanguage, repairConcept)
          : "",
        createdAt: Date.now(),
      },
    });
    // Intentionally keyed on the day/lang only — the bubble text is derived
    // from those and we want a single write per quest day.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pastFirst, isCleared, snapshot.dayKey, snapshot.langKey]);

  const dateLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(appLanguage, {
        weekday: "long",
        month: "long",
        day: "numeric",
      }).format(now);
    } catch {
      return "";
    }
  }, [appLanguage, now]);
  const currentScore = scoreForUser(user, targetLang);
  const currentSkillProfile = useMemo(
    () => skillProfileForUser(user, targetLang),
    [user, targetLang],
  );
  const scoreCalibrating = isScoreCalibrating(user, targetLang);

  const hasStartedTask =
    sessionActive || courses.some((course) => course.count > 0);
  const ctaLabel = hasStartedTask
    ? plateUiCopy(appLanguage, CONTINUE_COPY)
    : plateUiCopy(appLanguage, START_COPY);

  const voiceOnlyActive = useHandsFreeVoiceStore((s) => s.active);

  const launchLabelRef = useRef("");

  const handleStart = () => {
    launchLabelRef.current = ctaLabel;
    playSound(selectSound);
    onStartPractice?.({ voiceOnly: voiceOnlyActive });
  };

  const immersionTaskItems = Array.isArray(immersion?.tasks)
    ? immersion.tasks.map((task, idx) => ({
        index: idx,
        title: typeof task === "string" ? task : task?.title || "",
        description: typeof task === "string" ? "" : task?.description || "",
        completed: Boolean(immersion?.completed?.[idx]),
      }))
    : [];

  useHandsFreeVoiceAdapter({
    id: "daily-plate-home",
    courseKind: "home",
    priority: 10,
    itemKey: `home:${isCleared ? "cleared" : tasksLocked ? "bubble" : "ready"}:${courses.map((c) => `${c.kind}:${c.count}/${c.target}`).join("|")}`,
    hostingStyle: isCleared
      ? tasksLocked
        ? "Briefly share the companion's message in 1 warm sentence and invite the learner to say 'Continue' to dismiss it (call next_item when they say continue/okay). Today's Focus is already cleared."
        : "Let the learner know Today's Focus is already cleared in 1 short upbeat sentence, and ask what they'd like to do next (lessons, flashcards, stories, tutor, immersion tasks, RPG game, notes, etc. — use navigate_app or manage_immersion_tasks)."
      : tasksLocked
        ? "Briefly share the companion's daily greeting note in 1-2 short warm sentences, then invite them to say 'Continue' to unlock today's tasks (call next_item to press the companion's Continue button!). Only call start_daily_focus if they explicitly ask to jump straight into Today's Focus courses right away. If they ask about or want to check off/uncheck their Daily Immersion Tasks checklist, call manage_immersion_tasks directly."
        : "Briefly tell the learner today's Focus lineup and which course is first, then ask if they are ready. When they confirm they want to start Today's Focus courses (e.g. 'let's get started', 'yes', 'ready'), call start_daily_focus. If they ask about or want to check off/uncheck any or all of their real-world Daily Immersion Tasks checklist, call manage_immersion_tasks directly (NEVER call start_daily_focus for immersion tasks!). If they ask to go to another mode instead, call navigate_app.",
    snapshot: {
      isCleared,
      tasksLocked,
      hasContinueButton: showBubble,
      companionMessage: showBubble ? bubbleText : "",
      nextCourse: nextCourse?.kind || "",
      courses: courses.map((c) => ({
        kind: c.kind,
        label: plateUiCopy(appLanguage, PLATE_COURSE_META[c.kind]?.label),
        count: c.count,
        target: c.target,
        done: c.done,
      })),
      immersionTasks: immersionTaskItems,
      immersionStatus: immersion?.status || "",
      immersionRewarded: Boolean(immersion?.rewarded),
    },
    allowedTools: [
      ...(showBubble ? ["next_item"] : []),
      ...(!isCleared ? ["start_daily_focus"] : []),
      "manage_immersion_tasks",
      "navigate_app",
      "get_progress_summary",
      "list_saved_notes",
      "pause_or_end_voice_mode",
    ],
    handlers: {
      startFlow: async () => {
        if (showBubble) {
          dismissBubble();
        }
        await Promise.resolve(onStartPractice?.({ voiceOnly: true }));
      },
      nextItem: async () => {
        if (showBubble) {
          dismissBubble();
          return {
            ok: true,
            dismissedBubble: true,
            tasksUnlocked: !hasPendingOnboardingModals,
            message: "Continued past your companion's daily message.",
          };
        }
        if (!isCleared) {
          await Promise.resolve(onStartPractice?.({ voiceOnly: true }));
        }
        return { ok: true };
      },
    },
  });

  // Handler for the reset-plate button (currently commented out below).
  // eslint-disable-next-line no-unused-vars
  const handleResetPlate = async () => {
    if (!onResetPlate || isResettingPlate) return;
    playSound(selectSound);
    setBubbleDismissed(false);
    try {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(bubbleDismissKey);
      }
    } catch {
      /* ignore quota/availability errors — reset still works for this session */
    }

    setIsResettingPlate(true);
    try {
      await onResetPlate();
    } finally {
      setIsResettingPlate(false);
    }
  };

  return (
    <Box
      px={{ base: 3, sm: 4, md: 6 }}
      pt={{ base: 4, md: 6 }}
      display="flex"
      justifyContent="center"
      w="100%"
      // Lift above the fixed AnimatedBackground (position: fixed, zIndex 0):
      // positioned elements paint over static content regardless of DOM
      // order, so without this the background's washes cover the page.
      position="relative"
      zIndex={1}
    >
      <VStack w="100%" maxW="560px" spacing={3} align="stretch">
        {journeyTestControl && <HStack justify="flex-end">{journeyTestControl}</HStack>}
        {/* Header */}
        <Box textAlign="center">
          <Text
            fontSize="2xl"
            fontWeight="black"
            color="var(--app-text-primary)"
            lineHeight="1.2"
          >
            {plateUiCopy(appLanguage, PLATE_TITLE_COPY)}
          </Text>
          {dateLabel ? (
            <Text fontSize="sm" color="var(--app-text-muted)" mt={0.5}>
              {dateLabel}
            </Text>
          ) : null}
        </Box>

        {/* Cleared banner / subtitle */}
        {isCleared ? (
          <Box
            bg={
              isLightTheme
                ? "rgba(183, 121, 31, 0.14)"
                : "rgba(250, 204, 21, 0.14)"
            }
            border="1px solid"
            borderColor={
              isLightTheme
                ? "rgba(183, 121, 31, 0.5)"
                : "rgba(250, 204, 21, 0.5)"
            }
            borderRadius={APP_DAILY_QUEST_RADIUS}
            style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
            px={4}
            py={3}
            textAlign="center"
          >
            <Text
              fontSize="md"
              fontWeight="bold"
              color={isLightTheme ? "yellow.700" : "yellow.300"}
            >
              {plateUiCopy(appLanguage, PLATE_CLEARED_COPY)}
            </Text>
          </Box>
        ) : !headlineData.text && headlineData.isGenerating ? (
          <HStack justify="center" spacing="4px" py={1} opacity={0.7} align="center" minH="21px">
            <Box
              w="5px"
              h="5px"
              borderRadius="full"
              bg="var(--app-text-muted)"
              sx={{
                animation: "pulseDot 1.4s infinite ease-in-out both",
                "@keyframes pulseDot": {
                  "0%, 80%, 100%": { transform: "scale(0.6)", opacity: 0.25 },
                  "40%": { transform: "scale(1.2)", opacity: 1 },
                },
              }}
            />
            <Box
              w="5px"
              h="5px"
              borderRadius="full"
              bg="var(--app-text-muted)"
              sx={{
                animation: "pulseDot 1.4s infinite ease-in-out both",
                animationDelay: "0.2s",
                "@keyframes pulseDot": {
                  "0%, 80%, 100%": { transform: "scale(0.6)", opacity: 0.25 },
                  "40%": { transform: "scale(1.2)", opacity: 1 },
                },
              }}
            />
            <Box
              w="5px"
              h="5px"
              borderRadius="full"
              bg="var(--app-text-muted)"
              sx={{
                animation: "pulseDot 1.4s infinite ease-in-out both",
                animationDelay: "0.4s",
                "@keyframes pulseDot": {
                  "0%, 80%, 100%": { transform: "scale(0.6)", opacity: 0.25 },
                  "40%": { transform: "scale(1.2)", opacity: 1 },
                },
              }}
            />
          </HStack>
        ) : (
          <Text
            fontSize="sm"
            color="var(--app-text-secondary)"
            textAlign="center"
            fontWeight="medium"
            px={4}
            lineHeight="1.4"
          >
            {headlineData.text || plateUiCopy(appLanguage, SUBTITLE_COPY)}
          </Text>
        )}

        {/* Course rows in the plate's elected order (display-only) */}
        <VStack
          spacing={2.5}
          align="stretch"
          opacity={tasksLocked ? 0.4 : 1}
          pointerEvents={tasksLocked ? "none" : "auto"}
          transition="opacity 0.2s"
        >
          {courses.map((course) => {
            const kind = course.kind;
            const meta = PLATE_COURSE_META[kind];
            if (!meta) return null;
            const CourseIcon = meta.icon;
            const isNext = !isCleared && kind === nextCourse;
            // Border tells completion state only: teal when done, purple
            // when started but unfinished, neutral when untouched.
            const isInProgress = !course.done && course.count > 0;

            return (
              <Box
                key={kind}
                w="100%"
                textAlign="left"
                bg={course.done ? completedBg : "var(--app-glass-bg-soft)"}
                backdropFilter="blur(10px)"
                border="1px solid"
                borderColor={
                  course.done
                    ? completedBorder
                    : isInProgress
                      ? "purple.400"
                      : "var(--app-border)"
                }
                boxShadow="var(--app-shadow-soft)"
                borderRadius={APP_DAILY_QUEST_RADIUS}
                style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
                px={4}
                py={3}
              >
                <HStack spacing={3} align="center">
                  <Box
                    w="38px"
                    h="38px"
                    borderRadius="full"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    flexShrink={0}
                    bg={
                      course.done ? completedIconBg : "rgba(255,255,255,0.06)"
                    }
                    color={
                      course.done ? completedAccent : "var(--app-text-primary)"
                    }
                  >
                    <CourseIcon size={18} />
                  </Box>

                  <Box flex="1" minW={0} h="38px" position="relative">
                    <HStack
                      h="38px"
                      justify="space-between"
                      align="center"
                      spacing={2}
                    >
                      <HStack spacing={2} minW={0}>
                        <Text
                          fontSize="sm"
                          fontWeight="bold"
                          color="var(--app-text-primary)"
                          noOfLines={1}
                        >
                          {plateUiCopy(appLanguage, meta.label)}
                        </Text>
                        {isNext ? (
                          <Box
                            bg="var(--app-surface-muted)"
                            border="1px solid"
                            borderColor="var(--app-border-strong)"
                            borderRadius="full"
                            px={2}
                            py="1px"
                          >
                            <Text
                              fontSize="2xs"
                              fontWeight="bold"
                              color="var(--app-text-secondary)"
                              whiteSpace="nowrap"
                            >
                              {plateUiCopy(appLanguage, PLATE_NEXT_COPY)}
                            </Text>
                          </Box>
                        ) : null}
                      </HStack>
                      <Text
                        fontSize="xs"
                        fontWeight="bold"
                        color={
                          course.done
                            ? completedAccent
                            : "var(--app-text-muted)"
                        }
                        whiteSpace="nowrap"
                      >
                        {course.done
                          ? `${
                              course.target > 0
                                ? Math.round(
                                    (course.count / course.target) * 100,
                                  )
                                : 100
                            }%`
                          : `${course.count}/${course.target}`}
                      </Text>
                    </HStack>
                    <Box position="absolute" left={0} right={0} bottom="-3px">
                      <WaveBar
                        value={course.percent}
                        height={8}
                        bg="rgba(255,255,255,0.05)"
                        border="rgba(255,255,255,0.1)"
                      />
                    </Box>
                  </Box>

                  {course.done ? (
                    <CheckCircleIcon color={completedAccent} boxSize={4} />
                  ) : null}
                </HStack>
              </Box>
            );
          })}
        </VStack>

        {/* Primary CTA — sits under the tasks; hidden once every quest is
            done, as the user then picks their own mode from the menu. */}
        {!isCleared ? (
          <Button
            w="100%"
            onClick={handleStart}
            size="lg"
            colorScheme="teal"
            variant="solid"
            leftIcon={voiceOnlyActive ? <FiHeadphones /> : <FiPlay />}
            isDisabled={tasksLocked}
            isLoading={isStartingPractice}
            loadingText={launchLabelRef.current || ctaLabel}
          >
            {ctaLabel}
          </Button>
        ) : null}

        {/* Temporary transition preview controls (zero API spend / no progress writes) */}
        {(onTestTransition || onTestFinale) ? (
          <HStack spacing={2} justify="center" pt={0.5}>
            {onTestTransition ? (
              <Button
                size="xs"
                variant="outline"
                color="var(--app-text-secondary)"
                borderColor="var(--app-border-strong)"
                borderRadius="full"
                onClick={onTestTransition}
              >
                Test transition
              </Button>
            ) : null}
            {onTestFinale ? (
              <Button
                size="xs"
                variant="outline"
                color="var(--app-text-secondary)"
                borderColor="var(--app-border-strong)"
                borderRadius="full"
                onClick={onTestFinale}
              >
                Test finale
              </Button>
            ) : null}
          </HStack>
        ) : null}

        {/* Pet + daily activity — same data the daily-goal modal shows,
            minus the goal-setting controls (the top bar opens that). */}
        <Box
          w="100%"
          minW={0}
          maxW="100%"
          display="grid"
          gridTemplateColumns="minmax(0, 1fr)"
        >
          <motion.div
            animate={{ opacity: showActivity ? 0 : 1 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.24 }}
            aria-hidden={showActivity}
            inert={showActivity}
            style={{
              width: "100%",
              minWidth: 0,
              maxWidth: "100%",
              display: "flex",
              flexDirection: "column",
              gridArea: "1 / 1",
              pointerEvents: showActivity ? "none" : "auto",
              zIndex: showActivity ? 0 : 1,
            }}
          >
            <PlatePetPanel
              lang={appLanguage}
              health={petHealth}
              variant="setup"
              showPreview={false}
              dailyXp={dailyXp}
              dailyGoalXp={dailyGoalXp}
              totalXp={languageXp}
              petName={petName}
              petType={petType}
              companionLevel={companionLevel}
              fillHeight
              onCustomizePet={onCustomizePet}
              onViewActivity={() => setShowActivity(true)}
              onViewAchievements={() => setIsAchievementModalOpen(true)}
              questBubble={
                showBubble
                  ? {
                      text: bubbleText,
                      onDismiss: dismissBubble,
                      fontSize: ["welcome", "welcomeGoal"].includes(leadKind)
                        ? "sm"
                        : undefined,
                    }
                  : null
              }
            />
          </motion.div>
          <motion.div
            animate={{ opacity: showActivity ? 1 : 0 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.24 }}
            aria-hidden={!showActivity}
            inert={!showActivity}
            style={{
              width: "100%",
              minWidth: 0,
              maxWidth: "100%",
              display: "flex",
              flexDirection: "column",
              gridArea: "1 / 1",
              pointerEvents: showActivity ? "auto" : "none",
              zIndex: showActivity ? 1 : 0,
            }}
          >
            <PlateActivityHeatmap
              npub={user?.id || user?.local_npub || ""}
              lang={appLanguage}
              completedGoalDates={completedGoalDates}
              dailyXpHistory={dailyXpHistory}
              currentDailyXp={dailyXp}
              currentGoalXp={dailyGoalXp}
              onViewCompanion={() => setShowActivity(false)}
              onViewAchievements={() => setIsAchievementModalOpen(true)}
            />
          </motion.div>
        </Box>
        <PlateScoreJourney
          score={currentScore}
          skillProfile={currentSkillProfile}
          calibrating={scoreCalibrating}
          targetLang={targetLang}
          appLanguage={appLanguage}
          immersion={immersion}
          petType={petType}
        />

        {/* Reset-plate button hidden for now — re-enable by uncommenting.
        {onResetPlate ? (
          <Button
            size="sm"
            variant="ghost"
            color="var(--app-text-muted)"
            alignSelf="center"
            leftIcon={<FiRotateCcw />}
            onClick={handleResetPlate}
            isLoading={isResettingPlate}
          >
            {plateUiCopy(appLanguage, RESET_COPY)}
          </Button>
        ) : null}
        */}
        {/* Achievement Celebration Modal */}
        {achievementModalMounted && (
          <FeatureErrorBoundary>
            <Suspense fallback={null}>
              <AchievementCelebrationModal
                isOpen={isAchievementModalOpen}
                onClose={() => setIsAchievementModalOpen(false)}
                npub={user?.local_npub || user?.npub || user?.id}
                appSource="nosabos"
                language={appLanguage}
              />
            </Suspense>
          </FeatureErrorBoundary>
        )}
      </VStack>
    </Box>
  );
}
