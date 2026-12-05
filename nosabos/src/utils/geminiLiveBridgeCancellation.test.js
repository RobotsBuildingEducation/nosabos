import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import { parse } from "@babel/parser";

const source = fs.readFileSync(new URL("./geminiLiveBridge.js", import.meta.url), "utf8");
const ast = parse(source, { sourceType: "module" });
function declaration(name, dependencies) {
  const node = ast.program.body.map((item) => item.declaration || item).find((item) => item.id?.name === name);
  return new Function(...Object.keys(dependencies), `${source.slice(node.start, node.end)}; return ${name};`)(...Object.values(dependencies));
}
function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}
function environment(getUserMedia = async () => { throw new Error("Unexpected microphone request"); }) {
  let contexts = 0, contextCloses = 0;
  class AudioContext {
    constructor() { contexts += 1; this.state = "running"; this.currentTime = 0; }
    async close() { this.state = "closed"; contextCloses += 1; }
  }
  const Bridge = declaration("GeminiLiveRealtimeBridge", {
    normalizeGeminiLiveVoice: (value) => value, INPUT_SPEECH_HOLD_MS: 1200, SESSION_RESPONSE_LIMIT: 4,
    INPUT_ECHO_CANCELLATION: true, INPUT_NOISE_SUPPRESSION: true, INPUT_AUTO_GAIN_CONTROL: true,
    AudioContext, webkitAudioContext: undefined, window: { AudioContext },
    navigator: { mediaDevices: { getUserMedia } },
    requestMicrophone: (constraints) => getUserMedia(constraints), reportMicAccessFailure: () => null,
  });
  return { Bridge, AudioContext, get contexts() { return contexts; }, get contextCloses() { return contextCloses; } };
}

// The bridge requests the microphone in parallel with the SDK handshake to cut
// connect latency, so cancellation must release BOTH late resources: the
// late live session and any microphone tracks granted after the cancel.
test("canceling the SDK handshake closes a late session and releases parallel microphone tracks", async () => {
  let trackStops = 0;
  const env = environment(async () => ({ getTracks: () => [{ stop: () => { trackStops += 1; } }] }));
  const sdk = deferred();
  let socketCloses = 0;
  const bridge = new env.Bridge({ voice: "test" });
  bridge.connectLiveSession = () => sdk.promise;
  const pending = bridge.connect();
  await bridge.close();
  sdk.resolve({ close: async () => { socketCloses += 1; } });
  await assert.rejects(pending, { name: "AbortError" });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(socketCloses, 1);
  assert.equal(bridge.session ?? null, null);
  assert.ok(trackStops <= 1);
  assert.equal(bridge.mediaStream ?? null, null);
});

test("canceling while microphone permission is pending stops every late track and closes Web Audio", async () => {
  const microphone = deferred();
  let requested = false, trackStops = 0, socketCloses = 0;
  const env = environment(() => { requested = true; return microphone.promise; });
  const bridge = new env.Bridge({ voice: "test" });
  bridge.connectLiveSession = async () => ({ close: async () => { socketCloses += 1; } });
  const pending = bridge.connect();
  await Promise.resolve();
  assert.equal(requested, true);
  await bridge.close();
  microphone.resolve({ getTracks: () => [{ stop: () => { trackStops += 1; } }] });
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(trackStops, 1);
  assert.equal(env.contextCloses, 1);
  assert.equal(socketCloses, 1);
});

// A caller-supplied AudioContext belongs to the caller (the Voice-Only
// conductor reuses one shared context across reconnects), so a canceled
// factory must leave it open while still releasing its own late resources.
test("factory abort signals leave a caller-owned audio context open during startup", async () => {
  let trackStops = 0;
  const env = environment(async () => ({ getTracks: () => [{ stop: () => { trackStops += 1; } }] }));
  const sdk = deferred();
  const signalController = new AbortController();
  let socketCloses = 0;
  env.Bridge.prototype.connectLiveSession = () => sdk.promise;
  const factory = declaration("createGeminiLiveRealtimeBridge", {
    GeminiLiveRealtimeBridge: env.Bridge, DEFAULT_GEMINI_LIVE_VOICE: "test", SESSION_RESPONSE_LIMIT: 4,
  });
  const context = new env.AudioContext();
  const pending = factory({ signal: signalController.signal, audioContext: context });
  signalController.abort();
  sdk.resolve({ close: async () => { socketCloses += 1; } });
  await assert.rejects(pending, { name: "AbortError" });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(env.contexts, 1);
  assert.equal(env.contextCloses, 0);
  assert.equal(context.state, "running");
  assert.equal(socketCloses, 1);
  assert.ok(trackStops <= 1);
});

test("an already canceled factory request never connects and leaves a caller-owned context open", async () => {
  const env = environment();
  const controller = new AbortController();
  controller.abort();
  let connects = 0;
  env.Bridge.prototype.connectLiveSession = async () => { connects += 1; };
  const factory = declaration("createGeminiLiveRealtimeBridge", {
    GeminiLiveRealtimeBridge: env.Bridge, DEFAULT_GEMINI_LIVE_VOICE: "test", SESSION_RESPONSE_LIMIT: 4,
  });
  const context = new env.AudioContext();
  await assert.rejects(factory({ signal: controller.signal, audioContext: context }), { name: "AbortError" });
  assert.equal(connects, 0);
  assert.equal(env.contextCloses, 0);
  assert.equal(context.state, "running");
});
