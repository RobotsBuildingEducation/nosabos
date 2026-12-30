import assert from "node:assert/strict";
import fs from "node:fs";
import test, { after } from "node:test";
import { setImmediate } from "node:timers";
import { parse } from "@babel/parser";
import { openGeminiCall } from "./geminiPracticeCall.js";
import { buildVoiceAppLineResponse, VOICE_PANEL_CLARIFICATION } from "./handsFreeVoice.js";
import { canEnableRealtimeInput } from "./realtimeSessionControls.js";

const settle = () => new Promise((resolve) => setImmediate(resolve));
const listened = () => new Promise((resolve) => setTimeout(resolve, 270));
const ref = (current) => ({ current });
const noop = () => {};
// An open call keeps a timer, which would keep the test run alive.
const opened = [];
after(() => opened.forEach((gemini) => gemini.bridge.close()));

// A pretend Gemini connection that speaks the real one's events, in its order.
function fakeGemini() {
  const gemini = {
    sent: [], gates: [], gain: null, options: null, closed: false,
    bridge: {
      readyState: "open",
      send: (raw) => gemini.sent.push(JSON.parse(raw)),
      close: async () => { gemini.closed = true; gemini.bridge.readyState = "closed"; },
      setOutputGain: (value) => { gemini.gain = value; },
      setInputAudioEnabled: (on) => gemini.gates.push(on),
    },
    connect: async (options) => { gemini.options = options; return gemini.bridge; },
    say: async (data) => { await gemini.options.onEvent({ data: JSON.stringify(data) }); },
    async hears(transcript) {
      await gemini.say({ type: "input_audio_buffer.speech_stopped" });
      await gemini.say({ type: "input_audio_buffer.committed" });
      await gemini.say({ type: "conversation.item.input_audio_transcription.completed", transcript });
    },
    async starts(id, text, kind = "conversation") {
      await gemini.say({ type: "response.created", response: { id, metadata: { kind } } });
      await gemini.say({ type: "response.audio_transcript.delta", response_id: id, delta: text });
    },
    async finishes(id) {
      await gemini.say({ type: "response.output_audio.done", response_id: id });
      await gemini.say({ type: "response.done", response_id: id, response: { id } });
    },
    requests: () => gemini.sent.filter((event) => event.type === "response.create"),
    policy: () => gemini.sent.filter((event) => event.session?.instructions).at(-1).session.instructions,
  };
  opened.push(gemini);
  return gemini;
}

async function openCall(options = {}) {
  const gemini = fakeGemini();
  const events = [];
  const call = await openGeminiCall({
    instructions: "Be a baker.", turnNotes: () => "Goal: buy bread", locales: ["es-MX", "en-US"],
    onEvent: ({ data }) => { events.push(JSON.parse(data)); }, connect: gemini.connect, volume: 0.5,
    voice: "V", classicVoice: "C", ...options,
  });
  return { gemini, call, events, types: () => events.map(({ type }) => type) };
}

test("the call opens with the policy, the learner's voice, volume and languages", async () => {
  const { gemini } = await openCall({ locales: ["es-MX", undefined, "es-MX", "en-US"] });
  assert.equal(gemini.options.initialInstructions, "Be a baker.");
  assert.equal(gemini.options.voice, "V");
  assert.equal(gemini.options.classicVoice, "C");
  assert.deepEqual(gemini.options.inputLanguageCodes, ["es-MX", "en-US"]);
  assert.equal(gemini.gain, 0.5);
});

test("each turn asks for exactly one reply, with this moment's notes", async () => {
  const { gemini, events } = await openCall();
  await gemini.hears("Hola");
  assert.equal(gemini.requests().length, 1);
  assert.match(gemini.requests()[0].response.instructions, /Goal: buy bread/);
  assert.match(gemini.requests()[0].response.instructions, /never read them aloud/);
  assert.equal(gemini.requests()[0].response.metadata.kind, "conversation");
  assert.equal(events.at(-1).transcript, "Hola");
});

test("the learner may speak only after the reply has been heard", async () => {
  const { gemini, types } = await openCall();
  await gemini.hears("Hola");
  await gemini.starts("r1", "¡Buenos días!");
  await gemini.finishes("r1");
  assert.ok(!types().includes("output_audio_buffer.stopped"));
  await listened();
  assert.equal(types().at(-1), "output_audio_buffer.stopped");
});

