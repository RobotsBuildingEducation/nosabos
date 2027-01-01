// src/utils/srsMemoryBridgePure.js
//
// Pure, dependency-free decision logic for:
// 1. Responsible Companion Memory → Flashcard SRS syncing (matching existing
//    cards first, or cleanly seeding bounded word/phrase memory cards with
//    strict caps and zero meta-grammar noise).
// 2. Elo/proficiency-appropriate struggling SRS word selection for soft flavor
//    in Conversations and sound prioritization in Phonics.
import { scoreSrsUrgency } from "./focusFlow.js";

export const CANONICAL_CEFR_ORDER = [
  "Pre-A1",
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
  "C2",
];

export const MEMORY_SRS_MAX_DAILY_GENERATED = 2;
export const MEMORY_SRS_MAX_TOTAL_ACTIVE = 25;

// Meta-linguistic phrases that describe grammar rules rather than a real word/phrase.
const META_NOISE_PATTERNS = [
  /\b(tense|conjugat\w*|grammar|pronunciation|accent mark|word order|article|preposition|plural|singular|gender|masculine|feminine|subjunctive|imperative|infinitive|agreement|spelling|punctuation|sentence structure|mistake|error|incorrect|correct form|should say|forgot|remember to|use instead)\b/i,
  /[{}[\]<>]/,
];

const LEADING_ARTICLES = /^(el|la|los|las|un|una|unos|unas|le|la|les|l'|des|der|die|das|ein|eine|il|lo|la|i|gli|le|o|a|os|as|the|a|an)\s+/i;

function hashShort(input = "") {
  const str = String(input || "");
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).slice(0, 7);
}

/**
 * Normalize text for cross-script matching (strips accents/punctuation on Latin
 * scripts while keeping CJK / Arabic / Cyrillic / Devanagari intact).
 */
export function normalizeLexicalText(text = "") {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[¡!¿?.,;:"'()«»„“”‘’`~@#$%^&*_+=|\\/-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripLeadingArticle(normalized = "") {
  return normalized.replace(LEADING_ARTICLES, "").trim();
}

/**
 * Strict gate: only real words or short natural phrases (1–5 words, <= 48 chars),
 * never grammar meta-descriptions or full paragraphs.
 */
export function isCleanLexicalCandidate(text = "") {
  const trimmed = String(text || "").trim();
  if (!trimmed || trimmed.length < 2 || trimmed.length > 48) return false;
  if (/[\n\r]/.test(trimmed)) return false;
  if (META_NOISE_PATTERNS.some((re) => re.test(trimmed))) return false;
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length > 5) return false;
  return true;
}

/**
 * Return the Elo-appropriate CEFR window: exact level + 1 level below
 * (never leaks advanced vocabulary into beginner modes or vice versa).
 */
export function allowedCefrLevelsForEloLevel(eloLevel = "A1") {
  const idx = CANONICAL_CEFR_ORDER.indexOf(eloLevel);
  if (idx <= 0) return ["Pre-A1"];
  return [CANONICAL_CEFR_ORDER[idx - 1], CANONICAL_CEFR_ORDER[idx]];
}

/**
 * Match a target-language word/phrase against existing started SRS cards or
 * library flashcards (normalized + optional leading-article equivalence).
 */
export function matchExistingSrsCard({
  targetText = "",
  targetLang = "es",
  progressMap = {},
  libraryCards = [],
} = {}) {
  const needle = normalizeLexicalText(targetText);
  if (!needle) return null;
  const needleBare = stripLeadingArticle(needle);
  const langKey = String(targetLang || "es").toLowerCase();

  const matchesCandidate = (candidateText) => {
    const norm = normalizeLexicalText(candidateText);
    if (!norm) return false;
    if (norm === needle) return true;
    if (needleBare && needleBare.length >= 2 && stripLeadingArticle(norm) === needleBare) {
      return true;
    }
    return false;
  };

  // 1. Check started/custom SRS progress docs first (includes existing memory cards)
  for (const [cardId, progress] of Object.entries(progressMap || {})) {
    const embedded = progress?.card;
    if (embedded?.concept?.[langKey] && matchesCandidate(embedded.concept[langKey])) {
      return { cardId, card: embedded, existingProgress: progress };
    }
  }

  // 2. Check predefined library flashcards
  for (const card of libraryCards || []) {
    if (!card?.id || !card?.concept) continue;
    const text = card.concept[langKey];
    if (text && matchesCandidate(text)) {
      return {
        cardId: card.id,
        card,
        existingProgress: progressMap?.[card.id] || null,
      };
    }
  }

  return null;
}

