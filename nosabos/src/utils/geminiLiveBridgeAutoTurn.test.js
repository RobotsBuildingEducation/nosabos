import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import { parse } from "@babel/parser";

const source = fs.readFileSync(new URL("./geminiLiveBridge.js", import.meta.url), "utf8");
const ast = parse(source, { sourceType: "module" });

function extractClass(name, dependencies) {
  const node = ast.program.body
    .map((item) => item.declaration || item)
    .find((item) => item.id?.name === name);
  return new Function(
    ...Object.keys(dependencies),
    `${source.slice(node.start, node.end)}; return ${name};`,
  )(...Object.values(dependencies));
}

function createTestBridge(onEvent, { allowAutoTurns = true, settleExerciseToolsWithTranscript = false } = {}) {
  const playedAudio = [];
  const Bridge = extractClass("GeminiLiveRealtimeBridge", {
    VOICE_ROUTE_TRACING_ENABLED: false,
    normalizeGeminiLiveVoice: (v) => v,
    INPUT_SPEECH_HOLD_MS: 1200,
    SESSION_RESPONSE_LIMIT: 4,
    INPUT_ECHO_CANCELLATION: true,
    INPUT_NOISE_SUPPRESSION: true,
    INPUT_AUTO_GAIN_CONTROL: true,
    serverContentFromMessage: (m) =>
      m?.serverContent || (m?.type === "serverContent" ? m : null),
    textFromModelTurn: () => "",
    audioPartsFromModelTurn: (modelTurn) =>
      (Array.isArray(modelTurn?.parts) ? modelTurn.parts : [])
        .map((p) => p?.inlineData)
        .filter((d) => d?.data && /^audio\//i.test(d?.mimeType || "")),
    uid: () => "test_id",
    MANUAL_RESPONSE_START_TIMEOUT_MS: 60_000,
  });
  const bridge = new Bridge({
    voice: "test",
    allowAutoTurns,
    settleExerciseToolsWithTranscript,
    onEvent,
  });
  bridge.readyState = "open";
  bridge.playAudio = (data) => {
    playedAudio.push(data);
  };
  bridge.interruptPlayback = () => {};
  return { bridge, playedAudio };
}

test("late inputTranscription arriving after the first auto-turn modelTurn chunk still finalizes and allows immediate client cancel", async () => {
  const events = [];
  let bridgeRef;
  const { bridge, playedAudio } = createTestBridge((raw) => {
    const parsed = JSON.parse(raw.data);
    events.push(parsed);
    if (
      parsed.type === "conversation.item.input_audio_transcription.completed" &&
      parsed.transcript === "Yes."
    ) {
      // Simulate the hands-free store fast-path canceling the hallucinated auto-turn.
      bridgeRef.send(JSON.stringify({ type: "response.cancel" }));
    }
  });
  bridgeRef = bridge;

  // Frame 1: Gemini starts streaming model audio BEFORE ASR inputTranscription arrives.
  await bridge.handleServerMessage({
    type: "serverContent",
    modelTurn: { parts: [{ inlineData: { mimeType: "audio/pcm", data: "CHUNK_1" } }] },
  });
  assert.equal(playedAudio.length, 1);

  // Frame 2: Late inputTranscription arrives ("Yes.").
  await bridge.handleServerMessage({
    type: "serverContent",
    inputTranscription: { text: "Yes." },
  });

  // Frame 3: Next model audio chunk arrives -> triggers late auto-turn finalization
  // and suppresses remaining hallucinated audio immediately without waiting for turnComplete.
  await bridge.handleServerMessage({
    type: "serverContent",
    modelTurn: { parts: [{ inlineData: { mimeType: "audio/pcm", data: "CHUNK_2_HALLUCINATED" } }] },
  });

  const completed = events.filter(
    (e) => e.type === "conversation.item.input_audio_transcription.completed",
  );
  assert.equal(completed.length, 1);
  assert.equal(completed[0].transcript, "Yes.");
  assert.equal(completed[0].hasModelOutput, true);
  assert.equal(bridge.suppressAutoTurn, true);
  assert.deepEqual(playedAudio, ["CHUNK_1"], "hallucinated audio chunk must be dropped after cancel");

  // Frame 4: turnComplete clears suppressAutoTurn cleanly.
  await bridge.handleServerMessage({
    type: "serverContent",
    turnComplete: true,
  });
  assert.equal(bridge.suppressAutoTurn, false);
});

test("toolCall in allowAutoTurns mode forwards accumulated learnerTranscript before clearing buffer", async () => {
  const events = [];
  const { bridge } = createTestBridge((raw) => {
    events.push(JSON.parse(raw.data));
  });

  await bridge.handleServerMessage({
    type: "serverContent",
    inputTranscription: { text: "Yes" },
  });
  await bridge.handleServerMessage({
    type: "toolCall",
    functionCalls: [{ id: "tc1", name: "next_item", args: {} }],
  });

  const toolEvent = events.find((e) => e.type === "tool.call");
  assert.ok(toolEvent);
  assert.equal(toolEvent.learnerTranscript, "Yes");
  assert.equal(bridge.inputTranscript, "");
});

function fastIntentHold(bridge) {
  bridge.intentToolSettleMs = 5;
  bridge.intentToolMaxWaitMs = 40;
  bridge.toolResponses = [];
  bridge.sendToolResponses = async (responses) => { bridge.toolResponses.push(...responses); };
}
const settle = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));
const navCall = { id: "nav", name: "navigate_app", args: { destination: "conversations" } };