test("Gemini's next session already knows what was said, and the current policy", async () => {
  const { gemini, call } = await openCall();
  await gemini.hears("Me llamo Ana");
  await gemini.starts("r1", "Encantada, Ana.");
  await gemini.finishes("r1");
  assert.match(gemini.policy(), /Be a baker\.[^]*Me llamo Ana[^]*Encantada, Ana\./);
  call.send(JSON.stringify({ type: "session.update", session: { instructions: "Be a waiter." } }));
  assert.match(gemini.policy(), /Be a waiter\.[^]*Encantada, Ana\./);
  assert.doesNotMatch(gemini.policy(), /baker|interrupted/);
});

test("a line the app speaks through the call isn't part of the conversation", async () => {
  const { gemini, call } = await openCall();
  await gemini.hears("Hola");
  call.send(JSON.stringify(buildVoiceAppLineResponse("Microphone muted.", "en")));
  await gemini.starts("r1", "Microphone muted.", VOICE_PANEL_CLARIFICATION);
  await gemini.finishes("r1");
  assert.match(gemini.policy(), /Hola/);
  assert.doesNotMatch(gemini.policy(), /muted/);
});

test("in Voice-Only Mode only what was meant for the partner is answered and remembered", async () => {
  const { gemini, call } = await openCall({ autoReply: () => false });
  await gemini.hears("mute");
  assert.equal(gemini.requests().length, 0);
  call.send(JSON.stringify(buildVoiceAppLineResponse("Microphone muted.", "en")));
  await gemini.starts("r1", "Microphone muted.", VOICE_PANEL_CLARIFICATION);
  await gemini.finishes("r1");
  await gemini.hears("Quiero pan");
  call.send(JSON.stringify({ type: "response.create" }));
  assert.match(gemini.policy(), /Quiero pan/);
  assert.doesNotMatch(gemini.policy(), /mute/);
  assert.match(gemini.requests().at(-1).response.instructions, /Goal: buy bread/);
});

test("the late end of a sentence is marked, and isn't answered twice", async () => {
  const { gemini, events } = await openCall();
  await gemini.hears("Quiero un café");
  await gemini.hears("con leche");
  assert.equal(gemini.requests().length, 1);
  assert.equal(events.filter(({ type }) => type.endsWith("speech_stopped")).length, 1);
  assert.deepEqual([events.at(-1).transcript, events.at(-1).continues], ["con leche", true]);
});

test("words in an alphabet neither language uses arrive empty but are answered", async () => {
  const { gemini, events } = await openCall();
  await gemini.hears("Меня зовут Анна");
  assert.equal(events.at(-1).transcript, "");
  assert.equal(gemini.requests().length, 1);
});

test("a reply that never comes gives the turn back", async () => {
  const { gemini, types } = await openCall();
  await gemini.hears("Hola");
  await gemini.say({ type: "response.canceled", response_id: "r1", response: { id: "r1" } });
  assert.deepEqual(types().slice(-2), ["response.canceled", "output_audio_buffer.stopped"]);
  await gemini.hears("¿Me oyes?");
  assert.equal(gemini.requests().length, 2);
});

test("talking over the partner starts a new turn and is remembered as interrupted", async () => {
  const { gemini } = await openCall();
  await gemini.hears("Hola");
  await gemini.starts("r1", "Hola, ¿cómo");
  await gemini.say({ type: "input_audio_buffer.barge_in" });
  await gemini.hears("Espera");
  assert.equal(gemini.requests().length, 2);
  await gemini.finishes("r1");
  assert.match(gemini.policy(), /"interrupted":true/);
});

test("a forgotten call ends by itself, even when a TV or a fan is never silent", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { gemini, types } = await openCall();
  const noise = async (seconds) => {
    for (let i = 0; i < seconds; i += 1) {
      t.mock.timers.tick(1000);
      await gemini.say({ type: "input_audio_buffer.local_speech_active" });
    }
  };
  await noise(110);
  await gemini.hears("Hola"); // someone is there: the two minutes start over
  await noise(110);
  assert.equal(gemini.closed, false);
  await noise(11);
  assert.equal(gemini.closed, true);
  assert.equal(types().filter((type) => type === "session.closed").length, 1);
});

test("hanging up leaves no timer that could close or announce anything later", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { gemini, call, types } = await openCall();
  await call.close();
  await gemini.say({ type: "response.done", response_id: "late" });
  t.mock.timers.tick(300000);
  assert.ok(!types().includes("session.closed"));
});

