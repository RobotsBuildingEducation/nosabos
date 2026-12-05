import { usePreparedLessonQuestion } from "../features/lessonPreparation/PreparedLessonContext";
import {
  canEnableRealtimeInput,
  snapshotRealtimeMessages,
  buildRealtimeResumeContext,
  captureRealtimeSpeech,
  resumeRealtimeSpeech,
  closeRealtimeTransport,
} from "../utils/realtimeSessionControls.js";
import { focusedLessonPrompt } from "../utils/learningIntelligenceModel";
import ActivityActionRow from "./ActivityActionRow";
import QuestionActionArea from "./QuestionActionArea";
// components/RealtimeAgent.jsx
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Badge,
  Box,
  Button,
  Center,
  HStack,
  IconButton,
  Text,
  VStack,
  Wrap,
  WrapItem,
  useToast,
  Flex,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  Spinner,
} from "@chakra-ui/react";
import {
  FaMicrophone,
  FaMicrophoneSlash,
  FaPause,
  FaPlay,
  FaStop,
  FaDice,
  FaRegCommentDots,
  FaExclamation,
  FaCheck,
} from "react-icons/fa";
import { ImPhoneHangUp } from "react-icons/im";
import { RiVolumeUpLine } from "react-icons/ri";
import { MdOutlineTranslate } from "react-icons/md";

import {
  doc,
  setDoc,
  getDoc,
  collection,
  addDoc,
  serverTimestamp,
  increment,
} from "firebase/firestore";
import {
  appCheckFetch,
  database,
  logAnalyticsEvent,
  simplemodel,
} from "../firebaseResources/firebaseResources";

import useUserStore from "../hooks/useUserStore";
import VoiceOrb from "./VoiceOrbNext";
import { voiceCallControlStyle } from "../utils/voiceCallControlStyle.js";
import TutorViewportEdgeGlow from "./TutorViewportEdgeGlow.jsx";
import { useTutorVoiceLevel } from "../hooks/useTutorVoiceLevel.js";
import AnimatedEllipsis from "./AnimatedEllipsis";
import { translations } from "../utils/translation";
import {
  buildDirectTranslationPrompt,
  buildMessageTranslationPrompt,
  buildSimpleTranslationPrompt,
  getBaseLanguageCode,
  resolveSupportUiLanguage,
} from "../utils/supportTranslation";
import { getBidiTextProps, mergeBidiSx } from "../utils/bidiText";
import {
  ArchiveTextAnimation,
  getChatLogButtonHighlightProps,
  getRealtimeOrbVisualState,
  useArchiveTextStream,
} from "./realtimeArchiveStream";
import { awardXp } from "../utils/utils";
import { eloForUser, practiceLevelForElo, generationPerformanceContextFor, questionWorthForUser } from "../utils/performanceEloModel";
import { captureCompanionMemory } from "../utils/companionMemory";
import {
  SOFT_STOP_BUTTON_BG,
  SOFT_STOP_BUTTON_GLOW,
  SOFT_STOP_BUTTON_HOVER_BG,
} from "../utils/softStopButton";
import {
  DEFAULT_TTS_VOICE,
  TTS_LANG_TAG,
  getPreferredTTSVoice,
  getTTSPlayer,
  primeTTSAudio,
  startTTSPlayback,
} from "../utils/tts";
import { generateStarterPhrase, isFoundationStarterLevel } from "../utils/starterPhrase";
import { REALTIME_PRACTICE_VOICE } from "../utils/realtimePracticeVoice";
import { extractCEFRLevel, getCEFRPromptHint } from "../utils/cefrUtils";
import { getAdultBeginnerToneRule } from "../utils/adultBeginnerTone";
import useSoundSettings from "../hooks/useSoundSettings";
import useHandsFreeVoiceStore, {
  noteHandsFreeAudioTap,
  noteHandsFreeHandAction,
  useHandsFreeCallControls,
  useHandsFreeVoiceAdapter,
  waitForHandsFreeSpeechToFinish,
} from "../hooks/useHandsFreeVoiceStore";
import {
  buildRealtimeChatVoiceConfig,
  realtimeChatStage,
} from "../utils/realtimeChatVoice";
import { buildVoiceAppLineResponse, VOICE_PANEL_CLARIFICATION } from "../utils/handsFreeVoice";
import { submitActionSound, nextButtonSound, deliciousSound } from "../constants/sounds";
import { useThemeStore } from "../useThemeStore";
import { APP_MESSAGE_RADIUS, APP_SQUIRCLE_SHAPE } from "../theme";
import {
  DEFAULT_SUPPORT_LANGUAGE,
  DEFAULT_TARGET_LANGUAGE,
  getLanguagePromptName,
  normalizePracticeLanguage,
  normalizeSupportLanguage,
} from "../constants/languages";
import {
  nativeModalMotionProps,
  nativeOverlayMotionProps,
} from "../utils/modalMotion";
import { buildCurriculumPromptContext } from "../utils/lessonCurriculum";
import { getRealtimeUrl, getResponsesUrl } from "../utils/proxyEndpoints";
import { getReportedMicIssue, requestMicrophone } from "../utils/micAccess";
import { getMicAccessInlineText } from "../utils/micAccessCopy";

const REALTIME_MODEL =
  (import.meta.env.VITE_REALTIME_MODEL || "gpt-realtime-2.1-mini") + "";

const REALTIME_URL = getRealtimeUrl(REALTIME_MODEL);
const RESPONSES_URL = getResponsesUrl();
const TRANSLATE_MODEL =
  import.meta.env.VITE_OPENAI_TRANSLATE_MODEL || "gpt-6-luna";
const AUTO_DISCONNECT_MS = 30000;

/* ---------------------------
   Utils & helpers
--------------------------- */
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

const MOBILE_TEXT_SX = {
  whiteSpace: "pre-wrap",
  wordBreak: "break-word",
  overflowWrap: "break-word",
  hyphens: "auto",
};
const MATRIX_PANEL_SX = {
  position: "relative",
  overflow: "hidden",
  background:
    "radial-gradient(circle at 20% 15%, rgba(30,64,175,0.12) 0%, transparent 42%), " +
    "radial-gradient(circle at 82% 25%, rgba(6,95,70,0.1) 0%, transparent 40%), " +
    "radial-gradient(circle at 50% 100%, rgba(15,23,42,0.52) 0%, transparent 62%), " +
    "linear-gradient(180deg, rgba(2,6,14,0.98) 0%, rgba(1,3,10,0.99) 100%)",
  "&::after": {
    content: '""',
    position: "absolute",
    inset: 0,
    backgroundImage:
      "repeating-linear-gradient(0deg, rgba(148,163,184,0.06) 0px, rgba(148,163,184,0.06) 1px, transparent 1px, transparent 28px), " +
      "repeating-linear-gradient(90deg, rgba(148,163,184,0.05) 0px, rgba(148,163,184,0.05) 1px, transparent 1px, transparent 28px)",
    opacity: 0.45,
    mixBlendMode: "screen",
    pointerEvents: "none",
  },
  "& > *": {
    position: "relative",
    zIndex: 1,
  },
};
const PAPER_PANEL_SX = {
  position: "relative",
  overflow: "hidden",
  background:
    "radial-gradient(circle at 18% 16%, rgba(172,142,110,0.12) 0%, transparent 42%), " +
    "radial-gradient(circle at 82% 20%, rgba(217,192,164,0.12) 0%, transparent 38%), " +
    "linear-gradient(180deg, rgba(255,249,242,0.98) 0%, rgba(248,241,232,0.98) 100%)",
  "&::after": {
    content: '""',
    position: "absolute",
    inset: 0,
    backgroundImage:
      "repeating-linear-gradient(0deg, rgba(155,135,112,0.05) 0px, rgba(155,135,112,0.05) 1px, transparent 1px, transparent 28px), " +
      "repeating-linear-gradient(90deg, rgba(155,135,112,0.04) 0px, rgba(155,135,112,0.04) 1px, transparent 1px, transparent 28px)",
    opacity: 0.24,
    mixBlendMode: "multiply",
    pointerEvents: "none",
  },
  "& > *": {
    position: "relative",
    zIndex: 1,
  },
};
const APP_SURFACE = "var(--app-surface)";
const APP_SURFACE_ELEVATED = "var(--app-surface-elevated)";
const APP_SURFACE_MUTED = "var(--app-surface-muted)";
const APP_BORDER = "var(--app-border)";
const APP_BORDER_STRONG = "var(--app-border-strong)";
const APP_TEXT_PRIMARY = "var(--app-text-primary)";
const APP_TEXT_SECONDARY = "var(--app-text-secondary)";
const APP_TEXT_MUTED = "var(--app-text-muted)";
const APP_SHADOW = "var(--app-shadow-soft)";

function uiStateLabel(uiState, uiLang = "en") {
  const lang = normalizeSupportLanguage(uiLang, DEFAULT_SUPPORT_LANGUAGE);
  const ui = translations[lang] || translations.en;
  if (uiState === "speaking")
    return ui?.proficiency_speaking || translations.en.proficiency_speaking;
  if (uiState === "listening")
    return ui?.proficiency_listening || translations.en.proficiency_listening;
  if (uiState === "thinking")
    return ui?.proficiency_thinking || translations.en.proficiency_thinking;
  return "";
}
const isoNow = () => {
  try {
    return new Date().toISOString();
  } catch {
    return String(Date.now());
  }
};

function strongNpub(user) {
  return (
    user?.id ||
    user?.local_npub ||
    localStorage.getItem("local_npub") ||
    ""
  ).trim();
}

async function ensureUserDoc(npub, defaults = {}) {
  if (!npub) return false;
  try {
    const ref = doc(database, "users", npub);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(
        ref,
        {
          local_npub: npub,
          createdAt: isoNow(),
          onboarding: { completed: true },
          xp: 0,
          streak: 0,
          helpRequest: "",
          progress: {
            level: "beginner",
            supportLang: "en",
            voice: DEFAULT_TTS_VOICE,
            voicePersona: translations.en.onboarding_persona_default_example,
            targetLang: "es",
            showTranslations: true,
            helpRequest: "",
            pauseMs: 2000,
            practicePronunciation: false,
          },
          ...defaults,
        },
        { merge: true },
      );
    }
    return true;
  } catch {
    return false;
  }
}

function safeParseJson(text) {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {}
  const s = text.indexOf("{");
  const e = text.lastIndexOf("}");
  if (s !== -1 && e !== -1 && e > s) {
    try {
      return JSON.parse(text.slice(s, e + 1));
    } catch {}
  }
  return null;
}

/* ---------------------------
   Phrase-highlighting helpers
--------------------------- */
const COLORS = [
  "#91E0FF",
  "#A0EBAF",
  "#FFD48A",
  "#C6B7FF",
  "#FF9FB1",
  "#B0F0FF",
];
const colorFor = (i) => COLORS[i % COLORS.length];

function hexToRgba(hex, alpha = 1) {
  if (!hex) return `rgba(255,255,255,${alpha})`;
  let clean = hex.replace("#", "");
  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((ch) => ch + ch)
      .join("");
  }
  if (clean.length !== 6) {
    return `rgba(255,255,255,${alpha})`;
  }
  const int = parseInt(clean, 16);
  const r = (int >> 16) & 255;
  const g = (int >> 8) & 255;
  const b = int & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function splitByDelimiters(text) {
  if (!text) return [];
  const raw = String(text)
    .split(/[,;·•]/)
    .map((part) => part.trim())
    .filter(Boolean);
  return raw.length ? raw : [String(text).trim()];
}

function normalizePairText(text) {
  return String(text || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function textIncludesPair(haystack, needle) {
  const normalizedHaystack = normalizePairText(haystack);
  const normalizedNeedle = normalizePairText(needle);
  return !!normalizedNeedle && normalizedHaystack.includes(normalizedNeedle);
}

function filterPairsForPrimaryText(pairs, primaryText) {
  if (!Array.isArray(pairs)) return [];
  return pairs.filter((pair) => textIncludesPair(primaryText, pair?.lhs));
}

function tidyPairs(rawPairs, sourceText = "") {
  if (!Array.isArray(rawPairs)) return [];
  const results = [];

  const addPair = (lhsValue, rhsValue) => {
    const lhs = String(lhsValue || "").trim();
    const rhs = String(rhsValue || "").trim();
    if (!lhs || !rhs) return;
    if (sourceText && !textIncludesPair(sourceText, lhs)) return;
    results.push({ lhs, rhs });
  };

  rawPairs.forEach((pair) => {
    const lhs = String(pair?.lhs || "").trim();
    const rhs = String(pair?.rhs || "").trim();
    if (!lhs || !rhs) return;

    if (lhs.length > 80 || rhs.length > 80) {
      const lhsParts = splitByDelimiters(lhs);
      const rhsParts = splitByDelimiters(rhs);
      if (lhsParts.length === rhsParts.length && lhsParts.length > 1) {
        lhsParts.forEach((segment, idx) => {
          const translated = rhsParts[idx] || "";
          addPair(segment, translated);
        });
        return;
      }
    }

    addPair(lhs, rhs);
  });

  return results.slice(0, 8);
}

function wrapFirst(text, phrase, tokenId) {
  if (!text || !phrase) return [text];
  const idx = text.toLowerCase().indexOf(String(phrase).toLowerCase());
  if (idx < 0) return [text];
  const before = text.slice(0, idx);
  const mid = text.slice(idx, idx + phrase.length);
  const after = text.slice(idx + phrase.length);
  return [
    before,
    <span
      key={`${tokenId}-${idx}`}
      data-token={tokenId}
      style={{
        display: "inline",
        boxShadow: "inset 0 -2px transparent",
        unicodeBidi: "isolate",
      }}
    >
      {mid}
    </span>,
    ...wrapFirst(after, phrase, tokenId + "_cont"),
  ];
}
function buildAlignedNodes(text, pairs, side /* 'lhs' | 'rhs' */) {
  if (!pairs?.length || !text) return [text];
  const sorted = [...pairs].sort(
    (a, b) => (b?.[side]?.length || 0) - (a?.[side]?.length || 0),
  );
  let nodes = [text];
  sorted.forEach((pair, i) => {
    const phrase = pair?.[side];
    if (!phrase) return;
    const tokenId = `tok_${i}`;
    const next = [];
    nodes.forEach((node) => {
      if (typeof node === "string")
        next.push(...wrapFirst(node, phrase, tokenId));
      else next.push(node);
    });
    nodes = next;
  });
  return nodes;
}

function AlignedBubble({
  primaryLabel,
  secondaryLabel,
  primaryText,
  primaryLang = "en",
  secondaryText,
  secondaryLang = "en",
  pairs,
  showSecondary,
  isTranslating,
  canReplay,
  onReplay,
  isReplaying,
  replayLabel,
  canTranslate,
  onTranslate,
  containerRef,
  primaryTextRef,
  contentOpacity = 1,
  contentTransform = "translateY(0px) scale(1)",
}) {
  const themeMode = useThemeStore((s) => s.themeMode);
  const isLightTheme = themeMode === "light";
  const [activeId, setActiveId] = useState(null);
  function decorate(nodes) {
    return React.Children.map(nodes, (node) => {
      if (typeof node === "string" || !node?.props?.["data-token"]) return node;
      const rootId = node.props["data-token"].split("_")[0];
      const i = parseInt(rootId.replace("tok_", "")) || 0;
      const isActive = activeId === rootId;
      const style = {
        boxShadow: isActive
          ? `inset 0 -2px ${colorFor(i)}`
          : "inset 0 -2px transparent",
      };
      return React.cloneElement(node, {
        onMouseEnter: () => setActiveId(rootId),
        onMouseLeave: () => setActiveId(null),
        onClick: () => setActiveId(isActive ? null : rootId),
        style: { ...(node.props.style || {}), ...style },
      });
    });
  }
  const visiblePairs = filterPairsForPrimaryText(pairs, primaryText);
  const primaryNodes = decorate(
    buildAlignedNodes(primaryText, visiblePairs, "lhs"),
  );
  const secondaryNodes = decorate(
    buildAlignedNodes(secondaryText, visiblePairs, "rhs"),
  );
  const primaryTextProps = getBidiTextProps(primaryLang);
  const secondaryTextProps = getBidiTextProps(secondaryLang);

  return (
    <Box
      ref={containerRef}
      bg={isLightTheme ? APP_SURFACE_ELEVATED : "transparent"}
      p={3}
      borderRadius={APP_MESSAGE_RADIUS}
      style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
      border="1px solid"
      borderColor={isLightTheme ? APP_BORDER : "rgba(255,255,255,0.06)"}
      boxShadow={isLightTheme ? APP_SHADOW : "0 14px 28px rgba(0,0,0,0.35)"}
      maxW="100%"
      sx={isLightTheme ? PAPER_PANEL_SX : MATRIX_PANEL_SX}
      color={isLightTheme ? APP_TEXT_PRIMARY : "whiteAlpha.950"}
    >
      <Box
        opacity={contentOpacity}
        transform={contentTransform}
        transition="opacity 180ms ease, transform 180ms ease"
        willChange="opacity, transform"
        pointerEvents={contentOpacity < 0.5 ? "none" : "auto"}
      >
        <HStack align="flex-start" spacing={2}>
          {canReplay && (
            <IconButton
              size="xs"
              variant="ghost"
              colorScheme="cyan"
              icon={
                isReplaying ? (
                  <Spinner size="xs" />
                ) : (
                  <RiVolumeUpLine size={14} />
                )
              }
              onClick={onReplay}
              isDisabled={isReplaying}
              aria-label={replayLabel || "Replay"}
              mt="2px"
            />
          )}
          <Box
            ref={primaryTextRef}
            as="p"
            fontSize="md"
            lineHeight="1.6"
            color={isLightTheme ? APP_TEXT_PRIMARY : "whiteAlpha.950"}
            flex="1"
            {...primaryTextProps}
            sx={mergeBidiSx(primaryTextProps, MOBILE_TEXT_SX)}
          >
            {primaryNodes}
          </Box>
        </HStack>

        {showSecondary && !!secondaryText && (
          <Box
            as="p"
            fontSize="sm"
            mt={1}
            lineHeight="1.55"
            color={isLightTheme ? APP_TEXT_SECONDARY : "whiteAlpha.800"}
            transition="opacity 120ms ease-out"
            opacity={1}
            {...secondaryTextProps}
            sx={mergeBidiSx(secondaryTextProps, MOBILE_TEXT_SX)}
          >
            {secondaryNodes}
          </Box>
        )}

        {canTranslate && (
          <HStack justify="flex-end" mt={2}>
            <IconButton
              size="xs"
              variant="ghost"
              colorScheme="cyan"
              icon={
                isTranslating ? <Spinner size="xs" /> : <MdOutlineTranslate />
              }
              onClick={onTranslate}
              isDisabled={isTranslating}
              aria-label="Translate message"
            />
          </HStack>
        )}
      </Box>
    </Box>
  );
}

/* ---------------------------
   Chat bubble wrappers
--------------------------- */
function RowLeft({ children }) {
  return (
    <HStack w="100%" justify="flex-start" align="flex-start">
      <Box maxW={["95%", "90%"]}>{children}</Box>
    </HStack>
  );
}
function RowRight({ children }) {
  return (
    <HStack w="100%" justify="flex-end" align="flex-start">
      <Box maxW={["95%", "90%"]}>{children}</Box>
    </HStack>
  );
}
function UserBubble({ label, text, textLang = "en" }) {
  const themeMode = useThemeStore((s) => s.themeMode);
  const isLightTheme = themeMode === "light";
  const textProps = getBidiTextProps(textLang);
  return (
    <Box
      bg={isLightTheme ? "rgba(108, 182, 191, 0.16)" : "blue.500"}
      color={isLightTheme ? APP_TEXT_PRIMARY : "white"}
      p={3}
      borderRadius={APP_MESSAGE_RADIUS}
      style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
      boxShadow={isLightTheme ? APP_SHADOW : "0 6px 20px rgba(0,0,0,0.25)"}
      border="1px solid"
      borderColor={
        isLightTheme ? "rgba(108, 182, 191, 0.22)" : "rgba(255,255,255,0.08)"
      }
    >
      <Box
        as="p"
        fontSize="md"
        lineHeight="1.6"
        color={isLightTheme ? APP_TEXT_PRIMARY : "white"}
        {...textProps}
        sx={mergeBidiSx(textProps, MOBILE_TEXT_SX)}
      >
        {text}
      </Box>
    </Box>
  );
}

/* ---------------------------
   IndexedDB audio cache (per message)
--------------------------- */
const IDB_DB = "RBE-AudioCache";
const IDB_STORE = "clips";

function openIDB() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window))
      return reject(new Error("IndexedDB not supported"));
    const req = indexedDB.open(IDB_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("IDB open failed"));
  });
}
async function idbPutClip(id, blob, meta = {}) {
  const db = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error || new Error("IDB put failed"));
    tx.objectStore(IDB_STORE).put({
      id,
      blob,
      createdAt: Date.now(),
      bytes: blob?.size || 0,
      ...meta,
    });
  });
}
async function idbGetClip(id) {
  const db = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readonly");
    tx.onerror = () => reject(tx.error || new Error("IDB get failed"));
    const req = tx.objectStore(IDB_STORE).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error || new Error("IDB get failed"));
  });
}

