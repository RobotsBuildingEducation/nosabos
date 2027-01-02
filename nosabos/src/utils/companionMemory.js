import { canMatchGrammar, grammarLabels, signalGrammar } from "./grammarMemoryBridge";
import {
  consolidateRepairGuidance,
  currentGoalFocus,
  recordGradedOutcome,
  recordLearningEvidence,
  repairSummaryFor,
} from "./learningIntelligence";
import {
  activeGoalFor,
  compactSummary,
  getDueVerificationPatterns,
  verificationDelayDaysForSupport,
} from "./learningIntelligenceModel";
// src/utils/companionMemory.js
//
// The "companion brain": a bounded, session-aware memory of the learner's
// recent weak spots. Captures high-signal mistakes during a session (Day T),
// keeps them in line until they are repaired, however long that takes, then
// schedules a cold retention check a few days later before retiring them.
//
// Storage lives in bounded per-language companion docs and per-day quest docs.
// The active records are hydrated into the same legacy-shaped local store maps
// so the rest of the UI remains synchronous:
//
//   users/{npub}/companion/{langKey}
//   users/{npub}/questDays/{langKey_dayKey}
//
import { doc, getDoc, setDoc, deleteDoc } from "firebase/firestore";
import { database } from "../firebaseResources/firebaseResources";
import useUserStore from "../hooks/useUserStore";
import useNotesStore from "../hooks/useNotesStore";
import useRepairFocusStore, { currentRepairFocus } from "../hooks/useRepairFocusStore";
import { getLocalDayKey } from "./flashcardReview";
import {
  syncCompanionReinforceToSrs,
  syncCompanionSlipToSrs,
} from "./srsMemoryBridge";
import { normalizePlateLang, recordPlateActivity } from "./dailyPlate";
import {
  buildQuestBubble,
  companionMemorySummary,
  memoryStatusLabel,
  REPAIR_COPY,
} from "./companionMemoryCopy";
import { callResponses } from "./llm";
import { normalizeCEFRLevel } from "./cefrUtils";
import {
  generationPerformanceContextFor,
  normalizeSkillTag,
  performanceContextFor,
} from "./performanceEloModel";
import { questDayDocumentId, shiftDayKey } from "./userDataSchema";
import {
  DEFAULT_SUPPORT_LANGUAGE,
  getLanguagePromptName,
  normalizeSupportLanguage,
} from "../constants/languages";

const DAY_MS = 24 * 60 * 60 * 1000;
const REINFORCED_VERIFY_DELAY_DAYS = 3;
const SUPPORT_SCRIPT_REQUIREMENTS = {
  ar: { name: "Arabic script", pattern: /[\u0600-\u06ff]/u },
  hi: { name: "Devanagari script", pattern: /[\u0900-\u097f]/u },
  ja: {
    name: "Japanese script",
    pattern: /[\u3040-\u30ff\u3400-\u9fff]/u,
  },
  ru: { name: "Cyrillic script", pattern: /[\u0400-\u04ff]/u },
  zh: { name: "Chinese characters", pattern: /[\u3400-\u9fff]/u },
};
const DISTINCTIVE_ENGLISH_WORDS = new Set([
  "answer",
  "answered",
  "captured",
  "correct",
  "ends",
  "exercise",
  "goodbye",
  "greeting",
  "greetings",
  "hello",
  "instead",
  "learner",
  "means",
  "mistake",
  "practice",
  "reinforced",
  "remember",
  "repaired",
  "said",
  "saved",
  "should",
  "starts",
  "tense",
  "today",
  "tomorrow",
  "word",
  "wrong",
  "your",
]);

function normalizeMemorySupportLang(supportLang) {
  return normalizeSupportLanguage(supportLang, DEFAULT_SUPPORT_LANGUAGE);
}

