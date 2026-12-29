import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { setImmediate } from "node:timers";
import { parse } from "@babel/parser";
import { getSpeechPracticeErrorFeedback } from "../utils/speechPracticeFeedback.js";
import { speechError } from "../utils/spokenAnswer.js";

// Exercise the actual hook with a controlled microphone, Gemini and React.
const source = fs.readFileSync(new URL("./useSpeechPractice.js", import.meta.url), "utf8");
const ast = parse(source, { sourceType: "module" });
const hookNode = ast.program.body.map((item) => item.declaration || item)
  .find((item) => item.type === "FunctionDeclaration" && item.id.name === "useSpeechPractice");
const constants = ast.program.body.filter((item) => item.type === "VariableDeclaration")
  .map((item) => source.slice(item.start, item.end)).join("\n");
const code = `${constants}\n${source.slice(hookNode.start, hookNode.end)}\nreturn useSpeechPractice;`;
const settle = () => new Promise((resolve) => setImmediate(resolve));

function recorder(options = {}) {
  const results = [], asked = [], pauses = [], phases = [], timers = new Map(), effects = [];
  let onPcm, openMic, failMic, answerGemini, failGemini, nextTimer = 0;
  // What the end-of-answer detector says next; it has its own tests.
  const room = { now: "listening", heard: true, last: false, startedOver: 0 };
  const mic = { stream: { id: "mic" }, closed: false, close() { this.closed = true; } };
  const documentStub = {
    hidden: false, listeners: {},
    addEventListener(type, fn) { this.listeners[type] = fn; },
    removeEventListener() {},
  };
  let states = 0;
  const deps = {
    useRef: (current) => ({ current }), useCallback: (fn) => fn,
    useEffect: (fn) => effects.push(fn),
    useState: (initial) => {
      const isPhase = states++ === 0;
      return [initial, (value) => { if (isPhase) phases.push(value); }];
    },
    document: documentStub,
    getLanguagePromptName: (code) => ({ es: "Spanish", en: "English" })[code],
    speechAnswerModel: "gemini",
    evaluateAttemptStrict: ({ recognizedText, targetSentence }) => ({ pass: recognizedText === targetSentence }),
    canRecordSpeech: () => true, speechError,
    createAnswerListener: ({ pauseMs }) => {
      pauses.push(pauseMs);
      return {
        hear: () => room.now, isLast: () => room.last, heardAnything: () => room.heard,
        recording: () => ["sound"], startOver: () => { room.startedOver += 1; room.now = "listening"; },
      };
    },
    openAnswerMic: (listen) => {
      onPcm = listen;
      mic.ready = new Promise((resolve, reject) => { openMic = resolve; failMic = reject; });
      return mic;
    },
    transcribeAnswer: (request) => {
      asked.push(request);
      return new Promise((resolve, reject) => { answerGemini = resolve; failGemini = reject; });
    },
    setTimeout: (fn, delay) => { const id = ++nextTimer; timers.set(id, { fn, delay }); return id; },
    clearTimeout: (id) => timers.delete(id), console: { warn() {} },
  };
  const api = new Function(...Object.keys(deps), code)(...Object.values(deps))({
    targetText: "sí", targetLang: "es", supportLang: "en", transcriptionHint: "sí",
    onResult: (result) => results.push(result), ...options,
  });
  effects.forEach((fn) => fn());
  return {
    api, results, asked, pauses, phases, timers, mic, room, documentStub,
    async start() { const started = api.startRecording(); openMic(true); await started; },
    openMic: (value) => openMic(value), failMic: (error) => failMic(error),
    hear(now, more = {}) { Object.assign(room, { now }, more); onPcm(new ArrayBuffer(2)); },
    async gemini(text) { answerGemini(text); await settle(); },
    async geminiFails() { failGemini(new Error("offline")); await settle(); },
  };
}

test("the answer ends by itself, goes to Gemini once and is graded", async () => {
  const r = recorder();
  await r.start();
  assert.deepEqual(r.phases, ["connecting", "recording"]);
  r.hear("listening");
  assert.equal(r.asked.length, 0);
  r.hear("over");
  r.hear("over"); // The room goes on while Gemini is writing.
  assert.equal(r.asked.length, 1);
  assert.equal(r.phases.at(-1), "evaluating");
  assert.equal(r.asked[0].language, "Spanish");
  assert.equal(r.asked[0].supportLanguage, "English");
  assert.equal(r.asked[0].hint, "sí");
  await r.gemini("sí");
  assert.equal(r.results.length, 1);
  assert.equal(r.results[0].recognizedText, "sí");
  assert.equal(r.results[0].evaluation.pass, true);
  assert.equal(r.results[0].method, "gemini-audio");
  assert.equal(r.mic.closed, true);
  assert.equal(r.timers.size, 0);
  assert.equal(r.phases.at(-1), "idle");
});

