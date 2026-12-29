import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAnswerPrompt,
  buildAnswerWav,
  createAnswerListener,
  openAnswerMic,
  transcribeAnswer,
} from "./spokenAnswer.js";

const CHUNK_MS = 100;

// One microphone chunk at a steady loudness (0 to 1)
function chunk(level) {
  const samples = new Int16Array(16 * CHUNK_MS);
  for (let i = 0; i < samples.length; i += 1) {
    samples[i] = Math.round(Math.sin(i / 3) * level * Math.SQRT2 * 32767);
  }
  return samples.buffer;
}

// Plays [loudness, ms] stretches and says how it ended, and when.
function play(listener, ...stretches) {
  let at = 0;
  for (const [level, ms] of stretches) {
    for (let t = 0; t < ms; t += CHUNK_MS) {
      at += CHUNK_MS;
      const now = listener.hear(chunk(level));
      if (now !== "listening") return { now, at };
    }
  }
  return { now: "listening", at };
}

const VOICE = 0.1;
const QUIET = 0.0004;

test("a quiet room ends the answer soon after the last word", () => {
  const { now, at } = play(createAnswerListener(), [QUIET, 1000], [VOICE, 1500], [QUIET, 5000]);
  assert.equal(now, "over");
  assert.ok(at - 2500 >= 1000 && at - 2500 <= 1300, `ended ${at - 2500} ms after the voice`);
});

test("a TV quieter than the learner doesn't hold the microphone open", () => {
  for (const tv of [0.1, 0.2, 0.3]) {
    const { now, at } = play(createAnswerListener(), [VOICE * tv, 1000], [VOICE, 1500], [VOICE * tv, 15000]);
    assert.equal(now, "over");
    assert.ok(at - 2500 <= 2400, `TV at ${tv}: ended ${at - 2500} ms after the voice`);
  }
});

test("a TV as loud as the learner ends at the limit, not never", () => {
  const listener = createAnswerListener();
  const { now, at } = play(listener, [VOICE, 60000]);
  assert.equal(now, "over");
  assert.equal(at, 20000);
  assert.equal(listener.isLast(), true);
});

test("thinking for a second mid-sentence doesn't cut the learner off", () => {
  const { now } = play(createAnswerListener(), [VOICE, 800], [QUIET, 1000], [VOICE, 800]);
  assert.equal(now, "listening");
});

test("starting to talk is not mistaken for the end", () => {
  const { now } = play(createAnswerListener(), [QUIET, 6000], [VOICE, 1000]);
  assert.equal(now, "listening");
});

test("nobody speaking in an empty room gives up by itself", () => {
  const listener = createAnswerListener();
  assert.deepEqual(play(listener, [QUIET, 60000]), { now: "nothing", at: 15000 });
  assert.equal(listener.heardAnything(), false);
});

test("startOver forgets what was sent but keeps what was said since", () => {
  const listener = createAnswerListener();
  play(listener, [VOICE, 1000]);
  assert.equal(listener.recording().length, 10);
  play(listener, [VOICE, 300]);
  listener.startOver();
  // Half a second before the cut, plus the three new chunks
  assert.equal(listener.recording().length, 8);
});

test("a long reading is cut at its quietest moment and loses nothing", () => {
  const listener = createAnswerListener();
  play(listener, [VOICE, 1000], [0.02, 100], [VOICE, 500]);
  const { part, rest } = listener.split();
  assert.equal(part.length, 11);
  assert.equal(rest.length, 5);
});

test("the recording is a 16 kHz mono WAV, turned up when it is quiet", () => {
  const wav = new DataView(buildAnswerWav([chunk(0.01), chunk(0.01)]));
  const text = (at) => String.fromCharCode(...[0, 1, 2, 3].map((i) => wav.getUint8(at + i)));
  assert.deepEqual([text(0), text(8), text(12), text(36)], ["RIFF", "WAVE", "fmt ", "data"]);
  assert.equal(wav.getUint16(22, true), 1);
  assert.equal(wav.getUint32(24, true), 16000);
  assert.equal(wav.getUint16(34, true), 16);
  assert.equal(wav.getUint32(40, true), wav.byteLength - 44);
  let peak = 0;
  for (let at = 44; at < wav.byteLength; at += 2) peak = Math.max(peak, Math.abs(wav.getInt16(at, true)));
  assert.ok(peak > 8000 && peak <= 32767, `peak ${peak}`);
});

test("Gemini is told to ignore the room and never to fix the answer", () => {
  const prompt = buildAnswerPrompt({ language: "Italian", supportLanguage: "Russian", hint: "Buongiorno" });
  assert.match(prompt, /learner of Italian/);
  assert.match(prompt, /in Russian/);
  assert.match(prompt, /"Buongiorno" and may say it wrong/);
  assert.match(prompt, /Leave out everyone else: a TV/);
  assert.match(prompt, /Never correct/);
  assert.doesNotMatch(prompt, /English/);
  assert.doesNotMatch(buildAnswerPrompt({ language: "Italian" }), /asked to say/);
});

test("the answer goes to Gemini once, as sound, and comes back as text", async () => {
  const asked = [];
  const model = {
    generateContent: async (request) => {
      asked.push(request);
      return { response: { text: () => '{"heard":"  hola   amigo "}' } };
    },
  };
  assert.equal(await transcribeAnswer({ model, chunks: [chunk(VOICE)], language: "Spanish" }), "hola amigo");
  assert.equal(asked.length, 1);
  assert.equal(asked[0].contents[0].parts[0].inlineData.mimeType, "audio/wav");
  await assert.rejects(transcribeAnswer({
    model: { generateContent: async () => { throw new Error("offline"); } },
    chunks: [chunk(VOICE)], language: "Spanish",
  }), /offline/);
});

test("a browser that can't record says so instead of hanging", async () => {
  await assert.rejects(openAnswerMic(() => {}).ready, { code: "no-media" });
});