test("Tutor: a navigation tool waits for the learner's final words, which reach the app first", async () => {
  const events = [];
  const { bridge } = createTestBridge((raw) => events.push(JSON.parse(raw.data)), { allowAutoTurns: false });
  fastIntentHold(bridge);
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { text: "pause this" } });
  await bridge.handleServerMessage({ type: "toolCall", functionCalls: [navCall] });
  assert.ok(!events.some((e) => e.type === "tool.call"), "the model's guess is held");
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { text: " conversation" } });
  await settle();
  const transcriptAt = events.findIndex((e) => e.type === "conversation.item.input_audio_transcription.completed");
  const toolAt = events.findIndex((e) => e.type === "tool.call");
  assert.equal(events[transcriptAt].transcript, "pause this conversation");
  assert.ok(transcriptAt < toolAt, "the transcript is handled before the tool call");
  assert.equal(events[toolAt].learnerTranscript, "pause this conversation");
});

test("the guide: a finished transcription releases a held navigation tool immediately", async () => {
  const events = [];
  const { bridge } = createTestBridge((raw) => events.push(JSON.parse(raw.data)));
  fastIntentHold(bridge);
  bridge.intentToolSettleMs = 10_000;
  bridge.intentToolMaxWaitMs = 10_000;
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { text: "go to" } });
  await bridge.handleServerMessage({ type: "toolCall", functionCalls: [navCall] });
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { text: " conversations", finished: true } });
  await settle(5);
  assert.equal(events.find((e) => e.type === "tool.call")?.learnerTranscript, "go to conversations");
});