test("closing the call drops the pending 'you may speak'", async () => {
  const { gemini, call, types } = await openCall();
  await gemini.hears("Hola");
  await gemini.starts("r1", "¡Hola!");
  await gemini.finishes("r1");
  await call.close();
  await listened();
  assert.equal(gemini.closed, true);
  assert.ok(!types().includes("output_audio_buffer.stopped"));
});

/* ---- The screens' own handlers on top of a real call layer ---- */

function screenFunctions(file, wanted) {
  const source = fs.readFileSync(new URL(`../components/${file}`, import.meta.url), "utf8");
  const found = new Map();
  (function visit(node) {
    if (!node || typeof node !== "object") return;
    if (node.type === "FunctionDeclaration" && wanted.includes(node.id?.name)) {
      found.set(node.id.name, source.slice(node.start, node.end));
    }
    if (node.type === "VariableDeclarator" && wanted.includes(node.id?.name)) {
      const init = node.init?.callee?.name === "useCallback" ? node.init.arguments[0] : node.init;
      found.set(node.id.name, `const ${node.id.name} = ${source.slice(init.start, init.end)};`);
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(visit);
      else if (value && typeof value === "object") visit(value);
    }
  })(parse(source, { sourceType: "module", plugins: ["jsx"] }));
  return (deps) => new Function(...Object.keys(deps), wanted.map((name) => {
    assert.ok(found.has(name), `Missing ${file} ${name}`);
    return found.get(name);
  }).join("\n") + `\nreturn {${wanted.join(",")}};`)(...Object.values(deps));
}

const CALL_FUNCTIONS = [
  "handleRealtimeEvent", "ensureMessageForResponse", "pushMessage", "updateMessage", "extractResponseOutputText",
  "disableVAD", "enableVAD", "buildTurnDetectionConfig", "buildRealtimeVadSession", "setLocalMicEnabled",
  "setAssistantInputLocked", "scheduleAutoStop", "clearAutoStopTimer",
];

async function screen(file, extra = [], more = {}) {
  const gemini = fakeGemini();
  const state = { events: [], hungUp: 0, graded: [], saved: [] };
  const track = { enabled: true };
  let id = 0;
  const deps = {
    canEnableRealtimeInput, openGeminiCall, AUTO_DISCONNECT_MS: 15000, VOICE_PANEL_CLARIFICATION,
    status: "connected", targetLang: "es", supportLang: "en",
    connectionEpochRef: ref(1), isPausedRef: ref(false), isMutedRef: ref(false), aliveRef: ref(true), isIdleRef: ref(true),
    assistantInputLockedRef: ref(false), micSenderRef: ref(null), pcRef: ref(null), dcRef: ref(null),
    localRef: ref({ getAudioTracks: () => [track] }), autoStopTimerRef: ref(null), starterTtsDuckRef: ref(null),
    messagesRef: ref([]), respToMsg: ref(new Map()), streamBuffersRef: ref(new Map()), replayRidSetRef: ref(new Set()),
    appLineRidRef: ref(null), lastTranscriptRef: ref({ text: "", ts: 0 }), lastUserMessageIdRef: ref(null),
    targetLangRef: ref("es"), supportLangRef: ref("en"), uid: () => `m${++id}`,
    setUiState: (value) => { state.ui = value; }, setMood: noop, setErr: noop, scheduleStreamFlush: noop,
    logAnalyticsEvent: noop, trackEvent: (name, fields) => { state.events.push([name, fields]); }, startRecordingForRid: noop, finishRecordingForRid: noop,
    isHandsFreeBargeInActive: () => false, useHandsFreeVoiceStore: { getState: () => ({ active: false }) },
    persistUserTurn: async (text) => { state.saved.push(text); },
    evaluateAndMaybeAdvanceGoal: async (text) => { state.graded.push(text); },
    stop: async () => { state.hungUp += 1; }, setTimeout: () => ++id, clearTimeout: noop,
    ...more,
  };
  deps.setMessages = (change) => { deps.messagesRef.current = change(deps.messagesRef.current); };
  const api = screenFunctions(file, [...CALL_FUNCTIONS.filter((name) => !(name in more)), ...extra])(deps);
  const call = await openGeminiCall({ connect: gemini.connect, locales: ["es-MX", "en-US"], onEvent: api.handleRealtimeEvent });
  deps.dcRef.current = call;
  return {
    gemini, state, deps, track, api,
    said: () => deps.messagesRef.current.map((m) => [m.role, `${m.textFinal || ""}${m.textStream || ""}`]),
  };
}

