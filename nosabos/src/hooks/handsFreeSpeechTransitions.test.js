// Speech-as-transition rules for the hands-free orchestrator: a screen that
// changes on its own never cuts the voice off mid-sentence (the update waits
// for the sentence and continues from it), and a screen that is still loading
// is never described until it is ready.
import { Buffer } from "node:buffer";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { saveKeyCopy } from "../components/saveKeyCopy.js";
import {
  buildSaveKeyVoiceConfig,
  saveKeyCloseResult,
  saveKeyCopyResult,
} from "../utils/saveKeyVoice.js";

globalThis.location = new URL("http://localhost");

const handsFreeVoiceUrl = new URL("../utils/handsFreeVoice.js", import.meta.url).href;

const harness = {
  bridges: [],
};
globalThis.__voiceSpeechTransitionTest = harness;

function fakeBridge(options) {
  const sent = [];
  const toolResponses = [];
  let playbackInterrupts = 0;
  return {
    options,
    sent,
    toolResponses,
    get playbackInterrupts() {
      return playbackInterrupts;
    },
    readyState: "open",
    closed: false,
    send(raw) {
      sent.push(JSON.parse(raw));
    },
    async sendToolResponses(responses) {
      toolResponses.push(responses);
    },
    setInputAudioEnabled() {},
    setOutputGain() {},
    setResponseInstructionsSuffix() {},
    interruptPlayback() {
      playbackInterrupts += 1;
    },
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
      const bridge = globalThis.__voiceSpeechTransitionTest.makeBridge(options);
      globalThis.__voiceSpeechTransitionTest.bridges.push(bridge);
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

async function startSession() {
  harness.bridges.length = 0;
  const store = useHandsFreeVoiceStore.getState();
  const started = await store.startSession({ targetLang: "es", supportLang: "en" });
  assert.equal(started, true);
  return harness.bridges.at(-1);
}

function emit(bridge, event) {
  return bridge.options.onEvent(event);
}


const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const prompts = (bridge) => bridge.sent.filter((m) => m.type === "response.create");
const cancels = (bridge) => bridge.sent.filter((m) => m.type === "response.cancel");

function mapAdapter(overrides = {}) {
  return {
    id: "skill-tree-map",
    courseKind: "learn",
    priority: 20,
    itemKey: "skill-tree:A1:lesson-1",
    hostingStyle: "Lesson map.",
    snapshot: { nextUnlockedLesson: "Greetings" },
    allowedTools: ["next_item"],
    handlers: {},
    ...overrides,
  };
}

test("a screen update mid-sentence waits for the sentence, then continues from it without a cancel", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();

  store.registerAdapter(mapAdapter());
  await wait(160);
  assert.equal(prompts(bridge).length, 1);

  // Voice is talking about the map...
  await emit(bridge, { type: "response.created" });
  // ...when the map's data finishes loading and the next lesson changes.
  store.registerAdapter(
    mapAdapter({ itemKey: "skill-tree:A1:lesson-4", snapshot: { nextUnlockedLesson: "Ordering food" } }),
  );
  await wait(160);
  assert.equal(cancels(bridge).length, 0, "screen changes must never cut the voice off");
  assert.equal(prompts(bridge).length, 1, "update waits for the sentence to end");

  await emit(bridge, { type: "response.done" });
  await wait(140);
  const last = prompts(bridge).at(-1).response.instructions;
  assert.equal(prompts(bridge).length, 2);
  assert.match(last, /SCREEN STATE UPDATE — after_speech/);
  assert.match(last, /Ordering food/);
  assert.equal(cancels(bridge).length, 0);

  store.unregisterAdapter("skill-tree-map");
  await store.stopSession();
});

test("a learner tap still supersedes speech immediately", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();

  store.registerAdapter(mapAdapter());
  await wait(160);
  await emit(bridge, { type: "response.created" });
  store.notifyUserManualAction("skill-tree-map", "picked a lesson");
  await wait(140);
  assert.equal(cancels(bridge).length, 1);
  assert.match(prompts(bridge).at(-1).response.instructions, /user_tapped/);

  store.unregisterAdapter("skill-tree-map");
  await store.stopSession();
});

