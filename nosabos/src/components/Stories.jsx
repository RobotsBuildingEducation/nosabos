import { usePreparedLessonQuestion } from "../features/lessonPreparation/PreparedLessonContext";
import { getSpeechPracticeErrorFeedback } from "../utils/speechPracticeFeedback.js";
import { getReportedMicIssue } from "../utils/micAccess";
import { focusedLessonPrompt } from "../utils/learningIntelligenceModel";
import ActivityActionRow from "./ActivityActionRow";
import QuestionActionArea from "./QuestionActionArea";
import FeedbackRail from "./FeedbackRail";
// components/Stories.jsx
import React, {
  useEffect,
  useState,
  useRef,
  useCallback,
  useMemo,
} from "react";
import {
  Box,
  Button,
  Text,
  VStack,
  HStack,
  Center,
  useToast,
  Badge,
  IconButton,
  Spacer,
  Divider,
  Input,
  Tag,
  TagLabel,
  Flex,
  SlideFade,
  Spinner,
} from "@chakra-ui/react";
import { motion } from "framer-motion";
import { FaArrowLeft, FaStop, FaPen, FaMicrophone } from "react-icons/fa";
import { FiRadio, FiHeadphones } from "react-icons/fi";
import { MdOutlineTranslate } from "react-icons/md";
import { FaWandMagicSparkles } from "react-icons/fa6";
import { PiSpeakerHighDuotone } from "react-icons/pi";
import { useNavigate } from "react-router-dom";
import {
  doc,
  setDoc,
  increment,
  addDoc,
  collection,
  serverTimestamp,
  onSnapshot,
} from "firebase/firestore";
import {
  database,
  storyModel,
  storyRevisionModel,
} from "../firebaseResources/firebaseResources";
import useUserStore from "../hooks/useUserStore";
import { t, translations } from "../utils/translation";
import { WaveBar } from "./WaveBar";
import { awardXp } from "../utils/utils";
import { captureCompanionMemory } from "../utils/companionMemory";
import { getLanguageXp } from "../utils/progressTracking";
import {
  SOFT_STOP_BUTTON_BG,
  SOFT_STOP_BUTTON_EDGE,
  SOFT_STOP_BUTTON_HOVER_BG,
} from "../utils/softStopButton";
import {
  getTTSPlayer,
  primeTTSAudio,
  stopAllTTSPlayback,
  TTS_LANG_TAG,
} from "../utils/tts";
import { extractCEFRLevel } from "../utils/cefrUtils";
import { eloForUser, practiceLevelForElo, generationPerformanceContextFor, questionWorthForUser } from "../utils/performanceEloModel";
import { getUserProficiencyLevel } from "../utils/cefrProgress";
import { evaluateAttemptStrict, speechReasonTips } from "../utils/speechEvaluation";
import { SpeakSuccessCard } from "./SpeakSuccessCard";
import { useSpeechPractice } from "../hooks/useSpeechPractice";
import useHandsFreeVoiceStore, {
  holdHandsFreeMic,
  noteHandsFreeAudioTap,
  noteHandsFreeHandAction,
  useHandsFreeVoiceAdapter,
} from "../hooks/useHandsFreeVoiceStore";
import { voiceHandBeat } from "../utils/lessonVoiceHands";
import {
  buildSpeakingStoryVoiceConfig,
  speakingFeedbackRelay,
  speakingStoryStage,
} from "../features/stories/storySpeakingVoice";
import VoiceWaveIcon from "./VoiceWaveIcon";
import StoryLoadingScreen from "../features/stories/StoryLoadingScreen";
import RandomCharacter from "./RandomCharacter";
import useSoundSettings from "../hooks/useSoundSettings";
import { submitActionSound, nextButtonSound, deliciousSound, selectSound } from "../constants/sounds";
import { getBidiTextProps, mergeBidiSx } from "../utils/bidiText";
import { createStoryPlan, buildStoryDiversityPrompt, recordStoryHistory } from "../features/stories/storyDiversity";
import { generatePracticeStory } from "../features/stories/practiceStoryGeneration";
import { questionSquircleStyle } from "./questionUiStyles";
const StoryComprehension = React.lazy(
  () => import("../features/stories/StoryComprehension"),
);
import { chooseStoryMode, rotateStoryMode, STORY_MODES } from "../features/stories/storySession";
import { buildSpeakingStoryPrompt, getStoryDifficulty } from "../features/stories/storyPrompts";
import StoryCharacterAvatar from "../features/stories/StoryCharacterAvatar";
import { storyCopy } from "../features/stories/storyCopy";
import { storyServices } from "../features/stories/storyServices";
import {
  PRACTICE_STORY_TURN_XP,
  claimPracticeStoryTurnReward,
} from "../features/stories/practiceStoryRewards";
import {
  DEFAULT_SUPPORT_LANGUAGE,
  DEFAULT_TARGET_LANGUAGE,
  normalizePracticeLanguage,
  normalizeSupportLanguage,
} from "../constants/languages";
import {
  getStoryCharacterVoice,
  getStoryCharacterPersonality,
  getStoryCharacterPortraitId,
} from "../features/stories/storyCharacters";

const renderSpeakerIcon = (loading) =>
  loading ? <Spinner size="xs" /> : <PiSpeakerHighDuotone />;
const APP_SURFACE = "var(--app-surface)";
const APP_SURFACE_ELEVATED = "var(--app-surface-elevated)";
const APP_SURFACE_MUTED = "var(--app-surface-muted)";
const APP_BORDER = "var(--app-border)";
const APP_BORDER_STRONG = "var(--app-border-strong)";
const APP_TEXT_PRIMARY = "var(--app-text-primary)";
const APP_TEXT_SECONDARY = "var(--app-text-secondary)";
const APP_TEXT_MUTED = "var(--app-text-muted)";
const APP_SHADOW = "var(--app-shadow-soft)";
const STORY_PRIMARY_BUTTON_BG = "#14b8a6";
const STORY_PRIMARY_BUTTON_HOVER_BG = "#0d9488";
const STORY_PRIMARY_BUTTON_EDGE = "#0f766e";

/* ================================
   ENV / API
=================================== */
const RESPONSES_URL = import.meta.env.VITE_RESPONSES_URL;

/* ================================
   Helpers / Language utils
=================================== */
const isoNow = () => {
  try {
    return new Date().toISOString();
  } catch {
    return String(Date.now());
  }
};

const strongNpub = (user) =>
  (
    user?.id ||
    user?.local_npub ||
    localStorage.getItem("local_npub") ||
    ""
  ).trim();

const LLM_LANG_NAME = (code) =>
  ({
    en: "English",
    es: "Spanish",
    ar: "Egyptian Arabic",
    hi: "Hindi",
    pt: "Brazilian Portuguese",
    fr: "French",
    it: "Italian",
    ja: "Japanese",
    nl: "Dutch",
    nah: "Eastern Huasteca Nahuatl",
    ru: "Russian",
    de: "German",
    el: "Greek",
    pl: "Polish",
    ga: "Irish",
    yua: "Yucatec Maya",
  })[code] || code;

const BCP47 = {
  es: { stt: "es-MX", tts: "es-MX" },
  en: { stt: "en-US", tts: "en-US" },
  hi: { stt: "hi-IN", tts: "hi-IN" },
  pt: { stt: "pt-BR", tts: "pt-BR" },
  fr: { stt: "fr-FR", tts: "fr-FR" },
  it: { stt: "it-IT", tts: "it-IT" },
  ja: { stt: "ja-JP", tts: "ja-JP" },
  nl: { stt: "nl-NL", tts: "nl-NL" },
  nah: { stt: "es-MX", tts: "es-MX" }, // fallback if Eastern Huasteca Nahuatl is unsupported by engines
  ru: { stt: "ru-RU", tts: "ru-RU" },
  de: { stt: "de-DE", tts: "de-DE" },
  el: { stt: "el-GR", tts: "el-GR" },
  pl: { stt: "pl-PL", tts: "pl-PL" },
  ga: { stt: "ga-IE", tts: "ga-IE" },
  yua: { stt: "es-MX", tts: "es-MX" },
};

const supportStoryText = (lang, values) =>
  values?.[lang] || values?.en || "";

const resolveStoryLanguages = ({ targetLang, supportLang, progress, uiLang }) => {
  const resolvedTargetLang = normalizePracticeLanguage(
    targetLang || progress?.targetLang,
    DEFAULT_TARGET_LANGUAGE,
  );
  const requestedSupportLang = supportLang || progress?.supportLang;
  const resolvedSupportLang =
    requestedSupportLang === "bilingual"
      ? normalizeSupportLanguage(uiLang, DEFAULT_SUPPORT_LANGUAGE)
      : normalizeSupportLanguage(
          requestedSupportLang || uiLang,
          DEFAULT_SUPPORT_LANGUAGE,
        );
  return { targetLang: resolvedTargetLang, supportLang: resolvedSupportLang };
};

const resolveStoryTitleText = (value, uiLang = "en", supportLang = "en", targetLang = "es") => {
  if (!value) return "";
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) {
    return value.map((v) => resolveStoryTitleText(v, uiLang, supportLang, targetLang)).filter(Boolean).join(" ");
  }
  if (typeof value === "object") {
    const candidate =
      value[uiLang] ||
      value[supportLang] ||
      value[targetLang] ||
      value.en ||
      value.es ||
      value.title ||
      value.name ||
      Object.values(value).find((v) => typeof v === "string" && v.trim() && !v.startsWith("[object")) ||
      "";
    if (typeof candidate === "string") return candidate.trim();
    if (typeof candidate === "object" && candidate !== null && candidate !== value) {
      return resolveStoryTitleText(candidate, uiLang, supportLang, targetLang);
    }
  }
  const str = String(value).trim();
  return str === "[object Object]" ? "" : str;
};

const toLangKey = (value) => {
  const raw = String(value ?? "")
    .trim()
    .toLowerCase();
  if (!raw) return null;
  if (["en", "english"].includes(raw)) return "en";
  if (["es", "spanish", "español"].includes(raw)) return "es";
  if (["ar", "arz", "arabic", "egyptian arabic", "عربي", "العربية"].includes(raw))
    return "ar";
  if (["zh", "zh-cn", "chinese", "mandarin", "mandarin chinese", "中文", "普通话"].includes(raw))
    return "zh";
  if (["pt", "portuguese", "português", "portugues"].includes(raw)) return "pt";
  if (["fr", "french", "francés", "francais", "français"].includes(raw))
    return "fr";
  if (["it", "italian", "italiano"].includes(raw)) return "it";
  if (["hi", "hindi", "हिंदी", "hindustani"].includes(raw)) return "hi";
  if (["ja", "japanese", "japonés", "japones", "giapponese", "japonais", "日本語"].includes(raw)) return "ja";
  if (["nl", "dutch", "nederlands", "holandés", "holandes"].includes(raw))
    return "nl";
  if (
    [
      "nah",
      "nahuatl",
      "náhuatl",
      "eastern huasteca nahuatl",
      "náhuatl huasteco",
    ].includes(raw)
  )
    return "nah";
  if (["ru", "russian", "ruso", "русский"].includes(raw)) return "ru";
  if (["de", "german", "alemán", "aleman", "deutsch"].includes(raw))
    return "de";
  if (["el", "greek", "griego", "ελληνικά", "ελληνικα"].includes(raw))
    return "el";
  if (["pl", "polish", "polaco", "polski"].includes(raw)) return "pl";
  if (["ga", "irish", "irlandés", "irlandes", "gaeilge"].includes(raw))
    return "ga";
  if (["yua", "yucatec maya", "maya yucateco", "maaya t'aan"].includes(raw))
    return "yua";
  return null;
};

