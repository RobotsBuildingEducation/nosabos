import assert from "node:assert/strict";
import test from "node:test";

import {
  DEFAULT_GEMINI_LIVE_INPUT_RMS_THRESHOLD,
  DEFAULT_GEMINI_LIVE_INPUT_SPEECH_HOLD_MS,
  DEFAULT_GEMINI_LIVE_MODEL,
  DEFAULT_GEMINI_LIVE_SESSION_RESPONSE_LIMIT,
  EphemeralLiveSession,
  INPUT_AUTO_GAIN_CONTROL,
  INPUT_ECHO_CANCELLATION,
  INPUT_NOISE_SUPPRESSION,
  INPUT_SILENCE_RMS_THRESHOLD,
  INPUT_SPEECH_HOLD_MS,
  SESSION_RESPONSE_LIMIT,
  buildContextWindowCompression,
  buildEphemeralLiveSetupMessage,
  buildMinimizeThinkingConfig,
  estimateLiveTextTokens,
  buildThinkingPauseInputConfig,
  getPcm16DurationMs,
  getPcm16Rms,
  normalizeRawLiveServerMessage,
  resolveGeminiLiveModel,
  thinkingPauseMsForLevel,
} from "./geminiLiveBridge.js";

test("Gemini Live defaults keep sessions bounded and local activity detection sensitive", () => {
  assert.equal(DEFAULT_GEMINI_LIVE_SESSION_RESPONSE_LIMIT, 4);
  assert.equal(DEFAULT_GEMINI_LIVE_INPUT_RMS_THRESHOLD, 0.006);
  assert.equal(DEFAULT_GEMINI_LIVE_INPUT_SPEECH_HOLD_MS, 1200);

  assert.equal(SESSION_RESPONSE_LIMIT, 4);
  assert.equal(INPUT_SILENCE_RMS_THRESHOLD, 0.006);
  assert.equal(INPUT_SPEECH_HOLD_MS, 1200);

  // Noise suppression and echo cancellation default to enabled
  assert.equal(INPUT_ECHO_CANCELLATION, true);
  assert.equal(INPUT_NOISE_SUPPRESSION, true);
  // Browser auto-gain keeps quiet/distant speech above the local cost gate.
  assert.equal(INPUT_AUTO_GAIN_CONTROL, true);
});

test("getPcm16Rms correctly measures amplitude and distinguishes speech from noise", () => {
  // Empty buffer
  assert.equal(getPcm16Rms(new ArrayBuffer(0)), 0);

  // Pure silence (zeros)
  const silence = new Int16Array(1600);
  assert.equal(getPcm16Rms(silence.buffer), 0);

  // Constant amplitude of 0.5 (16384 in int16)
  const halfAmplitude = new Int16Array(1600);
  halfAmplitude.fill(16384);
  const halfRms = getPcm16Rms(halfAmplitude.buffer);
  assert.ok(Math.abs(halfRms - 0.5) < 0.001);

  // Low ambient room noise (~0.005 RMS) stays below the speech threshold.
  const ambientNoise = new Int16Array(1600);
  const noiseAmp = Math.round(0.005 * 32768); // ~164
  ambientNoise.fill(noiseAmp);
  const ambientRms = getPcm16Rms(ambientNoise.buffer);
  assert.ok(ambientRms < INPUT_SILENCE_RMS_THRESHOLD);

  // Quiet/distant speech that the old 0.015 gate discarded must be forwarded.
  const quietSpeech = new Int16Array(1600);
  const quietSpeechAmp = Math.round(0.008 * 32768);
  quietSpeech.fill(quietSpeechAmp);
  const quietSpeechRms = getPcm16Rms(quietSpeech.buffer);
  assert.ok(quietSpeechRms > INPUT_SILENCE_RMS_THRESHOLD);

  // Conversational speech amplitude (~0.08 RMS) is well above the gate.
  const speechSignal = new Int16Array(1600);
  const speechAmp = Math.round(0.08 * 32768); // ~2621
  speechSignal.fill(speechAmp);
  const speechRms = getPcm16Rms(speechSignal.buffer);
  assert.ok(speechRms > INPUT_SILENCE_RMS_THRESHOLD);
});

