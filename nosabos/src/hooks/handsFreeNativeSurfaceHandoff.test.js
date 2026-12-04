// Handoff tests between the Voice-Only conductor (useHandsFreeVoiceStore) and
// the native live-voice surfaces (Tutor, Conversations, RealTimeTest). Those
// surfaces stay mounted while hidden, so leaving one must close its own live
// session before the conductor reopens Gemini: never two paid sessions at once.
// Same stubbing approach as handsFreeVoiceConfirmation.test.js.
import { Buffer } from "node:buffer";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

globalThis.location = new URL("https://piyali.app");

const handsFreeVoiceUrl = new URL("../utils/handsFreeVoice.js", import.meta.url).href;

const harness = { bridges: [], log: [] };
globalThis.__voiceHandoffTest = harness;

function fakeBridge(options) {
  return {
    options,
    readyState: "open",
    closed: false,
    send() {},
    async sendToolResponses() {},
    setInputAudioEnabled() {},
    setOutputGain() {},
    setResponseInstructionsSuffix() {},
    interruptPlayback() {},
    // Audio still queued to play (the voice mid-sentence).
    pendingOutputMs() {
      return Math.max(0, (globalThis.__voiceHandoffTest.speakingUntil || 0) - Date.now());
    },
    async resetLiveSession() {},
    async close() {
      this.closed = true;
      globalThis.__voiceHandoffTest.log.push("orchestrator:close");
    },
  };
}

const stubs = {
  react: "const useEffect = () => {}; const useRef = (value) => ({ current: value });",
  zustand: `
    const create = (init) => {
      let state;
      const setState = (partial) => {
        const next = typeof partial === "function" ? partial(state) : partial;
        state = { ...state, ...next };
      };
      const getState = () => state;
      const hook = (selector) => (selector ? selector(state) : state);
      hook.getState = getState;
      hook.setState = setState;
      state = init(setState, getState);
      return hook;
    };
  `,
  "firebase/ai": "const Schema = new Proxy({}, { get: () => (value) => value ?? {} });",
  "../utils/geminiLiveBridge": `
    const createGeminiLiveRealtimeBridge = async (options) => {
      const bridge = globalThis.__voiceHandoffTest.makeBridge(options);
      globalThis.__voiceHandoffTest.bridges.push(bridge);
      globalThis.__voiceHandoffTest.log.push("orchestrator:open");
      return bridge;
    };
    const buildThinkingPauseInputConfig = () => null;
    const thinkingPauseMsForLevel = () => 0;
  `,
  "../utils/geminiLiveVoices": "const normalizeGeminiLiveVoice = (value) => value;",
  "./useSoundSettings": "const useSoundSettings = { getState: () => ({ tutorVolume: 1 }) };",
};
harness.makeBridge = fakeBridge;

let source = await readFile(new URL("./useHandsFreeVoiceStore.js", import.meta.url), "utf8");
source = source.replace(/import\s+([\s\S]*?)\s+from\s+"([^"]+)";/g, (match, clause, specifier) => {
  if (specifier === "../utils/handsFreeVoice") {
    return `import ${clause} from "${handsFreeVoiceUrl}";`;
  }
  assert.ok(stubs[specifier] !== undefined, `Missing test stub for ${specifier}`);
  return stubs[specifier];
});
const storeModule = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
const useHandsFreeVoiceStore = storeModule.default;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const openBridges = () => harness.bridges.filter((bridge) => !bridge.closed);

test("public hosts can start the guide or defer to a live speaking surface", async (t) => {
  const store = useHandsFreeVoiceStore.getState();
  t.after(() => store.stopSession());

  assert.equal(await store.startSession(), true);
  assert.equal(useHandsFreeVoiceStore.getState().active, true);
  assert.equal(openBridges().length, 1);
  await store.stopSession();

  assert.equal(await store.startSession({ deferBridgeOpen: true, initialYieldSurface: "tutor" }), true);
  assert.equal(useHandsFreeVoiceStore.getState().status, "yielding");
  assert.equal(useHandsFreeVoiceStore.getState().yieldingSurface, "tutor");
  assert.equal(harness.bridges.length, 1, "deferring does not open a second bridge");
});

// Voice mode on, then the learner lands on Tutor: the conductor yields.
async function startYieldedToTutor() {
  harness.bridges.length = 0;
  harness.log.length = 0;
  const store = useHandsFreeVoiceStore.getState();
  assert.equal(await store.startSession({ targetLang: "es", supportLang: "en" }), true);
  await store.yieldToNativeVoiceSurface("tutor", {});
  assert.equal(openBridges().length, 0, "conductor closed its Live session for Tutor");
  harness.log.length = 0;
}