const DISPLAY_LANG_NAME = (code, uiLang) => {
  const dict = translations[uiLang] || translations.en || {};
  const fallback = translations.en || {};
  const langKey = toLangKey(code);
  if (langKey) {
    const key = `language_${langKey}`;
    return dict[key] || fallback[key] || langKey;
  }
  const raw = String(code ?? "").trim();
  return raw || LLM_LANG_NAME(code);
};

const getAppUILang = () => {
  const user = useUserStore.getState().user;
  const lang = user?.appLanguage || localStorage.getItem("appLanguage") || "en";
  return ["es", "pt", "it", "fr", "de", "ja", "hi", "ar", "zh"].includes(lang) ? lang : "en";
};

/* ================================
   Shared Progress (global XP + settings)
=================================== */
function useSharedProgress(activeNpub = "", preparation = null) {
  const user = useUserStore((s) => s.user);
  const npub = activeNpub?.trim?.() || strongNpub(user);
  const hasStoreProgress = Boolean(
    user?.progress && typeof user.progress === "object",
  );
  const [xp, setXp] = useState(0);
  const [progress, setProgress] = useState(() => ({
    level: "beginner",
    targetLang: "es",
    supportLang: "en", // 'en' | 'es' | 'bilingual'
    ...(preparation ? { ...preparation.user?.progress, targetLang: preparation.targetLang, supportLang: preparation.supportLang } : {}),
  }));

  // ✅ NEW: track when we've loaded progress at least once
  const [progressReady, setProgressReady] = useState(Boolean(preparation));

  useEffect(() => {
    if (!hasStoreProgress) return;
    const p = user.progress || {};
    const targetLang = [
      "nah",
      "es",
      "pt",
      "en",
      "fr",
      "it",
      "nl",
      "ja",
      "ru",
      "de",
      "el",
      "pl",
      "ga",
      "yua",
    ].includes(p.targetLang)
      ? p.targetLang
      : "es";
    const langXp = getLanguageXp(p, targetLang);

    setXp(Number.isFinite(langXp) ? langXp : 0);
    setProgress({
      level: p.level || "beginner",
      targetLang,
      supportLang: [
        "en",
        "es",
        "pt",
        "it",
        "fr",
        "de",
        "ja",
        "hi",
        "ar",
        "zh",
        "bilingual",
      ].includes(p.supportLang)
        ? p.supportLang
        : "en",
    });
    setProgressReady(true);
  }, [hasStoreProgress, user?.progress]);

  useEffect(() => {
    // If we don't have an npub, just mark as ready and keep defaults
    if (!npub) {
      setProgressReady(true);
      return;
    }
    if (hasStoreProgress) return;

    const ref = doc(database, "users", npub);
    const unsub = onSnapshot(ref, (snap) => {
      const data = snap.exists() ? snap.data() : {};
      const p = data?.progress || {};

      const targetLang = [
        "nah",
        "es",
        "pt",
        "en",
        "fr",
        "it",
        "nl",
        "ja",
        "ru",
        "de",
        "el",
        "pl",
        "ga",
        "yua",
      ].includes(p.targetLang)
        ? p.targetLang
        : "es";

      const langXp = getLanguageXp(p, targetLang);

      setXp(Number.isFinite(langXp) ? langXp : 0);
      setProgress({
        level: p.level || "beginner",
        targetLang,
        supportLang: ["en", "es", "pt", "it", "fr", "de", "ja", "hi", "ar", "zh", "bilingual"].includes(p.supportLang)
          ? p.supportLang
          : "en",
      });

      // ✅ we've seen the first snapshot (existing doc or not)
      setProgressReady(true);
    });

    return () => unsub();
  }, [npub, hasStoreProgress]);

  const levelNumber = Math.floor(xp / 100) + 1;
  const progressPct = Math.min(100, xp % 100);

  // ✅ return the ready flag
  return { xp, levelNumber, progressPct, progress, npub, progressReady };
}

/* ================================
   Global XP helpers + logging
=================================== */
// async function awardXp(npub, amount) {
//   if (!npub || !amount) return;
//   const ref = doc(database, "users", npub);
//   await setDoc(
//     ref,
//     { xp: increment(Math.round(amount)), updatedAt: isoNow() },
//     { merge: true }
//   );
// }

async function saveStoryTurn(npub, payload) {
  if (!npub) return;
  const col = collection(database, "users", npub, "storyTurns");
  await addDoc(col, {
    ...payload,
    createdAt: serverTimestamp(),
    createdAtClient: Date.now(),
    origin: "story",
  });
}

/* ================================
   UI text (driven by APP UI language only)
=================================== */
function useUIText(uiLang, level) {
  return useMemo(() => {
    return {
      header: t(uiLang, "story_header_roleplay"),
      rolePrompt: t(uiLang, "story_role_prompt"),
      rolePlaceholder: t(uiLang, "story_role_placeholder"),
      startRole: t(uiLang, "story_start_role"),
      updateRole: t(uiLang, "story_update_role"),
      editRole: t(uiLang, "story_edit_role"),
      cancelEdit: t(uiLang, "story_cancel_edit"),
      playing: t(uiLang, "story_playing"),
      playTarget: (name) => t(uiLang, "story_play_target").replace("{name}", name),
      listen: t(uiLang, "story_listen"),
      stop: t(uiLang, "story_stop"),
      startPractice:
        t(uiLang, "story_start_practice") ||
        supportStoryText(uiLang, {
          en: "Practice",
          es: "Practicar",
          hi: "अभ्यास",
          it: "Pratica",
          fr: "Pratiquer",
          ar: "تدريب",
        }) ||
        "Practice",
      practiceThis: t(uiLang, "story_practice_this"),
      skip: t(uiLang, "story_skip"),
      finish: t(uiLang, "story_finish_role"),
      record: t(uiLang, "story_record"),
      stopRecording: t(uiLang, "story_stop_recording"),
      progress: t(uiLang, "story_progress"),
      noStory: t(uiLang, "story_no_role"),
      generatingTitle: t(uiLang, "story_generating_role_title"),
      generatingSub: t(uiLang, "story_generating_role_sub"),
      almost: t(uiLang, "story_almost"),
      wellDone: t(uiLang, "story_well_done"),
      score: t(uiLang, "story_score"),
      xp: t(uiLang, "ra_label_xp") || "XP",
      levelLabel: t(uiLang, "story_level"),
      levelValue:
        {
          beginner: t(uiLang, "onboarding_level_beginner"),
          intermediate: t(uiLang, "onboarding_level_intermediate"),
          advanced: t(uiLang, "onboarding_level_advanced"),
        }[level] || level,
      tts_synthesizing: t(uiLang, "tts_synthesizing"),
    };
  }, [uiLang, level]);
}

/* ================================
   Normalization / Scoring (multi-lang)
=================================== */

/* ================================
   Main Component
=================================== */
export default function StoryMode(props) {
  const user = useUserStore((s) => s.user);
  const preparedQuestion = usePreparedLessonQuestion("stories", props.lesson);
  const pinnedMode =
    props.lessonContent?.topic === "tutorial"
      ? "speaking"
      : props.lessonContent?.storyMode &&
        STORY_MODES.includes(props.lessonContent.storyMode)
      ? props.lessonContent.storyMode
      : null;

  const [activeMode, setActiveMode] = useState(() =>
    preparedQuestion.ticket?.options.storyMode || pinnedMode || chooseStoryMode(props.lessonContent),
  );
  const [cycle, setCycle] = useState(0);

  const baseScope = JSON.stringify([
    user?.id,
    props.targetLang || user?.progress?.targetLang,
    props.supportLang || user?.progress?.supportLang,
    props.lesson?.id,
    props.lessonContent?.topic,
    props.lessonContent?.scenario,
  ]);

  useEffect(() => {
    if (pinnedMode && pinnedMode !== activeMode) {
      setActiveMode(pinnedMode);
    }
  }, [pinnedMode, activeMode]);

  const handleNewStory = useCallback(() => {
    if (pinnedMode) {
      setActiveMode(pinnedMode);
    } else {
      const nextMode = rotateStoryMode(activeMode, props.lessonContent);
      setActiveMode(nextMode);
    }
    setCycle((c) => c + 1);
  }, [pinnedMode, activeMode, props.lessonContent]);

  return (
    <Box w="100%" maxW="1280px" mx="auto" px={{ base: 2, md: 4 }}>
      <StoryActivity
        key={`${baseScope}-${activeMode}-${cycle}`}
        {...props}
        mode={activeMode}
        onNewStory={handleNewStory}
      />
    </Box>
  );
}

function StoryActivity(props) {
  const mode = props.mode;
  return mode === "speaking" ? (
    <SpeakingStoryMode {...props} />
  ) : (
    <StoryComprehensionSettings {...props} mode={mode} />
  );
}

function StoryComprehensionSettings(props) {
  const preparedQuestion = usePreparedLessonQuestion("stories", props.lesson);
  const { progress, npub, progressReady } = useSharedProgress(props.activeNpub, preparedQuestion.ticket?.context);
  const uiLang = getAppUILang();
  const { targetLang, supportLang } = resolveStoryLanguages({
    targetLang: props.targetLang,
    supportLang: props.supportLang,
    progress,
    uiLang,
  });
  const effectiveLang = normalizeSupportLanguage(supportLang || uiLang, "en");
  const copy = storyCopy(effectiveLang);

  const loadingFallback = (
    <StoryLoadingScreen
      title={copy.loading}
      subtitle={copy.loadingSub}
      onSkip={props.onSkip}
      skipLabel={copy.skip}
      variant={props.mode || "radio"}
    />
  );

  if (!progressReady) {
    return loadingFallback;
  }
  return (
    <React.Suspense fallback={loadingFallback}>
      <StoryComprehension
        {...props}
        npub={npub}
        uiLang={uiLang}
        targetLang={targetLang}
        supportLang={supportLang}
        targetName={LLM_LANG_NAME(targetLang)}
        supportName={LLM_LANG_NAME(supportLang)}
        cefrLevel={
          props.lesson?.cefrLevel ||
          props.lessonContent?.cefrLevel ||
          (props.lesson?.id
            ? extractCEFRLevel(props.lesson.id)
            : getUserProficiencyLevel(progress, targetLang))
        }
      />
    </React.Suspense>
  );
}