test("a screen still loading is not described until it turns ready", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();

  store.registerAdapter(mapAdapter({ ready: false, snapshot: { nextUnlockedLesson: "Placeholder" } }));
  await wait(160);
  assert.equal(prompts(bridge).length, 0, "loading screen must stay quiet");

  store.registerAdapter(mapAdapter({ snapshot: { nextUnlockedLesson: "Greetings" } }));
  await wait(160);
  assert.equal(prompts(bridge).length, 1);
  assert.match(prompts(bridge)[0].response.instructions, /Greetings/);
  assert.doesNotMatch(prompts(bridge)[0].response.instructions, /Placeholder/);

  store.unregisterAdapter("skill-tree-map");
  await store.stopSession();
});

test("navigate_app hands the voice the destination only once it is ready", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();

  store.registerAdapter({
    id: "lesson-vocabulary",
    courseKind: "learn",
    priority: 40,
    itemKey: "mc:hola",
    hostingStyle: "Lesson.",
    snapshot: { mode: "mc" },
    allowedTools: ["submit_answer"],
    handlers: {},
  });
  await wait(160);

  store.registerGlobalHandlers({
    navigateApp: async () => {
      store.unregisterAdapter("lesson-vocabulary");
      store.registerAdapter(mapAdapter({ ready: false, snapshot: { nextUnlockedLesson: "Placeholder" } }));
      setTimeout(() => {
        store.registerAdapter(mapAdapter({ snapshot: { nextUnlockedLesson: "Greetings" } }));
      }, 300);
      return { ok: true, destination: "lessons" };
    },
  });

  await emit(bridge, {
    type: "tool.call",
    functionCalls: [{ id: "n1", name: "navigate_app", args: { destination: "lessons" } }],
  });
  const res = bridge.toolResponses.at(-1)[0].response;
  assert.equal(res.destinationReady, true);
  assert.match(res.nextScreenPrompt, /Greetings/);
  assert.doesNotMatch(res.nextScreenPrompt, /Placeholder/);

  // The voice speaks the handoff; nothing re-prompts or cancels over it.
  await emit(bridge, { type: "response.created" });
  await wait(200);
  await emit(bridge, { type: "response.done" });
  await wait(140);
  assert.equal(cancels(bridge).length, 0);
  assert.equal(
    prompts(bridge).filter((m) => m.response.metadata?.adapterId === "skill-tree-map").length,
    0,
    "the tool response already hosted the map; no second prompt",
  );

  store.unregisterAdapter("skill-tree-map");
  await store.stopSession();
});

function lessonAdapter(store, state, handlers = {}) {
  store.registerAdapter({
    id: "lesson-vocabulary",
    courseKind: "learn",
    priority: 40,
    itemKey: "mc:¿Qué es el pan?",
    hostingStyle: "Read choices.",
    snapshot: { mode: "mc", sentence: "¿Qué es el pan?", result: state.result },
    allowedTools: ["submit_answer", "next_item"],
    handlers,
  });
}

test("an answer the learner taps in by hand is voiced right away, and the voice waits before advancing", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();
  const state = { result: "unanswered" };
  let nextCalls = 0;
  const handlers = {
    nextItem: async () => {
      nextCalls += 1;
      return { ok: true };
    },
  };

  lessonAdapter(store, state, handlers);
  await wait(160);
  await emit(bridge, { type: "response.created" });

  // Learner taps an option + Submit on screen while the voice is still talking.
  state.result = "correct";
  lessonAdapter(store, state, handlers);
  await wait(140);
  assert.equal(cancels(bridge).length, 1, "a hand action supersedes speech");
  const last = prompts(bridge).at(-1).response.instructions;
  assert.match(last, /answered_on_screen/);
  assert.match(last, /"result":"correct"/);

  // The model must ask before advancing — same rule as a spoken answer.
  await emit(bridge, {
    type: "tool.call",
    functionCalls: [{ id: "h1", name: "next_item", args: {} }],
  });
  assert.equal(bridge.toolResponses.at(-1)[0].response.blocked, true);
  assert.equal(nextCalls, 0);

  store.unregisterAdapter("lesson-vocabulary");
  await store.stopSession();
});

