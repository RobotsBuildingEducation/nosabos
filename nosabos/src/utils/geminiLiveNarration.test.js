import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import fs from "node:fs";
import test from "node:test";
import { parse } from "@babel/parser";
import { getGeminiLiveVoiceForModel } from "./geminiLiveVoices.js";

const source = fs.readFileSync(new URL("./geminiLiveBridge.js", import.meta.url), "utf8");
const ast = parse(source, { sourceType: "module" });
const code = (name) => {
  const node = ast.program.body.map((item) => item.declaration || item).find((item) => item.id?.name === name);
  return source.slice(node.start, node.end);
};

const pcm = (...values) => Buffer.from(Int16Array.from(values).buffer).toString("base64");
const audio = (...values) => ({ serverContent: { modelTurn: { parts: [{ inlineData: { mimeType: "audio/pcm;rate=24000", data: pcm(...values) } }] } } });

// `messages` may be a function returning an async iterable, for open-ended turns.
function setup(messages, { model = "gemini-4-live", connect, send } = {}) {
  const calls = { options: null, sent: [], closes: 0 };
  const session = {
    nosabosLiveModel: model,
    send: send || (async (...args) => { calls.sent.push(args); }),
    receive: typeof messages === "function" ? messages : async function* () { yield* messages; },
    close: async () => { calls.closes += 1; },
  };
  const names = ["fromBase64", "serverContentFromMessage", "audioPartsFromModelTurn", "pcm16Base64ToFloat32", "connectGeminiLiveNarration"];
  const connectLine = new Function(
    "connectLiveSession", "getGeminiLiveVoiceForModel", "GEMINI_LIVE_MODEL", "DEFAULT_GEMINI_LIVE_VOICE", "normalizeRawLiveServerMessage",
    `${names.map(code).join("\n")}; return connectGeminiLiveNarration;`,
  )(
    async (options) => { calls.options = options; await connect?.(options); return session; },
    getGeminiLiveVoiceForModel, "gemini-4-live", "Vindemiatrix", (message) => message,
  );
  return { connect: connectLine, calls };
}
const request = { voice: "es-419-commercial-1", classicVoice: "Enceladus", systemInstruction: "Read it." };

test("a line is sent as one turn, heard in order, and hung up when the turn ends", async () => {
  const { connect, calls } = setup([{ setupComplete: {} }, audio(0, 16384), audio(-32768), { serverContent: { generationComplete: true } }, { serverContent: { turnComplete: true } }, audio(1)]);
  const heard = [];
  const line = await connect(request);
  assert.deepEqual(calls.sent, [], "Connecting says nothing");
  assert.equal(calls.options.requireVoice, true, "Never saved under a voice it wasn't spoken with");
  assert.equal(calls.options.useSparePass, true);
  assert.equal(calls.options.systemInstruction, "Read it.");
  assert.deepEqual([line.model, line.voice, line.isOpen()], ["gemini-4-live", "es-419-commercial-1", true]);
  assert.deepEqual(await line.speak({ text: "Hola", onAudio: (samples) => heard.push(...samples) }), { complete: true });
  assert.deepEqual(calls.sent, [["Hola", true]]);
  assert.deepEqual(heard, [0, 0.5, -1]);
  assert.equal(calls.closes, 1);
});

test("what is being said is reported before it is heard", async () => {
  const { connect, calls } = setup([
    { serverContent: { outputTranscription: { text: "Ho" }, ...audio(1).serverContent } },
    { serverContent: { outputTranscription: { text: "la" } } },
    { serverContent: { turnComplete: true } },
  ]);
  const events = [];
  const line = await connect(request);
  assert.equal(calls.options.includeTranscriptions, true);
  await line.speak({ text: "Hola", onAudio: () => events.push("sound"), onTranscript: (piece) => events.push(piece) });
  assert.deepEqual(events, ["Ho", "sound", "la"]);
});

test("after a fallback it reports the model and stand-in voice that will speak", async () => {
  const { connect } = setup([], { model: "gemini-3.8-live" });
  const line = await connect(request);
  assert.deepEqual([line.model, line.voice], ["gemini-3.8-live", "Enceladus"]);
});

test("a turn that is interrupted or cut off is not complete", async () => {
  for (const messages of [
    [audio(1), { serverContent: { interrupted: true } }, { serverContent: { turnComplete: true } }],
    [audio(1)],
  ]) {
    const { connect, calls } = setup(messages);
    assert.deepEqual(await (await connect(request)).speak({ text: "Hola" }), { complete: false });
    assert.equal(calls.closes, 1);
  }
});

test("cancelling hangs up at once and later speech is ignored", async () => {
  const controller = new AbortController();
  let release;
  const { connect, calls } = setup(async function* () {
    yield audio(1);
    await new Promise((resolve) => { release = resolve; });
    yield audio(2);
  });
  const heard = [];
  const line = await connect({ ...request, signal: controller.signal });
  const finished = line.speak({ text: "Hola", onAudio: (samples) => heard.push(samples) });
  await new Promise((resolve) => setTimeout(resolve, 0));
  controller.abort();
  assert.ok(calls.closes >= 1);
  release();
  assert.deepEqual(await finished, { complete: false });
  assert.equal(heard.length, 1);
});

