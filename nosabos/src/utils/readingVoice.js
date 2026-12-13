// src/utils/readingVoice.js
//
// Pure helpers for the Reading screen's hands-free voice adapter: they turn
// what the screen shows into the snapshot the voice relays, so the voice
// reports exactly what a learner looking at the screen would see.

/**
 * The read-aloud feedback card: per-skill scores clamped 1–10 and the total
 * "X / count×10", computed the same way the card renders them.
 */
export function scoreSpeechFeedback(scores, criteria = [], labelFor = (c) => c.key) {
  if (!scores || typeof scores !== "object") return null;
  const breakdown = [];
  for (const criterion of criteria) {
    const data = scores[criterion.key];
    const raw =
      typeof data?.score === "number"
        ? data.score
        : typeof data === "number"
          ? data
          : null;
    if (raw === null) continue;
    breakdown.push({
      skill: labelFor(criterion),
      score: Math.max(1, Math.min(10, raw)),
      ...(typeof data?.note === "string" && data.note ? { note: data.note } : {}),
    });
  }
  if (!breakdown.length) return null;
  return {
    totalScore: breakdown.reduce((sum, item) => sum + item.score, 0),
    maxScore: breakdown.length * 10,
    breakdown,
  };
}

/**
 * Lesson bar after this reading's XP lands. The prop that drives the bar
 * updates a beat after grading, so the voice states where it is heading.
 */
export function projectedLessonPercent({
  earnedXp = 0,
  goalXp = 0,
  xpEarned = 0,
  alreadyAwarded = false,
} = {}) {
  const goal = Number(goalXp) || 0;
  if (goal <= 0) return null;
  const earned = Math.max(0, Number(earnedXp) || 0) + (alreadyAwarded ? 0 : Math.max(0, Number(xpEarned) || 0));
  return Math.round(Math.min(100, (earned / goal) * 100));
}

/**
 * Which stage of the Reading screen is showing:
 * - "loading": skeleton, or the passage still streaming in (not hostable)
 * - "error": "We couldn't create a fresh reading" + Try again
 * - "passage": the passage is on screen with its exercise
 */
export function readingScreenStage({
  isLoading = false,
  isGenerating = false,
  hasDraft = false,
  generationError = false,
  hasPassage = false,
  reviewFormat = null,
} = {}) {
  if (isLoading) return "loading";
  if (isGenerating && !hasDraft) return "loading";
  if (generationError) return "error";
  if (hasDraft || isGenerating) return "loading";
  if (!hasPassage) return "loading";
  if (!reviewFormat) return "loading";
  return "passage";
}