function supportLanguageGuard(supportLang) {
  const code = normalizeMemorySupportLang(supportLang);
  const languageName = getLanguagePromptName(code) || langName(code);
  const script = SUPPORT_SCRIPT_REQUIREMENTS[code];
  return [
    `The UI/support language is ${languageName}.`,
    `The "did" and "tip" values MUST be written entirely in natural ${languageName}.`,
    code === "en"
      ? ""
      : `Do not write either value in English and do not add an English translation.`,
    script
      ? `Use ${script.name}; do not romanize or transliterate the ${languageName} text.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}

function distinctiveEnglishWordCount(text) {
  return (
    String(text || "")
      .toLowerCase()
      .match(/[a-z]+/g)
      ?.filter((word) => DISTINCTIVE_ENGLISH_WORDS.has(word)).length || 0
  );
}

export function memoryTextMatchesSupportLanguage(text, supportLang) {
  const value = String(text || "").trim();
  if (!value) return true;
  const code = normalizeMemorySupportLang(supportLang);
  const script = SUPPORT_SCRIPT_REQUIREMENTS[code];
  if (script && !script.pattern.test(value)) return false;
  if (code === "en") return true;
  const englishWordCount = distinctiveEnglishWordCount(value);
  return script ? englishWordCount === 0 : englishWordCount < 2;
}

export function cleanMemoryConceptForSupportLanguage(concept, supportLang) {
  const value = String(concept || "").trim();
  const code = normalizeMemorySupportLang(supportLang);
  if (!value || code === "en") return value;
  return value
    .replace(/\s*\(([^()]*)\)/g, (match, parenthetical) =>
      distinctiveEnglishWordCount(parenthetical) > 0 ? "" : match,
    )
    .replace(/\s+/g, " ")
    .trim();
}

function enrichmentMatchesSupportLanguage(fields, supportLang) {
  return (
    memoryTextMatchesSupportLanguage(fields?.mistake, supportLang) &&
    memoryTextMatchesSupportLanguage(fields?.tip, supportLang)
  );
}

export function memoryNoteMatchesSupportLanguage(note, supportLang) {
  const normalizedSupportLang = normalizeMemorySupportLang(supportLang);
  return (
    normalizeMemorySupportLang(note?.supportLang) === normalizedSupportLang &&
    enrichmentMatchesSupportLanguage(note, normalizedSupportLang)
  );
}

// Note statuses through the lifecycle.
export const MEMORY_STATUS = {
  captured: "captured",
  queuedForRepair: "queued_for_repair",
  usedInQuest: "used_in_quest",
  reinforced: "reinforced",
  expired: "expired",
};

function displayCEFRLevel(level, fallback = "Pre-A1") {
  const normalized = normalizeCEFRLevel(level || fallback, fallback);
  return normalized === "PRE-A1" ? "Pre-A1" : normalized;
}

function isFoundationCEFRLevel(level) {
  return ["Pre-A1", "A1"].includes(displayCEFRLevel(level, "Pre-A1"));
}

// Error categories that help pick a repair mode + flavor the copy.
export const ERROR_TYPES = [
  "vocabulary",
  "grammar",
  "pronunciation",
  "listening",
  "reading",
  "writing",
  "conversation_flow",
  "phonics",
  "confidence",
  "unknown",
];

// Only a few high-signal capture sources for the MVP. Each maps to a default
// error category, which in turn suggests a repair mode.
const MODE_TO_ERROR_TYPE = {
  flashcard: "vocabulary",
  vocabulary: "vocabulary",
  grammar: "grammar",
  phonics: "phonics",
  conversation: "conversation_flow",
  tutor: "conversation_flow",
  reading: "reading",
  story: "pronunciation", // story = read a sentence aloud → pronunciation repair
};

// Deterministic-fallback mode per error type. Values must be valid REPAIR_MODES
// so the floor never picks an unroutable mode. Conversation is deliberately
// not a repair mode (free-form chat is neither captured nor offered anymore):
// listening drills happen through flashcards (TTS reps) and conversational
// production through the tutor.
const ERROR_TYPE_TO_REPAIR_MODE = {
  vocabulary: "flashcards",
  grammar: "lesson", // structured → a generated mixed-question mini-lesson
  reading: "flashcards",
  writing: "lesson",
  pronunciation: "phonics",
  phonics: "phonics",
  listening: "flashcards",
  conversation_flow: "tutor",
  confidence: "tutor",
  unknown: "flashcards",
};

export function errorTypeForMode(sourceMode) {
  return MODE_TO_ERROR_TYPE[sourceMode] || "unknown";
}

export function repairModeForError(errorType) {
  return ERROR_TYPE_TO_REPAIR_MODE[errorType] || "review";
}

export function getCompanionDayKey(now = new Date()) {
  return getLocalDayKey(now) || "";
}

export function getYesterdayKey(now = new Date()) {
  return getLocalDayKey(new Date(now.getTime() - DAY_MS)) || "";
}

export function getTomorrowKey(now = new Date()) {
  return getLocalDayKey(new Date(now.getTime() + DAY_MS)) || "";
}

/* -----------------------------------
   Reads (pure — off the user object)
----------------------------------- */
function readBucket(user, langKey) {
  const bucket = user?.companionMemory?.[langKey];
  const notes = Array.isArray(bucket?.notes) ? bucket.notes : [];
  return {
    notes,
    lastPrunedDayKey:
      typeof bucket?.lastPrunedDayKey === "string"
        ? bucket.lastPrunedDayKey
        : "",
    stats:
      bucket?.stats && typeof bucket.stats === "object" ? bucket.stats : {},
  };
}

export function getCompanionNotes(user = {}, targetLang = "es") {
  return readBucket(user, normalizePlateLang(targetLang)).notes;
}

/* -----------------------------------
   Memory stats — tiny per-day counters for the weekly recap. Notes retire
   once locked in, so the recap can't be derived from the notes themselves.
----------------------------------- */
const MEMORY_STATS_DAYS = 14;
const MEMORY_STAT_KEYS = ["repaired", "lockedIn", "reopened"];

function pruneStatsByDay(byDay = {}, referenceDayKey = "") {
  const next = {};
  const oldestKept = referenceDayKey
    ? shiftDayKey(referenceDayKey, -(MEMORY_STATS_DAYS - 1))
    : "";
  for (const [dayKey, counts] of Object.entries(byDay || {})) {
    if (!dayKey || !counts || typeof counts !== "object") continue;
    if (oldestKept && dayKey < oldestKept) continue;
    const clean = {};
    let hasCount = false;
    for (const key of MEMORY_STAT_KEYS) {
      const value = Math.max(0, Number(counts[key]) || 0);
      if (value > 0) {
        clean[key] = value;
        hasCount = true;
      }
    }
    if (hasCount) next[dayKey] = clean;
  }
  return next;
}

function mergeMemoryStats(base = {}, incoming = {}, referenceDayKey = "") {
  const byDay = {};
  for (const source of [base?.byDay, incoming?.byDay]) {
    if (!source || typeof source !== "object") continue;
    for (const [dayKey, counts] of Object.entries(source)) {
      if (!dayKey || !counts || typeof counts !== "object") continue;
      const merged = { ...(byDay[dayKey] || {}) };
      for (const key of MEMORY_STAT_KEYS) {
        const value = Math.max(
          Math.max(0, Number(merged[key]) || 0),
          Math.max(0, Number(counts[key]) || 0),
        );
        if (value > 0) merged[key] = value;
      }
      if (Object.keys(merged).length) byDay[dayKey] = merged;
    }
  }
  const effectiveRef =
    referenceDayKey || Object.keys(byDay).sort().at(-1) || "";
  const pruned = pruneStatsByDay(byDay, effectiveRef);
  return Object.keys(pruned).length ? { byDay: pruned } : {};
}

function bumpMemoryStats(stats = {}, dayKey, delta = {}) {
  if (!dayKey) return stats || {};
  const byDay = { ...(stats?.byDay || {}) };
  const today = { ...(byDay[dayKey] || {}) };
  let changed = false;
  for (const key of MEMORY_STAT_KEYS) {
    const amount = Number(delta[key]) || 0;
    if (!amount) continue;
    today[key] = Math.max(0, (Number(today[key]) || 0) + amount);
    changed = true;
  }
  if (!changed) return stats || {};
  byDay[dayKey] = today;
  return { ...(stats || {}), byDay: pruneStatsByDay(byDay, dayKey) };
}

/**
 * Last-7-days recap for the Memory drawer and the companion: how many slips
 * were repaired, how many passed their follow-up check ("locked in"), and how
 * many slipped again and were reopened.
 */
export function getMemoryWeeklyStats(user, targetLang, now = new Date()) {
  const todayKey = getCompanionDayKey(now);
  const result = { repaired: 0, lockedIn: 0, reopened: 0 };
  if (!todayKey) return result;
  const oldest = shiftDayKey(todayKey, -6);
  const byDay = readBucket(user, normalizePlateLang(targetLang)).stats?.byDay || {};
  for (const [dayKey, counts] of Object.entries(byDay)) {
    if (oldest && dayKey < oldest) continue;
    if (dayKey > todayKey) continue;
    for (const key of MEMORY_STAT_KEYS) {
      result[key] += Math.max(0, Number(counts?.[key]) || 0);
    }
  }
  return result;
}

export function isNoteLockedIn(note) {
  return (
    note?.status === MEMORY_STATUS.reinforced &&
    (Number(note.verificationCount) || 0) >= 2
  );
}

// Whole days from todayKey until the note's follow-up check opens (0 = due).
export function daysUntilVerification(note, todayKey) {
  const verifyKey = note?.verifyAfterDayKey;
  if (!verifyKey || !todayKey) return null;
  const toNoon = (key) => {
    const [y, m, d] = String(key).split("-").map(Number);
    return new Date(y, (m || 1) - 1, d || 1, 12).getTime();
  };
  const diff = Math.round((toNoon(verifyKey) - toNoon(todayKey)) / DAY_MS);
  return Number.isFinite(diff) ? Math.max(0, diff) : null;
}

// Skill tags this learner already has, so the enrichment model reuses an
// existing slug ("grammar:ser-vs-estar") instead of inventing a near-duplicate
// ("grammar:ser-estar") that would never cluster with it.
function collectKnownSkillTags(user, langKey, limit = 24) {
  const tags = new Set();
  const add = (value) => {
    const tag = normalizeSkillTag(value);
    if (tag) tags.add(tag);
  };
  for (const note of readBucket(user, langKey).notes) add(note?.skillTag);
  const intel = user?.learningIntelligence?.[langKey] || {};
  for (const entry of intel.repairSummary?.openPatterns || []) add(entry?.skillTag);
  for (const entry of intel.repairSummary?.recentlyRepaired || []) add(entry?.skillTag);
  for (const entry of intel.performanceSummary?.weakConcepts || []) add(entry?.skillTag);
  return [...tags].slice(0, limit);
}

// Notes captured today (Day T) — what the drawer celebrates as "saved for
// tomorrow".
export function getTodaysCapturedNotes(user, targetLang, now = new Date()) {
  const dayKey = getCompanionDayKey(now);
  return getCompanionNotes(user, targetLang).filter(
    (n) => n.createdDayKey === dayKey,
  );
}

// Time alone never removes a note. It leaves the day after its later check was
// passed (or after its repair, for old notes that never had a check).
function isRetiredNote(note, todayKey) {
  if (note.status === MEMORY_STATUS.expired) return true;
  if (note.status !== MEMORY_STATUS.reinforced) return false;
  if (note.verifyAfterDayKey && (Number(note.verificationCount) || 0) < 2) {
    return false;
  }
  const doneDayKey =
    note.lastReinforcedDayKey || note.usedInQuestDayKey || note.createdDayKey || "";
  return doneDayKey < todayKey;
}

export function isNoteDueForVerification(note, todayKey) {
  if (!note || !todayKey) return false;
  if (note.status !== MEMORY_STATUS.reinforced) return false;
  if ((Number(note.verificationCount) || 1) >= 2) return false;
  if (typeof note.verifyAfterDayKey !== "string" || !note.verifyAfterDayKey) {
    return false;
  }
  return note.verifyAfterDayKey <= todayKey;
}

// Notes from any prior session that still need practice, however old, so
// learners don't lose weak spots because they skipped days or had too many. Also surfaces reinforced notes whose spaced retention check is
// now due.
export function getReusableMemory(user, targetLang, now = new Date()) {
  const todayKey = getCompanionDayKey(now);
  if (!todayKey) return [];
  return getCompanionNotes(user, targetLang).filter((n) => {
    if (!n?.createdDayKey || n.createdDayKey >= todayKey) return false;
    if (isRetiredNote(n, todayKey)) return false;
    if (n.status === MEMORY_STATUS.reinforced) {
      return isNoteDueForVerification(n, todayKey);
    }
    return true;
  });
}

// Active prior-session notes shown in the Memory drawer (both awaiting repair
// and recently repaired today or awaiting verification).
export function getPriorSessionNotes(user, targetLang, now = new Date()) {
  const todayKey = getCompanionDayKey(now);
  if (!todayKey) return [];
  return getCompanionNotes(user, targetLang).filter((n) => {
    if (!n?.createdDayKey || n.createdDayKey >= todayKey) return false;
    if (isRetiredNote(n, todayKey)) return false;
    return true;
  });
}

// Has the companion saved anything worth reusing for today's quest?
export function hasReusableMemory(user, targetLang, now = new Date()) {
  return getReusableMemory(user, targetLang, now).length > 0;
}

function normalizeConceptKey(concept) {
  return String(concept || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

// Phonics captures pass the practiced card ({ card: { id, phoneme, ... } }) as
// sourceContext. Tag by the card's own identity so different sounds never
// collapse into one tag (stringifying the object gave "object-object").
function phonicsTagCandidates(sourceContext, expectedAnswer) {
  const card =
    sourceContext && typeof sourceContext === "object"
      ? sourceContext.card || sourceContext
      : null;
  const raw = card
    ? [card.id, card.phoneme, card.tts, card.letter, card.practiceWord, expectedAnswer]
    : [sourceContext, expectedAnswer];
  return raw.filter((value) => typeof value === "string" && value.trim());
}

function deriveFallbackSkillTag({
  errorType = "",
  sourceMode = "",
  sourceContext = "",
  expectedAnswer = "",
} = {}) {
  if (errorType === "phonics" || sourceMode === "phonics") {
    for (const candidate of phonicsTagCandidates(sourceContext, expectedAnswer)) {
      const sound = normalizeSkillTag(
        candidate.normalize("NFD").replace(/[̀-ͯ]/g, ""),
      );
      if (sound) return `phonics:${sound}`;
    }
    return "";
  }
  if (
    ["flashcard", "flashcards", "vocabulary"].includes(sourceMode) ||
    errorType === "vocabulary"
  ) {
    const answer = String(expectedAnswer || "").trim();
    if (answer && answer.split(/\s+/).length <= 3 && answer.length <= 32) {
      const slug = normalizeSkillTag(
        answer.normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
      );
      return slug ? `vocab:${slug}` : "";
    }
  }
  return "";
}

// Capture fires from surfaces that don't all receive npub as a prop, so fall
// back to the same resolution the rest of the app uses.
function resolveNpub(npub) {
  const direct = (npub || "").trim();
  if (direct) return direct;
  try {
    const user = useUserStore.getState?.()?.user;
    const fromUser = (user?.id || user?.local_npub || "").trim();
    if (fromUser) return fromUser;
  } catch {
    /* ignore */
  }
  if (typeof window !== "undefined") {
    return (window.localStorage.getItem("local_npub") || "").trim();
  }
  return "";
}

// All notes of a language share one saved document, so there has to be a limit.
// It is far above what a learner collects in normal use.
const MEMORY_MAX_NOTES = 200;

// Notes arrive newest first. If the log is ever full, what was already repaired
// leaves first, then looked-up answers, and mistakes still waiting leave last.
function trimMemoryNotes(notes = []) {
  const overflow = notes.length - MEMORY_MAX_NOTES;
  if (overflow <= 0) return notes;
  const isRepaired = (n) => n?.status === MEMORY_STATUS.reinforced;
  const leaving = [
    (n) => isRepaired(n),
    (n) => !isRepaired(n) && n?.assisted,
    (n) => !isRepaired(n) && !n?.assisted,
  ].flatMap((belongs) => notes.filter(belongs).reverse());
  const dropped = new Set(leaving.slice(0, overflow));
  return notes.filter((n) => !dropped.has(n));
}

function mergeMemoryNotes(remoteNotes = [], localNotes = []) {
  const notesById = new Map();
  [...remoteNotes, ...localNotes].forEach((note) =>
    notesById.set(note?.id || JSON.stringify(note), note),
  );
  return trimMemoryNotes(
    Array.from(notesById.values()).sort(
      (a, b) => (Number(b?.createdAt) || 0) - (Number(a?.createdAt) || 0),
    ),
  );
}

function patchQuestDayIntoStore(langKey, dayKey, data = {}) {
  try {
    const store = useUserStore.getState?.();
    const user = store?.user || {};
    if (!store?.patchUser) return;
    const patch = {
      questDaysLoaded: {
        ...(user.questDaysLoaded || {}),
        [questDayDocumentId(langKey, dayKey)]: true,
      },
    };
    if (data.blueprint !== undefined) {
      patch.dailyQuestBlueprint = mergeDayField(
        user.dailyQuestBlueprint,
        langKey,
        dayKey,
        data.blueprint,
      );
    }
    if (data.repair !== undefined) {
      patch.dailyQuestRepair = mergeDayField(
        user.dailyQuestRepair,
        langKey,
        dayKey,
        data.repair,
      );
    }
    if (data.explanation !== undefined) {
      patch.dailyQuestExplanations = mergeDayField(
        user.dailyQuestExplanations,
        langKey,
        dayKey,
        data.explanation,
      );
    }
    store.patchUser(patch);
  } catch (error) {
    console.warn("Failed to hydrate quest day locally:", error);
  }
}

export async function hydrateQuestDays({
  npub: rawNpub,
  targetLang,
  dayKeys = [],
}) {
  const npub = resolveNpub(rawNpub);
  const langKey = normalizePlateLang(targetLang);
  const uniqueKeys = Array.from(new Set(dayKeys.filter(Boolean)));
  if (!npub || !uniqueKeys.length) return;
  await Promise.all(
    uniqueKeys.map(async (dayKey) => {
      try {
        const snap = await getDoc(
          doc(
            database,
            "users",
            npub,
            "questDays",
            questDayDocumentId(langKey, dayKey),
          ),
        );
        patchQuestDayIntoStore(langKey, dayKey, snap.exists() ? snap.data() : {});
      } catch (error) {
        console.warn(`Failed to load quest day ${dayKey}:`, error);
      }
    }),
  );
}

export async function hydrateCompanionBucket({ npub: rawNpub, targetLang }) {
  const npub = resolveNpub(rawNpub);
  const langKey = normalizePlateLang(targetLang);
  if (!npub) return;
  try {
    const snap = await getDoc(
      doc(database, "users", npub, "companion", langKey),
    );
    const remoteBucket = snap.exists()
      ? {
          notes: Array.isArray(snap.data()?.notes) ? snap.data().notes : [],
          lastPrunedDayKey: String(snap.data()?.lastPrunedDayKey || ""),
          stats:
            snap.data()?.stats && typeof snap.data().stats === "object"
              ? snap.data().stats
              : {},
        }
      : { notes: [], lastPrunedDayKey: "", stats: {} };
    const store = useUserStore.getState?.();
    if (store?.patchUser) {
      const currentBucket = readBucket(store.user || {}, langKey);
      const bucket = {
        notes: mergeMemoryNotes(remoteBucket.notes, currentBucket.notes),
        lastPrunedDayKey: [
          currentBucket.lastPrunedDayKey,
          remoteBucket.lastPrunedDayKey,
        ].sort().at(-1) || "",
        stats: mergeMemoryStats(remoteBucket.stats, currentBucket.stats),
      };
      store.patchUser({
        companionMemory: {
          ...(store.user?.companionMemory || {}),
          [langKey]: bucket,
        },
        companionBucketsLoaded: {
          ...(store.user?.companionBucketsLoaded || {}),
          [langKey]: true,
        },
      });
    }
  } catch (error) {
    console.warn(`Failed to load companion memory for ${langKey}:`, error);
  }
}

/* -----------------------------------
   Persistence (store first, then mirror to Firestore)
----------------------------------- */
async function persistBucket(rawNpub, langKey, bucket) {
  const npub = resolveNpub(rawNpub);
  let nextBucket = bucket;
  let remoteReady = true;
  const initialUser = useUserStore.getState?.()?.user || {};
  try {
    useUserStore.getState?.()?.patchUser?.({
      companionMemory: {
        ...(initialUser.companionMemory || {}),
        [langKey]: { ...(initialUser.companionMemory?.[langKey] || {}), ...bucket },
      },
    });
  } catch {
    /* the Firestore write below remains the durable fallback */
  }

  // A capture can race boot hydration. Merge with the remote bucket before
  // the first write so an empty local store can never erase another device's
  // notes.
  if (npub && !initialUser?.companionBucketsLoaded?.[langKey]) {
    try {
      const remoteSnap = await getDoc(
        doc(database, "users", npub, "companion", langKey),
      );
      if (remoteSnap.exists()) {
        const remote = remoteSnap.data() || {};
        nextBucket = {
          ...remote,
          ...bucket,
          notes: mergeMemoryNotes(remote.notes, bucket?.notes),
          lastPrunedDayKey:
            [remote.lastPrunedDayKey, bucket?.lastPrunedDayKey]
              .filter(Boolean)
              .sort()
              .at(-1) || "",
          stats: mergeMemoryStats(remote.stats, bucket?.stats),
        };
      }
    } catch (error) {
      remoteReady = false;
      console.warn("Failed to merge companion memory before first write:", error);
    }
  }

  // Local store is the source of truth so the drawer + quest react instantly.
  try {
    const store = useUserStore.getState?.();
    const currentUser = store?.user;
    if (store?.patchUser) {
      store.patchUser({
        companionMemory: {
          ...(currentUser?.companionMemory || {}),
          [langKey]: {
            ...(currentUser?.companionMemory?.[langKey] || {}),
            ...nextBucket,
          },
        },
        companionBucketsLoaded: {
          ...(currentUser?.companionBucketsLoaded || {}),
          [langKey]: Boolean(
            initialUser?.companionBucketsLoaded?.[langKey] || remoteReady,
          ),
        },
      });
    }
  } catch (error) {
    console.warn("Failed to sync companion memory locally:", error);
  }

  if (!npub || !remoteReady) return;
  await setDoc(
    doc(database, "users", npub, "companion", langKey),
    { ...nextBucket, lang: langKey },
    { merge: true },
  ).catch((error) => {
    console.error("Failed to persist companion memory:", error);
  });
}

/* -----------------------------------
   Capture (Day T) — cheap, no AI
----------------------------------- */
// How often the learner really got this wrong. Looking at an answer is not a
// mistake, and notes saved before the count existed fall back to severity.
function noteMisses(note) {
  if (note?.assisted) return 0;
  return Number(note?.misses) || Number(note?.severity) || 1;
}

// Everything that puts a note back in line for repair, from tomorrow on.
function reopenedNoteFields(dayKey) {
  return {
    status: MEMORY_STATUS.captured,
    queuedDayKey: dayKey,
    verificationCount: 0,
    verifyAfterDayKey: null,
    expiresAfterDayKey: null,
  };
}

function buildMemoryNote({
  concept,
  userAnswer,
  expectedAnswer,
  targetLang,
  supportLang,
  sourceMode,
  sourceContext,
  cefrLevel,
  skillTag = "",
  assisted = false,
  dayKey,
  now,
}) {
  const errorType = errorTypeForMode(sourceMode);
  const normalizedSupportLang = normalizeMemorySupportLang(supportLang);
  const localizedConcept = cleanMemoryConceptForSupportLanguage(
    concept,
    normalizedSupportLang,
  );
  const resolvedTag =
    normalizeSkillTag(skillTag) ||
    deriveFallbackSkillTag({
      errorType,
      sourceMode,
      sourceContext,
      expectedAnswer,
    });
  return {
    id: `mem-${now.getTime()}-${Math.random().toString(36).slice(2, 9)}`,
    createdDayKey: dayKey,
    createdAt: now.getTime(),
    targetLang,
    supportLang: normalizedSupportLang,
    sourceMode,
    sourceContext: sourceContext || "",
    concept: localizedConcept.slice(0, 240),
    userAnswer: String(userAnswer || "").slice(0, 240),
    expectedAnswer: String(expectedAnswer || "").slice(0, 240),
    errorType,
    skillTag: resolvedTag,
    cefrLevel: displayCEFRLevel(cefrLevel, "Pre-A1"),
    severity: 1,
    // The learner was shown the answer instead of missing it.
    assisted,
    recommendedRepairMode: repairModeForError(errorType),
    companionSummary: companionMemorySummary(
      normalizedSupportLang,
      localizedConcept,
    ),
    // Filled in shortly after capture by a cheap Flash-Lite pass (enrichNote).
    // Until then they're empty and the UI falls back to companionSummary.
    mistake: "", // what the learner got wrong (support language)
    correction: String(expectedAnswer || "").slice(0, 240), // the right form
    tip: "", // one short improvement tip (support language)
    enriched: false,
    // Waits in line from this day until it is repaired; never runs out.
    queuedDayKey: dayKey,
    expiresAfterDayKey: null,
    usedInQuestDayKey: null,
    verificationCount: 0,
    verifyAfterDayKey: null,
    status: MEMORY_STATUS.captured,
  };
}

/* -----------------------------------
   Enrichment (cheap Flash-Lite pass, runs just after capture)
----------------------------------- */
// Ask the cheap model to describe the slip in plain terms: what the learner did
// wrong, the correct form, and one short tip. Returns null on any failure so the
// base note (already written) keeps its deterministic summary. Kept tiny and
// strict-JSON so it's cheap and easy to parse.
async function enrichNoteFields({
  concept,
  userAnswer,
  expectedAnswer,
  targetLang,
  supportLang,
  sourceMode,
  knownTags = [],
  assisted = false,
  helpText = "",
}) {
  const targetName = langName(targetLang);
  const normalizedSupportLang = normalizeMemorySupportLang(supportLang);
  const supportName = langName(normalizedSupportLang);
  const languageGuard = supportLanguageGuard(normalizedSupportLang);
  const patterns = canMatchGrammar(targetLang, sourceMode)
    ? await grammarLabels(targetLang).catch(() => [])
    : [];
  const input = [
    assisted
      ? `A learner studying ${targetName} asked to see the answer during a ${sourceMode} exercise instead of answering on their own.`
      : `A learner studying ${targetName} just slipped up during a ${sourceMode} exercise.`,
    `Prompt / concept: ${concept}`,
    assisted
      ? `They gave no wrong answer, so never say they made a mistake.`
      : userAnswer
        ? `What the learner answered: ${userAnswer}`
        : `The learner could not produce an answer.`,
    expectedAnswer ? `Expected answer: ${expectedAnswer}` : "",
    helpText ? `The help they were shown: ${helpText.slice(0, 600)}` : "",
    assisted
      ? `Name the skill or word they needed help with, warmly and concretely. Speak to the learner as "you", never "they" or "the learner".`
      : `Explain the slip warmly and concretely so a teammate could repair it tomorrow.`,
    languageGuard,
    `Write "did" and "tip" in ${supportName}. Write "fix" in ${targetName} when it's a word/phrase, otherwise in ${supportName}.`,
    `Write "tag" as a short lowercase English canonical skill slug (<=36 chars, e.g. "grammar:ser-vs-estar", "grammar:preterite-ir", "vocab:cuenta", "phonics:rr") naming the underlying skill so repeated mistakes cluster together.`,
    patterns.length ? "For a grammar mistake use the matching tag from this catalog when possible. Leave unrelated patterns unmatched. " + patterns.join(" ") : "",
    knownTags.length
      ? `This learner's existing skill tags: ${JSON.stringify(knownTags)}. If this slip is the same underlying skill as one of them, return that exact tag verbatim; only invent a new tag for a genuinely different skill.`
      : "",
    `Return ONLY strict minified JSON, no markdown, exactly:`,
    `{"did":"<${supportName} only: what specifically ${assisted ? "you needed help with" : "was wrong"}, <=14 words>","fix":"<the correct form or answer>","tip":"<${supportName} only: one short encouraging memory tip, <=16 words>","tag":"<lowercase skill slug>"}`,
  ]
    .filter(Boolean)
    .join("\n");

  const parseFields = (raw) => {
    const parsed = parseBlueprintJson(raw); // tolerant {...} extractor, reused
    if (!parsed) return null;
    const did = String(parsed.did || "").trim().slice(0, 200);
    const fix = String(parsed.fix || "").trim().slice(0, 200);
    const tip = String(parsed.tip || "").trim().slice(0, 200);
    const skillTag = normalizeSkillTag(parsed.tag);
    if (!did && !fix && !tip && !skillTag) return null;
    return { mistake: did, correction: fix, tip, skillTag };
  };

  let fields = null;
  try {
    fields = parseFields(await callResponses({ input }));
  } catch {
    return null;
  }
  if (!fields) return null;

  // Script-based support languages are easy to validate deterministically.
  // If the first pass leaks English, give the model one focused localization
  // pass. Never persist the leaked support text if that repair still fails.
  if (!enrichmentMatchesSupportLanguage(fields, normalizedSupportLang)) {
    const retryInput = [
      `Localize this language-learning memory record for a ${supportName} UI.`,
      languageGuard,
      `Keep "fix" in ${targetName}. Preserve its meaning exactly.`,
      `Return ONLY strict minified JSON with keys "did", "fix", and "tip".`,
      JSON.stringify({
        did: fields.mistake,
        fix: fields.correction || expectedAnswer || "",
        tip: fields.tip,
      }),
    ].join("\n");
    try {
      const repaired = parseFields(await callResponses({ input: retryInput }));
      if (repaired) fields = { ...repaired, skillTag: fields.skillTag };
    } catch {
      // The original target-language correction remains useful below.
    }
  }

  if (!enrichmentMatchesSupportLanguage(fields, normalizedSupportLang)) {
    return {
      mistake: "",
      correction: String(expectedAnswer || fields.correction || "").slice(
        0,
        200,
      ),
      tip: "",
      skillTag: fields.skillTag || "",
    };
  }
  return fields;
}