test("a connection dropped for a saved recording never sends the line", async () => {
  const controller = new AbortController();
  const { connect, calls } = setup([]);
  const line = await connect({ ...request, signal: controller.signal });
  controller.abort();
  assert.equal(calls.closes, 1);
  await assert.rejects(line.speak({ text: "Hola" }), { name: "AbortError" });
  assert.equal(calls.sent.length, 0);
});

test("a connection that opens after the cancel is closed", async () => {
  const controller = new AbortController();
  const { connect, calls } = setup([], { connect: async () => controller.abort() });
  await assert.rejects(connect({ ...request, signal: controller.signal }), { name: "AbortError" });
  assert.equal(calls.closes, 1);
});

test("a failed send or a dropped connection hangs up and reports the error", async () => {
  const failed = setup([], { send: async () => { throw new Error("closed"); } });
  await assert.rejects((await failed.connect(request)).speak({ text: "Hola" }), /closed/);
  assert.equal(failed.calls.closes, 1);
  const dropped = setup(async function* () { yield audio(1); throw new Error("network"); });
  await assert.rejects((await dropped.connect(request)).speak({ text: "Hola" }), /network/);
  assert.equal(dropped.calls.closes, 1);
});

// The spare access pass, with the real pass and connection code.
function passes({ mint, open = async () => {}, model = "gemini-4-live" } = {}) {
  const h = { now: 1000000, minted: 0, opened: [], model };
  const start = source.indexOf("const PASS_FRESH_MS");
  const end = source.indexOf("async function connectEphemeralLiveSession(");
  class EphemeralLiveSession {
    constructor({ token, signal }) {
      h.opened.push(token);
      this.connectionPromise = Promise.resolve().then(() => open(token, signal));
    }
    async close() {}
  }
  Object.assign(h, new Function(
    "Date", "fetchEphemeralLiveToken", "getActiveGeminiLiveModel", "EphemeralLiveSession", "console",
    `const GEMINI_LIVE_USES_EPHEMERAL = true; const GEMINI_LIVE_MODEL = "gemini-4-live"; let realtimeInputConfigUnsupported = false;
    const getEffectiveGeminiLiveModel = (model) => model; const buildEphemeralLiveSetupMessage = (setup) => setup;
    ${source.slice(start, end).replaceAll("export ", "")} ${code("connectEphemeralLiveSession")}
    return { prepare: prepareGeminiLivePass, connect: (options) => connectEphemeralLiveSession({ configs: [{}], useSparePass: true, model: "gemini-4-live", ...options }) };`,
  )(
    { now: () => h.now },
    async ({ model: requested }) => {
      const token = `pass-${++h.minted}`;
      await mint?.(h.minted);
      return { token, model: requested, wsUrl: "wss://test" };
    },
    () => h.model, EphemeralLiveSession, { warn() {}, error() {} },
  ));
  return h;
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

test("a pass fetched early is used once, by a spoken line only", async () => {
  const h = passes();
  h.prepare(); h.prepare(); h.prepare();
  await settle();
  assert.equal(h.minted, 1, "One spare, however many taps");
  assert.deepEqual(h.opened, [], "And no connection");
  await h.connect({ useSparePass: false });
  assert.deepEqual(h.opened, ["pass-2"], "Tutor and Conversations calls get their own");
  await h.connect();
  await h.connect();
  assert.deepEqual(h.opened, ["pass-2", "pass-1", "pass-3"]);
});

test("a tap while the pass is still on its way shares it", async () => {
  let arrive;
  const h = passes({ mint: () => new Promise((resolve) => { arrive = resolve; }) });
  h.prepare();
  const connecting = h.connect();
  arrive();
  await connecting;
  assert.equal(h.minted, 1);
});

test("an expired pass, or one for another model, is left alone and replaced", async () => {
  const h = passes();
  h.prepare();
  h.now += 100 * 1000;
  await h.connect();
  assert.deepEqual(h.opened, ["pass-2"]);
  h.prepare();
  assert.equal(h.minted, 3);
  h.model = "gemini-3.8-live";
  await h.connect({ model: h.model });
  assert.deepEqual(h.opened, ["pass-2", "pass-4"]);
  h.prepare();
  assert.equal(h.minted, 5);
});

test("a pass the server refuses is retried with a fresh one", async () => {
  const h = passes({ open: async (token) => { if (token === "pass-1") throw new Error("expired"); } });
  h.prepare();
  await h.connect();
  assert.deepEqual(h.opened, ["pass-1", "pass-2"]);
});

test("a failed early request costs the line nothing and isn't repeated on every tap", async () => {
  const h = passes({ mint: async (n) => { if (n === 1) throw new Error("rate limited"); } });
  h.prepare();
  await settle();
  h.prepare();
  assert.equal(h.minted, 1);
  await h.connect();
  assert.deepEqual(h.opened, ["pass-2"]);
  h.now += 30 * 1000;
  h.prepare();
  assert.equal(h.minted, 3);
});

test("cancelling with the spare pass opens no second connection", async () => {
  const controller = new AbortController();
  const h = passes({ open: async () => { controller.abort(); throw new Error("closed"); } });
  h.prepare();
  await assert.rejects(h.connect({ signal: controller.signal }), { name: "AbortError" });
  assert.deepEqual(h.opened, ["pass-1"]);
});
