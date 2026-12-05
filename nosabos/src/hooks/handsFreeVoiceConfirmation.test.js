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
    claims: 0,
    claimLearnerTurn() {
      this.claims += 1;
    },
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

async function startSession(pathMode = "plate", supportLang = "en") {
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
  const started = await store.startSession({ targetLang: "es", supportLang });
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

test("after a Tutor hang-up, the guide can start that call again without navigating to Lessons", async (t) => {
  const firstGuide = await startSession("tutor");
  const voice = useHandsFreeVoiceStore.getState();
  const actions = [];
  harness.screen.voiceActivity = "tutor";
  const unregister = voice.registerVoiceActivity("tutor", async (action) => {
    actions.push(action);
    if (action === "start") {
      await voice.yieldToNativeVoiceSurface("tutor");
      return { ok: true, handingOff: true };
    }
    return { ok: true, message: "The call ended." };
  });
  t.after(async () => { unregister(); await voice.stopSession(); });

  await voice.yieldToNativeVoiceSurface("tutor");
  assert.equal(firstGuide.closed, true);
  await voice.controlVoiceActivity("end", "tutor");
  voice.resumeFromNativeVoiceSurface("tutor", { immediate: true });
  await new Promise((resolve) => setTimeout(resolve, 35));
  const secondGuide = harness.bridges.at(-1);
  assert.notEqual(secondGuide, firstGuide);
  await say(secondGuide, "start the lesson");
  assert.deepEqual(actions, ["end", "start"]);
  assert.deepEqual(harness.navigationCalls, []);
  assert.equal(secondGuide.closed, true);
});

test("the guide uses current Tutor call controls instead of a guessed Conversations navigation", async (t) => {
  const bridge = await startSession("tutor");
  const voice = useHandsFreeVoiceStore.getState();
  const actions = [];
  harness.screen.voiceActivity = "tutor";
  const unregister = voice.registerVoiceActivity("tutor", (action) => {
    actions.push(action);
    return { ok: true, message: "Current call updated." };
  });
  t.after(async () => { unregister(); await voice.stopSession(); });
  const tool = { type: "tool.call", functionCalls: [{ id: "nav", name: "navigate_app", args: { destination: "conversations" } }] };
  await emit(bridge, tool);
  assert.equal(bridge.toolResponses.at(-1).response.ok, false);
  await emit(bridge, { ...tool, learnerTranscript: "pause this" });
  assert.equal(bridge.toolResponses.at(-1).response.ok, false);
  assert.equal(bridge.claims, 0);
  await emit(bridge, { ...tool, learnerTranscript: "pause this conversation" });
  assert.equal(bridge.claims, 1);
  await say(bridge, "start this conversation");
  await say(bridge, "play the call");
  await say(bridge, "hang up this conversation");
  assert.deepEqual(actions, ["pause", "start", "resume", "end"]);
  assert.equal(useHandsFreeVoiceStore.getState().active, true);
  assert.deepEqual(harness.navigationCalls, []);
  await emit(bridge, { ...tool, learnerTranscript: "navigate to Conversations" });
  assert.deepEqual(harness.navigationCalls, ["conversations"]);
  await say(bridge, "stop voice mode");
  assert.equal(useHandsFreeVoiceStore.getState().active, false);
});

test("from Daily Focus, a conversation start and a mode switch keep distinct destinations", async (t) => {
  const bridge = await startSession();
  t.after(() => useHandsFreeVoiceStore.getState().stopSession());
  await emit(bridge, {
    type: "tool.call",
    functionCalls: [{ id: "start", name: "control_activity", args: { action: "start_conversation" } }],
  });
  assert.deepEqual(harness.navigationCalls, []);
  await say(bridge, "start a conversation");
  await say(bridge, "go to Conversations");
  assert.deepEqual(harness.navigationCalls, ["start_conversation", "conversations"]);
});

test("a lesson preview starts the selected lesson even when the model calls navigation first", async (t) => {
  const bridge = await startSession("path");
  const voice = useHandsFreeVoiceStore.getState();
  harness.screen.voiceActivity = "lesson_detail";
  const actions = [];
  const unregister = voice.registerVoiceActivity("lesson_detail", (action) => {
    actions.push(action);
    return { ok: true, handingOff: true };
  });
  t.after(async () => { unregister(); await voice.stopSession(); });
  await emit(bridge, {
    type: "tool.call",
    learnerTranscript: "start the lesson",
    functionCalls: [{ id: "nav", name: "navigate_app", args: { destination: "lessons" } }],
  });
  assert.deepEqual(actions, ["start"]);
  assert.deepEqual(harness.navigationCalls, []);
});

test("in Tutor, loose lesson phrasing and the model's lessons guess both ask which lessons", async (t) => {
  const bridge = await startSession("tutor");
  t.after(() => useHandsFreeVoiceStore.getState().stopSession());
  await say(bridge, "show me my lessons please");
  assert.deepEqual(harness.navigationCalls, []);
  assert.equal(bridge.sent.at(-1)?.response?.metadata?.kind, "voice_panel_clarification");
  assert.ok(bridge.claims > 0, "the model's own navigation for that utterance is dropped");
  await say(bridge, "the main one");
  assert.deepEqual(harness.navigationCalls, ["lessons"]);

  harness.navigationCalls.length = 0;
  await emit(bridge, {
    type: "tool.call",
    learnerTranscript: "I want to look at lessons",
    functionCalls: [{ id: "nav", name: "navigate_app", args: { destination: "lessons" } }],
  });
  assert.deepEqual(harness.navigationCalls, []);
  assert.equal(bridge.toolResponses.at(-1).response.needsClarification, true);
  await say(bridge, "tutor");
  assert.deepEqual(harness.navigationCalls, ["tutor_lessons"]);

  harness.navigationCalls.length = 0;
  await emit(bridge, {
    type: "tool.call",
    learnerTranscript: "take me to the main lessons skill tree",
    functionCalls: [{ id: "nav", name: "navigate_app", args: { destination: "tutor_lessons" } }],
  });
  assert.deepEqual(harness.navigationCalls, ["lessons"]);
});

test("in Conversations, 'take me to settings' asks; elsewhere it just opens settings", async (t) => {
  const bridge = await startSession("conversations");
  await say(bridge, "take me to settings");
  assert.deepEqual(harness.navigationCalls, []);
  assert.equal(bridge.sent.at(-1)?.response?.metadata?.kind, "voice_panel_clarification");
  await say(bridge, "the conversation one");
  assert.deepEqual(harness.navigationCalls, ["conversation_settings"]);
  await useHandsFreeVoiceStore.getState().stopSession();

  const daily = await startSession("plate");
  t.after(() => useHandsFreeVoiceStore.getState().stopSession());
  await say(daily, "take me to settings");
  assert.deepEqual(harness.navigationCalls, ["settings"]);
});

test("off a call, the guide never runs a model call-control without the learner's words", async (t) => {
  const bridge = await startSession("tutor");
  const voice = useHandsFreeVoiceStore.getState();
  harness.screen.voiceActivity = "tutor";
  const actions = [];
  const unregister = voice.registerVoiceActivity("tutor", (action) => {
    actions.push(action);
    return { ok: true, message: "done" };
  });
  t.after(async () => { unregister(); await voice.stopSession(); });
  await emit(bridge, { type: "tool.call", functionCalls: [{ id: "c", name: "control_activity", args: { action: "end" } }] });
  await emit(bridge, { type: "tool.call", learnerTranscript: "hmm", functionCalls: [{ id: "p", name: "pause_or_end_voice_mode", args: { action: "pause" } }] });
  assert.deepEqual(actions, []);
  assert.notEqual(useHandsFreeVoiceStore.getState().status, "paused");
  assert.equal(useHandsFreeVoiceStore.getState().active, true);
});

test("the which-lessons choice shows on screen, and a tap opens that panel", async (t) => {
  const bridge = await startSession("tutor");
  t.after(() => useHandsFreeVoiceStore.getState().stopSession());
  await say(bridge, "let me see the lessons");
  assert.deepEqual(harness.navigationCalls, []);
  assert.equal(useHandsFreeVoiceStore.getState().panelChoice?.surface, "tutor");
  await useHandsFreeVoiceStore.getState().chooseVoicePanel("tutor_lessons");
  assert.deepEqual(harness.navigationCalls, ["tutor_lessons"]);
  assert.equal(useHandsFreeVoiceStore.getState().panelChoice, null);

  // Answering by voice clears the card too; closing it changes nothing.
  await say(bridge, "show me the lessons");
  assert.ok(useHandsFreeVoiceStore.getState().panelChoice);
  await say(bridge, "main lessons");
  assert.equal(useHandsFreeVoiceStore.getState().panelChoice, null);
  assert.deepEqual(harness.navigationCalls, ["tutor_lessons", "lessons"]);
  await say(bridge, "can I see my lessons");
  useHandsFreeVoiceStore.getState().dismissVoicePanelChoice();
  assert.equal(useHandsFreeVoiceStore.getState().panelChoice, null);
  assert.deepEqual(harness.navigationCalls, ["tutor_lessons", "lessons"]);
});

test("with the call off, the guide hands lesson-list commands to the open list first", async (t) => {
  const bridge = await startSession("tutor");
  const voice = useHandsFreeVoiceStore.getState();
  const heard = [];
  const unregister = voice.registerVoiceScreenCommand("tutor_lessons", (text) => {
    heard.push(text);
    return text.includes("second") ? { ok: true, line: "Showing lesson 2." } : null;
  });
  t.after(async () => { unregister(); await voice.stopSession(); });
  await say(bridge, "let me see the second lesson");
  assert.deepEqual(heard, ["let me see the second lesson"]);
  assert.equal(bridge.sent.at(-1)?.response?.metadata?.kind, "screen_command");
  assert.ok(bridge.claims > 0);
  assert.deepEqual(harness.navigationCalls, []);
});

test("on a live call the guide decides every utterance before the partner hears it", async (t) => {
  await startSession("tutor");
  const voice = useHandsFreeVoiceStore.getState();
  harness.screen.voiceActivity = "tutor";
  await voice.yieldToNativeVoiceSurface("tutor");
  const actions = [];
  const unregister = voice.registerVoiceActivity("tutor", (action) => {
    actions.push(action);
    return { ok: true, message: `done ${action}` };
  });
  const classified = [];
  voice.registerGlobalHandlers({
    classifyLiveIntent: async ({ transcript }) => {
      classified.push(transcript);
      return transcript.includes("breather") ? { intent: "pause" } : { intent: "practice" };
    },
  });
  t.after(async () => {
    unregister();
    voice.registerGlobalHandlers({ classifyLiveIntent: undefined });
    await voice.stopSession();
  });

  assert.equal((await voice.decideLiveUtterance("tutor", "Pause.")).line, "done pause");
  assert.equal((await voice.decideLiveUtterance("tutor", "Pausa.")).line, "done pause");
  assert.deepEqual(await voice.decideLiveUtterance("tutor", "Mi abuelo es alto"), { practice: true });
  assert.match((await voice.decideLiveUtterance("tutor", "let me see the lessons")).question, /Tutor lessons/);
  assert.equal(useHandsFreeVoiceStore.getState().panelChoice?.surface, "tutor");
  assert.equal((await voice.decideLiveUtterance("tutor", "can we take a breather, I need a break")).line, "done pause");
  assert.deepEqual(await voice.decideLiveUtterance("tutor", "I take a break at noon"), { practice: true });
  assert.deepEqual(classified, ["can we take a breather, I need a break", "I take a break at noon"]);

  const leaving = await voice.decideLiveUtterance("tutor", "go to flashcards");
  assert.equal(leaving.leftSurface, true);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(actions, ["pause", "pause", "pause", "end"]);
  assert.deepEqual(harness.navigationCalls, ["flashcards"]);
});

test("an open picker gets every utterance; anything else asks again instead of reaching the partner", async (t) => {
  await startSession("tutor");
  const voice = useHandsFreeVoiceStore.getState();
  const unregister = voice.registerVoiceScreenCommand(
    "tutor_lessons",
    (text) => (text.includes("second") ? { ok: true, line: "Showing lesson 2." } : null),
    { fallbackLine: "Say a lesson's number or name." },
  );
  t.after(async () => { unregister(); await voice.stopSession(); });
  assert.equal((await voice.decideLiveUtterance("tutor", "let me see the second lesson")).line, "Showing lesson 2.");
  assert.equal((await voice.decideLiveUtterance("tutor", "I like that one")).line, "Say a lesson's number or name.");
});

test("with the Tutor lessons open, the model's 'lessons' guess never asks which lessons again", async (t) => {
  const bridge = await startSession("tutor");
  const voice = useHandsFreeVoiceStore.getState();
  const unregister = voice.registerVoiceScreenCommand("tutor_lessons", (text) =>
    /tutor lessons/i.test(text) ? { ok: true, line: "The Tutor lessons for B2 are open." } : null);
  t.after(async () => { unregister(); await voice.stopSession(); });
  await emit(bridge, {
    type: "tool.call",
    learnerTranscript: "In Tutor lessons.",
    functionCalls: [{ id: "nav", name: "navigate_app", args: { destination: "tutor_lessons" } }],
  });
  assert.match(bridge.toolResponses.at(-1).response.instruction, /Tutor lessons for B2 are open/);
  await emit(bridge, {
    type: "tool.call",
    learnerTranscript: "show me what lessons there are",
    functionCalls: [{ id: "nav1", name: "navigate_app", args: { destination: "lessons" } }],
  });
  assert.match(bridge.toolResponses.at(-1).response.instruction, /already open/);
  assert.equal(useHandsFreeVoiceStore.getState().panelChoice, null);
  assert.deepEqual(harness.navigationCalls, []);
  await emit(bridge, {
    type: "tool.call",
    learnerTranscript: "take me to the main lessons skill tree",
    functionCalls: [{ id: "nav2", name: "navigate_app", args: { destination: "lessons" } }],
  });
  assert.deepEqual(harness.navigationCalls, ["lessons"]);
});

test("the store knows which speaking screen has a live call", () => {
  const voice = useHandsFreeVoiceStore.getState();
  assert.equal(voice.isSurfaceCallLive("tutor"), false);
  voice.reportSurfaceCall("tutor", true);
  assert.equal(voice.isSurfaceCallLive("tutor"), true);
  voice.reportSurfaceCall("tutor", false);
  assert.equal(voice.isSurfaceCallLive("tutor"), false);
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

test("Hindi call routing distinguishes navigation, the timer, the call, and the voice guide", async (t) => {
  await startSession("conversations", "hi");
  const voice = useHandsFreeVoiceStore.getState();
  harness.screen.voiceActivity = "conversations";
  await voice.yieldToNativeVoiceSurface("conversations");
  const actions = [];
  const classified = [];
  const timer = [];
  const unregister = voice.registerVoiceActivity("conversations", (action) => {
    actions.push(action);
    return { ok: true, message: action };
  });
  voice.registerGlobalHandlers({
    manageSessionTimer: (args) => {
      timer.push(args.action);
      return { ok: true, message: "timer paused" };
    },
    classifyLiveIntent: ({ transcript }) => {
      classified.push(transcript);
      return { intent: "pause" };
    },
  });
  t.after(async () => {
    unregister();
    voice.registerGlobalHandlers({ manageSessionTimer: undefined, classifyLiveIntent: undefined });
    await voice.stopSession();
  });

  assert.equal((await voice.decideLiveUtterance("conversations", "टाइमर रोक दो")).line, "timer paused");
  assert.equal((await voice.decideLiveUtterance("conversations", "कॉल थोड़ी देर के लिए रोक दो")).line, "pause");
  assert.deepEqual(await voice.decideLiveUtterance("conversations", "कॉल मत रोकना"), { practice: true });
  assert.equal((await voice.decideLiveUtterance("conversations", "क्या थोड़ा ब्रेक मिल सकता है")).line, "pause");
  assert.deepEqual(classified, ["क्या थोड़ा ब्रेक मिल सकता है"]);
  assert.deepEqual(timer, ["pause"]);
  assert.deepEqual(actions, ["pause", "pause"]);
  assert.equal((await voice.decideLiveUtterance("conversations", "वॉइस मोड रोक दो")).leftSurface, true);
  assert.equal(useHandsFreeVoiceStore.getState().status, "paused");
  assert.deepEqual(actions, ["pause", "pause", "end"]);
});

test("Hindi Tutor clarification opens the named panel once and accepts a spoken refusal", async (t) => {
  await startSession("tutor", "hi");
  const voice = useHandsFreeVoiceStore.getState();
  t.after(() => voice.stopSession());
  harness.screen.voiceActivity = "tutor";
  await voice.yieldToNativeVoiceSurface("tutor");
  const clarification = await voice.decideLiveUtterance("tutor", "मुझे पाठ दिखाओ");
  assert.match(clarification.question, /Tutor lessons/);
  await voice.decideLiveUtterance("tutor", "पहला वाला");
  assert.deepEqual(harness.navigationCalls, ["tutor_lessons"]);
  await voice.decideLiveUtterance("tutor", "पाठ दिखाओ");
  await voice.decideLiveUtterance("tutor", "नहीं");
  assert.deepEqual(harness.navigationCalls, ["tutor_lessons"]);
  assert.equal(useHandsFreeVoiceStore.getState().panelChoice, null);
});

test("Hindi exercise controls call the active adapter and respect its allowed actions", async (t) => {
  const bridge = await startSession("path", "hi");
  const voice = useHandsFreeVoiceStore.getState();
  const actions = [];
  voice.registerAdapter({
    id: "lesson-vocabulary", courseKind: "learn", itemKey: "sample", priority: 90,
    allowedTools: ["request_hint"],
    handlers: {
      requestHint: () => { actions.push("hint"); return { ok: true, hint: "Sample" }; },
      skipItem: () => { actions.push("skip"); return { ok: true }; },
    },
  });
  t.after(async () => {
    voice.unregisterAdapter("lesson-vocabulary");
    await voice.stopSession();
  });
  await say(bridge, "हिंट दो");
  await say(bridge, "छोड़ दो");
  assert.deepEqual(actions, ["hint"]);
  assert.equal(bridge.claims, 2);
  assert.ok(bridge.sent.some((message) => message.response?.instructions?.includes("unavailable at this step")));
});

test("live call controls and spoken panel choices reach the same handlers across support locales", async () => {
  const phrases = [
    ["en", "start the call", "pause the call", "pause the timer", "open lessons", "the Tutor one"],
    ["es", "inicia esta llamada", "pausa esta llamada", "pausa el temporizador", "abre las lecciones", "el tutor"],
    ["pt", "inicie a chamada", "pause a chamada", "pause o temporizador", "abra as lições", "primeira"],
    ["it", "inizia la chiamata", "metti in pausa la chiamata", "metti in pausa il timer", "apri le lezioni", "prima"],
    ["fr", "démarre l’appel", "mets l’appel en pause", "mets le minuteur en pause", "ouvre les leçons", "première"],
    ["de", "starte den Anruf", "pausiere den Anruf", "pausiere den Timer", "öffne die Lektionen", "erste"],
    ["hi", "कॉल शुरू करो", "कॉल रोक दो", "टाइमर रोक दो", "मुझे पाठ दिखाओ", "पहला वाला"],
    ["ar", "ابدأ المكالمة", "أوقف المكالمة مؤقتا", "أوقف المؤقت مؤقتا", "افتح الدروس", "الأول"],
    ["ja", "通話を始めて", "通話を一時停止して", "タイマーを一時停止して", "レッスンを開いて", "一つ目"],
    ["zh", "开始通话", "暂停通话", "暂停计时器", "打开课程", "第一个"],
  ];
  const voice = useHandsFreeVoiceStore.getState();
  for (const [locale, start, pause, timerPause, open, pick] of phrases) {
    await startSession("tutor", locale);
    harness.screen.voiceActivity = "tutor";
    const callActions = [];
    const timerActions = [];
    const unregister = voice.registerVoiceActivity("tutor", (action) => {
      callActions.push(action);
      return { ok: true, message: action };
    });
    voice.registerGlobalHandlers({
      manageSessionTimer: ({ action }) => { timerActions.push(action); return { ok: true }; },
    });
    try {
      await voice.yieldToNativeVoiceSurface("tutor");
      await voice.decideLiveUtterance("tutor", start);
      await voice.decideLiveUtterance("tutor", pause);
      await voice.decideLiveUtterance("tutor", timerPause);
      assert.match((await voice.decideLiveUtterance("tutor", open)).question, /Tutor lessons/, locale);
      await voice.decideLiveUtterance("tutor", pick);
      assert.deepEqual(callActions, ["start", "pause"], locale);
      assert.deepEqual(timerActions, ["pause"], locale);
      assert.deepEqual(harness.navigationCalls, ["tutor_lessons"], locale);
    } finally {
      unregister();
      voice.registerGlobalHandlers({ manageSessionTimer: undefined });
      await voice.stopSession();
    }
  }
});