/* ---------------------------
   Component
--------------------------- */
export default function RealTimeTest({
  auth,
  activeNpub = "",
  activeNsec = "",
  onSwitchedAccount,
  onConnectionStatusChange,
  lesson = null,
  lessonContent = null,
  supportLang: initialSupportLang = "",
  targetLang: initialTargetLang = "",
  onSkip = null,
  isActive = true,
}) {
  const toast = useToast();
  const aliveRef = useRef(false);
  const autoStopTimerRef = useRef(null);
  const playSound = useSoundSettings((s) => s.playSound);
  const themeMode = useThemeStore((s) => s.themeMode);
  const isLightTheme = themeMode === "light";

  // Lesson content ref
  const lessonContentRef = useRef(lessonContent);
  useEffect(() => {
    lessonContentRef.current = lessonContent;
  }, [lessonContent]);

  // Full lesson prop ref (for AI goal generation)
  const lessonPropRef = useRef(lesson);
  useEffect(() => {
    lessonPropRef.current = lesson;
  }, [lesson]);

  // Scroll to top when component mounts or lesson changes
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [lesson?.id]);

  useEffect(() => {
    stop();
  }, [lesson?.id]);

  // User id
  const user = useUserStore((s) => s.user);
  const preparedQuestion = usePreparedLessonQuestion("realtime", lesson);
  const currentNpub = activeNpub?.trim?.() || strongNpub(user);
  const initialSupportLanguage = normalizeSupportLanguage(
    initialSupportLang ||
      user?.progress?.supportLang ||
      (typeof window !== "undefined"
        ? window.localStorage.getItem("appLanguage")
        : ""),
    DEFAULT_SUPPORT_LANGUAGE,
  );
  const initialTargetLanguage = normalizePracticeLanguage(
    initialTargetLang || user?.progress?.targetLang,
    DEFAULT_TARGET_LANGUAGE,
  );
  const languagePropsRef = useRef({
    supportLang: initialSupportLang,
    targetLang: initialTargetLang,
  });
  languagePropsRef.current = {
    supportLang: initialSupportLang,
    targetLang: initialTargetLang,
  };

  // Repair/ephemeral lessons carry an explicit CEFR level; regular path lessons
  // can still derive it from their level-coded id.
  const curriculumCefrLevel =
    lesson?.cefrLevel ||
    lessonContent?.cefrLevel ||
    (lesson?.id ? extractCEFRLevel(lesson.id) : "A1");
  const cefrLevel = preparedQuestion.ticket?.options.cefrLevel || (lesson?.isTutorial || lesson?.isFinalQuiz || lessonContent?.isGoal || lessonContent?.isRepair
    ? curriculumCefrLevel
    : practiceLevelForElo(eloForUser(user, initialTargetLanguage)));

  // Refs for realtime
  const audioRef = useRef(null); // remote stream sink
  const pcRef = useRef(null);
  const localRef = useRef(null);
  const dcRef = useRef(null);

  // WebAudio capture graph
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const floatBufRef = useRef(null);
  const micAnalyserRef = useRef(null);
  const micFloatBufRef = useRef(null);
  const captureOutRef = useRef(null);
  const audioGraphReadyRef = useRef(false);

  // Cached-clip index
  const audioCacheIndexRef = useRef(new Set());

  // Replay capture maps
  const recMapRef = useRef(new Map());
  const recChunksRef = useRef(new Map());
  const recTailRef = useRef(new Map());
  const replayRidSetRef = useRef(new Set());
  const replayAudioRef = useRef(null);

  // Guardrails
  const guardrailItemIdsRef = useRef([]);
  const pendingGuardrailTextRef = useRef("");

  // Idle gating
  const isIdleRef = useRef(true);
  const idleWaitersRef = useRef([]);
  const assistantInputLockedRef = useRef(false);

  // Connection/UI state
  const [status, setStatus] = useState("disconnected");
  const [isMuted, setIsMuted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const isMutedRef = useRef(false);
  const isPausedRef = useRef(false);
  const pausedMessagesRef = useRef([]);
  const pausedSpeechRef = useRef(null);
  const connectionEpochRef = useRef(0);
  const micSenderRef = useRef(null);
  const connectionTransitionRef = useRef(false);


  const [err, setErr] = useState("");
  const [uiState, setUiState] = useState("idle");
  const [volume] = useState(0);
  const [mood, setMood] = useState("neutral");
  const [pauseMs, setPauseMs] = useState(2000);
  const [replayingId, setReplayingId] = useState(null);
  const [showChatLog, setShowChatLog] = useState(false);
  const [translatingMessageId, setTranslatingMessageId] = useState(null);

  // Learning prefs (now controlled globally; we still mirror them locally)
  const [level, setLevel] = useState("beginner");
  const [supportLang, setSupportLang] = useState(initialSupportLanguage);
  const [voice, setVoice] = useState(() =>
    getPreferredTTSVoice(REALTIME_PRACTICE_VOICE),
  );
  const [targetLang, setTargetLang] = useState(initialTargetLanguage);
  const [showTranslations, setShowTranslations] = useState(true);
  const [practicePronunciation, setPracticePronunciation] = useState(
    !!user?.progress?.practicePronunciation,
  );

  useEffect(() => {
    onConnectionStatusChange?.(status);
  }, [onConnectionStatusChange, status]);

  useEffect(
    () => () => {
      onConnectionStatusChange?.("disconnected");
    },
    [onConnectionStatusChange],
  );

  // live refs
  const voiceRef = useRef(voice);
  const levelRef = useRef(level);
  const supportLangRef = useRef(supportLang);
  const goalLocalizationBusyRef = useRef(false);
  const targetLangRef = useRef(targetLang);
  const pauseMsRef = useRef(pauseMs);
  const practicePronunciationRef = useRef(practicePronunciation);
  const cefrLevelRef = useRef(cefrLevel);

  // hydrate refs on changes
  useEffect(() => {
    voiceRef.current = voice;
  }, [voice]);
  useEffect(() => {
    levelRef.current = level;
  }, [level]);
  useEffect(() => {
    supportLangRef.current = supportLang;
  }, [supportLang]);
  useEffect(() => {
    targetLangRef.current = targetLang;
  }, [targetLang]);
  useEffect(() => {
    pauseMsRef.current = pauseMs;
  }, [pauseMs]);
  useEffect(() => {
    practicePronunciationRef.current = practicePronunciation;
  }, [practicePronunciation]);
  useEffect(() => {
    cefrLevelRef.current = cefrLevel;
  }, [cefrLevel]);

  // ✅ helpRequest (global)
  const initialHelpRequest = (
    user?.progress?.helpRequest ??
    user?.helpRequest ??
    ""
  ).trim();
  const [helpRequest, setHelpRequest] = useState(initialHelpRequest);
  const helpRequestRef = useRef(helpRequest);
  useEffect(() => {
    helpRequestRef.current = helpRequest;
  }, [helpRequest]);

  // 🎯 Goal engine state
  const [currentGoal, setCurrentGoal] = useState(null);
  const goalRef = useRef(null);
  const [goalFeedback, setGoalFeedback] = useState("");
  const [orbFeedback, setOrbFeedback] = useState(null);
  const goalBusyRef = useRef(false);
  const [goalCompleted, setGoalCompleted] = useState(false); // Track when goal is completed but not advanced
  // XP the met goal earned (shown with the ✓ and voiced on the done card).
  const [goalXp, setGoalXp] = useState(0);
  const goalXpAwardedRef = useRef(false);
  const [isGeneratingGoal, setIsGeneratingGoal] = useState(false);
  const [streamingGoalText, setStreamingGoalText] = useState("");
  const goalStreamingRef = useRef(false);
  const [starterPhrase, setStarterPhrase] = useState(null);
  const [starterLoading, setStarterLoading] = useState(false);
  const [starterVisible, setStarterVisible] = useState(false);
  const [starterTts, setStarterTts] = useState("idle");
  const starterFetchRequestRef = useRef(0);
  const starterTtsRequestRef = useRef(0);
  const starterTtsAudioRef = useRef(null);
  const starterTtsCleanupRef = useRef(null);
  const starterTtsDuckRef = useRef(null);

  // Track when XP has been granted for the active goal to avoid duplicates
  const lastGoalIdRef = useRef(null);
  useEffect(() => {
    const gid = currentGoal?.id || null;
    if (gid && gid !== lastGoalIdRef.current) {
      goalXpAwardedRef.current = false;
      setGoalCompleted(false);
      lastGoalIdRef.current = gid;
    }
  }, [currentGoal]);

  // STREAK
  const [streak, setStreak] = useState(0);

  // Persisted history (newest-first)
  const [history, setHistory] = useState([]);

  // Hydration gating for profile persistence
  const [hydrated, setHydrated] = useState(false);

  // UI strings (app UI)
  const storedUiLang = useMemo(() => {
    if (typeof window === "undefined") return "";
    try {
      return localStorage.getItem("appLanguage") || "";
    } catch {
      return "";
    }
  }, []);

  const uiLang = resolveSupportUiLanguage({
    supportLang: supportLangRef.current || supportLang,
    persistedSupportLang: user?.progress?.supportLang,
    storedUiLang,
  });
  const ui = translations[uiLang] || translations.en;
  const uiText = (key, fallback = "") =>
    ui?.[key] || translations.en?.[key] || fallback;

  useEffect(() => {
    starterFetchRequestRef.current += 1;
    stopStarterTts();
    setStarterPhrase(null);
    setStarterLoading(false);
    setStarterVisible(false);
  }, [currentGoal?.id, lesson?.id, targetLang, uiLang]);
  useEffect(() => () => stopStarterTts(), []);

  async function fetchStarterPhrase() {
    const goal = goalRef.current;
    const goalText = goalTitleForUI(goal);
    if (!goalText || goalCompleted) return;
    const requestId = starterFetchRequestRef.current;
    const goalId = goal?.id;
    const target = targetLangRef.current;
    const support = uiLang;
    setStarterLoading(true);
    try {
      const lastAiMessage = [...messagesRef.current]
        .reverse()
        .find((message) => message.role === "assistant" && message.textFinal?.trim())
        ?.textFinal?.trim() || "";
      const phrase = await generateStarterPhrase({
        model: simplemodel,
        goal: goalText,
        level: cefrLevelRef.current,
        targetName: getLanguagePromptName(target) || "Spanish",
        supportName: getLanguagePromptName(support) || "English",
        lastAiMessage,
        onUpdate: (partial) => {
          if (
            requestId === starterFetchRequestRef.current &&
            goalRef.current?.id === goalId &&
            targetLangRef.current === target
          ) setStarterPhrase(partial);
        },
      });
      if (
        requestId === starterFetchRequestRef.current &&
        goalRef.current?.id === goalId &&
        targetLangRef.current === target
      ) {
        setStarterPhrase(phrase);
        return phrase;
      }
      return null;
    } catch (error) {
      console.warn("RealTimeTest Gemini starter phrase failed:", error);
      if (requestId === starterFetchRequestRef.current) {
        setStarterPhrase(null);
        setStarterVisible(false);
      }
    } finally {
      if (requestId === starterFetchRequestRef.current) setStarterLoading(false);
    }
  }

  function handleToggleStarter() {
    if (starterVisible) {
      setStarterVisible(false);
      stopStarterTts();
      return;
    }
    setStarterVisible(true);
    if (!starterPhrase && !starterLoading) void fetchStarterPhrase();
  }

  function stopStarterTts() {
    starterTtsRequestRef.current += 1;
    const audio = starterTtsAudioRef.current;
    starterTtsAudioRef.current = null;
    const cleanup = starterTtsCleanupRef.current;
    starterTtsCleanupRef.current = null;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      try { audio.pause?.(); } catch { /* Best effort playback cleanup. */ }
    }
    try { cleanup?.(); } catch { /* Best effort playback cleanup. */ }
    const duck = starterTtsDuckRef.current;
    starterTtsDuckRef.current = null;
    if (duck?.remote && duck.remote.srcObject === duck.remoteStream) {
      duck.remote.muted = duck.remoteWasMuted;
    }
    duck?.micTracks.forEach((track) => {
      track.enabled = canEnableRealtimeInput({
        enabled: track.readyState === "live",
        muted: isMutedRef.current,
        paused: isPausedRef.current,
        locked: assistantInputLockedRef.current,
      });
    });
    setStarterTts("idle");
  }

  async function playStarterTts() {
    if (starterTts !== "idle") {
      stopStarterTts();
      return;
    }
    const text = String(starterPhrase?.target || "")
      .replace(/_+/g, " ").replace(/\s{2,}/g, " ")
      .replace(/\s+([.,!?;:])/g, "$1").trim();
    if (!text) return;
    const requestId = ++starterTtsRequestRef.current;
    const remote = audioRef.current;
    const micTracks = (localRef.current?.getAudioTracks?.() || [])
      .filter((track) => track.enabled);
    starterTtsDuckRef.current = {
      remote,
      remoteStream: remote?.srcObject,
      remoteWasMuted: remote?.muted,
      micTracks,
    };
    if (remote?.srcObject) remote.muted = true;
    micTracks.forEach((track) => { track.enabled = false; });
    try {
      if (dcRef.current?.readyState === "open") {
        dcRef.current.send(JSON.stringify({ type: "input_audio_buffer.clear" }));
      }
    } catch { /* The session may have closed while the phrase was playing. */ }
    setStarterTts("loading");
    try {
      const player = await getTTSPlayer({
        text,
        voice: getPreferredTTSVoice(voiceRef.current),
        langTag: TTS_LANG_TAG[targetLangRef.current] || TTS_LANG_TAG.es,
      });
      if (requestId !== starterTtsRequestRef.current) {
        player.cleanup?.();
        return;
      }
      starterTtsAudioRef.current = player.audio;
      starterTtsCleanupRef.current = player.cleanup;
      await player.ready;
      if (requestId !== starterTtsRequestRef.current) return;
      const finish = () => {
        if (requestId === starterTtsRequestRef.current) stopStarterTts();
      };
      player.audio.onended = finish;
      player.audio.onerror = finish;
      player.finalize?.then(finish, finish);
      setStarterTts("playing");
      await startTTSPlayback(player);
    } catch (error) {
      console.warn("RealTimeTest starter phrase audio failed:", error);
      if (requestId === starterTtsRequestRef.current) stopStarterTts();
    }
  }

  // ✅ Which language to show in secondary lane
  const secondaryPref =
    targetLang === uiLang ? (uiLang === "en" ? "es" : "en") : uiLang;
  const toggleLabel =
    translations[uiLang].onboarding_translations_toggle?.replace(
      "{language}",
      translations[uiLang][`language_${secondaryPref}`],
    ) ||
    {
      en: "Show translation",
      es: "Mostrar traducción",
      pt: "Mostrar tradução",
      it: "Mostra traduzione",
      fr: "Afficher la traduction",
      ja: "翻訳を表示",
      hi: "अनुवाद दिखाएं",
      ar: "إظهار الترجمة",
    }[uiLang] ||
    "Show translation";

  /* ---------------------------
     Replay playback helpers
  --------------------------- */
  function stopReplayAudio() {
    try {
      replayAudioRef.current?.pause();
    } catch {}
    if (replayAudioRef.current?.src) {
      try {
        URL.revokeObjectURL(replayAudioRef.current.src);
      } catch {}
    }
    replayAudioRef.current = null;
  }
  async function playSavedClip(mid) {
    if (!mid) return;
    stopReplayAudio();
    setReplayingId(mid);
    try {
      const clip = await idbGetClip(mid);
      if (!clip?.blob) throw new Error("missing");
      audioCacheIndexRef.current.add(mid);
      const url = URL.createObjectURL(clip.blob);
      const audio = new Audio(url);
      replayAudioRef.current = audio;
      audio.onended = () => {
        try {
          URL.revokeObjectURL(url);
        } catch {}
        setReplayingId((cur) => (cur === mid ? null : cur));
      };
      audio.onerror = () => {
        try {
          URL.revokeObjectURL(url);
        } catch {}
        setReplayingId((cur) => (cur === mid ? null : cur));
      };
      await audio.play();
    } catch (e) {
      setReplayingId((cur) => (cur === mid ? null : cur));
      toast({
        status: "warning",
        description: uiText(
          "ra_toast_no_audio_replay",
          "No audio available to replay.",
        ),
        duration: 3000,
        position: "top",
      });
    }
  }

  const languageNameFor = (code) =>
    translations[uiLang]?.[`language_${code === "nah" ? "nah" : code}`] ||
    translations.en?.[`language_${code === "nah" ? "nah" : code}`] ||
    code;

  const levelLabel = translations[uiLang][`onboarding_level_${level}`] || level;
  const levelColor =
    level === "beginner"
      ? "green"
      : level === "intermediate"
        ? "orange"
        : "purple";
  const appTitle = ui.ra_title.replace(
    "{language}",
    languageNameFor(targetLang),
  );
  // Goal-UI language routing
  const goalUiLang = uiLang;
  const gtr = translations[goalUiLang] || translations.en;
  const tGoalCompletedToast =
    gtr?.ra_goal_completed ||
    (goalUiLang === "es"
      ? "¡Meta lograda!"
      : goalUiLang === "pt"
        ? "Meta concluída!"
        : goalUiLang === "it"
          ? "Obiettivo completato!"
          : goalUiLang === "hi"
            ? "लक्ष्य पूरा हुआ!"
            : "Goal completed!");
  const tGoalSkip =
    gtr?.ra_goal_skip ||
    (goalUiLang === "fr"
      ? "Passer"
      : goalUiLang === "es"
        ? "Saltar"
        : goalUiLang === "pt"
          ? "Pular"
          : goalUiLang === "it"
            ? "Salta"
            : goalUiLang === "hi"
              ? "छोड़ें"
              : "Skip");
  const tGoalCriteria = gtr?.ra_goal_criteria || "";

  useEffect(() => () => stop(), []);

  useEffect(
    () => () => {
      stopReplayAudio();
    },
    [],
  );

  // Backfill localized goal text for supported UI languages when older goals lack it
  useEffect(() => {
    const goalLang = uiLang;
    const needsBackfill = goalLang !== "en";
    const goal = currentGoal;
    if (!needsBackfill || !goal) return;
    if (goalLocalizationBusyRef.current) return;
    if (goal[`title_${goalLang}`] && goal[`rubric_${goalLang}`]) return;

    goalLocalizationBusyRef.current = true;
    (async () => {
      try {
        const titleSource =
          goal.title_en || goal.scenario || goal.lessonScenario || "";
        const rubricSource = goal.rubric_en || goal.successCriteria || "";
        const [localizedTitle, localizedRubric] = await Promise.all([
          goal[`title_${goalLang}`]
            ? goal[`title_${goalLang}`]
            : translateGoalText(titleSource, goalLang),
          goal[`rubric_${goalLang}`]
            ? goal[`rubric_${goalLang}`]
            : translateGoalText(rubricSource || titleSource, goalLang),
        ]);

        const patched = { ...goal };
        if (!goal[`title_${goalLang}`] && localizedTitle) {
          patched[`title_${goalLang}`] = localizedTitle;
        }
        if (!goal[`rubric_${goalLang}`] && localizedRubric) {
          patched[`rubric_${goalLang}`] = localizedRubric;
        }

        if (
          patched[`title_${goalLang}`] === goal[`title_${goalLang}`] &&
          patched[`rubric_${goalLang}`] === goal[`rubric_${goalLang}`]
        ) {
          return;
        }

        setCurrentGoal(patched);
        goalRef.current = patched;
        await persistCurrentGoal(patched);
      } catch (err) {
        console.warn("Goal localization backfill failed", err?.message || err);
      } finally {
        goalLocalizationBusyRef.current = false;
      }
    })();
  }, [currentGoal, uiLang]);

  // Keep local_npub cached
  useEffect(() => {
    if (currentNpub) localStorage.setItem("local_npub", currentNpub);
  }, [currentNpub]);

  /* ---------------------------
     Load profile + seed goal (fresh conversation each render)
  --------------------------- */
  useEffect(() => {
    if (!currentNpub) return;
    setHydrated(false);
    setHistory([]);
    (async () => {
      try {
        const ok = await ensureUserDoc(currentNpub);
        if (!ok) return;
        const ref = doc(database, "users", currentNpub);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = snap.data() || {};
          if (Number.isFinite(data?.streak)) setStreak(data.streak);
          const p = data?.progress || {};
          // Prime all local states from saved progress
          primeRefsFromPrefs(applyLanguagePropOverrides(p));
          // helpRequest
          const hr = (p.helpRequest ?? data.helpRequest ?? "").trim();
          if (hr && hr !== helpRequestRef.current) setHelpRequest(hr);

          // 🎯 goal
          const goal = await ensureCurrentGoalSeed(currentNpub, data);
          if (goal) {
            setCurrentGoal(goal);
            goalRef.current = goal;
            setGoalCompleted(false);
            goalXpAwardedRef.current = false;
          }
          scheduleSessionUpdate();
        }
      } catch (e) {
        console.warn("Load profile failed:", e?.message || e);
      } finally {
        setHydrated(true);
      }
    })();
  }, [activeNpub]);

  // ✅ react to store changes (global settings changed elsewhere)
  useEffect(() => {
    const p = user?.progress;
    if (!p) return;
    primeRefsFromPrefs(applyLanguagePropOverrides(p));
    scheduleSessionUpdate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.progress]);

  // ✅ react to top-bar broadcast immediately
  useEffect(() => {
    function onGlobal(e) {
      const next = e?.detail || {};
      primeRefsFromPrefs(next);
      scheduleSessionUpdate();
    }
    window.addEventListener("app:globalSettingsUpdated", onGlobal);
    return () =>
      window.removeEventListener("app:globalSettingsUpdated", onGlobal);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------------------------
     Instant-apply settings when our local mirrors change
  --------------------------- */
  useEffect(() => {
    scheduleSessionUpdate();
    if (!hydrated) return;
    scheduleProfileSave();
  }, [
    supportLang,
    showTranslations,
    level,
    pauseMs,
    helpRequest,
    practicePronunciation,
    currentGoal?.title_en,
    hydrated,
  ]);

  useEffect(() => {
    if (!hydrated) return;
    scheduleProfileSave();
    if (dcRef.current?.readyState === "open") {
      applyVoiceNow({ speakProbe: true });
    }
  }, [voice, hydrated]);

  useEffect(() => {
    applyLanguagePolicyNow();
    if (!hydrated) return;
    scheduleProfileSave();
  }, [targetLang, hydrated]);

  const DEBOUNCE_MS = 350;
  const respToMsg = useRef(new Map());
  const sessionUpdateTimer = useRef(null);
  const profileSaveTimer = useRef(null);
  const lastUserSaveRef = useRef({ text: "", ts: 0 });
  const lastTranscriptRef = useRef({ text: "", ts: 0 });

  const streamBuffersRef = useRef(new Map());
  const streamFlushTimerRef = useRef(null);
  function scheduleStreamFlush() {
    if (streamFlushTimerRef.current) return;
    streamFlushTimerRef.current = setTimeout(() => {
      const buffers = streamBuffersRef.current;
      buffers.forEach((buf, mid) => {
        if (!buf) return;
        updateMessage(mid, (m) => ({
          ...m,
          textStream: (m.textStream || "") + buf,
        }));
      });
      streamBuffersRef.current = new Map();
      streamFlushTimerRef.current = null;
    }, 50);
  }

  /* ---------------------------
     Helpers for priming prefs
  --------------------------- */
  function normalizeSupport(code) {
    if (code === "bilingual") return code;
    return normalizeSupportLanguage(code, DEFAULT_SUPPORT_LANGUAGE);
  }

  useEffect(() => {
    if (!initialSupportLang) return;
    const v = normalizeSupport(initialSupportLang);
    supportLangRef.current = v;
    setSupportLang(v);
  }, [initialSupportLang]);

  useEffect(() => {
    if (!initialTargetLang) return;
    const v = normalizePracticeLanguage(
      initialTargetLang,
      DEFAULT_TARGET_LANGUAGE,
    );
    targetLangRef.current = v;
    setTargetLang(v);
  }, [initialTargetLang]);

  function applyLanguagePropOverrides(p = {}) {
    const languageProps = languagePropsRef.current;
    return {
      ...p,
      ...(languageProps.supportLang
        ? { supportLang: languageProps.supportLang }
        : {}),
      ...(languageProps.targetLang
        ? { targetLang: languageProps.targetLang }
        : {}),
    };
  }

  function primeRefsFromPrefs(p = {}) {
    if (p.level) {
      levelRef.current = p.level;
      setLevel(p.level);
    }
    if (p.supportLang) {
      const v = normalizeSupport(p.supportLang);
      supportLangRef.current = v;
      setSupportLang(v);
    }
    if (p.targetLang) {
      const v = normalizePracticeLanguage(
        p.targetLang,
        DEFAULT_TARGET_LANGUAGE,
      );
      targetLangRef.current = v;
      setTargetLang(v);
    }
    if (typeof p.showTranslations === "boolean") {
      setShowTranslations(p.showTranslations);
    }
    if (typeof p.practicePronunciation === "boolean") {
      practicePronunciationRef.current = p.practicePronunciation;
      setPracticePronunciation(p.practicePronunciation);
    }
    if (typeof p.helpRequest === "string") {
      helpRequestRef.current = p.helpRequest;
      setHelpRequest(p.helpRequest);
    }
    if (Number.isFinite(p.pauseMs)) {
      pauseMsRef.current = p.pauseMs;
      setPauseMs(p.pauseMs);
    }
  }

  /* ---------------------------
     Connect / Disconnect
  --------------------------- */
  function waitUntilIdle(timeoutMs = 2000) {
    if (isIdleRef.current) return Promise.resolve();
    return new Promise((resolve) => {
      idleWaitersRef.current.push(resolve);
      setTimeout(resolve, timeoutMs);
    });
  }
  function isHandsFreeBargeInActive() {
    return Boolean(useHandsFreeVoiceStore.getState().active);
  }
  function buildTurnDetectionConfig() {
    const allowBargeIn = isHandsFreeBargeInActive();
    if (
      isMutedRef.current ||
      isPausedRef.current ||
      (assistantInputLockedRef.current && !allowBargeIn)
    ) {
      return null;
    }
    return {
      type: "server_vad",
      silence_duration_ms: pauseMsRef.current || 2000,
      threshold: 0.35,
      prefix_padding_ms: 120,
      create_response: !allowBargeIn,
      interrupt_response: allowBargeIn,
    };
  }
  function buildRealtimeAudioSession({
    instructions,
    voice,
    turnDetection,
    transcription = false,
    transcriptionLanguage,
  } = {}) {
    const input = { turn_detection: turnDetection };
    if (transcription) {
      input.transcription = {
        model: "gpt-4o-mini-transcribe",
        ...(transcriptionLanguage ? { language: transcriptionLanguage } : {}),
      };
    }

    const output = { format: { type: "audio/pcm", rate: 24000 } };
    if (voice) output.voice = voice;

    const session = {
      type: "realtime",
      output_modalities: ["audio"],
      audio: { input, output },
    };
    if (instructions) session.instructions = instructions;
    return session;
  }
  function buildRealtimeVadSession(turnDetection) {
    return {
      type: "realtime",
      audio: {
        input: { turn_detection: turnDetection },
      },
    };
  }
  function setLocalMicEnabled(enabled) {
    enabled = canEnableRealtimeInput({
      enabled,
      muted: isMutedRef.current,
      paused: isPausedRef.current,
      locked: assistantInputLockedRef.current && !isHandsFreeBargeInActive(),
    });
    try {
      localRef.current?.getAudioTracks?.().forEach((track) => {
        track.enabled = enabled;
      });
    } catch {}
    // Remember the microphone sender even while detached. A recvonly audio
    // transceiver also has a null sender; attaching to it would duplicate input.
    const micTrack = localRef.current?.getAudioTracks?.()[0];
    const sender = micSenderRef.current || pcRef.current?.getSenders?.()
      .find((candidate) => micTrack && candidate.track === micTrack);
    if (sender) {
      micSenderRef.current = sender;
      try {
        sender.replaceTrack(enabled ? micTrack : null).catch(() => {});
      } catch { /* the connection may already be closed */ }
    }
  }
  // Prevent background audio from barging in while the assistant is speaking
  // (unless Voice-Only Mode Smart Barge-In is active).
  function setAssistantInputLocked(locked) {
    const allowBargeIn = isHandsFreeBargeInActive();
    assistantInputLockedRef.current = locked;
    if (locked && !allowBargeIn) setLocalMicEnabled(false);
    try {
      if (dcRef.current?.readyState === "open") {
        if (!allowBargeIn) {
          dcRef.current.send(
            JSON.stringify({ type: "input_audio_buffer.clear" }),
          );
        }
        dcRef.current.send(
          JSON.stringify({
            type: "session.update",
            session: buildRealtimeVadSession(buildTurnDetectionConfig()),
          }),
        );
      }
    } catch {}
    if (!locked && !starterTtsDuckRef.current) setLocalMicEnabled(true);
  }
  function safeCancelActiveResponse() {
    if (!dcRef.current || dcRef.current.readyState !== "open") return;
    if (isIdleRef.current) return;
    try {
      dcRef.current.send(JSON.stringify({ type: "response.cancel" }));
    } catch {}
  }

  /** Disable VAD and detach mic track so the user cannot interrupt AI speech. */
  function disableVAD() {
    if (isHandsFreeBargeInActive()) return;
    // Detach audio track from the WebRTC sender so no audio reaches the server
    setLocalMicEnabled(false);
    if (!dcRef.current || dcRef.current.readyState !== "open") return;
    try {
      dcRef.current.send(JSON.stringify({ type: "input_audio_buffer.clear" }));
      dcRef.current.send(
        JSON.stringify({
          type: "session.update",
          session: buildRealtimeVadSession(null),
        }),
      );
    } catch {}
  }

  /** Re-enable server VAD and reattach mic track after AI finishes speaking. */
  function enableVAD() {
    if (
      isPausedRef.current ||
      isMutedRef.current ||
      (assistantInputLockedRef.current && !isHandsFreeBargeInActive())
    ) {
      return;
    }
    // Reattach the mic audio track to the WebRTC sender
    setLocalMicEnabled(true);
    if (!dcRef.current || dcRef.current.readyState !== "open") return;
    try {
      dcRef.current.send(
        JSON.stringify({
          type: "session.update",
          session: buildRealtimeVadSession(buildTurnDetectionConfig()),
        }),
      );
    } catch {}
  }
  function clearAutoStopTimer() {
    if (autoStopTimerRef.current) {
      clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
  }
  function scheduleAutoStop() {
    if (isPausedRef.current || !aliveRef.current || assistantInputLockedRef.current) return;
    clearAutoStopTimer();
    autoStopTimerRef.current = setTimeout(() => {
      if (!aliveRef.current) return;
      stop();
      toast({
        status: "info",
        description: uiText(
          "ra_auto_stop_desc",
          "The session closed automatically after 15 seconds.",
        ),
        duration: 2500,
        position: "top",
      });
    }, AUTO_DISCONNECT_MS);
  }

  function toggleMute() {
    if (status !== "connected" || isPausedRef.current) return;
    const nextMuted = !isMutedRef.current;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);
    setLocalMicEnabled(!nextMuted);
    if (dcRef.current?.readyState === "open") {
      try {
        dcRef.current.send(JSON.stringify({ type: "input_audio_buffer.clear" }));
        dcRef.current.send(JSON.stringify({
          type: "session.update",
          session: buildRealtimeVadSession(buildTurnDetectionConfig()),
        }));
      } catch { /* connection is closing */ }
    }
    if (!nextMuted) enableVAD();
  }

  function resumePausedSpeech(connectionEpoch) {
    if (connectionEpoch !== connectionEpochRef.current || isPausedRef.current) return;
    clearAutoStopTimer();
    setAssistantInputLocked(true);
    setUiState("speaking");
    try {
      resumeRealtimeSpeech({
        channel: dcRef.current,
        speech: pausedSpeechRef.current,
        instructions: buildLanguageInstructionsFromRefs(),
        onComplete: () => {
          if (connectionEpoch !== connectionEpochRef.current || isPausedRef.current) return;
          pausedSpeechRef.current = null;
          setAssistantInputLocked(false);
          enableVAD();
          setUiState("listening");
          scheduleAutoStop();
        },
      });
    } catch (error) {
      setErr(error?.message || "Could not resume speech. Please pause and try Resume again.");
      setAssistantInputLocked(false);
      enableVAD();
      setUiState("listening");
      scheduleAutoStop();
    }
  }

  async function togglePause() {
    if (connectionTransitionRef.current) return;
    if (isPausedRef.current) {
      await start({ resume: true });
      return;
    }
    if (status !== "connected") return;
    // Freeze streamed text locally before closing; learning state stays mounted.
    const snapshot = snapshotRealtimeMessages(messagesRef.current, streamBuffersRef.current);
    pausedSpeechRef.current = captureRealtimeSpeech({
      channel: dcRef.current,
      messages: snapshot,
      pending: assistantInputLockedRef.current || !isIdleRef.current,
    });
    pausedMessagesRef.current = snapshot;
    messagesRef.current = snapshot;
    setMessages(snapshot);
    streamBuffersRef.current.clear();
    isPausedRef.current = true;
    setIsPaused(true);
    setLocalMicEnabled(false);
    connectionTransitionRef.current = true;
    try {
      await stop({ preservePause: true });
    } finally {
      connectionTransitionRef.current = false;
    }
  }

  async function start({ resume = false } = {}) {
    if (connectionTransitionRef.current) return;
    connectionTransitionRef.current = true;
    const connectionEpoch = ++connectionEpochRef.current;
    const resumeMuted = resume && isMutedRef.current;
    const resumeSpeech = resume && !!pausedSpeechRef.current;
    if (!resume) {
      pausedMessagesRef.current = [];
      pausedSpeechRef.current = null;
    }
    playSound(submitActionSound);
    clearAutoStopTimer();
    isMutedRef.current = resumeMuted;
    isPausedRef.current = false;
    setIsMuted(resumeMuted);
    setIsPaused(false);
    setErr("");
    if (!resume) setMessages([]);
    respToMsg.current.clear();
    guardrailItemIdsRef.current = [];
    pendingGuardrailTextRef.current = "";
    clearAllDebouncers();
    setStatus("connecting");
    setUiState("idle");
    try {
      if (useHandsFreeVoiceStore.getState().active) {
        await useHandsFreeVoiceStore
          .getState()
          .yieldToNativeVoiceSurface(
            "realtime_chat",
            getHandsFreeYieldHandlers(),
          );
        if (connectionEpoch !== connectionEpochRef.current) return;
      }
      const npub = currentNpub;
      if (npub) await ensureUserDoc(npub);
      if (connectionEpoch !== connectionEpochRef.current) return;

      const pc = new RTCPeerConnection();
      pcRef.current = pc;

      const remote = new MediaStream();
      if (audioRef.current) {
        audioRef.current.srcObject = remote;
        audioRef.current.autoplay = true;
        audioRef.current.playsInline = true;
      }
      pc.ontrack = (e) => {
        if (connectionEpoch !== connectionEpochRef.current) return;
        e.streams[0].getTracks().forEach((t) => remote.addTrack(t));
        if (!audioGraphReadyRef.current) {
          try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            const ctx = new Ctx();
            const srcNode = ctx.createMediaStreamSource(remote);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 2048;
            analyser.smoothingTimeConstant = 0.15;
            const dest = ctx.createMediaStreamDestination();
            srcNode.connect(analyser);
            srcNode.connect(dest);
            audioCtxRef.current = ctx;
            analyserRef.current = analyser;
            floatBufRef.current = new Float32Array(analyser.fftSize);
            captureOutRef.current = dest.stream;
            // Analyse the microphone without routing it to the speakers.
            const micSource = ctx.createMediaStreamSource(localRef.current);
            const micAnalyser = ctx.createAnalyser();
            micAnalyser.fftSize = 2048;
            micSource.connect(micAnalyser);
            micAnalyserRef.current = micAnalyser;
            micFloatBufRef.current = new Float32Array(micAnalyser.fftSize);
            void ctx.resume().catch(() => {});
            audioGraphReadyRef.current = true;
          } catch (e) {
            console.warn(
              "AudioContext init (ontrack) failed:",
              e?.message || e,
            );
          }
        }
      };
      pc.addTransceiver("audio", { direction: "recvonly" });

      // Must precede getUserMedia: a "playback" audioSession (set by the TTS
      // unlock) makes mobile Safari throw "AudioSession category not compatible
      // with audio capture".
      try {
        if (typeof navigator !== "undefined" && navigator.audioSession &&
            navigator.audioSession.type !== "play-and-talk") {
          navigator.audioSession.type = "play-and-talk";
        }
      } catch {
        // Best-effort; getUserMedia will surface real failures.
      }
      const local = await requestMicrophone({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (connectionEpoch !== connectionEpochRef.current) {
        local.getTracks().forEach((track) => track.stop());
        pc.close();
        return;
      }
      localRef.current = local;
      assistantInputLockedRef.current = resumeSpeech;
      setLocalMicEnabled(true);
      local.getTracks().forEach((track) => pc.addTrack(track, local));

      const dc = pc.createDataChannel("oai-events");
      dcRef.current = dc;

      // 🛡️ Set session when DC opens
      dc.onopen = async () => {
        if (connectionEpoch !== connectionEpochRef.current) return;
        let savedPrefs = null;
        try {
          const npub = currentNpub;
          if (npub) {
            const snap = await getDoc(doc(database, "users", npub));
            savedPrefs = snap.exists() ? snap.data()?.progress || null : null;
          }
        } catch {}
        if (connectionEpoch !== connectionEpochRef.current) return;
        const sessionPrefs = applyLanguagePropOverrides(savedPrefs || {});
        primeRefsFromPrefs(sessionPrefs);

        const voiceName = getPreferredTTSVoice(voiceRef.current);
        voiceRef.current = voiceName;
        setVoice(voiceName);
        const instructions = buildLanguageInstructions(sessionPrefs);
        const tLang = sessionPrefs.targetLang || targetLangRef.current || "es";
        const WHISPER_STT_LANG = {
          ar: "ar",
          zh: "zh",
          en: "en",
          es: "es",
          pt: "pt",
          fr: "fr",
          it: "it",
          ja: "ja",
          nl: "nl",
          ru: "ru",
          de: "de",
          el: "el",
          pl: "pl",
          ga: "ga",
        };
        const sttLang = WHISPER_STT_LANG[tLang];

        dc.send(
          JSON.stringify({
            type: "session.update",
            session: buildRealtimeAudioSession({
              instructions,
              voice: voiceName,
              turnDetection: buildTurnDetectionConfig(),
              transcription: true,
              transcriptionLanguage: isHandsFreeBargeInActive() ? undefined : sttLang,
            }),
          }),
        );

        pendingGuardrailTextRef.current = instructions;
        dc.send(
          JSON.stringify({
            type: "conversation.item.create",
            item: {
              type: "message",
              role: "system",
              content: [{ type: "input_text", text: instructions }],
            },
          }),
        );

        if (resumeSpeech) resumePausedSpeech(connectionEpoch);
        setTimeout(() => {
          if (connectionEpoch === connectionEpochRef.current && !isPausedRef.current) applyLanguagePolicyNow();
        }, 60);
      };

      dc.onmessage = (event) => {
        if (connectionEpoch !== connectionEpochRef.current || isPausedRef.current) return;
        return handleRealtimeEvent(event);
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const resp = await appCheckFetch(REALTIME_URL, {
        method: "POST",
        headers: { "Content-Type": "application/sdp" },
        body: offer.sdp,
      });
      const answer = await resp.text();
      if (!resp.ok) throw new Error(`SDP exchange failed: HTTP ${resp.status}`);
      if (connectionEpoch !== connectionEpochRef.current) { pc.close(); return; }
      await pc.setRemoteDescription({ type: "answer", sdp: answer });
      if (connectionEpoch !== connectionEpochRef.current) { pc.close(); return; }

      setStatus("connected");
      aliveRef.current = true;
      setLocalMicEnabled(true);
      setUiState(resumeSpeech ? "thinking" : "listening");
      scheduleAutoStop();
    } catch (e) {
      if (connectionEpoch !== connectionEpochRef.current) return;
      clearAutoStopTimer();
      await stop({ preservePause: resume });
      setUiState("idle");
      setErr(
        getMicAccessInlineText(getReportedMicIssue(e), uiLang) ||
          e?.message ||
          String(e),
      );
    } finally {
      connectionTransitionRef.current = false;
    }
  }

  // The rid of a line the app is speaking through the call (not the partner).
  const appLineRidRef = useRef(null);
  const handsFreeVoiceActive = useHandsFreeVoiceStore((s) => s.active);
  useEffect(() => {
    if (!isActive || !aliveRef.current || dcRef.current?.readyState !== "open") return;
    // A call already on screen can switch between tap and hands-free mode.
    setAssistantInputLocked(assistantInputLockedRef.current);
  }, [handsFreeVoiceActive, isActive]);
  const handsFreeAutoStartedRef = useRef(false);
  const handsFreeStopRef = useRef(null);
  const handsFreeStartRef = useRef(null);
  handsFreeStopRef.current = stop;
  handsFreeStartRef.current = start;
  function getHandsFreeYieldHandlers() {
    return {
      onReclaim: async () => {
        if (aliveRef.current || connectionTransitionRef.current || dcRef.current) {
          await handsFreeStopRef.current?.({ preservePause: true });
        }
      },
      onResume: async () => {
        if (!connectionTransitionRef.current && !aliveRef.current) {
          await handsFreeStartRef.current?.({ resume: true });
        }
      },
    };
  }
  // No unmount stop exists in this component, so this covers both a hidden tab
  // and an unmount (e.g. a lesson remount) while Voice-Only Mode is on.
  async function stopHiddenHandsFreeSession() {
    if (aliveRef.current || connectionTransitionRef.current || dcRef.current) {
      await handsFreeStopRef.current?.();
    }
  }
  // Voice-Only Mode on this tab: the hands-free voice relays the goal and
  // presses Start itself (see the voice adapter below), so the call starts
  // after it has spoken — never on top of it. A call already running when
  // voice mode turns on keeps the mic.
  useEffect(() => {
    if (!handsFreeVoiceActive || !isActive) {
      handsFreeAutoStartedRef.current = false;
      return undefined;
    }
    if (aliveRef.current || connectionTransitionRef.current) {
      void useHandsFreeVoiceStore
        .getState()
        .yieldToNativeVoiceSurface("realtime_chat", getHandsFreeYieldHandlers());
    }
    return () => {
      // The lesson Chat tab stays mounted (hidden) when the learner taps to
      // another tab: close its live session before the orchestrator reconnects.
      void useHandsFreeVoiceStore
        .getState()
        .leaveNativeVoiceSurface("realtime_chat", stopHiddenHandsFreeSession);
    };
  }, [handsFreeVoiceActive, isActive]);

  async function stop({ preservePause = false } = {}) {
    const stopEpoch = ++connectionEpochRef.current;
    connectionTransitionRef.current = true;
    aliveRef.current = false;
    setStatus(preservePause ? "pausing" : "disconnecting");
    if (!preservePause) isMutedRef.current = false;
    isPausedRef.current = preservePause;
    setIsMuted(isMutedRef.current);
    setIsPaused(preservePause);
    stopStarterTts();
    clearAutoStopTimer();
    assistantInputLockedRef.current = false;
    setLocalMicEnabled(false);
    try {
      if (dcRef.current?.readyState === "open") {
        safeCancelActiveResponse();
        dcRef.current.send(
          JSON.stringify({ type: "input_audio_buffer.clear" }),
        );
        dcRef.current.send(
          JSON.stringify({
            type: "session.update",
            session: buildRealtimeVadSession(null),
          }),
        );
      }
    } catch {}
    try {
      const a = audioRef.current;
      if (a) {
        try {
          a.pause();
        } catch {}
        const s = a.srcObject;
        if (s) {
          try {
            s.getTracks().forEach((t) => t.stop());
          } catch {}
        }
        a.srcObject = null;
        try {
          a.load?.();
        } catch {}
      }
    } catch {}

    try {
      localRef.current?.getTracks().forEach((t) => t.stop());
    } catch {}
    localRef.current = null;

    try {
      pcRef.current?.getSenders?.().forEach((s) => s.track && s.track.stop());
      pcRef.current?.getReceivers?.().forEach((r) => r.track && r.track.stop());
    } catch {}

    const closingTransport = closeRealtimeTransport({
      channel: dcRef.current,
      connection: pcRef.current,
      stream: localRef.current,
    });
    dcRef.current = null;
    pcRef.current = null;
    micSenderRef.current = null;

    try {
      audioCtxRef.current?.close?.();
    } catch {}
    audioCtxRef.current = null;
    analyserRef.current = null;
    floatBufRef.current = null;
    micAnalyserRef.current = null;
    micFloatBufRef.current = null;
    captureOutRef.current = null;
    audioGraphReadyRef.current = false;

    try {
      for (const rec of recMapRef.current.values())
        if (rec?.state === "recording") rec.stop();
    } catch {}
    recMapRef.current.clear();
    recChunksRef.current.clear();
    for (const id of recTailRef.current.values()) clearInterval(id);
    recTailRef.current.clear();
    replayRidSetRef.current.clear();

    stopReplayAudio();
    setReplayingId(null);

    clearAllDebouncers();
    respToMsg.current.clear();
    guardrailItemIdsRef.current = [];
    pendingGuardrailTextRef.current = "";
    isIdleRef.current = true;
    idleWaitersRef.current.splice(0).forEach((fn) => {
      try {
        fn();
      } catch {}
    });

    await closingTransport;
    if (stopEpoch !== connectionEpochRef.current) return;
    connectionTransitionRef.current = false;
    if (!preservePause) {
      pausedMessagesRef.current = [];
      pausedSpeechRef.current = null;
    }
    setStatus(preservePause ? "paused" : "disconnected");
    setUiState("idle");
    setMood("neutral");
  }

  const stopRef = useRef(stop);
  useEffect(() => {
    stopRef.current = stop;
  }, [stop]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && aliveRef.current) {
        stopRef.current?.();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  /* ---------------------------
     🎯 Goal helpers
  --------------------------- */
  function buildTutorialGoal() {
    const goalLang = uiLang;
    const scenario =
      goalLang === "ja"
        ? "こんにちはと言う"
        : goalLang === "fr"
          ? "Dis bonjour"
          : goalLang === "de"
            ? "Sag Hallo"
            : goalLang === "es"
              ? "Di hola"
              : goalLang === "pt"
                ? "Diga olá"
                : goalLang === "it"
                  ? "Di' ciao"
                  : goalLang === "hi"
                    ? "नमस्ते कहें"
                    : goalLang === "ar"
                      ? "قول أهلا"
                      : "Say hello";
    const successCriteria =
      goalLang === "ja"
        ? "学習者がこんにちはと言う。"
        : goalLang === "de"
          ? "Der Lernende sagt Hallo."
          : goalLang === "es"
            ? "El estudiante dice hola."
            : goalLang === "pt"
              ? 'O aluno diz "olá".'
              : goalLang === "it"
                ? "Lo studente dice ciao."
                : goalLang === "hi"
                  ? "सीखने वाला नमस्ते कहता है।"
                  : goalLang === "ar"
                    ? "المتعلم يقول أهلًا."
                    : goalLang === "fr"
                      ? "L'apprenant dit bonjour."
                      : "The learner says hello.";
    return {
      id: `goal_tutorial_${Date.now()}`,
      title_en: "Say hello",
      title_es: "Di hola",
      title_pt: "Diga olá",
      title_it: "Di' ciao",
      title_fr: "Dis bonjour",
      title_de: "Sag Hallo",
      title_ja: "こんにちはと言う",
      title_hi: "नमस्ते कहें",
      title_ar: "قول أهلا",
      rubric_en: "The learner says hello.",
      rubric_es: "El estudiante dice hola.",
      rubric_pt: 'O aluno diz "olá".',
      rubric_it: "Lo studente dice ciao.",
      rubric_fr: "L'apprenant dit bonjour.",
      rubric_de: "Der Lernende sagt Hallo.",
      rubric_ja: "学習者がこんにちはと言う。",
      rubric_hi: "सीखने वाला नमस्ते कहता है।",
      rubric_ar: "المتعلم يقول أهلًا.",
      lessonScenario: scenario,
      successCriteria,
      successCriteria_es: "El estudiante dice hola.",
      successCriteria_pt: 'O aluno diz "olá".',
      successCriteria_it: "Lo studente dice ciao.",
      successCriteria_fr: "L'apprenant dit bonjour.",
      successCriteria_de: "Der Lernende sagt Hallo.",
      successCriteria_ja: "学習者がこんにちはと言う。",
      successCriteria_hi: "सीखने वाला नमस्ते कहता है।",
      successCriteria_ar: "المتعلم يقول أهلًا.",
      roleplayPrompt:
        "Keep the conversation to simple greetings only (hello/hi/good morning/goodbye). Respond with one natural short greeting phrase or sentence in a neutral adult tone.",
      goalIndex: (currentGoal?.goalIndex || 0) + 1,
      attempts: 0,
      status: "active",
      createdAt: isoNow(),
      updatedAt: isoNow(),
    };
  }

  /**
   * Auto-generate a contextual prompt using AI based on lesson context
   * This creates meaningful goals when hardcoded ones don't make sense
   */
  async function generateGoalFromAI(lessonData, lessonContentData) {
    const topic =
      lessonContentData?.topic ||
      lessonData?.content?.vocabulary?.topic ||
      lessonData?.title?.en ||
      "conversation practice";
    const focusPoints =
      lessonContentData?.focusPoints ||
      lessonData?.content?.vocabulary?.focusPoints ||
      lessonData?.content?.grammar?.focusPoints ||
      [];
    const lessonTitle = lessonData?.title?.en || "";
    const lessonDesc = lessonData?.description?.en || "";
    const cefrLvl =
      lessonData?.cefrLevel ||
      lessonContentData?.cefrLevel ||
      (lessonData?.id ? extractCEFRLevel(lessonData.id) : "A1");
    const cefrHint = lessonContentData?.isGoal ? focusedLessonPrompt(lessonContentData) : getCEFRPromptHint(cefrLvl);
    const goalLangCode = uiLang;
    const goalLangName = getLanguagePromptName(goalLangCode) || "English";
    const curriculumPromptContext = [buildCurriculumPromptContext(lessonContentData?.curriculumContext, { mode: "realtime" }), focusedLessonPrompt(lessonContentData)].filter(Boolean).join("\n");

    // Check if this is an integrated practice lesson
    const isIntegratedPractice =
      lessonData?.id?.includes("integrated-practice") || false;

    // Gather vocabulary items if available
    const vocabItems =
      lessonData?.content?.vocabulary?.items?.slice(0, 5) || [];
    const vocabExamples = vocabItems
      .map((item) => item?.target || item?.word || item)
      .filter(Boolean)
      .join(", ");

    // Build context string for integrated practice
    let integratedContext = "";
    if (isIntegratedPractice && lessonContentData?.focusPoints?.length > 0) {
      integratedContext = `\nThis is an INTEGRATED PRACTICE lesson. The learner has studied: ${lessonContentData.focusPoints.join(
        ", ",
      )}. Create a goal that combines multiple skills from the unit.`;
    }

    const prompt = `You are creating a conversational practice goal for a language learner.

Lesson: ${lessonTitle}
Description: ${lessonDesc}
Topic: ${topic}
Focus areas: ${focusPoints.join(", ") || "general vocabulary and grammar"}${
      vocabExamples ? `\nSample vocabulary: ${vocabExamples}` : ""
    }
Level: ${cefrHint}
Goal language: ${goalLangName} (write every field in ${goalLangName}, avoid mixing languages)${integratedContext}
${curriculumPromptContext}

IMPORTANT: Create a SPECIFIC, ACTIONABLE goal - NOT a generic one.
BAD examples (too generic): "Practice places", "Have a conversation about food", "places conversation"
BAD examples (too verbose): "Analyze the socio-economic implications of modern consumer culture by discussing..."
GOOD examples: "Ask for directions to the library", "Order a coffee and pastry at a café", "Describe your favorite room in your house"
GOOD C2 examples: "Debate a controversial ethical dilemma", "Explain an idiom's cultural origin", "Describe a complex emotion precisely"

The goal must be:
1. A concrete task the learner can complete in 1-3 minutes of conversation
2. Written as a clear action (not "practice X" or "X conversation")
3. Something that demonstrates understanding of ${topic}
4. CONCISE: Maximum 10-15 words regardless of level. Higher levels use sophisticated vocabulary, NOT longer sentences.
5. For Pre-A1/A1, simple does not mean childish: use adult-realistic scenarios and neutral adult wording.

The goal must be written entirely in ${goalLangName}. Do NOT output English unless the goal language is English.

Return ONLY valid JSON in this exact format (no markdown, no explanation):
{"scenario":"[5-15 word specific task - be concise even for advanced levels]","prompt":"[1-2 sentence roleplay setup for AI tutor - what role to play, what situation to create]","successCriteria":"[specific observable behavior that shows success]"}`;

    try {
      const r = await appCheckFetch(RESPONSES_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: TRANSLATE_MODEL,
          text: { format: { type: "text" } },
          input: prompt,
        }),
      });
      const ct = r.headers.get("content-type") || "";
      const payload = ct.includes("application/json")
        ? await r.json()
        : await r.text();
      const text =
        (typeof payload?.output_text === "string" && payload.output_text) ||
        (Array.isArray(payload?.output) &&
          payload.output
            .map((it) =>
              (it?.content || []).map((seg) => seg?.text || "").join(""),
            )
            .join(" ")
            .trim()) ||
        (typeof payload === "string" ? payload : "");

      const parsed = safeParseJson(text);
      if (parsed?.scenario && parsed?.prompt) {
        return {
          scenario: parsed.scenario,
          prompt: parsed.prompt,
          successCriteria:
            parsed.successCriteria ||
            (goalLangCode === "pt"
              ? `Conclua a tarefa sobre ${topic}`
              : goalLangCode === "de"
                ? `Schließe die Aufgabe zu ${topic} ab`
                : goalLangCode === "hi"
                  ? `${topic} से जुड़ा कार्य पूरा करें`
                  : `Complete the ${topic} task`),
        };
      }
    } catch (err) {
      console.warn("AI goal generation failed:", err?.message || err);
    }

    // Fallback if AI fails - use topic-specific defaults
    const topicFallbacks = {
      greetings: {
        en: {
          scenario: "Say hello and ask how someone is",
          prompt:
            "Greet the learner and have them respond with a proper greeting exchange.",
          successCriteria:
            "User says hello and responds appropriately to 'how are you'",
        },
        pt: {
          scenario: "Diga olá e pergunte como a pessoa está",
          prompt:
            "Cumprimente o aluno e faça com que ele responda com uma troca de cumprimentos adequada.",
          successCriteria:
            'O aluno diz "olá" e responde adequadamente a "como vai?"',
        },
        de: {
          scenario: "Sag Hallo und frage, wie es jemandem geht",
          prompt:
            "Begrüße den Lernenden und lass ihn mit einem passenden kurzen Austausch antworten.",
          successCriteria:
            'Der Lernende sagt "Hallo" und antwortet passend auf "Wie geht es dir?"',
        },
        hi: {
          scenario: "नमस्ते कहें और किसी का हाल पूछें",
          prompt:
            "सीखने वाले का अभिवादन करें और उससे सही तरीके से अभिवादन का उत्तर दिलवाएं।",
          successCriteria:
            "सीखने वाला नमस्ते कहता है और हाल पूछने पर सही प्रतिक्रिया देता है",
        },
        ar: {
          scenario: "سلّم واسأل الشخص عامل إيه",
          prompt:
            "ابدأ بتحية بسيطة وخلي المتعلم يرد برد مناسب ويكمل سؤال قصير عن الحال.",
          successCriteria: "المتعلم يسلّم ويرد بشكل مناسب على سؤال عن الحال",
        },
      },
      numbers: {
        en: {
          scenario: "Give your phone number or age",
          prompt:
            "Ask the learner for their phone number, age, or another number in context.",
          successCriteria:
            "User correctly produces numbers in a meaningful context",
        },
        pt: {
          scenario: "Diga seu número de telefone ou sua idade",
          prompt:
            "Peça ao aluno o número de telefone, a idade ou outro número em contexto.",
          successCriteria:
            "O aluno produz números corretamente em um contexto com significado",
        },
        de: {
          scenario: "Nenne deine Telefonnummer oder dein Alter",
          prompt:
            "Frag den Lernenden nach Telefonnummer, Alter oder einer anderen Zahl im Kontext.",
          successCriteria:
            "Der Lernende nennt Zahlen korrekt in einem sinnvollen Kontext",
        },
        hi: {
          scenario: "अपना फोन नंबर या उम्र बताएं",
          prompt:
            "सीखने वाले से उसका फोन नंबर, उम्र या संदर्भ के भीतर कोई और संख्या पूछें।",
          successCriteria:
            "सीखने वाला अर्थपूर्ण संदर्भ में संख्याएं सही तरह से बोलता है",
        },
        ar: {
          scenario: "قل رقم تليفونك أو سنك",
          prompt:
            "اسأل المتعلم عن رقم تليفونه أو سنه أو أي رقم تاني في سياق واضح.",
          successCriteria: "المتعلم يقول الأرقام بشكل صحيح في سياق له معنى",
        },
      },
      food: {
        en: {
          scenario: "Order something to eat or drink",
          prompt:
            "You are a waiter/barista. Take the learner's order for food or drinks.",
          successCriteria:
            "User successfully orders at least one item using appropriate phrases",
        },
        pt: {
          scenario: "Peça algo para comer ou beber",
          prompt:
            "Você é um garçom/barista. Anote o pedido de comida ou bebida do aluno.",
          successCriteria:
            "O aluno faz pelo menos um pedido usando expressões adequadas",
        },
        de: {
          scenario: "Bestelle etwas zu essen oder zu trinken",
          prompt:
            "Du bist Kellner oder Barista. Nimm die Essens- oder Getränkebestellung des Lernenden auf.",
          successCriteria:
            "Der Lernende bestellt mindestens einen Artikel mit passenden Formulierungen",
        },
        hi: {
          scenario: "कुछ खाने या पीने का ऑर्डर दें",
          prompt:
            "आप वेटर या बरिस्ता हैं। सीखने वाले से खाना या पेय ऑर्डर करवाएं।",
          successCriteria:
            "सीखने वाला उचित वाक्यांशों का उपयोग करके कम से कम एक चीज़ ऑर्डर करता है",
        },
        ar: {
          scenario: "اطلب حاجة تاكلها أو تشربها",
          prompt:
            "أنت نادل أو باريستا. خلّي المتعلم يطلب أكل أو مشروب باستخدام عبارات مناسبة.",
          successCriteria: "المتعلم يطلب حاجة واحدة على الأقل بعبارات مناسبة",
        },
      },
      places: {
        en: {
          scenario: "Describe where you live or want to visit",
          prompt:
            "Ask the learner about a place - where they live, want to visit, or their favorite place.",
          successCriteria:
            "User describes a location with at least 2-3 details",
        },
        pt: {
          scenario: "Descreva onde você mora ou quer visitar",
          prompt:
            "Pergunte ao aluno sobre um lugar: onde mora, quer visitar ou seu lugar favorito.",
          successCriteria:
            "O aluno descreve um lugar com pelo menos 2 ou 3 detalhes",
        },
        de: {
          scenario: "Beschreibe, wo du wohnst oder wohin du reisen möchtest",
          prompt:
            "Frag den Lernenden nach einem Ort: wo er wohnt, wohin er reisen möchte oder welcher Ort ihm gefällt.",
          successCriteria:
            "Der Lernende beschreibt einen Ort mit mindestens 2-3 Details",
        },
        hi: {
          scenario: "बताएं कि आप कहाँ रहते हैं या कहाँ जाना चाहते हैं",
          prompt:
            "सीखने वाले से किसी जगह के बारे में पूछें: वह कहाँ रहता है, कहाँ जाना चाहता है, या उसकी पसंदीदा जगह कौन सी है।",
          successCriteria:
            "सीखने वाला कम से कम 2 या 3 विवरणों के साथ किसी स्थान का वर्णन करता है",
        },
        ar: {
          scenario: "اوصف فين ساكن أو فين نفسك تزور",
          prompt:
            "اسأل المتعلم عن مكان: فين ساكن، أو عايز يزوره، أو مكانه المفضل.",
          successCriteria: "المتعلم يوصف مكان بتفصيلتين أو تلاتة على الأقل",
        },
      },
      shopping: {
        en: {
          scenario: "Buy something at a store",
          prompt:
            "You are a shopkeeper. Help the learner buy an item, discussing price and options.",
          successCriteria:
            "User asks about an item and completes a simple transaction",
        },
        pt: {
          scenario: "Compre algo em uma loja",
          prompt:
            "Você é um vendedor. Ajude o aluno a comprar um item, falando sobre preço e opções.",
          successCriteria:
            "O aluno pergunta sobre um item e conclui uma transação simples",
        },
        de: {
          scenario: "Kaufe etwas in einem Geschäft",
          prompt:
            "Du bist Verkäufer. Hilf dem Lernenden, einen Artikel zu kaufen und über Preis und Optionen zu sprechen.",
          successCriteria:
            "Der Lernende fragt nach einem Artikel und schließt einen einfachen Kauf ab",
        },
        hi: {
          scenario: "दुकान से कुछ खरीदें",
          prompt:
            "आप दुकानदार हैं। कीमत और विकल्पों पर बात करते हुए सीखने वाले की किसी वस्तु को खरीदने में मदद करें।",
          successCriteria:
            "सीखने वाला किसी वस्तु के बारे में पूछता है और एक सरल खरीद पूरी करता है",
        },
        ar: {
          scenario: "اشتري حاجة من محل",
          prompt:
            "أنت البايع. ساعد المتعلم يشتري حاجة ويتكلم عن السعر والاختيارات.",
          successCriteria: "المتعلم يسأل عن غرض ويكمل عملية شراء بسيطة",
        },
      },
      travel: {
        en: {
          scenario: "Ask for or give directions",
          prompt:
            "Either give directions to a place or ask the learner how to get somewhere.",
          successCriteria:
            "User understands or produces directions with location vocabulary",
        },
        pt: {
          scenario: "Peça ou dê direções",
          prompt:
            "Dê direções para um lugar ou pergunte ao aluno como chegar a algum lugar.",
          successCriteria:
            "O aluno entende ou produz direções com vocabulário de localização",
        },
        de: {
          scenario: "Frage nach dem Weg oder gib eine Wegbeschreibung",
          prompt:
            "Gib entweder eine Wegbeschreibung oder frag den Lernenden, wie man irgendwo hinkommt.",
          successCriteria:
            "Der Lernende versteht oder gibt Wegbeschreibungen mit Ortswortschatz",
        },
        hi: {
          scenario: "रास्ता पूछें या बताएं",
          prompt:
            "किसी स्थान तक पहुँचने का रास्ता बताएं या सीखने वाले से पूछें कि वह किसी जगह तक कैसे पहुँचेगा।",
          successCriteria:
            "सीखने वाला स्थान-संबंधी शब्दावली के साथ दिशा समझता है या बताता है",
        },
        ar: {
          scenario: "اسأل عن الطريق أو اشرحه",
          prompt: "إما تشرح طريق لمكان، أو تسأل المتعلم يوصل لمكان إزاي.",
          successCriteria: "المتعلم يفهم أو يدي اتجاهات باستخدام كلمات المكان",
        },
      },
      family: {
        en: {
          scenario: "Describe your family members",
          prompt:
            "Ask the learner about their family - who is in it, ages, names, etc.",
          successCriteria:
            "User describes at least 2 family members with some details",
        },
        pt: {
          scenario: "Descreva seus familiares",
          prompt:
            "Pergunte ao aluno sobre a família: quem faz parte dela, idades, nomes etc.",
          successCriteria:
            "O aluno descreve pelo menos 2 familiares com alguns detalhes",
        },
        de: {
          scenario: "Beschreibe deine Familienmitglieder",
          prompt:
            "Frag den Lernenden nach seiner Familie: wer dazugehört, Alter, Namen usw.",
          successCriteria:
            "Der Lernende beschreibt mindestens 2 Familienmitglieder mit einigen Details",
        },
        hi: {
          scenario: "अपने परिवार के सदस्यों का वर्णन करें",
          prompt:
            "सीखने वाले से उसके परिवार के बारे में पूछें: उसमें कौन हैं, उम्र, नाम आदि।",
          successCriteria:
            "सीखने वाला कम से कम 2 परिवार सदस्यों का कुछ विवरण के साथ वर्णन करता है",
        },
        ar: {
          scenario: "اوصف أفراد عيلتك",
          prompt: "اسأل المتعلم عن عيلته: مين فيها، أعمارهم، أسماؤهم، وهكذا.",
          successCriteria:
            "المتعلم يوصف فردين على الأقل من عيلته مع شوية تفاصيل",
        },
      },
      time: {
        en: {
          scenario: "Discuss your daily schedule",
          prompt:
            "Ask the learner what they do at different times of day - morning routine, meals, etc.",
          successCriteria:
            "User describes activities connected to specific times",
        },
        pt: {
          scenario: "Fale sobre sua rotina diária",
          prompt:
            "Pergunte ao aluno o que faz em diferentes momentos do dia: rotina da manhã, refeições etc.",
          successCriteria:
            "O aluno descreve atividades ligadas a horários específicos",
        },
        de: {
          scenario: "Sprich über deinen Tagesablauf",
          prompt:
            "Frag den Lernenden, was er zu verschiedenen Tageszeiten macht: Morgenroutine, Mahlzeiten usw.",
          successCriteria:
            "Der Lernende beschreibt Aktivitäten in Verbindung mit bestimmten Zeiten",
        },
        hi: {
          scenario: "अपनी रोज़मर्रा की दिनचर्या बताएं",
          prompt:
            "सीखने वाले से पूछें कि वह दिन के अलग-अलग समय पर क्या करता है, जैसे सुबह की दिनचर्या, भोजन आदि।",
          successCriteria:
            "सीखने वाला खास समयों से जुड़ी गतिविधियों का वर्णन करता है",
        },
        ar: {
          scenario: "احكي عن روتينك اليومي",
          prompt:
            "اسأل المتعلم بيعمل إيه في أوقات مختلفة من اليوم، زي الصبح أو وقت الأكل.",
          successCriteria: "المتعلم يوصف أنشطة مرتبطة بأوقات معينة",
        },
      },
    };

    const topicLower = topic.toLowerCase();
    const matchedFallback = Object.entries(topicFallbacks).find(
      ([key]) => topicLower.includes(key) || key.includes(topicLower),
    );

    if (matchedFallback) {
      return matchedFallback[1][goalLangCode] || matchedFallback[1].en;
    }

    // Generic fallback with focus points if available
    const focusAction =
      focusPoints.length > 0
        ? `Use ${focusPoints[0]} in a real situation`
        : `Share something about ${topic}`;

    if (goalLangCode === "pt") {
      return {
        scenario:
          focusPoints.length > 0
            ? `Use ${focusPoints[0]} em uma situação real`
            : `Compartilhe algo sobre ${topic}`,
        prompt: `Crie um cenário realista em que o aluno precise usar vocabulário sobre ${topic}. ${
          focusPoints.length
            ? `Pratique especificamente: ${focusPoints.slice(0, 2).join(", ")}.`
            : "Faça perguntas de acompanhamento para incentivar respostas mais longas."
        }`,
        successCriteria: `O aluno produz várias palavras ou expressões relevantes sobre ${topic} em contexto`,
      };
    }

    if (goalLangCode === "de") {
      return {
        scenario:
          focusPoints.length > 0
            ? `Nutze ${focusPoints[0]} in einer echten Situation`
            : `Erzähle etwas über ${topic}`,
        prompt: `Erstelle ein realistisches Szenario, in dem der Lernende Wortschatz zu ${topic} verwenden muss. ${
          focusPoints.length
            ? `Übe besonders: ${focusPoints.slice(0, 2).join(", ")}.`
            : "Stelle Folgefragen, damit die Antwort länger wird."
        }`,
        successCriteria: `Der Lernende verwendet mehrere relevante Wörter oder Ausdrücke zu ${topic} im Kontext`,
      };
    }

    if (goalLangCode === "hi") {
      return {
        scenario:
          focusPoints.length > 0
            ? `${focusPoints[0]} का किसी वास्तविक स्थिति में उपयोग करें`
            : `${topic} के बारे में कुछ साझा करें`,
        prompt: `${topic} से जुड़ी शब्दावली का उपयोग करने के लिए सीखने वाले के लिए एक वास्तविक स्थिति बनाएं। ${
          focusPoints.length
            ? `विशेष रूप से इसका अभ्यास कराएं: ${focusPoints.slice(0, 2).join(", ")}.`
            : "और बोलने के लिए आगे के प्रश्न पूछें।"
        }`,
        successCriteria: `सीखने वाला ${topic} से जुड़े कई शब्द या वाक्यांश संदर्भ में बोलता है`,
      };
    }

    if (goalLangCode === "ar") {
      return {
        scenario:
          focusPoints.length > 0
            ? `استخدم ${focusPoints[0]} في موقف حقيقي`
            : `شارك حاجة عن ${topic}`,
        prompt: `اعمل موقف واقعي يخلّي المتعلم يستخدم مفردات عن ${topic}. ${
          focusPoints.length
            ? `ركز خصوصًا على: ${focusPoints.slice(0, 2).join(", ")}.`
            : "اسأله أسئلة متابعة تشجّعه يتكلم أكتر."
        }`,
        successCriteria: `المتعلم يقول كلمات أو عبارات مناسبة عن ${topic} في سياق واضح`,
      };
    }

    return {
      scenario: focusAction,
      prompt: `Create a realistic scenario where the learner must use ${topic} vocabulary. ${
        focusPoints.length
          ? `Specifically practice: ${focusPoints.slice(0, 2).join(", ")}.`
          : "Ask follow-up questions to encourage them to say more."
      }`,
      successCriteria: `User produces multiple relevant ${topic} words or phrases in context`,
    };
  }

  // Generate a new goal variation with streaming
  async function generateGoalVariation() {
    // Prevent multiple simultaneous calls
    if (goalStreamingRef.current || isGeneratingGoal) return;
    if (lessonContent?.topic === "tutorial") {
      const tutorialGoal = { ...buildTutorialGoal(), questionLevel: cefrLevelRef.current,
        worth: questionWorthForUser(useUserStore.getState().user, targetLangRef.current, cefrLevelRef.current) };
      setCurrentGoal(tutorialGoal);
      goalRef.current = tutorialGoal;
      setGoalCompleted(false);
      goalXpAwardedRef.current = false;
      return;
    }

    setIsGeneratingGoal(true);
    setStreamingGoalText("");
    setGoalFeedback("");
    goalStreamingRef.current = true;

    const cefrLvl = cefrLevelRef.current;
    const lessonTitle = lesson?.title?.en || "";
    const worth = questionWorthForUser(useUserStore.getState().user, targetLangRef.current, cefrLvl);
    const { prompt } = buildLessonPreparationRecipe({ lesson, lessonContent,
      targetLang: targetLangRef.current, supportLang: uiLang, user: useUserStore.getState().user },
      { cefrLevel: cefrLvl, curriculumCefrLevel, previousScenario: currentGoal?.lessonScenario || currentGoal?.scenario });

    try {
      const result = await preparedQuestion.stream(() => simplemodel.generateContentStream(prompt));
      let fullText = "";

      for await (const chunk of result.stream) {
        if (!goalStreamingRef.current) break;
        const chunkText = typeof chunk.text === "function" ? chunk.text() : "";
        if (!chunkText) continue;
        fullText += chunkText;
        setStreamingGoalText(fullText);
      }

      const goalText = fullText.trim();
      if (goalText) {
        const assessedWorth = await preparedQuestion.assess({
          user: useUserStore.getState().user, targetLang: targetLangRef.current,
          questionLevel: cefrLvl, question: { goal: goalText,
            lesson: lessonTitle, task: "Complete a live conversation goal" },
          mode: "realtime",
        });
        const goalLang = goalUiLangCode();
        const localizedTitleKey = `title_${goalLang}`;
        const localizedRubricKey = `rubric_${goalLang}`;
        const newGoal = {
          id: `goal_${Date.now()}`,
          title_en: goalLang === "en" ? goalText : "",
          title_es: goalLang === "es" ? goalText : "",
          title_pt: goalLang === "pt" ? goalText : "",
          title_it: goalLang === "it" ? goalText : "",
          title_fr: goalLang === "fr" ? goalText : "",
          title_ja: goalLang === "ja" ? goalText : "",
          title_hi: goalLang === "hi" ? goalText : "",
          title_ar: goalLang === "ar" ? goalText : "",
          rubric_en: "",
          rubric_es: "",
          rubric_pt: "",
          rubric_it: "",
          rubric_fr: "",
          rubric_ja: "",
          rubric_hi: "",
          rubric_ar: "",
          [localizedTitleKey]: goalText,
          [localizedRubricKey]: goalText,
          lessonScenario: goalText,
          successCriteria: goalText,
          roleplayPrompt: `Help the learner to: ${goalText}. Create a realistic scenario and guide them.`,
          goalIndex: (currentGoal?.goalIndex || 0) + 1,
          questionLevel: cefrLvl,
          worth: assessedWorth,
          attempts: 0,
          status: "active",
          createdAt: isoNow(),
          updatedAt: isoNow(),
        };
        setCurrentGoal(newGoal);
        goalRef.current = newGoal;
        setGoalCompleted(false);
        goalXpAwardedRef.current = false;
      }
    } catch (e) {
      console.error("Goal variation generation error:", e);
    } finally {
      goalStreamingRef.current = false;
      setStreamingGoalText("");
      setIsGeneratingGoal(false);
    }
  }

  function goalTitlesSeed() {
    return {
      en:
        translations.en.onboarding_challenge_default ||
        "Make a polite request.",
      es:
        translations.es.onboarding_challenge_default ||
        "Haz una petición cortés.",
      it:
        translations.it.onboarding_challenge_default ||
        "Fai una richiesta cortese.",
      fr:
        translations.fr.onboarding_challenge_default ||
        "Fais une demande polie.",
    };
  }
  async function ensureCurrentGoalSeed(npub, userData) {
    if (lessonContent?.topic === "tutorial") {
      const tutorialGoal = { ...buildTutorialGoal(), questionLevel: cefrLevelRef.current,
        worth: questionWorthForUser(useUserStore.getState().user, targetLangRef.current, cefrLevelRef.current) };
      return tutorialGoal;
    }
    generateGoalVariation();
    return null;
  }

  function goalUiLangCode() {
    return uiLang;
  }
  function goalTitleForUI(goal) {
    if (!goal) return "";
    const gLang = goalUiLangCode();
    const localized = goal[`title_${gLang}`] || goal[`scenario_${gLang}`] || "";
    if (localized) return localized;
    if (gLang !== "en") return "";
    return goal.title_en || goal.title_es || goal.scenario || "";
  }
  function goalRubricForUI(goal) {
    if (!goal) return "";
    const gLang = goalUiLangCode();
    const localized =
      goal[`rubric_${gLang}`] || goal[`successCriteria_${gLang}`] || "";
    if (localized) return localized;
    if (gLang !== "en") return "";
    return goal.successCriteria || goal.rubric_en || goal.rubric_es || "";
  }
  function goalTitleForTarget(goal) {
    if (!goal) return "";
    const t = targetLangRef.current;
    const suffix = t ? `_${t}` : "";

    const localizedTitle =
      goal?.[`title${suffix}`] || goal?.[`scenario${suffix}`] || "";

    if (localizedTitle) return localizedTitle;

    if (t === "es")
      return (
        goal.title_es || goal.scenario_es || goal.title_en || goal.scenario
      );
    if (t === "en")
      return (
        goal.title_en || goal.scenario || goal.title_es || goal.scenario_es
      );

    return (
      goal.title_en || goal.scenario || goal.title_es || goal.scenario_es || ""
    );
  }
  function goalRubricForTarget(goal) {
    if (!goal) return "";
    const t = targetLangRef.current;
    const suffix = t ? `_${t}` : "";

    const localizedRubric =
      goal?.[`rubric${suffix}`] ||
      goal?.[`successCriteria${suffix}`] ||
      goal?.successCriteria ||
      "";

    if (localizedRubric) return localizedRubric;

    if (t === "es") {
      return (
        goal.rubric_es ||
        goal.successCriteria_es ||
        goal.rubric_en ||
        goal.successCriteria ||
        ""
      );
    }

    if (t === "en") {
      return (
        goal.rubric_en ||
        goal.successCriteria ||
        goal.rubric_es ||
        goal.successCriteria_es ||
        ""
      );
    }

    return (
      goal.rubric_en ||
      goal.successCriteria ||
      goal.rubric_es ||
      goal.successCriteria_es ||
      ""
    );
  }

  async function translateGoalText(text, target = "es") {
    const trimmed = String(text || "").trim();
    if (!trimmed) return "";
    const prompt = `${buildSimpleTranslationPrompt(target)}\n${trimmed}`;

    try {
      const r = await appCheckFetch(RESPONSES_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          model: TRANSLATE_MODEL,
          text: { format: { type: "text" } },
          input: prompt,
        }),
      });

      const ct = r.headers.get("content-type") || "";
      const payload = ct.includes("application/json")
        ? await r.json()
        : await r.text();

      if (!r.ok) {
        const msg =
          payload?.error?.message ||
          (typeof payload === "string" ? payload : JSON.stringify(payload));
        throw new Error(msg || `Translate HTTP ${r.status}`);
      }

      const merged =
        (typeof payload?.output_text === "string" && payload.output_text) ||
        (Array.isArray(payload?.output) &&
          payload.output
            .map((it) =>
              (it?.content || []).map((seg) => seg?.text || "").join(""),
            )
            .join(" ")
            .trim()) ||
        (Array.isArray(payload?.content) && payload.content[0]?.text) ||
        (Array.isArray(payload?.choices) &&
          (payload.choices[0]?.message?.content || "")) ||
        "";

      const parsed = safeParseJson(merged);
      return (parsed?.translation || merged || trimmed).trim();
    } catch (err) {
      console.warn("Goal translation failed", err?.message || err);
      return target === "en" ? trimmed : "";
    }
  }

  async function persistCurrentGoal(next) {
    const npub = currentNpub;
    if (!npub) return;
    await setDoc(
      doc(database, "users", npub),
      { currentGoal: { ...next, updatedAt: isoNow() } },
      { merge: true },
    );
  }
  async function recordGoalCompletion(prevGoal, confidence = 0) {
    const npub = currentNpub;
    if (!npub || !prevGoal) return;
    const payload = {
      ...prevGoal,
      status: "completed",
      completedAt: isoNow(),
      confidence,
    };
    await addDoc(collection(database, "users", npub, "goals"), payload);
  }

  function skipGoal() {
    playSound(nextButtonSound);
    stop();
    // If in lesson mode, call onSkip to switch to next random module type
    if (onSkip && typeof onSkip === "function") {
      console.log("[RealTimeTest] Skipping to next lesson module");
      onSkip();
      return;
    }

    // Not in lesson mode - show a message
    toast({
      title: uiText("ra_free_practice_title", "Free practice mode"),
      description: uiText(
        "ra_free_practice_desc",
        "In free mode, use the Start button to practice conversation.",
      ),
      status: "info",
      duration: 2000,
    });
  }

  function handleNextGoal() {
    if (goalBusyRef.current) return;

    playSound(nextButtonSound);
    stop();

    // In lesson mode, move to the next module (same behavior as Skip)
    if (onSkip && typeof onSkip === "function") {
      setGoalCompleted(false);
      onSkip();
      return;
    }

    // Not in lesson mode - show the same info as Skip
    skipGoal();
  }

  // XP helpers - normalized to 4-7 XP range
  function computeXpDelta({ met, conf, attempts, pron }) {
    // Simplified XP: award 6 XP for meeting goal, less for partial attempts
    if (met) {
      // Small bonus for pronunciation practice
      const pronBonus = pron ? 1 : 0;
      // Penalty for multiple attempts
      const effortPenalty = Math.max(0, attempts - 1) * 0.5;
      return Math.max(4, Math.min(7, 6 + pronBonus - effortPenalty));
    }
    // Didn't meet goal - award based on confidence
    return Math.max(0, Math.min(4, Math.round(conf * 4)));
  }
  // async function awardXp(delta) {
  //   const amt = Math.round(delta || 0);
  //   if (!amt) return;
  //   setXp((v) => v + amt);
  //   try {
  //     const npub = strongNpub(user);
  //     if (npub) {
  //       await setDoc(
  //         doc(database, "users", npub),
  //         { xp: increment(amt), updatedAt: isoNow() },
  //         { merge: true }
  //       );
  //     }
  //   } catch {}
  // }

  // Resolves once the partner's reply has finished playing (or right away
  // when it's quiet), capped so a stuck stream can't hold the call open.
  function waitForPartnerToFinishSpeaking(maxMs = 8000) {
    const startedAt = Date.now();
    return new Promise((resolve) => {
      const check = () => {
        const speaking = assistantInputLockedRef.current || !isIdleRef.current;
        if (!speaking || !aliveRef.current || Date.now() - startedAt >= maxMs) {
          resolve();
          return;
        }
        setTimeout(check, 120);
      };
      check();
    });
  }

  async function evaluateAndMaybeAdvanceGoal(userUtterance) {
    const goal = goalRef.current;
    // Already met (the call is closing after the partner's last line).
    if (!goal || goalBusyRef.current || goalXpAwardedRef.current) return;

    const nextAttempts = (goal.attempts || 0) + 1;
    const patched = { ...goal, attempts: nextAttempts, updatedAt: isoNow() };
    setCurrentGoal(patched);
    goalRef.current = patched;
    await persistCurrentGoal(patched);

    const rubricTL = goalRubricForTarget(goal);
    const titleTL = goalTitleForTarget(goal);
    const gLang = goalUiLangCode();
    const uiLangName = getLanguagePromptName(gLang) || "English";

    const judgePrompt =
      targetLangRef.current === "es"
        ? `Evalúa si el siguiente enunciado cumple esta meta en español: "${titleTL}". Criterio: ${rubricTL}.
Devuelve SOLO JSON:
{"met":true|false,"confidence":0..1,"feedback_tl":"mensaje breve y amable en el idioma meta (≤12 palabras)","feedback_ui":"mensaje breve y amable en ${
            uiLangName
          } (≤12 palabras)"}`
        : `Evaluate whether the following utterance meets this goal in ${
            targetLangRef.current === "en" ? "English" : "the target language"
          }: "${titleTL || goal.title_en}". Criterion: ${rubricTL}.
Return ONLY JSON:
{"met":true|false,"confidence":0..1,"feedback_tl":"short, kind message in the target language (≤12 words)","feedback_ui":"short, kind message in ${uiLangName} (≤12 words)"}`;

    const body = {
      model: TRANSLATE_MODEL,
      text: { format: { type: "text" } },
      input: `${judgePrompt}\n\nUtterance:\n${userUtterance}`,
    };

    try {
      const r = await appCheckFetch(RESPONSES_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(body),
      });
      const ct = r.headers.get("content-type") || "";
      const payload = ct.includes("application/json")
        ? await r.json()
        : await r.text();

      const mergedText =
        (typeof payload?.output_text === "string" && payload.output_text) ||
        (Array.isArray(payload?.output) &&
          payload.output
            .map((it) =>
              (it?.content || []).map((seg) => seg?.text || "").join(""),
            )
            .join(" ")
            .trim()) ||
        (Array.isArray(payload?.content) && payload.content[0]?.text) ||
        (Array.isArray(payload?.choices) &&
          (payload.choices[0]?.message?.content || "")) ||
        "";
      const parsed = safeParseJson(mergedText) || {};
      const met = !!parsed.met;
      const conf = Math.max(0, Math.min(1, Number(parsed.confidence) || 0));
      const fbTL = (parsed.feedback_tl || "").trim();
      const fbUI = (parsed.feedback_ui || "").trim();
      if (fbUI || fbTL) setGoalFeedback(fbUI || fbTL);

      let xpAwardedNow = 0;
      if (met && !goalXpAwardedRef.current) {
        setOrbFeedback((previous) => ({ id: (previous?.id || 0) + 1, result: "correct" }));
        const xpGain = computeXpDelta({
          met: true,
          conf,
          attempts: nextAttempts,
          pron: !!practicePronunciationRef.current,
        });
        await awardXp(currentNpub, xpGain, targetLangRef.current, {
          skillTreeLessonId: lesson?.id,
          gradedOutcome: { questionLevel: goal.questionLevel || cefrLevelRef.current,
            worth: goal.worth,
            mode: "realtime", concept: titleTL || goal.title_en || "",
            support: nextAttempts > 1 ? "prompted" : "independent" },
        });
        goalXpAwardedRef.current = true;
        xpAwardedNow = currentNpub ? Math.round(xpGain) : 0;
      }

      if (met) {
        playSound(deliciousSound);
        setGoalXp(xpAwardedNow);
        // The ✓ shows at once; the call closes only after the partner's
        // current line ends — never cut mid-sentence. Mark goal as completed,
        // wait for user to click "Next Goal".
        setGoalCompleted(true);
        setLocalMicEnabled(false);
        await recordGoalCompletion(goal, conf);
        await waitForPartnerToFinishSpeaking();
        stop();
      } else {
        setOrbFeedback((previous) => ({ id: (previous?.id || 0) + 1, result: "wrong" }));
        // Companion brain: the learner's turn did NOT meet the goal — that's the
        // "incorrect" signal for this mode. Bank it, deduped by the goal (concept)
        // so multiple tries on the same goal collapse into one note.
        captureCompanionMemory({
          targetLang: targetLangRef.current,
          supportLang: supportLangRef.current || "en",
          sourceMode: "conversation",
          concept: titleTL || goal.title_en || "",
          userAnswer: userUtterance,
          expectedAnswer: rubricTL || "",
          cefrLevel: goal.questionLevel || cefrLevelRef.current,
          questionWorth: goal.worth,
          sourceContext: "realtime-goal",
        });
      }
    } catch (e) {
      console.warn("Goal eval failed:", e?.message || e);
    }
  }

  /* ---------------------------
     Language instructions
  --------------------------- */
  function buildLanguageInstructionsBase(prefs) {
    const focus = String(
      (prefs?.helpRequest ?? helpRequestRef.current ?? "").slice(0, 240),
    );
    const tLang = prefs?.targetLang ?? targetLangRef.current;
    const currentCefrLevel = cefrLevelRef.current;
    const pronOn = !!(
      prefs?.practicePronunciation ?? practicePronunciationRef.current
    );
    const goal = goalRef.current;
    const activeGoal = goalTitleForTarget(goal);
    const roleplayPrompt = goal?.roleplayPrompt || "";
    const successCriteria = goal?.successCriteria || "";
    const isTutorial = lessonContent?.topic === "tutorial";

    let strict;
    if (tLang === "nah") {
      strict =
        "Respond ONLY in Eastern Huasteca Nahuatl (Náhuatl Huasteco Oriental). Do not use Spanish or English.";
    } else if (tLang === "es") {
      strict = "Responde ÚNICAMENTE en español. No uses inglés ni náhuatl.";
    } else if (tLang === "pt") {
      strict =
        "Responda APENAS em português brasileiro. Não use espanhol ou inglês.";
    } else if (tLang === "fr") {
      strict =
        "Réponds UNIQUEMENT en français. N'utilise ni l'anglais ni l'espagnol.";
    } else if (tLang === "it") {
      strict = "Rispondi SOLO in italiano. Non usare inglese o spagnolo.";
    } else if (tLang === "zh") {
      strict =
        "请只用普通话中文回答。不要使用英语或西班牙语。Respond ONLY in Mandarin Chinese.";
    } else if (tLang === "nl") {
      strict =
        "Antwoord ALLEEN in het Nederlands. Gebruik geen Engels of Spaans.";
    } else if (tLang === "ja") {
      strict =
        "日本語のみで応答してください。英語やスペイン語は使用しないでください。Respond ONLY in Japanese.";
    } else if (tLang === "ru") {
      strict =
        "Отвечайте ТОЛЬКО на русском языке. Не используйте английский или испанский. Respond ONLY in Russian.";
    } else if (tLang === "de") {
      strict =
        "Antworten Sie NUR auf Deutsch. Verwenden Sie kein Englisch oder Spanisch. Respond ONLY in German.";
    } else if (tLang === "el") {
      strict =
        "Απαντήστε ΜΟΝΟ στα ελληνικά. Μην χρησιμοποιείτε αγγλικά ή ισπανικά. Respond ONLY in Greek.";
    } else if (tLang === "pl") {
      strict =
        "Odpowiadaj TYLKO po polsku. Nie używaj angielskiego ani hiszpańskiego. Respond ONLY in Polish.";
    } else if (tLang === "ga") {
      strict =
        "Freagair i nGaeilge AMHÁIN. Ná húsáid Béarla ná Spáinnis. Respond ONLY in Irish.";
    } else if (tLang === "yua") {
      strict =
        "T'aanen tu'ux maaya t'aan. Ma' a ts'íibaj inglés wa español. Respond ONLY in Yucatec Maya.";
    } else {
      strict =
        "Respond ONLY in English. Do not use Spanish or Eastern Huasteca Nahuatl.";
    }

    const levelHint = lessonContentRef.current?.isGoal ? focusedLessonPrompt(lessonContentRef.current) : [getCEFRPromptHint(currentCefrLevel), focusedLessonPrompt(lessonContentRef.current)].filter(Boolean).join("\n");
    const adultBeginnerTone = getAdultBeginnerToneRule(
      currentCefrLevel,
      "conversation",
    );

    const focusLine = focus ? `Focus area: ${focus}.` : "";
    const pronLine = pronOn
      ? "Pronunciation mode: after answering, give a micro pronunciation cue (≤6 words), then repeat the corrected sentence once, slowly, and invite the user to repeat."
      : "";
    const tutorialLine = isTutorial
      ? "Tutorial mode: ONLY use simple greetings (hello/hi/good morning/goodbye). Keep replies to one natural short greeting phrase or sentence. Do not introduce other topics. Keep the tone neutral, adult, and conversational."
      : "";

    // Build comprehensive goal guidance for the AI tutor
    let goalGuidance = "";
    if (activeGoal || roleplayPrompt) {
      goalGuidance = `CONVERSATION GOAL: Help the learner accomplish "${activeGoal}".`;
      if (roleplayPrompt) {
        goalGuidance += ` YOUR ROLE: ${roleplayPrompt}`;
      }
      if (successCriteria) {
        goalGuidance += ` Guide them toward: ${successCriteria}.`;
      }
      goalGuidance +=
        " Gently steer the conversation to give them opportunities to demonstrate this skill.";
    }

    return [
      "Act as a language practice partner.",
      strict,
      "Keep replies very brief (≤25 words) and natural.",
      "IMPORTANT: Do NOT start the conversation. Wait for the user to speak first. Never greet or initiate - only respond to what the user says.",
      levelHint,
      `Live performance memory: ${JSON.stringify(generationPerformanceContextFor(useUserStore.getState().user, tLang, { curriculumCefrLevel }))}. Adapt the challenge of the next exchange to this evidence while keeping the current objective.`,
      adultBeginnerTone,
      focusLine,
      pronLine,
      tutorialLine,
      goalGuidance,
    ]
      .filter(Boolean)
      .join(" ");
  }

  function buildLanguageInstructions(prefs) {
    return [
      buildLanguageInstructionsBase(prefs),
      buildRealtimeResumeContext(pausedMessagesRef.current),
    ].filter(Boolean).join("\n\n");
  }
  function buildLanguageInstructionsFromRefs() {
    return buildLanguageInstructions(undefined);
  }

  function scheduleSessionUpdate() {
    clearTimeout(sessionUpdateTimer.current);
    sessionUpdateTimer.current = setTimeout(
      () => sendSessionUpdate(),
      DEBOUNCE_MS,
    );
  }
  function scheduleProfileSave() {
    clearTimeout(profileSaveTimer.current);
    profileSaveTimer.current = setTimeout(() => {
      if (!hydrated) return;
      saveProfile({}).catch(() => {});
    }, 500);
  }
  function clearAllDebouncers() {
    clearTimeout(sessionUpdateTimer.current);
    clearTimeout(profileSaveTimer.current);
  }

  function applyLanguagePolicyNow() {
    if (!dcRef.current || dcRef.current.readyState !== "open") return;
    safeCancelActiveResponse();

    const uniqIds = Array.from(new Set(guardrailItemIdsRef.current));
    for (const id of uniqIds) {
      try {
        dcRef.current.send(
          JSON.stringify({ type: "conversation.item.delete", item_id: id }),
        );
      } catch {}
    }
    guardrailItemIdsRef.current = [];

    const voiceName = getPreferredTTSVoice(voiceRef.current);
    const instructions = buildLanguageInstructionsFromRefs();

    try {
      dcRef.current.send(
        JSON.stringify({
          type: "session.update",
          session: buildRealtimeAudioSession({
            instructions,
            voice: voiceName,
            turnDetection: buildTurnDetectionConfig(),
            transcription: true,
          }),
        }),
      );
    } catch {}

    try {
      pendingGuardrailTextRef.current = instructions;
      dcRef.current.send(
        JSON.stringify({
          type: "conversation.item.create",
          item: {
            type: "message",
            role: "system",
            content: [{ type: "input_text", text: instructions }],
          },
        }),
      );
    } catch {}
  }

  async function applyVoiceNow({ speakProbe = false } = {}) {
    if (!dcRef.current || dcRef.current.readyState !== "open") return;
    safeCancelActiveResponse();
    await waitUntilIdle();
    const voiceName = getPreferredTTSVoice(voiceRef.current);
    try {
      dcRef.current.send(
        JSON.stringify({
          type: "session.update",
          session: buildRealtimeAudioSession({
            voice: voiceName,
            turnDetection: buildTurnDetectionConfig(),
            transcription: true,
          }),
        }),
      );
    } catch {}
    await new Promise((r) => setTimeout(r, 40));
    if (speakProbe) {
      const probeText =
        targetLangRef.current === "es"
          ? "Voz actualizada."
          : targetLangRef.current === "pt"
            ? "Voz atualizada."
            : targetLangRef.current === "fr"
              ? "Voix mise à jour."
              : targetLangRef.current === "it"
                ? "Voce aggiornata."
                : targetLangRef.current === "nl"
                  ? "Stem bijgewerkt."
                  : targetLangRef.current === "zh"
                    ? "语音已更新。"
                    : targetLangRef.current === "ja"
                      ? "音声を更新しました。"
                      : targetLangRef.current === "ru"
                        ? "Голос обновлён."
                        : targetLangRef.current === "de"
                          ? "Stimme aktualisiert."
                          : targetLangRef.current === "el"
                            ? "Η φωνή ενημερώθηκε."
                            : targetLangRef.current === "pl"
                              ? "Głos zaktualizowany."
                              : targetLangRef.current === "ga"
                                ? "Guth nuashonraithe."
                                : targetLangRef.current === "yua"
                                  ? "T'aan ts'áaj."
                                  : "Voice updated.";
      try {
        dcRef.current.send(
          JSON.stringify({
            type: "response.create",
            response: {
              output_modalities: ["audio"],
              conversation: "none",
              instructions: `Say exactly: "${probeText}"`,
              metadata: { kind: "voice_probe" },
            },
          }),
        );
      } catch {}
    }
  }

  function sendSessionUpdate() {
    if (!dcRef.current || dcRef.current.readyState !== "open") return;
    const voiceName = getPreferredTTSVoice(voiceRef.current);
    const instructions = buildLanguageInstructionsFromRefs();
    try {
      dcRef.current.send(
        JSON.stringify({
          type: "session.update",
          session: buildRealtimeAudioSession({
            instructions,
            voice: voiceName,
            turnDetection: buildTurnDetectionConfig(),
            transcription: true,
          }),
        }),
      );
    } catch {}
  }

  /* ---------------------------
     Replay + recording helpers
  --------------------------- */
  function chooseMime() {
    const cand = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/ogg;codecs=opus",
      "audio/ogg",
      "audio/mp4",
    ];
    for (const mt of cand)
      if (window.MediaRecorder?.isTypeSupported(mt)) return mt;
    return undefined;
  }
  function getRMS() {
    const analyser = analyserRef.current;
    const buf = floatBufRef.current;
    if (!analyser || !buf) return 0;
    if (analyser.getFloatTimeDomainData) {
      analyser.getFloatTimeDomainData(buf);
    } else {
      const tmp = new Uint8Array(analyser.fftSize);
      analyser.getByteTimeDomainData(tmp);
      for (let i = 0; i < tmp.length; i++) buf[i] = (tmp[i] - 128) / 128;
    }
    let sum = 0;
    for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
    return Math.sqrt(sum / buf.length);
  }
  function startRecordingForRid(rid, mid) {
    try {
      const stream = captureOutRef.current || audioRef.current?.srcObject;
      const mimeType = chooseMime();
      if (!stream || !mimeType) return;
      const rec = new MediaRecorder(stream, { mimeType });
      const chunks = [];
      rec.ondataavailable = (ev) => {
        if (ev?.data?.size) chunks.push(ev.data);
      };
      rec.onstop = async () => {
        try {
          if (!chunks.length) return;
          const blob = new Blob(chunks, { type: mimeType });
          await idbPutClip(mid, blob, {
            voice: getPreferredTTSVoice(voiceRef.current),
            mimeType,
          });
          audioCacheIndexRef.current.add(mid);
          updateMessage(mid, (m) => ({ ...m, hasAudio: true }));
        } catch (e) {
          console.warn("IDB save failed:", e?.message || e);
        } finally {
          recChunksRef.current.delete(rid);
          recMapRef.current.delete(rid);
        }
      };
      rec.start(250);
      recMapRef.current.set(rid, rec);
      recChunksRef.current.set(rid, chunks);
    } catch (e) {
      console.warn("Recorder start failed:", e?.message || e);
    }
  }
  function stopRecorderAfterTail(
    rid,
    opts = { quietMs: 900, maxMs: 20000, armThresh: 0.006, minActiveMs: 900 },
  ) {
    if (recTailRef.current.has(rid)) return;
    const { quietMs, maxMs, armThresh, minActiveMs } = opts;
    const startedAt = Date.now();
    let armed = false;
    let firstVoiceAt = 0;
    let lastLoudAt = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const rms = getRMS();
      if (rms >= armThresh) {
        if (!armed) {
          armed = true;
          firstVoiceAt = now;
        }
        lastLoudAt = now;
      }
      const longEnoughSinceVoice = armed && now - firstVoiceAt >= minActiveMs;
      const quietLongEnough = armed && now - lastLoudAt >= quietMs;
      const timedOut = now - startedAt >= maxMs;
      if ((longEnoughSinceVoice && quietLongEnough) || timedOut) {
        clearInterval(id);
        recTailRef.current.delete(rid);
        const rec = recMapRef.current.get(rid);
        if (rec?.state === "recording") rec.stop();
      }
    }, 100);
    recTailRef.current.set(rid, id);
  }

  /* ---------------------------
     Event handling
  --------------------------- */
  const messagesRef = useRef([]);
  const [messages, setMessages] = useState([]);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  function extractTextFromItem(item) {
    const parts = Array.isArray(item?.content) ? item.content : [];
    return parts
      .map((p) => (typeof p?.text === "string" ? p.text : ""))
      .filter(Boolean)
      .join(" ")
      .trim();
  }

  function extractResponseOutputText(response) {
    const output = Array.isArray(response?.output) ? response.output : [];
    return output
      .flatMap((item) => (Array.isArray(item?.content) ? item.content : []))
      .map((part) =>
        typeof part?.transcript === "string"
          ? part.transcript
          : typeof part?.text === "string"
            ? part.text
            : "",
      )
      .filter(Boolean)
      .join(" ")
      .trim();
  }

  function requestHandsFreeChatReply() {
    if (dcRef.current?.readyState !== "open") return;
    try {
      dcRef.current.send(JSON.stringify({ type: "response.create" }));
    } catch { /* connection is closing */ }
  }

  async function handleRealtimeEvent(evt) {
    const eventEpoch = connectionEpochRef.current;
    if (isPausedRef.current) return;
    if (!aliveRef.current) return;
    let data;
    try {
      data = JSON.parse(evt.data);
    } catch {
      return;
    }
    const t = data?.type;
    const rid = data?.response_id || data?.response?.id || data?.id || null;

    if (t === "conversation.item.created" && data?.item) {
      if (data.item?.role === "system") {
        const text = extractTextFromItem(data.item);
        if (
          text &&
          pendingGuardrailTextRef.current &&
          text === pendingGuardrailTextRef.current
        ) {
          guardrailItemIdsRef.current.push(data.item.id);
          pendingGuardrailTextRef.current = "";
        }
      }
      return;
    }

    if (
      t === "input_audio_buffer.speech_started" ||
      t === "input_audio_buffer.local_speech_started" ||
      t === "input_audio_buffer.local_speech_active"
    ) {
      clearAutoStopTimer();
      if (
        t === "input_audio_buffer.speech_started" &&
        isHandsFreeBargeInActive() &&
        assistantInputLockedRef.current
      ) {
        assistantInputLockedRef.current = false;
        setUiState("listening");
        setMood("neutral");
      }
      return;
    }

    // Mute mic as early as possible — before response.created fires
    if (
      t === "input_audio_buffer.speech_stopped" ||
      t === "input_audio_buffer.committed"
    ) {
      clearAutoStopTimer();
      disableVAD();
      return;
    }

    if (t === "response.output_audio.done" || t === "output_audio.done") {
      return;
    }

    if (t === "output_audio_buffer.stopped") {
      enableVAD();
      setAssistantInputLocked(false);
      if (!isPausedRef.current) {
        setUiState(aliveRef.current ? "listening" : "idle");
        setMood("neutral");
        if (aliveRef.current) scheduleAutoStop();
      }
      return;
    }

    if (t === "response.created") {
      isIdleRef.current = false;
      clearAutoStopTimer();
      disableVAD();
      setAssistantInputLocked(true);
      const mdKind = data?.response?.metadata?.kind;
      if (mdKind === VOICE_PANEL_CLARIFICATION) {
        // The app speaking (what it did / what it needs), not the partner.
        appLineRidRef.current = rid;
        setUiState("speaking");
        setMood("happy");
        return;
      }
      if (mdKind === "replay") {
        replayRidSetRef.current.add(rid);
        const mid = data?.response?.metadata?.mid;
        if (mid) startRecordingForRid(rid, mid);
        setUiState("speaking");
        setMood("happy");
        return;
      }
      const mid = uid();
      respToMsg.current.set(rid, mid);
      setUiState("speaking");
      setMood("happy");
      startRecordingForRid(rid, mid);
      return;
    }

    if (t === "conversation.item.input_audio_transcription.failed" || t === "input_audio_transcription.failed") {
      if (isHandsFreeBargeInActive()) requestHandsFreeChatReply();
      return;
    }

    if (t === "conversation.item.input_audio_transcription.completed" || t === "input_audio_transcription.completed") {
      const text = (data.transcript || data.text || "").trim();
      const voice = useHandsFreeVoiceStore.getState();
      if (text && voice.active) {
        // Voice-Only Mode: the voice guide decides what the learner meant
        // before the partner may answer. Only practice reaches the partner.
        const decision = await voice.decideLiveUtterance("realtime_chat", text);
        if (!decision.practice) {
          if (aliveRef.current && !decision.handingOff && !decision.leftSurface) {
            const line = decision.question || decision.line;
            let spoken = false;
            if (line && dcRef.current?.readyState === "open") {
              try {
                dcRef.current.send(JSON.stringify(buildVoiceAppLineResponse(line, supportLangRef.current)));
                spoken = true;
              } catch { /* The call is closing. */ }
            }
            if (!spoken) {
              setAssistantInputLocked(false);
              setUiState("listening");
              setMood("neutral");
              scheduleAutoStop();
            }
          }
          return;
        }
      }
      if (voice.active && !text) requestHandsFreeChatReply();
      if (text) {
        const now = Date.now();
        if (
          text === lastTranscriptRef.current.text &&
          now - lastTranscriptRef.current.ts < 2000
        ) {
          return;
        }
        lastTranscriptRef.current = { text, ts: now };
        if (voice.active) requestHandsFreeChatReply();
        // Find the most recent AI message and set user timestamp BEFORE it
        // This ensures proper display order (AI response appears after user message when sorted newest-first)
        const msgs = messagesRef.current;
        const recentAi = msgs
          .filter((m) => m.role === "assistant")
          .sort((a, b) => (b.ts || 0) - (a.ts || 0))[0];
        const userTs = recentAi?.ts ? recentAi.ts - 1 : now;
        pushMessage({
          id: uid(),
          role: "user",
          lang: "en",
          textFinal: text,
          textStream: "",
          translation: "",
          translationLang: "",
          pairs: [],
          done: true,
          ts: userTs,
        });
        await persistUserTurn(text, "en").catch(() => {});
      if (eventEpoch !== connectionEpochRef.current || isPausedRef.current) return;
        evaluateAndMaybeAdvanceGoal(text).catch(() => {});
      }
      return;
    }

    if (rid && rid === appLineRidRef.current) {
      if (t === "response.completed" || t === "response.done" || t === "response.canceled") {
        appLineRidRef.current = null;
        if (t === "response.canceled") {
          setAssistantInputLocked(false);
          setUiState("listening");
          scheduleAutoStop();
        }
      }
      return;
    }

    if (rid && replayRidSetRef.current.has(rid)) {
      if (
        t === "response.completed" ||
        t === "response.done" ||
        t === "response.canceled"
      ) {
        enableVAD();
        stopRecorderAfterTail(rid);
        replayRidSetRef.current.delete(rid);
      }
      return;
    }

    if (
      (t === "response.audio_transcript.delta" ||
        t === "response.output_audio_transcript.delta" ||
        t === "response.output_text.delta" ||
        t === "response.text.delta") &&
      typeof data?.delta === "string"
    ) {
      const mid = ensureMessageForResponse(rid);
      const prev = streamBuffersRef.current.get(mid) || "";
      streamBuffersRef.current.set(mid, prev + data.delta);
      scheduleStreamFlush();
      return;
    }

    if (
      (t === "response.audio_transcript.done" ||
        t === "response.output_audio_transcript.done" ||
        t === "response.output_text.done" ||
        t === "response.text.done") &&
      typeof (data?.transcript || data?.text) === "string"
    ) {
      const finalText = data.transcript || data.text || "";
      const mid = ensureMessageForResponse(rid);
      const buf = streamBuffersRef.current.get(mid) || "";
      if (buf) {
        streamBuffersRef.current.set(mid, "");
        updateMessage(mid, (m) => ({
          ...m,
          textStream: (m.textStream || "") + buf,
        }));
      }
      updateMessage(mid, (m) => ({
        ...m,
        textFinal: ((m.textFinal || "").trim() + " " + finalText).trim(),
        textStream: "",
      }));
      return;
    }

    if (
      t === "response.completed" ||
      t === "response.done" ||
      t === "response.canceled"
    ) {
      if (t === "response.canceled") setAssistantInputLocked(false);
      stopRecorderAfterTail(rid);
      isIdleRef.current = true;
      idleWaitersRef.current.splice(0).forEach((fn) => {
        try {
          fn();
        } catch {}
      });
      const mid = rid && respToMsg.current.get(rid);
      if (mid) {
        const buf = streamBuffersRef.current.get(mid) || "";
        if (buf) {
          streamBuffersRef.current.set(mid, "");
          updateMessage(mid, (m) => ({
            ...m,
            textStream: "",
            textFinal: ((m.textFinal || "") + " " + buf).trim(),
          }));
        }
        const finalResponseText = extractResponseOutputText(data?.response);
        if (finalResponseText) {
          updateMessage(mid, (m) => {
            const existingText = `${m.textFinal || ""} ${m.textStream || ""}`
              .trim()
              .replace(/\s+/g, " ");
            if (existingText) return m;
            return { ...m, textFinal: finalResponseText, textStream: "" };
          });
        }
        updateMessage(mid, (m) => ({ ...m, done: true }));
        logAnalyticsEvent("handleTurn", { action: "turn_completed" });
        respToMsg.current.delete(rid);
      }
      return;
    }

    if (t === "error" && data?.error?.message) {
      const msg = data.error.message || "";
      if (/Cancellation failed/i.test(msg) || /no active response/i.test(msg))
        return;
      setErr((p) => p || msg);
    }
  }

  function ensureMessageForResponse(rid) {
    let mid = respToMsg.current.get(rid);
    if (!mid) {
      mid = uid();
      respToMsg.current.set(rid, mid);
    }
    const exists = messagesRef.current.some((m) => m.id === mid);
    if (!exists) {
      pushMessage({
        id: mid,
        role: "assistant",
        lang: targetLangRef.current || "es",
        textFinal: "",
        textStream: "",
        translation: "",
        translationLang: "",
        pairs: [],
        done: false,
        hasAudio: false,
        ts: Date.now(),
      });
    }
    return mid;
  }

  function pushMessage(m) {
    setMessages((p) => [...p, m]);
  }
  function updateMessage(id, updater) {
    setMessages((p) => p.map((m) => (m.id === id ? updater(m) : m)));
  }

  /* ---------------------------
     Translation + PERSIST
  --------------------------- */
  async function translateMessage(id) {
    const m = messagesRef.current.find((x) => x.id === id);
    if (!m) return;
    const src = (m.textFinal + " " + (m.textStream || "")).trim();
    if (!src) return;
    if (m.role !== "assistant") return;

    const target = normalizeSupportLanguage(
      supportLangRef.current,
      DEFAULT_SUPPORT_LANGUAGE,
    );

    if (getBaseLanguageCode(m.lang || targetLangRef.current) === target) {
      updateMessage(id, (prev) => ({
        ...prev,
        translation: src,
        translationLang: target,
        pairs: [],
      }));
      await upsertAssistantTurn(id, {
        text: src,
        lang: m.lang || targetLangRef.current || "es",
        translation: src,
        pairs: [],
      });
      return;
    }

    function cleanStreamedTranslation(text) {
      if (!text) return "";
      let clean = text.trimStart();
      if (clean.startsWith('"') || clean.startsWith('“')) {
        clean = clean.slice(1);
      }
      return clean;
    }

    const prompt = buildDirectTranslationPrompt(target);
    const fullInput = `${prompt}\n\n${src}`;

    let streamedText = "";

    if (simplemodel) {
      try {
        const resp = await simplemodel.generateContentStream({
          contents: [{ role: "user", parts: [{ text: fullInput }] }],
        });

        for await (const chunk of resp.stream) {
          const piece =
            typeof chunk.text === "function" ? chunk.text() : chunk.text || "";
          if (piece) {
            streamedText += piece;
            const live = cleanStreamedTranslation(streamedText);
            updateMessage(id, (prev) => ({
              ...prev,
              translation: live,
              translationLang: target,
              pairs: [],
            }));
          }
        }
      } catch (geminiErr) {
        console.warn(
          "RealTimeTest Gemini translation stream failed, falling back to OpenAI:",
          geminiErr,
        );
      }
    }

    if (!streamedText.trim()) {
      const body = {
        model: TRANSLATE_MODEL,
        text: { format: { type: "text" } },
        input: fullInput,
      };

      const r = await appCheckFetch(RESPONSES_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(body),
      });

      const ct = r.headers.get("content-type") || "";
      const payload = ct.includes("application/json")
        ? await r.json()
        : await r.text();
      if (!r.ok) {
        const msg =
          payload?.error?.message ||
          (typeof payload === "string" ? payload : JSON.stringify(payload));
        throw new Error(msg || `Translate HTTP ${r.status}`);
      }

      const mergedText =
        (typeof payload?.output_text === "string" && payload.output_text) ||
        (Array.isArray(payload?.output) &&
          payload.output
            .map((it) =>
              (it?.content || []).map((seg) => seg?.text || "").join(""),
            )
            .join(" ")
            .trim()) ||
        (Array.isArray(payload?.content) && payload.content[0]?.text) ||
        (Array.isArray(payload?.choices) &&
          (payload.choices[0]?.message?.content || "")) ||
        "";
      streamedText = mergedText;
    }

    let finalTranslation = streamedText.trim();
    if (
      (finalTranslation.startsWith('"') && finalTranslation.endsWith('"')) ||
      (finalTranslation.startsWith('“') && finalTranslation.endsWith('”'))
    ) {
      finalTranslation = finalTranslation.slice(1, -1).trim();
    }
    if (finalTranslation.startsWith("{")) {
      const parsed = safeParseJson(finalTranslation);
      if (parsed?.translation) finalTranslation = parsed.translation.trim();
    }

    updateMessage(id, (prev) => ({
      ...prev,
      translation: finalTranslation,
      translationLang: target,
      pairs: [],
    }));
    await upsertAssistantTurn(id, {
      text: src,
      lang: m.lang || targetLangRef.current || "es",
      translation: finalTranslation,
      pairs: [],
    });
  }

  async function upsertAssistantTurn(mid, { text, lang, translation, pairs }) {
    const npub = currentNpub;
    if (!npub) return;
    if (!(await ensureUserDoc(npub))) return;

    setStreak((v) => v + 1);
    try {
      await setDoc(
        doc(database, "users", npub),
        {
          local_npub: npub,
          updatedAt: isoNow(),
          streak: increment(1),
          helpRequest: helpRequestRef.current || "",
          progress: {
            level: levelRef.current,
            supportLang: normalizeSupportLanguage(
              uiLang,
              DEFAULT_SUPPORT_LANGUAGE,
            ),
            targetLang: normalizePracticeLanguage(
              targetLangRef.current,
              DEFAULT_TARGET_LANGUAGE,
            ),
            showTranslations,
            helpRequest: helpRequestRef.current || "",
            practicePronunciation: !!practicePronunciationRef.current,
            pauseMs: pauseMsRef.current,
          },
        },
        { merge: true },
      );
    } catch (e) {
      console.warn("Streak persist failed:", e?.message || e);
    }
  }

  async function persistUserTurn(text, lang = "en") {
    const npub = currentNpub;
    if (!npub) return;
    const now = Date.now();
    lastUserSaveRef.current = { text, ts: now };
  }

  async function saveProfile(partial = {}) {
    if (!hydrated) return;
    const npub = currentNpub;
    if (!npub) return;

    const nextProgress = {
      level: partial.level ?? levelRef.current,
      supportLang: normalizeSupportLanguage(
        partial.supportLang ?? uiLang,
        DEFAULT_SUPPORT_LANGUAGE,
      ),
      targetLang: normalizePracticeLanguage(
        partial.targetLang ?? targetLangRef.current,
        DEFAULT_TARGET_LANGUAGE,
      ),
      showTranslations: partial.showTranslations ?? showTranslations,
      pauseMs: Number.isFinite(partial.pauseMs)
        ? partial.pauseMs
        : pauseMsRef.current,
      helpRequest:
        typeof partial.helpRequest === "string"
          ? partial.helpRequest
          : helpRequestRef.current || "",
      practicePronunciation:
        typeof partial.practicePronunciation === "boolean"
          ? partial.practicePronunciation
          : !!practicePronunciationRef.current,
    };

    await setDoc(
      doc(database, "users", npub),
      {
        local_npub: npub,
        updatedAt: isoNow(),
        helpRequest: nextProgress.helpRequest || "",
        progress: nextProgress,
      },
      { merge: true },
    );

    try {
      const st = useUserStore.getState?.();
      const mergedProgress = { ...(st?.user?.progress || {}), ...nextProgress };
      if (st?.patchUser) {
        st.patchUser({
          helpRequest: nextProgress.helpRequest || "",
          progress: mergedProgress,
        });
      } else if (st?.setUser) {
        const prev = st.user || {};
        st.setUser({
          ...prev,
          helpRequest: nextProgress.helpRequest || "",
          progress: mergedProgress,
        });
      }
    } catch (e) {
      console.warn("Store sync (progress) skipped:", e?.message || e);
    }
  }

  /* ---------------------------
     Render helpers
  --------------------------- */
  function isDuplicateOfPersistedUser(ephem) {
    if (!ephem?.textFinal) return false;
    const txt = ephem.textFinal.trim();
    if (!txt) return false;
    const threshold = 4000; // ms
    return history.some(
      (h) =>
        h.role === "user" &&
        (h.textFinal || "").trim() === txt &&
        Math.abs((h.ts || 0) - (ephem.ts || 0)) < threshold,
    );
  }

  const timeline = useMemo(() => {
    const map = new Map();
    for (const h of history) map.set(h.id, { ...h, source: "hist" });
    for (const m of messages) {
      if (m.role === "user" && isDuplicateOfPersistedUser(m)) continue;
      map.set(m.id, { ...(map.get(m.id) || {}), ...m, source: "ephem" });
    }
    // Simple sort: newest first (most recent at top, oldest at bottom)
    return Array.from(map.values()).sort((a, b) => (b?.ts || 0) - (a?.ts || 0));
  }, [messages, history]);

  const latestAssistantMessage = useMemo(
    () => timeline.find((m) => m.role === "assistant") || null,
    [timeline],
  );
  const latestAssistantText = `${latestAssistantMessage?.textFinal || ""}${
    latestAssistantMessage?.textStream || ""
  }`;
  const getAssistantMessageTextById = useCallback(
    (messageId) => {
      const message = timeline.find((entry) => entry.id === messageId);
      return `${message?.textFinal || ""}${message?.textStream || ""}`;
    },
    [timeline],
  );
  const {
    archiveAnimation,
    chatLogButtonRef,
    isChatLogHighlighted,
    liveBubbleSurfaceRef,
    liveBubbleTextRef,
    contentOpacity: liveBubbleContentOpacity,
    contentTransform: liveBubbleContentTransform,
  } = useArchiveTextStream({
    latestMessageId: latestAssistantMessage?.id,
    latestMessageText: latestAssistantText,
    getOutgoingTextById: getAssistantMessageTextById,
    measureDeps: [showTranslations, replayingId, translatingMessageId],
  });
  const chatLogButtonHighlightProps = getChatLogButtonHighlightProps(
    isChatLogHighlighted,
    isLightTheme,
  );
  const voiceVisualsEnabled = isActive && status === "connected" && !isPaused;
  const voiceLevelRef = useTutorVoiceLevel({
    enabled: voiceVisualsEnabled,
    state: uiState,
    microphoneEnabled: !isMuted,
    micAnalyserRef,
    micFloatBufRef,
    tutorAnalyserRef: analyserRef,
    tutorFloatBufRef: floatBufRef,
  });
  const orbUiState = getRealtimeOrbVisualState(uiState);

  const liveStateLabel = uiStateLabel(uiState, uiLang);
  const currentGoalTitleText = goalTitleForUI(currentGoal);
  const currentGoalRubricText = goalRubricForUI(currentGoal);

  // ---- Hands-free voice: relays this screen around the call and presses
  // its buttons; the conversation partner owns the mic during the call ----
  const chatVoiceLabels = {
    start: ui.ra_btn_start || uiText("ra_btn_start", "Start"),
    next: uiText("ra_btn_next", "Next"),
    skip: uiText("ra_btn_skip", "Skip"),
    helpMe: uiText("ra_starter_show", "Help me"),
  };
  const chatCanHelp = isFoundationStarterLevel(cefrLevel) && !goalCompleted;
  const chatVoiceStage = realtimeChatStage({
    hasGoal: Boolean(currentGoalTitleText),
    generatingGoal: isGeneratingGoal,
    status,
    isPaused,
    goalCompleted,
    error: err,
  });
  useHandsFreeCallControls({
    surface: "realtime_chat", isActive, status, isMutedRef, start, stop, togglePause, toggleMute,
    startSelected: () => {
      if (chatVoiceStage === "loading") return { ok: false, message: "The chat goal is still loading." };
      if (chatVoiceStage === "complete") return { ok: false, message: "This chat goal is complete. Say next for a new goal." };
      return null;
    },
  });
  const chatVoiceConfig = buildRealtimeChatVoiceConfig({
    stage: chatVoiceStage,
    goal: currentGoalTitleText || "",
    criteria: currentGoalRubricText || "",
    feedback: goalFeedback || "",
    xpEarned: goalXp,
    hadCall: messages.length > 0,
    canSkip: Boolean(onSkip),
    canHelp: chatCanHelp,
    starterPhrase: starterVisible && starterPhrase?.target ? starterPhrase : null,
    errorMessage: err || "",
    labels: chatVoiceLabels,
  });

  useHandsFreeVoiceAdapter(
    isActive
      ? {
          ...chatVoiceConfig,
          handlers: {
            // Start / Resume / Next — the screen's main button. The press
            // lands after the voice's lead-in, then the partner takes over.
            nextItem: async () => {
              if (chatVoiceStage === "complete") {
                await waitForHandsFreeSpeechToFinish();
                handleNextGoal();
                return { ok: true, pressed: chatVoiceLabels.next };
              }
              if (chatVoiceStage === "paused") {
                void start({ resume: true });
                return { ok: true, pressed: "Resume", handedOffToPartner: true };
              }
              if (chatVoiceStage === "intro" || chatVoiceStage === "error") {
                void start();
                return {
                  ok: true,
                  pressed: chatVoiceLabels.start,
                  handedOffToPartner: true,
                };
              }
              return { ok: false, error: "The conversation is already running." };
            },
            skipItem: async () => {
              if (!onSkip) {
                return { ok: false, error: "Skipping isn't available here." };
              }
              if (chatVoiceStage === "complete" || chatVoiceStage === "live") {
                return { ok: false, error: "There's no Skip on screen right now." };
              }
              await waitForHandsFreeSpeechToFinish();
              skipGoal();
              return { ok: true, pressed: chatVoiceLabels.skip };
            },
            // "Help me": the app writes a starter phrase; the voice reads it.
            reveal: async () => {
              if (!chatCanHelp || chatVoiceStage !== "intro") {
                return { ok: false, error: `There's no '${chatVoiceLabels.helpMe}' on screen right now.` };
              }
              if (starterLoading) {
                return {
                  ok: false,
                  error: "The starter phrase is still appearing on screen. Say it's coming and ask again in a moment.",
                };
              }
              setStarterVisible(true);
              const phrase = starterPhrase?.target ? starterPhrase : await fetchStarterPhrase();
              if (!phrase?.target) {
                return {
                  ok: false,
                  error: "The starter phrase didn't load on screen. Don't make one up; offer to try again.",
                };
              }
              return {
                ok: true,
                starterPhrase: { target: phrase.target, meaning: phrase.support || "" },
                instruction:
                  "The starter phrase now shows on screen. Read the target line with native pronunciation, then its meaning in the support language, then ask if they're ready to start (next_item).",
              };
            },
          },
        }
      : null,
  );

  // On-screen taps: the voice stops talking and follows the hand.
  const handleStartTap = () => {
    noteHandsFreeHandAction("Start");
    start();
  };
  const handleSkipTap = () => {
    noteHandsFreeHandAction("Skip");
    skipGoal();
  };
  const handleNextGoalTap = () => {
    noteHandsFreeHandAction("Next");
    handleNextGoal();
  };
  const handlePauseTap = () => {
    if (isPausedRef.current) noteHandsFreeHandAction("Resume");
    togglePause();
  };
  const handleEndTap = () => {
    noteHandsFreeHandAction("End");
    stop();
  };
  const handleStarterTap = () => {
    noteHandsFreeAudioTap(chatVoiceLabels.helpMe);
    handleToggleStarter();
  };
  const handleStarterAudioTap = () => {
    noteHandsFreeAudioTap("Listen");
    playStarterTts();
  };

  async function handleManualTranslate(id) {
    if (!id || translatingMessageId === id) return;
    const previousUiState = uiState;
    setTranslatingMessageId(id);
    setUiState("thinking");
    try {
      await translateMessage(id);
    } catch (e) {
      toast({
        title: uiText(
          "ra_toast_translation_failed_title",
          "Translation failed",
        ),
        description: e?.message || String(e),
        status: "error",
        duration: 2200,
        isClosable: true,
      });
    }
    setTranslatingMessageId(null);
    if (status === "connected") {
      setUiState("listening");
    } else {
      setUiState(previousUiState === "thinking" ? "idle" : previousUiState);
    }
  }

  return (
    <>
      <TutorViewportEdgeGlow
        enabled={voiceVisualsEnabled}
        state={uiState}
        isLightTheme={isLightTheme}
        audioLevelRef={voiceLevelRef}
      />
      <Box
        // bg="gray.900"
        color="gray.100"
        position="relative"
        pb={4}
        borderRadius="24px"
        style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
        mt={{ base: 2, md: 0 }}
      >
        {/* Header */}
        {/* <Text
        fontSize={["md", "lg"]}
        fontWeight="bold"
        noOfLines={1}
        flex="1"
        mr={2}
        px={4}
        pt={1}
      >
        {appTitle} (BETA)
      </Text> */}

        <Flex
          px={4}
          pt={2}
          display={{ base: "none", md: "flex" }}
          align="center"
          justify="space-between"
          gap={2}
        ></Flex>

        {/* Only Delete (settings moved to top bar) */}

        {/* 🎯 Active goal display */}
        <Box px={{ base: 2, md: 4 }} mt={{ base: 1, md: 3 }} display="flex" justifyContent="center">
          <VStack spacing={2} w="100%" maxW="520px" align="center">
            <Box
              sx={{
                ...(isLightTheme ? PAPER_PANEL_SX : MATRIX_PANEL_SX),
                overflow: "visible",
              }}
              p={3}
              rounded="2xl"
              style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
              border="1px solid"
              borderColor={isLightTheme ? APP_BORDER : "rgba(255,255,255,0.16)"}
              width="100%"
              maxWidth="520px"
              position="relative"
              boxShadow={isLightTheme ? APP_SHADOW : undefined}
            >
              <VStack align="flex-start" spacing={2} width="100%">
                <Box w="100%">
                  <HStack justify="space-between" align="center" mb={1}>
                    {isGeneratingGoal ? (
                      <Box flex="1">
                        <AnimatedEllipsis
                          color={isLightTheme ? "black" : "white"}
                          ariaLabel={uiText(
                            "ra_generating_topic",
                            "Generating new topic...",
                          )}
                        />
                      </Box>
                    ) : (
                      <HStack spacing={2} align="center" flex="1">
                        <IconButton
                          icon={<FaDice />}
                          size="sm"
                          variant="ghost"
                          color={isLightTheme ? APP_TEXT_SECONDARY : "white"}
                          aria-label={uiText("ra_new_goal", "New goal")}
                          onClick={generateGoalVariation}
                          opacity={0.7}
                          bg={isLightTheme ? APP_SURFACE : undefined}
                          _hover={{
                            opacity: 1,
                            bg: isLightTheme
                              ? APP_SURFACE_MUTED
                              : "whiteAlpha.100",
                          }}
                          isDisabled={status === "connected"}
                          minW="28px"
                          h="28px"
                        />
                        {currentGoalTitleText ? (
                          <Text
                            fontSize={{ base: "sm", md: "md" }}
                            fontWeight="600"
                            opacity={0.95}
                            color={isLightTheme ? APP_TEXT_PRIMARY : "white"}
                            flex="1"
                          >
                            {currentGoalTitleText}
                          </Text>
                        ) : (
                          <Box flex="1">
                            <AnimatedEllipsis
                              color={isLightTheme ? "black" : "white"}
                              ariaLabel={uiText(
                                "ra_generating_topic",
                                "Generating new topic...",
                              )}
                            />
                          </Box>
                        )}
                      </HStack>
                    )}
                    <IconButton
                      ref={chatLogButtonRef}
                      icon={<FaRegCommentDots size={16} />}
                      size="sm"
                      variant="ghost"
                      colorScheme="cyan"
                      {...chatLogButtonHighlightProps}
                      _hover={{ opacity: 1 }}
                      onClick={() => setShowChatLog(true)}
                      isDisabled={!timeline.length}
                      aria-label={uiText("ra_chat_log", "Chat log")}
                    />
                  </HStack>
                  {currentGoal && !isGeneratingGoal && currentGoalRubricText ? (
                    <Text
                      fontSize={{ base: "xs", md: "sm" }}
                      lineHeight="1.5"
                      opacity={0.85}
                      color={
                        isLightTheme ? APP_TEXT_SECONDARY : "whiteAlpha.800"
                      }
                    >
                      <strong style={{ opacity: 0.9 }}>{tGoalCriteria}</strong>{" "}
                      {currentGoalRubricText}
                    </Text>
                  ) : null}
                  {isFoundationStarterLevel(cefrLevel) &&
                    currentGoalTitleText && !isGeneratingGoal && !goalCompleted ? (
                    <VStack spacing={1.5} width="100%" mt={2}>
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={handleStarterTap}
                        color={isLightTheme ? APP_TEXT_SECONDARY : "whiteAlpha.800"}
                        borderColor={isLightTheme ? APP_BORDER_STRONG : "whiteAlpha.300"}
                        bg={isLightTheme ? APP_SURFACE : "whiteAlpha.50"}
                        fontWeight="medium"
                        _hover={{ bg: isLightTheme ? APP_SURFACE_MUTED : "whiteAlpha.100" }}
                      >
                        {starterVisible
                          ? uiText("ra_starter_hide", "Hide phrase")
                          : uiText("ra_starter_show", "Help me")}
                      </Button>
                      {starterVisible && (
                        <Box
                          px={3} py={2} borderRadius="md"
                          bg={isLightTheme ? APP_SURFACE : "whiteAlpha.100"}
                          border="1px solid"
                          borderColor={isLightTheme ? APP_BORDER : "whiteAlpha.200"}
                          maxW="90%" textAlign="center"
                        >
                          {starterPhrase ? (
                            <>
                              <HStack spacing={1.5} justify="center">
                                <IconButton
                                  icon={starterTts === "loading"
                                    ? <Spinner size="xs" />
                                    : <RiVolumeUpLine size={14} />}
                                  size="xs" variant="ghost"
                                  onPointerDown={primeTTSAudio}
                                  onClick={handleStarterAudioTap}
                                  isDisabled={starterLoading}
                                  aria-label={uiText("story_listen", "Listen")}
                                  color={isLightTheme ? APP_TEXT_SECONDARY : "whiteAlpha.800"}
                                />
                                <Text fontSize="sm" fontWeight="semibold"
                                  color={isLightTheme ? APP_TEXT_PRIMARY : "white"}>
                                  {starterPhrase.target}
                                </Text>
                                {starterLoading && <Spinner size="xs" />}
                              </HStack>
                              {starterPhrase.support && (
                                <Text fontSize="xs" opacity={0.7}
                                  color={isLightTheme ? APP_TEXT_SECONDARY : "whiteAlpha.800"}>
                                  {starterPhrase.support}
                                </Text>
                              )}
                            </>
                          ) : starterLoading ? <Spinner size="xs" /> : null}
                        </Box>
                      )}
                    </VStack>
                  ) : null}
                  {goalFeedback && !isGeneratingGoal ? (
                    <HStack
                      mt={2}
                      spacing={2}
                      align="flex-start"
                      color={
                        goalCompleted
                          ? isLightTheme
                            ? "#0d9488"
                            : "#2dd4bf"
                          : isLightTheme
                            ? "#8f4a5e"
                            : "whiteAlpha.900"
                      }
                    >
                      <Box
                        mt="2px"
                        width="18px"
                        height="18px"
                        display="inline-flex"
                        alignItems="center"
                        justifyContent="center"
                        borderRadius="full"
                        border="1px solid"
                        borderColor={
                          goalCompleted
                            ? isLightTheme
                              ? "rgba(13, 148, 136, 0.38)"
                              : "teal.300"
                            : isLightTheme
                              ? "rgba(165, 89, 108, 0.38)"
                              : "red.300"
                        }
                        bg={
                          goalCompleted
                            ? isLightTheme
                              ? "rgba(13, 148, 136, 0.12)"
                              : "rgba(13, 148, 136, 0.9)"
                            : isLightTheme
                              ? "rgba(214, 96, 122, 0.16)"
                              : "rgba(239,68,68,0.9)"
                        }
                        color={
                          goalCompleted
                            ? isLightTheme
                              ? "#0d9488"
                              : "white"
                            : isLightTheme
                              ? "#8f4a5e"
                              : "white"
                        }
                        boxShadow={
                          isLightTheme
                            ? "0 1px 0 rgba(255,255,255,0.45)"
                            : undefined
                        }
                        flexShrink={0}
                      >
                        {goalCompleted ? (
                          <FaCheck size={9} />
                        ) : (
                          <FaExclamation size={9} />
                        )}
                      </Box>
                      <Text
                        fontSize="sm"
                        opacity={0.95}
                        color={
                          goalCompleted
                            ? isLightTheme
                              ? "#0d9488"
                              : "whiteAlpha.900"
                            : isLightTheme
                              ? "#8f4a5e"
                              : "whiteAlpha.900"
                        }
                      >
                        {goalFeedback}
                      </Text>
                    </HStack>
                  ) : null}

                </Box>
              </VStack>
            </Box>

            <VStack spacing={0.5} align="center">
              <Box width="132px" opacity={0.95} flexShrink={0}>
                <VoiceOrb variant="tutor" callActive={status === "connected"} feedback={orbFeedback} audioLevelRef={voiceLevelRef} state={orbUiState} />
              </Box>
              {(status === "connected" || isPaused) && (isPaused || isMuted) ? (
                <Badge
                  colorScheme={isPaused ? "yellow" : "red"}
                  variant="subtle"
                  rounded="full"
                  px={2.5}
                  py={0.5}
                  fontSize="xs"
                  textTransform="uppercase"
                  letterSpacing="wider"
                >
                  {isPaused ? "Paused" : "Muted"}
                </Badge>
              ) : !!liveStateLabel ? (
                <Text
                  fontSize="xs"
                  color={isLightTheme ? APP_TEXT_SECONDARY : "whiteAlpha.800"}
                >
                  {liveStateLabel}
                </Text>
              ) : null}
            </VStack>
          </VStack>
        </Box>

        {latestAssistantMessage ? (
          <VStack align="stretch" spacing={3} px={4} mt={3}>
            <Center>
              <Box w="100%" maxW="720px">
                <AlignedBubble
                  containerRef={liveBubbleSurfaceRef}
                  primaryTextRef={liveBubbleTextRef}
                  contentOpacity={liveBubbleContentOpacity}
                  contentTransform={liveBubbleContentTransform}
                  primaryLabel={languageNameFor(
                    latestAssistantMessage.lang || targetLang || "es",
                  )}
                  secondaryLabel={
                    (latestAssistantMessage.lang || targetLang || "es") === "es"
                      ? translations[uiLang].language_en
                      : translations[uiLang][`language_${secondaryPref}`]
                  }
                  primaryText={`${latestAssistantMessage.textFinal || ""}${
                    latestAssistantMessage.textStream || ""
                  }`}
                  primaryLang={
                    latestAssistantMessage.lang || targetLang || "es"
                  }
                  secondaryText={
                    showTranslations
                      ? latestAssistantMessage.source === "hist"
                        ? latestAssistantMessage[`trans_${secondaryPref}`] ||
                          latestAssistantMessage.translation ||
                          latestAssistantMessage.trans_en ||
                          latestAssistantMessage.trans_es ||
                          ""
                        : normalizeSupportLanguage(
                              latestAssistantMessage.translationLang,
                              "",
                            ) === uiLang
                          ? latestAssistantMessage.translation || ""
                          : ""
                      : ""
                  }
                  secondaryLang={uiLang}
                  pairs={
                    latestAssistantMessage.source === "hist"
                      ? latestAssistantMessage.pairs || []
                      : normalizeSupportLanguage(
                            latestAssistantMessage.translationLang,
                            "",
                          ) === uiLang
                        ? latestAssistantMessage.pairs || []
                        : []
                  }
                  showSecondary={showTranslations}
                  isTranslating={
                    translatingMessageId === latestAssistantMessage.id
                  }
                  canReplay={
                    !!latestAssistantMessage.hasAudio ||
                    audioCacheIndexRef.current.has(latestAssistantMessage.id)
                  }
                  onReplay={() => playSavedClip(latestAssistantMessage.id)}
                  isReplaying={replayingId === latestAssistantMessage.id}
                  replayLabel={uiText("ra_btn_replay", "Replay")}
                  canTranslate={showTranslations}
                  onTranslate={() =>
                    handleManualTranslate(latestAssistantMessage.id)
                  }
                />
              </Box>
            </Center>
          </VStack>
        ) : null}

        {/* Bottom dock */}
        <QuestionActionArea
          feedback={goalCompleted ? true : null}
          actions={
            <ActivityActionRow
              tone={
                goalCompleted ? "success" : status === "connected" ? "stop" : "speak"
              }
              primary={
                (status === "connected" || isPaused) ? (
                  <HStack
                    data-call-controls=""
                    spacing={3}
                    justify="center"
                    align="center"
                    w="full"
                  >
                    {/* Mute Button (Icon only) */}
                    <IconButton
                      icon={
                        isMuted ? (
                          <FaMicrophoneSlash size={18} />
                        ) : (
                          <FaMicrophone size={18} />
                        )
                      }
                      aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
                      onClick={toggleMute}
                      isDisabled={isPaused || status !== "connected"}
                      h="40px"
                      flex="1 1 0"
                      maxW="88px"
                      borderRadius="18px"
                      {...voiceCallControlStyle(isMuted)}
                    />

                    {/* Pause Button (Icon only) */}
                    <IconButton
                      icon={isPaused ? <FaPlay size={16} /> : <FaPause size={16} />}
                      aria-label={isPaused ? "Resume session" : "Pause session"}
                      onClick={handlePauseTap}
                      isDisabled={status !== "connected" && status !== "paused"}
                      h="40px"
                      flex="1 1 0"
                      maxW="88px"
                      borderRadius="18px"
                      {...voiceCallControlStyle(isPaused)}
                    />

                    {/* End Button (Icon only) */}
                    <IconButton
                      icon={<ImPhoneHangUp size={18} />}
                      aria-label="End session"
                      onClick={handleEndTap}
                      h="40px"
                      flex="1 1 0"
                      maxW="88px"
                      borderRadius="18px"
                      variant="solid"
                      bg={SOFT_STOP_BUTTON_BG || "red.500"}
                      color="white"
                      boxShadow="none"
                      _hover={{
                        bg: SOFT_STOP_BUTTON_HOVER_BG || "red.600",
                      }}
                      _active={{ transform: "scale(0.96)" }}
                      transition="all 0.15s ease"
                    />
                  </HStack>
                ) : goalCompleted ? (
                  <Button
                    w="full"
                    onClick={handleNextGoalTap}
                    size="md"
                    height="48px"
                    px={3}
                    rounded="full"
                    disabled={!goalCompleted}
                  >
                    {uiText("ra_btn_next", "Next")}
                  </Button>
                ) : (
                  <Button
                    key="start"
                    isDisabled={status === "connecting" || status === "disconnecting"}
                    onClick={(e) => {
                      e.currentTarget?.blur?.();
                      handleStartTap();
                    }}
                    size="lg"
                    height="48px"
                    px={4}
                    rounded="full"
                    textShadow={isLightTheme ? "none" : "0 0 16px rgba(0,0,0,0.9)"}
                  >
                    <FaMicrophone /> &nbsp;{" "}
                    {status === "connecting"
                      ? ui.ra_btn_starting || uiText("ra_btn_starting", "Starting...")
                      : ui.ra_btn_start || uiText("ra_btn_start", "Start")}
                  </Button>
                )
              }
            >
              {status === "connected" ? null : goalCompleted ? null : (
                <Button
                  onClick={handleSkipTap}
                  size="md"
                  height="48px"
                  px={3}
                  rounded="full"
                  colorScheme="orange"
                  variant={isLightTheme ? "outline" : "ghost"}
                  bg={isLightTheme ? APP_SURFACE : undefined}
                  borderColor={isLightTheme ? APP_BORDER_STRONG : undefined}
                  color={isLightTheme ? APP_TEXT_PRIMARY : "white"}
                  boxShadow={isLightTheme ? "none" : undefined}
                  _hover={
                    isLightTheme
                      ? { bg: APP_SURFACE_MUTED, borderColor: APP_BORDER_STRONG }
                      : undefined
                  }
                  textShadow={isLightTheme ? "none" : "0 0 16px rgba(0,0,0,0.9)"}
                >
                  {uiText("ra_btn_skip", "Skip")}
                </Button>
              )}
            </ActivityActionRow>
          }
        />

        <Modal
          isOpen={showChatLog}
          onClose={() => setShowChatLog(false)}
          size="xl"
          motionPreset="none"
        >
          <ModalOverlay
            motionProps={nativeOverlayMotionProps}
            bg="var(--app-overlay)"
          />
          <ModalContent
            motionProps={nativeModalMotionProps}
            bg="gray.900"
            color="gray.100"
            borderWidth="1px"
          >
            <ModalHeader>{uiText("ra_chat_log", "Chat log")}</ModalHeader>
            <ModalCloseButton />
            <ModalBody pb={6}>
              <VStack align="stretch" spacing={3}>
                {timeline.map((m) => {
                  if (m.role === "user") {
                    return (
                      <RowRight key={m.id}>
                        <UserBubble
                          label={ui.ra_label_you}
                          text={m.textFinal}
                          textLang={targetLang}
                        />
                      </RowRight>
                    );
                  }
                  const secondaryText =
                    m.source === "hist"
                      ? m[`trans_${secondaryPref}`] ||
                        m.translation ||
                        m.trans_en ||
                        m.trans_es ||
                        ""
                      : normalizeSupportLanguage(m.translationLang, "") ===
                          uiLang
                        ? m.translation || ""
                        : "";
                  const replayLabel = uiText("ra_btn_replay", "Replay");
                  return (
                    <RowLeft key={m.id}>
                      <AlignedBubble
                        primaryLabel={languageNameFor(
                          m.lang || targetLang || "es",
                        )}
                        secondaryLabel={
                          (m.lang || targetLang || "es") === "es"
                            ? translations[uiLang].language_en
                            : translations[uiLang][`language_${secondaryPref}`]
                        }
                        primaryText={`${m.textFinal || ""}${m.textStream || ""}`}
                        primaryLang={m.lang || targetLang || "es"}
                        secondaryText={showTranslations ? secondaryText : ""}
                        secondaryLang={uiLang}
                        pairs={
                          m.source === "hist"
                            ? m.pairs || []
                            : normalizeSupportLanguage(
                                  m.translationLang,
                                  "",
                                ) === uiLang
                              ? m.pairs || []
                              : []
                        }
                        showSecondary={showTranslations}
                        isTranslating={translatingMessageId === m.id}
                        canReplay={
                          !!m.hasAudio || audioCacheIndexRef.current.has(m.id)
                        }
                        onReplay={() => playSavedClip(m.id)}
                        isReplaying={replayingId === m.id}
                        replayLabel={replayLabel}
                        canTranslate={showTranslations}
                        onTranslate={() => handleManualTranslate(m.id)}
                      />
                    </RowLeft>
                  );
                })}
              </VStack>
            </ModalBody>
          </ModalContent>
        </Modal>

        <ArchiveTextAnimation animation={archiveAnimation} />

        {err && (
          <Box px={4} pt={2}>
            <Box
              as="pre"
              bg="rgba(255,255,255,0.06)"
              border="1px solid rgba(255,255,255,0.12)"
              p={3}
              borderRadius={8}
              style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
              whiteSpace="pre-wrap"
              color="#fee2e2"
            >
              {err}
            </Box>
          </Box>
        )}

        {/* remote live audio sink */}
        <audio ref={audioRef} />
      </Box>
    </>
  );
}

