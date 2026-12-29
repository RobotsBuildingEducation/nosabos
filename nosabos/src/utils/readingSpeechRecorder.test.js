import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { setImmediate } from "node:timers";
import { parse } from "@babel/parser";
import { createReadingSpeechRecorder } from "./readingSpeechRecorder.js";
import { speechError } from "./spokenAnswer.js";

const settle = () => new Promise((resolve) => setImmediate(resolve));

function chunk(level) {
  const samples = new Int16Array(1600); // 100 ms
  for (let i = 0; i < samples.length; i += 1) {
    samples[i] = Math.round(Math.sin(i / 3) * level * Math.SQRT2 * 32767);
  }
  return samples.buffer;
}

function fixture() {
  const mics = [], sent = [], transcripts = [], states = [], errors = [], timers = new Map();
  let timerId = 0;
  const api = createReadingSpeechRecorder({
    transcribe: (chunks) => new Promise((resolve, reject) => sent.push({ chunks, resolve, reject })),
    openMic: (onPcm) => {
      const mic = { onPcm, closed: false, close() { this.closed = true; } };
      mic.ready = new Promise((resolve, reject) => Object.assign(mic, { open: resolve, fail: reject }));
      mics.push(mic);
      return mic;
    },
    onTranscript: (text) => transcripts.push(text),
    onState: (state) => states.push(state),
    onError: (error) => errors.push(error),
    setTimer: (fn, delay) => { const id = ++timerId; timers.set(id, { fn, delay }); return id; },
    clearTimer: (id) => timers.delete(id),
  });
  return {
    api, mics, sent, transcripts, states, errors, timers,
    async start() { const started = api.start(); mics.at(-1).open(true); await started; },
    hear(level, ms, mic = mics.at(-1)) { for (let t = 0; t < ms; t += 100) mic.onPcm(chunk(level)); },
    async answer(index, text) { sent[index].resolve(text); await settle(); },
  };
}

const VOICE = 0.1, QUIET = 0.0004;

test("each pause shows what was read so far while the microphone stays open", async () => {
  const r = fixture(); await r.start();
  r.hear(VOICE, 1500); r.hear(QUIET, 900);
  assert.equal(r.sent.length, 1);
  await r.answer(0, "Primera frase.");
  assert.deepEqual(r.transcripts, ["Primera frase."]);
  assert.equal(r.states.at(-1), "listening");
  assert.equal(r.mics[0].closed, false);
  r.hear(VOICE, 1500); r.hear(QUIET, 900);
  await r.answer(1, "Segunda frase.");
  assert.equal(r.transcripts.at(-1), "Primera frase. Segunda frase.");
});

test("parts stay in the order they were read, whichever comes back first", async () => {
  const r = fixture(); await r.start();
  r.hear(VOICE, 1500); r.hear(QUIET, 900);
  r.hear(VOICE, 1500); r.hear(QUIET, 900);
  assert.equal(r.sent.length, 2);
  await r.answer(1, "dos");
  await r.answer(0, "uno");
  assert.equal(r.transcripts.at(-1), "uno dos");
});

test("reading without a pause is still sent in parts, with no sound lost", async () => {
  const r = fixture(); await r.start();
  r.hear(VOICE, 40000);
  assert.ok(r.sent.length >= 2);
  r.api.stop();
  assert.equal(r.sent.reduce((total, { chunks }) => total + chunks.length, 0), 400);
});

test("Stop closes the microphone at once and waits for the last words", async () => {
  const r = fixture(); await r.start();
  r.hear(VOICE, 1000);
  r.api.stop();
  assert.equal(r.mics[0].closed, true);
  assert.equal(r.states.at(-1), "stopping");
  assert.equal(r.sent.length, 1);
  await r.answer(0, "Una frase");
  assert.equal(r.transcripts.at(-1), "Una frase");
  assert.equal(r.states.at(-1), "idle");
  assert.equal(r.timers.size, 0);
});

test("Stop with nothing said gives the no-speech message", async () => {
  const r = fixture(); await r.start();
  r.hear(QUIET, 1000);
  r.api.stop();
  assert.equal(r.sent.length, 0);
  assert.equal(r.errors[0].code, "no-speech");
  assert.equal(r.states.at(-1), "idle");
});

test("one failed part is tried again; failing twice is reported", async () => {
  const r = fixture(); await r.start();
  r.hear(VOICE, 1000); r.api.stop();
  r.sent[0].reject(new Error("offline")); await settle();
  assert.equal(r.sent.length, 2);
  await r.answer(1, "Hola");
  assert.equal(r.transcripts.at(-1), "Hola");
  assert.deepEqual(r.errors, []);

  const f = fixture(); await f.start();
  f.hear(VOICE, 1000); f.api.stop();
  f.sent[0].reject(new Error("offline")); await settle();
  f.sent[1].reject(new Error("offline")); await settle();
  assert.equal(f.errors[0].code, "transcription-failed");
  assert.equal(f.states.at(-1), "idle");
});

