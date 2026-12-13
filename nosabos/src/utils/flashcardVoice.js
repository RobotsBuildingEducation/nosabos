// src/utils/flashcardVoice.js
//
// Pure helpers for the Flashcards screens' hands-free voice adapters. They
// turn what the screen shows into the snapshot + hosting the voice relays, so
// the voice says exactly what a learner looking at the card would see — and
// offers exactly the moves the screen's buttons offer.

const RATINGS = ["again", "hard", "good", "easy"];

const quote = (text) => `"${String(text || "").trim()}"`;

/** Which face of the practice modal is on screen right now. */
export function flashcardVoicePhase({
  isGrading = false,
  showResult = false,
  assessmentMode = null,
  isCorrect = false,
} = {}) {
  if (isGrading) return "checking";
  if (!showResult) return "front";
  if (assessmentMode === "self") return "self_rating";
  return isCorrect ? "correct" : "incorrect";
}

/** The rating the screen highlights, and when that button brings the card back. */
export function suggestedFlashcardRating({ phase, aiSuggestedRating = null } = {}) {
  if (RATINGS.includes(aiSuggestedRating)) return aiSuggestedRating;
  return phase === "correct" ? "good" : "again";
}

export function ratingDelayLabel(ratingOptions = [], rating = "") {
  const match = (Array.isArray(ratingOptions) ? ratingOptions : []).find(
    (option) => option?.rating === rating,
  );
  return String(match?.delayLabel || "").trim();
}

/**
 * One short line the voice says after a rating button is pressed: the same
 * thing the pressed button showed (its rating and when the card comes back).
 */
export function flashcardRatingRelay({ rating = "", delayLabel = "", answer = "" } = {}) {
  const parts = [];
  if (answer) parts.push(`The answer was ${quote(answer)}.`);
  const when = delayLabel ? ` — this card comes back in ${delayLabel}` : "";
  parts.push(`Rated ${quote(rating)}${when}.`);
  return parts.join(" ");
}

const TOOLS_BY_PHASE = {
  front: ["submit_answer", "reveal_answer", "play_reference_audio", "skip_item"],
  checking: [],
  correct: ["grade_flashcard", "next_item", "bookmark_current_item", "play_reference_audio"],
  incorrect: [
    "submit_answer",
    "request_explanation",
    "reveal_answer",
    "grade_flashcard",
    "next_item",
    "skip_item",
    "bookmark_current_item",
    "play_reference_audio",
  ],
  self_rating: ["grade_flashcard", "next_item", "skip_item", "play_reference_audio"],
};

const NO_BUTTON_LIST =
  "Never read out the four rating buttons; ask how it felt and map their reply to grade_flashcard (again / hard / good / easy). 'Next' / 'keep going' = next_item (presses the highlighted button).";

function hostingFor(phase, s) {
  const answerLine = s.answer
    ? `the answer ${quote(s.answer)} (say it with native pronunciation)`
    : "";
  const suggestion = s.suggestedRating
    ? `The highlighted button is ${quote(s.suggestedRating)}${
        s.suggestedComesBackIn ? ` (card comes back in ${s.suggestedComesBackIn})` : ""
      }.`
    : "";
  const today = s.todayTarget
    ? ` and today's flashcard target ${s.todayTarget.done}/${s.todayTarget.target}`
    : "";

  switch (phase) {
    case "checking":
      return "The app is grading the learner's answer on screen right now. Say at most a couple of words (like 'checking') and wait — the result arrives on its own.";
    case "correct":
      return `The card shows Correct with +${s.xpEarned || 0} XP${today}. Celebrate in 1 brief phrase that includes the XP${
        s.todayTarget ? " and today's progress" : ""
      }, then ask naturally how that card felt and wait. ${suggestion} ${NO_BUTTON_LIST} If they want to save it, bookmark_current_item is the bookmark button.`;
    case "incorrect":
      return `The card shows Incorrect, with Try again, Explain my answer and the rating buttons.${
        answerLine ? ` It also shows ${answerLine}.` : ""
      }${
        s.explanation ? " The app's explanation is on screen (explanation) — read it only if they ask." : ""
      } In 1-2 short gentle sentences, offer what the screen offers: try again (they just say a new answer — submit_answer presses Try again and resubmits it), Explain my answer (request_explanation reads the app's explanation), or move on. ${suggestion} ${NO_BUTTON_LIST}`;
    case "self_rating":
      return `The card flipped to ${answerLine || "its answer"} and the screen asks them to rate their recall. Say the answer, then ask naturally how well they knew it and wait. ${suggestion} ${NO_BUTTON_LIST}`;
    case "front":
    default:
      return `Flashcard. The card says ${quote(`Translate to ${s.translateTo}`)} with the prompt ${quote(s.prompt)}${
        s.trickyCard ? " and a 'Tricky card · take your time' badge" : ""
      }.${
        s.cardFlipped && s.answer ? ` It is flipped to its answer side, showing ${answerLine}.` : ""
      } Say the prompt in 1 short sentence, then stop and wait. When they say a translation, call submit_answer with exactly what they said (the app types it into the answer field and presses Submit). If they don't know or ask for the answer, call reveal_answer (flips the card). To hear it, play_reference_audio. To skip, skip_item (the app shows the answer and marks it Again).`;
  }
}