test("a command the app already handled answers the model's tool call without running it", async () => {
  const events = [];
  let bridgeRef;
  const { bridge } = createTestBridge((raw) => {
    const event = JSON.parse(raw.data);
    events.push(event);
    if (event.type === "conversation.item.input_audio_transcription.completed") bridgeRef.claimLearnerTurn();
  }, { allowAutoTurns: false });
  bridgeRef = bridge;
  fastIntentHold(bridge);
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { text: "start the lesson" } });
  await bridge.handleServerMessage({
    type: "toolCall",
    functionCalls: [{ id: "nav", name: "navigate_app", args: { destination: "lessons" } }],
  });
  await settle();
  assert.ok(!events.some((e) => e.type === "tool.call"));
  assert.equal(bridge.toolResponses.at(-1).response.handledByApp, true);

  // A late call for the same utterance is answered the same way...
  await bridge.handleServerMessage({ type: "toolCall", functionCalls: [navCall] });
  await settle(5);
  assert.ok(!events.some((e) => e.type === "tool.call"));
  assert.equal(bridge.toolResponses.length, 2);

  // ...until the learner says something new.
  bridgeRef = { claimLearnerTurn() {} };
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { text: "take me to flashcards" } });
  await bridge.handleServerMessage({
    type: "toolCall",
    functionCalls: [{ id: "nav2", name: "navigate_app", args: { destination: "flashcards" } }],
  });
  await settle();
  assert.equal(events.find((e) => e.type === "tool.call")?.learnerTranscript, "take me to flashcards");
});

test("a navigation tool after the transcript is final goes straight through with those words", async () => {
  const events = [];
  const { bridge } = createTestBridge((raw) => events.push(JSON.parse(raw.data)));
  fastIntentHold(bridge);
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { text: "open my notes" } });
  await bridge.handleServerMessage({ type: "serverContent", turnComplete: true });
  await bridge.handleServerMessage({ type: "toolCall", functionCalls: [{ id: "n", name: "navigate_app", args: { destination: "notes" } }] });
  assert.equal(events.at(-1).type, "tool.call");
  assert.equal(events.at(-1).learnerTranscript, "open my notes");
});

test("other tool calls are not held", async () => {
  const events = [];
  const { bridge } = createTestBridge((raw) => events.push(JSON.parse(raw.data)), { allowAutoTurns: false });
  fastIntentHold(bridge);
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { text: "hola" } });
  await bridge.handleServerMessage({ type: "toolCall", functionCalls: [{ id: "g", name: "markTurnSuccessful", args: {} }] });
  assert.equal(events.at(-1).type, "tool.call");
  assert.equal(events.at(-1).learnerTranscript, "hola");
  assert.equal(bridge.inputTranscript, "hola");
});

test("Tutor: Gemini's own answer to the learner never rides on the tutor's still-playing line", async () => {
  const events = [];
  const { bridge, playedAudio } = createTestBridge((raw) => events.push(JSON.parse(raw.data)), { allowAutoTurns: false });
  bridge.session = { send: async () => {} };
  bridge.requestResponse("kickoff", { kind: "tutor_kickoff" });
  await bridge.handleServerMessage({ type: "serverContent", modelTurn: { parts: [{ inlineData: { mimeType: "audio/pcm", data: "TUTOR_LINE" } }] } });
  bridge.clearManualResponseStartTimeout(bridge.activeResponse);
  bridge.scheduledSources.add({ stop() {} }); // the line is still playing here
  await bridge.handleServerMessage({ type: "serverContent", turnComplete: true });
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { text: "Pause this conversation." } });
  await bridge.handleServerMessage({ type: "serverContent", modelTurn: { parts: [{ inlineData: { mimeType: "audio/pcm", data: "GEMINI_GUESS" } }] } });
  assert.deepEqual(playedAudio, ["TUTOR_LINE"], "the model's unrequested reply is not played");
  const transcript = events.find((e) => e.type === "conversation.item.input_audio_transcription.completed");
  assert.equal(transcript?.transcript, "Pause this conversation.", "the app hears the learner right away");
  assert.ok(events.findIndex((e) => e.type === "response.done") < events.indexOf(transcript));
});

