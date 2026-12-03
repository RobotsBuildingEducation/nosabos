// End-to-end tests for the destructive-action confirmation flow in the real
// Voice-Only conductor (useHandsFreeVoiceStore). The store's browser-only
// imports are swapped for small stubs; handsFreeVoice.js is the real module.
import { Buffer } from "node:buffer";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

globalThis.location = new URL("http://localhost");

const handsFreeVoiceUrl = new URL("../utils/handsFreeVoice.js", import.meta.url).href;

const harness = {
  bridges: [],
  controlCalls: [],
  navigationCalls: [],
  screen: null,
};
globalThis.__voiceConfirmTest = harness;

function fakeBridge(options) {
  const sent = [];
  const toolResponses = [];
  return {
    options,
    sent,
    toolResponses,
    readyState: "open",
    closed: false,
    send(raw) {
      sent.push(JSON.parse(raw));
    },
    async sendToolResponses(responses) { toolResponses.push(...responses); },
    setInputAudioEnabled() {},
    setOutputGain() {},
    setResponseInstructionsSuffix() {},
    interruptPlayback() {},
    async resetLiveSession() {},
    async close() {
      this.closed = true;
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
      const bridge = globalThis.__voiceConfirmTest.makeBridge(options);
      globalThis.__voiceConfirmTest.bridges.push(bridge);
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

async function startSession(pathMode = "plate") {
  harness.bridges.length = 0;
  harness.controlCalls.length = 0;
  harness.navigationCalls.length = 0;
  harness.screen = { viewMode: "skillTree", pathMode };
  const store = useHandsFreeVoiceStore.getState();
  store.registerGlobalHandlers({
    getScreenContext: () => harness.screen,
    navigateApp: async (destination) => {
      harness.navigationCalls.push(destination);
      return { ok: true, destination };
    },
    controlApp: async (args) => {
      harness.controlCalls.push({ ...args });
      if (args.action === "delete_note" && args.dryRun) {
        return { ok: true, dryRun: true, deletedExample: "la cuenta" };
      }
      return { ok: true, action: args.action, message: `done: ${args.action}` };
    },
  });
  const started = await store.startSession({ targetLang: "es", supportLang: "en" });
  assert.equal(started, true);
  const bridge = harness.bridges.at(-1);
  assert.ok(bridge, "a fake Live bridge was opened");
  return bridge;
}

function emit(bridge, event) {
  return bridge.options.onEvent(event);
}

function say(bridge, transcript) {
  return emit(bridge, { type: "conversation.item.input_audio_transcription.completed", transcript });
}

test("Tutor waits for a panel choice on the live bridge and opens the chosen modal", async (t) => {
  const bridge = await startSession("tutor");
  t.after(() => useHandsFreeVoiceStore.getState().stopSession());
  await say(bridge, "open lessons");
  assert.deepEqual(harness.navigationCalls, []);
  assert.ok(bridge.sent.some((message) => message.response?.instructions?.includes("Tutor lessons or the main Lessons skill tree?")));
  await say(bridge, "the Tutor one");
  assert.deepEqual(harness.navigationCalls, ["tutor_lessons"]);
  assert.equal(bridge.closed, false);
});

test("a tool-first Conversations request waits and opens the spoken Settings choice once", async (t) => {
  const bridge = await startSession("conversations");
  t.after(() => useHandsFreeVoiceStore.getState().stopSession());
  await emit(bridge, {
    type: "tool.call",
    learnerTranscript: "open settings",
    functionCalls: [{ id: "nav", name: "navigate_app", args: { destination: "settings" } }],
  });
  assert.deepEqual(harness.navigationCalls, []);
  assert.equal(bridge.toolResponses.at(-1).response.needsClarification, true);
  await say(bridge, "app settings");
  assert.deepEqual(harness.navigationCalls, ["settings"]);
  await say(bridge, "conversation settings");
  assert.deepEqual(harness.navigationCalls, ["settings", "conversation_settings"]);
});

test("Daily Focus keeps normal navigation and can open a specifically named panel", async (t) => {
  const bridge = await startSession();
  t.after(() => useHandsFreeVoiceStore.getState().stopSession());
  await say(bridge, "open settings");
  await say(bridge, "open the Tutor lessons modal");
  assert.deepEqual(harness.navigationCalls, ["settings", "tutor_lessons"]);
  assert.ok(!bridge.sent.some((message) => message.response?.metadata?.kind === "voice_panel_clarification"));
});

function askToDelete(bridge) {
  return emit(bridge, {
    type: "tool.call",
    functionCalls: [{ id: "c1", name: "control_app", args: { action: "delete_note", noteQuery: "cuenta" } }],
  });
}

const realDeletes = () =>
  harness.controlCalls.filter((call) => call.action === "delete_note" && !call.dryRun);

test("a voice delete waits on screen; tapping Confirm performs it once", async () => {
  const bridge = await startSession();
  await askToDelete(bridge);
  const pending = useHandsFreeVoiceStore.getState().pendingConfirmation;
  assert.equal(pending?.action, "delete_note");
  assert.equal(pending?.noteLabel, "la cuenta");
  assert.equal(realDeletes().length, 0, "nothing deleted before confirmation");

  const result = await useHandsFreeVoiceStore.getState().confirmPendingAction();
  assert.equal(result.ok, true);
  assert.equal(realDeletes().length, 1);
  assert.equal(useHandsFreeVoiceStore.getState().pendingConfirmation, null);
  assert.ok(
    bridge.sent.some((m) => m.response?.metadata?.kind === "confirmation_done" && m.response.metadata.source === "tap"),
    "the host is told the learner tapped Confirm",
  );
  // A second tap is a no-op.
  await useHandsFreeVoiceStore.getState().confirmPendingAction();
  assert.equal(realDeletes().length, 1);
  await useHandsFreeVoiceStore.getState().stopSession();
});

test("tapping Cancel changes nothing and clears the card", async () => {
  const bridge = await startSession();
  await askToDelete(bridge);
  await useHandsFreeVoiceStore.getState().cancelPendingAction();
  assert.equal(realDeletes().length, 0);
  assert.equal(useHandsFreeVoiceStore.getState().pendingConfirmation, null);
  assert.ok(bridge.sent.some((m) => m.response?.metadata?.kind === "confirmation_declined"));
  await useHandsFreeVoiceStore.getState().stopSession();
});

test("a spoken yes confirms, but a lesson answer drops the request without deleting", async () => {
  let bridge = await startSession();
  await askToDelete(bridge);
  await emit(bridge, { type: "conversation.item.input_audio_transcription.completed", transcript: "Sí, me gusta el café" });
  assert.equal(useHandsFreeVoiceStore.getState().pendingConfirmation, null, "card disappears");
  assert.equal(realDeletes().length, 0);
  await useHandsFreeVoiceStore.getState().stopSession();

  bridge = await startSession();
  await askToDelete(bridge);
  await emit(bridge, { type: "conversation.item.input_audio_transcription.completed", transcript: "yes please delete it" });
  assert.equal(realDeletes().length, 1);
  assert.equal(useHandsFreeVoiceStore.getState().pendingConfirmation, null);
  await useHandsFreeVoiceStore.getState().stopSession();
});

test("moving on in the lesson or ending voice mode clears the pending card", async () => {
  let bridge = await startSession();
  await askToDelete(bridge);
  await emit(bridge, {
    type: "tool.call",
    functionCalls: [{ id: "c2", name: "submit_answer", args: { answer: "la cuenta" } }],
  });
  assert.equal(useHandsFreeVoiceStore.getState().pendingConfirmation, null);
  await useHandsFreeVoiceStore.getState().stopSession();

  bridge = await startSession();
  await askToDelete(bridge);
  assert.ok(useHandsFreeVoiceStore.getState().pendingConfirmation);
  await useHandsFreeVoiceStore.getState().stopSession();
  assert.equal(useHandsFreeVoiceStore.getState().pendingConfirmation, null);
  assert.equal(realDeletes().length, 0);
});

test("'switch to English support and Spanish target' applies both at once, with no card", async () => {
  // Field report: German support + French target, learner asks for both
  // switches in one sentence. Gemini sends both calls in one tool batch.
  const bridge = await startSession();
  await emit(bridge, {
    type: "tool.call",
    functionCalls: [
      { id: "a", name: "control_app", args: { action: "set_support_language", supportLang: "english" } },
      { id: "b", name: "control_app", args: { action: "set_target_language", targetLang: "spanish" } },
    ],
  });
  assert.deepEqual(
    harness.controlCalls.map((call) => call.action),
    ["set_support_language", "set_target_language"],
    "both switches applied immediately, in order",
  );
  assert.equal(useHandsFreeVoiceStore.getState().pendingConfirmation, null);
  await useHandsFreeVoiceStore.getState().stopSession();
});

test("a second destructive request in the same turn never replaces the first", async () => {
  const bridge = await startSession();
  await emit(bridge, {
    type: "tool.call",
    functionCalls: [
      { id: "a", name: "control_app", args: { action: "delete_note", noteQuery: "cuenta" } },
      { id: "b", name: "control_app", args: { action: "clear_learning_goal" } },
    ],
  });
  assert.equal(useHandsFreeVoiceStore.getState().pendingConfirmation?.action, "delete_note");
  await useHandsFreeVoiceStore.getState().confirmPendingAction();
  assert.equal(realDeletes().length, 1);
  assert.ok(
    !harness.controlCalls.some((call) => call.action === "clear_learning_goal"),
    "the goal is untouched until it gets its own confirmation",
  );
  await useHandsFreeVoiceStore.getState().stopSession();
});

test("'change my proficiency level to C1' waits for Confirm, then changes it", async () => {
  const bridge = await startSession();
  await emit(bridge, {
    type: "tool.call",
    functionCalls: [{ id: "p", name: "control_app", args: { action: "change_proficiency_level", level: "c1" } }],
  });
  const pending = useHandsFreeVoiceStore.getState().pendingConfirmation;
  assert.equal(pending?.action, "change_proficiency_level");
  assert.equal(pending?.level, "C1");
  assert.equal(harness.controlCalls.length, 0, "nothing changes before the learner confirms");
  await useHandsFreeVoiceStore.getState().confirmPendingAction();
  assert.deepEqual(
    harness.controlCalls.map(({ action, level }) => ({ action, level })),
    [{ action: "change_proficiency_level", level: "C1" }],
  );
  await useHandsFreeVoiceStore.getState().stopSession();
});

test("the old set_proficiency_level name is confirmed too; a bad level is refused", async () => {
  const bridge = await startSession();
  await emit(bridge, {
    type: "tool.call",
    functionCalls: [{ id: "o", name: "control_app", args: { action: "set_proficiency_level", level: "B2" } }],
  });
  assert.equal(useHandsFreeVoiceStore.getState().pendingConfirmation?.action, "change_proficiency_level");
  assert.equal(harness.controlCalls.length, 0);
  await useHandsFreeVoiceStore.getState().cancelPendingAction();
  await emit(bridge, {
    type: "tool.call",
    functionCalls: [{ id: "x", name: "control_app", args: { action: "change_proficiency_level", level: "Z9" } }],
  });
  assert.equal(useHandsFreeVoiceStore.getState().pendingConfirmation, null, "no card for an unknown level");
  assert.equal(harness.controlCalls.length, 0);
  await useHandsFreeVoiceStore.getState().stopSession();
});

test("'go to B2' (browse_level, or the old set_cefr_level) runs right away with no card", async () => {
  const bridge = await startSession();
  await emit(bridge, {
    type: "tool.call",
    functionCalls: [
      { id: "b1", name: "control_app", args: { action: "browse_level", level: "B2", mode: "lessons" } },
      { id: "b2", name: "control_app", args: { action: "set_cefr_level", level: "A2" } },
    ],
  });
  assert.equal(useHandsFreeVoiceStore.getState().pendingConfirmation, null);
  assert.deepEqual(harness.controlCalls.map((call) => call.action), ["browse_level", "browse_level"]);
  await useHandsFreeVoiceStore.getState().stopSession();
});