test("an answer graded through the voice is not re-announced as a hand answer", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();
  const state = { result: "unanswered" };
  const handlers = {
    submitAnswer: async () => ({ ok: true, correct: true }),
  };

  lessonAdapter(store, state, handlers);
  await wait(160);
  const before = prompts(bridge).length;

  await emit(bridge, {
    type: "tool.call",
    functionCalls: [{ id: "v1", name: "submit_answer", args: { choiceIndex: 0 } }],
  });
  // The screen re-renders with the verdict after the tool call settles.
  state.result = "correct";
  lessonAdapter(store, state, handlers);
  await wait(160);
  assert.equal(prompts(bridge).length, before, "no extra prompt for a voice-graded answer");
  assert.equal(cancels(bridge).length, 0);

  store.unregisterAdapter("lesson-vocabulary");
  await store.stopSession();
});

function grammarItem(store, itemKey, snapshot = {}) {
  store.registerAdapter({
    id: "lesson-grammar",
    courseKind: "learn",
    priority: 40,
    itemKey,
    hostingStyle: "Read the question.",
    snapshot: {
      mode: "fill",
      sentence: itemKey.replace(/^fill:/, ""),
      result: "unanswered",
      ...snapshot,
    },
    allowedTools: ["submit_answer", "next_item"],
    handlers: {},
  });
}

test("tapping Next by hand stops the old sentence at once and hosts the new question as the tap", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();

  grammarItem(store, "fill:Yo ___ estudiante.", { result: "correct" });
  await wait(160);
  await emit(bridge, { type: "response.created" });

  // Learner taps Next while the voice is still celebrating.
  store.noteHandAction("Next question");
  assert.equal(cancels(bridge).length, 1, "the old sentence stops with the tap");
  store.unregisterAdapter("lesson-grammar"); // question generating
  await wait(60);

  // The voice is somehow still mid-response (e.g. answering learner chatter)
  // when the new question lands: the tap still owns it, no deferral.
  grammarItem(store, "fill:Ella ___ en casa.");
  await wait(160);
  const last = prompts(bridge).at(-1).response.instructions;
  assert.match(last, /SCREEN STATE UPDATE — user_tapped/);
  assert.match(last, /Ella ___ en casa/);

  // The tap is used up: a later self-driven change waits for speech again.
  await emit(bridge, { type: "response.done" });
  await emit(bridge, { type: "response.created" });
  grammarItem(store, "fill:Nosotros ___ amigos.");
  await wait(160);
  assert.doesNotMatch(prompts(bridge).at(-1).response.instructions, /Nosotros/);

  store.unregisterAdapter("lesson-grammar");
  await store.stopSession();
});

test("pressing Submit by hand stops the voice while the app checks, then voices the verdict", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();

  grammarItem(store, "fill:Yo ___ estudiante.");
  await wait(160);
  const before = prompts(bridge).length;
  await emit(bridge, { type: "response.created" });

  grammarItem(store, "fill:Yo ___ estudiante.", { checking: true });
  await wait(140);
  assert.equal(cancels(bridge).length, 1, "speech about the open question stops on Submit");
  assert.equal(prompts(bridge).length, before, "nothing new to say until the verdict");

  await emit(bridge, { type: "response.canceled" });
  grammarItem(store, "fill:Yo ___ estudiante.", { result: "correct" });
  await wait(140);
  assert.match(prompts(bridge).at(-1).response.instructions, /answered_on_screen/);

  store.unregisterAdapter("lesson-grammar");
  await store.stopSession();
});

