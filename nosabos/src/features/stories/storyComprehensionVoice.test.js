import test from "node:test";
import assert from "node:assert/strict";

import {
  buildStoryComprehensionVoiceConfig,
  evaluateStorySpeechTurn,
  resolveStoryComprehensionAnswer,
  resolveStoryOrderWordsIndices,
} from "./storyComprehensionVoice.js";
import { isStoryAnswerCorrect } from "./storySession.js";

test("resolveStoryComprehensionAnswer handles choice, reply, and shuffled true_false", () => {
  const choiceQ = {
    type: "choice",
    prompt: "Where are they going?",
    options: ["To the beach", "To the market", "To the station"],
    answer: [1],
  };
  const byLetter = resolveStoryComprehensionAnswer(choiceQ, { answer: "B" });
  assert.deepEqual(byLetter, { ok: true, readyToSubmit: true, selected: [1] });
  assert.equal(isStoryAnswerCorrect(choiceQ, byLetter.selected), true);

  const replyQ = {
    type: "reply",
    prompt: "How do you reply?",
    options: ["Sí, claro, vamos ahora.", "No me gusta el café.", "Buenas noches."],
    answer: [0],
  };
  const byPhrase = resolveStoryComprehensionAnswer(replyQ, {
    answer: "si claro vamos ahora",
  });
  assert.deepEqual(byPhrase, { ok: true, readyToSubmit: true, selected: [0] });
  assert.equal(isStoryAnswerCorrect(replyQ, byPhrase.selected), true);

  // Shuffled true/false: False is index 0, True is index 1.
  const tfQ = {
    type: "true_false",
    prompt: "They missed the train.",
    options: ["Falso", "Verdadero"],
    answer: [0],
  };
  const byEnglishFalse = resolveStoryComprehensionAnswer(tfQ, { answer: "false" });
  assert.deepEqual(byEnglishFalse, { ok: true, readyToSubmit: true, selected: [0] });
  assert.equal(isStoryAnswerCorrect(tfQ, byEnglishFalse.selected), true);

  const byEnglishTrue = resolveStoryComprehensionAnswer(tfQ, { answer: "yes" });
  assert.deepEqual(byEnglishTrue, { ok: true, readyToSubmit: true, selected: [1] });
  assert.equal(isStoryAnswerCorrect(tfQ, byEnglishTrue.selected), false);
});

test("resolveStoryComprehensionAnswer handles select_words in one turn or incrementally", () => {
  const q = {
    type: "select_words",
    prompt: "Pick the 2 words you heard.",
    options: ["café", "lluvia", "leche", "tren"],
    answer: [0, 2],
  };

  // Conversational sentence mentioning both words
  const both = resolveStoryComprehensionAnswer(q, {
    answer: "I heard café and leche in that clip",
  });
  assert.deepEqual(both, { ok: true, readyToSubmit: true, selected: [0, 2] });
  assert.equal(isStoryAnswerCorrect(q, both.selected), true);

  // Incremental: first word -> partial, second word -> readyToSubmit
  const step1 = resolveStoryComprehensionAnswer(q, { answer: "cafe" }, []);
  assert.equal(step1.ok, true);
  assert.equal(step1.partial, true);
  assert.equal(step1.readyToSubmit, false);
  assert.deepEqual(step1.selected, [0]);

  const step2 = resolveStoryComprehensionAnswer(q, { answer: "leche" }, step1.selected);
  assert.equal(step2.ok, true);
  assert.equal(step2.readyToSubmit, true);
  assert.deepEqual(step2.selected, [0, 2]);
  assert.equal(isStoryAnswerCorrect(q, step2.selected), true);
});