function getLocalDayKeySimple(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Decide how a Companion Memory slip should responsibly update Flashcard SRS:
 * - Never triggers from flashcards itself (avoids double-scheduling).
 * - If it matches an existing flashcard: nudge that card's SRS record.
 * - Otherwise, if it's a clean word/phrase and under daily/total caps:
 *   seed a clean custom memory card into SRS with completed: false so
 *   achievements stay 100% honest until genuinely reviewed.
 */
export function planMemorySlipSrsSync({
  sourceMode = "",
  concept = "",
  expectedAnswer = "",
  targetLang = "es",
  supportLang = "en",
  cefrLevel = "A1",
  goalId = "",
  progressMap = {},
  libraryCards = [],
  now = new Date(),
  maxDailyGenerated = MEMORY_SRS_MAX_DAILY_GENERATED,
  maxTotalGenerated = MEMORY_SRS_MAX_TOTAL_ACTIVE,
} = {}) {
  const normalizedMode = String(sourceMode || "").toLowerCase();
  // FlashcardPractice captures with sourceMode "flashcard"; its own grade
  // already reschedules the card, so a slip nudge would double-penalize it.
  if (
    normalizedMode === "grammar" ||
    normalizedMode === "flashcard" ||
    normalizedMode === "flashcards" ||
    normalizedMode === "review"
  ) {
    return { action: "skip", reason: "already_flashcard_mode" };
  }

  const langKey = String(targetLang || "es").toLowerCase();
  const supportKey = String(supportLang || "en").toLowerCase();
  const targetPhrase = String(expectedAnswer || "").trim();
  const supportMeaning = String(concept || "").trim();

  if (!isCleanLexicalCandidate(targetPhrase)) {
    return { action: "skip", reason: "not_clean_lexical_phrase" };
  }

  // 1. Prefer nudging an existing library or custom SRS card over generating.
  const match = matchExistingSrsCard({
    targetText: targetPhrase,
    targetLang: langKey,
    progressMap,
    libraryCards,
  });
  if (match) {
    return {
      action: "nudge_existing",
      cardId: match.cardId,
      card: match.card,
      existingProgress: match.existingProgress,
    };
  }

  // 2. To seed a new memory card, we also need a clean support-language prompt
  // that isn't identical to the target phrase.
  if (
    !supportMeaning ||
    supportMeaning.length > 64 ||
    normalizeLexicalText(supportMeaning) === normalizeLexicalText(targetPhrase)
  ) {
    return { action: "skip", reason: "missing_distinct_meaning" };
  }

  // 3. Enforce responsible caps (daily + total active memory cards).
  const todayKey = getLocalDayKeySimple(now);
  const existingMemoryEntries = Object.values(progressMap || {}).filter(
    (p) => p?.card?.isMemoryCard === true,
  );
  const activeMemoryCount = existingMemoryEntries.filter(
    (p) => (Number(p?.intervalDays) || 0) < 30,
  ).length;
  if (activeMemoryCount >= maxTotalGenerated) {
    return { action: "skip", reason: "active_memory_cap_reached" };
  }

  const createdTodayCount = existingMemoryEntries.filter(
    (p) => p?.memorySeededDayKey === todayKey,
  ).length;
  if (createdTodayCount >= maxDailyGenerated) {
    return { action: "skip", reason: "daily_memory_cap_reached" };
  }

  const normalizedKey = normalizeLexicalText(targetPhrase);
  const cardId = `mem-${langKey}-${hashShort(normalizedKey)}`;
  if (progressMap?.[cardId]) {
    return {
      action: "nudge_existing",
      cardId,
      card: progressMap[cardId].card || null,
      existingProgress: progressMap[cardId],
    };
  }

  const safeLevel = CANONICAL_CEFR_ORDER.includes(cefrLevel) ? cefrLevel : "A1";
  const wordCount = targetPhrase.split(/\s+/).filter(Boolean).length;
  const conceptMap = {
    [langKey]: targetPhrase,
    [supportKey]: supportMeaning,
  };
  if (supportKey !== "en" && !conceptMap.en) {
    conceptMap.en = supportMeaning;
  }

  const cleanGoalId = typeof goalId === "string" ? goalId.trim().slice(0, 80) : "";
  const card = {
    id: cardId,
    concept: conceptMap,
    cefrLevel: safeLevel,
    category: "memory",
    type: wordCount <= 1 ? "word" : "phrase",
    isMemoryCard: true,
    sourceMode: normalizedMode || "companion",
    ...(cleanGoalId ? { goalId: cleanGoalId } : {}),
  };

  const nowIso = (now instanceof Date ? now : new Date(now)).toISOString();
  const initialRecord = {
    targetLang: langKey,
    cardId,
    cefrLevel: safeLevel,
    card,
    completed: false,
    completedAt: null,
    schedulerState: "learning",
    learningStepIndex: 0,
    intervalDays: 0,
    intervalHours: 0,
    easeFactor: 2.35,
    fsrsStability: 0.4,
    fsrsDifficulty: 5.8,
    schedulerVersion: "fsrs-4.5",
    nextReviewAt: nowIso,
    reviewCount: 0,
    successfulReviews: 0,
    consecutiveCorrect: 0,
    lapseCount: 0,
    memorySeededDayKey: todayKey,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  return {
    action: "seed_memory_card",
    cardId,
    card,
    initialRecord,
  };
}

/**
 * Select up to `limit` struggling/due SRS words strictly within the learner's
 * Elo/CEFR band for subtle reinforcement in Conversations and Phonics.
 */
export function getEloAppropriateSrsWords({
  progressMap = {},
  libraryCards = [],
  targetLang = "es",
  eloLevel = "A1",
  limit = 3,
  nowMs = Date.now(),
} = {}) {
  const langKey = String(targetLang || "es").toLowerCase();
  const allowedLevels = new Set(allowedCefrLevelsForEloLevel(eloLevel));
  const libraryById = new Map();
  (libraryCards || []).forEach((c) => {
    if (c?.id) libraryById.set(c.id, c);
  });

  const candidates = [];
  for (const [cardId, progress] of Object.entries(progressMap || {})) {
    if (!progress || typeof progress !== "object") continue;
    const cardDef = progress.card || libraryById.get(cardId);
    const text = cardDef?.concept?.[langKey];
    if (!text || !isCleanLexicalCandidate(text)) continue;

    const cardLevel = cardDef?.cefrLevel || progress.cefrLevel || null;
    if (cardLevel && !allowedLevels.has(cardLevel)) continue;

    const nextMs = progress.nextReviewAt
      ? new Date(progress.nextReviewAt).getTime()
      : NaN;
    const isDue =
      progress.schedulerState !== "new" &&
      (!Number.isFinite(nextMs) || nextMs <= nowMs);
    const isLearning =
      progress.schedulerState === "learning" ||
      progress.schedulerState === "relearning";
    const isWeak =
      Boolean(progress.isLeech) ||
      (Number(progress.lapseCount) || 0) > 0 ||
      (Number(progress.fsrsDifficulty) || 0) >= 6.5 ||
      (Number(progress.easeFactor) || 2.5) < 2.3;

    // Only surface cards that actually benefit from reinforcement (skip mastered).
    if (!isDue && !isLearning && !isWeak) continue;

    const urgency = scoreSrsUrgency(
      {
        ...progress,
        nextReviewDate: Number.isFinite(nextMs) ? new Date(nextMs) : null,
        isDue,
        reviewState: isDue ? "due" : isLearning ? "learning" : "scheduled",
      },
      nowMs,
    );

    candidates.push({
      cardId,
      text: String(text).trim(),
      cefrLevel: cardLevel || eloLevel,
      urgency,
      isDue,
      isWeak,
    });
  }

  candidates.sort((a, b) => b.urgency - a.urgency);

  const seen = new Set();
  const picked = [];
  for (const item of candidates) {
    const key = normalizeLexicalText(item.text);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    picked.push(item);
    if (picked.length >= limit) break;
  }
  return picked;
}

/**
 * Gently weight authored phonics cards at the learner's current level so cards
 * whose sound/letter/example overlaps with their Elo-appropriate struggling SRS
 * words appear earlier in the deck — without adding/removing cards or changing
 * the authored level path.
 */
export function prioritizePhonicsCardsBySrsWords(
  remainingCards = [],
  srsWords = [],
) {
  if (
    !Array.isArray(remainingCards) ||
    remainingCards.length <= 1 ||
    !Array.isArray(srsWords) ||
    srsWords.length === 0
  ) {
    return remainingCards;
  }

  const normalizedWords = srsWords
    .map((w) => normalizeLexicalText(typeof w === "string" ? w : w?.text))
    .filter(Boolean);
  if (!normalizedWords.length) return remainingCards;

  const scoreCardOverlap = (card) => {
    const targets = [
      card?.letter,
      card?.glyph,
      card?.char,
      card?.sound,
      card?.symbol,
      card?.word,
      card?.exampleWord,
      card?.example?.word,
    ]
      .map((val) => normalizeLexicalText(val))
      .filter((val) => val.length >= 1);

    if (!targets.length) return 0;

    let score = 0;
    for (const word of normalizedWords) {
      for (const token of targets) {
        if (token.length >= 2 && word.includes(token)) {
          score += 3;
        } else if (token.length === 1 && word.startsWith(token)) {
          score += 2;
        } else if (token.length === 1 && word.includes(token)) {
          score += 1;
        }
      }
    }
    return score;
  };

  // Preserve original order among ties (stable sort) and only boost up to 4
  // top-matching cards to the front so progression still feels natural.
  const indexed = remainingCards.map((card, index) => ({
    card,
    index,
    overlap: scoreCardOverlap(card),
  }));

  const matched = indexed
    .filter((entry) => entry.overlap > 0)
    .sort((a, b) => b.overlap - a.overlap || a.index - b.index)
    .slice(0, 4);

  if (!matched.length) return remainingCards;

  const boostedIds = new Set(matched.map((m) => m.index));
  const rest = indexed.filter((entry) => !boostedIds.has(entry.index));
  return [...matched, ...rest].map((entry) => entry.card);
}