// A native surface session whose close takes a moment, like a real transport.
function fakeSurfaceSession(name, closeMs = 30) {
  const session = { live: true };
  session.stop = async () => {
    harness.log.push(`${name}:stop-start`);
    await sleep(closeMs);
    session.live = false;
    harness.log.push(`${name}:stop-done`);
  };
  return session;
}

test("tapping away from Tutor closes Tutor's session before the conductor reopens", async () => {
  await startYieldedToTutor();
  const tutor = fakeSurfaceSession("tutor");
  await useHandsFreeVoiceStore.getState().leaveNativeVoiceSurface("tutor", tutor.stop);
  await sleep(200); // resume timer + bridge open
  assert.equal(tutor.live, false);
  assert.deepEqual(harness.log, ["tutor:stop-start", "tutor:stop-done", "orchestrator:open"]);
  assert.equal(openBridges().length, 1, "exactly one live connection");
  await useHandsFreeVoiceStore.getState().stopSession();
});

test("tapping from Tutor straight into Conversations keeps the conductor closed", async () => {
  await startYieldedToTutor();
  const tutor = fakeSurfaceSession("tutor");
  const leaving = useHandsFreeVoiceStore.getState().leaveNativeVoiceSurface("tutor", tutor.stop);
  // Same React commit: Conversations becomes visible and yields.
  await useHandsFreeVoiceStore.getState().yieldToNativeVoiceSurface("conversations", {});
  await leaving;
  await sleep(200);
  assert.equal(tutor.live, false);
  assert.equal(openBridges().length, 0, "Conversations owns the mic; no conductor session");
  assert.equal(useHandsFreeVoiceStore.getState().yieldingSurface, "conversations");
  await useHandsFreeVoiceStore.getState().stopSession();
});

test("ending voice mode leaves a visible surface's session alone", async () => {
  await startYieldedToTutor();
  await useHandsFreeVoiceStore.getState().stopSession();
  const tutor = fakeSurfaceSession("tutor");
  await useHandsFreeVoiceStore.getState().leaveNativeVoiceSurface("tutor", tutor.stop);
  await sleep(150);
  assert.equal(tutor.live, true, "Tutor keeps running in tactile mode");
  assert.equal(openBridges().length, 0);
});

test("a surface that never finishes closing does not strand the conductor", async () => {
  await startYieldedToTutor();
  const stuck = () => new Promise(() => {});
  await useHandsFreeVoiceStore.getState().leaveNativeVoiceSurface("tutor", stuck);
  await sleep(200);
  assert.equal(openBridges().length, 1, "conductor reopened after the stop timeout");
  await useHandsFreeVoiceStore.getState().stopSession();
});

// Speech is a transition: a live surface taking the mic waits for the
// conductor's current sentence instead of cutting it off mid-word.
test("a live surface takes the mic only after the conductor's sentence ends", async () => {
  harness.bridges.length = 0;
  harness.log.length = 0;
  const store = useHandsFreeVoiceStore.getState();
  assert.equal(await store.startSession({ targetLang: "es", supportLang: "en" }), true);
  harness.speakingUntil = Date.now() + 160;
  let yielded = false;
  const yielding = store.yieldToNativeVoiceSurface("realtime_chat", {}).then(() => {
    yielded = true;
  });
  await sleep(60);
  assert.equal(yielded, false, "still finishing its sentence");
  assert.equal(openBridges().length, 1, "the sentence keeps playing");
  assert.equal(useHandsFreeVoiceStore.getState().status, "yielding", "no longer listening");
  await yielding;
  assert.equal(openBridges().length, 0, "closed once the sentence ended");
  harness.speakingUntil = 0;
  await useHandsFreeVoiceStore.getState().stopSession();
});

test("leaving the surface while the conductor finishes its sentence still reconnects it", async () => {
  harness.bridges.length = 0;
  harness.log.length = 0;
  const store = useHandsFreeVoiceStore.getState();
  assert.equal(await store.startSession({ targetLang: "es", supportLang: "en" }), true);
  harness.speakingUntil = Date.now() + 160;
  const yielding = store.yieldToNativeVoiceSurface("realtime_chat", {});
  await sleep(40);
  await useHandsFreeVoiceStore.getState().leaveNativeVoiceSurface("realtime_chat", async () => {});
  await yielding;
  harness.speakingUntil = 0;
  await sleep(200);
  assert.equal(openBridges().length, 1, "exactly one fresh conductor session");
  assert.equal(useHandsFreeVoiceStore.getState().yieldingSurface, null);
  await useHandsFreeVoiceStore.getState().stopSession();
});