test("resolveStoryOrderWordsIndices preserves exact spoken order for multi-word tiles, choiceIndices, and CJK", () => {
  const options = ["con leche", "Quiero", "un café"];
  const q = {
    type: "order_words",
    prompt: "Build what you heard.",
    options,
    answer: [1, 2, 0],
  };

  // Spoken phrase in correct order
  const right = resolveStoryComprehensionAnswer(q, {
    answer: "Quiero un café con leche",
  });
  assert.deepEqual(right, { ok: true, readyToSubmit: true, selected: [1, 2, 0] });
  assert.equal(isStoryAnswerCorrect(q, right.selected), true);

  // Spoken phrase in wrong order still resolves and grades false honestly
  const wrongOrder = resolveStoryComprehensionAnswer(q, {
    answer: "con leche Quiero un café",
  });
  assert.deepEqual(wrongOrder, { ok: true, readyToSubmit: true, selected: [0, 1, 2] });
  assert.equal(isStoryAnswerCorrect(q, wrongOrder.selected), false);

  // Explicit choiceIndices must NOT be sorted
  const explicit = resolveStoryOrderWordsIndices({ choiceIndices: [1, 2, 0] }, options);
  assert.deepEqual(explicit, [1, 2, 0]);

  // Unspaced Japanese tiles
  const jaOptions = ["ください", "コーヒーを", "ひとつ"];
  const jaOrdered = resolveStoryOrderWordsIndices(
    { answer: "コーヒーをひとつください" },
    jaOptions,
  );
  assert.deepEqual(jaOrdered, [1, 2, 0]);
});

test("a spoken word-order answer must account for the whole phrase", () => {
  const question = { type: "order_words", options: ["ir", "Quiero"], answer: [1, 0] };
  for (const answer of ["No quiero ir", "Quiero mirar", "Quiero no ir", "Quiero ir mañana", "Quieroir"]) {
    for (const payload of [{ answer }, { answer, choiceIndices: [1, 0] }]) {
      const resolved = resolveStoryComprehensionAnswer(question, payload);
      assert.equal(resolved.ok, false, answer);
      assert.equal(resolved.selected, undefined);
    }
  }
  const right = resolveStoryComprehensionAnswer(question, { answer: "¡Quiero ir!" });
  assert.equal(isStoryAnswerCorrect(question, right.selected), true);
  const reversed = resolveStoryComprehensionAnswer(question, { answer: "Ir quiero", choiceIndices: [1, 0] });
  assert.equal(isStoryAnswerCorrect(question, reversed.selected), false);
});

test("word-order matching consumes complete unspaced phrases and handles overlapping tiles", () => {
  const tiles = ["ください", "コーヒーを"];
  assert.deepEqual(resolveStoryOrderWordsIndices({ answer: "コーヒーを ください。" }, tiles), [1, 0]);
  assert.deepEqual(resolveStoryOrderWordsIndices({ answer: "コーヒーを二つください" }, tiles), []);
  assert.deepEqual(resolveStoryOrderWordsIndices({ answer: "コーヒーをくださいね" }, tiles), []);
  assert.deepEqual(resolveStoryOrderWordsIndices({ answer: "a b a b c" }, ["a", "a b", "b c"]), [1, 0, 2]);
});

test("evaluateStorySpeechTurn grades spoken learner story lines cleanly", () => {
  const turn = { speaker: "You", target: "Quiero un café por favor." };
  const pass = evaluateStorySpeechTurn(
    turn,
    { answer: "Quiero un café por favor" },
    { targetLang: "es", effectiveLang: "en", targetName: "Spanish" },
  );
  assert.equal(pass.ok, true);
  assert.equal(pass.correct, true);

  const miss = evaluateStorySpeechTurn(
    turn,
    { answer: "Buenos días" },
    {
      targetLang: "es",
      effectiveLang: "en",
      targetName: "Spanish",
      evaluateAttempt: () => ({ pass: false, score: 0.2, reasons: ["mismatch"] }),
      getReasonTips: () => ["Try emphasizing the greeting."],
    },
  );
  assert.equal(miss.ok, true);
  assert.equal(miss.correct, false);
  assert.equal(miss.explanation, "Try emphasizing the greeting.");
});