test("a voice-submitted answer that shows 'checking' does not cut the voice", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();
  let release;
  const graded = new Promise((r) => {
    release = r;
  });
  const handlers = {
    submitAnswer: async () => {
      grammarItem(store, "fill:Yo ___ estudiante.", { checking: true });
      await graded;
      return { ok: true, correct: true };
    },
  };
  store.registerAdapter({
    id: "lesson-grammar",
    courseKind: "learn",
    priority: 40,
    itemKey: "fill:Yo ___ estudiante.",
    hostingStyle: "Read the question.",
    snapshot: { mode: "fill", result: "unanswered" },
    allowedTools: ["submit_answer"],
    handlers,
  });
  await wait(160);

  const call = emit(bridge, {
    type: "tool.call",
    functionCalls: [{ id: "s1", name: "submit_answer", args: { answer: "soy" } }],
  });
  await wait(40);
  release();
  await call;
  assert.equal(cancels(bridge).length, 0);

  store.unregisterAdapter("lesson-grammar");
  await store.stopSession();
});

function readingAdapter(store, overrides = {}) {
  store.registerAdapter({
    id: "lesson-reading",
    courseKind: "learn",
    priority: 45,
    itemKey: "reading:lec-1:speech:",
    hostingStyle: "Read the passage.",
    snapshot: { screen: "reading", passage: "Hola, me llamo Ana.", result: "unanswered" },
    allowedTools: ["submit_answer", "play_reference_audio"],
    handlers: {},
    ...overrides,
  });
}

test("tapping Read all (app audio) cuts the voice at once but hosts nothing new", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();

  readingAdapter(store);
  await wait(160);
  const before = prompts(bridge).length;
  await emit(bridge, { type: "response.created" });

  storeModule.noteHandsFreeAudioTap("Read all");
  assert.equal(cancels(bridge).length, 1, "two voices never talk at once");
  await wait(160);
  assert.equal(prompts(bridge).length, before, "the screen didn't move: nothing to host");

  store.unregisterAdapter("lesson-reading");
  await store.stopSession();
});

test("the screen's own mic keeps the voice deaf until it is released", async () => {
  const bridge = await startSession();
  const mic = [];
  bridge.setInputAudioEnabled = (enabled) => mic.push(enabled);

  const release = storeModule.holdHandsFreeMic();
  await wait(10);
  assert.equal(mic.at(-1), false, "voice mic muted while the screen records");
  release();
  await wait(10);
  assert.equal(mic.at(-1), true, "voice mic back once the screen stops recording");

  await useHandsFreeVoiceStore.getState().stopSession();
});

test("a voice-graded answer relays the on-screen feedback card before moving on", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();

  readingAdapter(store, {
    handlers: {
      submitAnswer: async () => ({
        ok: true,
        correct: true,
        relay: "Nice, clear reading. Total score 48 out of 60.",
      }),
    },
  });
  await wait(160);

  await emit(bridge, {
    type: "tool.call",
    functionCalls: [{ id: "r1", name: "submit_answer", args: { answer: "Hola, me llamo Ana." } }],
  });
  const res = bridge.toolResponses.at(-1)[0].response;
  assert.match(res.instruction, /^First relay the on-screen feedback in `relay`/);
  assert.match(res.instruction, /DO NOT call next_item yet/);
  assert.equal(res.relay, "Nice, clear reading. Total score 48 out of 60.");

  store.unregisterAdapter("lesson-reading");
  await store.stopSession();
});

test("a reading that is still streaming in stays quiet, then is hosted once", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();

  readingAdapter(store, {
    ready: false,
    itemKey: "reading:loading",
    snapshot: { screen: "reading", status: "creating_reading" },
  });
  await wait(160);
  assert.equal(prompts(bridge).length, 0, "half-written passage is never voiced");

  readingAdapter(store);
  await wait(160);
  assert.equal(prompts(bridge).length, 1);
  assert.match(prompts(bridge)[0].response.instructions, /Hola, me llamo Ana/);

  store.unregisterAdapter("lesson-reading");
  await store.stopSession();
});

function storyAdapter(store, overrides = {}) {
  store.registerAdapter({
    id: "lesson-stories",
    courseKind: "learn",
    priority: 45,
    itemKey: "story-comp:radio:Café:p0:listen",
    hostingStyle: "Introduce the story, then play it.",
    snapshot: { stage: "listen", mode: "radio", title: "Call: Café", partNumber: 1, totalParts: 2 },
    allowedTools: ["play_reference_audio", "next_item"],
    handlers: {},
    ...overrides,
  });
}

