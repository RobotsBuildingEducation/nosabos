// One internal Elo rating spans every CEFR question level in one practice
// language. The 0–100 Score is its learner-facing projection; CEFR remains
// the curriculum/unlock level.
import { calculateFlashcardCompletion, calculateLessonCompletion } from "./cefrProgress.js";
export const ELO_LEVELS = ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"];
export const SCORE_LEVEL_BANDS = Object.freeze({
  "Pre-A1": [0, 14],
  A1: [15, 28],
  A2: [29, 42],
  B1: [43, 56],
  B2: [57, 70],
  C1: [71, 84],
  C2: [85, 100],
});
export const SCORE_LEVEL_DEFAULTS = Object.freeze({
  "Pre-A1": 1,
  A1: 18,
  A2: 32,
  B1: 46,
  B2: 60,
  C1: 74,
  C2: 89,
});
const QUESTION_DIFFICULTY = { "Pre-A1": 7, A1: 21, A2: 35, B1: 49, B2: 63, C1: 77, C2: 93 };
const LEGACY_SCORE_POINTS = [[600, 1], [800, 1], [1000, 125], [1100, 175], [1200, 225], [1400, 325], [1500, 375], [1600, 425], [1700, 475], [1800, 525], [1900, 575], [2000, 625], [2200, 700]];
export const SCORE_SCALE_VERSION = 4;
// Small steady-state Elo updates keep course-wide progress from racing across
// CEFR bands after a handful of answers. Glicko-style uncertainty (`rd`) lets
// new, returning, or misplaced learners calibrate faster before settling to K=4.
const K_FACTOR = 4;
const MAX_K_FACTOR = 10;
// A Score holds still when this share of level-matched answers is right: above
// it the Score rises, below it falls. Chess Elo sits at one half, which let
// learners climb past material they were still getting wrong half of the time.
export const HOLDING_ACCURACY = 0.7;
const HOLDING_SHIFT = 400 * Math.log10(HOLDING_ACCURACY / (1 - HOLDING_ACCURACY));
export const INITIAL_RD = 120;
const MIN_RD = 40;
const MAX_RD = 200;
const IDLE_RD_GRACE_DAYS = 14;
const IDLE_RD_PER_DAY = 1.5;
const SKILL_OFFSET_BOUND = 250;
const EWMA_ALPHA = 0.15;

export const ELO_SKILLS = Object.freeze([
  "speaking",
  "grammar",
  "vocabulary",
  "comprehension",
  "pronunciation",
]);

const MODE_TO_SKILL = Object.freeze({
  tutor: "speaking",
  conversation: "speaking",
  realtime: "speaking",
  speak: "speaking",
  speaking: "speaking",
  production: "speaking",
  grammar: "grammar",
  lesson: "grammar",
  writing: "grammar",
  vocabulary: "vocabulary",
  flashcards: "vocabulary",
  flashcard: "vocabulary",
  review: "vocabulary",
  reading: "comprehension",
  stories: "comprehension",
  story: "comprehension",
  listening: "comprehension",
  history: "comprehension",
  phonics: "pronunciation",
  alphabet: "pronunciation",
  pronunciation: "pronunciation",
});

export function skillForMode(mode) {
  const raw = String(mode || "").trim().toLowerCase();
  if (!raw) return null;
  const cleaned = raw.replace(/^(goal|repair)[:_-]?/, "");
  return MODE_TO_SKILL[cleaned] || MODE_TO_SKILL[raw] || null;
}

export function normalizeSkillTag(tag) {
  const raw = String(tag || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9:_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-:]+|[-:]+$/g, "");
  return raw.length >= 2 ? raw.slice(0, 40) : "";
}

function effectiveRdForBucket(bucket = {}, nowIso = null) {
  const totalGraded = Math.max(0, Number(bucket?.elo?.totalGraded) || 0);
  const storedRd = Number(bucket?.elo?.rd);
  let rd = Number.isFinite(storedRd)
    ? Math.max(MIN_RD, Math.min(MAX_RD, storedRd))
    : Math.max(MIN_RD, INITIAL_RD * (0.94 ** Math.min(totalGraded, 40)));
  const updatedMs = Date.parse(bucket?.elo?.updatedAt || "");
  const nowMs = nowIso ? Date.parse(nowIso) : Date.now();
  if (Number.isFinite(updatedMs) && Number.isFinite(nowMs) && nowMs > updatedMs) {
    const idleDays = (nowMs - updatedMs) / 86400000;
    if (idleDays > IDLE_RD_GRACE_DAYS) {
      rd = Math.min(MAX_RD, rd + (idleDays - IDLE_RD_GRACE_DAYS) * IDLE_RD_PER_DAY);
    }
  }
  return rd;
}