test("a model guess held before the app handled the words stays dropped when the app replies at once", async () => {
  const events = [];
  let bridgeRef;
  const { bridge } = createTestBridge((raw) => {
    const event = JSON.parse(raw.data);
    events.push(event);
    if (event.type === "conversation.item.input_audio_transcription.completed") {
      // The guide handles it and immediately asks the model to say so.
      bridgeRef.claimLearnerTurn();
      bridgeRef.requestResponse("Say: showing C1.", { kind: "screen_command" });
    }
  });
  bridgeRef = bridge;
  bridge.session = { send: async () => {} };
  fastIntentHold(bridge);
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { text: "move to C1 and let me see" } });
  await bridge.handleServerMessage({
    type: "toolCall",
    functionCalls: [{ id: "lvl", name: "control_app", args: { action: "browse_level", level: "C1" } }],
  });
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { text: " the second lesson", finished: true } });
  await settle();
  assert.ok(!events.some((e) => e.type === "tool.call"), "the model's own level switch never runs");
  assert.equal(bridge.toolResponses.at(-1).response.handledByApp, true);
  assert.equal(bridge.learnerTurnClaimed, false, "the app's own reply may use tools again");
  bridge.clearManualResponseStartTimeout(bridge.pendingResponses[0]);
});

test("localized exercise tools wait for the transcript and a claimed turn declines the duplicate", async () => {
  const events = [];
  const { bridge } = createTestBridge((raw) => {
    const event = JSON.parse(raw.data);
    events.push(event);
    if (event.type === "conversation.item.input_audio_transcription.completed") bridge.claimLearnerTurn();
  }, { settleExerciseToolsWithTranscript: true });
  fastIntentHold(bridge);
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { text: "हिंट" } });
  await bridge.handleServerMessage({ type: "toolCall", functionCalls: [{ id: "hint", name: "request_hint", args: {} }] });
  assert.equal(events.some((event) => event.type === "tool.call"), false);
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { text: " दो", finished: true } });
  await settle();
  assert.equal(events.find((event) => event.type === "conversation.item.input_audio_transcription.completed")?.transcript, "हिंट दो");
  assert.equal(events.some((event) => event.type === "tool.call"), false);
  assert.equal(bridge.toolResponses.find((response) => response.id === "hint")?.response.handledByApp, true);
});

test("claiming a parked localized exercise tool declines it before sending the app reply and plays the reply audio", async () => {
  const wireOrder = [];
  let bridgeRef;
  const { bridge, playedAudio } = createTestBridge((raw) => {
    const event = JSON.parse(raw.data);
    if (event.type === "conversation.item.input_audio_transcription.completed") {
      bridgeRef.claimLearnerTurn();
      bridgeRef.send(JSON.stringify({ type: "response.cancel" }));
      bridgeRef.send(JSON.stringify({
        type: "response.create",
        response: { instructions: "Read hint aloud.", metadata: { kind: "localized_tool_result" } },
      }));
    }
  }, { settleExerciseToolsWithTranscript: true });
  bridgeRef = bridge;
  bridge.session = {
    send: async (prompt) => { wireOrder.push({ op: "send", prompt }); },
    sendFunctionResponses: async (responses) => { wireOrder.push({ op: "toolResponse", responses }); },
  };
  bridge.intentToolSettleMs = 15;
  bridge.intentToolMaxWaitMs = 40;
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { text: "suggerimento" } });
  await bridge.handleServerMessage({ type: "toolCall", functionCalls: [{ id: "h1", name: "request_hint", args: {} }] });
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { text: "", finished: true } });
  await settle();

  assert.deepEqual(wireOrder.map((entry) => entry.op), ["toolResponse", "send"]);
  assert.equal(wireOrder[0].responses[0].response.handledByApp, true);
  assert.equal(bridge.suppressAutoTurn, false);

  await bridge.handleServerMessage({
    type: "serverContent",
    modelTurn: { parts: [{ inlineData: { mimeType: "audio/pcm", data: "HINT_AUDIO" } }] },
    outputTranscription: { text: "Ecco un suggerimento." },
    turnComplete: true,
  });
  assert.deepEqual(playedAudio, ["HINT_AUDIO"]);
  assert.equal(bridge.pendingResponses.length, 0);
});