// Re-read the latest bucket and patch the just-captured note in place. Re-reading
// avoids clobbering any capture that landed in between; if the note was pruned or
// the user switched accounts, we simply skip.
async function enrichAndPatchNote({
  npub,
  langKey,
  capturedNote,
  fields,
  supportLang = "",
  concept = "",
  replaceLocalizedFields = false,
}) {
  if (!fields) return;
  const store = useUserStore.getState?.();
  const bucket = readBucket(store?.user || {}, langKey);
  const idx = bucket.notes.findIndex((n) => n.id === capturedNote.id);
  if (idx < 0) return;
  const notes = [...bucket.notes];
  const prev = notes[idx];
  // A later miss can reuse this note ID while feedback is still in flight.
  if (
    prev.sourceContext !== capturedNote.sourceContext ||
    prev.userAnswer !== capturedNote.userAnswer ||
    prev.expectedAnswer !== capturedNote.expectedAnswer ||
    prev.assisted !== capturedNote.assisted
  ) return;
  notes[idx] = {
    ...prev,
    supportLang: supportLang
      ? normalizeMemorySupportLang(supportLang)
      : prev.supportLang,
    concept: concept || prev.concept,
    skillTag: prev.skillTag?.startsWith("grammar:") ? prev.skillTag : fields.skillTag || prev.skillTag || "",
    mistake: replaceLocalizedFields
      ? fields.mistake || ""
      : fields.mistake || prev.mistake || "",
    correction: fields.correction || prev.correction || "",
    tip: replaceLocalizedFields ? fields.tip || "" : fields.tip || prev.tip || "",
    enriched: true,
  };
  await persistBucket(npub, langKey, {
    notes,
    lastPrunedDayKey: bucket.lastPrunedDayKey,
  });
}

/* -----------------------------------
   Drawer summary — one AI-written plain-text digest of the whole log
----------------------------------- */
// The Memory drawer opens with a short Flash-Lite paragraph summarizing the
// current log in the support language. Cached per language in localStorage and
// keyed to a content signature, so it regenerates only when the log actually
// changes (a new capture, enrichment landing, a status flip, expiry).

function memorySummaryStorageKey(langKey, supportLang = "en") {
  return `companionMemorySummary:${langKey}:${normalizeMemorySupportLang(
    supportLang,
  )}`;
}

// Bump when the summary prompt changes so cached summaries regenerate even
// though the log itself didn't change.
const MEMORY_SUMMARY_PROMPT_VERSION = "v3";

// Fields that would change what the summary says. Includes `enriched` so the
// summary refreshes once the capture-time diagnosis lands.
function memoryLogSignature(notes = [], supportLang = "en") {
  return `${MEMORY_SUMMARY_PROMPT_VERSION}|${supportLang}|${notes
    .map((n) => `${n.id}:${n.status}:${n.severity || 1}:${n.enriched ? 1 : 0}`)
    .join("|")}`;
}

function readCachedMemorySummary(langKey, supportLang = "en") {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(
      memorySummaryStorageKey(langKey, supportLang),
    );
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed.text === "string" ? parsed : null;
  } catch {
    return null;
  }
}

// Last generated summary for this language regardless of freshness — lets the
// drawer paint something immediately while a refresh runs in the background.
export function getCachedMemorySummaryText(targetLang, supportLang = "en") {
  return (
    readCachedMemorySummary(
      normalizePlateLang(targetLang),
      supportLang,
    )?.text || ""
  );
}

// How the learner got the answer, for the prompts that read the log.
const helpFlag = (note) =>
  note.sourceMode === "assistant" ? { askedTheAssistant: true } : { askedForTheAnswer: true };