function adaptiveKFactor(bucket = {}, { rating, difficulty, success = null, now = null } = {}) {
  const rd = effectiveRdForBucket(bucket, now);
  // High uncertainty gives a modest calibration speedup (up to ~1.3x at initial
  // rd=120, up to ~1.6x at max rd=200), decaying smoothly to 1.0x as rd -> 40.
  let multiplier = 1 + ((rd - MIN_RD) / (MAX_RD - MIN_RD)) * 0.6;
  // Cross-level evidence (more than ~1 CEFR band away from current rating)
  // carries stronger placement signal and accelerates self-correction — but
  // only while the rating is still calibrating. A settled learner reviewing
  // below-level material (Repair, follow-up checks, old flashcards) must not
  // lose ~1.5x Score for a single slip, so the boost fades to zero as rd
  // settles and returns if they come back after a long break.
  const calibration = Math.max(0, Math.min(1, (rd - MIN_RD) / (INITIAL_RD - MIN_RD)));
  if (
    calibration > 0 &&
    Number.isFinite(rating) &&
    Number.isFinite(difficulty) &&
    Math.abs(difficulty - rating) >= 180
  ) {
    multiplier += 0.55 * calibration;
  }
  // Sustained extreme streak while still calibrating (rd > 70) speeds up
  // convergence for misplaced learners without making steady-state Score noisy.
  const recent = Array.isArray(bucket?.performanceSummary?.recentResults)
    ? bucket.performanceSummary.recentResults.slice(0, 10)
    : [];
  if (rd > 70 && recent.length >= 6) {
    const acc = recent.reduce((sum, v) => sum + Number(v || 0), 0) / recent.length;
    if ((success === true && acc >= 0.9) || (success === false && acc <= 0.15) ||
        (success === null && (acc >= 0.9 || acc <= 0.15))) {
      multiplier += 0.45;
    }
  }
  return Math.max(K_FACTOR, Math.min(MAX_K_FACTOR, K_FACTOR * multiplier));
}

// Sub-skills are a shared-ability model: every answer moves the overall
// rating, and the answer's own skill ALSO keeps an offset — how much better or
// worse that skill does than the overall rating predicts. The offset learns
// only from its own surprise (result minus what overall+offset expected), so
// it is never cancelled out by the overall rating moving on the same answer.
// A learner who practices a single skill converges back to offset 0, because
// the overall rating catches up and the surprise disappears.
const SKILL_K_EARLY = 12; // first SKILL_K_EARLY_COUNT answers in a skill
const SKILL_K_EARLY_COUNT = 15;
const SKILL_K = 8;
// Gentle pull toward 0 on each update so old evidence fades and one lucky
// streak cannot pin a skill far from the overall rating forever.
const SKILL_OFFSET_RETENTION = 0.98;

// Learner-facing Strength / Focus area is a confidence test, not a fixed gap:
// each skill keeps a fading tally of how its answers beat or missed what the
// OVERALL rating predicted (n, surprise, variance; recent ~50 answers weigh
// most). A skill is tagged only when its average surprise differs from the
// learner's other practiced skills by SKILL_SIGNAL_Z standard errors — so a
// big gap shows after a handful of answers, a small one needs many, and equal
// skills almost never get tagged by luck. Comparing against the other skills
// (not the overall rating) cancels the overall rating's deliberate slowness.
const SKILL_STATS_DECAY = 0.98;
export const SKILL_SIGNAL_Z = 2.2;
export const SKILL_SIGNAL_MIN_EVIDENCE = 5;

// How likely a learner whose Score is right for them is to answer correctly.
const expectedSuccess = (rating, difficulty) =>
  1 / (1 + 10 ** ((difficulty - HOLDING_SHIFT - rating) / 400));

const round3 = (value) => Math.round(value * 1000) / 1000;

function updateSkillOffsets(existingSkills = {}, { skill, rating, difficulty, success, supportWeight }) {
  if (!skill || !ELO_SKILLS.includes(skill)) return existingSkills || {};
  const current = existingSkills?.[skill] || {};
  const count = Math.max(0, Number(current.count) || 0);
  const priorOffset = Number.isFinite(Number(current.offset))
    ? Math.max(-SKILL_OFFSET_BOUND, Math.min(SKILL_OFFSET_BOUND, Number(current.offset)))
    : 0;
  const skillRating = Math.max(MIN_RATING, Math.min(MAX_RATING, rating + priorOffset));
  const expected = expectedSuccess(skillRating, difficulty);
  const skillK = count < SKILL_K_EARLY_COUNT ? SKILL_K_EARLY : SKILL_K;
  const surprise = success ? (1 - expected) * supportWeight : -expected;
  const rawOffset = priorOffset * SKILL_OFFSET_RETENTION + skillK * surprise;
  const nextOffset = Math.round(
    Math.max(-SKILL_OFFSET_BOUND, Math.min(SKILL_OFFSET_BOUND, rawOffset)) * 10,
  ) / 10;
  // Display statistics: surprise against the overall rating alone, with the
  // binary outcome (support lowers the answer's WEIGHT, never its result, so
  // always-modeled modes like phonics are not biased toward "focus area").
  // Skills are only compared with each other here, so this stays on the plain
  // Elo curve that the tallies already saved were counted on.
  const overallExpected = 1 / (1 + 10 ** ((difficulty - rating) / 400));
  const weight = Math.max(0.1, Math.min(1, Number(supportWeight) || 1));
  const finite = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);
  const n = finite(current.n) * SKILL_STATS_DECAY + weight;
  const surpriseSum = finite(current.surprise) * SKILL_STATS_DECAY +
    weight * ((success ? 1 : 0) - overallExpected);
  const variance = finite(current.variance) * SKILL_STATS_DECAY +
    weight * weight * overallExpected * (1 - overallExpected);
  return {
    ...(existingSkills || {}),
    [skill]: {
      offset: nextOffset,
      count: Math.min(99999, count + 1),
      n: round3(n),
      surprise: round3(surpriseSum),
      variance: round3(variance),
    },
  };
}