test("buildStoryComprehensionVoiceConfig models all stages and removes submit_answer once graded", () => {
  const episode = {
    title: "The Rainy Café",
    segments: [
      {
        turns: [
          { speaker: "Sheilfer", target: "¡Hola! ¿Qué deseas?" },
          { speaker: "You", target: "Quiero un café." },
        ],
        question: {
          type: "order_words",
          prompt: "Build what Sheilfer said.",
          options: ["deseas", "Hola", "Qué"],
          answer: [1, 2, 0],
          explanation: "Sheilfer greeted and asked what you want.",
          audioTurn: 0,
        },
      },
    ],
  };

  // While streaming (not ready yet): registered but not hostable, so the voice
  // never describes (or starts audio on) a half-written episode, and the
  // stall watchdog doesn't mistake the wait for a blank screen.
  const loading = buildStoryComprehensionVoiceConfig({
    mode: "radio",
    episode,
    episodeReady: false,
    segment: episode.segments[0],
    canSkip: true,
  });
  assert.equal(loading.ready, false);
  assert.equal(loading.snapshot.status, "creating_story");
  assert.deepEqual(loading.allowedTools, ["skip_item", "pause_or_end_voice_mode"]);

  // Generation error: the voice relays the screen and offers its buttons
  // (it doesn't press Try again on its own).
  const failed = buildStoryComprehensionVoiceConfig({
    mode: "radio",
    episode: null,
    generationError: true,
    canSkip: true,
    labels: { retry: "Try again", skip: "Skip" },
  });
  assert.equal(failed.snapshot.screenStatus, "generation_failed");
  assert.deepEqual(failed.snapshot.buttons, ["Try again", "Skip"]);
  assert.ok(failed.allowedTools.includes("next_item"));
  assert.doesNotMatch(failed.hostingStyle, /immediately call next_item/);

  // Stage 1: listen
  const listen = buildStoryComprehensionVoiceConfig({
    mode: "radio",
    episode,
    episodeReady: true,
    part: 0,
    segment: episode.segments[0],
    displayTitle: "Call: The Rainy Café",
    hasPlayed: false,
    playback: "idle",
    canSkip: true,
  });
  assert.equal(listen.id, "lesson-stories");
  assert.equal(listen.snapshot.stage, "listen");
  assert.ok(listen.allowedTools.includes("play_reference_audio"));

  // Stage 2: awaiting learner speech turn (unanswered, failed, and passed)
  const speakOpen = buildStoryComprehensionVoiceConfig({
    mode: "conversation",
    episode,
    episodeReady: true,
    part: 0,
    segment: episode.segments[0],
    awaitingSpeech: true,
    currentTurn: episode.segments[0].turns[1],
    speechResult: null,
  });
  assert.equal(speakOpen.snapshot.stage, "speak_turn");
  assert.ok(speakOpen.allowedTools.includes("submit_answer"));
  assert.ok(!speakOpen.allowedTools.includes("next_item"));

  const speakFailed = buildStoryComprehensionVoiceConfig({
    mode: "conversation",
    episode,
    episodeReady: true,
    part: 0,
    segment: episode.segments[0],
    awaitingSpeech: true,
    currentTurn: episode.segments[0].turns[1],
    speechResult: { correct: false, explanation: "Try again" },
  });
  assert.equal(speakFailed.snapshot.result, "incorrect");
  assert.ok(speakFailed.allowedTools.includes("submit_answer"));
  assert.ok(!speakFailed.allowedTools.includes("next_item"));

  const speakPassed = buildStoryComprehensionVoiceConfig({
    mode: "conversation",
    episode,
    episodeReady: true,
    part: 0,
    segment: episode.segments[0],
    awaitingSpeech: true,
    currentTurn: episode.segments[0].turns[1],
    speechResult: { correct: true, explanation: "" },
  });
  assert.equal(speakPassed.snapshot.result, "correct");
  assert.ok(!speakPassed.allowedTools.includes("submit_answer"));
  assert.ok(speakPassed.allowedTools.includes("next_item"));

  // Stage 3: order_words question hides options behind wordBankForHintOnly and locks after grading
  const qOpen = buildStoryComprehensionVoiceConfig({
    mode: "radio",
    episode,
    episodeReady: true,
    part: 0,
    segment: episode.segments[0],
    question: episode.segments[0].question,
    questionVisible: true,
    result: null,
  });
  assert.equal(qOpen.snapshot.stage, "question");
  assert.equal(qOpen.snapshot.options, undefined);
  assert.equal(qOpen.snapshot.wordBankForHintOnly.length, 3);
  assert.ok(qOpen.allowedTools.includes("submit_answer"));
  assert.ok(!qOpen.allowedTools.includes("next_item"));

  const qGraded = buildStoryComprehensionVoiceConfig({
    mode: "radio",
    episode,
    episodeReady: true,
    part: 0,
    segment: episode.segments[0],
    question: episode.segments[0].question,
    questionVisible: true,
    result: true,
  });
  assert.equal(qGraded.snapshot.result, "correct");
  assert.ok(!qGraded.allowedTools.includes("submit_answer"));
  assert.ok(qGraded.allowedTools.includes("next_item"));
});