async function generateMemorySummaryText({ notes, langKey, supportLang }) {
  const targetName = langName(langKey);
  const supportName = langName(supportLang);
  const todayKey = getCompanionDayKey();
  const yKey = getYesterdayKey();
  const feed = notes.map((n) => ({
    when:
      n.createdDayKey === todayKey
        ? "today"
        : n.createdDayKey === yKey
          ? "yesterday"
          : n.createdDayKey,
    concept: cleanMemoryConceptForSupportLanguage(n.concept, supportLang),
    learnerAnswer: n.userAnswer || "",
    correctAnswer: n.expectedAnswer || n.correction || "",
    whatWentWrong: n.mistake || "",
    activity: n.sourceMode || "",
    status: memoryStatusLabel(supportLang, n.status),
    ...(n.assisted
      ? helpFlag(n)
      : { timesMissed: n.severity || 1 }),
  }));
  const input = [
    `You write the digest line at the top of a mistake log for a ${targetName} course. Here is the current log (JSON):`,
    JSON.stringify(feed),
    `Write a compact plain-text digest of the log in ${supportName}: the dominant pattern across the slips, what was repaired, and what is still open. Name the actual concepts, quoting ${targetName} words verbatim.`,
    `Never repeat JSON field names or internal status codes. Express each status naturally in ${supportName}.`,
    supportLanguageGuard(supportLang),
    `Dry, factual, matter-of-fact — like case notes. State only what the log shows. No greeting, no praise, no encouragement, no advice, no "we"/"let's", and do not address the learner. Terse fragments are fine. 1-3 short sentences, max 40 words, plain text only — no lists, no markdown, no emojis.`,
  ].join("\n");

  const cleanSummary = (raw) =>
    String(raw || "")
      .replace(/\s+/g, " ")
      .replace(/^["'“”]+|["'“”]+$/g, "")
      .trim()
      .slice(0, 480);

  let summary = "";
  try {
    summary = cleanSummary(await callResponses({ input }));
  } catch {
    return "";
  }
  if (!summary) return "";
  if (!memoryTextMatchesSupportLanguage(summary, supportLang)) {
    const retryInput = [
      `Rewrite this mistake-log digest entirely in ${supportName}.`,
      supportLanguageGuard(supportLang),
      `Preserve quoted ${targetName} words verbatim. Do not repeat internal JSON keys or English status codes.`,
      `Return only the localized plain-text digest, with no markdown:`,
      summary,
    ].join("\n");
    try {
      summary = cleanSummary(await callResponses({ input: retryInput }));
    } catch {
      return "";
    }
  }
  return memoryTextMatchesSupportLanguage(summary, supportLang) ? summary : "";
}

const memorySummaryInflight = new Map();

/**
 * The AI summary for the current log: cached per (language, log signature) so
 * repeated drawer opens are free and it only regenerates when the log changes.
 * Concurrent callers share one in-flight generation. Returns "" when the log
 * is empty or generation fails (the drawer simply shows nothing).
 */
export async function getOrBuildMemorySummary({
  notes = [],
  targetLang,
  supportLang = "en",
}) {
  if (!notes.length) return "";
  const langKey = normalizePlateLang(targetLang);
  const signature = memoryLogSignature(notes, supportLang);

  const cached = readCachedMemorySummary(langKey, supportLang);
  if (cached?.signature === signature && cached.text) return cached.text;

  const flightKey = `${langKey}|${signature}`;
  if (memorySummaryInflight.has(flightKey)) {
    return memorySummaryInflight.get(flightKey);
  }

  const pending = generateMemorySummaryText({ notes, langKey, supportLang })
    .then((text) => {
      if (text && typeof window !== "undefined") {
        try {
          window.localStorage.setItem(
            memorySummaryStorageKey(langKey, supportLang),
            JSON.stringify({ signature, text }),
          );
        } catch {
          /* ignore quota errors — it just regenerates next open */
        }
      }
      return text;
    })
    .finally(() => memorySummaryInflight.delete(flightKey));

  memorySummaryInflight.set(flightKey, pending);
  return pending;
}

/**
 * Capture one high-signal mistake into the companion brain. Only call this for
 * genuinely useful events (a wrong answer, repeated hints) — not every action.
 * De-dupes within the same day by concept: a repeated miss bumps severity
 * instead of stacking near-identical notes. Returns the stored note (or null
 * when nothing was written).
 *
 * `assisted` means the learner was shown the answer (the help button, a flipped
 * card) rather than getting it wrong. It saves a weak spot like any other, but
 * never counts as a wrong answer for the Score and never adds to a note that
 * today already has. Missing the same thing afterwards does.
 *
 * The base note is written immediately (so a capture is never lost), then a
 * cheap Flash-Lite pass enriches it in the background with what went wrong + a
 * tip. Callers fire-and-forget; the enrichment patch lands a moment later.
 */
export async function captureCompanionMemory({
  npub: rawNpub,
  targetLang,
  supportLang = "en",
  sourceMode,
  concept,
  userAnswer,
  expectedAnswer,
  cefrLevel,
  questionWorth,
  sourceContext,
  skillTag = "",
  gradedOutcome = true,
  assisted = false,
  helpText = "", // what the help said, so the note can name the right answer
  repairMemoryId = "", // the note this exercise is repairing, when known
  now = new Date(),
}) {
  // Tutor, Conversations, and Flashcards capture without an npub prop; resolve
  // it once so Goal evidence, repair evidence, and the SRS bridge all save.
  const npub = resolveNpub(rawNpub);
  const langKey = normalizePlateLang(targetLang);
  const normalizedSupportLang = normalizeMemorySupportLang(supportLang);
  const resolvedSkillTag =
    normalizeSkillTag(skillTag) ||
    deriveFallbackSkillTag({
      errorType: errorTypeForMode(sourceMode),
      sourceMode,
      sourceContext,
      expectedAnswer,
    });
  if (gradedOutcome && !assisted) {
    void recordGradedOutcome({
      npub: resolveNpub(npub), targetLang, success: false,
      questionLevel: cefrLevel, worth: questionWorth, mode: sourceMode, concept,
      skillTag: resolvedSkillTag,
    }).catch((error) => console.warn("Score save failed:", error));
  }
  const goalFocus = currentGoalFocus();
  if (goalFocus && goalFocus.npub === npub && goalFocus.targetLang === langKey) {
    await recordLearningEvidence({ npub, targetLang, kind: "goal", event: {
      id: `goal-slip:${Date.now()}:${sourceMode}`, goalId: goalFocus.blueprint.goalId,
      target: concept, skillTag: resolvedSkillTag,
      observation: userAnswer || "", expectedAnswer: expectedAnswer || "", mode: goalFocus.blueprint.mode,
      domain: sourceMode, success: false, support: assisted ? "modeled" : "prompted",
    } });
    // Let clean lexical slips from Goal practice flow into FSRS flashcards too
    // (still bounded by daily/active caps and clean lexical gates).
    if (expectedAnswer && sourceMode !== "grammar" && !resolvedSkillTag?.startsWith("grammar:")) {
      const cleanConcept = cleanMemoryConceptForSupportLanguage(
        concept,
        normalizedSupportLang,
      );
      void syncCompanionSlipToSrs({
        npub,
        targetLang: langKey,
        supportLang: normalizedSupportLang,
        sourceMode,
        concept: cleanConcept || concept,
        expectedAnswer,
        cefrLevel,
        goalId: goalFocus.blueprint.goalId,
        now,
      }).catch((error) => console.warn("Goal SRS memory slip sync skipped:", error));
    }
    return null;
  }
  const stepMemoryIds = currentRepairFocus()?.plan?.memoryIds || [];
  if (repairMemoryId && stepMemoryIds.includes(repairMemoryId)) {
    // Flipping a card is how self-rated recall works, so only a miss counts.
    if (assisted) return null;
    return noteRepairMiss({ npub, targetLang: langKey, memoryIds: [repairMemoryId], now });
  }
  const trimmedConcept = cleanMemoryConceptForSupportLanguage(
    concept,
    normalizedSupportLang,
  );
  if (!trimmedConcept) return null;
  const dayKey = getCompanionDayKey(now);
  if (!dayKey) return null;

  const store = useUserStore.getState?.();
  const currentUser = store?.user || {};
  const bucket = readBucket(currentUser, langKey);
  const notes = [...bucket.notes];

  const conceptKey = normalizeConceptKey(trimmedConcept);
  // Inherit a previously enriched skillTag if an active note already matches
  // this concept, so immediate evidence updates can cluster right away.
  const inheritedTag =
    resolvedSkillTag ||
    notes.find(
      (n) => normalizeConceptKey(n.concept) === conceptKey && n.skillTag,
    )?.skillTag ||
    "";
  const sameSlip = (n) =>
    n.sourceMode === sourceMode &&
    normalizeConceptKey(n.concept) === conceptKey;
  let dupeIndex = notes.findIndex(
    (n) =>
      n.createdDayKey === dayKey &&
      ((inheritedTag && n.skillTag && n.skillTag === inheritedTag) ||
        sameSlip(n)),
  );
  // The same word, sound or exercise from an earlier day is still one weak
  // spot. Different examples of one grammar rule stay separate notes.
  if (dupeIndex < 0) {
    // Words also match on the answer: their tag may have been renamed since.
    const wordKey = inheritedTag.startsWith("vocab:")
      ? normalizeConceptKey(expectedAnswer)
      : "";
    dupeIndex = notes.findIndex(
      (n) =>
        !isRetiredNote(n, dayKey) &&
        ((/^(vocab|phonics):/.test(inheritedTag) &&
          n.skillTag === inheritedTag) ||
          (wordKey &&
            n.errorType === "vocabulary" &&
            normalizeConceptKey(n.expectedAnswer) === wordKey) ||
          sameSlip(n)),
    );
  }

  if (assisted && dupeIndex >= 0) return notes[dupeIndex];

  let stored;
  let shouldEnrich = false;
  let missedAgainLater = false;
  let stats = bucket.stats;
  if (dupeIndex >= 0) {
    // Same slip again — strengthen the signal rather than duplicate it.
    const existing = notes[dupeIndex];
    missedAgainLater = existing.createdDayKey !== dayKey;
    if (existing.status === MEMORY_STATUS.reinforced) {
      stats = bumpMemoryStats(stats, dayKey, { reopened: 1 });
    }
    const supportLanguageChanged =
      normalizeMemorySupportLang(existing.supportLang) !==
      normalizedSupportLang;
    // A grammar pattern groups several exercises. Keep the note's history,
    // but replace the entire example when a different answer is captured.
    const grammarExample = inheritedTag.startsWith("grammar:") ||
      existing.skillTag?.startsWith("grammar:");
    const latestAnswer = String(userAnswer || "").slice(0, 240);
    const latestExpected = String(expectedAnswer || "").slice(0, 240);
    const replaceExample = grammarExample && (
      existing.sourceContext !== (sourceContext || "") ||
      existing.sourceMode !== sourceMode ||
      existing.userAnswer !== latestAnswer ||
      existing.expectedAnswer !== latestExpected ||
      Boolean(existing.assisted)
    );
    const needsNewText = replaceExample || supportLanguageChanged || Boolean(existing.assisted);
    stored = {
      ...existing,
      // Missing it again undoes an earlier repair and its planned check.
      ...reopenedNoteFields(dayKey),
      // One that was still waiting keeps its place in line.
      ...(existing.status !== MEMORY_STATUS.reinforced && {
        queuedDayKey: existing.queuedDayKey || existing.createdDayKey,
      }),
      createdDayKey: dayKey,
      ...(stepMemoryIds.includes(existing.id) && { missedRepairDayKey: dayKey }),
      supportLang: normalizedSupportLang,
      skillTag: existing.skillTag || inheritedTag || "",
      misses: noteMisses(existing) + 1,
      severity: Math.min(3, (Number(existing.severity) || 1) + 1),
      userAnswer: grammarExample ? latestAnswer : latestAnswer || existing.userAnswer || "",
      ...(replaceExample && {
        sourceMode,
        sourceContext: sourceContext || "",
        skillTag: inheritedTag || existing.skillTag,
        concept: trimmedConcept.slice(0, 240),
        cefrLevel: displayCEFRLevel(cefrLevel, "Pre-A1"),
        errorType: errorTypeForMode(sourceMode),
        recommendedRepairMode: repairModeForError(errorTypeForMode(sourceMode)),
        expectedAnswer: latestExpected,
        correction: latestExpected,
      }),
      createdAt: now.getTime(),
      companionSummary: companionMemorySummary(
        normalizedSupportLang,
        trimmedConcept,
      ),
      // A miss after help is a real mistake now, so describe it as one.
      assisted: false,
      mistake: needsNewText ? "" : existing.mistake || "",
      tip: needsNewText ? "" : existing.tip || "",
      enriched: needsNewText ? false : existing.enriched,
    };
    shouldEnrich =
      !stored.enriched ||
      !enrichmentMatchesSupportLanguage(stored, normalizedSupportLang);
    notes.splice(dupeIndex, 1);
    notes.unshift(stored);
  } else {
    stored = buildMemoryNote({
      concept: trimmedConcept,
      userAnswer,
      expectedAnswer,
      targetLang: langKey,
      supportLang: normalizedSupportLang,
      sourceMode,
      sourceContext,
      cefrLevel,
      skillTag: inheritedTag,
      assisted,
      dayKey,
      now,
    });
    shouldEnrich = true;
    notes.unshift(stored);
  }

  // Keep the log small even within a single heavy day.
  const trimmed = trimMemoryNotes(notes);
  await persistBucket(npub, langKey, {
    notes: trimmed,
    lastPrunedDayKey: bucket.lastPrunedDayKey,
    ...(stats !== bucket.stats && { stats }),
  });

  void recordLearningEvidence({ npub, targetLang: langKey, event: {
    id: `${stored.id}:${stored.severity}${missedAgainLater ? `:${dayKey}` : ""}`, target: stored.concept, skillTag: stored.skillTag || "",
    expectedAnswer: stored.expectedAnswer,
    observation: stored.userAnswer, mode: stored.recommendedRepairMode, domain: stored.errorType,
    severity: stored.severity, success: false, support: assisted ? "modeled" : "prompted",
  } }).catch(error => console.warn("Repair intelligence save failed:", error));

  // A tutor or lesson slip can get its grammar tag during enrichment. Wait
  // for that classification before seeding a vocabulary card.
  const awaitTag = shouldEnrich && canMatchGrammar(langKey, sourceMode);
  const syncVocabulary = tag => {
    if (!stored.expectedAnswer || tag?.startsWith("grammar:") || sourceMode === "grammar") return;
    void syncCompanionSlipToSrs({
      npub,
      targetLang: langKey,
      supportLang: normalizedSupportLang,
      sourceMode,
      concept: trimmedConcept,
      expectedAnswer: stored.expectedAnswer,
      cefrLevel,
      now,
    }).catch((error) => console.warn("SRS memory slip sync skipped:", error));
  };
  if (!awaitTag) syncVocabulary(stored.skillTag);

  // Celebrate the notes/memory action-bar button so the capture is visible —
  // centralized here so EVERY capture source (flashcards, vocab, grammar,
  // tutor, phonics, conversation) gets the same crystal-shard animation,
  // including the realtime modes that capture asynchronously.
  try {
    useNotesStore.getState?.().triggerDoneAnimation?.();
  } catch {
    /* non-fatal: the note is already saved */
  }

  // Background enrichment (cheap Flash-Lite): describe the slip + a tip, then
  // patch the note a moment later. Fire-and-forget so capture stays snappy, and
  // only for notes not already enriched (a repeated miss keeps its first pass).
  const nudgeGrammar = tag => {
    if (assisted || sourceContext?.startsWith?.("grammar:") || !tag?.startsWith("grammar:")) return;
    void signalGrammar(npub, langKey, tag, "slip", now, stored).catch(error => console.warn("Grammar memory", error));
  };
  nudgeGrammar(stored.skillTag);
  if (shouldEnrich) {
    void enrichNoteFields({
      concept: trimmedConcept,
      userAnswer: stored.userAnswer,
      expectedAnswer: stored.expectedAnswer || stored.correction,
      targetLang: langKey,
      supportLang: normalizedSupportLang,
      sourceMode,
      knownTags: collectKnownSkillTags(
        useUserStore.getState?.()?.user || {},
        langKey,
      ),
      assisted,
      helpText,
    }).then((fields) => {
      if (awaitTag) syncVocabulary(stored.skillTag?.startsWith("grammar:") ? stored.skillTag : fields?.skillTag);
      if (!stored.skillTag?.startsWith("grammar:")) nudgeGrammar(fields?.skillTag);
      return enrichAndPatchNote({
        npub,
        langKey,
        capturedNote: stored,
        fields,
        supportLang: normalizedSupportLang,
        replaceLocalizedFields: true,
      });
    });
  }

  return stored;
}

/* -----------------------------------
   Questions typed to the menu assistant
----------------------------------- */
// That chat is open ended, so this is picky on purpose: only a question about
// one specific word or rule is saved, and anything unclear is left out. The note
// is all it writes (no Score, no flashcard), so Undo takes everything back.
const ASSISTANT_NOTES_PER_DAY = 3;
const removedAssistantTopics = new Set(); // undone since the app opened
let assistantQuestionQueue = Promise.resolve();

// Compare wording without accents, capitals or punctuation.
function plainWords(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function assistantTopicKeys(langKey, { skillTag, expectedAnswer }) {
  return [skillTag, plainWords(expectedAnswer)]
    .filter(Boolean)
    .map((topic) => `${langKey}|${topic}`);
}

// A check that hangs would hold up the next question's.
const ASSISTANT_CHECK_LIMIT_MS = 40000;
const askWithinLimit = (input) => {
  let timer;
  return Promise.race([
    callResponses({ input }),
    new Promise((resolve) => {
      timer = setTimeout(resolve, ASSISTANT_CHECK_LIMIT_MS, "");
    }),
  ]).finally(() => clearTimeout(timer));
};

async function readAssistantQuestion({ question, reply, history, wordBreakdown, langKey, supportLang, knownTags, savedToday }) {
  const targetName = langName(langKey);
  const supportName = langName(supportLang);
  const parsed = parseBlueprintJson(await askWithinLimit([
    `A learner of ${targetName} typed something to the study assistant in their language app. Decide whether it shows ONE specific thing in ${targetName} they did not know and should practice tomorrow.`,
    `Save it only when they ask about one specific ${targetName} word, phrase or grammar point: how to say it, what it means, or when or why it is used.`,
    `Do NOT save: questions about the app, study plans or advice; culture or facts; small talk or thanks; ${targetName} they wrote just to chat; broad requests (a whole topic, a list of words, "teach me the past tense"); long texts to write or translate; questions about another language. If you are unsure, do not save.`,
    wordBreakdown ? `They are using the word-breakdown mode, where a short phrase on its own means "how do I say this?".` : "",
    savedToday.length
      ? `Already saved from this chat today: ${JSON.stringify(savedToday.map((n) => `${n.concept} = ${n.expectedAnswer}`))}. If this continues one of them (another form of that word, another example, more detail), do not save it again.`
      : "",
    history ? `Earlier messages, only to understand the question:\n${history.slice(-1200)}` : "",
    `What they typed:\n${question}`,
    `What the assistant answered:\n${reply.slice(0, 1500)}`,
    knownTags.length
      ? `Existing skill tags: ${JSON.stringify(knownTags)}. If this is the same word or rule as one of them, return that exact tag.`
      : "",
    supportLanguageGuard(supportLang),
    `"prompt" is a small practice cue in ${supportName} whose answer is "answer". For a word or phrase, only its plain ${supportName} translation, like a dictionary entry ("bread"): no riddle, no description, no "how do you say". For grammar, one concrete sentence or situation to put into ${targetName} ("I went to the market yesterday"), never the name or description of a rule. Never write the ${targetName} answer in it.`,
    `Return ONLY strict minified JSON, no markdown. Either {"save":false} or exactly:`,
    `{"save":true,"kind":"word" or "grammar","prompt":"<${supportName} only, <=12 words>","answer":"<the ${targetName} word or short phrase they needed, copied from the assistant's answer, <=6 words>","did":"<${supportName} only: what you asked about, speaking to the learner as "you", <=14 words>","tip":"<${supportName} only: one short encouraging memory tip, <=16 words>","tag":"<lowercase English skill slug, <=36 chars, e.g. "vocab:pan", "grammar:ser-vs-estar">"}`,
  ].filter(Boolean).join("\n")));
  if (parsed?.save !== true) return null;

  const concept = String(parsed.prompt || "").trim();
  const expectedAnswer = String(parsed.answer || "").trim();
  const answerWords = plainWords(expectedAnswer);
  if (!concept || concept.length > 120 || !answerWords || expectedAnswer.length > 80) return null;
  if (plainWords(concept) === answerWords) return null; // the cue would be the answer
  if (!plainWords(`${question} ${reply}`).includes(answerWords)) return null; // never invent one
  if (!memoryTextMatchesSupportLanguage(concept, supportLang)) return null;

  const grammar = parsed.kind === "grammar";
  const tag = normalizeSkillTag(parsed.tag);
  const fields = {
    mistake: String(parsed.did || "").trim().slice(0, 200),
    tip: String(parsed.tip || "").trim().slice(0, 200),
  };
  return {
    concept,
    expectedAnswer,
    errorType: grammar ? "grammar" : "vocabulary",
    // A tag the learner already has means "the same thing": keep it.
    skillTag: knownTags.includes(tag)
      ? tag
      : (!grammar && deriveFallbackSkillTag({ errorType: "vocabulary", expectedAnswer })) || tag,
    ...(enrichmentMatchesSupportLanguage(fields, supportLang) ? fields : { mistake: "", tip: "" }),
  };
}

async function saveAssistantQuestion({ targetLang, supportLang, question, reply, history = "", wordBreakdown = false, npub, now }) {
  const langKey = normalizePlateLang(targetLang);
  const normalizedSupportLang = normalizeMemorySupportLang(supportLang);
  const dayKey = getCompanionDayKey(now);
  // Past this length it is a text to work on, not a question.
  if (!question || question.length > 300 || !reply || !dayKey) return null;

  const user = () => useUserStore.getState?.()?.user || {};
  const savedToday = readBucket(user(), langKey).notes.filter(
    (n) => n.createdDayKey === dayKey && n.sourceMode === "assistant",
  );
  if (savedToday.length >= ASSISTANT_NOTES_PER_DAY) return null;

  const found = await readAssistantQuestion({
    question, reply, history, wordBreakdown, langKey,
    supportLang: normalizedSupportLang,
    knownTags: collectKnownSkillTags(user(), langKey),
    savedToday,
  });
  if (!found || resolveNpub() !== npub) return null; // someone else signed in meanwhile
  if (assistantTopicKeys(langKey, found).some((key) => removedAssistantTopics.has(key))) return null;

  // Follow-ups, and anything already waiting for review, stay one note.
  const bucket = readBucket(user(), langKey);
  const alreadyWaiting = bucket.notes.some(
    (n) =>
      n.status !== MEMORY_STATUS.reinforced &&
      n.status !== MEMORY_STATUS.expired &&
      ((found.skillTag && n.skillTag === found.skillTag) ||
        plainWords(n.expectedAnswer || n.correction) === plainWords(found.expectedAnswer) ||
        normalizeConceptKey(n.concept) === normalizeConceptKey(found.concept)),
  );
  if (alreadyWaiting) return null;

  const note = {
    ...buildMemoryNote({
      ...found,
      targetLang: langKey,
      supportLang: normalizedSupportLang,
      sourceMode: "assistant",
      sourceContext: "assistant",
      cefrLevel: performanceContextFor(user(), langKey).suggestedQuestionLevel,
      assisted: true,
      dayKey,
      now,
    }),
    errorType: found.errorType,
    recommendedRepairMode: repairModeForError(found.errorType),
    mistake: found.mistake,
    tip: found.tip,
    enriched: true,
  };
  await persistBucket(npub, langKey, {
    notes: trimMemoryNotes([note, ...bucket.notes]),
    lastPrunedDayKey: bucket.lastPrunedDayKey,
  });
  try {
    useNotesStore.getState?.().triggerDoneAnimation?.();
  } catch {
    /* non-fatal: the note is already saved */
  }
  return note;
}

/**
 * Save a weak spot from a question typed to the menu assistant, once its answer
 * is complete. Returns the new note, or null when there was nothing to save.
 * One at a time, so a quick follow-up sees the note before it.
 */
export function captureAssistantQuestion({ now = new Date(), ...args }) {
  const npub = resolveNpub();
  const saving = assistantQuestionQueue
    .then(() => saveAssistantQuestion({ ...args, npub, now }))
    .catch((error) => {
      console.warn("Assistant question save failed:", error);
      return null;
    });
  assistantQuestionQueue = saving;
  return saving;
}

/** Undo for the line under the assistant's reply. */
export async function removeAssistantNote({ targetLang, noteId }) {
  const langKey = normalizePlateLang(targetLang);
  const bucket = readBucket(useUserStore.getState?.()?.user || {}, langKey);
  const note = bucket.notes.find((n) => n.id === noteId);
  // Missing it since then makes it a real mistake, which Undo leaves alone.
  if (!note?.assisted) return false;
  for (const key of assistantTopicKeys(langKey, note)) removedAssistantTopics.add(key);
  await persistBucket(resolveNpub(), langKey, {
    notes: bucket.notes.filter((n) => n.id !== noteId),
    lastPrunedDayKey: bucket.lastPrunedDayKey,
  });
  return true;
}

const memoryLocalizationInflight = new Map();

/**
 * Repairs recent stored diagnosis/tip text when it was generated in the wrong
 * UI language, and relocalizes it when the learner changes support language.
 * Raw answers and target-language corrections remain untouched.
 */
export async function ensureCompanionMemoryLocalization({
  npub,
  targetLang,
  supportLang = "en",
  notes = [],
}) {
  const langKey = normalizePlateLang(targetLang);
  const normalizedSupportLang = normalizeMemorySupportLang(supportLang);
  const candidates = notes.filter((note) => {
    return (
      !memoryNoteMatchesSupportLanguage(note, normalizedSupportLang) ||
      cleanMemoryConceptForSupportLanguage(
        note?.concept,
        normalizedSupportLang,
      ) !== note?.concept
    );
  });
  if (!candidates.length) return;

  const flightKey = `${langKey}|${normalizedSupportLang}|${candidates
    .map((note) => note.id)
    .join(",")}`;
  if (memoryLocalizationInflight.has(flightKey)) {
    return memoryLocalizationInflight.get(flightKey);
  }

  const pending = (async () => {
    for (const note of candidates) {
      const detailsNeedLocalization = !memoryNoteMatchesSupportLanguage(
        note,
        normalizedSupportLang,
      );
      const generatedFields = await enrichNoteFields({
        concept: note.concept,
        userAnswer: note.userAnswer,
        expectedAnswer: note.expectedAnswer || note.correction,
        targetLang: langKey,
        supportLang: normalizedSupportLang,
        sourceMode: note.sourceMode,
        assisted: Boolean(note.assisted),
      });
      const fields =
        generatedFields ||
        (detailsNeedLocalization
          ? {
              mistake: "",
              correction: note.expectedAnswer || note.correction || "",
              tip: "",
            }
          : {
              mistake: note.mistake || "",
              correction: note.correction || note.expectedAnswer || "",
              tip: note.tip || "",
            });
      await enrichAndPatchNote({
        npub,
        langKey,
        capturedNote: note,
        fields,
        supportLang: normalizedSupportLang,
        concept: cleanMemoryConceptForSupportLanguage(
          note.concept,
          normalizedSupportLang,
        ),
        replaceLocalizedFields: true,
      });
    }
  })().finally(() => memoryLocalizationInflight.delete(flightKey));

  memoryLocalizationInflight.set(flightKey, pending);
  return pending;
}

function repairLessonLevelGuard(cefrLevel) {
  const level = displayCEFRLevel(cefrLevel, "Pre-A1");
  if (level === "Pre-A1") {
    return [
      "REPAIR LEVEL GUARD: The learner is Pre-A1/A0.",
      "Use only memorized high-frequency chunks, greetings, names, numbers, simple present-tense phrases, and one-clause sentences of about 3-6 words.",
      "Do not introduce, name, compare, or test past tenses, preterite/indefinite/imperfect, subjunctive, conditional, object pronouns, or multi-clause grammar.",
      "If the weak spot is advanced, downshift it into recognition or practice of one useful beginner word/chunk instead of teaching the advanced rule.",
    ].join(" ");
  }
  if (level === "A1") {
    return [
      "REPAIR LEVEL GUARD: The learner is A1.",
      "Use basic everyday vocabulary, simple present-tense patterns, memorized chunks, and short one-clause sentences.",
      "Do not introduce, name, compare, or test past tenses, preterite/indefinite/imperfect, subjunctive, conditional, or advanced grammar.",
      "If the weak spot is advanced, downshift it into one useful beginner-safe word/chunk.",
    ].join(" ");
  }
  return `REPAIR LEVEL GUARD: Keep every exercise within CEFR ${level}; the repair topic must not exceed that level.`;
}

/**
 * Build an ephemeral skill-tree lesson from a repair plan. This is a REAL
 * lesson object — same shape handleStartLesson consumes — so repair runs
 * through the actual lesson view (top nav tabs, XP bar, bottom action bar) and
 * the real engines (Vocabulary/Grammar/Reading/Stories/RealTime), each seeded
 * via lessonContent { topic, words, focusPoints } so generation stays strictly
 * on the weak material. It is never persisted to the learning path: `isRepair`
 * makes App skip lesson-progress writes, and completion (XP goal, same as any
 * lesson) reinforces the memory notes instead.
 */
export function buildEphemeralRepairLesson({
  plan,
  targetLang,
  cefrLevel = "Pre-A1",
  dayKey,
  recommendedMode = "lesson",
  stepIndex = 0,
}) {
  const items = Array.isArray(plan?.items) ? plan.items : [];
  const concepts = items.map((it) => it?.concept).filter(Boolean);
  if (!concepts.length) return null;
  const lessonCefrLevel = performanceContextFor(
    useUserStore.getState().user,
    targetLang,
  ).suggestedQuestionLevel || displayCEFRLevel(cefrLevel, "Pre-A1");
  const isFoundationLevel = isFoundationCEFRLevel(lessonCefrLevel);
  const levelGuard = repairLessonLevelGuard(lessonCefrLevel);

  // Target-language material the engines should drill: prefer the corrected
  // form; fall back to the concept label.
  const rawWords = items
    .map((it) => it?.expectedAnswer || it?.concept)
    .filter(Boolean);
  const words = rawWords;
  const repairTargets = isFoundationLevel
    ? words
    : words.length
      ? words
      : concepts;
  const focusPoints = [
        ...items
          .map((it) => {
            const tip = it?.summary || "";
            return tip ? `${it.concept}: ${tip}` : it?.concept;
          })
          .filter(Boolean),
      ];

  // `flashcards` repair = pure recall → the vocabulary engine (it includes the
  // flashcard submodule). `lesson` repair = the FULL lesson experience at every
  // CEFR level: every submodule except game review, all seeded with the same
  // weak material. The level guard controls difficulty without hiding modes.
  const modes =
    recommendedMode === "flashcards"
      ? ["vocabulary"]
      : [...REPAIR_LESSON_MODES];

  const topic = isFoundationLevel
    ? repairTargets.length
      ? `beginner repair with these words or chunks: ${repairTargets.join("; ")}`
      : "beginner repair based on recent weak spots"
    : concepts.join("; ");
  const content = {};
  modes.forEach((m) => {
    content[m] = {
      topic,
      words,
      focusPoints,
      cefrLevel: lessonCefrLevel,
      isRepair: true,
      levelGuard,
      repairTargets,
    };
  });

  return {
    // Step-scoped id: each repair step is its own ephemeral lesson, so a
    // restored activeLesson from an earlier step can't be mistaken for the
    // current one.
    id: `repair-${normalizePlateLang(targetLang)}-${dayKey || getCompanionDayKey()}-s${Math.max(0, Number(stepIndex) || 0)}`,
    isRepair: true,
    title: { ...REPAIR_COPY.title },
    description: { ...REPAIR_COPY.intro },
    cefrLevel: lessonCefrLevel,
    curriculumCefrLevel: displayCEFRLevel(cefrLevel, "Pre-A1"),
    // Small goal: about one right answer per note, and never fewer than two.
    xpReward: Math.max(10, items.length * 5),
    modes,
    content,
    // Completion data embedded in the lesson itself so finishing still flips
    // the repair course + reinforces notes even if the in-memory repair focus
    // was lost (e.g. the app reloaded mid-lesson and restored activeLesson
    // from localStorage).
    repairTarget: Math.max(1, Number(plan?.target) || items.length || 1),
    repairMemoryIds: Array.isArray(plan?.memoryIds) ? plan.memoryIds : [],
    repairItems: items,
  };
}

/**
 * Complete an ephemeral repair lesson (one step of the day's repair) from the
 * data embedded in the lesson object (see buildEphemeralRepairLesson).
 * Prefers the live repair focus when present (clears it too); otherwise falls
 * back to the embedded target/ids so a reload mid-lesson can't strand the
 * repair course. Step lessons carry target 1, so finishing one advances the
 * repair course by exactly one step.
 */
// Repair steps complete only when the routed surface saw the learner succeed,
// so a missing evidence object means "succeeded, details unknown" — never a
// silent failure (which used to reopen just-repaired patterns in the learning
// model while companion memory marked them repaired). An explicit
// success:false is always honored.
function resolveRepairOutcome(evidence = {}, fallbackObservation = "Completed the routed repair step.") {
  const success = evidence?.success !== false;
  const support = typeof evidence?.support === "string" && evidence.support
    ? evidence.support
    : "prompted";
  const observation = String(evidence?.observation || "").trim() ||
    (success ? fallbackObservation : "");
  return { success, support, observation };
}

export async function completeRepairLesson({ lesson, npub, targetLang, evidence = lesson?.repairEvidence || {} }) {
  const focus = currentRepairFocus();
  if (focus) {
    await completeRepairFocus(evidence);
    return;
  }
  const target = Math.max(1, Number(lesson?.repairTarget) || 1);
  // Parallel, like completeRepairFocus: local store patches flip the course
  // instantly; the commutative increment(1) writes settle in the background.
  const pending = [];
  for (let i = 0; i < target; i += 1) {
    pending.push(recordPlateActivity(npub, "repair", targetLang));
  }
  const outcome = resolveRepairOutcome(evidence, "Completed the repair lesson objective.");
  const { practicedItems, practicedMemoryIds } = repairStepResults({
    items: lesson?.repairItems || [],
    memoryIds: Array.isArray(lesson?.repairMemoryIds) ? lesson.repairMemoryIds : [],
    outcome,
    practicedIds: evidence?.practicedIds,
    langKey: normalizePlateLang(targetLang),
    now: new Date(),
  });
  for (const { item, success } of practicedItems) {
    pending.push(recordLearningEvidence({ npub, targetLang, event: {
      id: `repair:${lesson.id}:${item.memoryId || item.concept}`, target: item.originalConcept || item.concept,
      skillTag: item.skillTag || "",
      expectedAnswer: item.expectedAnswer, mode: "lesson", domain: item.errorType,
      success, observation: outcome.observation, support: outcome.support,
    } }));
  }
  if (practicedMemoryIds.length) {
    pending.push(markMemoryReinforced({
      npub, targetLang, memoryIds: practicedMemoryIds, success: outcome.success, support: outcome.support,
    }));
  }
  await Promise.all(pending);
}

/* -----------------------------------
   Clean-up — runs at boot
----------------------------------- */
/**
 * Drop notes the learner is done with (see isRetiredNote). Anything still
 * waiting for its repair or its later check stays. Idempotent per day via lastPrunedDayKey, and a no-op write when nothing
 * changed. Safe to call on every boot.
 */
export async function pruneCompanionMemory({
  npub,
  targetLang,
  now = new Date(),
}) {
  const langKey = normalizePlateLang(targetLang);
  const dayKey = getCompanionDayKey(now);
  if (!dayKey) return;

  const store = useUserStore.getState?.();
  const currentUser = store?.user || {};
  const bucket = readBucket(currentUser, langKey);
  if (bucket.lastPrunedDayKey === dayKey) return; // already pruned today

  const kept = bucket.notes.filter((n) => !isRetiredNote(n, dayKey));

  // Only write when we actually removed something. This is deliberate: if
  // this runs before the user doc has loaded (store notes empty), we must NOT
  // write an empty array back — that would clobber the real notes on the
  // server. A no-op (nothing to remove / nothing loaded) writes nothing.
  if (kept.length === bucket.notes.length) return;

  await persistBucket(npub, langKey, {
    notes: kept,
    lastPrunedDayKey: dayKey,
  });
}

/**
 * Record the outcome of a repair attempt on a set of notes.
 *
 * success → first repair schedules a cold follow-up check (timing shared with
 * the learning model via verificationDelayDaysForSupport), which waits until done;
 * passing that check "locks in" the note, which retires after today.
 *
 * failure → the note is reopened (back to captured, severity +1, follow-up
 * reset) so tomorrow's repair picks it up again. A failed follow-up check is
 * real evidence the skill didn't stick, so it never counts as verified.
 * A note missed during this repair (see noteRepairMiss) counts as a failure
 * even though the learner got it right in the end.
 */
export async function markMemoryReinforced({
  skipGrammarSchedule = false,
  npub,
  targetLang,
  memoryIds = [],
  success = true,
  support = "prompted",
  now = new Date(),
}) {
  if (!memoryIds.length) return;
  const langKey = normalizePlateLang(targetLang);
  const dayKey = getCompanionDayKey(now);
  const idSet = new Set(memoryIds);
  const verifyDelayDays = verificationDelayDaysForSupport(support);

  const store = useUserStore.getState?.();
  const currentUser = store?.user || {};
  const bucket = readBucket(currentUser, langKey);
  let touched = false;
  const delta = { repaired: 0, lockedIn: 0, reopened: 0 };
  const newlyLockedIn = [];
  const reinforcedIds = new Set();
  const notes = bucket.notes.map((n) => {
    if (!idSet.has(n.id)) return n;
    touched = true;
    if (success === false || n.missedRepairDayKey === dayKey) {
      delta.reopened += 1;
      return {
        ...n,
        ...reopenedNoteFields(dayKey),
        severity: Math.min(3, (Number(n.severity) || 1) + 1),
        lastAttemptDayKey: dayKey,
        reopenedDayKey: dayKey,
      };
    }
    reinforcedIds.add(n.id);
    const priorChecks = Number(n.verificationCount) || (n.status === MEMORY_STATUS.reinforced ? 1 : 0);
    const nextChecks = Math.min(2, priorChecks + 1);
    const isFullyVerified = nextChecks >= 2;
    if (isFullyVerified && priorChecks < 2) {
      delta.lockedIn += 1;
      newlyLockedIn.push(n);
    } else if (!isFullyVerified) {
      delta.repaired += 1;
    }
    return {
      ...n,
      status: MEMORY_STATUS.reinforced,
      usedInQuestDayKey: n.usedInQuestDayKey || dayKey,
      lastReinforcedDayKey: dayKey,
      lastAttemptDayKey: dayKey,
      verificationCount: nextChecks,
      ...(isFullyVerified ? { lockedInDayKey: n.lockedInDayKey || dayKey } : {}),
      verifyAfterDayKey: isFullyVerified
        ? null
        : shiftDayKey(dayKey, verifyDelayDays) ||
          getLocalDayKey(new Date(now.getTime() + verifyDelayDays * DAY_MS)) ||
          null,
      expiresAfterDayKey: isFullyVerified ? dayKey : null,
    };
  });
  if (!touched) return;

  await persistBucket(npub, langKey, {
    notes,
    lastPrunedDayKey: bucket.lastPrunedDayKey,
    stats: bumpMemoryStats(bucket.stats, dayKey, delta),
  });

  // The "locked in" moment: a passed follow-up check is the payoff of the
  // whole memory loop, so make it visible (crystal + caption), once per note.
  if (newlyLockedIn.length) {
    try {
      const first = newlyLockedIn[0];
      useNotesStore.getState?.().triggerLockInCelebration?.({
        concept: first.correction || first.expectedAnswer || first.concept || "",
        count: newlyLockedIn.length,
      });
    } catch {
      /* celebration is best-effort */
    }
  }

  // Gently nudge matching started SRS cards when a companion memory note is reinforced.
  const reinforcedNotes = notes.filter((n) => reinforcedIds.has(n.id));
  reinforcedNotes.forEach((n) => {
    if (n.skillTag?.startsWith("grammar:")) {
      if (!skipGrammarSchedule) void signalGrammar(npub, langKey, n.skillTag, "reinforce", now, n)
        .catch(error => console.warn("Grammar reinforcement", error));
      return;
    }
    const targetText = n.expectedAnswer || n.correction || "";
    if (!targetText) return;
    void syncCompanionReinforceToSrs({
      npub,
      targetLang: langKey,
      targetText,
      now,
    }).catch((error) =>
      console.warn("SRS memory reinforce sync skipped:", error),
    );
  });
}

/**
 * A wrong answer inside today's repair. The step still ends once the learner
 * gets it right, but these notes then stay open and come back tomorrow instead
 * of counting as repaired. Saved on the note, so a reload doesn't forget it.
 */
export async function noteRepairMiss({
  npub: rawNpub,
  targetLang,
  memoryIds = [],
  now = new Date(),
}) {
  const npub = resolveNpub(rawNpub);
  const langKey = normalizePlateLang(targetLang);
  const dayKey = getCompanionDayKey(now);
  const ids = new Set(memoryIds.filter(Boolean));
  const bucket = readBucket(useUserStore.getState?.()?.user || {}, langKey);
  const missed = bucket.notes.filter((n) => ids.has(n.id));
  if (!missed.length) return null;
  if (missed.every((n) => n.missedRepairDayKey === dayKey)) return missed[0];
  const notes = bucket.notes.map((n) =>
    ids.has(n.id) && n.missedRepairDayKey !== dayKey
      ? {
          ...n,
          missedRepairDayKey: dayKey,
          misses: noteMisses(n) + 1,
          // Getting it wrong turns something they only looked up into a mistake.
          assisted: false,
        }
      : n,
  );
  await persistBucket(npub, langKey, {
    notes,
    lastPrunedDayKey: bucket.lastPrunedDayKey,
  });
  return notes.find((n) => ids.has(n.id));
}

// What one finished step proves, note by note. practicedIds names the notes
// the step really covered; the others stay open, untouched.
function repairStepResults({ items, memoryIds, outcome, practicedIds, langKey, now }) {
  const practiced = Array.isArray(practicedIds)
    ? memoryIds.filter((id) => practicedIds.includes(id))
    : memoryIds;
  const dayKey = getCompanionDayKey(now);
  const missed = new Set(
    readBucket(useUserStore.getState?.()?.user || {}, langKey)
      .notes.filter((n) => n.missedRepairDayKey === dayKey)
      .map((n) => n.id),
  );
  return {
    practicedMemoryIds: practiced,
    practicedItems: items
      .filter((item) => !item.memoryId || practiced.includes(item.memoryId))
      .map((item) => ({
        item,
        success: outcome.success && !missed.has(item.memoryId),
      })),
  };
}

/**
 * Complete the active routed repair step: the user practiced the weak concept
 * in the routed live engine (phonics/tutor), so bank that step's course
 * increment(s), reinforce the note(s) it covered, and clear the focus. The
 * focus holds a per-step mini-plan (target 1, one item — see getRepairSteps),
 * so one routed session advances the repair course by exactly one step; the
 * next tap on the repair task routes into the next step's mode. Idempotent: a
 * cleared focus is a no-op, so a second call from the same session does
 * nothing.
 */
export async function completeRepairFocus(evidence = {}) {
  const focusStore = useRepairFocusStore.getState?.();
  const focus = currentRepairFocus();
  if (!focus) return;
  const { plan, targetLang, npub } = focus;
  const memoryIds = Array.isArray(plan?.memoryIds) ? plan.memoryIds : [];
  const target = Math.max(1, Number(plan?.target) || 1);

  // Clear first so any re-entrant completion (e.g. two quick successes) is a
  // no-op and can't double-count the course.
  focusStore.clearFocus?.();

  // Fire the increments in parallel: each call patches the local store
  // synchronously before its Firestore write (so the repair course flips done
  // immediately — the task-complete modal shouldn't wait on N sequential
  // round-trips), and the writes use increment(1), which is commutative.
  const pending = [];
  const outcome = resolveRepairOutcome(evidence);
  const { practicedItems, practicedMemoryIds } = repairStepResults({
    items: plan?.items || [],
    memoryIds,
    outcome,
    practicedIds: evidence?.practicedIds,
    langKey: normalizePlateLang(targetLang),
    now: new Date(),
  });
  for (const { item, success } of practicedItems) {
    pending.push(recordLearningEvidence({ npub, targetLang, event: {
      id: `repair:${plan.dayKey}:${focus.stepIndex}:${item.memoryId || item.concept}`,
      target: item.originalConcept || item.concept, skillTag: item.skillTag || "",
      expectedAnswer: item.expectedAnswer, mode: focus.mode,
      domain: item.errorType, success,
      observation: outcome.observation, support: outcome.support,
    } }));
  }

  for (let i = 0; i < target; i += 1) {
    pending.push(recordPlateActivity(npub, "repair", targetLang));
  }
  if (practicedMemoryIds.length) {
    pending.push(markMemoryReinforced({
      npub, targetLang, memoryIds: practicedMemoryIds, success: outcome.success, support: outcome.support, skipGrammarSchedule: focus.mode === "grammar",
    }));
  }
  await Promise.all(pending);
}

/**
 * Flag notes as used in today's quest (the repair was queued/curated from
 * them). Distinct from reinforced — used = "the quest leaned on this",
 * reinforced = "the learner repaired it".
 */
export async function markMemoryUsedInQuest({
  npub,
  targetLang,
  memoryIds = [],
  questDayKey,
  now = new Date(),
}) {
  if (!memoryIds.length) return;
  const langKey = normalizePlateLang(targetLang);
  const dayKey = questDayKey || getCompanionDayKey(now);
  const idSet = new Set(memoryIds);

  const store = useUserStore.getState?.();
  const currentUser = store?.user || {};
  const bucket = readBucket(currentUser, langKey);
  let touched = false;
  const notes = bucket.notes.map((n) => {
    if (!idSet.has(n.id) || n.status === MEMORY_STATUS.reinforced) return n;
    touched = true;
    return {
      ...n,
      status: MEMORY_STATUS.usedInQuest,
      usedInQuestDayKey: dayKey,
    };
  });
  if (!touched) return;

  await persistBucket(npub, langKey, {
    notes,
    lastPrunedDayKey: bucket.lastPrunedDayKey,
  });
}

/* -----------------------------------
   Repair plan (session-aware + spaced verification)
----------------------------------- */
// A day's repair is at most this many short steps, each covering up to
// REPAIR_STEP_NOTES related notes. Every open note is read; whatever doesn't
// fit stays in line for the next days, and the front of the line always gets in.
export const REPAIR_MAX_ITEMS = 3;
export const REPAIR_STEP_NOTES = 3;

// Notes that share a cause. A rule or sound has its own tag; single words have
// nothing in common but fit together in one card set.
function repairGroupKey(note) {
  const tag = normalizeSkillTag(note?.skillTag);
  const isWord = !tag || tag.startsWith("vocab:");
  if (!isWord) return `tag:${tag}`;
  if (tag || repairModeForError(note?.errorType) === "flashcards") return "words";
  return `concept:${normalizeConceptKey(note?.concept)}`;
}

// The day a note got in line, for its repair or for its later check.
const waitingSince = (note) =>
  (note.status === MEMORY_STATUS.reinforced && note.verifyAfterDayKey) ||
  note.queuedDayKey ||
  note.createdDayKey ||
  "";

// The line: real mistakes before looked-up answers, longest wait first.
function compareRepairWait(a, b) {
  return (
    Number(Boolean(a.assisted)) - Number(Boolean(b.assisted)) ||
    waitingSince(a).localeCompare(waitingSince(b)) ||
    (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0)
  );
}

const firstInLine = (notes) => [...notes].sort(compareRepairWait)[0];

// Real mistakes before looked-up answers, worst first, then the line.
function compareRepairNotes(a, b) {
  return (
    Number(Boolean(a.assisted)) - Number(Boolean(b.assisted)) ||
    (Number(b.severity) || 1) - (Number(a.severity) || 1) ||
    compareRepairWait(a, b)
  );
}

// A step practices a group's first notes, so the one that has waited longest
// always gets one of those places.
function orderRepairNotes(notes) {
  const sorted = [...notes].sort(compareRepairNotes);
  const next = firstInLine(sorted);
  if (sorted.indexOf(next) < REPAIR_STEP_NOTES) return sorted;
  const others = sorted.filter((note) => note !== next);
  others.splice(REPAIR_STEP_NOTES - 1, 0, next);
  return others;
}

const repairGroupWeight = (notes) =>
  notes.reduce((sum, note) => sum + noteMisses(note), 0);

function compareRepairGroups(a, b) {
  return (
    repairGroupWeight(b.notes) - repairGroupWeight(a.notes) ||
    compareRepairNotes(a.notes[0], b.notes[0])
  );
}

function groupRepairNotes(notes) {
  const groups = new Map();
  for (const note of notes) {
    const key = repairGroupKey(note);
    if (!groups.has(key)) groups.set(key, { key, notes: [] });
    groups.get(key).notes.push(note);
  }
  return [...groups.values()]
    .map((group) => ({ ...group, notes: orderRepairNotes(group.notes) }))
    .sort(compareRepairGroups);
}

/**
 * Sort every reusable note into groups by cause and pick the day's groups: the
 * causes behind the most mistakes first, keeping one place for whatever has
 * waited longest and one for a follow-up check that is due.
 */
export function pickRepairGroups(
  reusable = [],
  max = REPAIR_MAX_ITEMS,
  now = new Date(),
) {
  const todayKey = getCompanionDayKey(now);
  const isDue = (note) => isNoteDueForVerification(note, todayKey);
  const chosen = chooseRepairGroups(
    [
      ...groupRepairNotes(reusable.filter((note) => !isDue(note))),
      ...groupRepairNotes(reusable.filter(isDue)),
    ],
    max,
    todayKey,
  );
  return fillWithWaitingWords(chosen, reusable, max, todayKey);
}

function chooseRepairGroups(groups, max, todayKey) {
  const isCheck = (group) =>
    group.notes.every((note) => isNoteDueForVerification(note, todayKey));
  const checks = groups
    .filter(isCheck)
    .sort((a, b) => compareRepairWait(firstInLine(a.notes), firstInLine(b.notes)));
  const open = groups.filter((group) => !isCheck(group)).sort(compareRepairGroups);
  const places = max - (checks.length && max > 1 ? 1 : 0);
  const picked = open.slice(0, places);
  const next = firstInLine(open.flatMap((group) => group.notes));
  const longestWait = open.find((group) => group.notes.includes(next));
  if (longestWait && places > 1 && !picked.includes(longestWait)) {
    picked[places - 1] = longestWait;
  }
  return [...picked, ...checks.slice(0, max - picked.length)];
}

// A day with few causes has steps to spare. They go to more waiting words, which
// share one group but don't have to share one step.
function fillWithWaitingWords(chosen, notes, max, todayKey) {
  const isDue = (note) => isNoteDueForVerification(note, todayKey);
  const practiced = new Set(
    chosen.flatMap((group) =>
      group.items
        ? group.items.map((item) => item.memoryId)
        : group.notes.slice(0, REPAIR_STEP_NOTES).map((note) => note.id),
    ),
  );
  let waiting = notes.filter(
    (note) =>
      !isDue(note) && !practiced.has(note.id) && repairGroupKey(note) === "words",
  );
  const added = [];
  while (waiting.length && chosen.length + added.length < max) {
    const step = orderRepairNotes(waiting).slice(0, REPAIR_STEP_NOTES);
    added.push({ key: "words", notes: step });
    waiting = waiting.filter((note) => !step.includes(note));
  }
  // Checks stay last.
  const open = chosen.filter((group) => !group.notes.every(isDue));
  return [...open, ...added, ...chosen.filter((group) => !open.includes(group))];
}

/**
 * The one slip the voice host should open with ("Last time you mixed up X —
 * want to fix that first?"). Uses the same ranking as the Repair course so the
 * spoken cue matches what today's plate will actually practice.
 */
export function getVoiceMemoryHighlight(user, targetLang, { courses = [], now = new Date() } = {}) {
  const groups = pickRepairGroups(getReusableMemory(user, targetLang, now), REPAIR_MAX_ITEMS, now);
  if (!groups.length) return null;
  const todayKey = getCompanionDayKey(now);
  const lead = groups[0].notes[0];
  return {
    concept: String(lead.concept || "").slice(0, 120),
    correction: String(lead.correction || lead.expectedAnswer || "").slice(0, 120),
    isCheck: isNoteDueForVerification(lead, todayKey),
    assisted: Boolean(lead.assisted),
    askedAssistant: Boolean(lead.assisted) && lead.sourceMode === "assistant",
    count: groups.length,
    hasRepairCourse: Array.isArray(courses)
      ? courses.some((course) => course?.kind === "repair" && !course?.done)
      : false,
  };
}

// A note as a repair item in the shape the repair modal renders
// (concept = prompt shown, expectedAnswer = revealed, summary = tip).
function repairItemFromNote(n, todayKey) {
  return {
    memoryId: n.id,
    concept: n.concept,
    expectedAnswer: n.expectedAnswer || n.correction || "",
    userAnswer: n.userAnswer || "",
    errorType: n.errorType,
    skillTag: n.skillTag || "",
    isVerificationCheck: isNoteDueForVerification(n, todayKey),
    sourceMode: n.sourceMode,
    // The practice mode this item's step should run in (getRepairSteps
    // dedupes across items so a multi-item repair spans different modes).
    mode: repairModeForError(n.errorType),
    // Carries a mode-specific pointer back to the exact source (e.g. the
    // phonics letter id) so a routed repair can deep-seed the right material
    // instead of just naming the concept. Free-form per sourceMode.
    sourceContext: n.sourceContext || "",
    originalConcept: n.concept,
    originalAnswer: n.expectedAnswer || n.correction || "",
    cefrLevel: n.cefrLevel,
    summary: n.companionSummary || "",
  };
}

// One plan item per step: the lead note's item, with the other notes that step
// practices alongside it in `related`.
function repairStepItem(items) {
  const [lead, ...related] = items.slice(0, REPAIR_STEP_NOTES);
  return related.length ? { ...lead, related } : lead;
}

const repairItemNotes = ({ related = [], ...lead }) => [lead, ...related];

const repairPlanMemoryIds = (items) =>
  items.flatMap(repairItemNotes).map((item) => item.memoryId).filter(Boolean);

function repairItemsFromGroups(groups = [], now = new Date()) {
  const todayKey = getCompanionDayKey(now);
  return groups.map((group) =>
    repairStepItem(group.notes.map((note) => repairItemFromNote(note, todayKey))),
  );
}

export function buildRepairPlan({
  user,
  targetLang,
  now = new Date(),
  dayKey,
  max = REPAIR_MAX_ITEMS,
  notes = getReusableMemory(user, targetLang, now),
}) {
  const groups = pickRepairGroups(notes, max, now);
  if (!groups.length) return null;

  const items = repairItemsFromGroups(groups, now);
  // Legacy hint only — actual routing is per-item/per-step via getRepairSteps,
  // which reads each item's own mode.
  const recommendedMode = items[0]?.mode || "lesson";

  return {
    dayKey: dayKey || getCompanionDayKey(now),
    targetLang: normalizePlateLang(targetLang),
    mode: "review",
    recommendedMode,
    target: items.length,
    items,
    memoryIds: repairPlanMemoryIds(items),
    createdAt: now.getTime(),
  };
}

/**
 * A day's plan is usually written the evening before, so mistakes made after
 * that are not in it. Returns the plan with them added as extra steps, or null
 * when it is already full or nothing is waiting.
 */
export function topUpRepairPlan({ plan, user, targetLang, dayKey, now = new Date() }) {
  const items = plan?.items || [];
  const room = REPAIR_MAX_ITEMS - items.length;
  if (room <= 0) return null;
  const planned = new Set(repairPlanMemoryIds(items));
  const added = buildRepairPlan({
    user,
    targetLang,
    now,
    dayKey,
    max: room,
    notes: getReusableMemory(user, targetLang, now).filter((n) => !planned.has(n.id)),
  });
  if (!added) return null;
  const merged = [...items, ...added.items];
  return {
    ...added,
    ...plan,
    target: merged.length,
    items: merged,
    memoryIds: repairPlanMemoryIds(merged),
  };
}

export function getStoredRepairPlan(user, targetLang, dayKey) {
  const langKey = normalizePlateLang(targetLang);
  const plan = user?.dailyQuestRepair?.[langKey]?.[dayKey];
  return plan && Array.isArray(plan.items) && plan.items.length ? plan : null;
}

export async function storeRepairPlan({ npub: rawNpub, targetLang, dayKey, plan }) {
  if (!plan) return;
  const npub = resolveNpub(rawNpub);
  const langKey = normalizePlateLang(targetLang);

  try {
    const store = useUserStore.getState?.();
    const currentUser = store?.user;
    if (store?.patchUser) {
      const existing = currentUser?.dailyQuestRepair || {};
      store.patchUser({
        questDaysLoaded: {
          ...(currentUser?.questDaysLoaded || {}),
          [questDayDocumentId(langKey, dayKey)]: true,
        },
        dailyQuestRepair: {
          ...existing,
          [langKey]: { ...(existing[langKey] || {}), [dayKey]: plan },
        },
      });
    }
  } catch (error) {
    console.warn("Failed to sync repair plan locally:", error);
  }

  if (!npub) return;
  await setDoc(
    doc(
      database,
      "users",
      npub,
      "questDays",
      questDayDocumentId(langKey, dayKey),
    ),
    { repair: plan, lang: langKey, dayKey, updatedAt: new Date().toISOString() },
    { merge: true },
  ).catch((error) => {
    console.error("Failed to persist repair plan:", error);
  });
}

/* -----------------------------------
   Quest explanation (the manga bubble)
----------------------------------- */
export function getStoredQuestExplanation(user, targetLang, dayKey) {
  const langKey = normalizePlateLang(targetLang);
  return user?.dailyQuestExplanations?.[langKey]?.[dayKey] || null;
}

export async function storeQuestExplanation({
  npub: rawNpub,
  targetLang,
  dayKey,
  explanation,
}) {
  if (!explanation) return;
  const npub = resolveNpub(rawNpub);
  const langKey = normalizePlateLang(targetLang);

  try {
    const store = useUserStore.getState?.();
    const currentUser = store?.user;
    if (store?.patchUser) {
      const existing = currentUser?.dailyQuestExplanations || {};
      store.patchUser({
        questDaysLoaded: {
          ...(currentUser?.questDaysLoaded || {}),
          [questDayDocumentId(langKey, dayKey)]: true,
        },
        dailyQuestExplanations: {
          ...existing,
          [langKey]: { ...(existing[langKey] || {}), [dayKey]: explanation },
        },
      });
    }
  } catch (error) {
    console.warn("Failed to sync quest explanation locally:", error);
  }

  if (!npub) return;
  await setDoc(
    doc(
      database,
      "users",
      npub,
      "questDays",
      questDayDocumentId(langKey, dayKey),
    ),
    {
      explanation,
      lang: langKey,
      dayKey,
      updatedAt: new Date().toISOString(),
    },
    { merge: true },
  ).catch((error) => {
    console.error("Failed to persist quest explanation:", error);
  });
}

/* =====================================================================
   Daily batch — the companion "thinks about tomorrow" once, when today's
   quest finishes (or, as a fallback, on the next open if it didn't).

   One LLM call over the whole day's note feed composes a *blueprint* for the
   day it will be consumed: the manga message + an AI-authored repair set
   (fresh practice, not a replay) + a one-line rationale. The AI is an
   enhancement over a deterministic floor — any failure falls back to
   buildQuestBubble + the heuristic repair plan, so the next day never breaks.

   Stored at user.dailyQuestBlueprint[lang][dayKey]; the repair sub-object is
   mirrored into dailyQuestRepair (and rationale into dailyQuestExplanations)
   so every existing consumer keeps working unchanged.
   ===================================================================== */

const BLUEPRINT_STALE_MS = 10 * 60 * 1000; // a "generating" marker older than this is retryable
// Modes a repair step may run in — every one seeds a real, interactive
// surface with the weak material:
//   tutor/phonics → live engine (an ephemeral tutor session / target sound)
//   flashcards    → the real flashcard experience (TTS + speech), seeded with repair cards
//   lesson        → a freshly generated mini skill-tree lesson (mixed question types)
// Conversation is deliberately NOT a repair mode: free-form chat is too
// unstructured to verify a specific weak spot got repaired.
const REPAIR_MODES = ["tutor", "phonics", "flashcards", "grammar", "lesson"];

// When two steps would land on the same mode, later duplicates take the next
// unused mode from this list so a multi-item repair spans different modes.
// Only generic modes belong here — phonics is excluded because it only makes
// sense for sound/pronunciation material.
const REPAIR_STEP_FALLBACK_MODES = ["lesson", "flashcards", "tutor"];

// Valid mode, or "" — legacy stored plans may still say "conversation" (no
// longer offered) or "speak" (old alias); both route to the tutor, the closest
// spoken-production surface.
export function normalizeRepairMode(mode) {
  const m = String(mode || "")
    .trim()
    .toLowerCase();
  if (REPAIR_MODES.includes(m)) return m;
  if (m === "conversation" || m === "speak") return "tutor";
  return "";
}

/**
 * Split a day's repair plan into per-step mini-plans: one cause per step, each
 * with its own practice mode (per-item AI/heuristic pick, deduped across steps
 * so a multi-item repair uses different modes). Each step's `plan` has the
 * exact stored-plan shape with target 1 and just that step's notes, so every existing
 * consumer (the focus store, the ephemeral lesson builder, the completion
 * paths) works on one step without knowing about steps — completing a step
 * increments the plate's repair course by exactly 1, which is why the course
 * counter reads 0/N for an N-item repair.
 */
export function getRepairSteps(plan) {
  const items = Array.isArray(plan?.items) ? plan.items : [];
  if (!items.length) return [];
  const used = new Set();
  return items.map((stepItem, index) => {
    const notes = repairItemNotes(stepItem);
    const item = notes[0];
    const preferred =
      normalizeRepairMode(item?.mode) ||
      normalizeRepairMode(repairModeForError(item?.errorType)) ||
      "lesson";
    let mode = preferred;
    // Several words need their card set, where each one is answered by itself.
    if (used.has(mode) && !(mode === "flashcards" && notes.length > 1)) {
      mode = REPAIR_STEP_FALLBACK_MODES.find((m) => !used.has(m)) || preferred;
    }
    used.add(mode);
    return {
      index,
      mode,
      item,
      plan: {
        ...plan,
        recommendedMode: mode,
        target: 1,
        items: notes,
        memoryIds: notes.map((note) => note.memoryId).filter(Boolean),
      },
    };
  });
}

// The step the learner should do next, given how many repair increments
// they've already banked today. Clamped so a stale count can't run past the
// end. Null when the plan has no usable items.
export function getNextRepairStep(plan, completedCount = 0) {
  const steps = getRepairSteps(plan);
  if (!steps.length) return null;
  const idx = Math.min(
    Math.max(0, Math.floor(Number(completedCount) || 0)),
    steps.length - 1,
  );
  return { ...steps[idx], stepCount: steps.length };
}

/* -----------------------------------
   Repair flashcard deck — a "flashcards" step runs in the REAL flashcard
   surface with a small deck generated fresh around the weak spot (not the
   predefined library). Card ids are stable per day+step and the deck is
   cached in localStorage, so re-entering the step (or reloading mid-deck)
   reuses the same cards and already-answered ones stay answered. Answering a
   card persists its definition alongside its review progress (see
   persistFlashcardReview in App), which is what adds it to the learner's
   main deck with normal SRS scheduling from then on.
----------------------------------- */
export const REPAIR_DECK_SIZE = 3;

function repairDeckStorageKey(langKey, dayKey, stepIndex) {
  return `repairDeck:${langKey}:${dayKey}:s${stepIndex}`;
}

function readCachedRepairDeck(key) {
  if (typeof window === "undefined" || !key) return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const cards = Array.isArray(parsed) ? parsed : null;
    if (!cards?.length) return null;
    return cards.filter((c) => c && c.id && c.concept) || null;
  } catch {
    return null;
  }
}

function writeCachedRepairDeck(key, cards) {
  if (typeof window === "undefined" || !key) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(cards));
  } catch {
    /* ignore quota errors — the deck just regenerates next time */
  }
}