export function skillEloForUser(user, targetLang, mode) {
  const lang = String(targetLang || "es").toLowerCase();
  const base = internalEloForUser(user, lang);
  const skill = skillForMode(mode);
  if (!skill) return base;
  const entry = user?.learningIntelligence?.[lang]?.elo?.skills?.[skill];
  const offset = Number(entry?.offset);
  if (!entry || (Number(entry.count) || 0) < 2 || !Number.isFinite(offset)) return base;
  return Math.max(MIN_RATING, Math.min(MAX_RATING, base + offset));
}

// Evidence-only profile for AI context and planning: a skill appears once it
// has at least 2 graded answers; `level` is its own effective level.
export function skillProfileForUser(user, targetLang) {
  const lang = String(targetLang || "es").toLowerCase();
  const base = internalEloForUser(user, lang);
  const skills = user?.learningIntelligence?.[lang]?.elo?.skills || {};
  const profile = {};
  for (const skill of ELO_SKILLS) {
    const entry = skills[skill];
    const count = Math.max(0, Number(entry?.count) || 0);
    const offset = Number(entry?.offset);
    if (count < 2 || !Number.isFinite(offset)) continue;
    const effectiveRating = Math.max(MIN_RATING, Math.min(MAX_RATING, base + offset));
    profile[skill] = {
      level: practiceLevelForElo(eloToScore(effectiveRating)),
      offset: Math.round(offset),
    };
  }
  return profile;
}

// Learner-facing "Your skills": always all five skills, starting at the
// learner's starting proficiency (placement / self-report → overall rating),
// so the section is there from day one. A skill gets a Strength / Focus area
// signal only when the confidence test above says the gap from the learner's
// other practiced skills is real. Untagged skills read at the overall level,
// so a small wobble near a band edge never shows a different level; a tagged
// skill shows its own level only when it moves in the tag's direction.
// How far a Score is through its CEFR band, 0–1, for the arc under each skill.
// Only the top of the scale is ever full: a skill whose own estimate runs ahead
// of the level shown stops just short, so a full arc always means finished.
const ALMOST_FULL = 0.96;
function levelProgress(score, level) {
  const [floor, ceiling] = SCORE_LEVEL_BANDS[level];
  if (score >= MAX_SCORE) return 1;
  const next = ceiling === MAX_SCORE ? MAX_SCORE : ceiling + 1;
  return Math.max(0, Math.min(ALMOST_FULL, (score - floor) / (next - floor)));
}