/**
 * Everything the practice modal's voice adapter needs, from what the modal
 * renders. `attempt` only changes when the learner taps Try again by hand, so
 * that tap re-hosts the fresh card; voice-driven retries keep the same key.
 */
export function buildFlashcardVoiceState({
  cardId = "",
  attempt = 0,
  prompt = "",
  translateTo = "",
  cefrLevel = "",
  trickyCard = false,
  isGrading = false,
  showResult = false,
  assessmentMode = null,
  isCorrect = false,
  isFlipped = false,
  revealedAnswer = "",
  isRevealing = false,
  learnerAnswer = "",
  xpEarned = 0,
  explanation = "",
  isExplaining = false,
  aiSuggestedRating = null,
  ratingOptions = [],
  dailyDone = 0,
  dailyTarget = 0,
  noteSaved = false,
} = {}) {
  const phase = flashcardVoicePhase({ isGrading, showResult, assessmentMode, isCorrect });
  const onResult = phase === "correct" || phase === "incorrect" || phase === "self_rating";
  const suggestedRating = onResult
    ? suggestedFlashcardRating({ phase, aiSuggestedRating })
    : undefined;
  const answer = String(revealedAnswer || "").trim();

  const snapshot = {
    screen: "flashcard",
    phase,
    prompt,
    translateTo,
    cefrLevel,
    trickyCard: trickyCard || undefined,
    cardFlipped: phase === "front" && isFlipped ? true : undefined,
    answer: answer || undefined,
    answerLoading: isRevealing || undefined,
    result:
      phase === "correct" || phase === "incorrect"
        ? phase
        : phase === "self_rating"
          ? "self_rating"
          : "unanswered",
    checking: phase === "checking" || undefined,
    learnerAnswer: onResult && learnerAnswer ? learnerAnswer : undefined,
    xpEarned: phase === "correct" ? Number(xpEarned) || 0 : undefined,
    explanation: onResult && explanation ? explanation : undefined,
    explanationLoading: onResult && isExplaining ? true : undefined,
    suggestedRating,
    suggestedComesBackIn: onResult
      ? ratingDelayLabel(ratingOptions, suggestedRating) || undefined
      : undefined,
    ratingButtons: onResult
      ? (ratingOptions || []).map((option) => ({
          rating: option.rating,
          comesBackIn: option.delayLabel || undefined,
        }))
      : undefined,
    todayTarget:
      phase === "correct" && Number(dailyTarget) > 0
        ? { done: Number(dailyDone) || 0, target: Number(dailyTarget) }
        : undefined,
    noteSaved: onResult && noteSaved ? true : undefined,
  };

  return {
    phase,
    itemKey: `flashcard:${cardId}:${attempt}`,
    snapshot,
    hostingStyle: hostingFor(phase, snapshot),
    allowedTools: [...TOOLS_BY_PHASE[phase], "pause_or_end_voice_mode"],
  };
}

/**
 * The Flashcards deck (the screen behind the practice modal). During Today's
 * Focus the deck only flashes between cards the app opens by itself, so it
 * reports "loading" (never hosted) unless the learner closed the focus card.
 */
export function buildFlashcardDeckVoiceState({
  isViewReady = false,
  // Today's Focus is about to open its next card by itself.
  waitingForFocusCard = false,
  // The learner closed a Today's Focus card that still has cards to go.
  focusPaused = false,
  level = "",
  dueCount = 0,
  newCount = 0,
  masteredCount = 0,
  reviewedToday = 0,
  dailyTarget = 0,
  dailyPercent = 0,
  allDone = false,
} = {}) {
  if (!isViewReady || waitingForFocusCard) {
    return {
      ready: false,
      itemKey: waitingForFocusCard ? "flashcard-deck:focus" : "flashcard-deck:loading",
      snapshot: { screen: "flashcard_deck", loading: true },
      hostingStyle: "",
    };
  }

  const snapshot = {
    screen: "flashcard_deck",
    level,
    reviewsDue: dueCount,
    newCards: newCount,
    mastered: masteredCount,
    reviewedToday,
    dailyTargetPercent: dailyTarget > 0 ? dailyPercent : undefined,
    allDone: allDone || undefined,
    todaysFocusPaused: focusPaused || undefined,
  };
  const stats = `${dueCount} reviews due, ${newCount} new cards, ${masteredCount} mastered${
    dailyTarget > 0 ? `, today's target at ${dailyPercent}%` : ""
  }`;
  const hostingStyle = allDone
    ? `Flashcards deck (${level}): the screen says every card is done. Say so in 1 short upbeat sentence and ask what they'd like to do next (navigate_app).`
    : focusPaused
      ? `Flashcards deck (${level}): they closed the Today's Focus card, so the deck is showing (${stats}). In 1 short sentence ask if they want to keep going with today's cards — when they say yes, call next_item.`
      : `Flashcards deck (${level}): the screen shows ${stats}. Say that in 1-2 short sentences and ask if they want to open the next card — when they say yes, call next_item.`;

  return {
    ready: true,
    itemKey: `flashcard-deck:${level}:${dueCount}:${newCount}:${masteredCount}:${reviewedToday}:${
      focusPaused ? "paused" : "open"
    }`,
    snapshot,
    hostingStyle,
  };
}
