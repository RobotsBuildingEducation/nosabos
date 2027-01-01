import { awardXp } from "../utils/utils";
import { isContentUnlockedByPlacement } from "../utils/proficiencyPlacement.js";
import useGoalFocusStore from "../hooks/useGoalFocusStore";
import {
  noteHandsFreeHandAction,
  useHandsFreeVoiceAdapter,
} from "../hooks/useHandsFreeVoiceStore";
import { buildFlashcardDeckVoiceState } from "../utils/flashcardVoice";
import {
  currentGoalFocus,
  recordGoalAttempt,
  recordLearningEvidence,
} from "../utils/learningIntelligence";
import {
  getGoalFlashcards,
  practiceArtifact,
  practiceArtifactKey,
  savePracticeOutcome,
} from "../utils/focusedPracticeDecks";
import { goalCopy } from "../utils/learningGoalCopy";
import {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
import {
  Box,
  VStack,
  HStack,
  Text,
} from "@chakra-ui/react";
import { useToast } from "../paperIcons/chakra";
import { DeckTile, DeckSection as SharedDeckSection, DashboardStat } from "./DeckParts";
import { motion, AnimatePresence } from "framer-motion";
import { RiArrowDownLine, RiCheckLine } from "../paperIcons";
import {
  loadAllFlashcards,
  loadFlashcardsForLevel,
  loadFlashcardsForLevels,
  loadRelevantFlashcards,
} from "../data/flashcards/index.js";
import { getConceptText } from "../data/flashcards/common";
import FlashcardPractice from "./FlashcardPractice";
import { WaveBar } from "./WaveBar";
import { translations } from "../utils/translation";
import { getLanguageXp } from "../utils/progressTracking";
import {
  completeRepairFocus,
  getOrBuildRepairDeck,
} from "../utils/companionMemory";
import { repairCopy } from "../utils/companionMemoryCopy";
import useRepairFocusStore, { currentRepairFocus } from "../hooks/useRepairFocusStore";
import useSoundSettings from "../hooks/useSoundSettings";
import useModalStore from "../hooks/useModalStore";
import useUserStore from "../hooks/useUserStore";
import { selectSound } from "../constants/sounds";
import { getFlashcardDailyTarget } from "../utils/dailyQuestTargets";
import {
  extractProgressCefrLevels,
  pickNextFlashcardForFocus,
} from "../utils/focusFlow";
import { mergeFlashcardActivityCounts } from "../utils/flashcardActivity.js";
import {
  FLASHCARD_REVIEW_STATES,
  FLASHCARD_SCHEDULER_STATES,
  formatAbsoluteReviewTime,
  getFlashcardReviewSnapshot,
  getLocalDayKey,
} from "../utils/flashcardReview";
import {
  DEFAULT_SUPPORT_LANGUAGE,
  normalizeSupportLanguage,
} from "../constants/languages";
import { APP_SQUIRCLE_SHAPE } from "../theme";

const MotionBox = motion(Box);
const EMPTY_PROGRESS = {};
const APP_SURFACE = "var(--app-surface)";
const APP_SURFACE_ELEVATED = "var(--app-surface-elevated)";
const APP_SURFACE_MUTED = "var(--app-surface-muted)";
const APP_BORDER = "var(--app-border)";
const APP_TEXT_PRIMARY = "var(--app-text-primary)";
const APP_TEXT_SECONDARY = "var(--app-text-secondary)";
const APP_SHADOW = "var(--app-shadow-soft)";
const APP_SQUIRCLE_STYLE = { cornerShape: APP_SQUIRCLE_SHAPE };

const getAppLanguage = () => {
  if (typeof window !== "undefined") {
    return normalizeSupportLanguage(
      localStorage.getItem("appLanguage"),
      DEFAULT_SUPPORT_LANGUAGE,
    );
  }
  return DEFAULT_SUPPORT_LANGUAGE;
};

const getTranslation = (key, params = {}) => {
  const lang = getAppLanguage();
  const dict = translations[lang] ?? translations.en;
  const raw = dict[key] || key;
  if (typeof raw !== "string") return raw;
  return raw.replace(/\{(\w+)\}/g, (_, token) =>
    params[token] != null ? String(params[token]) : `{${token}}`,
  );
};

const getEffectiveCardLanguage = (supportLang) => {
  const appLang = getAppLanguage();
  const normalizedSupportLang = normalizeSupportLanguage(supportLang, appLang);
  if (supportLang && normalizedSupportLang !== "en") {
    return normalizedSupportLang;
  }
  return appLang;
};

function buildFallbackActivityMap(progressMap = {}) {
  return Object.values(progressMap).reduce((accumulator, progress) => {
    const dayKey = getLocalDayKey(
      progress?.lastReviewedAt || progress?.completedAt,
    );
    if (!dayKey) return accumulator;

    accumulator[dayKey] = (accumulator[dayKey] || 0) + 1;
    return accumulator;
  }, {});
}

function buildOptimisticActivityMap(localProgressOverrides = {}) {
  return Object.values(localProgressOverrides).reduce(
    (accumulator, progress) => {
      const dayKey = progress.activityDayKey || getLocalDayKey(
        progress?.lastReviewedAt || progress?.completedAt,
      );
      if (!dayKey) return accumulator;
      accumulator[dayKey] = Math.max(accumulator[dayKey] || 0, Number(progress.activityCountAfterReview) || 0);
      return accumulator;
    },
    {},
  );
}

function sortByReviewDate(cardA, cardB, reviewSnapshotMap) {
  const aTime =
    reviewSnapshotMap.get(cardA.id)?.nextReviewDate?.getTime?.() ?? Number.MIN_SAFE_INTEGER;
  const bTime =
    reviewSnapshotMap.get(cardB.id)?.nextReviewDate?.getTime?.() ?? Number.MIN_SAFE_INTEGER;
  return aTime - bTime;
}

function getWeaknessScore(snapshot) {
  return (
    snapshot.lapseCount * 6 +
    (snapshot.reviewState === FLASHCARD_REVIEW_STATES.DUE ? 4 : 0) +
    (6 - snapshot.masteryStage) * 2 -
    snapshot.consecutiveCorrect
  );
}

function isWeakCardSnapshot(snapshot) {
  if (!snapshot) return false;
  if (snapshot.reviewState !== FLASHCARD_REVIEW_STATES.SCHEDULED) return false;
  return getWeaknessScore(snapshot) >= 6;
}

function DeckSection({ supportLang, ...props }) {
  return <SharedDeckSection {...props} getTitle={card => getConceptText(card, getEffectiveCardLanguage(supportLang))} />;
}

export default function FlashcardSkillTree({
  userProgress = { flashcards: {} },
  onStartFlashcard,
  onRandomPractice,
  targetLang = "es",
  supportLang = "en",
  activeCEFRLevel = null,
  placementLevel = null,
  pauseMs = 2000,
  isActive = true,
  isProgressReady = true,
  dailyPlateSnapshot = null,
  plateSessionActive = false,
}) {
  const toast = useToast();
  // Practice modal lives in useModalStore so tapping a card doesn't
  // re-render this 1,500-line FlashcardSkillTree before the modal opens.
  // The modal subscribes via FlashcardPracticeGate at the bottom of render.
  const openFlashcardPractice = useModalStore((s) => s.openFlashcardPractice);
  const closeFlashcardPractice = useModalStore((s) => s.closeFlashcardPractice);
  const [localProgressOverrides, setLocalProgressOverrides] = useState({});
  const progressOwner = useUserStore((s) => s.user?.local_npub || s.user?.npub || s.user?.id || "");
  const [flashcardData, setFlashcardData] = useState([]);
  const [isLoadingFlashcards, setIsLoadingFlashcards] = useState(true);
  const [loadedFlashcardDataKey, setLoadedFlashcardDataKey] = useState("");
  const [isReady, setIsReady] = useState(false);
  const requestedFlashcardDataKey = activeCEFRLevel
    ? `${targetLang}:${activeCEFRLevel}`
    : `${targetLang}:relevant`;

  const playSound = useSoundSettings((state) => state.playSound);
  const appLanguage = getAppLanguage();

  const languageXp = useMemo(
    () => getLanguageXp(userProgress, targetLang),
    [userProgress, targetLang],
  );

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setIsReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    setLocalProgressOverrides({});
  }, [targetLang, progressOwner]);

  useEffect(() => {
    if (!isActive) return undefined;
    if (loadedFlashcardDataKey === requestedFlashcardDataKey) {
      setIsLoadingFlashcards(false);
      return undefined;
    }

    let isMounted = true;

    async function loadFlashcards() {
      setIsLoadingFlashcards(true);

      try {
        const relevantFlashcards = activeCEFRLevel
          ? await loadFlashcardsForLevel(activeCEFRLevel)
          : await loadRelevantFlashcards(userProgress);

        if (isMounted && relevantFlashcards.length > 0) {
          const filteredFlashcards = activeCEFRLevel
            ? relevantFlashcards.filter((card) => card.cefrLevel === activeCEFRLevel)
            : relevantFlashcards;

          if (filteredFlashcards.length === 0 && activeCEFRLevel) {
            const levelFlashcards = await loadFlashcardsForLevel(activeCEFRLevel);
            if (isMounted) {
              setFlashcardData(levelFlashcards);
            }
          } else {
            setFlashcardData(filteredFlashcards);
          }
        } else if (isMounted) {
          const fallbackFlashcards = activeCEFRLevel
            ? await loadFlashcardsForLevel(activeCEFRLevel)
            : await loadAllFlashcards();
          if (isMounted) {
            setFlashcardData(fallbackFlashcards);
          }
        }
      } catch (error) {
        console.error("Error loading flashcards:", error);
        if (isMounted) {
          setFlashcardData([]);
        }
      } finally {
        if (isMounted) {
          setLoadedFlashcardDataKey(requestedFlashcardDataKey);
          setIsLoadingFlashcards(false);
        }
      }
    }

    loadFlashcards();

    return () => {
      isMounted = false;
    };
  }, [
    activeCEFRLevel,
    isActive,
    loadedFlashcardDataKey,
    requestedFlashcardDataKey,
    userProgress,
  ]);

  const isFlashcardViewReady =
    !isLoadingFlashcards &&
    isProgressReady &&
    loadedFlashcardDataKey === requestedFlashcardDataKey;

  // Cards the learner earned outside the predefined library — their
  // definitions ride on the progress docs (a repair-deck card stores itself
  // on first answer; see persistFlashcardReview in App). Merged after the
  // library so they join the queues with normal SRS scheduling.
  const customDeckCards = useMemo(() => {
    const knownIds = new Set(flashcardData.map((card) => card.id));
    return Object.values(userProgress.flashcards || EMPTY_PROGRESS)
      .map((progress) => progress?.card)
      .filter(
        (def) => def && def.id && def.concept && !knownIds.has(def.id),
      );
  }, [flashcardData, userProgress.flashcards]);

  const deckData = useMemo(
    () =>
      customDeckCards.length
        ? [...flashcardData, ...customDeckCards]
        : flashcardData,
    [customDeckCards, flashcardData],
  );

  // Daily Quest repair step routed here: build (or restore) the small
  // generated deck around the weak spot. Answering every card banks the step.
  const repairFocus = useRepairFocusStore((s) => s.focus);
  const goalFocus = useGoalFocusStore(s => s.focus);
  const activePracticeFocus = currentGoalFocus("flashcards") || (repairFocus?.surface === "flashcards" ? currentRepairFocus() : null);
  const [repairDeck, setRepairDeck] = useState([]);
  const [isLoadingRepairDeck, setIsLoadingRepairDeck] = useState(false);
  useEffect(() => {
    if (
      !isActive ||
      !activePracticeFocus ||
      // A step routed for another language is stale on this surface.
      String(activePracticeFocus.targetLang || "").toLowerCase() !==
        String(targetLang || "").toLowerCase()
    ) {
      setRepairDeck([]);
      setIsLoadingRepairDeck(false);
      return undefined;
    }
    let alive = true;
    setIsLoadingRepairDeck(true);
    (activePracticeFocus.blueprint
      ? getGoalFlashcards(activePracticeFocus)
      : practiceArtifact(activePracticeFocus, "flashcards", () => getOrBuildRepairDeck({ focus: activePracticeFocus })))
      .then((artifact) => {
        if (!alive) return;
        setRepairDeck(artifact.cards);
        setLocalProgressOverrides(previous => ({ ...previous, ...Object.fromEntries(Object.entries(artifact.outcomes || {}).map(([id, outcome]) => [id, { completed: outcome.success }])) }));
      })
      .catch(() => {
        if (alive) setRepairDeck([]);
      })
      .finally(() => {
        if (alive) setIsLoadingRepairDeck(false);
      });
    return () => {
      alive = false;
    };
  }, [activePracticeFocus, goalFocus, isActive, targetLang]);

  // A repair card is answered once its progress exists (persisted doc, or the
  // instant local override written on completion).
  const isRepairCardAnswered = useCallback(
    (card) =>
      localProgressOverrides[card.id]?.completed === true || userProgress.flashcards?.[card.id]?.completed === true,
    [localProgressOverrides, userProgress.flashcards],
  );
  const repairAnsweredCount = useMemo(
    () => repairDeck.filter(isRepairCardAnswered).length,
    [isRepairCardAnswered, repairDeck],
  );

  // All cards answered → complete the repair step exactly once (the focus
  // clears, which also hides the repair rail; the answered cards live on in
  // the main deck via customDeckCards).
  const repairDeckCompletedRef = useRef("");
  useEffect(() => {
    if (!isActive || !activePracticeFocus || activePracticeFocus.blueprint || !repairDeck.length) return;
    if (repairAnsweredCount < repairDeck.length) return;
    const onceKey = repairDeck[0]?.id || "repair-deck";
    if (repairDeckCompletedRef.current === onceKey) return;
    repairDeckCompletedRef.current = onceKey;
    void completeRepairFocus({ success: true, support: "prompted", observation: `Correct recall of ${repairDeck.map(c => c.concept?.[targetLang]).filter(Boolean).join("; ")}; recall only, not independent production.` });
  }, [activePracticeFocus, isActive, repairAnsweredCount, repairDeck, targetLang]);

  // Goal recall is a fixed three-card modality. Completing all three cards
  // advances the Goal bundle once; individual cards still feed durable goal
  // memory without prematurely finishing the modality.
  const goalDeckCompletedRef = useRef("");
  useEffect(() => {
    if (
      !isActive ||
      !activePracticeFocus?.blueprint ||
      !repairDeck.length ||
      repairAnsweredCount < 3
    )
      return;
    const onceKey = practiceArtifactKey(activePracticeFocus, "flashcards");
    if (goalDeckCompletedRef.current === onceKey) return;
    goalDeckCompletedRef.current = onceKey;
    void recordGoalAttempt(activePracticeFocus, {
      id: `flashcards:${onceKey}`,
      success: true,
      support: "prompted",
      domain: "recall",
      observation: `Completed three goal-specific recall cards: ${repairDeck
        .map((card) => card.concept?.[targetLang])
        .filter(Boolean)
        .join("; ")}`,
    });
  }, [
    activePracticeFocus,
    isActive,
    repairAnsweredCount,
    repairDeck,
    targetLang,
  ]);

  const effectiveProgressMap = useMemo(() => {
    const map = {};

    deckData.forEach((card) => {
      map[card.id] = {
        ...(userProgress.flashcards?.[card.id] || EMPTY_PROGRESS),
        ...(localProgressOverrides[card.id] || EMPTY_PROGRESS),
      };
    });

    return map;
  }, [deckData, localProgressOverrides, userProgress.flashcards]);

  const reviewSnapshotMap = useMemo(() => {
    const map = new Map();
    deckData.forEach((card) => {
      map.set(card.id, getFlashcardReviewSnapshot(effectiveProgressMap[card.id]));
    });
    return map;
  }, [effectiveProgressMap, deckData]);

  const completedCards = useMemo(
    () => deckData.filter((card) => reviewSnapshotMap.get(card.id)?.completed),
    [deckData, reviewSnapshotMap],
  );

  const dueCards = useMemo(
    () =>
      deckData
        .filter(
          (card) =>
            reviewSnapshotMap.get(card.id)?.reviewState ===
            FLASHCARD_REVIEW_STATES.DUE,
        )
        .sort((a, b) => sortByReviewDate(a, b, reviewSnapshotMap)),
    [deckData, reviewSnapshotMap],
  );

  const newCards = useMemo(
    () =>
      deckData.filter(
        (card) =>
          reviewSnapshotMap.get(card.id)?.schedulerState ===
          FLASHCARD_SCHEDULER_STATES.NEW,
      ),
    [deckData, reviewSnapshotMap],
  );

  const learningCards = useMemo(
    () =>
      deckData
        .filter(
          (card) =>
            reviewSnapshotMap.get(card.id)?.reviewState ===
            FLASHCARD_REVIEW_STATES.LEARNING,
        )
        .sort((a, b) => sortByReviewDate(a, b, reviewSnapshotMap)),
    [deckData, reviewSnapshotMap],
  );

  const scheduledCards = useMemo(
    () =>
      deckData
        .filter(
          (card) =>
            reviewSnapshotMap.get(card.id)?.reviewState ===
            FLASHCARD_REVIEW_STATES.SCHEDULED,
        )
        .sort((a, b) => sortByReviewDate(a, b, reviewSnapshotMap)),
    [deckData, reviewSnapshotMap],
  );

  const weakCards = useMemo(
    () =>
      scheduledCards
        .filter((card) => isWeakCardSnapshot(reviewSnapshotMap.get(card.id)))
        .sort((cardA, cardB) => {
          const aScore = getWeaknessScore(reviewSnapshotMap.get(cardA.id));
          const bScore = getWeaknessScore(reviewSnapshotMap.get(cardB.id));

          if (aScore === bScore) {
            return sortByReviewDate(cardA, cardB, reviewSnapshotMap);
          }

          return bScore - aScore;
        })
        .slice(0, 6),
    [reviewSnapshotMap, scheduledCards],
  );

  const weakCardIds = useMemo(
    () => new Set(weakCards.map((card) => card.id)),
    [weakCards],
  );

  const remainingScheduledCards = useMemo(
    () => scheduledCards.filter((card) => !weakCardIds.has(card.id)),
    [scheduledCards, weakCardIds],
  );

  const firstNewCard = newCards[0] || null;
  const firstNewCardIndex = firstNewCard
    ? deckData.findIndex((card) => card.id === firstNewCard.id)
    : -1;

  const fallbackActivityMap = useMemo(
    () => buildFallbackActivityMap(userProgress.flashcards || EMPTY_PROGRESS),
    [userProgress.flashcards],
  );

  const optimisticActivityMap = useMemo(
    () => buildOptimisticActivityMap(localProgressOverrides),
    [localProgressOverrides],
  );

  const dailyActivityMap = useMemo(() => mergeFlashcardActivityCounts(
    userProgress.flashcardActivity,
    fallbackActivityMap,
    optimisticActivityMap,
  ), [
    fallbackActivityMap,
    optimisticActivityMap,
    userProgress.flashcardActivity,
  ]);

  const currentUser = useUserStore((s) => s.user);

  const effectiveDailyTarget = useMemo(() => {
    return getFlashcardDailyTarget({
      plateSnapshot: dailyPlateSnapshot,
      user: currentUser,
      langKey: targetLang,
      dayKey: getLocalDayKey(new Date()),
    });
  }, [dailyPlateSnapshot, currentUser, targetLang]);

  const reviewedTodayCount = useMemo(
    () => Number(dailyActivityMap[getLocalDayKey(new Date())]) || 0,
    [dailyActivityMap],
  );

  const dailyProgressPct = effectiveDailyTarget > 0
    ? Math.round((reviewedTodayCount / effectiveDailyTarget) * 100)
    : 0;

  const getNextReviewNote = useCallback(
    (snapshot) => {
      const time = formatAbsoluteReviewTime(
        snapshot?.nextReviewDate,
        appLanguage,
      );
      if (!time) return "";
      return `${getTranslation("flashcard_next_review_label")}\n${time}`;
    },
    [appLanguage],
  );

  const getWeakCardNote = useCallback(
    (snapshot) => {
      const time = formatAbsoluteReviewTime(
        snapshot?.nextReviewDate,
        appLanguage,
      );
      if (!time) return "";
      return `${getTranslation("flashcard_next_review_label")}\n${time}`;
    },
    [appLanguage],
  );

  const getCardStatus = useCallback(
    (card) => {
      const snapshot = reviewSnapshotMap.get(card.id);

      if (snapshot?.reviewState === FLASHCARD_REVIEW_STATES.DUE) {
        return "due";
      }

      if (!snapshot?.completed && card.id === firstNewCard?.id) {
        return "active";
      }

      if (!snapshot?.completed && isContentUnlockedByPlacement(placementLevel, card.cefrLevel || activeCEFRLevel)) {
        return "active";
      }

      if (!snapshot?.completed) {
        const cardIndex = deckData.findIndex(
          (entry) => entry.id === card.id,
        );
        return firstNewCardIndex !== -1 && cardIndex > firstNewCardIndex
          ? "locked"
          : "active";
      }

      if (snapshot.reviewState === FLASHCARD_REVIEW_STATES.LEARNING) {
        return "learning";
      }

      return "scheduled";
    },
    [firstNewCard, firstNewCardIndex, deckData, reviewSnapshotMap, placementLevel, activeCEFRLevel],
  );

  // Cross-level SRS pool for Today's Focus: load any other CEFR levels where
  // the learner already has flashcard progress so due, learning/relearning,
  // and weak SRS cards from earlier levels are never missed.
  const crossLevelSrsLevels = useMemo(() => {
    if (!plateSessionActive) return [];
    return extractProgressCefrLevels(userProgress.flashcards).filter(
      (lvl) => !activeCEFRLevel || lvl !== activeCEFRLevel,
    );
  }, [plateSessionActive, userProgress.flashcards, activeCEFRLevel]);
  const crossLevelSrsLevelsKey = crossLevelSrsLevels.join(",");
  const [crossLevelSrsCards, setCrossLevelSrsCards] = useState([]);
  const [loadedCrossLevelSrsKey, setLoadedCrossLevelSrsKey] = useState("");

  useEffect(() => {
    if (!plateSessionActive || !isActive || !crossLevelSrsLevelsKey) {
      setCrossLevelSrsCards([]);
      setLoadedCrossLevelSrsKey(crossLevelSrsLevelsKey);
      return undefined;
    }
    if (loadedCrossLevelSrsKey === crossLevelSrsLevelsKey) return undefined;
    let alive = true;
    loadFlashcardsForLevels(crossLevelSrsLevels)
      .then((cards) => {
        if (!alive) return;
        setCrossLevelSrsCards(Array.isArray(cards) ? cards : []);
        setLoadedCrossLevelSrsKey(crossLevelSrsLevelsKey);
      })
      .catch(() => {
        if (!alive) return;
        setCrossLevelSrsCards([]);
        setLoadedCrossLevelSrsKey(crossLevelSrsLevelsKey);
      });
    return () => {
      alive = false;
    };
  }, [
    plateSessionActive,
    isActive,
    crossLevelSrsLevels,
    crossLevelSrsLevelsKey,
    loadedCrossLevelSrsKey,
  ]);

  const isCrossLevelSrsReady =
    !plateSessionActive ||
    !crossLevelSrsLevelsKey ||
    loadedCrossLevelSrsKey === crossLevelSrsLevelsKey;

  const focusSrsPools = useMemo(() => {
    if (!crossLevelSrsCards.length) {
      return {
        progressMap: effectiveProgressMap,
        snapshotMap: reviewSnapshotMap,
        dueCards,
        learningCards,
        weakCards,
        scheduledCards,
      };
    }

    const mergedById = new Map();
    deckData.forEach((card) => {
      if (card?.id) mergedById.set(card.id, card);
    });
    crossLevelSrsCards.forEach((card) => {
      if (card?.id && !mergedById.has(card.id)) mergedById.set(card.id, card);
    });

    const progressMap = { ...effectiveProgressMap };
    const snapshotMap = new Map(reviewSnapshotMap);
    const mergedDue = [];
    const mergedLearning = [];
    const mergedScheduled = [];

    mergedById.forEach((card) => {
      if (!progressMap[card.id]) {
        progressMap[card.id] = {
          ...(userProgress.flashcards?.[card.id] || EMPTY_PROGRESS),
          ...(localProgressOverrides[card.id] || EMPTY_PROGRESS),
        };
      }
      let snap = snapshotMap.get(card.id);
      if (!snap) {
        snap = getFlashcardReviewSnapshot(progressMap[card.id]);
        snapshotMap.set(card.id, snap);
      }
      if (snap.reviewState === FLASHCARD_REVIEW_STATES.DUE) {
        mergedDue.push(card);
      } else if (snap.reviewState === FLASHCARD_REVIEW_STATES.LEARNING) {
        mergedLearning.push(card);
      } else if (snap.reviewState === FLASHCARD_REVIEW_STATES.SCHEDULED) {
        mergedScheduled.push(card);
      }
    });

    const mergedWeak = mergedScheduled.filter((card) =>
      isWeakCardSnapshot(snapshotMap.get(card.id)),
    );

    return {
      progressMap,
      snapshotMap,
      dueCards: mergedDue,
      learningCards: mergedLearning,
      weakCards: mergedWeak,
      scheduledCards: mergedScheduled,
    };
  }, [
    crossLevelSrsCards,
    deckData,
    dueCards,
    effectiveProgressMap,
    learningCards,
    localProgressOverrides,
    reviewSnapshotMap,
    scheduledCards,
    userProgress.flashcards,
    weakCards,
  ]);

  const openPracticeCard = useCallback(
    (card, practiceMode, practiceStatus = null) => {
      if (!card) return;

      const reviewProgress =
        effectiveProgressMap[card.id] ||
        focusSrsPools.progressMap[card.id] ||
        EMPTY_PROGRESS;
      const reviewSnapshot =
        reviewSnapshotMap.get(card.id) ||
        focusSrsPools.snapshotMap.get(card.id);

      // Flip the store first so the modal can start opening on the next
      // paint; fire the sound after (its sync portion still costs us a few ms).
      openFlashcardPractice(
        {
          ...card,
          reviewProgress,
          reviewState: reviewSnapshot?.reviewState,
          practiceStatus,
        },
        practiceMode === "review",
      );
      void playSound(selectSound);
    },
    [
      effectiveProgressMap,
      focusSrsPools.progressMap,
      focusSrsPools.snapshotMap,
      openFlashcardPractice,
      playSound,
      reviewSnapshotMap,
    ],
  );

  const handleCardClick = useCallback(
    (card, status) => {
      if (status === "active" || status === "due") {
        noteHandsFreeHandAction("Opened a flashcard");
      }
      if (status === "active") {
        openPracticeCard(card, "learn", "active");
      }

      if (status === "due") {
        openPracticeCard(card, "review", "due");
      }
    },
    [openPracticeCard],
  );

  const userDismissedFocusCardsRef = useRef(false);
  const [focusCardsDismissed, setFocusCardsDismissed] = useState(false);
  // Today's Focus has opened a card on this visit: from here on the deck is
  // only the backdrop between cards (the next card, or the course hand-off).
  const [focusCardsFlowed, setFocusCardsFlowed] = useState(false);
  const lastCompletedCardIdRef = useRef(null);
  const sessionReviewedIdsRef = useRef(new Set());
  const sessionWeakReviewedCountRef = useRef(0);
  const [focusAdvanceTick, setFocusAdvanceTick] = useState(0);

  // Reset the manual-dismiss latch & session SRS memory whenever the learner
  // freshly enters the flashcards surface during a Today's Focus session.
  useEffect(() => {
    if (isActive && plateSessionActive) {
      userDismissedFocusCardsRef.current = false;
      setFocusCardsDismissed(false);
      setFocusCardsFlowed(false);
      lastCompletedCardIdRef.current = null;
      sessionReviewedIdsRef.current = new Set();
      sessionWeakReviewedCountRef.current = 0;
    }
  }, [isActive, plateSessionActive, targetLang]);

  const handleComplete = useCallback(
    async (card) => {
      if (!card?.id) return;
      lastCompletedCardIdRef.current = card.id;
      sessionReviewedIdsRef.current.add(card.id);
      if (card.practiceStatus === "weak") {
        sessionWeakReviewedCountRef.current += 1;
      } else if (card.practiceStatus === "active") {
        // Interleaved a new card — reset weak streak so weak reinforcement resumes naturally.
        sessionWeakReviewedCountRef.current = 0;
      }
      if (card.isGoal || card.isRepair) {
        try {
        const focus = card.isGoal ? currentGoalFocus("flashcards") : currentRepairFocus();
        if (!focus) return;
        const success = card.reviewOutcome ? ["good", "easy"].includes(card.reviewOutcome) : card.reviewPatch?.completed === true;
        await savePracticeOutcome(focus, "flashcards", card, success, "prompted");
        if (card.isGoal) await recordLearningEvidence({ npub: focus.npub, targetLang, kind: "goal", event: {
          id: `recall:${card.id}:${success}`, goalId: focus.blueprint.goalId, target: card.concept?.[targetLang] || focus.blueprint.objective,
          mode: "flashcards", domain: "recall", support: "prompted", success, observation: `${success ? "Correct" : "Unsuccessful"} recall; not independent production`, expectedAnswer: card.concept?.[targetLang] || "",
        } });
        if (success) await awardXp(focus.npub, 2, targetLang, card.isGoal ? "goalFlashcards" : "repairFlashcards");
        setLocalProgressOverrides(previous => ({ ...previous, [card.id]: { completed: success } }));
        closeFlashcardPractice();
        if (plateSessionActive) setFocusAdvanceTick((n) => n + 1);
        } catch (error) { toast({ title: "Could not save practice. Please try again.", description: error.message, status: "error" }); }
        return;
      }

      const activityDayKey = getLocalDayKey(card.reviewPatch?.lastReviewedAt || card.reviewPatch?.updatedAt || new Date());
      const activityCountAfterReview = (Number(dailyActivityMap[activityDayKey]) || 0) + 1;
      setLocalProgressOverrides((current) => ({
        ...current,
        [card.id]: {
          ...(current[card.id] || EMPTY_PROGRESS),
          ...(card.reviewPatch || EMPTY_PROGRESS),
          completed: card.reviewPatch?.completed === true,
          activityDayKey,
          activityCountAfterReview,
        },
      }));

      // Read isReviewSession from the store at fire-time so the callback
      // doesn't need to subscribe (which would re-render this component
      // whenever a card was opened).
      const isReview = useModalStore.getState().isReviewSession;
      if (isReview) {
        onRandomPractice?.(card);
      } else {
        onStartFlashcard?.(card);
      }

      closeFlashcardPractice();
      if (plateSessionActive) setFocusAdvanceTick((n) => n + 1);
    },
    [closeFlashcardPractice, onRandomPractice, onStartFlashcard, plateSessionActive, targetLang, toast, dailyActivityMap],
  );

  const handleClosePractice = useCallback(() => {
    if (plateSessionActive) {
      userDismissedFocusCardsRef.current = true;
      setFocusCardsDismissed(true);
    }
    closeFlashcardPractice();
  }, [closeFlashcardPractice, plateSessionActive]);

  const openNextStandaloneFlashcard = useCallback(() => {
    const pick = pickNextFlashcardForFocus({
      activePracticeFocus: null,
      repairDeck: [],
      isRepairCardAnswered: () => false,
      dueCards: dueCards || [],
      learningCards: learningCards || [],
      newCards: newCards || [],
      weakCards: weakCards || [],
      scheduledCards: scheduledCards || [],
      deckData: deckData || [],
      reviewSnapshotMap,
      getCardStatus,
      excludeCardId: lastCompletedCardIdRef.current,
      sessionReviewedIds: sessionReviewedIdsRef.current,
      sessionWeakReviewedCount: sessionWeakReviewedCountRef.current,
    });
    const fallbackCard = pick?.card || firstNewCard || dueCards?.[0] || deckData?.[0];
    if (!fallbackCard) return false;
    openPracticeCard(
      fallbackCard,
      pick?.practiceMode || (dueCards?.length ? "review" : "learn"),
      pick?.practiceStatus || null,
    );
    return true;
  }, [
    deckData,
    dueCards,
    firstNewCard,
    getCardStatus,
    learningCards,
    newCards,
    openPracticeCard,
    reviewSnapshotMap,
    scheduledCards,
    weakCards,
  ]);

  // Today's Focus still has cards for this screen to open by itself (same
  // conditions as the auto-open effect below): the deck is only a backdrop.
  const focusReviewCourse = dailyPlateSnapshot?.byKind?.review;
  const focusFlowWantsCard =
    plateSessionActive &&
    (activePracticeFocus
      ? isLoadingRepairDeck ||
        (repairDeck.length > 0 &&
          repairAnsweredCount <
            (activePracticeFocus.blueprint
              ? Math.min(3, repairDeck.length)
              : repairDeck.length))
      : Boolean(focusReviewCourse) &&
        !focusReviewCourse.done &&
        reviewedTodayCount < effectiveDailyTarget);

  // Today's Focus card closed by hand: pick up the focus flow where it was.
  const resumeFocusCards = useCallback(() => {
    userDismissedFocusCardsRef.current = false;
    setFocusCardsDismissed(false);
    setFocusAdvanceTick((n) => n + 1);
    return true;
  }, []);

  const deckVoice = buildFlashcardDeckVoiceState({
    isViewReady: isFlashcardViewReady,
    waitingForFocusCard:
      plateSessionActive &&
      !focusCardsDismissed &&
      (focusFlowWantsCard || focusCardsFlowed),
    focusPaused: focusFlowWantsCard && focusCardsDismissed,
    level: activeCEFRLevel || "",
    dueCount: dueCards?.length || 0,
    newCount: newCards?.length || 0,
    masteredCount: completedCards?.length || 0,
    reviewedToday: reviewedTodayCount || 0,
    dailyTarget: effectiveDailyTarget || 0,
    dailyPercent: dailyProgressPct,
    allDone:
      !activePracticeFocus &&
      !firstNewCard &&
      completedCards.length === 0 &&
      !isLoadingFlashcards,
  });

  // The deck registers while it loads (ready: false) instead of vanishing, so
  // the voice waits for it rather than treating the screen as blank.
  useHandsFreeVoiceAdapter(
    isActive
      ? {
          id: "flashcard-browser",
          courseKind: "review",
          priority: 25,
          ready: deckVoice.ready,
          itemKey: deckVoice.itemKey,
          hostingStyle: deckVoice.hostingStyle,
          snapshot: deckVoice.snapshot,
          allowedTools: deckVoice.ready
            ? [
                ...(deckVoice.snapshot.allDone ? [] : ["next_item"]),
                ...(plateSessionActive ? [] : ["start_daily_focus"]),
                "navigate_app",
                "get_progress_summary",
                "pause_or_end_voice_mode",
              ]
            : [],
          handlers: {
            startFlow: () => ({ ok: openNextStandaloneFlashcard() }),
            nextItem: () => ({
              ok:
                focusFlowWantsCard && focusCardsDismissed
                  ? resumeFocusCards()
                  : openNextStandaloneFlashcard(),
            }),
          },
        }
      : null,
  );

  // Today's Focus direct-to-moment flow: pick the highest-leverage card from
  // the cross-level SRS queue (due relearning/learning → most urgent due
  // reviews → active learning steps → weak cards interleaved with new →
  // soonest scheduled) and flow card-to-card until today's target completes.
  useEffect(() => {
    if (!plateSessionActive || !isActive || !isFlashcardViewReady) {
      return undefined;
    }
    if (userDismissedFocusCardsRef.current) return undefined;
    if (useModalStore.getState().flashcardPracticeOpen) return undefined;
    if (activePracticeFocus && isLoadingRepairDeck) return undefined;
    if (!activePracticeFocus && !isCrossLevelSrsReady) return undefined;

    const reviewCourse = dailyPlateSnapshot?.byKind?.review;
    const needsFocusedDeckCards =
      Boolean(activePracticeFocus) &&
      repairDeck.length > 0 &&
      repairAnsweredCount <
        (activePracticeFocus.blueprint
          ? Math.min(3, repairDeck.length)
          : repairDeck.length);
    const needsReviewCards =
      !activePracticeFocus &&
      Boolean(reviewCourse) &&
      !reviewCourse.done &&
      reviewedTodayCount < effectiveDailyTarget;

    if (!needsFocusedDeckCards && !needsReviewCards) return undefined;

    const pick = pickNextFlashcardForFocus({
      activePracticeFocus,
      repairDeck,
      isRepairCardAnswered,
      dueCards: focusSrsPools.dueCards,
      learningCards: focusSrsPools.learningCards,
      newCards,
      weakCards: focusSrsPools.weakCards,
      scheduledCards: focusSrsPools.scheduledCards,
      deckData,
      reviewSnapshotMap: focusSrsPools.snapshotMap,
      getCardStatus,
      excludeCardId: lastCompletedCardIdRef.current,
      sessionReviewedIds: sessionReviewedIdsRef.current,
      sessionWeakReviewedCount: sessionWeakReviewedCountRef.current,
    });
    if (!pick) return undefined;

    const delayMs = lastCompletedCardIdRef.current ? 140 : 40;
    const timer = window.setTimeout(() => {
      if (
        userDismissedFocusCardsRef.current ||
        useModalStore.getState().flashcardPracticeOpen
      ) {
        return;
      }
      openPracticeCard(pick.card, pick.practiceMode, pick.practiceStatus);
      setFocusCardsFlowed(true);
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [
    plateSessionActive,
    isActive,
    isFlashcardViewReady,
    isCrossLevelSrsReady,
    activePracticeFocus,
    isLoadingRepairDeck,
    repairDeck,
    repairAnsweredCount,
    isRepairCardAnswered,
    dailyPlateSnapshot,
    reviewedTodayCount,
    effectiveDailyTarget,
    focusSrsPools,
    newCards,
    deckData,
    getCardStatus,
    openPracticeCard,
    focusAdvanceTick,
  ]);

  const newCardsSection = (
    <DeckSection
      title={getTranslation("flashcard_new_queue")}
      cards={newCards}
      reviewSnapshotMap={reviewSnapshotMap}
      getCardStatus={getCardStatus}
      resolveCardStatus={(card) => {
        if (isContentUnlockedByPlacement(placementLevel, card.cefrLevel || activeCEFRLevel)) return "active";
        if (card.id === firstNewCard?.id) return "active";

        const cardIndex = deckData.findIndex(
          (entry) => entry.id === card.id,
        );
        return firstNewCardIndex !== -1 && cardIndex > firstNewCardIndex
          ? "locked"
          : "active";
      }}
      handleCardClick={handleCardClick}
      supportLang={supportLang}
      skipInitialAnimation={!isReady}
    />
  );

  const dueCardsSection = (
    <DeckSection
      title={getTranslation("flashcard_reviews_due")}
      cards={dueCards}
      reviewSnapshotMap={reviewSnapshotMap}
      getCardStatus={getCardStatus}
      resolveCardStatus={() => "due"}
      handleCardClick={(card) => openPracticeCard(card, "review", "due")}
      supportLang={supportLang}
      skipInitialAnimation={!isReady}
    />
  );

  const weakCardsSection = (
    <DeckSection
      title={getTranslation("flashcard_weak_queue")}
      cards={weakCards}
      reviewSnapshotMap={reviewSnapshotMap}
      getCardStatus={getCardStatus}
      resolveCardStatus={() => "weak"}
      handleCardClick={(card) => openPracticeCard(card, "review", "weak")}
      getCardNote={(_card, snapshot) => getWeakCardNote(snapshot)}
      supportLang={supportLang}
      skipInitialAnimation={!isReady}
    />
  );

  // Daily Quest repair step: a small deck generated fresh around the weak
  // spot. Answered cards flip to "scheduled" (they've just joined the main
  // deck); answering the whole rail completes the step and the rail hides.
  const repairDeckSection =
    activePracticeFocus && repairDeck.length ? (
      <DeckSection
        title={activePracticeFocus?.blueprint ? goalCopy(appLanguage).title : repairCopy(appLanguage, "title")}
        subtitle={`${Math.min(repairAnsweredCount, repairDeck.length)}/${repairDeck.length} · ${repairCopy(appLanguage, "intro")}`}
        cards={repairDeck}
        reviewSnapshotMap={reviewSnapshotMap}
        getCardStatus={getCardStatus}
        resolveCardStatus={(card) =>
          isRepairCardAnswered(card) ? "scheduled" : "active"
        }
        handleCardClick={(card, status) => {
          if (status === "active") openPracticeCard(card, "learn", "active");
        }}
        supportLang={supportLang}
        skipInitialAnimation={!isReady}
      />
    ) : null;

  return (
    <Box w="100%" minH="500px" position="relative">
      <AnimatePresence initial={false} mode="wait">
        {isFlashcardViewReady ? (
          <MotionBox
            key={requestedFlashcardDataKey}
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            style={{ willChange: "opacity, transform" }}
          >
            <VStack spacing={8} align="stretch">
        <Box
          p={{ base: 5, md: 6 }}
          borderRadius="3xl"
          style={APP_SQUIRCLE_STYLE}
          bg={APP_SURFACE}
          border="1px solid"
          borderColor={APP_BORDER}
          boxShadow={APP_SHADOW}
          overflow="hidden"
          position="relative"
        >
          <Box
            position="absolute"
            inset={0}
            bgGradient="linear(135deg, rgba(56,189,248,0.12), rgba(14,165,233,0.03) 45%, rgba(45,212,191,0.12))"
            pointerEvents="none"
          />

          <VStack align="stretch" spacing={5} position="relative" zIndex={1}>
            <HStack spacing={3} align="stretch" flexWrap="wrap">
              <DashboardStat
                label={getTranslation("flashcard_reviews_due")}
                value={dueCards.length}
              />
              <DashboardStat
                label={getTranslation("flashcard_new_queue")}
                value={newCards.length}
              />
              <DashboardStat
                label={getTranslation("flashcard_mastered_cards")}
                value={completedCards.length}
              />
            </HStack>

            <Box
              p={4}
              borderRadius="2xl"
              style={APP_SQUIRCLE_STYLE}
              bg={APP_SURFACE_ELEVATED}
              border="1px solid"
              borderColor={APP_BORDER}
              boxShadow={APP_SHADOW}
            >
              <HStack justify="space-between" align="center" mb={2}>
                <Text fontSize="sm" fontWeight="bold" color={APP_TEXT_PRIMARY}>
                  {getTranslation("flashcard_daily_target")}
                </Text>
                <Text fontSize="sm" color={APP_TEXT_SECONDARY}>
                  {dailyProgressPct}%
                </Text>
              </HStack>
              <WaveBar
                value={dailyProgressPct}
                height={10}
                start="#f7d66c"
                end="#f0b429"
                bg={APP_SURFACE_MUTED}
                border="rgba(240, 180, 41, 0.3)"
              />
            </Box>

          </VStack>
        </Box>

        {activePracticeFocus && isLoadingRepairDeck && !repairDeck.length ? (
          <Box px={2}>
            <Text fontSize="sm" color={APP_TEXT_SECONDARY}>
              {getTranslation("flashcard_session_loading")}
            </Text>
          </Box>
        ) : null}
        {repairDeckSection}

        {!activePracticeFocus && (dueCards.length > 0 ? (
          <>
            {dueCardsSection}
            {weakCardsSection}
            {newCardsSection}
          </>
        ) : (
          <>
            {weakCardsSection}
            {newCardsSection}
            {dueCardsSection}
          </>
        ))}

        {!activePracticeFocus && (learningCards.length > 0 || remainingScheduledCards.length > 0) ? (
          <Box textAlign="center" py={1}>
            <RiArrowDownLine size={30} color="rgba(148,163,184,0.32)" />
          </Box>
        ) : null}

        {!activePracticeFocus && (learningCards.length > 0 || remainingScheduledCards.length > 0) ? (
          <VStack align="stretch" spacing={4}>
            <VStack align="stretch" spacing={1}>
              <Text fontSize="lg" fontWeight="black" color={APP_TEXT_PRIMARY}>
                {getTranslation("flashcard_scheduled_queue")}
              </Text>
            </VStack>

            <Box
              overflowX="auto"
              overflowY="hidden"
              w="100%"
              pb={4}
              sx={{
                "&::-webkit-scrollbar": {
                  display: "none",
                },
                msOverflowStyle: "none",
                scrollbarWidth: "none",
              }}
            >
              <HStack spacing={6} px={4} minW="min-content" padding={6}>
                <AnimatePresence initial={false}>
                  {[...learningCards, ...remainingScheduledCards]
                    .slice(0, 8)
                    .map((card) => {
                      const snapshot = reviewSnapshotMap.get(card.id);
                      return (
                        <VStack
                          key={card.id}
                          spacing={2}
                          align="stretch"
                          w="220px"
                          flexShrink={0}
                        >
                          <DeckTile
                            card={card}
                            status={
                              snapshot.reviewState ===
                              FLASHCARD_REVIEW_STATES.LEARNING
                                ? "learning"
                                : "scheduled"
                            }
                            title={getConceptText(card, getEffectiveCardLanguage(supportLang))}
                            skipInitialAnimation={!isReady}
                          />
                          <Text
                            fontSize="sm"
                            color={APP_TEXT_SECONDARY}
                            textAlign="center"
                            px={2}
                            whiteSpace="pre-line"
                          >
                            {getNextReviewNote(snapshot)}
                          </Text>
                        </VStack>
                      );
                    })}
                </AnimatePresence>
              </HStack>
            </Box>
          </VStack>
        ) : null}

        {!activePracticeFocus && !firstNewCard && completedCards.length === 0 && !isLoadingFlashcards ? (
          <MotionBox
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45 }}
          >
            <VStack
              spacing={4}
              p={12}
              borderRadius="2xl"
              bg={APP_SURFACE_ELEVATED}
              border="2px solid"
              borderColor={APP_BORDER}
              boxShadow={APP_SHADOW}
            >
              <RiCheckLine size={64} color="#22C55E" />
              <Text fontSize="2xl" fontWeight="black" color={APP_TEXT_PRIMARY}>
                {getTranslation("flashcard_all_done")}
              </Text>
              <Text fontSize="md" color={APP_TEXT_SECONDARY} textAlign="center">
                {getTranslation("flashcard_all_completed")}
              </Text>
            </VStack>
          </MotionBox>
        ) : null}
            </VStack>
          </MotionBox>
        ) : null}
      </AnimatePresence>

      {/* Practice modal — Gate subscribes to useModalStore so toggling open/
          close doesn't re-render the whole FlashcardSkillTree component. */}
      <FlashcardPracticeGate
        onClose={handleClosePractice}
        onComplete={handleComplete}
        targetLang={targetLang}
        supportLang={supportLang}
        pauseMs={pauseMs}
        languageXp={languageXp}
        dailyReviewed={reviewedTodayCount}
        dailyTarget={effectiveDailyTarget}
      />
    </Box>
  );
}

function FlashcardPracticeGate({
  onClose,
  onComplete,
  targetLang,
  supportLang,
  pauseMs,
  languageXp,
  dailyReviewed,
  dailyTarget,
}) {
  const isOpen = useModalStore((s) => s.flashcardPracticeOpen);
  const card = useModalStore((s) => s.practiceCard);
  if (!card) return null;
  return (
    <FlashcardPractice
      card={card}
      isOpen={isOpen}
      onClose={onClose}
      onComplete={onComplete}
      targetLang={targetLang}
      supportLang={supportLang}
      pauseMs={pauseMs}
      languageXp={languageXp}
      dailyReviewed={dailyReviewed}
      dailyTarget={dailyTarget}
    />
  );
}