export function skillDisplayProfileForUser(user, targetLang) {
  const lang = String(targetLang || "es").toLowerCase();
  const base = internalEloForUser(user, lang);
  const overallLevel = practiceLevelForElo(eloToScore(base));
  const skills = user?.learningIntelligence?.[lang]?.elo?.skills || {};
  const num = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);
  const entries = ELO_SKILLS.map((skill) => {
    const entry = skills[skill] || {};
    return {
      skill,
      count: Math.max(0, num(entry.count)),
      offset: num(entry.offset),
      n: Math.max(0, num(entry.n)),
      surprise: num(entry.surprise),
      variance: Math.max(0, num(entry.variance)),
    };
  });
  const practiced = entries.filter((entry) => entry.n >= SKILL_SIGNAL_MIN_EVIDENCE);
  const meanOffset = practiced.length
    ? practiced.reduce((sum, entry) => sum + entry.offset, 0) / practiced.length
    : 0;
  const overallIndex = ELO_LEVELS.indexOf(overallLevel);
  return entries.map((entry) => {
    let signal = null;
    if (practiced.length >= 2 && entry.n >= SKILL_SIGNAL_MIN_EVIDENCE) {
      const rest = practiced.filter((other) => other.skill !== entry.skill)
        .reduce((acc, other) => ({
          n: acc.n + other.n,
          surprise: acc.surprise + other.surprise,
          variance: acc.variance + other.variance,
        }), { n: 0, surprise: 0, variance: 0 });
      const gap = entry.surprise / entry.n - rest.surprise / rest.n;
      const standardError = Math.sqrt(
        entry.variance / (entry.n * entry.n) + rest.variance / (rest.n * rest.n),
      );
      const z = standardError > 0 ? gap / standardError : 0;
      if (z >= SKILL_SIGNAL_Z) signal = "strength";
      else if (z <= -SKILL_SIGNAL_Z) signal = "focus";
    }
    let level = overallLevel;
    // Until a skill has enough answers of its own, it stands where the Score does.
    const ownRating = entry.n >= SKILL_SIGNAL_MIN_EVIDENCE
      ? Math.max(MIN_RATING, Math.min(MAX_RATING, base + entry.offset - meanOffset))
      : base;
    if (signal) {
      const own = practiceLevelForElo(eloToScore(ownRating));
      const ownIndex = ELO_LEVELS.indexOf(own);
      if ((signal === "strength" && ownIndex > overallIndex) ||
          (signal === "focus" && ownIndex < overallIndex)) level = own;
    }
    // At the very top of the Score there is nothing left to fill in.
    const progress = base >= MAX_RATING && level === overallLevel
      ? 1 : levelProgress(ratingToExactScore(ownRating), level);
    return { skill: entry.skill, level, signal, count: entry.count, progress };
  });
}
const ELO_SUPPORT_WEIGHTS = Object.freeze({
  modeled: 0.55,
  prompted: 0.7,
  "lightly supported": 0.85,
  independent: 1,
  transferred: 1,
});
const MIN_SCORE = 0;
const MAX_SCORE = 100;
const MIN_RATING = 800;
const MAX_RATING = 2200;
const ELO_PER_SCORE = (MAX_RATING - MIN_RATING) / MAX_SCORE;

export function scoreToElo(value) {
  const score = Number(value);
  const bounded = Math.max(MIN_SCORE, Math.min(MAX_SCORE, Number.isFinite(score) ? score : MIN_SCORE));
  // Seed prior whole-number Scores near the middle of their display interval.
  // Otherwise one miss at a freshly seeded Score would immediately lower it.
  if (bounded === MIN_SCORE) return MIN_RATING;
  if (bounded === MAX_SCORE) return MAX_RATING;
  return MIN_RATING + (bounded + 0.5) * ELO_PER_SCORE;
}

export function eloToScore(value) {
  const rating = Number(value);
  if (!Number.isFinite(rating)) return MIN_SCORE;
  // Fractional Elo changes accumulate before the next visible Score point.
  return Math.max(MIN_SCORE, Math.min(MAX_SCORE, Math.floor((rating - MIN_RATING) / ELO_PER_SCORE + 1e-8)));
}

// The Score with its fraction, for showing how far along the next step is.
function ratingToExactScore(rating) {
  return Math.max(MIN_SCORE, Math.min(MAX_SCORE, (rating - MIN_RATING) / ELO_PER_SCORE));
}

export function exactScoreForUser(user, targetLang) {
  return ratingToExactScore(internalEloForUser(user, targetLang));
}

// Version 2 used a 1–700 Score. Preserve each CEFR band's relative position
// when moving saved ratings into the shared 1–100 scale.
export function migrateScoreV2(value) {
  const rating = Number(value);
  if (!Number.isFinite(rating)) return null;
  const oldScore = Math.max(1, Math.min(700, rating));
  const levelIndex = Math.min(6, Math.floor((oldScore - 1) / 100));
  const [floor, ceiling] = SCORE_LEVEL_BANDS[ELO_LEVELS[levelIndex]];
  const oldFloor = levelIndex * 100 + 1;
  const migratedFloor = levelIndex === 0 ? 1 : floor;
  return migratedFloor + Math.round(((oldScore - oldFloor) / 99) * (ceiling - migratedFloor));
}

export function migrateLegacyEloRating(value) {
  const rating = Number(value);
  if (!Number.isFinite(rating)) return null;
  if (rating <= LEGACY_SCORE_POINTS[0][0]) return 1;
  for (let index = 1; index < LEGACY_SCORE_POINTS.length; index += 1) {
    const [upperLegacy, upperScore] = LEGACY_SCORE_POINTS[index];
    if (rating <= upperLegacy) {
      const [lowerLegacy, lowerScore] = LEGACY_SCORE_POINTS[index - 1];
      const oldScore = lowerScore + ((rating - lowerLegacy) / (upperLegacy - lowerLegacy)) * (upperScore - lowerScore);
      return migrateScoreV2(oldScore);
    }
  }
  return MAX_SCORE;
}