test("storyQuestionRelay says what the checkpoint's feedback card shows", async () => {
  const { storyQuestionRelay } = await import("./storyComprehensionVoice.js");
  const q = {
    type: "choice",
    options: ["To order coffee", "To complain"],
    answer: [0],
    explanation: "She asks for a latte.",
  };
  assert.equal(
    storyQuestionRelay(q, true, { correctLabel: "Correct", progressPercent: 50 }),
    "Correct. She asks for a latte. Story progress: 50%.",
  );
  assert.equal(
    storyQuestionRelay(q, false, { incorrectLabel: "Not quite" }),
    "Not quite. The answer: To order coffee. She asks for a latte.",
  );
  const order = { type: "order_words", options: ["café", "un", "quiero"], answer: [2, 1, 0], explanation: "" };
  assert.equal(
    storyQuestionRelay(order, false, { incorrectLabel: "Not quite" }),
    "Not quite. The answer: quiero un café.",
  );
});

test("a learner's line only exposes a translation once Translate shows it", () => {
  const episode = {
    title: "Café",
    segments: [{ turns: [{ speaker: "Ana", target: "Hola" }, { speaker: "You", target: "¿Qué tal?", support: "How are you?" }], question: { type: "choice", prompt: "?", options: ["a", "b"], answer: [0] } }],
  };
  const base = {
    mode: "conversation",
    episode,
    episodeReady: true,
    segment: episode.segments[0],
    awaitingSpeech: true,
    currentTurn: episode.segments[0].turns[1],
    speechTranslationText: "How are you?",
    labels: { record: "Record", retry: "Try again", next: "Next" },
  };
  const hidden = buildStoryComprehensionVoiceConfig(base);
  assert.equal(hidden.snapshot.translationOnScreen, undefined);
  assert.equal(hidden.snapshot.translation, undefined);
  assert.ok(hidden.allowedTools.includes("reveal_answer"));
  assert.deepEqual(hidden.snapshot.buttons, ["Record"]);

  const shown = buildStoryComprehensionVoiceConfig({ ...base, speechTranslationShown: true });
  assert.equal(shown.snapshot.translationOnScreen, "How are you?");

  const failed = buildStoryComprehensionVoiceConfig({
    ...base,
    speechResult: { correct: false, explanation: "Stress 'tal'." },
    progressPercent: 0,
  });
  assert.deepEqual(failed.snapshot.buttons, ["Try again"]);
  assert.equal(failed.snapshot.feedback, "Stress 'tal'.");

  const recording = buildStoryComprehensionVoiceConfig({ ...base, screenMicListening: true });
  assert.match(recording.hostingStyle, /stay completely quiet/);
});

test("a graded checkpoint shows the right answer, progress and Finish on the last part", () => {
  const episode = {
    title: "Café",
    segments: [{ turns: [{ speaker: "Ana", target: "Hola" }], question: { type: "choice", prompt: "Why?", options: ["a", "b"], answer: [1], explanation: "Because b." } }],
  };
  const graded = buildStoryComprehensionVoiceConfig({
    mode: "radio",
    episode,
    episodeReady: true,
    segment: episode.segments[0],
    question: episode.segments[0].question,
    questionVisible: true,
    selected: [0],
    result: false,
    progressPercent: 0,
    labels: { finish: "Finish" },
  });
  assert.equal(graded.snapshot.result, "incorrect");
  assert.equal(graded.snapshot.rightAnswer, "b");
  assert.equal(graded.snapshot.explanation, "Because b.");
  assert.equal(graded.snapshot.progressPercent, 0);
  assert.deepEqual(graded.snapshot.buttons, ["Finish"]);
  assert.match(graded.hostingStyle, /completes the story/);
});