test("Stop before the microphone opened just cancels", async () => {
  const r = fixture();
  const started = r.api.start();
  r.api.stop();
  assert.equal(r.mics[0].closed, true);
  r.mics[0].open(false);
  await started;
  assert.deepEqual(r.errors, []);
  assert.equal(r.states.at(-1), "idle");
  assert.equal(r.timers.size, 0);
});

test("a blocked microphone is reported once", async () => {
  const r = fixture();
  const started = r.api.start();
  r.mics[0].fail(speechError("mic-denied"));
  await started;
  assert.equal(r.errors.length, 1);
  assert.equal(r.errors[0].code, "mic-denied");
  assert.equal(r.states.at(-1), "idle");
});

test("a new recording starts empty and ignores the old one", async () => {
  const r = fixture(); await r.start();
  r.hear(VOICE, 1500); r.hear(QUIET, 900);
  await r.start();
  assert.equal(r.mics[0].closed, true);
  await r.answer(0, "Old text");
  assert.deepEqual(r.transcripts, []);
  r.hear(VOICE, 1000, r.mics[0]);
  r.hear(VOICE, 1500); r.hear(QUIET, 900);
  await r.answer(1, "New text");
  assert.deepEqual(r.transcripts, ["New text"]);
});

test("dispose closes the microphone and never updates a screen that is gone", async () => {
  const r = fixture(); await r.start();
  r.hear(VOICE, 1500); r.hear(QUIET, 900);
  const count = r.states.length;
  r.api.dispose();
  await r.answer(0, "Late");
  await r.api.start();
  assert.equal(r.mics.length, 1);
  assert.equal(r.mics[0].closed, true);
  assert.equal(r.states.length, count);
  assert.deepEqual(r.transcripts, []);
  assert.equal(r.timers.size, 0);
});

test("three minutes is the limit, and what was read is kept", async () => {
  const r = fixture(); await r.start();
  r.hear(VOICE, 1000);
  const [limit] = [...r.timers.values()];
  assert.equal(limit.delay, 180000);
  limit.fn();
  await r.answer(0, "Hola");
  assert.equal(r.transcripts.at(-1), "Hola");
  assert.equal(r.states.at(-1), "idle");
});

test("Reading's own Record button stops the narration and records for Gemini", async () => {
  const source = fs.readFileSync(new URL("../components/History.jsx", import.meta.url), "utf8");
  const ast = parse(source, { sourceType: "module", plugins: ["jsx"] });
  let handler;
  function visit(node) {
    if (!node || typeof node !== "object") return;
    if (node.type === "FunctionDeclaration" && node.id.name === "startListening") handler = source.slice(node.start, node.end);
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(visit);
      else if (value && typeof value === "object") visit(value);
    }
  }
  visit(ast);
  assert.ok(handler);
  assert.doesNotMatch(source, /webkitSpeechRecognition/);
  const calls = [];
  let recorderOptions;
  const deps = {
    canReadAloud: true,
    stopSpeech: () => calls.push("stop narration"),
    speechRecRef: { current: { dispose() { calls.push("dispose"); } } },
    setSpeechTranscript: (text) => calls.push(["text", text]), setSpeechRecordingError() {},
    setIsListening() {}, setIsSpeechFinalizing() {}, getSpeechPracticeErrorFeedback() {}, t() {},
    targetLang: "it", getLanguagePromptName: () => "Italian", speechAnswerModel: "gemini",
    transcribeAnswer: async (request) => { calls.push(["Gemini", request]); return "ciao"; },
    // Voice mode: the voice stops talking and stays deaf while the screen records.
    noteHandsFreeAudioTap: () => calls.push("voice quiet"), releaseVoiceMicHold() {},
    voiceMicHoldRef: { current: null }, holdHandsFreeMic: () => { calls.push("voice mic held"); return () => {}; },
    createReadingSpeechRecorder: (options) => {
      recorderOptions = options;
      return { start: async () => calls.push("start") };
    },
  };
  new Function(...Object.keys(deps), `${handler}; startListening();`)(...Object.values(deps));
  assert.deepEqual(calls, ["stop narration", "voice quiet", "dispose", ["text", ""], "start", "voice mic held"]);
  assert.equal(await recorderOptions.transcribe(["sound"]), "ciao");
  assert.deepEqual(calls.at(-1), ["Gemini", { model: "gemini", chunks: ["sound"], language: "Italian" }]);
});