function storedRating(bucket) {
  if (bucket?.elo?.rating == null) return null;
  const rating = Number(bucket?.elo?.rating);
  if (!Number.isFinite(rating)) return null;
  // The old “completely new” button was saved as a self report with no
  // selected statements and a starting rating of 1 (or 800 on the old scale).
  if (bucket.elo.initializedFrom === "self_report" &&
      (!bucket.selfAssessment?.selectedIds?.length) &&
      Number(bucket.elo.totalGraded || 0) === 0 &&
      (rating === 1 || rating === 800)) return MIN_RATING;
  if (bucket.elo.scaleVersion === SCORE_SCALE_VERSION)
    return Math.max(MIN_RATING, Math.min(MAX_RATING, rating));
  if (bucket.elo.scaleVersion === 3) return scoreToElo(rating);
  return scoreToElo(bucket.elo.scaleVersion === 2
    ? migrateScoreV2(rating)
    : migrateLegacyEloRating(rating));
}

function storedBestRating(bucket) {
  const best = bucket?.elo?.bestRating;
  return bucket?.elo?.scaleVersion === SCORE_SCALE_VERSION && Number.isFinite(best)
    ? Math.max(MIN_RATING, Math.min(MAX_RATING, best)) : null;
}

export function normalizeEloLevel(value, fallback = "A1") {
  const raw = String(value || "").trim().toUpperCase().replace(/[\s_]+/g, "-");
  if (raw === "PRE-A1" || raw === "PREA1" || raw === "A0") return "Pre-A1";
  if (ELO_LEVELS.includes(raw)) return raw;
  return fallback;
}

export function initialEloRating(level = "A1") {
  return SCORE_LEVEL_DEFAULTS[normalizeEloLevel(level)] || SCORE_LEVEL_DEFAULTS.A1;
}

const higherLevel = (left, right) => ELO_LEVELS[
  Math.max(ELO_LEVELS.indexOf(normalizeEloLevel(left, "Pre-A1")),
    ELO_LEVELS.indexOf(normalizeEloLevel(right, "Pre-A1")))
];

export function curriculumLevelsForUser(user, targetLang) {
  const lang = String(targetLang || "es").toLowerCase();
  const placed = user?.proficiencyPlacements?.[lang];
  const unlockedThrough = (completion) => {
    let level = "Pre-A1";
    for (let index = 0; index < ELO_LEVELS.length - 1; index += 1) {
      if (completion(user?.progress, ELO_LEVELS[index], lang) < 100) break;
      level = ELO_LEVELS[index + 1];
    }
    return higherLevel(level, placed);
  };
  const skillTree = unlockedThrough(calculateLessonCompletion);
  const flashcards = unlockedThrough(calculateFlashcardCompletion);
  const tutor = higherLevel(user?.progress?.tutorUnlockedLevels?.[lang], placed);
  const overall = [skillTree, flashcards, tutor,
    user?.progress?.targetLang === lang ? user?.progress?.level : null,
  ].reduce(higherLevel, "Pre-A1");
  return { skillTree, flashcards, tutor, overall };
}

export function initialEloLevelForUser(user, targetLang) {
  return curriculumLevelsForUser(user, targetLang).overall;
}

// Existing practice-mode callers use this historical name to choose a Score
// band. Keep its public-Score contract; AI context uses internalEloForUser.
export function eloForUser(user, targetLang) {
  return eloToScore(internalEloForUser(user, targetLang));
}

export function internalEloForUser(user, targetLang) {
  const lang = String(targetLang || "es").toLowerCase();
  const stored = storedRating(user?.learningIntelligence?.[lang]);
  if (stored !== null) return stored;
  // Accounts that completed onboarding before the zero baseline was persisted
  // still need to show 0 until they provide placement or practice evidence.
  const hasPlacement = Boolean(user?.proficiencyPlacements?.[lang] || (
    user?.progress?.targetLang === lang && user?.proficiencyPlacement
  ));
  const noPractice = Number(user?.xp || 0) === 0 &&
    Number(user?.progress?.xp || 0) === 0 && Number(user?.streak || 0) === 0;
  if (user?.onboarding?.completed === true && !hasPlacement && noPractice)
    return MIN_RATING;
  return scoreToElo(initialEloRating(initialEloLevelForUser(user, lang)));
}

export const scoreForUser = eloForUser;

// The highest Score since the learner's level was last set. It opens challenges,
// so one that has opened never closes again when the Score dips.
export function bestScoreForUser(user, targetLang) {
  const lang = String(targetLang || "es").toLowerCase();
  const rating = internalEloForUser(user, lang);
  return eloToScore(Math.max(rating, storedBestRating(user?.learningIntelligence?.[lang]) ?? rating));
}

export function practiceLevelForElo(rating) {
  const score = Number.isFinite(Number(rating)) ? Number(rating) : SCORE_LEVEL_DEFAULTS.A1;
  return ELO_LEVELS.find((level) => score <= SCORE_LEVEL_BANDS[level][1]) || "C2";
}

