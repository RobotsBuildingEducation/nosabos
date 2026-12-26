import { usePreparedLessonQuestion } from "../features/lessonPreparation/PreparedLessonContext";
import { focusedLessonPrompt } from "../utils/learningIntelligenceModel";
import ActivityActionRow from "./ActivityActionRow";
import QuestionActionArea from "./QuestionActionArea";
import FeedbackRail from "./FeedbackRail";
// components/History.jsx
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Box,
  Badge,
  Button,
  Flex,
  HStack,
  VStack,
  Text,
  Divider,
  IconButton,
  Center,
  Stack,
  Input,
  SlideFade,
  Grid,
  GridItem,
  Spinner,
} from "@chakra-ui/react";
import {
  PiSpeakerHighDuotone,
  PiLightningDuotone,
  PiStopDuotone,
} from "react-icons/pi";
import { FaMicrophone } from "react-icons/fa";
import { doc, onSnapshot } from "firebase/firestore";
import { MdKeyboard, MdMenuBook } from "react-icons/md";
import { FiArrowRight, FiHelpCircle } from "react-icons/fi";
import useUserStore from "../hooks/useUserStore";
import { createReadingSpeechRecorder } from "../utils/readingSpeechRecorder";
import { getSpeechPracticeErrorFeedback } from "../utils/speechPracticeFeedback";
import { WaveBar } from "./WaveBar";
import VirtualKeyboard from "./VirtualKeyboard";
import translations from "../utils/translation";
import { getGermanCopy } from "../utils/germanCopy";
import { awardXp } from "../utils/utils";
import { captureCompanionMemory } from "../utils/companionMemory";
import { eloForUser, practiceLevelForElo, generationPerformanceContextFor, questionWorthForUser } from "../utils/performanceEloModel";
import { assessGeneratedQuestionWorth } from "../utils/questionDifficultyAssessment";
import { getLanguageXp } from "../utils/progressTracking";
import {
  appCheckFetch,
  database,
  simplemodel,
  readingModel,
  gradingModel,
} from "../firebaseResources/firebaseResources"; // ✅ Gemini streaming
import { extractCEFRLevel, getCEFRPromptHint } from "../utils/cefrUtils";
import { getUserProficiencyLevel } from "../utils/cefrProgress";
import {
  LOW_LATENCY_TTS_FORMAT,
  getPreferredTTSVoice,
  getTTSPlayer,
  stopAllTTSPlayback,
  TTS_LANG_TAG,
} from "../utils/tts";
import { getResponsesUrl } from "../utils/proxyEndpoints";
import useSoundSettings from "../hooks/useSoundSettings";
import useHandsFreeVoiceStore, {
  holdHandsFreeMic,
  noteHandsFreeAudioTap,
  noteHandsFreeHandAction,
  useHandsFreeVoiceAdapter,
} from "../hooks/useHandsFreeVoiceStore";
import { resolveVoiceChoiceIndex } from "../utils/handsFreeVoice";
import { voiceHandBeat } from "../utils/lessonVoiceHands";
import {
  projectedLessonPercent,
  readingScreenStage,
  scoreSpeechFeedback,
} from "../utils/readingVoice";
import { submitActionSound, nextButtonSound, deliciousSound, clickSound, selectSound } from "../constants/sounds";
import RandomCharacter from "./RandomCharacter";
import VoiceOrb from "./VoiceOrbNext";
import {
  HistoryLectureSkeleton,
  HistoryQuestionSkeleton,
} from "./HistorySkeletons";
import { useThemeStore } from "../useThemeStore";
import {
  SOFT_STOP_BUTTON_BG,
  SOFT_STOP_BUTTON_EDGE,
  SOFT_STOP_BUTTON_HOVER_BG,
} from "../utils/softStopButton";
import {
  DEFAULT_SUPPORT_LANGUAGE,
  DEFAULT_TARGET_LANGUAGE,
  getLanguageDirection,
  isBetaPracticeLanguage,
  isSupportedPracticeLanguage,
  normalizePracticeLanguage,
  normalizeSupportLanguage,
} from "../constants/languages";
import { buildCurriculumPromptContext } from "../utils/lessonCurriculum";
import {
  recordReadingHistory,
  getRecentReadingHistory,
  getReadingComparisonHistory,
  stripMetaNarratorPreamble,
  stripSpeakerPrefix,
  getReadingLevelSpecs,
} from "../utils/readingHistoryStore";
import { READING_WRITER_INSTRUCTION } from "../utils/readingGeneration";
import { questionSquircleStyle } from "./questionUiStyles";
import { getRandomHistoryXp } from "../utils/historyXp";

const renderSpeakerIcon = (loading) =>
  loading ? (
    <Spinner size="xs" />
  ) : (
    <PiSpeakerHighDuotone style={{ marginLeft: "12px" }} />
  );

/* ---------------------------
   Minimal i18n helper
--------------------------- */
function useT(uiLang = "en") {
  const lang = normalizeSupportLanguage(uiLang, DEFAULT_SUPPORT_LANGUAGE);
  const dict = (translations && translations[lang]) || {};
  const enDict = (translations && translations.en) || {};
  return (key, params) => {
    const raw = (dict[key] ?? enDict[key] ?? "") + "";
    if (!raw) return "";
    if (!params) return raw;
    return raw.replace(/{(\w+)}/g, (_, k) =>
      k in params ? String(params[k]) : `{${k}}`,
    );
  };
}

const uiCopy = (lang, copy) => {
  const normalized = normalizeSupportLanguage(lang, DEFAULT_SUPPORT_LANGUAGE);
  if (copy[normalized]) return copy[normalized];
  if (normalized === "de") return getGermanCopy(copy.en) || copy.en;
  return copy.en;
};

function getStoredAppLanguage(fallback = DEFAULT_SUPPORT_LANGUAGE) {
  if (typeof window === "undefined") return fallback;
  try {
    return normalizeSupportLanguage(
      localStorage.getItem("appLanguage"),
      fallback,
    );
  } catch {
    return fallback;
  }
}

function resolveHistoryUiLanguage(userLanguage) {
  const storedLang = getStoredAppLanguage("");
  const propLang = normalizeSupportLanguage(userLanguage, "");
  if (propLang && (propLang !== DEFAULT_SUPPORT_LANGUAGE || !storedLang)) {
    return propLang;
  }
  return storedLang || propLang || DEFAULT_SUPPORT_LANGUAGE;
}

function getLanguageTextProps(lang, { align = "start" } = {}) {
  const dir = getLanguageDirection(lang, "ltr");
  return {
    dir,
    lang,
    textAlign: align === "center" ? "center" : dir === "rtl" ? "right" : "left",
  };
}

/* ---------------------------
   LLM plumbing (fallback generation, translation, and grading)
--------------------------- */
const RESPONSES_URL = getResponsesUrl();
const MODEL = import.meta.env.VITE_OPENAI_TRANSLATE_MODEL || "gpt-6-luna";