// Shared with background preparation; this export does not mount the renderer.
// eslint-disable-next-line react-refresh/only-export-components
export function buildLessonPreparationRecipe({ lesson, lessonContent, targetLang, supportLang, user }, options) {
    const topic =
      lessonContent?.topic ||
      lesson?.content?.vocabulary?.topic ||
      lesson?.title?.en ||
      "conversation practice";
    const focusPoints =
      lessonContent?.focusPoints ||
      lesson?.content?.vocabulary?.focusPoints ||
      lesson?.content?.grammar?.focusPoints ||
      [];
    const lessonTitle = lesson?.title?.en || "";
    const lessonDesc = lesson?.description?.en || "";
    const cefrLvl = options.cefrLevel;

    const cefrHint = lessonContent?.isGoal ? focusedLessonPrompt(lessonContent) : getCEFRPromptHint(cefrLvl);
    const goalLangCode = supportLang;
    const goalLangName = getLanguagePromptName(goalLangCode) || "English";
    const curriculumPromptContext = [buildCurriculumPromptContext(lessonContent?.curriculumContext, { mode: "realtime" }), focusedLessonPrompt(lessonContent)].filter(Boolean).join("\n");

    // Get current goal for context
    const currentScenario =
      options.previousScenario || "";

    const prompt = `You are creating a NEW conversational practice goal for a language learner.

Lesson: ${lessonTitle}
Description: ${lessonDesc}
Topic: ${topic}
Focus areas: ${focusPoints.join(", ") || "general vocabulary and grammar"}
Level: ${cefrHint}
${curriculumPromptContext}
Live learner performance: ${JSON.stringify(generationPerformanceContextFor(user, targetLang, { curriculumCefrLevel: options.curriculumCefrLevel }))}. Use the current Elo, recent accuracy and weak concepts to tune this goal while keeping the selected challenge level ${cefrLvl}.

${
  currentScenario
    ? `IMPORTANT: The previous goal was "${currentScenario}". Create something DIFFERENT but still related to ${topic}.`
    : ""
}

Create a SPECIFIC, ACTIONABLE goal that:
1. Is a concrete task completable in 1-3 minutes of conversation
2. Written as a clear action (not "practice X")
3. Demonstrates understanding of ${topic}
4. Is DIFFERENT from any previous goals
5. Is CONCISE: Maximum 10-15 words. For advanced levels, use sophisticated vocabulary instead of longer sentences.
6. For Pre-A1/A1, simple does not mean childish: use adult-realistic scenarios and neutral adult wording.

Examples of good goals:
- "Ask for directions to the nearest pharmacy"
- "Describe your ideal vacation destination"
- "Debate the ethics of artificial intelligence" (C2)
- "Explain a cultural idiom's deeper meaning" (C2)

Respond with ONLY the goal text in ${goalLangName}. No quotes, no JSON, no explanation - just the goal itself (max 15 words).`;

 return { prompt };
}