export const practiceLevelForScore = practiceLevelForElo;

function difficultyRatingFor(questionLevel, difficultyScore = null) {
  const assessed = Number(difficultyScore);
  return difficultyScore != null && Number.isFinite(assessed) && assessed >= 0 && assessed <= 100
    ? MIN_RATING + assessed * ELO_PER_SCORE
    : scoreToElo(QUESTION_DIFFICULTY[normalizeEloLevel(questionLevel)] || QUESTION_DIFFICULTY.A1);
}

export function eloDelta({ rating, questionLevel, difficultyScore, success, support = "independent", kFactor = K_FACTOR }) {
  const difficulty = difficultyRatingFor(questionLevel, difficultyScore);
  const expected = expectedSuccess(rating, difficulty);
  // A supported answer is evidence of partial capability, not independent
  // mastery. A miss always counts as a miss regardless of offered support.
  const supportWeight = ELO_SUPPORT_WEIGHTS[support] ?? ELO_SUPPORT_WEIGHTS.prompted;
  const k = Number.isFinite(Number(kFactor))
    ? Math.max(K_FACTOR, Math.min(MAX_K_FACTOR, Number(kFactor)))
    : K_FACTOR;
  return success ? k * (1 - expected) * supportWeight : -k * expected;
}

// Quote the question's Elo value when it is created. The model chooses the
// content and challenge; the app owns the point economy. All numbers are
// internal Elo points, not visible 0–100 Score points.
export function questionWorthForUser(user, targetLang, questionLevel, assessment = null) {
  const lang = String(targetLang || "es").toLowerCase();
  const bucket = user?.learningIntelligence?.[lang] || {};
  const rating = internalEloForUser(user, lang);
  const level = normalizeEloLevel(questionLevel, practiceLevelForElo(eloToScore(rating)));
  const rawDifficulty = Number(assessment?.difficultyScore);
  const difficultyScore = assessment?.difficultyScore != null &&
    Number.isFinite(rawDifficulty) && rawDifficulty >= 0 && rawDifficulty <= 100
    ? rawDifficulty : null;
  const difficulty = difficultyRatingFor(level, difficultyScore);
  const kWin = adaptiveKFactor(bucket, { rating, difficulty, success: true });
  const kLoss = adaptiveKFactor(bucket, { rating, difficulty, success: false });
  const gainBySupport = Object.fromEntries(Object.keys(ELO_SUPPORT_WEIGHTS).map((support) => {
    const delta = rating === MIN_RATING
      ? scoreToElo(1) - MIN_RATING
      : eloDelta({ rating, questionLevel: level, difficultyScore, success: true, support, kFactor: kWin });
    return [support, Math.max(0, Math.min(MAX_RATING - rating, delta))];
  }));
  return {
    version: SCORE_SCALE_VERSION,
    ratingAtGeneration: rating,
    questionLevel: level,
    difficultyScore,
    assessedQuestionLevel: difficultyScore === null ? level : practiceLevelForElo(difficultyScore),
    difficultySource: difficultyScore === null ? "cefr_fallback" : "model_assessment",
    gainBySupport,
    loss: Math.max(0, Math.min(rating - MIN_RATING,
      -eloDelta({ rating, questionLevel: level, difficultyScore, success: false, kFactor: kLoss }))),
  };
}

function quotedEloDelta(worth, questionLevel, success, support) {
  if (worth?.version !== SCORE_SCALE_VERSION ||
      worth.questionLevel !== questionLevel ||
      !Number.isFinite(worth.ratingAtGeneration) ||
      worth.ratingAtGeneration < MIN_RATING || worth.ratingAtGeneration > MAX_RATING) return null;
  const gain = worth.gainBySupport?.[support] ?? worth.gainBySupport?.prompted;
  if (!Number.isFinite(gain) || gain < 0 || gain > scoreToElo(1) - MIN_RATING ||
      !Number.isFinite(worth.loss) || worth.loss < 0 || worth.loss > MAX_K_FACTOR) return null;
  return success ? gain : -worth.loss;
}

const clean = (value, max = 100) => String(value || "").trim().slice(0, max);
const normalizeConceptLookup = (value) =>
  String(value || "").trim().toLowerCase().replace(/\s+/g, " ");

function nextEwma(prior, success) {
  const value = success ? 1 : 0;
  const prev = Number(prior);
  const updated = Number.isFinite(prev)
    ? prev * (1 - EWMA_ALPHA) + value * EWMA_ALPHA
    : value;
  return Math.round(updated * 1000) / 1000;
}

// Seed a learner's first graded answer from the same placement score the UI shows.
export function applyUserGradedOutcome(bucket, user, targetLang, event) {
  const seeded = bucket.elo?.rating == null
    ? { ...bucket, elo: { ...bucket.elo, rating: internalEloForUser(user, targetLang), scaleVersion: SCORE_SCALE_VERSION } }
    : bucket;
  return applyGradedOutcome(seeded, event, initialEloLevelForUser(user, targetLang));
}

