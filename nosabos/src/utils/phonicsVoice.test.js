import test from "node:test";
import assert from "node:assert/strict";
import {
  browsePhonicsLevelByVoice,
  buildPhonicsCardVoiceConfig,
  buildPhonicsDeckVoiceConfig,
  phonicsCardStage,
  phonicsDeckStage,
  phonicsResultRelay,
  registerPhonicsLevelBrowser,
  resolvePhonicsLevelBrowse,
} from "./phonicsVoice.js";

const LEVELS = ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"];

const CARD = {
  cardId: "v1:es:Pre-A1:a",
  sound: "a",
  typeLabel: "Sound",
  soundNote: "Listen and repeat each vowel.",
  tip: "Keep vowels short and clear.",
  practiceWord: "casa",
  meaning: "house",
  highlighted: "a",
  level: "Pre-A1",
  progress: { collected: 2, total: 20 },
};

test("card stage follows the card: front, then the practice side's attempt", () => {
  assert.equal(phonicsCardStage({ isFlipped: false, showResult: true }), "front");
  assert.equal(phonicsCardStage({ isFlipped: true, loadingWord: true }), "loading_word");
  assert.equal(phonicsCardStage({ isFlipped: true, checking: true, showResult: true }), "checking");
  assert.equal(phonicsCardStage({ isFlipped: true, screenMicListening: true }), "listening");
  assert.equal(phonicsCardStage({ isFlipped: true, showResult: true, isCorrect: true }), "correct");
  assert.equal(phonicsCardStage({ isFlipped: true, showResult: true, isCorrect: false }), "incorrect");
  assert.equal(phonicsCardStage({ isFlipped: true }), "unanswered");
});

test("flipping the card is a new item; grading on the same face is not", () => {
  const front = buildPhonicsCardVoiceConfig({ ...CARD, stage: "front" });
  const practice = buildPhonicsCardVoiceConfig({ ...CARD, stage: "unanswered" });
  const checking = buildPhonicsCardVoiceConfig({ ...CARD, stage: "checking" });
  const correct = buildPhonicsCardVoiceConfig({ ...CARD, stage: "correct", xpEarned: 2 });
  assert.notEqual(front.itemKey, practice.itemKey);
  assert.equal(practice.itemKey, checking.itemKey);
  assert.equal(practice.itemKey, correct.itemKey);
});

test("fresh front: relays the sound and presses Practice itself; never shows the word", () => {
  const front = buildPhonicsCardVoiceConfig({ ...CARD, stage: "front", showIntro: true });
  assert.deepEqual(front.allowedTools, ["next_item", "play_reference_audio", "pause_or_end_voice_mode"]);
  assert.match(front.hostingStyle, /same turn call next_item/);
  assert.match(front.hostingStyle, /soundNote/);
  assert.equal(front.snapshot.face, "front");
  assert.equal(front.snapshot.practiceWord, undefined);
  assert.equal(front.snapshot.result, undefined);
  assert.equal(front.snapshot.cardsCollected, 2);
  assert.equal(front.snapshot.cardsInLevel, 20);

  assert.equal(front.snapshot.tip, CARD.tip);

  const later = buildPhonicsCardVoiceConfig({ ...CARD, stage: "front", showIntro: false });
  assert.doesNotMatch(later.hostingStyle, /soundNote/);
  assert.equal(later.snapshot.soundNote, undefined);
  assert.equal(later.snapshot.tip, undefined);
});

test("front reached with Back waits for the learner instead of flipping again", () => {
  const revisit = buildPhonicsCardVoiceConfig({ ...CARD, stage: "front", revisit: true });
  assert.doesNotMatch(revisit.hostingStyle, /same turn/);
  assert.match(revisit.hostingStyle, /next_item presses 'Practice'/);

  const passed = buildPhonicsCardVoiceConfig({ ...CARD, stage: "front", revisit: true, passedBefore: true });
  assert.match(passed.hostingStyle, /next_item presses 'Next'/);
  assert.deepEqual(passed.snapshot.buttons, ["Next", "Practice", "speaker"]);
});