function buildRepairCard({
  support,
  target,
  supportBase,
  targetBase,
  langKey,
  dayKey,
  stepIndex,
  cardIndex,
  level,
  memoryId = "",
}) {
  const supportText = String(support || "").trim().slice(0, 160);
  const targetText = String(target || "").trim().slice(0, 160);
  if (!supportText && !targetText) return null;
  const concept = {};
  concept[supportBase] = supportText || targetText;
  if (!concept.en) concept.en = supportText || targetText;
  if (targetText) concept[targetBase] = targetText;
  return {
    id: `repair-${langKey}-${dayKey}-s${stepIndex}-c${cardIndex}`,
    concept,
    cefrLevel: level,
    category: "repair",
    type: (targetText || supportText).split(/\s+/).length > 1 ? "phrase" : "word",
    isRepair: true,
    // The note this card repairs, so a wrong answer reopens the right one.
    memoryId,
  };
}

// Ask the cheap model for a few tiny recall cards drilling exactly the weak
// spot. Returns [{support, target}] or null on any failure.
async function generateRepairDeckEntries({
  item,
  targetLang,
  supportLang,
  level,
  count,
}) {
  const targetName = langName(targetLang);
  const supportName = langName(supportLang);
  const guard = repairLessonLevelGuard(level);
  const input = [
    `A learner studying ${targetName} (CEFR ${level}) recently struggled with this weak spot: "${item.concept}".`,
    item.expectedAnswer ? `The correct ${targetName} form is: "${item.expectedAnswer}".` : "",
    item.summary ? `Coach note: ${item.summary}` : "",
    guard,
    `Create ${count} tiny recall flashcards that drill EXACTLY this weak spot. The FIRST card must be the weak item itself; the others are minimal variations or directly supporting words/short phrases for the same concept — nothing unrelated.`,
    `Each card: "support" is the cue shown to the learner, written in ${supportName}; "target" is the ${targetName} answer they must produce. Keep both short — a word or one short phrase, never a full sentence beyond ${level}.`,
    `Return ONLY a strict minified JSON array with exactly ${count} items, no markdown: [{"support":"...","target":"..."}]`,
  ]
    .filter(Boolean)
    .join("\n");

  let raw = "";
  try {
    raw = await callResponses({ input });
  } catch {
    return null;
  }
  const text = String(raw || "");
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start < 0 || end <= start) return null;
  try {
    const parsed = JSON.parse(text.slice(start, end + 1));
    if (!Array.isArray(parsed)) return null;
    const entries = parsed
      .map((e) => ({
        support: String(e?.support || "").trim(),
        target: String(e?.target || "").trim(),
      }))
      .filter((e) => e.support && e.target);
    return entries.length ? entries : null;
  } catch {
    return null;
  }
}