test("getPcm16DurationMs accurately computes 16kHz audio sample durations", () => {
  // 16,000 samples at 16kHz = 1,000 ms (1 second)
  const oneSecondSamples = new Int16Array(16000);
  assert.equal(getPcm16DurationMs(oneSecondSamples.buffer), 1000);

  // 160 samples at 16kHz = 10 ms
  const tenMsSamples = new Int16Array(160);
  assert.equal(getPcm16DurationMs(tenMsSamples.buffer), 10);

  // 0 samples = 0 ms
  assert.equal(getPcm16DurationMs(new ArrayBuffer(0)), 0);
});

test("context truncation logic flags reset when session response limit is reached", () => {
  let completedResponses = 0;
  let resetPending = false;

  function simulateResponseDone(limit = SESSION_RESPONSE_LIMIT) {
    completedResponses += 1;
    if (limit > 0 && completedResponses >= limit) {
      resetPending = true;
    }
  }

  // Turn 1, 2, 3: no reset
  simulateResponseDone(4);
  assert.equal(completedResponses, 1);
  assert.equal(resetPending, false);

  simulateResponseDone(4);
  simulateResponseDone(4);
  assert.equal(completedResponses, 3);
  assert.equal(resetPending, false);

  // Turn 4: triggers resetPending
  simulateResponseDone(4);
  assert.equal(completedResponses, 4);
  assert.equal(resetPending, true);
});

test("beginners get a longer end-of-turn pause; advanced learners keep the default", () => {
  assert.equal(thinkingPauseMsForLevel("A1"), 1800);
  assert.equal(thinkingPauseMsForLevel("Pre-A1"), 1800);
  assert.equal(thinkingPauseMsForLevel("A2"), 1400);
  assert.equal(thinkingPauseMsForLevel("B2"), 0);
  // A learner-chosen longer pause wins, capped at 3s; the 1200ms default doesn't count.
  assert.equal(thinkingPauseMsForLevel("B2", 2200), 2200);
  assert.equal(thinkingPauseMsForLevel("B2", 1200), 0);
  assert.equal(thinkingPauseMsForLevel("A1", 9000), 3000);
  assert.equal(buildThinkingPauseInputConfig(0), null);
  assert.deepEqual(buildThinkingPauseInputConfig(1800), {
    automaticActivityDetection: { endOfSpeechSensitivity: "END_SENSITIVITY_LOW", silenceDurationMs: 1800 },
  });
});

test("Gemini Live defaults to gemini-3.8-live on Vertex AI and guards cross-backend model IDs", () => {
  assert.equal(DEFAULT_GEMINI_LIVE_MODEL, "gemini-3.8-live");

  // Vertex AI backend
  assert.equal(resolveGeminiLiveModel("", true), "gemini-3.8-live");
  assert.equal(resolveGeminiLiveModel("gemini-3.8-live", true), "gemini-3.8-live");
  assert.equal(
    resolveGeminiLiveModel("gemini-3.1-flash-live-preview", true),
    "gemini-3.8-live",
  );
  assert.equal(
    resolveGeminiLiveModel("gemini-live-2.5-flash-native-audio", true),
    "gemini-live-2.5-flash-native-audio",
  );

  // Google AI Studio backend
  assert.equal(resolveGeminiLiveModel("", false), "gemini-3.8-live");
  assert.equal(resolveGeminiLiveModel("gemini-3.8-live", false), "gemini-3.8-live");
  assert.equal(
    resolveGeminiLiveModel("gemini-3.1-flash-live-preview", false),
    "gemini-3.1-flash-live-preview",
  );
  assert.equal(
    resolveGeminiLiveModel("gemini-live-2.5-flash-native-audio", false),
    "gemini-3.8-live",
  );
});