test("story audio the voice starts waits for the voice's own sentence instead of clipping it", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();
  // The voice's lead-in ("Let's listen to the call") is still playing out.
  const speechEndsAt = Date.now() + 260;
  bridge.pendingOutputMs = () => Math.max(0, speechEndsAt - Date.now());
  let clipStartedAt = 0;

  storyAdapter(store, {
    handlers: {
      playReferenceClip: async () => {
        clipStartedAt = Date.now();
        return { ok: true, played: true };
      },
    },
  });
  await wait(160);

  await emit(bridge, {
    type: "tool.call",
    functionCalls: [{ id: "p1", name: "play_reference_audio", args: {} }],
  });
  assert.ok(clipStartedAt > 0, "the clip played");
  assert.ok(
    clipStartedAt >= speechEndsAt,
    `the clip waited for the voice's sentence (started ${speechEndsAt - clipStartedAt}ms early)`,
  );

  store.unregisterAdapter("lesson-stories");
  await store.stopSession();
});

test("a story scene that ends on its question hands the question to the voice in the same reply", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();

  storyAdapter(store, {
    handlers: {
      playReferenceClip: async () => {
        // The scene finishes; the checkpoint appears on screen.
        storyAdapter(store, {
          itemKey: "story-comp:radio:Café:p0:q:choice:Why did Ana call?",
          hostingStyle: "Read the question.",
          snapshot: { stage: "question", prompt: "Why did Ana call?", result: "unanswered" },
          allowedTools: ["submit_answer"],
        });
        return { ok: true, played: true, screenAdvanced: true };
      },
    },
  });
  await wait(160);
  const before = prompts(bridge).length;

  await emit(bridge, {
    type: "tool.call",
    functionCalls: [{ id: "p2", name: "play_reference_audio", args: {} }],
  });
  const res = bridge.toolResponses.at(-1)[0].response;
  assert.equal(res.destinationReady, true);
  assert.match(res.nextScreenPrompt, /Why did Ana call\?/);

  // The reply already carries the question: no second, separate prompt.
  await emit(bridge, { type: "response.created" });
  await emit(bridge, { type: "response.done" });
  await wait(160);
  assert.equal(prompts(bridge).length, before);

  store.unregisterAdapter("lesson-stories");
  await store.stopSession();
});

test("finishing a story relays its result before hosting the next activity", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();

  storyAdapter(store, {
    itemKey: "story-comp:radio:Café:p1:q:choice:Done?",
    snapshot: { stage: "question", result: "correct", isLastPart: true },
    allowedTools: ["next_item"],
    handlers: {
      nextItem: async () => {
        store.unregisterAdapter("lesson-stories");
        lessonAdapter(store, { result: "unanswered" });
        return { ok: true, storyFinished: true, relay: "Story complete: 2 of 2 checkpoints right, +6 XP." };
      },
    },
  });
  await wait(160);

  await emit(bridge, {
    type: "tool.call",
    functionCalls: [{ id: "f1", name: "next_item", args: {} }],
  });
  const res = bridge.toolResponses.at(-1)[0].response;
  assert.equal(res.destinationReady, true);
  assert.match(res.instruction, /^First relay what the screen just showed/);
  assert.equal(res.relay, "Story complete: 2 of 2 checkpoints right, +6 XP.");

  store.unregisterAdapter("lesson-vocabulary");
  await store.stopSession();
});

const saveKeyText = saveKeyCopy("en");
function saveKeyWindow(store, state = {}, handlers = {}) {
  store.registerAdapter({
    ...buildSaveKeyVoiceConfig({ t: saveKeyText, ...state }),
    handlers,
  });
}
const homeScreen = (ready) => ({
  id: "daily-plate-home",
  courseKind: "home",
  priority: 10,
  itemKey: "home:ready",
  ready,
  hostingStyle: "Today's Focus.",
  snapshot: { nextCourse: "learn" },
  allowedTools: ["start_daily_focus"],
  handlers: {},
});
const hostedScreens = (bridge) =>
  prompts(bridge).map((m) => m.response.metadata?.adapterId).filter(Boolean);