export function applyGradedOutcome(bucket = {}, event, fallbackLevel = "A1", now = new Date().toISOString()) {
  if (!event || typeof event.success !== "boolean") return bucket;
  const id = clean(event.id, 160);
  const recentEventIds = Array.isArray(bucket.elo?.recentEventIds)
    ? bucket.elo.recentEventIds : [];
  if (!id || recentEventIds.includes(id)) return bucket;
  const questionLevel = normalizeEloLevel(event.questionLevel, normalizeEloLevel(fallbackLevel));
  const rating = storedRating(bucket) ?? scoreToElo(initialEloRating(fallbackLevel));
  const support = event.support || "independent";
  const quotedDelta = quotedEloDelta(event.worth, questionLevel, event.success, support);
  const difficultyScore = quotedDelta !== null &&
    Number.isFinite(event.worth?.difficultyScore) &&
    event.worth.difficultyScore >= 0 && event.worth.difficultyScore <= 100
    ? event.worth.difficultyScore : null;
  const evidenceLevel = difficultyScore !== null
    ? practiceLevelForElo(difficultyScore) : questionLevel;
  const difficulty = difficultyRatingFor(questionLevel, difficultyScore);
  const kFactor = adaptiveKFactor(bucket, { rating, difficulty, success: event.success, now });
  // Every question quoted while the learner is at 0 carries the starter jump to
  // Score 1. Only the first right answer earns it; the rest (say, the other
  // lines of the same story) are worth what they are at the current rating.
  const starterJumpSpent = event.success && quotedDelta !== null &&
    event.worth.ratingAtGeneration === MIN_RATING && rating > MIN_RATING;
  const delta = quotedDelta !== null && !starterJumpSpent
    ? quotedDelta
    : eloDelta({ rating, questionLevel, difficultyScore, success: event.success, support, kFactor });
  const nextRating = rating === MIN_RATING && event.success && quotedDelta === null
    ? scoreToElo(1)
    : Math.max(MIN_RATING, Math.min(MAX_RATING, rating + delta));
  const currentRd = effectiveRdForBucket(bucket, now);
  const nextRd = Math.max(MIN_RD, Math.round(currentRd * 0.94 * 10) / 10);
  const supportWeight = ELO_SUPPORT_WEIGHTS[support] ?? ELO_SUPPORT_WEIGHTS.prompted;
  const skill = skillForMode(event.mode);
  const nextSkills = updateSkillOffsets(bucket.elo?.skills, {
    skill,
    rating,
    difficulty,
    success: event.success,
    supportWeight,
  });
  const previous = bucket.performanceSummary || {};
  const byLevel = { ...(previous.byLevel || {}) };
  const levelCounts = byLevel[evidenceLevel] || { correct: 0, missed: 0 };
  byLevel[evidenceLevel] = {
    correct: (Number(levelCounts.correct) || 0) + (event.success ? 1 : 0),
    missed: (Number(levelCounts.missed) || 0) + (event.success ? 0 : 1),
    ewma: nextEwma(levelCounts.ewma, event.success),
  };
  const concept = clean(event.concept);
  const skillTag = normalizeSkillTag(event.skillTag);
  const conceptLookup = normalizeConceptLookup(concept);
  const matchesWeakItem = (item) => {
    if (!item) return false;
    const itemTag = normalizeSkillTag(item.skillTag);
    if (skillTag && itemTag && skillTag === itemTag) return true;
    return Boolean(conceptLookup) && normalizeConceptLookup(item.concept) === conceptLookup;
  };
  const priorWeakList = Array.isArray(previous.weakConcepts) ? previous.weakConcepts : [];
  const priorMatch = priorWeakList.find(matchesWeakItem);
  const weakConcepts = priorWeakList.filter(
    (item) => !matchesWeakItem(item) && Date.parse(item.lastSeen) >= Date.parse(now) - 45 * 86400000,
  );
  if ((concept || skillTag) && !event.success) {
    weakConcepts.unshift({
      concept: concept || skillTag,
      ...(skillTag ? { skillTag } : priorMatch?.skillTag ? { skillTag: priorMatch.skillTag } : {}),
      questionLevel: evidenceLevel,
      misses: Math.min(99, (priorMatch?.misses || 0) + 1),
      lastSeen: now,
    });
  }
  return {
    ...bucket,
    version: 1,
    elo: {
      rating: nextRating,
      bestRating: Math.max(rating, nextRating, storedBestRating(bucket) ?? MIN_RATING),
      scaleVersion: SCORE_SCALE_VERSION,
      rd: nextRd,
      ...(Object.keys(nextSkills).length ? { skills: nextSkills } : {}),
      ...(bucket.elo?.initializedFrom ? { initializedFrom: bucket.elo.initializedFrom } : {}),
      updatedAt: now,
      totalGraded: (Number(bucket.elo?.totalGraded) || 0) + 1,
      recentEventIds: [id, ...recentEventIds].slice(0, 40),
    },
    performanceSummary: {
      byLevel,
      weakConcepts: weakConcepts.slice(0, 5),
      recentResults: [event.success ? 1 : 0, ...(previous.recentResults || [])].slice(0, 10),
      ewmaAccuracy: nextEwma(previous.ewmaAccuracy, event.success),
      lastQuestionLevel: evidenceLevel,
      lastMode: clean(event.mode, 32),
      lastSupport: event.success ? clean(support, 32) : "missed",
      updatedAt: now,
    },
  };
}