/**
 * Build (or restore from today's cache) the generated deck for a
 * "flashcards" repair step. Always yields at least one deterministic card
 * built straight from the weak item (the floor when the AI call fails), so
 * the step is never empty.
 */
export async function getOrBuildRepairDeck({ focus, now = new Date() }) {
  const plan = focus?.plan;
  const item = Array.isArray(plan?.items) ? plan.items[0] : null;
  if (!item) return [];
  const langKey = normalizePlateLang(focus?.targetLang || plan?.targetLang);
  const supportBase = String(focus?.supportLang || "en").toLowerCase() || "en";
  const dayKey = plan?.dayKey || getCompanionDayKey(now);
  const stepIndex = Math.max(0, Number(focus?.stepIndex) || 0);
  const level = performanceContextFor(
    useUserStore.getState().user,
    langKey,
  ).suggestedQuestionLevel || displayCEFRLevel(item?.cefrLevel, "Pre-A1");

  const cacheKey = `${focus?.npub || "anonymous"}:${repairDeckStorageKey(langKey, dayKey, stepIndex)}`;
  const cached = readCachedRepairDeck(cacheKey);
  if (cached?.length) return cached;

  const common = {
    supportBase,
    targetBase: langKey,
    langKey,
    dayKey,
    stepIndex,
    level,
  };
  // The weak items themselves, cue = its concept label (target-language
  // practice cue for AI plans, support-language label for heuristic ones).
  // These need no AI, so the step is never empty.
  const cards = plan.items
    .slice(0, REPAIR_DECK_SIZE)
    .map((note, cardIndex) =>
      buildRepairCard({
        ...common,
        support: note.concept,
        target: note.originalAnswer || note.expectedAnswer || note.concept,
        memoryId: note.memoryId,
        cardIndex,
      }),
    )
    .filter(Boolean);
  if (!cards.length) return [];

  // Fewer notes than cards: fill the set with variations of the first note.
  const missing = REPAIR_DECK_SIZE - cards.length;
  if (missing > 0) {
    const entries = await generateRepairDeckEntries({
      item,
      targetLang: langKey,
      supportLang: supportBase,
      level,
      count: missing + 1,
    });
    for (const entry of (entries || []).slice(1, missing + 1)) {
      const card = buildRepairCard({
        ...common,
        ...entry,
        memoryId: item.memoryId,
        cardIndex: cards.length,
      });
      if (card) cards.push(card);
    }
  }

  writeCachedRepairDeck(cacheKey, cards);
  return cards;
}