test("ending a canceled auto reply while a localized command runs does not mute the app reply", { timeout: 2000 }, async (t) => {
  let onHandling, finishAction, onSent;
  const handling = new Promise((resolve) => { onHandling = resolve; });
  const action = new Promise((resolve) => { finishAction = resolve; });
  const sent = new Promise((resolve) => { onSent = resolve; });
  const wireOrder = [];
  const { bridge, playedAudio } = createTestBridge(async (raw) => {
    const event = JSON.parse(raw.data);
    if (event.type !== "conversation.item.input_audio_transcription.completed") return;
    bridge.claimLearnerTurn();
    bridge.send(JSON.stringify({ type: "response.cancel" }));
    onHandling();
    await action;
    bridge.requestResponse("Read the hint.", { kind: "localized_tool_result" });
  }, { settleExerciseToolsWithTranscript: true });
  bridge.session = {
    send: async () => { wireOrder.push("reply"); onSent(); },
    sendFunctionResponses: async () => { wireOrder.push("decline"); },
  };

  t.after(() => {
    for (const response of bridge.pendingResponses) bridge.clearManualResponseStartTimeout(response);
  });
  await bridge.handleServerMessage({
    type: "serverContent",
    modelTurn: { parts: [{ inlineData: { mimeType: "audio/pcm", data: "OLD_START" } }] },
  });
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { text: "suggerimento" } });
  await bridge.handleServerMessage({ type: "toolCall", functionCalls: [{ id: "h1", name: "request_hint", args: {} }] });
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { finished: true } });
  await handling;

  await bridge.handleServerMessage({
    type: "serverContent",
    modelTurn: { parts: [{ inlineData: { mimeType: "audio/pcm", data: "OLD_TAIL" } }] },
    turnComplete: true,
  });
  finishAction();
  await sent;
  assert.deepEqual(wireOrder, ["decline", "reply"]);
  await bridge.handleServerMessage({
    type: "serverContent",
    modelTurn: { parts: [{ inlineData: { mimeType: "audio/pcm", data: "APP_HINT" } }] },
    turnComplete: true,
  });
  assert.deepEqual(playedAudio, ["OLD_START", "APP_HINT"]);
});

test("a tool-only terminal frame does not trigger a second app reply and hints run once per utterance", async () => {
  const events = [];
  const { bridge } = createTestBridge((raw) => events.push(JSON.parse(raw.data)), {
    settleExerciseToolsWithTranscript: true,
  });
  fastIntentHold(bridge);
  const hint = (id) => ({ type: "toolCall", functionCalls: [{ id, name: "request_hint", args: {} }] });
  bridge.localSpeechStartedAt = bridge.clockNow();
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { text: "मुझे एक संकेत दीजिए" } });
  await bridge.handleServerMessage(hint("first"));
  await bridge.handleServerMessage({ type: "serverContent", turnComplete: true });
  await settle();
  const final = events.find((event) => event.type === "conversation.item.input_audio_transcription.completed");
  assert.equal(final?.hasModelOutput, true);
  assert.deepEqual(events.filter((event) => event.type === "tool.call").map((event) => event.functionCalls[0].id), ["first"]);

  await bridge.handleServerMessage(hint("duplicate"));
  assert.equal(bridge.toolResponses[0]?.id, "duplicate");
  assert.equal(bridge.toolResponses[0]?.response.handledByApp, true);

  bridge.localSpeechStartedAt = bridge.clockNow();
  await bridge.handleServerMessage({ type: "serverContent", inputTranscription: { text: "फिर से संकेत दीजिए" } });
  await bridge.handleServerMessage(hint("next-utterance"));
  await bridge.handleServerMessage({ type: "serverContent", turnComplete: true });
  await settle();
  assert.deepEqual(events.filter((event) => event.type === "tool.call").map((event) => event.functionCalls[0].id), ["first", "next-utterance"]);
});