export function performanceContextFor(user, targetLang, { mode } = {}) {
  const lang = String(targetLang || "es").toLowerCase();
  const eloRating = internalEloForUser(user, lang);
  const score = eloToScore(eloRating);
  const curriculumLevels = curriculumLevelsForUser(user, lang);
  const curriculumCefrLevel = curriculumLevels.overall;
  const bucket = user?.learningIntelligence?.[lang] || {};
  const summary = bucket.performanceSummary || {};
  const skillProfile = skillProfileForUser(user, lang);
  const modeSkill = skillForMode(mode);
  const modeSuggestedLevel = modeSkill && skillProfile[modeSkill]
    ? skillProfile[modeSkill].level
    : practiceLevelForElo(score);
  const ewma = Number(summary.ewmaAccuracy);
  return {
    score,
    eloRating: Math.round(eloRating),
    curriculumCefrLevel,
    curriculumLevels,
    suggestedQuestionLevel: modeSuggestedLevel,
    skillProfile,
    ratingGuide: "Elo is the internal 800–2200 estimate of demonstrated ability across all CEFR question levels. Score is its 0–100 learner-facing projection; fractional Elo changes accumulate between Score points. Use Elo, skillProfile, recent accuracy and weak concepts to choose challenge and support; keep the curriculum CEFR as the course objective, not a difficulty ceiling. A miss on an easy question is stronger negative evidence than a miss on a hard one. Self-report and placement are initial estimates until practice confirms them.",
    selfReportedStatements: bucket.selfAssessment?.selectedIds || [],
    weakConcepts: (Array.isArray(summary.weakConcepts) ? summary.weakConcepts : []).slice(0, 5),
    recentAccuracy: Array.isArray(summary.recentResults) && summary.recentResults.length
      ? summary.recentResults.slice(0, 10).reduce((sum, value) => sum + Number(value || 0), 0) / Math.min(10, summary.recentResults.length)
      : null,
    ewmaAccuracy: Number.isFinite(ewma) ? Math.round(ewma * 100) / 100 : null,
    byLevel: summary.byLevel || {},
  };
}

// The generation payload omits the public Score, historical counters, and
// repeated explanatory prose. Grading uses the stored Elo directly and never
// calls a model with this context.
export function generationPerformanceContextFor(user, targetLang, { curriculumCefrLevel, mode } = {}) {
  const context = performanceContextFor(user, targetLang, { mode });
  const results = user?.learningIntelligence?.[String(targetLang || "es").toLowerCase()]?.performanceSummary?.recentResults;
  return {
    eloRating: context.eloRating,
    eloScale: "800–2200; higher means stronger performance across CEFR levels",
    curriculumCefrLevel: curriculumCefrLevel
      ? normalizeEloLevel(curriculumCefrLevel, context.curriculumCefrLevel)
      : context.curriculumCefrLevel,
    curriculumLevels: context.curriculumLevels,
    suggestedQuestionLevel: context.suggestedQuestionLevel,
    ...(Object.keys(context.skillProfile || {}).length ? { skillProfile: context.skillProfile } : {}),
    recentAccuracy: context.recentAccuracy,
    ...(context.ewmaAccuracy !== null ? { ewmaAccuracy: context.ewmaAccuracy } : {}),
    recentAccuracySampleCount: Array.isArray(results) ? Math.min(10, results.length) : 0,
    weakConcepts: context.weakConcepts.slice(0, 3).map(({ concept, questionLevel, misses }) => ({
      concept, questionLevel, misses,
    })),
    byLevel: Object.fromEntries(Object.entries(context.byLevel)
      .filter(([level]) => ELO_LEVELS.includes(level))
      .map(([level, counts]) => [level, {
        correct: Math.max(0, Number(counts?.correct) || 0),
        missed: Math.max(0, Number(counts?.missed) || 0),
        ...(Number.isFinite(Number(counts?.ewma)) ? { ewma: Math.round(Number(counts.ewma) * 100) / 100 } : {}),
      }])),
    selfReportedStatements: context.selfReportedStatements.slice(0, 10),
  };
}