/**
 * Dev/testing companion to resetTodayPlate: erase the artifacts that make a
 * flashcards repair step look already-done on a re-run. Card ids and the
 * cached deck are deterministic per (lang, day, step), so after a plate reset
 * the restored deck would find every card's persisted progress doc and bank
 * the step instantly on entry ("answered" = progress doc exists — that's what
 * makes a mid-step reload resumable). Clears the live focus, today's cached
 * decks, and today's repair-card progress docs; the languageFlashcards
 * subscription mirrors the deletes back into the local store.
 */
export async function resetTodayRepairArtifacts({
  npub,
  targetLang,
  now = new Date(),
}) {
  const langKey = normalizePlateLang(targetLang);
  const dayKey = getCompanionDayKey(now);
  if (!dayKey) return;

  useRepairFocusStore.getState?.()?.clearFocus?.();

  if (typeof window !== "undefined") {
    try {
      const prefix = `${npub || "anonymous"}:repairDeck:${langKey}:${dayKey}:`;
      const stale = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith(prefix)) stale.push(key);
      }
      stale.forEach((key) => window.localStorage.removeItem(key));
    } catch {
      /* ignore — deck cache just regenerates with the same card ids */
    }
  }

  if (!npub) return;

  // Match today's repair cards in the local mirror of the subcollection so no
  // Firestore query is needed; doc ids are `${targetLang}_${cardId}` (see
  // persistFlashcardReview).
  const cardPrefix = `repair-${langKey}-${dayKey}-s`;
  const byLang =
    useUserStore.getState?.()?.user?.progress?.languageFlashcards || {};
  const docIds = [];
  Object.values(byLang).forEach((cards) => {
    Object.values(cards || {}).forEach((progress) => {
      const cardId = progress?.cardId;
      const lang = progress?.targetLang;
      if (!cardId || !lang) return;
      if (normalizePlateLang(lang) !== langKey) return;
      if (String(cardId).startsWith(cardPrefix)) {
        docIds.push(`${lang}_${cardId}`);
      }
    });
  });
  if (!docIds.length) return;

  try {
    await Promise.all(
      docIds.map((id) =>
        deleteDoc(doc(database, "users", npub, "languageFlashcards", id)),
      ),
    );
  } catch (error) {
    console.warn("Failed to reset repair card progress:", error);
  }
}

// Submodules an ephemeral repair lesson may include — exactly the tabs the real
// lesson view renders (each consumes lessonContent { topic, words, focusPoints }).
const REPAIR_LESSON_MODES = [
  "vocabulary",
  "grammar",
  "reading",
  "stories",
  "realtime",
];

const BATCH_LANG_NAMES = {
  en: "English",
  es: "Spanish",
  pt: "Portuguese",
  fr: "French",
  it: "Italian",
  de: "German",
  ja: "Japanese",
  zh: "Chinese",
  ru: "Russian",
  ar: "Arabic",
  hi: "Hindi",
};

export function getStoredBlueprint(user, targetLang, dayKey) {
  const langKey = normalizePlateLang(targetLang);
  const bp = user?.dailyQuestBlueprint?.[langKey]?.[dayKey];
  return bp && typeof bp === "object" ? bp : null;
}

// A ready blueprint's manga message (empty until the batch has run).
export function getBlueprintMessage(user, targetLang, dayKey) {
  const bp = getStoredBlueprint(user, targetLang, dayKey);
  if (!bp || bp.status !== "ready") return null;
  return bp.message || null;
}

// Unfinished kinds carried over from an incomplete previous day (Option A).
export function getBlueprintCarryOverKinds(user, targetLang, dayKey) {
  const bp = getStoredBlueprint(user, targetLang, dayKey);
  if (!bp || bp.status !== "ready") return [];
  return Array.isArray(bp.carryOverKinds) ? bp.carryOverKinds : [];
}

// Should the batch run for this consumption day? Skips when a ready (or
// recently-failed) blueprint already exists; retries a stale "generating"
// marker (e.g. a tab that closed mid-call).
export function shouldRunDailyBatch(user, targetLang, dayKey, now = new Date()) {
  const langKey = normalizePlateLang(targetLang);
  if (
    Number(user?.schemaVersion || 1) >= 2 &&
    !user?.questDaysLoaded?.[questDayDocumentId(langKey, dayKey)]
  ) {
    return false;
  }
  const bp = getStoredBlueprint(user, targetLang, dayKey);
  if (!bp) return true;
  if (bp.status === "ready" || bp.status === "failed") return false;
  if (bp.status === "generating") {
    return now.getTime() - (Number(bp.startedAt) || 0) > BLUEPRINT_STALE_MS;
  }
  return true;
}

function mergeDayField(existing, langKey, dayKey, value) {
  const root = existing || {};
  return {
    ...root,
    [langKey]: { ...(root[langKey] || {}), [dayKey]: value },
  };
}

// Persist a blueprint (store-first, then Firestore merge). Mirrors the repair
// sub-object → dailyQuestRepair and rationale → dailyQuestExplanations in the
// same write so existing readers (getStoredRepairPlan, the bubble's
// explanation store) work without changes.
async function persistBlueprint(rawNpub, langKey, dayKey, blueprint) {
  const npub = resolveNpub(rawNpub);
  const repair =
    blueprint?.repair && Array.isArray(blueprint.repair.items) && blueprint.repair.items.length
      ? blueprint.repair
      : null;
  const explanation = blueprint?.rationale || null;

  try {
    const store = useUserStore.getState?.();
    const u = store?.user;
    if (store?.patchUser) {
      const patch = {
        questDaysLoaded: {
          ...(u?.questDaysLoaded || {}),
          [questDayDocumentId(langKey, dayKey)]: true,
        },
        dailyQuestBlueprint: mergeDayField(
          u?.dailyQuestBlueprint,
          langKey,
          dayKey,
          blueprint,
        ),
      };
      if (repair) {
        patch.dailyQuestRepair = mergeDayField(
          u?.dailyQuestRepair,
          langKey,
          dayKey,
          repair,
        );
      }
      if (explanation) {
        patch.dailyQuestExplanations = mergeDayField(
          u?.dailyQuestExplanations,
          langKey,
          dayKey,
          explanation,
        );
      }
      store.patchUser(patch);
    }
  } catch (error) {
    console.warn("Failed to sync blueprint locally:", error);
  }

  if (!npub) return;
  const docPatch = {
    blueprint,
    lang: langKey,
    dayKey,
    updatedAt: new Date().toISOString(),
  };
  if (repair) docPatch.repair = repair;
  if (explanation) docPatch.explanation = explanation;
  await setDoc(
    doc(
      database,
      "users",
      npub,
      "questDays",
      questDayDocumentId(langKey, dayKey),
    ),
    docPatch,
    { merge: true },
  ).catch(
    (error) => {
      console.error("Failed to persist blueprint:", error);
    },
  );
}

function langName(code) {
  return (
    getLanguagePromptName(code) ||
    BATCH_LANG_NAMES[normalizePlateLang(code)] ||
    BATCH_LANG_NAMES[code] ||
    code
  );
}

// The single batch prompt. English instructions, output written in the user's
// app language for the message/tips and the target language for practice.
const BATCH_DETAILED_NOTES = 60;

