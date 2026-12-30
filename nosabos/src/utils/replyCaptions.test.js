import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { parse } from "@babel/parser";

// What the learner reads must be what the voice said: nothing missing, nothing
// twice, nothing from another reply. Gemini sends the words and the voice
// separately, so these run the real bridge and each screen's own handlers
// through every order the pieces can arrive in.

const ref = (current) => ({ current });
const noop = () => {};

function functionsOf(file) {
  const source = fs.readFileSync(new URL(file, import.meta.url), "utf8");
  const found = new Map();
  (function visit(node) {
    if (!node || typeof node !== "object") return;
    if (/^(Function|Class)Declaration$/.test(node.type) && node.id) {
      found.set(node.id.name, source.slice(node.start, node.end));
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(visit);
      else if (value && typeof value === "object") visit(value);
    }
  })(parse(source, { sourceType: "module", plugins: ["jsx"] }));
  return (names, deps) => new Function(...Object.keys(deps), names.map((name) => {
    assert.ok(found.has(name), `Missing ${file} ${name}`);
    return found.get(name);
  }).join("\n") + `\nreturn {${names.join(",")}};`)(...Object.values(deps));
}

const bridgeFunctions = functionsOf("./geminiLiveBridge.js");
const SCREENS = ["Tutor", "Conversations", "RealTimeTest", "ProficiencyTest"];
const screenFunctions = Object.fromEntries(
  SCREENS.map((name) => [name, functionsOf(`../components/${name}.jsx`)]),
);

function createBridge(onEvent) {
  let id = 0;
  const { GeminiLiveRealtimeBridge: Bridge } = bridgeFunctions([
    "GeminiLiveRealtimeBridge", "serverContentFromMessage", "textFromModelTurn", "audioPartsFromModelTurn",
  ], {
    VOICE_ROUTE_TRACING_ENABLED: false, normalizeGeminiLiveVoice: (voice) => voice,
    INPUT_SPEECH_HOLD_MS: 1200, SESSION_RESPONSE_LIMIT: 4, uid: () => `r${++id}`,
    MANUAL_RESPONSE_START_TIMEOUT_MS: 60000, setTimeout: () => 0, clearTimeout: noop,
  });
  const bridge = new Bridge({ voice: "test", inputAudioEnabled: true, sessionResponseLimit: 0, onEvent });
  bridge.readyState = "open";
  bridge.session = { send: async () => {} };
  bridge.playAudio = () => bridge.scheduledSources.add({ stop: noop });
  return bridge;
}

function openScreen(name) {
  let id = 0;
  let frames = [];
  let shown = []; // React's messages; the screen's own ref only catches up on a redraw
  const deps = {
    connectionEpochRef: ref(1), isPausedRef: ref(false), aliveRef: ref(true), isIdleRef: ref(true),
    isMutedRef: ref(false), dcRef: ref(null), respToMsg: ref(new Map()), streamBuffersRef: ref(new Map()),
    messagesRef: ref([]), streamFlushScheduled: ref(false), streamFlushTimerRef: ref(null), idleWaitersRef: ref([]), turnCountRef: ref(0),
    replayRidSetRef: ref(new Set()), ignoredRidSetRef: ref(new Set()), tutorWelcomeRidSetRef: ref(new Set()),
    tutorWorthPromisesRef: ref(new Map()), appLineRidRef: ref(null), voicePanelQuestionRidRef: ref(null),
    responseStartTimeRef: ref(0), assistantSpeakingRef: ref(false), assistantInputLockedRef: ref(false),
    assistantUnlockTimerRef: ref(null), tutorKickoffRetryCountRef: ref(0), pendingUserAudioCommitRef: ref(false),
    selectedTutorLessonRef: ref(null), supportLangRef: ref("en"), targetLangRef: ref("es"),
    gradedTutorQuestionWorthRef: ref(null), currentSpeechTurnRef: ref(null),
    VOICE_PANEL_CLARIFICATION: "voice_panel_clarification", DEFAULT_SUPPORT_LANGUAGE: "en", resolvedSupportLang: "en",
    status: "connected", targetLang: "es", supportLang: "en", uid: () => `m${++id}`, requestAnimationFrame: (draw) => frames.push(draw),
    setTimeout: (draw) => frames.push(draw),
    normalizeSupportLanguage: (lang) => lang, getTutorAdaptiveLevel: () => "A1",
    questionWorthForUser: () => null, assessGeneratedQuestionWorth: async () => null,
    useUserStore: { getState: () => ({ user: null }) },
    useHandsFreeVoiceStore: { getState: () => ({ active: false }) },
  };
  deps.setMessages = (change) => { shown = change(shown); };
  for (const stub of [
    "clearAutoStopTimer", "disableVAD", "setAssistantInputLocked", "setUiState", "setMood", "startRecordingForRid",
    "scheduleAssistantUnlockAfterQuiet", "finishAssistantOutput", "stopRecorderAfterTail", "logAnalyticsEvent",
    "finishRecordingForRid", "refreshOpenAITutorTranscriptionContext", "recoverFromSemanticTutorClosingAct",
    "rememberCallSoFar", "resumeConversationListening", "clearReplyEndTimer", "listenAfterReply", "scheduleAutoStop",
    "stopSpeechSampling", "startSpeechSampling", "enableVAD", "setErr",
  ]) deps[stub] = noop;
  const names = [
    "handleRealtimeEvent", "ensureMessageForResponse", "pushMessage", "updateMessage", "scheduleStreamFlush",
    ...(name === "Tutor" || name === "Conversations" ? ["flushStreamBuffers"] : []),
    name === "Tutor" ? "sanitizeTutorAssistantText" : "extractResponseOutputText",
  ];
  const { handleRealtimeEvent } = screenFunctions[name](names, deps);
  return {
    handle: handleRealtimeEvent,
    redraw() {
      const due = frames;
      frames = [];
      due.forEach((draw) => draw());
      deps.messagesRef.current = shown;
    },
    bubbles: () => shown.map((m) =>
      `${m.textFinal || ""}${m.textStream || ""}`.replace(/\s+/g, " ").trim()),
  };
}

