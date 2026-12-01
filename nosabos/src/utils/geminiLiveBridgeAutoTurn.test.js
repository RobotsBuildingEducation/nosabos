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

function createTestBridge(onEvent) {
  const playedAudio = [];
  const Bridge = extractClass("GeminiLiveRealtimeBridge", {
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
  });
  const bridge = new Bridge({
    voice: "test",
    allowAutoTurns: true,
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