async function callResponses({ model = MODEL, input }) {
  if (simplemodel) {
    try {
      const resp = await simplemodel.generateContent({
        contents: [{ role: "user", parts: [{ text: input }] }],
      });
      const res = await resp.response;
      const text = typeof res?.text === "function" ? res.text() : res?.text;
      if (text && String(text).trim()) {
        return String(text).trim();
      }
    } catch (geminiErr) {
      console.warn("History Gemini callResponses failed, falling back to OpenAI:", geminiErr);
    }
  }

  try {
    const r = await appCheckFetch(RESPONSES_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        model: model || MODEL,
        text: { format: { type: "text" } },
        input,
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
      (Array.isArray(payload?.content) && payload.content[0]?.text) ||
      (Array.isArray(payload?.choices) &&
        (payload.choices[0]?.message?.content || "")) ||
      (typeof payload === "string" ? payload : "");
    return String(text || "");
  } catch {
    return "";
  }
}
function safeParseJSON(text) {
  try {
    return JSON.parse(text);
  } catch {
    const s = text.indexOf("{");
    const e = text.lastIndexOf("}");
    if (s !== -1 && e !== -1 && e > s) {
      try {
        return JSON.parse(text.slice(s, e + 1));
      } catch {}
    }
    return null;
  }
}

async function normalizeLectureTexts({
  targetText,
  supportText,
  targetLang,
  supportLang,
}) {
  const cleanTarget = sanitizeLectureBlock(targetText, targetLang);
  let cleanSupport = sanitizeLectureBlock(supportText, supportLang);

  const shouldTranslateSupport =
    supportLang &&
    supportLang !== targetLang &&
    cleanTarget &&
    (!cleanSupport ||
      normalizeForCompare(cleanSupport) === normalizeForCompare(cleanTarget));

  if (shouldTranslateSupport) {
    const prompt = [
      `Translate the following text from ${LANG_NAME(
        targetLang,
      )} (${targetLang}) into ${LANG_NAME(supportLang)} (${supportLang}).`,
      "Return only the translation in that language without labels, speaker names, or commentary.",
      "",
      cleanTarget,
    ].join("\n");

    const translatedRaw = await callResponses({ model: MODEL, input: prompt });
    const translatedClean = sanitizeLectureBlock(translatedRaw, supportLang);
    if (translatedClean) {
      cleanSupport = translatedClean;
    }
  }

  if (cleanTarget && supportLang === targetLang) {
    cleanSupport = cleanTarget;
  }

  if (!cleanSupport && cleanTarget) {
    cleanSupport = cleanTarget;
  }

  return { cleanTarget, cleanSupport };
}

/* ---------------------------
   User / XP / Settings
--------------------------- */
const LANG_NAME = (code) =>
  ({
    en: "English",
    es: "Spanish",
    pt: "Brazilian Portuguese",
    fr: "French",
    it: "Italian",
    ar: "Egyptian Arabic",
    zh: "Mandarin Chinese",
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

const LANGUAGE_LABELS = {
  en: ["English", "Inglés"],
  es: ["Spanish", "Español"],
  ar: ["Egyptian Arabic", "Arabic", "Árabe egipcio", "العربية المصرية"],
  zh: ["Mandarin Chinese", "Chinese", "Chino mandarín", "普通话中文", "中文"],
  pt: [
    "Portuguese",
    "Portugués",
    "Brazilian Portuguese",
    "Portugués brasileño",
  ],
  fr: ["French", "Francés", "Français", "Francais"],
  it: ["Italian", "Italiano"],
  nl: ["Dutch", "Holandés", "Nederlands"],
  nah: ["Eastern Huasteca Nahuatl", "Náhuatl huasteco oriental"],
  el: ["Greek", "Griego", "Ελληνικά"],
  ru: ["Russian", "Ruso"],
  de: ["German", "Alemán", "Deutsch"],
  pl: ["Polish", "Polaco", "Polski"],
  ga: ["Irish", "Irlandés", "Gaeilge"],
  yua: ["Yucatec Maya", "Maya yucateco", "Maaya t'aan"],
};

const GENERIC_LANGUAGE_PREFIXES = [
  "Target",
  "Support",
  "Translation",
  "Traducción",
  "Translated",
];

const SPECIAL_REGEX_CHARS = new Set([
  ".",
  "*",
  "+",
  "?",
  "^",
  "$",
  "{",
  "}",
  "(",
  ")",
  "|",
  "[",
  "]",
  "\\",
]);
const escapeRegExp = (str) =>
  String(str ?? "")
    .split("")
    .map((ch) => (SPECIAL_REGEX_CHARS.has(ch) ? `\\${ch}` : ch))
    .join("");

function buildLabelTokens(langCode) {
  const baseNames = [
    ...(LANGUAGE_LABELS[langCode] || []),
    LANG_NAME(langCode),
  ].filter(Boolean);
  const tokens = new Set();
  baseNames.forEach((name) => {
    if (!name) return;
    const variants = [name, name.toLowerCase()];
    variants.forEach((variant) => {
      tokens.add(variant);
      tokens.add(`${variant} translation`);
      tokens.add(`${variant} Translation`);
      tokens.add(`${variant} traducción`);
      tokens.add(`${variant} Traducción`);
    });
  });
  GENERIC_LANGUAGE_PREFIXES.forEach((prefix) => {
    tokens.add(prefix);
    baseNames.forEach((name) => {
      tokens.add(`${prefix} (${name})`);
      tokens.add(`${prefix} ${name}`);
      tokens.add(`${name} ${prefix.toLowerCase()}`);
    });
  });
  return Array.from(tokens).filter(Boolean);
}

function stripLineLabel(text, langCode) {
  if (!text) return "";
  const tokens = buildLabelTokens(langCode);
  let output = text.trim();
  if (tokens.length) {
    const pattern = new RegExp(
      `^(?:${tokens
        .map((token) => escapeRegExp(token))
        .join("|")})\\s*[:\\-–—]\\s*`,
      "i",
    );
    output = output.replace(pattern, "").trim();
  }
  output = output
    .replace(/^\[\s*/, "")
    .replace(/\s*\]$/, "")
    .trim();
  output = output.replace(/^[•·\-–—]+\s*/, "").trim();
  return output;
}

function sanitizeLectureBlock(text, langCode) {
  if (!text) return "";
  const cleaned = text
    .split(/\n+/)
    .map((line) => stripLineLabel(line, langCode))
    .map((line) => stripSpeakerPrefix(line))
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  return stripMetaNarratorPreamble(cleaned);
}

const normalizeForCompare = (text) =>
  (text || "").replace(/\s+/g, " ").trim().toLowerCase();

const strongNpub = (user) =>
  (
    user?.id ||
    user?.local_npub ||
    (typeof window !== "undefined" ? localStorage.getItem("local_npub") : "") ||
    ""
  ).trim();

function useSharedProgress(preparation = null) {
  const user = useUserStore((s) => s.user);
  const npub = strongNpub(user);
  const hasStoreProgress = Boolean(
    user?.progress && typeof user.progress === "object",
  );
  const initialSupportLang = normalizeSupportLanguage(
    user?.progress?.supportLang === "bilingual"
      ? user?.appLanguage
      : user?.progress?.supportLang || user?.appLanguage,
    getStoredAppLanguage(DEFAULT_SUPPORT_LANGUAGE),
  );
  const [xp, setXp] = useState(0);
  const [progress, setProgress] = useState(() => ({
    level: "beginner",
    targetLang: "es",
    supportLang: initialSupportLang,
    showTranslations: true,
    voice: getPreferredTTSVoice(),
    ...(preparation ? { ...preparation.user?.progress, targetLang: preparation.targetLang, supportLang: preparation.supportLang } : {}),
  }));
  const [isLoading, setIsLoading] = useState(!preparation);

  useEffect(() => {
    if (!hasStoreProgress) return;
    const p = user.progress || {};
    const supportFallback = normalizeSupportLanguage(
      user?.appLanguage,
      getStoredAppLanguage(DEFAULT_SUPPORT_LANGUAGE),
    );
    const targetLang = isSupportedPracticeLanguage(p.targetLang)
      ? normalizePracticeLanguage(p.targetLang, DEFAULT_TARGET_LANGUAGE)
      : DEFAULT_TARGET_LANGUAGE;
    const langXp = getLanguageXp(p, targetLang);

    setXp(Number.isFinite(langXp) ? langXp : 0);
    setProgress({
      level: p.level || "beginner",
      targetLang,
      supportLang:
        p.supportLang === "bilingual"
          ? "bilingual"
          : normalizeSupportLanguage(p.supportLang, supportFallback),
      showTranslations:
        typeof p.showTranslations === "boolean" ? p.showTranslations : true,
      voice: getPreferredTTSVoice(),
    });
    setIsLoading(false);
  }, [hasStoreProgress, user?.progress, user?.appLanguage]);

  useEffect(() => {
    if (!npub) {
      setIsLoading(false);
      return;
    }
    if (hasStoreProgress) return;

    if (!preparation) setIsLoading(true);
    const ref = doc(database, "users", npub);
    const unsub = onSnapshot(ref, (snap) => {
      const data = snap.exists() ? snap.data() : {};
      const p = data?.progress || {};
      const supportFallback = normalizeSupportLanguage(
        data?.appLanguage,
        getStoredAppLanguage(DEFAULT_SUPPORT_LANGUAGE),
      );
      const targetLang = isSupportedPracticeLanguage(p.targetLang)
        ? normalizePracticeLanguage(p.targetLang, DEFAULT_TARGET_LANGUAGE)
        : DEFAULT_TARGET_LANGUAGE;
      const langXp = getLanguageXp(p, targetLang);

      setXp(Number.isFinite(langXp) ? langXp : 0);
      setProgress({
        level: p.level || "beginner",
        targetLang,
        supportLang:
          p.supportLang === "bilingual"
            ? "bilingual"
            : normalizeSupportLanguage(p.supportLang, supportFallback),
        showTranslations:
          typeof p.showTranslations === "boolean" ? p.showTranslations : true,
        voice: getPreferredTTSVoice(),
      });
      setIsLoading(false);
    });
    return () => unsub();
  }, [npub, preparation, hasStoreProgress]);

  const levelNumber = Math.floor(xp / 100) + 1;
  const progressPct = Math.min(100, xp % 100);
  return { xp, levelNumber, progressPct, progress, npub, isLoading };
}

/* ---------------------------
   Difficulty + Prompts
--------------------------- */
function difficultyHint(cefrLevel, targetLang, curriculumCefrLevel) {
  return `${getCEFRPromptHint(cefrLevel)} Live performance memory: ${JSON.stringify(
    generationPerformanceContextFor(useUserStore.getState().user, targetLang, { curriculumCefrLevel }),
  )}. Adapt complexity while preserving the reading topic.`;
}

function tutorialReadingDirective(targetLanguage) {
  return `
TUTORIAL READING - FIXED ABSOLUTE-BEGINNER WELCOME:
- Write exactly four short sentences with these meanings, in this order:
  1. "Hello, good morning."
  2. "My name is Piyali."
  3. "How are you?"
  4. "Excited to learn how to speak ${targetLanguage}?"
- Translate and phrase them naturally in ${targetLanguage}; do not leave any English or a <language> placeholder
- Keep the name "Piyali" unchanged
- Do not add a dialogue, farewell, explanation, cultural context, or extra sentence
- This is for a learner before A1`;
}

// Seed: FIRST lecture based on lesson content
function buildSeedLecturePrompt({
  targetLang,
  supportLang,
  cefrLevel,
  lessonContent = null,
}) {
  const TARGET = LANG_NAME(targetLang);
  const SUPPORT = LANG_NAME(supportLang);
  const diff = lessonContent?.isGoal ? focusedLessonPrompt(lessonContent) : difficultyHint(cefrLevel, targetLang, lessonContent?.cefrLevel);
  const specs = getReadingLevelSpecs(cefrLevel);

  const isTutorial = lessonContent?.topic === "tutorial";
  const isAdaptiveTutorial = Boolean(lessonContent?.tutorialPracticeLevel);
  const topicText = isTutorial
    ? "a first welcome for a language learner"
    : lessonContent?.topic ||
      lessonContent?.scenario ||
      "daily life and communication";
  const promptText = lessonContent?.prompt || "";
  const tutorialDirective = isTutorial
    ? tutorialReadingDirective(TARGET)
    : "";
  const curriculumPromptContext = [
    buildCurriculumPromptContext(lessonContent?.curriculumContext, {
      mode: "reading",
      includeExamples: false,
    }),
    focusedLessonPrompt(lessonContent),
  ]
    .filter(Boolean)
    .join("\n");

  return `
Write an engaging, realistic reading comprehension passage in ${TARGET} for a ${cefrLevel} learner.
Topic: ${topicText}. ${promptText}.${tutorialDirective}
${curriculumPromptContext}

Content requirements:
${isTutorial ? "- Exactly the four sentences specified above" : isAdaptiveTutorial ? `- Four to six connected sentences at CEFR ${cefrLevel}; this is a brief introduction to reading mode.` : `- Length: ${specs.wordCount} (${specs.sentenceCount}). Sentence length: ${specs.sentenceLength}. Minimum 100 words, increasing up to 300 words based on proficiency level.`}
${isTutorial ? "- Preserve their meaning and order" : `- Level: ${diff}. Write natural connected reading prose (not a dialogue script or speaker labels).`}
- Ground the text in everyday situations and authentic vocabulary related to ${topicText}.

Include:
- A concise title (<= 60 chars) in ${TARGET}
- Reading passage body in ${TARGET}
- 3 concise bullet takeaways in ${SUPPORT}

Return JSON ONLY:
{
  "title": "<short title in ${TARGET}>",
  "target": "<passage body in ${TARGET}>",
  "takeaways": ["<3 bullets in ${SUPPORT}>"]
}
`.trim();
}

// General progression (after seed), based on prior titles
function buildLecturePrompt({
  previousTitles,
  targetLang,
  supportLang,
  cefrLevel,
  lessonContent = null,
}) {
  const TARGET = LANG_NAME(targetLang);
  const SUPPORT = LANG_NAME(supportLang);
  const diff = lessonContent?.isGoal ? focusedLessonPrompt(lessonContent) : difficultyHint(cefrLevel, targetLang, lessonContent?.cefrLevel);
  const specs = getReadingLevelSpecs(cefrLevel);
  const prev =
    previousTitles && previousTitles.length
      ? previousTitles.map((t) => `- ${t}`).join("\n")
      : "(none yet)";

  const isTutorial = lessonContent?.topic === "tutorial";
  const isAdaptiveTutorial = Boolean(lessonContent?.tutorialPracticeLevel);
  const topicText = isTutorial
    ? "a first welcome for a language learner"
    : lessonContent?.topic ||
      lessonContent?.scenario ||
      "daily life and communication";
  const promptText = lessonContent?.prompt || "";
  const tutorialDirective = isTutorial
    ? tutorialReadingDirective(TARGET)
    : "";
  const curriculumPromptContext = [
    buildCurriculumPromptContext(lessonContent?.curriculumContext, {
      mode: "reading",
      includeExamples: false,
    }),
    focusedLessonPrompt(lessonContent),
  ]
    .filter(Boolean)
    .join("\n");

  return `
Write a fresh, engaging reading comprehension passage in ${TARGET} for a ${cefrLevel} learner.
Topic: ${topicText}. ${promptText}.${tutorialDirective}
${curriculumPromptContext}

previous_titles:
${prev}

Content requirements:
${isTutorial ? "- Exactly the four sentences specified above" : isAdaptiveTutorial ? `- Four to six connected sentences at CEFR ${cefrLevel}; this is a brief introduction to reading mode.` : `- Length: ${specs.wordCount} (${specs.sentenceCount}). Sentence length: ${specs.sentenceLength}. Minimum 100 words, increasing up to 300 words based on proficiency level.`}
${isTutorial ? "- Preserve their meaning and order" : `- Level: ${diff}. Write natural connected reading prose (not a dialogue script or speaker labels).`}
- Choose a fresh everyday situation related to ${topicText}.

Include:
- A concise title (<= 60 chars) in ${TARGET}
- Reading passage body in ${TARGET}
- 3 concise bullet takeaways in ${SUPPORT}

Return JSON ONLY:
{
  "title": "<short title in ${TARGET}>",
  "target": "<passage body in ${TARGET}>",
  "takeaways": ["<3 bullets in ${SUPPORT}>"]
}
`.trim();
}

/* ---------------------------
   TTS helpers
--------------------------- */

/**
 * Split text into sentences by splitting on sentence-ending punctuation
 * followed by whitespace. Keeps the punctuation attached to each sentence.
 */
function splitIntoSentences(text) {
  if (!text) return [];
  // Match runs of text ending with sentence-ending punctuation
  const result = text.match(/[^.!?。！？]*[.!?。！？]+/g);
  if (!result) return text.trim() ? [text.trim()] : [];
  const joined = result.join("");
  const remainder = text.slice(joined.length).trim();
  if (remainder) result.push(remainder);
  return result.map((s) => s.trim()).filter(Boolean);
}
const BCP47 = {
  es: { tts: "es-MX" },
  en: { tts: "en-US" },
  ar: { tts: "ar-EG" },
  zh: { tts: "zh-CN" },
  pt: { tts: "pt-BR" },
  fr: { tts: "fr-FR" },
  it: { tts: "it-IT" },
  ja: { tts: "ja-JP" },
  nl: { tts: "nl-NL" },
  nah: { tts: "es-MX" },
  ru: { tts: "ru-RU" },
  de: { tts: "de-DE" },
  el: { tts: "el-GR" },
  yua: { tts: "es-MX" },
};

/* ---------------------------
   Gemini stream helpers
--------------------------- */
function textFromChunk(chunk) {
  try {
    if (!chunk) return "";
    if (typeof chunk.text === "function") return chunk.text() || "";
    if (typeof chunk.text === "string") return chunk.text;
    const cand = chunk.candidates?.[0];
    if (cand?.content?.parts?.length) {
      return cand.content.parts.map((p) => p.text || "").join("");
    }
  } catch {}
  return "";
}

const REVIEW_QUESTION_TYPES = ["text", "fill", "mc"];

function randomReviewQuestionType() {
  return REVIEW_QUESTION_TYPES[
    Math.floor(Math.random() * REVIEW_QUESTION_TYPES.length)
  ];
}

function normalizeReviewQuestion(candidate, expectedType = "") {
  const type = REVIEW_QUESTION_TYPES.includes(expectedType)
    ? expectedType
    : REVIEW_QUESTION_TYPES.includes(candidate?.questionType)
      ? candidate.questionType
      : REVIEW_QUESTION_TYPES.includes(candidate?.type)
        ? candidate.type
        : "";
  const question = String(
    candidate?.question || candidate?.sentence || "",
  ).trim();
  const answer = String(candidate?.answer || "").trim();

  if (!type || !question || !answer) return null;
  if (type === "fill" && !question.includes("___")) return null;

  if (type === "mc") {
    const options = Array.isArray(candidate?.options)
      ? candidate.options
          .map((option) => String(option || "").trim())
          .filter(Boolean)
      : [];
    const matchingAnswer = options.find(
      (option) => normalizeForCompare(option) === normalizeForCompare(answer),
    );
    const distinctOptions = new Set(options.map(normalizeForCompare));
    if (
      options.length !== 4 ||
      distinctOptions.size !== 4 ||
      !matchingAnswer
    ) {
      return null;
    }
    return { type, question, options, answer: matchingAnswer };
  }

  return { type, question, answer };
}

function streamingReviewQuestionProtocol(questionType, supportLang) {
  const SUPPORT = LANG_NAME(supportLang);
  const shared = [
    `Generate the review question in ${SUPPORT}.`,
    "Base it only on the completed target-language passage.",
    "Keep it to one short sentence and do not quote the passage.",
  ];

  if (questionType === "fill") {
    return [
      ...shared,
      'Emit one line: {"type":"review_question","questionType":"fill","question":"<short original question containing ___>","answer":"<missing word or short phrase>"}',
      'The question must contain exactly one "___", and its answer must be clearly derivable from the passage.',
    ];
  }

  if (questionType === "mc") {
    return [
      ...shared,
      'Emit one line: {"type":"review_question","questionType":"mc","question":"<comprehension question>","options":["<option 1>","<option 2>","<option 3>","<option 4>"],"answer":"<exact text of the correct option>"}',
      "Provide exactly four plausible, distinct options and copy the correct option text exactly into answer.",
    ];
  }

  return [
    ...shared,
    'Emit one line: {"type":"review_question","questionType":"text","question":"<comprehension question>","answer":"<short correct answer>"}',
    "The answer must be a short phrase that a reasonable reader can derive from the passage.",
  ];
}

function buildStreamingPrompt({
  isFirst,
  previousTitles,
  targetLang,
  supportLang,
  cefrLevel,
  reviewQuestionType,
  lessonContent = null,
}) {
  const TARGET = LANG_NAME(targetLang);
  const SUPPORT = LANG_NAME(supportLang);
  const diff = lessonContent?.isGoal ? focusedLessonPrompt(lessonContent) : difficultyHint(cefrLevel, targetLang, lessonContent?.cefrLevel);
  const specs = getReadingLevelSpecs(cefrLevel);
  const prev =
    previousTitles && previousTitles.length
      ? previousTitles.map((t) => `- ${t}`).join("\n")
      : "(none yet)";

  const isTutorial = lessonContent?.topic === "tutorial";
  if (isTutorial) {
    return [
      `You are creating the first reading activity for an absolute-beginner ${TARGET} learner.`,
      tutorialReadingDirective(TARGET),
      "",
      "CRITICAL LANGUAGE REQUIREMENTS:",
      `- Write the title and four target sentences in ${TARGET} ONLY.`,
      `- Write takeaways in ${SUPPORT} ONLY.`,
      "",
      "OUTPUT PROTOCOL — NDJSON (one compact JSON object per line):",
      `1) {"type":"title","text":"<a simple welcome title in ${TARGET}>"}`,
      `2) Emit exactly four {"type":"target","text":"<one specified sentence in ${TARGET}>"} lines.`,
      `3) Emit exactly three {"type":"takeaway","text":"<a very short beginner takeaway in ${SUPPORT}>"} lines.`,
      ...streamingReviewQuestionProtocol(reviewQuestionType, supportLang),
      '4) Finally emit {"type":"done"}',
    ].join("\n");
  }

  if (lessonContent?.tutorialPracticeLevel) {
    return [
      `Create the first reading activity for a CEFR ${cefrLevel} ${TARGET} learner.`,
      `Write four to six connected sentences about ${lessonContent.topic}. ${lessonContent.prompt || ""}`,
      `Use natural CEFR ${cefrLevel} language, with a concise title and exactly three short takeaways in ${SUPPORT}.`,
      `Write title and target sentences ONLY in ${TARGET}; takeaways ONLY in ${SUPPORT}.`,
      "OUTPUT PROTOCOL — NDJSON (one compact JSON object per line):",
      `1) {"type":"title","text":"<title in ${TARGET}>"}`,
      `2) Emit four to six {"type":"target","text":"<one sentence in ${TARGET}>"} lines.`,
      `3) Emit exactly three {"type":"takeaway","text":"<takeaway in ${SUPPORT}>"} lines.`,
      ...streamingReviewQuestionProtocol(reviewQuestionType, supportLang),
      '4) Finally emit {"type":"done"}',
    ].join("\n");
  }

  const topicText =
    lessonContent?.topic ||
    lessonContent?.scenario ||
    "daily life and communication";
  const promptText = lessonContent?.prompt || "";
  const curriculumPromptContext = [
    buildCurriculumPromptContext(lessonContent?.curriculumContext, {
      mode: "reading",
      includeExamples: false,
    }),
    focusedLessonPrompt(lessonContent),
  ]
    .filter(Boolean)
    .join("\n");

  const freshContext = !isFirst && previousTitles.length
    ? `previous_titles:\n${prev}\nWrite about a fresh everyday situation related to ${topicText}.`
    : `Write an authentic everyday reading passage about ${topicText}.`;

  return [
    `You are writing an engaging, level-appropriate reading comprehension text in ${TARGET} for a ${cefrLevel} language learner.`,
    `Topic: ${topicText}. ${promptText}`,
    curriculumPromptContext,
    freshContext,
    "",
    "GUIDELINES:",
    `- Write natural, cohesive reading prose (minimum 100 words, increasing up to 300 words based on proficiency level) for the learner to practice reading.`,
    `- Length: ${specs.wordCount} (${specs.sentenceCount}). Sentence length: ${specs.sentenceLength}.`,
    `- Difficulty: ${diff}. Use authentic, natural vocabulary appropriate for ${cefrLevel}.`,
    `- Continuous single-author prose: write natural reading text (no dialogue scripts, interviews, or speaker labels like 'A:', 'B:').`,
    "",
    "LANGUAGE REQUIREMENTS:",
    `- Title and reading passage sentences MUST be in ${TARGET} ONLY.`,
    `- Takeaways and comprehension question MUST be in ${SUPPORT} ONLY.`,
    "",
    "OUTPUT PROTOCOL — NDJSON (one compact JSON object per line):",
    `1) {"type":"title","text":"<concise title in ${TARGET} (<=60 chars)>"} (emit once, first)`,
    `2) Emit the reading passage sentence-by-sentence in ${TARGET}: {"type":"target","text":"<one sentence>"}`,
    `3) Emit exactly three takeaways (bullets) in ${SUPPORT}: {"type":"takeaway","text":"<concise takeaway>"} (3 lines)`,
    ...streamingReviewQuestionProtocol(reviewQuestionType, supportLang),
    '4) Finally emit {"type":"done"}',
    "",
    "STRICT PROTOCOL RULES:",
    "- Output ONLY valid JSON objects, one per line (NDJSON). No markdown fences, no commentary.",
    "- Start immediately with the title line.",
  ].filter(Boolean).join("\n");
}

/* ---------------------------
   Speech format grading helpers
--------------------------- */
const SPEECH_CRITERIA = [
  { key: "accuracy", en: "Accuracy", es: "Precisión", it: "Precisione", fr: "Précision", de: "Genauigkeit", ja: "正確さ", hi: "शुद्धता", ar: "الدقة", zh: "准确性", pt: "Precisão" },
  { key: "completeness", en: "Completeness", es: "Completitud", it: "Completezza", fr: "Complétude", de: "Vollständigkeit", ja: "完全性", hi: "पूर्णता", ar: "الاكتمال", zh: "完整性", pt: "Completude" },
  { key: "pronunciation", en: "Pronunciation", es: "Pronunciación", it: "Pronuncia", fr: "Prononciation", de: "Aussprache", ja: "発音", hi: "उच्चारण", ar: "النطق", zh: "发音", pt: "Pronúncia" },
  { key: "fluency", en: "Fluency", es: "Fluidez", it: "Fluidità", fr: "Fluidité", de: "Flüssigkeit", ja: "流暢さ", hi: "प्रवाह", ar: "الطلاقة", zh: "流利度", pt: "Fluência" },
  { key: "confidence", en: "Confidence", es: "Confianza", it: "Sicurezza", fr: "Confiance", de: "Sicherheit", ja: "自信", hi: "आत्मविश्वास", ar: "الثقة", zh: "自信度", pt: "Confiança" },
  { key: "comprehension", en: "Comprehension", es: "Comprensión", it: "Comprensione", fr: "Compréhension", de: "Verständnis", ja: "理解", hi: "समझ", ar: "الفهم", zh: "理解力", pt: "Compreensão" },
];

function speechScoreColor(score) {
  if (score >= 8) return "green";
  if (score >= 6) return "teal";
  if (score >= 4) return "yellow";
  return "purple";
}

/* ---------------------------
   Component
--------------------------- */
export default function History({
  userLanguage = "en",
  lesson = null,
  lessonContent = null,
  onSkip = null,
  lessonEarnedXp = 0,
}) {
  const uiLang = useMemo(
    () => resolveHistoryUiLanguage(userLanguage),
    [userLanguage],
  );
  const t = useT(uiLang);
  const user = useUserStore((s) => s.user);
  const preparedQuestion = usePreparedLessonQuestion("reading", lesson);
  const playSound = useSoundSettings((s) => s.playSound);
  const themeMode = useThemeStore((s) => s.themeMode);
  const isLightTheme = themeMode === "light";
  const paperText = "#4a3727";
  const paperHeading = "#5a4736";
  const paperMuted = "#7c6955";
  const paperPanelBg = "rgba(255, 250, 241, 0.96)";
  const paperPanelBgSoft = "rgba(242, 234, 220, 0.9)";
  const paperPanelBgRaised = "rgba(247, 240, 229, 0.98)";
  const paperPanelBorder = "rgba(185, 156, 118, 0.34)";
  const paperPanelShadow = "0 16px 34px rgba(97, 74, 47, 0.14)";
  const paperSecondaryButtonHoverBg = "rgba(245, 236, 222, 0.98)";
  const paperSuccessBg =
    "linear-gradient(135deg, rgba(231, 246, 233, 0.96), rgba(249, 243, 233, 0.95))";
  const speechAccentMap = isLightTheme
    ? {
        green: "#358f67",
        teal: "#2f8f88",
        yellow: "#a87318",
        purple: "#8d63c7",
      }
    : {
        green: "#48BB78",
        teal: "#38B2AC",
        yellow: "#ECC94B",
        purple: "#B794F4",
      };

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, []);

  const { progress, npub, isLoading } = useSharedProgress(preparedQuestion.ticket?.context);

  // Lesson progress (mirrors Vocabulary / GrammarBook pattern)
  const lessonXpGoal = lesson?.xpReward || 0;
  const normalizedLessonEarnedXp = Math.max(
    0,
    Number(lessonEarnedXp) || 0,
  );
  const lessonProgressPct =
    lessonXpGoal > 0
      ? Math.min(100, (normalizedLessonEarnedXp / lessonXpGoal) * 100)
      : 0;
  const lessonProgress =
    lesson && !lesson.isTutorial && lessonXpGoal > 0
      ? {
          pct: lessonProgressPct,
          earned: Math.min(normalizedLessonEarnedXp, lessonXpGoal),
          total: lessonXpGoal,
          label: t("vocab_lesson_progress"),
        }
      : null;

  const targetLang = normalizePracticeLanguage(
    progress.targetLang,
    DEFAULT_TARGET_LANGUAGE,
  );

  // Repair/ephemeral lessons carry an explicit CEFR level; regular path lessons
  // can still derive it from their level-coded id.
  const curriculumCefrLevel =
    lesson?.cefrLevel ||
    lessonContent?.cefrLevel ||
    (lesson?.id
      ? extractCEFRLevel(lesson.id)
      : getUserProficiencyLevel(progress, targetLang));
  const cefrLevel = preparedQuestion.ticket?.options.cefrLevel || (lesson?.isFinalQuiz || lessonContent?.topic === "tutorial" || lessonContent?.tutorialPracticeLevel || lessonContent?.isGoal || lessonContent?.isRepair
    ? curriculumCefrLevel
    : practiceLevelForElo(eloForUser(user, targetLang)));

  // Track lesson content changes to auto-trigger generation
  const lessonContentKey = useMemo(
    () => JSON.stringify(lessonContent || null),
    [lessonContent],
  );
  const lastLessonContentKeyRef = useRef(null);

  // ---- Dedup & concurrency guards ----
  const generatingRef = useRef(false); // synchronous mutex to stop double invokes

  const supportLang =
    progress.supportLang === "bilingual"
      ? normalizeSupportLanguage(uiLang, DEFAULT_SUPPORT_LANGUAGE)
      : normalizeSupportLanguage(progress.supportLang, DEFAULT_SUPPORT_LANGUAGE);
  const showTranslations = progress.showTranslations !== false;
  const targetTextProps = getLanguageTextProps(targetLang);
  const supportTextProps = getLanguageTextProps(supportLang);

  const localizedLangName = (code) =>
    ({
      en: t("language_en"),
      es: t("language_es"),
      ar: t("language_ar"),
      pt: t("language_pt"),
      fr: t("language_fr"),
      it: t("language_it"),
      nl: t("language_nl"),
      nah: t("language_nah"),
      ja: t("language_ja"),
      ru: t("language_ru"),
      de: t("language_de"),
      el: t("language_el"),
      pl: t("language_pl"),
      ga: t("language_ga"),
      yua: t("language_yua"),
    })[code] || code;

  const targetDisplay = localizedLangName(targetLang);
  const supportDisplay = localizedLangName(supportLang);

  const isTutorial = lessonContent?.topic === "tutorial";

  // List
  const [lectures, setLectures] = useState([]);
  const [activeId, setActiveId] = useState(null);

  // Generate state
  const [isGenerating, setIsGenerating] = useState(false);

  // Reading state
  const [isReadingTarget, setIsReadingTarget] = useState(false);
  const [isSynthesizingTarget, setIsSynthesizingTarget] = useState(false);
  // Sentence-level TTS highlighting
  const [activeSentenceIndex, setActiveSentenceIndex] = useState(-1);

  // Refs for audio
  const currentAudioRef = useRef(null);

  // Review question state
  // reviewQuestion shape: { type: "text"|"fill"|"mc", question: string,
  //   answer: string, blank?: string, options?: string[] }
  const [reviewQuestion, setReviewQuestion] = useState(null);
  const [reviewAnswer, setReviewAnswer] = useState("");
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [reviewCorrect, setReviewCorrect] = useState(null);
  const [isGeneratingQuestion, setIsGeneratingQuestion] = useState(false);
  const questionFallbackAttemptedRef = useRef(new Set());
  const [isCheckingAnswer, setIsCheckingAnswer] = useState(false);
  const [explanationText, setExplanationText] = useState("");
  const [isLoadingExplanation, setIsLoadingExplanation] = useState(false);
  const [showReviewKeyboard, setShowReviewKeyboard] = useState(false);

  // Speech format state
  const [reviewFormat, setReviewFormat] = useState(null); // "question" | "speech"
  const [speechTranscript, setSpeechTranscript] = useState("");
  const [speechFeedback, setSpeechFeedback] = useState(null);
  const [isGradingSpeech, setIsGradingSpeech] = useState(false);
  const [speechSubmitted, setSpeechSubmitted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeechFinalizing, setIsSpeechFinalizing] = useState(false);
  const [speechRecordingError, setSpeechRecordingError] = useState(null);
  const speechRecRef = useRef(null);
  const [lineTranslationsByLecture, setLineTranslationsByLecture] = useState(
    {},
  );
  const [translationsVisibleByLecture, setTranslationsVisibleByLecture] =
    useState({});
  const [isTranslatingLecture, setIsTranslatingLecture] = useState(false);

  const showReviewKeyboardButton = isBetaPracticeLanguage(targetLang);

  const handleReviewKeyboardInput = useCallback((key) => {
    if (key === "BACKSPACE") {
      setReviewAnswer((prev) => prev.slice(0, -1));
    } else {
      setReviewAnswer((prev) => prev + key);
    }
  }, []);

  // Browser SpeechRecognition support
  const hasSpeechRecognition =
    typeof window !== "undefined" &&
    !!(window.SpeechRecognition || window.webkitSpeechRecognition);

  // Voice mode: while the screen's own mic records the learner reading, the
  // voice stays quiet and deaf (it must not answer the reading as talk).
  const voiceMicHoldRef = useRef(null);
  function releaseVoiceMicHold() {
    const release = voiceMicHoldRef.current;
    voiceMicHoldRef.current = null;
    release?.();
  }

  function startListening() {
    const SpeechRec =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;
    stopSpeech();
    noteHandsFreeAudioTap("Start mic");
    releaseVoiceMicHold();
    speechRecRef.current?.dispose();
    setSpeechTranscript("");
    setSpeechRecordingError(null);
    // SpeechRecognition also captures mic audio — ensure the audio session
    // allows capture, otherwise mobile Safari rejects it under "playback".
    try {
      if (typeof navigator !== "undefined" && navigator.audioSession &&
          navigator.audioSession.type !== "play-and-talk") {
        navigator.audioSession.type = "play-and-talk";
      }
    } catch {
      // Best-effort; recognition will surface real failures.
    }
    const recorder = createReadingSpeechRecorder({
      Recognition: SpeechRec,
      singleUtterance: /Android/i.test(navigator.userAgent || ""),
      onTranscript: setSpeechTranscript,
      onState: (state) => {
        setIsListening(state === "listening");
        setIsSpeechFinalizing(state === "stopping");
        if (state === "idle") releaseVoiceMicHold();
      },
      onError: (error) => setSpeechRecordingError(getSpeechPracticeErrorFeedback(error, t)),
    });
    speechRecRef.current = recorder;
    recorder.start(BCP47[targetLang]?.tts || "es-MX");
    // After start(): its internal reset reports "idle" before "listening".
    voiceMicHoldRef.current = holdHandsFreeMic();
  }

  function stopListening() {
    speechRecRef.current?.stop();
  }

  function cancelListening() {
    speechRecRef.current?.cancel();
    speechRecRef.current = null;
    const releaseMic = voiceMicHoldRef.current;
    voiceMicHoldRef.current = null;
    releaseMic?.();
  }

  function startOverSpeech() {
    cancelListening();
    setSpeechTranscript("");
    setSpeechRecordingError(null);
  }

  useEffect(() => {
    const cancelHiddenCapture = () => { if (document.hidden) cancelListening(); };
    document.addEventListener("visibilitychange", cancelHiddenCapture);
    return () => {
      document.removeEventListener("visibilitychange", cancelHiddenCapture);
      speechRecRef.current?.dispose();
      voiceMicHoldRef.current?.();
      voiceMicHoldRef.current = null;
    };
  }, []);

  useEffect(() => {
    cancelListening();
  }, [targetLang]);


  // Returns the translation lines that end up on screen ([] if none), so the
  // voice can press Translate and read what appeared.
  async function translateLectureLines() {
    if (!viewLecture?.id || !targetSentences.length || isTranslatingLecture)
      return [];

    const existingLines = lineTranslationsByLecture[viewLecture.id] || [];
    if (existingLines.length) return existingLines;
    let shownLines = [];

    setIsTranslatingLecture(true);
    setTranslationsVisibleByLecture((prev) => ({
      ...prev,
      [viewLecture.id]: true,
    }));
    setLineTranslationsByLecture((prev) => ({
      ...prev,
      [viewLecture.id]: Array(targetSentences.length).fill(""),
    }));

    let receivedCount = 0;
    const nextLines = Array(targetSentences.length).fill("");
    let lineBuffer = "";

    const applyLine = (rawLine) => {
      if (receivedCount >= targetSentences.length) return;
      const clean = String(rawLine || "")
        .replace(/^\s*\d+[\).:-]\s*/, "")
        .trim();
      if (!clean) return;
      nextLines[receivedCount] = clean;
      receivedCount += 1;
      setLineTranslationsByLecture((prev) => ({
        ...prev,
        [viewLecture.id]: [...nextLines],
      }));
    };

    try {
      const prompt = [
        `Translate each sentence below from ${LANG_NAME(targetLang)} (${targetLang}) into ${LANG_NAME(supportLang)} (${supportLang}).`,
        "Output plain text only.",
        `Return exactly ${targetSentences.length} lines.`,
        "Each line must be only the translation for the matching sentence index.",
        "No numbering, labels, markdown, or commentary.",
        "",
        "Sentences:",
        ...targetSentences.map((sentence, i) => `${i + 1}. ${sentence}`),
      ].join("\n");

      const resp = await simplemodel.generateContentStream({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      });

      for await (const chunk of resp.stream) {
        const chunkText = textFromChunk(chunk);
        if (!chunkText) continue;
        lineBuffer += chunkText;
        const segments = lineBuffer.split(/\r?\n/);
        lineBuffer = segments.pop() || "";
        for (const line of segments) applyLine(line);
      }

      if (lineBuffer.trim()) applyLine(lineBuffer);
      shownLines = [...nextLines];

      if (
        !(receivedCount === targetSentences.length && nextLines.every(Boolean))
      ) {
        const supportFallback = splitIntoSentences(viewLecture.support || "");
        if (supportFallback.length === targetSentences.length) {
          shownLines = supportFallback;
          setLineTranslationsByLecture((prev) => ({
            ...prev,
            [viewLecture.id]: supportFallback,
          }));
        } else {
          shownLines = [];
          setLineTranslationsByLecture((prev) => {
            const copy = { ...prev };
            delete copy[viewLecture.id];
            return copy;
          });
          setTranslationsVisibleByLecture((prev) => ({
            ...prev,
            [viewLecture.id]: false,
          }));
        }
      }
    } catch {
      const supportFallback = splitIntoSentences(viewLecture.support || "");
      if (supportFallback.length === targetSentences.length) {
        shownLines = supportFallback;
        setLineTranslationsByLecture((prev) => ({
          ...prev,
          [viewLecture.id]: supportFallback,
        }));
      } else {
        shownLines = [];
        setLineTranslationsByLecture((prev) => {
          const copy = { ...prev };
          delete copy[viewLecture.id];
          return copy;
        });
      }
    } finally {
      setIsTranslatingLecture(false);
    }
    return shownLines.filter(Boolean);
  }

  // streaming draft lecture (local only while generating)
  const [generationError, setGenerationError] = useState(false);
  const [draftLecture, setDraftLecture] = useState(null); // {title,target,support,takeaways[]}

  // refs for auto-scroll (mobile + desktop lists)

  // Auto-generate lecture when component mounts with no lectures
  useEffect(() => {
    // Wait for progress data to load before generating content
    if (!npub || isLoading || isGenerating || generatingRef.current) return;
    // Avoid double-generation when a lesson-provided prompt is present;
    // the lessonContent effect will trigger its own generation path.
    if (lectures.length === 0 && !draftLecture && !lessonContent) {
      // Don't set activeId when auto-generating first lecture
      setActiveId(null);
      generateNextLectureGeminiStream();
    }
  }, [npub, lectures.length, isLoading]); // eslint-disable-line

  // Auto-generate a fresh lecture whenever lesson content changes (lesson mode)
  useEffect(() => {
    if (!npub || isLoading || isGenerating || generatingRef.current) return;
    if (!lessonContentKey) return;

    if (lastLessonContentKeyRef.current !== lessonContentKey) {
      lastLessonContentKeyRef.current = lessonContentKey;
      setActiveId(null);
      setDraftLecture(null);
      generateNextLectureGeminiStream();
    }
  }, [npub, isLoading, isGenerating, lessonContentKey]);

  const activeLecture = useMemo(
    () => lectures.find((l) => l.id === activeId) || null,
    [lectures, activeId],
  );

  // Which lecture to show in the main pane (draft while streaming, else saved)
  const viewLecture = draftLecture || activeLecture;
  const targetSentences = useMemo(
    () => splitIntoSentences(viewLecture?.target || ""),
    [viewLecture?.target],
  );
  const lineTranslations = viewLecture?.id
    ? lineTranslationsByLecture[viewLecture.id] || []
    : [];
  const isTranslationVisible = viewLecture?.id
    ? translationsVisibleByLecture[viewLecture.id] === true
    : false;

  // Reset reading when switching lecture or when draft toggles
  useEffect(() => {
    stopSpeech();
  }, [activeId, draftLecture]); // eslint-disable-line

  // quick duplicate detector against the most recent saved lecture (same title+target within 15s)
  const isDuplicateOfLast = (titleStr, targetStr) => {
    const norm = (s) => (s || "").replace(/\s+/g, " ").trim().toLowerCase();
    const last = lectures[lectures.length - 1];
    if (!last) return false;
    const within15s = Date.now() - (last.createdAtClient || 0) < 15000;
    return (
      within15s &&
      norm(last.title) === norm(titleStr) &&
      norm(last.target) === norm(targetStr)
    );
  };

  /* ---------------------------
     Backend (non-stream) fallback
  --------------------------- */
  async function generateNextLectureBackend() {
    const lessonId = lessonContent?.curriculumContext?.lessonId || lesson?.id || lessonContent?.id || "";
    const persistedHistory = getRecentReadingHistory(targetLang, lessonId, 15);
    const persistedTitles = persistedHistory.map((h) => h.title).filter(Boolean);
    const previousTitles = Array.from(
      new Set([
        ...lectures.map((l) => l.title || "").filter(Boolean),
        ...persistedTitles,
      ])
    ).slice(-30);

    const isFirst = previousTitles.length === 0;
    const prompt = isFirst
      ? buildSeedLecturePrompt({
          targetLang,
          supportLang,
          cefrLevel,
          lessonContent,
        })
      : buildLecturePrompt({
          previousTitles,
          targetLang,
          supportLang,
          cefrLevel,
          lessonContent,
        });

    const raw = await callResponses({
      model: MODEL,
      input: `${READING_WRITER_INSTRUCTION}\n${prompt}`,
    });
    const parsed = safeParseJSON(raw);
    if (!parsed || !parsed.target) {
      throw new Error("Backend reading generation failed to produce content");
    }

    const cleanTitle = stripLineLabel(String(parsed.title || ""), targetLang);
    const safeTarget = sanitizeLectureBlock(
      String(parsed.target || ""),
      targetLang,
    );
    const safeSupport = "";
    const cleanTakeaways = Array.isArray(parsed.takeaways)
      ? parsed.takeaways
          .map((t) => stripLineLabel(String(t || ""), supportLang))
          .filter(Boolean)
          .slice(0, 3)
      : [];

    const xpAward = getRandomHistoryXp();
    const xpReason = "Immediate random 5–8 XP award.";

    const chosenReviewFormat =
      hasSpeechRecognition && Math.random() < 0.5 ? "speech" : "question";

    const payload = {
      title: cleanTitle,
      target: safeTarget,
      support: safeSupport,
      takeaways: cleanTakeaways,
      targetLang,
      supportLang,
      xpAward,
      xpReason,
      reviewFormat: chosenReviewFormat,
      questionLevel: cefrLevel,
      worth: await preparedQuestion.assess({
        user: useUserStore.getState().user, targetLang, questionLevel: cefrLevel,
        question: { passage: safeTarget, task: "Answer a comprehension question about the passage" },
        mode: "reading",
      }),
      createdAtClient: Date.now(),
      awarded: false, // ← XP not yet claimed
    };

    // 🔒 Idempotency guard: if last lecture matches, don't write a new doc
    if (isDuplicateOfLast(payload.title, payload.target)) {
      const last = lectures[lectures.length - 1];
      if (last) setActiveId(last.id);
      return;
    }

    const newId = crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`;
    setLectures((prev) => [...prev, { id: newId, ...payload }]);
    setActiveId(newId);
    recordReadingHistory({
      targetLang,
      lessonId,
      topic: lessonContent?.topic || lessonContent?.scenario || "",
      title: cleanTitle,
      targetText: safeTarget,
    });
  }

  /* ---------------------------
     Gemini streaming generator
  --------------------------- */
  async function generateNextLectureGeminiStream() {
    if (!npub || generatingRef.current || isGenerating) return;
    generatingRef.current = true;
    setIsGenerating(true);
    setGenerationError(false);
    setDraftLecture(null);

    const lessonId =
      lessonContent?.curriculumContext?.lessonId ||
      lesson?.id ||
      lessonContent?.id ||
      "";
    const persistedHistory = getReadingComparisonHistory(targetLang, lessonId);
    const previousTitles = Array.from(
      new Set([
        ...lectures.map((item) => item.title).filter(Boolean),
        ...persistedHistory.map((item) => item.title).filter(Boolean),
      ]),
    ).slice(-30);
    const plannedReviewQuestionType = (await preparedQuestion.ticket?.promise)?.reviewQuestionType || randomReviewQuestionType();
    const streamPrompt = buildStreamingPrompt({
      isFirst: previousTitles.length === 0,
      previousTitles,
      targetLang,
      supportLang,
      cefrLevel,
      reviewQuestionType: plannedReviewQuestionType,
      lessonContent,
    });

    let title = "";
    const targetParts = [];
    const takeaways = [];
    let bundledReviewQuestion = null;
    let revealed = false;

    const revealDraft = () => {
      const draftTitle =
        title ||
        (targetLang === "en" ? "Generating..." : "Generando...");
      if (!revealed && (title || targetParts.length > 0)) {
        revealed = true;
        setIsGenerating(false);
      }
      setDraftLecture({
        title: draftTitle,
        target: sanitizeLectureBlock(targetParts.join(" "), targetLang),
        support: "",
        takeaways: [...takeaways],
      });
    };

    const tryConsumeLine = (line) => {
      if (!line || !line.trim()) return;
      let parsed;
      try {
        parsed = JSON.parse(line.trim());
      } catch {
        return;
      }
      if (!parsed || typeof parsed !== "object") return;
      const { type, text } = parsed;

      if (type === "review_question") {
        bundledReviewQuestion = parsed;
        return;
      }
      if (!type || !text) return;

      const cleaned =
        type === "takeaway"
          ? stripLineLabel(text, supportLang)
          : stripLineLabel(text, targetLang);
      const normalized = cleaned.replace(/\s+/g, " ").trim();
      if (!normalized) return;

      if (type === "title") {
        title = normalized;
        revealDraft();
        return;
      }
      if (type === "target") {
        const cleanSentence = stripSpeakerPrefix(normalized);
        if (targetParts[targetParts.length - 1] !== cleanSentence) {
          targetParts.push(cleanSentence);
          revealDraft();
        }
        return;
      }
      if (type === "takeaway") {
        if (takeaways.length < 3 && !takeaways.includes(normalized)) {
          takeaways.push(normalized);
          revealDraft();
        }
        return;
      }
    };

    try {
      const resp = await preparedQuestion.stream(() => readingModel.generateContentStream({
        contents: [{ role: "user", parts: [{ text: streamPrompt }] }],
        generationConfig: { temperature: 0.7 },
      }));

      let buffer = "";
      for await (const chunk of resp.stream) {
        const piece = textFromChunk(chunk);
        if (!piece) continue;
        buffer += piece;
        let nl;
        while ((nl = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, nl);
          buffer = buffer.slice(nl + 1);
          tryConsumeLine(line);
        }
      }

      const leftover = buffer.trim();
      if (leftover) tryConsumeLine(leftover);

      // If nothing was parsed from stream, fallback to backend
      if (!title && targetParts.length === 0) {
        await generateNextLectureBackend();
        setDraftLecture(null);
        setIsGenerating(false);
        generatingRef.current = false;
        return;
      }

      const finalTitle = stripLineLabel(
        title || (targetLang === "en" ? "Reading Passage" : "Lectura"),
        targetLang,
      );
      const safeTarget = sanitizeLectureBlock(
        targetParts.join(" "),
        targetLang,
      );
      const finalTakeaways = takeaways
        .map((item) => stripLineLabel(item, supportLang))
        .filter(Boolean)
        .slice(0, 3);

      const payload = {
        title: finalTitle,
        target: safeTarget,
        support: "",
        takeaways: finalTakeaways,
        targetLang,
        supportLang,
        xpAward: getRandomHistoryXp(),
        xpReason: "Immediate random 5–8 XP award.",
        reviewFormat:
          hasSpeechRecognition && Math.random() < 0.5 ? "speech" : "question",
        reviewQuestion: normalizeReviewQuestion(
          bundledReviewQuestion,
          plannedReviewQuestionType,
        ),
        questionLevel: cefrLevel,
        worth: await preparedQuestion.assess({
          user: useUserStore.getState().user, targetLang, questionLevel: cefrLevel,
          question: { passage: safeTarget, reviewQuestion: bundledReviewQuestion,
            task: "Answer the review question about the passage" },
          mode: "reading",
        }),
        reviewQuestionType: plannedReviewQuestionType,
        createdAtClient: Date.now(),
        awarded: false,
      };

      if (isDuplicateOfLast(payload.title, payload.target)) {
        const last = lectures[lectures.length - 1];
        if (last) setActiveId(last.id);
        return;
      }

      const newId = crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`;
      setLectures((prev) => [...prev, { id: newId, ...payload }]);
      setActiveId(newId);
      recordReadingHistory({
        targetLang,
        lessonId,
        topic: lessonContent?.topic || lessonContent?.scenario || "",
        title: finalTitle,
        targetText: safeTarget,
      });
    } catch (error) {
      if (preparedQuestion.cancelled) return;
      preparedQuestion.discard();
      console.error("Reading stream error, trying backend fallback:", error);
      try {
        await generateNextLectureBackend();
      } catch (fallbackError) {
        console.error("Reading backend failed:", fallbackError);
        setGenerationError(true);
      }
    } finally {
      setDraftLecture(null);
      setIsGenerating(false);
      generatingRef.current = false;
    }
  }

  const stopSpeech = () => {
    setActiveSentenceIndex(-1);
    stopAllTTSPlayback();
    try {
      if (currentAudioRef.current) {
        currentAudioRef.current = null;
      }
    } catch {}
    setIsReadingTarget(false);
    setIsSynthesizingTarget(false);
  };

  async function speak({
    text,
    langTag,
    setReading,
    setSynthesizing,
    onDone,
    waitForEnd = false,
  }) {
    if (!text) return;
    if (!waitForEnd && useHandsFreeVoiceStore.getState().active) {
      return useHandsFreeVoiceStore.getState().runWithMicMuted(() =>
        speak({
          text,
          langTag,
          setReading,
          setSynthesizing,
          onDone,
          waitForEnd: true,
        }),
      );
    }

    stopSpeech();
    setReading(true);
    setSynthesizing?.(true);

    let resolveEnded = null;
    const endedPromise = waitForEnd
      ? new Promise((resolve) => {
          resolveEnded = resolve;
        })
      : null;
    const safetyTimer = waitForEnd
      ? setTimeout(() => resolveEnded?.(), 25000)
      : null;
    const finishWait = () => {
      if (safetyTimer) clearTimeout(safetyTimer);
      resolveEnded?.();
    };

    try {
      const player = await getTTSPlayer({
        text,
        langTag: langTag || TTS_LANG_TAG.es,
        voice: getPreferredTTSVoice(),
        responseFormat: LOW_LATENCY_TTS_FORMAT,
      });

      currentAudioRef.current = player.audio;

      let cleaned = false;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        setReading(false);
        currentAudioRef.current = null;
        player.cleanup?.();
        player.finalize?.catch?.(() => {});
        onDone?.();
        finishWait();
      };

      player.audio.onended = cleanup;
      player.audio.onerror = cleanup;

      await player.ready;
      setSynthesizing?.(false);
      await player.audio.play();
      if (endedPromise) {
        await endedPromise;
      }
      return;
    } catch {
      setSynthesizing?.(false);
      setReading(false);
      onDone?.();
      finishWait();
    }
  }

  const readTargetFull = async () =>
    speak({
      text: viewLecture?.target,
      langTag: (BCP47[targetLang] || BCP47.es).tts,
      onDone: () => {},
      setReading: setIsReadingTarget,
      setSynthesizing: setIsSynthesizingTarget,
    });

  const singleSentenceIndexRef = useRef(-1);

  const readSingleSentence = (sentence, index) => {
    if (!sentence) return;
    singleSentenceIndexRef.current = index;
    // No-op setReading/setSynthesizing to avoid spinners on single line taps
    speak({
      text: sentence,
      langTag: (BCP47[targetLang] || BCP47.es).tts,
      onDone: () => {
        // Only clear if this sentence is still the active one
        if (singleSentenceIndexRef.current === index) {
          setActiveSentenceIndex(-1);
          singleSentenceIndexRef.current = -1;
        }
      },
      setReading: () => {},
      setSynthesizing: () => {},
    });
    setActiveSentenceIndex(index);
  };

  // Generate a review question for the current lecture
  async function generateReviewQuestion(preferredType = "") {
    const text = viewLecture?.target;
    if (!text || isGeneratingQuestion) return;

    setIsGeneratingQuestion(true);
    setReviewQuestion(null);
    setReviewAnswer("");
    setReviewSubmitted(false);
    setReviewCorrect(null);

    const type = REVIEW_QUESTION_TYPES.includes(preferredType)
      ? preferredType
      : randomReviewQuestionType();

    let instruction = "";
    if (type === "text") {
      instruction = [
        `Based on this ${LANG_NAME(targetLang)} text, create one short comprehension question in ${LANG_NAME(supportLang)}.`,
        `The question should be brief (one sentence). Do NOT repeat or quote the passage.`,
        `The answer should be a short phrase that any reasonable reader could derive from the text. Accept multiple valid phrasings.`,
        `Return ONLY valid JSON: {"question":"<the question>","answer":"<short correct answer>"}`,
        "",
        text,
      ].join("\n");
    } else if (type === "fill") {
      instruction = [
        `Based on this ${LANG_NAME(targetLang)} text, create a short fill-in-the-blank question in ${LANG_NAME(supportLang)}.`,
        `Write a brief original question (not a sentence from the passage) with a key phrase replaced by "___".`,
        `The missing answer should be something clearly derivable from the text — use meaningful words or short phrases, not obscure single words.`,
        `Return ONLY valid JSON: {"sentence":"<short question with ___>","answer":"<the missing word or phrase>"}`,
        "",
        text,
      ].join("\n");
    } else {
      instruction = [
        `Based on this ${LANG_NAME(targetLang)} text, create one short multiple-choice comprehension question in ${LANG_NAME(supportLang)}.`,
        `The question should test genuine understanding — ask about meaning, inference, or context rather than surface-level facts that are obvious from the question itself.`,
        `AVOID questions where the answer is already contained in the question (e.g. "What relationship is the speaker's brother?" with "Brother" as an option).`,
        `Instead, ask things like "What can you infer about...?", "Why does the speaker mention...?", "What is the main idea?", or "What does ___ refer to in context?"`,
        `Make the wrong options plausible but clearly distinguishable. Do NOT repeat or quote the passage. Keep the question to one sentence.`,
        `Return ONLY valid JSON: {"question":"<the question>","options":["A","B","C","D"],"answer":"<the correct option text>"}`,
        "",
        text,
      ].join("\n");
    }

    try {
      const raw = await callResponses({ model: MODEL, input: instruction });
      const parsed = safeParseJSON(raw);
      if (parsed) {
        const normalizedQuestion = normalizeReviewQuestion(parsed, type);
        if (normalizedQuestion) {
          const questionLevel = activeLecture?.questionLevel || cefrLevel;
          const worth = await assessGeneratedQuestionWorth({
            user: useUserStore.getState().user, targetLang, questionLevel,
            question: { passage: text, reviewQuestion: normalizedQuestion },
            mode: "reading_review",
          });
          setReviewQuestion({ ...normalizedQuestion, questionLevel, worth });
        }
      }
    } catch (e) {
      console.error("Failed to generate review question", e);
    } finally {
      setIsGeneratingQuestion(false);
    }
  }

  async function checkReviewAnswer(overrideAnswer) {
    const submittedAnswer =
      typeof overrideAnswer === "string" ? overrideAnswer : reviewAnswer;
    if (!reviewQuestion || isCheckingAnswer || !submittedAnswer.trim()) return;
    playSound(submitActionSound);

    let isCorrect = false;

    // Multiple choice: exact match
    if (reviewQuestion.type === "mc") {
      isCorrect = submittedAnswer === reviewQuestion.answer;
    } else {
      // Text / fill-in-the-blank: AI evaluation
      setIsCheckingAnswer(true);
      try {
        const prompt = [
          `You are grading a language-learning student's answer to a reading comprehension question.`,
          `Your job is to decide whether the student's answer is VALID — not whether it matches one specific expected answer.`,
          "",
          `Passage: ${viewLecture?.target || ""}`,
          `Question: ${reviewQuestion.question}`,
          `Student's answer: ${submittedAnswer}`,
          "",
          `GRADING RULES (follow strictly):`,
          `- The student's answer is CORRECT if it is ANY truthful, reasonable answer to the question based on the passage.`,
          `- There may be MULTIPLE valid answers. Do NOT expect one specific answer.`,
          `- For example, if the question asks "Who lives in the house?" and the passage mentions a father, mother, and brother, then ANY of those is correct.`,
          `- Accept answers in the target language OR the support language.`,
          `- Accept partial answers, synonyms, rephrasings, and minor spelling or grammar mistakes.`,
          `- Only mark INCORRECT if the answer is factually wrong according to the passage, completely unrelated, or nonsensical.`,
          `- When in doubt, mark CORRECT.`,
          `Reply with ONLY valid JSON: {"correct":true} or {"correct":false}`,
        ].join("\n");
        const raw = await callResponses({ model: MODEL, input: prompt });
        const parsed = safeParseJSON(raw);
        isCorrect = parsed?.correct === true;
      } catch {
        // Fallback to exact match on error
        isCorrect =
          submittedAnswer.trim().toLowerCase() ===
          reviewQuestion.answer.trim().toLowerCase();
      } finally {
        setIsCheckingAnswer(false);
      }
    }

    setReviewCorrect(isCorrect);
    setReviewSubmitted(isCorrect);
    playSound(isCorrect ? deliciousSound : clickSound);

    // Companion brain: a missed reading-comprehension question is a high-signal
    // weak spot — bank it for tomorrow's repair (it enriches itself via the
    // cheap model). Fire-and-forget so grading UI stays snappy.
    if (!isCorrect) {
      captureCompanionMemory({
        npub,
        targetLang,
        supportLang,
        sourceMode: "reading",
        concept: reviewQuestion.question || "",
        userAnswer: submittedAnswer || "",
        expectedAnswer: reviewQuestion.answer || "",
        cefrLevel: reviewQuestion.questionLevel || activeLecture?.questionLevel || cefrLevel,
        questionWorth: reviewQuestion.worth || activeLecture?.worth,
        sourceContext: "reading",
      });
    }

    // Award XP immediately on correct answer
    if (isCorrect && activeLecture && !activeLecture.awarded) {
      const amt = Number(activeLecture?.xpAward || 0);
      if (amt > 0) {
        await awardXp(npub, amt, targetLang, {
          skillTreeLessonId: lesson?.id,
          gradedOutcome: { questionLevel: reviewQuestion.questionLevel || activeLecture.questionLevel || cefrLevel,
            worth: reviewQuestion.worth || activeLecture.worth, mode: "reading",
            concept: reviewQuestion.question || "", support: "independent" },
        }).catch(() => {});
      }
      setLectures((prev) =>
        prev.map((lec) =>
          lec.id === activeLecture.id ? { ...lec, awarded: true } : lec,
        ),
      );
    }

    return {
      ok: true,
      correct: isCorrect,
      xpEarned: isCorrect ? Number(activeLecture?.xpAward || 0) : 0,
    };
  }

  async function explainReviewAnswer() {
    if (!reviewQuestion || isLoadingExplanation) return explanationText || "";
    if (explanationText) return explanationText;
    setIsLoadingExplanation(true);
    let resolved = "";
    try {
      const prompt = [
        `The student was asked this question about a ${LANG_NAME(targetLang)} text:`,
        `Question: ${reviewQuestion.question}`,
        `Correct answer: ${reviewQuestion.answer}`,
        `Student's answer: ${reviewAnswer}`,
        "",
        `Explain briefly in ${LANG_NAME(supportLang)} why the correct answer is "${reviewQuestion.answer}".`,
        `Keep it to 2-3 sentences.`,
      ].join("\n");
      const raw = await callResponses({ model: MODEL, input: prompt });
      resolved = raw || "Could not generate explanation.";
      setExplanationText(resolved);
    } catch {
      resolved = "Could not generate explanation.";
      setExplanationText(resolved);
    } finally {
      setIsLoadingExplanation(false);
    }
    return resolved;
  }

  async function gradeSpeechAttempt(overrideTranscript) {
    const attemptText =
      typeof overrideTranscript === "string"
        ? overrideTranscript
        : speechTranscript;
    if (!attemptText.trim() || isGradingSpeech) return;
    playSound(submitActionSound);
    setIsGradingSpeech(true);
    cancelListening();

    const originalText = viewLecture?.target || "";
    const langName = LANG_NAME(targetLang);
    const supportName = LANG_NAME(supportLang);

    const prompt = `You are grading a language learner's attempt to read a ${langName} paragraph aloud.

ORIGINAL PARAGRAPH:
${originalText}

STUDENT'S ATTEMPT (transcription):
${attemptText}

Grade the student's reading attempt on these criteria (1-10 scale):

SCORING GUIDELINES:
- accuracy (1-10): How closely does the student's text match the original? Word-for-word comparison.
- completeness (1-10): Did the student read the full paragraph or only parts?
- pronunciation (1-10): Based on transcription accuracy, how well were words likely pronounced? Wrong or missing words suggest pronunciation difficulty.
- fluency (1-10): Based on the flow and coherence of the transcript, how smooth was the reading?
- confidence (1-10): Overall assessment of reading confidence based on completeness and accuracy.
- comprehension (1-10): Does the transcript suggest the student understood what they were reading?

BE ENCOURAGING but HONEST. This is practice, not a test. Highlight what they did well and what to work on.

LANGUAGE REQUIREMENT: Write ALL text in ${supportName}. The summary AND every criterion note must be in ${supportName}, not English.

Return ONLY valid JSON:
{"summary":"[2-3 sentence summary in ${supportName}]","scores":{"accuracy":{"score":5,"note":"[reason in ${supportName}]"},"completeness":{"score":5,"note":"[reason in ${supportName}]"},"pronunciation":{"score":5,"note":"[reason in ${supportName}]"},"fluency":{"score":5,"note":"[reason in ${supportName}]"},"confidence":{"score":5,"note":"[reason in ${supportName}]"},"comprehension":{"score":5,"note":"[reason in ${supportName}]"}}}`;

    let parsedFeedback = null;
    try {
      const resp = await gradingModel.generateContent({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      });
      let resultText = "";
      const result = resp.response;
      if (typeof result?.text === "function") resultText = result.text();
      else if (typeof result?.text === "string") resultText = result.text;
      else {
        const cand = result?.candidates?.[0];
        if (cand?.content?.parts?.length)
          resultText = cand.content.parts.map((p) => p.text || "").join("");
      }
      const parsed = safeParseJSON(resultText);
      if (parsed) {
        parsedFeedback = parsed;
        setSpeechFeedback(parsed);
      }
    } catch (e) {
      console.error("Speech grading failed", e);
      setSpeechFeedback({
        summary: uiCopy(supportLang, {
          en: "Could not generate feedback. Keep practicing!",
          es: "No se pudo generar retroalimentación. ¡Sigue practicando!",
          it: "Impossibile generare il feedback. Continua a praticare!",
          fr: "Impossible de générer un retour. Continue à pratiquer !",
          ja: "フィードバックを生成できませんでした。練習を続けましょう！",
          ar: "مقدرناش نولّد تقييم. كمّل تدريب!",
          zh: "无法生成反馈。继续练习！",
          pt: "Não foi possível gerar o feedback. Continue praticando!",
          de: "Feedback konnte nicht erstellt werden. Übe weiter!",
          hi: "फ़ीडबैक तैयार नहीं हो सका। अभ्यास जारी रखें!",
        }),
        scores: {},
      });
    } finally {
      setIsGradingSpeech(false);
      setSpeechSubmitted(true);
      playSound(deliciousSound);
    }

    // Always award XP for speech format (user always passes)
    if (activeLecture && !activeLecture.awarded) {
      const amt = Number(activeLecture?.xpAward || 0);
      if (amt > 0) {
        await awardXp(npub, amt, targetLang, {
          skillTreeLessonId: lesson?.id,
        }).catch(() => {});
      }
      setLectures((prev) =>
        prev.map((lec) =>
          lec.id === activeLecture.id ? { ...lec, awarded: true } : lec,
        ),
      );
    }

    return {
      ok: true,
      correct: true,
      summary: parsedFeedback?.summary || "Great job reading that aloud!",
      scores: parsedFeedback?.scores || null,
      xpEarned: Number(activeLecture?.xpAward || 0),
    };
  }

  // Reset review state when lecture changes
  useEffect(() => {
    setReviewFormat(activeLecture?.reviewFormat || null);
    setReviewQuestion(activeLecture?.reviewQuestion
      ? { ...activeLecture.reviewQuestion, questionLevel: activeLecture.questionLevel || cefrLevel,
        worth: activeLecture.worth }
      : null);
    setExplanationText("");
    setIsLoadingExplanation(false);
    setReviewAnswer("");
    setReviewSubmitted(false);
    setReviewCorrect(null);
    setShowReviewKeyboard(false);
    setSpeechTranscript("");
    setSpeechFeedback(null);
    setSpeechSubmitted(false);
    setSpeechRecordingError(null);
    cancelListening();
  }, [activeId]); // eslint-disable-line

  // Randomize modality (speech or question) when a lecture is ready.
  useEffect(() => {
    if (
      activeLecture?.target &&
      !draftLecture &&
      !isGenerating &&
      reviewFormat === null
    ) {
      const chosen =
        activeLecture?.reviewFormat ||
        (hasSpeechRecognition && Math.random() < 0.5 ? "speech" : "question");
      setReviewFormat(chosen);
      if (!activeLecture?.reviewFormat && activeLecture?.id) {
        setLectures((prev) =>
          prev.map((lec) =>
            lec.id === activeLecture.id ? { ...lec, reviewFormat: chosen } : lec,
          ),
        );
      }
    }
  }, [
    activeLecture?.id,
    activeLecture?.reviewFormat,
    activeLecture?.target,
    draftLecture,
    hasSpeechRecognition,
    isGenerating,
    reviewFormat,
  ]); // eslint-disable-line

  // Gemini normally bundles the review question with the lecture stream. Use
  // Nano once as a fallback only when that bundled record is missing or invalid.
  useEffect(() => {
    const lectureId = activeLecture?.id;
    if (
      lectureId &&
      activeLecture.target &&
      !draftLecture &&
      !isGenerating &&
      !activeLecture.reviewQuestion &&
      !reviewQuestion &&
      !isGeneratingQuestion &&
      !questionFallbackAttemptedRef.current.has(lectureId)
    ) {
      questionFallbackAttemptedRef.current.add(lectureId);
      generateReviewQuestion(activeLecture.reviewQuestionType);
    }
  }, [
    activeLecture?.id,
    activeLecture?.reviewQuestion,
    activeLecture?.reviewQuestionType,
    draftLecture,
    isGenerating,
    reviewQuestion,
    isGeneratingQuestion,
  ]); // eslint-disable-line

  const xpReasonText =
    activeLecture?.xpReason && typeof activeLecture.xpReason === "string"
      ? ` — ${activeLecture.xpReason}`
      : "";
  const isStopReadActive = isReadingTarget || isSynthesizingTarget;

  // Award XP for current lecture and move to next module
  function finishReadingAndNext() {
    if (!activeLecture || isGenerating) return;
    playSound(submitActionSound);
    stopSpeech();
    // XP is already awarded on correct answer; just move to next module
    if (onSkip) {
      onSkip();
    }
  }

  // Skip handler
  function handleSkip() {
    playSound(nextButtonSound);
    stopSpeech();
    if (onSkip) {
      onSkip();
    }
  }

  // On-screen buttons that move the activity on: voice mode follows the hand
  // at once (drops its old sentence and hosts the next screen as the tap).
  // Voice-tool paths call finishReadingAndNext/handleSkip directly instead.
  function finishReadingTap() {
    noteHandsFreeHandAction("Next");
    finishReadingAndNext();
  }

  function skipReadingTap() {
    noteHandsFreeHandAction("Skip");
    handleSkip();
  }

  // ---- Hands-free voice: the voice relays this screen and acts as hands ----
  const readingStage = readingScreenStage({
    isLoading,
    isGenerating,
    hasDraft: Boolean(draftLecture),
    generationError,
    hasPassage: Boolean(viewLecture?.target),
    reviewFormat,
  });
  const readingCompleted =
    reviewFormat === "speech" ? Boolean(speechSubmitted) : Boolean(reviewSubmitted);
  const readingChecking =
    reviewFormat === "speech" ? isGradingSpeech : isCheckingAnswer;
  const readingResult = readingCompleted
    ? "correct"
    : reviewFormat === "question" && reviewCorrect === false
      ? "incorrect"
      : "unanswered";
  const readingQuestionStatus =
    reviewFormat !== "question"
      ? null
      : reviewQuestion
        ? "ready"
        : isGeneratingQuestion
          ? "generating"
          : "not_loaded";
  const readingQuestionKind =
    reviewQuestion?.type === "mc"
      ? "multiple_choice"
      : reviewQuestion?.type === "fill"
        ? "fill_in_the_blank"
        : "short_answer";
  const readingFinishLabel = activeLecture?.awarded
    ? t("reading_btn_next")
    : t("reading_btn_finish");
  const readingXpAward = Number(activeLecture?.xpAward || 0);
  const shownTranslationLines = isTranslationVisible
    ? lineTranslations.filter(Boolean)
    : [];
  const readingTakeaways = Array.isArray(viewLecture?.takeaways)
    ? viewLecture.takeaways.filter(Boolean)
    : [];
  const speechCardScore =
    reviewFormat === "speech" && speechSubmitted && speechFeedback
      ? scoreSpeechFeedback(
          speechFeedback.scores,
          SPEECH_CRITERIA,
          (c) => c[supportLang] || c.en,
        )
      : null;
  const readingButtons = [
    readingCompleted
      ? readingFinishLabel
      : reviewFormat === "speech"
        ? isListening
          ? t("history_speech_stop_mic")
          : speechTranscript.trim()
            ? t("history_speech_submit")
            : t("history_speech_start_mic")
        : readingQuestionStatus === "ready"
          ? t("quiz_submit") || "Submit"
          : readingQuestionStatus === "not_loaded"
            ? t("history_generate_review")
            : null,
    reviewFormat === "question" && reviewCorrect === false && !explanationText
      ? t("history_explain_answer")
      : null,
    onSkip ? t("reading_skip") : null,
  ].filter(Boolean);

  const readingPassageIntro =
    "Say the title, then read the passage aloud clearly in the target language yourself (call play_reference_audio only if the learner asks to hear the app's audio).";
  const readingTranslateNote = showTranslations
    ? " If they ask what it means, call reveal_answer (presses the Translate button) and read the translation it returns — never make up your own."
    : " This screen has no translation; don't make one up.";
  const readingHostingStyle = readingChecking
    ? "The app is checking the learner's answer on screen right now. Say at most a couple of words (like 'checking') and wait — the result arrives on its own."
    : readingCompleted && reviewFormat === "speech"
      ? `The read-aloud feedback card is on screen (readAloudFeedback): relay the summary and the total score (totalScore of maxScore) in 1-2 sentences, mention lessonProgressPercent if present, and offer the per-skill breakdown if they want it. When they're ready, call next_item (the '${readingFinishLabel}' button).`
      : readingCompleted
        ? `The learner answered correctly. Celebrate in one short sentence and mention lessonProgressPercent if present. The screen also lists keyTakeaways: offer them once and read them only if wanted. When they're ready, call next_item (the '${readingFinishLabel}' button).`
        : reviewFormat === "speech"
          ? `Read-aloud practice. ${readingPassageIntro} Then ask the learner to read the whole passage back aloud. When they finish, call submit_answer with exactly what they said (the app grades it). If screenMicListening is true they are reading to the screen's own mic: stay quiet.${readingTranslateNote}`
          : readingQuestionStatus === "not_loaded"
            ? "The passage is on screen but its question didn't load; the screen shows a 'Generate review question' button. Say so in one short sentence and offer to press it (call next_item) or skip (skip_item). Never make up a question."
            : readingQuestionStatus === "generating"
              ? `Reading comprehension. If you haven't read the passage aloud yet: ${readingPassageIntro} The question is still being written on screen — don't make one up; it appears on its own.${readingTranslateNote}`
              : reviewCorrect === false
                ? "The answer on screen was not quite right (result 'incorrect'); the screen shows 'Not quite' and an 'Explain answer' button. Offer to explain (request_explanation reads the app's explanation), to try again (submit_answer), or to skip (skip_item)."
                : `Reading comprehension. ${readingPassageIntro} Then ask the question in the support language${
                    reviewQuestion?.type === "mc"
                      ? " and read the options A–D"
                      : reviewQuestion?.type === "fill"
                        ? ", pausing briefly for the blank"
                        : ""
                  }. Accept answers in either language or paraphrased: map a choice to choiceIndex, otherwise pass the answer text to submit_answer.${readingTranslateNote}`;

  const readingSnapshot = {
    screen: "reading",
    title: viewLecture?.title || "",
    passage: viewLecture?.target || "",
    exercise: reviewFormat === "speech" ? "read_aloud" : "comprehension_question",
    result: readingResult,
    ...(readingChecking ? { checking: true } : {}),
    ...(shownTranslationLines.length
      ? { translationOnScreen: shownTranslationLines }
      : {}),
    ...(isTranslatingLecture ? { translating: true } : {}),
    ...(reviewFormat === "question"
      ? {
          questionStatus: readingQuestionStatus,
          ...(reviewQuestion
            ? {
                questionType: readingQuestionKind,
                question: reviewQuestion.question || "",
                options:
                  reviewQuestion.type === "mc" && Array.isArray(reviewQuestion.options)
                    ? reviewQuestion.options.map((text, index) => ({
                        index,
                        label: String.fromCharCode(65 + index),
                        text,
                      }))
                    : [],
              }
            : {}),
          ...(reviewAnswer.trim() && !readingCompleted
            ? { answerOnScreen: reviewAnswer }
            : {}),
          ...(reviewCorrect === false && explanationText
            ? { explanationOnScreen: explanationText }
            : {}),
        }
      : {}),
    ...(reviewFormat === "speech" && !speechSubmitted
      ? {
          ...(isListening ? { screenMicListening: true } : {}),
          ...(speechTranscript.trim() ? { transcriptOnScreen: speechTranscript } : {}),
          ...(speechRecordingError
            ? {
                micError: `${speechRecordingError.title}. ${speechRecordingError.description}`,
              }
            : {}),
        }
      : {}),
    ...(reviewFormat === "speech" && speechSubmitted && speechFeedback
      ? {
          readAloudFeedback: {
            summary: speechFeedback.summary || "",
            ...(speechCardScore || {}),
          },
        }
      : {}),
    ...(readingCompleted ? { xpEarned: readingXpAward } : {}),
    ...(readingCompleted && lessonProgress
      ? { lessonProgressPercent: Math.round(lessonProgress.pct) }
      : {}),
    ...(readingTakeaways.length ? { keyTakeaways: readingTakeaways } : {}),
    buttons: readingButtons,
  };

  // Lesson bar after this reading's XP lands (the prop lags the grade).
  const projectedReadingLessonPercent = () =>
    lessonProgress
      ? projectedLessonPercent({
          earnedXp: lessonEarnedXp,
          goalXp: lessonProgress.total,
          xpEarned: readingXpAward,
          alreadyAwarded: Boolean(activeLecture?.awarded),
        })
      : null;

  const readingSkipHandler = async () => {
    if (!onSkip) return { ok: false, error: "Skipping isn't available here." };
    handleSkip();
    return { ok: true };
  };

  useHandsFreeVoiceAdapter(
    readingStage === "loading"
      ? {
          // Skeleton or passage still streaming in: never described until
          // the learner can see it (the flip to ready prompts once).
          id: "lesson-reading",
          courseKind: "learn",
          priority: 45,
          ready: false,
          itemKey: "reading:loading",
          hostingStyle: "The reading is still being created on screen.",
          snapshot: { screen: "reading", status: "creating_reading" },
          allowedTools: [
            ...(onSkip ? ["skip_item"] : []),
            "pause_or_end_voice_mode",
          ],
          handlers: { skipItem: readingSkipHandler },
        }
      : readingStage === "error"
        ? {
            id: "lesson-reading",
            courseKind: "learn",
            priority: 45,
            itemKey: "reading:error",
            hostingStyle:
              "The screen says it couldn't create a fresh reading and shows a 'Try again' button. Tell the learner that in one short sentence and offer to try again (next_item presses 'Try again') or skip to another activity (skip_item).",
            snapshot: {
              screen: "reading",
              screenStatus: "generation_failed",
              message: "We couldn't create a fresh reading. Please try again.",
              buttons: ["Try again", ...(onSkip ? [t("reading_skip")] : [])],
            },
            allowedTools: [
              "next_item",
              ...(onSkip ? ["skip_item"] : []),
              "pause_or_end_voice_mode",
            ],
            handlers: {
              recover: async () => {
                generateNextLectureGeminiStream();
                return { ok: true, recovered: true };
              },
              nextItem: async () => {
                generateNextLectureGeminiStream();
                return { ok: true };
              },
              skipItem: readingSkipHandler,
            },
          }
        : {
            id: "lesson-reading",
            courseKind: "learn",
            priority: 45,
            itemKey: `reading:${activeLecture?.id || ""}:${reviewFormat}:${
              reviewQuestion?.question || (reviewFormat === "question" ? "~pending" : "")
            }`,
            hostingStyle: readingHostingStyle,
            snapshot: readingSnapshot,
            allowedTools: [
              ...(!readingCompleted &&
              !readingChecking &&
              (reviewFormat === "speech" || readingQuestionStatus === "ready")
                ? ["submit_answer"]
                : []),
              "play_reference_audio",
              ...(showTranslations ? ["reveal_answer"] : []),
              ...(reviewFormat === "question" && reviewCorrect === false
                ? ["request_explanation"]
                : []),
              ...(readingCompleted || readingQuestionStatus === "not_loaded"
                ? ["next_item"]
                : []),
              ...(onSkip ? ["skip_item"] : []),
              "pause_or_end_voice_mode",
            ],
            handlers: {
              // Every answer lands on screen first, exactly where the
              // learner's hand would put it, then Submit after a short beat.
              submitAnswer: async (payload = {}) => {
                if (readingCompleted) {
                  return { ok: false, error: "This reading is already done." };
                }
                if (reviewFormat === "speech") {
                  const spoken = String(payload.answer || "").trim();
                  if (!spoken) {
                    return { ok: false, error: "No spoken reading attempt received." };
                  }
                  setSpeechTranscript(spoken);
                  await voiceHandBeat();
                  const graded = await gradeSpeechAttempt(spoken);
                  if (!graded) {
                    return { ok: false, error: "Could not grade reading attempt." };
                  }
                  const card = scoreSpeechFeedback(
                    graded.scores,
                    SPEECH_CRITERIA,
                    (c) => c[supportLang] || c.en,
                  );
                  const pct = projectedReadingLessonPercent();
                  const { scores: _scores, ...rest } = graded;
                  return {
                    ...rest,
                    ...(card ? { totalScore: card.totalScore, maxScore: card.maxScore, breakdown: card.breakdown } : {}),
                    ...(pct !== null ? { lessonProgressPercent: pct } : {}),
                    relay: [
                      graded.summary,
                      card ? `Total score ${card.totalScore} out of ${card.maxScore} (a per-skill breakdown is on screen too).` : "",
                      pct !== null ? `Lesson progress: ${pct}%.` : "",
                    ]
                      .filter(Boolean)
                      .join(" "),
                  };
                }
                if (!reviewQuestion) {
                  return {
                    ok: false,
                    error: "The question is still loading on screen. Don't make one up; wait for it.",
                  };
                }
                let resolvedAnswer = String(payload.answer || "").trim();
                if (
                  reviewQuestion.type === "mc" &&
                  Array.isArray(reviewQuestion.options) &&
                  reviewQuestion.options.length
                ) {
                  const idx = resolveVoiceChoiceIndex(payload, reviewQuestion.options);
                  if (idx === -1) {
                    return {
                      ok: false,
                      error: "Could not match that to one of the choices. Ask the learner to pick A, B, C, or D.",
                    };
                  }
                  resolvedAnswer = reviewQuestion.options[idx];
                }
                if (!resolvedAnswer) {
                  return { ok: false, error: "No answer provided." };
                }
                // Select the option / type into the field, as a hand would.
                setReviewAnswer(resolvedAnswer);
                if (reviewCorrect !== null) setReviewCorrect(null);
                await voiceHandBeat();
                const graded = await checkReviewAnswer(resolvedAnswer);
                if (!graded) {
                  return { ok: false, error: "Could not check reading answer." };
                }
                const pct = graded.correct ? projectedReadingLessonPercent() : null;
                return {
                  ...graded,
                  ...(pct !== null
                    ? { lessonProgressPercent: pct, relay: `Lesson progress: ${pct}%.` }
                    : {}),
                };
              },
              // Translate button: show the lines under each sentence, then
              // the voice reads what appeared (it never translates itself).
              reveal: async () => {
                if (!showTranslations) {
                  return {
                    ok: false,
                    error: "This screen has no Translate button (translations are off in settings). Don't make up a translation.",
                  };
                }
                if (isTranslatingLecture) {
                  return {
                    ok: false,
                    error: "The translation is still appearing on screen. Say it's coming and ask again in a moment.",
                  };
                }
                let lines = lineTranslations.filter(Boolean);
                if (lines.length) {
                  if (viewLecture?.id) {
                    setTranslationsVisibleByLecture((prev) => ({
                      ...prev,
                      [viewLecture.id]: true,
                    }));
                  }
                } else {
                  lines = await translateLectureLines();
                }
                if (!lines.length) {
                  return {
                    ok: false,
                    error: "The translation didn't load on screen. Don't make one up; offer to try again.",
                  };
                }
                return {
                  ok: true,
                  translation: lines.join(" "),
                  instruction:
                    "The translation now shows under each sentence. Read it aloud naturally in the support language, then return to the exercise.",
                };
              },
              requestExplanation: async () => {
                if (reviewCorrect !== false) {
                  return {
                    ok: false,
                    error: "The 'Explain answer' button only appears after a wrong answer.",
                  };
                }
                const text = String((await explainReviewAnswer()) || "").trim();
                if (!text) {
                  return {
                    ok: false,
                    error: "The explanation isn't on screen yet (it may still be loading). Do NOT make one up; say it's on its way and to ask again in a moment.",
                  };
                }
                return { ok: true, explanation: text };
              },
              playReferenceClip: async () => {
                await speak({
                  text: viewLecture?.target,
                  langTag: (BCP47[targetLang] || BCP47.es).tts,
                  onDone: () => {},
                  setReading: setIsReadingTarget,
                  setSynthesizing: setIsSynthesizingTarget,
                  waitForEnd: true,
                });
                return { ok: true, message: "Reference reading audio finished." };
              },
              nextItem: async () => {
                if (readingQuestionStatus === "not_loaded") {
                  generateReviewQuestion();
                  return { ok: true };
                }
                if (!readingCompleted) {
                  return {
                    ok: false,
                    error: "Finish this reading's exercise first, or skip it (skip_item).",
                  };
                }
                finishReadingAndNext();
                return { ok: true };
              },
              skipItem: readingSkipHandler,
            },
          },
  );

  return (
    <Box px={{ base: 0, md: 4, lg: 6 }} pt={{ base: 1.5, md: 4, lg: 6 }} pb={{ base: 2, md: 4, lg: 6 }}>
      <VStack spacing={{ base: 3, md: 5 }} align="stretch" maxW="1100px" mx="auto">
        {/* Controls */}
        <HStack justify="space-between" flexWrap="wrap" gap={3}>
          <HStack gap={2}>
            <MdMenuBook />
            <Text fontWeight="semibold">{t("reading_title")}</Text>
          </HStack>

        </HStack>

        {/* Main content area */}
        <HStack
          align="start"
          spacing={5}
          flexDir={{ base: "column", md: "row" }}
        >
          <Box
            flex="1"
            bg="rgba(255, 255, 255, 0.05)"
            backdropFilter="blur(20px)"
            border="1px solid"
            borderColor="rgba(255, 255, 255, 0.1)"
            rounded="xl"
            style={questionSquircleStyle}
            p={[3, 5]}
            minH="280px"
            width="100%"
          >
            {isLoading ? (
              <HistoryLectureSkeleton
                statusText={t("reading_loading") || "Loading settings..."}
              />
            ) : isGenerating && !draftLecture ? (
              <HistoryLectureSkeleton
                statusText={t("reading_generating") || "Creating lecture..."}
              />
            ) : generationError ? (
              <VStack align="start" spacing={3} role="alert">
                <Text>{uiCopy(supportLang, {
                  en: "We couldn't create a fresh reading. Please try again.",
                  es: "No pudimos crear una lectura nueva. Inténtalo de nuevo.",
                  it: "Non siamo riusciti a creare una nuova lettura. Riprova.",
                  fr: "Nous n'avons pas pu créer une nouvelle lecture. Réessayez.",
                  de: "Es konnte kein neuer Lesetext erstellt werden. Bitte versuche es erneut.",
                  ja: "新しい読解文を作成できませんでした。もう一度お試しください。",
                  pt: "Não foi possível criar uma nova leitura. Tente de novo.",
                  hi: "नया पाठ तैयार नहीं हो सका। फिर से कोशिश करें।",
                  ar: "ماقدرناش نعمل نص جديد للقراءة. جرّب تاني.",
                  zh: "无法生成新的阅读内容。请重试。",
                })}</Text>
                <Button onClick={() => {
                  noteHandsFreeHandAction("Try again");
                  generateNextLectureGeminiStream();
                }}>{uiCopy(supportLang, {
                  en: "Try again", es: "Intentar de nuevo", it: "Riprova", fr: "Réessayer", de: "Erneut versuchen", ja: "再試行", pt: "Tentar de novo", hi: "फिर से कोशिश करें", ar: "جرّب تاني", zh: "重试",
                })}</Button>
              </VStack>
            ) : viewLecture ? (
              <VStack align="stretch" spacing={4}>
                <Text
                  fontSize={{ base: "lg", md: "xl" }}
                  fontWeight="700"
                  {...targetTextProps}
                  sx={{ unicodeBidi: "plaintext" }}
                >
                  {viewLecture.title}
                  {draftLecture ? (
                    <Text as="span" ml={2} fontSize="sm" opacity={0.7}>
                      ({t("reading_generating") || "generating…"})
                    </Text>
                  ) : null}
                </Text>

                {/* TTS controls */}
                <HStack spacing={4} justify="center">
                  <VStack spacing={0.5}>
                    <IconButton
                      icon={
                        isSynthesizingTarget ? (
                          <Spinner size="xs" color="teal.400" />
                        ) : (
                          <PiLightningDuotone size="20px" />
                        )
                      }
                      onClick={() => {
                        playSound(selectSound);
                        noteHandsFreeAudioTap("Read all");
                        readTargetFull();
                      }}
                      aria-label="Read all"
                      size="sm"
                      variant="ghost"
                      isDisabled={
                        !viewLecture?.target || draftLecture || isGenerating
                      }
                    />
                    <Text fontSize="xs" opacity={0.6}>
                      {t("history_read_all")}
                    </Text>
                  </VStack>
                  <VStack spacing={0.5}>
                    <IconButton
                      icon={<PiStopDuotone size="20px" />}
                      onClick={() => {
                        playSound(selectSound);
                        stopSpeech();
                      }}
                      aria-label="Stop"
                      size="sm"
                      variant={isStopReadActive ? "solid" : "ghost"}
                      bg={isStopReadActive ? SOFT_STOP_BUTTON_BG : undefined}
                      color={isStopReadActive ? "white" : undefined}
                      boxShadow={
                        isStopReadActive
                          ? `0px 4px 0px ${SOFT_STOP_BUTTON_EDGE}`
                          : undefined
                      }
                      _hover={
                        isStopReadActive
                          ? { bg: SOFT_STOP_BUTTON_HOVER_BG }
                          : undefined
                      }
                      _active={
                        isStopReadActive
                          ? {
                              transform: "translateY(2px)",
                              boxShadow: "none",
                            }
                          : undefined
                      }
                      isDisabled={!isStopReadActive}
                    />
                    <Text fontSize="xs" opacity={0.6}>
                      {t("history_stop")}
                    </Text>
                  </VStack>
                </HStack>

                <Box
                  bg="rgba(56, 178, 172, 0.15)"
                  borderLeft="3px solid"
                  borderColor="teal.400"
                  rounded="lg"
                  style={questionSquircleStyle}
                  p={3}
                >
                  {isTranslationVisible ? (
                    <VStack align="stretch" spacing={2}>
                      {targetSentences.map((sentence, i) => {
                        const colors = [
                          "rgba(56, 178, 172, 0.12)",
                          "rgba(128, 90, 213, 0.12)",
                          "rgba(237, 137, 54, 0.12)",
                          "rgba(99, 179, 237, 0.12)",
                          "rgba(246, 173, 85, 0.12)",
                        ];
                        const shadowColors = [
                          "rgba(56, 178, 172, 0.3)",
                          "rgba(128, 90, 213, 0.3)",
                          "rgba(237, 137, 54, 0.3)",
                          "rgba(99, 179, 237, 0.3)",
                          "rgba(246, 173, 85, 0.3)",
                        ];
                        const defaultBg = colors[i % colors.length];
                        const shadow = shadowColors[i % shadowColors.length];
                        return (
                          <Box key={i}>
                            <Text
                              as="span"
                              role="button"
                              tabIndex={0}
                              dir={targetTextProps.dir}
                              lang={targetTextProps.lang}
                              position="relative"
                              bg={
                                activeSentenceIndex === i
                                  ? "rgba(56, 178, 172, 0.35)"
                                  : defaultBg
                              }
                              borderRadius="sm"
                              px={1}
                              py="1px"
                              border="1px solid"
                              borderColor={
                                activeSentenceIndex === i
                                  ? "teal.400"
                                  : "rgba(255, 255, 255, 0.12)"
                              }
                              boxShadow={
                                activeSentenceIndex === i
                                  ? "0px 4px 0px teal"
                                  : `0px 4px 0px ${shadow}`
                              }
                              transition="all 0.15s"
                              cursor="pointer"
                              sx={{
                                unicodeBidi: "isolate",
                                "&:active": {
                                  top: "2px",
                                  boxShadow: "none",
                                },
                              }}
                              onClick={() => {
                                playSound(selectSound);
                                noteHandsFreeAudioTap("Read sentence");
                                readSingleSentence(sentence, i);
                              }}
                            >
                              {sentence}
                            </Text>
                            {lineTranslations[i] ? (
                              <Text
                                mt={1}
                                px={1}
                                fontSize="sm"
                                color="whiteAlpha.800"
                                opacity={0.9}
                                fontStyle="italic"
                                lineHeight="1.5"
                                mb={3}
                                {...supportTextProps}
                                sx={{ unicodeBidi: "plaintext" }}
                              >
                                {lineTranslations[i]}
                              </Text>
                            ) : null}
                          </Box>
                        );
                      })}
                    </VStack>
                  ) : (
                    <Text
                      fontSize={{ base: "md", md: "md" }}
                      lineHeight="2.2"
                      {...targetTextProps}
                      sx={{ unicodeBidi: "plaintext" }}
                    >
                      {targetSentences.map((sentence, i) => {
                        const colors = [
                          "rgba(56, 178, 172, 0.12)",
                          "rgba(128, 90, 213, 0.12)",
                          "rgba(237, 137, 54, 0.12)",
                          "rgba(99, 179, 237, 0.12)",
                          "rgba(246, 173, 85, 0.12)",
                        ];
                        const shadowColors = [
                          "rgba(56, 178, 172, 0.3)",
                          "rgba(128, 90, 213, 0.3)",
                          "rgba(237, 137, 54, 0.3)",
                          "rgba(99, 179, 237, 0.3)",
                          "rgba(246, 173, 85, 0.3)",
                        ];
                        const defaultBg = colors[i % colors.length];
                        const shadow = shadowColors[i % shadowColors.length];
                        return (
                          <Text
                            as="span"
                            role="button"
                            tabIndex={0}
                            key={i}
                            dir={targetTextProps.dir}
                            lang={targetTextProps.lang}
                            position="relative"
                            bg={
                              activeSentenceIndex === i
                                ? "rgba(56, 178, 172, 0.35)"
                                : defaultBg
                            }
                            borderRadius="sm"
                            px={1}
                            py="1px"
                            border="1px solid"
                            borderColor={
                              activeSentenceIndex === i
                                ? "teal.400"
                                : "rgba(255, 255, 255, 0.12)"
                            }
                            boxShadow={
                              activeSentenceIndex === i
                                ? "0px 4px 0px teal"
                                : `0px 4px 0px ${shadow}`
                            }
                            transition="all 0.15s"
                            cursor="pointer"
                            sx={{
                              unicodeBidi: "isolate",
                              "&:active": {
                                top: "2px",
                                boxShadow: "none",
                              },
                            }}
                            onClick={() => {
                              playSound(selectSound);
                              noteHandsFreeAudioTap("Read sentence");
                              readSingleSentence(sentence, i);
                            }}
                          >
                            {sentence}{" "}
                          </Text>
                        );
                      })}
                    </Text>
                  )}
                  {showTranslations ? (
                    <HStack justify="flex-end" mt={4}>
                      {isTranslatingLecture || !lineTranslations.length ? (
                        <Button
                          size="sm"
                          // variant="outline"
                          bg="#406760"
                          boxShadow={"0px 4px 0px #39534f"}
                          onClick={() => {
                            playSound(selectSound);
                            translateLectureLines();
                          }}
                          isLoading={isTranslatingLecture}
                          loadingText={
                            t("history_translating") || "Translating"
                          }
                        >
                          {t("history_translate")}
                        </Button>
                      ) : isTranslationVisible ? (
                        <Button
                          size="sm"
                          bg="#48379c"
                          boxShadow={"0px 4px 0px #0d012c"}
                          onClick={() => {
                            playSound(selectSound);
                            if (!viewLecture?.id) return;
                            setTranslationsVisibleByLecture((prev) => ({
                              ...prev,
                              [viewLecture.id]: false,
                            }));
                          }}
                        >
                          {t("history_hide_translation") || "Hide translation"}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          bg="#406760"
                          boxShadow={"0px 4px 0px #39534f"}
                          onClick={() => {
                            playSound(selectSound);
                            if (!viewLecture?.id) return;
                            setTranslationsVisibleByLecture((prev) => ({
                              ...prev,
                              [viewLecture.id]: true,
                            }));
                          }}
                        >
                          {t("history_show_translation") || "Show translation"}
                        </Button>
                      )}
                    </HStack>
                  ) : null}
                </Box>

                {/* Review: question or speech format */}
                {!draftLecture && !isGenerating ? (
                  <Box>
                    <Divider opacity={0.2} mb={3} />



                    {/* Speech format */}
                    {reviewFormat === "speech" ? (
                      <VStack align="stretch" spacing={3}>
                        {/* <Text fontWeight="600" fontSize="sm">
                          {t("history_speech_heading")}
                        </Text> */}

                        {!speechSubmitted && (
                          <>


                            {isListening && (
                              <VStack spacing={1} align="center">
                                <VoiceOrb state="listening" size={75} />
                                <Text
                                  fontSize="xs"
                                  fontWeight="semibold"
                                  letterSpacing="0.04em"
                                  opacity={0.8}
                                >
                                  {t("history_speech_listening")}
                                </Text>
                              </VStack>
                            )}

                            {speechTranscript && (
                              <Text
                                fontSize="xs"
                                lineHeight="1.8"
                                opacity={0.9}
                                fontStyle="italic"
                                {...targetTextProps}
                                sx={{ unicodeBidi: "plaintext" }}
                              >
                                {speechTranscript}
                              </Text>
                            )}
                            {speechRecordingError && (
                              <Text role="alert" fontSize="sm" color="var(--app-text-secondary)">
                                {speechRecordingError.title}. {speechRecordingError.description}
                              </Text>
                            )}
                          </>
                        )}
                      </VStack>
                    ) : isGeneratingQuestion ? (
                      <HistoryQuestionSkeleton
                        statusText={t("history_generating_question") || "Generating question…"}
                      />
                    ) : reviewQuestion ? (
                      <VStack align="stretch" spacing={3}>
                        {/* <Text fontWeight="600" fontSize="sm">
                          {t("history_review_heading")}
                        </Text> */}

                        <Text
                          fontSize="sm"
                          lineHeight="1.6"
                          {...supportTextProps}
                          sx={{ unicodeBidi: "plaintext" }}
                        >
                          {reviewQuestion.question}
                        </Text>

                        {reviewQuestion.type === "fill" ? (
                          <>
                            <HStack maxW="400px">
                              <Input
                                style={questionSquircleStyle}
                                size="sm"
                                placeholder={t(
                                  "history_fill_blank_placeholder",
                                )}
                                value={reviewAnswer}
                                onChange={(e) => {
                                  setReviewAnswer(e.target.value);
                                  if (reviewCorrect !== null)
                                    setReviewCorrect(null);
                                }}
                                isDisabled={isCheckingAnswer}
                                onKeyDown={(e) =>
                                  e.key === "Enter" && checkReviewAnswer()
                                }
                              />

                            </HStack>
                            {showReviewKeyboard && showReviewKeyboardButton && (
                              <VirtualKeyboard
                                lang={targetLang}
                                onKeyPress={handleReviewKeyboardInput}
                                onClose={() => setShowReviewKeyboard(false)}
                                userLanguage={uiLang}
                              />
                            )}
                            {showReviewKeyboardButton && (
                              <Stack
                                direction="row"
                                spacing={2}
                                justify="flex-start"
                              >
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  leftIcon={<MdKeyboard />}
                                  onClick={() => {
                                    playSound(selectSound);
                                    setShowReviewKeyboard((prev) => !prev);
                                  }}
                                >
                                  {showReviewKeyboard
                                    ? t("history_keyboard_close")
                                    : t("history_keyboard_open")}
                                </Button>
                              </Stack>
                            )}
                          </>
                        ) : reviewQuestion.type === "mc" ? (
                          <>
                            <VStack align="stretch" spacing={2}>
                              {reviewQuestion.options.map((opt, i) => (
                                <Box
                                  key={i}
                                  as="button"
                                  onClick={() => {
                                    playSound(selectSound);
                                    setReviewAnswer(opt);
                                    if (reviewCorrect !== null)
                                      setReviewCorrect(null);
                                  }}
                                  p={3}
                                  borderRadius="lg"
                                  style={questionSquircleStyle}
                                  borderWidth="1px"
                                  borderColor={
                                    reviewAnswer === opt
                                      ? "teal.400"
                                      : isLightTheme
                                        ? "rgba(90, 71, 54, 0.28)"
                                        : "whiteAlpha.200"
                                  }
                                  bg={
                                    reviewAnswer === opt
                                      ? "rgba(56, 178, 172, 0.12)"
                                      : isLightTheme
                                        ? "rgba(255, 250, 241, 0.38)"
                                        : "transparent"
                                  }
                                  _hover={{
                                    bg:
                                      reviewAnswer === opt
                                        ? "rgba(56, 178, 172, 0.18)"
                                        : isLightTheme
                                          ? paperSecondaryButtonHoverBg
                                          : "rgba(255,255,255,0.06)",
                                  }}
                                  cursor="pointer"
                                  transition="all 0.15s"
                                  textAlign="left"
                                >
                                  <HStack spacing={3}>
                                    <Flex
                                      w="28px"
                                      h="28px"
                                      rounded="full"
                                      align="center"
                                      justify="center"
                                      borderWidth="2px"
                                      borderColor={
                                        reviewAnswer === opt
                                          ? "teal.400"
                                          : isLightTheme
                                            ? "rgba(90, 71, 54, 0.42)"
                                            : "whiteAlpha.300"
                                      }
                                      bg={
                                        reviewAnswer === opt
                                          ? "teal.400"
                                          : "transparent"
                                      }
                                      color={
                                        reviewAnswer === opt
                                          ? "white"
                                          : isLightTheme
                                            ? paperHeading
                                            : "white"
                                      }
                                      fontSize="xs"
                                      fontWeight="bold"
                                      flexShrink={0}
                                      transition="all 0.15s"
                                    >
                                      {String.fromCharCode(65 + i)}
                                    </Flex>
                                    <Text
                                      fontSize="sm"
                                      {...supportTextProps}
                                      sx={{ unicodeBidi: "plaintext" }}
                                    >
                                      {opt}
                                    </Text>
                                  </HStack>
                                </Box>
                              ))}
                            </VStack>

                          </>
                        ) : (
                          <>
                            <HStack maxW="400px">
                              <Input
                                style={questionSquircleStyle}
                                size="sm"
                                placeholder={t("history_answer_placeholder")}
                                value={reviewAnswer}
                                onChange={(e) => {
                                  setReviewAnswer(e.target.value);
                                  if (reviewCorrect !== null)
                                    setReviewCorrect(null);
                                }}
                                isDisabled={isCheckingAnswer}
                                onKeyDown={(e) =>
                                  e.key === "Enter" && checkReviewAnswer()
                                }
                              />

                            </HStack>
                            {showReviewKeyboard && showReviewKeyboardButton && (
                              <VirtualKeyboard
                                lang={targetLang}
                                onKeyPress={handleReviewKeyboardInput}
                                onClose={() => setShowReviewKeyboard(false)}
                                userLanguage={uiLang}
                              />
                            )}
                            {showReviewKeyboardButton && (
                              <Stack
                                direction="row"
                                spacing={2}
                                justify="flex-start"
                              >
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  leftIcon={<MdKeyboard />}
                                  onClick={() => {
                                    playSound(selectSound);
                                    setShowReviewKeyboard((prev) => !prev);
                                  }}
                                >
                                  {showReviewKeyboard
                                    ? t("history_keyboard_close")
                                    : t("history_keyboard_open")}
                                </Button>
                              </Stack>
                            )}
                          </>
                        )}


                      </VStack>
                    ) : (
                      null
                    )}
                  </Box>
                ) : null}

                {Array.isArray(viewLecture.takeaways) &&
                viewLecture.takeaways.length ? (
                  <Box mt={12}>
                    <Text fontWeight="600" fontSize="sm" opacity={0.9} mb={1.5}>
                      {t("reading_takeaways_heading")}
                    </Text>
                    <VStack align="stretch" spacing={1.5}>
                      {viewLecture.takeaways.map((tkw, i) => (
                        <Text
                          key={i}
                          fontSize="sm"
                          {...supportTextProps}
                          sx={{ unicodeBidi: "plaintext" }}
                        >
                          • {tkw}
                        </Text>
                      ))}
                    </VStack>
                  </Box>
                ) : null}
              </VStack>
            ) : (
              <VStack spacing={3} width="100%">
                <Text>{t("reading_no_lecture")}</Text>
              </VStack>
            )}
          </Box>
        </HStack>
        <QuestionActionArea
          feedback={reviewFormat === "speech" ? (speechSubmitted ? true : null) : isCheckingAnswer ? "thinking" : reviewCorrect}
          actions={
            !isCheckingAnswer && <ActivityActionRow
              tone={
                isListening
                  ? "stop"
                  : (reviewFormat === "speech" ? speechSubmitted : reviewCorrect === true)
                  ? "success"
                  : reviewFormat === "speech" && !speechTranscript.trim()
                  ? "speak"
                  : "primary"
              }
              primary={
                viewLecture && !draftLecture && !isGenerating ? (
                  (
                    reviewFormat === "speech" ? speechSubmitted : reviewCorrect === true
                  ) ? (
                    <Button
                      colorScheme="teal"
                      onClick={finishReadingTap}
                      isDisabled={!activeLecture || isGenerating}
                      rightIcon={<FiArrowRight />}
                    >
                      {activeLecture?.awarded
                        ? t("reading_btn_next")
                        : t("reading_btn_finish")}
                    </Button>
                  ) : reviewFormat === "speech" ? (
                    <Button
                      colorScheme={isListening ? "pink" : "teal"}
                      isLoading={isGradingSpeech || isSpeechFinalizing}
                      isDisabled={!hasSpeechRecognition || isGradingSpeech || isSpeechFinalizing}
                      leftIcon={
                        !isListening && !speechTranscript.trim() ? (
                          <FaMicrophone />
                        ) : undefined
                      }
                      onClick={() => {
                        if (isListening) {
                          playSound(selectSound);
                          stopListening();
                        } else if (speechTranscript.trim()) gradeSpeechAttempt();
                        else {
                          playSound(selectSound);
                          startListening();
                        }
                      }}
                    >
                      {isListening
                        ? t("history_speech_stop_mic")
                        : speechTranscript.trim()
                        ? t("history_speech_submit")
                        : t("history_speech_start_mic")}
                    </Button>
                  ) : reviewQuestion ? (
                    <Button
                      colorScheme="teal"
                      onClick={checkReviewAnswer}
                      isLoading={isCheckingAnswer}
                      isDisabled={!reviewAnswer.trim() || isCheckingAnswer}
                    >
                      {t("quiz_submit") || "Submit"}
                    </Button>
                  ) : (
                    <Button
                      colorScheme="teal"
                      isLoading={isGeneratingQuestion}
                      isDisabled={isGeneratingQuestion}
                      onClick={() => {
                        playSound(selectSound);
                        noteHandsFreeHandAction("Generate review question");
                        generateReviewQuestion();
                      }}
                    >
                      {isGeneratingQuestion
                        ? t("history_generating_question")
                        : t("history_generate_review")}
                    </Button>
                  )
                ) : (
                  <Button
                    isDisabled
                    aria-label={t("reading_loading") || "Loading"}
                  >
                    <Spinner size="sm" thickness="2px" color="currentColor" />
                  </Button>
                )
              }
            >
              {onSkip && (
                <Button
                  onClick={skipReadingTap}
                  // boxShadow={"0px 4px 0px #3f4546"}
                  variant="ghost"
                >
                  {t("reading_skip")}
                </Button>
              )}
              {viewLecture &&
                !draftLecture &&
                !isGenerating &&
                reviewFormat === "speech" &&
                !speechSubmitted &&
                speechTranscript &&
                !isListening && !isSpeechFinalizing && (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      playSound(selectSound);
                      startOverSpeech();
                    }}
                  >
                    {t("history_speech_start_over")}
                  </Button>
                )}
            </ActivityActionRow>
          }
        >
          {reviewFormat === "speech" ? (
            speechSubmitted &&
            speechFeedback && (
              <Box
                role="status"
                aria-live="polite"
                px={1}
                py={2}
                maxH={{ base: "45dvh", md: "52dvh" }}
                overflowY="auto"
                overscrollBehavior="contain"
                sx={{
                  "&::-webkit-scrollbar": {
                    display: "none",
                  },
                  msOverflowStyle: "none",
                  scrollbarWidth: "none",
                }}
              >
                <VStack align="stretch" spacing={3}>
                  <HStack align="center" spacing={2.5} width="full">
                    <Flex
                      align="center"
                      justify="center"
                      borderRadius="full"
                      bg={
                        isLightTheme
                          ? "rgba(67, 160, 71, 0.16)"
                          : "rgba(67, 160, 71, 0.25)"
                      }
                      color={
                        isLightTheme
                          ? paperHeading
                          : "green.400"
                      }
                      w="26px"
                      h="26px"
                      fontWeight="bold"
                      fontSize="md"
                      boxShadow={
                        isLightTheme
                          ? "0 10px 20px rgba(55, 118, 84, 0.18)"
                          : "0 10px 24px rgba(0,0,0,0.22)"
                      }
                      flexShrink={0}
                    >
                      ✓
                    </Flex>
                    <Box flex="1" minW={0}>
                      <Text
                        fontWeight="bold"
                        fontSize="md"
                        color={isLightTheme ? paperHeading : undefined}
                      >
                        {t("history_speech_complete")}
                      </Text>
                    </Box>
                    <RandomCharacter width="32px" containerHeight={36} />
                  </HStack>

                  {speechFeedback.summary && (
                    <Text
                      fontSize="sm"
                      color={isLightTheme ? paperText : undefined}
                      opacity={isLightTheme ? 1 : 0.9}
                      lineHeight="1.6"
                    >
                      {speechFeedback.summary}
                    </Text>
                  )}

                  {/* Lesson progress */}
                  {lessonProgress && lessonProgress.total > 0 && (
                    <VStack
                      align="center"
                      spacing={2}
                      mt={1}
                      px={1}
                      width="full"
                    >
                      <HStack
                        justify="center"
                        align="center"
                        spacing={3}
                        fontSize="xs"
                      >
                        <Text
                          color={isLightTheme ? paperMuted : "whiteAlpha.800"}
                          fontWeight="semibold"
                          textAlign="center"
                        >
                          {lessonProgress.label}
                        </Text>
                        <Text
                          color={isLightTheme ? paperMuted : "whiteAlpha.800"}
                          fontWeight="semibold"
                          textAlign="center"
                        >
                          {Math.round(lessonProgress.pct)}%
                        </Text>
                      </HStack>
                      <Box width="60%" mx="auto">
                        <WaveBar
                          value={lessonProgress.pct}
                          height={16}
                          start="#4aa8ff"
                          end="#75f8ffff"
                        />
                      </Box>
                    </VStack>
                  )}

                  {/* Total score */}
                  {speechFeedback.scores &&
                    Object.keys(speechFeedback.scores).length > 0 &&
                    (() => {
                      let totalScore = 0;
                      let count = 0;
                      SPEECH_CRITERIA.forEach((c) => {
                        const d = speechFeedback.scores[c.key];
                        const s =
                          typeof d?.score === "number"
                            ? Math.max(1, Math.min(10, d.score))
                            : typeof d === "number"
                              ? Math.max(1, Math.min(10, d))
                              : null;
                        if (s !== null) {
                          totalScore += s;
                          count++;
                        }
                      });
                      if (count === 0) return null;
                      const avg = totalScore / count;
                      const totalAccent =
                        speechAccentMap[speechScoreColor(avg)] || "#A0AEC0";
                      return (
                        <Box
                          bg={
                            isLightTheme
                              ? paperPanelBgSoft
                              : "rgba(0,0,0,0.25)"
                          }
                          px={4}
                          py={2.5}
                          rounded="xl"
                          style={questionSquircleStyle}
                          borderWidth="1px"
                          borderColor={totalAccent}
                          textAlign="center"
                          boxShadow={
                            isLightTheme
                              ? "inset 0 1px 0 rgba(255,255,255,0.28)"
                              : undefined
                          }
                        >
                          <Text
                            fontWeight="semibold"
                            fontSize="xs"
                            color={isLightTheme ? paperMuted : undefined}
                            opacity={isLightTheme ? 1 : 0.7}
                            textTransform="uppercase"
                            letterSpacing="0.05em"
                            mb={0.5}
                          >
                            {t("history_speech_total_score")}
                          </Text>
                          <Text
                            fontSize="2xl"
                            fontWeight="bold"
                            color={totalAccent}
                            lineHeight="1"
                          >
                            {totalScore}
                            <Text
                              as="span"
                              fontSize="sm"
                              color={isLightTheme ? paperMuted : undefined}
                              opacity={isLightTheme ? 1 : 0.5}
                              fontWeight="normal"
                            >
                              /{count * 10}
                            </Text>
                          </Text>
                        </Box>
                      );
                    })()}

                  {/* Score breakdown grid */}
                  {speechFeedback.scores &&
                    Object.keys(speechFeedback.scores).length > 0 && (
                      <Box>
                        <Text
                          fontWeight="semibold"
                          fontSize="xs"
                          mb={2}
                          color={isLightTheme ? paperMuted : undefined}
                          opacity={isLightTheme ? 1 : 0.7}
                          textTransform="uppercase"
                          letterSpacing="0.05em"
                        >
                          {t("history_speech_breakdown")}
                        </Text>
                        <Grid
                          templateColumns={{ base: "1fr", sm: "repeat(2, 1fr)" }}
                          gap={2}
                        >
                          {SPEECH_CRITERIA.map((criterion) => {
                            const data = speechFeedback.scores[criterion.key];
                            const score =
                              typeof data?.score === "number"
                                ? Math.max(1, Math.min(10, data.score))
                                : typeof data === "number"
                                  ? Math.max(1, Math.min(10, data))
                                  : null;
                            if (score === null) return null;
                            const note =
                              typeof data?.note === "string" ? data.note : "";
                            const color = speechScoreColor(score);
                            const accent =
                              speechAccentMap[color] || "#A0AEC0";
                            return (
                              <GridItem key={criterion.key}>
                                <Box
                                  bg={
                                    isLightTheme
                                      ? paperPanelBgRaised
                                      : "rgba(0,0,0,0.2)"
                                  }
                                  px={3}
                                  py={2.5}
                                  rounded="lg"
                                  style={questionSquircleStyle}
                                  borderLeft="3px solid"
                                  borderColor={accent}
                                  borderWidth={isLightTheme ? "1px" : undefined}
                                  borderTopColor={
                                    isLightTheme ? paperPanelBorder : undefined
                                  }
                                  borderRightColor={
                                    isLightTheme ? paperPanelBorder : undefined
                                  }
                                  borderBottomColor={
                                    isLightTheme ? paperPanelBorder : undefined
                                  }
                                  boxShadow={
                                    isLightTheme
                                      ? "0 6px 18px rgba(97, 74, 47, 0.08)"
                                      : undefined
                                  }
                                  h="100%"
                                >
                                  <HStack
                                    justify="space-between"
                                    align="center"
                                    mb={1}
                                  >
                                    <Text
                                      fontSize="xs"
                                      fontWeight="semibold"
                                      color={
                                        isLightTheme ? paperHeading : undefined
                                      }
                                      opacity={isLightTheme ? 1 : 0.85}
                                    >
                                      {criterion[supportLang] || criterion.en}
                                    </Text>
                                    <Text
                                      fontSize="lg"
                                      fontWeight="bold"
                                      color={accent}
                                      lineHeight="1"
                                    >
                                      {score}
                                    </Text>
                                  </HStack>
                                  {note && (
                                    <Text
                                      fontSize="2xs"
                                      color={
                                        isLightTheme ? paperMuted : undefined
                                      }
                                      opacity={isLightTheme ? 1 : 0.55}
                                      lineHeight="1.4"
                                      noOfLines={3}
                                    >
                                      {note}
                                    </Text>
                                  )}
                                </Box>
                              </GridItem>
                            );
                          })}
                        </Grid>
                      </Box>
                    )}
                </VStack>
              </Box>
            )
          ) : (
            <FeedbackRail
              compact
              ok={reviewCorrect}
              loading={isCheckingAnswer}
              showNext={false}
              t={(key) =>
                ({
                  correct: t("history_correct"),
                  try_again: t("history_not_quite"),
                  flashcard_explain_answer: t("history_explain_answer"),
                }[key])
              }
              userLanguage={uiLang}
              onExplainAnswer={() => {
                playSound(selectSound);
                explainReviewAnswer();
              }}
              explanationText={explanationText}
              isLoadingExplanation={isLoadingExplanation}
              lessonProgress={lessonProgress}
            />
          )}
        </QuestionActionArea>
      </VStack>
    </Box>
  );
}

// Shared with background preparation; this export does not mount the renderer.
// eslint-disable-next-line react-refresh/only-export-components
export function buildLessonPreparationRecipe({ lesson, lessonContent, targetLang, supportLang }, options) {
  const lessonId = lessonContent?.curriculumContext?.lessonId || lesson.id;
  const previousTitles = getReadingComparisonHistory(targetLang, lessonId).map(item => item.title).filter(Boolean).slice(-30);
  const reviewQuestionType = randomReviewQuestionType();
  return { prompt: buildStreamingPrompt({ isFirst: previousTitles.length === 0, previousTitles,
    targetLang, supportLang, cefrLevel: options.cefrLevel, lessonContent, reviewQuestionType }),
    metadata: { reviewQuestionType }, generationConfig: { temperature: 0.7 } };
}