test("buildMinimizeThinkingConfig omits thinkingConfig on standard gemini-3.8-live", () => {
  assert.equal(buildMinimizeThinkingConfig("gemini-3.8-live"), null);
  assert.deepEqual(
    buildMinimizeThinkingConfig("gemini-3.8-live-extended-thinking"),
    { thinkingLevel: "low" },
  );
  assert.deepEqual(
    buildMinimizeThinkingConfig("gemini-3.1-flash-live-preview"),
    { thinkingLevel: "minimal" },
  );
  assert.deepEqual(
    buildMinimizeThinkingConfig("gemini-live-2.5-flash-native-audio"),
    { thinkingBudget: 0 },
  );
  // Gemini 4 Live stays in its fast default mode (LOW+ = background reasoning).
  assert.deepEqual(
    buildMinimizeThinkingConfig("gemini-4-live"),
    { thinkingLevel: "minimal" },
  );
});

test("buildEphemeralLiveSetupMessage promotes top-level Live setup fields and formats model", () => {
  const payload = buildEphemeralLiveSetupMessage({
    model: "gemini-3.8-live",
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } } },
      inputAudioTranscription: { languageCodes: ["es-ES"] },
      outputAudioTranscription: {},
      contextWindowCompression: { slidingWindow: {} },
    },
    systemInstruction: "Be a warm Spanish tutor.",
    tools: [{ functionDeclarations: [{ name: "submit_answer" }] }],
    realtimeInputConfig: { automaticActivityDetection: { silenceDurationMs: 1800 } },
  });

  assert.deepEqual(payload, {
    setup: {
      model: "models/gemini-3.8-live",
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } } },
      },
      contextWindowCompression: { slidingWindow: {} },
      tools: [{ functionDeclarations: [{ name: "submit_answer" }] }],
      systemInstruction: { parts: [{ text: "Be a warm Spanish tutor." }] },
      inputAudioTranscription: { languageCodes: ["es-ES"] },
      outputAudioTranscription: {},
      realtimeInputConfig: { automaticActivityDetection: { silenceDurationMs: 1800 } },
    },
  });
});

test("normalizeRawLiveServerMessage preserves usageMetadata on content, tool calls, and standalone frames", () => {
  const usage = { promptTokenCount: 1200, responseTokenCount: 300 };

  assert.deepEqual(
    normalizeRawLiveServerMessage({
      serverContent: { turnComplete: true, outputTranscription: { text: "Hola" } },
      usageMetadata: usage,
    }),
    {
      type: "serverContent",
      turnComplete: true,
      outputTranscription: { text: "Hola" },
      usageMetadata: usage,
    },
  );

  assert.deepEqual(
    normalizeRawLiveServerMessage({
      toolCall: { functionCalls: [{ id: "c1", name: "next_item", args: {} }] },
      usageMetadata: usage,
    }),
    {
      type: "toolCall",
      functionCalls: [{ id: "c1", name: "next_item", args: {} }],
      usageMetadata: usage,
    },
  );

  assert.deepEqual(
    normalizeRawLiveServerMessage({ usageMetadata: usage }),
    { type: "usageMetadata", usageMetadata: usage },
  );
});