function SpeakingStoryMode({
  userLanguage = "en",
  lesson = null,
  lessonContent = null,
  onSkip = null,
  onNewStory = null,
  pauseMs = 2000,
  lessonEarnedXp = 0,
  targetLang: targetLangProp = "",
  supportLang: supportLangProp = "",
  activeNpub = "",
}) {
  const navigate = useNavigate();
  const toast = useToast();
  const user = useUserStore((s) => s.user);
  const preparedQuestion = usePreparedLessonQuestion("stories", lesson);
  const playSound = useSoundSettings((s) => s.playSound);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, []);

  // Shared settings + XP
  const { progress, npub, progressReady } = useSharedProgress(activeNpub, preparedQuestion.ticket?.context);

  const uiLang = getAppUILang();
  const { targetLang, supportLang } = resolveStoryLanguages({
    targetLang: targetLangProp,
    supportLang: supportLangProp,
    progress,
    uiLang,
  });

  // Repair/ephemeral lessons carry an explicit CEFR level; regular path lessons
  // can still derive it from their level-coded id.
  const curriculumCefrLevel =
    lesson?.cefrLevel ||
    lessonContent?.cefrLevel ||
    (lesson?.id
      ? extractCEFRLevel(lesson.id)
      : getUserProficiencyLevel(progress, targetLang));
  const cefrLevel = preparedQuestion.ticket?.options.cefrLevel || (lesson?.isTutorial || lesson?.isFinalQuiz || lessonContent?.isGoal || lessonContent?.isRepair
    ? curriculumCefrLevel
    : practiceLevelForElo(eloForUser(user, targetLang)));

  // APP/UI copy and support translations follow the resolved support language.
  const effectiveLang = normalizeSupportLanguage(supportLang || uiLang, "en");
  const copy = storyCopy(effectiveLang);
  const uiText = useUIText(effectiveLang, progress.level);
  const targetTextProps = getBidiTextProps(targetLang);
  const supportTextProps = getBidiTextProps(supportLang);

  const targetDisplayName = DISPLAY_LANG_NAME(targetLang, effectiveLang);

  // State
  const [storyData, setStoryData] = useState(null);
  const [storyType, setStoryType] = useState(null); // 'paragraph' | 'conversation'
  const [currentSentenceIndex, setCurrentSentenceIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const isStreamingRef = useRef(false);
  const [generationError, setGenerationError] = useState(false);

  const [isPlayingTarget, setIsPlayingTarget] = useState(false);
  const [isSynthesizingTarget, setIsSynthesizingTarget] = useState(false);
  const [playingLineIndex, setPlayingLineIndex] = useState(null);
  const [revealedTranslations, setRevealedTranslations] = useState({});
  const [sentenceTranslations, setSentenceTranslations] = useState({});
  const [translatingSentences, setTranslatingSentences] = useState({});
  const [sentenceCompleted, setSentenceCompleted] = useState(false); // Track when sentence is completed but not advanced
  const [lastSuccessInfo, setLastSuccessInfo] = useState(null);
  const [lastFeedback, setLastFeedback] = useState(null);
  const [isEvaluatingAnswer, setIsEvaluatingAnswer] = useState(false);

  // accumulate this session, but award only at end
  const [sessionXp, setSessionXp] = useState(0);
  const [sessionSummary, setSessionSummary] = useState({ passed: 0, total: 0 });

  // Highlighting (target full story)
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [highlightedWordIndex, setHighlightedWordIndex] = useState(-1);
  const [tokenizedText, setTokenizedText] = useState(null);
  const [boundarySupported, setBoundarySupported] = useState(null);

  // Refs
  const audioRef = useRef(null);
  const storyCacheRef = useRef(null);
  const storyWorthReadyRef = useRef(Promise.resolve());
  const generationRequestRef = useRef(0);
  useEffect(() => () => { generationRequestRef.current++; }, []);
  const highlightIntervalRef = useRef(null);
  const currentUtteranceRef = useRef(null);
  const animationFrameRef = useRef(null);
  const currentAudioRef = useRef(null);
  const audioRequestRef = useRef(0);
  const eventSourceRef = useRef(null);
  const activeSentenceRef = useRef(null);

  useEffect(() => {
    if (currentSentenceIndex > 0 && activeSentenceRef.current) {
      activeSentenceRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [currentSentenceIndex]);
  const currentAudioUrlRef = useRef(null);
  const sessionAwardedRef = useRef(false);
  const rewardedSentenceKeysRef = useRef(new Set());
  const usageStatsRef = useRef({
    ttsCalls: 0,
    storyGenerations: 0,
    lastResetDate: new Date().toDateString(),
  });

  /* ------------------------- Tokenization for highlighting ------------------------- */
  const WORD_TOKEN_REGEX = /(\p{L}[\p{L}\p{M}'-]*|\s+|[^\s\p{L}\p{M}]+)/gu;

  const createTokenMap = useCallback((text) => {
    const tokens = [];
    const charToWord = new Map();
    let charIndex = 0;
    let wordIndex = 0;

    for (const match of text.matchAll(WORD_TOKEN_REGEX)) {
      const token = match[0];
      const isWord = /\p{L}/u.test(token);
      const start = charIndex;
      const end = start + token.length;

      tokens.push({ text: token, isWord, startChar: start, endChar: end });

      if (isWord) {
        for (let i = 0; i < token.length; i++)
          charToWord.set(start + i, wordIndex);
        wordIndex++;
      }
      charIndex = end;
    }

    return {
      tokens,
      wordIndexByChar: (ci) => charToWord.get(ci) ?? -1,
      totalWords: wordIndex,
    };
  }, []);

  /* ------------------------- Character Voice Mapping ------------------------- */
  // Voices categorized by typical sound. Stories assign these once per character.
  const MALE_CHARACTER_VOICES = [
    "echo",
    "verse",
    "ash",
    "cedar",
    "ballad",
    "alloy",
  ];
  const FEMALE_CHARACTER_VOICES = ["shimmer", "coral", "sage", "marin"];
  const STORY_NARRATOR_VOICE = "echo";

  const canonicalCharacterName = (name) =>
    String(name || "")
      .trim()
      .toLowerCase();

  const normalizeCharacterGender = (gender) => {
    const value = String(gender || "")
      .trim()
      .toLowerCase();
    if (["female", "feminine", "woman", "girl", "f"].includes(value))
      return "female";
    if (["male", "masculine", "man", "boy", "m"].includes(value))
      return "male";
    return "";
  };

  // Common name patterns (covers Spanish, English, Portuguese, French, Italian)
  const FEMININE_NAME_PATTERNS = [
    /a$/i, // Maria, Elena, Sofia, Ana, Laura
    /^mar[iy]/i, // Maria, Marie, Mary
    /^ana/i,
    /^sofia/i,
    /^elena/i,
    /^carmen/i,
    /^rosa/i,
    /^lucia/i,
    /^isabel/i,
  ];

  const inferCharacterGender = (name) =>
    FEMININE_NAME_PATTERNS.some((pattern) => pattern.test(name || ""))
      ? "female"
      : "male";

  // Build a stable voice mapping for characters in the current story.
  // No Math.random here: each character keeps the same voice across playback.
  const characterVoiceMap = useMemo(() => {
    const map = new Map();
    if (!storyData?.sentences) return map;

    const characters = [];
    const seen = new Set();

    storyData.sentences.forEach((sentence) => {
      const name = String(sentence.character || "").trim();
      if (!name) return;
      const key = canonicalCharacterName(name);
      const gender = normalizeCharacterGender(sentence.gender);
      const existing = characters.find((character) => character.key === key);
      if (existing) {
        if (!existing.gender && gender) existing.gender = gender;
        return;
      }
      if (seen.has(key)) return;
      seen.add(key);
      characters.push({ key, name, gender });
    });

    const genderIndex = { male: 0, female: 0 };
    characters.forEach(({ key, name, gender }) => {
      const voiceGender = gender || inferCharacterGender(name);
      const pool =
        voiceGender === "female" ? FEMALE_CHARACTER_VOICES : MALE_CHARACTER_VOICES;
      const index = genderIndex[voiceGender] % pool.length;
      genderIndex[voiceGender] += 1;
      map.set(key, pool[index]);
    });

    return map;
  }, [storyData?.sentences]);

  const getStableCharacterVoice = useCallback(
    (name) => {
      const charVoice = getStoryCharacterVoice(name, user);
      if (charVoice) return charVoice;
      return (
        characterVoiceMap.get(canonicalCharacterName(name)) ||
        STORY_NARRATOR_VOICE
      );
    },
    [characterVoiceMap, user],
  );

  // pseudo alignment based on duration
  function buildWordTimeline(tokens, totalDurationSec) {
    const wordTokens = tokens.filter((t) => t.isWord);
    if (
      !wordTokens.length ||
      !Number.isFinite(totalDurationSec) ||
      totalDurationSec <= 0
    )
      return [];
    const weights = wordTokens.map(
      (t) => 0.22 + Math.max(1, Array.from(t.text).length) * 0.055,
    );
    const sum = weights.reduce((a, b) => a + b, 0);
    const scale = (totalDurationSec * 0.98) / sum;
    const boundaries = [];
    let acc = 0;
    for (let i = 0; i < weights.length; i++) {
      acc += weights[i] * scale;
      boundaries.push(acc);
    }
    return boundaries;
  }

  function startAudioAlignedHighlight(audio, tokens, setIdx) {
    const wordTokens = tokens.filter((t) => t.isWord);
    if (!wordTokens.length) return () => {};
    const timeline = buildWordTimeline(tokens, audio.duration || 0);
    if (!timeline.length) return () => {};
    let rafId = null,
      lastIndex = -1;

    const tick = () => {
      const t = audio.currentTime;
      let i = 0;
      while (i < timeline.length && t > timeline[i]) i++;
      const idx = Math.min(i, timeline.length - 1);
      if (idx !== lastIndex) {
        lastIndex = idx;
        setIdx(idx);
      }
      if (!audio.paused && !audio.ended) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    const stop = () => rafId && cancelAnimationFrame(rafId);
    audio.addEventListener("pause", stop, { once: true });
    audio.addEventListener("ended", stop, { once: true });
    audio.addEventListener("error", stop, { once: true });
    return stop;
  }

  const stopAllAudio = useCallback(() => {
    audioRequestRef.current++;
    stopAllTTSPlayback();
    if (currentAudioRef.current) {
      currentAudioRef.current = null;
    }
    currentUtteranceRef.current = null;
    if (highlightIntervalRef.current) {
      clearTimeout(highlightIntervalRef.current);
      highlightIntervalRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    setIsPlayingTarget(false);
    setIsSynthesizingTarget(false);
    setIsAutoPlaying(false);
    setHighlightedWordIndex(-1);
  }, []);

  // Stream dialogue lines and render as soon as the first sentence arrives
  const generateStoryGeminiStream = useCallback(async () => {
    const request = ++generationRequestRef.current;
    const worth = questionWorthForUser(user, targetLang, cefrLevel);
    storyCacheRef.current = null;
    let finishWorth;
    storyWorthReadyRef.current = new Promise((resolve) => { finishWorth = resolve; });
    const isCancelled = () => request !== generationRequestRef.current;
    setIsLoading(true);
    setIsStreaming(true);
    isStreamingRef.current = true;
    setGenerationError(false);
    stopAllAudio();
    setRevealedTranslations({});
    setSentenceTranslations({});
    setTranslatingSentences({});
    setSessionXp(0);
    sessionAwardedRef.current = false;
    rewardedSentenceKeysRef.current.clear();
    try {
      usageStatsRef.current.storyGenerations++;
      const plan = (await preparedQuestion.ticket?.promise)?.storyPlan || createStoryPlan({ lessonContent, lessonId: lesson?.id, npub, targetLang, mode: "practice" });
      const prompt = buildSpeakingStoryPrompt({
        targetName: LLM_LANG_NAME(targetLang), targetLang,
        difficulty: getStoryDifficulty(cefrLevel, { includeTranslations: false }),
        isTutorial: plan.isTutorial,
        tutorialPracticeLevel: lessonContent?.tutorialPracticeLevel,
        scenarioDirective: plan.isTutorial && !lessonContent?.tutorialPracticeLevel ? "Tutorial: a tiny greeting encounter only." : plan.objective,
        curriculumContext: [focusedLessonPrompt(lessonContent),
          `Live performance memory: ${JSON.stringify(generationPerformanceContextFor(user, targetLang, { curriculumCefrLevel, mode: "stories" }))}. Adapt sentence complexity and support while keeping the story's topic and characters.`,
          buildStoryDiversityPrompt(plan)].filter(Boolean).join("\n"),
      });

      let revealed = false;
      const collectedSentences = [];
      let buffer = "";

      const tryConsumeLine = (line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("```")) return;
        if (!(trimmed.startsWith("{") && trimmed.endsWith("}"))) return;
        let obj;
        try {
          obj = JSON.parse(trimmed);
        } catch {
          return;
        }
        if (obj?.type === "sentence" && obj.tgt) {
          const item = {
            tgt: String(obj.tgt).trim(),
            sup: String(obj.sup || "").trim(),
            character: obj.character || "Sheilfer",
            ...(obj.gender ? { gender: obj.gender } : {}),
          };
          collectedSentences.push(item);
          if (!revealed) {
            revealed = true;
            setIsLoading(false);
            setStoryType("conversation");
            setStoryData({
              fullStory: { tgt: item.tgt, sup: item.sup },
              sentences: [item],
              storyType: "conversation",
              questionLevel: cefrLevel,
              worth,
            });
          } else {
            setStoryData((prev) => {
              if (!prev) return prev;
              const nextSentences = [...prev.sentences, item];
              return {
                ...prev,
                fullStory: {
                  tgt: nextSentences.map((s) => s.tgt).join("\n"),
                  sup: "",
                },
                sentences: nextSentences,
                storyType: "conversation",
              };
            });
          }
        }
      };

      try {
        const streamResp = await preparedQuestion.stream(() => storyModel.generateContentStream({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7 },
        }));

        for await (const chunk of streamResp.stream) {
          if (isCancelled()) return;
          const piece = typeof chunk.text === "function" ? chunk.text() : chunk.text;
          if (!piece) continue;
          buffer += piece;
          let nl;
          while ((nl = buffer.indexOf("\n")) !== -1) {
            const line = buffer.slice(0, nl);
            buffer = buffer.slice(nl + 1);
            tryConsumeLine(line);
          }
        }

        if (buffer.trim()) {
          tryConsumeLine(buffer.trim());
        }

        if (collectedSentences.length > 0) {
          const finalStory = {
            fullStory: {
              tgt: collectedSentences.map((s) => s.tgt).join("\n"),
              sup: "",
            },
            sentences: collectedSentences,
            storyType: "conversation",
            questionLevel: cefrLevel,
            worth,
          };
          finalStory.sentenceWorths = await preparedQuestion.assessMany({
            user: useUserStore.getState().user, targetLang, questionLevel: cefrLevel,
            questions: finalStory.sentences.map((sentence) => ({
              sentence: sentence.tgt, task: "Understand and pronounce this sentence",
            })),
            mode: "story",
          });
          if (isCancelled()) return;
          storyCacheRef.current = finalStory;
          recordStoryHistory(plan, { title: "Practice", target: finalStory.fullStory.tgt });
          setStoryData(finalStory);
          return;
        }
      } catch (streamErr) {
        if (preparedQuestion.cancelled) return;
        preparedQuestion.discard();
        console.warn("[Stories] Direct streaming failed in practice, falling back to batch generator", streamErr);
      }

      if (!revealed) {
        const story = await generatePracticeStory({
          prompt, plan, isCancelled, review: storyServices.review,
          generate: async (input, { isRevision }) => {
            const result = await (isRevision ? storyRevisionModel : storyModel).generateContent({
              contents: [{ role: "user", parts: [{ text: input }] }],
            });
            return result.response.text();
          },
        });
        if (isCancelled() || !story) return;
        recordStoryHistory(plan, { title: "Practice", target: story.fullStory.tgt });
        const sentenceWorths = await preparedQuestion.assessMany({
          user: useUserStore.getState().user, targetLang, questionLevel: cefrLevel,
          questions: story.sentences.map((sentence) => ({
            sentence: sentence.tgt, task: "Understand and pronounce this sentence",
          })),
          mode: "story",
        });
        if (isCancelled()) return;
        const leveledStory = { ...story, questionLevel: cefrLevel, worth, sentenceWorths };
        storyCacheRef.current = leveledStory;
        setStoryType("conversation");
        setStoryData(leveledStory);
      }
    } catch (error) {
      if (!isCancelled()) {
        console.error("Could not prepare a fresh practice story", error);
        setStoryData(null);
        setGenerationError(true);
      }
    } finally {
      finishWorth();
      if (!isCancelled()) {
        setIsLoading(false);
        setIsStreaming(false);
        isStreamingRef.current = false;
      }
    }
  }, [lessonContent, lesson?.id, npub, cefrLevel, targetLang, stopAllAudio, preparedQuestion]);

  // Auto-generate story on mount if lessonContent is provided
  // Auto-generate story on mount if lessonContent is provided
  useEffect(() => {
    // ⚠️ if we don't have progress yet, don't generate
    if (!progressReady) return;

    if (storyData || isLoading || generationError) return;
    generateStoryGeminiStream();
  }, [
    lessonContent,
    storyData,
    isLoading,
    progressReady,
    generationError,
    generateStoryGeminiStream,
  ]);

  /* ----------------------------- Skip module ----------------------------- */
  const handleSkipModule = () => {
    playSound(nextButtonSound);
    stopAllAudio();
    setLastFeedback(null);
    // If in lesson mode, call onSkip to switch to next random module type
    if (onSkip && typeof onSkip === "function") {
      console.log("[StoryMode] Skipping to next lesson module");
      onSkip();
      return;
    }

    // Not in lesson mode - show a message
    toast({
      title: t(uiLang, "story_skip_unavailable_title"),
      description: t(uiLang, "story_skip_unavailable_desc"),
      status: "info",
      duration: 3000,
    });
  };

  /* ----------------------------- TTS / playback ----------------------------- */
  const playWithOpenAITTS = async (
    text,
    langTag,
    {
      alignToText = false,
      onStart = () => {},
      onEnd = () => {},
      setSynthesizing,
      voice = null,
      personality = null,
      waitForEnd = false,
    } = {},
  ) => {
    const request = audioRequestRef.current;
    let resolveEnded = null;
    const endedPromise = waitForEnd
      ? new Promise((resolve) => {
          resolveEnded = resolve;
        })
      : null;
    const safetyTimer = waitForEnd
      ? setTimeout(() => resolveEnded?.(), 20000)
      : null;
    const finishWait = () => {
      if (safetyTimer) clearTimeout(safetyTimer);
      resolveEnded?.();
    };
    try {
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current = null;
      }
      if (currentAudioUrlRef.current) {
        try {
          URL.revokeObjectURL(currentAudioUrlRef.current);
        } catch {}
        currentAudioUrlRef.current = null;
      }

      setSynthesizing?.(true);

      usageStatsRef.current.ttsCalls++;

      const player = await getTTSPlayer({
        text,
        langTag,
        voice: voice || STORY_NARRATOR_VOICE,
        personality,
      });
      if (request !== audioRequestRef.current) {
        player.ready?.catch(() => {});
        player.cleanup?.();
        finishWait();
        return;
      }
      currentAudioUrlRef.current = player.audioUrl;

      let tokenMap = null;
      if (alignToText) {
        tokenMap = createTokenMap(text);
        setTokenizedText(tokenMap.tokens);
        setHighlightedWordIndex(-1);
      }

      const audio = player.audio;
      currentAudioRef.current = audio;

      let stopHighlighter = null;
      let ended = false;
      const finishPlayback = () => {
        if (ended) return;
        ended = true;
        stopHighlighter?.();
        onEnd?.();
        setSynthesizing?.(false);
        currentAudioRef.current = null;
        player.cleanup?.();
        finishWait();
      };
      audio.onloadedmetadata = () => {
        if (alignToText && tokenMap) {
          stopHighlighter = startAudioAlignedHighlight(
            audio,
            tokenMap.tokens,
            (idx) => setHighlightedWordIndex(idx),
          );
        }
      };
      audio.onplaying = () => onStart?.();
      audio.onended = finishPlayback;
      audio.onerror = (e) => {
        console.error("Audio playback error", e);
        finishPlayback();
      };

      await player.ready;
      if (request !== audioRequestRef.current) {
        player.cleanup?.();
        finishWait();
        return;
      }
      setSynthesizing?.(false);
      const playAttempt = Promise.resolve(audio.play());
      // Realtime/WebRTC audio does not consistently settle play() or fire the
      // media element's playing event. Its transport signal is the reliable
      // indication that the requested narration has started.
      if (player.playbackStarted) {
        await Promise.race([
          playAttempt.then(() => true),
          player.playbackStarted,
        ]);
        void playAttempt.catch(() => {});
      } else {
        await playAttempt;
      }
      if (endedPromise) {
        await endedPromise;
      }
    } catch (e) {
      if (request !== audioRequestRef.current) {
        finishWait();
        return;
      }
      setSynthesizing?.(false);
      onEnd?.();
      finishWait();
      throw e;
    }
  };

  const playNarrationWithHighlighting = async (text) => {
    stopAllAudio();
    setIsAutoPlaying(true);
    setIsPlayingTarget(true);
    try {
      const langTag = (BCP47[targetLang] || BCP47.es).tts;
      await playWithOpenAITTS(text, langTag, {
        alignToText: true,
        onStart: () => {},
        onEnd: () => {
          setIsPlayingTarget(false);
          setIsAutoPlaying(false);
        },
        setSynthesizing: setIsSynthesizingTarget,
      });
    } catch (err) {
      console.error("TTS failed; ending playback:", err);
      stopAllAudio();
    }
  };

  const playTargetTTS = async (
    text,
    voice = null,
    personality = null,
    { waitForEnd = false } = {},
  ) => {
    if (!text) return;
    if (!waitForEnd && useHandsFreeVoiceStore.getState().active) {
      return useHandsFreeVoiceStore
        .getState()
        .runWithMicMuted(() =>
          playTargetTTS(text, voice, personality, { waitForEnd: true }),
        );
    }
    primeTTSAudio();
    stopAllAudio();
    setIsPlayingTarget(true);
    try {
      await playWithOpenAITTS(text, (BCP47[targetLang] || BCP47.es).tts, {
        alignToText: false,
        onEnd: () => setIsPlayingTarget(false),
        setSynthesizing: setIsSynthesizingTarget,
        voice,
        personality,
        waitForEnd,
      });
    } catch (error) {
      console.warn("[Stories] Practice audio playback failed", error);
      stopAllAudio();
      setIsSynthesizingTarget(false);
    }
  };

  // Shows a line's translation under it (the Translate button's "on" path).
  // Resolves to the text that appeared ("" if none), so the voice can press
  // Translate and read exactly what the screen shows.
  const revealSentenceTranslation = async (index, sentence) => {
    const key = `${index}::${sentence?.tgt || ""}`;
    if (!sentence?.tgt) return "";
    setRevealedTranslations((value) => ({ ...value, [key]: true }));
    if (sentenceTranslations[key]) return sentenceTranslations[key];
    if (translatingSentences[key]) return "";

    setTranslatingSentences((value) => ({ ...value, [key]: true }));
    try {
      const translated = await storyServices.translate(
        sentence.tgt,
        LLM_LANG_NAME(targetLang),
        LLM_LANG_NAME(supportLang),
      );
      if (translated) {
        setSentenceTranslations((value) => ({ ...value, [key]: translated }));
        return translated;
      }
      setRevealedTranslations((value) => ({ ...value, [key]: false }));
      return "";
    } catch (error) {
      console.warn("[Stories] Practice translation request failed", error);
      setRevealedTranslations((value) => ({ ...value, [key]: false }));
      return "";
    } finally {
      setTranslatingSentences((value) => ({ ...value, [key]: false }));
    }
  };

  const toggleSentenceTranslation = (index, sentence) => {
    const key = `${index}::${sentence?.tgt || ""}`;
    if (!sentence?.tgt) return;
    playSound(selectSound);

    if (revealedTranslations[key]) {
      setRevealedTranslations((value) => ({ ...value, [key]: false }));
      return;
    }
    void revealSentenceTranslation(index, sentence);
  };

  const setupBoundaryHighlighting = useCallback(
    (text, onComplete) => {
      const tokenMap = createTokenMap(text);
      setTokenizedText(tokenMap.tokens);
      setHighlightedWordIndex(-1);
      setCurrentWordIndex(0);

      if (highlightIntervalRef.current)
        clearTimeout(highlightIntervalRef.current);
      if (animationFrameRef.current)
        cancelAnimationFrame(animationFrameRef.current);

      const updateHighlight = (wordIndex) => {
        if (animationFrameRef.current)
          cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = requestAnimationFrame(() => {
          setHighlightedWordIndex(wordIndex);
          setCurrentWordIndex(wordIndex);
        });
      };

      const handleBoundary = () => updateHighlight(currentWordIndex + 1);

      return { handleBoundary, tokenMap };
    },
    [createTokenMap, currentWordIndex],
  );

  /* ----------------------------- Recording + strict scoring ----------------------------- */
  const currentSentence = storyData?.sentences?.[currentSentenceIndex];
  const totalSentences = storyData?.sentences?.length || 0;
  const isLastSentence = !isStreaming && currentSentenceIndex >= totalSentences - 1;

  const isCharacterStory =
    (storyData?.storyType === "conversation" || storyType === "conversation") &&
    storyData?.sentences?.some((s) => s.character);

  // Stop any playing audio when advancing lines or unmounting. TTS playback
  // is strictly user-triggered (tap speaker or say "play audio" in voice mode)
  // so it never auto-plays over the live voice tutor.
  useEffect(() => {
    return stopAllAudio;
  }, [currentSentenceIndex, currentSentence?.tgt, stopAllAudio]);

  const storyCharacterPortraits = useMemo(() => {
    const map = {};
    storyData?.sentences?.forEach((s) => {
      const charName = s.character || "Sheilfer";
      if (!map[charName]) {
        map[charName] = getStoryCharacterPortraitId(charName, user);
      }
    });
    if (!map["Sheilfer"]) {
      map["Sheilfer"] = getStoryCharacterPortraitId("Sheilfer", user);
    }
    return map;
  }, [storyData, user?.name, user?.displayName]);

  const visibleSentences = (storyData?.sentences || []).slice(
    0,
    currentSentenceIndex + 1,
  );

  const completedSentences = currentSentenceIndex + (sentenceCompleted ? 1 : 0);
  const progressPct =
    totalSentences > 0
      ? Math.round((completedSentences / totalSentences) * 100)
      : 0;
  const lessonProgress =
    totalSentences > 0
      ? {
          pct: progressPct,
          earned: completedSentences,
          total: totalSentences,
          label:
            t(uiLang, "story_progress") ||
            t(uiLang, "vocab_lesson_progress") ||
            "Lesson progress",
          showAlways: true,
        }
      : null;

  const repeatEachLineSubtitle =
    supportStoryText(effectiveLang, {
      en: "repeat each line",
      es: "repite cada línea",
      pt: "repita cada linha",
      fr: "répète chaque ligne",
      it: "ripeti ogni riga",
      de: "Sprich jede Zeile nach",
      ja: "各行をリピートしよう",
      zh: "跟读每一句",
      ru: "повторяй каждую строку",
      ar: "كرّر كل سطر",
      hi: "हर पंक्ति दोहराएँ",
    }) || "repeat each line";
  const practicePrefix = copy.practice || "Practice";
  const displaySpeakingTitle = `${practicePrefix}: ${repeatEachLineSubtitle}`;

  const nextSentenceLabel =
    t(effectiveLang, "stories_next_sentence") ||
    supportStoryText(effectiveLang, {
      en: "Next Sentence",
      es: "Siguiente Oración",
      hi: "अगला वाक्य",
      it: "Frase successiva",
      fr: "Phrase suivante",
      ar: "الجملة التالية",
    });
  const finishLabel =
    t(effectiveLang, "stories_finish") ||
    supportStoryText(effectiveLang, {
      en: "Finish",
      es: "Terminar",
      hi: "समाप्त करें",
      it: "Fine",
      fr: "Terminer",
      ar: "إنهاء",
    });

  const handleEvaluationResult = useCallback(
    async ({
      evaluation,
      recognizedText = "",
      confidence = 0,
      audioMetrics = null,
      method = "",
      error = null,
    }) => {
      const target = currentSentence?.tgt || "";
      if (!target) return;
      const npubLive = strongNpub(useUserStore.getState().user);

      if (error) {
        toast({
          ...getSpeechPracticeErrorFeedback(error, (key) => t(effectiveLang, key)),
          duration: 2500,
          position: "top",
        });
        return;
      }

      if (!evaluation) return;
      setIsEvaluatingAnswer(true);
      await storyWorthReadyRef.current;
      const sentenceWorth = storyCacheRef.current?.sentenceWorths?.[currentSentenceIndex]
        || storyData?.worth;

      if (!evaluation.pass) {
        const tips = speechReasonTips(evaluation.reasons, {
          uiLang: effectiveLang,
          targetLabel: targetDisplayName,
        });

        const failExplanation =
          tips.length > 0
            ? tips.join(" ")
            : t(effectiveLang, "practice_try_again_hint") ||
              copy.speechIncorrect ||
              "Try saying the sentence again clearly.";
        setLastSuccessInfo(null);
        setSentenceCompleted(false);
        setLastFeedback({
          ok: false,
          label: uiText.almost,
          explanation: failExplanation,
        });
        setIsEvaluatingAnswer(false);

        // Companion brain: a missed sentence-practice attempt (pronunciation) is
        // a high-signal weak spot — bank it for tomorrow's repair.
        captureCompanionMemory({
          npub: npubLive,
          targetLang,
          supportLang,
          sourceMode: "story",
          concept: target,
          userAnswer: recognizedText || "",
          expectedAnswer: target,
          cefrLevel: storyData?.questionLevel || cefrLevel,
          questionWorth: sentenceWorth,
          sourceContext: "story",
        });

        // log failed attempt (0 XP)
        saveStoryTurn(npubLive, {
          ok: false,
          mode: "sentence",
          lang: targetLang,
          supportLang,
          sentenceIndex: currentSentenceIndex,
          target,
          recognizedText,
          confidence,
          audioMetrics: audioMetrics || null,
          eval: evaluation,
          xpAwarded: 0,
          method,
        }).catch(() => {});
        // What the feedback card now shows (the voice relays it).
        return {
          ok: false,
          label: uiText.almost,
          score: evaluation.score,
          tips: failExplanation,
        };
      }

      const sentenceKey = `${currentSentenceIndex}::${target}`;
      const xpAwarded = claimPracticeStoryTurnReward(
        rewardedSentenceKeysRef.current,
        sentenceKey,
      );

      if (xpAwarded > 0) {
        setSessionXp((xp) => xp + xpAwarded);
        if (npubLive) {
          awardXp(npubLive, xpAwarded, targetLang, {
            skillTreeLessonId: lesson?.id,
            gradedOutcome: { questionLevel: storyData?.questionLevel || cefrLevel,
              worth: sentenceWorth, mode: "story",
              concept: target, support: "independent" },
          }).catch(() => {});
        }
      }

      // Each line awards once; repeated callbacks for the same line log 0 XP.
      saveStoryTurn(npubLive, {
        ok: true,
        mode: "sentence",
        lang: targetLang,
        supportLang,
        sentenceIndex: currentSentenceIndex,
        target,
        recognizedText,
        confidence,
        audioMetrics: audioMetrics || null,
        eval: evaluation,
        xpAwarded,
        method,
      }).catch(() => {});

      setLastSuccessInfo({
        score: evaluation.score,
        recognizedText,
        translation: currentSentence?.sup || "",
      });

      setLastFeedback({
        ok: true,
        label: uiText.wellDone,
        xp: xpAwarded,
        subtext:
          typeof evaluation.score === "number"
            ? `${uiText.score}: ${evaluation.score}%`
            : null,
      });
      setIsEvaluatingAnswer(false);

      // Mark sentence as completed, wait for user to click "Next"
      setSentenceCompleted(true);
      return {
        ok: true,
        label: uiText.wellDone,
        score: typeof evaluation.score === "number" ? evaluation.score : null,
        xp: xpAwarded,
      };
    },
    [
      currentSentence,
      currentSentenceIndex,
      lesson?.id,
      supportLang,
      targetDisplayName,
      targetLang,
      toast,
      uiLang,
      uiText,
    ],
  );

  const {
    startRecording: startSpeakRecording,
    stopRecording: stopSpeakRecording,
    isRecording: isSpeakRecording,
    isConnecting: isSpeakConnecting,
    isEvaluating: isSpeakEvaluating,
    stream: speakStream,
    supportsSpeech: supportsSpeak,
  } = useSpeechPractice({
    targetText: currentSentence?.tgt || "",
    targetLang,
    onResult: handleEvaluationResult,
    timeoutMs: pauseMs,
  });

  const isRecording = isSpeakRecording;
  const isConnecting = isSpeakConnecting;
  const isEvaluating = isSpeakEvaluating;

  // Voice mode: while the screen's own mic records (and grades) the learner,
  // the voice stays quiet and deaf — it must not answer the line as talk.
  const voiceModeActive = useHandsFreeVoiceStore((s) => s.active);
  const screenMicBusy = isSpeakConnecting || isSpeakRecording || isSpeakEvaluating;
  useEffect(() => {
    if (!voiceModeActive || !screenMicBusy) return undefined;
    const release = holdHandsFreeMic();
    return release;
  }, [voiceModeActive, screenMicBusy]);

  const handleTestSubmit = useCallback(
    (isCorrect = true) => {
      if (!currentSentence?.tgt) return;
      stopAllAudio();
      if (isSpeakRecording) {
        try {
          stopSpeakRecording();
        } catch {}
      }

      if (isCorrect) {
        handleEvaluationResult({
          evaluation: {
            pass: true,
            score: 95,
            reasons: [],
          },
          recognizedText: currentSentence.tgt,
          confidence: 0.98,
          method: "test",
        });
      } else {
        handleEvaluationResult({
          evaluation: {
            pass: false,
            score: 42,
            reasons: ["pronunciation"],
          },
          recognizedText: "...",
          confidence: 0.42,
          method: "test",
        });
      }
    },
    [
      currentSentence,
      handleEvaluationResult,
      isSpeakRecording,
      stopAllAudio,
      stopSpeakRecording,
    ],
  );

  const handleRecordPress = useCallback(async () => {
    noteHandsFreeAudioTap("Record");
    stopAllAudio();
    if (isSpeakRecording) {
      stopSpeakRecording();
      return;
    }

    setLastSuccessInfo(null);
    setLastFeedback(null);
    playSound(submitActionSound);

    try {
      await startSpeakRecording();
    } catch (err) {
      const code = err?.code;
      if (code === "no-speech-recognition") {
        toast({
          title: t(uiLang, "story_speech_unavailable_title"),
          description: t(uiLang, "story_speech_unavailable_desc"),
          status: "warning",
          duration: 3500,
        });
      } else if (code === "mic-denied" && getReportedMicIssue(err)) {
        // The mic-help modal is already showing how to turn it on.
      } else if (code === "mic-denied") {
        toast({
          title: t(uiLang, "flashcard_mic_denied_title"),
          description: t(uiLang, "flashcard_mic_denied_desc"),
          status: "error",
          duration: 3200,
        });
      } else {
        toast({
          title: t(uiLang, "vocab_recording_failed"),
          description: t(uiLang, "vocab_recording_failed_desc"),
          status: "error",
          duration: 2500,
        });
      }
    }
  }, [
    isSpeakRecording,
    startSpeakRecording,
    stopAllAudio,
    stopSpeakRecording,
    toast,
    uiLang,
  ]);

  /* ----------------------------- Log session completion once ----------------------------- */
  const finalizePracticeSession = async (earnedXp, passedSentences) => {
    const npubLive = strongNpub(useUserStore.getState().user);
    if (!npubLive) return;

    if (sessionAwardedRef.current) return;
    sessionAwardedRef.current = true;

    try {
      await saveStoryTurn(npubLive, {
        ok: true,
        mode: "story-session-complete",
        lang: targetLang,
        supportLang,
        totalSentences: storyData?.sentences?.length || 0,
        passedSentences,
        xpAwarded: 0,
        sessionXp: earnedXp,
      });
    } catch {}
  };

  // Handle manual advancement to next sentence
  const handleNextSentence = async () => {
    playSound(nextButtonSound);
    const isLast =
      !isStreamingRef.current &&
      currentSentenceIndex >= (storyData?.sentences?.length || 0) - 1;

    if (!isLast) {
      setCurrentSentenceIndex((p) => p + 1);
      setSentenceCompleted(false);
      setLastSuccessInfo(null);
      setLastFeedback(null);
    } else {
      const totalSentences = storyData?.sentences?.length || 0;
      const latestPassed = Math.min(
        totalSentences,
        rewardedSentenceKeysRef.current.size,
      );
      const totalSessionXp = latestPassed * PRACTICE_STORY_TURN_XP;
      setSessionXp(totalSessionXp);
      setSessionSummary({ passed: latestPassed, total: totalSentences });
      await finalizePracticeSession(totalSessionXp, latestPassed);

      setSentenceCompleted(false);
      setLastSuccessInfo(null);
      setLastFeedback(null);

      if (onSkip) {
        onSkip();
      } else if (onNewStory) {
        onNewStory();
      } else {
        setStoryData(null);
        storyCacheRef.current = null;
        setCurrentSentenceIndex(0);
        generateStoryGeminiStream();
      }
    }
  };

  /* ----------------------------- Mount / Cleanup ----------------------------- */
  useEffect(() => {
    if (storyCacheRef.current) setStoryData(storyCacheRef.current);
  }, []);

  useEffect(() => {
    const cleanup = () => {
      stopAllAudio();
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      if (audioRef.current) clearInterval(audioRef.current);
      if (currentAudioUrlRef.current) {
        try {
          URL.revokeObjectURL(currentAudioUrlRef.current);
        } catch {}
        currentAudioUrlRef.current = null;
      }
    };
    window.addEventListener("beforeunload", cleanup);
    return () => {
      cleanup();
      window.removeEventListener("beforeunload", cleanup);
    };
  }, []);

  /* ----------------------------- Derived ----------------------------- */
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // On-screen buttons that move the story on: voice mode follows the hand at
  // once (drops its old sentence and hosts the next screen as the tap). Voice
  // tools call handleNextSentence / handleSkipModule directly instead.
  const nextSentenceTap = () => {
    noteHandsFreeHandAction(isLastSentence ? "Finish" : "Next sentence");
    handleNextSentence();
  };
  const skipStoryTap = () => {
    noteHandsFreeHandAction("Skip");
    handleSkipModule();
  };
  const retryStoryTap = () => {
    noteHandsFreeHandAction("Try again");
    setGenerationError(false);
    generateStoryGeminiStream();
  };

  // ---- Hands-free voice: relays this screen and acts as the learner's hands ----
  const speakingStage = speakingStoryStage({
    isLoading,
    hasStory: Boolean(storyData),
    generationError,
    hasLine: Boolean(currentSentence?.tgt),
  });
  const currentLineKey = `${currentSentenceIndex}::${currentSentence?.tgt || ""}`;
  const currentLineCharacter =
    isCharacterStory && currentSentence?.character ? currentSentence.character : "";
  // The same voice the line's speaker button uses on screen.
  const currentLineVoice = currentLineCharacter
    ? getStableCharacterVoice(currentLineCharacter)
    : STORY_NARRATOR_VOICE;
  const currentLinePersonality = currentLineCharacter
    ? getStoryCharacterPersonality(currentLineCharacter)
    : isCharacterStory
      ? null
      : getStoryCharacterPersonality("Sheilfer");
  const currentLineFeedback = lastFeedback
    ? {
        ok: Boolean(lastFeedback.ok),
        label: lastFeedback.label || "",
        score: lastFeedback.ok ? (lastSuccessInfo?.score ?? null) : null,
        xp: lastFeedback.xp || 0,
        tips: lastFeedback.ok ? "" : lastFeedback.explanation || "",
      }
    : null;

  const speakingVoiceConfig = buildSpeakingStoryVoiceConfig({
    stage: speakingStage,
    title: displaySpeakingTitle,
    errorMessage: copy.generationError,
    retryLabel: copy.retry || "Try again",
    skipLabel: copy.skip || t(effectiveLang, "practice_skip_question"),
    canSkip: Boolean(onSkip),
    lineIndex: currentSentenceIndex,
    totalLines: totalSentences,
    moreLinesComing: isStreaming,
    isCharacterStory,
    character: currentLineCharacter,
    line: currentSentence?.tgt || "",
    isLastLine: isLastSentence,
    checking: isEvaluatingAnswer || isSpeakEvaluating,
    feedback: currentLineFeedback,
    progressPercent: lessonProgress ? lessonProgress.pct : null,
    translationOnScreen: revealedTranslations[currentLineKey]
      ? sentenceTranslations[currentLineKey] || ""
      : "",
    translating: Boolean(translatingSentences[currentLineKey]),
    sessionXp,
    screenMicListening: isSpeakRecording,
    recordLabel: copy.record || uiText.record,
    nextLabel: isLastSentence ? finishLabel : nextSentenceLabel,
  });

  const restartStoryGeneration = () => {
    setGenerationError(false);
    generateStoryGeminiStream();
  };

  useHandsFreeVoiceAdapter({
    ...speakingVoiceConfig,
    handlers: {
      recover: async () => {
        restartStoryGeneration();
        return { ok: true, recovered: true };
      },
      // The answer lands the way a Record tap's would: the card shows
      // "checking", a short beat, then the app's verdict.
      submitAnswer: async (payload = {}) => {
        if (!currentSentence?.tgt) {
          return { ok: false, error: "The line is still loading on screen. Wait for it." };
        }
        if (sentenceCompleted) {
          return {
            ok: false,
            error: "This line already passed. Ask if they're ready for the next line (next_item).",
          };
        }
        const spoken = String(payload.answer || "").trim();
        if (!spoken) {
          return { ok: false, error: "No spoken line repeat received." };
        }
        const lineIndex = currentSentenceIndex;
        const evaluation = evaluateAttemptStrict({
          recognizedText: spoken,
          confidence: 0.9,
          targetSentence: currentSentence.tgt || "",
          lang: targetLang,
        });
        stopAllAudio();
        setLastSuccessInfo(null);
        setLastFeedback(null);
        setIsEvaluatingAnswer(true);
        await voiceHandBeat();
        const outcome = await handleEvaluationResult({
          evaluation,
          recognizedText: spoken,
          confidence: 0.9,
          method: "gemini-live-hands-free",
        });
        if (!outcome) {
          setIsEvaluatingAnswer(false);
          return { ok: false, error: "Could not grade that attempt. Ask them to try again." };
        }
        const progressPercent =
          totalSentences > 0
            ? Math.round(((lineIndex + (outcome.ok ? 1 : 0)) / totalSentences) * 100)
            : null;
        const relay = speakingFeedbackRelay(outcome, { progressPercent });
        return {
          ok: true,
          correct: outcome.ok,
          score: outcome.score,
          lineToRepeat: currentSentence.tgt,
          relay,
          instruction: outcome.ok
            ? isLastSentence
              ? `First relay the feedback card (\`relay\`) in 1 short sentence. That was the story's last line: ask if they're ready to finish. DO NOT call next_item until they confirm — then next_item presses '${finishLabel}', which ends the story.`
              : "First relay the feedback card (`relay`) in 1 short sentence, then ask if they're ready for the next line. DO NOT call next_item until they confirm."
            : "First relay the tips on screen (`relay`) in 1 short sentence. Offer to play the line again (play_reference_audio) and invite them to say it again; call submit_answer with their next attempt. DO NOT call next_item.",
        };
      },
      // The line's speaker button: the character says it in their own voice.
      playReferenceClip: async () => {
        if (!currentSentence?.tgt) {
          return { ok: false, error: "No line is on screen yet." };
        }
        const lineText = currentSentence.tgt;
        setPlayingLineIndex(currentSentenceIndex);
        try {
          await playTargetTTS(lineText, currentLineVoice, currentLinePersonality, {
            waitForEnd: true,
          });
        } finally {
          setPlayingLineIndex(null);
        }
        return {
          ok: true,
          played: lineText,
          ...(currentLineCharacter ? { character: currentLineCharacter } : {}),
          instruction:
            currentSentenceIndex === 0 && !lastFeedback
              ? "The line just played aloud. Do NOT repeat it yourself — say at most 'Your turn.' and wait for the learner to repeat it."
              : "The line just played aloud. Do NOT repeat it yourself — stay quiet and wait for the learner to repeat it.",
        };
      },
      // The line's Translate button: the voice reads what appears under it.
      reveal: async () => {
        if (!currentSentence?.tgt) {
          return { ok: false, error: "No line is on screen yet." };
        }
        if (translatingSentences[currentLineKey]) {
          return {
            ok: false,
            error: "The translation is still appearing on screen. Say it's coming and ask again in a moment.",
          };
        }
        const text = await revealSentenceTranslation(currentSentenceIndex, currentSentence);
        if (!text) {
          return {
            ok: false,
            error: "The translation didn't load on screen. Don't make one up; offer to try again.",
          };
        }
        return {
          ok: true,
          translation: text,
          instruction:
            "The translation now shows under the line. Read it aloud naturally in the support language, then go back to the line.",
        };
      },
      nextItem: async () => {
        if (speakingStage === "error") {
          restartStoryGeneration();
          return { ok: true };
        }
        if (!sentenceCompleted) {
          return {
            ok: false,
            error: "This line hasn't passed yet. Invite them to say it (submit_answer), or skip the story (skip_item).",
          };
        }
        const finishing = isLastSentence;
        const passedLines = Math.min(totalSentences, rewardedSentenceKeysRef.current.size);
        await handleNextSentence();
        return finishing
          ? {
              ok: true,
              storyFinished: true,
              relay: `Story complete: ${passedLines} of ${totalSentences} lines, +${passedLines * PRACTICE_STORY_TURN_XP} XP.`,
            }
          : { ok: true };
      },
      skipItem: async () => {
        if (!onSkip) {
          return { ok: false, error: "Skipping isn't available here." };
        }
        handleSkipModule();
        return { ok: true };
      },
    },
  });

  /* ----------------------------- Loading / Empty ----------------------------- */
  if (generationError && !storyData) {
    return (
      <StoryLoadingScreen
        error={copy.generationError}
        onRetry={retryStoryTap}
        retryLabel={copy.retry}
        onSkip={onSkip ? skipStoryTap : null}
        skipLabel={copy.skip || t(effectiveLang, "practice_skip_question")}
        variant="practice"
      />
    );
  }

  if (isLoading || !storyData) {
    return (
      <StoryLoadingScreen
        title={copy.loading || uiText.generatingTitle}
        subtitle={copy.loadingSub || uiText.generatingSub}
        onSkip={onSkip ? skipStoryTap : null}
        skipLabel={copy.skip || t(effectiveLang, "practice_skip_question")}
        variant="practice"
      />
    );
  }

  /* ----------------------------- Main UI ----------------------------- */
  return (
    <Box>
      {/* Header */}
      {sessionXp > 0 && (
        <motion.div
          initial={prefersReducedMotion ? {} : { y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={
            prefersReducedMotion ? {} : { duration: 0.6, ease: "easeOut" }
          }
        >
          <HStack
            as="header"
            w="100%"
            px={4}
            py={{ base: 1, md: 3 }}
            color={APP_TEXT_PRIMARY}
            borderColor="rgba(255, 255, 255, 0.1)"
            top={0}
            zIndex={100}
          >
            <Spacer />
            <HStack spacing={3} align="center" flexWrap="wrap" justify="flex-end">
              <Badge colorScheme="teal" variant="subtle" fontSize="sm">
                +{sessionXp}
              </Badge>
            </HStack>
          </HStack>
        </motion.div>
      )}

      {/* Content */}
      <Box
        px={{ base: 0, md: 4 }}
        py={{ base: 1, md: 6 }}
        display="flex"
        flexDirection="column"
        alignItems="center"
      >
        <motion.div
          key="sentence-practice"
          initial={prefersReducedMotion ? {} : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={prefersReducedMotion ? {} : { duration: 0.5 }}
          style={{ width: "100%", maxWidth: "1280px" }}
        >
          <VStack spacing={{ base: 3, md: 6 }} align="stretch" w="100%">
            <Box>
              <Text
                as="h2"
                fontSize={{ base: "md", md: "lg" }}
                fontWeight="600"
                color={APP_TEXT_PRIMARY}
                {...supportTextProps}
                sx={mergeBidiSx(supportTextProps)}
              >
                {displaySpeakingTitle}
              </Text>
            </Box>
            <Box
              bg={APP_SURFACE_ELEVATED}
              p={6}
              rounded="20px"
              style={questionSquircleStyle}
              border={`1px solid ${APP_BORDER}`}
              boxShadow={APP_SHADOW}
            >
              {isCharacterStory ? (
                <VStack spacing={4} align="stretch">
                  {visibleSentences.map((sentence, idx) => {
                    const isCurrent = idx === currentSentenceIndex;
                    const isLeft = idx % 2 === 0;
                    const isThisLinePlaying =
                      playingLineIndex === idx ||
                      (isCurrent && isPlayingTarget);
                    const characterVoice = sentence.character
                      ? getStableCharacterVoice(sentence.character)
                      : STORY_NARRATOR_VOICE;
                    const characterPersonality = sentence.character
                      ? getStoryCharacterPersonality(sentence.character)
                      : null;
                    const translationKey = `${idx}::${sentence.tgt}`;
                    const translationVisible = Boolean(
                      revealedTranslations[translationKey],
                    );
                    const isTranslating = Boolean(
                      translatingSentences[translationKey],
                    );

                    return (
                      <Flex
                        key={idx}
                        ref={isCurrent ? activeSentenceRef : undefined}
                        justify={isLeft ? "flex-start" : "flex-end"}
                        w="100%"
                      >
                        <HStack
                          spacing={3}
                          align="flex-start"
                          maxW="85%"
                          flexDirection={isLeft ? "row" : "row-reverse"}
                        >
                          <StoryCharacterAvatar
                            name={sentence.character || (isLeft ? "Sheilfer" : "You")}
                            portraitId={
                              sentence.character
                                ? storyCharacterPortraits[sentence.character]
                                : isLeft
                                  ? storyCharacterPortraits["Sheilfer"]
                                  : undefined
                            }
                            user={user}
                            userLabel={(copy.you || "You").toUpperCase()}
                            size="36px"
                            isSpeaking={isThisLinePlaying}
                            accentColor={isLeft ? "teal.400" : "purple.400"}
                          />
                          <IconButton
                            onClick={() => {
                              noteHandsFreeAudioTap("Play line");
                              setPlayingLineIndex(idx);
                              playTargetTTS(
                                sentence.tgt,
                                characterVoice,
                                characterPersonality,
                              ).finally(() => setPlayingLineIndex(null));
                            }}
                            variant="outline"
                            borderColor={
                              isCurrent
                                ? isLeft
                                  ? "teal.400"
                                  : "purple.400"
                                : APP_BORDER_STRONG
                            }
                            color={APP_TEXT_PRIMARY}
                            _hover={{ bg: APP_SURFACE_MUTED }}
                            size="xs"
                            aria-label={`${copy.play}: ${
                              sentence.character || "line"
                            }`}
                            icon={renderSpeakerIcon(
                              isThisLinePlaying &&
                                (isSynthesizingTarget || isPlayingTarget),
                            )}
                            flexShrink={0}
                            mt={1}
                          />
                          <Box
                            px={3}
                            py={2}
                            bg={
                              isLeft
                                ? "rgba(56, 178, 172, 0.15)"
                                : "rgba(99, 102, 241, 0.15)"
                            }
                            borderRadius="lg"
                            style={questionSquircleStyle}
                            borderLeft={isLeft ? "3px solid" : "none"}
                            borderRight={isLeft ? "none" : "3px solid"}
                            borderColor={
                              isLeft ? "teal.400" : "purple.400"
                            }
                            boxShadow={
                              isCurrent
                                ? `0 0 0 2px ${
                                    isLeft
                                      ? "rgba(56, 178, 172, 0.6)"
                                      : "rgba(99, 102, 241, 0.6)"
                                  }`
                                : "none"
                            }
                            opacity={isCurrent ? 1 : 0.85}
                            transition="all 0.25s ease"
                          >
                            <HStack justify="space-between" align="start" spacing={2} mb={1}>
                              {sentence.character ? (
                              <Text
                                fontSize="sm"
                                fontWeight="700"
                                color={
                                  isLeft ? "teal.300" : "purple.300"
                                }
                              >
                                {sentence.character.toLowerCase() === "you"
                                  ? (copy.you || sentence.character)
                                  : sentence.character}
                              </Text>
                              ) : <Box />}
                              <IconButton
                                onClick={() => toggleSentenceTranslation(idx, sentence)}
                                variant="ghost"
                                color={translationVisible ? "teal.400" : APP_TEXT_SECONDARY}
                                _hover={{ color: translationVisible ? "teal.300" : APP_TEXT_PRIMARY }}
                                size="xs"
                                minW="28px"
                                h="28px"
                                aria-label={translationVisible ? copy.hideTranslation : copy.translation}
                                title={translationVisible ? copy.hideTranslation : copy.translation}
                                aria-pressed={translationVisible}
                                isDisabled={isTranslating}
                                icon={isTranslating ? <Spinner size="xs" /> : <MdOutlineTranslate size={18} />}
                                flexShrink={0}
                                mt={-1}
                                me={-1}
                              />
                            </HStack>
                            <Text
                              fontSize="lg"
                              fontWeight="500"
                              color={APP_TEXT_PRIMARY}
                              lineHeight="1.6"
                              {...targetTextProps}
                              sx={mergeBidiSx(targetTextProps)}
                            >
                              {sentence.tgt}
                            </Text>
                            {translationVisible && sentenceTranslations[translationKey] && (
                              <Text
                                fontSize="sm"
                                color={APP_TEXT_SECONDARY}
                                lineHeight="1.4"
                                mt={1}
                                {...supportTextProps}
                                sx={mergeBidiSx(supportTextProps)}
                              >
                                {sentenceTranslations[translationKey]}
                              </Text>
                            )}
                          </Box>
                        </HStack>
                      </Flex>
                    );
                  })}
                </VStack>
              ) : (
                <VStack spacing={4} align="stretch">
                  {visibleSentences.map((sentence, idx) => {
                    const isCurrent = idx === currentSentenceIndex;
                    const isThisLinePlaying =
                      playingLineIndex === idx ||
                      (isCurrent && isPlayingTarget);
                    const translationKey = `${idx}::${sentence.tgt}`;
                    const translationVisible = Boolean(
                      revealedTranslations[translationKey],
                    );
                    const isTranslating = Boolean(
                      translatingSentences[translationKey],
                    );

                    return (
                      <Flex
                        key={idx}
                        ref={isCurrent ? activeSentenceRef : undefined}
                        w="100%"
                        justify="flex-start"
                      >
                        <HStack spacing={3} align="flex-start" w="100%">
                          <StoryCharacterAvatar
                            name="Sheilfer"
                            portraitId={storyCharacterPortraits["Sheilfer"]}
                            user={user}
                            size="36px"
                            isSpeaking={isThisLinePlaying}
                            accentColor="teal.400"
                          />
                          <IconButton
                            onClick={() => {
                              noteHandsFreeAudioTap("Play line");
                              setPlayingLineIndex(idx);
                              playTargetTTS(
                                sentence.tgt,
                                STORY_NARRATOR_VOICE,
                                getStoryCharacterPersonality("Sheilfer"),
                              ).finally(() => setPlayingLineIndex(null));
                            }}
                            variant="outline"
                            borderColor={
                              isCurrent ? "teal.400" : APP_BORDER_STRONG
                            }
                            color={APP_TEXT_PRIMARY}
                            _hover={{ bg: APP_SURFACE_MUTED }}
                            size="xs"
                            aria-label={`${copy.play}: ${idx + 1}`}
                            icon={renderSpeakerIcon(
                              isThisLinePlaying &&
                                (isSynthesizingTarget || isPlayingTarget),
                            )}
                            flexShrink={0}
                            mt={1}
                          />
                          <Box
                            flex="1"
                            px={3}
                            py={2}
                            bg="rgba(56, 178, 172, 0.1)"
                            borderRadius="lg"
                            style={questionSquircleStyle}
                            borderLeft="3px solid"
                            borderColor={isCurrent ? "teal.400" : "teal.600"}
                            boxShadow={
                              isCurrent ? "0 0 0 2px rgba(56, 178, 172, 0.5)" : "none"
                            }
                            opacity={isCurrent ? 1 : 0.85}
                            transition="all 0.25s ease"
                            position="relative"
                          >
                            <IconButton
                              onClick={() => toggleSentenceTranslation(idx, sentence)}
                              variant="ghost"
                              color={translationVisible ? "teal.400" : APP_TEXT_SECONDARY}
                              _hover={{ color: translationVisible ? "teal.300" : APP_TEXT_PRIMARY }}
                              size="xs"
                              minW="28px"
                              h="28px"
                              position="absolute"
                              top={1}
                              right={1}
                              aria-label={translationVisible ? copy.hideTranslation : copy.translation}
                              title={translationVisible ? copy.hideTranslation : copy.translation}
                              aria-pressed={translationVisible}
                              isDisabled={isTranslating}
                              icon={isTranslating ? <Spinner size="xs" /> : <MdOutlineTranslate size={18} />}
                            />
                            <Text
                              fontSize="lg"
                              fontWeight="500"
                              color={APP_TEXT_PRIMARY}
                              lineHeight="1.6"
                              pe={8}
                              {...targetTextProps}
                              sx={mergeBidiSx(targetTextProps)}
                            >
                              {sentence.tgt}
                            </Text>
                            {translationVisible && sentenceTranslations[translationKey] && (
                              <Text
                                fontSize="sm"
                                color={APP_TEXT_SECONDARY}
                                lineHeight="1.4"
                                mt={1}
                                {...supportTextProps}
                                sx={mergeBidiSx(supportTextProps)}
                              >
                                {sentenceTranslations[translationKey]}
                              </Text>
                            )}
                          </Box>
                        </HStack>
                      </Flex>
                    );
                  })}
                </VStack>
              )}
            </Box>
          </VStack>
        </motion.div>

        <Box w="full" maxW="720px" mx="auto" mt={6}>
            <QuestionActionArea
              feedback={isEvaluatingAnswer ? "thinking" : lastFeedback ? lastFeedback.ok : null}
              actions={
                isEvaluatingAnswer || lastFeedback?.ok ? null : (
                  <ActivityActionRow
                    tone={
                      lastFeedback && !lastFeedback.ok
                        ? "danger"
                        : "speak"
                    }
                    primary={
                      <Button
                        key={isRecording ? "listening" : "record"}
                        onClick={handleRecordPress}
                        size="lg"
                        height="60px"
                        px={8}
                        rounded="full"
                        bg={
                          isConnecting
                            ? "linear-gradient(135deg, #eab308 0%, #ca8a04 100%)"
                            : STORY_PRIMARY_BUTTON_BG
                        }
                        boxShadow={
                          isConnecting
                            ? "0px 4px 0px #eab308"
                            : `0px 4px 0px ${STORY_PRIMARY_BUTTON_EDGE}`
                        }
                        color="white"
                        fontWeight="600"
                        fontSize="lg"
                        isLoading={isEvaluating || isConnecting}
                        leftIcon={
                          isConnecting ? null : !isRecording ? (
                            <FaMicrophone />
                          ) : undefined
                        }
                        isDisabled={!supportsSpeak || !currentSentence?.tgt || isConnecting || isEvaluating}
                        _hover={{
                          bg: isConnecting
                            ? "linear-gradient(135deg, #ca8a04 0%, #a16207 100%)"
                            : STORY_PRIMARY_BUTTON_HOVER_BG,
                          transform: "translateY(-2px)",
                        }}
                        _active={{ transform: "translateY(0)" }}
                        aria-label={copy.record || uiText.record}
                      >
                        {isConnecting
                          ? (copy.connectingMic || "Connecting")
                          : isRecording
                          ? <VoiceWaveIcon stream={speakStream} size={22} color="currentColor" />
                          : (copy.record || uiText.record)}
                      </Button>
                    }
                  >
                    {onSkip && (
                      <Button
                        onClick={skipStoryTap}
                        variant="ghost"
                        color={APP_TEXT_PRIMARY}
                        _hover={{ bg: APP_SURFACE_MUTED }}
                        width="fit-content"
                      >
                        {copy.skip || t(effectiveLang, "practice_skip_question")}
                      </Button>
                    )}
                    {/* Test buttons commented out
                    <Button
                      onClick={() => handleTestSubmit(true)}
                      variant="ghost"
                      color="teal.400"
                      _hover={{ bg: "rgba(56, 178, 172, 0.16)", color: "teal.300" }}
                      title="Test correct answer"
                      aria-label="Test correct answer"
                      isDisabled={!currentSentence || (lastFeedback && lastFeedback.ok)}
                    >
                      Test ✓
                    </Button>
                    <Button
                      onClick={() => handleTestSubmit(false)}
                      variant="ghost"
                      color="red.400"
                      _hover={{ bg: "rgba(229, 62, 62, 0.16)", color: "red.300" }}
                      title="Test incorrect answer"
                      aria-label="Test incorrect answer"
                      isDisabled={!currentSentence || (lastFeedback && lastFeedback.ok)}
                    >
                      Test ✗
                    </Button>
                    */}
                  </ActivityActionRow>
                )
              }
            >
              {(lastFeedback || isEvaluatingAnswer) && (
                <FeedbackRail
                  compact
                  ok={lastFeedback?.ok ?? null}
                  loading={isEvaluatingAnswer}
                  xp={lastFeedback?.xp || 0}
                  statusLabel={lastFeedback?.label}
                  subtext={lastFeedback?.subtext}
                  explanationText={lastFeedback?.explanation}
                  lessonProgress={lessonProgress}
                  showNext={lastFeedback?.ok}
                  onNext={nextSentenceTap}
                  nextLabel={isLastSentence ? finishLabel : nextSentenceLabel}
                  t={(k) => t(effectiveLang, k)}
                  userLanguage={effectiveLang}
                />
              )}
            </QuestionActionArea>
          </Box>
      </Box>
    </Box>
  );
}

// Shared with background preparation; this export does not mount the renderer.
// eslint-disable-next-line react-refresh/only-export-components
export async function buildLessonPreparationRecipe(context, options) {
  if (options.storyMode !== "speaking") {
    const { buildLessonPreparationRecipe } = await import("../features/stories/StoryComprehension");
    return buildLessonPreparationRecipe(context, options);
  }
  const { lesson, lessonContent, account, targetLang, targetName, user } = context;
      const plan = createStoryPlan({ lessonContent, lessonId: lesson?.id, npub: account, targetLang, mode: "practice" });
      const prompt = buildSpeakingStoryPrompt({
        targetName: targetName, targetLang,
        difficulty: getStoryDifficulty(options.cefrLevel, { includeTranslations: false }),
        isTutorial: plan.isTutorial,
        tutorialPracticeLevel: lessonContent?.tutorialPracticeLevel,
        scenarioDirective: plan.isTutorial && !lessonContent?.tutorialPracticeLevel ? "Tutorial: a tiny greeting encounter only." : plan.objective,
        curriculumContext: [focusedLessonPrompt(lessonContent),
          `Live performance memory: ${JSON.stringify(generationPerformanceContextFor(user, targetLang, { curriculumCefrLevel: options.curriculumCefrLevel, mode: "stories" }))}. Adapt sentence complexity and support while keeping the story's topic and characters.`,
          buildStoryDiversityPrompt(plan)].filter(Boolean).join("\n"),
      });
  return { prompt, generationConfig: { temperature: 0.7 }, metadata: { storyPlan: plan, speakingStory: true } };
}
