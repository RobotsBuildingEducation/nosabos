import test from "node:test";
import assert from "node:assert/strict";

import {
  buildSpeakingStoryVoiceConfig,
  speakingFeedbackRelay,
  speakingStoryStage,
} from "./storySpeakingVoice.js";

test("speakingStoryStage follows what the screen shows", () => {
  assert.equal(speakingStoryStage({ isLoading: true }), "loading");
  assert.equal(speakingStoryStage({ generationError: true, hasStory: false }), "error");
  // An error after some lines streamed in still shows those lines.
  assert.equal(
    speakingStoryStage({ generationError: true, hasStory: true, hasLine: true }),
    "line",
  );
  // The learner moved past the lines written so far: the next is still coming.
  assert.equal(speakingStoryStage({ hasStory: true, hasLine: false }), "loading");
  assert.equal(speakingStoryStage({ hasStory: true, hasLine: true }), "line");
});

test("speakingFeedbackRelay says what the feedback card shows", () => {
  assert.equal(
    speakingFeedbackRelay({ ok: true, label: "Well done", score: 92, xp: 1 }, { progressPercent: 40 }),
    "Well done! Score: 92%. +1 XP. Story progress: 40%.",
  );
  // A line that already earned its XP shows no XP.
  assert.equal(
    speakingFeedbackRelay({ ok: true, label: "Well done", score: 88, xp: 0 }),
    "Well done! Score: 88%.",
  );
  assert.equal(
    speakingFeedbackRelay({ ok: false, label: "Almost", tips: "Stress the second syllable." }),
    "Almost! Stress the second syllable.",
  );
  assert.equal(speakingFeedbackRelay(null), "");
});

test("a story still being written is registered but never hosted", () => {
  const loading = buildSpeakingStoryVoiceConfig({ stage: "loading", canSkip: true });
  assert.equal(loading.ready, false);
  assert.equal(loading.id, "lesson-stories");
  assert.deepEqual(loading.allowedTools, ["skip_item", "pause_or_end_voice_mode"]);
});

test("a failed story relays the screen and offers its buttons instead of acting alone", () => {
  const error = buildSpeakingStoryVoiceConfig({
    stage: "error",
    errorMessage: "We couldn't create a story.",
    retryLabel: "Try again",
    skipLabel: "Skip",
    canSkip: true,
  });
  assert.equal(error.snapshot.screenStatus, "generation_failed");
  assert.deepEqual(error.snapshot.buttons, ["Try again", "Skip"]);
  assert.ok(error.allowedTools.includes("next_item"));
  assert.match(error.hostingStyle, /offer to try again/);
});

const baseLine = {
  stage: "line",
  title: "Practice: repeat each line",
  lineIndex: 0,
  totalLines: 6,
  isCharacterStory: true,
  character: "Lucía",
  line: "¿Vamos al mercado?",
  canSkip: true,
  recordLabel: "Record",
  skipLabel: "Skip",
  nextLabel: "Next Sentence",
};

test("an open line: the character voices it, the learner repeats, nothing off-screen leaks", () => {
  const open = buildSpeakingStoryVoiceConfig(baseLine);
  assert.equal(open.snapshot.result, "unanswered");
  assert.equal(open.snapshot.character, "Lucía");
  assert.equal(open.snapshot.translation, undefined, "the translation is behind the Translate button");
  assert.deepEqual(open.snapshot.buttons, ["Record", "Skip"]);
  assert.ok(open.allowedTools.includes("submit_answer"));
  assert.ok(open.allowedTools.includes("reveal_answer"));
  assert.ok(!open.allowedTools.includes("next_item"), "Next only appears once the line passes");
  assert.match(open.hostingStyle, /play_reference_audio so Lucía says line 1/);
  assert.match(open.hostingStyle, /skips this whole story activity/);

  const translated = buildSpeakingStoryVoiceConfig({
    ...baseLine,
    translationOnScreen: "Shall we go to the market?",
  });
  assert.equal(translated.snapshot.translationOnScreen, "Shall we go to the market?");
});

test("a failed attempt is a visible verdict the voice relays (tips), then a retry", () => {
  const failed = buildSpeakingStoryVoiceConfig({
    ...baseLine,
    feedback: { ok: false, label: "Almost", tips: "Say 'mercado' more clearly." },
    progressPercent: 0,
  });
  assert.equal(failed.snapshot.result, "incorrect");
  assert.equal(failed.snapshot.feedback.tips, "Say 'mercado' more clearly.");
  assert.ok(failed.allowedTools.includes("submit_answer"));
  assert.ok(!failed.allowedTools.includes("next_item"));
});

test("a passed line shows the card and Next; the last line says Finish ends the story", () => {
  const passed = buildSpeakingStoryVoiceConfig({
    ...baseLine,
    feedback: { ok: true, label: "Well done", score: 91, xp: 1 },
    progressPercent: 17,
    sessionXp: 1,
  });
  assert.equal(passed.snapshot.result, "correct");
  assert.deepEqual(passed.snapshot.feedback, { label: "Well done", score: 91, xp: 1 });
  assert.equal(passed.snapshot.storyProgressPercent, 17);
  assert.equal(passed.snapshot.sessionXp, 1);
  assert.deepEqual(passed.snapshot.buttons, ["Next Sentence"]);
  assert.ok(!passed.allowedTools.includes("submit_answer"));
  assert.ok(passed.allowedTools.includes("next_item"));

  const last = buildSpeakingStoryVoiceConfig({
    ...baseLine,
    lineIndex: 5,
    isLastLine: true,
    nextLabel: "Finish",
    feedback: { ok: true, label: "Well done", score: 95, xp: 1 },
  });
  assert.match(last.hostingStyle, /ends the story/);
  assert.deepEqual(last.snapshot.buttons, ["Finish"]);
});

test("while the app checks or the screen's own mic records, the voice stays quiet", () => {
  const checking = buildSpeakingStoryVoiceConfig({ ...baseLine, checking: true });
  assert.equal(checking.snapshot.checking, true);
  assert.ok(!checking.allowedTools.includes("submit_answer"));
  assert.match(checking.hostingStyle, /checking/);

  const recording = buildSpeakingStoryVoiceConfig({ ...baseLine, screenMicListening: true });
  assert.equal(recording.snapshot.screenMicListening, true);
  assert.match(recording.hostingStyle, /stay completely quiet/);
});

test("while lines still stream in, the voice doesn't announce a total", () => {
  const streaming = buildSpeakingStoryVoiceConfig({ ...baseLine, moreLinesComing: true, totalLines: 2 });
  assert.equal(streaming.snapshot.moreLinesComing, true);
  assert.equal(streaming.snapshot.linesSoFar, 2);
  assert.equal(streaming.snapshot.totalLines, undefined);
  assert.equal(streaming.snapshot.isLastLine, undefined);
});