test("practice side: the app says the word, the voice submits what was said", () => {
  const practice = buildPhonicsCardVoiceConfig({ ...CARD, stage: "unanswered" });
  assert.equal(practice.snapshot.practiceWord, "casa");
  assert.equal(practice.snapshot.meaning, "house");
  assert.equal(practice.snapshot.result, "unanswered");
  assert.ok(practice.allowedTools.includes("submit_answer"));
  assert.ok(!practice.allowedTools.includes("next_item"));
  assert.ok(!practice.allowedTools.includes("skip_item"));
  assert.match(practice.hostingStyle, /don't pronounce the word yourself/);
  assert.match(practice.hostingStyle, /play_reference_audio/);
});

test("verdicts: correct offers Next; a miss retries with no invented tips and no skip", () => {
  const correct = buildPhonicsCardVoiceConfig({ ...CARD, stage: "correct", xpEarned: 2 });
  assert.equal(correct.snapshot.result, "correct");
  assert.equal(correct.snapshot.xpEarned, 2);
  assert.ok(correct.allowedTools.includes("next_item"));
  assert.ok(!correct.allowedTools.includes("submit_answer"));

  const missed = buildPhonicsCardVoiceConfig({ ...CARD, stage: "incorrect" });
  assert.equal(missed.snapshot.result, "incorrect");
  assert.ok(missed.allowedTools.includes("submit_answer"));
  assert.ok(!missed.allowedTools.includes("next_item"));
  assert.ok(!missed.allowedTools.includes("skip_item"));
  assert.match(missed.hostingStyle, /never invent pronunciation advice/);
});

test("while the app grades or the screen mic records, the voice has nothing to press", () => {
  const checking = buildPhonicsCardVoiceConfig({ ...CARD, stage: "checking" });
  assert.equal(checking.snapshot.checking, true);
  assert.deepEqual(checking.allowedTools, ["pause_or_end_voice_mode"]);
  const listening = buildPhonicsCardVoiceConfig({ ...CARD, stage: "listening" });
  assert.equal(listening.snapshot.screenMicListening, true);
  assert.deepEqual(listening.allowedTools, ["pause_or_end_voice_mode"]);
});

test("a card that may still change, or a word still loading, is never hosted", () => {
  assert.equal(buildPhonicsCardVoiceConfig({ ...CARD, stage: "front", ready: false }).ready, false);
  assert.equal(buildPhonicsCardVoiceConfig({ ...CARD, stage: "loading_word" }).ready, false);
});

test("result relay mirrors the dock's feedback line", () => {
  assert.equal(phonicsResultRelay({ correct: true, xp: 2 }), "Correct! +2 XP.");
  assert.equal(phonicsResultRelay({ correct: true, xp: 0 }), "Correct!");
  assert.equal(phonicsResultRelay({ correct: false, labels: { tryAgain: "Otra vez" } }), "Otra vez");
});

test("deck stage: loading and new-round generation wait; empty deck is the done screen", () => {
  assert.equal(phonicsDeckStage({ isInitialized: false }), "loading");
  assert.equal(phonicsDeckStage({ isInitialized: true, provisional: true, hasLetters: true, deckCount: 3 }), "loading");
  assert.equal(phonicsDeckStage({ isInitialized: true, hasLetters: true, deckCount: 0, generating: true }), "generating");
  assert.equal(phonicsDeckStage({ isInitialized: true, hasLetters: false }), "error");
  assert.equal(phonicsDeckStage({ isInitialized: true, hasLetters: true, deckCount: 4 }), "deck");
  assert.equal(phonicsDeckStage({ isInitialized: true, hasLetters: true, deckCount: 0 }), "complete");

  for (const stage of ["loading", "generating", "deck"]) {
    assert.equal(buildPhonicsDeckVoiceConfig({ stage }).ready, false);
  }
});

test("done screen: next_item = New round, skip_item = Next level, focused sets have neither", () => {
  const done = buildPhonicsDeckVoiceConfig({
    stage: "complete",
    level: "A1",
    canNewRound: true,
    canNextLevel: true,
    progress: { collected: 20, total: 20 },
  });
  assert.deepEqual(done.snapshot.buttons, ["New round", "Next level"]);
  assert.deepEqual(done.allowedTools, ["next_item", "skip_item", "pause_or_end_voice_mode"]);
  assert.match(done.hostingStyle, /next_item presses 'New round'/);
  assert.match(done.hostingStyle, /skip_item presses 'Next level'/);

  const failed = buildPhonicsDeckVoiceConfig({ stage: "complete", canNewRound: true, deckError: true });
  assert.notEqual(failed.itemKey, buildPhonicsDeckVoiceConfig({ stage: "complete", canNewRound: true }).itemKey);
  assert.match(failed.hostingStyle, /failed/);

  const focused = buildPhonicsDeckVoiceConfig({ stage: "complete", focused: true });
  assert.deepEqual(focused.allowedTools, ["pause_or_end_voice_mode"]);
  assert.match(focused.hostingStyle, /next_task/);
});

test("level browse: spoken levels, locks, and focused sets", () => {
  const base = { levels: LEVELS, activeLevel: "A1", unlockedLevel: "A2" };
  assert.deepEqual(resolvePhonicsLevelBrowse({ ...base, level: "a 2" }), {
    ok: true,
    level: "A2",
    place: "phonics",
  });
  const locked = resolvePhonicsLevelBrowse({ ...base, level: "B1" });
  assert.equal(locked.ok, false);
  assert.equal(locked.locked, true);
  assert.match(locked.error, /unlocked up to A2/);
  assert.equal(resolvePhonicsLevelBrowse({ ...base, level: "B1", masterUnlocked: true }).ok, true);
  assert.equal(resolvePhonicsLevelBrowse({ ...base, level: "A1" }).unchanged, true);
  assert.equal(resolvePhonicsLevelBrowse({ ...base, level: "A2", focused: true }).ok, false);
  assert.equal(resolvePhonicsLevelBrowse({ ...base, level: "Z9" }).ok, false);
});

test("browse_level reaches Phonics only when it's open or named", () => {
  assert.equal(browsePhonicsLevelByVoice({ level: "A2" }), null);
  assert.match(browsePhonicsLevelByVoice({ level: "A2", mode: "phonics" }).error, /isn't open/);

  const calls = [];
  const unregister = registerPhonicsLevelBrowser((level) => {
    calls.push(level);
    return { ok: true, level };
  });
  assert.deepEqual(browsePhonicsLevelByVoice({ level: "A2" }), { ok: true, level: "A2" });
  assert.equal(browsePhonicsLevelByVoice({ level: "A2", mode: "lessons" }), null);
  assert.equal(browsePhonicsLevelByVoice({ level: "A2", mode: "flashcards" }), null);
  assert.deepEqual(calls, ["A2"]);
  unregister();
  assert.equal(browsePhonicsLevelByVoice({ level: "A2" }), null);
});