test("tapping Stop sends the answer at once, without waiting for silence", async () => {
  const r = recorder();
  await r.start();
  r.hear("listening");
  r.api.stopRecording();
  assert.equal(r.asked.length, 1);
  await r.gemini("sí");
  assert.equal(r.results.length, 1);
});

test("Stop while the microphone is opening cancels silently", async () => {
  const r = recorder();
  const started = r.api.startRecording();
  r.api.stopRecording();
  assert.equal(r.mic.closed, true);
  r.openMic(true);
  await started;
  assert.equal(r.phases.at(-1), "idle");
  assert.equal(r.timers.size, 0);
  assert.deepEqual(r.results, []);
});

test("nothing said gives a no-speech warning, never a grade, and never reaches Gemini", async () => {
  const r = recorder();
  await r.start();
  r.hear("nothing", { heard: false });
  await settle();
  assert.equal(r.asked.length, 0);
  assert.equal(r.results[0].error.code, "no-speech");
  assert.equal(r.results[0].evaluation, null);
  assert.equal(getSpeechPracticeErrorFeedback(r.results[0].error, (key) => key).status, "warning");
});

test("if it was only the TV, it keeps listening for the learner", async () => {
  const r = recorder();
  await r.start();
  r.hear("over");
  await r.gemini("");
  assert.deepEqual(r.results, []);
  assert.equal(r.room.startedOver, 1);
  assert.equal(r.phases.at(-1), "recording");
  r.hear("over");
  assert.equal(r.asked.length, 2);
  await r.gemini("sí");
  assert.equal(r.results[0].recognizedText, "sí");
});

test("only the TV until time is up ends with the no-speech warning", async () => {
  const r = recorder();
  await r.start();
  r.hear("over", { last: true });
  await r.gemini("");
  assert.equal(r.results.length, 1);
  assert.equal(r.results[0].error.code, "no-speech");
});

test("a microphone that goes dead mid-answer doesn't listen forever", async () => {
  const r = recorder();
  await r.start();
  const [giveUp] = [...r.timers.values()];
  assert.equal(giveUp.delay, 25000);
  giveUp.fn();
  assert.equal(r.asked.length, 1);
  await r.gemini("");
  assert.equal(r.results[0].error.code, "no-speech");
});

test("Gemini failing is reported as a transcription problem, not a wrong answer", async () => {
  const r = recorder();
  await r.start();
  r.hear("over");
  await r.geminiFails();
  assert.equal(r.results[0].error.code, "transcription-failed");
  assert.equal(r.results[0].evaluation, null);
  assert.equal(
    getSpeechPracticeErrorFeedback(r.results[0].error, (key) => key).title,
    "speech_transcription_error_title",
  );
});

test("a blocked microphone is thrown to the screen, which shows the help window", async () => {
  const r = recorder();
  const started = r.api.startRecording();
  r.failMic(speechError("mic-denied"));
  await assert.rejects(started, { code: "mic-denied" });
  assert.equal(r.phases.at(-1), "idle");
  await assert.rejects(recorder({ targetText: "" }).api.startRecording(), { code: "no-target" });
});

test("leaving the app or canceling closes the microphone and drops the answer", async () => {
  const r = recorder();
  await r.start();
  r.hear("over");
  r.documentStub.hidden = true;
  r.documentStub.listeners.visibilitychange();
  assert.equal(r.mic.closed, true);
  await r.gemini("sí");
  assert.deepEqual(r.results, []);
});

test("the learner's own pause is used, within what still feels quick", () => {
  for (const [pauseMs, used] of [[undefined, 1200], [800, 1200], [1600, 1600], [4000, 2000]]) {
    const r = recorder({ pauseMs });
    void r.api.startRecording();
    assert.deepEqual(r.pauses, [used]);
  }
});

test("closing, skipping or walking off throws the recording away instead of sending it", () => {
  const source = (file) => fs.readFileSync(new URL(`../components/${file}`, import.meta.url), "utf8");
  const between = (text, from, to) => {
    const start = text.indexOf(from);
    assert.ok(start >= 0, from);
    return text.slice(start, text.indexOf(to, start));
  };
  const leaving = [
    ["FlashcardPractice.jsx", "const handleClose = () => {", "onClose();"],
    ["AlphabetBootcamp.jsx", "const handleFlipBack = () => {", "};"],
    ["Vocabulary.jsx", "function handleSkip() {", "setNextAction(null);"],
    ["Vocabulary.jsx", "async function generateSpeak() {", "startExercise("],
    ["GrammarBook.jsx", "function handleSkip() {", "setNextAction(null);"],
    ["GrammarBook.jsx", "async function generateSpeak() {", "startExercise("],
    ["RPGGame/index.jsx", "const isTalking = Boolean(dialogue);", "}, [isTalking"],
  ];
  for (const [file, from, to] of leaving) {
    const code = between(source(file), from, to);
    assert.match(code, /cancel(Speak)?Recording\(\)/, `${file}: ${from}`);
    assert.doesNotMatch(code, /stop(Speak)?Recording\(\)/, `${file}: ${from}`);
  }
});