function buildBatchInput({
  sourceNotes,
  targetLang,
  appLanguage,
  todayCleared,
  carryOverKinds,
  cefrLevel,
  goal,
  goalProgress,
  performance,
  now = new Date(),
}) {
  const targetName = langName(targetLang);
  const supportName = langName(appLanguage);
  const level = displayCEFRLevel(cefrLevel || sourceNotes[0]?.cefrLevel, "Pre-A1");
  const levelGuard = repairLessonLevelGuard(level);
  const todayKey = getCompanionDayKey(now);
  const repairSummary = repairSummaryFor(useUserStore.getState().user, targetLang);
  const dueForVerification = getDueVerificationPatterns(
    repairSummary,
    now.toISOString(),
  ).map((entry) => entry.target);
  const next = firstInLine(
    sourceNotes.filter((n) => !isNoteDueForVerification(n, todayKey)),
  );
  // Every note is sent. In a very long line the ones at the back go in short.
  const notes = orderRepairNotes(sourceNotes).map((n, index) => index >= BATCH_DETAILED_NOTES && n !== next ? {
    memoryId: n.id,
    concept: n.concept,
    ...(n.skillTag ? { skillTag: n.skillTag } : {}),
    correctAnswer: n.expectedAnswer || n.correction || "",
    ...(n.assisted ? helpFlag(n) : {}),
    ...(isNoteDueForVerification(n, todayKey)
      ? { isVerificationCheck: true }
      : {}),
  } : ({
    memoryId: n.id,
    concept: n.concept,
    ...(n === next ? { waitingLongest: true } : {}),
    ...(n.skillTag ? { skillTag: n.skillTag } : {}),
    theirAnswer: n.userAnswer || "",
    correctAnswer: n.expectedAnswer || n.correction || "",
    cefrLevel: displayCEFRLevel(n.cefrLevel || level, level),
    // Enriched at capture time by the Flash-Lite pass — gives the batch a richer,
    // already-diagnosed picture of each slip instead of just raw answers.
    whatWentWrong: n.mistake || "",
    improvementTip: n.tip || "",
    errorType: n.errorType,
    severity: n.severity || 1,
    ...(noteMisses(n) > 1 ? { timesMissed: noteMisses(n) } : {}),
    ...(n.assisted ? helpFlag(n) : {}),
    ...(isNoteDueForVerification(n, todayKey)
      ? { isVerificationCheck: true }
      : {}),
  }));
  const completion = todayCleared
    ? "The learner finished their last quest."
    : "The learner did NOT finish their last quest. Gently acknowledge that without any blame, and put the most important concept first.";
  const carry = carryOverKinds?.length
    ? `They also have unfinished tasks carrying into today: ${carryOverKinds.join(", ")}.`
    : "";

  return [
    `You are the learner's friendly language-learning companion (a small pet character) for a ${targetName} course.`,
    `Write the "message" and every "tip" in ${supportName}. Write each practice "prompt" and "answer" in ${targetName}.`,
    `These are ALL of the learner's open weak spots (JSON). Read every one and look for the causes behind them. An item with askedForTheAnswer:true was not a mistake: they looked at the answer, so give them a chance to produce it on their own. One with askedTheAssistant:true was a question they typed to the study assistant, not a mistake either. If an item has isVerificationCheck:true, the learner repaired it a few days ago — give them a fresh, less-hinted transfer check to verify retention:`,
    JSON.stringify(notes),
    completion,
    carry,
    goal
      ? `The learner also has this active long-term goal: ${JSON.stringify(
          goal.text,
        )}. Today's quest contains a dedicated Goal task. Make the companion message inclusive of that goal as well as any repair: briefly connect today's practice to forward movement toward the goal without claiming mastery.`
      : "The learner has no active personal goal today.",
    goal
      ? `Durable goal learning intelligence (use demonstrated abilities, open capabilities, useful language, and next-step guidance): ${JSON.stringify(
          goalProgress,
        )}`
      : "",
    `The curriculum track is CEFR ${level}. Live performance across ALL CEFR levels: ${JSON.stringify(performance)}. Set this repair's question difficulty near ${performance?.suggestedQuestionLevel || level}, even when that is below or above the curriculum track. Keep the same repair concept but change scaffolding and complexity. The actual question level determines the effect of its answer on Score.`,
    performance?.suggestedQuestionLevel === level ? levelGuard : "",
    `Durable repair learning intelligence (use prior outcomes, avoid recently repaired targets unless checking transfer): ${JSON.stringify(repairSummary)}`,
    dueForVerification.length
      ? `Previously repaired patterns now due for cold retention check: ${JSON.stringify(dueForVerification)}`
      : "",
    `Group the weak spots by their underlying CAUSE: several mistakes that come from one misunderstood rule, one confusion or one sound belong in one group, even when they look different or carry different skill tags. Never force unrelated mistakes together. Single words with nothing in common may share one "flashcards" group. Keep isVerificationCheck items in a group of their own.`,
    `Return the ${REPAIR_MAX_ITEMS} groups that matter most: the causes behind the most mistakes first (timesMissed counts repeats), and real mistakes before items they only looked up. Always include the item with waitingLongest:true, in its group's "items" too. In "memoryIds" list the weak spots that share the cause (at most 15). In "items" write practice for at most ${REPAIR_STEP_NOTES} of them, the most useful ones. A weak spot belongs to one group only.`,
    `The repair runs as a SEQUENCE of short activities — one per group — so pick each group's "mode" to match how THAT cause is best PRACTICED. Every mode is a real interactive surface, so choose deliberately:`,
    `- "tutor": producing a specific target-language phrase or sentence correctly out loud, functional language you'd say to another person, or focused grammar-in-speech coaching.`,
    `- "phonics": pronunciation, specific sounds, letters, or minimal pairs.`,
    `- "flashcards": fast recall of vocabulary words or short set phrases (meaning ⇄ form) — best when the weak spot is a discrete item to memorize.`,
    `- "lesson": a richer concept that benefits from VARIED practice (a grammar pattern, conjugations, agreement, word order) — this generates a short mixed-question mini-lesson.`,
    `Match each mode to its cause; when there are multiple groups, give them DIFFERENT modes whenever sensible so the repair sequence feels varied. Use "flashcards" for pure recall and "lesson" for anything with structure/rules.`,
    `Compose a short, game-like repair for their next session.`,
    `SCOPE: a repair is only ONE small task inside today's quest, while the Goal task moves the learner toward their personal destination. When the message explains what you lined up and why, name both when both exist. Attribute weak material specifically to a "repair" or quick warm-up, then connect the Goal task to forward progress. Never imply the whole quest is repair, and never claim the long-term goal is already mastered.`,
    `Return ONLY strict minified JSON (no markdown, no commentary) with EXACTLY this shape:`,
    `{"message":{"short":"one playful sentence in a manga speech-bubble voice","long":"2-4 warm sentences naming what the repair task focuses on and why, explicitly scoped to the repair task with the rest of the quest framed as their normal progress; never say the learner got something wrong"},"repair":{"groups":[{"cause":"the shared cause, a few words in ${supportName}","memoryIds":["ids sharing this cause"],"mode":"one of ${REPAIR_MODES.filter(mode => mode !== "grammar").join("/")}","items":[{"memoryId":"an id copied from the notes above","prompt":"a FRESH ${level}-appropriate practice cue in ${targetName} that exercises the same concept (do not copy the original)","answer":"the correct answer in ${targetName}","tip":"a short encouraging memory tip in ${supportName}"}]}]},"summary":"one short line in ${supportName}: why this repair","nextGuidance":{"target":"short next repair priority","support":"best support strategy","avoid":"what to avoid next"}}`,
    `At most ${REPAIR_MAX_ITEMS} groups, each memoryId from the list. Stay positive and encouraging.`,
  ]
    .filter(Boolean)
    .join("\n");
}

// Defensive parse: strip code fences / prose, take the first {...} block.
function parseBlueprintJson(raw) {
  if (!raw) return null;
  let text = String(raw).trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    const obj = JSON.parse(text.slice(start, end + 1));
    return obj && typeof obj === "object" ? obj : null;
  } catch {
    return null;
  }
}

// Deterministic blueprint (the floor): heuristic repair items + templated
// manga message. Always valid, used directly when there's no AI or it fails.
const GOAL_MESSAGE_SUFFIX = {
  en: "I also included focused practice to move you toward “{goal}”.",
  es: "También incluí práctica enfocada para acercarte a «{goal}».",
  pt: "Também incluí prática focada para aproximar você de “{goal}”.",
  fr: "J’ai aussi prévu une pratique ciblée pour avancer vers « {goal} ».",
  it: "Ho incluso anche pratica mirata per avvicinarti a “{goal}”.",
  de: "Ich habe auch gezieltes Üben eingeplant, damit du „{goal}“ näherkommst.",
  ja: "「{goal}」に近づくための集中練習も入れました。",
  zh: "我还安排了专项练习，帮助你朝“{goal}”继续前进。",
  ru: "Я также добавил целевую практику, чтобы приблизить тебя к цели «{goal}».",
  ar: "أضفت أيضًا تدريبًا مركزًا ليقرّبك من «{goal}».",
  hi: "मैंने “{goal}” की ओर बढ़ने के लिए केंद्रित अभ्यास भी शामिल किया है।",
};

function appendGoalToMessage(message, goal, appLanguage) {
  if (!goal?.text) return message;
  const template = GOAL_MESSAGE_SUFFIX[appLanguage] || GOAL_MESSAGE_SUFFIX.en;
  const suffix = template.replace("{goal}", goal.text);
  return `${String(message || "").trim()} ${suffix}`.trim();
}

function buildDeterministicBlueprint({
  sourceNotes,
  langKey,
  appLanguage,
  todayCleared,
  carryOverKinds,
  targetDayKey,
  now,
  goal,
}) {
  const groups = pickRepairGroups(sourceNotes, REPAIR_MAX_ITEMS, now);
  const items = repairItemsFromGroups(groups, now);
  const concept = items[0]?.concept || "";
  const leadNote = groups[0]?.notes[0] || null;
  const isOlderSlip = Boolean(
    leadNote?.createdDayKey && leadNote.createdDayKey < getYesterdayKey(now),
  );
  const leadKind = !concept
    ? "fresh"
    : items[0]?.isVerificationCheck
      ? "verify"
      : items.length > 1
        ? "repairMulti"
        : isOlderSlip
          ? "repairEarlier"
          : "repair";
  const bubble = buildQuestBubble({
    lang: appLanguage,
    leadKind,
    concept,
    taskList: "",
    cleared: false,
  });
  const recommendedMode = items[0]?.mode || "lesson";
  const memoryIds = repairPlanMemoryIds(items);

  return {
    status: "ready",
    source: "deterministic",
    generatedAt: now.getTime(),
    dayKey: targetDayKey,
    targetLang: langKey,
    yesterdayComplete: todayCleared,
    carryOverKinds: carryOverKinds || [],
    message: {
      short: bubble.short,
      long: appendGoalToMessage(bubble.long, goal, appLanguage),
    },
    repair: items.length
      ? {
          dayKey: targetDayKey,
          targetLang: langKey,
          mode: "review",
          recommendedMode,
          target: items.length,
          items,
          memoryIds,
          createdAt: now.getTime(),
        }
      : null,
    rationale: {
      questDayKey: targetDayKey,
      targetLang: langKey,
      repairMemoryIds: memoryIds,
      summary: concept ? `Repair: ${concept}` : "",
    },
  };
}

// Turn the AI's groups into the day's steps. The saved notes own the real ids,
// answers and error types, and the app keeps the last word on the order: it
// groups whatever the AI left out and picks from everything by the same rules.
function repairItemsFromAi(aiGroups, sourceNotes, now) {
  const todayKey = getCompanionDayKey(now);
  const noteById = new Map(sourceNotes.map((n) => [n.id, n]));
  const taken = new Set();
  const groups = [];
  for (const aiGroup of aiGroups) {
    const mode = normalizeRepairMode(aiGroup?.mode);
    let items = (Array.isArray(aiGroup?.items) ? aiGroup.items : [])
      .map((it) => {
        const note = noteById.get(it?.memoryId);
        if (!note || taken.has(note.id)) return null;
        taken.add(note.id);
        const base = repairItemFromNote(note, todayKey);
        return {
          ...base,
          concept: String(it?.prompt || it?.concept || note.concept || "").trim(),
          expectedAnswer: String(
            it?.answer || it?.expectedAnswer || base.expectedAnswer,
          ).trim(),
          // The AI's practice mode when valid, else the heuristic one.
          mode: mode || normalizeRepairMode(base.mode) || "lesson",
          originalAnswer: note.expectedAnswer || "",
          cefrLevel: displayCEFRLevel(note.cefrLevel, "Pre-A1"),
          summary: String(it?.tip || it?.summary || base.summary).trim(),
        };
      })
      .filter((item) => item?.concept)
      .slice(0, REPAIR_STEP_NOTES);
    if (!items.length) continue;
    const keys = items.map((item) => repairGroupKey(noteById.get(item.memoryId)));
    if (mode === "phonics") {
      // A sound deck practices one sound.
      items = items.filter((_item, index) => keys[index] === keys[0]);
    } else if (items.length > 1 && keys.every((key) => key === "words")) {
      // A mixed lesson can't show which word was learned; a card set can.
      items = items.map((item) =>
        item.mode === "lesson" ? { ...item, mode: "flashcards" } : item,
      );
    }
    const ids = new Set(items.map((item) => item.memoryId));
    for (const id of Array.isArray(aiGroup.memoryIds) ? aiGroup.memoryIds : []) {
      if (noteById.has(id)) ids.add(id);
    }
    groups.push({
      items,
      notes: [...ids].map((id) => noteById.get(id)).sort(compareRepairNotes),
    });
  }
  if (!groups.length) return [];

  // The front of the line gets in even when the AI passed over it: inside the
  // group it belongs to, or else as a group of its own further down.
  const isDue = (note) => isNoteDueForVerification(note, todayKey);
  const next = firstInLine(sourceNotes.filter((note) => !isDue(note)));
  if (next && !groups.some(({ items }) => items.some((item) => item.memoryId === next.id))) {
    const sharesKey = ({ items }) =>
      items.some((item) => repairGroupKey(noteById.get(item.memoryId)) === repairGroupKey(next));
    const host = groups.find(
      (group) => sharesKey(group) || (group.notes.includes(next) && group.items[0].mode !== "phonics"),
    );
    for (const group of groups) group.notes = group.notes.filter((note) => note !== next);
    if (host) {
      host.items = [
        ...host.items.slice(0, REPAIR_STEP_NOTES - 1),
        { ...repairItemFromNote(next, todayKey), mode: host.items[0].mode },
      ];
      host.notes = [...host.notes, next].sort(compareRepairNotes);
    }
  }

  const practiced = new Set();
  const practicedKeys = new Set();
  for (const { items } of groups) {
    for (const { memoryId } of items) {
      practiced.add(memoryId);
      practicedKeys.add(repairGroupKey(noteById.get(memoryId)));
    }
  }
  const claimed = new Set(groups.flatMap(({ notes }) => notes.map((n) => n.id)));
  const rest = sourceNotes.filter(
    (note) =>
      !practiced.has(note.id) &&
      (isDue(note) || !practicedKeys.has(repairGroupKey(note))),
  );
  const choose = (leftOver) =>
    chooseRepairGroups(
      [
        ...groups,
        ...groupRepairNotes(leftOver.filter((note) => !isDue(note))),
        ...groupRepairNotes(leftOver.filter(isDue)),
      ],
      REPAIR_MAX_ITEMS,
      todayKey,
    );
  let chosen = choose(rest.filter((note) => !claimed.has(note.id)));
  // Room left over: a cause the AI made too wide still gets practiced.
  if (chosen.length < REPAIR_MAX_ITEMS) chosen = choose(rest);
  chosen = fillWithWaitingWords(chosen, sourceNotes, REPAIR_MAX_ITEMS, todayKey);
  return chosen.map((group) =>
    group.items
      ? repairStepItem(group.items)
      : repairItemsFromGroups([group], now)[0],
  );
}

// Merge the AI's JSON with the saved notes into a stored-shape blueprint.
function assembleAiBlueprint({
  parsed,
  sourceNotes,
  fallback,
  langKey,
  todayCleared,
  carryOverKinds,
  targetDayKey,
  now,
}) {
  const items = repairItemsFromAi(
    Array.isArray(parsed?.repair?.groups) ? parsed.repair.groups : [],
    sourceNotes,
    now,
  );

  const useItems = items.length ? items : fallback.repair?.items || [];
  const memoryIds = repairPlanMemoryIds(useItems);
  // Legacy hint (routing is per-item via getRepairSteps): the first step's mode.
  const recommendedMode =
    useItems[0]?.mode || fallback.repair?.recommendedMode || "lesson";
  const longMsg = String(parsed?.message?.long || "").trim();
  const shortMsg = String(parsed?.message?.short || "").trim();

  return {
    status: "ready",
    source: "ai",
    generatedAt: now.getTime(),
    dayKey: targetDayKey,
    targetLang: langKey,
    yesterdayComplete: todayCleared,
    carryOverKinds: carryOverKinds || [],
    message: {
      short: shortMsg || fallback.message.short,
      long: longMsg || fallback.message.long,
    },
    repair: useItems.length
      ? {
          dayKey: targetDayKey,
          targetLang: langKey,
          mode: "review",
          recommendedMode,
          target: useItems.length,
          items: useItems,
          memoryIds,
          createdAt: now.getTime(),
        }
      : null,
    rationale: {
      questDayKey: targetDayKey,
      targetLang: langKey,
      repairMemoryIds: memoryIds,
      summary: String(parsed?.summary || fallback.rationale.summary || "").trim(),
    },
  };
}

/**
 * Compose the blueprint for `targetDayKey` from a set of source notes. One AI
 * call, with a deterministic fallback. Marker-first so two devices can't
 * double-run. Pass the notes explicitly (today's captures when run at
 * completion; yesterday's reusable notes when run as the next-day fallback).
 */
export async function runDailyBatch({
  npub: rawNpub,
  targetLang,
  appLanguage = "en",
  sourceNotes = [],
  targetDayKey,
  todayCleared = true,
  carryOverKinds = [],
  cefrLevel,
  now = new Date(),
}) {
  const npub = resolveNpub(rawNpub);
  const langKey = normalizePlateLang(targetLang);
  if (!targetDayKey) return null;

  // Marker first (multi-device guard) before the slow call.
  await persistBlueprint(npub, langKey, targetDayKey, {
    status: "generating",
    startedAt: now.getTime(),
    dayKey: targetDayKey,
    targetLang: langKey,
  });

  const currentUser = useUserStore.getState?.()?.user || {};
  const goal = activeGoalFor(currentUser, langKey);
  const goalProgress = compactSummary(
    currentUser?.learningIntelligence?.[langKey]?.goalProgress,
    "goal",
  );
  const fallback = buildDeterministicBlueprint({
    sourceNotes,
    langKey,
    appLanguage,
    todayCleared,
    carryOverKinds,
    targetDayKey,
    now,
    goal,
  });

  let blueprint = fallback;
  let aiNextGuidance = null;
  if (sourceNotes.length || goal) {
    try {
      const raw = await callResponses({
        input: buildBatchInput({
          sourceNotes,
          targetLang: langKey,
          appLanguage,
          todayCleared,
          carryOverKinds,
          cefrLevel,
          goal,
          goalProgress,
          performance: generationPerformanceContextFor(currentUser, langKey),
          now,
        }),
      });
      const parsed = parseBlueprintJson(raw);
      if (parsed) {
        if (parsed.nextGuidance && typeof parsed.nextGuidance === "object") {
          aiNextGuidance = parsed.nextGuidance;
        }
        blueprint = assembleAiBlueprint({
          parsed,
          sourceNotes,
          fallback,
          langKey,
          todayCleared,
          carryOverKinds,
          targetDayKey,
          now,
        });
      }
    } catch (error) {
      console.warn("runDailyBatch: AI compose failed, using deterministic", error);
    }
  }

  await persistBlueprint(npub, langKey, targetDayKey, blueprint);

  if (npub && aiNextGuidance) {
    void consolidateRepairGuidance({
      npub,
      targetLang: langKey,
      nextGuidance: aiNextGuidance,
    }).catch((error) =>
      console.warn("Repair guidance consolidation skipped:", error),
    );
  }

  // Flag the notes the quest leaned on (idempotent; skips already-reinforced).
  const usedIds = blueprint?.repair?.memoryIds || [];
  if (usedIds.length) {
    await markMemoryUsedInQuest({
      npub,
      targetLang: langKey,
      memoryIds: usedIds,
      questDayKey: targetDayKey,
      now,
    });
  }
  return blueprint;
}