test("Chat: a whole turn, in order, with the mic shut until the reply was heard", async () => {
  const chat = await screen("RealTimeTest.jsx");
  await chat.gemini.hears("Quiero pan");
  assert.equal(chat.gemini.requests().length, 1);
  assert.equal(chat.track.enabled, false);
  assert.equal(chat.gemini.gates.at(-1), false);
  assert.equal(chat.deps.isIdleRef.current, false, "pausing now would bring the reply back");
  await chat.gemini.starts("r1", "¿Cuánto pan?");
  assert.equal(chat.state.ui, "speaking");
  await chat.gemini.finishes("r1");
  assert.equal(chat.track.enabled, false);
  await listened();
  assert.equal(chat.track.enabled, true);
  assert.equal(chat.state.ui, "listening");
  assert.deepEqual(chat.said(), [["user", "Quiero pan"], ["assistant", "¿Cuánto pan?"]]);
  assert.deepEqual(chat.state.graded, ["Quiero pan"]);
  assert.deepEqual(chat.state.saved, ["Quiero pan"]);
  const [user, partner] = chat.deps.messagesRef.current;
  assert.ok(user.ts <= partner.ts, "the question is listed before its answer");
});

test("Chat: the late end of a sentence joins its bubble and is graded once", async () => {
  const chat = await screen("RealTimeTest.jsx");
  await chat.gemini.hears("Quiero un café");
  await settle();
  await chat.gemini.hears("con leche");
  assert.deepEqual(chat.said(), [["user", "Quiero un café con leche"]]);
  assert.equal(chat.state.graded.length, 1);
});

test("Chat: a reply that never comes, and Gemini closing the call", async () => {
  const chat = await screen("RealTimeTest.jsx");
  await chat.gemini.hears("Hola");
  await chat.gemini.say({ type: "response.canceled", response_id: "r1", response: { id: "r1" } });
  assert.equal(chat.track.enabled, true);
  assert.equal(chat.state.ui, "listening");
  await chat.gemini.say({ type: "session.closed" });
  assert.equal(chat.state.hungUp, 1);
  assert.deepEqual(chat.state.events, [["voice_problem", { surface: "chat", problem: "dropped" }]]);
});

function placementTest() {
  let now = 100000;
  return screen("ProficiencyTest.jsx", ["extractTranscriptConfidence"], {
    pauseMs: 800, NOT_AN_ANSWER_MS: 4000, Date: { now: () => now },
    pendingUserMsgRef: ref(null), lastUserMsgRef: ref(null), speechTurnsRef: ref([]), currentSpeechTurnRef: ref(null),
    startSpeechSampling: noop, stopSpeechSampling: noop,
  }).then((placement) => Object.assign(placement, {
    wait: (ms) => { now += ms; },
    turns: placement.deps.speechTurnsRef,
    // The sampler notices the voice while the learner speaks.
    speak(ms) { now += ms; placement.deps.currentSpeechTurnRef.current.lastHeardTs = now; },
  }));
}

test("Placement test: an answer is timed by the voice, not by how fast Gemini replies", async () => {
  const placement = await placementTest();
  await placement.gemini.say({ type: "input_audio_buffer.local_speech_started" });
  placement.speak(3000);
  placement.wait(5000); // a slow connection
  await placement.gemini.hears("Me llamo Ana");
  const [spoken] = placement.turns.current;
  assert.equal(spoken.durationMs, 3800);
  assert.deepEqual(placement.said(), [["user", "Me llamo Ana"]]);
  assert.equal(placement.deps.messagesRef.current[0].pendingTranscript, false);
});

test("Placement test: a pause is the same answer; a noise long before it isn't", async () => {
  const placement = await placementTest();
  await placement.gemini.say({ type: "input_audio_buffer.local_speech_started" }); // a door
  placement.speak(100);
  placement.wait(20000);
  await placement.gemini.say({ type: "input_audio_buffer.local_speech_started" });
  placement.speak(1000);
  placement.wait(1500);
  await placement.gemini.say({ type: "input_audio_buffer.local_speech_started" });
  placement.speak(1000);
  placement.wait(1000);
  await placement.gemini.hears("Vivo en... Madrid");
  const finished = placement.turns.current.filter((turn) => turn.durationMs > 0);
  assert.deepEqual(finished.map((turn) => turn.durationMs), [4300]);
});

