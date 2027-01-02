import { PreparedLessonContext } from "./features/lessonPreparation/PreparedLessonContext";
import {
  preparationContext,
  prepareSkillTreeLesson,
} from "./features/lessonPreparation/runtime";
import { lessonPreparationScope } from "./features/lessonPreparation/session";
import usePiyaliAchievements from "./hooks/usePiyaliAchievements.js";
import useAccountSnapshot from "./hooks/useAccountSnapshot.js";
import { awardPiyaliFlashcardProgress } from "./utils/piyaliFlashcardAchievements.js";
import AchievementUnlockFallback from "./components/AchievementUnlockFallback.jsx";
import {
  awardProgressionAchievements,
  getStoredAchievements,
  resolveEffectiveIdentity,
} from "./utils/achievements.js";
import {
  SORTED_ACHIEVEMENTS,
  normalizeAchievementLocale,
} from "./achievements/catalog.js";
import { localizeAchievement } from "./achievements/copy.js";
import {
  JOURNEY_MILESTONES,
  canRecordJourneyMilestone,
  journeySessionCount,
} from "./utils/voiceJourneyModel";
import GoalLessonCompletion from "./components/GoalLessonCompletion";
import {
  getGoalPreparationXp,
  isGoalLessonReady,
} from "./utils/lessonProgress";
import { resetFocusedPracticeArtifacts } from "./utils/focusedPracticeDecks";
import LearningGoalSettings from "./components/LearningGoalSettings";
import useGoalFocusStore from "./hooks/useGoalFocusStore";
import {
  activeGoalFor,
  composeQuestKinds,
  buildGoalLesson,
  changeGoal,
  nextGoalMode,
} from "./utils/learningIntelligenceModel";
import {
  astraGoalsEnabled,
  getOrBuildGoalBlueprint,
  GOAL_SURFACES,
  resetGoalTask,
  currentGoalFocus,
  saveLearningGoal,
} from "./utils/learningIntelligence";
// src/App.jsx
import React, {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal, flushSync } from "react-dom";
import { motion } from "framer-motion";
import CompactActionBar from "./components/CompactActionBar";
import {
  Box,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerOverlay,
  HStack,
  IconButton,
  Input,
  Slider,
  SliderFilledTrack,
  SliderThumb,
  SliderTrack,
  Spacer,
  Switch,
  Text,
  Textarea,
    VStack,
  Tab,
  TabList,
  Tabs,
  TabPanels,
  TabPanel,
  InputGroup,
  InputRightElement,
  Link,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
    Divider,
  Flex,
  Button,
  ButtonGroup,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
    MenuOptionGroup,
  Portal,
  Badge,
  Tooltip,
  useDisclosure,
  useBreakpointValue,
  useMediaQuery,
} from "@chakra-ui/react";
import { ModalCloseButton, MenuItemOption, useToast } from "./paperIcons/chakra";
import {
  SettingsIcon, ChevronDownIcon, CloseIcon, InfoOutlineIcon, ExternalLinkIcon, CiEdit,
  MdOutlineSupportAgent, RiSpeakLine, RiBook2Line, RiBookmarkFill, RiBookmarkLine, BookmarkSaved, RiChat3Line,
  RiGamepadLine, LuBadgeCheck, LuBookOpen, LuShuffle, LuLanguages, PiCardsBold, PiPath,
  PiSealQuestionDuotone, PiDotsNineBold, menuDotsColor, FiClock, FiPause, FiPlay, FiX, FaCalendarAlt,
  FaCalendarCheck, TbHeartHandshake,
  PaperLetter, FaInstagram,
  RiStarFill,
} from "./paperIcons";

import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  runTransaction,
  increment,
  where,
} from "firebase/firestore";
import { database, simplemodel } from "./firebaseResources/firebaseResources";

import { Navigate, useLocation, useNavigate } from "react-router-dom";

import useUserStore from "./hooks/useUserStore";
import useModalStore from "./hooks/useModalStore";
import { useDecentralizedIdentity } from "./hooks/useDecentralizedIdentity";
import { isNsecSecretKeyLike } from "./utils/nostrKeyDetection";
import { publishNostrName } from "./utils/nostrProfileName";
import useSoundSettings, {
  DEFAULT_TUTOR_VOLUME,
} from "./hooks/useSoundSettings";

import LoadingEllipsis from "./components/LoadingEllipsis.jsx";
import { PaperLoadingBar } from "./components/PaperNote";
import FeatureErrorBoundary from "./components/FeatureErrorBoundary.jsx";
import AccountLoadRetryScreen from "./components/AccountLoadRetryScreen.jsx";
import { getBootLoadingStage } from "./utils/bootLoadingStage.js";
import BottomDrawerDragHandle from "./components/BottomDrawerDragHandle";
import VoicePreferenceField from "./components/VoicePreferenceField";

import {
  ensureTranslationsLoaded,
  getTranslationRevision,
  isTranslationsLoaded,
  subscribeTranslations,
  translations,
} from "./utils/translation";
import { callResponses, DEFAULT_RESPONSES_MODEL } from "./utils/llm";
import { appUpdateCoordinator } from "./pwa/appUpdateCoordinator";
import { isChunkLoadError } from "./pwa/staleAssetRecovery";
import { clampCefrLevel, maxCefrLevel } from "./utils/phonicsLevel";
import { isMasterUnlockActive } from "./utils/masterUnlock";
import ActivityMenu from "./components/ActivityMenu";
import FeedbackContactModal from "./components/FeedbackContactModal";
import { countBitcoinRecipient, seenInDocument } from "./utils/bitcoinIntro";
import { getAppFeedbackCopy } from "./utils/appFeedbackCopy";
import { getActivityMenuLabels } from "./utils/activityMenuCopy";
import QuestionActionArea from "./components/QuestionActionArea";
import ActivityActionRow from "./components/ActivityActionRow";
import { isFullNavigationSkillTreeMode } from "./utils/activityControls";
import useQuestionActionStore from "./hooks/useQuestionActionStore";
import { getCustomizeModalCopy } from "./components/companionCustomizeCopy";
import SubscriptionGate from "./components/SubscriptionGate";
import PatreonKeyReplacementGate from "./components/PatreonKeyReplacementGate";
import SubscriptionSettingsPanel from "./components/SubscriptionSettingsPanel";
import { SUBSCRIPTION_SETTINGS_COPY } from "./components/subscriptionSettingsCopy";
import { resolveSubscriptionAccess } from "./components/subscriptionAccessModel";
import { InvitePaywallOptions } from "./components/GuestPassesPanel";
import {
  inviteErrorKey,
  invitePassesCopy,
} from "./components/invitePassesCopy";
import useInvitePasses from "./hooks/useInvitePasses";
import { useNostrWalletStore } from "./hooks/useNostrWalletStore";
import { loadAuthoredPhonicsFocusCards } from "./data/phonics/loader.js";

import JourneyMilestoneGate from "./components/JourneyMilestoneGate";
import useVoiceJourney from "./hooks/useVoiceJourney";
import { loadGlobalTeamFeed } from "./utils/globalTeamFeedCache";
import { WaveBar } from "./components/WaveBar";
import TopBarVoiceWaveIcon from "./components/TopBarVoiceWaveIcon";
import useDailyImmersionTasks from "./hooks/useDailyImmersionTasks";
import {
  hasImmersionPlacement,
  nextLocalMidnight,
} from "./utils/dailyImmersion";
import useNotesStore from "./hooks/useNotesStore";
import { lockedInToastText } from "./utils/companionMemoryCopy";
import VoiceConfirmationCard from "./components/VoiceConfirmationCard";
import VoicePanelChoiceCard from "./components/VoicePanelChoiceCard";
import useRepairFocusStore from "./hooks/useRepairFocusStore";
import useRepairLessonStore from "./hooks/useRepairLessonStore";
import useHandsFreeVoiceStore, {
  useHandsFreeVoiceAdapter,
} from "./hooks/useHandsFreeVoiceStore";
import {
  canonicalControlAction,
  handsFreeCopy,
  isVoiceRestingStatus,
  resolveImmersionTaskIndices,
  resolveVoiceLevelBrowse,
} from "./utils/handsFreeVoice";
import { browsePhonicsLevelByVoice } from "./utils/phonicsVoice";
import { subscribeToTeamInvites } from "./utils/teamInvites";
import { GAME_LOADING_MESSAGES } from "./utils/gameLoadingMessages";
import DailyPlateHome from "./components/DailyPlateHome";
import FocusTransitionOverlay from "./components/FocusTransitionOverlay";
import { PLATE_TITLE_COPY } from "./utils/dailyPlateCopy";
import {
  DAILY_PLATE_BONUS_XP,
  DAILY_PLATE_COURSE_ORDER,
  applyPlateBonusMarker,
  buildPlateCelebrationKey,
  claimDailyPlateBonus,
  clearPlateSession,
  electDailyQuestCourses,
  getDailyPlateDayKey,
  getDailyPlateSnapshot,
  getFirstQuestDayKey,
  getNextPlateCourse,
  getQuestNeglectWeights,
  hasSeenFirstQuest,
  isPastFirstQuest,
  isPlateSessionFor,
  markFirstQuestSeen,
  normalizePlateLang,
  readPlateSession,
  readQuestPlate,
  readQuestPlateKinds,
  recordPlateActivity,
  resetTodayPlate,
  shouldUseFixedFirstQuest,
  startPlateSession,
  writeQuestPlate,
} from "./utils/dailyPlate";
import {
  hasFinishedTaskBefore,
  isSaveKeyDue,
  isSaveKeyScreen,
  startsSaveKeyPrompt,
} from "./utils/saveKeyPrompt";
import {
  newAccountSource,
  rememberMembershipCheckout,
  trackEvent,
  trackEventOnce,
  trackEventOncePerDay,
  trackMembershipConfirmed,
  trackMembershipTap,
} from "./utils/appEvents";
import { readPendingInviteCode } from "./utils/pendingInviteCode";
import { SAVE_KEY_PRIORITY } from "./utils/saveKeyVoice";
import { pickSettingsProgress } from "./utils/settingsProgress";
import { storedSecretKey } from "./components/useGuestPassSharing";
import { needsIntroTutorial } from "./utils/introTutorial";
import {
  buildEphemeralRepairLesson,
  cleanMemoryConceptForSupportLanguage,
  completeRepairLesson,
  getBlueprintCarryOverKinds,
  getCompanionNotes,
  getNextRepairStep,
  getReusableMemory,
  hydrateCompanionBucket,
  hydrateQuestDays,
  getStoredRepairPlan,
  getTomorrowKey,
  getVoiceMemoryHighlight,
  getYesterdayKey,
  pruneCompanionMemory,
  resetTodayRepairArtifacts,
  runDailyBatch,
  shouldRunDailyBatch,
  storeRepairPlan,
  topUpRepairPlan,
  getStoredBlueprint,
} from "./utils/companionMemory";
import {
  hasLegacyRootData,
  pruneDayEntries,
  migrateUserToSchemaV2,
  USER_SCHEMA_VERSION,
} from "./utils/userDataSchema";
import {
  FREE_XP_LIMIT,
  hasCompletedFocus,
  hasEarnedStarter,
} from "./utils/starterPassHistory";
import {
  startLesson,
  completeLesson,
  getLanguageXp,
} from "./utils/progressTracking";
import {
  getLessonEarnedXp,
  getRepairLessonXp,
  hasCompletedLessonXp,
  isRepairLessonReady,
} from "./utils/lessonProgress";
import { awardXp } from "./utils/utils";
import {
  ELO_LEVELS,
  bestScoreForUser,
  scoreForUser,
} from "./utils/performanceEloModel";
import {
  chapterCompleteText,
  chapterFinishedBy,
} from "./utils/chapterCompletion";
import { challengeCompletedBy } from "./utils/scoreMilestones";
import ChallengeCompleteNote from "./components/ChallengeCompleteNote";
import { seedPlacementElo } from "./utils/proficiencySelfAssessment";
import {
  buildFlashcardReviewUpdate,
  getLocalDayKey,
} from "./utils/flashcardReview";
import SessionTimerBadge, {
  DailyGoalRingBadge,
} from "./components/SessionTimerBadge";
import {
  getRemainingSeconds,
  setRemainingSeconds,
} from "./provider/SessionTimerProvider";
import RandomCharacter from "./components/RandomCharacter";
import XpProgressHeader from "./components/XpProgressHeader";
import {
  loadLearningPath,
  loadMultiLevelLearningPath,
  getLatestUnlockedLesson,
} from "./data/skillTree/index.js";
import TutorialStepper from "./components/TutorialStepper";
import AnimatedBackground from "./components/AnimatedBackground";
import useAppUpdate from "./hooks/useAppUpdate";
import AppUpdateTopBar from "./components/AppUpdateTopBar";
import { optionalComponent } from "./utils/optionalComponent.js";
import { useUpdateBlocker } from "./pwa/updateSafety";
import GlassContainer from "./components/GlassContainer";
import ThemeModeField from "./components/ThemeModeField";
import useBottomDrawerSwipeDismiss from "./hooks/useBottomDrawerSwipeDismiss";
import { prepareTutorialGameScenario } from "./utils/tutorialGameLoader";
import {
  canSilentlySignPatreonProof,
  createPatreonNostrProof,
} from "./utils/patreonNostrProof";
import {
  PATREON_PASSIVE_RECHECK_TTL_MS,
  classifyPatreonReplacementResponse,
  clearPatreonRestoreMiss,
  createPatreonRecheckGate,
  forgetPatreonMember,
  hasFreshPatreonRestoreMiss,
  isRememberedPatreonMember,
  rememberPatreonMember,
  rememberPatreonRestoreMiss,
  settlePatreonAnswer,
  shouldAttemptPatreonKeyRestore,
  shouldHoldForInitialPatreonStatus,
  startPatreonRetryLoop,
} from "./utils/patreonRecoveryState";
import {
  beginPatreonDrawerReturn,
  clearPatreonDrawerReturn,
  currentPatreonDrawerReturnPath,
  hasPendingPatreonDrawerReturn,
  hasPatreonDrawerReopenRequest,
  readPatreonDrawerReadyResult,
} from "./utils/patreonDrawerReturn";
import { waitForGameLoaderExploration } from "./utils/gameLoaderTiming";
import { LESSON_COUNTS, getLessonLevelFromId } from "./utils/cefrProgress";
import { GRAMMAR_COUNTS, hasGrammarDeck } from "./data/grammar/constants";
import { grammarCopy } from "./data/grammar/copy";
import { matchGrammarCard } from "./utils/grammarMemoryBridge";
import { grammarCredit, grammarExerciseForMemory, grammarLevels, grammarXp } from "./utils/grammarReview";
import { CEFR_LEVELS as COURSE_LEVELS, CEFR_LEVEL_COUNTS as FLASHCARD_LEVEL_COUNTS } from "./data/flashcards/constants";
import {
  COURSE_PROGRESS_COLLECTION,
  COURSE_PROGRESS_SCHEMA_VERSION,
  getCourseLevelStats,
  getCourseProgressSummary,
  getFlashcardLevelFromProgress,
  isCourseProgressSubscriptionReady,
  replaceProgressLevel,
  shouldSubscribeToCourseProgressMode,
  toCourseLevelKey,
} from "./utils/courseProgress";
import {
  countFinishedQuizzes,
  hydrateCourseProgress,
} from "./utils/courseProgressFirestore";
import {
  takeBootRead,
  userRootBootKey,
} from "./firebaseResources/bootPrefetch.js";
import {
  sparkleSound,
  submitActionSound,
  selectSound,
  dailyGoalSound,
} from "./constants/sounds";
import {
  DAILY_GOAL_PET_HEALTH_GAIN,
  DEFAULT_DAILY_GOAL_XP,
  buildDailyGoalResetFields,
  countMissedDailyGoalWindows,
  getDailyGoalPetHealth,
  getEffectiveDailyGoalXp,
  hasDailyGoalResetExpired,
} from "./utils/dailyGoalPet";
import {
  DEFAULT_PET_TYPE,
  PET_TYPES,
  getCompanionLevelFromXp,
  getEffectivePetType,
  getNewlyUnlockedPetTypes,
  getPetUnlockLevel,
  isPetTypeUnlocked,
  normalizePetType,
} from "./utils/petTypes";
import { normalizeThemeMode, useThemeStore } from "./useThemeStore";
import { APP_ACTION_BAR_RADIUS, APP_SQUIRCLE_SHAPE } from "./theme";
import {
  DEFAULT_SUPPORT_LANGUAGE,
  DEFAULT_TARGET_LANGUAGE,
  getLanguageLabel,
  getLanguageDirection,
  getLanguageLocale,
  getLanguagePromptName,
  getPracticeLanguageOptions,
  getSortLocale,
  getSupportLanguageOptions,
  isSupportedPracticeLanguage,
  normalizePracticeLanguage,
  normalizeSupportLanguage,
} from "./constants/languages";

import { syncDocumentLanguage } from "./utils/documentLanguage";
import { detectInitialLanguage } from "./utils/initialLanguage.js";
import { setMicAccessLanguage } from "./utils/micAccess.js";
import { getGermanCopy } from "./utils/germanCopy";
import {
  clearAccountSwitch,
  clearSecretKeySignIn,
  getAccountSwitchNpub,
  getSecretKeySignInNpub,
  rememberAccountSwitch,
} from "./utils/authSession";
import {
  nativeAnchoredDrawerMotionProps,
  nativeModalMotionProps,
  nativeOverlayMotionProps,
} from "./utils/modalMotion";
import { scheduleAfterNextPaint } from "./utils/afterPaint";
import { fetchWithTimeout } from "./utils/fetchWithTimeout";
import { isCommunityResourceLanguage } from "./data/communityLanguageResources";
import {
  getTutorVoiceOptions,
  isOpenAITutorProvider,
  normalizeTutorVoice,
} from "./utils/tutorRealtime";
import {
  tutorVoicePick,
  tutorVoicePickerProps,
  usesPracticeLanguageVoices,
} from "./utils/tutorVoicePicker";
import {
  findPracticeLanguageVoice,
  getPracticeLanguageVoiceOptions,
  normalizePracticeLanguageVoices,
  resolveGeminiLiveSessionVoices,
} from "./utils/geminiLiveVoices";
import { resolveConversationPersona } from "./utils/conversationVoicePreferences";
import { isLegacyDefaultPersona } from "./utils/personaDefaults";

// The game client is resolved ahead of the view flip instead of going through
// React.lazy: handleStartLesson awaits this and stores the component in state
// before viewMode switches, so the lesson modal's mini-map loader stays on
// screen until the game can paint directly — no Suspense fallback commits in
// between. The cached promise resets on failure so a later attempt can retry.
let rpgGameComponentPromise = null;
const LoadingMiniGame = lazy(
  optionalComponent(() => import("./components/LoadingMiniGame.jsx")),
);
const SkillTree = lazy(() => import("./components/SkillTree"));
const Onboarding = lazy(() => import("./components/Onboarding"));
const IdentityPanel = lazy(() =>
  import("./components/IdentityDrawer").then((mod) => ({
    default: mod.IdentityPanel,
  })),
);
const DailyGoalModal = lazy(() => import("./components/DailyGoalModal"));
const DailyGoalPetPanel = lazy(
  () => import("./components/DailyGoalPetPanel.jsx"),
);
const CompanionRepairModal = lazy(
  () => import("./components/CompanionRepairModal"),
);
const SessionTimerModal = lazy(() => import("./components/SessionTimerModal"));
const CommunityLanguageResourcesModal = lazy(
  () => import("./components/CommunityLanguageResourcesModal"),
);
const ProficiencyTestModal = lazy(
  () => import("./components/ProficiencyTestModal"),
);
const PaperPencilModal = lazy(() => import("./components/PaperPencilModal"));
const GettingStartedModal = lazy(
  () => import("./components/GettingStartedModal"),
);
// Kept once loaded: a lazy component still holds its first render back.
let loadedSaveKeyModal = null;
const loadSaveKeyModal = () =>
  import("./components/SaveKeyModal").then((module) => {
    loadedSaveKeyModal = module.default;
    return module;
  });
const SaveKeyModal = lazy(loadSaveKeyModal);
const InviteRewardModal = lazy(() => import("./components/InviteRewardModal"));
const InviteWelcomeCard = lazy(() => import("./components/InviteWelcomeCard"));
const BitcoinSupportModal = lazy(
  () => import("./components/BitcoinSupportModal"),
);
const GrammarBook = lazy(() => import("./components/GrammarBook"));
const RealTimeTest = lazy(() => import("./components/RealTimeTest"));
const Vocabulary = lazy(() => import("./components/Vocabulary"));
const StoryMode = lazy(() => import("./components/Stories"));
const History = lazy(() => import("./components/History"));
const TeamsDrawer = lazy(() => import("./components/Teams/TeamsDrawer"));
const NotesDrawer = lazy(() => import("./components/NotesDrawer"));
const AlphabetBootcamp = lazy(() => import("./components/AlphabetBootcamp"));
const HelpChatFab = lazy(() => import("./components/HelpChatFab"));
function loadRPGGameComponent() {
  if (!rpgGameComponentPromise) {
    rpgGameComponentPromise = import("./components/RPGGame/GameRouter.jsx")
      .then((mod) => mod.default)
      .catch((error) => {
        rpgGameComponentPromise = null;
        throw error;
      });
  }
  return rpgGameComponentPromise;
}

// Game-review context pulls in the lesson curriculum and every authored lesson
// agenda; load it only when a game review is actually being prepared so it
// stays out of the startup App chunk.
let gameReviewContextPromise = null;
function loadGameReviewContext() {
  if (!gameReviewContextPromise) {
    gameReviewContextPromise = import("./utils/gameReviewContext").catch(
      (error) => {
        gameReviewContextPromise = null;
        throw error;
      },
    );
  }
  return gameReviewContextPromise;
}

async function warmUpcomingGameReview(lesson, targetLang, supportLang = "en") {
  try {
    const { buildGameReviewContext, inferCefrLevelFromLessonId } =
      await loadGameReviewContext();
    const level =
      lesson?.content?.game?.cefrLevel ||
      inferCefrLevelFromLessonId(lesson?.id) ||
      "Pre-A1";
    const units = await loadLearningPath(targetLang, level);
    const unit = units.find((entry) =>
      entry?.lessons?.some((candidate) => candidate?.id === lesson?.id),
    );
    if (!unit) return;
    const lessonIndex = unit.lessons.findIndex(
      (candidate) => candidate?.id === lesson?.id,
    );
    const gameLesson = unit.lessons[lessonIndex + 1];
    if (!gameLesson?.isGame) return;

    const reviewContext = buildGameReviewContext({
      lesson: gameLesson,
      unit,
      fallbackLevel: level,
      targetLang,
    });
    const { prepareLegacyEpisodeScenario } =
      await import("./components/RPGGame/episodes/legacyScenario.js");
    await prepareLegacyEpisodeScenario({
      lesson: {
        ...gameLesson,
        gameReviewContext: reviewContext,
      },
      targetLang,
      supportLang,
    });
  } catch {
    // Warming is opportunistic; tier-1 is always complete.
  }
}

/* ---------------------------
   Small helpers
--------------------------- */
const isTrue = (v) => v === true || v === "true" || v === 1 || v === "1";

const onboardingCompletionStorageKey = (id) =>
  `onboardingCompleted:${String(id || "").trim()}`;

const getLocalOnboardingCompletion = (id) => {
  if (typeof window === "undefined" || !id) return null;
  try {
    const raw = localStorage.getItem(onboardingCompletionStorageKey(id));
    if (!raw) return null;
    if (isTrue(raw)) return { completed: true, completedAt: null };
    const parsed = JSON.parse(raw);
    return isTrue(parsed?.completed) ? parsed : null;
  } catch {
    return null;
  }
};

const rememberLocalOnboardingCompletion = (id, completedAt) => {
  if (typeof window === "undefined" || !id) return;
  try {
    localStorage.setItem(
      onboardingCompletionStorageKey(id),
      JSON.stringify({ completed: true, completedAt: completedAt || null }),
    );
  } catch {}
};

const hasCompletedOnboarding = (data) =>
  isTrue(data?.onboarding?.completed) || isTrue(data?.onboardingCompleted);

// Onboarding writes this full progress profile only when its language screen is
// submitted. Older incomplete accounts may still have answers in
// onboarding.draft. The full profile is therefore durable, cross-origin
// evidence for accounts whose completion flag was lost or was incorrectly reset
// by an older bootstrap path.
const hasPersistedOnboardingProfile = (data) => {
  const progress = data?.progress;
  if (!progress || typeof progress !== "object") return false;

  const hasString = (key) =>
    typeof progress[key] === "string" && progress[key].trim().length > 0;
  const hasVoiceSettings =
    hasString("voice") ||
    hasString("tutorVoice") ||
    hasString("voicePersona") ||
    hasString("tutorVoicePersona");

  return (
    hasString("level") &&
    hasString("supportLang") &&
    hasString("targetLang") &&
    hasVoiceSettings
  );
};

// Real signs that an account has been used in the app. Pages outside it (such as
// NahuaStory) can create the user document too.
const hasPriorAppUse = (data) =>
  Boolean(
    hasPersistedOnboardingProfile(data) ||
    Number(data?.xp) > 0 ||
    Number(data?.progress?.xp) > 0 ||
    Number(data?.streak) > 0 ||
    (Array.isArray(data?.completedGoalDates) &&
      data.completedGoalDates.length > 0) ||
    (data?.dailyXpHistory &&
      typeof data.dailyXpHistory === "object" &&
      Object.keys(data.dailyXpHistory).length > 0) ||
    (data?.dailyXpRecent &&
      typeof data.dailyXpRecent === "object" &&
      Object.keys(data.dailyXpRecent).length > 0),
  );

const getPersistedOnboardingCompletion = (data) => {
  const completedAt = data?.onboarding?.completedAt;
  if (
    (typeof completedAt === "string" && completedAt.trim()) ||
    (completedAt && typeof completedAt === "object")
  ) {
    return { completed: true, completedAt };
  }

  if (hasPersistedOnboardingProfile(data)) {
    return {
      completed: true,
      completedAt: data?.updatedAt || null,
    };
  }

  return null;
};

const CEFR_LEVELS = new Set(["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"]);
const ONBOARDING_TOTAL_STEPS = 1;

const DEFAULT_VOICE_PAUSE_MS = 1200;

// Repair routing: which surface each repair-step mode opens. Only modes
// whose surface is wired for repair (seeding + completion) belong here;
// "lesson" steps run as ephemeral skill-tree lessons instead. Conversation is
// deliberately NOT a repair surface — free-form chat can't verify a specific
// weak spot. "flashcards" opens the real deck surface, which builds a small
// generated repair deck from the step (see FlashcardSkillTree).
const REPAIR_MODE_TO_SURFACE = {
  phonics: "alphabet",
  tutor: "tutor",
  speak: "tutor",
  flashcards: "flashcards",
  grammar: "grammar",
};

// The "Task complete" overlay is not a Chakra modal, so it marks itself.
const CHAKRA_MODAL_SURFACE_SELECTOR =
  ".chakra-modal__content-container, .chakra-modal__overlay, [data-modal-surface]";

function hasVisibleChakraModalSurface() {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return false;
  }
  if (!document.querySelector(CHAKRA_MODAL_SURFACE_SELECTOR)) {
    return false;
  }
  const elements = document.querySelectorAll(CHAKRA_MODAL_SURFACE_SELECTOR);
  for (let i = 0; i < elements.length; i += 1) {
    const element = elements[i];
    if (element.getAttribute("aria-hidden") === "true") continue;
    if (typeof element.checkVisibility === "function") {
      if (
        element.checkVisibility({
          visibilityProperty: true,
          checkVisibilityCSS: true,
        })
      )
        return true;
      continue;
    }
    const style = window.getComputedStyle(element);
    if (style.display !== "none" && style.visibility !== "hidden") {
      return true;
    }
  }
  return false;
}

// Quiet placeholder for the rare paths that reach the game view before the
// client chunk is resolved (e.g. the ?episode= dev harness). The launch flow
// never shows this: the component is awaited before the view flips. Uses
// pulsing dots rather than the voice orb so it reads as the game loading, not
// a voice surface.
function GameLoadingFallback({ minH = "420px" }) {
  return (
    <Flex
      minH={minH}
      h="100%"
      w="100%"
      alignItems="center"
      justifyContent="center"
      gap={2}
      role="status"
    >
      {[0, 1, 2].map((dot) => (
        <Box
          key={dot}
          w="10px"
          h="10px"
          borderRadius="full"
          bg="blue.200"
          sx={{
            animation: `gameLoadingPulse 1.1s ease-in-out ${dot * 0.16}s infinite`,
            "@keyframes gameLoadingPulse": {
              "0%, 100%": { opacity: 0.3, transform: "translateY(0)" },
              "50%": { opacity: 1, transform: "translateY(-4px)" },
            },
          }}
        />
      ))}
    </Flex>
  );
}

// Shown instead of the endless loader when the game client chunk fails to load
// (network blip or a deploy replaced it), so the learner can retry or leave.
function GameLoadErrorFallback({
  minH = "420px",
  supportLang = "en",
  onRetry,
  onBack,
}) {
  const copy = translations[supportLang] || translations.en;
  return (
    <Flex
      minH={minH}
      h="100%"
      w="100%"
      alignItems="center"
      justifyContent="center"
      role="alert"
    >
      <HStack spacing={3}>
        <Button size="sm" colorScheme="teal" onClick={onRetry}>
          {copy.try_again || translations.en.try_again}
        </Button>
        {onBack ? (
          <Button
            size="sm"
            variant="ghost"
            color="whiteAlpha.900"
            onClick={onBack}
          >
            {copy.vocab_back_to_skill_tree ||
              translations.en.vocab_back_to_skill_tree}
          </Button>
        ) : null}
      </HStack>
    </Flex>
  );
}

// Same interactive mini-map and rotating progress copy shown while optimized
// RPG review lessons prepare. The tutorial uses it only when its background
// preparation has not finished by the time the learner reaches the game step.
function TutorialGameLoadingFallback({ supportLang = "en", onSkip }) {
  const normalizedSupportLang = normalizeSupportLanguage(
    supportLang,
    DEFAULT_SUPPORT_LANGUAGE,
  );
  const messages =
    GAME_LOADING_MESSAGES[normalizedSupportLang] || GAME_LOADING_MESSAGES.en;
  const skipLabel =
    translations[normalizedSupportLang]?.ra_btn_skip ||
    translations.en?.ra_btn_skip ||
    "Skip";
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setMessageIndex((current) => (current + 1) % messages.length);
    }, 1500);
    return () => window.clearInterval(interval);
  }, [messages]);

  return (
    <Box
      position="relative"
      w="100%"
      h={{
        base: "min(62vh, calc(100dvh - 220px))",
        md: "min(70vh, calc(100dvh - 170px))",
      }}
      minH={{ base: "300px", md: "320px" }}
      maxH="720px"
      borderRadius="xl"
      overflow="hidden"
      mt={{ base: 2, md: 0 }}
      display="flex"
      flexDirection="column"
    >
      <PaperLoadingBar
        text={messages[messageIndex]}
        skip={skipLabel}
        onSkip={onSkip}
      />
      <Box flex="1" overflow="hidden" position="relative">
        <Suspense fallback={<GameLoadingFallback minH="100dvh" />}>
          <LoadingMiniGame supportLang={supportLang} />
        </Suspense>
      </Box>
    </Box>
  );
}

const personaDefaultFor = (lang) =>
  translations?.[lang]?.DEFAULT_PERSONA ||
  translations?.[lang]?.onboarding_persona_default_example ||
  translations?.en?.onboarding_persona_default_example ||
  "";

// Hands-Free speaks as the same tutor the learner configured: the Tutor's
// voice and personality, with the same fallbacks Tutor.jsx uses.
// Hands-free host voices: the practice language's Gemini 4 Live voice
// (progress.tutorVoiceByLang) plus the backup voice 3.1 / 3.8 use.
const handsFreeVoicesFor = (progress, targetLang) =>
  resolveGeminiLiveSessionVoices({
    voiceByLang: progress?.tutorVoiceByLang,
    classicVoice: progress?.tutorVoice || progress?.voice,
    targetLang,
  });
const handsFreePersonaFor = (progress, lang) =>
  resolveConversationPersona(progress, personaDefaultFor(lang));

const normalizePersonaValue = (value) =>
  String(value || "")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.!]+$/g, "")
    .toLocaleLowerCase();

const isDefaultPersonaValue = (value) => {
  if (value === undefined || value === null) return true;
  const normalized = normalizePersonaValue(value);
  if (!normalized) return false;
  if (isLegacyDefaultPersona(normalized)) return true;
  return ["en", "es", "pt", "it", "fr", "de", "ja", "hi", "ar", "zh"].some(
    (lang) =>
      normalized ===
        normalizePersonaValue(translations?.[lang]?.DEFAULT_PERSONA) ||
      normalized ===
        normalizePersonaValue(
          translations?.[lang]?.onboarding_persona_default_example,
        ),
  );
};

const personaForSupportLanguage = (currentPersona, supportLang) => {
  if (currentPersona === undefined || currentPersona === null) {
    return personaDefaultFor(supportLang) || "";
  }
  if (!isDefaultPersonaValue(currentPersona)) return currentPersona;
  return personaDefaultFor(supportLang) || currentPersona || "";
};

/**
 * Migrate old level values to CEFR levels
 * beginner -> Pre-A1, intermediate -> B1, advanced -> C1
 */
function migrateToCEFRLevel(level) {
  const migrations = {
    beginner: "Pre-A1",
    intermediate: "B1",
    advanced: "C1",
  };
  return migrations[level] || level || "Pre-A1";
}
const TARGET_LANGUAGE_LABELS = {
  en: "English",
  es: "Spanish",
  pt: "Portuguese",
  fr: "French",
  it: "Italian",
  zh: "Mandarin Chinese",
  nl: "Dutch",
  nah: "Eastern Huasteca Nahuatl",
  ja: "Japanese",
  ru: "Russian",
  de: "German",
  el: "Greek",
  pl: "Polish",
  ga: "Irish",
  yua: "Yucatec Maya",
};
const uiCopy = (lang, copy) => {
  const normalized = normalizeSupportLanguage(lang, DEFAULT_SUPPORT_LANGUAGE);
  if (copy[normalized]) return copy[normalized];
  if (normalized === "de") return getGermanCopy(copy.en) || copy.en;
  return copy.en;
};
const SESSION_TIMER_STORAGE_KEY = "sessionTimerState";
const NOSTR_PROGRESS_HASHTAG = "#LearnWithNostr";

function extractJsonBlock(text = "") {
  if (!text) return "";
  const blockMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (blockMatch) {
    return blockMatch[1].trim();
  }
  const braceMatch = text.match(/\{[\s\S]*\}/);
  return braceMatch ? braceMatch[0].trim() : text.trim();
}

function parseCefrResponse(raw = "") {
  if (!raw) return null;
  const snippet = extractJsonBlock(raw);
  try {
    const payload = JSON.parse(snippet);
    if (!payload || typeof payload !== "object") return null;
    const level = String(payload.level || payload.cefr || "")
      .trim()
      .toUpperCase();
    if (!CEFR_LEVELS.has(level)) return null;
    const explanation = String(
      payload.explanation || payload.reason || payload.summary || "",
    ).trim();
    if (!explanation) return null;
    return { level, explanation };
  } catch {
    return null;
  }
}

function CelebrationOrb({
  size = 120,
  accentGradient = "linear(135deg, yellow.300, yellow.400, orange.400)",
  particleColor = "yellow.200",
  icon = <RiStarFill size={52} />,
}) {
  return (
    <Box position="relative" w={`${size}px`} h={`${size}px`}>
      <Box
        position="absolute"
        top="50%"
        left="50%"
        transform="translate(-50%, -50%)"
        w={`${(size / 3) * 2}px`}
        h={`${(size / 3) * 2}px`}
        borderRadius="full"
        bgGradient={accentGradient}
        boxShadow="0 0 40px rgba(251, 191, 36, 0.6), 0 0 80px rgba(251, 191, 36, 0.4)"
        display="flex"
        alignItems="center"
        justifyContent="center"
        animation="pulse 2s ease-in-out infinite"
        sx={{
          "@keyframes pulse": {
            "0%, 100%": {
              transform: "translate(-50%, -50%) scale(1)",
              boxShadow:
                "0 0 40px rgba(251, 191, 36, 0.6), 0 0 80px rgba(251, 191, 36, 0.4)",
            },
            "50%": {
              transform: "translate(-50%, -50%) scale(1.1)",
              boxShadow:
                "0 0 60px rgba(251, 191, 36, 0.8), 0 0 120px rgba(251, 191, 36, 0.6)",
            },
          },
        }}
      >
        <Box
          fontSize="3xl"
          color="white"
          fontWeight="black"
          textShadow="0 2px 4px rgba(0,0,0,0.3)"
        >
          {icon}
        </Box>
      </Box>

      {[0, 60, 120, 180, 240, 300].map((angle, idx) => (
        <Box
          key={idx}
          position="absolute"
          top="50%"
          left="50%"
          w="12px"
          h="12px"
          animation={`orbit${idx} 3s linear infinite`}
          sx={{
            [`@keyframes orbit${idx}`]: {
              "0%": {
                transform: `translate(-50%, -50%) rotate(${angle}deg) translateX(${
                  size / 2
                }px) rotate(-${angle}deg)`,
                opacity: 0.4,
              },
              "50%": {
                opacity: 1,
              },
              "100%": {
                transform: `translate(-50%, -50%) rotate(${
                  angle + 360
                }deg) translateX(${size / 2}px) rotate(-${angle - 360}deg)`,
                opacity: 0.4,
              },
            },
          }}
        >
          <Box
            w="100%"
            h="100%"
            bgGradient="linear(to-br, yellow.200, yellow.400)"
            borderRadius="full"
            boxShadow="0 0 10px rgba(251, 191, 36, 0.8)"
          />
        </Box>
      ))}

      {[...Array(8)].map((_, i) => (
        <Box
          key={`particle-${i}`}
          position="absolute"
          top="50%"
          left="50%"
          w="6px"
          h="6px"
          borderRadius="full"
          bg={particleColor}
          opacity={0.8}
          animation={`float${i} ${2 + i * 0.3}s ease-in-out infinite`}
          sx={{
            [`@keyframes float${i}`]: {
              "0%, 100%": {
                transform: `translate(-50%, -50%) translate(${
                  Math.cos((i * 45 * Math.PI) / 180) * (size / 4)
                }px, ${Math.sin((i * 45 * Math.PI) / 180) * (size / 4)}px)`,
                opacity: 0,
              },
              "50%": {
                transform: `translate(-50%, -50%) translate(${
                  Math.cos((i * 45 * Math.PI) / 180) * (size / 2)
                }px, ${Math.sin((i * 45 * Math.PI) / 180) * (size / 2)}px)`,
                opacity: 0.8,
              },
            },
          }}
        />
      ))}
    </Box>
  );
}

// A single custom-drawn 4-point sparkle (soft concave star) — used instead
// of an emoji so it can be colored, glowed, and animated precisely.
function SparkleShape({ size = 16, color = "#ffffff" }) {
  return (
    <Box
      as="svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      display="block"
      sx={{ filter: `drop-shadow(0 0 2px ${color}55)` }}
      aria-hidden="true"
    >
      <path
        d="M12 0 Q13.4 10.6 24 12 Q13.4 13.4 12 24 Q10.6 13.4 0 12 Q10.6 10.6 12 0 Z"
        fill={color}
      />
    </Box>
  );
}

// Wraps a celebratory element (e.g. the quest-complete character) with a
// ring of twinkling custom sparkles. The keyframe is defined once on the
// wrapper; each sparkle references it by name with a staggered delay.
function SparkleFrame({ children }) {
  // A handful of sparkles in a balanced ring around the character. Same
  // shape and gentle twinkle for all — just staggered so they shimmer in
  // turn. Positions jitter a little per mount.
  const sparkles = useMemo(() => {
    const count = 6;
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * 360 + (Math.random() * 18 - 9);
      const radius = 48 + Math.random() * 6;
      const rad = (angle * Math.PI) / 180;
      return {
        top: `${(50 + radius * Math.sin(rad)).toFixed(1)}%`,
        left: `${(50 + radius * Math.cos(rad)).toFixed(1)}%`,
        size: 5 + Math.round(Math.random() * 2), // 5–7px
        delay: `${(i * 0.45).toFixed(2)}s`,
      };
    });
  }, []);

  return (
    <Box
      position="relative"
      display="inline-flex"
      sx={{
        "@keyframes sparkleTwinkle": {
          "0%, 100%": { opacity: 0, transform: "scale(0.4) rotate(0deg)" },
          "50%": { opacity: 0.85, transform: "scale(1) rotate(45deg)" },
        },
      }}
    >
      {children}
      {sparkles.map((sparkle, index) => (
        <Box
          key={index}
          position="absolute"
          top={sparkle.top}
          left={sparkle.left}
          transform="translate(-50%, -50%)"
          pointerEvents="none"
          aria-hidden="true"
        >
          {/* Inner element animates so the keyframe's transform doesn't
              clobber the centering translate above. */}
          <Box
            sx={{
              animation: `sparkleTwinkle 2.4s ease-in-out ${sparkle.delay} infinite`,
            }}
          >
            <SparkleShape size={sparkle.size} />
          </Box>
        </Box>
      ))}
    </Box>
  );
}

async function ensureOnboardingField(db, id, data) {
  const hasNested = data?.onboarding && typeof data.onboarding === "object";
  const hasCompleted =
    hasNested &&
    Object.prototype.hasOwnProperty.call(data.onboarding, "completed");
  const hasLegacyTopLevel = Object.prototype.hasOwnProperty.call(
    data || {},
    "onboardingCompleted",
  );
  const hasStep =
    hasNested && Number.isFinite(Number(data.onboarding?.currentStep));
  const localCompletion = getLocalOnboardingCompletion(id);
  const persistedCompletion = getPersistedOnboardingCompletion(data);
  const completionRecovery = localCompletion || persistedCompletion;
  const shouldRestoreCompletion =
    Boolean(completionRecovery) && !hasCompletedOnboarding(data);

  const shouldSetDefaults = !hasCompleted && !hasLegacyTopLevel;
  const shouldSetStep = !hasStep;

  if (shouldSetDefaults || shouldSetStep || shouldRestoreCompletion) {
    const onboardingPayload = {
      ...(hasNested ? data.onboarding : {}),
    };

    if (shouldRestoreCompletion) {
      onboardingPayload.completed = true;
      onboardingPayload.completedAt =
        onboardingPayload.completedAt || completionRecovery.completedAt;
    } else if (shouldSetDefaults && !hasCompleted) {
      // The doc has no onboarding flag. Treat it as a pre-onboarding "legacy"
      // account (already onboarded) ONLY when there's real evidence of prior
      // use; otherwise it's a fresh/partial doc and onboarding must still run.
      // Previously this always assumed completed=true, which silently skipped
      // onboarding whenever any other write created the user doc before
      // connectDID got to set completed=false.
      const looksUsed = hasPriorAppUse(data);
      if (!looksUsed) {
        console.warn(
          "[ONBOARDING] users doc had no onboarding flag and no prior-use " +
            "signals; keeping onboarding pending. doc keys:",
          Object.keys(data || {}),
        );
      }
      onboardingPayload.completed = looksUsed;
    }

    if (shouldSetStep) {
      const existing = Number(onboardingPayload.currentStep);
      onboardingPayload.currentStep = Number.isFinite(existing) ? existing : 1;
    }

    await setDoc(
      doc(db, "users", id),
      // Including the document's npub also lets Firestore repair legacy user
      // documents that predate the local_npub field required by current rules.
      { local_npub: id, onboarding: onboardingPayload },
      { merge: true },
    );
    const snap = await getDoc(doc(db, "users", id));
    return snap.exists() ? { id: snap.id, ...snap.data() } : data;
  }
  return data;
}

// Offer a retry after 20 seconds while the original account read continues.
const USER_DOC_SLOW_LOAD_MS = 20000;

async function loadUserObjectFromDB(
  db,
  id,
  { allowBootPrefetch = false } = {},
) {
  if (!id) return null;
  const ref = doc(db, "users", id);
  // Only the initial boot load may reuse the read started in main.jsx while
  // the App chunk downloaded; every later reload reads fresh.
  const prefetchedRoot = allowBootPrefetch
    ? takeBootRead(userRootBootKey(id))
    : null;
  const snap = prefetchedRoot
    ? await prefetchedRoot.catch(() => getDoc(ref))
    : await getDoc(ref);
  if (!snap.exists()) return null;

  // A confirmed missing root document is the only case that may return null.
  // Bootstrap uses null to create a new user, so optional hydration failures
  // must not be allowed to reset an existing user's onboarding state.
  let userData = await ensureOnboardingField(db, id, {
    id: snap.id,
    ...snap.data(),
  });

  try {
    userData = (await migrateUserToSchemaV2(db, id, userData)) || userData;
  } catch (error) {
    console.warn(
      "User data migration failed; using the compatible legacy shape:",
      error,
    );
  }

  if (!userData.progress || typeof userData.progress !== "object") {
    userData.progress = {};
  }

  try {
    const activeTargetLang = String(
      userData?.progress?.targetLang || userData?.targetLang || "es",
    ).toLowerCase();
    const hydration = await hydrateCourseProgress(db, id, activeTargetLang, {
      allowBootPrefetch,
    });
    const existingStoreUser = useUserStore.getState()?.user || null;
    const existingStoreUserId =
      existingStoreUser?.local_npub || existingStoreUser?.id || "";
    const existingProgress =
      existingStoreUserId === id ? existingStoreUser?.progress || {} : {};

    // Normal startup hydrates one compact summary. Detailed progress remains
    // empty until the selected level listeners below stream their first
    // snapshots. A legacy account receives its migrated maps from the one-time
    // compatibility pass so that first upgraded session does not flicker.
    userData.progress.courseProgress = {
      ...(existingProgress.courseProgress || {}),
      [activeTargetLang]: hydration.summary,
    };
    userData.progress.languageLessons = {
      ...(existingProgress.languageLessons || {}),
      [activeTargetLang]: hydration.migrated
        ? hydration.languageLessons
        : existingProgress.languageLessons?.[activeTargetLang] || {},
    };
    userData.progress.tutorLanguageLessons = {
      ...(existingProgress.tutorLanguageLessons || {}),
      [activeTargetLang]: hydration.migrated
        ? hydration.tutorLanguageLessons
        : existingProgress.tutorLanguageLessons?.[activeTargetLang] || {},
    };
    userData.progress.languageFlashcards = {
      ...(existingProgress.languageFlashcards || {}),
      [activeTargetLang]: hydration.migrated
        ? hydration.languageFlashcards
        : existingProgress.languageFlashcards?.[activeTargetLang] || {},
    };

    return userData;
  } catch (e) {
    console.warn(
      "Progress hydration failed; continuing with the root user document:",
      e,
    );
    return userData;
  }
}

// Disables Chakra's exit animation on menus so the menu disappears
// immediately on select; enter animation is left at Chakra's default.
const INSTANT_EXIT_MOTION_PROPS = {
  variants: {
    enter: {
      visibility: "visible",
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.15,
        ease: [0, 0, 0.2, 1],
      },
    },
    exit: {
      transitionEnd: { visibility: "hidden" },
      opacity: 0,
      scale: 1,
      transition: { duration: 0 },
    },
  },
};

/* -------------------------------------------------------------------------------------------------
   Top Bar
--------------------------------------------------------------------------------------------------*/
function getTodayDailyXpFromHistory(history = {}) {
  const todayKey = getLocalDayKey(new Date());
  if (!todayKey || !history || typeof history !== "object") return 0;
  const todayXp = Number(history[todayKey]);
  return Number.isFinite(todayXp) ? todayXp : 0;
}

function getEffectiveDailyXpToday(data = {}) {
  const rawXp =
    data?.dailyXp ?? data?.stats?.dailyXp ?? data?.progress?.dailyXp;
  const parsedXp = Number(rawXp);
  const directXp = Number.isFinite(parsedXp) ? parsedXp : 0;
  const historyXp = getTodayDailyXpFromHistory(
    data?.dailyXpRecent || data?.dailyXpHistory,
  );
  return Math.max(directXp, historyXp);
}

// Active Voice-Only button: same glass look as the idle button (no teal
// fill) — just a brighter teal border and a slow, subtle breathing glow.
function voiceActiveButtonStyle(themeMode) {
  const light = themeMode === "light";
  const glow = light ? "13, 148, 136" : "45, 212, 191";
  return {
    variant: "outline",
    color: light ? "teal.700" : "teal.200",
    bg: light ? "rgba(255, 255, 255, 0.55)" : "rgba(255, 255, 255, 0.05)",
    border: "1.5px solid",
    borderColor: `rgba(${glow}, ${light ? 0.75 : 0.8})`,
    boxShadow: `0 0 0 0 rgba(${glow}, 0)`,
    _hover: { bg: `rgba(${glow}, ${light ? 0.1 : 0.14})` },
    sx: {
      "@keyframes voiceButtonBreathe": {
        "0%, 100%": { boxShadow: `0 0 0 0 rgba(${glow}, 0)` },
        "50%": {
          boxShadow: `0 0 10px 1px rgba(${glow}, ${light ? 0.22 : 0.3})`,
        },
      },
      animation: "voiceButtonBreathe 3.2s ease-in-out infinite",
      "@media (prefers-reduced-motion: reduce)": {
        animation: "none",
        boxShadow: `0 0 6px 0 rgba(${glow}, ${light ? 0.18 : 0.24})`,
      },
    },
  };
}

function TopBar({
  appLanguage,
  user,
  activeNpub,
  activeNsec,
  auth,
  cefrResult,
  cefrLoading,
  cefrError,
  onPatchSettings,
  onSwitchedAccount,
  settingsOpen,
  closeSettings,
  onRunCefrAnalysis,
  onSelectIdentity,
  isIdentitySaving = false,
  tabOrder = [],
  tabLabels = {},
  tabIcons = {},
  currentTab = "realtime",
  onSelectTab,
  viewMode,

  // 🆕 timer props
  hasTimer,
  isTimerRunning,
  timerPaused,
  timerDurationSeconds,
  onOpenTimerModal,
  onTogglePauseTimer,
  // 🆕 daily goal modal props
  onOpenDailyGoalModal,
  // 🆕 allow posts props
  allowPosts,
  onAllowPostsChange,
  // 🆕 sound effects props
  soundEnabled,
  onSoundEnabledChange,
  // 🆕 sound volume props
  soundVolume,
  onVolumeChange,
  onVolumeSave,
  // 🆕 tutor volume props
  tutorVolume,
  onTutorVolumeChange,
  onTutorVolumeSave,
  playSound,
  // 🆕 mobile detection prop
  isMobile,
  postNostrContent,
  onSupportLangChange,
  pendingLangRef,
  patreonStatusPayload,
  patreonStatusResolved = false,
  patreonResult = "",
  patreonStatusError = "",
  isPatreonBusy = false,
  onPatreonRefresh,
  onPatreonRetry,
  onPatreonReconnect,
  onPatreonDisconnect,
  onPatreonCheckout,
  onPatreonReplace,
  onPatreonCancelReplacement,
  invitePasses,
  openSubscriptionTab = false,
  initialSettingsTab = 0,
  settingsTabNonce = 0,
  onSubscriptionSurfaceOpen,
  onOpenProficiencyModal,
  onStartVoiceMode,
}) {
  const voiceActive = useHandsFreeVoiceStore((s) => s.active);
  const voiceStatus = useHandsFreeVoiceStore((s) => s.status);
  const toggleVoicePause = useHandsFreeVoiceStore((s) => s.togglePause);
  const stopVoiceSession = useHandsFreeVoiceStore((s) => s.stopSession);
  const reclaimVoiceOrchestrator = useHandsFreeVoiceStore(
    (s) => s.reclaimFromNativeVoiceSurface,
  );
  const playSliderTick = useSoundSettings((s) => s.playSliderTick);
  const toast = useToast();
  const navigate = useNavigate();
  const { isUpdateReady, uiState, errorMessage, applyUpdate } = useAppUpdate();
  const showUpdateBar = Boolean(isUpdateReady);
  const t = translations[appLanguage] || translations.en;
  const isRtlApp = getLanguageDirection(appLanguage) === "rtl";
  const themeMode = useThemeStore((s) => s.themeMode);
  const syncThemeMode = useThemeStore((s) => s.syncThemeMode);
  const showTutorPauseControl = isOpenAITutorProvider();
  const showTutorVolumeControl = !showTutorPauseControl;
  const [settingsTabIndex, setSettingsTabIndex] = useState(0);
  const subscriptionSurfaceOpenRef = useRef(onSubscriptionSurfaceOpen);
  useEffect(() => {
    subscriptionSurfaceOpenRef.current = onSubscriptionSurfaceOpen;
  }, [onSubscriptionSurfaceOpen]);
  // Defer mounting the heavy settings body until after the open animation has
  // started painting. On iOS Safari, mounting the full drawer tree in the same
  // commit as the open transition blocks the first frame for several seconds.
  const [settingsBodyReady, setSettingsBodyReady] = useState(false);
  useEffect(() => {
    if (!settingsOpen) {
      setSettingsBodyReady(false);
      return undefined;
    }
    // Two RAFs: first frame paints the (empty) drawer, second frame begins
    // mounting children so the open animation actually shows.
    let outer = 0;
    let inner = 0;
    outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setSettingsBodyReady(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      if (inner) cancelAnimationFrame(inner);
    };
  }, [settingsOpen]);
  const settingsSwipeDismiss = useBottomDrawerSwipeDismiss({
    isOpen: settingsOpen,
    onClose: closeSettings,
  });

  const [isPostsInfoOpen, setIsPostsInfoOpen] = useState(false);
  const resolvedUserNpub = (activeNpub || user?.npub || "").trim();
  const dittoProfileUrl = resolvedUserNpub
    ? `https://ditto.pub/${resolvedUserNpub}`
    : "https://ditto.pub";

  // ---- Local draft state (no autosave) ----
  const p = user?.progress || {};
  const [level, setLevel] = useState(migrateToCEFRLevel(p.level) || "Pre-A1");
  const [tutorVoice, setTutorVoice] = useState(
    normalizeTutorVoice(p.tutorVoice || p.voice),
  );
  // Gemini 4 Live voice picked per practice language ({ es: "...", ... }).
  const [tutorVoiceByLang, setTutorVoiceByLang] = useState(() =>
    normalizePracticeLanguageVoices(p.tutorVoiceByLang),
  );
  const defaultPersonaSupportLang = appLanguage;
  const defaultPersona =
    personaForSupportLanguage(
      p.tutorVoicePersona ?? p.voicePersona,
      defaultPersonaSupportLang,
    ) ??
    personaDefaultFor(defaultPersonaSupportLang) ??
    translations.en.onboarding_persona_default_example;
  const [voicePersona, setVoicePersona] = useState(defaultPersona);
  const [targetLang, setTargetLang] = useState(
    normalizePracticeLanguage(p.targetLang, DEFAULT_TARGET_LANGUAGE),
  );
  const [communityLanguageCode, setCommunityLanguageCode] = useState(null);
  const [showTranslations, setShowTranslations] = useState(
    typeof p.showTranslations === "boolean" ? p.showTranslations : true,
  );
  const [pauseMs, setPauseMs] = useState(
    Number.isFinite(p.pauseMs) ? p.pauseMs : DEFAULT_VOICE_PAUSE_MS,
  );
  const [helpRequest, setHelpRequest] = useState(
    p.helpRequest ?? user?.helpRequest ?? "",
  );
  const [practicePronunciation, setPracticePronunciation] = useState(
    !!p.practicePronunciation,
  );
  const textDraftRef = useRef({ voicePersona: null, helpRequest: null });
  const textDraftClearTimersRef = useRef({});
  const rememberTextDraft = useCallback((key, value) => {
    clearTimeout(textDraftClearTimersRef.current[key]);
    textDraftRef.current[key] = { value, at: Date.now() };
  }, []);
  const releaseTextDraftSoon = useCallback((key, value) => {
    clearTimeout(textDraftClearTimersRef.current[key]);
    textDraftClearTimersRef.current[key] = setTimeout(() => {
      const draft = textDraftRef.current[key];
      if (draft && draft.value === value) {
        textDraftRef.current[key] = null;
      }
    }, 6000);
  }, []);
  const preferTextDraft = useCallback((key, savedValue) => {
    const draft = textDraftRef.current[key];
    return draft ? draft.value : savedValue;
  }, []);
  useEffect(
    () => () => {
      Object.values(textDraftClearTimersRef.current).forEach(clearTimeout);
    },
    [],
  );
  const vadSecondsLabel = uiCopy(appLanguage, {
    en: "seconds",
    es: "segundos",
    pt: "segundos",
    it: "secondi",
    fr: "secondes",
    de: "Sekunden",
    ja: "秒",
    ar: "ثواني",
    zh: "秒",
    hi: "सेकंड",
  });
  const pauseSeconds = new Intl.NumberFormat(getLanguageLocale(appLanguage), {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(pauseMs / 1000);
  const vadHint =
    t.onboarding_vad_hint ||
    uiCopy(appLanguage, {
      en: "Shorter = more responsive; longer = gives you time to finish speaking. 0.6 seconds is recommended for a quick response.",
      es: "Más corta = más sensible; más larga = te deja terminar de hablar. 0.6 segundos es lo recomendado para una respuesta rápida.",
      pt: "Mais curta = mais responsiva; mais longa = dá tempo para terminar de falar. 0,6 segundos é o recomendado para uma resposta rápida.",
      it: "Più breve = più reattiva; più lunga = ti lascia finire di parlare. 0,6 secondi è consigliato per una risposta rapida.",
      fr: "Plus court = plus réactif ; plus long = te laisse finir de parler. 0,6 seconde est recommandée pour une réponse rapide.",
      de: "Kürzer = reaktionsschneller; länger = gibt dir Zeit, auszusprechen. 0,6 Sekunden werden für eine schnelle Antwort empfohlen.",
      ja: "短いほど反応が速く、長いほど話し終える時間ができます。素早い応答には0.6秒がおすすめです。",
      ar: "الأقصر = استجابة أسرع؛ الأطول = يديك وقت تخلص كلامك. ٠٫٦ ثانية مناسب لرد سريع.",
      zh: "更短 = 反应更快；更长 = 给你更多时间说完。快速回应建议 0.6 秒。",
      hi: "छोटा रखने पर जवाब जल्दी आता है; लंबा रखने पर आपको बात पूरी करने का समय मिलता है। जल्दी जवाब के लिए 0.6 सेकंड सही रहता है।",
    });

  // Japanese is visible for everyone (beta label applied in UI)
  const showJapanese = true;

  const supportLanguageOptions = useMemo(
    () => getSupportLanguageOptions({ ui: t, uiLang: appLanguage }),
    [appLanguage, t],
  );

  const practiceLanguageOptions = useMemo(
    () =>
      getPracticeLanguageOptions({
        ui: t,
        uiLang: appLanguage,
        showJapanese,
      }),
    [appLanguage, showJapanese, t],
  );
  const selectedSupportOption =
    supportLanguageOptions.find((option) => option.value === appLanguage) ||
    supportLanguageOptions[0];
  const selectedPracticeOption =
    practiceLanguageOptions.find((option) => option.value === targetLang) ||
    practiceLanguageOptions[0];

  // Refill draft when store changes
  useEffect(() => {
    const q = user?.progress || {};
    setLevel(migrateToCEFRLevel(q.level) || "Pre-A1");
    setTutorVoice(normalizeTutorVoice(q.tutorVoice || q.voice));
    setTutorVoiceByLang(normalizePracticeLanguageVoices(q.tutorVoiceByLang));
    const draftSupportLang = pendingLangRef.current || appLanguage;
    const nextVoicePersona =
      personaForSupportLanguage(
        q.tutorVoicePersona ?? q.voicePersona,
        draftSupportLang,
      ) ??
      personaDefaultFor(draftSupportLang) ??
      translations.en.onboarding_persona_default_example;
    setVoicePersona(preferTextDraft("voicePersona", nextVoicePersona));
    // A saved persona that is still an old shipped default was never
    // customized: save the current default wording so the Tutor and
    // Hands-Free speak with it too, not just this settings field.
    const storedPersona = q.tutorVoicePersona ?? q.voicePersona;
    if (
      user?.progress &&
      isLegacyDefaultPersona(storedPersona) &&
      nextVoicePersona &&
      !isLegacyDefaultPersona(nextVoicePersona)
    ) {
      void persistSettings({ tutorVoicePersona: nextVoicePersona });
    }
    setTargetLang(
      normalizePracticeLanguage(q.targetLang, DEFAULT_TARGET_LANGUAGE),
    );
    setShowTranslations(
      typeof q.showTranslations === "boolean" ? q.showTranslations : true,
    );
    setPauseMs(Number.isFinite(q.pauseMs) ? q.pauseMs : DEFAULT_VOICE_PAUSE_MS);
    const nextHelpRequest = String(q.helpRequest ?? user?.helpRequest ?? "");
    setHelpRequest(preferTextDraft("helpRequest", nextHelpRequest));
    setPracticePronunciation(!!q.practicePronunciation);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.progress, user?.helpRequest]);

  useEffect(() => {
    const localizedDefault = personaDefaultFor(appLanguage);
    const current = (voicePersona || "").trim();

    if (
      isDefaultPersonaValue(current) &&
      localizedDefault &&
      current !== localizedDefault
    ) {
      setVoicePersona(localizedDefault);
      persistSettings({ tutorVoicePersona: localizedDefault });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appLanguage]);

  const persistSettings = useCallback(
    async (partial = {}) => {
      try {
        await Promise.resolve(onPatchSettings?.(partial));
      } catch (e) {
        toast({
          status: "error",
          title: uiCopy(appLanguage, {
            en: "Save failed",
            es: "Error al guardar",
            it: "Salvataggio non riuscito",
            ja: "保存に失敗しました",
            zh: "保存失败",
            pt: "Não foi possível salvar",
            fr: "Échec de l’enregistrement",
            hi: "सहेजा नहीं जा सका",
            ar: "ماقدرناش نحفظ",
          }),
          description: String(e?.message || e),
        });
      }
    },
    [onPatchSettings, toast, appLanguage],
  );
  const persistSettingsAfterPaint = useCallback(
    (partial = {}) => {
      const run = () => {
        void persistSettings(partial);
      };

      if (typeof window === "undefined" || !window.requestAnimationFrame) {
        setTimeout(run, 0);
        return;
      }

      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(run);
      });
    },
    [persistSettings],
  );
  const handlePracticeLanguageChange = useCallback(
    (value) => {
      playSound(selectSound);
      if (isCommunityResourceLanguage(value)) {
        setCommunityLanguageCode(value);
        return;
      }
      setTargetLang(value);
      persistSettingsAfterPaint({ targetLang: value });
    },
    [persistSettingsAfterPaint, playSound],
  );

  // Debounced persist for text inputs (tutorVoicePersona, helpRequest)
  const debounceRef = useRef(null);
  const debouncedPersist = useCallback(
    (partial, delay = 400) => {
      clearTimeout(debounceRef.current);
      const textDrafts = [];
      if (Object.prototype.hasOwnProperty.call(partial, "tutorVoicePersona")) {
        textDrafts.push({
          key: "voicePersona",
          value: partial.tutorVoicePersona,
        });
      }
      if (Object.prototype.hasOwnProperty.call(partial, "helpRequest")) {
        textDrafts.push({ key: "helpRequest", value: partial.helpRequest });
      }
      return new Promise((resolve, reject) => {
        debounceRef.current = setTimeout(() => {
          void persistSettings(partial)
            .then(resolve)
            .catch(reject)
            .finally(() => {
              textDrafts.forEach(({ key, value }) =>
                releaseTextDraftSoon(key, value),
              );
            });
        }, delay);
      });
    },
    [persistSettings, releaseTextDraftSoon],
  );

  useEffect(() => {
    if (settingsOpen) {
      const nextIndex = openSubscriptionTab
        ? 2
        : Number.isInteger(initialSettingsTab)
          ? Math.max(0, Math.min(2, initialSettingsTab))
          : 0;
      setSettingsTabIndex(nextIndex);
      if (nextIndex === 2) subscriptionSurfaceOpenRef.current?.();
    }
  }, [openSubscriptionTab, initialSettingsTab, settingsTabNonce, settingsOpen]);

  /* ---------------------------
     Daily goal HUD (left side)
  --------------------------- */
  const MS_24H = 24 * 60 * 60 * 1000;
  const [dailyGoalXp, setDailyGoalXp] = useState(0);
  const [dailyXp, setDailyXp] = useState(0);
  const [dailyResetAt, setDailyResetAt] = useState(null);
  const [completedGoalDates, setCompletedGoalDates] = useState([]);
  const [dailyXpHistory, setDailyXpHistory] = useState({});

  // Keep a local draft for settings input
  const [goalDraft, setGoalDraft] = useState(0);

  const handleDailyGoalChange = useCallback(
    async (rawValue) => {
      const parsed = Math.max(0, Math.floor(Number(rawValue) || 0));
      setGoalDraft(rawValue);
      setDailyGoalXp(parsed);

      if (!activeNpub) return;
      try {
        await setDoc(
          doc(database, "users", activeNpub),
          { dailyGoalXp: parsed },
          { merge: true },
        );
      } catch (e) {
        toast({
          status: "error",
          title: uiCopy(appLanguage, {
            en: "Save failed",
            es: "Error al guardar",
            it: "Salvataggio non riuscito",
            ja: "保存に失敗しました",
            zh: "保存失败",
            pt: "Não foi possível salvar",
            fr: "Échec de l’enregistrement",
            hi: "सहेजा नहीं जा सका",
            ar: "ماقدرناش نحفظ",
          }),
          description: String(e?.message || e),
        });
      }
    },
    [activeNpub, appLanguage, toast],
  );

  useEffect(() => {
    if (!activeNpub || !user || typeof user !== "object") return;
    let cancelled = false;
    const data = user;
    const ref = doc(database, "users", activeNpub);

    // Only check genuinely root-only legacy fields here. dailyQuest* and
    // companionMemory are hydrated into useUserStore from subcollections on V2
    // accounts, so checking them on the in-memory store falsely re-triggered
    // migration on every XP update. Raw root-doc legacy fields are checked in
    // useAccountSnapshot below.
    if (
      Number(data?.schemaVersion || 1) < USER_SCHEMA_VERSION ||
      data?.dailyXpHistory ||
      data?.completedGoalDates ||
      data?.lessonGoalCounts ||
      Object.hasOwn(data, "progress.lastActiveAt")
    ) {
      void migrateUserToSchemaV2(database, activeNpub).catch((error) => {
        console.warn("Deferred user data cleanup failed:", error);
      });
    }

    const goal = getEffectiveDailyGoalXp(data);
    let resetISO = data?.dailyResetAt || null;
    const completedDates = Array.isArray(data?.completedGoalDates)
      ? data.completedGoalDates
      : [];
    const xpHistory =
      data?.dailyXpRecent && typeof data.dailyXpRecent === "object"
        ? data.dailyXpRecent
        : data?.dailyXpHistory && typeof data.dailyXpHistory === "object"
          ? data.dailyXpHistory
          : {};
    let dxp = getEffectiveDailyXpToday({
      ...data,
      dailyXpRecent: xpHistory,
    });

    const expired = hasDailyGoalResetExpired(resetISO);
    const missedDays = countMissedDailyGoalWindows(data, new Date());

    const syncDailyGoalState = async () => {
      if (goal > 0 && (expired || missedDays > 0)) {
        try {
          await runTransaction(database, async (tx) => {
            const latestSnap = await tx.get(ref);
            const latestData = latestSnap.exists() ? latestSnap.data() : {};
            const latestExpired = hasDailyGoalResetExpired(
              latestData?.dailyResetAt,
            );
            const latestMissed = countMissedDailyGoalWindows(
              latestData,
              new Date(),
            );
            if (!latestExpired && latestMissed <= 0) return;

            tx.set(
              ref,
              {
                ...buildDailyGoalResetFields(latestData, new Date(), {
                  resetWindow: latestExpired,
                }),
                updatedAt: new Date().toISOString(),
              },
              { merge: true },
            );
          });
        } catch (error) {
          console.warn("Failed to apply daily goal reset:", error);
        }
        if (expired) {
          dxp = getTodayDailyXpFromHistory(xpHistory);
          resetISO = data?.dailyResetAt || resetISO;
        }
      }

      if (cancelled) return;
      setDailyGoalXp(goal);
      setGoalDraft(goal);
      setDailyXp(dxp);
      setDailyResetAt(resetISO);
      setCompletedGoalDates(completedDates);
      setDailyXpHistory(xpHistory);
    };

    void syncDailyGoalState();
    return () => {
      cancelled = true;
    };
  }, [
    activeNpub,
    user?.schemaVersion,
    user?.dailyResetAt,
    user?.dailyGoalXp,
    user?.dailyXp,
    user?.dailyXpRecent,
    user?.dailyXpHistory,
    user?.completedGoalDates,
    user?.lastGoalDayKey,
    user?.dailyGoalPetLastAccountedDay,
    user?.dailyGoalPetReachedDates,
    user?.createdAt,
    user?.progress?.dailyGoalXp,
    user?.stats?.dailyGoalXp,
    user?.lessonGoalCounts,
  ]);

  // Sync local dailyXp/dailyGoalXp from the user prop so XP awarded via
  // setUser(fresh) — e.g. from the immersion drawer reward claim — updates
  // the progress bar immediately without waiting for the Firestore
  // onSnapshot round-trip.
  useEffect(() => {
    setDailyXp(getEffectiveDailyXpToday(user || {}));
    const goal = getEffectiveDailyGoalXp(user || {});
    if (Number.isFinite(goal)) setDailyGoalXp(goal);
  }, [
    user?.dailyXp,
    user?.dailyGoalXp,
    user?.dailyXpRecent,
    user?.dailyXpHistory,
    user?.progress?.dailyGoalXp,
    user?.progress?.dailyXp,
    user?.stats?.dailyGoalXp,
    user?.stats?.dailyXp,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleLocalDailyXpAwarded = (event) => {
      const detail = event?.detail || {};
      const eventNpub = typeof detail.npub === "string" ? detail.npub : "";
      if (eventNpub && activeNpub && eventNpub !== activeNpub) return;

      const nextDailyXp = Number(detail.dailyXp);
      const amount = Number(detail.amount);
      const nextGoal = Number(detail.dailyGoalXp);

      if (Number.isFinite(nextDailyXp)) {
        setDailyXp((prev) => Math.max(Number(prev) || 0, nextDailyXp));
      } else if (Number.isFinite(amount) && amount > 0) {
        setDailyXp((prev) => (Number(prev) || 0) + amount);
      }

      if (Number.isFinite(nextGoal)) {
        setDailyGoalXp(nextGoal);
      }
    };

    window.addEventListener(
      "daily-goal:localXpAwarded",
      handleLocalDailyXpAwarded,
    );
    return () =>
      window.removeEventListener(
        "daily-goal:localXpAwarded",
        handleLocalDailyXpAwarded,
      );
  }, [activeNpub]);

  const dailyRawPct =
    dailyGoalXp > 0
      ? Math.max(0, Math.round((dailyXp / dailyGoalXp) * 100))
      : 0;
  const dailyDone = dailyGoalXp > 0 && dailyXp >= dailyGoalXp;
  // Daily XP HUD tiers: reward blue (light) / teal (dark) at 100%+,
  // purple past 50%, neutral gray below.
  const dailyGoalHudColor =
    dailyRawPct >= 100
      ? themeMode === "light"
        ? "#39BFD1"
        : "#2dd4bf"
      : dailyRawPct > 50
        ? themeMode === "light"
          ? "#6d28d9"
          : "#b794f4"
        : themeMode === "light"
          ? "#4b5563"
          : "whiteAlpha.700";
  const dailyGoalHudTextColor =
    themeMode === "light" && dailyRawPct >= 100 ? "#167F91" : dailyGoalHudColor;
  const dailyGoalLabel = uiCopy(appLanguage, {
    en: "Daily XP",
    es: "XP diaria",
    pt: "XP diário",
    fr: "XP du jour",
    it: "XP giornaliera",
    de: "Tägliche XP",
    ja: "今日のXP",
    zh: "每日 XP",
    ru: "Ежедневный XP",
    ar: "XP اليومية",
    hi: "दैनिक XP",
  });

  const cefrTimestamp =
    cefrResult?.updatedAt &&
    new Date(cefrResult.updatedAt).toLocaleString(getSortLocale(appLanguage));

  // The iOS freeze came from the heavy SkillTree mode surface underneath the
  // overlay, not from the click sound itself. Keep the familiar feedback.
  const topBarPointerActionKeyRef = useRef(null);
  const runTopBarAction = useCallback(
    (action) => {
      if (!action) return;
      try {
        void playSound?.(selectSound);
      } catch (error) {
        console.warn("Failed to play top bar sound:", error);
      }
      action();
    },
    [playSound],
  );

  const getTopBarPressProps = useCallback(
    (key, action) => {
      const shouldOpenOnPointerDown =
        key === "daily-goal" || key === "session-timer";

      return {
        touchAction: "manipulation",
        cursor: "pointer",
        onPointerDown: shouldOpenOnPointerDown
          ? (event) => {
              if (event.button != null && event.button !== 0) return;
              event.preventDefault();
              topBarPointerActionKeyRef.current = key;
              runTopBarAction(action);

              if (typeof window !== "undefined") {
                window.setTimeout(() => {
                  if (topBarPointerActionKeyRef.current === key) {
                    topBarPointerActionKeyRef.current = null;
                  }
                }, 350);
              }
            }
          : undefined,
        onClick: () => {
          if (topBarPointerActionKeyRef.current === key) {
            topBarPointerActionKeyRef.current = null;
            return;
          }
          runTopBarAction(action);
        },
      };
    },
    [runTopBarAction],
  );

  // Keep every icon-only top-bar action on the same sizing path. Chakra's
  // Button and IconButton defaults otherwise produce subtly different boxes.
  const topBarControlProps = {
    size: "sm",
    w: "32px",
    h: "32px",
    minW: "32px",
    p: 0,
    borderRadius: "13px",
    style: { cornerShape: "superellipse(1.6)" },
  };

  return (
    <>
      {/* ---- Header (responsive) ---- */}
      <Box
        as="header"
        position="sticky"
        top={0}
        zIndex={100}
        w="100%"
        borderBottom={themeMode === "light" ? "none" : "1px solid #000026ff"}
      >
        <GlassContainer
          borderRadius={0}
          blur={0.5}
          contrast={1.2}
          brightness={1.05}
          saturation={1.1}
          zIndex={100}
        >
          {showUpdateBar ? (
            <AppUpdateTopBar
              language={appLanguage}
              isApplying={uiState === "applying"}
              onUpdate={async () => {
                const ok = await applyUpdate();
                if (!ok && errorMessage) {
                  toast({
                    title: "Update notice",
                    description: errorMessage,
                    status: "info",
                    duration: 4000,
                    isClosable: true,
                  });
                }
              }}
            />
          ) : (
            <HStack
              w="100%"
              px={{ base: 2.5, md: 3.5 }}
              pt="calc(env(safe-area-inset-top, 0px) + 0.5rem)"
              pb={2}
              color="gray.100"
              spacing={{ base: 2, md: 3 }}
              justify="space-between"
              align="center"
            >
              {/* LEFT: Daily Goal ring + Session Timer ring */}
              <HStack spacing={2.5} minW={0} align="center">
                <Box
                  position="relative"
                  w="46px"
                  h="46px"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  flexShrink={0}
                  title={`${dailyGoalLabel}: ${dailyRawPct}%`}
                >
                  <DailyGoalRingBadge
                    progressPct={dailyRawPct}
                    isDone={dailyDone}
                  />
                  <IconButton
                    {...topBarControlProps}
                    variant={dailyDone ? "solid" : "outline"}
                    colorScheme="teal"
                    icon={dailyDone ? <FaCalendarCheck /> : <FaCalendarAlt />}
                    boxShadow={dailyDone ? "none" : undefined}
                    aria-label={uiCopy(appLanguage, {
                      en: "Open daily goal",
                      es: "Abrir meta diaria",
                      it: "Apri obiettivo giornaliero",
                      ja: "デイリー目標を開く",
                      zh: "打开每日目标",
                      pt: "Abrir meta diária",
                      fr: "Ouvrir l’objectif quotidien",
                      de: "Tagesziel öffnen",
                      hi: "दैनिक लक्ष्य खोलें",
                      ar: "افتح الهدف اليومي",
                    })}
                    borderColor="transparent"
                    _hover={dailyDone ? { boxShadow: "none" } : undefined}
                    _active={{ boxShadow: "none", transform: "none" }}
                    {...getTopBarPressProps("daily-goal", onOpenDailyGoalModal)}
                  />
                </Box>

                <Box
                  position="relative"
                  w="46px"
                  h="46px"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  flexShrink={0}
                >
                  <SessionTimerBadge
                    durationSeconds={timerDurationSeconds}
                    isRunning={isTimerRunning}
                    hasTimer={hasTimer}
                  />
                  <IconButton
                    {...topBarControlProps}
                    colorScheme="teal"
                    variant={isTimerRunning ? "solid" : "outline"}
                    icon={<FiClock />}
                    boxShadow={isTimerRunning ? "none" : undefined}
                    borderColor="transparent"
                    aria-label={uiCopy(appLanguage, {
                      en: "Open timer",
                      es: "Abrir temporizador",
                      it: "Apri timer",
                      ja: "タイマーを開く",
                      zh: "打开计时器",
                      pt: "Abrir temporizador",
                      fr: "Ouvrir le minuteur",
                      de: "Timer öffnen",
                      hi: "टाइमर खोलें",
                      ar: "افتح المؤقت",
                    })}
                    _hover={isTimerRunning ? { boxShadow: "none" } : undefined}
                    _active={{ boxShadow: "none", transform: "none" }}
                    {...getTopBarPressProps("session-timer", onOpenTimerModal)}
                  />
                </Box>
              </HStack>

              <Spacer />

              <HStack spacing={2} flexShrink={0} align="center">
                {voiceActive ? (
                  voiceStatus === "yielding" ? (
                    <>
                      <IconButton
                        {...topBarControlProps}
                        w="36px"
                        h="36px"
                        minW="36px"
                        borderRadius="14px"
                        colorScheme="teal"
                        {...voiceActiveButtonStyle(themeMode)}
                        icon={
                          <TopBarVoiceWaveIcon
                            voiceActive={voiceActive}
                            voiceStatus={voiceStatus}
                            size={16}
                          />
                        }
                        aria-label={handsFreeCopy(appLanguage, "takeOverAria")}
                        title={handsFreeCopy(appLanguage, "takeOverAria")}
                        _active={{ transform: "scale(0.96)" }}
                        onClick={() => {
                          playSound?.(selectSound);
                          void reclaimVoiceOrchestrator();
                        }}
                      />
                      <IconButton
                        {...topBarControlProps}
                        w="36px"
                        h="36px"
                        minW="36px"
                        borderRadius="14px"
                        colorScheme="teal"
                        variant="outline"
                        icon={<FiX size={15} />}
                        boxShadow="none"
                        aria-label={handsFreeCopy(appLanguage, "exitAria")}
                        title={handsFreeCopy(appLanguage, "exitAria")}
                        _hover={{ boxShadow: "none" }}
                        _active={{
                          boxShadow: "none",
                          transform: "scale(0.96)",
                        }}
                        onClick={() => {
                          playSound?.(selectSound);
                          void stopVoiceSession();
                        }}
                      />
                    </>
                  ) : (
                    <>
                      <IconButton
                        {...topBarControlProps}
                        w="36px"
                        h="36px"
                        minW="36px"
                        borderRadius="14px"
                        colorScheme="teal"
                        variant={
                          isVoiceRestingStatus(voiceStatus)
                            ? "solid"
                            : "outline"
                        }
                        icon={
                          isVoiceRestingStatus(voiceStatus) ? (
                            <FiPlay size={15} />
                          ) : (
                            <FiPause size={15} />
                          )
                        }
                        boxShadow="none"
                        aria-label={handsFreeCopy(
                          appLanguage,
                          isVoiceRestingStatus(voiceStatus)
                            ? "resumeAria"
                            : "pauseAria",
                        )}
                        title={handsFreeCopy(
                          appLanguage,
                          isVoiceRestingStatus(voiceStatus)
                            ? "resumeAria"
                            : "pauseAria",
                        )}
                        _hover={{ boxShadow: "none" }}
                        _active={{
                          boxShadow: "none",
                          transform: "scale(0.96)",
                        }}
                        onClick={() => {
                          playSound?.(selectSound);
                          toggleVoicePause();
                        }}
                      />
                      <Button
                        size="sm"
                        h="36px"
                        minW="36px"
                        px={2.5}
                        borderRadius="14px"
                        style={{ cornerShape: "superellipse(1.6)" }}
                        colorScheme="teal"
                        {...voiceActiveButtonStyle(themeMode)}
                        _active={{ transform: "scale(0.96)" }}
                        aria-label={handsFreeCopy(appLanguage, "exitAria")}
                        title={handsFreeCopy(appLanguage, "exitAria")}
                        onClick={() => {
                          playSound?.(selectSound);
                          void stopVoiceSession();
                        }}
                      >
                        <HStack spacing={1.5} align="center">
                          <TopBarVoiceWaveIcon
                            voiceActive={voiceActive}
                            voiceStatus={voiceStatus}
                            size={15}
                            listeningSize={24}
                          />
                          <FiX size={14} />
                        </HStack>
                      </Button>
                    </>
                  )
                ) : (
                  <IconButton
                    {...topBarControlProps}
                    w="36px"
                    h="36px"
                    minW="36px"
                    borderRadius="14px"
                    variant="outline"
                    colorScheme="teal"
                    icon={
                      <TopBarVoiceWaveIcon
                        voiceActive={voiceActive}
                        voiceStatus={voiceStatus}
                        size={16}
                      />
                    }
                    color={themeMode === "light" ? "teal.700" : "teal.200"}
                    borderColor={
                      themeMode === "light"
                        ? "rgba(13, 148, 136, 0.36)"
                        : "rgba(45, 212, 191, 0.36)"
                    }
                    bg={
                      themeMode === "light"
                        ? "rgba(255, 255, 255, 0.55)"
                        : "rgba(255, 255, 255, 0.05)"
                    }
                    boxShadow="none"
                    _hover={{
                      bg:
                        themeMode === "light"
                          ? "rgba(20, 184, 166, 0.10)"
                          : "rgba(45, 212, 191, 0.14)",
                      boxShadow: "none",
                    }}
                    _active={{ transform: "scale(0.96)", boxShadow: "none" }}
                    aria-label={handsFreeCopy(appLanguage, "globalStartAria")}
                    title={handsFreeCopy(appLanguage, "globalStartAria")}
                    onClick={() => {
                      playSound?.(selectSound);
                      void onStartVoiceMode?.();
                    }}
                  />
                )}
              </HStack>
            </HStack>
          )}
        </GlassContainer>
      </Box>

      {/* ---- Settings Drawer ---- */}
      <Drawer isOpen={settingsOpen} placement="bottom" onClose={closeSettings}>
        {/* Drawers intentionally have no overlay (overlays are modal-only). */}
        <DrawerContent
          {...settingsSwipeDismiss.drawerContentProps}
          motionProps={nativeAnchoredDrawerMotionProps}
          bg="gray.900"
          color="var(--app-text-primary)"
          borderTopRadius="24px"
          h="75vh"
          maxH="75vh"
          display="flex"
          flexDirection="column"
        >
          <BottomDrawerDragHandle
            isDragging={settingsSwipeDismiss.isDragging}
          />
          <DrawerBody
            pb={6}
            display="flex"
            flexDirection="column"
            flex={1}
            minH={0}
          >
            <Flex
              justify={isRtlApp ? "flex-start" : "flex-end"}
              mt={-2}
              mb={-2}
            >
              <IconButton
                aria-label={t.close || t.app_close || "Close"}
                icon={<CloseIcon boxSize={3} />}
                size="sm"
                variant="ghost"
                color="var(--app-text-muted)"
                _hover={{
                  color: "var(--app-text-primary)",
                  bg: "gray.800",
                }}
                onClick={closeSettings}
              />
            </Flex>
            {settingsBodyReady ? (
              <Tabs
                index={settingsTabIndex}
                onChange={(nextIndex) => {
                  setSettingsTabIndex(nextIndex);
                  if (nextIndex === 2) onSubscriptionSurfaceOpen?.();
                }}
                variant="unstyled"
                display="flex"
                flexDirection="column"
                flex={1}
                minH={0}
                isLazy
                lazyBehavior="keepMounted"
              >
                <Box maxW="600px" mx="auto" w="100%">
                  <TabList
                    mb={4}
                    mt={2}
                    gap={6}
                    flexWrap="wrap"
                    justifyContent="center"
                  >
                    <Tab
                      px={0}
                      pt={1}
                      pb={3}
                      position="relative"
                      fontWeight="semibold"
                      color="var(--app-text-muted)"
                      borderRadius="0"
                      bg="transparent"
                      border="none"
                      boxShadow="none"
                      outline="none"
                      _active={{ bg: "transparent" }}
                      _hover={{
                        color: "var(--app-text-primary)",
                        borderColor: "transparent",
                      }}
                      _focus={{
                        boxShadow: "none",
                        outline: "none",
                        borderColor: "transparent",
                      }}
                      _focusVisible={{
                        boxShadow: "none",
                        outline: "none",
                        borderColor: "transparent",
                      }}
                      sx={{
                        "&:hover": { borderColor: "transparent" },
                        "&:focus": {
                          outline: "none",
                          boxShadow: "none",
                          borderColor: "transparent",
                        },
                        "&:focus-visible": {
                          outline: "none",
                          boxShadow: "none",
                          borderColor: "transparent",
                        },
                        "&[data-focus]": {
                          outline: "none",
                          boxShadow: "none",
                          borderColor: "transparent",
                        },
                        "&[data-focus-visible]": {
                          outline: "none",
                          boxShadow: "none",
                          borderColor: "transparent",
                        },
                      }}
                      _after={{
                        content: '""',
                        position: "absolute",
                        left: 0,
                        right: 0,
                        bottom: "-1px",
                        height: "3px",
                        borderRadius: "full",
                        bgGradient: "linear(to-r, cyan.300, teal.400)",
                        opacity: 0,
                        transform: "scaleX(0.7)",
                        transformOrigin: "center",
                        transition: "all 0.2s ease",
                      }}
                      _selected={{
                        color: "var(--app-text-primary)",
                        _after: {
                          opacity: 1,
                          transform: "scaleX(1)",
                        },
                      }}
                    >
                      {t.ra_settings_title || "Settings"}
                    </Tab>
                    <Tab
                      px={0}
                      pt={1}
                      pb={3}
                      position="relative"
                      fontWeight="semibold"
                      color="var(--app-text-muted)"
                      borderRadius="0"
                      bg="transparent"
                      border="none"
                      boxShadow="none"
                      outline="none"
                      _active={{ bg: "transparent" }}
                      _hover={{
                        color: "var(--app-text-primary)",
                        borderColor: "transparent",
                      }}
                      _focus={{
                        boxShadow: "none",
                        outline: "none",
                        borderColor: "transparent",
                      }}
                      _focusVisible={{
                        boxShadow: "none",
                        outline: "none",
                        borderColor: "transparent",
                      }}
                      sx={{
                        "&:hover": { borderColor: "transparent" },
                        "&:focus": {
                          outline: "none",
                          boxShadow: "none",
                          borderColor: "transparent",
                        },
                        "&:focus-visible": {
                          outline: "none",
                          boxShadow: "none",
                          borderColor: "transparent",
                        },
                        "&[data-focus]": {
                          outline: "none",
                          boxShadow: "none",
                          borderColor: "transparent",
                        },
                        "&[data-focus-visible]": {
                          outline: "none",
                          boxShadow: "none",
                          borderColor: "transparent",
                        },
                      }}
                      _after={{
                        content: '""',
                        position: "absolute",
                        left: 0,
                        right: 0,
                        bottom: "-1px",
                        height: "3px",
                        borderRadius: "full",
                        bgGradient: "linear(to-r, cyan.300, teal.400)",
                        opacity: 0,
                        transform: "scaleX(0.7)",
                        transformOrigin: "center",
                        transition: "all 0.2s ease",
                      }}
                      _selected={{
                        color: "var(--app-text-primary)",
                        _after: {
                          opacity: 1,
                          transform: "scaleX(1)",
                        },
                      }}
                    >
                      {t.app_account_title || "Account"}
                    </Tab>
                    <Tab
                      px={0}
                      pt={1}
                      pb={3}
                      position="relative"
                      fontWeight="semibold"
                      color="var(--app-text-muted)"
                      borderRadius="0"
                      bg="transparent"
                      border="none"
                      boxShadow="none"
                      _hover={{ color: "var(--app-text-primary)" }}
                      _focusVisible={{ boxShadow: "none", outline: "none" }}
                      _after={{
                        content: '""',
                        position: "absolute",
                        left: 0,
                        right: 0,
                        bottom: "-1px",
                        height: "3px",
                        borderRadius: "full",
                        bgGradient: "linear(to-r, cyan.300, teal.400)",
                        opacity: 0,
                        transform: "scaleX(0.7)",
                        transition: "all 0.2s ease",
                      }}
                      _selected={{
                        color: "var(--app-text-primary)",
                        _after: { opacity: 1, transform: "scaleX(1)" },
                      }}
                    >
                      {
                        (
                          SUBSCRIPTION_SETTINGS_COPY[appLanguage] ||
                          SUBSCRIPTION_SETTINGS_COPY.en
                        ).tab
                      }
                    </Tab>
                  </TabList>
                </Box>
                <TabPanels flex={1} minH={0}>
                  <TabPanel
                    px={0}
                    pt={0}
                    pb={0}
                    display="flex"
                    flexDirection="column"
                    overflowY="auto"
                    minH={0}
                  >
                    <Box maxW="600px" mx="auto" w="100%">
                      <VStack align="stretch" spacing={3} pb={14}>
                        <Flex
                          direction={{ base: "column", md: "row" }}
                          align={{ base: "center", md: "flex-start" }}
                          gap={4}
                          width="100%"
                        >
                          <VStack
                            align="flex-start"
                            spacing={1}
                            width={{ base: "100%", md: "auto" }}
                            maxWidth={{ base: "320px", md: "none" }}
                          >
                            <Text
                              fontSize="xs"
                              fontWeight="semibold"
                              color="gray.400"
                            >
                              {translations[appLanguage]
                                .onboarding_support_menu_label || "Support:"}
                            </Text>
                            <Menu
                              autoSelect={false}
                              isLazy
                              onOpen={() => playSound(selectSound)}
                            >
                              <MenuButton
                                as={Button}
                                rightIcon={<ChevronDownIcon />}
                                variant="outline"
                                size="sm"
                                borderColor="gray.700"
                                bg="gray.800"
                                _hover={{ bg: "gray.750" }}
                                _active={{ bg: "gray.750" }}
                                width={{ base: "100%", md: "auto" }}
                                padding={5}
                                onClick={() => playSound(selectSound)}
                              >
                                <HStack spacing={2}>
                                  {selectedSupportOption?.flag}
                                  <Text as="span">
                                    {selectedSupportOption?.label}
                                  </Text>
                                </HStack>
                              </MenuButton>
                              <MenuList
                                borderColor="gray.700"
                                bg="gray.900"
                                maxH="300px"
                                overflowY="auto"
                                motionProps={INSTANT_EXIT_MOTION_PROPS}
                                sx={{
                                  "&::-webkit-scrollbar": {
                                    width: "8px",
                                  },
                                  "&::-webkit-scrollbar-track": {
                                    bg: "gray.800",
                                    borderRadius: "4px",
                                  },
                                  "&::-webkit-scrollbar-thumb": {
                                    bg: "gray.600",
                                    borderRadius: "4px",
                                  },
                                  "&::-webkit-scrollbar-thumb:hover": {
                                    bg: "gray.500",
                                  },
                                }}
                              >
                                <Box
                                  px={3}
                                  pt={2}
                                  pb={1}
                                  fontSize="xs"
                                  fontWeight="semibold"
                                  color="gray.400"
                                >
                                  {translations[appLanguage]
                                    .onboarding_support_menu_label ||
                                    "Support:"}
                                </Box>
                                <MenuOptionGroup
                                  type="radio"
                                  value={appLanguage}
                                  onChange={(value) => {
                                    const normalized = normalizeSupportLanguage(
                                      value,
                                      DEFAULT_SUPPORT_LANGUAGE,
                                    );
                                    playSound(selectSound);
                                    const shouldLocalizePersona =
                                      isDefaultPersonaValue(voicePersona);
                                    const nextPersona = shouldLocalizePersona
                                      ? personaForSupportLanguage(
                                          voicePersona,
                                          normalized,
                                        )
                                      : voicePersona;
                                    if (
                                      shouldLocalizePersona &&
                                      nextPersona &&
                                      nextPersona !== voicePersona
                                    ) {
                                      setVoicePersona(nextPersona);
                                    }
                                    // Persist only once the new language is
                                    // applied; an earlier write would echo
                                    // back via the snapshot before its UI
                                    // translations have loaded.
                                    const persistLanguage = () =>
                                      persistSettingsAfterPaint({
                                        supportLang: normalized,
                                        ...(shouldLocalizePersona && nextPersona
                                          ? { tutorVoicePersona: nextPersona }
                                          : {}),
                                      });
                                    if (onSupportLangChange) {
                                      onSupportLangChange(normalized, {
                                        afterApply: persistLanguage,
                                      });
                                    } else {
                                      persistLanguage();
                                    }
                                  }}
                                >
                                  {supportLanguageOptions.map((option) => (
                                    <MenuItemOption
                                      key={option.value}
                                      value={option.value}
                                      padding={5}
                                      onPointerDown={() => {
                                        playSound(selectSound);
                                        // Start fetching this language's UI
                                        // translations before the click lands.
                                        void ensureTranslationsLoaded(
                                          option.value,
                                        );
                                      }}
                                    >
                                      <HStack spacing={2}>
                                        {option.flag}
                                        <Text as="span">{option.label}</Text>
                                      </HStack>
                                    </MenuItemOption>
                                  ))}
                                </MenuOptionGroup>
                              </MenuList>
                            </Menu>
                          </VStack>

                          <VStack
                            align="flex-start"
                            spacing={1}
                            width={{ base: "100%", md: "auto" }}
                            maxWidth={{ base: "320px", md: "none" }}
                          >
                            <Text
                              fontSize="xs"
                              fontWeight="semibold"
                              color="gray.400"
                            >
                              {translations[appLanguage]
                                .onboarding_practice_menu_label || "Practice:"}
                            </Text>
                            <Menu
                              autoSelect={false}
                              isLazy
                              onOpen={() => playSound(selectSound)}
                            >
                              <MenuButton
                                as={Button}
                                rightIcon={<ChevronDownIcon />}
                                variant="outline"
                                size="sm"
                                borderColor="gray.700"
                                bg="gray.800"
                                _hover={{ bg: "gray.750" }}
                                _active={{ bg: "gray.750" }}
                                width={{ base: "100%", md: "auto" }}
                                px={4}
                                title={
                                  translations[appLanguage]
                                    .onboarding_practice_label_title
                                }
                                padding={5}
                                onClick={() => playSound(selectSound)}
                              >
                                <HStack spacing={2}>
                                  {selectedPracticeOption?.flag}
                                  <Text as="span">
                                    {selectedPracticeOption?.label}
                                  </Text>
                                </HStack>
                              </MenuButton>
                              <MenuList
                                borderColor="gray.700"
                                bg="gray.900"
                                maxH="300px"
                                overflowY="auto"
                                motionProps={INSTANT_EXIT_MOTION_PROPS}
                                sx={{
                                  "&::-webkit-scrollbar": {
                                    width: "8px",
                                  },
                                  "&::-webkit-scrollbar-track": {
                                    bg: "gray.800",
                                    borderRadius: "4px",
                                  },
                                  "&::-webkit-scrollbar-thumb": {
                                    bg: "gray.600",
                                    borderRadius: "4px",
                                  },
                                  "&::-webkit-scrollbar-thumb:hover": {
                                    bg: "gray.500",
                                  },
                                }}
                              >
                                <Box
                                  px={3}
                                  pt={2}
                                  pb={1}
                                  fontSize="xs"
                                  fontWeight="semibold"
                                  color="gray.400"
                                >
                                  {translations[appLanguage]
                                    .onboarding_practice_menu_label ||
                                    "Practice:"}
                                </Box>
                                <MenuOptionGroup
                                  type="radio"
                                  value={targetLang}
                                  onChange={handlePracticeLanguageChange}
                                >
                                  {practiceLanguageOptions.map((option) => (
                                    <MenuItemOption
                                      key={option.value}
                                      value={option.value}
                                      padding={5}
                                    >
                                      <HStack spacing={2}>
                                        {option.flag}
                                        <Text as="span">{option.label}</Text>
                                      </HStack>
                                    </MenuItemOption>
                                  ))}
                                </MenuOptionGroup>
                              </MenuList>
                            </Menu>
                          </VStack>
                        </Flex>

                        <Button
                          leftIcon={<LuBadgeCheck />}
                          size="sm"
                          variant="outline"
                          borderColor={
                            themeMode === "light" ? "cyan.700" : "cyan.600"
                          }
                          color={
                            themeMode === "light" ? "cyan.800" : "cyan.200"
                          }
                          padding={6}
                          _hover={{
                            bg: themeMode === "light" ? "cyan.50" : "cyan.900",
                          }}
                          onClick={() => {
                            closeSettings();
                            onOpenProficiencyModal?.();
                          }}
                          mt={4}
                        >
                          {uiCopy(appLanguage, {
                            en: "Change proficiency level",
                            es: "Cambiar nivel de competencia",
                            pt: "Alterar nível de proficiência",
                            it: "Modifica livello di competenza",
                            fr: "Modifier le niveau de compétence",
                            ja: "習熟度レベルを変更",
                            hi: "प्रवीणता स्तर बदलें",
                            ar: "تغيير مستوى الكفاءة",
                            zh: "更改语言水平",
                            de: "Sprachniveau ändern",
                          })}
                        </Button>

                        <LearningGoalSettings
                          npub={activeNpub}
                          targetLang={targetLang}
                          appLanguage={appLanguage}
                        />

                        <VoicePreferenceField
                          t={t}
                          {...tutorVoicePickerProps({
                            targetLang,
                            voiceByLang: tutorVoiceByLang,
                            tutorVoice,
                          })}
                          voicePersona={voicePersona}
                          targetLang={targetLang}
                          supportLang={appLanguage}
                          appLanguage={appLanguage}
                          onVoiceChange={(nextVoice, nextPersona) => {
                            const persona = String(
                              nextPersona ?? voicePersona ?? "",
                            ).slice(0, 240);
                            setVoicePersona(persona);
                            rememberTextDraft("voicePersona", persona);
                            const picked = tutorVoicePick(
                              targetLang,
                              nextVoice,
                            );
                            if (picked.tutorVoiceByLang) {
                              setTutorVoiceByLang((prev) => ({
                                ...prev,
                                ...picked.tutorVoiceByLang,
                              }));
                            } else {
                              setTutorVoice(picked.tutorVoice);
                            }
                            persistSettingsAfterPaint({
                              ...picked,
                              tutorVoicePersona: persona,
                            });
                          }}
                          onVoicePersonaChange={(next) => {
                            setVoicePersona(next);
                            rememberTextDraft("voicePersona", next);
                            return debouncedPersist({
                              tutorVoicePersona: next,
                            });
                          }}
                          onSelectSound={() => playSound(selectSound)}
                          menuListMotionProps={INSTANT_EXIT_MOTION_PROPS}
                          heading={
                            t.onboarding_section_voice_persona ||
                            "Tutor Voice & Personality"
                          }
                          // description={
                          //   t.onboarding_voice_desc ||
                          //   "Choose the voice and style for your tutor."
                          // }
                          personaPlaceholder={
                            (t.ra_persona_placeholder &&
                              t.ra_persona_placeholder.replace(
                                "{example}",
                                translations[appLanguage]
                                  .onboarding_persona_default_example,
                              )) ||
                            `e.g., ${translations[appLanguage].onboarding_persona_default_example}`
                          }
                        />

                        {showTutorPauseControl && (
                          <Box bg="gray.800" p={3} rounded="md">
                            <HStack justifyContent="space-between" mb={2}>
                              <Text fontSize="sm">
                                {t.ra_vad_label ||
                                  "How long to wait to respond to your speech"}
                              </Text>
                              <Text fontSize="sm" opacity={0.8}>
                                {pauseSeconds} {vadSecondsLabel}
                              </Text>
                            </HStack>
                            <Slider
                              aria-label="pause-slider"
                              min={200}
                              max={4000}
                              step={100}
                              value={pauseMs}
                              onChange={(val) => {
                                setPauseMs(val);
                                playSliderTick(val, 200, 4000);
                              }}
                              onChangeEnd={(value) =>
                                persistSettings({ pauseMs: value })
                              }
                            >
                              <SliderTrack
                                bg="gray.700"
                                h={3}
                                borderRadius="full"
                              >
                                <SliderFilledTrack bg="linear-gradient(90deg, #3CB371, #5dade2)" />
                              </SliderTrack>
                              <SliderThumb boxSize={6} />
                            </Slider>
                          </Box>
                        )}

                        {showTutorVolumeControl && (
                          <Box bg="gray.800" p={3} rounded="md">
                            <HStack justify="space-between" mb={2}>
                              <Text fontSize="sm">
                                {t.tutor_volume_label || "Tutor volume"}
                              </Text>
                              <Text fontSize="sm" opacity={0.8}>
                                ×{Number(tutorVolume).toFixed(1)}
                              </Text>
                            </HStack>
                            <Slider
                              aria-label="tutor-volume-slider"
                              min={0}
                              max={4}
                              step={0.1}
                              value={tutorVolume}
                              onChange={(val) => {
                                onTutorVolumeChange(val);
                                playSliderTick(val, 0, 4);
                              }}
                              onChangeEnd={(val) => onTutorVolumeSave(val)}
                            >
                              <SliderTrack
                                bg="gray.700"
                                h={3}
                                borderRadius="full"
                              >
                                <SliderFilledTrack bg="linear-gradient(90deg, #5dade2, #9370DB)" />
                              </SliderTrack>
                              <SliderThumb boxSize={6} />
                            </Slider>
                          </Box>
                        )}

                        <Box bg="gray.800" p={3} rounded="md">
                          <HStack justifyContent="space-between">
                            <Text fontSize="sm">
                              {t.sound_effects_label || "Sound effects"}
                            </Text>
                            <Switch
                              id="settings-sound-effects-switch"
                              isChecked={soundEnabled}
                              onChange={(e) =>
                                onSoundEnabledChange(e.target.checked)
                              }
                            />
                          </HStack>
                          <Text fontSize="xs" opacity={0.6} mt={2}>
                            {soundEnabled
                              ? t.sound_effects_enabled ||
                                "Sound effects are enabled."
                              : t.sound_effects_disabled ||
                                "Sound effects are muted."}
                          </Text>
                        </Box>

                        <Box bg="gray.800" p={3} rounded="md">
                          <HStack justifyContent="space-between" align="center">
                            <HStack spacing={1.5} align="center">
                              <Text fontSize="sm">
                                {t.teams_feed_allow_label || "Allow posts"}
                              </Text>
                              <IconButton
                                aria-label={
                                  t.allow_posts_info_aria ||
                                  "Learn more about posts and decentralized identity"
                                }
                                icon={<InfoOutlineIcon boxSize={3.5} />}
                                size="xs"
                                variant="ghost"
                                color="gray.400"
                                _hover={{
                                  color: "var(--app-text-primary)",
                                  bg: "whiteAlpha.200",
                                }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setIsPostsInfoOpen(true);
                                }}
                              />
                            </HStack>
                            <Switch
                              id="settings-allow-posts-switch"
                              isChecked={allowPosts}
                              onChange={(e) =>
                                onAllowPostsChange(e.target.checked)
                              }
                            />
                          </HStack>
                          <Text fontSize="xs" opacity={0.6} mt={2}>
                            {allowPosts
                              ? t.teams_feed_allow_enabled ||
                                "Automatic community posts enabled."
                              : t.teams_feed_allow_disabled ||
                                "Automatic community posts disabled."}
                          </Text>
                        </Box>

                        <ThemeModeField
                          value={themeMode}
                          compact={isMobile}
                          t={t}
                          onChange={(nextMode) => {
                            playSound(selectSound);
                            syncThemeMode(nextMode);
                            persistSettings({ themeMode: nextMode });
                          }}
                        />
                      </VStack>
                    </Box>
                  </TabPanel>
                  <TabPanel
                    px={0}
                    pt={0}
                    pb={0}
                    display="flex"
                    flexDirection="column"
                    overflowY="auto"
                    minH={0}
                  >
                    <Box maxW="600px" mx="auto" w="100%">
                      <FeatureErrorBoundary>
                        <Suspense
                          fallback={
                            <Flex justify="center" py={8}>
                              <LoadingEllipsis />
                            </Flex>
                          }
                        >
                          <IdentityPanel
                            onClose={closeSettings}
                            t={t}
                            appLanguage={appLanguage}
                            activeNpub={activeNpub}
                            activeNsec={activeNsec}
                            auth={auth}
                            onSwitchedAccount={onSwitchedAccount}
                            cefrResult={cefrResult}
                            cefrLoading={cefrLoading}
                            cefrError={cefrError}
                            onRunCefrAnalysis={() =>
                              onRunCefrAnalysis?.({ dailyGoalXp, dailyXp })
                            }
                            user={user}
                            onSelectIdentity={onSelectIdentity}
                            isIdentitySaving={isIdentitySaving}
                            postNostrContent={postNostrContent}
                            showHeader={false}
                          />
                        </Suspense>
                      </FeatureErrorBoundary>
                    </Box>
                  </TabPanel>
                  <TabPanel
                    px={0}
                    pt={0}
                    pb={0}
                    display="flex"
                    flexDirection="column"
                    overflowY="auto"
                    minH={0}
                  >
                    <Box maxW="600px" mx="auto" w="100%">
                      <SubscriptionSettingsPanel
                        appLanguage={appLanguage}
                        statusPayload={patreonStatusPayload}
                        isResolved={patreonStatusResolved}
                        isBusy={isPatreonBusy}
                        actionError={
                          patreonStatusError ||
                          patreonStatusPayload?.error ||
                          ""
                        }
                        patreonResult={patreonResult}
                        onRefresh={onPatreonRefresh}
                        onRetry={onPatreonRetry}
                        onReconnect={onPatreonReconnect}
                        onDisconnect={onPatreonDisconnect}
                        onCheckout={onPatreonCheckout}
                        onReplace={onPatreonReplace}
                        onCancelReplacement={onPatreonCancelReplacement}
                        invitePasses={invitePasses}
                      />
                    </Box>
                  </TabPanel>
                </TabPanels>
              </Tabs>
            ) : null}
          </DrawerBody>
        </DrawerContent>
      </Drawer>
      {Boolean(communityLanguageCode) && (
        <FeatureErrorBoundary>
          <Suspense fallback={null}>
            <CommunityLanguageResourcesModal
              isOpen={Boolean(communityLanguageCode)}
              onClose={() => setCommunityLanguageCode(null)}
              languageCode={communityLanguageCode}
              appLanguage={appLanguage}
            />
          </Suspense>
        </FeatureErrorBoundary>
      )}
      <Modal
        isOpen={isPostsInfoOpen}
        onClose={() => setIsPostsInfoOpen(false)}
        isCentered
        size="sm"
      >
        <ModalOverlay bg="blackAlpha.700" backdropFilter="blur(4px)" />
        <ModalContent
          mx={4}
          borderRadius="2xl"
          boxShadow="2xl"
          sx={{
            "& .chakra-modal__header": {
              paddingTop: "20px !important",
              paddingBottom: "4px !important",
            },
            "& .chakra-modal__body": {
              paddingTop: "4px !important",
              paddingBottom: "24px !important",
            },
          }}
        >
          <ModalHeader fontSize="lg" fontWeight="bold">
            {t.allow_posts_info_title || "Decentralized Identity"}
          </ModalHeader>
          <ModalCloseButton top={4} right={4} />
          <ModalBody>
            <Text fontSize="sm" opacity={0.88} lineHeight="tall">
              {t.allow_posts_info_desc ||
                "We use decentralized identity here, so your progress is posted in your profile feed."}
            </Text>
            {dittoProfileUrl && (
              <Box mt={4}>
                <Link
                  href={dittoProfileUrl}
                  isExternal
                  textDecoration="underline"
                  textUnderlineOffset="3px"
                  color={themeMode === "light" ? "cyan.700" : "cyan.300"}
                  _hover={{
                    color: themeMode === "light" ? "cyan.800" : "cyan.200",
                  }}
                  fontSize="sm"
                  fontWeight="medium"
                  display="inline-flex"
                  alignItems="center"
                  gap={1.5}
                >
                  {t.allow_posts_info_view_ditto || "View Ditto profile"}
                  <ExternalLinkIcon boxSize={3.5} />
                </Link>
              </Box>
            )}
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
}

/* -------------------------------------------------------------------------------------------------
   App root
--------------------------------------------------------------------------------------------------*/
const PATREON_STATUS_ENDPOINT = "/api/patreon/status";
const PATREON_REFRESH_STATUS_ENDPOINT = "/api/patreon/refresh-status";
const PATREON_LINK_START_ENDPOINT = "/api/patreon/link-start";
const PATREON_KEY_STATUS_ENDPOINT = "/api/patreon/key-status";
const PATREON_REPLACE_LINK_ENDPOINT = "/api/patreon/replace-link";
const PATREON_CANCEL_REPLACEMENT_ENDPOINT = "/api/patreon/cancel-replacement";
const PATREON_DISCONNECT_ENDPOINT = "/api/patreon/disconnect";
const PATREON_CHECKOUT_URL = "https://subscribe.piyali.app/membership";

export default function App() {
  const toast = useToast();
  const initRef = useRef(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isOnboardingRoute = location.pathname.startsWith("/onboarding");
  const isSubscriptionRoute = location.pathname.startsWith("/subscribe");
  const isMobile = useBreakpointValue({ base: true, md: false });
  const helpChatDisclosure = useDisclosure();
  const helpChatRef = useRef(null);
  const pendingHelpChatPromptRef = useRef("");
  const pendingHelpChatResolveRef = useRef(null);
  const [helpChatMounted, setHelpChatMounted] = useState(false);
  const attachHelpChatRef = useCallback((instance) => {
    helpChatRef.current = instance;
    if (instance && pendingHelpChatPromptRef.current) {
      const queued = pendingHelpChatPromptRef.current;
      const resolver = pendingHelpChatResolveRef.current;
      pendingHelpChatPromptRef.current = "";
      pendingHelpChatResolveRef.current = null;
      Promise.resolve(instance.openAndSend(queued))
        .then((reply) => resolver?.(typeof reply === "string" ? reply : ""))
        .catch(() => resolver?.(""));
    }
  }, []);
  useAppUpdate();
  useUpdateBlocker(
    "active-onboarding-subscription",
    isOnboardingRoute || isSubscriptionRoute,
    "Onboarding or subscription in progress",
  );
  const handleCloseHelpChat = useCallback(() => {
    pendingHelpChatPromptRef.current = "";
    if (pendingHelpChatResolveRef.current) {
      pendingHelpChatResolveRef.current("");
      pendingHelpChatResolveRef.current = null;
    }
    helpChatDisclosure.onClose();
  }, [helpChatDisclosure]);
  const handleSendToHelpChat = useCallback(
    async (text) => {
      const payload = (text || "").trim();
      if (!payload) return "";
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("nosabos:activity-menu", {
            detail: { action: "close" },
          }),
        );
      }
      setHelpChatMounted(true);
      helpChatDisclosure.onOpen();
      if (helpChatRef.current) {
        const reply = await helpChatRef.current.openAndSend(payload);
        return typeof reply === "string" ? reply : "";
      }
      return new Promise((resolve) => {
        pendingHelpChatPromptRef.current = payload;
        pendingHelpChatResolveRef.current = resolve;
      });
    },
    [helpChatDisclosure],
  );
  const [teamsOpen, setTeamsOpen] = useState(false);
  const [teamsDrawerMounted, setTeamsDrawerMounted] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [notesDrawerMounted, setNotesDrawerMounted] = useState(false);
  useEffect(() => {
    if (helpChatDisclosure.isOpen) setHelpChatMounted(true);
  }, [helpChatDisclosure.isOpen]);
  useEffect(() => {
    if (teamsOpen) setTeamsDrawerMounted(true);
  }, [teamsOpen]);
  useEffect(() => {
    if (notesOpen) setNotesDrawerMounted(true);
  }, [notesOpen]);
  const [memoryInitialTab, setMemoryInitialTab] = useState("repairs");
  const [memoryTabNonce, setMemoryTabNonce] = useState(0);
  const [settingsInitialTab, setSettingsInitialTab] = useState(0);
  const [settingsTabNonce, setSettingsTabNonce] = useState(0);
  const [tasksTickNow, setTasksTickNow] = useState(() => Date.now());
  const [pendingTeamInviteCount, setPendingTeamInviteCount] = useState(0);
  const [hasUnseenTeamInvite, setHasUnseenTeamInvite] = useState(false);
  const pendingTeamInviteIdsRef = useRef(null);
  const [teamsPreload, setTeamsPreload] = useState(null);
  const [preloadedTeamInvites, setPreloadedTeamInvites] = useState(null);

  // Keep the local daily quest and immersion date current, including after a sleeping tab resumes.
  useEffect(() => {
    const syncDay = () => {
      const current = Date.now();
      setTasksTickNow((prev) =>
        getLocalDayKey(prev) === getLocalDayKey(current) ? prev : current,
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

  // Notes store state for action bar animations
  const notesIsLoading = useNotesStore((s) => s.isLoading);
  const notesIsDone = useNotesStore((s) => s.isDone);

  const [isLoadingApp, setIsLoadingApp] = useState(true);
  // Show recovery controls when a signed-in account read is slow or fails.
  const [accountLoadFailed, setAccountLoadFailed] = useState(false);
  const accountLoadFailedRef = useRef(false);
  const accountLoadAttemptRef = useRef(0);
  // Latest connectDID, so retries (button or "online") never run a
  // closure from an earlier render.
  const connectDIDRef = useRef(null);

  // Zustand store
  const user = useUserStore((s) => s.user);
  const setUser = useUserStore((s) => s.setUser);
  const patchUser = useUserStore((s) => s.patchUser);
  const appLanguageSyncKeyRef = useRef("");
  const settingsWriteQueueRef = useRef(Promise.resolve());

  const SUBSCRIPTION_PASSCODE_KEY = "subscriptionPasscode";
  const subscriptionPasscode = (
    import.meta.env?.VITE_SUBSCRIPTION_PASSCODE || ""
  ).trim();
  const [storedPasscode] = useState(() =>
    typeof window !== "undefined"
      ? localStorage.getItem(SUBSCRIPTION_PASSCODE_KEY) || ""
      : "",
  );

  const storedUiLang = useMemo(() => {
    return detectInitialLanguage();
  }, []);

  const normalizeSupportLang = useCallback((raw) => {
    const normalized = normalizeSupportLanguage(raw, "");
    return normalized || undefined;
  }, []);

  const resolvedTargetLang = normalizePracticeLanguage(
    user?.progress?.targetLang,
    DEFAULT_TARGET_LANGUAGE,
  );
  const resolvedSupportLang =
    normalizeSupportLang(user?.progress?.supportLang) ||
    normalizeSupportLanguage(storedUiLang, DEFAULT_SUPPORT_LANGUAGE);
  const resolvedLevel = migrateToCEFRLevel(user?.progress?.level) || "Pre-A1";

  useEffect(() => {
    const nextLang = normalizeSupportLanguage(
      resolvedSupportLang,
      DEFAULT_SUPPORT_LANGUAGE,
    );
    // Ignore incoming Firestore value if it differs from a pending local selection
    // (stale snapshot arriving before the write is confirmed).
    if (pendingLangRef.current && nextLang !== pendingLangRef.current) return;
    const applyIncomingLanguage = () => {
      setAppLanguage((prev) => {
        if (prev === nextLang) return prev;
        return nextLang;
      });
      try {
        localStorage.setItem("appLanguage", nextLang);
      } catch {}
    };
    // Switch only once that language's UI translations are loaded (e.g. a
    // change made on another device), so the UI never flashes English.
    if (isTranslationsLoaded(nextLang)) {
      applyIncomingLanguage();
      return undefined;
    }
    let cancelled = false;
    void ensureTranslationsLoaded(nextLang).then(() => {
      if (!cancelled) applyIncomingLanguage();
    });
    return () => {
      cancelled = true;
    };
  }, [resolvedSupportLang]);

  useEffect(() => {
    const id = (
      user?.local_npub ||
      (typeof window !== "undefined"
        ? localStorage.getItem("local_npub")
        : "") ||
      ""
    ).trim();
    if (!id) return;

    const desiredAppLanguage = normalizeSupportLanguage(
      resolvedSupportLang,
      DEFAULT_SUPPORT_LANGUAGE,
    );
    if (pendingLangRef.current && desiredAppLanguage !== pendingLangRef.current)
      return;
    const persistedAppLanguage = normalizeSupportLanguage(
      user?.appLanguage,
      DEFAULT_SUPPORT_LANGUAGE,
    );

    if (persistedAppLanguage === desiredAppLanguage) return;

    const syncKey = `${id}:${desiredAppLanguage}`;
    if (appLanguageSyncKeyRef.current === syncKey) return;
    appLanguageSyncKeyRef.current = syncKey;
    patchUser?.({ appLanguage: desiredAppLanguage });

    updateDoc(doc(database, "users", id), {
      appLanguage: desiredAppLanguage,
      updatedAt: new Date().toISOString(),
    }).catch((error) => {
      if (appLanguageSyncKeyRef.current === syncKey) {
        appLanguageSyncKeyRef.current = "";
      }
      console.warn("Failed to sync appLanguage from supportLang:", error);
    });
  }, [patchUser, resolvedSupportLang, user?.appLanguage, user?.local_npub]);

  const dailyGoalTarget = useMemo(() => {
    return getEffectiveDailyGoalXp(user || {});
  }, [user]);

  const dailyXpToday = useMemo(() => {
    return getEffectiveDailyXpToday(user || {});
  }, [user]);

  const dailyGoalCompletedDates = useMemo(
    () =>
      Array.isArray(user?.completedGoalDates) ? user.completedGoalDates : [],
    [user?.completedGoalDates],
  );

  const dailyGoalXpHistory = useMemo(
    () =>
      user?.dailyXpRecent && typeof user.dailyXpRecent === "object"
        ? user.dailyXpRecent
        : user?.dailyXpHistory && typeof user.dailyXpHistory === "object"
          ? user.dailyXpHistory
          : {},
    [user?.dailyXpHistory, user?.dailyXpRecent],
  );

  const companionXp = useMemo(() => {
    const languageXp = getLanguageXp(user?.progress || {}, resolvedTargetLang);
    return Number.isFinite(languageXp) && languageXp >= 0 ? languageXp : 0;
  }, [user?.progress, resolvedTargetLang]);

  const companionLevel = useMemo(
    () => getCompanionLevelFromXp(companionXp),
    [companionXp],
  );

  const dailyGoalPetHealth = useMemo(
    () => getDailyGoalPetHealth(user || {}),
    [user],
  );

  const dailyGoalPetType = useMemo(
    () => getEffectivePetType(user?.dailyGoalPetType, companionLevel),
    [companionLevel, user?.dailyGoalPetType],
  );

  // const { sendOneSatToNpub, initWalletService, init, walletBalance } =
  //   useNostrWalletStore((state) => ({
  //     sendOneSatToNpub: state.sendOneSatToNpub, // renamed from cashTap
  //     initWalletService: state.initWalletService, // renamed from loadWallet
  //     init: state.init,
  //     walletBalance: state.walletBalance,
  //   }));
  const init = useNostrWalletStore((s) => s.init);
  const initWallet = useNostrWalletStore((s) => s.initWallet);
  const walletBalance = useNostrWalletStore((s) => s.walletBalance);
  const sendOneSatToNpub = useNostrWalletStore((s) => s.sendOneSatToNpub);
  const cashuWallet = useNostrWalletStore((s) => s.cashuWallet);

  // walletBalance is now a clean number from the store
  const totalWalletBalance = useMemo(() => {
    const numeric = Number(walletBalance);
    return Number.isFinite(numeric) ? numeric : 0;
  }, [walletBalance]);

  const hasSpendableBalance = Boolean(cashuWallet) && totalWalletBalance >= 1;

  // DID / auth
  const {
    generateNostrKeys,
    auth,
    postNostrContent,
    connectToNostr,
    getGlobalNotesWithProfilesByHashtag,
  } = useDecentralizedIdentity(
    typeof window !== "undefined" ? localStorage.getItem("local_npub") : "",
    typeof window !== "undefined" ? localStorage.getItem("local_nsec") : "",
  );

  // Active identity (npub/nsec)
  const [activeNpub, setActiveNpub] = useState(
    typeof window !== "undefined"
      ? (localStorage.getItem("local_npub") || "").trim()
      : "",
  );
  const [activeNsec, setActiveNsec] = useState(
    typeof window !== "undefined"
      ? (localStorage.getItem("local_nsec") || "").trim()
      : "",
  );

  const hasUserHydrated = Boolean(user);
  const activeTeamsPreload =
    teamsPreload?.npub === activeNpub ? teamsPreload : null;
  const teamsPreloadComplete = activeTeamsPreload?.memberProgress != null;

  useEffect(() => {
    if (!activeNpub) {
      setTeamsPreload(null);
      return undefined;
    }
    if (teamsPreloadComplete) return undefined;
    if (!teamsOpen && (isLoadingApp || !hasUserHydrated)) return undefined;
    let active = true;
    const delayMs = teamsOpen ? 0 : 2500;
    const timerId = setTimeout(async () => {
      try {
        const { getUserTeams, getTeamMemberProgress } =
          await import("./utils/teams");
        const teams = await getUserTeams(activeNpub);
        if (!active) return;
        setTeamsPreload({ npub: activeNpub, teams, memberProgress: null });
        const results = await Promise.allSettled(
          teams.map((team) =>
            getTeamMemberProgress(
              team.isCreator ? activeNpub : team.createdBy,
              team.id,
              activeNpub,
            ),
          ),
        );
        if (!active) return;
        const memberProgress = {};
        results.forEach((result, index) => {
          if (result.status === "fulfilled") {
            memberProgress[teams[index].id] = result.value;
          } else {
            console.error("Preload team member progress error", result.reason);
          }
        });
        setTeamsPreload({ npub: activeNpub, teams, memberProgress });
      } catch (error) {
        console.error("Preload teams error", error);
        if (active)
          setTeamsPreload({ npub: activeNpub, teams: [], memberProgress: {} });
      }
    }, delayMs);
    return () => {
      active = false;
      clearTimeout(timerId);
    };
  }, [
    activeNpub,
    teamsOpen,
    isLoadingApp,
    hasUserHydrated,
    teamsPreloadComplete,
  ]);

  useEffect(() => {
    if (!activeNpub) return undefined;
    if (!teamsOpen && (isLoadingApp || !hasUserHydrated)) return undefined;
    const delayMs = teamsOpen ? 0 : 3000;
    const timerId = setTimeout(() => {
      void loadGlobalTeamFeed(getGlobalNotesWithProfilesByHashtag).catch(
        (error) => {
          console.error("Preload global team feed error", error);
        },
      );
    }, delayMs);
    return () => clearTimeout(timerId);
  }, [
    activeNpub,
    teamsOpen,
    isLoadingApp,
    hasUserHydrated,
    getGlobalNotesWithProfilesByHashtag,
  ]);

  const isTestUnlockActive = useMemo(
    () => isMasterUnlockActive(activeNpub),
    [activeNpub],
  );

  useEffect(() => {
    if (!activeNpub) {
      setPendingTeamInviteCount(0);
      setHasUnseenTeamInvite(false);
      setPreloadedTeamInvites(null);
      pendingTeamInviteIdsRef.current = null;
      return;
    }
    pendingTeamInviteIdsRef.current = null;
    setHasUnseenTeamInvite(false);
    setPreloadedTeamInvites(null);
    const unsubscribe = subscribeToTeamInvites(activeNpub, (invites = []) => {
      setPreloadedTeamInvites({ npub: activeNpub, invites });
      const pendingIds = new Set(
        invites
          .filter((invite) => invite.status === "pending")
          .map((invite) => invite.id),
      );
      setPendingTeamInviteCount(pendingIds.size);
      const previousIds = pendingTeamInviteIdsRef.current;
      if (previousIds === null) {
        setHasUnseenTeamInvite(pendingIds.size > 0);
      } else if ([...pendingIds].some((id) => !previousIds.has(id))) {
        setHasUnseenTeamInvite(true);
      }
      pendingTeamInviteIdsRef.current = pendingIds;
    });
    return () => unsubscribe?.();
  }, [activeNpub]);

  // UI language for the *app UI*
  const [appLanguage, setAppLanguage] = useState(() => {
    return detectInitialLanguage();
  });
  const [, setTranslationRevision] = useState(() => getTranslationRevision());
  useEffect(() => {
    return subscribeTranslations((rev) => setTranslationRevision(rev));
  }, []);
  useEffect(() => {
    // The root-level mic-blocked help speaks the learner's UI language.
    setMicAccessLanguage(appLanguage);
  }, [appLanguage]);
  useEffect(() => {
    void ensureTranslationsLoaded(appLanguage);
  }, [appLanguage]);
  // Companion-memory payoff: a slip passed its follow-up check. The crystal
  // gather already plays on the menu; this caption names what locked in. A
  // toast (not a modal) so it never queues behind award celebrations.
  const memoryLockIn = useNotesStore((s) => s.lockInCelebration);
  const lastLockInToastRef = useRef(0);
  useEffect(() => {
    if (!memoryLockIn?.id || lastLockInToastRef.current === memoryLockIn.id)
      return;
    lastLockInToastRef.current = memoryLockIn.id;
    toast({
      id: `memory-lock-in-${memoryLockIn.id}`,
      status: "success",
      duration: 3800,
      position: "top",
      title: lockedInToastText(appLanguage, memoryLockIn),
    });
  }, [memoryLockIn, appLanguage, toast]);
  // Guards stale Firestore snapshots from reverting an in-flight language change.
  usePiyaliAchievements(user, resolvedTargetLang, activeNpub, appLanguage);
  const pendingLangRef = useRef(null);
  const pendingLangTimeoutRef = useRef(null);
  const latestRequestedLangRef = useRef(null);
  // UI translations load per language. Keep showing the current language until
  // the new one has loaded, then switch UI, user state, and (via afterApply)
  // persistence together, so the app never flashes English in between.
  const onSupportLangChange = useCallback(
    (normalized, { afterApply } = {}) => {
      pendingLangRef.current = normalized;
      latestRequestedLangRef.current = normalized;
      if (pendingLangTimeoutRef.current)
        clearTimeout(pendingLangTimeoutRef.current);
      pendingLangTimeoutRef.current = setTimeout(() => {
        pendingLangRef.current = null;
      }, 5000);

      const applyOptimisticLanguage = () => {
        try {
          localStorage.setItem("appLanguage", normalized);
        } catch {}
        syncDocumentLanguage(normalized);
        setAppLanguage(normalized);
        // Read the latest user: the locale may have loaded after other updates.
        const user = useUserStore.getState().user;
        if (user) {
          const currentProgress = user.progress || {};
          const nextVoicePersona = personaForSupportLanguage(
            currentProgress.tutorVoicePersona ?? currentProgress.voicePersona,
            normalized,
          );
          const shouldLocalizeTutorPersona = isDefaultPersonaValue(
            currentProgress.tutorVoicePersona ?? currentProgress.voicePersona,
          );
          setUser?.({
            ...user,
            appLanguage: normalized,
            progress: {
              ...currentProgress,
              supportLang: normalized,
              ...(shouldLocalizeTutorPersona && nextVoicePersona
                ? { tutorVoicePersona: nextVoicePersona }
                : {}),
            },
          });
        }
      };

      const commit = () => {
        // A newer pick superseded this one while its locale was loading.
        if (latestRequestedLangRef.current !== normalized) return;
        try {
          flushSync(applyOptimisticLanguage);
        } catch {
          applyOptimisticLanguage();
        }
        afterApply?.();
      };

      if (isTranslationsLoaded(normalized)) {
        commit();
      } else {
        // Resolves with English on failure, so the switch still completes.
        void ensureTranslationsLoaded(normalized).then(commit);
      }
    },
    [setUser],
  );
  const t = translations[appLanguage] || translations.en;
  useEffect(() => {
    syncDocumentLanguage(appLanguage);
  }, [appLanguage]);
  const themeMode = useThemeStore((s) => s.themeMode);
  const syncThemeMode = useThemeStore((s) => s.syncThemeMode);

  const [patreonSubscriptionVerified, setPatreonSubscriptionVerified] =
    useState(false);
  const [isCheckingPatreon, setIsCheckingPatreon] = useState(true);
  const [patreonStatusResolved, setPatreonStatusResolved] = useState(false);
  const [patreonAvailable, setPatreonAvailable] = useState(true);
  const [patreonStatusError, setPatreonStatusError] = useState("");
  // The last check got no clear answer, so keep trying in the background.
  const [patreonCheckFailed, setPatreonCheckFailed] = useState(false);
  const [patreonStatusPayload, setPatreonStatusPayload] = useState({
    authorized: false,
    linked: false,
    subscription: null,
  });
  const patreonCheckGenerationRef = useRef(0);
  const patreonCheckPromiseRef = useRef(null);
  const patreonLastCheckAtRef = useRef(0);
  const patreonCheckSilentRef = useRef(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [subscriptionDrawerRequested, setSubscriptionDrawerRequested] =
    useState(false);
  const [drawerPatreonResult, setDrawerPatreonResult] = useState("");
  const patreonResult = useMemo(
    () => new URLSearchParams(location.search).get("patreon") || "",
    [location.search],
  );
  const patreonPlan = useMemo(() => {
    const requestedPlan = new URLSearchParams(location.search).get("plan");
    return ["annual", "monthly"].includes(requestedPlan)
      ? requestedPlan
      : "annual";
  }, [location.search]);
  const isPatreonAwaiting =
    patreonResult === "awaiting_subscription" ||
    Boolean(patreonStatusPayload.checkoutRequired);

  // Applies the result of a finished check. When there was no clear answer, a
  // member this phone confirmed recently keeps their access.
  const applyPatreonAnswer = useCallback(
    (status, payload) => {
      const { answer, verified } = settlePatreonAnswer({
        npub: activeNpub,
        status,
        payload,
      });
      const isUnknown = answer === "unknown";
      setPatreonStatusPayload((current) => {
        if (!isUnknown) return payload;
        return {
          ...current,
          ...payload,
          authorized: false,
          // Show a remembered member their membership, not the sales page.
          linked: verified || Boolean(payload.linked),
          error: payload.error || "patreon_unavailable",
        };
      });
      setPatreonAvailable(payload.configured !== false);
      setPatreonSubscriptionVerified(verified);
      // A rate limit only means "too soon", so there is nothing to report.
      const isFailure = isUnknown && status !== 429;
      setPatreonStatusError(isFailure ? "unavailable" : "");
      setPatreonCheckFailed(isFailure);
      if (answer === "member") {
        clearPatreonRestoreMiss({ npub: activeNpub });
        trackMembershipConfirmed(activeNpub);
      }
      return answer;
    },
    [activeNpub],
  );

  const checkPatreonSubscription = useCallback(
    ({ allowRestore = true, silent = false } = {}) => {
      if (patreonCheckPromiseRef.current) {
        // Someone tapped while a background check was running: show progress.
        if (!silent && patreonCheckSilentRef.current) {
          patreonCheckSilentRef.current = false;
          setIsCheckingPatreon(true);
        }
        return patreonCheckPromiseRef.current;
      }

      const generation = ++patreonCheckGenerationRef.current;
      const isCurrent = () => patreonCheckGenerationRef.current === generation;
      patreonLastCheckAtRef.current = Date.now();
      patreonCheckSilentRef.current = silent;
      if (!silent) setIsCheckingPatreon(true);
      const request = (async () => {
        try {
          const response = await fetchWithTimeout(PATREON_STATUS_ENDPOINT, {
            method: "GET",
            credentials: "include",
            headers: {
              Accept: "application/json",
              ...(activeNpub ? { "X-Piyali-Npub": activeNpub } : {}),
            },
          });
          const payload = await response.json().catch(() => ({}));
          if (!isCurrent()) return;

          if (
            allowRestore &&
            payload.configured !== false &&
            shouldAttemptPatreonKeyRestore(payload) &&
            activeNpub &&
            canSilentlySignPatreonProof() &&
            !hasFreshPatreonRestoreMiss({ npub: activeNpub })
          ) {
            const proof = await createPatreonNostrProof({
              npub: activeNpub,
              action: "restore",
              allowExtension: false,
            });
            const restoreResponse = await fetchWithTimeout(
              PATREON_KEY_STATUS_ENDPOINT,
              {
                method: "POST",
                credentials: "include",
                headers: {
                  Accept: "application/json",
                  "Content-Type": "application/json",
                },
                body: JSON.stringify(proof),
              },
            );
            const restorePayload = await restoreResponse
              .json()
              .catch(() => ({}));
            if (!isCurrent()) return;
            const answer = applyPatreonAnswer(
              restoreResponse.status,
              restorePayload,
            );
            if (restorePayload.linked) {
              clearPatreonRestoreMiss({ npub: activeNpub });
            } else if (
              answer === "not-member" &&
              !restorePayload.replacementRequired &&
              !restorePayload.checkoutRequired
            ) {
              rememberPatreonRestoreMiss({ npub: activeNpub });
            }
            return;
          }

          applyPatreonAnswer(response.status, payload);
        } catch (error) {
          if (!isCurrent()) return;
          console.warn("Unable to check Patreon subscription", error);
          applyPatreonAnswer(0, {});
        } finally {
          if (isCurrent()) {
            setPatreonStatusResolved(true);
            if (!patreonCheckSilentRef.current) setIsCheckingPatreon(false);
          }
          if (patreonCheckPromiseRef.current === request) {
            patreonCheckPromiseRef.current = null;
          }
        }
      })();
      patreonCheckPromiseRef.current = request;
      return request;
    },
    [activeNpub, applyPatreonAnswer],
  );

  useEffect(() => {
    // Never carry a prior key's optimistic unlock across an identity change.
    // The status request below must establish access for the active key.
    patreonCheckGenerationRef.current += 1;
    patreonCheckPromiseRef.current = null;
    patreonLastCheckAtRef.current = 0;
    setPatreonSubscriptionVerified(false);
    setPatreonStatusResolved(false);
    setPatreonCheckFailed(false);
    setPatreonStatusPayload({
      authorized: false,
      linked: false,
      subscription: null,
    });
  }, [activeNpub]);

  useEffect(() => {
    void checkPatreonSubscription({ allowRestore: true });
  }, [checkPatreonSubscription]);

  useEffect(() => {
    if (!patreonCheckFailed) return undefined;
    const isVisible = () => document.visibilityState !== "hidden";
    const retries = startPatreonRetryLoop({
      isVisible,
      check: () =>
        checkPatreonSubscription({ allowRestore: true, silent: true }),
    });
    const handleOnline = () => void retries.retryNow();
    const handleVisible = () => {
      if (isVisible() && Date.now() - patreonLastCheckAtRef.current > 10_000) {
        void retries.retryNow();
      }
    };
    window.addEventListener("online", handleOnline);
    document.addEventListener("visibilitychange", handleVisible);
    return () => {
      retries.stop();
      window.removeEventListener("online", handleOnline);
      document.removeEventListener("visibilitychange", handleVisible);
    };
  }, [checkPatreonSubscription, patreonCheckFailed]);

  const handlePatreonRetry = useCallback(
    () => checkPatreonSubscription({ allowRestore: true }),
    [checkPatreonSubscription],
  );

  const invitePasses = useInvitePasses(activeNpub);
  const { loadPasses: loadGuestPasses } = invitePasses;
  useEffect(() => {
    if (isSubscriptionRoute) void loadGuestPasses({ silent: true });
  }, [isSubscriptionRoute, loadGuestPasses]);

  const handleSubscriptionSurfaceOpen = useCallback(() => {
    void loadGuestPasses();
    if (
      Date.now() - patreonLastCheckAtRef.current <
      PATREON_PASSIVE_RECHECK_TTL_MS
    ) {
      return;
    }
    void checkPatreonSubscription({ allowRestore: true });
  }, [checkPatreonSubscription, loadGuestPasses]);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      patreonResult !== "checkout_required"
    ) {
      return;
    }
    const waitingUrl = new URL(window.location.href);
    waitingUrl.searchParams.set("patreon", "awaiting_subscription");
    waitingUrl.searchParams.set("plan", patreonPlan);
    window.history.replaceState(null, "", waitingUrl.toString());
    rememberMembershipCheckout();
    window.location.assign(PATREON_CHECKOUT_URL);
  }, [patreonPlan, patreonResult]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const shouldRecheck = createPatreonRecheckGate();
    const recheck = () => {
      const pending =
        isPatreonAwaiting ||
        hasPendingPatreonDrawerReturn({ npub: activeNpub });
      if (
        !shouldRecheck(document.visibilityState, {
          pending,
          lastCheckAtMs: patreonLastCheckAtRef.current,
        })
      ) {
        return;
      }
      void checkPatreonSubscription({ allowRestore: true });
    };
    window.addEventListener("focus", recheck);
    document.addEventListener("visibilitychange", recheck);
    return () => {
      window.removeEventListener("focus", recheck);
      document.removeEventListener("visibilitychange", recheck);
    };
  }, [activeNpub, checkPatreonSubscription, isPatreonAwaiting]);

  const handlePatreonConnect = useCallback(
    async (plan = "annual", options = {}) => {
      if (typeof window === "undefined" || !activeNpub) return;
      clearPatreonRestoreMiss({ npub: activeNpub });
      patreonLastCheckAtRef.current = Date.now();
      const returnMode = options?.returnMode === "drawer" ? "drawer" : "page";
      trackMembershipTap(activeNpub, "connect", returnMode);
      beginPatreonDrawerReturn({
        returnPath: currentPatreonDrawerReturnPath(),
        npub: activeNpub,
        reopenDrawer: returnMode === "drawer",
      });
      setIsCheckingPatreon(true);
      setPatreonStatusError("");

      try {
        const proof = await createPatreonNostrProof({
          npub: activeNpub,
          action: "link",
          allowExtension: true,
        });
        const response = await fetch(PATREON_LINK_START_ENDPOINT, {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...proof,
            plan: ["annual", "monthly"].includes(plan) ? plan : "annual",
            returnMode,
            supportLanguage: appLanguage,
          }),
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok || !payload.authorizeUrl) {
          throw new Error(payload.error || "Unable to start Patreon linking");
        }

        window.location.assign(payload.authorizeUrl);
      } catch (error) {
        console.warn("Unable to link Patreon to the Piyali key", error);
        clearPatreonDrawerReturn();
        setPatreonStatusError("unavailable");
        setIsCheckingPatreon(false);
      }
    },
    [activeNpub, appLanguage],
  );

  const handlePatreonDrawerConnect = useCallback(
    () =>
      handlePatreonConnect("annual", {
        returnMode: "drawer",
      }),
    [handlePatreonConnect],
  );

  const handlePatreonCheckout = useCallback(() => {
    if (typeof window === "undefined") return;
    trackMembershipTap(activeNpub, "checkout", "page");
    window.location.assign(PATREON_CHECKOUT_URL);
  }, [activeNpub]);

  const handlePatreonDrawerCheckout = useCallback(() => {
    if (typeof window === "undefined" || !activeNpub) return;
    beginPatreonDrawerReturn({
      returnPath: currentPatreonDrawerReturnPath(),
      npub: activeNpub,
    });
    trackMembershipTap(activeNpub, "checkout", "drawer");
    window.location.assign(PATREON_CHECKOUT_URL);
  }, [activeNpub]);

  const handlePatreonReplacement = useCallback(
    async (options = {}) => {
      if (!activeNpub) return;
      patreonLastCheckAtRef.current = Date.now();
      const stayInDrawer = options?.surface === "drawer";
      setIsCheckingPatreon(true);
      setPatreonStatusError("");
      try {
        const proof = await createPatreonNostrProof({
          npub: activeNpub,
          action: "replace",
          allowExtension: true,
        });
        const response = await fetchWithTimeout(
          PATREON_REPLACE_LINK_ENDPOINT,
          {
            method: "POST",
            credentials: "include",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify(proof),
          },
          30_000,
        );
        const payload = await response.json().catch(() => ({}));
        const result = classifyPatreonReplacementResponse(response.ok, payload);
        if (result.kind !== "success") {
          if (result.kind === "restart") {
            await fetchWithTimeout(PATREON_CANCEL_REPLACEMENT_ENDPOINT, {
              method: "POST",
              credentials: "include",
              headers: { Accept: "application/json" },
            }).catch(() => {});
            setPatreonStatusError(result.error);
            if (stayInDrawer) {
              setDrawerPatreonResult("");
              setPatreonStatusPayload({
                authorized: false,
                linked: false,
                subscription: null,
              });
            } else {
              navigate("/subscribe", { replace: true });
            }
            return;
          }
          throw new Error(result.error || "Unable to replace Patreon link");
        }
        setPatreonStatusPayload(payload);
        setPatreonSubscriptionVerified(true);
        setPatreonCheckFailed(false);
        rememberPatreonMember({ npub: activeNpub });
        clearPatreonRestoreMiss({ npub: activeNpub });
        if (stayInDrawer) {
          setDrawerPatreonResult("");
        } else {
          navigate("/", { replace: true });
        }
      } catch (error) {
        console.warn("Unable to replace Patreon key link", error);
        setPatreonStatusError("replacement_failed");
      } finally {
        setIsCheckingPatreon(false);
      }
    },
    [activeNpub, navigate],
  );

  const handlePatreonDrawerReplacement = useCallback(
    () => handlePatreonReplacement({ surface: "drawer" }),
    [handlePatreonReplacement],
  );

  const handlePatreonCancelReplacement = useCallback(
    async (options = {}) => {
      const stayInDrawer = options?.surface === "drawer";
      patreonLastCheckAtRef.current = Date.now();
      setIsCheckingPatreon(true);
      try {
        await fetchWithTimeout(PATREON_CANCEL_REPLACEMENT_ENDPOINT, {
          method: "POST",
          credentials: "include",
          headers: { Accept: "application/json" },
        });
      } catch (error) {
        console.warn("Unable to cancel Patreon key replacement", error);
      } finally {
        setIsCheckingPatreon(false);
        if (stayInDrawer) {
          setPatreonStatusError("");
          setDrawerPatreonResult("");
          setPatreonStatusPayload({
            authorized: false,
            linked: false,
            subscription: null,
          });
        } else {
          navigate("/subscribe", { replace: true });
        }
      }
    },
    [navigate],
  );

  const handlePatreonDrawerCancelReplacement = useCallback(
    () => handlePatreonCancelReplacement({ surface: "drawer" }),
    [handlePatreonCancelReplacement],
  );

  const handlePatreonRefresh = useCallback(async () => {
    patreonLastCheckAtRef.current = Date.now();
    setIsCheckingPatreon(true);
    setPatreonStatusError("");
    try {
      const response = await fetchWithTimeout(PATREON_REFRESH_STATUS_ENDPOINT, {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
          ...(activeNpub ? { "X-Piyali-Npub": activeNpub } : {}),
        },
      });
      const payload = await response.json().catch(() => ({}));
      applyPatreonAnswer(response.status, payload);
    } catch (error) {
      console.warn("Unable to refresh Patreon status", error);
      applyPatreonAnswer(0, {});
    } finally {
      setIsCheckingPatreon(false);
    }
  }, [activeNpub, applyPatreonAnswer]);

  const handlePatreonDisconnect = useCallback(async () => {
    if (!activeNpub) return;
    patreonLastCheckAtRef.current = Date.now();
    setIsCheckingPatreon(true);
    try {
      const proof = await createPatreonNostrProof({
        npub: activeNpub,
        action: "disconnect",
        allowExtension: true,
      });
      const response = await fetchWithTimeout(PATREON_DISCONNECT_ENDPOINT, {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(proof),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(payload.error || "Unable to disconnect Patreon");
      setPatreonSubscriptionVerified(false);
      setPatreonStatusPayload({
        authorized: false,
        linked: false,
        subscription: null,
      });
      setPatreonCheckFailed(false);
      forgetPatreonMember({ npub: activeNpub });
      rememberPatreonRestoreMiss({ npub: activeNpub });
      navigate("/subscribe", { replace: true });
    } catch (error) {
      console.warn("Unable to disconnect Patreon", error);
      setPatreonStatusError("unavailable");
    } finally {
      setIsCheckingPatreon(false);
    }
  }, [activeNpub, navigate]);

  const passcodeSubscriptionVerified = useMemo(() => {
    const matchesLocal =
      storedPasscode &&
      subscriptionPasscode &&
      storedPasscode.toUpperCase() === subscriptionPasscode.toUpperCase();
    return matchesLocal || isTrue(user?.subscriptionPasscodeVerified);
  }, [
    storedPasscode,
    subscriptionPasscode,
    user?.subscriptionPasscodeVerified,
  ]);
  // Until this visit's first answer arrives, trust a recent "yes" from Patreon
  // so members go straight in. The answer then decides, either way.
  const isRememberedMember = useMemo(
    () => isRememberedPatreonMember({ npub: activeNpub }),
    [activeNpub],
  );
  const subscriptionAccess = useMemo(
    () =>
      resolveSubscriptionAccess({
        patreonVerified:
          patreonSubscriptionVerified ||
          (!patreonStatusResolved && isRememberedMember),
        passcodeVerified: passcodeSubscriptionVerified,
        passVerified: invitePasses.verified,
      }),
    [
      invitePasses.verified,
      isRememberedMember,
      passcodeSubscriptionVerified,
      patreonStatusResolved,
      patreonSubscriptionVerified,
    ],
  );
  const subscriptionVerified =
    isTestUnlockActive || subscriptionAccess.authorized;
  const requiresPatreonMigration =
    !isTestUnlockActive && subscriptionAccess.requiresPatreonMigration;
  const [allowPosts, setAllowPosts] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundVolume, setSoundVolume] = useState(100);
  const [tutorVolume, setTutorVolume] = useState(DEFAULT_TUTOR_VOLUME);
  const setSoundSettingsEnabled = useSoundSettings((s) => s.setSoundEnabled);
  const setSoundSettingsVolume = useSoundSettings((s) => s.setVolume);
  const setSoundSettingsTutorVolume = useSoundSettings((s) => s.setTutorVolume);
  const playSound = useSoundSettings((s) => s.playSound);
  const warmupAudio = useSoundSettings((s) => s.warmupAudio);
  const preloadAudio = useSoundSettings((s) => s.preloadAudio);
  const playRandomChord = useSoundSettings((s) => s.playRandomChord);

  const [cefrResult, setCefrResult] = useState(null);
  const [cefrLoading, setCefrLoading] = useState(false);
  const [cefrError, setCefrError] = useState("");
  const [isIdentitySaving] = useState(false);

  useEffect(() => {
    // New accounts default to allowing automatic community posts. Preserve an
    // explicit opt-out stored on existing accounts.
    setAllowPosts(Boolean(user && user.allowPosts !== false));
  }, [user]);

  useEffect(() => {
    const resolvedThemeMode = normalizeThemeMode(
      user?.themeMode ||
        (typeof window !== "undefined"
          ? localStorage.getItem("themeMode") || "light"
          : "light"),
    );
    syncThemeMode(resolvedThemeMode);
  }, [syncThemeMode, user?.themeMode]);

  // Sync soundEnabled state with global store
  useEffect(() => {
    // Default to true if user.soundEnabled is not explicitly set
    const enabled = user?.soundEnabled !== false;
    setSoundEnabled(enabled);
    setSoundSettingsEnabled(enabled);
  }, [user?.soundEnabled, setSoundSettingsEnabled]);

  // Sound effects are now an on/off switch with no volume control, so they always
  // play at full volume when enabled. Ignore any stored soundVolume (which may be a
  // stale value from the old slider) and force 100% for everyone.
  useEffect(() => {
    setSoundVolume(100);
    setSoundSettingsVolume(100);
  }, [setSoundSettingsVolume]);

  // Sync tutorVolume (Gemini Live playback gain, 0-4) state with global store
  useEffect(() => {
    const vol =
      typeof user?.tutorVolume === "number"
        ? user.tutorVolume
        : typeof user?.progress?.tutorVolume === "number"
          ? user.progress.tutorVolume
          : DEFAULT_TUTOR_VOLUME;
    setTutorVolume(vol);
    setSoundSettingsTutorVolume(vol);
  }, [
    user?.progress?.tutorVolume,
    user?.tutorVolume,
    setSoundSettingsTutorVolume,
  ]);

  // Preload Tone.js during idle after first paint so soundManagerInstance is
  // already in memory before the user's first gesture (required on iOS Safari),
  // and keep listeners attached until warmupAudio() confirms the context runs.
  useEffect(() => {
    let active = true;
    const idleTimer = window.setTimeout(() => {
      if (active) preloadAudio();
    }, 1200);
    const cleanupListeners = () => {
      document.removeEventListener("touchstart", handleFirstInteraction);
      document.removeEventListener("click", handleFirstInteraction);
    };
    const handleFirstInteraction = () => {
      void warmupAudio().then((running) => {
        if (running) cleanupListeners();
      });
    };
    document.addEventListener("touchstart", handleFirstInteraction);
    document.addEventListener("click", handleFirstInteraction);
    return () => {
      active = false;
      window.clearTimeout(idleTimer);
      cleanupListeners();
    };
  }, [preloadAudio, warmupAudio]);

  // Tabs (order: Chat, Stories, History, Grammar, Vocabulary, Random)
  const [currentTab, setCurrentTab] = useState(
    typeof window !== "undefined"
      ? localStorage.getItem("currentTab") || "realtime"
      : "realtime",
  );

  // Active lesson tracking and view mode
  // Always reset to skill tree on page refresh - users should restart lessons from the beginning
  const [viewMode, setViewMode] = useState(() => {
    if (typeof window !== "undefined") {
      // Clear lesson state on page load to redirect users to skill tree
      localStorage.removeItem("viewMode");
      localStorage.removeItem("activeLesson");
    }
    return "skillTree";
  });
  const [activeLesson, setActiveLesson] = useState(null);
  // Bumped when "next" is pressed in a single-module lesson (e.g. the repair
  // flashcards lesson, modes=["vocabulary"]): there's no other module to hop
  // to, so we remount the current one to regenerate a fresh question — the
  // same effect a tab-hop has in multi-module lessons.
  const [lessonModuleNonce, setLessonModuleNonce] = useState(0);
  const lessonPreparationRef = useRef(null);
  const skillTreePreparationEnabledRef = useRef(false);
  const [preparedLessonTicket, setPreparedLessonTicket] = useState(null);
  const [preGeneratedGameScenario, setPreGeneratedGameScenario] =
    useState(null);
  const [tutorialGameScenario, setTutorialGameScenario] = useState(null);
  const [tutorialGamePreparationFailed, setTutorialGamePreparationFailed] =
    useState(false);
  const [tutorialGameRevealReady, setTutorialGameRevealReady] = useState(false);
  const tutorialGamePreparationTokenRef = useRef(0);
  // Resolved GameRouter component. handleStartLesson fills this in before the
  // view flips so the game's first commit renders the game itself; the effect
  // below covers paths that reach the game view without the launch flow
  // (currently the ?episode= dev harness — refreshes reset viewMode above).
  const [GameRouterComponent, setGameRouterComponent] = useState(null);
  // A failed game-client load shows Retry/Back instead of an endless loader.
  const [gameLoadError, setGameLoadError] = useState(null);
  const [gameLoadAttempt, setGameLoadAttempt] = useState(0);
  const handleRetryGameLoad = useCallback(() => {
    if (isChunkLoadError(gameLoadError)) {
      void appUpdateCoordinator.recoverFromChunkError();
      return;
    }
    setGameLoadError(null);
    setGameLoadAttempt((attempt) => attempt + 1);
  }, [gameLoadError]);
  useEffect(() => {
    if (GameRouterComponent) return undefined;
    const harnessRequested =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).has("episode");
    const lessonUsesGame =
      viewMode === "lesson" &&
      !!(activeLesson?.isGame || activeLesson?.modes?.includes("game"));
    if (!harnessRequested && !lessonUsesGame) return undefined;
    let cancelled = false;
    setGameLoadError(null);
    loadRPGGameComponent()
      .then((component) => {
        if (!cancelled) setGameRouterComponent(() => component);
      })
      .catch((error) => {
        console.error("Failed to load game client:", error);
        if (!cancelled) setGameLoadError(error);
      });
    return () => {
      cancelled = true;
    };
  }, [GameRouterComponent, viewMode, activeLesson, gameLoadAttempt]);

  // The tutorial scenario is usually ready before the learner reaches its
  // final game step. Start the artificial exploration window only once that
  // loader is actually visible; timing it during earlier modules would make
  // the intended 5-8 seconds invisible.
  useEffect(() => {
    const shouldHoldTutorialGame =
      viewMode === "lesson" &&
      activeLesson?.isTutorial &&
      currentTab === "game" &&
      !!tutorialGameScenario &&
      !preGeneratedGameScenario;

    setTutorialGameRevealReady(false);
    if (!shouldHoldTutorialGame) return undefined;

    let cancelled = false;
    void waitForGameLoaderExploration().then(() => {
      if (!cancelled) setTutorialGameRevealReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [
    activeLesson?.id,
    activeLesson?.isTutorial,
    currentTab,
    preGeneratedGameScenario,
    tutorialGameScenario,
    viewMode,
  ]);

  const ALPHABET_LANGS = [
    "ru",
    "ja",
    "en",
    "es",
    "pt",
    "fr",
    "it",
    "nl",
    "de",
    "nah",
    "el",
    "pl",
    "ga",
    "yua",
  ];

  // Path mode state (plate, path, flashcards, conversations, tutor, alphabet bootcamp)
  // Every load starts on the Daily Quest home ("plate") — the last-used mode
  // intentionally does not survive a refresh/return. The one exception is the
  // one-shot "pathModeHandoff" key, written by flows on other routes that need
  // to land somewhere specific on remount; it's consumed here so it can't leak
  // into later loads. Invalid values are sanitized to "plate" by the validation effect below.
  const [pathMode, setPathModeState] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const handoff = localStorage.getItem("pathModeHandoff");
        localStorage.removeItem("pathModeHandoff");
        // Legacy key from when the last-used mode persisted across loads.
        localStorage.removeItem("pathMode");
        if (handoff) return handoff;
      } catch {}
    }
    return "plate";
  });
  const [autoStartConversations, setAutoStartConversations] = useState(true);
  const setPathMode = useCallback((mode, { autoStart = true } = {}) => {
    setAutoStartConversations(autoStart);
    setPathModeState(mode);
  }, []);
  const [hasVisitedSkillTree, setHasVisitedSkillTree] = useState(
    () => pathMode !== "plate",
  );
  useEffect(() => {
    if (pathMode !== "plate") {
      setHasVisitedSkillTree(true);
    }
  }, [pathMode]);
  const lastPathTargetRef = useRef(null);
  const [voiceConnectionStatuses, setVoiceConnectionStatuses] = useState({
    conversations: "disconnected",
    tutor: "disconnected",
  });
  const [isBottomActionBarMinimized, setIsBottomActionBarMinimized] =
    useState(false);

  // Whether a Conversations call ended since the screen was opened. A paused
  // call has not ended, and one that never connected was not a call.
  const [hasEndedCall, setHasEndedCall] = useState(false);
  const wasCallConnectedRef = useRef(false);
  useEffect(() => setHasEndedCall(false), [pathMode]);

  const handleVoiceConnectionStatusChange = useCallback((mode, status) => {
    if (mode !== "conversations" && mode !== "tutor") return;
    if (mode === "conversations") {
      if (status === "connected") wasCallConnectedRef.current = true;
      if (status !== "disconnected") {
        setHasEndedCall(false);
      } else if (wasCallConnectedRef.current) {
        wasCallConnectedRef.current = false;
        setHasEndedCall(true);
      }
    }
    const nextStatus =
      status === "connecting" || status === "connected"
        ? status
        : "disconnected";
    setVoiceConnectionStatuses((prev) =>
      prev[mode] === nextStatus ? prev : { ...prev, [mode]: nextStatus },
    );
  }, []);

  const handleBottomActionBarMinimizedChange = useCallback((nextValue) => {
    setIsBottomActionBarMinimized(Boolean(nextValue));
  }, []);

  // Ref to trigger scroll to latest unlocked lesson
  const scrollToLatestUnlockedRef = useRef(null);

  // Counter to trigger scroll to latest unlocked (increments on each scroll request)
  const [scrollToLatestTrigger, setScrollToLatestTrigger] = useState(0);

  // Reset to the Daily Plate home on language switch; also validate pathMode
  useEffect(() => {
    const validModes = [
      "plate",
      "alphabet",
      "path",
      "flashcards",
      ...(hasGrammarDeck(resolvedTargetLang) ? ["grammar"] : []),
      "conversations",
      "tutor",
    ];
    if (!validModes.includes(pathMode)) {
      setPathMode("plate");
      return;
    }

    // Only track languages that actually come from the user doc. During boot
    // the doc can arrive in stages — a partial user object resolves to the
    // DEFAULT language first — and tracking that fallback made every refresh
    // look like a language switch, yanking users back to the plate instead
    // of their last-used mode.
    const rawTargetLang =
      typeof user?.progress?.targetLang === "string" &&
      user.progress.targetLang.trim()
        ? normalizePracticeLanguage(
            user.progress.targetLang,
            DEFAULT_TARGET_LANGUAGE,
          )
        : null;
    if (!rawTargetLang) return;

    // When the user explicitly switches languages, reset to the Daily Plate
    if (
      lastPathTargetRef.current !== null &&
      lastPathTargetRef.current !== rawTargetLang
    ) {
      // Land at the top of the quest page, not the previous scroll position.
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
      setPathMode("plate");
    }
    lastPathTargetRef.current = rawTargetLang;
  }, [pathMode, user, resolvedTargetLang]);

  // Tutorial mode state
  const [isTutorialMode, setIsTutorialMode] = useState(false);
  const [tutorialCompletedModules, setTutorialCompletedModules] = useState([]);
  const [showTutorialPopovers, setShowTutorialPopovers] = useState(false);
  const tutorialPopoverShownRef = useRef(false);
  const showAlphabetBootcamp =
    ALPHABET_LANGS.includes(resolvedTargetLang) && pathMode === "alphabet";

  // Lesson completion celebration modal
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [completedLessonData, setCompletedLessonData] = useState(null);
  const [hasRoomyPhoneViewport] = useMediaQuery(
    "(min-width: 400px) and (min-height: 740px)",
  );
  const completionCharacterSize =
    useBreakpointValue({
      base: hasRoomyPhoneViewport ? 96 : 80,
      md: 96,
    }) ?? 80;
  const [showTutorialBitcoinModal, setShowTutorialBitcoinModal] =
    useState(false);
  const [pendingTutorialBitcoinModal, setPendingTutorialBitcoinModal] =
    useState(false);
  const pendingTutorialBitcoinModalRef = useRef(false);

  // Play sparkle sound when lesson completion modal opens
  useEffect(() => {
    if (showCompletionModal) {
      playSound(sparkleSound);
    }
  }, [showCompletionModal, playSound]);

  useEffect(() => {
    if (showTutorialBitcoinModal) {
      playSound(selectSound);
    }
  }, [showTutorialBitcoinModal, playSound]);

  // Proficiency level completion celebration modal
  const [showProficiencyCompletionModal, setShowProficiencyCompletionModal] =
    useState(false);
  const [completedProficiencyData, setCompletedProficiencyData] =
    useState(null);
  // A grammar level whose last card was just collected. It waits for a quiet
  // screen, and every other celebration waits behind it.
  const [finishedGrammarLevel, setFinishedGrammarLevel] = useState(null);
  const saveGrammarLevelRef = useRef(null);
  const shownGrammarLevelRef = useRef(null);

  const [companionUnlockModal, setCompanionUnlockModal] = useState(null);
  const [companionUnlockQueueTick, setCompanionUnlockQueueTick] = useState(0);
  const companionUnlockQueueRef = useRef([]);
  const companionUnlockFlushTimerRef = useRef(null);
  const companionUnlockSeenRef = useRef(new Set());

  // Once-per-account guard for the unlock celebration. The in-memory seen-set
  // only dedupes within a session; boot can re-derive a level transition (XP
  // hydrates in steps), which used to replay "Alien unlocked!" on refresh.
  // Two persisted layers because the level transition can fire BEFORE the user
  // doc hydrates into the store: localStorage is synchronous (never races) and
  // the Firestore field covers other devices / cleared storage.
  const isCompanionUnlockCelebrated = useCallback(
    (petType) => {
      const type = normalizePetType(petType);
      const celebrated =
        useUserStore.getState()?.user?.companionUnlocksCelebrated || {};
      if (celebrated[type]) return true;
      try {
        return (
          window.localStorage.getItem(
            `companionUnlockCelebrated:${activeNpub || "local"}:${type}`,
          ) === "1"
        );
      } catch {
        return false;
      }
    },
    [activeNpub],
  );
  const markCompanionUnlockCelebrated = useCallback(
    (petType) => {
      const type = normalizePetType(petType);
      try {
        window.localStorage.setItem(
          `companionUnlockCelebrated:${activeNpub || "local"}:${type}`,
          "1",
        );
      } catch {
        /* ignore quota/availability */
      }
      const store = useUserStore.getState();
      const existing = store?.user?.companionUnlocksCelebrated || {};
      if (!existing[type]) {
        store.patchUser?.({
          companionUnlocksCelebrated: { ...existing, [type]: true },
        });
      }
      if (!activeNpub) return;
      setDoc(
        doc(database, "users", activeNpub),
        { companionUnlocksCelebrated: { [type]: true } },
        { merge: true },
      ).catch(() => {});
    },
    [activeNpub],
  );

  const queueCompanionUnlocks = useCallback(
    (types, reachedLevel, options = {}) => {
      const unlockTypes = Array.isArray(types) ? types : [];
      if (!unlockTypes.length) return;

      const companionCopy = getCustomizeModalCopy(appLanguage);
      const nextUnlocks = unlockTypes
        .map((type) => {
          const normalizedType = normalizePetType(type);
          const unlockLevel = getPetUnlockLevel(normalizedType);
          // Already celebrated on some earlier session/device → never replay.
          if (isCompanionUnlockCelebrated(normalizedType)) return null;
          const key = `${activeNpub || "local"}:${normalizedType}`;
          if (companionUnlockSeenRef.current.has(key)) return null;
          companionUnlockSeenRef.current.add(key);
          return {
            type: normalizedType,
            name: companionCopy[normalizedType] || normalizedType,
            unlockLevel,
            reachedLevel,
            expectsModal: Boolean(options.expectsModal),
          };
        })
        .filter(Boolean);

      if (!nextUnlocks.length) return;
      companionUnlockQueueRef.current.push(...nextUnlocks);
      setCompanionUnlockQueueTick((tick) => tick + 1);
    },
    [activeNpub, appLanguage, isCompanionUnlockCelebrated],
  );

  useEffect(() => {
    return () => {
      if (companionUnlockFlushTimerRef.current) {
        clearTimeout(companionUnlockFlushTimerRef.current);
        companionUnlockFlushTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    return useModalStore.subscribe((state, prev) => {
      if (
        state.dailyGoalOpen === prev.dailyGoalOpen &&
        state.timerModalOpen === prev.timerModalOpen
      ) {
        return;
      }
      if (!companionUnlockQueueRef.current.length) return;
      setCompanionUnlockQueueTick((tick) => tick + 1);
    });
  }, []);

  // Helper functions for tracking shown proficiency celebrations in user document
  const getCelebrationKey = (level, mode) => `${level}-${mode}`;
  const getShownCelebrations = useCallback(() => {
    return user?.shownProficiencyCelebrations || {};
  }, [user?.shownProficiencyCelebrations]);
  const markCelebrationShown = useCallback(
    async (level, mode) => {
      if (!activeNpub) return;
      const key = getCelebrationKey(level, mode);
      const currentShown = user?.shownProficiencyCelebrations || {};
      const updated = { ...currentShown, [key]: true };

      // Update Firestore
      try {
        await setDoc(
          doc(database, "users", activeNpub),
          {
            shownProficiencyCelebrations: updated,
            updatedAt: new Date().toISOString(),
          },
          { merge: true },
        );
        // Update local state
        patchUser?.({ shownProficiencyCelebrations: updated });
      } catch (e) {
        console.error("Failed to save celebration state:", e);
      }
    },
    [activeNpub, user?.shownProficiencyCelebrations, patchUser],
  );
  const wasCelebrationShown = useCallback(
    (level, mode) => {
      const shown = getShownCelebrations();
      return shown[getCelebrationKey(level, mode)] === true;
    },
    [getShownCelebrations],
  );

  const markTutorialBitcoinModalShown = useCallback(async () => {
    if (!activeNpub || user?.tutorialBitcoinModalShown) return;

    try {
      await setDoc(
        doc(database, "users", activeNpub),
        {
          tutorialBitcoinModalShown: true,
          updatedAt: new Date().toISOString(),
        },
        { merge: true },
      );
      patchUser?.({ tutorialBitcoinModalShown: true });
    } catch (error) {
      console.warn("Failed to persist tutorial Bitcoin modal state:", error);
    }
  }, [activeNpub, patchUser, user?.tutorialBitcoinModalShown]);

  // The removed bottom action-bar tour no longer gates lesson availability.
  const hasCompletedSkillTreeTutorial = true;

  // Helper mapping for keys/index
  const TAB_KEYS = [
    "realtime",
    "stories",
    "reading",
    "grammar",
    "vocabulary",
    "game",
    "random",
  ];

  // Filter tabs based on active lesson modes
  const activeTabs =
    viewMode === "lesson" && activeLesson?.modes?.length > 0
      ? TAB_KEYS.filter((key) => activeLesson.modes.includes(key))
      : TAB_KEYS;
  const activeLessonContent = useMemo(() => {
    const content = activeLesson?.content || {};
    const curriculumContext = activeLesson?.gameReviewContext || null;
    if (!curriculumContext) return content;
    return Object.fromEntries(
      Object.entries(content).map(([mode, block]) => [
        mode,
        block && typeof block === "object"
          ? { ...block, curriculumContext }
          : block,
      ]),
    );
  }, [activeLesson]);

  const lessonPreparationContext = preparationContext({
    lesson: activeLesson,
    account: activeNpub,
    targetLang: resolvedTargetLang,
    supportLang: resolvedSupportLang,
    user,
  });
  const lessonPreparationKey = lessonPreparationScope(lessonPreparationContext);
  const currentPreparedTicket =
    lessonPreparationRef.current?.matches(lessonPreparationContext) &&
    preparedLessonTicket?.mode === currentTab
      ? preparedLessonTicket
      : null;

  const lessonCompletionTriggeredRef = useRef(false);
  // Names one finish of the open lesson, so a retried save never pays twice.
  const lessonCompletionReceiptRef = useRef("");
  const activeLessonLanguageRef = useRef(resolvedTargetLang);
  const lastTargetLangRef = useRef(resolvedTargetLang);
  useEffect(() => {
    const session = lessonPreparationRef.current;
    if (viewMode !== "lesson") skillTreePreparationEnabledRef.current = false;
    if (!session) return;
    if (viewMode !== "lesson" || !session.matches(lessonPreparationContext)) {
      session.dispose();
      lessonPreparationRef.current = null;
      setPreparedLessonTicket(null);
      return;
    }
    if (lessonCompletionTriggeredRef.current) {
      session.finish();
      return;
    }
    let cancelled = false;
    const current = preparedLessonTicket;
    current?.promise.then(() => {
      if (
        !cancelled &&
        session.current === current &&
        !lessonCompletionTriggeredRef.current
      ) {
        session.prepareNext(current.mode, {
          ...lessonPreparationContext,
          user: useUserStore.getState().user,
        });
      }
    });
    return () => {
      cancelled = true;
    };
    // Rating updates do not invalidate prepared content; quotes use the latest
    // rating when the prepared exercise is actually activated.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, lessonPreparationKey, preparedLessonTicket, user]);
  useEffect(() => () => lessonPreparationRef.current?.dispose(), []);

  const pendingLessonCompletionRef = useRef(null);
  // True while a passed quiz shows its result. Its completion window waits for
  // the learner to leave that screen.
  const quizResultOpenRef = useRef(false);
  const lessonCompletionSequenceActiveRef = useRef(false);
  const plateSessionActiveRef = useRef(false);
  const plateSnapshotRef = useRef(null);
  const lastPlateCourseRewardRef = useRef(null);
  // Tutor completions commit BEFORE their modal can mount (the Tutor waits
  // for speech to go idle first, up to ~45s) — this timestamp holds the plate
  // and companion-unlock celebrations through that gap. Set by the Tutor's
  // "lesson-completion:sequence-start" event, cleared by its
  // "...:sequence-settled" event; the age cap below means a lost settled
  // event can never wedge the celebration queues shut.
  const tutorCompletionSequenceStartedAtRef = useRef(0);
  const isTutorCompletionSequencePending = useCallback(
    () =>
      tutorCompletionSequenceStartedAtRef.current > 0 &&
      Date.now() - tutorCompletionSequenceStartedAtRef.current < 90000,
    [],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!activeNpub) {
      setCefrResult(null);
      setCefrError("");
      setCefrLoading(false);
      return;
    }
    const raw = localStorage.getItem(`cefrResult:${activeNpub}`);
    if (!raw) {
      setCefrResult(null);
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      const level = String(parsed?.level || "")
        .trim()
        .toUpperCase();
      const explanation = String(parsed?.explanation || "").trim();
      if (CEFR_LEVELS.has(level) && explanation) {
        setCefrResult({
          level,
          explanation,
          updatedAt: Number(parsed?.updatedAt) || Date.now(),
        });
      } else {
        setCefrResult(null);
      }
    } catch {
      setCefrResult(null);
    }
  }, [activeNpub]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!activeNpub) return;
    if (cefrResult) {
      try {
        localStorage.setItem(
          `cefrResult:${activeNpub}`,
          JSON.stringify({
            level: cefrResult.level,
            explanation: cefrResult.explanation,
            updatedAt: cefrResult.updatedAt,
          }),
        );
      } catch {}
    } else {
      localStorage.removeItem(`cefrResult:${activeNpub}`);
    }
  }, [activeNpub, cefrResult]);
  const keyToIndex = (k) => Math.max(0, activeTabs.indexOf(k));
  const indexToKey = (i) => activeTabs[i] ?? (activeTabs[0] || "realtime");
  const tabIndex = keyToIndex(currentTab);

  const TAB_LABELS = {
    realtime: t?.tabs_realtime ?? "Chat",
    stories: t?.tabs_stories ?? "Stories",
    reading: t?.tabs_reading ?? "Reading",
    grammar: t?.tabs_grammar ?? "Grammar",
    vocabulary: t?.tabs_vocab ?? "Vocabulary",
    game: t?.tabs_game ?? "Game",
    random: t?.tabs_random ?? "Random",
  };
  const TAB_ICONS = {
    realtime: <RiSpeakLine />,
    stories: <RiSpeakLine />,
    reading: <LuBookOpen />,
    grammar: <CiEdit />,
    vocabulary: <RiBook2Line />,
    game: <RiGamepadLine />,
    random: <LuShuffle />,
  };

  const showTranslationsEnabled = user?.progress?.showTranslations !== false;

  const translationToggleLabel = useMemo(() => {
    const fallback = uiCopy(appLanguage, {
      en: "Show translation",
      es: "Mostrar traducción",
      it: "Mostra traduzione",
      fr: "Afficher la traduction",
      ja: "翻訳を表示",
      pt: "Mostrar tradução",
      hi: "अनुवाद दिखाएँ",
      ar: "ورّي الترجمة",
      zh: "显示翻译",
    });
    const template = translations[appLanguage]?.onboarding_translations_toggle;
    if (!template) return fallback;

    const progress = user?.progress || {};
    const supportLang = normalizeSupportLanguage(
      progress.supportLang,
      DEFAULT_SUPPORT_LANGUAGE,
    );
    const targetLang = normalizePracticeLanguage(
      progress.targetLang,
      DEFAULT_TARGET_LANGUAGE,
    );
    const languageName = (code) =>
      translations[appLanguage]?.[
        `language_${code === "nah" ? "nah" : code}`
      ] || code;

    const targetNameKey =
      targetLang === supportLang
        ? targetLang === "en"
          ? "es"
          : "en"
        : supportLang;

    return template.replace("{language}", languageName(targetNameKey));
  }, [appLanguage, user?.progress]);

  const handleToggleTranslations = () => {
    saveGlobalSettings({ showTranslations: !showTranslationsEnabled });
  };

  const handleSelectTab = useCallback((value) => {
    const next = String(value || "realtime");
    if (lessonPreparationRef.current?.current?.mode !== next) {
      lessonPreparationRef.current?.dispose();
      lessonPreparationRef.current = null;
      setPreparedLessonTicket(null);
    }
    setCurrentTab(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("currentTab", next);
    }
  }, []);

  // Default progress (mirrors onboarding)
  const DEFAULT_PROGRESS = {
    level: "Pre-A1",
    supportLang: appLanguage, // Use detected/selected app language
    voice: "marin",
    tutorVoice: normalizeTutorVoice(),
    tutorVoicePersona:
      translations?.[appLanguage]?.onboarding_persona_default_example ||
      translations?.en?.onboarding_persona_default_example ||
      "",
    targetLang: "es",
    showTranslations: true,
    pauseMs: DEFAULT_VOICE_PAUSE_MS,
    helpRequest: "",
    practicePronunciation: false,
  };

  /* ----------------------------------
     Identity bootstrap + user doc ensure
  ----------------------------------- */
  const countNewAccount = (npub, supportLang, usedOwnKey = false) =>
    trackEvent("account_created", {
      source: newAccountSource(npub, {
        hasInvite: Boolean(readPendingInviteCode()),
        usedOwnKey,
      }),
      supportLang,
    });

  const connectDID = async () => {
    const attempt = ++accountLoadAttemptRef.current;
    const isCurrentAccount = (id) =>
      attempt === accountLoadAttemptRef.current &&
      (localStorage.getItem("local_npub") || "").trim() === id;
    accountLoadFailedRef.current = false;
    setAccountLoadFailed(false);
    setIsLoadingApp(true);
    try {
      let id = (localStorage.getItem("local_npub") || "").trim();
      const previousUser = useUserStore.getState()?.user;
      const previousUserNpub =
        previousUser?.local_npub || previousUser?.id || activeNpub;
      if (id && previousUserNpub && previousUserNpub !== id) {
        setUser?.(null);
      }
      const storedDisplayName = (
        localStorage.getItem("displayName") || ""
      ).trim();
      console.log("[CONNECT_DID] Read local_npub from localStorage:", id);
      const secretKeySignInNpub = getSecretKeySignInNpub();
      const accountSwitchNpub = getAccountSwitchNpub();
      const explicitReturningAccountNpub =
        secretKeySignInNpub === id || accountSwitchNpub === id;
      let userDoc = null;
      let foundExistingUserDoc = false;

      const isNewRegistration = (() => {
        try {
          const mark = sessionStorage.getItem("new_registration_npub");
          if (mark && mark === id) {
            sessionStorage.removeItem("new_registration_npub");
            return true;
          }
        } catch {}
        return false;
      })();

      if (isNewRegistration) {
        console.log(
          "[CONNECT_DID] Brand new registration detected; fast-tracking user doc...",
          id,
        );
        const base = {
          local_npub: id,
          createdAt: new Date().toISOString(),
          schemaVersion: USER_SCHEMA_VERSION,
          onboarding: { completed: false, currentStep: 1 },
          appLanguage: normalizeSupportLanguage(
            localStorage.getItem("appLanguage"),
            DEFAULT_SUPPORT_LANGUAGE,
          ),
          helpRequest: "",
          practicePronunciation: false,
          identity: null,
          displayName: storedDisplayName || "",
          dailyGoalXp: DEFAULT_DAILY_GOAL_XP,
          dailyGoalPetType: DEFAULT_PET_TYPE,
          progress: {},
        };
        userDoc = {
          id,
          ...base,
        };
        setDoc(doc(database, "users", id), base, { merge: true }).catch(
          (writeErr) =>
            console.warn("[CONNECT_DID] new user setDoc error:", writeErr),
        );
        countNewAccount(id, base.appLanguage);
      } else if (id) {
        console.log(
          "[CONNECT_DID] Found existing npub, loading user from DB...",
        );
        const showRetry = () => {
          if (!isCurrentAccount(id)) return;
          accountLoadFailedRef.current = true;
          setAccountLoadFailed(true);
        };
        const retryTimer = setTimeout(showRetry, USER_DOC_SLOW_LOAD_MS);
        try {
          userDoc = await loadUserObjectFromDB(database, id, {
            allowBootPrefetch: true,
          });
        } catch (error) {
          console.warn("[CONNECT_DID] Account read failed:", error);
          showRetry();
          return;
        } finally {
          clearTimeout(retryTimer);
        }
        if (!isCurrentAccount(id)) return;
        accountLoadFailedRef.current = false;
        setAccountLoadFailed(false);
        foundExistingUserDoc = Boolean(userDoc);
        // Only a confirmed missing document may initialize a new account.
        if (!userDoc) {
          const localCompletion = getLocalOnboardingCompletion(id);
          const wasCompleted = Boolean(localCompletion?.completed);
          const base = {
            local_npub: id,
            createdAt: new Date().toISOString(),
            schemaVersion: USER_SCHEMA_VERSION,
            onboarding: wasCompleted
              ? {
                  completed: true,
                  completedAt:
                    localCompletion?.completedAt || new Date().toISOString(),
                }
              : { completed: false, currentStep: 1 },
            appLanguage: normalizeSupportLanguage(
              localStorage.getItem("appLanguage"),
              DEFAULT_SUPPORT_LANGUAGE,
            ),
            helpRequest: "",
            practicePronunciation: false,
            identity: null,
            displayName: storedDisplayName || "",
            dailyGoalXp: DEFAULT_DAILY_GOAL_XP,
            dailyGoalPetType: DEFAULT_PET_TYPE,
            progress: {},
          };
          userDoc = {
            id,
            ...base,
          };
          setDoc(doc(database, "users", id), base, { merge: true }).catch(
            (writeErr) =>
              console.warn("[CONNECT_DID] setDoc background error:", writeErr),
          );
          // An account finished on this device before is not a new one.
          if (!wasCompleted)
            countNewAccount(id, base.appLanguage, secretKeySignInNpub === id);
        }
      } else {
        console.log("[CONNECT_DID] No npub found, generating new keys...");
        const did = await generateNostrKeys();
        id = did?.npub || (localStorage.getItem("local_npub") || "").trim();
        console.log("[CONNECT_DID] New npub after generation:", id);
        const base = {
          local_npub: id,
          createdAt: new Date().toISOString(),
          schemaVersion: USER_SCHEMA_VERSION,
          onboarding: { completed: false, currentStep: 1 },
          appLanguage: normalizeSupportLanguage(
            localStorage.getItem("appLanguage"),
            DEFAULT_SUPPORT_LANGUAGE,
          ),
          helpRequest: "",
          practicePronunciation: false,
          identity: null,
          displayName: storedDisplayName || "",
          dailyGoalXp: DEFAULT_DAILY_GOAL_XP,
          dailyGoalPetType: DEFAULT_PET_TYPE,
          progress: {},
        };
        if (id) {
          userDoc = {
            id,
            ...base,
          };
          setDoc(doc(database, "users", id), base, { merge: true }).catch(
            (writeErr) =>
              console.warn("[CONNECT_DID] new user setDoc error:", writeErr),
          );
          countNewAccount(id, base.appLanguage);
        }
      }

      // Explicit returning-account actions should load the existing app user
      // doc instead of sending the account back through onboarding. Everyone
      // coming from /links signs in with their key, so an account that has never
      // been used in the app still gets its onboarding.
      if (
        foundExistingUserDoc &&
        explicitReturningAccountNpub &&
        hasPriorAppUse(userDoc) &&
        !hasCompletedOnboarding(userDoc)
      ) {
        const completedAt =
          userDoc?.onboarding?.completedAt || new Date().toISOString();
        const onboarding = {
          ...(userDoc?.onboarding || {}),
          completed: true,
          completedAt,
        };

        userDoc = { ...userDoc, onboarding };
        rememberLocalOnboardingCompletion(id, completedAt);
        setDoc(
          doc(database, "users", id),
          {
            local_npub: id,
            updatedAt: new Date().toISOString(),
            onboarding,
          },
          { merge: true },
        ).catch((writeErr) =>
          console.warn(
            "[CONNECT_DID] setDoc returning account error:",
            writeErr,
          ),
        );
      }

      if (secretKeySignInNpub) clearSecretKeySignIn();
      if (accountSwitchNpub) clearAccountSwitch();

      if (id && storedDisplayName && !userDoc?.displayName) {
        userDoc = { ...userDoc, displayName: storedDisplayName };
        setDoc(
          doc(database, "users", id),
          { displayName: storedDisplayName },
          { merge: true },
        ).catch((writeErr) =>
          console.warn("[CONNECT_DID] setDoc displayName error:", writeErr),
        );
      }

      setActiveNpub(id);
      setActiveNsec(localStorage.getItem("local_nsec") || "");

      if (userDoc) {
        if (hasCompletedOnboarding(userDoc)) {
          rememberLocalOnboardingCompletion(
            id,
            userDoc?.onboarding?.completedAt || null,
          );
        }

        // Precedence: a saved support language (returning user) wins; otherwise
        // honor the choice made on the landing page / /links, which lives in
        // localStorage *before* the account doc knows about it. The doc's own
        // appLanguage is the last resort — a doc created before a language was
        // known resolves to the English default here, which is exactly what
        // made onboarding ignore the landing-page language until a later
        // refresh backfilled the doc.
        const storedLang = normalizeSupportLang(
          localStorage.getItem("appLanguage"),
        );
        const savedSupportLang = normalizeSupportLang(
          userDoc?.progress?.supportLang,
        );
        const uiLang =
          savedSupportLang ||
          storedLang ||
          normalizeSupportLanguage(
            userDoc.appLanguage,
            DEFAULT_SUPPORT_LANGUAGE,
          );
        // The account's language can differ from the one preloaded before
        // boot (e.g. a new device); load it first so the UI never shows
        // English in between. Resolves with English on failure.
        await ensureTranslationsLoaded(uiLang);
        if (!isCurrentAccount(id)) return;
        setAppLanguage(uiLang);
        localStorage.setItem("appLanguage", uiLang);
        // Backfill a language-less doc so subsequent reads (this device or
        // another) resolve to the same language instead of the default.
        if (
          !savedSupportLang &&
          normalizeSupportLanguage(userDoc.appLanguage, "") !== uiLang
        ) {
          setDoc(
            doc(database, "users", id),
            { appLanguage: uiLang },
            { merge: true },
          ).catch(() => {});
          userDoc = { ...userDoc, appLanguage: uiLang };
        }
        setUser?.(userDoc);
      }
    } catch (e) {
      if (attempt !== accountLoadAttemptRef.current) return;
      console.error("connectDID error:", e);
      const fallbackId = (localStorage.getItem("local_npub") || "").trim();
      if (fallbackId && !useUserStore.getState()?.user) {
        // A guessed in-memory user (onboarding "not completed") could send a
        // returning learner through onboarding and save over their account.
        // Stop on the retry screen instead; nothing is written.
        accountLoadFailedRef.current = true;
        setAccountLoadFailed(true);
      }
    } finally {
      if (attempt === accountLoadAttemptRef.current) setIsLoadingApp(false);
    }
  };

  const handleSwitchedAccount = async (id, sec) => {
    const nextNpub = String(id || "").trim();
    const nextNsec = typeof sec === "string" ? sec.trim() : "";

    pendingHelpChatPromptRef.current = "";
    helpChatDisclosure.onClose();

    if (nextNpub) {
      localStorage.setItem("local_npub", nextNpub);
      rememberAccountSwitch(nextNpub);
    }
    if (typeof sec === "string") {
      localStorage.setItem("local_nsec", nextNsec);
    }

    setActiveNpub(nextNpub || localStorage.getItem("local_npub") || "");
    setActiveNsec(
      typeof sec === "string"
        ? nextNsec
        : localStorage.getItem("local_nsec") || "",
    );
    setUser?.(null);
    await connectDID();
  };

  useEffect(() => {
    console.log("RUNNING");
    if (initRef.current) return;
    initRef.current = true;
    connectDID();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  connectDIDRef.current = connectDID;
  const retryAccountLoad = useCallback(() => {
    if (!accountLoadFailedRef.current) return;
    void connectDIDRef.current?.();
  }, []);

  // Retry automatically when the connection comes back.
  useEffect(() => {
    if (!accountLoadFailed || typeof window === "undefined") return undefined;
    window.addEventListener("online", retryAccountLoad);
    return () => window.removeEventListener("online", retryAccountLoad);
  }, [accountLoadFailed, retryAccountLoad]);

  // Defer background wallet hydration until after the initial app shell is
  // interactive so cold boot avoids opening a second Nostr relay pool or
  // fetching Cashu modules during critical startup. IdentityDrawer still
  // initializes the wallet immediately if the user opens Account settings first.
  useEffect(() => {
    if (isLoadingApp || !hasUserHydrated) return undefined;
    if (useNostrWalletStore.getState().isWalletReady) return undefined;
    let cancelled = false;
    const timerId = setTimeout(async () => {
      if (cancelled || useNostrWalletStore.getState().isWalletReady) return;
      const connected = await init();
      if (
        !cancelled &&
        connected &&
        !useNostrWalletStore.getState().cashuWallet
      ) {
        await initWallet();
      }
    }, 4000);
    return () => {
      cancelled = true;
      clearTimeout(timerId);
    };
  }, [isLoadingApp, hasUserHydrated, init, initWallet]);

  const onboardingDone = useMemo(() => {
    return hasCompletedOnboarding(user);
  }, [user]);

  const needsOnboarding = useMemo(() => !onboardingDone, [onboardingDone]);

  /* -----------------------------------
     Daily goal modals (open logic)
  ----------------------------------- */
  // dailyGoalOpen lives in useModalStore so tapping the top-bar button
  // doesn't re-render this huge App component before the modal can open.
  // App reads the flag only via getState/subscribe in effects below — no
  // hook subscription — so flipping it doesn't trigger an App re-render.
  const setDailyGoalOpen = useCallback((value, dismissible = false) => {
    const m = useModalStore.getState();
    if (value) m.openDailyGoal(dismissible);
    else m.closeDailyGoal();
  }, []);
  const [celebrateOpen, setCelebrateOpen] = useState(false);
  const [dailyGoalCelebrationPet, setDailyGoalCelebrationPet] = useState(null);
  const celebrationPetHealth =
    dailyGoalCelebrationPet?.health ?? dailyGoalPetHealth;
  const celebrationPetDelta =
    dailyGoalCelebrationPet?.delta ?? DAILY_GOAL_PET_HEALTH_GAIN;
  const dailyGoalModalJustOpenedRef = useRef(false);
  const deferDailyGoalCelebrationRef = useRef(false);
  const pendingDailyGoalCelebrationRef = useRef(null);
  const openDailyGoalCelebration = useCallback((detail = {}) => {
    setCelebrateOpen(true);
    setDailyGoalCelebrationPet({
      health: detail?.petHealth ?? detail?.health ?? null,
      delta: detail?.petDelta ?? detail?.delta ?? DAILY_GOAL_PET_HEALTH_GAIN,
    });
    dailyGoalModalJustOpenedRef.current = true;
  }, []);
  const openPendingDailyGoalCelebration = useCallback(() => {
    deferDailyGoalCelebrationRef.current = false;
    const pending = pendingDailyGoalCelebrationRef.current;
    if (!pending) return false;
    pendingDailyGoalCelebrationRef.current = null;
    openDailyGoalCelebration(pending);
    return true;
  }, [openDailyGoalCelebration]);
  const [paperPencilOpen, setPaperPencilOpen] = useState(false);
  const [gettingStartedOpen, setGettingStartedOpen] = useState(false);
  const [proficiencyTestOpen, setProficiencyTestOpen] = useState(false);
  const [proficiencyModalDismissible, setProficiencyModalDismissible] =
    useState(false);

  const blurActiveElement = useCallback(() => {
    if (typeof document === "undefined") return;
    const activeElement = document.activeElement;
    if (
      activeElement instanceof HTMLElement &&
      typeof activeElement.blur === "function"
    ) {
      activeElement.blur();
    }
  }, []);

  const runAfterNextPaint = useCallback((task) => {
    if (typeof task !== "function") return;

    if (typeof window === "undefined") {
      task();
      return;
    }

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        task();
      });
    });
  }, []);

  // Play daily goal sound when daily goal celebration modal opens
  useEffect(() => {
    if (celebrateOpen) {
      playSound(dailyGoalSound);
    }
  }, [celebrateOpen, playSound]);

  /* -----------------------------------
     Session timer
     The high-frequency "remaining seconds" value is kept in a module-level
     store (SessionTimerProvider) so only <SessionTimerBadge/> re-renders on
     each 1-second tick. App and TopBar only re-render on structural changes
     (start, pause, reset, time-up).
  ----------------------------------- */
  // timerModalOpen lives in useModalStore (see dailyGoalOpen above for the
  // reasoning). The shim below preserves the existing setX(true/false) API.
  const setTimerModalOpen = useCallback((value) => {
    const m = useModalStore.getState();
    if (value) m.openTimerModal();
    else m.closeTimerModal();
  }, []);
  const [timerMinutes, setTimerMinutes] = useState("10");
  const [timerDurationSeconds, setTimerDurationSeconds] = useState(null);
  const [timerActive, setTimerActive] = useState(false);
  const [timerPaused, setTimerPaused] = useState(false);
  const [timerEndsAt, setTimerEndsAt] = useState(null);
  const [timerModalImmediateBody, setTimerModalImmediateBody] = useState(false);
  const [timeUpOpen, setTimeUpOpen] = useState(false);
  const [pendingTimeUp, setPendingTimeUp] = useState(null);
  const [hasTimer, setHasTimer] = useState(false);
  const timerOwnerRef = useRef(null);
  const timerSessionIdRef = useRef(null);
  const timerAwardedSessionIdRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const timerHydratedRef = useRef(false);
  const isInActiveStudyRef = useRef(false);
  const sessionTimerStorageKey = useMemo(
    () => `${SESSION_TIMER_STORAGE_KEY}:${activeNpub || "anonymous"}`,
    [activeNpub],
  );
  const isTimerRunning = timerActive && !timerPaused && hasTimer;
  // App-owned modals that share the persistent dim with the store-backed
  // daily-goal and timer modals when users open those tools intentionally.
  const appOnboardingChainOpen =
    paperPencilOpen || gettingStartedOpen || proficiencyTestOpen;

  isInActiveStudyRef.current = Boolean(
    viewMode === "lesson" ||
    (viewMode === "skillTree" &&
      (pathMode === "tutor" || pathMode === "conversations")) ||
    proficiencyTestOpen ||
    useModalStore.getState().grammarPractice ||
    useModalStore.getState().flashcardPracticeOpen ||
    ["speaking", "thinking"].includes(useHandsFreeVoiceStore.getState().status),
  );

  useEffect(() => {
    if (
      (timeUpOpen || pendingTimeUp) &&
      timerOwnerRef.current === activeNpub &&
      timerSessionIdRef.current &&
      timerAwardedSessionIdRef.current !== timerSessionIdRef.current &&
      (timerDurationSeconds > 0 || pendingTimeUp?.durationMinutes > 0)
    ) {
      timerAwardedSessionIdRef.current = timerSessionIdRef.current;
      void awardProgressionAchievements({
        npub: activeNpub,
        source: "nosabos",
        events: [{ metric: "session_timers", id: timerSessionIdRef.current }],
      }).catch((error) => console.warn("Timer achievement:", error));
    }
  }, [timeUpOpen, pendingTimeUp, timerDurationSeconds, activeNpub]);

  useEffect(() => {
    if (timeUpOpen) {
      playSound(sparkleSound);
    }
  }, [timeUpOpen, playSound]);

  useEffect(() => {
    timerHydratedRef.current = false;
    timerSessionIdRef.current = null;
    timerOwnerRef.current = activeNpub;

    if (typeof window === "undefined") {
      timerHydratedRef.current = true;
      return;
    }

    try {
      const raw = window.sessionStorage.getItem(sessionTimerStorageKey);
      if (!raw) {
        setTimerMinutes("20");
        setRemainingSeconds(null);
        setTimerDurationSeconds(null);
        setTimerActive(false);
        setTimerPaused(false);
        setTimerEndsAt(null);
        setTimeUpOpen(false);
        setHasTimer(false);
        return;
      }

      const stored = JSON.parse(raw);
      timerSessionIdRef.current = stored.sessionId || null;
      const storedMinutes = String(stored?.minutes || "10");
      const storedDuration = Number(stored?.durationSeconds);
      const storedRemaining = Number(stored?.remainingSeconds);
      const storedEndsAt = Number(stored?.endsAt);
      const storedActive = stored?.active === true;
      const storedPaused = stored?.paused === true;

      setTimerMinutes(storedMinutes);

      if (Number.isFinite(storedDuration) && storedDuration > 0) {
        setTimerDurationSeconds(storedDuration);
      }

      if (
        storedPaused &&
        Number.isFinite(storedRemaining) &&
        storedRemaining > 0
      ) {
        setRemainingSeconds(storedRemaining);
        setTimerActive(true);
        setTimerPaused(true);
        setTimerEndsAt(null);
        setTimeUpOpen(false);
        setHasTimer(true);
        return;
      }

      if (storedActive && Number.isFinite(storedEndsAt)) {
        const nextRemaining = Math.max(
          0,
          Math.ceil((storedEndsAt - Date.now()) / 1000),
        );

        if (nextRemaining > 0) {
          setRemainingSeconds(nextRemaining);
          setTimerActive(true);
          setTimerPaused(false);
          setTimerEndsAt(storedEndsAt);
          setTimeUpOpen(false);
          setHasTimer(true);
        } else {
          setRemainingSeconds(0);
          setTimerActive(false);
          setTimerPaused(false);
          setTimerEndsAt(null);
          setTimeUpOpen(true);
          setHasTimer(true);
        }
      }
    } catch (error) {
      console.warn("Failed to restore session timer:", error);
    } finally {
      timerHydratedRef.current = true;
    }
  }, [sessionTimerStorageKey, activeNpub]);

  useEffect(() => {
    if (!timerHydratedRef.current || typeof window === "undefined") return;

    try {
      // While running we persist only endsAt (remaining is recomputed on
      // hydrate). While paused we snapshot remaining so it survives reload.
      window.sessionStorage.setItem(
        sessionTimerStorageKey,
        JSON.stringify({
          sessionId: timerSessionIdRef.current,
          minutes: timerMinutes,
          remainingSeconds: timerPaused ? getRemainingSeconds() : null,
          durationSeconds: timerDurationSeconds,
          active: timerActive,
          paused: timerPaused,
          endsAt: timerEndsAt,
        }),
      );
    } catch (error) {
      console.warn("Failed to persist session timer:", error);
    }
  }, [
    timerMinutes,
    timerDurationSeconds,
    timerActive,
    timerPaused,
    timerEndsAt,
    sessionTimerStorageKey,
  ]);

  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, []);

  const subscriptionXp = useMemo(() => {
    const xpCandidates = [
      Number(user?.xp),
      Number(user?.progress?.totalXp),
      Number(getLanguageXp(user?.progress, resolvedTargetLang)),
    ];
    const pick = xpCandidates.find((val) => Number.isFinite(val) && val >= 0);
    return Number.isFinite(pick) ? pick : 0;
  }, [user?.xp, user?.progress, resolvedTargetLang]);

  const needsSubscriptionPasscode = useMemo(
    () => subscriptionXp >= FREE_XP_LIMIT && !subscriptionVerified,
    [subscriptionXp, subscriptionVerified],
  );

  useEffect(() => {
    if (
      isLoadingApp ||
      !user ||
      needsOnboarding ||
      needsSubscriptionPasscode ||
      !isOnboardingRoute
    ) {
      return;
    }
    navigate("/", { replace: true });
  }, [
    isLoadingApp,
    isOnboardingRoute,
    navigate,
    needsOnboarding,
    needsSubscriptionPasscode,
    user,
  ]);

  const handleResetTimer = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    timerSessionIdRef.current = null;
    setTimerActive(false);
    setTimerPaused(false);
    setRemainingSeconds(null);
    setTimerDurationSeconds(null);
    setTimerEndsAt(null);
    setTimeUpOpen(false);
    setPendingTimeUp(null);
    setHasTimer(false);
    useHandsFreeVoiceStore.getState().clearPendingTimerNotice();
  }, []);

  const handleStartTimer = useCallback(
    (minutesArg) => {
      // The modal may pass its local draft value here — prefer it over the
      // parent state to avoid any staleness if the user hadn't blurred yet.
      const source = minutesArg ?? timerMinutes;
      const parsedSource = Number(source);
      const parsedMinutes = Math.max(
        1,
        Math.round(
          Number.isFinite(parsedSource) && parsedSource > 0 ? parsedSource : 10,
        ),
      );
      flushSync(() => {
        setTimerModalOpen(false);
        setTimerModalImmediateBody(false);
      });

      runAfterNextPaint(() => {
        handleResetTimer();
        timerOwnerRef.current = activeNpub;
        timerSessionIdRef.current = globalThis.crypto.randomUUID();
        const seconds = parsedMinutes * 60;
        const endsAt = Date.now() + seconds * 1000;
        setTimerDurationSeconds(seconds);
        setRemainingSeconds(seconds);
        setTimerActive(true);
        setTimerPaused(false);
        setTimerEndsAt(endsAt);
        setTimeUpOpen(false);
        setHasTimer(true);
      });
    },
    [
      activeNpub,
      handleResetTimer,
      runAfterNextPaint,
      setTimerModalOpen,
      timerMinutes,
    ],
  );

  const handleCloseTimeUp = useCallback(() => {
    playSound(selectSound);
    setTimeUpOpen(false);
    setPendingTimeUp(null);
    setRemainingSeconds(null);
    setTimerDurationSeconds(null);
    setTimerActive(false);
    setTimerPaused(false);
    setTimerEndsAt(null);
    setHasTimer(false);
    useHandsFreeVoiceStore.getState().clearPendingTimerNotice();
  }, [playSound]);

  const clearTimeUpState = useCallback(() => {
    setTimeUpOpen(false);
    setPendingTimeUp(null);
    setRemainingSeconds(null);
    setTimerDurationSeconds(null);
    setTimerActive(false);
    setTimerPaused(false);
    setTimerEndsAt(null);
    setHasTimer(false);
    useHandsFreeVoiceStore.getState().clearPendingTimerNotice();
  }, []);

  const handleTimeUpButtonClose = useCallback(() => {
    playSound(submitActionSound);
    clearTimeUpState();
  }, [clearTimeUpState, playSound]);

  const handleTimeUpRestart = useCallback(() => {
    playSound(submitActionSound);
    clearTimeUpState();
    setTimerModalOpen(true);
  }, [clearTimeUpState, playSound, setTimerModalOpen]);

  useEffect(() => {
    if (!timerActive || timerPaused || !Number.isFinite(timerEndsAt)) return;

    const syncTimer = () => {
      const nextRemaining = Math.max(
        0,
        Math.ceil((timerEndsAt - Date.now()) / 1000),
      );
      // Writes to the module-level store and notifies only subscribers
      // (SessionTimerBadge). App and TopBar do NOT re-render on each tick.
      setRemainingSeconds(nextRemaining);

      if (nextRemaining <= 0) {
        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current);
          timerIntervalRef.current = null;
        }
        setTimerActive(false);
        setTimerPaused(false);
        setTimerEndsAt(null);
        const completedMinutes = Math.max(
          1,
          Math.round(
            (Number(timerDurationSeconds) || Number(timerMinutes) * 60 || 600) /
              60,
          ),
        );
        if (isInActiveStudyRef.current) {
          setPendingTimeUp({ durationMinutes: completedMinutes });
          useHandsFreeVoiceStore
            .getState()
            .setPendingTimerNotice({ minutes: completedMinutes });
        } else {
          setTimeUpOpen(true);
        }
      }
    };

    syncTimer();

    const id = setInterval(syncTimer, 1000);

    timerIntervalRef.current = id;

    return () => {
      clearInterval(id);
      timerIntervalRef.current = null;
    };
  }, [
    timerActive,
    timerPaused,
    timerEndsAt,
    timerDurationSeconds,
    timerMinutes,
  ]);

  const handleTogglePauseTimer = useCallback(() => {
    const remaining = getRemainingSeconds();
    if (!timerActive || remaining === null) return;

    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    if (timerPaused) {
      setTimerEndsAt(Date.now() + remaining * 1000);
      setTimerPaused(false);
      return;
    }

    setTimerEndsAt(null);
    setTimerPaused(true);
  }, [timerActive, timerPaused]);

  const handleRestartOriginalTimer = useCallback(() => {
    const duration = Number(timerDurationSeconds);
    if (!Number.isFinite(duration) || duration <= 0) return;

    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    timerOwnerRef.current = activeNpub;
    timerSessionIdRef.current = globalThis.crypto.randomUUID();
    setRemainingSeconds(duration);
    setTimerEndsAt(Date.now() + duration * 1000);
    setTimerActive(true);
    setTimerPaused(false);
    setTimeUpOpen(false);
    setPendingTimeUp(null);
    setHasTimer(true);
    useHandsFreeVoiceStore.getState().clearPendingTimerNotice();
  }, [activeNpub, timerDurationSeconds]);

  // Celebration listener (fired by awardXp when goal is reached)
  useEffect(() => {
    const queueOrOpenDailyGoalCelebration = (event) => {
      const detail = event?.detail || {};
      if (deferDailyGoalCelebrationRef.current) {
        pendingDailyGoalCelebrationRef.current = detail;
        return;
      }
      openDailyGoalCelebration(detail);
    };
    window.addEventListener(
      "daily:goalAchieved",
      queueOrOpenDailyGoalCelebration,
    );
    window.addEventListener(
      "daily-goal:queueCelebration",
      queueOrOpenDailyGoalCelebration,
    );
    return () => {
      window.removeEventListener(
        "daily:goalAchieved",
        queueOrOpenDailyGoalCelebration,
      );
      window.removeEventListener(
        "daily-goal:queueCelebration",
        queueOrOpenDailyGoalCelebration,
      );
    };
  }, [openDailyGoalCelebration]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const handleSequenceStart = () => {
      deferDailyGoalCelebrationRef.current = true;
      tutorCompletionSequenceStartedAtRef.current = Date.now();
    };
    const handleSequenceSettled = () => {
      tutorCompletionSequenceStartedAtRef.current = 0;
    };
    const handleReleaseQueuedCelebration = (event) => {
      let opened = openPendingDailyGoalCelebration() || celebrateOpen;
      const fallbackDetail = event?.detail?.celebration;
      if (!opened && fallbackDetail && typeof fallbackDetail === "object") {
        deferDailyGoalCelebrationRef.current = false;
        openDailyGoalCelebration(fallbackDetail);
        opened = true;
      }
      if (event?.detail && typeof event.detail === "object") {
        event.detail.handled = opened;
      }
    };
    window.addEventListener(
      "lesson-completion:sequence-start",
      handleSequenceStart,
    );
    window.addEventListener(
      "lesson-completion:sequence-settled",
      handleSequenceSettled,
    );
    window.addEventListener(
      "daily-goal:releaseQueuedCelebration",
      handleReleaseQueuedCelebration,
    );
    return () => {
      window.removeEventListener(
        "lesson-completion:sequence-start",
        handleSequenceStart,
      );
      window.removeEventListener(
        "lesson-completion:sequence-settled",
        handleSequenceSettled,
      );
      window.removeEventListener(
        "daily-goal:releaseQueuedCelebration",
        handleReleaseQueuedCelebration,
      );
    };
  }, [
    celebrateOpen,
    openDailyGoalCelebration,
    openPendingDailyGoalCelebration,
  ]);

  /* -----------------------------------
     Persistence helpers
  ----------------------------------- */
  const resolveNpub = useCallback(() => {
    const candidates = [
      activeNpub,
      user?.id,
      user?.local_npub,
      localStorage.getItem("local_npub"),
    ];
    const pick = candidates.find(
      (v) =>
        typeof v === "string" &&
        v.trim() &&
        v.trim() !== "null" &&
        v.trim() !== "undefined",
    );
    return (pick || "").trim();
  }, [activeNpub, user]);

  const handleAllowPostsChange = useCallback(
    async (nextValue) => {
      const normalized = Boolean(nextValue);
      const previous = allowPosts;
      if (normalized === previous && user?.allowPosts === normalized) {
        return;
      }
      setAllowPosts(normalized);
      const id = resolveNpub();
      if (!id) {
        setAllowPosts(previous);
        const message = uiCopy(appLanguage, {
          en: "Connect your account to use this feature.",
          es: "Conecta tu cuenta para usar esta función.",
          it: "Collega il tuo account per usare questa funzione.",
          fr: "Connecte ton compte pour utiliser cette fonction.",
          ja: "この機能を使うにはアカウントを接続してください。",
          zh: "请连接你的账户以使用此功能。",
          pt: "Conecte sua conta para usar este recurso.",
          hi: "इस सुविधा का उपयोग करने के लिए अपना खाता जोड़ें।",
          ar: "اربط حسابك علشان تستخدم الميزة دي.",
        });
        throw new Error(message);
      }
      try {
        await updateDoc(doc(database, "users", id), { allowPosts: normalized });
        if (user) {
          setUser?.({ ...user, allowPosts: normalized });
        }
      } catch (error) {
        setAllowPosts(previous);
        throw error;
      }
    },
    [allowPosts, resolveNpub, appLanguage, user, setUser],
  );

  const handleSoundEnabledChange = useCallback(
    async (nextValue) => {
      const normalized = Boolean(nextValue);
      const previous = soundEnabled;
      if (normalized === previous && user?.soundEnabled === normalized) {
        return;
      }
      setSoundEnabled(normalized);
      setSoundSettingsEnabled(normalized);
      const id = resolveNpub();
      if (!id) {
        setSoundEnabled(previous);
        setSoundSettingsEnabled(previous);
        const message = uiCopy(appLanguage, {
          en: "Connect your account to use this feature.",
          es: "Conecta tu cuenta para usar esta función.",
          it: "Collega il tuo account per usare questa funzione.",
          fr: "Connecte ton compte pour utiliser cette fonction.",
          ja: "この機能を使うにはアカウントを接続してください。",
          zh: "请连接你的账户以使用此功能。",
          pt: "Conecte sua conta para usar este recurso.",
          hi: "इस सुविधा का उपयोग करने के लिए अपना खाता जोड़ें।",
          ar: "اربط حسابك علشان تستخدم الميزة دي.",
        });
        throw new Error(message);
      }
      try {
        await updateDoc(doc(database, "users", id), {
          soundEnabled: normalized,
        });
        if (user) {
          setUser?.({ ...user, soundEnabled: normalized });
        }
      } catch (error) {
        setSoundEnabled(previous);
        setSoundSettingsEnabled(previous);
        throw error;
      }
    },
    [
      soundEnabled,
      resolveNpub,
      appLanguage,
      user,
      setUser,
      setSoundSettingsEnabled,
    ],
  );

  const handleVolumeChange = useCallback(
    (nextValue) => {
      const normalized = Math.max(0, Math.min(100, Math.round(nextValue)));
      setSoundVolume(normalized);
      setSoundSettingsVolume(normalized);
    },
    [setSoundSettingsVolume],
  );

  const handleVolumeSave = useCallback(
    async (nextValue) => {
      const normalized = Math.max(0, Math.min(100, Math.round(nextValue)));
      const id = resolveNpub();
      if (!id) return;
      try {
        await updateDoc(doc(database, "users", id), {
          soundVolume: normalized,
        });
        if (user) {
          setUser?.({ ...user, soundVolume: normalized });
        }
      } catch (error) {
        // Silently fail - local state is already updated
      }
    },
    [resolveNpub, user, setUser],
  );

  const handleTutorVolumeChange = useCallback(
    (nextValue) => {
      const normalized = Math.max(
        0,
        Math.min(4, Math.round(nextValue * 10) / 10),
      );
      setTutorVolume(normalized);
      setSoundSettingsTutorVolume(normalized);
    },
    [setSoundSettingsTutorVolume],
  );

  const handleTutorVolumeSave = useCallback(
    async (nextValue) => {
      const normalized = Math.max(
        0,
        Math.min(4, Math.round(nextValue * 10) / 10),
      );
      const id = resolveNpub();
      if (!id) return;
      try {
        await updateDoc(doc(database, "users", id), {
          tutorVolume: normalized,
        });
        if (user) {
          setUser?.({ ...user, tutorVolume: normalized });
        }
      } catch (error) {
        // Silently fail - local state is already updated
      }
    },
    [resolveNpub, user, setUser],
  );

  const saveGlobalSettings = async (partial = {}) => {
    const npub = resolveNpub();
    if (!npub) return;
    const latestUser = useUserStore.getState().user || user;

    const clampPause = (v) => {
      const n = Number.isFinite(v) ? Math.round(v) : DEFAULT_VOICE_PAUSE_MS;
      return Math.max(200, Math.min(4000, Math.round(n / 100) * 100));
    };

    const prev = latestUser?.progress || {
      level: "Pre-A1",
      supportLang: "en",
      voice: "marin",
      tutorVoice: normalizeTutorVoice(),
      tutorVoicePersona:
        translations?.en?.onboarding_persona_default_example || "",
      targetLang: "es",
      showTranslations: true,
      pauseMs: DEFAULT_VOICE_PAUSE_MS,
      helpRequest: "",
      practicePronunciation: false,
    };
    const nextSupportLang = normalizeSupportLanguage(
      pendingLangRef.current ?? partial.supportLang ?? prev.supportLang,
      DEFAULT_SUPPORT_LANGUAGE,
    );
    const nextVoicePersona =
      personaForSupportLanguage(
        partial.tutorVoicePersona ??
          partial.voicePersona ??
          prev.tutorVoicePersona ??
          prev.voicePersona,
        nextSupportLang,
      ) ?? "";

    const next = {
      ...prev, // Preserve all existing progress data including XP
      level: migrateToCEFRLevel(partial.level ?? prev.level) ?? "Pre-A1",
      supportLang: nextSupportLang,
      // Only normalize an EXPLICIT voice change. Unrelated settings saves must
      // not rewrite the stored voice, or flipping the realtime provider would
      // clobber the other provider's saved pick on the next save.
      tutorVoice:
        partial.tutorVoice !== undefined
          ? normalizeTutorVoice(partial.tutorVoice)
          : (prev.tutorVoice ?? normalizeTutorVoice(prev.voice)),
      // Per-language Gemini 4 Live picks merge, so saving one language's
      // voice never drops another's.
      ...(partial.tutorVoiceByLang !== undefined
        ? {
            tutorVoiceByLang: normalizePracticeLanguageVoices({
              ...(prev.tutorVoiceByLang || {}),
              ...(partial.tutorVoiceByLang || {}),
            }),
          }
        : {}),
      tutorVoicePersona: nextVoicePersona.slice(0, 240),
      targetLang: normalizePracticeLanguage(
        partial.targetLang ?? prev.targetLang,
        DEFAULT_TARGET_LANGUAGE,
      ),
      showTranslations:
        typeof (partial.showTranslations ?? prev.showTranslations) === "boolean"
          ? (partial.showTranslations ?? prev.showTranslations)
          : true,
      pauseMs: clampPause(partial.pauseMs ?? prev.pauseMs),
      helpRequest: String(partial.helpRequest ?? prev.helpRequest ?? "").slice(
        0,
        600,
      ),
      practicePronunciation:
        typeof (partial.practicePronunciation ?? prev.practicePronunciation) ===
        "boolean"
          ? (partial.practicePronunciation ?? prev.practicePronunciation)
          : false,
    };
    const nextThemeMode = normalizeThemeMode(
      partial.themeMode ?? latestUser?.themeMode ?? themeMode,
    );
    syncThemeMode(nextThemeMode);

    const now = new Date().toISOString();
    const derivedAppLanguage = normalizeSupportLanguage(
      next.supportLang,
      DEFAULT_SUPPORT_LANGUAGE,
    );
    setUser?.({
      ...(latestUser || {}),
      local_npub: npub,
      updatedAt: now,
      helpRequest: next.helpRequest || "",
      appLanguage: derivedAppLanguage,
      themeMode: nextThemeMode,
      progress: next,
      practicePronunciation: next.practicePronunciation,
    });

    try {
      localStorage.setItem("progress", JSON.stringify(next));
    } catch {}

    // Only the settings themselves: never this screen's copy of XP totals, or
    // of lesson and flashcard progress, which lives in subcollections.
    const progressForFirestore = pickSettingsProgress(next);

    const writeSettings = () =>
      setDoc(
        doc(database, "users", npub),
        {
          local_npub: npub,
          updatedAt: now,
          helpRequest: next.helpRequest || "",
          progress: progressForFirestore,
          practicePronunciation: next.practicePronunciation,
          appLanguage: derivedAppLanguage,
          themeMode: nextThemeMode,
        },
        { merge: true },
      );
    const save = settingsWriteQueueRef.current.then(
      writeSettings,
      writeSettings,
    );
    settingsWriteQueueRef.current = save.catch(() => {});
    await save;

    window.dispatchEvent(
      new CustomEvent("app:globalSettingsUpdated", {
        detail: { ...next, themeMode: nextThemeMode },
      }),
    );
  };

  const handleOnboardingDraftSave = useCallback(
    async (partial = {}, stepNumber = 1) => {
      const id = resolveNpub();
      if (!id) return;
      const now = new Date().toISOString();
      const existingDraft = (user?.onboarding && user.onboarding.draft) || {};
      const mergedDraft = { ...existingDraft, ...partial };

      try {
        await setDoc(
          doc(database, "users", id),
          {
            local_npub: id,
            updatedAt: now,
            onboarding: {
              ...(user?.onboarding || {}),
              completed: false,
              currentStep: stepNumber,
              draft: mergedDraft,
            },
          },
          { merge: true },
        );

        setUser?.({
          ...(user || {}),
          updatedAt: now,
          onboarding: {
            ...(user?.onboarding || {}),
            completed: false,
            currentStep: stepNumber,
            draft: mergedDraft,
          },
        });
      } catch (error) {
        console.error("Failed to save onboarding draft:", error);
      }
    },
    [resolveNpub, setUser, user],
  );

  const handleOnboardingComplete = async (payload = {}) => {
    try {
      const id = resolveNpub();
      if (!id) return;

      const safe = (v, fallback) =>
        v === undefined || v === null ? fallback : v;
      const normalizedSupportLang = normalizeSupportLanguage(
        payload.supportLang,
        DEFAULT_SUPPORT_LANGUAGE,
      );
      const incomingPersona = safe(
        payload.tutorVoicePersona ?? payload.voicePersona,
        personaDefaultFor(normalizedSupportLang),
      );

      // Simplified onboarding - language settings, Tutor persona, and pause
      const normalized = {
        level: migrateToCEFRLevel(safe(payload.level, "Pre-A1")),
        supportLang: normalizedSupportLang,
        voice: "marin",
        tutorVoice: normalizeTutorVoice(payload.tutorVoice ?? payload.voice),
        tutorVoiceByLang: normalizePracticeLanguageVoices({
          ...(user?.progress?.tutorVoiceByLang || {}),
          ...(payload.tutorVoiceByLang || {}),
        }),
        tutorVoicePersona:
          personaForSupportLanguage(incomingPersona, normalizedSupportLang) ??
          personaDefaultFor(normalizedSupportLang),
        targetLang: normalizePracticeLanguage(
          payload.targetLang,
          DEFAULT_TARGET_LANGUAGE,
        ),
        pauseMs:
          typeof payload.pauseMs === "number"
            ? payload.pauseMs
            : DEFAULT_VOICE_PAUSE_MS,
        xp: 0,
        streak: 0,
      };
      const normalizedThemeMode = normalizeThemeMode(
        safe(payload.themeMode, themeMode),
      );
      const normalizedTutorVolume = Math.max(
        0,
        Math.min(
          4,
          Math.round(
            Number(
              typeof payload.tutorVolume === "number"
                ? payload.tutorVolume
                : DEFAULT_TUTOR_VOLUME,
            ) * 10,
          ) / 10,
        ),
      );
      syncThemeMode(normalizedThemeMode);
      setSoundSettingsTutorVolume(normalizedTutorVolume);

      const now = new Date().toISOString();
      // Keep persisted app language aligned with onboarding support language.
      // This prevents stale locale defaults from overwriting the user's choice
      // when returning from proficiency/back to home.
      const uiLangForPersist = normalized.supportLang;

      try {
        localStorage.setItem("appLanguage", uiLangForPersist);
      } catch {}
      // Load the chosen UI language before switching so it doesn't flash
      // English. Resolves with English on failure.
      await ensureTranslationsLoaded(uiLangForPersist);
      syncDocumentLanguage(uiLangForPersist);
      setAppLanguage(uiLangForPersist);
      setPathMode("plate");

      const completedOnboarding = {
        ...(user?.onboarding || {}),
        completed: true,
        completedAt: now,
        currentStep: 1,
        draft: null,
      };

      const learningIntelligence = { ...user?.learningIntelligence };
      if (astraGoalsEnabled())
        for (const [lang, goalText] of Object.entries(
          payload.learningGoals || {},
        )) {
          if (typeof goalText === "string" && goalText.trim())
            learningIntelligence[lang] = changeGoal(
              learningIntelligence[lang],
              { text: goalText, id: globalThis.crypto.randomUUID(), now },
            );
        }
      const startingBucket = learningIntelligence[normalized.targetLang] || {};
      if (
        startingBucket.elo?.rating == null &&
        Number(startingBucket.elo?.totalGraded || 0) === 0
      ) {
        learningIntelligence[normalized.targetLang] = seedPlacementElo(
          startingBucket,
          {
            level: "Pre-A1",
            rating: 0,
            source: "onboarding_baseline",
            now,
          },
        );
      }
      const resolvedDailyGoalXp = getEffectiveDailyGoalXp(user);
      // A blank username keeps the current one.
      const enteredName = String(payload.displayName || "").trim();
      const nameFields =
        enteredName && !isNsecSecretKeyLike(enteredName)
          ? { displayName: enteredName }
          : {};
      await setDoc(
        doc(database, "users", id),
        {
          local_npub: id,
          ...nameFields,
          learningIntelligence,
          updatedAt: now,
          appLanguage: uiLangForPersist,
          onboarding: completedOnboarding,
          xp: 0,
          streak: 0,
          dailyGoalXp: resolvedDailyGoalXp,
          progress: { ...normalized },
          identity: safe(payload.identity, user?.identity || null),
          soundEnabled: payload.soundEnabled !== false,
          soundVolume:
            typeof payload.soundVolume === "number" ? payload.soundVolume : 100,
          tutorVolume: normalizedTutorVolume,
          themeMode: normalizedThemeMode,
        },
        { merge: true },
      );

      rememberLocalOnboardingCompletion(id, now);
      trackEvent("onboarding_completed", {
        supportLang: normalized.supportLang,
        targetLang: normalized.targetLang,
      });

      if (nameFields.displayName) {
        try {
          localStorage.setItem("displayName", nameFields.displayName);
        } catch {}
        if (nameFields.displayName !== user?.displayName)
          void publishNostrName(nameFields.displayName, {
            connectToNostr,
            postNostrContent,
          }).catch((error) =>
            console.warn("Could not publish the Nostr name", error),
          );
      }

      // The write above is the durable completion point. Release the route
      // gate immediately instead of depending on another full DB hydration.
      setUser?.({
        ...(user || {}),
        ...nameFields,
        learningIntelligence,
        id: user?.id || id,
        local_npub: id,
        updatedAt: now,
        appLanguage: uiLangForPersist,
        onboarding: completedOnboarding,
        xp: 0,
        streak: 0,
        dailyGoalXp: resolvedDailyGoalXp,
        progress: { ...(user?.progress || {}), ...normalized },
        identity: safe(payload.identity, user?.identity || null),
        soundEnabled: payload.soundEnabled !== false,
        soundVolume:
          typeof payload.soundVolume === "number" ? payload.soundVolume : 100,
        tutorVolume: normalizedTutorVolume,
        themeMode: normalizedThemeMode,
      });
      navigate("/", { replace: true });

      const fresh = await loadUserObjectFromDB(database, id);
      if (fresh) setUser?.(fresh);
    } catch (e) {
      console.error("Failed to complete onboarding:", e);
    }
  };

  const enrichLessonForGameReview = useCallback(
    async (lesson) => {
      if (!lesson) return lesson;
      if (lesson.gameReviewContext) return lesson;

      const { buildGameReviewContext, inferCefrLevelFromLessonId } =
        await loadGameReviewContext();
      const inferredLevel =
        lesson?.content?.game?.cefrLevel ||
        inferCefrLevelFromLessonId(lesson.id) ||
        resolvedLevel ||
        "Pre-A1";
      const unit = lesson.tutorialPracticeLevel
        ? {
            id: "unit-tutorial-pre-a1",
            title: { en: "Getting Started" },
            cefrLevel: lesson.tutorialPracticeLevel,
            lessons: [lesson],
          }
        : (await loadLearningPath(resolvedTargetLang, inferredLevel)).find(
            (entry) =>
              entry?.lessons?.some((candidate) => candidate?.id === lesson.id),
          ) || null;
      const reviewContext = buildGameReviewContext({
        lesson,
        unit,
        fallbackLevel: inferredLevel,
        targetLang: resolvedTargetLang,
      });

      return reviewContext
        ? { ...lesson, gameReviewContext: reviewContext }
        : lesson;
    },
    [resolvedLevel, resolvedTargetLang],
  );

  // Handle starting a lesson from the skill tree
  const handleStartLesson = async (
    lesson,
    preGeneratedScenario = null,
    preparationSession = null,
    requestedMode = "",
  ) => {
    if (!lesson) return false;
    // Ephemeral repair lessons aren't part of the learning path: no game-review
    // enrichment (their id isn't in any unit) and no lesson-progress writes.
    const enrichedLesson =
      lesson.isRepair || lesson.isGoal
        ? lesson
        : await enrichLessonForGameReview(lesson);
    if (requestedMode && !enrichedLesson.modes?.includes(requestedMode))
      return false;

    // Store pre-generated scenario for game lessons. Start the multi-module
    // tutorial's game preparation before awaiting the client chunk,
    // so both pieces warm concurrently while the learner is still entering
    // the tutorial and completing its earlier activities.
    const tutorialPreparationToken =
      tutorialGamePreparationTokenRef.current + 1;
    tutorialGamePreparationTokenRef.current = tutorialPreparationToken;
    setPreGeneratedGameScenario(preGeneratedScenario || null);
    setTutorialGameScenario(null);
    setTutorialGamePreparationFailed(false);
    setTutorialGameRevealReady(false);
    if (enrichedLesson.isTutorial && enrichedLesson.modes?.includes("game")) {
      void prepareTutorialGameScenario({
        lesson: enrichedLesson,
        targetLang: resolvedTargetLang,
        supportLang: resolvedSupportLang,
      })
        .then((scenario) => {
          if (
            tutorialPreparationToken ===
              tutorialGamePreparationTokenRef.current &&
            scenario
          ) {
            setTutorialGameScenario(scenario);
          }
        })
        .catch((error) => {
          if (
            tutorialPreparationToken !== tutorialGamePreparationTokenRef.current
          ) {
            return;
          }
          console.error("Failed to pre-generate tutorial game:", error);
          setTutorialGamePreparationFailed(true);
        });
    }

    // Standalone games resolve the client before their immediate view flip.
    // The multi-module tutorial warms it without blocking the first tutorial
    // activity because its game step comes last.
    if (enrichedLesson.isGame || enrichedLesson.modes?.includes("game")) {
      const componentPromise = loadRPGGameComponent();
      if (enrichedLesson.isTutorial && !enrichedLesson.isGame) {
        void componentPromise
          .then((component) => setGameRouterComponent(() => component))
          .catch((error) => {
            console.error("Failed to warm tutorial game client:", error);
          });
      } else {
        try {
          const component = await componentPromise;
          setGameRouterComponent(() => component);
        } catch (error) {
          // Non-fatal: the game view offers Retry/Back via gameLoadError.
          console.error("Failed to preload game client:", error);
          setGameLoadError(error);
        }
      }
    }

    try {
      // Mark lesson as in progress in Firestore
      const npub = resolveNpub();
      const lessonLang = resolvedTargetLang;
      const langKey = (lessonLang || "es").toLowerCase();
      let freshProgressSource = user?.progress || {};

      if (npub && !enrichedLesson.isRepair && !enrichedLesson.isGoal) {
        // Pass current user progress so startLesson can preserve COMPLETED/IN_PROGRESS status
        const startedLessonProgress = await startLesson(
          npub,
          enrichedLesson.id,
          resolvedTargetLang,
          user?.progress,
          getLessonLevelFromId(enrichedLesson.id) ||
            enrichedLesson?.content?.game?.cefrLevel ||
            resolvedLevel,
        );

        // Paint the lesson state immediately. The scoped listener reconciles
        // this optimistic patch without forcing a full profile hydration.
        const latestUser = useUserStore.getState()?.user || {};
        const latestProgress = latestUser.progress || {};
        const languageLessons = latestProgress.languageLessons || {};
        const lessonsForLanguage = languageLessons[langKey] || {};
        const existingLesson = lessonsForLanguage[enrichedLesson.id] || {};
        const optimisticLesson = {
          ...existingLesson,
          ...(startedLessonProgress || {}),
          targetLang: langKey,
          lessonId: enrichedLesson.id,
          cefrLevel:
            getLessonLevelFromId(enrichedLesson.id) ||
            enrichedLesson?.content?.game?.cefrLevel ||
            resolvedLevel,
          status: startedLessonProgress?.status || "in_progress",
          ...(typeof (
            startedLessonProgress?.earnedXp ?? existingLesson.earnedXp
          ) === "number"
            ? {
                earnedXp: Math.max(
                  0,
                  startedLessonProgress?.earnedXp ?? existingLesson.earnedXp,
                ),
              }
            : {}),
        };
        freshProgressSource = {
          ...latestProgress,
          languageLessons: {
            ...languageLessons,
            [langKey]: {
              ...lessonsForLanguage,
              [enrichedLesson.id]: optimisticLesson,
            },
          },
        };
        patchUser?.({ progress: freshProgressSource });
      }

      const preparation = preparationContext({
        lesson: enrichedLesson,
        account: activeNpub,
        targetLang: resolvedTargetLang,
        supportLang: resolvedSupportLang,
      });
      const adoptedSession = preparationSession?.matches(preparation)
        ? preparationSession
        : null;
      if (lessonPreparationRef.current !== adoptedSession)
        lessonPreparationRef.current?.dispose();
      lessonPreparationRef.current = adoptedSession;
      skillTreePreparationEnabledRef.current = Boolean(adoptedSession);
      if (adoptedSession) adoptedSession.started = true;
      setPreparedLessonTicket(adoptedSession?.current || null);

      if (enrichedLesson.isRepair) {
        useRepairLessonStore
          .getState()
          .start({ npub: activeNpub, lessonId: enrichedLesson.id });
      }

      // Set active lesson and persist it
      setActiveLesson(enrichedLesson);
      setLessonModuleNonce((nonce) => nonce + 1);
      if (typeof window !== "undefined") {
        localStorage.setItem("activeLesson", JSON.stringify(enrichedLesson));
      }

      activeLessonLanguageRef.current = lessonLang;
      const savedLessonData =
        freshProgressSource?.languageLessons?.[langKey]?.[enrichedLesson.id];
      lessonCompletionTriggeredRef.current = false; // Reset completion flag
      lessonCompletionReceiptRef.current = "";
      console.log("[Lesson Start] Loaded lesson-owned progress:", {
        lessonId: enrichedLesson.id,
        lessonTitle: enrichedLesson.title.en,
        lessonLang,
        earnedXp: getLessonEarnedXp(savedLessonData),
        xpRequired: enrichedLesson.xpReward,
      });

      // Select the module before opening the lesson view.
      const firstMode = requestedMode || enrichedLesson.modes?.[0];
      console.log(
        "[Lesson Start] Lesson modes:",
        enrichedLesson.modes,
        "First mode:",
        firstMode,
      );
      if (firstMode) {
        setCurrentTab(firstMode);
        if (typeof window !== "undefined") {
          localStorage.setItem("currentTab", firstMode);
        }
      }

      // Switch to lesson view mode
      setViewMode("lesson");
      if (typeof window !== "undefined") {
        localStorage.setItem("viewMode", "lesson");
        window.scrollTo({ top: 0 });
      }

      // Check if this is a tutorial lesson
      if (lesson.isTutorial) {
        setIsTutorialMode(true);
        setTutorialCompletedModules([]);
        // Show popovers only once per session
        if (!tutorialPopoverShownRef.current) {
          tutorialPopoverShownRef.current = true;
          setShowTutorialPopovers(true);
        }
      } else {
        setIsTutorialMode(false);
      }

      return true;
    } catch (e) {
      if (
        tutorialPreparationToken === tutorialGamePreparationTokenRef.current
      ) {
        tutorialGamePreparationTokenRef.current += 1;
      }
      console.error("Failed to start lesson:", e);
      toast({
        title: "Error",
        description: uiCopy(appLanguage, {
          en: "Failed to start lesson",
          es: "No se pudo iniciar la lección",
          it: "Impossibile avviare la lezione",
          fr: "Impossible de démarrer la leçon",
          ja: "レッスンを開始できませんでした",
          zh: "无法开始课程",
          pt: "Não foi possível iniciar a lição",
          de: "Lektion konnte nicht gestartet werden",
          hi: "पाठ शुरू नहीं हो सका",
          ar: "ماقدرناش نبدأ الدرس",
        }),
        status: "error",
        duration: 3000,
      });
      return false;
    }
  };
  // Latest-instance ref so stable callbacks (e.g. the plate's repair routing)
  // can launch a lesson without depending on this per-render function.
  const handleStartLessonRef = useRef(handleStartLesson);
  handleStartLessonRef.current = handleStartLesson;

  const persistGrammarReview = useCallback(async (result) => {
    const npub = resolveNpub();
    const { card, rating } = result;
    const lang = card.language;
    if (!npub || lang !== resolvedTargetLang || !hasGrammarDeck(lang)) throw new Error("Invalid grammar session");
    const now = new Date();
    const ref = doc(database, "users", npub, "languageGrammarCards", lang + "_" + card.id);
    const summaryRef = doc(database, "users", npub, COURSE_PROGRESS_COLLECTION, lang);
    const celebration = "grammar-" + lang;
    // Like Vocabulary, only the level on screen is celebrated. Daily reviews
    // also bring back older levels, which must not move the learner backwards.
    const isShownLevel = card.level === shownGrammarLevelRef.current;
    let collectedBefore = 0;
    let finishedLevel = null;
    const alongside = {
      async read(tx) {
        const [prior, summary] = await Promise.all([tx.get(ref), tx.get(summaryRef)]);
        finishedLevel = null;
        collectedBefore = getCourseLevelStats(summary.data(), "grammar", card.level).completed || 0;
        return prior.data() || {};
      },
      // Ahead of the daily count, so the windows that follow wait their turn.
      onSaved() {
        if (finishedLevel && resolveNpub() === npub && !wasCelebrationShown(card.level, celebration)) {
          setFinishedGrammarLevel(finishedLevel);
        }
      },
      write(tx, prior) {
        const credit = grammarCredit(prior, result);
        // Use the displayed interval unless another review changed this card.
        const preview = result.reviewPatch;
        const review = preview && preview.lastReviewOutcome === rating &&
          preview.reviewCount === (Number(prior.reviewCount) || 0) + 1 &&
          !(Date.parse(prior.lastImplicitSignalAt) > Date.parse(preview.lastReviewedAt))
          ? preview
          : buildFlashcardReviewUpdate(prior, rating, now, { skipFuzz: true });
        tx.set(ref, {
          targetLang: lang, cardId: card.id, patternId: card.patternId, cefrLevel: card.level, lastAttemptId: result.attemptId,
          ...review, ...credit,
        }, { merge: true });
        if (credit.collected && !prior.collected) {
          if (isShownLevel && collectedBefore + 1 >= GRAMMAR_COUNTS[lang][card.level]) {
            finishedLevel = {
              level: card.level, nextLevel: COURSE_LEVELS[COURSE_LEVELS.indexOf(card.level) + 1] || null,
              mode: "grammar", lang, celebration,
            };
          }
          tx.set(summaryRef, {
            schemaVersion: COURSE_PROGRESS_SCHEMA_VERSION,
            targetLang: lang, updatedAt: now.toISOString(),
            grammar: { levels: { [toCourseLevelKey(card.level)]: {
              completed: increment(1), total: GRAMMAR_COUNTS[lang][card.level],
            } } },
          }, { merge: true });
        }
      },
    };
    const xp = rating === "again" ? 0 : grammarXp(result);
    if (xp) {
      await awardXp(npub, xp, lang, {
        source: "grammar", alongside, idempotencyKey: "grammar-" + result.attemptId,
      });
    } else {
      // Zero-XP reviews still count. Save the daily counter and the review
      // together just as awardXp does for a correct answer.
      const userRef = doc(database, "users", npub);
      const day = getLocalDayKey(now);
      const days = await runTransaction(database, async tx => {
        const [prior, account] = await Promise.all([alongside.read(tx), tx.get(userRef)]);
        const activity = account.data()?.progress?.grammarDailyActivity?.[lang] || {};
        if (prior.lastAttemptId === result.attemptId) return activity;
        const next = { ...pruneDayEntries(activity, day), [day]: (Number(activity[day]) || 0) + 1 };
        alongside.write(tx, prior);
        tx.update(userRef, { [`progress.grammarDailyActivity.${lang}`]: next, updatedAt: now.toISOString() });
        return next;
      });
      if (resolveNpub() !== npub) return;
      alongside.onSaved();
      const progress = useUserStore.getState().user?.progress || {};
      patchUser({ progress: {
        ...progress, grammarDailyActivity: { ...progress.grammarDailyActivity, [lang]: days },
      } });
    }
  }, [resolveNpub, resolvedTargetLang, patchUser, wasCelebrationShown]);

  const persistFlashcardReview = useCallback(
    async (card) => {
      const npub = resolveNpub();
      if (!npub || !card) return;
      if (card.isGoal || card.isRepair) return; // Ephemeral practice never writes normal SRS or Review progress.

      try {
        const xpAmount = card.xpReward || 5;
        const reviewPatch =
          card.reviewPatch ||
          buildFlashcardReviewUpdate(
            card.reviewProgress || {},
            card.reviewOutcome || "good",
          );
        const updatedAt = reviewPatch.updatedAt || new Date().toISOString();
        const flashcardActivityKey =
          getLocalDayKey(reviewPatch.lastReviewedAt || updatedAt) ||
          getLocalDayKey(updatedAt);
        const activityLanguageKey = String(
          resolvedTargetLang || "es",
        ).toLowerCase();

        await awardPiyaliFlashcardProgress({
          npub,
          language: activityLanguageKey,
          cards: [{ ...card, ...reviewPatch }],
        });

        await awardXp(npub, xpAmount, resolvedTargetLang);

        const userRef = doc(database, "users", npub);
        const flashcardProgressRef = doc(
          database,
          "users",
          npub,
          "languageFlashcards",
          `${resolvedTargetLang}_${card.id}`,
        );
        const flashcardLevel = getFlashcardLevelFromProgress(
          {
            cardId: card.id,
            cefrLevel: card.cefrLevel,
            card: card.card,
          },
          card.id,
        );
        const isCanonicalLevelCard =
          flashcardLevel &&
          String(card.id || "")
            .toLowerCase()
            .startsWith(`${flashcardLevel.toLowerCase()}-`);
        const summaryRef = doc(
          database,
          "users",
          npub,
          COURSE_PROGRESS_COLLECTION,
          activityLanguageKey,
        );

        await Promise.all([
          runTransaction(database, async (transaction) => {
            const existingSnapshot =
              await transaction.get(flashcardProgressRef);
            const wasCompleted =
              existingSnapshot.exists() &&
              existingSnapshot.data()?.completed === true;

            transaction.set(
              userRef,
              {
                updatedAt,
                progress: {
                  lastActiveAt: updatedAt,
                },
              },
              { merge: true },
            );
            transaction.set(
              flashcardProgressRef,
              {
                targetLang: activityLanguageKey,
                cardId: card.id,
                ...(flashcardLevel ? { cefrLevel: flashcardLevel } : {}),
                // Generated cards (repair or memory-seeded SRS cards) aren't in
                // the predefined library, so their definition rides alongside
                // progress (FlashcardSkillTree merges these into the queues).
                ...((card.isRepair || card.isMemoryCard) &&
                card.concept &&
                typeof card.concept === "object"
                  ? {
                      card: {
                        id: card.id,
                        concept: card.concept,
                        cefrLevel: card.cefrLevel || "A1",
                        category:
                          card.category ||
                          (card.isMemoryCard ? "memory" : "repair"),
                        type: card.type || "phrase",
                        ...(card.isRepair ? { isRepair: true } : {}),
                        ...(card.isMemoryCard ? { isMemoryCard: true } : {}),
                      },
                    }
                  : {}),
                ...reviewPatch,
                updatedAt,
              },
              { merge: true },
            );

            if (
              isCanonicalLevelCard &&
              reviewPatch.completed === true &&
              !wasCompleted
            ) {
              transaction.set(
                summaryRef,
                {
                  schemaVersion: COURSE_PROGRESS_SCHEMA_VERSION,
                  targetLang: activityLanguageKey,
                  flashcards: {
                    levels: {
                      [toCourseLevelKey(flashcardLevel)]: {
                        completed: increment(1),
                        total: FLASHCARD_LEVEL_COUNTS[flashcardLevel] || 0,
                      },
                    },
                  },
                  updatedAt,
                },
                { merge: true },
              );
            }
          }),
          ...(flashcardActivityKey
            ? [
                recordPlateActivity(
                  npub,
                  "review",
                  activityLanguageKey,
                  new Date(updatedAt),
                ),
              ]
            : []),
        ]);

        const latestUser = useUserStore.getState()?.user || {};
        const latestProgress = latestUser.progress || {};
        const languageFlashcards = latestProgress.languageFlashcards || {};
        const flashcardsForLanguage =
          languageFlashcards[activityLanguageKey] || {};
        const priorFlashcard = flashcardsForLanguage[card.id] || {};
        patchUser?.({
          progress: {
            ...latestProgress,
            languageFlashcards: {
              ...languageFlashcards,
              [activityLanguageKey]: {
                ...flashcardsForLanguage,
                [card.id]: {
                  ...priorFlashcard,
                  targetLang: activityLanguageKey,
                  cardId: card.id,
                  ...(flashcardLevel ? { cefrLevel: flashcardLevel } : {}),
                  ...reviewPatch,
                  updatedAt,
                },
              },
            },
            courseProgress: latestProgress.courseProgress,
          },
        });

        console.log(
          "[FlashcardReview] Awarded",
          xpAmount,
          "XP for flashcard review:",
          card.id,
        );
      } catch (error) {
        console.error("Failed to save flashcard review:", error);
        toast({
          title: "Error",
          description: uiCopy(appLanguage, {
            en: "Failed to save progress",
            es: "No se pudo guardar el progreso",
            it: "Impossibile salvare i progressi",
            fr: "Impossible d'enregistrer la progression",
            ja: "進捗を保存できませんでした",
            zh: "无法保存进度",
            pt: "Não foi possível salvar o progresso",
            de: "Fortschritt konnte nicht gespeichert werden",
            hi: "प्रगति सहेजी नहीं जा सकी",
            ar: "ماقدرناش نحفظ تقدّمك",
          }),
          status: "error",
          duration: 3000,
        });
      }
    },
    [appLanguage, patchUser, resolvedTargetLang, resolveNpub, toast],
  );

  // Handle flashcard completion and award XP
  const handleCompleteFlashcard = async (card) => {
    await persistFlashcardReview(card);
  };

  // Handle review flashcard completion - keeps the card learned and reschedules it
  const handleRandomPracticeFlashcard = async (card) => {
    await persistFlashcardReview(card);
  };

  const openPendingLessonCompletion = useCallback(() => {
    setTimeout(() => {
      // The last answer can reach the daily goal by itself. Closing that
      // celebration opens this one, so leave it waiting until then.
      if (plateCelebrationBlockersRef.current.celebrateOpen) return;
      if (pendingLessonCompletionRef.current) {
        setShowCompletionModal(true);
        pendingLessonCompletionRef.current = null;
      }
    }, 150);
  }, []);

  // Handle returning to skill tree
  const handleReturnToSkillTree = useCallback(() => {
    if (quizResultOpenRef.current) {
      quizResultOpenRef.current = false;
      setScrollToLatestTrigger((prev) => prev + 1);
      openPendingLessonCompletion();
    }
    tutorialGamePreparationTokenRef.current += 1;
    setViewMode("skillTree");
    setActiveLesson(null);
    setPreGeneratedGameScenario(null);
    setTutorialGameScenario(null);
    setTutorialGamePreparationFailed(false);
    setTutorialGameRevealReady(false);
    lessonCompletionTriggeredRef.current = false;
    lessonCompletionReceiptRef.current = "";
    activeLessonLanguageRef.current = resolvedTargetLang;
    // Reset tutorial state
    setIsTutorialMode(false);
    setTutorialCompletedModules([]);
    setShowTutorialPopovers(false);
    // Belt-and-suspenders: clear the lesson-detail modal payload from the
    // store. If it's still flagged open (e.g. user got into a lesson via a
    // path that didn't go through closeLessonDetail), the SkillTree re-mount
    // would otherwise pop the modal back up.
    useModalStore.getState().closeLessonDetail();
    if (typeof window !== "undefined") {
      localStorage.setItem("viewMode", "skillTree");
      localStorage.removeItem("activeLesson");
    }
  }, [openPendingLessonCompletion, resolvedTargetLang]);

  const handleGoalLessonComplete = useCallback(() => {
    // Stay on the answered question while the plate conductor opens the
    // task-complete modal. Its Continue button owns the transition to the
    // next course (Tutor in the usual goal -> speak sequence) and clears the
    // ephemeral goal focus as part of that navigation.
    lessonCompletionSequenceActiveRef.current = false;
  }, []);

  const triggerLessonCompletion = useCallback(
    async (reason = "manual", completion = null) => {
      // Goal lessons finish through GoalLessonCompletion, which commits the
      // daily task once while the answered question stays mounted.
      if (
        !activeLesson ||
        activeLesson.isGoal ||
        lessonCompletionTriggeredRef.current
      )
        return;

      console.log("[Lesson Completion] Triggered", { reason, activeLesson });
      lessonCompletionTriggeredRef.current = true;
      lessonPreparationRef.current?.finish();
      lessonCompletionSequenceActiveRef.current = true;

      const npub = resolveNpub();
      if (!npub) {
        lessonCompletionTriggeredRef.current = false;
        lessonCompletionSequenceActiveRef.current = false;
        return;
      }

      const lessonLang = activeLessonLanguageRef.current || resolvedTargetLang;
      const earnedXp = Math.max(
        0,
        Number(completion?.xpEarned ?? activeLesson.xpReward) || 0,
      );

      try {
        if (activeLesson.isRepair) {
          // Repair flow: stay put — no lesson-completion modal and NO
          // navigation here. completeRepairLesson flips the plate's repair
          // course, the "task complete" celebration renders over this view,
          // and ITS Continue button moves the learner onward
          // (handlePlateCelebrationContinue → next task / plate home).
          //
          // Release the celebration blockers BEFORE any network waits: there
          // is no lesson-modal chain here, and the course flips via local
          // store patches inside completeRepairLesson — the modal should
          // appear the moment the objective completes, not after the writes
          // and the profile reload settle.
          lessonCompletionSequenceActiveRef.current = false;
          useRepairLessonStore.getState().finish();
          // Repair XP is tagged "repairLesson" so it doesn't also advance the
          // separate Learn task; the plate count comes from
          // completeRepairLesson (uses the live focus, or the data embedded
          // in the lesson if the app reloaded mid-lesson).
          deferDailyGoalCelebrationRef.current = true;
          await Promise.all([
            completeRepairLesson({
              lesson: activeLesson,
              npub,
              targetLang: lessonLang,
              // Reaching this branch means the repair lesson's objective was
              // passed; without explicit evidence the learning model used to
              // record every completed repair as a failure.
              evidence:
                activeLesson?.repairEvidence &&
                typeof activeLesson.repairEvidence === "object"
                  ? activeLesson.repairEvidence
                  : {
                      success: true,
                      support: "prompted",
                      observation: `Passed the repair lesson "${
                        typeof activeLesson?.title === "string"
                          ? activeLesson.title
                          : activeLesson?.title?.en ||
                            activeLesson?.id ||
                            "repair"
                      }".`.slice(0, 600),
                    },
            }),
            awardXp(npub, activeLesson.xpReward, lessonLang, "repairLesson"),
          ]);
          const freshRepair = await loadUserObjectFromDB(database, npub);
          if (freshRepair) setUser?.(freshRepair);
          return;
        }

        const completedLessonLevel =
          getLessonLevelFromId(activeLesson.id) ||
          activeLesson?.content?.game?.cefrLevel ||
          resolvedLevel;
        const languageKey = String(lessonLang || "es").toLowerCase();

        // Bigger wins this lesson brings, worked out before saving it: the
        // chapter it finishes and the challenge its quiz completes.
        const learner = useUserStore.getState()?.user;
        const chapterUnits = await loadLearningPath(
          lessonLang,
          completedLessonLevel,
        ).catch(() => []);
        const chapterTitle =
          chapterFinishedBy(
            activeLesson.id,
            chapterUnits,
            learner?.progress?.languageLessons?.[languageKey],
          )?.title || null;
        const challenge = activeLesson.isFinalQuiz
          ? challengeCompletedBy(activeLesson.id, {
              score: scoreForUser(learner, languageKey),
              bestScore: bestScoreForUser(learner, languageKey),
              finishedQuizzes:
                learner?.progress?.courseProgress?.[languageKey]
                  ?.finishedQuizzes,
              placement: learner?.proficiencyPlacements?.[languageKey],
            })
          : null;

        // Decided before saving: the save itself counts today's Learn task.
        const deferToFocusFlow =
          Boolean(plateSessionActiveRef.current) &&
          !(activeLesson.isTutorial && !user?.tutorialBitcoinModalShown) &&
          Boolean(plateSnapshotRef.current?.byKind?.learn) &&
          !plateSnapshotRef.current.byKind.learn.done;

        if (deferToFocusFlow) {
          const localizedLessonTitle =
            typeof activeLesson.title === "string"
              ? activeLesson.title
              : activeLesson.title?.[appLanguage] ||
                activeLesson.title?.en ||
                "";
          lastPlateCourseRewardRef.current = {
            kind: "learn",
            title: localizedLessonTitle,
            xpEarned: earnedXp,
            chapterTitle:
              chapterTitle?.[appLanguage] || chapterTitle?.en || "",
            challenge,
          };
          lessonCompletionSequenceActiveRef.current = false;
        }

        // Saving can reach the daily goal. Hold that celebration until this
        // lesson's own has been closed.
        deferDailyGoalCelebrationRef.current = true;
        lessonCompletionReceiptRef.current ||= `lesson:${activeLesson.id}:${globalThis.crypto.randomUUID()}`;
        const xpAward = await completeLesson(
          npub,
          activeLesson.id,
          earnedXp,
          lessonLang,
          completedLessonLevel,
          {
            receiptKey: lessonCompletionReceiptRef.current,
            onSaved: () => {
              const latestUser = useUserStore.getState()?.user || {};
              const latestProgress = latestUser.progress || {};
              const languageLessons = latestProgress.languageLessons || {};
              const lessonsForLanguage = languageLessons[languageKey] || {};
              const priorLessonProgress =
                lessonsForLanguage[activeLesson.id] || {};

              patchUser?.({
                progress: {
                  ...latestProgress,
                  currentLesson: null,
                  languageLessons: {
                    ...languageLessons,
                    [languageKey]: {
                      ...lessonsForLanguage,
                      [activeLesson.id]: {
                        ...priorLessonProgress,
                        targetLang: languageKey,
                        lessonId: activeLesson.id,
                        cefrLevel: completedLessonLevel,
                        status: "completed",
                        xpEarned: earnedXp,
                        earnedXp,
                      },
                    },
                  },
                  courseProgress: latestProgress.courseProgress,
                },
              });
            },
          },
        );

        if (!activeLesson.isGame && !activeLesson.isTutorial) {
          void warmUpcomingGameReview(
            activeLesson,
            lessonLang,
            resolvedSupportLang,
          );
        }

        // In a Today's Focus guided session, skip the standalone lesson
        // completion modal and the bounce back to the Skill Tree map — the
        // unified FocusTransitionOverlay celebrates this lesson + XP and
        // flows straight into the next task on a single tap.
        if (deferToFocusFlow) {
          return;
        }

        const lessonData = {
          title: activeLesson.title,
          chapterTitle,
          challenge,
          xpEarned: earnedXp,
          lessonId: activeLesson.id,
          targetLang: lessonLang,
          totalXp: Number.isFinite(Number(xpAward?.languageXp))
            ? Math.max(0, Number(xpAward.languageXp))
            : Math.max(
                0,
                getLanguageXp(
                  useUserStore.getState()?.user?.progress || {},
                  lessonLang,
                ),
              ),
        };
        setCompletedLessonData(lessonData);
        pendingLessonCompletionRef.current = lessonData;
        if (activeLesson.isTutorial && !user?.tutorialBitcoinModalShown) {
          pendingTutorialBitcoinModalRef.current = true;
        }

        if (reason === "quiz_passed") {
          // Still on the result: leaving it opens the completion window. Left
          // before the save landed: open it now.
          if (!quizResultOpenRef.current) openPendingLessonCompletion();
          return;
        }

        handleReturnToSkillTree();

        // Scroll to latest unlocked lesson after returning to skill tree
        if (pathMode === "path") {
          setScrollToLatestTrigger((prev) => prev + 1);
        }

        openPendingLessonCompletion();
      } catch (err) {
        console.error("Failed to complete lesson:", err);
        lessonCompletionTriggeredRef.current = false;
        lessonCompletionSequenceActiveRef.current = false;
        // Nothing to celebrate, so stop holding back the daily goal.
        openPendingDailyGoalCelebration();
      }
    },
    [
      activeLesson,
      appLanguage,
      handleReturnToSkillTree,
      openPendingDailyGoalCelebration,
      openPendingLessonCompletion,
      pathMode,
      patchUser,
      resolveNpub,
      resolvedLevel,
      resolvedSupportLang,
      resolvedTargetLang,
      setUser,
      user?.tutorialBitcoinModalShown,
    ],
  );

  // Random mode switcher for lessons (sequential for tutorial mode)
  const switchToRandomLessonMode = useCallback(() => {
    console.log("[switchToRandomLessonMode] Called", {
      viewMode,
      hasActiveLesson: !!activeLesson,
      activeLessonModes: activeLesson?.modes,
      currentTab,
      isTutorialMode,
    });

    if (viewMode !== "lesson" || !activeLesson?.modes?.length) {
      console.log(
        "[switchToRandomLessonMode] Exiting early - conditions not met",
      );
      return;
    }

    // Read the latest store: a click may race the render that replaces the
    // engine with the completion screen. Never enqueue another question then.
    if (
      lessonCompletionTriggeredRef.current ||
      isGoalLessonReady(
        useUserStore.getState().user?.learningIntelligence?.[
          resolvedTargetLang
        ],
        activeLesson,
      )
    )
      return;

    const availableModes = activeLesson.modes;
    const preparedSession = lessonPreparationRef.current;
    const nextContext = preparationContext({
      lesson: activeLesson,
      account: activeNpub,
      targetLang: resolvedTargetLang,
      supportLang: resolvedSupportLang,
    });
    let nextTicket = null;
    if (preparedSession?.matches(nextContext)) {
      nextTicket = preparedSession.advance(
        preparedLessonTicket?.id,
        nextContext,
      );
    } else if (skillTreePreparationEnabledRef.current) {
      // Settings or a manually selected tab can invalidate a queued draft.
      // Resume the one-ahead pipeline with the next actual module.
      preparedSession?.dispose();
      const candidates =
        isTutorialMode && activeLesson.isTutorial
          ? availableModes.slice(
              availableModes.indexOf(currentTab) + 1,
              availableModes.indexOf(currentTab) + 2,
            )
          : availableModes.length > 1
            ? availableModes.filter((mode) => mode !== currentTab)
            : availableModes;
      const nextMode =
        candidates[Math.floor(Math.random() * candidates.length)];
      if (nextMode) {
        const session = prepareSkillTreeLesson(nextContext, nextMode);
        session.started = true;
        lessonPreparationRef.current = session;
        nextTicket = session.current;
      }
    }
    if (nextTicket) {
      if (isTutorialMode && !tutorialCompletedModules.includes(currentTab)) {
        setTutorialCompletedModules((previous) => [...previous, currentTab]);
      }
      setPreparedLessonTicket(nextTicket);
      setLessonModuleNonce((nonce) => nonce + 1);
      setCurrentTab(nextTicket.mode);
      localStorage.setItem("currentTab", nextTicket.mode);
      return;
    }

    // TUTORIAL MODE: Sequential navigation through modules
    if (isTutorialMode && activeLesson.isTutorial) {
      const currentIndex = availableModes.indexOf(currentTab);

      // Mark current module as completed
      if (!tutorialCompletedModules.includes(currentTab)) {
        setTutorialCompletedModules((prev) => [...prev, currentTab]);
      }

      // Check if this is the last module
      if (currentIndex >= availableModes.length - 1) {
        console.log(
          "[Tutorial Mode] All modules completed, triggering lesson completion",
        );
        triggerLessonCompletion("tutorial_sequence");
        return;
      }

      // Move to next module in sequence
      const nextMode = availableModes[currentIndex + 1];
      console.log("[Tutorial Mode] Sequential switch", {
        from: currentTab,
        to: nextMode,
        currentIndex,
        totalModules: availableModes.length,
      });

      setCurrentTab(nextMode);
      if (typeof window !== "undefined") {
        localStorage.setItem("currentTab", nextMode);
      }
      return;
    }

    // NORMAL MODE: Random switching
    if (availableModes.length <= 1) {
      // Single-module lesson (e.g. the repair flashcards lesson): no module to
      // hop to, so remount the current one for a fresh question instead of
      // silently doing nothing (which left "Next question" frozen).
      setLessonModuleNonce((n) => n + 1);
      return;
    }

    // Filter out current mode to ensure we switch to a different one
    const otherModes = availableModes.filter((mode) => mode !== currentTab);
    if (otherModes.length === 0) {
      setLessonModuleNonce((n) => n + 1);
      return;
    }

    // Pick random mode from other modes
    const randomMode =
      otherModes[Math.floor(Math.random() * otherModes.length)];

    console.log("[Random Mode Switch] Switching modes", {
      from: currentTab,
      to: randomMode,
      availableModes,
      otherModes,
    });

    setCurrentTab(randomMode);
    if (typeof window !== "undefined") {
      localStorage.setItem("currentTab", randomMode);
    }
  }, [
    viewMode,
    activeLesson,
    currentTab,
    isTutorialMode,
    tutorialCompletedModules,
    triggerLessonCompletion,
    resolvedTargetLang,
    resolvedSupportLang,
    activeNpub,
    preparedLessonTicket,
  ]);

  // Handle closing the completion modal and returning to skill tree
  const handleCloseCompletionModal = useCallback(() => {
    setShowCompletionModal(false);
    setCompletedLessonData(null);
    lessonCompletionSequenceActiveRef.current = false;

    const openedDailyGoalCelebration = openPendingDailyGoalCelebration();

    if (pendingTutorialBitcoinModalRef.current) {
      // Queue the Bitcoin modal and let the effect below wait until the
      // previous Chakra modal overlay is fully gone before opening it.
      setPendingTutorialBitcoinModal(true);
      pendingTutorialBitcoinModalRef.current = false;
    }

    if (openedDailyGoalCelebration) return;

    // Return to skill tree
    handleReturnToSkillTree();
  }, [handleReturnToSkillTree, openPendingDailyGoalCelebration]);

  const handleCloseTutorialBitcoinModal = useCallback(() => {
    flushSync(() => {
      setShowTutorialBitcoinModal(false);
      setPendingTutorialBitcoinModal(false);
    });
    pendingTutorialBitcoinModalRef.current = false;
    void markTutorialBitcoinModalShown();
  }, [markTutorialBitcoinModalShown]);

  const handleTutorFirstLessonComplete = useCallback(() => {
    if (!user?.tutorialBitcoinModalShown) {
      setPendingTutorialBitcoinModal(true);
    }
  }, [user?.tutorialBitcoinModalShown]);

  const handleTutorDailyGoalCelebration = useCallback(
    (detail = {}) => {
      pendingDailyGoalCelebrationRef.current = null;
      deferDailyGoalCelebrationRef.current = false;
      const openCelebration = () => openDailyGoalCelebration(detail);

      if (typeof window === "undefined" || typeof document === "undefined") {
        openCelebration();
        return true;
      }

      let cancelled = false;
      let opened = false;
      const startedAt = Date.now();
      const tryOpen = () => {
        if (cancelled || opened) return;
        if (!hasVisibleChakraModalSurface() || Date.now() - startedAt > 900) {
          opened = true;
          openCelebration();
          return;
        }
        window.setTimeout(tryOpen, 60);
      };

      window.requestAnimationFrame(() => {
        window.setTimeout(tryOpen, 0);
      });
      return true;
    },
    [openDailyGoalCelebration],
  );

  // Handle closing the proficiency completion modal and navigating to next level
  const handleCloseProficiencyCompletionModal = useCallback(() => {
    const data = completedProficiencyData;

    // Mark this celebration as shown so it won't appear again on refresh
    if (data?.level && data?.mode) {
      markCelebrationShown(data.level, data.celebration || data.mode);
    }

    setShowProficiencyCompletionModal(false);
    setCompletedProficiencyData(null);

    // Navigate to next level if available
    if (data?.nextLevel) {
      if (data.mode === "lesson") {
        setActiveLessonLevel(data.nextLevel);
      } else if (data.mode === "flashcard") {
        setActiveFlashcardLevel(data.nextLevel);
      } else if (data.mode === "grammar") {
        saveGrammarLevelRef.current?.(data.nextLevel, data.lang);
      }
    }
  }, [completedProficiencyData, markCelebrationShown]);

  // Handle closing the daily goal celebration modal
  const handleCloseDailyGoalModal = () => {
    setCelebrateOpen(false);
    setDailyGoalCelebrationPet(null);
    dailyGoalModalJustOpenedRef.current = false;
    deferDailyGoalCelebrationRef.current = false;
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("daily-goal:celebration-closed"));
    }

    // Show pending lesson completion modal if it exists
    if (pendingLessonCompletionRef.current) {
      setShowCompletionModal(true);
      pendingLessonCompletionRef.current = null;
    }

    // The save-your-key window waited for this one, so that it comes last.
    const openWaitingSaveKey = openSaveKeyAfterGoalRef.current;
    openSaveKeyAfterGoalRef.current = null;
    openWaitingSaveKey?.();
  };

  useEffect(() => {
    if (!pendingTutorialBitcoinModal) return;
    if (
      celebrateOpen ||
      showCompletionModal ||
      showProficiencyCompletionModal
    ) {
      return;
    }
    if (typeof window === "undefined" || typeof document === "undefined") {
      setShowTutorialBitcoinModal(true);
      setPendingTutorialBitcoinModal(false);
      return;
    }

    let cancelled = false;
    let timeoutId = null;
    let rafId = null;
    const tryOpen = () => {
      if (cancelled) return;

      if (!hasVisibleChakraModalSurface()) {
        setShowTutorialBitcoinModal(true);
        setPendingTutorialBitcoinModal(false);
        return;
      }

      timeoutId = window.setTimeout(tryOpen, 60);
    };

    rafId = window.requestAnimationFrame(() => {
      timeoutId = window.setTimeout(tryOpen, 0);
    });

    return () => {
      cancelled = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [
    celebrateOpen,
    pendingTutorialBitcoinModal,
    showCompletionModal,
    showProficiencyCompletionModal,
  ]);

  // When the user switches practice languages, return them to the skill tree
  useEffect(() => {
    if (lastTargetLangRef.current !== resolvedTargetLang) {
      handleReturnToSkillTree();
      activeLessonLanguageRef.current = resolvedTargetLang;
    }
    lastTargetLangRef.current = resolvedTargetLang;
  }, [resolvedTargetLang, handleReturnToSkillTree]);

  // Ensure current tab is valid for the active lesson
  useEffect(() => {
    if (viewMode === "lesson" && activeLesson?.modes?.length > 0) {
      console.log(
        "[Tab Validation] Current tab:",
        currentTab,
        "Lesson modes:",
        activeLesson.modes,
      );
      // If current tab is not in lesson modes, switch to first available mode
      if (!activeLesson.modes.includes(currentTab)) {
        const firstMode = activeLesson.modes[0];
        console.log(
          "[Tab Validation] Current tab not in lesson modes, switching to:",
          firstMode,
        );
        setCurrentTab(firstMode);
        if (typeof window !== "undefined") {
          localStorage.setItem("currentTab", firstMode);
        }
      }
    }
  }, [viewMode, activeLesson, currentTab]);

  const runCefrAnalysis = useCallback(
    async ({ dailyGoalXp: goal = 0, dailyXp: earned = 0 } = {}) => {
      if (!activeNpub) {
        const title =
          t.app_cefr_need_account_title ||
          uiCopy(appLanguage, {
            en: "Account required",
            es: "Cuenta requerida",
            it: "Account richiesto",
            fr: "Compte requis",
            ja: "アカウントが必要です",
          });
        const description =
          t.app_cefr_need_account ||
          uiCopy(appLanguage, {
            en: "Connect your account to analyze your level.",
            es: "Conéctate para analizar tu nivel con la IA.",
            it: "Collega il tuo account per analizzare il tuo livello con l'IA.",
            fr: "Connecte ton compte pour analyser ton niveau avec l'IA.",
            ja: "AIでレベルを分析するにはアカウントを接続してください。",
          });
        toast({ title, description, status: "info", duration: 2200 });
        return;
      }

      setCefrLoading(true);
      setCefrError("");

      try {
        const progress = user?.progress || {};
        const xp = Number(user?.xp || 0);
        const snapshot = {
          xp,
          xpLevel: Math.floor(xp / 100) + 1,
          streak: Number(user?.streak || 0),
          selectedDifficulty: progress.level || "beginner",
          targetLang: progress.targetLang || "es",
          supportLang: progress.supportLang || "en",
          showTranslations: progress.showTranslations !== false,
          dailyGoalXp: goal,
          dailyXp: earned,
          practicePronunciation: !!(
            progress.practicePronunciation ?? user?.practicePronunciation
          ),
          helpRequest: progress.helpRequest || user?.helpRequest || "",
          challenge: progress.challenge || null,
          updatedAt: user?.updatedAt || null,
        };

        const localeName = getLanguagePromptName(appLanguage) || "English";
        const prompt = [
          "You are an expert language placement coach.",
          "Assign a CEFR level (A1, A2, B1, B2, C1, or C2) based on the learner metrics below.",
          "Use XP as a rough progress indicator (0-200≈A1, 200-500≈A2, 500-1000≈B1, 1000-1600≈B2, 1600-2200≈C1, >2200≈C2) and adjust using streaks, goals, and translation reliance.",
          'Respond ONLY with compact JSON: {"level":"B1","explanation":"..."}.',
          `Explanation must be <= 60 words, written in ${localeName}, and cite the strongest factors.`,
          "Learner data:",
          JSON.stringify(snapshot, null, 2),
        ].join("\n");

        let text = "";
        if (simplemodel) {
          try {
            const resp = await simplemodel.generateContent({
              contents: [{ role: "user", parts: [{ text: prompt }] }],
            });
            text =
              (typeof resp?.response?.text === "function"
                ? resp.response.text()
                : resp?.response?.text) || "";
          } catch (err) {
            console.warn("CEFR simplemodel failed", err);
          }
        }

        if (!text) {
          text = await callResponses({
            model: DEFAULT_RESPONSES_MODEL,
            input: prompt,
          });
        }

        const parsed = parseCefrResponse(text);
        if (!parsed) throw new Error("parse");

        const explanation =
          parsed.explanation.length > 420
            ? `${parsed.explanation.slice(0, 417).trimEnd()}…`
            : parsed.explanation;

        const result = {
          level: parsed.level,
          explanation,
          updatedAt: Date.now(),
        };

        setCefrResult(result);

        const successTitle =
          t.app_cefr_success_title ||
          uiCopy(appLanguage, {
            en: "Analysis complete",
            es: "Análisis completado",
            it: "Analisi completata",
            fr: "Analyse terminée",
            ja: "分析が完了しました",
          });
        const successDescTemplate =
          t.app_cefr_success_desc ||
          uiCopy(appLanguage, {
            en: "Assigned level: {level}.",
            es: "Nivel asignado: {level}.",
            it: "Livello assegnato: {level}.",
            fr: "Niveau attribué : {level}.",
            ja: "判定レベル: {level}",
          });

        toast({
          title: successTitle,
          description: successDescTemplate.replace("{level}", result.level),
          status: "success",
          duration: 2600,
        });
      } catch (err) {
        console.error("CEFR analysis failed:", err);
        const errorTitle =
          t.app_cefr_error_title ||
          uiCopy(appLanguage, {
            en: "Analysis failed",
            es: "No se pudo analizar",
            it: "Analisi non riuscita",
            fr: "Analyse impossible",
            ja: "分析できませんでした",
          });
        const errorDesc =
          t.app_cefr_error ||
          uiCopy(appLanguage, {
            en: "Please try again later.",
            es: "Vuelve a intentarlo más tarde.",
            it: "Riprova più tardi.",
            fr: "Réessaie plus tard.",
            ja: "あとでもう一度試してください。",
          });
        setCefrError(errorDesc);
        toast({
          title: errorTitle,
          description: errorDesc,
          status: "error",
          duration: 2800,
        });
      } finally {
        setCefrLoading(false);
      }
    },
    [activeNpub, appLanguage, t, toast, user],
  );

  /* -----------------------------------
     RANDOMIZE tab mechanics (no routing)
  ----------------------------------- */
  const RANDOM_POOL = useMemo(
    () => ["realtime", "stories", "grammar", "vocabulary", "history"],
    [],
  );
  const [randomPick, setRandomPick] = useState(null);
  const prevXpRef = useRef(null);
  const lastLocalXpEventRef = useRef(0);

  const handleIdentitySelection = useCallback(
    (npub) => {
      if (!npub || !activeNpub || user?.identity === npub) return;

      patchUser?.({ identity: npub });
      countBitcoinRecipient(npub);

      updateDoc(doc(database, "users", activeNpub), {
        identity: npub,
      }).catch((error) => {
        console.error("Failed to persist identity selection", error);
      });
    },
    [activeNpub, patchUser, user?.identity],
  );

  const handleDailyGoalClose = useCallback(() => {
    blurActiveElement();
    setDailyGoalOpen(false);
  }, [blurActiveElement, setDailyGoalOpen]);

  const handleDailyGoalSave = useCallback(
    (goalValue) => {
      const parsedGoal = Math.max(
        1,
        Math.min(1000, Math.round(Number(goalValue) || 0)),
      );
      const now = new Date();

      blurActiveElement();
      setDailyGoalOpen(false);

      const commitDailyGoal = () => {
        // Only change the target for the day. Never reset XP already earned,
        // the day's window, or the celebration/pet state — changing the goal
        // adjusts what's required, it doesn't erase progress.
        patchUser?.({ dailyGoalXp: parsedGoal });

        if (!activeNpub) {
          toast({
            status: "error",
            title: uiCopy(appLanguage, {
              en: "Save failed",
              es: "Error al guardar",
              it: "Salvataggio non riuscito",
              fr: "Échec de l'enregistrement",
              ja: "保存に失敗しました",
              zh: "保存失败",
              pt: "Não foi possível salvar",
              hi: "सहेजा नहीं जा सका",
              ar: "ماقدرناش نحفظ",
            }),
            description: uiCopy(appLanguage, {
              en: "Couldn't find the current user.",
              es: "No se encontró el usuario actual.",
              it: "Impossibile trovare l'utente corrente.",
              fr: "Impossible de trouver l'utilisateur actuel.",
              ja: "現在のユーザーが見つかりませんでした。",
              zh: "找不到当前用户。",
              pt: "Não encontramos o usuário atual.",
              hi: "मौजूदा उपयोगकर्ता नहीं मिला।",
              ar: "مالقيناش المستخدم الحالي.",
            }),
          });
          return;
        }

        void setDoc(
          doc(database, "users", activeNpub),
          {
            dailyGoalXp: parsedGoal,
            updatedAt: now.toISOString(),
          },
          { merge: true },
        ).catch((error) => {
          console.error("Failed to save daily goal:", error);
          toast({
            status: "error",
            title: uiCopy(appLanguage, {
              en: "Save failed",
              es: "Error al guardar",
              it: "Salvataggio non riuscito",
              fr: "Échec de l'enregistrement",
              ja: "保存に失敗しました",
              zh: "保存失败",
              pt: "Não foi possível salvar",
              hi: "सहेजा नहीं जा सका",
              ar: "ماقدرناش نحفظ",
            }),
            description: String(error?.message || error),
          });
        });
      };

      runAfterNextPaint(commitDailyGoal);
    },
    [
      activeNpub,
      appLanguage,
      blurActiveElement,
      patchUser,
      runAfterNextPaint,
      setDailyGoalOpen,
      toast,
    ],
  );

  // Customize the daily-goal companion. Empty string clears the custom name and
  // falls back to the localized default ("Your companion").
  const handleCustomizePet = useCallback(
    (payload, fallbackPetType) => {
      const rawName =
        payload && typeof payload === "object" ? payload.name : payload;
      const rawPetType =
        payload && typeof payload === "object"
          ? payload.petType
          : fallbackPetType;
      const name = String(rawName || "")
        .trim()
        .slice(0, 24);
      const petType = getEffectivePetType(rawPetType, companionLevel);

      // Optimistic local update so the quest panel, goal modal, and
      // celebration all reflect the customization immediately.
      patchUser?.({ dailyGoalPetName: name, dailyGoalPetType: petType });

      if (!activeNpub) return;

      void setDoc(
        doc(database, "users", activeNpub),
        {
          dailyGoalPetName: name,
          dailyGoalPetType: petType,
          updatedAt: new Date().toISOString(),
        },
        { merge: true },
      ).catch((error) => {
        console.error("Failed to save companion customization:", error);
        toast({
          status: "error",
          title: uiCopy(appLanguage, {
            en: "Save failed",
            es: "Error al guardar",
            it: "Salvataggio non riuscito",
            fr: "Échec de l'enregistrement",
            ja: "保存に失敗しました",
            zh: "保存失败",
            pt: "Não foi possível salvar",
            hi: "सहेजा नहीं जा सका",
            ar: "ماقدرناش نحفظ",
          }),
          description: String(error?.message || error),
        });
      });
    },
    [activeNpub, appLanguage, companionLevel, patchUser, toast],
  );

  const handleCloseCompanionUnlockModal = useCallback(() => {
    setCompanionUnlockModal(null);
    setCompanionUnlockQueueTick((tick) => tick + 1);
  }, []);

  const handleEquipCompanionUnlock = useCallback(() => {
    if (companionUnlockModal?.type) {
      handleCustomizePet({
        name: user?.dailyGoalPetName || "",
        petType: companionUnlockModal.type,
      });
    }
    setCompanionUnlockModal(null);
    setCompanionUnlockQueueTick((tick) => tick + 1);
  }, [companionUnlockModal, handleCustomizePet, user?.dailyGoalPetName]);

  useEffect(() => {
    if (companionUnlockModal) {
      playSound(sparkleSound);
    }
  }, [companionUnlockModal, playSound]);

  const handleTimerModalClose = useCallback(() => {
    setTimerModalOpen(false);
    setTimerModalImmediateBody(false);
  }, [setTimerModalOpen]);

  // 1. Paper & pencil modal: mark as shown and persist to Firestore.
  const markPaperPencilShown = useCallback(async () => {
    patchUser?.({ paperPencilModalShown: true });
    const id = resolveNpub();
    if (id) {
      try {
        await setDoc(
          doc(database, "users", id),
          {
            paperPencilModalShown: true,
            updatedAt: new Date().toISOString(),
          },
          { merge: true },
        );
      } catch (e) {
        console.warn("Failed to persist paper pencil shown:", e);
      }
    }
  }, [resolveNpub, patchUser]);

  // 2. Install modal: mark as shown and persist to Firestore.
  const markGettingStartedShown = useCallback(async () => {
    patchUser?.({ gettingStartedModalShown: true });
    const id = resolveNpub();
    if (id) {
      try {
        await setDoc(
          doc(database, "users", id),
          {
            gettingStartedModalShown: true,
            updatedAt: new Date().toISOString(),
          },
          { merge: true },
        );
      } catch (e) {
        console.warn("Failed to persist getting started shown:", e);
      }
    }
  }, [resolveNpub, patchUser]);

  // The save-your-key window: when it became due and when it was shown.
  const updateSaveKeyPrompt = useCallback(
    async (changes) => {
      const current = useUserStore.getState()?.user?.saveKeyPrompt;
      patchUser?.({ saveKeyPrompt: { ...current, ...changes } });
      const id = resolveNpub();
      if (!id) return;
      try {
        await setDoc(
          doc(database, "users", id),
          { saveKeyPrompt: changes, updatedAt: new Date().toISOString() },
          { merge: true },
        );
      } catch (e) {
        console.warn("Failed to persist save key prompt:", e);
      }
    },
    [resolveNpub, patchUser],
  );

  // 3. Proficiency modal: mark as shown and persist to Firestore.
  const markProficiencyModalShown = useCallback(async () => {
    patchUser?.({ proficiencyModalShown: true });
    const id = resolveNpub();
    if (id) {
      try {
        await setDoc(
          doc(database, "users", id),
          {
            proficiencyModalShown: true,
            updatedAt: new Date().toISOString(),
          },
          { merge: true },
        );
      } catch (e) {
        console.warn("Failed to persist proficiency modal shown:", e);
      }
    }
  }, [resolveNpub, patchUser]);

  const openProficiencyPromptIfNeeded = useCallback(() => {
    const latestUser = useUserStore.getState()?.user || user || {};
    if (hasImmersionPlacement(latestUser, resolvedTargetLang)) {
      return;
    }

    setProficiencyModalDismissible(false);
    setProficiencyTestOpen(true);
  }, [resolvedTargetLang, user]);

  const handleCompanionContinue = useCallback(() => {
    const latestUser = useUserStore.getState()?.user || user || {};

    // Order: 1. Paper & Pencil -> 2. Install App -> 3. Proficiency
    if (latestUser.paperPencilModalShown !== true) {
      setPaperPencilOpen(true);
      return;
    }

    if (latestUser.gettingStartedModalShown !== true) {
      setGettingStartedOpen(true);
      return;
    }

    openProficiencyPromptIfNeeded();
  }, [openProficiencyPromptIfNeeded, user]);

  const handlePaperPencilUnderstood = useCallback(() => {
    flushSync(() => {
      setPaperPencilOpen(false);
    });
    void markPaperPencilShown();
    runAfterNextPaint(() => {
      const latestUser = useUserStore.getState()?.user || user || {};
      if (latestUser.gettingStartedModalShown !== true) {
        setGettingStartedOpen(true);
        return;
      }
      openProficiencyPromptIfNeeded();
    });
  }, [
    markPaperPencilShown,
    openProficiencyPromptIfNeeded,
    runAfterNextPaint,
    user,
  ]);

  const handleGettingStartedSkip = useCallback(() => {
    flushSync(() => {
      setGettingStartedOpen(false);
    });
    void markGettingStartedShown();
    runAfterNextPaint(() => {
      openProficiencyPromptIfNeeded();
    });
  }, [
    markGettingStartedShown,
    openProficiencyPromptIfNeeded,
    runAfterNextPaint,
  ]);

  const handleProficiencyTakeTest = useCallback(() => {
    setProficiencyTestOpen(false);
    navigate("/proficiency");
  }, [navigate]);

  const handleProficiencyModalClose = useCallback(() => {
    setProficiencyTestOpen(false);
    void markProficiencyModalShown();
  }, [markProficiencyModalShown]);

  const pickRandomFeature = useCallback(() => {
    const pool = RANDOM_POOL;
    if (!pool.length) return null;
    const choice = pool[Math.floor(Math.random() * pool.length)];
    setRandomPick(choice);
    return choice;
  }, [RANDOM_POOL]);

  // When switching into Random tab, pick a feature
  useEffect(() => {
    if (currentTab === "random") {
      const first = pickRandomFeature();
      if (!first) setRandomPick("realtime");
    }
  }, [currentTab, pickRandomFeature]);

  const maybePostNostrProgress = useCallback(
    async ({ totalXp }) => {
      if (!allowPosts) return;
      const privateKey =
        activeNsec ||
        (typeof window !== "undefined"
          ? localStorage.getItem("local_nsec")
          : "");
      if (!privateKey) return;
      const goalTarget = Number(dailyGoalTarget || 0);
      const earnedToday = Number(dailyXpToday || 0);
      const hasDailyGoal = goalTarget > 0;
      const goalPercent = hasDailyGoal
        ? Math.min(100, Math.round((earnedToday / goalTarget) * 100))
        : null;
      const langCode = String(
        (user?.progress?.targetLang || user?.targetLang || "es").toLowerCase(),
      );
      const labelKey = `language_${langCode}`;
      const langLabel =
        t?.[labelKey] ||
        translations[appLanguage]?.[labelKey] ||
        translations.en?.[labelKey] ||
        TARGET_LANGUAGE_LABELS[langCode] ||
        langCode.toUpperCase();
      const goalCopy = hasDailyGoal
        ? `I'm ${goalPercent}% through today's ${goalTarget} XP goal (${earnedToday}/${goalTarget} XP)`
        : null;
      const content = hasDailyGoal
        ? `${goalCopy} and now have ${totalXp} XP total on https://piyali.app practicing ${langLabel}! ${NOSTR_PROGRESS_HASHTAG}`
        : `I just reached ${totalXp} XP on https://piyali.app practicing ${langLabel}! ${NOSTR_PROGRESS_HASHTAG}`;
      const hashtagTag = NOSTR_PROGRESS_HASHTAG.replace("#", "").toLowerCase();
      const tags = [
        ["t", hashtagTag],
        ["purpose", "nosaboProgress"],
        ["total_xp", String(totalXp)],
      ];
      if (hasDailyGoal) {
        tags.push(["daily_goal_percent", String(goalPercent)]);
        tags.push(["daily_xp", String(earnedToday)]);
        tags.push(["daily_goal_target", String(goalTarget)]);
      }
      try {
        await postNostrContent(
          content,
          undefined,
          activeNpub,
          privateKey,
          tags,
        );
      } catch (error) {
        console.error("Failed to share XP update on Nostr", error);
      }
    },
    [
      allowPosts,
      postNostrContent,
      activeNsec,
      user,
      t,
      appLanguage,
      activeNpub,
      dailyGoalTarget,
      dailyXpToday,
    ],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleLocalXpAward = (event) => {
      const detail = event?.detail || {};
      const eventNpub = typeof detail.npub === "string" ? detail.npub : "";
      if (eventNpub && activeNpub && eventNpub !== activeNpub) return;

      const nextDailyXp = Number(detail.dailyXp);
      const nextDailyGoalXp = Number(detail.dailyGoalXp);
      const todayKey =
        typeof detail.todayKey === "string" ? detail.todayKey : "";
      const dailyPatch = {};
      if (Number.isFinite(nextDailyXp)) dailyPatch.dailyXp = nextDailyXp;
      if (Number.isFinite(nextDailyGoalXp)) {
        dailyPatch.dailyGoalXp = nextDailyGoalXp;
      }
      if (todayKey && Number.isFinite(nextDailyXp)) {
        const latestUser = useUserStore.getState()?.user || {};
        dailyPatch.dailyXpRecent = {
          ...(latestUser.dailyXpRecent || latestUser.dailyXpHistory || {}),
          [todayKey]: nextDailyXp,
        };
      }
      if (Object.keys(dailyPatch).length) patchUser?.(dailyPatch);

      const awardedTargetLang =
        typeof detail.targetLang === "string"
          ? detail.targetLang.trim().toLowerCase()
          : "";
      const activeTargetLang = String(resolvedTargetLang || "")
        .trim()
        .toLowerCase();
      const xpAmount = Math.max(0, Number(detail.amount) || 0);
      const nextLanguageXp = Number(detail.languageXp);
      if (
        xpAmount > 0 &&
        Number.isFinite(nextLanguageXp) &&
        (!awardedTargetLang || awardedTargetLang === activeTargetLang)
      ) {
        const source = String(detail.source || "");
        const previousCompanionLevel = getCompanionLevelFromXp(
          Math.max(0, nextLanguageXp - xpAmount),
        );
        const nextCompanionLevel = getCompanionLevelFromXp(nextLanguageXp);
        queueCompanionUnlocks(
          getNewlyUnlockedPetTypes(previousCompanionLevel, nextCompanionLevel),
          nextCompanionLevel,
          {
            expectsModal:
              source === "lesson" ||
              source === "repairLesson" ||
              source === "speak",
          },
        );
      }

      console.log("hasSpendableBalance", hasSpendableBalance);
      if (!hasSpendableBalance) return;
      const mark = Date.now();
      lastLocalXpEventRef.current = mark;
      const recipientNpub =
        typeof user?.identity === "string" && user.identity.trim()
          ? user.identity.trim()
          : undefined;
      Promise.resolve(sendOneSatToNpub(recipientNpub)).catch((error) => {
        console.error("Failed to send sat on local XP award", error);
        if (lastLocalXpEventRef.current === mark) {
          lastLocalXpEventRef.current = 0;
        }
      });
    };
    window.addEventListener("xp:awarded", handleLocalXpAward);
    return () => window.removeEventListener("xp:awarded", handleLocalXpAward);
  }, [
    activeNpub,
    hasSpendableBalance,
    patchUser,
    queueCompanionUnlocks,
    resolvedTargetLang,
    sendOneSatToNpub,
    user?.identity,
  ]);

  // Keep one listener per account; use current UI state for XP side effects.
  const rootMigrationInFlightRef = useRef("");
  useEffect(() => {
    prevXpRef.current = null;
    rootMigrationInFlightRef.current = "";
  }, [activeNpub]);
  useAccountSnapshot(activeNpub, (snap) => {
    const data = snap.exists() ? snap.data() : {};
    if (
      snap.exists() &&
      rootMigrationInFlightRef.current !== activeNpub &&
      (Number(data?.schemaVersion || 1) < USER_SCHEMA_VERSION ||
        hasLegacyRootData(data))
    ) {
      rootMigrationInFlightRef.current = activeNpub;
      void migrateUserToSchemaV2(database, activeNpub, data).catch((error) => {
        if (rootMigrationInFlightRef.current === activeNpub) {
          rootMigrationInFlightRef.current = "";
        }
        console.warn("Deferred root user cleanup failed:", error);
      });
    }
    const newXp = Number(data?.xp || 0);
    const latestUser = useUserStore.getState()?.user || {};
    const existingProgress = latestUser?.progress || {};
    const rawProgress = data?.progress || { totalXp: newXp };

    // The user document's progress field may contain stale languageLessons/
    // tutorLanguageLessons/languageFlashcards data written by saveGlobalSettings. The subcollection
    // listeners and loadUserObjectFromDB are the only sources of truth for
    // these maps, so strip them from rawProgress before merging.
    const {
      languageLessons: _rawLL,
      tutorLanguageLessons: _rawTLL,
      languageFlashcards: _rawLF,
      courseProgress: _rawCourseProgress,
      ...rawProgressWithoutSubcollections
    } = rawProgress;

    const progressPayload = {
      ...existingProgress,
      ...rawProgressWithoutSubcollections,
      languageLessons: existingProgress?.languageLessons ?? {},
      tutorLanguageLessons: existingProgress?.tutorLanguageLessons ?? {},
      languageFlashcards: existingProgress?.languageFlashcards ?? {},
      courseProgress: existingProgress?.courseProgress ?? {},
    };
    // Keep global user store in sync with Firestore changes.
    // IMPORTANT: root user snapshots do not include subcollection-backed lesson/
    // flashcard progress, so avoid blindly overwriting `progress` before hydration.
    const patch = {
      xp: newXp,
    };
    const hasHydratedProgressState =
      Object.keys(existingProgress?.courseProgress || {}).length > 0 ||
      Object.keys(existingProgress?.languageLessons || {}).length > 0 ||
      Object.keys(existingProgress?.tutorLanguageLessons || {}).length > 0 ||
      Object.keys(existingProgress?.languageFlashcards || {}).length > 0;
    if (hasHydratedProgressState) patch.progress = progressPayload;

    if (typeof data?.streak === "number") patch.streak = data.streak;
    if (typeof data?.dailyXp === "number") patch.dailyXp = data.dailyXp;
    if (typeof data?.dailyGoalXp === "number")
      patch.dailyGoalXp = data.dailyGoalXp;
    if (typeof data?.dailyGoalPetHealth === "number")
      patch.dailyGoalPetHealth = data.dailyGoalPetHealth;
    if (typeof data?.dailyGoalPetName === "string")
      patch.dailyGoalPetName = data.dailyGoalPetName;
    if (typeof data?.dailyGoalPetType === "string")
      patch.dailyGoalPetType = normalizePetType(data.dailyGoalPetType);
    if (typeof data?.dailyGoalPetLastDelta === "number")
      patch.dailyGoalPetLastDelta = data.dailyGoalPetLastDelta;
    if (typeof data?.dailyGoalPetLastOutcome === "string")
      patch.dailyGoalPetLastOutcome = data.dailyGoalPetLastOutcome;
    if (data?.dailyGoalPetLastUpdatedAt)
      patch.dailyGoalPetLastUpdatedAt = data.dailyGoalPetLastUpdatedAt;
    if (typeof data?.dailyGoalPetLastAccountedDay === "string")
      patch.dailyGoalPetLastAccountedDay = data.dailyGoalPetLastAccountedDay;
    if (typeof data?.dailyGoalPetTrackedDay === "string")
      patch.dailyGoalPetTrackedDay = data.dailyGoalPetTrackedDay;
    if (typeof data?.dailyGoalPetStartedFull === "boolean")
      patch.dailyGoalPetStartedFull = data.dailyGoalPetStartedFull;
    if (Array.isArray(data?.dailyGoalPetHealthyDates))
      patch.dailyGoalPetHealthyDates = data.dailyGoalPetHealthyDates;
    if (Array.isArray(data?.dailyGoalPetReachedDates))
      patch.dailyGoalPetReachedDates = data.dailyGoalPetReachedDates;
    if (typeof data?.goalStreakCount === "number")
      patch.goalStreakCount = data.goalStreakCount;
    if (typeof data?.lastGoalDayKey === "string")
      patch.lastGoalDayKey = data.lastGoalDayKey;
    if (data?.dailyXpRecent && typeof data.dailyXpRecent === "object")
      patch.dailyXpRecent = data.dailyXpRecent;
    patch.dailyXpHistory =
      data?.dailyXpHistory && typeof data.dailyXpHistory === "object"
        ? data.dailyXpHistory
        : undefined;
    patch.completedGoalDates = Array.isArray(data?.completedGoalDates)
      ? data.completedGoalDates
      : undefined;
    if (data?.dailyQuestBlueprint !== undefined)
      patch.dailyQuestBlueprint = data.dailyQuestBlueprint;
    if (data?.dailyQuestRepair !== undefined)
      patch.dailyQuestRepair = data.dailyQuestRepair;
    if (data?.dailyQuestExplanations !== undefined)
      patch.dailyQuestExplanations = data.dailyQuestExplanations;
    if (data?.companionMemory !== undefined)
      patch.companionMemory = data.companionMemory;
    if (data?.dailyResetAt !== undefined)
      patch.dailyResetAt = data.dailyResetAt;
    if (typeof data?.schemaVersion === "number")
      patch.schemaVersion = data.schemaVersion;
    if (
      data?.companionUnlocksCelebrated &&
      typeof data.companionUnlocksCelebrated === "object"
    )
      patch.companionUnlocksCelebrated = data.companionUnlocksCelebrated;
    if (data?.stats) patch.stats = data.stats;
    if (data?.learningIntelligence)
      patch.learningIntelligence = data.learningIntelligence;
    if (typeof data?.paperPencilModalShown === "boolean")
      patch.paperPencilModalShown = data.paperPencilModalShown;
    if (typeof data?.gettingStartedModalShown === "boolean")
      patch.gettingStartedModalShown = data.gettingStartedModalShown;
    if (typeof data?.proficiencyModalShown === "boolean")
      patch.proficiencyModalShown = data.proficiencyModalShown;
    if (data?.saveKeyPrompt) patch.saveKeyPrompt = data.saveKeyPrompt;
    if (typeof data?.proficiencyPlacement === "string")
      patch.proficiencyPlacement = data.proficiencyPlacement;
    if (
      data?.proficiencyPlacements &&
      typeof data.proficiencyPlacements === "object"
    )
      patch.proficiencyPlacements = data.proficiencyPlacements;
    if (data?.updatedAt) patch.updatedAt = data.updatedAt;
    if (data?.appLanguage) patch.appLanguage = data.appLanguage;

    const patchHasChanges = Object.entries(patch).some(([key, value]) => {
      const current = latestUser?.[key];
      if (key === "progress" && value && typeof value === "object") {
        // Subcollection maps are preserved by reference from existingProgress;
        // skip serializing them on every root-document snapshot.
        const stripSubcollections = (obj) => {
          if (!obj || typeof obj !== "object") return obj;
          const {
            languageLessons: _ll,
            tutorLanguageLessons: _tll,
            languageFlashcards: _lf,
            courseProgress: _cp,
            ...rest
          } = obj;
          return rest;
        };
        try {
          return (
            JSON.stringify(stripSubcollections(current)) !==
            JSON.stringify(stripSubcollections(value))
          );
        } catch {
          return true;
        }
      }
      if (value && typeof value === "object") {
        try {
          return JSON.stringify(current) !== JSON.stringify(value);
        } catch {
          return true;
        }
      }
      return current !== value;
    });

    if (patchHasChanges) {
      patchUser?.(patch);
    }

    if (prevXpRef.current == null) {
      prevXpRef.current = newXp;
      return;
    }

    const previousXp = prevXpRef.current;
    const diff = newXp - previousXp;
    prevXpRef.current = newXp;

    if (diff > 0) {
      const previousCompanionXp = getLanguageXp(
        existingProgress,
        resolvedTargetLang,
      );
      const nextCompanionXp = getLanguageXp(
        progressPayload,
        resolvedTargetLang,
      );
      if (nextCompanionXp > previousCompanionXp) {
        const previousCompanionLevel =
          getCompanionLevelFromXp(previousCompanionXp);
        const nextCompanionLevel = getCompanionLevelFromXp(nextCompanionXp);
        const newlyUnlockedPets = getNewlyUnlockedPetTypes(
          previousCompanionLevel,
          nextCompanionLevel,
        );
        queueCompanionUnlocks(newlyUnlockedPets, nextCompanionLevel, {
          expectsModal: viewMode === "lesson" && Boolean(activeLesson),
        });
      }

      const recentlySent =
        Date.now() - lastLocalXpEventRef.current <= 1500 &&
        lastLocalXpEventRef.current !== 0;

      if (hasSpendableBalance && !recentlySent) {
        const mark = Date.now();
        lastLocalXpEventRef.current = mark;
        const recipientNpub =
          typeof latestUser?.identity === "string" && latestUser.identity.trim()
            ? latestUser.identity.trim()
            : undefined;
        Promise.resolve(sendOneSatToNpub(recipientNpub)).catch((error) => {
          console.error("Failed to send sat on XP update", error);
          if (lastLocalXpEventRef.current === mark) {
            lastLocalXpEventRef.current = 0;
          }
        });
      }

      if (currentTab === "random") {
        const title =
          t?.random_toast_title ??
          uiCopy(appLanguage, {
            en: "Nice job!",
            es: "¡Buen trabajo!",
            it: "Ottimo lavoro!",
            fr: "Bien joué !",
            ja: "よくできました！",
            zh: "做得好！",
          });
        const descTpl =
          t?.random_toast_desc ??
          uiCopy(appLanguage, {
            en: "You earned +{xp} XP.",
            es: "Ganaste +{xp} XP.",
            it: "Hai guadagnato +{xp} XP.",
            fr: "Tu as gagné +{xp} XP.",
            ja: "+{xp} XPを獲得しました。",
            zh: "你获得了 +{xp} XP。",
          });
        const description = descTpl.replace("{xp}", String(diff));

        toast({
          title,
          description,
          status: "success",
          duration: 1800,
          isClosable: true,
          position: "top",
        });
        // Immediately pick the next randomized activity
        pickRandomFeature();
      }

      maybePostNostrProgress({ totalXp: newXp });
    }
  });

  const RandomHeader = (
    <Box
      position="sticky"
      top={{ base: "70px", md: "78px" }}
      right="0"
      width="100%"
      zIndex={10}
    >
      <HStack justify="flex-end">
        <Button
          size="sm"
          leftIcon={<LuShuffle />}
          variant="outline"
          borderColor="gray.700"
          onClick={pickRandomFeature}
        >
          {t?.random_shuffle ?? "Shuffle"}
        </Button>
      </HStack>
    </Box>
  );

  const renderRandomPanel = () => {
    let panel;
    switch (randomPick) {
      case "realtime":
        panel = (
          <>
            {RandomHeader}
            <RealTimeTest
              auth={auth}
              activeNpub={activeNpub}
              activeNsec={activeNsec}
              level={user?.progress?.level}
              supportLang={resolvedSupportLang}
              targetLang={resolvedTargetLang}
              showTranslations={user?.progress?.showTranslations}
              pauseMs={user?.progress?.pauseMs ?? DEFAULT_VOICE_PAUSE_MS}
              helpRequest={
                activeLesson?.isGoal || activeLesson?.isRepair
                  ? ""
                  : user?.progress?.helpRequest
              }
              practicePronunciation={user?.progress?.practicePronunciation}
              bottomActionBarMinimized={isBottomActionBarMinimized}
              onSwitchedAccount={handleSwitchedAccount}
            />
          </>
        );
        break;
      case "stories":
        panel = (
          <>
            {RandomHeader}
            <StoryMode
              userLanguage={appLanguage}
              activeNpub={activeNpub}
              activeNsec={activeNsec}
              targetLang={resolvedTargetLang}
              supportLang={resolvedSupportLang}
              pauseMs={user?.progress?.pauseMs ?? DEFAULT_VOICE_PAUSE_MS}
            />
          </>
        );
        break;
      case "reading":
        panel = (
          <>
            {RandomHeader}
            <History userLanguage={appLanguage} />
          </>
        );
        break;
      case "grammar":
        panel = (
          <>
            {RandomHeader}
            <GrammarBook
              key={`random-grammar-${lessonModuleNonce}`}
              userLanguage={appLanguage}
              activeNpub={activeNpub}
              activeNsec={activeNsec}
              onSendHelpRequest={handleSendToHelpChat}
            />
          </>
        );
        break;
      case "vocabulary":
      default:
        panel = (
          <>
            {RandomHeader}
            <Vocabulary
              key={`random-vocabulary-${lessonModuleNonce}`}
              userLanguage={appLanguage}
              activeNpub={activeNpub}
              activeNsec={activeNsec}
              onExitQuiz={handleReturnToSkillTree}
              onSendHelpRequest={handleSendToHelpChat}
            />
          </>
        );
        break;
    }
    return (
      <FeatureErrorBoundary>
        <Suspense
          fallback={
            <Flex justify="center" align="center" minH="220px">
              <LoadingEllipsis />
            </Flex>
          }
        >
          {panel}
        </Suspense>
      </FeatureErrorBoundary>
    );
  };

  /* -----------------------------------
     Top bar with Settings / Account / Install
  ----------------------------------- */
  const handleSettingsClose = useCallback(() => {
    clearPatreonDrawerReturn();
    setSubscriptionDrawerRequested(false);
    setSettingsInitialTab(0);
    setDrawerPatreonResult("");
    setSettingsOpen(false);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isLoadingApp || !activeNpub) return;
    const params = new URLSearchParams(location.search);
    const hasRouteMarker = params.get("patreon_drawer") === "1";
    const hasAnyReopenRequest = hasPatreonDrawerReopenRequest();
    const hasReopenRequest = hasPatreonDrawerReopenRequest({
      npub: activeNpub,
    });
    if (!hasRouteMarker && !hasReopenRequest) {
      if (hasAnyReopenRequest) clearPatreonDrawerReturn();
      return;
    }

    const removeRouteMarker = () => {
      if (!hasRouteMarker) return;
      params.delete("patreon_drawer");
      params.delete("patreon_result");
      const query = params.toString();
      navigate(
        `${location.pathname}${query ? `?${query}` : ""}${location.hash || ""}`,
        { replace: true },
      );
    };

    if (needsOnboarding) {
      clearPatreonDrawerReturn();
      setSubscriptionDrawerRequested(false);
      setDrawerPatreonResult("");
      setSettingsOpen(false);
      removeRouteMarker();
      return;
    }

    setDrawerPatreonResult(
      params.get("patreon_result") ||
        readPatreonDrawerReadyResult({ npub: activeNpub }),
    );
    setSubscriptionDrawerRequested(true);
    setSettingsOpen(true);
    removeRouteMarker();
  }, [
    activeNpub,
    isLoadingApp,
    location.hash,
    location.pathname,
    location.search,
    navigate,
    needsOnboarding,
  ]);

  // Compute userProgress - must be before any conditional returns to maintain hook order
  const userProgress = useMemo(() => {
    const progressLanguageKey = String(
      resolvedTargetLang || "es",
    ).toLowerCase();
    const languageXpMap = user?.progress?.languageXp || {};
    const languageLessons = user?.progress?.languageLessons;
    const hasLanguageLessons =
      languageLessons && typeof languageLessons === "object";
    const lessonsForLanguage = hasLanguageLessons
      ? languageLessons?.[progressLanguageKey] ||
        languageLessons?.[resolvedTargetLang] ||
        {}
      : user?.progress?.lessons || {};

    // Get language-specific flashcards
    const languageFlashcards = user?.progress?.languageFlashcards;
    const hasLanguageFlashcards =
      languageFlashcards && typeof languageFlashcards === "object";
    const flashcardsForLanguage = hasLanguageFlashcards
      ? languageFlashcards?.[progressLanguageKey] ||
        languageFlashcards?.[resolvedTargetLang] ||
        {}
      : user?.progress?.flashcards || {};
    const flashcardDailyActivity = user?.progress?.flashcardDailyActivity;
    const hasFlashcardDailyActivity =
      flashcardDailyActivity && typeof flashcardDailyActivity === "object";
    const flashcardActivityForLanguage = hasFlashcardDailyActivity
      ? flashcardDailyActivity?.[progressLanguageKey] ||
        flashcardDailyActivity?.[resolvedTargetLang] ||
        {}
      : {};

    const skillTreeXp = getLanguageXp(user?.progress || {}, resolvedTargetLang);
    return {
      totalXp: skillTreeXp,
      lessons: lessonsForLanguage,
      languageXp: languageXpMap,
      languageLessons: hasLanguageLessons ? languageLessons : undefined,
      targetLang: resolvedTargetLang,
      flashcards: flashcardsForLanguage,
      flashcardActivity: flashcardActivityForLanguage,
      courseSummary: getCourseProgressSummary(
        user?.progress,
        progressLanguageKey,
      ),
    };
  }, [user?.progress, resolvedTargetLang]);

  const activeSkillTreeLessonProgress = activeLesson?.id
    ? userProgress.lessons?.[activeLesson.id]
    : null;
  const repairLessonProgress = useRepairLessonStore((s) => s.progress);
  const goalLessonReady = isGoalLessonReady(
    user?.learningIntelligence?.[resolvedTargetLang],
    activeLesson,
  );
  const activeLessonEarnedXp = activeLesson?.isGoal
    ? getGoalPreparationXp(
        user?.learningIntelligence?.[resolvedTargetLang],
        activeLesson.goalBlueprint,
      )
    : activeLesson?.isRepair
      ? getRepairLessonXp(repairLessonProgress, activeLesson)
      : getLessonEarnedXp(activeSkillTreeLessonProgress);
  const repairLessonReady = isRepairLessonReady(
    repairLessonProgress,
    activeLesson,
  );

  // Completion is driven by the active lesson's own counter. Shared language
  // XP from Tutor, flashcards, conversations, or other surfaces cannot satisfy
  // this gate.
  useEffect(() => {
    if (
      viewMode !== "lesson" ||
      !activeLesson ||
      activeLesson.isRepair ||
      activeLesson.isGoal ||
      activeSkillTreeLessonProgress?.status !== "in_progress" ||
      lessonCompletionTriggeredRef.current
    ) {
      return;
    }

    if (
      hasCompletedLessonXp(activeSkillTreeLessonProgress, activeLesson.xpReward)
    ) {
      triggerLessonCompletion("xp_goal", {
        xpEarned: activeLesson.xpReward,
      });
    }
  }, [
    activeLesson,
    activeSkillTreeLessonProgress,
    triggerLessonCompletion,
    viewMode,
  ]);

  // Same rule for a repair lesson, which counts its own points.
  useEffect(() => {
    if (
      viewMode === "lesson" &&
      repairLessonReady &&
      !lessonCompletionTriggeredRef.current
    ) {
      triggerLessonCompletion("repair_goal");
    }
  }, [repairLessonReady, triggerLessonCompletion, viewMode]);

  // Passing a chapter's quiz finishes it. Passing it again changes nothing.
  const handleQuizPassed = useCallback(() => {
    if (
      !activeLesson?.isFinalQuiz ||
      activeSkillTreeLessonProgress?.status === "completed" ||
      lessonCompletionTriggeredRef.current
    )
      return;
    quizResultOpenRef.current = true;
    triggerLessonCompletion("quiz_passed", { xpEarned: activeLesson.xpReward });
  }, [
    activeLesson,
    activeSkillTreeLessonProgress?.status,
    triggerLessonCompletion,
  ]);

  const handleExitQuiz = useCallback(
    ({ passed = false } = {}) => {
      // A pass whose save failed gets one more try on the way out.
      if (passed) handleQuizPassed();
      handleReturnToSkillTree();
    },
    [handleQuizPassed, handleReturnToSkillTree],
  );

  // CEFR level configuration (shared across modes)
  const CEFR_LEVELS = ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"];
  const CEFR_LEVEL_COUNTS = {
    "Pre-A1": { flashcards: 100, lessons: LESSON_COUNTS["Pre-A1"] }, // 86 runtime lessons
    A1: { flashcards: 300, lessons: LESSON_COUNTS.A1 }, // 14 units x 7 lessons
    A2: { flashcards: 250, lessons: LESSON_COUNTS.A2 }, // 18 units x 7 lessons
    B1: { flashcards: 200, lessons: LESSON_COUNTS.B1 }, // 15 units x 7 lessons
    B2: { flashcards: 150, lessons: LESSON_COUNTS.B2 }, // 12 units x 7 lessons
    C1: { flashcards: 100, lessons: LESSON_COUNTS.C1 }, // 10 units x 7 lessons
    C2: { flashcards: 50, lessons: LESSON_COUNTS.C2 }, // 8 units x 7 lessons
  };

  const CEFR_LEVEL_INFO = {
    "Pre-A1": {
      name: {
        en: "Ultimate Beginner",
        es: "Principiante Total",
        pt: "Iniciante absoluto",
        it: "Principiante assoluto",
        fr: "Grand débutant",
        zh: "零基础入门",
        de: "Absoluter Anfänger",
        ja: "入門",
        hi: "बिल्कुल नए",
        ar: "مبتدئ تمامًا",
      },
      color: "#8B5CF6",
      gradient: "linear(135deg, #A78BFA, #8B5CF6)",
      description: {
        en: "First words and recognition",
        es: "Primeras palabras y reconocimiento",
        pt: "Primeiras palavras e reconhecimento",
        it: "Prime parole e riconoscimento",
        fr: "Premiers mots et reconnaissance",
        zh: "最初的词语与识别",
        de: "Erste Wörter und Wiedererkennen",
        ja: "はじめての単語と認識",
        hi: "पहले शब्द और पहचान",
        ar: "أول الكلمات والتعرّف عليها",
      },
    },
    A1: {
      name: {
        en: "Beginner",
        es: "Principiante",
        pt: "Iniciante",
        it: "Principiante",
        fr: "Débutant",
        zh: "初学者",
        de: "Anfänger",
        ja: "初級",
        hi: "शुरुआती",
        ar: "مبتدئ",
      },
      color: "#3B82F6",
      gradient: "linear(135deg, #60A5FA, #3B82F6)",
      description: {
        en: "Basic survival language",
        es: "Lenguaje básico de supervivencia",
        pt: "Linguagem básica de sobrevivência",
        it: "Lingua essenziale di base",
        fr: "Langue essentielle de base",
        zh: "基础生存语言",
        de: "Grundlegende Alltagssprache",
        ja: "基本的なサバイバル表現",
        hi: "रोज़मर्रा की ज़रूरी भाषा",
        ar: "لغة أساسية لتدبير الأمور",
      },
    },
    A2: {
      name: {
        en: "Elementary",
        es: "Elemental",
        pt: "Elementar",
        it: "Elementare",
        fr: "Élémentaire",
        zh: "初级",
        de: "Grundstufe",
        ja: "初中級",
        hi: "प्रारंभिक",
        ar: "أساسي",
      },
      color: "#8B5CF6",
      gradient: "linear(135deg, #A78BFA, #8B5CF6)",
      description: {
        en: "Simple everyday communication",
        es: "Comunicación cotidiana simple",
        pt: "Comunicação cotidiana simples",
        it: "Comunicazione quotidiana semplice",
        fr: "Communication simple du quotidien",
        zh: "简单日常交流",
        de: "Einfache Alltagsgespräche",
        ja: "簡単な日常会話",
        hi: "रोज़मर्रा की आसान बातचीत",
        ar: "تواصل يومي بسيط",
      },
    },
    B1: {
      name: {
        en: "Intermediate",
        es: "Intermedio",
        pt: "Intermediário",
        it: "Intermedio",
        fr: "Intermédiaire",
        zh: "中级",
        de: "Mittelstufe",
        ja: "中級",
        hi: "मध्यम",
        ar: "متوسط",
      },
      color: "#A855F7",
      gradient: "linear(135deg, #C084FC, #A855F7)",
      description: {
        en: "Handle everyday situations",
        es: "Manejo de situaciones cotidianas",
        pt: "Lidar com situações do dia a dia",
        it: "Gestire situazioni quotidiane",
        fr: "Gérer les situations quotidiennes",
        zh: "应对日常情境",
        de: "Alltagssituationen meistern",
        ja: "日常の場面に対応",
        hi: "रोज़मर्रा की स्थितियाँ सँभालना",
        ar: "التعامل مع المواقف اليومية",
      },
    },
    B2: {
      name: {
        en: "Upper Intermediate",
        es: "Intermedio Alto",
        pt: "Intermediário avançado",
        it: "Intermedio alto",
        fr: "Intermédiaire avancé",
        zh: "中高级",
        de: "Obere Mittelstufe",
        ja: "中上級",
        hi: "उच्च मध्यम",
        ar: "متوسط أعلى",
      },
      color: "#F97316",
      gradient: "linear(135deg, #FB923C, #F97316)",
      description: {
        en: "Complex discussions",
        es: "Discusiones complejas",
        pt: "Discussões complexas",
        it: "Discussioni complesse",
        fr: "Discussions complexes",
        zh: "复杂讨论",
        de: "Komplexe Diskussionen",
        ja: "複雑な議論",
        hi: "जटिल चर्चाएँ",
        ar: "مناقشات معقّدة",
      },
    },
    C1: {
      name: {
        en: "Advanced",
        es: "Avanzado",
        pt: "Avançado",
        it: "Avanzato",
        fr: "Avancé",
        zh: "高级",
        de: "Fortgeschritten",
        ja: "上級",
        hi: "उन्नत",
        ar: "متقدم",
      },
      color: "#EF4444",
      gradient: "linear(135deg, #F87171, #EF4444)",
      description: {
        en: "Sophisticated language use",
        es: "Uso sofisticado del idioma",
        pt: "Uso sofisticado do idioma",
        it: "Uso sofisticato della lingua",
        fr: "Usage sophistiqué de la langue",
        zh: "成熟精细的语言运用",
        de: "Anspruchsvoller Sprachgebrauch",
        ja: "洗練された言葉づかい",
        hi: "परिष्कृत भाषा प्रयोग",
        ar: "استخدام راقي للغة",
      },
    },
    C2: {
      name: {
        en: "Mastery",
        es: "Maestría",
        pt: "Domínio",
        it: "Padronanza",
        fr: "Maîtrise",
        zh: "精通",
        de: "Meisterschaft",
        ja: "熟達",
        hi: "महारत",
        ar: "إتقان",
      },
      color: "#EC4899",
      gradient: "linear(135deg, #F472B6, #EC4899)",
      description: {
        en: "Near-native proficiency",
        es: "Competencia casi nativa",
        pt: "Proficiência quase nativa",
        it: "Competenza quasi nativa",
        fr: "Compétence quasi native",
        zh: "接近母语水平",
        de: "Fast muttersprachliches Niveau",
        ja: "ネイティブに近い運用力",
        hi: "लगभग मातृभाषी जैसी दक्षता",
        ar: "مستوى قريب من أهل اللغة",
      },
    },
  };

  // Calculate lesson mode completion status (independent from flashcards)
  const lessonLevelCompletionStatus = useMemo(() => {
    if (isTestUnlockActive) {
      const unlockedStatus = {};

      CEFR_LEVELS.forEach((level) => {
        const totalLessons = CEFR_LEVEL_COUNTS[level]?.lessons || 0;

        unlockedStatus[level] = {
          completedLessons: totalLessons,
          totalLessons,
          isComplete: true,
          lessonsProgress: 100,
        };
      });

      return unlockedStatus;
    }

    const status = {};
    const lessons = userProgress.lessons || {};

    CEFR_LEVELS.forEach((level) => {
      const totalLessons = CEFR_LEVEL_COUNTS[level]?.lessons || 0;
      const summaryStats = getCourseLevelStats(
        userProgress.courseSummary,
        "skillTree",
        level,
        totalLessons,
      );
      // Summary counts cover unloaded levels. The map fallback keeps legacy
      // and offline-compatible state working until the one-time migration has
      // created the compact document.
      const completedLessons =
        summaryStats.completed ??
        Object.keys(lessons).filter((lessonId) => {
          const cefrLevel = getLessonLevelFromId(lessonId);
          return (
            cefrLevel === level && lessons[lessonId]?.status === "completed"
          );
        }).length;

      // Level is complete if all lessons are done (ignore flashcards)
      const isComplete = completedLessons >= totalLessons;

      status[level] = {
        completedLessons,
        totalLessons,
        isComplete,
        lessonsProgress:
          totalLessons > 0 ? (completedLessons / totalLessons) * 100 : 0,
      };
    });

    return status;
  }, [isTestUnlockActive, userProgress.courseSummary, userProgress.lessons]);

  // Calculate flashcard mode completion status (independent from lessons)
  const flashcardLevelCompletionStatus = useMemo(() => {
    if (isTestUnlockActive) {
      const unlockedStatus = {};

      CEFR_LEVELS.forEach((level) => {
        const totalFlashcards = CEFR_LEVEL_COUNTS[level]?.flashcards || 0;

        unlockedStatus[level] = {
          completedFlashcards: totalFlashcards,
          totalFlashcards,
          isComplete: true,
          flashcardsProgress: 100,
        };
      });

      return unlockedStatus;
    }

    const status = {};
    const flashcards = userProgress.flashcards || {};

    CEFR_LEVELS.forEach((level) => {
      const totalFlashcards = CEFR_LEVEL_COUNTS[level]?.flashcards || 0;
      const summaryStats = getCourseLevelStats(
        userProgress.courseSummary,
        "flashcards",
        level,
        totalFlashcards,
      );
      const completedFlashcards =
        summaryStats.completed ??
        Object.keys(flashcards).filter((cardId) => {
          return (
            cardId.startsWith(level.toLowerCase() + "-") &&
            flashcards[cardId]?.completed
          );
        }).length;

      // Level is complete if all flashcards are done (ignore lessons)
      const isComplete = completedFlashcards >= totalFlashcards;

      status[level] = {
        completedFlashcards,
        totalFlashcards,
        isComplete,
        flashcardsProgress:
          totalFlashcards > 0
            ? (completedFlashcards / totalFlashcards) * 100
            : 0,
      };
    });

    return status;
  }, [isTestUnlockActive, userProgress.courseSummary, userProgress.flashcards]);

  // Legacy: Combined completion status (for backwards compatibility)
  const levelCompletionStatus = useMemo(() => {
    const status = {};

    CEFR_LEVELS.forEach((level) => {
      const lessonStatus = lessonLevelCompletionStatus[level];
      const flashcardStatus = flashcardLevelCompletionStatus[level];

      status[level] = {
        completedLessons: lessonStatus.completedLessons,
        totalLessons: lessonStatus.totalLessons,
        completedFlashcards: flashcardStatus.completedFlashcards,
        totalFlashcards: flashcardStatus.totalFlashcards,
        isComplete: lessonStatus.isComplete && flashcardStatus.isComplete,
        lessonsProgress: lessonStatus.lessonsProgress,
        flashcardsProgress: flashcardStatus.flashcardsProgress,
      };
    });

    return status;
  }, [lessonLevelCompletionStatus, flashcardLevelCompletionStatus]);

  // Determine current unlocked lesson level (highest level user can access in lesson mode)
  const currentLessonLevel = useMemo(() => {
    // Find the highest level that's unlocked for lessons
    // A level is unlocked if the previous level is complete OR user has proficiency placement
    let unlockedLevel = "Pre-A1"; // Pre-A1 is always unlocked

    // Only use per-language proficiency placement (no global fallback)
    const placement = user?.proficiencyPlacements?.[resolvedTargetLang] || null;
    const placementIndex = placement ? CEFR_LEVELS.indexOf(placement) : -1;

    for (let i = 0; i < CEFR_LEVELS.length - 1; i++) {
      const currentLevel = CEFR_LEVELS[i];
      const nextLevel = CEFR_LEVELS[i + 1];

      if (
        lessonLevelCompletionStatus[currentLevel]?.isComplete ||
        i < placementIndex
      ) {
        unlockedLevel = nextLevel;
      } else {
        break; // Stop at first incomplete level
      }
    }

    return unlockedLevel;
  }, [
    lessonLevelCompletionStatus,
    user?.proficiencyPlacements,
    resolvedTargetLang,
  ]);

  // Determine current unlocked flashcard level (highest level user can access in flashcard mode)
  const currentFlashcardLevel = useMemo(() => {
    // Find the highest level that's unlocked for flashcards
    // A level is unlocked if the previous level is complete OR user has proficiency placement
    let unlockedLevel = "Pre-A1"; // Pre-A1 is always unlocked

    const placement = user?.proficiencyPlacements?.[resolvedTargetLang] || null;
    const placementIndex = placement ? CEFR_LEVELS.indexOf(placement) : -1;

    for (let i = 0; i < CEFR_LEVELS.length - 1; i++) {
      const currentLevel = CEFR_LEVELS[i];
      const nextLevel = CEFR_LEVELS[i + 1];

      if (
        flashcardLevelCompletionStatus[currentLevel]?.isComplete ||
        i < placementIndex
      ) {
        unlockedLevel = nextLevel;
      } else {
        break; // Stop at first incomplete level
      }
    }

    return unlockedLevel;
  }, [
    flashcardLevelCompletionStatus,
    user?.proficiencyPlacements,
    resolvedTargetLang,
  ]);

  const grammarCourse = useMemo(() => grammarLevels({
    levels: COURSE_LEVELS,
    totals: GRAMMAR_COUNTS[resolvedTargetLang],
    completed: level => getCourseLevelStats(userProgress.courseSummary, "grammar", level).completed,
    placement: user?.proficiencyPlacements?.[resolvedTargetLang],
    selected: user?.progress?.activeGrammarLevels?.[resolvedTargetLang],
    unlockAll: isTestUnlockActive,
  }), [userProgress.courseSummary, resolvedTargetLang, user?.proficiencyPlacements,
    user?.progress?.activeGrammarLevels, isTestUnlockActive]);
  const saveGrammarLevel = useCallback((level, lang) => {
    if (!activeNpub || !hasGrammarDeck(lang)) return;
    const progress = useUserStore.getState().user?.progress || {};
    patchUser({ progress: { ...progress, activeGrammarLevels: { ...progress.activeGrammarLevels, [lang]: level } } });
    updateDoc(doc(database, "users", activeNpub), {
      [`progress.activeGrammarLevels.${lang}`]: level,
    }).catch(error => console.warn("Could not save grammar level", error));
  }, [activeNpub, patchUser]);
  saveGrammarLevelRef.current = saveGrammarLevel;
  shownGrammarLevelRef.current = grammarCourse.level;
  const changeGrammarLevel = useCallback((level) => {
    if (grammarCourse.unlocked.includes(level)) saveGrammarLevel(level, resolvedTargetLang);
  }, [resolvedTargetLang, grammarCourse, saveGrammarLevel]);

  // Legacy: Combined current level (for backwards compatibility)
  const currentCEFRLevel = useMemo(() => {
    // Find the highest level that's unlocked in both modes
    // A level is unlocked if the previous level is complete in BOTH modes OR user has proficiency placement
    let unlockedLevel = "Pre-A1"; // Pre-A1 is always unlocked

    const placement = user?.proficiencyPlacements?.[resolvedTargetLang] || null;
    const placementIndex = placement ? CEFR_LEVELS.indexOf(placement) : -1;

    for (let i = 0; i < CEFR_LEVELS.length - 1; i++) {
      const currentLevel = CEFR_LEVELS[i];
      const nextLevel = CEFR_LEVELS[i + 1];

      if (
        levelCompletionStatus[currentLevel]?.isComplete ||
        i < placementIndex
      ) {
        unlockedLevel = nextLevel;
      } else {
        break; // Stop at first incomplete level
      }
    }

    return unlockedLevel;
  }, [levelCompletionStatus, user?.proficiencyPlacements, resolvedTargetLang]);

  // Tutor can start at a level unlocked by lessons, flashcards, or Tutor itself.
  // Immersion compares the actual next Tutor and Skill Tree lessons below.
  const tutorUnlockedLevel = clampCefrLevel(
    user?.progress?.tutorUnlockedLevels?.[
      String(resolvedTargetLang || "es").toLowerCase()
    ] ?? user?.progress?.tutorUnlockedLevels?.[resolvedTargetLang],
  );
  const immersionTutorLevel =
    maxCefrLevel(
      currentLessonLevel,
      currentFlashcardLevel,
      tutorUnlockedLevel,
    ) || "Pre-A1";
  const immersionTasksCefrLevel =
    maxCefrLevel(currentLessonLevel, immersionTutorLevel) || "Pre-A1";
  const introTutorialLevel = needsIntroTutorial({
    level: currentLessonLevel,
    lessons: userProgress.lessons,
    hasFirstQuestHistory:
      shouldUseFixedFirstQuest(user, getDailyPlateDayKey()) ||
      Boolean(getFirstQuestDayKey(user)),
  })
    ? currentLessonLevel
    : null;

  const handleRealWorldRewardClaimed = useCallback(async () => {
    const npub = resolveNpub();
    if (!npub) return;
    // Match the pattern used by lesson completion and flashcard review:
    // re-read the full user doc from Firestore after awardXp so every
    // downstream consumer (XP counter, daily goal progress bar, etc.)
    // stays in sync.
    try {
      const fresh = await loadUserObjectFromDB(database, npub);
      if (fresh) setUser?.(fresh);
    } catch (err) {
      console.error("Failed to refresh user after real-world reward:", err);
    }
  }, [resolveNpub, setUser]);

  const immersionGoal = activeGoalFor(user, resolvedTargetLang);
  const hasHydratedUserProgress = Boolean(
    user?.progress && typeof user.progress === "object",
  );
  const dailyImmersion = useDailyImmersionTasks({
    user,
    npub: activeNpub,
    targetLang: resolvedTargetLang,
    appLanguage,
    cefrLevel: immersionTasksCefrLevel,
    lessonLevel: currentLessonLevel,
    tutorLevel: immersionTutorLevel,
    lessonProgress: userProgress?.lessons,
    introTutorialLevel,
    goal: immersionGoal,
    enabled:
      !isLoadingApp &&
      hasHydratedUserProgress &&
      hasImmersionPlacement(user, resolvedTargetLang) &&
      !appOnboardingChainOpen &&
      viewMode === "skillTree" &&
      pathMode === "plate" &&
      !showAlphabetBootcamp,
    now: tasksTickNow,
    patchUser,
    onRewardClaimed: handleRealWorldRewardClaimed,
  });

  const handleOpenTeams = useCallback(() => setTeamsOpen(true), []);
  const handleTeamInvitesViewed = useCallback(
    () => setHasUnseenTeamInvite(false),
    [],
  );

  // State for which CEFR level is currently being viewed (separate for each mode)
  // Initialize with default, will be synced from user document when loaded
  const [activeLessonLevel, setActiveLessonLevel] = useState("Pre-A1");
  const [activeFlashcardLevel, setActiveFlashcardLevel] = useState("Pre-A1");
  const normalizedTargetLang = String(resolvedTargetLang || "").toLowerCase();
  const levelsPersistenceKey = `${activeNpub || "local"}:${normalizedTargetLang}`;
  const [initializedLevelsKey, setInitializedLevelsKey] = useState(null);
  const savedLessonLevel = useMemo(
    () =>
      (CEFR_LEVELS.includes(
        user?.progress?.activeLessonLevels?.[normalizedTargetLang],
      ) &&
        user.progress.activeLessonLevels[normalizedTargetLang]) ||
      (CEFR_LEVELS.includes(user?.activeLessonLevels?.[normalizedTargetLang]) &&
        user.activeLessonLevels[normalizedTargetLang]) ||
      (CEFR_LEVELS.includes(user?.activeLessonLevel) &&
        user.activeLessonLevel) ||
      currentLessonLevel,
    [
      currentLessonLevel,
      normalizedTargetLang,
      user?.activeLessonLevel,
      user?.activeLessonLevels,
      user?.progress?.activeLessonLevels,
    ],
  );

  const savedFlashcardLevel = useMemo(
    () =>
      (CEFR_LEVELS.includes(
        user?.progress?.activeFlashcardLevels?.[normalizedTargetLang],
      ) &&
        user.progress.activeFlashcardLevels[normalizedTargetLang]) ||
      (CEFR_LEVELS.includes(
        user?.activeFlashcardLevels?.[normalizedTargetLang],
      ) &&
        user.activeFlashcardLevels[normalizedTargetLang]) ||
      (CEFR_LEVELS.includes(user?.activeFlashcardLevel) &&
        user.activeFlashcardLevel) ||
      currentFlashcardLevel,
    [
      currentFlashcardLevel,
      normalizedTargetLang,
      user?.activeFlashcardLevel,
      user?.activeFlashcardLevels,
      user?.progress?.activeFlashcardLevels,
    ],
  );

  // Sync active levels from user document when it loads
  useEffect(() => {
    if (isLoadingApp) return;
    if (!user) return;
    if (!hasHydratedUserProgress) return;
    if (!normalizedTargetLang) return;
    if (initializedLevelsKey === levelsPersistenceKey) return;

    setActiveLessonLevel(savedLessonLevel);
    setActiveFlashcardLevel(savedFlashcardLevel);
    setInitializedLevelsKey(levelsPersistenceKey);
  }, [
    isLoadingApp,
    user,
    hasHydratedUserProgress,
    activeNpub,
    initializedLevelsKey,
    levelsPersistenceKey,
    normalizedTargetLang,
    savedLessonLevel,
    savedFlashcardLevel,
  ]);

  const handleProficiencyStartAtLevel = useCallback(
    async ({ level, rating, selectedIds = [], source = "self_report" }) => {
      if (!ELO_LEVELS.includes(level))
        throw new Error("Invalid starting level.");
      const npub = resolveNpub();
      if (!npub) throw new Error("Sign in to save your starting level.");
      const lang = normalizedTargetLang;
      const now = new Date().toISOString();
      const userRef = doc(database, "users", npub);
      const bucket = await runTransaction(database, async (transaction) => {
        const snapshot = await transaction.get(userRef);
        const data = snapshot.data() || {};
        const nextBucket = seedPlacementElo(
          data.learningIntelligence?.[lang] || {},
          {
            level,
            rating,
            selectedIds,
            source,
            now,
          },
        );
        transaction.set(
          userRef,
          {
            proficiencyModalShown: true,
            proficiencyPlacement: level,
            proficiencyPlacements: { [lang]: level },
            proficiencyPlacementAt: now,
            activeLessonLevel: level,
            activeFlashcardLevel: level,
            progress: {
              level,
              activeLessonLevels: { [lang]: level },
              activeFlashcardLevels: { [lang]: level },
              activeGrammarLevels: { [lang]: level },
            },
            learningIntelligence: { [lang]: nextBucket },
            updatedAt: now,
          },
          { merge: true },
        );
        return nextBucket;
      });
      const latest = useUserStore.getState().user || {};
      patchUser?.({
        proficiencyModalShown: true,
        proficiencyPlacement: level,
        proficiencyPlacements: {
          ...latest.proficiencyPlacements,
          [lang]: level,
        },
        proficiencyPlacementAt: now,
        activeLessonLevel: level,
        activeFlashcardLevel: level,
        progress: {
          ...latest.progress,
          level,
          activeLessonLevels: {
            ...latest.progress?.activeLessonLevels,
            [lang]: level,
          },
          activeGrammarLevels: { ...latest.progress?.activeGrammarLevels, [lang]: level },
          activeFlashcardLevels: {
            ...latest.progress?.activeFlashcardLevels,
            [lang]: level,
          },
        },
        learningIntelligence: {
          ...latest.learningIntelligence,
          [lang]: bucket,
        },
      });
      setActiveLessonLevel(level);
      setActiveFlashcardLevel(level);
      try {
        const langKey = String(lang || "es").toLowerCase();
        window.localStorage.setItem(`tutorPathLevel:${langKey}`, level);
        window.localStorage.removeItem(`tutorPathLesson:${langKey}`);
      } catch {}
      setProficiencyTestOpen(false);
    },
    [normalizedTargetLang, patchUser, resolveNpub],
  );

  // Legacy: Combined active level (for backwards compatibility)
  const [activeCEFRLevel, setActiveCEFRLevel] = useState(currentCEFRLevel);

  // Persist active lesson level to Firestore
  const prevLessonLevelRef = useRef(null);
  useEffect(() => {
    if (!normalizedTargetLang) return;
    if (initializedLevelsKey !== levelsPersistenceKey || !activeNpub) return;
    if (prevLessonLevelRef.current === activeLessonLevel) return;
    prevLessonLevelRef.current = activeLessonLevel;

    const latestUser = useUserStore.getState()?.user || {};
    const latestProgress = latestUser?.progress || {};
    patchUser?.({
      activeLessonLevel,
      progress: {
        ...latestProgress,
        activeLessonLevels: {
          ...(latestProgress?.activeLessonLevels || {}),
          [normalizedTargetLang]: activeLessonLevel,
        },
      },
    });

    updateDoc(doc(database, "users", activeNpub), {
      activeLessonLevel,
      [`progress.activeLessonLevels.${normalizedTargetLang}`]:
        activeLessonLevel,
      updatedAt: new Date().toISOString(),
    }).catch((e) => console.error("Failed to save activeLessonLevel:", e));
  }, [
    activeLessonLevel,
    activeNpub,
    initializedLevelsKey,
    levelsPersistenceKey,
    normalizedTargetLang,
    patchUser,
  ]);

  // Persist active flashcard level to Firestore
  const prevFlashcardLevelRef = useRef(null);
  useEffect(() => {
    if (!normalizedTargetLang) return;
    if (initializedLevelsKey !== levelsPersistenceKey || !activeNpub) return;
    if (prevFlashcardLevelRef.current === activeFlashcardLevel) return;
    prevFlashcardLevelRef.current = activeFlashcardLevel;

    const latestUser = useUserStore.getState()?.user || {};
    const latestProgress = latestUser?.progress || {};
    patchUser?.({
      activeFlashcardLevel,
      progress: {
        ...latestProgress,
        activeFlashcardLevels: {
          ...(latestProgress?.activeFlashcardLevels || {}),
          [normalizedTargetLang]: activeFlashcardLevel,
        },
      },
    });

    updateDoc(doc(database, "users", activeNpub), {
      activeFlashcardLevel,
      [`progress.activeFlashcardLevels.${normalizedTargetLang}`]:
        activeFlashcardLevel,
      updatedAt: new Date().toISOString(),
    }).catch((e) => console.error("Failed to save activeFlashcardLevel:", e));
  }, [
    activeFlashcardLevel,
    activeNpub,
    initializedLevelsKey,
    levelsPersistenceKey,
    normalizedTargetLang,
    patchUser,
  ]);

  // Track previous completion status to detect newly completed levels
  const prevLessonCompletionRef = useRef({});
  const prevFlashcardCompletionRef = useRef({});
  const lessonCompletionSeedKeyRef = useRef(null);
  const flashcardCompletionSeedKeyRef = useRef(null);

  // Detect lesson level completion and show celebration modal
  useEffect(() => {
    const completionSnapshot = CEFR_LEVELS.reduce((acc, level) => {
      acc[level] = lessonLevelCompletionStatus[level]?.isComplete || false;
      return acc;
    }, {});

    if (initializedLevelsKey !== levelsPersistenceKey) {
      prevLessonCompletionRef.current = completionSnapshot;
      return;
    }

    if (
      isTestUnlockActive ||
      lessonCompletionSeedKeyRef.current !== levelsPersistenceKey
    ) {
      lessonCompletionSeedKeyRef.current = levelsPersistenceKey;
      prevLessonCompletionRef.current = completionSnapshot;
      return;
    }

    CEFR_LEVELS.forEach((level) => {
      const wasComplete = prevLessonCompletionRef.current[level];
      const isNowComplete = lessonLevelCompletionStatus[level]?.isComplete;
      const alreadyCelebrated = wasCelebrationShown(level, "lesson");

      // Check if level was just completed (transition from false/undefined to true)
      // and hasn't been celebrated before
      if (
        !wasComplete &&
        isNowComplete &&
        level === activeLessonLevel &&
        !alreadyCelebrated
      ) {
        // Find the next level for the modal
        const levelIndex = CEFR_LEVELS.indexOf(level);
        const nextLevel =
          levelIndex < CEFR_LEVELS.length - 1
            ? CEFR_LEVELS[levelIndex + 1]
            : null;

        setCompletedProficiencyData({
          level,
          nextLevel,
          mode: "lesson",
        });
        setShowProficiencyCompletionModal(true);
      }
    });

    // Update ref for next comparison
    prevLessonCompletionRef.current = completionSnapshot;
  }, [
    lessonLevelCompletionStatus,
    activeLessonLevel,
    wasCelebrationShown,
    initializedLevelsKey,
    levelsPersistenceKey,
    isTestUnlockActive,
  ]);

  // Detect flashcard level completion and show celebration modal
  useEffect(() => {
    const completionSnapshot = CEFR_LEVELS.reduce((acc, level) => {
      acc[level] = flashcardLevelCompletionStatus[level]?.isComplete || false;
      return acc;
    }, {});

    if (initializedLevelsKey !== levelsPersistenceKey) {
      prevFlashcardCompletionRef.current = completionSnapshot;
      return;
    }

    if (
      isTestUnlockActive ||
      flashcardCompletionSeedKeyRef.current !== levelsPersistenceKey
    ) {
      flashcardCompletionSeedKeyRef.current = levelsPersistenceKey;
      prevFlashcardCompletionRef.current = completionSnapshot;
      return;
    }

    CEFR_LEVELS.forEach((level) => {
      const wasComplete = prevFlashcardCompletionRef.current[level];
      const isNowComplete = flashcardLevelCompletionStatus[level]?.isComplete;
      const alreadyCelebrated = wasCelebrationShown(level, "flashcard");

      // Check if level was just completed (transition from false/undefined to true)
      // and hasn't been celebrated before
      if (
        !wasComplete &&
        isNowComplete &&
        level === activeFlashcardLevel &&
        !alreadyCelebrated
      ) {
        // Find the next level for the modal
        const levelIndex = CEFR_LEVELS.indexOf(level);
        const nextLevel =
          levelIndex < CEFR_LEVELS.length - 1
            ? CEFR_LEVELS[levelIndex + 1]
            : null;

        setCompletedProficiencyData({
          level,
          nextLevel,
          mode: "flashcard",
        });
        setShowProficiencyCompletionModal(true);
      }
    });

    // Update ref for next comparison
    prevFlashcardCompletionRef.current = completionSnapshot;
  }, [
    flashcardLevelCompletionStatus,
    activeFlashcardLevel,
    wasCelebrationShown,
    initializedLevelsKey,
    levelsPersistenceKey,
    isTestUnlockActive,
  ]);

  // Note: We deliberately do NOT auto-update active levels when new levels unlock
  // Users should stay at their current level until they manually navigate

  // Handler for lesson level navigation
  // Lock checking is handled by CEFRLevelNavigator UI (next button disabled when locked)
  const handleLessonLevelChange = useCallback((newLevel) => {
    if (CEFR_LEVELS.includes(newLevel)) {
      setActiveLessonLevel(newLevel);
    }
  }, []);

  // Handler for flashcard level navigation
  const handleFlashcardLevelChange = useCallback((newLevel) => {
    if (CEFR_LEVELS.includes(newLevel)) {
      setActiveFlashcardLevel(newLevel);
    }
  }, []);

  // Legacy: Combined handler for level navigation
  const handleLevelChange = useCallback((newLevel) => {
    if (CEFR_LEVELS.includes(newLevel)) {
      setActiveCEFRLevel(newLevel);
    }
  }, []);

  const displayActiveLessonLevel =
    initializedLevelsKey === levelsPersistenceKey
      ? activeLessonLevel
      : savedLessonLevel;
  const displayActiveFlashcardLevel =
    initializedLevelsKey === levelsPersistenceKey
      ? activeFlashcardLevel
      : savedFlashcardLevel;

  const activeCourseSummaryReady =
    user?.progress?.courseProgress?.[normalizedTargetLang]?.migration
      ?.complete === true;
  const [hydratedLessonProgressKeys, setHydratedLessonProgressKeys] = useState(
    () => new Set(),
  );
  const [hydratedFlashcardProgressKeys, setHydratedFlashcardProgressKeys] =
    useState(() => new Set());
  const activeLessonProgressKey =
    activeNpub && normalizedTargetLang && displayActiveLessonLevel
      ? `${activeNpub}:${normalizedTargetLang}:${displayActiveLessonLevel}`
      : "";
  const activeFlashcardProgressKey =
    activeNpub && normalizedTargetLang && displayActiveFlashcardLevel
      ? `${activeNpub}:${normalizedTargetLang}:${displayActiveFlashcardLevel}`
      : "";
  const isActiveLessonProgressReady =
    !activeLessonProgressKey ||
    (initializedLevelsKey === levelsPersistenceKey &&
      hydratedLessonProgressKeys.has(activeLessonProgressKey));
  const isActiveFlashcardProgressReady =
    !activeFlashcardProgressKey ||
    (initializedLevelsKey === levelsPersistenceKey &&
      hydratedFlashcardProgressKeys.has(activeFlashcardProgressKey));

  useEffect(() => {
    if (!activeNpub || !normalizedTargetLang || activeCourseSummaryReady) {
      return undefined;
    }

    let cancelled = false;
    hydrateCourseProgress(database, activeNpub, normalizedTargetLang)
      .then((hydration) => {
        if (cancelled) return;
        const latestUser = useUserStore.getState()?.user || {};
        const currentProgress = latestUser.progress || {};
        patchUser?.({
          progress: {
            ...currentProgress,
            courseProgress: {
              ...(currentProgress.courseProgress || {}),
              [normalizedTargetLang]: hydration.summary,
            },
            languageLessons: {
              ...(currentProgress.languageLessons || {}),
              [normalizedTargetLang]: hydration.migrated
                ? hydration.languageLessons
                : currentProgress.languageLessons?.[normalizedTargetLang] || {},
            },
            tutorLanguageLessons: {
              ...(currentProgress.tutorLanguageLessons || {}),
              [normalizedTargetLang]: hydration.migrated
                ? hydration.tutorLanguageLessons
                : currentProgress.tutorLanguageLessons?.[
                    normalizedTargetLang
                  ] || {},
            },
            languageFlashcards: {
              ...(currentProgress.languageFlashcards || {}),
              [normalizedTargetLang]: hydration.migrated
                ? hydration.languageFlashcards
                : currentProgress.languageFlashcards?.[normalizedTargetLang] ||
                  {},
            },
          },
        });
      })
      .catch((error) =>
        console.error("Course progress hydration failed:", error),
      );

    return () => {
      cancelled = true;
    };
  }, [activeCourseSummaryReady, activeNpub, normalizedTargetLang, patchUser]);

  // Quizzes finished before challenges existed are counted once per language.
  const quizzesCounted =
    user?.progress?.courseProgress?.[normalizedTargetLang]?.quizzesCounted ===
    true;
  useEffect(() => {
    if (
      isLoadingApp ||
      !activeNpub ||
      !normalizedTargetLang ||
      !activeCourseSummaryReady ||
      quizzesCounted
    )
      return;
    countFinishedQuizzes(database, activeNpub, normalizedTargetLang).catch(
      (error) => console.error("Counting finished quizzes failed:", error),
    );
  }, [
    activeCourseSummaryReady,
    activeNpub,
    isLoadingApp,
    normalizedTargetLang,
    quizzesCounted,
  ]);

  // Keep the compact summary live on every learning surface. Detailed
  // proficiency slices subscribe only while their mode is selected; visited
  // levels remain cached in Zustand for an immediate return paint.
  useEffect(() => {
    if (!activeNpub || !normalizedTargetLang) return undefined;

    const summaryRef = doc(
      database,
      "users",
      activeNpub,
      COURSE_PROGRESS_COLLECTION,
      normalizedTargetLang,
    );
    return onSnapshot(
      summaryRef,
      (snapshot) => {
        if (!snapshot.exists()) return;
        const latestUser = useUserStore.getState()?.user || {};
        const currentProgress = latestUser?.progress || {};
        patchUser?.({
          progress: {
            ...currentProgress,
            courseProgress: {
              ...(currentProgress.courseProgress || {}),
              [normalizedTargetLang]: snapshot.data(),
            },
          },
        });
      },
      (error) => console.error("Course summary listener failed:", error),
    );
  }, [activeNpub, normalizedTargetLang, patchUser]);

  useEffect(() => {
    // Do not let a subcollection snapshot race the final bootstrap setUser().
    // If it wins that race, the root user assignment replaces the freshly
    // hydrated lesson map and this listener will not emit again until its
    // query changes (for example, after switching proficiency levels).
    if (
      !isCourseProgressSubscriptionReady({
        isLoadingApp,
        userId: activeNpub,
        targetLang: normalizedTargetLang,
      }) ||
      !shouldSubscribeToCourseProgressMode(pathMode, "skillTree")
    ) {
      return undefined;
    }

    const lessonProgressRef = query(
      collection(database, "users", activeNpub, "languageLessons"),
      where("targetLang", "==", normalizedTargetLang),
      where("cefrLevel", "==", displayActiveLessonLevel),
    );

    return onSnapshot(
      lessonProgressRef,
      (snapshot) => {
        const hydrationKey = `${activeNpub}:${normalizedTargetLang}:${displayActiveLessonLevel}`;
        const latestUser = useUserStore.getState()?.user || {};
        const currentProgress = latestUser?.progress || {};
        const languageLessons = currentProgress.languageLessons || {};
        const existingForLanguage = languageLessons[normalizedTargetLang] || {};
        const documents = snapshot.docs.filter(
          (documentSnapshot) => !documentSnapshot.data()?.tutorAgendaProgress,
        );
        const nextForLanguage = replaceProgressLevel({
          existing: existingForLanguage,
          documents,
          mode: "skillTree",
          level: displayActiveLessonLevel,
          idField: "lessonId",
        });

        patchUser?.({
          progress: {
            ...currentProgress,
            languageLessons: {
              ...languageLessons,
              [normalizedTargetLang]: nextForLanguage,
            },
          },
        });
        setHydratedLessonProgressKeys((current) => {
          if (current.has(hydrationKey)) return current;
          const next = new Set(current);
          next.add(hydrationKey);
          return next;
        });
      },
      (error) => {
        console.error("Lesson progress listener failed:", error);
        const hydrationKey = `${activeNpub}:${normalizedTargetLang}:${displayActiveLessonLevel}`;
        setHydratedLessonProgressKeys((current) => {
          if (current.has(hydrationKey)) return current;
          const next = new Set(current);
          next.add(hydrationKey);
          return next;
        });
      },
    );
  }, [
    activeNpub,
    displayActiveLessonLevel,
    isLoadingApp,
    normalizedTargetLang,
    patchUser,
    pathMode,
  ]);

  useEffect(() => {
    if (
      !isCourseProgressSubscriptionReady({
        isLoadingApp,
        userId: activeNpub,
        targetLang: normalizedTargetLang,
      }) ||
      !shouldSubscribeToCourseProgressMode(pathMode, "flashcards")
    ) {
      return undefined;
    }

    const flashcardProgressRef = query(
      collection(database, "users", activeNpub, "languageFlashcards"),
      where("targetLang", "==", normalizedTargetLang),
      where("cefrLevel", "==", displayActiveFlashcardLevel),
    );

    return onSnapshot(
      flashcardProgressRef,
      (snapshot) => {
        const hydrationKey = `${activeNpub}:${normalizedTargetLang}:${displayActiveFlashcardLevel}`;
        const latestUser = useUserStore.getState()?.user || {};
        const currentProgress = latestUser?.progress || {};
        const languageFlashcards = currentProgress.languageFlashcards || {};
        const existingForLanguage =
          languageFlashcards[normalizedTargetLang] || {};
        const nextForLanguage = replaceProgressLevel({
          existing: existingForLanguage,
          documents: snapshot.docs,
          mode: "flashcards",
          level: displayActiveFlashcardLevel,
          idField: "cardId",
        });

        patchUser?.({
          progress: {
            ...currentProgress,
            languageFlashcards: {
              ...languageFlashcards,
              [normalizedTargetLang]: nextForLanguage,
            },
          },
        });
        setHydratedFlashcardProgressKeys((current) => {
          if (current.has(hydrationKey)) return current;
          const next = new Set(current);
          next.add(hydrationKey);
          return next;
        });
      },
      (error) => {
        console.error("Flashcard progress listener failed:", error);
        const hydrationKey = `${activeNpub}:${normalizedTargetLang}:${displayActiveFlashcardLevel}`;
        setHydratedFlashcardProgressKeys((current) => {
          if (current.has(hydrationKey)) return current;
          const next = new Set(current);
          next.add(hydrationKey);
          return next;
        });
      },
    );
  }, [
    activeNpub,
    displayActiveFlashcardLevel,
    isLoadingApp,
    normalizedTargetLang,
    patchUser,
    pathMode,
  ]);

  // The lesson tree owns its curriculum slice. Flashcards load their selected
  // level only after that mode is opened.
  const relevantLevels = useMemo(() => {
    return [displayActiveLessonLevel];
  }, [displayActiveLessonLevel]);

  const relevantLevelsKey = relevantLevels.join("|");
  const skillTreeInitialUnitsKey = `multi:${resolvedTargetLang}:${relevantLevelsKey}${introTutorialLevel ? `:intro-${introTutorialLevel}` : ""}`;
  const [skillTreeInitialUnits, setSkillTreeInitialUnits] = useState({
    key: null,
    units: null,
  });
  const [
    hasCompletedInitialSkillTreeBoot,
    setHasCompletedInitialSkillTreeBoot,
  ] = useState(false);

  useEffect(() => {
    if (isLoadingApp) return;
    if (!user) return;
    if (needsOnboarding || needsSubscriptionPasscode || isSubscriptionRoute)
      return;
    if (viewMode !== "skillTree" || pathMode !== "path") return;
    if (showAlphabetBootcamp) return;

    let isMounted = true;
    setSkillTreeInitialUnits((prev) =>
      prev.key === skillTreeInitialUnitsKey ? prev : { key: null, units: null },
    );

    loadMultiLevelLearningPath(resolvedTargetLang, relevantLevels, {
      introTutorialLevel,
    })
      .then((nextUnits) => {
        if (!isMounted) return;
        setSkillTreeInitialUnits({
          key: skillTreeInitialUnitsKey,
          units: nextUnits,
        });
      })
      .catch((error) => {
        if (!isMounted) return;
        console.error("Failed to preload skill tree units:", error);
        setSkillTreeInitialUnits({
          key: skillTreeInitialUnitsKey,
          units: [],
        });
      });

    return () => {
      isMounted = false;
    };
  }, [
    isLoadingApp,
    user,
    needsOnboarding,
    needsSubscriptionPasscode,
    isSubscriptionRoute,
    viewMode,
    pathMode,
    showAlphabetBootcamp,
    skillTreeInitialUnitsKey,
    resolvedTargetLang,
    relevantLevels,
    introTutorialLevel,
  ]);

  const handleBottomBarSettingsOpen = useCallback(() => {
    // Let the bottom-bar tap state paint before mounting the drawer.
    scheduleAfterNextPaint(() => {
      setSubscriptionDrawerRequested(false);
      setSettingsOpen(true);
    });
  }, []);

  /* -----------------------------------
     Daily plate — guided session conductor

     The plate home is the landing surface. "Start daily practice" opens a
     guided session that drops the user into the first unfinished course
     (speak → lesson → review) and auto-advances them as each course's
     target completes. Course counts arrive through the user store (awardXp
     syncs them), so the conductor just watches snapshot transitions.
  ----------------------------------- */
  // Which course types make up the quest. Defaults to the fixed first-quest
  // trio; the elector (and the dev re-roll button) can swap the composition.
  const [electedQuestKinds, setElectedQuestKinds] = useState(
    DAILY_PLATE_COURSE_ORDER,
  );

  // Pool of course types that can be elected today. "learn" is gated on an
  // unlocked lesson actually existing; the rest are always available.
  // (phonics joins in Phase 3.)
  const availableQuestKinds = useMemo(() => {
    const kinds = ["speak", "review", "conversation"];
    const units = skillTreeInitialUnits.units;
    const lessonAvailable =
      !Array.isArray(units) || units.length === 0
        ? true // units not loaded yet — assume available
        : Boolean(
            getLatestUnlockedLesson(
              units,
              userProgress?.lessons || {},
              hasCompletedSkillTreeTutorial,
              user?.proficiencyPlacements?.[resolvedTargetLang],
            ),
          );
    if (lessonAvailable) kinds.push("learn");
    if (hasGrammarDeck(resolvedTargetLang)) kinds.push("grammar");
    // Phonics is electable only for languages that have an alphabet deck.
    if (ALPHABET_LANGS.includes(resolvedTargetLang)) kinds.push("phonics");
    return kinds;
    // ALPHABET_LANGS is a stable in-component literal; resolvedTargetLang is
    // the real input here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    skillTreeInitialUnits.units,
    userProgress?.lessons,
    hasCompletedSkillTreeTutorial,
    resolvedTargetLang,
    user?.proficiencyPlacements?.[resolvedTargetLang],
  ]);

  // Stable per-day language/day keys (independent of the elected kinds), used
  // by the repair + prune effects so they don't depend on the snapshot they
  // help shape.
  const plateLangKey = normalizePlateLang(resolvedTargetLang);
  const plateDayKey = getDailyPlateDayKey();

  const companionHydrationRef = useRef("");
  useEffect(() => {
    if (isLoadingApp || !activeNpub || !plateLangKey || !plateDayKey) return;
    const hydrationKey = `${activeNpub}:${plateLangKey}:${plateDayKey}`;
    if (companionHydrationRef.current === hydrationKey) return;
    companionHydrationRef.current = hydrationKey;
    void Promise.all([
      hydrateCompanionBucket({ npub: activeNpub, targetLang: plateLangKey }),
      hydrateQuestDays({
        npub: activeNpub,
        targetLang: plateLangKey,
        dayKeys: [getYesterdayKey(), plateDayKey, getTomorrowKey()],
      }),
    ]);
  }, [activeNpub, isLoadingApp, plateDayKey, plateLangKey]);

  // Today's repair plan (curated from yesterday's companion memory), if any.
  const repairPlanToday = useMemo(
    () => getStoredRepairPlan(user, resolvedTargetLang, plateDayKey),
    [user, resolvedTargetLang, plateDayKey],
  );
  const repairLessonCefrLevel =
    displayActiveLessonLevel ||
    currentLessonLevel ||
    currentCEFRLevel ||
    "Pre-A1";

  // Start the authored curriculum at placement, or the highest unlocked
  // course level. Browsing a different skill-tree tab does not change this.
  const phonicsPlacementLevel = clampCefrLevel(
    user?.proficiencyPlacements?.[resolvedTargetLang],
  );
  const phonicsCourseLevel =
    maxCefrLevel(
      currentLessonLevel,
      currentFlashcardLevel,
      tutorUnlockedLevel,
    ) || "Pre-A1";

  // Option A: kinds the learner left unfinished on an incomplete previous day,
  // carried into today by the batch blueprint. Derived (never elected), like
  // repair, so they can't fight the elector.
  const carryOverKinds = useMemo(
    () => getBlueprintCarryOverKinds(user, resolvedTargetLang, plateDayKey),
    [user, resolvedTargetLang, plateDayKey],
  );

  // The plate's display kinds = elected base, with carried-over unfinished
  // kinds and "repair" prepended (deduped). The elected base (persisted) never
  // contains either, so this stays purely derived and can't fight the elector.
  const goalToday = astraGoalsEnabled()
    ? activeGoalFor(user, resolvedTargetLang)
    : null;
  const isFirstSession = shouldUseFixedFirstQuest(user, plateDayKey);
  const questKinds = useMemo(
    () =>
      composeQuestKinds(
        electedQuestKinds,
        carryOverKinds,
        Boolean(repairPlanToday),
        Boolean(goalToday),
        isFirstSession,
      ),
    [
      repairPlanToday,
      electedQuestKinds,
      carryOverKinds,
      goalToday,
      isFirstSession,
    ],
  );

  // Prepare a Goal blueprint while the learner is still reading Today’s Focus.
  // Starting the task can then route immediately instead of showing an
  // unexplained pause while the plan is generated and persisted.
  const goalBlueprintPreloadRef = useRef("");
  useEffect(() => {
    if (
      isLoadingApp ||
      !activeNpub ||
      !goalToday ||
      !questKinds.includes("goal")
    )
      return;
    const onceKey = `${activeNpub}:${resolvedTargetLang}:${plateDayKey}:${goalToday.id}`;
    if (goalBlueprintPreloadRef.current === onceKey) return;
    goalBlueprintPreloadRef.current = onceKey;
    void getOrBuildGoalBlueprint({
      npub: activeNpub,
      targetLang: resolvedTargetLang,
      supportLang: appLanguage,
      cefrLevel: repairLessonCefrLevel,
      dayKey: plateDayKey,
    }).catch(() => {
      if (goalBlueprintPreloadRef.current === onceKey) {
        goalBlueprintPreloadRef.current = "";
      }
    });
  }, [
    activeNpub,
    appLanguage,
    goalToday,
    isLoadingApp,
    plateDayKey,
    questKinds,
    repairLessonCefrLevel,
    resolvedTargetLang,
  ]);

  // Guard the current in-memory focus against account, language, or day changes.
  useEffect(() => {
    if (!isLoadingApp && !currentGoalFocus())
      useGoalFocusStore.getState().clearFocus();
    const repair = useRepairFocusStore.getState().focus;
    if (
      !isLoadingApp &&
      repair &&
      (repair.npub !== activeNpub ||
        repair.targetLang !== resolvedTargetLang ||
        repair.plan?.dayKey !== plateDayKey)
    )
      useRepairFocusStore.getState().clearFocus();
  }, [
    activeNpub,
    resolvedTargetLang,
    plateDayKey,
    isLoadingApp,
    goalToday?.id,
    goalToday?.status,
  ]);
  const plateSnapshot = useMemo(
    () =>
      getDailyPlateSnapshot(user, resolvedTargetLang, undefined, questKinds),
    [user, resolvedTargetLang, questKinds],
  );

  // Guest Passes: redeem a friend's invite once setup is done, and collect the
  // reward for the first full Today's Focus, a subscriber's gift, or what an
  // older account already earned. All of it is read from saved progress, so a
  // dropped connection only delays it.
  const focusCompleted = hasCompletedFocus({ user, plate: plateSnapshot });
  const starterEarned = hasEarnedStarter({
    user,
    plate: plateSnapshot,
    xp: subscriptionXp,
  });
  const passContext = useMemo(
    () => ({
      onboardingDone:
        onboardingDone &&
        (user?.local_npub || user?.npub || user?.id) === activeNpub,
      patreonResolved: patreonStatusResolved,
      patreonVerified: patreonSubscriptionVerified,
      hasCompletedFocus: focusCompleted,
      hasEarnedStarter: starterEarned,
    }),
    [
      activeNpub,
      focusCompleted,
      onboardingDone,
      patreonStatusResolved,
      patreonSubscriptionVerified,
      starterEarned,
      user?.id,
      user?.local_npub,
      user?.npub,
    ],
  );
  const {
    runDueAction: runDuePassAction,
    checkedAtMs: passesCheckedAtMs,
    status: passStatus,
  } = invitePasses;
  useEffect(() => {
    void runDuePassAction(passContext).then((result) => {
      if (!result) return;
      const copy = invitePassesCopy(appLanguage, passStatus);
      toast({
        title: copy(inviteErrorKey(result.failedCode)),
        status: "info",
        duration: 9000,
        isClosable: true,
        position: "top",
      });
    });
    // passesCheckedAtMs retries when the learner returns or reconnects.
  }, [
    appLanguage,
    passContext,
    passStatus,
    passesCheckedAtMs,
    runDuePassAction,
    toast,
  ]);

  // Resolve today's quest composition:
  //  • already elected today (survives refresh / dev re-rolls) → use it.
  //  • first quest ever → the fixed trio (then mark first-seen).
  //  • otherwise → auto-elect for the day: deterministic seed, neglect
  //    weighting, and yesterday's set down-weighted so days differ.
  useEffect(() => {
    const langKey = plateSnapshot.langKey;
    const dayKey = plateSnapshot.dayKey;
    if (!langKey || !dayKey) return;

    // Quest persistence is account-scoped. The old browser-wide key allowed a
    // newly created account to inherit another account's random plate and skip
    // the fixed introductory quest.
    if (!activeNpub || isLoadingApp) return;
    const currentUser = useUserStore.getState?.()?.user || user;
    if (!currentUser) return;

    if (shouldUseFixedFirstQuest(currentUser, dayKey)) {
      const kinds = DAILY_PLATE_COURSE_ORDER;
      writeQuestPlate(activeNpub, langKey, dayKey, kinds);
      setElectedQuestKinds((prev) =>
        prev.join("|") === kinds.join("|") ? prev : kinds,
      );
      if (
        !hasSeenFirstQuest(currentUser) ||
        !currentUser?.progress?.dailyQuestFirstDayKey
      ) {
        void markFirstQuestSeen(activeNpub, { stampMissingDay: true });
      }
      return;
    }

    const todays = readQuestPlateKinds(activeNpub, langKey, dayKey);
    if (todays && todays.length) {
      setElectedQuestKinds((prev) =>
        prev.join("|") === todays.join("|") ? prev : todays,
      );
      return;
    }

    let kinds;
    const previous = readQuestPlate(activeNpub);
    const avoid =
      previous && previous.langKey === langKey && Array.isArray(previous.kinds)
        ? previous.kinds
        : [];
    kinds = electDailyQuestCourses({
      available: availableQuestKinds,
      avoid,
      seed: `${activeNpub}:${langKey}:${dayKey}`,
      score: scoreForUser(currentUser, langKey),
      weights: getQuestNeglectWeights(
        currentUser,
        langKey,
        availableQuestKinds,
      ),
    });
    if (!kinds.length) kinds = DAILY_PLATE_COURSE_ORDER;

    writeQuestPlate(activeNpub, langKey, dayKey, kinds);
    setElectedQuestKinds((prev) =>
      prev.join("|") === kinds.join("|") ? prev : kinds,
    );
    // `user` intentionally omitted — read fresh via getState so this doesn't
    // re-run on every XP patch (already-elected days early-return anyway).
    // isLoadingApp IS a dep: it flips false right after setUser, re-running
    // this against the loaded doc.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    plateSnapshot.langKey,
    plateSnapshot.dayKey,
    availableQuestKinds,
    activeNpub,
    isLoadingApp,
  ]);

  // Companion brain: once per day, remove the notes the learner is done with.
  // Anything still waiting for practice stays in line.
  // Gated on a loaded user so it never runs against an empty store, and prune
  // itself only writes when it actually removed notes.
  const memoryPrunedRef = useRef("");
  useEffect(() => {
    if (isLoadingApp || !user || !activeNpub || !plateLangKey || !plateDayKey)
      return;
    const onceKey = `${plateLangKey}:${plateDayKey}`;
    if (memoryPrunedRef.current === onceKey) return;
    memoryPrunedRef.current = onceKey;
    void pruneCompanionMemory({ npub: activeNpub, targetLang: plateLangKey });
  }, [isLoadingApp, user, activeNpub, plateLangKey, plateDayKey]);

  // Companion batch — primary trigger. When today's quest clears, compose
  // TOMORROW's blueprint (manga message + AI repair) from today's captured
  // notes, so the next session is instant. Marker-first via shouldRunDailyBatch
  // (skips if already generated, even across devices) + a ref for same-tick.
  // No first-quest gate here: Day-1 completion legitimately seeds Day-2, which
  // is past-intro; the caveat is enforced at consumption, not generation.
  const blueprintCompletionRef = useRef("");
  useEffect(() => {
    if (isLoadingApp || !user || !activeNpub || !plateLangKey || !plateDayKey)
      return;
    if (!plateSnapshot.isCleared) return;
    const tomorrow = new Date(Date.now() + 86_400_000);
    const tomorrowKey = getTomorrowKey();
    if (!tomorrowKey) return;
    const currentUser = useUserStore.getState?.()?.user || user;
    if (!shouldRunDailyBatch(currentUser, plateLangKey, tomorrowKey)) return;
    const sourceNotes = getReusableMemory(currentUser, plateLangKey, tomorrow);
    if (!sourceNotes.length && !goalToday) return;
    const onceKey = `${plateLangKey}:${tomorrowKey}`;
    if (blueprintCompletionRef.current === onceKey) return;
    blueprintCompletionRef.current = onceKey;
    void runDailyBatch({
      npub: activeNpub,
      targetLang: plateLangKey,
      appLanguage,
      sourceNotes,
      targetDayKey: tomorrowKey,
      todayCleared: true,
      carryOverKinds: [],
      cefrLevel: repairLessonCefrLevel,
      now: tomorrow,
    });
  }, [
    isLoadingApp,
    user,
    activeNpub,
    plateLangKey,
    plateDayKey,
    plateSnapshot.isCleared,
    appLanguage,
    repairLessonCefrLevel,
    goalToday,
  ]);

  // Companion batch — fallback. On open, if today has no blueprint yet (the
  // completion trigger never fired — yesterday's quest went unfinished, or the
  // tab closed before it ran) and yesterday left reusable notes, compose
  // today's blueprint now. Reads yesterday's snapshot to carry over unfinished
  // kinds and flag the incomplete day (Option A). Gated past the intro quest.
  const blueprintFallbackRef = useRef("");
  useEffect(() => {
    if (isLoadingApp || !user || !activeNpub || !plateLangKey || !plateDayKey)
      return;
    const currentUser = useUserStore.getState?.()?.user || user;
    if (!isPastFirstQuest(currentUser, plateDayKey)) return;
    if (!shouldRunDailyBatch(currentUser, plateLangKey, plateDayKey)) return;
    const sourceNotes = getReusableMemory(currentUser, plateLangKey);
    if (!sourceNotes.length && !goalToday) return;
    const onceKey = `${plateLangKey}:${plateDayKey}`;
    if (blueprintFallbackRef.current === onceKey) return;
    blueprintFallbackRef.current = onceKey;

    // Did yesterday's quest get finished, and what was left unfinished?
    const yKey = getYesterdayKey();
    const yKinds = readQuestPlateKinds(activeNpub, plateLangKey, yKey) || [];
    const ySnap = yKinds.length
      ? getDailyPlateSnapshot(
          currentUser,
          plateLangKey,
          new Date(Date.now() - 86_400_000),
          yKinds,
        )
      : null;
    const yesterdayComplete = ySnap ? ySnap.isCleared : true;
    const carryOverKinds =
      !yesterdayComplete && ySnap
        ? ySnap.courses
            .filter((c) => !c.done && c.kind !== "repair")
            .map((c) => c.kind)
            .slice(0, 2)
        : [];

    void runDailyBatch({
      npub: activeNpub,
      targetLang: plateLangKey,
      appLanguage,
      sourceNotes,
      targetDayKey: plateDayKey,
      todayCleared: yesterdayComplete,
      carryOverKinds,
      cefrLevel: repairLessonCefrLevel,
    });
  }, [
    isLoadingApp,
    user,
    activeNpub,
    plateLangKey,
    plateDayKey,
    appLanguage,
    repairLessonCefrLevel,
    goalToday,
  ]);

  // Mistakes made after today's plan was written last night still get in when it
  // has room. Runs once, before any of today's repair is done, and never on a
  // day that is already cleared.
  const repairTopUpRef = useRef("");
  useEffect(() => {
    if (isLoadingApp || !user || !activeNpub || !plateLangKey || !plateDayKey)
      return;
    const onceKey = `${activeNpub}:${plateLangKey}:${plateDayKey}`;
    if (repairTopUpRef.current === onceKey) return;
    if (
      !user.companionBucketsLoaded?.[plateLangKey] ||
      getStoredBlueprint(user, plateLangKey, plateDayKey)?.status !== "ready"
    )
      return;
    repairTopUpRef.current = onceKey;
    const repairsDone =
      plateSnapshot.courses.find((course) => course.kind === "repair")?.count || 0;
    if (plateSnapshot.isCleared || repairsDone > 0) return;
    const plan = topUpRepairPlan({
      plan: getStoredRepairPlan(user, plateLangKey, plateDayKey),
      user,
      targetLang: plateLangKey,
      dayKey: plateDayKey,
    });
    if (!plan) return;
    void storeRepairPlan({
      npub: activeNpub,
      targetLang: plateLangKey,
      dayKey: plateDayKey,
      plan,
    });
  }, [
    isLoadingApp,
    user,
    activeNpub,
    plateLangKey,
    plateDayKey,
    plateSnapshot,
  ]);

  // Repair surface (a short ephemeral flashcard pass) opens over the plate —
  // last-resort fallback only; flashcards/lesson repairs launch a real
  // ephemeral lesson instead.
  const [repairModalOpen, setRepairModalOpen] = useState(false);

  const [plateSessionActive, setPlateSessionActive] = useState(false);
  plateSessionActiveRef.current = plateSessionActive;
  plateSnapshotRef.current = plateSnapshot;
  const storedPlateSessionActive = isPlateSessionFor(
    readPlateSession(activeNpub),
    plateSnapshot.langKey,
    plateSnapshot.dayKey,
  );
  const [isLaunchingPlateCourse, setIsLaunchingPlateCourse] = useState(false);

  // Capture earned XP + lesson title dispatched by Tutor right before a Focus
  // course flips to done, so the unified FocusTransitionOverlay celebrates it
  // immediately without double modals.
  useEffect(() => {
    const handleCourseReward = (event) => {
      const detail = event?.detail;
      if (!detail?.kind) return;
      lastPlateCourseRewardRef.current = {
        kind: detail.kind,
        title: typeof detail.title === "string" ? detail.title : "",
        xpEarned: Number(detail.xpEarned) || 0,
        chapterTitle:
          typeof detail.chapterTitle === "string" ? detail.chapterTitle : "",
      };
    };
    window.addEventListener("plate:courseReward", handleCourseReward);
    return () =>
      window.removeEventListener("plate:courseReward", handleCourseReward);
  }, []);

  // Pre-resolved next unlocked lesson for direct-to-moment launch in Today's
  // Focus and for the concrete "Up Next" preview on FocusTransitionOverlay.
  const nextUnlockedFocusLesson = useMemo(() => {
    const units = skillTreeInitialUnits.units;
    if (!Array.isArray(units) || units.length === 0) return null;
    return getLatestUnlockedLesson(
      units,
      userProgress?.lessons || {},
      hasCompletedSkillTreeTutorial,
      user?.proficiencyPlacements?.[resolvedTargetLang],
    );
  }, [
    skillTreeInitialUnits.units,
    userProgress?.lessons,
    hasCompletedSkillTreeTutorial,
    user?.proficiencyPlacements,
    resolvedTargetLang,
  ]);

  const nextUnlockedFocusLessonTitle = useMemo(() => {
    const raw = nextUnlockedFocusLesson?.lesson?.title;
    if (!raw) return "";
    if (typeof raw === "string") return raw;
    return raw[appLanguage] || raw.en || "";
  }, [nextUnlockedFocusLesson, appLanguage]);

  const endPlateSession = useCallback(() => {
    clearPlateSession(activeNpub);
    setPlateSessionActive(false);
  }, [activeNpub]);

  // Keep the persistent hands-free VoiceSessionConductor synced with the
  // latest Today's Focus course progress, target/support languages, and pet.
  const handsFreeVoices = handsFreeVoicesFor(
    user?.progress,
    resolvedTargetLang,
  );
  const handsFreeVoice = handsFreeVoices.voice;
  const handsFreeClassicVoice = handsFreeVoices.classicVoice;
  const handsFreePersona = handsFreePersonaFor(user?.progress, appLanguage);
  useEffect(() => {
    useHandsFreeVoiceStore.getState().updateSessionContext({
      targetLang: resolvedTargetLang,
      supportLang: appLanguage,
      cefrLevel: repairLessonCefrLevel,
      petName: user?.dailyGoalPetName || "",
      voice: handsFreeVoice,
      classicVoice: handsFreeClassicVoice,
      persona: handsFreePersona,
      courses: plateSnapshot.courses,
    });
  }, [
    resolvedTargetLang,
    appLanguage,
    repairLessonCefrLevel,
    user?.dailyGoalPetName,
    handsFreeVoice,
    handsFreeClassicVoice,
    handsFreePersona,
    plateSnapshot.courses,
  ]);

  // Restore an in-flight session on boot; drop stale ones (new day/language).
  useEffect(() => {
    const session = readPlateSession(activeNpub);
    const active = isPlateSessionFor(
      session,
      plateSnapshot.langKey,
      plateSnapshot.dayKey,
    );
    if (!active && session) clearPlateSession(activeNpub);
    setPlateSessionActive((prev) => (prev === active ? prev : active));
  }, [activeNpub, plateSnapshot.langKey, plateSnapshot.dayKey]);

  // Internal navigation used by the plate (does NOT end the guided session,
  // unlike the bottom-bar mode switcher).
  const goToSkillTreeMode = useCallback(
    (mode, options) => {
      const goalFocus = useGoalFocusStore.getState().focus;
      if (goalFocus && goalFocus.surface !== mode)
        useGoalFocusStore.getState().clearFocus();
      const repairFocus = useRepairFocusStore.getState().focus;
      if (repairFocus && repairFocus.surface !== mode)
        useRepairFocusStore.getState().clearFocus();
      if (viewMode !== "skillTree") {
        handleReturnToSkillTree();
      }
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
      setPathMode(mode, options);
    },
    [handleReturnToSkillTree, setPathMode, viewMode],
  );

  const handlePhonicsFocusUnavailable = useCallback(
    (focus) => {
      if (focus.blueprint)
        useGoalFocusStore.getState().setFocus({ ...focus, surface: "tutor" });
      else
        useRepairFocusStore.getState().setFocus({ ...focus, surface: "tutor" });
      goToSkillTreeMode("tutor");
    },
    [goToSkillTreeMode],
  );

  // Preloaded first-lesson preparation session warmed while FocusTransitionOverlay
  // is showing with next === "learn", so entering Lessons starts immediately
  // without waiting for first-question generation.
  const platePreloadedLessonRef = useRef(null);

  // Route a course to its surface — that's it. The user engages each surface
  // themselves (press connect in the Tutor, tap a lesson, start a card), so
  // the quest never auto-starts a session or picks the activity for them.
  const trackFocusTask = useCallback(
    (name, kind, step) =>
      trackEventOncePerDay(
        `${name}:${activeNpub}:${plateSnapshot.langKey}:${kind}`,
        plateSnapshot.dayKey,
        name,
        {
          mode: kind,
          targetLang: plateSnapshot.langKey,
          step,
          total: plateSnapshot.courses.length,
        },
      ),
    [activeNpub, plateSnapshot],
  );

  const navigateToPlateCourse = useCallback(
    async (kind, { requestedMode = "" } = {}) => {
      const focusTask = plateSnapshot.byKind[kind];
      if (focusTask && !focusTask.done)
        trackFocusTask("focus_task_started", kind, plateSnapshot.doneCount + 1);
      useGoalFocusStore.getState().clearFocus();
      useRepairFocusStore.getState().clearFocus();
      if (kind === "goal") {
        try {
          const blueprint = await getOrBuildGoalBlueprint({
            npub: activeNpub,
            targetLang: resolvedTargetLang,
            supportLang: appLanguage,
            cefrLevel: repairLessonCefrLevel,
            dayKey: plateDayKey,
          });
          if (!blueprint) return;
          // Async generation may finish after the learner switches language.
          const latest = useUserStore.getState().user;
          if (
            latest?.progress?.targetLang !== resolvedTargetLang ||
            activeGoalFor(latest, resolvedTargetLang)?.id !== blueprint.goalId
          )
            return;
          const bucket = latest?.learningIntelligence?.[resolvedTargetLang];
          const mode = nextGoalMode(bucket, blueprint);
          if (!mode) return;
          const routedBlueprint = { ...blueprint, mode };
          const phonicsFocusCards =
            mode === "phonics"
              ? await loadAuthoredPhonicsFocusCards({
                  targetLang: resolvedTargetLang,
                  supportLang: appLanguage,
                  blueprint: routedBlueprint,
                })
              : null;
          const surface =
            mode === "phonics" && !phonicsFocusCards?.length
              ? "tutor"
              : GOAL_SURFACES[mode];
          useGoalFocusStore.getState().setFocus({
            npub: activeNpub,
            targetLang: resolvedTargetLang,
            supportLang: appLanguage,
            surface,
            blueprint: routedBlueprint,
          });
          if (surface === "lesson")
            await handleStartLessonRef.current?.(
              buildGoalLesson(routedBlueprint),
            );
          else goToSkillTreeMode(surface);
        } catch (error) {
          toast({ title: error.message, status: "error", duration: 6000 });
        }
        return;
      }
      if (kind === "repair") {
        // Repair is a SEQUENCE of short steps — one per curated weak spot,
        // each in its own practice mode (that's why the course counts 0/N).
        // The next step = however many increments are already banked today.
        // Live-engine steps (tutor/phonics) stash the step's mini-plan as the
        // "repair focus" and route there; flashcards/lesson steps run as an
        // ephemeral lesson seeded strictly with that step's weak material.
        const stepsDone = plateSnapshot.byKind?.repair?.count || 0;
        const step = getNextRepairStep(repairPlanToday, stepsDone);
        if (step) {
          const matched = await matchGrammarCard(resolvedTargetLang, step.item?.skillTag);
          if (matched) {
            step.mode = "grammar";
            step.plan = { ...step.plan, grammarCardId: grammarExerciseForMemory(matched, step.item)?.id ?? matched.id, recommendedMode: "grammar" };
          } else if (step.mode === "grammar" || step.item?.skillTag?.startsWith("grammar:")) {
            step.mode = "lesson";
          }
          const repairPhonicsCards =
            step.mode === "phonics"
              ? await loadAuthoredPhonicsFocusCards({
                  targetLang: resolvedTargetLang,
                  supportLang: appLanguage,
                  plan: step.plan,
                })
              : null;
          const repairSurface =
            step.mode === "phonics" && !repairPhonicsCards?.length
              ? "tutor"
              : REPAIR_MODE_TO_SURFACE[step.mode];
          if (repairSurface) {
            useRepairFocusStore.getState().setFocus({
              plan: step.plan,
              mode: step.mode,
              surface: repairSurface,
              stepIndex: step.index,
              stepCount: step.stepCount,
              targetLang: resolvedTargetLang,
              supportLang: appLanguage,
              npub: activeNpub,
            });
            goToSkillTreeMode(repairSurface);
            return;
          }
          const ephemeral = buildEphemeralRepairLesson({
            plan: step.plan,
            targetLang: resolvedTargetLang,
            cefrLevel: repairLessonCefrLevel,
            dayKey: plateDayKey,
            recommendedMode: step.mode,
            stepIndex: step.index,
          });
          if (ephemeral) {
            useRepairFocusStore.getState().setFocus({
              plan: step.plan,
              mode: step.mode,
              surface: "lesson",
              stepIndex: step.index,
              stepCount: step.stepCount,
              targetLang: resolvedTargetLang,
              supportLang: appLanguage,
              npub: activeNpub,
            });
            await handleStartLessonRef.current?.(ephemeral);
            return;
          }
        }
        // No plan / no usable items → the quick card fallback.
        goToSkillTreeMode("plate");
        setRepairModalOpen(true);
        return;
      }
      if (kind === "speak") {
        goToSkillTreeMode("tutor");
        return;
      }
      if (kind === "conversation") {
        goToSkillTreeMode("conversations");
        return;
      }
      if (kind === "phonics") {
        goToSkillTreeMode("alphabet");
        return;
      }
      if (kind === "grammar" && hasGrammarDeck(resolvedTargetLang)) {
        goToSkillTreeMode("grammar");
        return;
      }
      if (kind === "review") {
        goToSkillTreeMode("flashcards");
        return;
      }
      // learn — launch directly into the next unlocked lesson (skipping the
      // Skill Tree map lobby). Falls back to the Skill Tree only when no
      // unlocked lesson can be resolved.
      if (introTutorialLevel) handleLessonLevelChange(introTutorialLevel);
      try {
        let units = skillTreeInitialUnits.units;
        if (!Array.isArray(units) || units.length === 0) {
          units = await loadMultiLevelLearningPath(
            resolvedTargetLang,
            relevantLevels,
            { introTutorialLevel },
          );
          if (Array.isArray(units) && units.length > 0) {
            setSkillTreeInitialUnits({
              key: skillTreeInitialUnitsKey,
              units,
            });
          }
        }
        const latestUnlocked = getLatestUnlockedLesson(
          units,
          userProgress?.lessons || {},
          hasCompletedSkillTreeTutorial,
          user?.proficiencyPlacements?.[resolvedTargetLang],
        );
        if (latestUnlocked?.lesson) {
          if (
            requestedMode &&
            !latestUnlocked.lesson.modes?.includes(requestedMode)
          ) {
            return {
              ok: false,
              error:
                "The next unlocked lesson doesn't offer that module. Ask the learner to open a lesson that offers it.",
            };
          }
          const preloaded = platePreloadedLessonRef.current;
          const matchingSession =
            preloaded?.session &&
            preloaded.lessonId === latestUnlocked.lesson.id
              ? preloaded.session
              : null;
          const lessonToLaunch =
            matchingSession && preloaded.enrichedLesson
              ? preloaded.enrichedLesson
              : latestUnlocked.lesson;
          const started = await handleStartLessonRef.current?.(
            lessonToLaunch,
            null,
            matchingSession,
            requestedMode,
          );
          if (started !== false) {
            if (
              matchingSession &&
              platePreloadedLessonRef.current?.session === matchingSession
            ) {
              platePreloadedLessonRef.current = null;
            }
            return requestedMode
              ? { ok: true, destination: requestedMode }
              : undefined;
          }
        }
      } catch (error) {
        console.warn("Direct focus lesson launch fallback:", error);
      }
      if (requestedMode) {
        return {
          ok: false,
          error: "No unlocked lesson offering that module could open.",
        };
      }
      goToSkillTreeMode("path");
      setScrollToLatestTrigger((prev) => prev + 1);
    },
    [
      goToSkillTreeMode,
      toast,
      repairPlanToday,
      plateSnapshot,
      trackFocusTask,
      resolvedTargetLang,
      appLanguage,
      activeNpub,
      repairLessonCefrLevel,
      plateDayKey,
      introTutorialLevel,
      handleLessonLevelChange,
      skillTreeInitialUnits.units,
      skillTreeInitialUnitsKey,
      relevantLevels,
      userProgress?.lessons,
      hasCompletedSkillTreeTutorial,
      user?.proficiencyPlacements,
    ],
  );

  const handleStartDailyPractice = async (options = {}) => {
    if (isLaunchingPlateCourse) return;
    const voiceOnlyRequested = Boolean(options?.voiceOnly);
    const next = getNextPlateCourse(plateSnapshot);
    if (!next) {
      // Plate already cleared — keep practicing with the tutor
      goToSkillTreeMode("tutor");
      return;
    }
    setIsLaunchingPlateCourse(true);
    try {
      if (voiceOnlyRequested && !useHandsFreeVoiceStore.getState().active) {
        const startsOnNativeVoice = next === "speak" || next === "conversation";
        const startedVoice = await useHandsFreeVoiceStore
          .getState()
          .startSession({
            targetLang: resolvedTargetLang,
            supportLang: appLanguage,
            cefrLevel: repairLessonCefrLevel,
            ...handsFreeVoicesFor(user?.progress, resolvedTargetLang),
            persona: handsFreePersonaFor(user?.progress, appLanguage),
            petName: user?.dailyGoalPetName || "",
            courses: plateSnapshot.courses,
            pauseMs: user?.progress?.pauseMs,
            memoryHighlight: getVoiceMemoryHighlight(user, resolvedTargetLang, {
              courses: plateSnapshot.courses,
            }),
            deferBridgeOpen: startsOnNativeVoice,
            initialYieldSurface:
              next === "conversation" ? "conversations" : "tutor",
          });
        if (!startedVoice) {
          toast({
            title: handsFreeCopy(appLanguage, "fallbackTitle"),
            description: handsFreeCopy(appLanguage, "fallbackDescription"),
            status: "info",
            duration: 4000,
          });
        }
      }
      startPlateSession(
        activeNpub,
        plateSnapshot.langKey,
        plateSnapshot.dayKey,
      );
      setPlateSessionActive(true);
      await navigateToPlateCourse(next);
    } finally {
      setIsLaunchingPlateCourse(false);
    }
  };

  const handleStartGlobalVoiceMode = useCallback(async () => {
    const store = useHandsFreeVoiceStore.getState();
    if (store.active || store.status === "connecting") return;
    // The proficiency modal (proficiencyTestOpen) is an adapter screen the
    // orchestrator hosts itself, not a live speaking surface, so it must not
    // defer the bridge (that left voice mode stuck in "yielding"). Neither is
    // the lesson Chat tab: the voice relays its goal and presses Start itself
    // (a call already running there takes the mic back on its own).
    // Turning voice on while on Tutor/Conversations never starts their call:
    // the guide stands back only when that call is already connected.
    const initialYieldSurface =
      pathMode === "conversations" ? "conversations" : "tutor";
    const onNativeVoiceSurface =
      viewMode === "skillTree" &&
      (pathMode === "tutor" || pathMode === "conversations") &&
      store.isSurfaceCallLive(initialYieldSurface);

    const started = await store.startSession({
      targetLang: resolvedTargetLang,
      supportLang: appLanguage,
      cefrLevel: repairLessonCefrLevel,
      ...handsFreeVoicesFor(user?.progress, resolvedTargetLang),
      persona: handsFreePersonaFor(user?.progress, appLanguage),
      petName: user?.dailyGoalPetName || "",
      courses: plateSnapshot.courses,
      pauseMs: user?.progress?.pauseMs,
      memoryHighlight: getVoiceMemoryHighlight(user, resolvedTargetLang, {
        courses: plateSnapshot.courses,
      }),
      deferBridgeOpen: onNativeVoiceSurface,
      initialYieldSurface,
    });
    if (!started) {
      toast({
        title: handsFreeCopy(appLanguage, "fallbackTitle"),
        description: handsFreeCopy(appLanguage, "fallbackDescription"),
        status: "info",
        duration: 4000,
      });
    }
  }, [
    appLanguage,
    pathMode,
    plateSnapshot.courses,
    repairLessonCefrLevel,
    resolvedTargetLang,
    toast,
    user,
    user?.dailyGoalPetName,
    user?.progress?.voice,
    user?.progress?.voicePersona,
    viewMode,
  ]);

  // Register app-wide Phase 2 voice tools (navigate_app, control_app,
  // manage_session_timer, get_progress_summary, list_saved_notes) so learners
  // can operate the entire app hands-free.
  useEffect(() => {
    const modals = useModalStore.getState();
    if (
      modals.tutorLessonsOpen &&
      (viewMode !== "skillTree" || pathMode !== "tutor")
    ) {
      modals.closeTutorLessons();
    }
    if (
      modals.conversationSettingsOpen &&
      (viewMode !== "skillTree" || pathMode !== "conversations")
    ) {
      modals.closeConversationSettings();
    }
    return () =>
      useHandsFreeVoiceStore.getState().clearVoicePanelChoice(pathMode);
  }, [viewMode, pathMode]);

  const isVoiceOverlayOpen = () => {
    const modals = useModalStore.getState();
    return Boolean(
      teamsOpen ||
        notesOpen ||
        settingsOpen ||
        modals.tutorLessonsOpen ||
        modals.conversationSettingsOpen ||
        helpChatDisclosure.isOpen ||
        modals.dailyGoalOpen ||
        modals.timerModalOpen,
    );
  };

  // "Close this": a panel first, and the save-your-key window once it's on top.
  const closeTopForVoice = async () => {
    const isPanel = isVoiceOverlayOpen();
    closeAllVoiceOverlays();
    if (!isPanel) await handleSaveKeyContinue();
  };

  const closeAllVoiceOverlays = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("nosabos:activity-menu", {
          detail: { action: "close" },
        }),
      );
    }
    setTeamsOpen(false);
    setNotesOpen(false);
    setSettingsOpen(false);
    setSettingsInitialTab(0);
    useModalStore.getState().closeTutorLessons();
    useModalStore.getState().closeConversationSettings();
    helpChatDisclosure.onClose();
    setDailyGoalOpen(false);
    setTimerModalOpen(false);
    setProficiencyTestOpen(false);
    setTimeUpOpen(false);
    if (typeof window !== "undefined") {
      window.__nosabosPendingPlateAction = null;
      window.dispatchEvent(
        new CustomEvent("nosabos:daily-plate-view", {
          detail: { action: "close_overlays" },
        }),
      );
    }
  };

  const globalVoiceNavRef = useRef({});
  globalVoiceNavRef.current = {
    navigateApp: async (destination) => {
      if (
        destination !== "menu" &&
        destination !== "modes" &&
        typeof window !== "undefined"
      ) {
        window.dispatchEvent(
          new CustomEvent("nosabos:activity-menu", {
            detail: { action: "close" },
          }),
        );
      }
      const wasFlashcardPracticeOpen = Boolean(
        useModalStore.getState().flashcardPracticeOpen,
      );
      const wasRepairActive = Boolean(
        repairModalOpen ||
        useRepairFocusStore.getState().focus ||
        (viewMode === "lesson" && activeLesson?.isRepair),
      );
      const wasGoalActive = Boolean(
        useGoalFocusStore.getState().focus ||
        (viewMode === "lesson" && activeLesson?.isGoal),
      );
      if (
        destination !== "menu" &&
        destination !== "modes" &&
        destination !== "teams" &&
        destination !== "settings" &&
        destination !== "settings_account" &&
        destination !== "settings_subscription" &&
        destination !== "tutor_lessons" &&
        destination !== "conversation_settings" &&
        destination !== "notes" &&
        destination !== "repairs" &&
        destination !== "goals" &&
        destination !== "journey" &&
        destination !== "activity" &&
        destination !== "companion" &&
        destination !== "edit_companion" &&
        destination !== "achievements" &&
        destination !== "help" &&
        destination !== "daily_goal" &&
        destination !== "session_timer" &&
        destination !== "close_overlays"
      ) {
        useModalStore.getState().closeFlashcardPractice?.();
        useModalStore.getState().closeGrammarPractice();
        setRepairModalOpen(false);
        setPlateCelebration(null);
        leaveSaveKey();
      } else if (destination === "menu" || destination === "modes") {
        // The menu would open behind it.
        leaveSaveKey();
      }
      switch (destination) {
        case "next_task": {
          const courses = Array.isArray(plateSnapshot.courses)
            ? plateSnapshot.courses
            : [];
          const currentCourseKind = wasRepairActive
            ? "repair"
            : wasGoalActive
              ? "goal"
              : pathMode === "grammar" && viewMode === "skillTree" ? "grammar"
              : wasFlashcardPracticeOpen || pathMode === "flashcards"
                ? "review"
                : viewMode === "lesson"
                  ? "learn"
                  : pathMode === "tutor"
                    ? "speak"
                    : pathMode === "conversations"
                      ? "conversation"
                      : pathMode === "alphabet"
                        ? "phonics"
                        : pathMode === "path"
                          ? "learn"
                          : null;
          const currentIdx = currentCourseKind
            ? courses.findIndex((c) => c.kind === currentCourseKind)
            : -1;
          // Prefer the next incomplete course AFTER the current one (wrapping around)
          let nextCourse = null;
          if (courses.length) {
            for (let step = 1; step <= courses.length; step += 1) {
              const candidate =
                courses[(currentIdx + step + courses.length) % courses.length];
              if (
                candidate &&
                !candidate.done &&
                candidate.kind !== currentCourseKind
              ) {
                nextCourse = candidate.kind;
                break;
              }
            }
            if (!nextCourse) {
              for (let step = 1; step <= courses.length; step += 1) {
                const candidate =
                  courses[
                    (currentIdx + step + courses.length) % courses.length
                  ];
                if (candidate && candidate.kind !== currentCourseKind) {
                  nextCourse = candidate.kind;
                  break;
                }
              }
            }
          }
          if (nextCourse) {
            await navigateToPlateCourse(nextCourse);
            return { ok: true, destination: nextCourse };
          }
          useGoalFocusStore.getState().clearFocus();
          useRepairFocusStore.getState().clearFocus();
          goToSkillTreeMode("plate");
          return { ok: true, destination: "home" };
        }
        case "home":
          useGoalFocusStore.getState().clearFocus();
          useRepairFocusStore.getState().clearFocus();
          goToSkillTreeMode("plate");
          return { ok: true, destination: "home" };
        case "start_daily_focus":
          await handleStartDailyPractice({ voiceOnly: true });
          return { ok: true, destination: "start_daily_focus" };
        case "start_repair": {
          const hasRepairCourse =
            (plateSnapshot.courses || []).some((c) => c.kind === "repair") ||
            getCompanionNotes(user, resolvedTargetLang).length > 0;
          if (!hasRepairCourse) {
            return {
              ok: false,
              error:
                "You don't have any saved repairs queued right now. Your companion captures weak spots as you practice!",
            };
          }
          await navigateToPlateCourse("repair");
          return { ok: true, destination: "start_repair" };
        }
        case "start_goal": {
          const goal = activeGoalFor(user, resolvedTargetLang);
          if (!goal?.text) {
            return {
              ok: false,
              error:
                "You don't have a personal learning goal set yet. Tell me what you want to work toward and I'll set it for you!",
            };
          }
          await navigateToPlateCourse("goal");
          return { ok: true, destination: "start_goal" };
        }
        case "lessons":
          goToSkillTreeMode("path");
          return { ok: true, destination: "lessons" };
        case "tutor_lessons":
          if (viewMode !== "skillTree" || pathMode !== "tutor")
            goToSkillTreeMode("tutor");
          useModalStore.getState().openTutorLessons();
          return { ok: true, destination, message: "Opened Tutor lessons." };
        case "next_lesson":
          await navigateToPlateCourse("learn");
          return { ok: true, destination: "next_lesson" };
        case "flashcards":
          goToSkillTreeMode("flashcards");
          return { ok: true, destination: "flashcards" };
        case "tutor":
          goToSkillTreeMode("tutor");
          return { ok: true, destination: "tutor" };
        case "conversations":
        case "start_conversation":
          if (viewMode !== "skillTree" || pathMode !== "conversations") {
            goToSkillTreeMode("conversations", {
              autoStart: destination === "start_conversation",
            });
          }
          return {
            ok: true,
            destination: "conversations",
            message: "Opened Conversations.",
          };
        case "phonics":
          if (!ALPHABET_LANGS.includes(resolvedTargetLang)) {
            return {
              ok: false,
              error: "Phonics is unavailable for this learning language.",
            };
          }
          goToSkillTreeMode("alphabet");
          return { ok: true, destination: "phonics" };
        case "vocabulary":
        case "grammar":
        case "reading":
        case "stories":
        case "chat":
        case "game": {
          const targetTab = destination === "chat" ? "realtime" : destination;
          if (viewMode !== "lesson" || !activeTabs.includes(targetTab)) {
            if (targetTab === "vocabulary" || (targetTab === "grammar" && hasGrammarDeck(resolvedTargetLang))) {
              const mode = targetTab === "grammar" ? "grammar" : "flashcards";
              goToSkillTreeMode(mode);
              return { ok: true, destination: mode };
            }
          }
          if (viewMode === "lesson") {
            if (!activeTabs.includes(targetTab)) {
              return {
                ok: false,
                error: "This lesson doesn't offer that module.",
              };
            }
            setCurrentTab(targetTab);
            return { ok: true, destination: targetTab };
          }
          return navigateToPlateCourse("learn", { requestedMode: targetTab });
        }
        case "notes":
          setMemoryInitialTab("notes");
          setMemoryTabNonce((n) => n + 1);
          setNotesOpen(true);
          return {
            ok: true,
            destination: "notes",
            message: "Opened your Notes tab.",
          };
        case "repairs":
          setMemoryInitialTab("repairs");
          setMemoryTabNonce((n) => n + 1);
          setNotesOpen(true);
          return {
            ok: true,
            destination: "repairs",
            message: "Opened your Repairs tab.",
          };
        case "goals": {
          const goal = activeGoalFor(user, resolvedTargetLang);
          setMemoryInitialTab(goal?.text ? "goals" : "repairs");
          setMemoryTabNonce((n) => n + 1);
          setNotesOpen(true);
          if (goal?.text) {
            return {
              ok: true,
              destination: "goals",
              hasGoal: true,
              goalText: goal.text,
              message: `Opened your Goals tab. Your active learning goal is: "${goal.text}".`,
            };
          }
          return {
            ok: true,
            destination: "goals",
            hasGoal: false,
            message: "You don't have a personal learning goal set yet.",
            instruction:
              "Let the learner know they don't have a personal learning goal set yet and invite them to say what they want to work toward so you can set it using control_app('set_learning_goal').",
          };
        }
        case "journey":
          setMemoryInitialTab("journey");
          setMemoryTabNonce((n) => n + 1);
          setNotesOpen(true);
          return {
            ok: true,
            destination: "journey",
            message: "Opened your Voice Journey tab.",
          };
        case "activity": {
          closeAllVoiceOverlays();
          useModalStore.getState().closeFlashcardPractice?.();
          useModalStore.getState().closeGrammarPractice();
          const alreadyOnPlate =
            viewMode === "skillTree" && pathMode === "plate";
          if (!alreadyOnPlate) {
            if (typeof window !== "undefined") {
              window.__nosabosPendingPlateAction = "show_activity";
            }
            goToSkillTreeMode("plate");
          } else if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("nosabos:daily-plate-view", {
                detail: { action: "show_activity" },
              }),
            );
          }
          return {
            ok: true,
            destination: "activity",
            message: "Showing your Daily Activity heatmap.",
          };
        }
        case "companion": {
          closeAllVoiceOverlays();
          useModalStore.getState().closeFlashcardPractice?.();
          useModalStore.getState().closeGrammarPractice();
          const alreadyOnPlate =
            viewMode === "skillTree" && pathMode === "plate";
          if (!alreadyOnPlate) {
            if (typeof window !== "undefined") {
              window.__nosabosPendingPlateAction = "hide_activity";
            }
            goToSkillTreeMode("plate");
          } else if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("nosabos:daily-plate-view", {
                detail: { action: "hide_activity" },
              }),
            );
          }
          return {
            ok: true,
            destination: "companion",
            message: "Switched back to your companion view.",
          };
        }
        case "edit_companion": {
          closeAllVoiceOverlays();
          useModalStore.getState().closeFlashcardPractice?.();
          useModalStore.getState().closeGrammarPractice();
          const alreadyOnPlate =
            viewMode === "skillTree" && pathMode === "plate";
          if (!alreadyOnPlate) {
            if (typeof window !== "undefined") {
              window.__nosabosPendingPlateAction = "edit_companion";
            }
            goToSkillTreeMode("plate");
          } else if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("nosabos:daily-plate-view", {
                detail: { action: "edit_companion" },
              }),
            );
          }
          return {
            ok: true,
            destination: "edit_companion",
            message: "Opened the Edit Companion modal.",
          };
        }
        case "achievements": {
          closeAllVoiceOverlays();
          useModalStore.getState().closeFlashcardPractice?.();
          useModalStore.getState().closeGrammarPractice();
          const alreadyOnPlate =
            viewMode === "skillTree" && pathMode === "plate";
          if (!alreadyOnPlate) {
            if (typeof window !== "undefined") {
              window.__nosabosPendingPlateAction = "open_achievements";
            }
            goToSkillTreeMode("plate");
          } else if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("nosabos:daily-plate-view", {
                detail: { action: "open_achievements" },
              }),
            );
          }
          return {
            ok: true,
            destination: "achievements",
            message: "Opened your Achievements.",
          };
        }
        case "teams":
          setTeamsOpen(true);
          return {
            ok: true,
            destination: "teams",
            message: "Opened the Teams drawer.",
          };
        case "settings":
          setSubscriptionDrawerRequested(false);
          setSettingsInitialTab(0);
          setSettingsTabNonce((n) => n + 1);
          setSettingsOpen(true);
          return {
            ok: true,
            destination: "settings",
            message: "Opened Settings.",
          };
        case "conversation_settings":
          if (viewMode !== "skillTree" || pathMode !== "conversations")
            goToSkillTreeMode("conversations", { autoStart: false });
          useModalStore.getState().openConversationSettings();
          return {
            ok: true,
            destination,
            message: "Opened Conversation settings.",
          };
        case "settings_account":
          setSubscriptionDrawerRequested(false);
          setSettingsInitialTab(1);
          setSettingsTabNonce((n) => n + 1);
          setSettingsOpen(true);
          return {
            ok: true,
            destination: "settings_account",
            message: "Opened Account settings.",
          };
        case "settings_subscription":
          setSubscriptionDrawerRequested(false);
          setSettingsInitialTab(2);
          setSettingsTabNonce((n) => n + 1);
          setSettingsOpen(true);
          return {
            ok: true,
            destination: "settings_subscription",
            message: "Opened Subscription settings.",
          };
        case "help":
          helpChatDisclosure.onOpen();
          return {
            ok: true,
            destination: "help",
            message: "Opened Help Chat.",
          };
        case "daily_goal":
          setDailyGoalOpen(true, true);
          return {
            ok: true,
            destination: "daily_goal",
            message: "Opened Goal Manager.",
          };
        case "session_timer":
          setTimerModalImmediateBody(false);
          setTimerModalOpen(true);
          return {
            ok: true,
            destination: "session_timer",
            message: "Opened Session Timer.",
          };
        case "menu":
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("nosabos:activity-menu", {
                detail: { action: "open", view: "actions" },
              }),
            );
          }
          return {
            ok: true,
            destination: "menu",
            message: "Opened the bottom menu.",
          };
        case "modes":
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("nosabos:activity-menu", {
                detail: { action: "open", view: "modes" },
              }),
            );
          }
          return {
            ok: true,
            destination: "modes",
            message: "Opened the Modes menu.",
          };
        case "close_overlays":
          await closeTopForVoice();
          return {
            ok: true,
            destination: "close_overlays",
            message: "Closed the open panel.",
          };
        case "proficiency":
          setProficiencyModalDismissible(true);
          setProficiencyTestOpen(true);
          return { ok: true, destination: "proficiency" };
        case "citizenship":
          navigate("/citizenship");
          return { ok: true, destination: "citizenship" };
        case "back":
          if (isVoiceOverlayOpen()) {
            closeAllVoiceOverlays();
            return {
              ok: true,
              destination: "close_overlays",
              message: "Closed the open panel.",
            };
          }
          if (viewMode === "lesson") {
            handleReturnToSkillTree();
          } else {
            goToSkillTreeMode("plate");
          }
          return { ok: true, destination: "back" };
        default:
          return { ok: false, error: `Cannot navigate to '${destination}'.` };
      }
    },
    controlApp: async (args = {}) => {
      const action = canonicalControlAction(args.action);
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("nosabos:activity-menu", {
            detail: { action: "close" },
          }),
        );
      }
      switch (action) {
        case "set_theme": {
          const requested = String(args.theme || "toggle").toLowerCase();
          const nextMode =
            requested === "light" || requested === "dark"
              ? requested
              : themeMode === "light"
                ? "dark"
                : "light";
          useThemeStore.getState().syncThemeMode(nextMode);
          return {
            ok: true,
            action: "set_theme",
            theme: nextMode,
            message: `Switched to ${nextMode} mode.`,
          };
        }
        case "set_sound_effects": {
          const nextEnabled =
            typeof args.enabled === "boolean" ? args.enabled : !soundEnabled;
          handleSoundEnabledChange(nextEnabled);
          return {
            ok: true,
            action: "set_sound_effects",
            enabled: nextEnabled,
            message: nextEnabled
              ? "Sound effects turned on."
              : "Sound effects muted.",
          };
        }
        case "set_volume": {
          // 0 is a valid request (mute); only a missing/invalid value
          // falls back to 70%.
          const requestedVolume =
            args.volume === null ||
            args.volume === undefined ||
            args.volume === ""
              ? NaN
              : Number(args.volume);
          const pct = Math.max(
            0,
            Math.min(
              100,
              Math.round(
                Number.isFinite(requestedVolume) ? requestedVolume : 70,
              ),
            ),
          );
          const nextTutorVol = Math.max(0, Math.min(4, (pct / 100) * 2));
          handleVolumeChange(pct);
          handleVolumeSave(pct);
          handleTutorVolumeChange(nextTutorVol);
          handleTutorVolumeSave(nextTutorVol);
          return {
            ok: true,
            action: "set_volume",
            volume: pct,
            message: `Set volume to ${pct}%.`,
          };
        }
        case "customize_companion": {
          const currentName = String(user?.dailyGoalPetName || "").trim();
          const nextName =
            typeof args.petName === "string" && args.petName.trim()
              ? args.petName.trim().slice(0, 24)
              : currentName;
          let nextType = dailyGoalPetType;
          if (typeof args.petType === "string" && args.petType.trim()) {
            const requestedRaw = args.petType.trim().toLowerCase();
            if (!PET_TYPES.includes(requestedRaw)) {
              return {
                ok: false,
                error: `Unknown companion type '${args.petType}'. Available types: ${PET_TYPES.join(", ")}.`,
              };
            }
            if (!isPetTypeUnlocked(requestedRaw, companionLevel)) {
              const needed = getPetUnlockLevel(requestedRaw);
              const unlocked = PET_TYPES.filter((t) =>
                isPetTypeUnlocked(t, companionLevel),
              );
              return {
                ok: false,
                locked: true,
                error: `${requestedRaw} unlocks at Companion Level ${needed} (currently Level ${companionLevel}). Unlocked companions right now: ${unlocked.join(", ")}.`,
              };
            }
            nextType = normalizePetType(requestedRaw);
          }
          handleCustomizePet({ name: nextName, petType: nextType });
          closeAllVoiceOverlays();
          return {
            ok: true,
            action: "customize_companion",
            petName: nextName,
            petType: nextType,
            message:
              nextName && nextName !== currentName
                ? `Updated your companion to ${nextName} (${nextType}).`
                : `Updated your companion to ${nextType}.`,
          };
        }
        case "set_daily_goal": {
          const xp = Math.max(
            10,
            Math.min(1000, Math.round(Number(args.dailyGoalXp) || 100)),
          );
          handleDailyGoalSave(xp);
          return {
            ok: true,
            action: "set_daily_goal",
            dailyGoalXp: xp,
            message: `Saved your daily goal as ${xp} XP.`,
          };
        }
        case "set_target_language": {
          const langAliases = {
            english: "en",
            spanish: "es",
            espanol: "es",
            portuguese: "pt",
            french: "fr",
            italian: "it",
            german: "de",
            japanese: "ja",
            chinese: "zh",
            mandarin: "zh",
            russian: "ru",
            arabic: "ar",
            hindi: "hi",
            dutch: "nl",
            polish: "pl",
            greek: "el",
            irish: "ga",
            nahuatl: "nah",
            maya: "yua",
            "yucatec maya": "yua",
          };
          const rawCode = String(args.targetLang || "")
            .trim()
            .toLowerCase();
          const code = langAliases[rawCode] || rawCode;
          if (!code) {
            return { ok: false, error: "Specify a target language code." };
          }
          void saveGlobalSettings({ targetLang: code }).catch((err) =>
            console.warn(
              "[hands-free-voice] target language sync failed:",
              err,
            ),
          );
          return {
            ok: true,
            action: "set_target_language",
            targetLang: code,
            message: `Switched your learning language to ${code}.`,
          };
        }
        case "set_support_language": {
          const supportAliases = {
            english: "en",
            spanish: "es",
            espanol: "es",
            portuguese: "pt",
            french: "fr",
            italian: "it",
            german: "de",
            japanese: "ja",
            chinese: "zh",
            mandarin: "zh",
            russian: "ru",
            arabic: "ar",
            hindi: "hi",
          };
          const rawSupport = String(args.supportLang || "")
            .trim()
            .toLowerCase();
          const mapped = supportAliases[rawSupport] || rawSupport;
          if (!mapped) {
            return { ok: false, error: "Specify a support/app language." };
          }
          const normalized = normalizeSupportLanguage(
            mapped,
            DEFAULT_SUPPORT_LANGUAGE,
          );
          onSupportLangChange(normalized, {
            afterApply: () => {
              void saveGlobalSettings({ supportLang: normalized }).catch(
                (err) =>
                  console.warn(
                    "[hands-free-voice] support language sync failed:",
                    err,
                  ),
              );
              useHandsFreeVoiceStore
                .getState()
                .updateSessionContext?.({ supportLang: normalized });
            },
          });
          return {
            ok: true,
            action: "set_support_language",
            supportLang: normalized,
            message: `Switched the app and support language to ${normalized}.`,
          };
        }
        case "browse_level": {
          // Phonics open (or named): its own level picker takes the tap.
          const phonicsBrowse = browsePhonicsLevelByVoice({
            level: args.level,
            mode: args.mode,
          });
          if (phonicsBrowse) return phonicsBrowse;
          // Navigation only: move a skill tree to a level the learner has
          // unlocked. Never touches their proficiency level or Score.
          const levelIndex = (level) => CEFR_LEVELS.indexOf(level);
          const tutorEarned =
            user?.progress?.tutorUnlockedLevels?.[normalizedTargetLang];
          const browse = resolveVoiceLevelBrowse({
            level: args.level,
            mode: args.mode,
            pathMode,
            allUnlocked: isTestUnlockActive,
            ceilings: {
              lessons: currentLessonLevel,
              flashcards: currentFlashcardLevel,
              grammar: hasGrammarDeck(resolvedTargetLang) ? grammarCourse.current : "",
              // Tutor's ceiling mirrors SkillTree's maxProficiencyLevel.
              tutor:
                CEFR_LEVELS[
                  Math.max(
                    0,
                    levelIndex(currentLessonLevel),
                    levelIndex(currentFlashcardLevel),
                    levelIndex(tutorEarned),
                  )
                ],
            },
          });
          if (!browse.ok) return browse;
          const { level: normalizedLevel, place } = browse;
          const placeName = place === "tutor" ? "the tutor" : place;
          if (place === "lessons") handleLessonLevelChange(normalizedLevel);
          if (place === "grammar") changeGrammarLevel(normalizedLevel);
          if (place === "flashcards")
            handleFlashcardLevelChange(normalizedLevel);
          if (place === "tutor") {
            // Tutor keeps its own level: store it for a fresh mount and tell
            // a mounted Tutor to switch and show its skill tree.
            try {
              window.localStorage.setItem(
                `tutorPathLevel:${String(normalizedTargetLang || "es").toLowerCase()}`,
                normalizedLevel,
              );
            } catch {
              /* storage blocked: a mounted Tutor still gets the event below */
            }
          }
          if (pathMode !== browse.pathMode || viewMode !== "skillTree") {
            goToSkillTreeMode(browse.pathMode);
          }
          if (place === "tutor" && typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("nosabos:tutor-level", {
                detail: { level: normalizedLevel },
              }),
            );
          }
          return {
            ok: true,
            action: "browse_level",
            level: normalizedLevel,
            place,
            message: `Showing ${normalizedLevel} in ${placeName}.`,
          };
        }
        case "set_learning_goal": {
          const goalText = String(args.goalText || args.message || "")
            .trim()
            .slice(0, 180);
          if (!goalText) {
            return {
              ok: false,
              error: "Tell me what personal learning goal you'd like to set.",
            };
          }
          const npub = resolveNpub();
          if (!npub) {
            return {
              ok: false,
              error: "Sign in to save a personal learning goal.",
            };
          }
          await saveLearningGoal({
            npub,
            targetLang: resolvedTargetLang,
            text: goalText,
            status: "active",
          });
          return {
            ok: true,
            action: "set_learning_goal",
            goalText,
            message: `Saved your personal learning goal: "${goalText}".`,
          };
        }
        case "clear_learning_goal": {
          const npub = resolveNpub();
          if (!npub) {
            return {
              ok: false,
              error: "Sign in to manage your learning goal.",
            };
          }
          // Empty text archives the current goal as "cleared" (changeGoal
          // never treats a cleared goal as achieved).
          await saveLearningGoal({
            npub,
            targetLang: resolvedTargetLang,
            text: "",
          });
          return {
            ok: true,
            action: "clear_learning_goal",
            message: "Cleared your personal learning goal.",
          };
        }
        case "get_learning_goal": {
          const goal = activeGoalFor(user, resolvedTargetLang);
          if (!goal?.text) {
            return {
              ok: true,
              action: "get_learning_goal",
              hasGoal: false,
              message: "You don't have a personal learning goal set yet.",
            };
          }
          return {
            ok: true,
            action: "get_learning_goal",
            hasGoal: true,
            goalText: goal.text,
            status: goal.status || "active",
            message: `Your current personal learning goal is: "${goal.text}".`,
          };
        }
        case "set_tutor_voice": {
          const requested = String(args.voice || "").trim();
          const key = requested.toLowerCase();
          // Same list as the settings picker: the practice language's Gemini 4
          // Live voices (saved per language), or the classic / OpenAI voices.
          const usesLanguageVoices =
            usesPracticeLanguageVoices(resolvedTargetLang);
          const options = usesLanguageVoices
            ? getPracticeLanguageVoiceOptions(resolvedTargetLang)
            : getTutorVoiceOptions();
          const names = options.map((o) => o.label);
          const picked = !key
            ? null
            : usesLanguageVoices
              ? findPracticeLanguageVoice(requested, resolvedTargetLang)
              : options.find(
                  (o) =>
                    o.value.toLowerCase() === key ||
                    o.label.toLowerCase() === key,
                );
          if (!picked) {
            return {
              ok: false,
              availableVoices: names,
              error: requested
                ? `No tutor voice named "${requested}". Available voices: ${names.join(", ")}.`
                : `Specify a tutor voice. Available voices: ${names.join(", ")}.`,
            };
          }
          const currentProgress = useUserStore.getState().user?.progress || {};
          const progressPatch = usesLanguageVoices
            ? {
                tutorVoiceByLang: {
                  ...(currentProgress.tutorVoiceByLang || {}),
                  [resolvedTargetLang]: picked.value,
                },
              }
            : { tutorVoice: normalizeTutorVoice(picked.value) };
          void saveGlobalSettings(
            usesLanguageVoices
              ? { tutorVoiceByLang: { [resolvedTargetLang]: picked.value } }
              : progressPatch,
          ).catch((err) =>
            console.warn("[hands-free-voice] tutor voice sync failed:", err),
          );
          useHandsFreeVoiceStore
            .getState()
            .updateSessionContext?.(
              handsFreeVoicesFor(
                { ...currentProgress, ...progressPatch },
                resolvedTargetLang,
              ),
            );
          return {
            ok: true,
            action: "set_tutor_voice",
            voice: picked.label,
            voiceId: picked.value,
            message: `Switched your tutor voice to ${picked.label}.`,
          };
        }
        case "set_tutor_persona": {
          const persona = String(args.persona || args.message || "")
            .trim()
            .slice(0, 240);
          if (!persona) {
            return {
              ok: false,
              error: "Describe the personality you want for your tutor.",
            };
          }
          void saveGlobalSettings({ tutorVoicePersona: persona }).catch((err) =>
            console.warn("[hands-free-voice] tutor persona sync failed:", err),
          );
          useHandsFreeVoiceStore.getState().updateSessionContext?.({ persona });
          return {
            ok: true,
            action: "set_tutor_persona",
            persona,
            message: `Updated your tutor personality to: ${persona}.`,
          };
        }
        case "set_translations": {
          const nextEnabled =
            typeof args.enabled === "boolean"
              ? args.enabled
              : !showTranslationsEnabled;
          void saveGlobalSettings({ showTranslations: nextEnabled }).catch(
            (err) =>
              console.warn("[hands-free-voice] translations sync failed:", err),
          );
          return {
            ok: true,
            action: "set_translations",
            enabled: nextEnabled,
            message: nextEnabled
              ? "Turned translations on."
              : "Turned translations off.",
          };
        }
        case "set_pronunciation_practice": {
          const currentPron = Boolean(user?.progress?.practicePronunciation);
          const nextEnabled =
            typeof args.enabled === "boolean" ? args.enabled : !currentPron;
          void saveGlobalSettings({ practicePronunciation: nextEnabled }).catch(
            (err) =>
              console.warn(
                "[hands-free-voice] pronunciation practice sync failed:",
                err,
              ),
          );
          return {
            ok: true,
            action: "set_pronunciation_practice",
            enabled: nextEnabled,
            message: nextEnabled
              ? "Turned pronunciation practice on."
              : "Turned pronunciation practice off.",
          };
        }
        case "set_pause_time": {
          const rawVal = Number(args.pauseMs);
          if (!Number.isFinite(rawVal) || rawVal <= 0) {
            return {
              ok: false,
              error:
                "Specify a pause duration between 200 and 4000 milliseconds (or 1 to 4 seconds).",
            };
          }
          const ms =
            rawVal <= 10 ? Math.round(rawVal * 1000) : Math.round(rawVal);
          const clamped = Math.max(
            200,
            Math.min(4000, Math.round(ms / 100) * 100),
          );
          void saveGlobalSettings({ pauseMs: clamped }).catch((err) =>
            console.warn("[hands-free-voice] pause time sync failed:", err),
          );
          return {
            ok: true,
            action: "set_pause_time",
            pauseMs: clamped,
            message: `Set tutor pause time to ${(clamped / 1000).toFixed(1)} seconds.`,
          };
        }
        case "list_repairs": {
          const repairs = getCompanionNotes(user, resolvedTargetLang) || [];
          return {
            ok: true,
            action: "list_repairs",
            count: repairs.length,
            repairs: repairs.slice(0, 8).map((note) => ({
              concept: cleanMemoryConceptForSupportLanguage(
                note.concept,
                appLanguage,
              ),
              correction: note.correction || note.expectedAnswer || "",
              tip: [note.mistake, note.tip].filter(Boolean).join(" "),
              status: note.status || "captured",
              sourceMode: note.sourceMode || "",
            })),
            message:
              repairs.length === 0
                ? "You have no saved repairs right now — clean slate!"
                : `Found ${repairs.length} saved repair item(s).`,
          };
        }
        case "delete_note": {
          const allNotes = useNotesStore.getState().notes || [];
          const langNotes = allNotes.filter(
            (n) => !n.targetLang || n.targetLang === resolvedTargetLang,
          );
          if (!langNotes.length) {
            return {
              ok: false,
              error: "You don't have any saved notes to delete.",
            };
          }
          const noteTitle = (n) =>
            typeof n.lessonTitle === "string"
              ? n.lessonTitle
              : n.lessonTitle?.[appLanguage] || n.lessonTitle?.en || "";
          const recentChoices = langNotes.slice(0, 5).map((n, i) => ({
            index: i,
            title: noteTitle(n),
            example: n.example || "",
          }));
          const rawIndex = args.noteIndex;
          const hasIndex =
            rawIndex !== undefined &&
            rawIndex !== null &&
            rawIndex !== "" &&
            Number.isInteger(Number(rawIndex));
          const query =
            typeof args.noteQuery === "string"
              ? args.noteQuery.trim().toLowerCase()
              : "";
          let target = null;
          if (query) {
            target = langNotes.find(
              (n) =>
                noteTitle(n).toLowerCase().includes(query) ||
                String(n.example || "")
                  .toLowerCase()
                  .includes(query) ||
                String(n.summary || "")
                  .toLowerCase()
                  .includes(query),
            );
            // Never fall back to some other note when the description doesn't
            // match: deleting the wrong note is unrecoverable.
            if (!target) {
              return {
                ok: false,
                error: `No saved note matches "${args.noteQuery}". Nothing was deleted. Ask which note they mean.`,
                recentNotes: recentChoices,
              };
            }
          } else if (hasIndex) {
            const idx = Number(rawIndex);
            if (idx < 0 || idx >= langNotes.length) {
              return {
                ok: false,
                error: `There is no note number ${idx + 1}. Nothing was deleted.`,
                recentNotes: recentChoices,
              };
            }
            target = langNotes[idx];
          } else {
            return {
              ok: false,
              error:
                "Ask the learner which note to delete (by its word or phrase). Nothing was deleted.",
              recentNotes: recentChoices,
            };
          }
          const title = noteTitle(target) || "Note";
          if (args.dryRun) {
            return {
              ok: true,
              action: "delete_note",
              dryRun: true,
              deletedTitle: title,
              deletedExample: target.example || "",
            };
          }
          useNotesStore.getState().removeNote(target.id);
          return {
            ok: true,
            action: "delete_note",
            deletedTitle: title,
            deletedExample: target.example || "",
            remainingCount: Math.max(0, langNotes.length - 1),
            message: `Deleted your note "${target.example || title}".`,
          };
        }
        case "play_note_audio": {
          const allNotes = useNotesStore.getState().notes || [];
          const langNotes = allNotes.filter(
            (n) => !n.targetLang || n.targetLang === resolvedTargetLang,
          );
          if (!langNotes.length) {
            return {
              ok: false,
              error: "You don't have any saved notes to play.",
            };
          }
          let target = null;
          if (typeof args.noteQuery === "string" && args.noteQuery.trim()) {
            const q = args.noteQuery.trim().toLowerCase();
            target = langNotes.find((n) => {
              const title =
                typeof n.lessonTitle === "string"
                  ? n.lessonTitle
                  : n.lessonTitle?.[appLanguage] || n.lessonTitle?.en || "";
              return (
                title.toLowerCase().includes(q) ||
                String(n.example || "")
                  .toLowerCase()
                  .includes(q) ||
                String(n.summary || "")
                  .toLowerCase()
                  .includes(q)
              );
            });
          }
          if (!target) {
            const idx = Number.isInteger(Number(args.noteIndex))
              ? Math.max(
                  0,
                  Math.min(langNotes.length - 1, Number(args.noteIndex)),
                )
              : 0;
            target = langNotes[idx];
          }
          setNotesDrawerMounted(true);
          setMemoryInitialTab("notes");
          setMemoryTabNonce((n) => n + 1);
          setNotesOpen(true);
          const payload = { action: "play_note", noteId: target.id };
          if (typeof window !== "undefined") {
            window.__nosabosPendingMemoryAction = payload;
            window.dispatchEvent(
              new CustomEvent("nosabos:memory-action", { detail: payload }),
            );
          }
          return {
            ok: true,
            action: "play_note_audio",
            example: target.example || "",
            message: `Playing audio for "${target.example || "your saved note"}".`,
            instruction:
              "Keep your confirmation very short (e.g. 'Playing that note now.') so the note audio can play clearly.",
          };
        }
        case "list_achievements": {
          const { npub: effectiveNpub } = resolveEffectiveIdentity(activeNpub);
          const unlockedMap = getStoredAchievements(effectiveNpub) || {};
          const locale = normalizeAchievementLocale(appLanguage);
          const piyaliItems = SORTED_ACHIEVEMENTS.filter(
            (item) => item.source === "nosabos" || item.source === "shared",
          );
          const unlockedItems = piyaliItems
            .filter((item) => Boolean(unlockedMap[item.id]))
            .sort(
              (a, b) =>
                (unlockedMap[b.id]?.unlockedAt || 0) -
                (unlockedMap[a.id]?.unlockedAt || 0),
            );
          const pct = piyaliItems.length
            ? Math.round((unlockedItems.length / piyaliItems.length) * 100)
            : 0;
          return {
            ok: true,
            action: "list_achievements",
            unlockedCount: unlockedItems.length,
            totalCount: piyaliItems.length,
            percentComplete: pct,
            recentUnlocked: unlockedItems.slice(0, 6).map((item) => {
              const loc = localizeAchievement(item, locale);
              return loc.title || item.id;
            }),
            message: `You've unlocked ${unlockedItems.length} of ${piyaliItems.length} achievements (${pct}%).`,
          };
        }
        case "voice_journey": {
          const jAction = String(args.journeyAction || "list")
            .trim()
            .toLowerCase();
          const journey = journeyResource?.data || {};
          const sessionCount = journeySessionCount(journey);
          const recordings = journey.recordings || {};
          const savedMilestones = JOURNEY_MILESTONES.filter((n) =>
            Boolean(recordings[n]),
          );
          const readyMilestones = JOURNEY_MILESTONES.filter((n) =>
            canRecordJourneyMilestone(journey, n),
          );
          const nextLocked =
            JOURNEY_MILESTONES.find((n) => n > sessionCount) || null;

          if (jAction === "list") {
            return {
              ok: true,
              action: "voice_journey",
              journeyAction: "list",
              sessionCount,
              savedMilestones,
              readyToRecordMilestones: readyMilestones,
              nextLockedMilestone: nextLocked,
              message: `You have ${sessionCount} Voice Journey session(s), ${savedMilestones.length} saved recording(s), and ${readyMilestones.length} milestone(s) ready to record.`,
            };
          }

          if (jAction === "record") {
            const requested = Number(args.milestone);
            const target =
              Number.isInteger(requested) &&
              canRecordJourneyMilestone(journey, requested)
                ? requested
                : readyMilestones[0];
            if (!target) {
              return {
                ok: false,
                sessionCount,
                nextLockedMilestone: nextLocked,
                error: nextLocked
                  ? `No Voice Journey milestone is ready to record right now. Reach ${nextLocked} sessions (currently at ${sessionCount}) to unlock the next recording milestone.`
                  : "All unlocked Voice Journey milestones are already recorded.",
              };
            }
            setNotesDrawerMounted(true);
            setMemoryInitialTab("journey");
            setMemoryTabNonce((n) => n + 1);
            setNotesOpen(true);
            const payload = { action: "record_journey", milestone: target };
            if (typeof window !== "undefined") {
              window.__nosabosPendingMemoryAction = payload;
              window.dispatchEvent(
                new CustomEvent("nosabos:memory-action", { detail: payload }),
              );
            }
            return {
              ok: true,
              action: "voice_journey",
              journeyAction: "record",
              milestone: target,
              message: `Opened the Voice Journey recorder for Milestone ${target}. Voice mode will pause while you record.`,
            };
          }

          if (jAction === "play") {
            const requested = Number(args.milestone);
            const target =
              Number.isInteger(requested) && recordings[requested]
                ? requested
                : savedMilestones[savedMilestones.length - 1];
            if (!target) {
              return {
                ok: false,
                error:
                  "You haven't recorded any Voice Journey milestone clips yet.",
              };
            }
            setNotesDrawerMounted(true);
            setMemoryInitialTab("journey");
            setMemoryTabNonce((n) => n + 1);
            setNotesOpen(true);
            const payload = { action: "play_journey", milestone: target };
            if (typeof window !== "undefined") {
              window.__nosabosPendingMemoryAction = payload;
              window.dispatchEvent(
                new CustomEvent("nosabos:memory-action", { detail: payload }),
              );
            }
            return {
              ok: true,
              action: "voice_journey",
              journeyAction: "play",
              milestone: target,
              message: `Playing your Session ${target} Voice Journey recording.`,
              instruction:
                "Keep your confirmation very short (e.g. 'Playing your milestone recording.') so the clip plays clearly.",
            };
          }

          return {
            ok: false,
            error: "Specify journeyAction: 'list', 'record', or 'play'.",
          };
        }
        case "ask_help": {
          const msg = String(args.message || "").trim();
          setTeamsOpen(false);
          setNotesOpen(false);
          setSettingsOpen(false);
          setDailyGoalOpen(false);
          setTimerModalOpen(false);
          if (msg) {
            const reply = await handleSendToHelpChat(msg);
            return {
              ok: true,
              action: "ask_help",
              reply,
              instruction: reply
                ? "Read the assistant's `reply` aloud naturally and concisely (skip markdown symbols like asterisks or bullet dashes)."
                : "Tell the learner you opened the assistant and sent their question.",
            };
          }
          helpChatDisclosure.onOpen();
          return {
            ok: true,
            action: "ask_help",
            message: "Opened the Assistant drawer.",
          };
        }
        case "close_overlays": {
          await closeTopForVoice();
          return {
            ok: true,
            action: "close_overlays",
            message: "Closed the open panel.",
          };
        }
        default:
          return {
            ok: false,
            error: `Unknown app control action '${action}'.`,
          };
      }
    },
    getProgressSummary: () => ({
      dailyXp: dailyXpToday,
      dailyGoalXp: dailyGoalTarget,
      level: resolvedLevel,
      targetLang: resolvedTargetLang,
      petName: user?.dailyGoalPetName || "",
      focusCleared: Boolean(plateSnapshot.isCleared),
      focusCourses: (plateSnapshot.courses || []).map((c) => ({
        kind: c.kind,
        count: c.count,
        target: c.target,
        done: c.done,
      })),
    }),
    listSavedNotes: () => {
      const notes = useNotesStore.getState().notes || [];
      return notes
        .filter((n) => !n.targetLang || n.targetLang === resolvedTargetLang)
        .slice(0, 8)
        .map((n) => ({
          title:
            typeof n.lessonTitle === "string"
              ? n.lessonTitle
              : n.lessonTitle?.[appLanguage] || n.lessonTitle?.en || "",
          example: n.example || "",
          summary: n.summary || "",
        }));
    },
    manageSessionTimer: (args = {}) => {
      const action = String(args.action || "dismiss").toLowerCase();
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("nosabos:activity-menu", {
            detail: { action: "close" },
          }),
        );
      }
      setTimerModalOpen(false);
      setTimerModalImmediateBody(false);

      if (action === "pause") {
        if (!timerActive || !hasTimer) {
          return {
            ok: false,
            error: "There is no active session timer to pause.",
          };
        }
        if (!timerPaused) {
          handleTogglePauseTimer();
        }
        return {
          ok: true,
          action: "paused",
          message: "Paused your session timer.",
        };
      }

      if (action === "resume") {
        if (!timerActive || !hasTimer) {
          return {
            ok: false,
            error: "There is no paused session timer to resume.",
          };
        }
        if (timerPaused) {
          handleTogglePauseTimer();
        }
        return {
          ok: true,
          action: "resumed",
          message: "Resumed your session timer.",
        };
      }

      if (action === "reset") {
        if (!timerDurationSeconds) {
          return {
            ok: false,
            error: "There is no active session timer to reset.",
          };
        }
        handleRestartOriginalTimer();
        return {
          ok: true,
          action: "reset",
          message: "Reset your session timer back to the full duration.",
        };
      }

      if (action === "restart" || action === "start") {
        const requestedMinutes = Number(args.minutes);
        const fallbackMinutes =
          pendingTimeUp?.durationMinutes ||
          (timerDurationSeconds
            ? Math.round(timerDurationSeconds / 60)
            : Number(timerMinutes) || 10);
        const nextMinutes = Math.max(
          1,
          Math.min(
            240,
            Math.round(
              Number.isFinite(requestedMinutes) && requestedMinutes > 0
                ? requestedMinutes
                : fallbackMinutes,
            ),
          ),
        );
        const seconds = nextMinutes * 60;
        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current);
          timerIntervalRef.current = null;
        }
        timerOwnerRef.current = activeNpub;
        timerSessionIdRef.current = globalThis.crypto.randomUUID();
        setTimerMinutes(String(nextMinutes));
        setTimerDurationSeconds(seconds);
        setRemainingSeconds(seconds);
        setTimeUpOpen(false);
        setPendingTimeUp(null);
        setHasTimer(true);
        useHandsFreeVoiceStore.getState().clearPendingTimerNotice();
        if (args.startPaused) {
          setTimerEndsAt(null);
          setTimerActive(true);
          setTimerPaused(true);
          return {
            ok: true,
            action: "started_paused",
            minutes: nextMinutes,
            paused: true,
            message: `Set your session timer to ${nextMinutes} minutes and paused it.`,
          };
        }
        setTimerEndsAt(Date.now() + seconds * 1000);
        setTimerActive(true);
        setTimerPaused(false);
        return {
          ok: true,
          action: "started",
          minutes: nextMinutes,
          paused: false,
          message: `Started a ${nextMinutes}-minute focus timer.`,
        };
      }
      clearTimeUpState();
      return {
        ok: true,
        action: "dismissed",
        message: "Focus timer cleared.",
      };
    },
    manageImmersionTasks: async (args = {}) => {
      const action = String(args.action || "list")
        .toLowerCase()
        .trim();
      const tasks = Array.isArray(dailyImmersion?.tasks)
        ? dailyImmersion.tasks
        : [];
      const completed = Array.isArray(dailyImmersion?.completed)
        ? dailyImmersion.completed
        : [];
      const serializeTasks = (compArr = completed) =>
        tasks.map((task, idx) => ({
          index: idx,
          title: typeof task === "string" ? task : task?.title || "",
          description: typeof task === "string" ? "" : task?.description || "",
          completed: Boolean(compArr[idx]),
        }));

      if (action === "list") {
        if (dailyImmersion?.awaitingPlacement) {
          return {
            ok: true,
            status: "awaiting_placement",
            tasks: [],
            message:
              "Daily Immersion tasks unlock right after completing your quick placement check.",
          };
        }
        return {
          ok: true,
          status: dailyImmersion?.status || "ready",
          tasks: serializeTasks(),
          completedCount: completed.filter(Boolean).length,
          totalCount: tasks.length,
          rewarded: Boolean(dailyImmersion?.rewarded),
        };
      }

      if (action === "check_all" || action === "complete_all") {
        const res = await dailyImmersion?.setTasksCompleted?.("all", true);
        if (!res?.ok)
          return (
            res || { ok: false, error: "Could not update immersion tasks." }
          );
        return {
          ...res,
          action: "check_all",
          tasks: serializeTasks(tasks.map(() => true)),
          message: res.alreadyCompletedAll
            ? "All of today's immersion tasks were already checked off."
            : res.xpAwarded > 0
              ? `Checked off all ${res.totalCount} immersion tasks and claimed +${res.xpAwarded} XP!`
              : `Checked off all ${res.totalCount} immersion tasks!`,
          instruction:
            "Confirm warmly in 1 concise sentence that all immersion tasks are checked off (mention the bonus XP if xpAwarded > 0) and ask what they'd like to do next — do NOT call start_daily_focus.",
        };
      }

      if (action === "uncheck_all" || action === "clear_all") {
        const res = await dailyImmersion?.setTasksCompleted?.("all", false);
        if (!res?.ok)
          return (
            res || { ok: false, error: "Could not update immersion tasks." }
          );
        return {
          ...res,
          action: "uncheck_all",
          message: res.alreadyCompletedAll
            ? "Today's immersion tasks are already completed and rewarded, so they stay locked in."
            : "Unchecked all immersion tasks.",
        };
      }

      const indices = resolveImmersionTaskIndices(args, tasks);
      if (!indices.length) {
        return {
          ok: false,
          tasks: serializeTasks(),
          error:
            "Couldn't tell which immersion task you meant. Ask which task by number or title, or offer to check them all off.",
        };
      }

      if (action === "toggle" && indices.length === 1) {
        const nextDone = !Boolean(completed[indices[0]]);
        const res = await dailyImmersion?.setTasksCompleted?.(
          indices,
          nextDone,
        );
        if (!res?.ok)
          return (
            res || { ok: false, error: "Could not toggle immersion task." }
          );
        const title = tasks[indices[0]]?.title || `task ${indices[0] + 1}`;
        return {
          ...res,
          action: "toggle",
          message: nextDone
            ? `Checked off "${title}".`
            : `Unchecked "${title}".`,
          instruction:
            "Confirm briefly in 1 friendly sentence and ask what they'd like to do next — do NOT call start_daily_focus.",
        };
      }

      const done = action !== "uncheck";
      const res = await dailyImmersion?.setTasksCompleted?.(indices, done);
      if (!res?.ok)
        return res || { ok: false, error: "Could not update immersion tasks." };
      const titles = indices
        .map((i) => tasks[i]?.title || `task ${i + 1}`)
        .join(", ");
      return {
        ...res,
        action: done ? "check" : "uncheck",
        message: done
          ? res.xpAwarded > 0
            ? `Checked off ${titles} — all immersion tasks complete (+${res.xpAwarded} XP)!`
            : `Checked off ${titles} (${res.completedCount}/${res.totalCount} done).`
          : `Unchecked ${titles}.`,
        instruction:
          "Confirm briefly in 1 friendly sentence and ask what they'd like to do next — do NOT call start_daily_focus.",
      };
    },

    getScreenContext: () => ({
      viewMode,
      pathMode,
      currentTab,
      voiceActivity:
        viewMode === "skillTree"
          ? pathMode === "tutor" || pathMode === "conversations"
            ? pathMode
            : pathMode === "path" && useModalStore.getState().lessonDetailOpen
              ? "lesson_detail"
              : ""
          : (viewMode === "lesson" || viewMode === "random") &&
              currentTab === "realtime"
            ? "realtime_chat"
            : "",
      activeLessonId: activeLesson?.id || "",
      activeLessonTitle:
        typeof activeLesson?.title === "string"
          ? activeLesson.title
          : activeLesson?.title?.[appLanguage] || activeLesson?.title?.en || "",
      isFinalQuiz: Boolean(activeLesson?.isFinalQuiz),
      isTutorial: Boolean(activeLesson?.isTutorial),
    }),

    recoverStalledScreen: async () => {
      if (viewMode === "lesson" || viewMode === "random") {
        setLessonModuleNonce((n) => n + 1);
        return {
          ok: true,
          recovered: true,
          message: `Reloaded ${currentTab || viewMode} screen.`,
        };
      }
      return {
        ok: false,
        error: "No reloadable practice screen is active right now.",
      };
    },
  };

  useHandsFreeVoiceAdapter(
    timeUpOpen
      ? {
          id: "session-timer-complete",
          courseKind: "timer",
          priority: 120,
          itemKey: `timer-complete:${timerDurationSeconds || pendingTimeUp?.durationMinutes || 0}`,
          hostingStyle:
            "Warmly congratulate the learner on finishing their focus timer in 1 brief sentence, then ask if they'd like to keep going, add another timer (e.g. 'add 10 minutes' or 'restart'), or head home. Call manage_session_timer('dismiss') or next_item to keep going, or manage_session_timer('restart'/'start', minutes) to start a new timer.",
          snapshot: {
            completedMinutes: Math.max(
              1,
              Math.round(
                (Number(timerDurationSeconds) ||
                  Number(timerMinutes) * 60 ||
                  600) / 60,
              ),
            ),
          },
          allowedTools: [
            "manage_session_timer",
            "next_item",
            "navigate_app",
            "pause_or_end_voice_mode",
          ],
          handlers: {
            nextItem: async () => {
              clearTimeUpState();
              return { ok: true, message: "Dismissed timer celebration." };
            },
          },
        }
      : null,
  );

  useHandsFreeVoiceAdapter(
    showCompletionModal
      ? {
          id: "lesson-complete-modal",
          courseKind: "celebration",
          priority: 122,
          itemKey: `lesson-complete:${completedLessonData?.lessonId || "lesson"}:${completedLessonData?.xpEarned || 0}`,
          hostingStyle:
            "Warmly celebrate completing the lesson in 1 upbeat sentence (mentioning the lesson title and XP earned, and the finished chapter or completed challenge when there is one), then ask if they're ready to continue. Call next_item (or skip_item) to close the completion screen and continue.",
          snapshot: {
            lessonTitle:
              completedLessonData?.title?.[appLanguage] ||
              completedLessonData?.title?.en ||
              "",
            finishedChapter:
              completedLessonData?.chapterTitle?.[appLanguage] ||
              completedLessonData?.chapterTitle?.en ||
              "",
            completedChallenge:
              completedLessonData?.challenge?.[appLanguage] ||
              completedLessonData?.challenge?.en ||
              "",
            xpEarned: completedLessonData?.xpEarned || 0,
            totalXp: completedLessonData?.totalXp || userProgress?.totalXp || 0,
          },
          allowedTools: [
            "next_item",
            "skip_item",
            "submit_answer",
            "navigate_app",
            "pause_or_end_voice_mode",
          ],
          handlers: {
            nextItem: async () => {
              handleCloseCompletionModal();
              return { ok: true, message: "Closed lesson completion modal." };
            },
            skipItem: async () => {
              handleCloseCompletionModal();
              return { ok: true, message: "Closed lesson completion modal." };
            },
            submitAnswer: async () => {
              handleCloseCompletionModal();
              return { ok: true, message: "Closed lesson completion modal." };
            },
          },
        }
      : null,
  );

  useHandsFreeVoiceAdapter(
    showProficiencyCompletionModal
      ? {
          id: "proficiency-complete-modal",
          courseKind: "celebration",
          priority: 124,
          itemKey: `proficiency-complete:${completedProficiencyData?.level || "level"}:${completedProficiencyData?.nextLevel || "all"}`,
          hostingStyle:
            "Warmly celebrate completing the entire CEFR proficiency level in 1-2 enthusiastic sentences (mentioning the completed level and the newly unlocked next level if any), then ask if they're ready to move on. Call next_item (or skip_item) to continue.",
          snapshot: {
            completedLevel: completedProficiencyData?.level || "",
            nextLevel: completedProficiencyData?.nextLevel || null,
          },
          allowedTools: [
            "next_item",
            "skip_item",
            "submit_answer",
            "navigate_app",
            "pause_or_end_voice_mode",
          ],
          handlers: {
            nextItem: async () => {
              handleCloseProficiencyCompletionModal();
              return { ok: true, message: "Continued to the next level." };
            },
            skipItem: async () => {
              handleCloseProficiencyCompletionModal();
              return { ok: true, message: "Continued to the next level." };
            },
            submitAnswer: async () => {
              handleCloseProficiencyCompletionModal();
              return { ok: true, message: "Continued to the next level." };
            },
          },
        }
      : null,
  );

  useHandsFreeVoiceAdapter(
    celebrateOpen
      ? {
          id: "daily-goal-celebration",
          courseKind: "celebration",
          priority: 125,
          itemKey: `daily-goal-complete:${dailyGoalTarget || 0}:${celebrationPetHealth || 0}`,
          hostingStyle:
            "Warmly celebrate that the learner just hit today's daily XP goal in 1 upbeat sentence (mentioning their XP target and companion health boost if relevant), then ask if they're ready to keep learning. Call next_item (or skip_item) to dismiss the celebration and continue seamlessly.",
          snapshot: {
            dailyGoalXp: dailyGoalTarget || 0,
            petName: user?.dailyGoalPetName || "",
            petHealth: celebrationPetHealth,
            petDelta: celebrationPetDelta,
          },
          allowedTools: [
            "next_item",
            "skip_item",
            "navigate_app",
            "pause_or_end_voice_mode",
          ],
          handlers: {
            nextItem: async () => {
              handleCloseDailyGoalModal();
              return { ok: true, message: "Closed daily goal celebration." };
            },
            skipItem: async () => {
              handleCloseDailyGoalModal();
              return { ok: true, message: "Closed daily goal celebration." };
            },
          },
        }
      : null,
  );

  useHandsFreeVoiceAdapter(
    companionUnlockModal
      ? {
          id: "companion-unlock-celebration",
          courseKind: "celebration",
          priority: 130,
          itemKey: `companion-unlock:${companionUnlockModal?.type || companionUnlockModal?.name || "companion"}`,
          hostingStyle:
            "Warmly celebrate that the learner just unlocked a new companion in 1 upbeat sentence (naming the companion), and ask if they'd like to equip it now or keep going with their current companion. Call submit_answer (with answer 'equip') if they want to switch to the new companion, or call next_item if they want to keep going without switching.",
          snapshot: {
            companionName: companionUnlockModal?.name || "",
            companionType: companionUnlockModal?.type || "",
            unlockLevel:
              companionUnlockModal?.unlockLevel || companionLevel || 1,
          },
          allowedTools: [
            "submit_answer",
            "next_item",
            "skip_item",
            "navigate_app",
            "pause_or_end_voice_mode",
          ],
          handlers: {
            submitAnswer: async (payload = {}) => {
              const raw = String(payload.answer || "").toLowerCase();
              if (
                /\b(keep|no|skip|later|dismiss|continue|next|seguir|despues|luego)\b/.test(
                  raw,
                )
              ) {
                handleCloseCompanionUnlockModal();
                return {
                  ok: true,
                  equipped: false,
                  message: "Kept current companion and continued.",
                };
              }
              handleEquipCompanionUnlock();
              return {
                ok: true,
                equipped: true,
                companionName: companionUnlockModal?.name || "",
                message: `Equipped ${companionUnlockModal?.name || "the new companion"}!`,
              };
            },
            nextItem: async () => {
              handleCloseCompanionUnlockModal();
              return { ok: true, message: "Closed companion unlock modal." };
            },
            skipItem: async () => {
              handleCloseCompanionUnlockModal();
              return { ok: true, message: "Closed companion unlock modal." };
            },
          },
        }
      : null,
  );

  useEffect(() => {
    useHandsFreeVoiceStore.getState().registerGlobalHandlers({
      navigateApp: (dest) => globalVoiceNavRef.current?.navigateApp?.(dest),
      controlApp: (args) => globalVoiceNavRef.current?.controlApp?.(args),
      getProgressSummary: () =>
        globalVoiceNavRef.current?.getProgressSummary?.(),
      listSavedNotes: () => globalVoiceNavRef.current?.listSavedNotes?.(),
      manageSessionTimer: (args) =>
        globalVoiceNavRef.current?.manageSessionTimer?.(args),
      manageImmersionTasks: (args) =>
        globalVoiceNavRef.current?.manageImmersionTasks?.(args),
      getScreenContext: () => globalVoiceNavRef.current?.getScreenContext?.(),
      recoverStalledScreen: () =>
        globalVoiceNavRef.current?.recoverStalledScreen?.(),
      // Loaded only when a live call hears something command-like.
      classifyLiveIntent: (args) =>
        import("./utils/voiceIntentClassifier").then((module) =>
          module.classifyLiveIntent(args),
        ),
    });
  }, []);

  // Celebration modals for the guided session: "Exercise Complete" with a
  // Continue button after each course, and a final "plate cleared" modal.
  // Lesson and Tutor completions trigger their own chains of modals
  // (completion celebration, daily-goal celebration, agenda modals — any of
  // which may or may not render), so a requested celebration is queued and
  // only shown once no other Chakra modal remains open. That guarantees it
  // always renders last in the chain on both surfaces.
  const [plateCelebration, setPlateCelebration] = useState(null);
  const journeyResource = useVoiceJourney(activeNpub, resolvedTargetLang);
  const [inviteReward, setInviteReward] = useState({ kind: "", isOpen: false });
  // The celebration whose next step waits until the reward is closed.
  const inviteRewardResumeRef = useRef(null);
  // The account the app last opened for.
  const enteredAppNpubRef = useRef(null);
  const [inviteHoldExpired, setInviteHoldExpired] = useState(false);
  // Save your key: asked once, after the first finished task. nextCourse is
  // where Today's Focus goes when it closes.
  const [saveKey, setSaveKey] = useState({ isOpen: false, nextCourse: null });
  const saveKeyResumeRef = useRef(null);
  const openSaveKeyAfterGoalRef = useRef(null);
  const pendingPlateCelebrationRef = useRef(null);
  const plateCelebrationFlushTimerRef = useRef(null);
  const plateClearedCelebratedKeyRef = useRef("");
  const plateCourseCelebratedKeysRef = useRef(new Set());
  const plateCelebrationBlockersRef = useRef({});
  plateCelebrationBlockersRef.current = {
    celebrateOpen,
    companionUnlockModalOpen: Boolean(companionUnlockModal),
    finishedGrammarLevel,
    gettingStartedOpen,
    inviteRewardOpen: inviteReward.isOpen,
    paperPencilOpen,
    pendingTutorialBitcoinModal,
    plateCelebrationOpen: Boolean(plateCelebration),
    proficiencyTestOpen,
    repairModalOpen,
    saveKeyOpen: saveKey.isOpen,
    showCompletionModal,
    showProficiencyCompletionModal,
    showTutorialBitcoinModal,
    timeUpOpen,
  };

  // Celebrations show one at a time: true while one is on screen or on its way.
  const isCelebrationBusy = useCallback(() => {
    const modalStore = useModalStore.getState();
    return Boolean(
      lessonCompletionSequenceActiveRef.current ||
      isTutorCompletionSequencePending() ||
      pendingLessonCompletionRef.current ||
      pendingTutorialBitcoinModalRef.current ||
      modalStore.dailyGoalOpen ||
      modalStore.timerModalOpen ||
      Object.values(plateCelebrationBlockersRef.current).some(Boolean) ||
      hasVisibleChakraModalSurface(),
    );
  }, [isTutorCompletionSequencePending]);

  useEffect(() => {
    if (!finishedGrammarLevel) return undefined;
    let timer = null;
    const tick = () => {
      // Everything else waits for this one, so it only waits for what is open.
      const open = { ...plateCelebrationBlockersRef.current, finishedGrammarLevel: null };
      if (Object.values(open).some(Boolean) || hasVisibleChakraModalSurface()) {
        timer = setTimeout(tick, 120);
        return;
      }
      // Set now, not on the next render, so no other modal opens in between.
      plateCelebrationBlockersRef.current.showProficiencyCompletionModal = true;
      setCompletedProficiencyData(finishedGrammarLevel);
      setShowProficiencyCompletionModal(true);
      setFinishedGrammarLevel(null);
    };
    timer = setTimeout(tick, 100);
    return () => clearTimeout(timer);
  }, [finishedGrammarLevel]);

  // Grammar opens its next card by itself. It asks here first, so a card never
  // covers a celebration or opens while the next repair step is on its way.
  const isRepairStepOpeningRef = useRef(false);
  const isGrammarCardHeld = useCallback(
    () =>
      isRepairStepOpeningRef.current ||
      Boolean(pendingPlateCelebrationRef.current) ||
      isCelebrationBusy(),
    [isCelebrationBusy],
  );

  const flushCompanionUnlockWhenQuiet = useCallback(() => {
    if (companionUnlockFlushTimerRef.current) {
      clearTimeout(companionUnlockFlushTimerRef.current);
      companionUnlockFlushTimerRef.current = null;
    }
    if (companionUnlockModal || !companionUnlockQueueRef.current.length) return;

    const startedAt = Date.now();
    const expectsModal = companionUnlockQueueRef.current.some(
      (item) => item?.expectsModal,
    );
    const chain = { sawModal: false, quietChecks: 0 };

    // Companion unlocks come last, behind anything still queued.
    const hasModalSurface = () =>
      isCelebrationBusy() ||
      Boolean(
        pendingDailyGoalCelebrationRef.current ||
        pendingPlateCelebrationRef.current,
      );

    const showQueued = () => {
      // Final gate at show time: the queue may hold items that snuck in before
      // the user doc hydrated (the boot level-transition race). By now the
      // persisted celebrated-map is loaded, so drop anything already shown.
      let nextUnlock = null;
      while (companionUnlockQueueRef.current.length) {
        const candidate = companionUnlockQueueRef.current.shift();
        if (candidate && !isCompanionUnlockCelebrated(candidate.type)) {
          nextUnlock = candidate;
          break;
        }
      }
      if (!nextUnlock) return;
      // Set now, not on the next render, so no other modal opens in between.
      plateCelebrationBlockersRef.current.companionUnlockModalOpen = true;
      setCompanionUnlockModal((prev) => prev || nextUnlock);
      // Persist once-per-account the moment it renders, so a refresh (even
      // mid-modal) never replays this unlock celebration.
      markCompanionUnlockCelebrated(nextUnlock.type);
    };

    const tick = () => {
      companionUnlockFlushTimerRef.current = null;
      if (companionUnlockModal || !companionUnlockQueueRef.current.length) {
        return;
      }

      if (hasModalSurface()) {
        chain.sawModal = true;
        chain.quietChecks = 0;
        companionUnlockFlushTimerRef.current = setTimeout(tick, 90);
        return;
      }

      const minimumWaitMs = expectsModal ? 900 : 120;
      if (!chain.sawModal && Date.now() - startedAt < minimumWaitMs) {
        companionUnlockFlushTimerRef.current = setTimeout(tick, 80);
        return;
      }

      chain.quietChecks += 1;
      const neededQuietChecks = 1;
      if (chain.quietChecks < neededQuietChecks) {
        companionUnlockFlushTimerRef.current = setTimeout(tick, 80);
        return;
      }

      showQueued();
    };

    companionUnlockFlushTimerRef.current = setTimeout(
      tick,
      expectsModal ? 90 : 0,
    );
  }, [
    companionUnlockModal,
    isCelebrationBusy,
    markCompanionUnlockCelebrated,
    isCompanionUnlockCelebrated,
  ]);

  useEffect(() => {
    if (!companionUnlockQueueRef.current.length || companionUnlockModal) return;
    flushCompanionUnlockWhenQuiet();
  }, [
    companionUnlockModal,
    companionUnlockQueueTick,
    flushCompanionUnlockWhenQuiet,
  ]);

  const flushPlateCelebrationWhenQuiet = useCallback(() => {
    if (plateCelebrationFlushTimerRef.current) {
      clearTimeout(plateCelebrationFlushTimerRef.current);
      plateCelebrationFlushTimerRef.current = null;
    }
    const startedAt = Date.now();
    // `expectsModal` only controls the initial grace window for completion
    // chains that may mount a beat late. The poll below still waits behind any
    // modal or pending modal state that actually exists.
    const expectsModal = Boolean(
      pendingPlateCelebrationRef.current?.expectsModal,
    );
    const chain = { sawModal: false, quietChecks: 0 };

    const showQueued = () => {
      const queued = pendingPlateCelebrationRef.current;
      pendingPlateCelebrationRef.current = null;
      if (!queued) return;
      // Set now, not on the next render, so no other modal opens in between.
      plateCelebrationBlockersRef.current.plateCelebrationOpen = true;
      setPlateCelebration((prev) => prev || queued);
      // Celebratory sound, timed to the modal's appearance: dedicated Tone.js
      // synths — a cute "ta-da" for a single objective, a grand flourish when
      // the whole daily is cleared. Played by name (not via the shared mp3->
      // tone map) so each is unique to the quest flow.
      playSound(queued.type === "cleared" ? "questCleared" : "questComplete");
    };

    const tick = () => {
      plateCelebrationFlushTimerRef.current = null;
      if (!pendingPlateCelebrationRef.current) return;
      if (typeof document === "undefined" || typeof window === "undefined") {
        showQueued();
        return;
      }
      if (isCelebrationBusy()) {
        chain.sawModal = true;
        chain.quietChecks = 0;
        plateCelebrationFlushTimerRef.current = setTimeout(tick, 120);
        return;
      }
      // Wait for a not-yet-mounted completion chain only when one is expected
      // (the Tutor can mount its modal late while audio settles).
      if (expectsModal && !chain.sawModal && Date.now() - startedAt < 2500) {
        plateCelebrationFlushTimerRef.current = setTimeout(tick, 250);
        return;
      }
      // Once a chain was seen, require two consecutive quiet checks so the gap
      // between chained modals doesn't fire early.
      chain.quietChecks += 1;
      const needed = chain.sawModal ? 2 : 1;
      if (chain.quietChecks < needed) {
        plateCelebrationFlushTimerRef.current = setTimeout(tick, 250);
        return;
      }
      // A held daily goal normally opens as the lesson's own modal closes. In a
      // guided session there is no such modal, so open it here, ahead of this
      // one. Waiting for it instead would leave both stuck.
      if (pendingDailyGoalCelebrationRef.current) {
        plateCelebrationBlockersRef.current.celebrateOpen = true;
        openPendingDailyGoalCelebration();
        chain.sawModal = true;
        chain.quietChecks = 0;
        plateCelebrationFlushTimerRef.current = setTimeout(tick, 120);
        return;
      }
      showQueued();
    };

    plateCelebrationFlushTimerRef.current = setTimeout(
      tick,
      expectsModal ? 400 : 100,
    );
  }, [isCelebrationBusy, openPendingDailyGoalCelebration, playSound]);

  const requestPlateCelebration = useCallback(
    (celebration) => {
      if (celebration?.type === "cleared") {
        // The cleared celebration can be requested by both the conductor and
        // the bonus-claim effect — show it once per plate.
        const onceKey = `${plateSnapshot.langKey}:${plateSnapshot.dayKey}`;
        if (plateClearedCelebratedKeyRef.current === onceKey) return;
        plateClearedCelebratedKeyRef.current = onceKey;
      }
      if (celebration?.type === "course" && celebration.completed) {
        const courseKey = buildPlateCelebrationKey(
          plateSnapshot.langKey,
          plateSnapshot.dayKey,
          celebration.completed,
          celebration.progress,
        );
        if (courseKey) {
          if (plateCourseCelebratedKeysRef.current.has(courseKey)) return;
          plateCourseCelebratedKeysRef.current.add(courseKey);
        }
      }
      pendingPlateCelebrationRef.current = celebration;
      flushPlateCelebrationWhenQuiet();
    },
    [
      flushPlateCelebrationWhenQuiet,
      plateSnapshot.langKey,
      plateSnapshot.dayKey,
    ],
  );

  const getGoalCompletionDetails = useCallback(() => {
    const currentUser = useUserStore.getState()?.user || user;
    const blueprint =
      currentUser?.learningIntelligence?.[resolvedTargetLang]?.dailyGoal
        ?.blueprint;
    if (!blueprint) return null;
    return {
      what: blueprint.objective || blueprint.goalText || "",
      why: blueprint.rationale || blueprint.scenario || "",
    };
  }, [resolvedTargetLang, user]);

  const getRepairCompletionDetails = useCallback(
    (completedCount) => {
      const repairItems = Array.isArray(repairPlanToday?.items)
        ? repairPlanToday.items
        : [];
      const wholeRepairCompleted =
        repairItems.length > 0 && Number(completedCount) >= repairItems.length;
      if (wholeRepairCompleted) {
        return {
          what: repairItems
            .map((item) => item.originalConcept || item.concept || "")
            .filter(Boolean)
            .join(" · "),
          why:
            repairPlanToday?.summary ||
            repairItems
              .map((item) => item.summary || item.expectedAnswer || "")
              .filter(Boolean)
              .join(" "),
        };
      }
      const step = getNextRepairStep(
        repairPlanToday,
        Math.max(0, Number(completedCount) - 1),
      );
      const item = step?.item || step?.plan?.items?.[0];
      if (!item) return null;
      return {
        what: item.originalConcept || item.concept || "",
        why:
          item.summary || repairPlanToday?.summary || item.expectedAnswer || "",
      };
    },
    [repairPlanToday],
  );

  // Goal modalities advance silently inside the 2–5 part bundle. Only the
  // final modality flips the Goal course and reaches the celebration
  // conductor below, so the learner sees one task-complete modal per Goal.
  useEffect(() => {
    const handleGoalModeCompleted = (event) => {
      const detail = event?.detail || {};
      if (
        detail.goalCompleted ||
        detail.targetLang !== resolvedTargetLang ||
        detail.dayKey !== plateSnapshot.dayKey
      )
        return;
      window.setTimeout(() => {
        void navigateToPlateCourse("goal");
      }, 0);
    };
    window.addEventListener("astra:goalModeCompleted", handleGoalModeCompleted);
    return () =>
      window.removeEventListener(
        "astra:goalModeCompleted",
        handleGoalModeCompleted,
      );
  }, [navigateToPlateCourse, plateSnapshot.dayKey, resolvedTargetLang]);

  // Quietly pre-warm the upcoming lesson's learning-path units AND first
  // question while the transition overlay is visible so advancing to Lessons
  // (by tap or voice) opens straight into the ready exercise with no pause.
  const upcomingPlateCourse = plateCelebration?.next || saveKey.nextCourse;
  useEffect(() => {
    if (upcomingPlateCourse !== "learn") {
      const existing = platePreloadedLessonRef.current;
      if (existing?.session && !existing.session.started) {
        existing.session.dispose();
        platePreloadedLessonRef.current = null;
      }
      return undefined;
    }

    let cancelled = false;

    const preloadNextLesson = async () => {
      try {
        let units = skillTreeInitialUnits.units;
        if (!Array.isArray(units) || units.length === 0) {
          units = await loadMultiLevelLearningPath(
            resolvedTargetLang,
            relevantLevels,
            { introTutorialLevel },
          );
          if (cancelled || !Array.isArray(units) || units.length === 0) return;
          setSkillTreeInitialUnits({
            key: skillTreeInitialUnitsKey,
            units,
          });
        }

        const latestUnlocked = getLatestUnlockedLesson(
          units,
          userProgress?.lessons || {},
          hasCompletedSkillTreeTutorial,
          user?.proficiencyPlacements?.[resolvedTargetLang],
        );
        if (
          cancelled ||
          !latestUnlocked?.lesson ||
          latestUnlocked.lesson.isGame
        ) {
          return;
        }

        const { buildGameReviewContext, inferCefrLevelFromLessonId } =
          await loadGameReviewContext();
        if (cancelled) return;
        const inferredLevel =
          latestUnlocked.lesson?.content?.game?.cefrLevel ||
          inferCefrLevelFromLessonId(latestUnlocked.lesson.id) ||
          resolvedLevel ||
          "Pre-A1";
        const reviewContext = buildGameReviewContext({
          lesson: latestUnlocked.lesson,
          unit: latestUnlocked.unit || null,
          fallbackLevel: inferredLevel,
          targetLang: resolvedTargetLang,
        });
        const enrichedLesson = reviewContext
          ? { ...latestUnlocked.lesson, gameReviewContext: reviewContext }
          : latestUnlocked.lesson;
        const prepContext = preparationContext({
          lesson: enrichedLesson,
          account: activeNpub,
          targetLang: resolvedTargetLang,
          supportLang: resolvedSupportLang,
          user: useUserStore.getState().user,
        });

        if (platePreloadedLessonRef.current?.session?.matches?.(prepContext)) {
          return;
        }
        if (
          platePreloadedLessonRef.current?.session &&
          !platePreloadedLessonRef.current.session.started
        ) {
          platePreloadedLessonRef.current.session.dispose();
        }
        const session = prepareSkillTreeLesson(prepContext);
        if (cancelled) {
          session.dispose();
          return;
        }
        platePreloadedLessonRef.current = {
          lessonId: enrichedLesson.id,
          enrichedLesson,
          session,
        };
      } catch {
        // Non-fatal: navigateToPlateCourse falls back to live generation.
      }
    };

    void preloadNextLesson();

    return () => {
      cancelled = true;
    };
  }, [
    upcomingPlateCourse,
    skillTreeInitialUnits.units,
    skillTreeInitialUnitsKey,
    resolvedTargetLang,
    resolvedSupportLang,
    resolvedLevel,
    relevantLevels,
    introTutorialLevel,
    activeNpub,
    userProgress?.lessons,
    hasCompletedSkillTreeTutorial,
    user?.proficiencyPlacements,
  ]);

  useEffect(
    () => () => {
      if (
        platePreloadedLessonRef.current?.session &&
        !platePreloadedLessonRef.current.session.started
      ) {
        platePreloadedLessonRef.current.session.dispose();
        platePreloadedLessonRef.current = null;
      }
    },
    [],
  );

  // Dismissing a celebration: a course transition glides directly into the
  // next course while holding the overlay's sleek loading state until the new
  // live moment is mounted underneath (zero blank flash). The cleared finale
  // returns cleanly to Today's Focus home.
  const finishPlateCelebration = async (celebration, close) => {
    const finishedInlineLesson = viewMode === "lesson";

    if (celebration.type === "course" && celebration.next) {
      setIsLaunchingPlateCourse(true);
      try {
        await navigateToPlateCourse(celebration.next);
      } finally {
        setIsLaunchingPlateCourse(false);
        close();
      }
      return;
    }

    close();
    if (
      (celebration.type === "cleared" && celebration.navigateHome) ||
      finishedInlineLesson
    ) {
      goToSkillTreeMode("plate");
    }
  };

  const openInviteReward = (celebration = null) => {
    // Set now, not on the next render, so no other modal opens in between.
    plateCelebrationBlockersRef.current.inviteRewardOpen = true;
    inviteRewardResumeRef.current = celebration;
    setInviteReward({ kind: invitePasses.reward, isOpen: true });
    playSound("questCleared");
  };

  const openSaveKey = (celebration = null) => {
    // Set now, not on the next render, so no other modal opens in between.
    plateCelebrationBlockersRef.current.saveKeyOpen = true;
    saveKeyResumeRef.current = celebration;
    setSaveKey({ isOpen: true, nextCourse: celebration?.next || null });
    void updateSaveKeyPrompt({ shownAt: new Date().toISOString() });
  };

  // Last in the queue: a companion unlock makes it wait for a quiet moment.
  const canAskToSaveKey = () =>
    isSaveKeyDue(useUserStore.getState()?.user) &&
    Boolean(storedSecretKey()) &&
    !companionUnlockQueueRef.current.length;

  // Asking the voice for another screen leaves this window and its next step.
  const leaveSaveKey = () => {
    if (!saveKey.isOpen) return;
    saveKeyResumeRef.current = null;
    setSaveKey({ isOpen: false, nextCourse: null });
  };

  const handleSaveKeyContinue = async () => {
    if (!saveKey.isOpen || isLaunchingPlateCourse) return;
    const celebration = saveKeyResumeRef.current;
    saveKeyResumeRef.current = null;
    const close = () => setSaveKey({ isOpen: false, nextCourse: null });
    if (celebration) await finishPlateCelebration(celebration, close);
    else close();
  };

  // Resolves to true when another window opens before the learner moves on.
  const handlePlateCelebrationContinue = async ({ skipReward = false } = {}) => {
    const celebration = plateCelebration;
    if (!celebration || isLaunchingPlateCourse) return false;

    // The first full set also earns Guest Passes: show them before moving on. In
    // voice mode they wait for a quiet moment at Today's Focus instead.
    if (
      !skipReward &&
      invitePasses.reward &&
      !useHandsFreeVoiceStore.getState().active &&
      !pendingDailyGoalCelebrationRef.current &&
      !companionUnlockQueueRef.current.length
    ) {
      openInviteReward(celebration);
      setPlateCelebration(null);
      return true;
    }

    if (!skipReward && canAskToSaveKey()) {
      if (pendingDailyGoalCelebrationRef.current) {
        // Closing this one opens the daily goal, and closing that opens the key.
        openSaveKeyAfterGoalRef.current = () => openSaveKey(celebration);
        setSaveKey({ isOpen: false, nextCourse: celebration.next || null });
      } else {
        openSaveKey(celebration);
      }
      setPlateCelebration(null);
      return true;
    }

    await finishPlateCelebration(celebration, () => setPlateCelebration(null));
    return false;
  };

  const handleInviteRewardContinue = async () => {
    if (!inviteReward.isOpen || isLaunchingPlateCourse) return;
    const celebration = inviteRewardResumeRef.current;
    inviteRewardResumeRef.current = null;
    invitePasses.dismissReward();
    const close = () =>
      setInviteReward((current) => ({ ...current, isOpen: false }));
    if (celebration && canAskToSaveKey()) {
      openSaveKey(celebration);
      close();
      return;
    }
    if (celebration) await finishPlateCelebration(celebration, close);
    else close();
  };

  // Shared by modals that nothing on screen is waiting for.
  const canPresentQuietModal = () =>
    !isLoadingApp &&
    !appOnboardingChainOpen &&
    !notesOpen &&
    !plateBonusClaimingRef.current &&
    !pendingPlateCelebrationRef.current &&
    !pendingDailyGoalCelebrationRef.current &&
    !pendingLessonCompletionRef.current &&
    !pendingTutorialBitcoinModalRef.current &&
    !isTutorCompletionSequencePending() &&
    !Object.values(plateCelebrationBlockersRef.current).some(Boolean) &&
    !companionUnlockQueueRef.current.length &&
    !hasVisibleChakraModalSurface();

  // A reward that missed its celebration (slow connection, voice mode, reload)
  // is shown at Today's Focus once nothing else is on screen.
  const canOpenAtTodaysFocus = () =>
    !isLaunchingPlateCourse &&
    !useHandsFreeVoiceStore.getState().active &&
    canPresentQuietModal();
  const inviteRewardGateRef = useRef({});
  inviteRewardGateRef.current = {
    canOpen: canOpenAtTodaysFocus,
    open: openInviteReward,
  };
  // So is the save-your-key window, which the voice can also run. It opens in
  // Phonics and Conversations too, but not while a card is listening.
  const isPhonicsBusyRef = useRef(false);
  const handlePhonicsBusyChange = useCallback((isBusy) => {
    isPhonicsBusyRef.current = isBusy;
  }, []);
  const saveKeyGateRef = useRef({});
  saveKeyGateRef.current = {
    canOpen: () =>
      !isLaunchingPlateCourse &&
      !isPhonicsBusyRef.current &&
      !useModalStore.getState().grammarPractice &&
      canPresentQuietModal(),
    open: openSaveKey,
  };

  // Keep the quest celebration and the daily-goal celebration sequential.
  // awardXp dispatches "daily:goalAchieved" only after its async Firestore
  // write resolves (~1s), while recordPlateActivity bumps the quest counter
  // synchronously — so the goal modal would otherwise pop on top of the quest
  // modal a beat later. While a quest celebration is on screen we hold any
  // goal celebration in the existing defer queue, then release it when the
  // quest modal closes (button or backdrop, via handlePlateCelebrationContinue
  // -> setPlateCelebration(null)). If the goal modal opened first instead, the
  // flush's modal poll already waits behind it, so either order stays clean.
  // The Guest Pass reward and the save-your-key window that can follow it hold
  // the goal celebration too.
  const holdsDailyGoalCelebration =
    Boolean(plateCelebration) || inviteReward.isOpen || saveKey.isOpen;
  useEffect(() => {
    if (!holdsDailyGoalCelebration) return undefined;
    deferDailyGoalCelebrationRef.current = true;
    return () => {
      // Clears the defer flag and surfaces any goal celebration that fired
      // while the quest modal was up (no-op when none is queued).
      openPendingDailyGoalCelebration();
    };
  }, [holdsDailyGoalCelebration, openPendingDailyGoalCelebration]);

  // The first finished task, on Today's Focus or not, makes the save-your-key
  // window due.
  useEffect(() => {
    if (isLoadingApp || !activeNpub) return;
    if (!startsSaveKeyPrompt(user, plateSnapshot.dayKey)) return;
    trackEventOnce(
      `first:${activeNpub}`,
      "first_activity_completed",
      { targetLang: plateSnapshot.langKey },
      { forever: true },
    );
    if (!storedSecretKey()) return;
    void updateSaveKeyPrompt({ dueAt: new Date().toISOString() });
    void loadSaveKeyModal().catch(() => {});
  }, [
    activeNpub,
    isLoadingApp,
    plateSnapshot.dayKey,
    plateSnapshot.langKey,
    updateSaveKeyPrompt,
    user,
  ]);

  // Celebrate when a quest course completes.
  //  • In a guided session: full flow — celebrate each course, advance via the
  //    Continue button, and land home with the cleared celebration at the end.
  //  • Outside a session: acknowledge finishing any course (a lesson, Tutor
  //    lesson, or flashcards) so the gamification shows up everywhere, not just
  //    inside the quest. The celebration queue waits for the surface's own
  //    completion modal first, so it chains after it. The plate-cleared bonus
  //    is handled separately by the bonus effect.
  const platePrevSnapshotRef = useRef(null);
  // Guard against the conductor firing during initial hydration or a language
  // switch: an already-completed course's saved count loads in as a not-done ->
  // done transition, which would otherwise pop a "Quest Complete!" modal on
  // every refresh. Arm only after the snapshot has had a moment to settle, and
  // re-arm whenever the user or target language changes.
  const plateConductorArmedRef = useRef(false);
  useEffect(() => {
    plateConductorArmedRef.current = false;
    if (!activeNpub) return undefined;
    const timer = setTimeout(() => {
      plateConductorArmedRef.current = true;
    }, 2000);
    return () => clearTimeout(timer);
  }, [activeNpub, resolvedTargetLang]);

  useEffect(() => {
    const prev = platePrevSnapshotRef.current;
    platePrevSnapshotRef.current = plateSnapshot;
    if (!prev) return;
    // Only celebrate genuine in-session completions, not hydration transitions.
    if (!plateConductorArmedRef.current) {
      plateSnapshot.courses.forEach((c) => {
        if (c.done) {
          const key = buildPlateCelebrationKey(
            plateSnapshot.langKey,
            plateSnapshot.dayKey,
            c.kind,
          );
          if (key) plateCourseCelebratedKeysRef.current.add(key);
        }
      });
      return;
    }
    if (
      prev.dayKey !== plateSnapshot.dayKey ||
      prev.langKey !== plateSnapshot.langKey
    )
      return;

    const justDone = plateSnapshot.courses
      .map((course) => course.kind)
      .find(
        (kind) => plateSnapshot.byKind[kind]?.done && !prev.byKind[kind]?.done,
      );
    if (!justDone) {
      // Repair advances one step at a time. Intermediate steps switch directly
      // to the next modality; only the completed Repair bundle is celebrated.
      const prevRepair = prev.byKind?.repair;
      const nowRepair = plateSnapshot.byKind?.repair;
      const repairStepped =
        nowRepair &&
        prevRepair &&
        !nowRepair.done &&
        nowRepair.count > prevRepair.count;
      if (!repairStepped) return;
      isRepairStepOpeningRef.current = true;
      window.setTimeout(() => {
        void navigateToPlateCourse("repair").finally(() => {
          isRepairStepOpeningRef.current = false;
        });
      }, 0);
      return;
    }

    const courseKey = buildPlateCelebrationKey(
      plateSnapshot.langKey,
      plateSnapshot.dayKey,
      justDone,
    );
    if (courseKey && plateCourseCelebratedKeysRef.current.has(courseKey))
      return;

    // A task opened from a menu instead of Today's Focus starts here, so
    // nothing is finished without having started.
    trackFocusTask("focus_task_started", justDone, plateSnapshot.doneCount);
    trackFocusTask("focus_task_completed", justDone, plateSnapshot.doneCount);

    const next = getNextPlateCourse(plateSnapshot);
    const details =
      justDone === "goal"
        ? getGoalCompletionDetails()
        : justDone === "repair"
          ? getRepairCompletionDetails(plateSnapshot.byKind?.repair?.count)
          : null;
    const rawReward = lastPlateCourseRewardRef.current;
    const reward = rawReward && rawReward.kind === justDone ? rawReward : null;
    if (reward) {
      lastPlateCourseRewardRef.current = null;
    }
    // Inside Today's Focus, Lessons and Tutor defer directly to the unified
    // FocusTransitionOverlay (passing their reward payload), so there is no
    // standalone completion modal to poll/wait behind. Outside Focus (or for
    // starter/tutorial onboarding flows), wait for the surface's modal chain.
    const expectsModal = plateSessionActive
      ? (justDone === "learn" && Boolean(pendingLessonCompletionRef.current)) ||
        (justDone === "speak" && !reward)
      : justDone === "learn" || justDone === "speak";

    // The Conversation or Tutor screen stays open under the transition overlay,
    // so finishing its course would otherwise leave the session talking until
    // Continue navigates onward. In a guided session, tell the surface its
    // course is done so it can hang up before the transition lands.
    if (plateSessionActive && typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("plate:courseComplete", {
          detail: { kind: justDone },
        }),
      );
    }

    if (!plateSessionActive) {
      // Standalone acknowledgement for any course finished outside a guided
      // session (a lesson, a Tutor lesson, or flashcards). The celebration
      // queue waits for the surface's own completion modal to close first, so
      // it chains after it rather than overlapping. Skip when this completion
      // clears the whole plate — the bonus effect celebrates that instead.
      if (next) {
        requestPlateCelebration({
          type: "course",
          completed: justDone,
          next: null,
          expectsModal,
          details,
          reward,
        });
      }
      return;
    }

    if (!next) {
      endPlateSession();
      // Don't navigate yet — show the cleared finale where the user is, then
      // return home when they dismiss it (navigateHome handled on close).
      requestPlateCelebration({
        type: "cleared",
        navigateHome: true,
        expectsModal,
        details,
        reward,
      });
      return;
    }
    // Render the rewarding single-tap transition overlay. Tapping Continue
    // glides straight into the next live moment.
    requestPlateCelebration({
      type: "course",
      completed: justDone,
      next,
      expectsModal,
      details,
      reward,
    });
  }, [
    plateSnapshot,
    plateSessionActive,
    trackFocusTask,
    endPlateSession,
    getGoalCompletionDetails,
    getRepairCompletionDetails,
    goToSkillTreeMode,
    navigateToPlateCourse,
    playSound,
    requestPlateCelebration,
  ]);

  // Claim the daily bonus exactly once when the plate clears (whether or not
  // a guided session is running). Marker first so two devices can't double-pay.
  const plateBonusClaimingRef = useRef(false);
  useEffect(() => {
    if (!activeNpub || !plateSnapshot.isCleared || plateSnapshot.bonusAwarded)
      return;
    if (plateBonusClaimingRef.current) return;
    plateBonusClaimingRef.current = true;
    (async () => {
      try {
        const claimed = await claimDailyPlateBonus(
          activeNpub,
          plateSnapshot.langKey,
          new Date(),
          plateSnapshot.courses.map((course) => course.kind),
          plateSnapshot.dayKey,
        );
        if (!claimed) return;
        trackEvent("focus_completed", {
          targetLang: plateSnapshot.langKey,
          total: plateSnapshot.courses.length,
        });
        const store = useUserStore.getState();
        const isCurrentAccount =
          (store.user?.local_npub || store.user?.id || store.user?.identity) ===
          activeNpub;
        if (isCurrentAccount)
          store.patchUser?.({
            progress: applyPlateBonusMarker(
              store.user?.progress || {},
              plateSnapshot.langKey,
              plateSnapshot.dayKey,
            ),
          });
        await awardXp(activeNpub, DAILY_PLATE_BONUS_XP, plateSnapshot.langKey);
        // Covers plates cleared outside a guided session too; the once-per-
        // plate guard inside makes this a no-op when the conductor already
        // requested it.
        const latestUser = useUserStore.getState().user;
        if (
          (latestUser?.local_npub || latestUser?.id || latestUser?.identity) ===
            activeNpub &&
          (latestUser?.progress?.targetLang || plateSnapshot.langKey) ===
            plateSnapshot.langKey
        ) {
          requestPlateCelebration({ type: "cleared" });
        }
      } catch (error) {
        console.error("Failed to claim daily plate bonus:", error);
      } finally {
        plateBonusClaimingRef.current = false;
      }
    })();
  }, [activeNpub, plateSnapshot, playSound, requestPlateCelebration]);

  // Dev/testing: wipe today's course counters while preserving the current
  // quest composition, repair plan, and manga-bubble context so the exact flow
  // can be replayed from the top. Repair-step artifacts (cached decks + the
  // answered repair cards' progress docs) are wiped too — their ids are
  // deterministic per day, so leaving them would make a re-run flashcards
  // step self-complete the moment it opens.
  const handleResetQuestPlate = useCallback(async () => {
    if (!activeNpub) return;
    if (plateCelebrationFlushTimerRef.current) {
      clearTimeout(plateCelebrationFlushTimerRef.current);
      plateCelebrationFlushTimerRef.current = null;
    }
    plateClearedCelebratedKeyRef.current = "";
    plateCourseCelebratedKeysRef.current.clear();
    platePrevSnapshotRef.current = null;
    pendingPlateCelebrationRef.current = null;
    setPlateCelebration(null);
    endPlateSession();
    useRepairLessonStore.getState().reset();
    await Promise.all([
      resetTodayPlate(activeNpub, resolvedTargetLang),
      resetGoalTask(activeNpub, resolvedTargetLang),
      resetFocusedPracticeArtifacts(activeNpub, resolvedTargetLang),
      resetTodayRepairArtifacts({
        npub: activeNpub,
        targetLang: resolvedTargetLang,
      }),
    ]);
  }, [activeNpub, resolvedTargetLang, endPlateSession]);

  const handleBottomBarPathModeChange = useCallback(
    (newMode) => {
      if (viewMode !== "skillTree") {
        handleReturnToSkillTree();
      }

      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "auto" });
      }

      useGoalFocusStore.getState().clearFocus();
      useRepairFocusStore.getState().clearFocus();
      // Manually picking a mode opts out of the guided daily session.
      endPlateSession();
      setPathMode(newMode);
    },
    [handleReturnToSkillTree, viewMode, endPlateSession],
  );

  /* -----------------------------------
     Loading / Onboarding gates
  ----------------------------------- */
  const shouldHoldForInitialSkillTree =
    !hasCompletedInitialSkillTreeBoot &&
    !!user &&
    !needsOnboarding &&
    !needsSubscriptionPasscode &&
    !isSubscriptionRoute &&
    viewMode === "skillTree" &&
    pathMode === "path" &&
    !showAlphabetBootcamp &&
    skillTreeInitialUnits.key !== skillTreeInitialUnitsKey;

  // A friend's gift is unlocked before the app first appears, so the welcome
  // comes ahead of the companion's intro. A slow connection never blocks entry.
  const isUnlockingInvite =
    !enteredAppNpubRef.current &&
    !inviteHoldExpired &&
    !needsOnboarding &&
    invitePasses.isUnlockingInvite(passContext);

  // The paywall only ever follows a real answer from this visit.
  const isPaywallDue = needsSubscriptionPasscode && patreonStatusResolved;
  const isResolvingSubscription =
    !needsOnboarding &&
    (isUnlockingInvite ||
      shouldHoldForInitialPatreonStatus({
        isResolved: patreonStatusResolved,
        needsSubscription: needsSubscriptionPasscode,
        isSubscriptionRoute,
        hasEntered: enteredAppNpubRef.current === activeNpub,
      }) ||
      // Only learners who would hit the paywall wait to hear about a free pass.
      (isPaywallDue && !invitePasses.resolved));
  const bootLoadingStage = getBootLoadingStage({
    isLoadingApp,
    hasUser: Boolean(user),
    shouldHoldForInitialSkillTree,
    isResolvingSubscription,
  });
  const isBootLoading = bootLoadingStage !== null;

  useEffect(() => {
    if (!isUnlockingInvite) return undefined;
    const timer = setTimeout(() => setInviteHoldExpired(true), 8000);
    return () => clearTimeout(timer);
  }, [isUnlockingInvite]);
  useEffect(() => {
    if (!isBootLoading && !needsOnboarding) {
      enteredAppNpubRef.current = activeNpub;
    }
  }, [activeNpub, isBootLoading, needsOnboarding]);

  // The page behind the onboarding drawer can end up slightly scrolled (phone
  // keyboard, address bar). The first screen after it always starts at the top.
  const leavingOnboardingRef = useRef(false);
  useLayoutEffect(() => {
    if (isBootLoading) return;
    if (needsOnboarding) {
      leavingOnboardingRef.current = true;
      return;
    }
    if (!leavingOnboardingRef.current) return;
    leavingOnboardingRef.current = false;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [isBootLoading, needsOnboarding]);

  // The welcome does not wait: it is the first thing a friend sees after setup.
  const isInviteWelcome = invitePasses.reward === "welcome";
  const isInviteRewardWaiting =
    Boolean(invitePasses.reward) &&
    !inviteReward.isOpen &&
    !isBootLoading &&
    viewMode === "skillTree" &&
    (pathMode === "plate" || isInviteWelcome);
  useEffect(() => {
    if (!isInviteRewardWaiting) return undefined;
    let quietSince = 0;
    let timer = null;
    const check = () => {
      if (document.hidden || !inviteRewardGateRef.current.canOpen()) {
        quietSince = 0;
        return;
      }
      if (!quietSince) quietSince = Date.now();
      if (!isInviteWelcome && Date.now() - quietSince < 800) return;
      clearInterval(timer);
      inviteRewardGateRef.current.open();
    };
    timer = setInterval(check, 200);
    check();
    return () => clearInterval(timer);
  }, [isInviteRewardWaiting, isInviteWelcome]);

  const isSaveKeyWaiting =
    isSaveKeyDue(user) &&
    !invitePasses.reward &&
    !saveKey.isOpen &&
    !isBootLoading &&
    isSaveKeyScreen({ viewMode, pathMode, hasEndedCall });
  // Today's Focus can still be bringing up something else, so the window waits a
  // moment there. After a card or a call it follows right behind.
  const saveKeyQuietMs = pathMode === "plate" ? 800 : 50;
  useEffect(() => {
    if (!isSaveKeyWaiting || !storedSecretKey()) return undefined;
    let quietSince = 0;
    let timer = null;
    const check = () => {
      if (document.hidden || !saveKeyGateRef.current.canOpen()) {
        quietSince = 0;
        return;
      }
      if (!quietSince) quietSince = Date.now();
      if (Date.now() - quietSince < saveKeyQuietMs) return;
      clearInterval(timer);
      saveKeyGateRef.current.open();
    };
    timer = setInterval(check, 50);
    check();
    return () => clearInterval(timer);
  }, [isSaveKeyWaiting, saveKeyQuietMs]);
  // Loaded while a new learner is still on their first task, so a slow
  // connection doesn't hold it up.
  useEffect(() => {
    if (isLoadingApp || pathMode === "plate" || !storedSecretKey()) return;
    const current = useUserStore.getState()?.user;
    if (
      current?.saveKeyPrompt?.shownAt ||
      hasFinishedTaskBefore(current, plateSnapshot.dayKey)
    )
      return;
    void loadSaveKeyModal().catch(() => {});
  }, [isLoadingApp, pathMode, plateSnapshot.dayKey]);
  // The voice lets this window go first instead of describing the screen and
  // being interrupted by it. If it can't open soon, the voice stops waiting.
  const [saveKeyHoldExpired, setSaveKeyHoldExpired] = useState(false);
  useEffect(() => {
    if (!isSaveKeyWaiting) return undefined;
    const timer = setTimeout(() => setSaveKeyHoldExpired(true), 3000);
    return () => {
      clearTimeout(timer);
      setSaveKeyHoldExpired(false);
    };
  }, [isSaveKeyWaiting]);
  const isVoiceHeldForSaveKey =
    saveKey.isOpen || (isSaveKeyWaiting && !saveKeyHoldExpired);

  useEffect(() => {
    if (hasCompletedInitialSkillTreeBoot) return;
    if (isLoadingApp || !user) return;
    if (shouldHoldForInitialSkillTree) return;
    setHasCompletedInitialSkillTreeBoot(true);
  }, [
    hasCompletedInitialSkillTreeBoot,
    isLoadingApp,
    user,
    shouldHoldForInitialSkillTree,
  ]);

  useEffect(() => {
    if (
      !isBootLoading &&
      needsOnboarding &&
      !isOnboardingRoute &&
      !isSubscriptionRoute &&
      location.pathname !== "/patreon-return"
    ) {
      navigate("/onboarding", { replace: true });
    }
  }, [
    isBootLoading,
    needsOnboarding,
    isOnboardingRoute,
    isSubscriptionRoute,
    location.pathname,
    navigate,
  ]);

  if (accountLoadFailed) {
    return (
      <AccountLoadRetryScreen
        language={appLanguage}
        onRetry={retryAccountLoad}
      />
    );
  }

  if (isBootLoading) {
    return <LoadingEllipsis language={appLanguage} showSlowFallback />;
  }

  const onboardingInitialDraft = {
    ...(user?.progress || {}),
    ...(user?.onboarding?.draft || {}),
    // A name just typed on the landing page wins over an older saved one.
    displayName:
      (localStorage.getItem("displayName") || "").trim() ||
      user?.displayName ||
      "",
    tutorVolume:
      user?.onboarding?.draft?.tutorVolume ??
      user?.tutorVolume ??
      user?.progress?.tutorVolume ??
      DEFAULT_TUTOR_VOLUME,
    themeMode:
      user?.onboarding?.draft?.themeMode || user?.themeMode || themeMode,
  };

  if (
    needsOnboarding &&
    !isSubscriptionRoute &&
    location.pathname !== "/patreon-return"
  ) {
    return (
      <Box minH="100vh" bg="gray.900" color="gray.100">
        <FeatureErrorBoundary>
          <Suspense
            fallback={
              <Flex justify="center" align="center" minH="100vh">
                <LoadingEllipsis />
              </Flex>
            }
          >
            <Onboarding
              userLanguage={appLanguage}
              onComplete={handleOnboardingComplete}
              initialDraft={onboardingInitialDraft}
            />
          </Suspense>
        </FeatureErrorBoundary>
      </Box>
    );
  }

  // When onboarding completes, the route may still be /onboarding for one
  // paint. Render the app immediately and let the effect above replace the
  // URL, avoiding a blank Navigate-only frame on mobile.

  if (isSubscriptionRoute) {
    const hasPatreonResult = Boolean(
      patreonResult ||
      patreonStatusPayload.replacementRequired ||
      patreonStatusPayload.checkoutRequired,
    );

    if (!needsSubscriptionPasscode && !hasPatreonResult) {
      return <Navigate to="/" replace />;
    }

    if (
      patreonResult === "replace_required" ||
      patreonStatusPayload.replacementRequired
    ) {
      return (
        <PatreonKeyReplacementGate
          appLanguage={appLanguage}
          onConfirm={handlePatreonReplacement}
          onCancel={handlePatreonCancelReplacement}
          isChecking={isCheckingPatreon}
          statusError={patreonStatusError}
        />
      );
    }

    return (
      <SubscriptionGate
        appLanguage={appLanguage}
        onPatreonConnect={handlePatreonConnect}
        isPatreonChecking={isCheckingPatreon}
        isPatreonAvailable={patreonAvailable}
        patreonResult={patreonResult}
        patreonStatusError={patreonStatusError}
        onPatreonRefresh={handlePatreonRefresh}
        onPatreonRetry={handlePatreonRetry}
        onPatreonCheckout={handlePatreonCheckout}
        isPatreonAwaiting={isPatreonAwaiting}
        isLegacyPasscodeMigration={requiresPatreonMigration}
        inviteOptions={
          invitePasses.enabled ? (
            <InvitePaywallOptions
              appLanguage={appLanguage}
              passes={invitePasses}
            />
          ) : null
        }
      />
    );
  }

  if (isPaywallDue && !invitePasses.hasDueAction(passContext)) {
    return <Navigate to="/subscribe" replace />;
  }

  /* -----------------------------------
     Main App (dropdown + panels)
  ----------------------------------- */

  const tutorialGameInitialScenario =
    activeLesson?.isTutorial && currentTab === "game"
      ? tutorialGameScenario
      : null;

  const isTutorialGameStep =
    viewMode === "lesson" && activeLesson?.isTutorial && currentTab === "game";

  const episodeHarnessRequested =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).has("episode");

  const isGameFullScreen =
    episodeHarnessRequested ||
    (viewMode === "lesson" &&
      (activeLesson?.isGame ||
        (isTutorialGameStep &&
          (!!preGeneratedGameScenario ||
            (!!tutorialGameInitialScenario && tutorialGameRevealReady)))));
  const isVoiceSurfaceMode =
    viewMode === "skillTree" &&
    (pathMode === "conversations" || pathMode === "tutor");
  const activeVoiceConnectionStatus =
    pathMode === "conversations" || pathMode === "tutor"
      ? voiceConnectionStatuses[pathMode]
      : "disconnected";
  const skillTreeSceneBottomPadding = isVoiceSurfaceMode
    ? 0
    : { base: 32, md: 24 };

  return (
    <Box minH="100dvh" bg="var(--app-page-bg)" color="gray.50" width="100%">
      <AchievementUnlockFallback />
      <AnimatedBackground />
      {!isGameFullScreen && (
        <TopBar
          appLanguage={appLanguage}
          user={user}
          activeNpub={activeNpub}
          activeNsec={activeNsec}
          auth={auth}
          cefrResult={cefrResult}
          cefrLoading={cefrLoading}
          cefrError={cefrError}
          onSwitchedAccount={handleSwitchedAccount}
          onPatchSettings={saveGlobalSettings}
          settingsOpen={settingsOpen}
          closeSettings={handleSettingsClose}
          onRunCefrAnalysis={runCefrAnalysis}
          onSelectIdentity={handleIdentitySelection}
          isIdentitySaving={isIdentitySaving}
          tabOrder={activeTabs}
          tabLabels={TAB_LABELS}
          tabIcons={TAB_ICONS}
          currentTab={currentTab}
          onSelectTab={handleSelectTab}
          viewMode={viewMode}
          // 🆕 timer props
          hasTimer={hasTimer}
          isTimerRunning={isTimerRunning}
          timerPaused={timerPaused}
          timerDurationSeconds={timerDurationSeconds}
          onOpenTimerModal={() => {
            setTimerModalImmediateBody(false);
            setTimerModalOpen(true);
          }}
          onTogglePauseTimer={handleTogglePauseTimer}
          onOpenDailyGoalModal={() => setDailyGoalOpen(true, true)}
          allowPosts={allowPosts}
          onAllowPostsChange={handleAllowPostsChange}
          soundEnabled={soundEnabled}
          onSoundEnabledChange={handleSoundEnabledChange}
          soundVolume={soundVolume}
          onVolumeChange={handleVolumeChange}
          onVolumeSave={handleVolumeSave}
          tutorVolume={tutorVolume}
          onTutorVolumeChange={handleTutorVolumeChange}
          onTutorVolumeSave={handleTutorVolumeSave}
          playSound={playSound}
          isMobile={isMobile}
          postNostrContent={postNostrContent}
          onSupportLangChange={onSupportLangChange}
          pendingLangRef={pendingLangRef}
          patreonStatusPayload={patreonStatusPayload}
          patreonStatusResolved={patreonStatusResolved}
          patreonResult={drawerPatreonResult}
          patreonStatusError={patreonStatusError}
          isPatreonBusy={isCheckingPatreon}
          onPatreonRefresh={handlePatreonRefresh}
          onPatreonRetry={handlePatreonRetry}
          onPatreonReconnect={handlePatreonDrawerConnect}
          onPatreonDisconnect={handlePatreonDisconnect}
          onPatreonCheckout={handlePatreonDrawerCheckout}
          onPatreonReplace={handlePatreonDrawerReplacement}
          onPatreonCancelReplacement={handlePatreonDrawerCancelReplacement}
          openSubscriptionTab={subscriptionDrawerRequested}
          initialSettingsTab={settingsInitialTab}
          settingsTabNonce={settingsTabNonce}
          invitePasses={invitePasses}
          onSubscriptionSurfaceOpen={handleSubscriptionSurfaceOpen}
          onOpenProficiencyModal={() => {
            setProficiencyModalDismissible(true);
            setProficiencyTestOpen(true);
          }}
          onStartVoiceMode={handleStartGlobalVoiceMode}
        />
      )}

      {/* Keep the top-bar modal subscribers high in the tree so opening them
          does not make React walk the entire learning surface first. */}
      <OnboardingChainBackdrop appChainOpen={appOnboardingChainOpen} />

      <DailyGoalModalGate
        appChainOpen={appOnboardingChainOpen}
        onClose={handleDailyGoalClose}
        onSaveGoal={handleDailyGoalSave}
        npub={activeNpub}
        lang={appLanguage}
        defaultGoal={dailyGoalTarget > 0 ? dailyGoalTarget : 100}
        t={t}
        petHealth={dailyGoalPetHealth}
        petName={user?.dailyGoalPetName || ""}
        petType={dailyGoalPetType}
        companionLevel={companionLevel}
        onCustomizePet={handleCustomizePet}
        petLastOutcome={user?.dailyGoalPetLastOutcome || null}
        petLastDelta={user?.dailyGoalPetLastDelta ?? null}
        completedGoalDates={dailyGoalCompletedDates}
        dailyXpHistory={dailyGoalXpHistory}
        currentDailyXp={dailyXpToday}
        currentGoalXp={dailyGoalTarget}
      />

      <SessionTimerModalGate
        appChainOpen={appOnboardingChainOpen}
        onClose={handleTimerModalClose}
        minutes={timerMinutes}
        onMinutesChange={setTimerMinutes}
        onStart={handleStartTimer}
        isRunning={isTimerRunning}
        hasTimer={hasTimer}
        isPaused={timerPaused}
        durationSeconds={timerDurationSeconds}
        onTogglePause={handleTogglePauseTimer}
        onReset={handleRestartOriginalTimer}
        onClear={handleResetTimer}
        helper={null}
        t={t}
        lang={appLanguage}
        deferBody={!timerModalImmediateBody}
      />

      {teamsDrawerMounted && (
        <FeatureErrorBoundary>
          <Suspense fallback={null}>
            <TeamsDrawer
              key={activeNpub}
              isOpen={teamsOpen}
              fetchGlobalTeamFeed={getGlobalNotesWithProfilesByHashtag}
              onClose={() => setTeamsOpen(false)}
              userLanguage={appLanguage}
              currentUser={user}
              targetLang={resolvedTargetLang}
              t={t}
              pendingInviteCount={pendingTeamInviteCount}
              initialTeams={activeTeamsPreload?.teams ?? null}
              initialTeamMemberProgress={
                activeTeamsPreload?.memberProgress ?? null
              }
              initialTeamInvites={
                preloadedTeamInvites?.npub === activeNpub
                  ? preloadedTeamInvites.invites
                  : null
              }
              hasUnseenInvites={hasUnseenTeamInvite}
              onInvitesViewed={handleTeamInvitesViewed}
            />
          </Suspense>
        </FeatureErrorBoundary>
      )}

      {/* On-screen Confirm / Cancel for destructive voice actions. */}
      <VoiceConfirmationCard
        appLanguage={appLanguage}
        dir={getLanguageDirection(appLanguage) === "rtl" ? "rtl" : "ltr"}
      />
      <VoicePanelChoiceCard
        appLanguage={appLanguage}
        dir={getLanguageDirection(appLanguage) === "rtl" ? "rtl" : "ltr"}
      />

      {notesDrawerMounted && (
        <FeatureErrorBoundary>
          <Suspense fallback={null}>
            <NotesDrawer
              isOpen={notesOpen}
              onClose={() => {
                setNotesOpen(false);
                setMemoryInitialTab("repairs");
              }}
              appLanguage={appLanguage}
              targetLang={resolvedTargetLang}
              npub={activeNpub}
              initialTab={memoryInitialTab}
              tabSwitchKey={memoryTabNonce}
              journeyResource={journeyResource}
            />
          </Suspense>
        </FeatureErrorBoundary>
      )}

      <JourneyMilestoneGate
        key={`${activeNpub}:${resolvedTargetLang}`}
        npub={activeNpub}
        targetLang={resolvedTargetLang}
        lang={appLanguage}
        journey={journeyResource.data}
        canPresent={canPresentQuietModal}
        onOpenJourney={() => {
          setMemoryInitialTab("journey");
          setNotesOpen(true);
        }}
      />

      {repairModalOpen && (
        <FeatureErrorBoundary>
          <Suspense fallback={null}>
            <CompanionRepairModal
              isOpen={repairModalOpen}
              onClose={() => setRepairModalOpen(false)}
              plan={repairPlanToday}
              targetLang={resolvedTargetLang}
              appLanguage={appLanguage}
              npub={activeNpub}
              startIndex={plateSnapshot.byKind?.repair?.count || 0}
            />
          </Suspense>
        </FeatureErrorBoundary>
      )}

      {!isGameFullScreen && (
        <BottomActionBar
          t={t}
          onOpenSettings={handleBottomBarSettingsOpen}
          onOpenTeams={handleOpenTeams}
          onOpenNotes={() => setNotesOpen(true)}
          showTranslations={showTranslationsEnabled}
          onToggleTranslations={handleToggleTranslations}
          translationLabel={translationToggleLabel}
          appLanguage={appLanguage}
          targetLang={resolvedTargetLang}
          viewMode={viewMode}
          onNavigateToSkillTree={handleReturnToSkillTree}
          onOpenHelpChat={helpChatDisclosure.onOpen}
          playSound={playSound}
          hasPendingTeamInvite={hasUnseenTeamInvite}
          notesIsLoading={notesIsLoading}
          notesIsDone={notesIsDone}
          pathMode={pathMode}
          onMinimizedChange={handleBottomActionBarMinimizedChange}
          onPathModeChange={handleBottomBarPathModeChange}
          onScrollToLatest={() => {
            // Trigger scroll when already in path mode
            if (viewMode === "skillTree") {
              setScrollToLatestTrigger((prev) => prev + 1);
            }
          }}
          currentTab={currentTab}
        />
      )}

      {/* Skill Tree Scene - Full Screen */}
      {viewMode === "skillTree" && (
        <Box pb={skillTreeSceneBottomPadding} w="100%">
          {pathMode === "plate" && !showAlphabetBootcamp && (
            <DailyPlateHome
              user={user}
              /* journeyTestControl={<JourneyTestButton
                key={`${activeNpub}:${resolvedTargetLang}`}
                npub={activeNpub}
                targetLang={resolvedTargetLang}
                lang={appLanguage}
                resource={journeyResource}
                onOpenJourney={() => { setMemoryInitialTab("journey"); setNotesOpen(true); }}
              />} */
              targetLang={resolvedTargetLang}
              appLanguage={appLanguage}
              immersion={dailyImmersion}
              dailyXp={dailyXpToday}
              dailyGoalXp={dailyGoalTarget}
              languageXp={companionXp}
              sessionActive={plateSessionActive || storedPlateSessionActive}
              isStartingPractice={isLaunchingPlateCourse}
              onStartPractice={handleStartDailyPractice}
              isVoiceHeld={isVoiceHeldForSaveKey}
              onResetPlate={handleResetQuestPlate}
              questKinds={questKinds}
              onCompanionContinue={handleCompanionContinue}
              petHealth={dailyGoalPetHealth}
              petName={user?.dailyGoalPetName || ""}
              petType={dailyGoalPetType}
              companionLevel={companionLevel}
              onCustomizePet={handleCustomizePet}
              completedGoalDates={dailyGoalCompletedDates}
              dailyXpHistory={dailyGoalXpHistory}
            />
          )}
          {showAlphabetBootcamp ? (
            <FeatureErrorBoundary>
              <Suspense
                fallback={
                  <Flex justify="center" align="center" minH="240px">
                    <LoadingEllipsis />
                  </Flex>
                }
              >
                <AlphabetBootcamp
                  appLanguage={appLanguage}
                  targetLang={resolvedTargetLang}
                  npub={activeNpub}
                  languageXp={userProgress?.totalXp || 0}
                  cefrLevel={phonicsCourseLevel}
                  placementLevel={phonicsPlacementLevel}
                  onFocusedPracticeUnavailable={handlePhonicsFocusUnavailable}
                  pauseMs={user?.progress?.pauseMs ?? DEFAULT_VOICE_PAUSE_MS}
                  isVoiceHeld={isVoiceHeldForSaveKey}
                  onBusyChange={handlePhonicsBusyChange}
                />
              </Suspense>
            </FeatureErrorBoundary>
          ) : hasVisitedSkillTree ? (
            // Mount SkillTree only after the learner visits a non-plate mode
            // (path, flashcards, conversations, tutor). Once visited, its shell
            // stays mounted (display:none in plate mode) to keep the loaded
            // units; the modes inside it unmount as soon as they are left.
            <Box
              display={pathMode === "plate" ? "none" : "block"}
              aria-hidden={pathMode === "plate"}
            >
              <FeatureErrorBoundary>
                <Suspense
                  fallback={
                    <Flex justify="center" align="center" minH="260px">
                      <LoadingEllipsis />
                    </Flex>
                  }
                >
                  <SkillTree
                    autoStartConversations={autoStartConversations}
                    targetLang={resolvedTargetLang}
                    level={resolvedLevel}
                    supportLang={resolvedSupportLang}
                    userProgress={userProgress}
                    dailyPlateSnapshot={plateSnapshot}
                    plateSessionActive={plateSessionActive}
                    onStartLesson={handleStartLesson}
                    grammarCourse={pathMode === "grammar" && hasGrammarDeck(resolvedTargetLang) ? {
                      ...grammarCourse, lang: appLanguage, change: changeGrammarLevel,
                      dailyCount: user?.progress?.grammarDailyActivity?.[resolvedTargetLang]?.[plateDayKey] || 0,
                      onComplete: persistGrammarReview,
                      isHeld: isGrammarCardHeld,
                    } : null}
                    onCompleteFlashcard={handleCompleteFlashcard}
                    onRandomPracticeFlashcard={handleRandomPracticeFlashcard}
                    pauseMs={user?.progress?.pauseMs ?? DEFAULT_VOICE_PAUSE_MS}
                    showMultipleLevels={true}
                    levels={relevantLevels}
                    introTutorialLevel={introTutorialLevel}
                    // Mode-specific level props
                    activeLessonLevel={displayActiveLessonLevel}
                    activeFlashcardLevel={displayActiveFlashcardLevel}
                    currentLessonLevel={currentLessonLevel}
                    currentFlashcardLevel={currentFlashcardLevel}
                    tutorUnlockedLevel={tutorUnlockedLevel}
                    placementLevel={
                      user?.proficiencyPlacements?.[resolvedTargetLang] || null
                    }
                    onLessonLevelChange={handleLessonLevelChange}
                    onFlashcardLevelChange={handleFlashcardLevelChange}
                    lessonLevelCompletionStatus={lessonLevelCompletionStatus}
                    flashcardLevelCompletionStatus={
                      flashcardLevelCompletionStatus
                    }
                    isLessonProgressReady={isActiveLessonProgressReady}
                    isFlashcardProgressReady={isActiveFlashcardProgressReady}
                    // Legacy props (for backwards compatibility)
                    activeCEFRLevel={activeCEFRLevel}
                    currentCEFRLevel={currentCEFRLevel}
                    onLevelChange={handleLevelChange}
                    levelCompletionStatus={levelCompletionStatus}
                    // Conversations props
                    activeNpub={activeNpub}
                    // Path mode props (lifted from SkillTree)
                    pathMode={pathMode}
                    onPathModeChange={setPathMode}
                    scrollToLatestTrigger={scrollToLatestTrigger}
                    scrollToLatestUnlockedRef={scrollToLatestUnlockedRef}
                    initialUnits={skillTreeInitialUnits.units}
                    initialUnitsKey={skillTreeInitialUnits.key || ""}
                    onTutorFirstLessonComplete={handleTutorFirstLessonComplete}
                    onTutorDailyGoalCelebration={
                      handleTutorDailyGoalCelebration
                    }
                    bottomActionBarMinimized={isBottomActionBarMinimized}
                    onVoiceConnectionStatusChange={
                      handleVoiceConnectionStatusChange
                    }
                    isConversationsVoiceHeld={isVoiceHeldForSaveKey}
                    // Tutorial props
                    isTutorialComplete={hasCompletedSkillTreeTutorial}
                  />
                </Suspense>
              </FeatureErrorBoundary>
            </Box>
          ) : null}
        </Box>
      )}

      {/* Learning Modules Scene */}
      {isGameFullScreen && (
        <Box
          w="100%"
          h="100dvh"
          position="fixed"
          top={0}
          left={0}
          zIndex={1000}
          bg="gray.900"
        >
          {GameRouterComponent ? (
            <GameRouterComponent
              lessonContext={activeLesson}
              initialScenario={
                preGeneratedGameScenario || tutorialGameInitialScenario
              }
              targetLang={resolvedTargetLang}
              supportLang={resolvedSupportLang}
              npub={activeNpub}
              onComplete={() => handleReturnToSkillTree()}
              onGameComplete={
                activeLesson?.isGame && !activeLesson?.isTutorial
                  ? (result) =>
                      // The completion overlay shows no buttons in this flow,
                      // so if the completion write fails, still exit back to
                      // the skill tree rather than stranding the player (a
                      // repeat call after success is a no-op).
                      triggerLessonCompletion("game_complete", {
                        xpEarned: result?.xp,
                      }).finally(() => handleReturnToSkillTree())
                  : undefined
              }
              onSkip={switchToRandomLessonMode}
            />
          ) : gameLoadError ? (
            <GameLoadErrorFallback
              minH="100dvh"
              supportLang={resolvedSupportLang}
              onRetry={handleRetryGameLoad}
              onBack={() => handleReturnToSkillTree()}
            />
          ) : (
            <GameLoadingFallback minH="100dvh" />
          )}
        </Box>
      )}

      {viewMode === "lesson" && !isGameFullScreen && (
        <Box
          key={`lesson-stage-${activeLesson?.id || "active"}`}
          px={[2, 3, 4]}
          pt={{ base: 2, md: 3 }}
          pb={{ base: 32, md: 24 }}
          w="100%"
          sx={{
            animation: "focusStageEnter 220ms cubic-bezier(0.22, 1, 0.36, 1)",
            "@keyframes focusStageEnter": {
              from: { opacity: 0, transform: "translateY(8px)" },
              to: { opacity: 1, transform: "translateY(0)" },
            },
            "@media (prefers-reduced-motion: reduce)": {
              animation: "none",
            },
          }}
        >
          {/* Tutorial Stepper - shows progress through tutorial modules */}
          {isTutorialMode && activeLesson?.isTutorial && (
            <TutorialStepper
              modules={activeLesson.modes}
              currentModule={currentTab}
              completedModules={tutorialCompletedModules}
              lang={appLanguage}
              supportLang={resolvedSupportLang}
              tutorialDescription={
                activeLesson?.content?.[currentTab]?.tutorialDescription
              }
            />
          )}

          <PreparedLessonContext.Provider value={currentPreparedTicket}>
            <Tabs
              index={tabIndex}
              onChange={(i) => {
                const key = indexToKey(i);
                handleSelectTab(key);
              }}
              colorScheme="teal"
              isLazy
            >
              <TabPanels mt={{ base: 2, md: 3 }}>
                {activeTabs.map((tabKey) => {
                  switch (tabKey) {
                    case "realtime":
                      return (
                        <TabPanel key="realtime" px={0} py={{ base: 0, md: 2 }}>
                          <FeatureErrorBoundary>
                            <Suspense
                              fallback={
                                <Flex
                                  justify="center"
                                  align="center"
                                  minH="220px"
                                >
                                  <LoadingEllipsis />
                                </Flex>
                              }
                            >
                              <RealTimeTest
                                key={`realtime-${lessonModuleNonce}`}
                                isActive={currentTab === "realtime"}
                                auth={auth}
                                activeNpub={activeNpub}
                                activeNsec={activeNsec}
                                level={user?.progress?.level}
                                supportLang={resolvedSupportLang}
                                targetLang={resolvedTargetLang}
                                showTranslations={
                                  user?.progress?.showTranslations
                                }
                                pauseMs={
                                  user?.progress?.pauseMs ??
                                  DEFAULT_VOICE_PAUSE_MS
                                }
                                helpRequest={user?.progress?.helpRequest}
                                practicePronunciation={
                                  user?.progress?.practicePronunciation
                                }
                                lesson={activeLesson}
                                lessonContent={activeLessonContent?.realtime}
                                onSkip={switchToRandomLessonMode}
                                bottomActionBarMinimized={
                                  isBottomActionBarMinimized
                                }
                                onSwitchedAccount={handleSwitchedAccount}
                              />
                            </Suspense>
                          </FeatureErrorBoundary>
                        </TabPanel>
                      );
                    case "stories":
                      return (
                        <TabPanel key="stories" px={0} py={{ base: 0, md: 2 }}>
                          <FeatureErrorBoundary>
                            <Suspense
                              fallback={
                                <Flex
                                  justify="center"
                                  align="center"
                                  minH="220px"
                                >
                                  <LoadingEllipsis />
                                </Flex>
                              }
                            >
                              <StoryMode
                                key={`stories-${lessonModuleNonce}`}
                                userLanguage={appLanguage}
                                activeNpub={activeNpub}
                                activeNsec={activeNsec}
                                targetLang={resolvedTargetLang}
                                supportLang={resolvedSupportLang}
                                pauseMs={
                                  user?.progress?.pauseMs ??
                                  DEFAULT_VOICE_PAUSE_MS
                                }
                                lesson={activeLesson}
                                lessonContent={activeLessonContent?.stories}
                                onSkip={switchToRandomLessonMode}
                                lessonEarnedXp={activeLessonEarnedXp}
                              />
                            </Suspense>
                          </FeatureErrorBoundary>
                        </TabPanel>
                      );
                    case "reading":
                      return (
                        <TabPanel key="reading" px={0} py={{ base: 0, md: 2 }}>
                          <FeatureErrorBoundary>
                            <Suspense
                              fallback={
                                <Flex
                                  justify="center"
                                  align="center"
                                  minH="220px"
                                >
                                  <LoadingEllipsis />
                                </Flex>
                              }
                            >
                              <History
                                key={`reading-${lessonModuleNonce}`}
                                userLanguage={appLanguage}
                                lesson={activeLesson}
                                lessonContent={activeLessonContent?.reading}
                                onSkip={switchToRandomLessonMode}
                                lessonEarnedXp={activeLessonEarnedXp}
                              />
                            </Suspense>
                          </FeatureErrorBoundary>
                        </TabPanel>
                      );
                    case "grammar":
                      return (
                        <TabPanel key="grammar" px={0} py={{ base: 0, md: 2 }}>
                          <FeatureErrorBoundary>
                            <Suspense
                              fallback={
                                <Flex
                                  justify="center"
                                  align="center"
                                  minH="220px"
                                >
                                  <LoadingEllipsis />
                                </Flex>
                              }
                            >
                              <GrammarBook
                                key={`grammar-${lessonModuleNonce}`}
                                userLanguage={appLanguage}
                                activeNpub={activeNpub}
                                activeNsec={activeNsec}
                                pauseMs={
                                  user?.progress?.pauseMs ??
                                  DEFAULT_VOICE_PAUSE_MS
                                }
                                lesson={activeLesson}
                                lessonContent={activeLessonContent?.grammar}
                                isFinalQuiz={activeLesson?.isFinalQuiz || false}
                                quizConfig={
                                  activeLesson?.quizConfig || {
                                    questionsRequired: 10,
                                    passingScore: 8,
                                  }
                                }
                                onSkip={switchToRandomLessonMode}
                                onQuizPassed={handleQuizPassed}
                                onExitQuiz={handleExitQuiz}
                                onSendHelpRequest={handleSendToHelpChat}
                                lessonEarnedXp={activeLessonEarnedXp}
                              />
                            </Suspense>
                          </FeatureErrorBoundary>
                        </TabPanel>
                      );
                    case "vocabulary":
                      return (
                        <TabPanel
                          key="vocabulary"
                          px={0}
                          py={{ base: 0, md: 2 }}
                        >
                          <FeatureErrorBoundary>
                            <Suspense
                              fallback={
                                <Flex
                                  justify="center"
                                  align="center"
                                  minH="220px"
                                >
                                  <LoadingEllipsis />
                                </Flex>
                              }
                            >
                              <Vocabulary
                                key={`vocabulary-${lessonModuleNonce}`}
                                userLanguage={appLanguage}
                                activeNpub={activeNpub}
                                activeNsec={activeNsec}
                                pauseMs={
                                  user?.progress?.pauseMs ??
                                  DEFAULT_VOICE_PAUSE_MS
                                }
                                lesson={activeLesson}
                                lessonContent={activeLessonContent?.vocabulary}
                                isFinalQuiz={activeLesson?.isFinalQuiz || false}
                                quizConfig={
                                  activeLesson?.quizConfig || {
                                    questionsRequired: 10,
                                    passingScore: 8,
                                  }
                                }
                                onSkip={switchToRandomLessonMode}
                                onQuizPassed={handleQuizPassed}
                                onExitQuiz={handleExitQuiz}
                                onSendHelpRequest={handleSendToHelpChat}
                                lessonEarnedXp={activeLessonEarnedXp}
                              />
                            </Suspense>
                          </FeatureErrorBoundary>
                        </TabPanel>
                      );
                    case "game":
                      return (
                        <TabPanel key="game" px={0} py={{ base: 0, md: 2 }}>
                          {activeLesson?.isTutorial &&
                          !preGeneratedGameScenario &&
                          !tutorialGamePreparationFailed ? (
                            <TutorialGameLoadingFallback
                              supportLang={resolvedSupportLang}
                              onSkip={switchToRandomLessonMode}
                            />
                          ) : GameRouterComponent ? (
                            <GameRouterComponent
                              lessonContext={activeLesson}
                              initialScenario={
                                preGeneratedGameScenario ||
                                tutorialGameInitialScenario
                              }
                              targetLang={resolvedTargetLang}
                              supportLang={resolvedSupportLang}
                              npub={activeNpub}
                              onSkip={switchToRandomLessonMode}
                              onScenarioReady={(scenario) => {
                                if (activeLesson?.isTutorial && scenario) {
                                  setTutorialGameScenario(scenario);
                                }
                              }}
                            />
                          ) : gameLoadError ? (
                            <GameLoadErrorFallback
                              supportLang={resolvedSupportLang}
                              onRetry={handleRetryGameLoad}
                              onBack={() => handleReturnToSkillTree()}
                            />
                          ) : (
                            <GameLoadingFallback />
                          )}
                        </TabPanel>
                      );
                    case "random":
                      return (
                        <TabPanel key="random" px={0} py={{ base: 0, md: 2 }}>
                          {renderRandomPanel()}
                        </TabPanel>
                      );
                    default:
                      return null;
                  }
                })}
              </TabPanels>
            </Tabs>
          </PreparedLessonContext.Provider>
          {goalLessonReady && (
            <GoalLessonCompletion
              key={activeLesson.id}
              lesson={activeLesson}
              npub={activeNpub}
              targetLang={resolvedTargetLang}
              appLanguage={appLanguage}
              onComplete={handleGoalLessonComplete}
              preserveLesson
            />
          )}
          {!goalLessonReady && <QuestionActionArea fallback />}
        </Box>
      )}

      {helpChatMounted && (
        <FeatureErrorBoundary>
          <Suspense fallback={null}>
            <HelpChatFab
              ref={attachHelpChatRef}
              progress={user?.progress}
              appLanguage={appLanguage}
              isOpen={helpChatDisclosure.isOpen}
              onOpen={helpChatDisclosure.onOpen}
              onClose={handleCloseHelpChat}
              showFloatingTrigger={false}
            />
          </Suspense>
        </FeatureErrorBoundary>
      )}

      <PaperPencilModalSharedBackdropWrapper
        isOpen={paperPencilOpen}
        appChainOpen={appOnboardingChainOpen}
        onClose={handlePaperPencilUnderstood}
        lang={appLanguage}
      />

      <GettingStartedModalSharedBackdropWrapper
        isOpen={gettingStartedOpen}
        appChainOpen={appOnboardingChainOpen}
        onClose={handleGettingStartedSkip}
        secretKey={activeNsec}
        lang={appLanguage}
      />

      <ProficiencyTestModalSharedBackdropWrapper
        isOpen={proficiencyTestOpen}
        appChainOpen={appOnboardingChainOpen}
        onStartAtLevel={handleProficiencyStartAtLevel}
        canStartByVoice={!hasImmersionPlacement(user, resolvedTargetLang)}
        onTakeTest={handleProficiencyTakeTest}
        onClose={
          proficiencyModalDismissible &&
          hasImmersionPlacement(user, resolvedTargetLang)
            ? handleProficiencyModalClose
            : undefined
        }
        lang={appLanguage}
        targetLangLabel={
          t[`language_${resolvedTargetLang}`] ||
          TARGET_LANGUAGE_LABELS[resolvedTargetLang]
        }
      />

      {showTutorialBitcoinModal && (
        <FeatureErrorBoundary>
          <Suspense fallback={null}>
            <BitcoinSupportModal
              isOpen={showTutorialBitcoinModal}
              onClose={handleCloseTutorialBitcoinModal}
              userLanguage={appLanguage}
              identity={user?.identity || ""}
              onSelectIdentity={handleIdentitySelection}
              isIdentitySaving={isIdentitySaving}
              introSeen={seenInDocument(user)}
            />
          </Suspense>
        </FeatureErrorBoundary>
      )}

      {pendingTimeUp && !timeUpOpen && (
        <Box
          position="fixed"
          top="calc(env(safe-area-inset-top, 0px) + 64px)"
          left="50%"
          transform="translateX(-50%)"
          zIndex={90}
          pointerEvents="none"
          maxW="calc(100vw - 24px)"
        >
          <HStack
            pointerEvents="auto"
            spacing={2.5}
            px={3.5}
            py={2}
            borderRadius="full"
            bg={
              themeMode === "light"
                ? "rgba(255, 252, 247, 0.94)"
                : "rgba(15, 23, 42, 0.92)"
            }
            border="1px solid"
            borderColor={
              themeMode === "light"
                ? "rgba(63, 159, 155, 0.45)"
                : "rgba(45, 212, 191, 0.45)"
            }
            boxShadow="0 8px 24px rgba(0, 0, 0, 0.16)"
            backdropFilter="blur(12px)"
            align="center"
          >
            <Box
              as={FiClock}
              color={themeMode === "light" ? "teal.600" : "teal.300"}
              flexShrink={0}
            />
            <Text
              fontSize="xs"
              fontWeight="bold"
              color={themeMode === "light" ? "gray.800" : "white"}
              whiteSpace="nowrap"
            >
              {uiCopy(appLanguage, {
                en: `${pendingTimeUp.durationMinutes}m focus done`,
                es: `${pendingTimeUp.durationMinutes}m completados`,
                pt: `${pendingTimeUp.durationMinutes}m concluídos`,
                fr: `${pendingTimeUp.durationMinutes} min terminées`,
                it: `${pendingTimeUp.durationMinutes}m completati`,
                de: `${pendingTimeUp.durationMinutes} Min. fertig`,
                ja: `${pendingTimeUp.durationMinutes}分完了`,
                zh: `已完成 ${pendingTimeUp.durationMinutes} 分钟`,
                hi: `${pendingTimeUp.durationMinutes} मिनट पूरे`,
                ar: `${pendingTimeUp.durationMinutes} دقيقة تركيز خلصت`,
              })}
            </Text>
            <Button
              size="xs"
              h="24px"
              px={2.5}
              borderRadius="full"
              colorScheme="teal"
              variant="solid"
              boxShadow="none"
              _hover={{ opacity: 0.92, boxShadow: "none" }}
              _active={{ transform: "scale(0.96)", boxShadow: "none" }}
              onClick={() => {
                playSound(selectSound);
                clearTimeUpState();
                setTimerMinutes("10");
                handleStartTimer("10");
              }}
            >
              +10m
            </Button>
            <IconButton
              size="xs"
              w="22px"
              h="22px"
              minW="22px"
              borderRadius="full"
              variant="ghost"
              icon={<FiX size={13} />}
              color={themeMode === "light" ? "gray.600" : "gray.300"}
              aria-label={t.timer_times_up_close || "Close"}
              onClick={() => {
                playSound(selectSound);
                clearTimeUpState();
              }}
            />
          </HStack>
        </Box>
      )}

      <Modal
        isOpen={timeUpOpen}
        onClose={handleCloseTimeUp}
        isCentered
        size="lg"
        motionPreset="none"
      >
        <ModalOverlay
          motionProps={nativeOverlayMotionProps}
          bg="var(--app-overlay)"
        />
        <ModalContent
          motionProps={nativeModalMotionProps}
          bg="linear-gradient(135deg, #c084fc 0%, #22d3ee 100%)"
          color="white"
          borderRadius="2xl"
          boxShadow="2xl"
          maxW={{ base: "90%", sm: "md" }}
        >
          <ModalHeader textAlign="center" fontSize="2xl" fontWeight="bold">
            {t.timer_times_up_title || "Time's up!"}
          </ModalHeader>
          <ModalCloseButton
            color="white"
            left={appLanguage === "ar" ? 3 : undefined}
            right={appLanguage === "ar" ? "auto" : undefined}
          />
          <ModalBody py={8} px={{ base: 6, md: 8 }}>
            <VStack spacing={5} textAlign="center">
              <Box
                px={6}
                py={4}
                borderRadius="2xl"
                bg="rgba(255, 255, 255, 0.18)"
                boxShadow="0 20px 50px rgba(91, 33, 182, 0.24)"
                border="1px solid"
                borderColor="rgba(255, 255, 255, 0.3)"
              >
                <RandomCharacter
                  key={`${timeUpOpen}-${timerDurationSeconds || 0}`}
                  width="112px"
                  notSoRandomCharacter={"32"}
                />
              </Box>
              <VStack spacing={2}>
                <Text fontSize="lg" fontWeight="semibold">
                  {t.timer_times_up_subtitle || "Focus session complete"}
                </Text>
                <Text opacity={0.9} fontSize="md">
                  {timerDurationSeconds
                    ? (
                        t.timer_times_up_duration ||
                        "You stayed on task for {minutes} minutes."
                      ).replace(
                        "{minutes}",
                        String(Math.round(timerDurationSeconds / 60)),
                      )
                    : t.timer_times_up_no_duration ||
                      "Nice work wrapping up your timer."}
                </Text>
              </VStack>
            </VStack>
          </ModalBody>
          <ModalFooter gap={3} flexWrap="wrap">
            <Button
              variant="ghost"
              color="white"
              onClick={handleTimeUpButtonClose}
            >
              {t.timer_times_up_close || "Close"}
            </Button>
            <Button
              colorScheme="whiteAlpha"
              bg="white"
              color="purple.700"
              _hover={{ bg: "rgba(255, 255, 255, 0.92)" }}
              onClick={handleTimeUpRestart}
            >
              {t.timer_times_up_restart || "Start another timer"}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Daily celebration (once per day) */}
      <Modal
        isOpen={celebrateOpen}
        onClose={handleCloseDailyGoalModal}
        isCentered
        size="lg"
        motionPreset="none"
      >
        <ModalOverlay
          motionProps={nativeOverlayMotionProps}
          bg="var(--app-overlay)"
        />
        <ModalContent
          motionProps={nativeModalMotionProps}
          bg="linear-gradient(135deg, #0ea5e9 0%, #22c55e 100%)"
          color="white"
          borderRadius="2xl"
          boxShadow="2xl"
          maxW={{ base: "90%", sm: "md" }}
        >
          <ModalBody py={{ base: 8, md: 10 }} px={{ base: 6, md: 8 }}>
            <VStack spacing={{ base: 4, md: 5 }} textAlign="center">
              <VStack spacing={2}>
                <Text fontSize={{ base: "2xl", md: "3xl" }} fontWeight="bold">
                  {uiCopy(appLanguage, {
                    en: "Daily Goal Complete!",
                    es: "¡Meta diaria alcanzada!",
                    it: "Obiettivo giornaliero raggiunto!",
                    fr: "Objectif quotidien atteint !",
                    ja: "デイリー目標達成！",
                    hi: "दैनिक लक्ष्य पूरा हुआ!",
                    ar: "الهدف اليومي اكتمل!",
                    zh: "每日目标已完成！",
                    pt: "Meta diária concluída!",
                    de: "Tagesziel erreicht!",
                  })}
                </Text>
                <Text fontSize={{ base: "md", md: "lg" }} opacity={0.9}>
                  {uiCopy(appLanguage, {
                    en: "You hit today’s XP target.",
                    es: "Alcanzaste tu objetivo de XP de hoy.",
                    it: "Hai raggiunto il tuo obiettivo XP di oggi.",
                    fr: "Tu as atteint ton objectif XP d'aujourd'hui.",
                    ja: "今日のXP目標を達成しました。",
                    hi: "आपने आज का XP लक्ष्य पूरा कर लिया।",
                    ar: "حققت هدف XP بتاع النهارده.",
                    zh: "你已达成今天的 XP 目标。",
                    pt: "Você alcançou a meta de XP de hoje.",
                    de: "Du hast dein heutiges XP-Ziel erreicht.",
                  })}
                </Text>
              </VStack>

              <Box
                bg="rgba(255, 255, 255, 0.2)"
                borderRadius="xl"
                py={{ base: 4, md: 6 }}
                px={{ base: 5, md: 8 }}
                width="100%"
                border="2px solid"
                borderColor="rgba(255, 255, 255, 0.4)"
              >
                <VStack spacing={3}>
                  <HStack spacing={6} justify="center">
                    <VStack spacing={1} minW="120px">
                      <Text fontSize="xs" opacity={0.8}>
                        {uiCopy(appLanguage, {
                          en: "Goal",
                          es: "Meta",
                          it: "Obiettivo",
                          fr: "Objectif",
                          ja: "目標",
                          hi: "लक्ष्य",
                          ar: "الهدف",
                          zh: "目标",
                          pt: "Meta",
                        })}
                      </Text>
                      <Text fontSize="3xl" fontWeight="bold" color="yellow.200">
                        {dailyGoalTarget || 0} XP
                      </Text>
                    </VStack>
                  </HStack>
                  <Text fontSize="sm" opacity={0.85}>
                    {uiCopy(appLanguage, {
                      en: "Keep the streak going and come back tomorrow for a new goal!",
                      es: "¡Sigue la racha y vuelve mañana para un nuevo objetivo!",
                      it: "Mantieni la serie e torna domani per un nuovo obiettivo!",
                      fr: "Garde la série et reviens demain pour un nouvel objectif !",
                      ja: "連続記録を続けて、明日また新しい目標に挑戦しましょう！",
                      hi: "अपनी श्रृंखला बनाए रखें और नए लक्ष्य के लिए कल फिर आएँ!",
                      ar: "كمّل السلسلة وارجع بكرة لهدف جديد!",
                      zh: "保持连续学习，明天回来挑战新目标！",
                      pt: "Mantenha a sequência e volte amanhã para uma nova meta!",
                      de: "Halte deine Serie und komm morgen für ein neues Ziel zurück!",
                    })}
                  </Text>
                </VStack>
              </Box>

              {celebrateOpen && (
                <FeatureErrorBoundary>
                  <Suspense fallback={null}>
                    <DailyGoalPetPanel
                      lang={appLanguage}
                      health={celebrationPetHealth}
                      petName={user?.dailyGoalPetName || ""}
                      petType={dailyGoalPetType}
                      companionLevel={companionLevel}
                      lastOutcome="achieved"
                      lastDelta={celebrationPetDelta}
                      variant="celebration"
                      showPreview={false}
                    />
                  </Suspense>
                </FeatureErrorBoundary>
              )}

              <Button
                size={{ base: "md", md: "lg" }}
                width="100%"
                colorScheme="teal"
                onClick={handleCloseDailyGoalModal}
                fontWeight="bold"
                fontSize={{ base: "md", md: "lg" }}
                py={{ base: 5, md: 6 }}
              >
                {uiCopy(appLanguage, {
                  en: "Keep learning",
                  es: "Seguir practicando",
                  pt: "Continuar aprendendo",
                  it: "Continua ad imparare",
                  fr: "Continuer à apprendre",
                  ja: "学習を続ける",
                  hi: "सीखना जारी रखें",
                  ar: "كمّل تعلّم",
                  zh: "继续学习",
                })}
              </Button>
            </VStack>
          </ModalBody>
        </ModalContent>
      </Modal>

      {/* Companion unlock celebration modal */}
      <Modal
        isOpen={!!companionUnlockModal}
        onClose={handleCloseCompanionUnlockModal}
        returnFocusOnClose={false}
        closeOnOverlayClick={false}
        closeOnEsc={false}
        isCentered
        size="lg"
        motionPreset="none"
      >
        <ModalOverlay
          motionProps={nativeOverlayMotionProps}
          bg="var(--app-overlay)"
        />
        <ModalContent
          motionProps={nativeModalMotionProps}
          bg="linear-gradient(135deg, #0891b2 0%, #06b6d4 42%, #0e7490 100%)"
          color="white"
          borderRadius="2xl"
          boxShadow="0 28px 80px rgba(8, 145, 178, 0.52)"
          maxW={{ base: "90%", sm: "md" }}
        >
          <ModalBody py={10} px={{ base: 5, md: 8 }}>
            <VStack spacing={6} textAlign="center">
              <VStack spacing={2}>
                <Text fontSize={{ base: "2xl", md: "3xl" }} fontWeight="bold">
                  {uiCopy(appLanguage, {
                    en: "{companion} unlocked!",
                    es: "¡Desbloqueaste {companion}!",
                    pt: "{companion} desbloqueado!",
                    it: "{companion} sbloccato!",
                    fr: "{companion} débloqué !",
                    ja: "{companion}をアンロック！",
                    hi: "{companion} अनलॉक हुआ!",
                    ar: "{companion} اتفتح!",
                    zh: "{companion} 已解锁！",
                    de: "{companion} freigeschaltet!",
                  }).replace("{companion}", companionUnlockModal?.name || "")}
                </Text>
                <Text
                  fontSize="md"
                  opacity={0.9}
                  lineHeight="1.45"
                  whiteSpace="pre-line"
                >
                  {uiCopy(appLanguage, {
                    en: "You reached Level {level}.\nThis companion can join you now.",
                    es: "Llegaste al nivel {level}.\nEste compañero ya puede acompañarte.",
                    pt: "Você chegou ao nível {level}.\nEste companheiro já pode ir com você.",
                    it: "Hai raggiunto il livello {level}.\nQuesto compagno ora può unirsi a te.",
                    fr: "Tu as atteint le niveau {level}.\nCe compagnon peut maintenant te rejoindre.",
                    ja: "レベル{level}に到達しました。\nこの相棒を連れていけます。",
                    hi: "आप स्तर {level} पर पहुंच गए।\nयह साथी अब आपके साथ आ सकता है।",
                    ar: "وصلت للمستوى {level}.\nالرفيق ده يقدر ينضم لك دلوقتي.",
                    zh: "你达到了等级 {level}。\n这个伙伴现在可以加入你了。",
                    de: "Du hast Level {level} erreicht.\nDieser Begleiter kann jetzt mitkommen.",
                  }).replace(
                    "{level}",
                    String(companionUnlockModal?.unlockLevel || companionLevel),
                  )}
                </Text>
              </VStack>

              {Boolean(companionUnlockModal) && (
                <FeatureErrorBoundary>
                  <Suspense fallback={null}>
                    <DailyGoalPetPanel
                      lang={appLanguage}
                      health={100}
                      petName={companionUnlockModal?.name || ""}
                      petType={companionUnlockModal?.type || DEFAULT_PET_TYPE}
                      companionLevel={
                        companionUnlockModal?.reachedLevel || companionLevel
                      }
                      variant="celebration"
                      celebrationTone="unlock"
                      showPreview={false}
                    />
                  </Suspense>
                </FeatureErrorBoundary>
              )}

              <VStack spacing={4} w="100%">
                <Button
                  size="lg"
                  width="100%"
                  bg="white"
                  color="#0e7490"
                  _hover={{ bg: "rgba(255, 255, 255, 0.92)" }}
                  _active={{ bg: "rgba(255, 255, 255, 0.82)" }}
                  onClick={handleEquipCompanionUnlock}
                  fontWeight="bold"
                  fontSize="lg"
                  py={6}
                >
                  {uiCopy(appLanguage, {
                    en: "Equip",
                    es: "Equipar",
                    pt: "Equipar",
                    it: "Equipaggia",
                    fr: "Équiper",
                    ja: "設定する",
                    hi: "लगाएँ",
                    ar: "استخدمه",
                    zh: "装备",
                    de: "Auswählen",
                  })}
                </Button>
                <Button
                  size="md"
                  width="100%"
                  variant="ghost"
                  color="white"
                  _hover={{ bg: "rgba(207, 250, 254, 0.24)" }}
                  onClick={handleCloseCompanionUnlockModal}
                >
                  {uiCopy(appLanguage, {
                    en: "Keep current",
                    es: "Mantener actual",
                    pt: "Manter atual",
                    it: "Mantieni attuale",
                    fr: "Garder l'actuel",
                    ja: "今のまま",
                    hi: "मौजूदा रखें",
                    ar: "خليك على الحالي",
                    zh: "保留当前",
                    de: "Aktuellen behalten",
                  })}
                </Button>
              </VStack>
            </VStack>
          </ModalBody>
        </ModalContent>
      </Modal>

      {/* Lesson Completion Celebration Modal */}
      <Modal
        isOpen={showCompletionModal}
        onClose={handleCloseCompletionModal}
        returnFocusOnClose={false}
        isCentered
        size="lg"
        motionPreset="none"
      >
        <ModalOverlay
          motionProps={nativeOverlayMotionProps}
          bg="var(--app-overlay)"
        />
        <ModalContent
          motionProps={nativeModalMotionProps}
          bg="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
          color="white"
          borderRadius="2xl"
          boxShadow="2xl"
          maxW={{ base: "calc(100% - 24px)", sm: "md" }}
          maxH={{ base: "calc(100dvh - 16px)", sm: "calc(100dvh - 24px)" }}
          overflow="hidden"
        >
          <ModalBody
            py={{ base: hasRoomyPhoneViewport ? 6 : 5, md: 12 }}
            px={{ base: hasRoomyPhoneViewport ? 6 : 5, md: 8 }}
            overflowX="hidden"
            overflowY="auto"
          >
            <VStack
              spacing={{ base: hasRoomyPhoneViewport ? 5 : 4, md: 6 }}
              textAlign="center"
            >
              <Box
                bg="rgba(255, 255, 255, 0.2)"
                borderRadius="full"
                p={{ base: hasRoomyPhoneViewport ? 3 : 2, md: 4 }}
                border="2px solid"
                borderColor="rgba(255, 255, 255, 0.3)"
                boxShadow="0 20px 40px rgba(0, 0, 0, 0.18)"
              >
                <RandomCharacter
                  key={`${completedLessonData?.lessonId || "lesson"}-${
                    showCompletionModal ? "open" : "closed"
                  }`}
                  width={`${completionCharacterSize}px`}
                  containerHeight={completionCharacterSize}
                  notSoRandomCharacter={"27"}
                />
              </Box>

              {/* Title */}
              <VStack spacing={{ base: 1, md: 2 }}>
                <Text
                  fontSize={{
                    base: hasRoomyPhoneViewport ? "3xl" : "2xl",
                    md: "3xl",
                  }}
                  fontWeight="bold"
                  lineHeight="1.15"
                >
                  {completedLessonData?.chapterTitle
                    ? chapterCompleteText(appLanguage)
                    : uiCopy(appLanguage, {
                        en: "Lesson Complete!",
                        es: "¡Lección Completada!",
                        pt: "Lição concluída!",
                        it: "Lezione Completata!",
                        fr: "Leçon terminée !",
                        ja: "レッスン完了！",
                        hi: "पाठ पूरा हुआ!",
                        ar: "الدرس اكتمل!",
                        zh: "课程完成！",
                      })}
                </Text>
                <Text
                  fontSize={{
                    base: hasRoomyPhoneViewport ? "lg" : "md",
                    md: "lg",
                  }}
                  opacity={0.9}
                >
                  {(completedLessonData?.chapterTitle ||
                    completedLessonData?.title)?.[appLanguage] ||
                    (completedLessonData?.chapterTitle ||
                      completedLessonData?.title)?.en}
                </Text>
              </VStack>

              <ChallengeCompleteNote
                challenge={completedLessonData?.challenge}
                appLanguage={appLanguage}
              />

              {/* XP Award Display */}
              <Box
                bg="rgba(255, 255, 255, 0.2)"
                borderRadius="xl"
                py={{ base: hasRoomyPhoneViewport ? 5 : 4, md: 6 }}
                px={{ base: hasRoomyPhoneViewport ? 7 : 5, md: 8 }}
                width="100%"
                border="2px solid"
                borderColor="rgba(255, 255, 255, 0.4)"
              >
                <VStack spacing={{ base: 1, md: 2 }}>
                  <Text
                    fontSize="sm"
                    textTransform="uppercase"
                    letterSpacing="wide"
                    opacity={0.8}
                  >
                    {uiCopy(appLanguage, {
                      en: "XP Earned",
                      es: "XP Ganado",
                      pt: "XP ganho",
                      it: "XP Guadagnato",
                      fr: "XP gagnés",
                      ja: "獲得XP",
                      hi: "प्राप्त XP",
                      ar: "XP المكتسبة",
                      zh: "获得的 XP",
                    })}
                  </Text>
                  <Text
                    fontSize={{
                      base: hasRoomyPhoneViewport ? "5xl" : "4xl",
                      md: "5xl",
                    }}
                    fontWeight="bold"
                    color="yellow.300"
                    lineHeight="1"
                  >
                    +{completedLessonData?.xpEarned || 0}
                  </Text>
                  <Text fontSize="sm" opacity={0.8}>
                    {uiCopy(appLanguage, {
                      en: "Experience Points",
                      es: "Puntos de Experiencia",
                      pt: "Pontos de experiência",
                      it: "Punti Esperienza",
                      fr: "Points d'expérience",
                      ja: "経験値",
                      hi: "अनुभव अंक",
                      ar: "نقاط الخبرة",
                      zh: "经验值",
                    })}
                  </Text>

                  <Box w="100%" pt={{ base: 2, md: 4 }} mt={{ base: 1, md: 2 }}>
                    {(() => {
                      const totalXp = Math.max(
                        0,
                        Number(completedLessonData?.totalXp) || 0,
                        Number(userProgress?.totalXp) || 0,
                        Number(
                          getLanguageXp(
                            useUserStore.getState()?.user?.progress || {},
                            completedLessonData?.targetLang ||
                              resolvedTargetLang,
                          ),
                        ) || 0,
                      );
                      const levelNumber = Math.floor(totalXp / 100) + 1;
                      const levelProgress = totalXp % 100;

                      return (
                        <XpProgressHeader
                          levelText={`${uiCopy(appLanguage, {
                            en: "Level",
                            es: "Nivel",
                            pt: "Nível",
                            it: "Livello",
                            fr: "Niveau",
                            de: "Level",
                            ja: "レベル",
                            hi: "स्तर",
                            ar: "المستوى",
                            zh: "等级",
                            ru: "Уровень",
                          })} ${levelNumber}`}
                          xpText={`XP ${totalXp}`}
                          progressPct={levelProgress}
                          levelTextProps={{ color: "white" }}
                        />
                      );
                    })()}
                  </Box>
                </VStack>
              </Box>

              {/* Continue Button */}
              <Button
                size="lg"
                width="100%"
                bg="white"
                color="purple.600"
                _hover={{ bg: "rgba(255, 255, 255, 0.92)" }}
                _active={{ bg: "rgba(255, 255, 255, 0.82)" }}
                onClick={handleCloseCompletionModal}
                fontWeight="bold"
                fontSize={{
                  base: hasRoomyPhoneViewport ? "lg" : "md",
                  md: "lg",
                }}
                py={{ base: hasRoomyPhoneViewport ? 7 : 6, md: 6 }}
              >
                {uiCopy(appLanguage, {
                  en: "Continue",
                  es: "Continuar",
                  pt: "Continuar",
                  it: "Continua",
                  fr: "Continuer",
                  ja: "続ける",
                  hi: "जारी रखें",
                  ar: "كمّل",
                  zh: "继续",
                })}
              </Button>
            </VStack>
          </ModalBody>
        </ModalContent>
      </Modal>

      {/* Today's Focus single-tap luminous transition & finale overlay */}
      <FocusTransitionOverlay
        celebration={plateCelebration}
        snapshot={plateSnapshot}
        petType={dailyGoalPetType}
        appLanguage={appLanguage}
        nextLessonTitle={nextUnlockedFocusLessonTitle}
        isLaunchingNext={isLaunchingPlateCourse}
        onContinue={() => handlePlateCelebrationContinue()}
        onViewNotes={() => {
          void handlePlateCelebrationContinue({ skipReward: true });
          setNotesOpen(true);
        }}
      />

      {inviteReward.kind && (
        <FeatureErrorBoundary>
          <Suspense fallback={null}>
            {inviteReward.kind === "welcome" ? (
              <InviteWelcomeCard
                isOpen={inviteReward.isOpen}
                onClose={handleInviteRewardContinue}
                lang={appLanguage}
                status={invitePasses.status}
                petType={dailyGoalPetType}
              />
            ) : (
              <InviteRewardModal
                isOpen={inviteReward.isOpen}
                onContinue={handleInviteRewardContinue}
                isContinuing={isLaunchingPlateCourse}
                kind={inviteReward.kind}
                lang={appLanguage}
                status={invitePasses.status}
                sharedCodes={invitePasses.sharedCodes}
                onShared={invitePasses.markShared}
                petType={dailyGoalPetType}
              />
            )}
          </Suspense>
        </FeatureErrorBoundary>
      )}

      <SaveKeyModalGate
        isOpen={saveKey.isOpen}
        onClose={handleSaveKeyContinue}
        isContinuing={isLaunchingPlateCourse}
        nextCourse={saveKey.nextCourse}
        lang={appLanguage}
      />

      {/* Proficiency Level Completion Celebration Modal */}
      <Modal
        isOpen={showProficiencyCompletionModal}
        onClose={handleCloseProficiencyCompletionModal}
        isCentered
        size="lg"
        closeOnOverlayClick={true}
        motionPreset="none"
      >
        <ModalOverlay
          motionProps={nativeOverlayMotionProps}
          bg="var(--app-overlay)"
        />
        <ModalContent
          motionProps={nativeModalMotionProps}
          bg={
            completedProficiencyData?.level
              ? CEFR_LEVEL_INFO[completedProficiencyData.level]?.gradient ||
                "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
              : "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
          }
          color="white"
          borderRadius="2xl"
          boxShadow="2xl"
          maxW={{ base: "90%", sm: "md" }}
        >
          <ModalBody py={12} px={8}>
            <VStack spacing={6} textAlign="center">
              <CelebrationOrb
                size={140}
                accentGradient="linear(135deg, green.300, green.400, teal.400)"
                particleColor="green.200"
              />

              {/* Title */}
              <VStack spacing={2}>
                <Text fontSize="3xl" fontWeight="bold">
                  {uiCopy(appLanguage, {
                    en: "Level Complete!",
                    es: "¡Nivel Completado!",
                    it: "Livello completato!",
                    fr: "Niveau terminé !",
                    ja: "レベル完了！",
                    hi: "स्तर पूरा हुआ!",
                    zh: "等级完成！",
                    pt: "Nível concluído!",
                    de: "Niveau abgeschlossen!",
                    ar: "المستوى اكتمل!",
                  })}
                </Text>
                <Text fontSize="2xl" opacity={0.95} fontWeight="semibold">
                  {completedProficiencyData?.level} -{" "}
                  {CEFR_LEVEL_INFO[completedProficiencyData?.level]?.name[
                    appLanguage
                  ] ||
                    CEFR_LEVEL_INFO[completedProficiencyData?.level]?.name.en}
                </Text>
              </VStack>

              {/* Completion Message */}
              <Box
                bg="rgba(255, 255, 255, 0.2)"
                borderRadius="xl"
                py={6}
                px={8}
                width="100%"
                border="2px solid"
                borderColor="rgba(255, 255, 255, 0.4)"
              >
                <VStack spacing={3}>
                  <Text fontSize="lg" fontWeight="bold">
                    {uiCopy(appLanguage, {
                      en: "Congratulations!",
                      es: "¡Felicitaciones!",
                      it: "Congratulazioni!",
                      fr: "Félicitations !",
                      ja: "おめでとうございます！",
                      hi: "बधाई हो!",
                      zh: "恭喜！",
                      pt: "Parabéns!",
                      de: "Glückwunsch!",
                      ar: "مبروك!",
                    })}
                  </Text>
                  <Text fontSize="md" opacity={0.9}>
                    {completedProficiencyData?.nextLevel
                      ? uiCopy(appLanguage, {
                          en: `You've unlocked level ${completedProficiencyData.nextLevel}`,
                          es: `Has desbloqueado el nivel ${completedProficiencyData.nextLevel}`,
                          pt: `Você desbloqueou o nível ${completedProficiencyData.nextLevel}`,
                          it: `Hai sbloccato il livello ${completedProficiencyData.nextLevel}`,
                          fr: `Tu as débloqué le niveau ${completedProficiencyData.nextLevel}`,
                          ja: `レベル${completedProficiencyData.nextLevel}が開放されました`,
                          hi: `आपने स्तर ${completedProficiencyData.nextLevel} खोल लिया है`,
                          zh: `你已解锁等级 ${completedProficiencyData.nextLevel}`,
                          de: `Du hast Niveau ${completedProficiencyData.nextLevel} freigeschaltet`,
                          ar: `فتحت المستوى ${completedProficiencyData.nextLevel}`,
                        })
                      : uiCopy(appLanguage, {
                          en: "You've completed all levels!",
                          es: "¡Has completado todos los niveles!",
                          pt: "Você concluiu todos os níveis!",
                          it: "Hai completato tutti i livelli!",
                          fr: "Tu as terminé tous les niveaux !",
                          ja: "すべてのレベルを完了しました！",
                          hi: "आपने सभी स्तर पूरे कर लिए हैं!",
                          zh: "你已完成所有等级！",
                          de: "Du hast alle Niveaus abgeschlossen!",
                          ar: "خلّصت كل المستويات!",
                        })}
                  </Text>
                </VStack>
              </Box>

              {/* Continue Button */}
              <Button
                size="lg"
                width="100%"
                bg="white"
                color={
                  completedProficiencyData?.level
                    ? CEFR_LEVEL_INFO[completedProficiencyData.level]?.color ||
                      "purple.600"
                    : "purple.600"
                }
                _hover={{ bg: "rgba(255, 255, 255, 0.92)" }}
                _active={{ bg: "rgba(255, 255, 255, 0.82)" }}
                onClick={handleCloseProficiencyCompletionModal}
                fontWeight="bold"
                fontSize="lg"
                py={6}
              >
                {completedProficiencyData?.nextLevel
                  ? uiCopy(appLanguage, {
                      en: "Go to Next Level",
                      es: "Ir al Siguiente Nivel",
                      pt: "Ir para o próximo nível",
                      it: "Vai al livello successivo",
                      fr: "Aller au niveau suivant",
                      ja: "次のレベルへ",
                      hi: "अगले स्तर पर जाएँ",
                      zh: "前往下一等级",
                      de: "Zum nächsten Niveau",
                      ar: "روح للمستوى الجاي",
                    })
                  : uiCopy(appLanguage, {
                      en: "Continue",
                      es: "Continuar",
                      pt: "Continuar",
                      it: "Continua",
                      fr: "Continuer",
                      ja: "続ける",
                      hi: "जारी रखें",
                      zh: "继续",
                      ar: "كمّل",
                    })}
              </Button>
            </VStack>
          </ModalBody>
        </ModalContent>
      </Modal>
    </Box>
  );
}

// ─── Modal Gates ──────────────────────────────────────────────────────────
// These tiny wrappers subscribe to useModalStore so the top-bar modals can
// react to dailyGoalOpen / timerModalOpen without re-rendering App. App passes
// stable props (data + callbacks); only the Gate re-renders on flag flip.

function OnboardingChainBackdrop({ appChainOpen }) {
  // One persistent, solid dim shared by the whole onboarding modal chain.
  // Perf notes:
  // - No backdrop-filter. A full-screen blur is re-rasterized every frame while
  //   the modals cross-fade — that was the jitter. A solid translucent fill is
  //   ~free for the compositor.
  // - Always mounted and opacity-toggled (not mount/unmounted), so it can't
  //   flicker if the chain flag blips between steps; a solid-color opacity fade
  //   is cheap and stays on one stable layer.
  // Combine both halves of the chain here: proficiency/gettingStarted arrive via
  // appChainOpen, while dailyGoal/timer are read from the store. This keeps the
  // dim up for the whole sequence (no gap between any two steps) without making
  // the App component subscribe to the two store booleans.
  const dailyGoalOpen = useModalStore((s) => s.dailyGoalOpen);
  const timerModalOpen = useModalStore((s) => s.timerModalOpen);
  const chainOpen = appChainOpen || dailyGoalOpen || timerModalOpen;
  // Latch the dim on through brief gaps between consecutive chain steps. When one
  // modal closes a frame before the next opens (e.g. proficiency -> "how it
  // works"), chainOpen blips false; the opacity transition would start fading
  // and then snap back, which reads as a flash. So turn the dim on instantly but
  // only turn it off after a short grace, cancelled if the next step opens.
  const [visible, setVisible] = useState(chainOpen);
  useEffect(() => {
    if (chainOpen) {
      setVisible(true);
      return undefined;
    }
    const timer = setTimeout(() => setVisible(false), 160);
    return () => clearTimeout(timer);
  }, [chainOpen]);
  return (
    <Portal>
      <Box
        aria-hidden="true"
        position="fixed"
        inset="0"
        zIndex="1300"
        pointerEvents="none"
        bg="var(--app-overlay)"
        opacity={visible ? 1 : 0}
        transition="opacity 0.16s ease"
      />
    </Portal>
  );
}

function DailyGoalModalGate({ appChainOpen, ...props }) {
  const isOpen = useModalStore((s) => s.dailyGoalOpen);
  // Sibling-aware: keeps useSharedBackdrop true across the (flushSync, gap-free)
  // daily-goal → timer swap, so the shared dim never blinks to this modal's own
  // overlay mid-handoff.
  const siblingOpen = useModalStore((s) => s.timerModalOpen);
  // Dismissible (close button + overlay/esc) when opened manually from the top
  // bar; locked during onboarding.
  const dismissible = useModalStore((s) => s.dailyGoalDismissible);
  // Lazy-mount: don't put the heavy modal subtree in the React tree until
  // the first open. Once mounted it stays mounted (so subsequent opens just
  // flip isOpen). This matched the perf pattern of FlashcardPracticeGate,
  // which the user reported as the only modal that "opens how I expect".
  const hasEverOpened = useRef(false);
  if (isOpen) hasEverOpened.current = true;
  if (!hasEverOpened.current) return null;
  return (
    <FeatureErrorBoundary>
      <Suspense fallback={null}>
        <DailyGoalModal
          isOpen={isOpen}
          useSharedBackdrop={appChainOpen || isOpen || siblingOpen}
          dismissible={dismissible}
          {...props}
        />
      </Suspense>
    </FeatureErrorBoundary>
  );
}

function SessionTimerModalGate({ appChainOpen, ...props }) {
  const isOpen = useModalStore((s) => s.timerModalOpen);
  // Sibling-aware (see DailyGoalModalGate) so the shared dim survives the swap.
  const siblingOpen = useModalStore((s) => s.dailyGoalOpen);
  const hasEverOpened = useRef(false);
  if (isOpen) hasEverOpened.current = true;
  if (!hasEverOpened.current) return null;
  return (
    <FeatureErrorBoundary>
      <Suspense fallback={null}>
        <SessionTimerModal
          isOpen={isOpen}
          useSharedBackdrop={appChainOpen || isOpen || siblingOpen}
          {...props}
        />
      </Suspense>
    </FeatureErrorBoundary>
  );
}

function ProficiencyTestModalSharedBackdropWrapper({
  isOpen,
  appChainOpen,
  ...props
}) {
  const hasEverOpened = useRef(false);
  if (isOpen) hasEverOpened.current = true;
  if (!hasEverOpened.current) return null;
  return (
    <FeatureErrorBoundary>
      <Suspense fallback={null}>
        <ProficiencyTestModal
          isOpen={isOpen}
          useSharedBackdrop={isOpen || appChainOpen}
          {...props}
        />
      </Suspense>
    </FeatureErrorBoundary>
  );
}

function PaperPencilModalSharedBackdropWrapper({
  isOpen,
  appChainOpen,
  ...props
}) {
  const hasEverOpened = useRef(false);
  if (isOpen) hasEverOpened.current = true;
  if (!hasEverOpened.current) return null;
  return (
    <FeatureErrorBoundary>
      <Suspense fallback={null}>
        <PaperPencilModal
          isOpen={isOpen}
          useSharedBackdrop={isOpen || appChainOpen}
          {...props}
        />
      </Suspense>
    </FeatureErrorBoundary>
  );
}

function GettingStartedModalSharedBackdropWrapper({
  isOpen,
  appChainOpen,
  ...props
}) {
  const hasEverOpened = useRef(false);
  if (isOpen) hasEverOpened.current = true;
  if (!hasEverOpened.current) return null;
  return (
    <FeatureErrorBoundary>
      <Suspense fallback={null}>
        <GettingStartedModal
          isOpen={isOpen}
          useSharedBackdrop={isOpen || appChainOpen}
          {...props}
        />
      </Suspense>
    </FeatureErrorBoundary>
  );
}

function SaveKeyModalGate({ isOpen, ...props }) {
  // Until the window has loaded, the voice waits instead of describing what is
  // behind it.
  useHandsFreeVoiceAdapter(
    isOpen
      ? { id: "save-key-loading", priority: SAVE_KEY_PRIORITY - 1, ready: false }
      : null,
  );
  // Chosen on the first open and kept, so the open window is never replaced.
  const windowRef = useRef(null);
  if (isOpen) windowRef.current ||= loadedSaveKeyModal || SaveKeyModal;
  const Window = windowRef.current;
  if (!Window) return null;
  return (
    <FeatureErrorBoundary>
      <Suspense fallback={null}>
        <Window isOpen={isOpen} {...props} />
      </Suspense>
    </FeatureErrorBoundary>
  );
}

const MEMORY_CRYSTAL_SHARDS = [
  { x: 0, y: -32, size: 6.5, color: "#fde68a", delay: 0 },
  { x: 16, y: -28, size: 6.5, color: "#99f6e4", delay: 0 },
  { x: 28, y: -16, size: 6.5, color: "#fef3c7", delay: 0 },
  { x: 32, y: 0, size: 6.5, color: "#67e8f9", delay: 0 },
  { x: 28, y: 16, size: 6.5, color: "#fde68a", delay: 0 },
  { x: 16, y: 28, size: 6.5, color: "#5eead4", delay: 0 },
  { x: 0, y: 32, size: 6.5, color: "#fef3c7", delay: 0 },
  { x: -16, y: 28, size: 6.5, color: "#67e8f9", delay: 0 },
  { x: -28, y: 16, size: 6.5, color: "#fde68a", delay: 0 },
  { x: -32, y: 0, size: 6.5, color: "#99f6e4", delay: 0 },
  { x: -28, y: -16, size: 6.5, color: "#fef3c7", delay: 0 },
  { x: -16, y: -28, size: 6.5, color: "#fde68a", delay: 0 },
];

const MEMORY_CRYSTAL_SHAPES = [
  "polygon(50% 0%, 100% 45%, 62% 100%, 5% 60%)",
  "polygon(35% 0%, 100% 28%, 72% 100%, 0% 68%)",
  "polygon(62% 0%, 100% 62%, 42% 100%, 0% 35%)",
];

function NoteCaptureCrystalShards() {
  return (
    <Box
      position="absolute"
      inset={0}
      pointerEvents="none"
      aria-hidden="true"
      zIndex={51}
      overflow="visible"
      sx={{
        "@keyframes memoryCrystalGather": {
          "0%": {
            opacity: 0,
            transform:
              "translate(-50%, -50%) translate3d(var(--shard-x), var(--shard-y), 0) scale(0.25) rotate(var(--shard-start-rotate))",
          },
          "12%": { opacity: 0.75 },
          "38%": {
            opacity: 1,
            transform:
              "translate(-50%, -50%) translate3d(var(--shard-wander-x), var(--shard-wander-y), 0) scale(1.15) rotate(var(--shard-wander-rotate))",
          },
          "52%": { opacity: 0.5 },
          "68%": {
            opacity: 1,
            transform:
              "translate(-50%, -50%) translate3d(var(--shard-near-x), var(--shard-near-y), 0) scale(0.85) rotate(var(--shard-near-rotate))",
          },
          "88%": {
            opacity: 0.9,
            transform:
              "translate(-50%, -50%) translate3d(0, 0, 0) scale(0.4) rotate(var(--shard-end-rotate))",
          },
          "100%": {
            opacity: 0,
            transform:
              "translate(-50%, -50%) translate3d(0, 0, 0) scale(0.08) rotate(var(--shard-end-rotate))",
          },
        },
        "@keyframes memoryCrystalCatch": {
          "0%, 64%": {
            opacity: 0,
            transform: "translate(-50%, -50%) scale(0.25)",
          },
          "80%": {
            opacity: 0.9,
            transform: "translate(-50%, -50%) scale(1.2)",
          },
          "100%": {
            opacity: 0,
            transform: "translate(-50%, -50%) scale(0.35)",
          },
        },
        "@keyframes crystalShardGlint": {
          "0%, 18%, 100%": {
            opacity: 0,
            transform: "scale(0.35) rotate(0deg)",
          },
          "38%": {
            opacity: 1,
            transform: "scale(1.35) rotate(45deg)",
          },
          "58%": {
            opacity: 0.18,
            transform: "scale(0.65) rotate(82deg)",
          },
        },
        "@media (prefers-reduced-motion: reduce)": {
          "& [data-memory-crystal], & [data-crystal-catch]": {
            animation: "none",
            opacity: 0,
          },
        },
      }}
    >
      {MEMORY_CRYSTAL_SHARDS.map((shard, index) => {
        const direction = index % 2 === 0 ? 1 : -1;
        const wanderX = Math.round(shard.x * 0.72);
        const wanderY = Math.round(shard.y * 0.72);
        const nearX = Math.round(shard.x * 0.24);
        const nearY = Math.round(shard.y * 0.24);
        const startRotate = ((index * 37) % 120) - 60;
        const mainShape =
          MEMORY_CRYSTAL_SHAPES[index % MEMORY_CRYSTAL_SHAPES.length];
        return (
          <Box
            key={`${shard.x}-${shard.y}`}
            data-memory-crystal
            position="absolute"
            top="50%"
            left="50%"
            width={`${shard.size * 2.2}px`}
            height={`${shard.size * 2.2}px`}
            opacity={0}
            animation="memoryCrystalGather 2550ms ease-in-out both"
            animationDelay={`${shard.delay}ms`}
            willChange="transform, opacity"
            style={{
              "--shard-x": `${shard.x}px`,
              "--shard-y": `${shard.y}px`,
              "--shard-wander-x": `${wanderX}px`,
              "--shard-wander-y": `${wanderY}px`,
              "--shard-near-x": `${nearX}px`,
              "--shard-near-y": `${nearY}px`,
              "--shard-start-rotate": `${startRotate}deg`,
              "--shard-wander-rotate": `${startRotate + direction * 65}deg`,
              "--shard-near-rotate": `${startRotate + direction * 125}deg`,
              "--shard-end-rotate": `${startRotate + direction * 195}deg`,
            }}
          >
            <Box
              position="absolute"
              top="8%"
              left="29%"
              width="46%"
              height={`${62 + (index % 3) * 5}%`}
              background={`linear-gradient(135deg, rgba(255,255,255,0.98) 0%, ${shard.color} 42%, ${shard.color} 100%)`}
              clipPath={mainShape}
              filter={`drop-shadow(0 0 ${shard.size + 2}px ${shard.color})`}
              _after={{
                content: '""',
                position: "absolute",
                top: "11%",
                left: "23%",
                width: "34%",
                height: "48%",
                bg: "rgba(255,255,255,0.76)",
                clipPath: "polygon(50% 0%, 100% 100%, 0% 78%)",
              }}
            />
            <Box
              position="absolute"
              top={`${13 + (index % 2) * 12}%`}
              left="1%"
              width="31%"
              height="37%"
              background={`linear-gradient(145deg, rgba(255,255,255,0.9), ${shard.color})`}
              clipPath={
                MEMORY_CRYSTAL_SHAPES[
                  (index + 1) % MEMORY_CRYSTAL_SHAPES.length
                ]
              }
              filter={`drop-shadow(0 0 ${shard.size}px ${shard.color})`}
              transform={`rotate(${direction * -24}deg)`}
            />
            <Box
              position="absolute"
              right="2%"
              bottom={`${5 + (index % 3) * 5}%`}
              width="24%"
              height="31%"
              background={`linear-gradient(145deg, rgba(255,255,255,0.86), ${shard.color})`}
              clipPath={
                MEMORY_CRYSTAL_SHAPES[
                  (index + 2) % MEMORY_CRYSTAL_SHAPES.length
                ]
              }
              filter={`drop-shadow(0 0 ${shard.size}px ${shard.color})`}
              transform={`rotate(${direction * 31}deg)`}
            />
            <Box
              position="absolute"
              top={`${18 + (index % 3) * 12}%`}
              left={`${48 + (index % 2) * 8}%`}
              width="32%"
              height="32%"
              bg="rgba(255,255,255,0.98)"
              clipPath="polygon(50% 0%, 59% 39%, 100% 50%, 59% 61%, 50% 100%, 41% 61%, 0% 50%, 41% 39%)"
              opacity={0}
              animation="crystalShardGlint 900ms ease-in-out 2 both"
              animationDelay={`${320 + shard.delay + index * 35}ms`}
              filter="drop-shadow(0 0 3px rgba(255,255,255,0.95))"
            />
          </Box>
        );
      })}
      <Box
        data-crystal-catch
        position="absolute"
        top="50%"
        left="50%"
        width="28px"
        height="28px"
        opacity={0}
        animation="memoryCrystalCatch 2740ms ease-out both"
        willChange="transform, opacity"
      >
        {[0, 1, 2].map((layer) => (
          <Box
            key={layer}
            position="absolute"
            inset={`${layer * 21}%`}
            background={
              layer === 0
                ? "linear-gradient(135deg, rgba(255,255,255,0.98), rgba(103,232,249,0.72))"
                : layer === 1
                  ? "rgba(94,234,212,0.9)"
                  : "white"
            }
            clipPath="polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)"
            filter={
              layer === 0
                ? "drop-shadow(0 0 8px rgba(103,232,249,0.9))"
                : undefined
            }
            transform={`rotate(${layer * 45}deg)`}
          />
        ))}
        <Box
          position="absolute"
          top="-12%"
          right="-8%"
          width="28%"
          height="34%"
          bg="white"
          clipPath={MEMORY_CRYSTAL_SHAPES[1]}
          transform="rotate(24deg)"
        />
        <Box
          position="absolute"
          bottom="-8%"
          left="2%"
          width="22%"
          height="29%"
          bg="#99f6e4"
          clipPath={MEMORY_CRYSTAL_SHAPES[2]}
          transform="rotate(-31deg)"
        />
      </Box>
    </Box>
  );
}

const MotionBox = motion.create(Box);

function BottomActionBar({
  t,
  onOpenSettings,
  onOpenTeams,
  onOpenNotes,
  showTranslations = true,
  onToggleTranslations,
  translationLabel,
  appLanguage = "en",
  targetLang = "es",
  onNavigateToSkillTree,
  viewMode,
  onOpenHelpChat,
  playSound,
  helpLabel,
  hasPendingTeamInvite = false,
  notesIsLoading = false,
  notesIsDone = false,
  pathMode = "tutor",
  shouldAutoMinimize = false,
  onMinimizedChange,
  onPathModeChange,
  onScrollToLatest,
  currentTab,
}) {
  const themeMode = useThemeStore((s) => s.themeMode);
  const isLightTheme = themeMode === "light";
  const menuLabels = useMemo(
    () => getActivityMenuLabels(appLanguage, t),
    [appLanguage, t],
  );
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const feedbackCopy = getAppFeedbackCopy(appLanguage);
  const playFeedbackSelectSound = useCallback(
    () => playSound?.(selectSound),
    [playSound],
  );
  const reportIssue = useMemo(
    () => ({
      label: feedbackCopy.button,
      onClick: () => {
        playSound?.(selectSound);
        setIsFeedbackOpen(true);
      },
    }),
    [feedbackCopy.button, playSound],
  );
  const feedbackModal = (
    <FeedbackContactModal
      isOpen={isFeedbackOpen}
      onClose={() => setIsFeedbackOpen(false)}
      language={appLanguage}
      title={feedbackCopy.title}
      body={feedbackCopy.body}
      emailSubject="Piyali feedback"
      onSelectSound={playFeedbackSelectSound}
      mailIcon={<PaperLetter size={22} />}
      InstagramIcon={FaInstagram}
      closeIcon={<FiX size="1.15em" />}
    />
  );
  const settingsLabel = menuLabels.settings;
  const helpChatLabel = helpLabel || menuLabels.assistant;
  const teamsLabel = menuLabels.teams;
  const notesLabel = menuLabels.memory;
  const modeMenuLabel = menuLabels.mode;
  const backLabel = menuLabels.back;
  const closeMenuLabel = menuLabels.closeMenu;

  // Path mode configuration
  const ALPHABET_LANGS = [
    "ru",
    "ja",
    "en",
    "es",
    "pt",
    "fr",
    "it",
    "nl",
    "de",
    "nah",
    "el",
    "pl",
    "ga",
    "yua",
  ];
  const PATH_MODES = [
    {
      id: "plate",
      label: uiCopy(appLanguage, PLATE_TITLE_COPY),
      icon: PiSealQuestionDuotone,
    },
    {
      id: "path",
      label:
        t?.app_mode_path ||
        uiCopy(appLanguage, {
          en: "Lessons",
          es: "Lecciones",
          pt: "Lições",
          it: "Lezioni",
          fr: "Leçons",
          de: "Lektionen",
          ja: "レッスン",
          hi: "पाठ",
          ar: "الدروس",
          zh: "课程",
        }),
      icon: PiPath,
    },
    {
      id: "flashcards",
      label: t?.app_mode_cards || uiCopy(appLanguage, grammarCopy.vocabulary),
      icon: PiCardsBold,
    },
    ...(hasGrammarDeck(targetLang)
      ? [{ id: "grammar", label: uiCopy(appLanguage, grammarCopy.title), icon: CiEdit }]
      : []),
    ...(ALPHABET_LANGS.includes(targetLang)
      ? [
          {
            id: "alphabet",
            label:
              t?.app_mode_phonics ||
              uiCopy(appLanguage, {
                en: "Phonics",
                es: "Fonética",
                pt: "Fonética",
                it: "Fonetica",
                fr: "Phonétique",
                de: "Phonetik",
                ja: "フォニックス",
                hi: "ध्वनिकी",
                ar: "الصوتيات",
                zh: "自然拼读",
              }),
            icon: LuLanguages,
          },
        ]
      : []),
    {
      id: "conversations",
      label:
        t?.app_mode_conversation ||
        uiCopy(appLanguage, {
          en: "Conversation",
          es: "Conversación",
          pt: "Conversação",
          it: "Conversazione",
          fr: "Conversation",
          de: "Gespräch",
          ja: "会話",
          hi: "बातचीत",
          ar: "المحادثة",
          zh: "会话",
        }),
      icon: RiChat3Line,
    },
    {
      id: "tutor",
      label:
        t?.app_mode_tutor ||
        uiCopy(appLanguage, {
          en: "Tutor",
          es: "Tutor",
          pt: "Tutor",
          it: "Tutor",
          fr: "Tuteur",
          de: "Tutor",
          ja: "チューター",
          hi: "ट्यूटर",
          ar: "المعلّم",
          zh: "导师",
        }),
      icon: RiBook2Line,
    },
  ];

  const currentMode =
    PATH_MODES.find((m) => m.id === pathMode) || PATH_MODES[0];
  const CurrentModeIcon = currentMode.icon;

  useEffect(() => {
    onMinimizedChange?.(false);
  }, [onMinimizedChange]);

  const handleActionClick = (action) => {
    if (!action) return;
    playSound?.(selectSound);
    action();
  };

  const isRTL = appLanguage === "ar";

  const questionMenuSlot = useQuestionActionStore((state) => state.menuSlot);
  const voiceActive = useHandsFreeVoiceStore((s) => s.active);
  const voiceStatus = useHandsFreeVoiceStore((s) => s.status);
  const showFullNavigation = isFullNavigationSkillTreeMode(viewMode, pathMode);
  const activityMenu = Boolean(questionMenuSlot);

  const renderActivityMenu = (placement = "top-start") => (
    <ActivityMenu
      placement={placement}
      label={currentMode.label || modeMenuLabel}
      modesLabel={currentMode.label || modeMenuLabel}
      modesIcon={<CurrentModeIcon size={20} />}
      closeLabel={closeMenuLabel}
      reportIssue={reportIssue}
      backLabel={backLabel}
      items={[
        {
          id: "settings",
          label: settingsLabel,
          icon: <SettingsIcon boxSize={5} />,
          onClick: () => handleActionClick(onOpenSettings),
        },
        {
          id: "teams",
          label: teamsLabel,
          icon: (
            <Box position="relative" display="inline-flex" overflow="visible">
              <TbHeartHandshake size={20} />
              {hasPendingTeamInvite && (
                <Box
                  position="absolute"
                  top="-4px"
                  right="-5px"
                  w="9px"
                  h="9px"
                  borderRadius="full"
                  bg="red.500"
                  border="2px solid"
                  borderColor={isLightTheme ? "#f4eee5" : "gray.800"}
                  aria-hidden="true"
                />
              )}
            </Box>
          ),
          onClick: () => handleActionClick(onOpenTeams),
        },
        {
          id: "help",
          label: helpChatLabel,
          icon: <MdOutlineSupportAgent size={20} />,
          onClick: () => handleActionClick(onOpenHelpChat),
          disabled: !onOpenHelpChat,
        },
        {
          id: "notes",
          label: notesLabel,
          icon: notesIsDone ? (
            <RiBookmarkFill size={20} />
          ) : (
            <RiBookmarkLine size={20} />
          ),
          buttonBg: notesIsDone ? "teal.400" : undefined,
          buttonColor: notesIsDone ? "white" : undefined,
          onClick: () => handleActionClick(onOpenNotes),
        },
      ]}
      modes={PATH_MODES}
      selectedMode={pathMode}
      onSelectMode={(modeId) => {
        playSound?.("modeSwitch");
        if (viewMode !== "skillTree") {
          onNavigateToSkillTree?.();
          if (modeId !== pathMode) {
            onPathModeChange?.(modeId);
          }
        } else if (modeId === pathMode && modeId === "path") {
          onScrollToLatest?.();
        } else {
          onPathModeChange?.(modeId);
        }
      }}
      onOpen={() => playSound?.(selectSound)}
      decoration={notesIsDone ? <NoteCaptureCrystalShards /> : null}
      triggerIcon={
        // The menu button stays the plain 9-dot icon in Voice-Only Mode too;
        // voice status and controls live in the menu's header slot.
        <Box position="relative" display="inline-flex" overflow="visible">
          {notesIsDone ? (
            <BookmarkSaved size={20} />
          ) : (
            <PiDotsNineBold size={22} color={menuDotsColor(isLightTheme)} />
          )}
          {hasPendingTeamInvite && (
            <Box
              position="absolute"
              top="-3px"
              right="-4px"
              w="9px"
              h="9px"
              borderRadius="full"
              bg="red.500"
              border="2px solid"
              borderColor={isLightTheme ? "var(--app-page-bg)" : "gray.900"}
              aria-hidden="true"
            />
          )}
        </Box>
      }
      triggerProps={{
        "aria-label": currentMode.label || modeMenuLabel,
        color: notesIsDone
          ? "var(--chakra-colors-yellow-400, #D69E2E)"
          : isLightTheme
            ? "#1f1912"
            : "var(--app-text-primary)",
        animation: notesIsDone
          ? "activityMenuMemoryCatch 2760ms linear both"
          : undefined,
        sx: {
          "@keyframes activityMenuMemoryCatch": {
            "0%": { transform: "translateY(0) scale(1)" },
            "36%": { transform: "translateY(-0.5px) scale(1.015)" },
            "66%": { transform: "translateY(1px) scale(0.965)" },
            "84%": { transform: "translateY(-2px) scale(1.075)" },
            "100%": { transform: "translateY(0) scale(1)" },
          },
          "@media (prefers-reduced-motion: reduce)": {
            animation: "none",
          },
        },
      }}
    />
  );

  if (activityMenu) {
    return (
      <>
        {createPortal(renderActivityMenu("top-start"), questionMenuSlot)}
        {feedbackModal}
      </>
    );
  }

  if (!showFullNavigation && !(voiceActive && voiceStatus !== "yielding")) {
    // Keep the feedback modal mounted if it was opened before the bar hid.
    return feedbackModal;
  }

  return (
    <>
      <CompactActionBar dir={isRTL ? "rtl" : "ltr"}>
        {renderActivityMenu("top")}
      </CompactActionBar>
      {feedbackModal}
    </>
  );
}