const FIRST = ['¡Muy bien! "Good morning" es para', " el día. Ahora, completa esta", ' frase para la tarde: "Good".'];
const SECOND = ["¡Perfecto! Ahora di", " buenas noches."];

// Every order of the pieces, the end of the reply and the end of the voice in
// which the reply is still open when its last words arrive.
function orders(pieces) {
  const words = pieces.map((_, index) => index);
  const all = [];
  for (let closed = 1; closed <= pieces.length; closed += 1) {
    for (let quiet = 1; quiet <= pieces.length; quiet += 1) {
      if (closed < pieces.length && quiet < pieces.length) continue;
      for (const tail of [["closed", "quiet"], ["quiet", "closed"]]) {
        const order = [];
        for (const index of [...words, pieces.length]) {
          for (const end of tail) if ((end === "closed" ? closed : quiet) === index) order.push(end);
          if (index < pieces.length) order.push(index);
        }
        all.push(order);
      }
    }
  }
  return all;
}

async function speak(bridge, screen, pieces, order, redraws) {
  bridge.requestResponse("Speak", { kind: "turn" });
  const audio = { type: "serverContent", modelTurn: { parts: [{ inlineData: { mimeType: "audio/pcm", data: "AAAA" } }] } };
  await bridge.handleServerMessage(audio);
  for (const [at, step] of order.entries()) {
    if (step === "closed") await bridge.handleServerMessage({ type: "serverContent", turnComplete: true });
    else if (step === "quiet") {
      bridge.scheduledSources.clear();
      bridge.checkAndFinalizeResponse();
    } else await bridge.handleServerMessage({ type: "serverContent", outputTranscription: { text: pieces[step] } });
    if (redraws & (1 << at)) screen.redraw();
  }
  screen.redraw();
}

for (const name of SCREENS) {
  test(`${name}: the bubble holds the whole reply, once, however its pieces arrive`, async () => {
    for (const order of orders(FIRST)) {
      for (let redraws = 0; redraws < 1 << order.length; redraws += 1) {
        const screen = openScreen(name);
        const bridge = createBridge((event) => screen.handle(event));
        const label = `${order.join(" > ")}, redraws ${redraws.toString(2)}`;
        await speak(bridge, screen, FIRST, order, redraws);
        assert.deepEqual(screen.bubbles(), [FIRST.join("")], label);
        // The next reply starts clean and leaves the old one as it was.
        await speak(bridge, screen, SECOND, [0, 1, "closed", "quiet"], redraws);
        assert.deepEqual(screen.bubbles(), [FIRST.join(""), SECOND.join("")], label);
      }
    }
  });

  test(`${name}: a service that also sends the finished text doesn't show it twice`, async () => {
    const said = FIRST.join("");
    for (let redraws = 0; redraws < 8; redraws += 1) {
      const screen = openScreen(name);
      const send = (event) => screen.handle({ data: JSON.stringify(event) });
      await send({ type: "response.created", response: { id: "r1", metadata: { kind: "turn" } } });
      for (const [at, delta] of FIRST.entries()) {
        await send({ type: "response.audio_transcript.delta", response_id: "r1", delta });
        if (redraws & (1 << at)) screen.redraw();
      }
      await send({ type: "response.audio_transcript.done", response_id: "r1", transcript: said });
      await send({ type: "response.done", response_id: "r1", response: { id: "r1" } });
      screen.redraw();
      assert.deepEqual(screen.bubbles(), [said]);
    }
  });
}

test("words that come while the learner can speak are a new turn, not the end of the old reply", async () => {
  const events = [];
  const bridge = createBridge(({ data }) => events.push(JSON.parse(data)));
  bridge.requestResponse("Speak", { kind: "turn" });
  await bridge.handleServerMessage({ type: "serverContent", outputTranscription: { text: "Di hola." }, modelTurn: { parts: [{ inlineData: { mimeType: "audio/pcm", data: "AAAA" } }] } });
  await bridge.handleServerMessage({ type: "serverContent", turnComplete: true });
  bridge.setInputAudioEnabled(true);
  await bridge.handleServerMessage({ type: "serverContent", outputTranscription: { text: "¡Hola!" } });
  assert.deepEqual(
    events.filter((event) => event.type === "response.audio_transcript.delta").map((event) => event.delta),
    ["Di hola."],
  );
  assert.equal(events.at(-1).type, "response.done");
});