test("Placement test: a misheard answer leaves no empty bubble and isn't counted", async () => {
  const placement = await placementTest();
  await placement.gemini.hears("Меня зовут");
  assert.deepEqual(placement.said(), []);
  assert.equal(placement.gemini.requests().length, 1);
});

async function helpChat() {
  const gemini = fakeGemini();
  const state = { messages: [], hungUp: 0, listening: null };
  const deps = {
    realtimeTurnQueueRef: ref([]), realtimeResponseToMessageRef: ref(new Map()), currentAssistantIdRef: ref(null),
    lastUserMessageIdRef: ref(null), realtimeAliveRef: ref(true), realtimeAutoStopTimerRef: ref(null),
    stopRealtimeRef: ref(() => { state.hungUp += 1; }), messageSortOrderRef: ref(0),
    clearRealtimeAutoStopTimer: noop, scheduleRealtimeAutoStop: noop, setTimeout: noop,
    setRealtimeListening: (on) => { state.listening = on; },
    pushMessage: (message) => state.messages.push({ ...message }),
    updateMessageById: (id, change) => {
      state.messages = state.messages.map((message) => (message.id === id ? change(message) : message));
    },
  };
  const api = screenFunctions("HelpChatFab.jsx", [
    "reserveRealtimeTurn", "ensurePendingRealtimeTurn", "findRealtimeTurnAwaitingTranscript",
    "findRealtimeTurnForResponse", "pruneCompletedRealtimeTurns", "ensureRealtimeAssistantMessage", "handleRealtimeEvent",
  ])(deps);
  await openGeminiCall({ connect: gemini.connect, locales: ["en-US", "es-MX"], onEvent: api.handleRealtimeEvent });
  return { gemini, state, deps, said: () => state.messages.map(({ role, text, done }) => [role, text, done]) };
}

test("Help chat: question and answer are paired, and it listens again afterwards", async () => {
  const help = await helpChat();
  await help.gemini.hears("What does pan mean?");
  assert.equal(help.gemini.requests().length, 1);
  assert.equal(help.state.listening, false);
  await help.gemini.starts("r1", "It means bread.");
  await help.gemini.finishes("r1");
  await listened();
  assert.equal(help.state.listening, true);
  assert.deepEqual(help.said(), [["user", "What does pan mean?", true], ["assistant", "It means bread.", true]]);
  assert.deepEqual(help.deps.realtimeTurnQueueRef.current, []);
});

test("Help chat: an unanswered question doesn't take the next one's reply", async () => {
  const help = await helpChat();
  await help.gemini.hears("Hello?");
  await help.gemini.say({ type: "response.canceled", response_id: "r1", response: { id: "r1" } });
  assert.equal(help.state.listening, true);
  assert.deepEqual(help.deps.realtimeTurnQueueRef.current, []);
  await help.gemini.hears("What does pan mean?");
  await help.gemini.starts("r2", "It means bread.");
  await help.gemini.finishes("r2");
  assert.deepEqual(help.said().map(([role, text]) => [role, text]), [
    ["user", "Hello?"], ["user", "What does pan mean?"], ["assistant", "It means bread."],
  ]);
  await help.gemini.say({ type: "session.closed" });
  assert.equal(help.state.hungUp, 1);
});

test("every practice call has the two-minute limit, however it connects", () => {
  for (const name of ["RealTimeTest", "ProficiencyTest", "HelpChatFab", "Conversations"]) {
    const source = fs.readFileSync(new URL(`../components/${name}.jsx`, import.meta.url), "utf8");
    const connects = source.includes("await createGeminiLiveRealtimeBridge(");
    assert.ok(connects ? source.includes("watchForWords(bridge,") : source.includes("await openGeminiCall("), name);
  }
});

test("no screen records or calls through OpenAI or the browser's own recognition", () => {
  const folder = new URL("../components/", import.meta.url);
  for (const file of fs.readdirSync(folder, { recursive: true })) {
    if (!/\.jsx?$/.test(file) || /\.test\./.test(file)) continue;
    const source = fs.readFileSync(new URL(file, folder), "utf8");
    assert.doesNotMatch(source, /RTCPeerConnection|SpeechRecognition|getRealtimeUrl|gpt-4o-mini-transcribe/, file);
  }
});
