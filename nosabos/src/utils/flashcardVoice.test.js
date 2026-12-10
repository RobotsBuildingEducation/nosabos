import test from "node:test";
import assert from "node:assert/strict";
import {
  buildFlashcardDeckVoiceState,
  buildFlashcardVoiceState,
  flashcardRatingRelay,
  flashcardVoicePhase,
} from "./flashcardVoice.js";

const RATING_OPTIONS = [
  { rating: "again", delayLabel: "<1m" },
  { rating: "hard", delayLabel: "6m" },
  { rating: "good", delayLabel: "1d" },
  { rating: "easy", delayLabel: "4d" },
];

const base = {
  cardId: "c1",
  prompt: "the cat",
  translateTo: "Spanish",
  cefrLevel: "A1",
  ratingOptions: RATING_OPTIONS,
};

test("phase follows what the modal renders", () => {
  assert.equal(flashcardVoicePhase({}), "front");
  assert.equal(flashcardVoicePhase({ isGrading: true, showResult: true }), "checking");
  assert.equal(flashcardVoicePhase({ showResult: true, assessmentMode: "self" }), "self_rating");
  assert.equal(flashcardVoicePhase({ showResult: true, assessmentMode: "ai", isCorrect: true }), "correct");
  assert.equal(flashcardVoicePhase({ showResult: true, assessmentMode: "ai" }), "incorrect");
});

test("card front: prompt only, no rating info, answer tools", () => {
  const state = buildFlashcardVoiceState(base);
  assert.equal(state.phase, "front");
  assert.equal(state.snapshot.result, "unanswered");
  assert.equal(state.snapshot.prompt, "the cat");
  assert.equal(state.snapshot.ratingButtons, undefined);
  assert.ok(state.allowedTools.includes("submit_answer"));
  assert.ok(state.allowedTools.includes("reveal_answer"));
  assert.ok(!state.allowedTools.includes("grade_flashcard"));
  assert.ok(!state.allowedTools.includes("bookmark_current_item"));
  assert.match(state.hostingStyle, /Translate to Spanish/);
});

test("grading on screen reports checking (a hand submit the store can detect)", () => {
  const state = buildFlashcardVoiceState({ ...base, isGrading: true });
  assert.equal(state.snapshot.checking, true);
  assert.equal(state.snapshot.result, "unanswered");
  assert.deepEqual(state.allowedTools, ["pause_or_end_voice_mode"]);
});

test("correct: XP, today's target and the highlighted button's interval are voiced", () => {
  const state = buildFlashcardVoiceState({
    ...base,
    showResult: true,
    assessmentMode: "ai",
    isCorrect: true,
    xpEarned: 6,
    aiSuggestedRating: "good",
    dailyDone: 3,
    dailyTarget: 5,
  });
  assert.equal(state.snapshot.result, "correct");
  assert.equal(state.snapshot.xpEarned, 6);
  assert.deepEqual(state.snapshot.todayTarget, { done: 3, target: 5 });
  assert.equal(state.snapshot.suggestedRating, "good");
  assert.equal(state.snapshot.suggestedComesBackIn, "1d");
  assert.equal(state.snapshot.ratingButtons.length, 4);
  assert.match(state.hostingStyle, /\+6 XP/);
  assert.match(state.hostingStyle, /3\/5/);
  assert.match(state.hostingStyle, /Never read out the four rating buttons/);
  assert.ok(state.allowedTools.includes("grade_flashcard"));
  assert.ok(!state.allowedTools.includes("submit_answer"));
});

test("incorrect: offers the screen's moves (try again, explain, move on)", () => {
  const state = buildFlashcardVoiceState({
    ...base,
    showResult: true,
    assessmentMode: "ai",
    isCorrect: false,
    revealedAnswer: "el gato",
    learnerAnswer: "la perra",
  });
  assert.equal(state.snapshot.result, "incorrect");
  assert.equal(state.snapshot.answer, "el gato");
  assert.equal(state.snapshot.suggestedRating, "again");
  assert.equal(state.snapshot.suggestedComesBackIn, "<1m");
  assert.equal(state.snapshot.xpEarned, undefined);
  for (const tool of ["submit_answer", "request_explanation", "grade_flashcard", "skip_item"]) {
    assert.ok(state.allowedTools.includes(tool), tool);
  }
  assert.match(state.hostingStyle, /Try again/);
});

test("self rating after a reveal is not a graded result", () => {
  const state = buildFlashcardVoiceState({
    ...base,
    showResult: true,
    assessmentMode: "self",
    revealedAnswer: "el gato",
    aiSuggestedRating: "again",
  });
  assert.equal(state.snapshot.result, "self_rating");
  assert.ok(!state.allowedTools.includes("submit_answer"));
  assert.match(state.hostingStyle, /el gato/);
});

test("only a hand Try again changes the item key", () => {
  const first = buildFlashcardVoiceState({ ...base, attempt: 0 });
  const graded = buildFlashcardVoiceState({ ...base, attempt: 0, showResult: true, assessmentMode: "ai" });
  const retried = buildFlashcardVoiceState({ ...base, attempt: 1 });
  assert.equal(first.itemKey, graded.itemKey);
  assert.notEqual(first.itemKey, retried.itemKey);
});

test("rating relay says what the pressed button showed", () => {
  assert.equal(
    flashcardRatingRelay({ rating: "good", delayLabel: "1d" }),
    'Rated "good" — this card comes back in 1d.',
  );
  assert.equal(
    flashcardRatingRelay({ rating: "again", delayLabel: "<1m", answer: "el gato" }),
    'The answer was "el gato". Rated "again" — this card comes back in <1m.',
  );
});

test("deck: loading and between Today's Focus cards it is never hosted", () => {
  assert.equal(buildFlashcardDeckVoiceState({ isViewReady: false }).ready, false);
  const between = buildFlashcardDeckVoiceState({ isViewReady: true, waitingForFocusCard: true });
  assert.equal(between.ready, false);
  assert.equal(between.hostingStyle, "");
});

test("deck: relays the stats the screen shows", () => {
  const deck = buildFlashcardDeckVoiceState({
    isViewReady: true,
    level: "A2",
    dueCount: 4,
    newCount: 10,
    masteredCount: 7,
    reviewedToday: 2,
    dailyTarget: 5,
    dailyPercent: 40,
  });
  assert.equal(deck.ready, true);
  assert.equal(deck.snapshot.reviewsDue, 4);
  assert.equal(deck.snapshot.mastered, 7);
  assert.equal(deck.snapshot.dailyTargetPercent, 40);
  assert.match(deck.hostingStyle, /4 reviews due, 10 new cards, 7 mastered, today's target at 40%/);
});

test("deck: a closed Today's Focus card offers to keep going", () => {
  const paused = buildFlashcardDeckVoiceState({ isViewReady: true, focusPaused: true, level: "A1" });
  assert.equal(paused.ready, true);
  assert.equal(paused.snapshot.todaysFocusPaused, true);
  assert.match(paused.hostingStyle, /keep going/);
});