const say = (bridge, name, args = {}) =>
  emit(bridge, { type: "tool.call", functionCalls: [{ id: name, name, args }] });

test("coming home to the save-your-key window hosts the window, then home, once each", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();
  store.registerAdapter(mapAdapter());
  await wait(160);

  store.registerGlobalHandlers({
    navigateApp: async () => {
      store.unregisterAdapter("skill-tree-map");
      // Home holds the voice until the window that is about to open is up.
      store.registerAdapter(homeScreen(false));
      setTimeout(() => saveKeyWindow(store, {}, {
        nextItem: async () => {
          store.unregisterAdapter("save-key");
          store.registerAdapter(homeScreen(true));
          return saveKeyCloseResult({ t: saveKeyText, isCopied: false });
        },
      }), 1000);
      return { ok: true, destination: "home" };
    },
  });

  await say(bridge, "navigate_app", { destination: "home" });
  const opened = bridge.toolResponses.at(-1)[0].response;
  assert.equal(opened.destinationReady, true);
  assert.match(opened.nextScreenPrompt, /Mode: save-key/);

  await say(bridge, "next_item");
  const closed = bridge.toolResponses.at(-1)[0].response;
  assert.match(closed.nextScreenPrompt, /Mode: daily-plate-home/);
  assert.equal(closed.relay, "Your key is also in your account settings.");
  await wait(160);
  assert.deepEqual(hostedScreens(bridge), ["skill-tree-map"], "nothing is said twice");

  store.unregisterAdapter("daily-plate-home");
  await store.stopSession();
});

test("a spoken copy is confirmed once, a tapped copy is noticed at once", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();
  const copyWith = (copied) => ({
    bookmarkNote: async () => {
      saveKeyWindow(store, { isCopied: copied, needsTap: !copied }, copyWith(copied));
      return saveKeyCopyResult({ t: saveKeyText, copied });
    },
  });
  saveKeyWindow(store, {}, copyWith(true));
  await wait(160);
  await say(bridge, "bookmark_current_item");
  assert.equal(bridge.toolResponses.at(-1)[0].response.keyCopied, true);
  await emit(bridge, { type: "response.created" });
  await emit(bridge, { type: "response.done" });
  await wait(160);
  assert.deepEqual(hostedScreens(bridge), ["save-key"]);

  // A phone that only copies on a tap: the voice asks, the learner taps.
  saveKeyWindow(store, {}, copyWith(false));
  await say(bridge, "bookmark_current_item");
  assert.match(bridge.toolResponses.at(-1)[0].response.instruction, /tap the "Copy secret key" button/);
  await emit(bridge, { type: "response.created" });
  store.noteHandAction("Copy secret key");
  assert.equal(cancels(bridge).length, 1);
  saveKeyWindow(store, { isCopied: true, copyTaps: 1 });
  await wait(160);
  const last = prompts(bridge).at(-1).response.instructions;
  assert.match(last, /user_tapped/);
  assert.match(last, /just copied their key/);

  store.unregisterAdapter("save-key");
  await store.stopSession();
});

test("moving on from the save-your-key window goes straight to the next task", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();
  store.registerAdapter(homeScreen(true));
  saveKeyWindow(store, { isCopied: true, nextLabel: "Lessons" }, {
    advanceCourse: async () => {
      setTimeout(() => {
        store.unregisterAdapter("save-key");
        lessonAdapter(store, { result: "unanswered" });
      }, 300);
      return saveKeyCloseResult({ t: saveKeyText, isCopied: true });
    },
  });
  await wait(160);
  assert.match(prompts(bridge).at(-1).response.instructions, /go on to Lessons\. When they are, call advance_to_next_course/);

  await say(bridge, "advance_to_next_course");
  const res = bridge.toolResponses.at(-1)[0].response;
  assert.match(res.nextScreenPrompt, /Mode: lesson-vocabulary/);
  assert.equal(res.relay, undefined);

  store.unregisterAdapter("lesson-vocabulary");
  store.unregisterAdapter("daily-plate-home");
  await store.stopSession();
});