test("EphemeralLiveSession completes setup handshake, sends Live frames, and streams messages with usageMetadata", async () => {
  const sockets = [];
  class FakeWebSocket {
    constructor(url) {
      this.url = url;
      this.readyState = 0;
      this.sent = [];
      this.listeners = new Map();
      sockets.push(this);
      queueMicrotask(() => {
        this.readyState = 1;
        this.dispatch("open", {});
      });
    }
    addEventListener(type, fn, opts) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push({ fn, once: Boolean(opts?.once) });
    }
    dispatch(type, event) {
      const list = [...(this.listeners.get(type) || [])];
      for (const entry of list) {
        if (entry.once) {
          this.listeners.set(
            type,
            (this.listeners.get(type) || []).filter((item) => item !== entry),
          );
        }
        entry.fn(event);
      }
    }
    send(data) {
      this.sent.push(JSON.parse(data));
      if (this.sent.length === 1 && this.sent[0].setup) {
        queueMicrotask(() => {
          this.dispatch("message", {
            data: new Blob([JSON.stringify({ setupComplete: {} })]),
          });
        });
      }
    }
    close(code = 1000, reason = "") {
      this.readyState = 3;
      this.dispatch("close", { code, reason });
    }
  }

  const setupMessage = buildEphemeralLiveSetupMessage({
    model: "gemini-3.8-live",
    generationConfig: { responseModalities: ["AUDIO"] },
  });
  const session = new EphemeralLiveSession({
    token: "auth_tokens/tok-xyz",
    wsUrl: "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained",
    setupMessage,
    WebSocketImpl: FakeWebSocket,
  });

  await session.connectionPromise;
  assert.equal(sockets.length, 1);
  assert.equal(
    sockets[0].url,
    "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained?access_token=auth_tokens%2Ftok-xyz",
  );
  assert.deepEqual(sockets[0].sent[0], setupMessage);

  await session.send("Say hola", true);
  await session.sendAudioRealtime({ mimeType: "audio/pcm;rate=16000", data: "AAAA" });
  await session.sendFunctionResponses([{ id: "call-1", name: "next_item", response: { ok: true } }]);

  assert.deepEqual(sockets[0].sent[1], {
    clientContent: {
      turns: [{ role: "user", parts: [{ text: "Say hola" }] }],
      turnComplete: true,
    },
  });
  assert.deepEqual(sockets[0].sent[2], {
    realtimeInput: { audio: { mimeType: "audio/pcm;rate=16000", data: "AAAA" } },
  });
  assert.deepEqual(sockets[0].sent[3], {
    toolResponse: {
      functionResponses: [{ id: "call-1", name: "next_item", response: { ok: true } }],
    },
  });

  sockets[0].dispatch("message", {
    data: JSON.stringify({
      serverContent: { outputTranscription: { text: "¡Hola!" }, turnComplete: true },
      usageMetadata: { promptTokenCount: 500, responseTokenCount: 120 },
    }),
  });
  sockets[0].close(1000, "done");

  const received = [];
  for await (const msg of session.receive()) {
    received.push(msg);
  }
  assert.deepEqual(received, [
    {
      type: "serverContent",
      outputTranscription: { text: "¡Hola!" },
      turnComplete: true,
      usageMetadata: { promptTokenCount: 500, responseTokenCount: 120 },
    },
  ]);
});

test("estimateLiveTextTokens errs high for ASCII and counts other scripts per character", () => {
  assert.equal(estimateLiveTextTokens(""), 0);
  assert.equal(estimateLiveTextTokens("a".repeat(35)), 10);
  assert.equal(estimateLiveTextTokens("日本語"), 3);
});

test("buildContextWindowCompression keeps Google's default for a plain flag", () => {
  assert.equal(buildContextWindowCompression(false), null);
  assert.deepEqual(buildContextWindowCompression(true), { slidingWindow: {} });
  assert.deepEqual(buildContextWindowCompression({}), { slidingWindow: {} });
});

test("buildContextWindowCompression sizes a short-memory window above the setup prefix", () => {
  const systemInstruction = "x".repeat(700); // ≈ 200 tokens
  const tools = [{ functionDeclarations: [{ name: "navigate" }] }];
  const prefix = estimateLiveTextTokens(
    `${systemInstruction}\n${JSON.stringify(tools)}`,
  );
  assert.deepEqual(
    buildContextWindowCompression(
      { conversationTriggerTokens: 3000, conversationTargetTokens: 1000 },
      { systemInstruction, tools },
    ),
    {
      triggerTokens: prefix + 3000,
      slidingWindow: { targetTokens: prefix + 1000 },
    },
  );
  // A target at or above the trigger is dropped so Google's default applies.
  assert.deepEqual(
    buildContextWindowCompression(
      { conversationTriggerTokens: 1000, conversationTargetTokens: 1000 },
      { systemInstruction: "" },
    ),
    { triggerTokens: 1001, slidingWindow: {} },
  );
});
