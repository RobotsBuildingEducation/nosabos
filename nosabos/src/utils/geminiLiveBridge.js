import {
  BackendType,
  getAI,
  getLiveGenerativeModel,
  GoogleAIBackend,
  LiveSession,
  ResponseModality,
  VertexAIBackend,
} from "firebase/ai";

import {
  DEFAULT_GEMINI_LIVE_VOICE,
  getGeminiLiveVoiceForModel,
  geminiLiveModelSupportsLibraryVoices,
  isGeminiLiveLibraryVoice,
  normalizeGeminiLiveVoice,
} from "./geminiLiveVoices.js";
import { getGeminiLiveTokenUrl } from "./proxyEndpoints.js";
import { reportMicAccessFailure, requestMicrophone } from "./micAccess.js";
import { encodeTTSWav, isAudibleSpeech } from "./ttsCacheAudio.js";

// Must be the literal `import.meta.env`: Vite's dev server only injects .env
// values into modules that contain that exact text (`import.meta?.env` was
// silently left empty in dev, so the Live model always fell to the default).
const env = (typeof import.meta !== "undefined" && import.meta.env) || {};
const VOICE_ROUTE_TRACING_ENABLED = import.meta.env?.DEV;

const GEMINI_LIVE_PROVIDER = String(
  env.VITE_GEMINI_LIVE_PROVIDER || "ephemeral",
)
  .trim()
  .toLowerCase();
const GEMINI_LIVE_USES_EPHEMERAL =
  GEMINI_LIVE_PROVIDER === "ephemeral" ||
  GEMINI_LIVE_PROVIDER === "google-ai-ephemeral";
const GEMINI_LIVE_USES_VERTEX = GEMINI_LIVE_PROVIDER === "vertex";
const GEMINI_LIVE_LOCATION = env.VITE_GEMINI_LIVE_LOCATION || "us-central1";
const DEFAULT_EPHEMERAL_WS_URL =
  "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained";

// Support three backends:
// • Ephemeral Token (default): App Check-gated backend mints a single-use,
//   model-locked Gemini Developer API token (v1alpha auth_tokens) so Firebase
//   App Check can stay ENFORCED on Firebase AI Logic while browser Live
//   WebSockets connect directly to Google with full usageMetadata visibility.
// • Vertex AI / Agent Platform: gemini-3.8-live via Firebase AI Logic.
// • Google AI (Developer API): gemini-3.8-live or legacy 3.1 preview via Firebase AI Logic.
export const DEFAULT_GEMINI_LIVE_MODEL = "gemini-3.8-live";

export function resolveGeminiLiveModel(
  configuredModel = "",
  usesVertex = GEMINI_LIVE_USES_VERTEX,
) {
  const trimmed = String(configuredModel || "").trim();
  if (!trimmed) return DEFAULT_GEMINI_LIVE_MODEL;
  // Guard against cross-backend model mismatches (e.g. AI Studio-only 3.1
  // preview configured while using Vertex AI, or Vertex-only 2.5 ID on Google AI).
  if (usesVertex) {
    if (trimmed.includes("3.1") || trimmed.includes("preview-12-2025")) {
      return DEFAULT_GEMINI_LIVE_MODEL;
    }
    return trimmed;
  }
  if (trimmed === "gemini-live-2.5-flash-native-audio") {
    return DEFAULT_GEMINI_LIVE_MODEL;
  }
  return trimmed;
}

const configuredModel =
  (env.VITE_TUTOR_GEMINI_LIVE_MODEL ||
    env.VITE_GEMINI_LIVE_MODEL ||
    "") + "";

const GEMINI_LIVE_MODEL = resolveGeminiLiveModel(
  configuredModel,
  GEMINI_LIVE_USES_VERTEX,
);

// The model a session will actually use: an override is guarded against
// cross-backend mismatches the same way as the env model; empty = env model.
export function getEffectiveGeminiLiveModel(model = "") {
  const trimmed = String(model || "").trim();
  return trimmed
    ? resolveGeminiLiveModel(trimmed, GEMINI_LIVE_USES_VERTEX)
    : GEMINI_LIVE_MODEL;
}

const INPUT_SAMPLE_RATE = 16000;
export const OUTPUT_SAMPLE_RATE = 24000;
export const DEFAULT_GEMINI_LIVE_SESSION_RESPONSE_LIMIT = 4;
export const DEFAULT_GEMINI_LIVE_INPUT_RMS_THRESHOLD = 0.006;
export const DEFAULT_GEMINI_LIVE_INPUT_SPEECH_HOLD_MS = 1200;

const parseEnvNumber = (val, fallback) => {
  if (val === undefined || val === "") return fallback;
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
};

// Cost guardrails: input is muted outside the learner's turn, Tutor auto-closes
// idle sessions, and the bridge periodically resets accumulated session context.
// This threshold only drives local activity notifications; it never filters the
// continuous audio stream expected by Gemini's server-side VAD.
export const INPUT_SILENCE_RMS_THRESHOLD = parseEnvNumber(
  env.VITE_GEMINI_LIVE_INPUT_RMS_THRESHOLD,
  DEFAULT_GEMINI_LIVE_INPUT_RMS_THRESHOLD,
);
export const INPUT_SPEECH_HOLD_MS = parseEnvNumber(
  env.VITE_GEMINI_LIVE_INPUT_SPEECH_HOLD_MS,
  DEFAULT_GEMINI_LIVE_INPUT_SPEECH_HOLD_MS,
);

// Capture tuning: Noise suppression, echo cancellation, and auto-gain default
// ON. Gemini receives the continuous enabled mic stream and performs the real
// VAD; the local RMS threshold is used only to refresh Tutor's inactivity timer.
// All overridable via env (set to "false" to disable) for studio mic or custom setups.
export const INPUT_ECHO_CANCELLATION =
  env.VITE_GEMINI_LIVE_ECHO_CANCELLATION !== "false";
export const INPUT_NOISE_SUPPRESSION =
  env.VITE_GEMINI_LIVE_NOISE_SUPPRESSION !== "false";
export const INPUT_AUTO_GAIN_CONTROL =
  env.VITE_GEMINI_LIVE_AUTO_GAIN_CONTROL !== "false";

// Periodic Live-session resets flush accumulated audio context so multi-turn
// lessons do not suffer quadratic cost compounding. Resetting every 4 turns
// aligns directly with the Tutor's 4-turn continuity window.
export const SESSION_RESPONSE_LIMIT = Math.max(
  0,
  parseEnvNumber(
    env.VITE_GEMINI_LIVE_SESSION_RESPONSE_LIMIT,
    DEFAULT_GEMINI_LIVE_SESSION_RESPONSE_LIMIT,
  ),
);
const MANUAL_RESPONSE_START_TIMEOUT_MS = Math.max(
  5000,
  Number(env.VITE_GEMINI_LIVE_RESPONSE_START_TIMEOUT_MS || 20000),
);

const AUDIO_WORKLET_NAME = "nosabos-gemini-live-audio";
const registeredWorkletContexts = new WeakSet();
const AUDIO_WORKLET_SOURCE = `
class NosabosGeminiLiveAudio extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.targetSampleRate = options.processorOptions.targetSampleRate || 16000;
    this.inputSampleRate = sampleRate;
    this.ratio = this.inputSampleRate / this.targetSampleRate;

    // #2 Anti-aliasing: before decimating to the target rate, low-pass just below the
    // target Nyquist so high-frequency energy does not fold back as aliasing noise
    // (which smears the consonant/vowel cues ASR depends on). RBJ cookbook biquad LPF.
    const cutoff = Math.min(this.targetSampleRate * 0.45, this.inputSampleRate * 0.45);
    const w0 = (2 * Math.PI * cutoff) / this.inputSampleRate;
    const cosw0 = Math.cos(w0);
    const sinw0 = Math.sin(w0);
    const q = 0.707;
    const alpha = sinw0 / (2 * q);
    const a0 = 1 + alpha;
    this.b0 = ((1 - cosw0) / 2) / a0;
    this.b1 = (1 - cosw0) / a0;
    this.b2 = ((1 - cosw0) / 2) / a0;
    this.a1 = (-2 * cosw0) / a0;
    this.a2 = (1 - alpha) / a0;
    this.x1 = 0; this.x2 = 0; this.y1 = 0; this.y2 = 0;

    // Resampler state, carried across render quanta so block boundaries stay smooth.
    this.readPos = 0;
    this.prevSample = 0;

    // Batch resampled PCM into ~80ms chunks (1280 samples @ 16kHz = 12.5 frames/sec)
    // instead of posting every 2.67ms render quantum (~375 WebSocket frames/sec).
    this.chunkSamples = Math.max(320, Math.round((this.targetSampleRate * 80) / 1000));
    this.pending = new Int16Array(this.chunkSamples);
    this.pendingLen = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0] || !input[0].length) return true;
    const pcm = input[0];
    const n = pcm.length;

    // 1) Low-pass the block (biquad state persists across quanta).
    const filtered = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
      const x0 = pcm[i];
      const y0 =
        this.b0 * x0 + this.b1 * this.x1 + this.b2 * this.x2 -
        this.a1 * this.y1 - this.a2 * this.y2;
      this.x2 = this.x1; this.x1 = x0;
      this.y2 = this.y1; this.y1 = y0;
      filtered[i] = y0;
    }

    // 2) Rate-convert with linear interpolation. readPos is fractional and carried
    //    across blocks; a negative index interpolates against the previous block's
    //    last sample so there are no clicks at the boundary.
    const out = [];
    let readPos = this.readPos;
    while (readPos < n - 1) {
      const idx = Math.floor(readPos);
      const frac = readPos - idx;
      const s0 = idx < 0 ? this.prevSample : filtered[idx];
      const s1 = filtered[idx + 1];
      out.push(s0 + (s1 - s0) * frac);
      readPos += this.ratio;
    }
    this.readPos = readPos - n;
    this.prevSample = filtered[n - 1];

    // 3) Float -> Int16 PCM, batched into ~80ms chunks.
    for (let i = 0; i < out.length; i += 1) {
      const s = Math.max(-1, Math.min(1, out[i]));
      this.pending[this.pendingLen] = s < 0 ? s * 32768 : s * 32767;
      this.pendingLen += 1;
      if (this.pendingLen >= this.chunkSamples) {
        const chunk = this.pending;
        this.pending = new Int16Array(this.chunkSamples);
        this.pendingLen = 0;
        this.port.postMessage(chunk.buffer, [chunk.buffer]);
      }
    }
    return true;
  }
}

registerProcessor("${AUDIO_WORKLET_NAME}", NosabosGeminiLiveAudio);
`;

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function toBase64(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

// The live calls' 16 kHz microphone reader, for a recording outside a call.
// Gives back a function that disconnects it.
export async function openMicPcm(ctx, stream, onPcm) {
  if (!registeredWorkletContexts.has(ctx)) {
    const url = URL.createObjectURL(
      new Blob([AUDIO_WORKLET_SOURCE], { type: "application/javascript" }),
    );
    try {
      await ctx.audioWorklet.addModule(url);
      registeredWorkletContexts.add(ctx);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const source = ctx.createMediaStreamSource(stream);
  const reader = new AudioWorkletNode(ctx, AUDIO_WORKLET_NAME, {
    processorOptions: { targetSampleRate: INPUT_SAMPLE_RATE },
  });
  reader.port.onmessage = ({ data }) => {
    if (data?.byteLength) onPcm(data);
  };
  source.connect(reader);
  return () => {
    reader.port.onmessage = null;
    reader.disconnect();
    source.disconnect();
  };
}

function fromBase64(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export function getPcm16Rms(arrayBuffer) {
  const samples = new Int16Array(arrayBuffer);
  if (!samples.length) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const normalized = samples[i] / 32768;
    sum += normalized * normalized;
  }
  return Math.sqrt(sum / samples.length);
}

export function getPcm16DurationMs(arrayBuffer) {
  return (new Int16Array(arrayBuffer).length / INPUT_SAMPLE_RATE) * 1000;
}

export function buildMinimizeThinkingConfig(model = GEMINI_LIVE_MODEL) {
  const id = String(model || "").toLowerCase();
  // Gemini 4 Live: MINIMAL is its fast default. LOW and above switch it into
  // background-reasoning mode (several spoken updates per request), which the
  // one-reply-per-turn bridge doesn't handle.
  if (id.startsWith("gemini-4-live") && !id.includes("translate")) {
    return { thinkingLevel: "minimal" };
  }
  if (id.includes("3.8-live-extended-thinking")) {
    return { thinkingLevel: "low" };
  }
  // Standard gemini-3.8-live does not accept thinkingConfig (thinking is omitted
  // by design for minimal latency).
  if (id.includes("3.8-live")) {
    return null;
  }
  if (id.includes("3.1")) {
    return { thinkingLevel: "minimal" };
  }
  return { thinkingBudget: 0 };
}

// Rough token count for Live setup text (system instruction + tool JSON).
// Deliberately errs high (ASCII ≈ 3.5 chars/token, any other character ≈ 1
// token) so a short-memory window never lands below the fixed setup prefix
// that the sliding window always keeps.
export function estimateLiveTextTokens(text = "") {
  const str = String(text || "");
  let ascii = 0;
  let other = 0;
  for (let i = 0; i < str.length; i += 1) {
    if (str.charCodeAt(i) < 128) ascii += 1;
    else other += 1;
  }
  return Math.ceil(ascii / 3.5) + other;
}

// `enableContextCompression` is either a boolean (Google's default sliding
// window, which only trims near the model's context limit) or a short-memory
// window `{ conversationTriggerTokens, conversationTargetTokens }`. Live
// re-bills the whole context on every turn, so a small window keeps per-turn
// cost flat on long sessions. The docs don't say whether the token counts
// include system instructions/tools, so the estimated setup prefix is added
// on top: if the server counts only turns, the window just keeps a bit more.
export function buildContextWindowCompression(
  option,
  { systemInstruction = null, tools = null } = {},
) {
  if (!option) return null;
  const triggerBudget =
    typeof option === "object"
      ? Math.round(Number(option.conversationTriggerTokens))
      : NaN;
  if (!Number.isFinite(triggerBudget) || triggerBudget <= 0) {
    return { slidingWindow: {} };
  }
  const prefixTokens = estimateLiveTextTokens(
    [
      typeof systemInstruction === "string"
        ? systemInstruction
        : JSON.stringify(systemInstruction || ""),
      tools ? JSON.stringify(tools) : "",
    ].join("\n"),
  );
  const targetBudget = Math.round(Number(option.conversationTargetTokens));
  const slidingWindow = {};
  if (
    Number.isFinite(targetBudget) &&
    targetBudget > 0 &&
    targetBudget < triggerBudget
  ) {
    slidingWindow.targetTokens = prefixTokens + targetBudget;
  }
  return { triggerTokens: prefixTokens + triggerBudget, slidingWindow };
}

function buildLiveGenerationConfig({
  includeTranscriptions = true,
  voice = DEFAULT_GEMINI_LIVE_VOICE,
  classicVoice = DEFAULT_GEMINI_LIVE_VOICE,
  includeSpeechConfig = true,
  inputLanguageCodes = null,
  minimizeThinking = false,
  contextWindowCompression = null,
  model = GEMINI_LIVE_MODEL,
} = {}) {
  const generationConfig = {
    responseModalities: [ResponseModality.AUDIO],
  };

  if (minimizeThinking) {
    const thinkingConfig = buildMinimizeThinkingConfig(model);
    if (thinkingConfig) {
      generationConfig.thinkingConfig = thinkingConfig;
    }
  }

  if (contextWindowCompression) {
    generationConfig.contextWindowCompression = contextWindowCompression;
  }

  if (includeSpeechConfig) {
    generationConfig.speechConfig = {
      voiceConfig: {
        prebuiltVoiceConfig: {
          // Library voices only exist on Gemini 4 Live; older fallback models
          // speak with the learner's backup (classic) voice.
          voiceName: getGeminiLiveVoiceForModel(voice, model, classicVoice),
        },
      },
    };
  }

  if (includeTranscriptions) {
    // Hint the language of the learner's audio (BCP-47, e.g. ["fr-FR"]) so input
    // transcription does not drift to a phonetically close language — the bug where
    // spoken French was transcribed as Italian. This is a hint, not a hard lock.
    // Note: the Firebase AI `AudioTranscriptionConfig` type is empty, but the SDK
    // forwards this object verbatim into the Live `setup` message, so languageCodes
    // reaches the backend at runtime.
    generationConfig.inputAudioTranscription =
      Array.isArray(inputLanguageCodes) && inputLanguageCodes.length
        ? { languageCodes: inputLanguageCodes }
        : {};
    generationConfig.outputAudioTranscription = {};
  }
  return generationConfig;
}

function serverContentFromMessage(message) {
  return (
    message?.serverContent ||
    (message?.type === "serverContent" ? message : null)
  );
}

function textFromModelTurn(modelTurn) {
  const parts = Array.isArray(modelTurn?.parts) ? modelTurn.parts : [];
  return parts
    .map((part) =>
      typeof part?.text === "string" && part?.thought !== true ? part.text : "",
    )
    .filter(Boolean)
    .join(" ");
}

function audioPartsFromModelTurn(modelTurn) {
  const parts = Array.isArray(modelTurn?.parts) ? modelTurn.parts : [];
  return parts
    .map((part) => part?.inlineData)
    .filter(
      (inlineData) =>
        inlineData?.data && /^audio\//i.test(inlineData?.mimeType || ""),
    );
}

async function getGeminiLiveAI() {
  const { app } = await import("../firebaseResources/firebaseResources.js");
  return getAI(app, {
    backend: GEMINI_LIVE_USES_VERTEX
      ? new VertexAIBackend(GEMINI_LIVE_LOCATION)
      : new GoogleAIBackend(),
    useLimitedUseAppCheckTokens: true,
  });
}

/**
 * Server end-of-turn tuning for learners who need more "thinking time": how
 * long a silence must last before Gemini Live treats the turn as finished.
 * Returns 0 for the server default. Beginners pause mid-sentence while they
 * search for words; a longer window stops the tutor from jumping in.
 */
export function thinkingPauseMsForLevel(cefrLevel = "", userPauseMs = null) {
  const level = String(cefrLevel || "").trim().toUpperCase();
  const byLevel = { "PRE-A1": 1800, A1: 1800, A2: 1400 }[level] || 0;
  const user = Number(userPauseMs);
  // Only a learner-chosen pause LONGER than the app default widens the window.
  const fromUser = Number.isFinite(user) && user > DEFAULT_GEMINI_LIVE_INPUT_SPEECH_HOLD_MS ? user : 0;
  const ms = Math.max(byLevel, fromUser);
  return ms ? Math.min(3000, Math.round(ms)) : 0;
}

export function buildThinkingPauseInputConfig(silenceMs = 0) {
  const ms = Number(silenceMs);
  if (!Number.isFinite(ms) || ms <= 0) return null;
  return {
    automaticActivityDetection: {
      endOfSpeechSensitivity: "END_SENSITIVITY_LOW",
      silenceDurationMs: Math.round(ms),
    },
  };
}

// The Firebase SDK's LiveGenerativeModel.connect() doesn't forward
// `realtimeInputConfig`, so when a session asks for a longer end-of-turn
// silence we build the identical setup message with it added. Guarded: if the
// SDK internals change or the backend rejects the field, the caller falls back
// to the stock connect() and remembers not to try again this page load.
let realtimeInputConfigUnsupported = false;

async function connectWithRealtimeInputConfig(liveModel, realtimeInputConfig) {
  const settings = liveModel?._apiSettings;
  if (
    !realtimeInputConfig ||
    typeof LiveSession !== "function" ||
    !settings?.project ||
    !liveModel?.model
  ) {
    return null;
  }
  const fullModelPath =
    settings.backend?.backendType === BackendType.GOOGLE_AI
      ? `projects/${settings.project}/${liveModel.model}`
      : `projects/${settings.project}/locations/${settings.location}/${liveModel.model}`;
  const {
    inputAudioTranscription,
    outputAudioTranscription,
    ...generationConfig
  } = liveModel.generationConfig || {};
  const contextWindowCompression = generationConfig.contextWindowCompression;
  delete generationConfig.contextWindowCompression;
  const session = new LiveSession(
    {
      setup: {
        model: fullModelPath,
        generationConfig,
        contextWindowCompression,
        tools: liveModel.tools,
        toolConfig: liveModel.toolConfig,
        systemInstruction: liveModel.systemInstruction,
        inputAudioTranscription,
        outputAudioTranscription,
        realtimeInputConfig,
      },
    },
    settings,
    undefined,
    liveModel._webSocketHandler,
  );
  await session.connectionPromise;
  return session;
}

export function buildEphemeralLiveSetupMessage({
  model = GEMINI_LIVE_MODEL,
  generationConfig = {},
  tools = null,
  systemInstruction = null,
  realtimeInputConfig = null,
} = {}) {
  const {
    inputAudioTranscription,
    outputAudioTranscription,
    contextWindowCompression,
    ...restGenerationConfig
  } = generationConfig || {};

  const normalizedModel = String(model || DEFAULT_GEMINI_LIVE_MODEL)
    .trim()
    .replace(/^models\//, "");
  const setup = {
    model: `models/${normalizedModel}`,
    generationConfig: restGenerationConfig,
  };

  if (contextWindowCompression !== undefined) {
    setup.contextWindowCompression = contextWindowCompression;
  }
  if (Array.isArray(tools) && tools.length) {
    setup.tools = tools;
  }
  if (typeof systemInstruction === "string" && systemInstruction.trim()) {
    setup.systemInstruction = {
      parts: [{ text: systemInstruction }],
    };
  } else if (systemInstruction && typeof systemInstruction === "object") {
    setup.systemInstruction = systemInstruction;
  }
  if (inputAudioTranscription !== undefined) {
    setup.inputAudioTranscription = inputAudioTranscription;
  }
  if (outputAudioTranscription !== undefined) {
    setup.outputAudioTranscription = outputAudioTranscription;
  }
  if (realtimeInputConfig) {
    setup.realtimeInputConfig = realtimeInputConfig;
  }

  return { setup };
}

export function normalizeRawLiveServerMessage(raw) {
  if (!raw || typeof raw !== "object") return null;
  const usage =
    raw.usageMetadata && typeof raw.usageMetadata === "object"
      ? { usageMetadata: raw.usageMetadata }
      : {};
  if ("serverContent" in raw && raw.serverContent) {
    return { type: "serverContent", ...raw.serverContent, ...usage };
  }
  if ("toolCall" in raw && raw.toolCall) {
    return { type: "toolCall", ...raw.toolCall, ...usage };
  }
  if ("toolCallCancellation" in raw && raw.toolCallCancellation) {
    return {
      type: "toolCallCancellation",
      ...raw.toolCallCancellation,
      ...usage,
    };
  }
  if ("goAway" in raw && raw.goAway) {
    return { type: "goAway", ...raw.goAway, ...usage };
  }
  if ("sessionResumptionUpdate" in raw && raw.sessionResumptionUpdate) {
    return {
      type: "sessionResumptionUpdate",
      ...raw.sessionResumptionUpdate,
      ...usage,
    };
  }
  if (usage.usageMetadata) {
    return { type: "usageMetadata", ...usage };
  }
  return null;
}

async function decodeWebSocketPayload(data) {
  if (typeof data === "string") return data;
  if (typeof Blob !== "undefined" && data instanceof Blob) {
    return data.text();
  }
  if (data instanceof ArrayBuffer) {
    return new TextDecoder().decode(new Uint8Array(data));
  }
  if (ArrayBuffer.isView(data)) {
    return new TextDecoder().decode(data);
  }
  return String(data ?? "");
}

export class EphemeralLiveSession {
  constructor({
    token,
    wsUrl = DEFAULT_EPHEMERAL_WS_URL,
    setupMessage,
    signal = null,
    WebSocketImpl = typeof WebSocket !== "undefined" ? WebSocket : null,
  }) {
    if (typeof WebSocketImpl !== "function") {
      throw new Error("WebSocket is not supported in this environment.");
    }
    this.token = token;
    this.wsUrl = wsUrl || DEFAULT_EPHEMERAL_WS_URL;
    this.setupMessage = setupMessage;
    this.signal = signal;
    this.WebSocketImpl = WebSocketImpl;
    this.ws = null;
    this.isClosed = false;
    this.rawQueue = [];
    this.queueWaiter = null;
    this.streamDone = false;
    this.connectionPromise = this._connect();
  }

  _enqueueRaw(data) {
    if (this.queueWaiter) {
      const resolve = this.queueWaiter;
      this.queueWaiter = null;
      resolve({ value: data, done: false });
    } else {
      this.rawQueue.push(data);
    }
  }

  _endQueue() {
    this.streamDone = true;
    if (this.queueWaiter) {
      const resolve = this.queueWaiter;
      this.queueWaiter = null;
      resolve({ value: undefined, done: true });
    }
  }

  _nextRaw() {
    if (this.rawQueue.length > 0) {
      return Promise.resolve({ value: this.rawQueue.shift(), done: false });
    }
    if (this.streamDone) {
      return Promise.resolve({ value: undefined, done: true });
    }
    return new Promise((resolve) => {
      this.queueWaiter = resolve;
    });
  }

  async _connect() {
    this.signal?.throwIfAborted();
    const sep = this.wsUrl.includes("?") ? "&" : "?";
    const fullUrl = `${this.wsUrl}${sep}access_token=${encodeURIComponent(this.token)}`;
    const ws = new this.WebSocketImpl(fullUrl);
    this.ws = ws;

    let closeInfo = null;
    const onAbort = () => {
      void this.close();
    };
    this.signal?.addEventListener("abort", onAbort, { once: true });

    try {
      await new Promise((resolve, reject) => {
        let settled = false;
        const finish = (fn, arg) => {
          if (settled) return;
          settled = true;
          fn(arg);
        };
        ws.addEventListener("message", (event) => {
          this._enqueueRaw(event.data);
        });
        ws.addEventListener(
          "open",
          () => finish(resolve),
          { once: true },
        );
        ws.addEventListener(
          "error",
          () =>
            finish(
              reject,
              new Error("Failed to open Gemini Live WebSocket connection."),
            ),
          { once: true },
        );
        ws.addEventListener(
          "close",
          (event) => {
            closeInfo = {
              code: event?.code,
              reason: event?.reason || "",
            };
            this.isClosed = true;
            this._endQueue();
            finish(
              reject,
              new Error(
                `Gemini Live WebSocket closed before handshake (${closeInfo.code ?? "unknown"})${closeInfo.reason ? `: ${closeInfo.reason}` : ""}.`,
              ),
            );
          },
          { once: true },
        );
      });

      this.signal?.throwIfAborted();
      ws.send(JSON.stringify(this.setupMessage));

      const first = await this._nextRaw();
      if (first.done) {
        const suffix = closeInfo
          ? ` (${closeInfo.code ?? "unknown"}${closeInfo.reason ? `: ${closeInfo.reason}` : ""})`
          : "";
        throw new Error(
          `Gemini Live handshake failed: server did not send setupComplete${suffix}.`,
        );
      }
      const firstText = await decodeWebSocketPayload(first.value);
      let firstMessage = null;
      try {
        firstMessage = JSON.parse(firstText);
      } catch {
        firstMessage = null;
      }
      if (
        !firstMessage ||
        typeof firstMessage !== "object" ||
        !("setupComplete" in firstMessage)
      ) {
        await this.close();
        throw new Error(
          "Gemini Live handshake failed: server did not respond with setupComplete.",
        );
      }
    } catch (error) {
      await this.close();
      throw error;
    } finally {
      this.signal?.removeEventListener("abort", onAbort);
    }
  }

  _sendJson(payload) {
    if (this.isClosed || !this.ws || this.ws.readyState !== 1) {
      throw new Error("Gemini Live session is closed.");
    }
    this.ws.send(JSON.stringify(payload));
  }

  async send(request, turnComplete = false) {
    let turns = [];
    if (typeof request === "string") {
      turns = [{ role: "user", parts: [{ text: request }] }];
    } else if (Array.isArray(request)) {
      turns = request;
    } else if (request && typeof request === "object") {
      turns = [request];
    }
    this._sendJson({
      clientContent: {
        ...(turns.length ? { turns } : {}),
        turnComplete: Boolean(turnComplete),
      },
    });
  }

  async sendAudioRealtime(blob) {
    this._sendJson({
      realtimeInput: {
        audio: blob,
      },
    });
  }

  async sendFunctionResponses(functionResponses) {
    this._sendJson({
      toolResponse: {
        functionResponses,
      },
    });
  }

  async *receive() {
    while (true) {
      const next = await this._nextRaw();
      if (next.done) break;
      const text = await decodeWebSocketPayload(next.value);
      if (!text) continue;
      let raw;
      try {
        raw = JSON.parse(text);
      } catch {
        continue;
      }
      const normalized = normalizeRawLiveServerMessage(raw);
      if (normalized) {
        yield normalized;
      }
    }
  }

  async close() {
    if (this.isClosed) return;
    this.isClosed = true;
    this._endQueue();
    try {
      if (this.ws && this.ws.readyState < 2) {
        this.ws.close(1000, "Client closed session");
      }
    } catch {
      // Ignore already-closed WebSocket errors.
    }
  }
}

async function fetchEphemeralLiveToken({
  model = GEMINI_LIVE_MODEL,
  signal = null,
} = {}) {
  const { appCheckFetch } = await import(
    "../firebaseResources/firebaseResources.js"
  );
  signal?.throwIfAborted();
  const tokenUrl = getGeminiLiveTokenUrl();
  let response;
  try {
    response = await appCheckFetch(tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ model }),
      signal,
    });
  } catch (error) {
    signal?.throwIfAborted();
    const wrapped = new Error(
      `Could not reach Gemini Live token endpoint: ${error?.message || error}`,
    );
    wrapped.isTokenError = true;
    throw wrapped;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.token) {
    const message =
      data?.error ||
      `Gemini Live token request failed (${response.status}).`;
    const err = new Error(message);
    err.status = response.status;
    err.isTokenError = true;
    throw err;
  }
  return {
    token: data.token,
    model: data.model || model,
    wsUrl: data.wsUrl || DEFAULT_EPHEMERAL_WS_URL,
  };
}

// An access pass fetched before the learner taps a speech button, so the tap
// doesn't wait for one. Only ever the pass: Google caps how many sessions the
// whole app may have open and closes silent ones, so no connection is opened
// ahead of time. One is kept, used once, and replaced only when asked.
const PASS_FRESH_MS = 100 * 1000; // The Worker's passes last 2 minutes.
const PASS_RETRY_MS = 30 * 1000;
let sparePass = null; // { model, promise, until, failed }

export function prepareGeminiLivePass() {
  if (!GEMINI_LIVE_USES_EPHEMERAL) return;
  const model = getEffectiveGeminiLiveModel(getActiveGeminiLiveModel());
  if (sparePass?.model === model && Date.now() < sparePass.until) return;
  const pass = {
    model,
    promise: fetchEphemeralLiveToken({ model }),
    until: Date.now() + PASS_FRESH_MS,
    failed: false,
  };
  pass.promise.catch(() => {
    // Stays as a marker, so a failing endpoint isn't asked again on every tap.
    pass.failed = true;
    pass.until = Date.now() + PASS_RETRY_MS;
  });
  sparePass = pass;
}

function takeSparePass(model) {
  const pass = sparePass;
  if (!pass || pass.failed || pass.model !== model || Date.now() >= pass.until) {
    return null;
  }
  sparePass = null;
  return pass.promise;
}

async function connectEphemeralLiveSession({
  signal = null,
  configs = [],
  tools = null,
  systemInstruction = null,
  realtimeInputConfig = null,
  useSparePass = false,
  model: requestedModel = GEMINI_LIVE_MODEL,
} = {}) {
  let firstError = null;
  for (let i = 0; i < configs.length; i += 1) {
    const config = configs[i];
    signal?.throwIfAborted();

    const connectWithPass = async ({ token, model, wsUrl }, inputConfig) => {
      signal?.throwIfAborted();
      const setupMessage = buildEphemeralLiveSetupMessage({
        model,
        generationConfig: config,
        tools,
        systemInstruction,
        realtimeInputConfig: inputConfig,
      });
      const session = new EphemeralLiveSession({
        token,
        wsUrl,
        setupMessage,
        signal,
      });
      await session.connectionPromise;
      if (signal?.aborted) {
        await session.close();
        signal.throwIfAborted();
      }
      return session;
    };
    const tryConnect = async (inputConfig) => {
      const spare = useSparePass ? takeSparePass(requestedModel) : null;
      if (spare) {
        try {
          return await connectWithPass(await spare, inputConfig);
        } catch {
          // It may have expired on the way: a fresh one settles whether the
          // setup itself is at fault.
          signal?.throwIfAborted();
        }
      }
      return connectWithPass(
        await fetchEphemeralLiveToken({ model: requestedModel, signal }),
        inputConfig,
      );
    };

    try {
      let session = null;
      let triedRealtimeInputConfig = false;
      if (realtimeInputConfig && !realtimeInputConfigUnsupported) {
        triedRealtimeInputConfig = true;
        try {
          session = await tryConnect(realtimeInputConfig);
        } catch (error) {
          signal?.throwIfAborted();
          if (error?.isTokenError) throw error;
          console.warn(
            "[gemini-live] longer end-of-turn pause unavailable; retrying with default turn detection:",
            error,
          );
          session = null;
        }
      }
      if (!session) {
        session = await tryConnect(null);
        if (triedRealtimeInputConfig) {
          realtimeInputConfigUnsupported = true;
        }
      }
      if (i > 0) {
        console.warn(
          `[gemini-live] connected using fallback setup config #${i + 1}`,
        );
      }
      return session;
    } catch (error) {
      signal?.throwIfAborted();
      if (error?.isTokenError) {
        console.error("[gemini-live] ephemeral token mint failed:", error);
        throw error;
      }
      console.warn(
        `[gemini-live] setup config #${i + 1} rejected, trying next fallback:`,
        error?.message || error,
      );
      firstError ||= error;
    }
  }

  console.error(
    "[gemini-live] connectLiveSession failed across all ephemeral configs:",
    firstError,
  );
  throw firstError || new Error("Could not connect to Gemini Live.");
}

// Models tried in order when the preferred one (e.g. a preview Live model)
// can't connect — rate limited, retired, or not on the token allowlist.
// Gemini 4 Live first (2nd-best code-switching by ear), then 3.8 Live as the
// last resort. Override with VITE_GEMINI_LIVE_FALLBACK_MODELS (comma list).
const GEMINI_LIVE_FALLBACK_MODELS = String(
  env.VITE_GEMINI_LIVE_FALLBACK_MODELS ||
    env.VITE_GEMINI_LIVE_FALLBACK_MODEL ||
    `gemini-4-live,${DEFAULT_GEMINI_LIVE_MODEL}`,
)
  .split(",")
  .map((model) => model.trim())
  .filter(Boolean)
  .map((model) => resolveGeminiLiveModel(model, GEMINI_LIVE_USES_VERTEX));
const LIVE_MODEL_SKIP_AFTER_FAILURE_MS = 5 * 60 * 1000;
const liveModelFailedAt = new Map();

// The model sessions use right now: the first in the chain that hasn't just
// failed (a failed model is skipped for a few minutes). The voice picker uses
// it to offer only voices that model can play (Gemini 4 Live voices vs the
// classic voices of 3.1 / 3.8).
export function getActiveGeminiLiveModel() {
  const chain = [...new Set([GEMINI_LIVE_MODEL, ...GEMINI_LIVE_FALLBACK_MODELS])];
  const now = Date.now();
  return (
    chain.find(
      (model) =>
        now - (liveModelFailedAt.get(model) || 0) >=
        LIVE_MODEL_SKIP_AFTER_FAILURE_MS,
    ) || chain[chain.length - 1]
  );
}

function tagLiveSessionModel(session, model) {
  if (session && typeof session === "object") {
    try {
      session.nosabosLiveModel = model;
    } catch {
      // Frozen session objects just go untagged.
    }
  }
  return session;
}

// Connects with the preferred model, then each fallback in order, so a
// retired/limited preview model never takes the tutor or host down. A model
// that failed is skipped for a few minutes only when a LATER model then
// connects (a model-specific failure, not a network/App Check one), so every
// reconnect isn't slowed by a dead model.
async function connectLiveSession({
  allowModelFallback = true,
  model: requestedModel = GEMINI_LIVE_MODEL,
  ...options
} = {}) {
  const preferred = getEffectiveGeminiLiveModel(requestedModel);
  const chain = allowModelFallback
    ? [...new Set([preferred, ...GEMINI_LIVE_FALLBACK_MODELS])]
    : [preferred];
  const now = Date.now();
  const recentlyFailed = (model) =>
    now - (liveModelFailedAt.get(model) || 0) < LIVE_MODEL_SKIP_AFTER_FAILURE_MS;
  let candidates = chain.filter((model) => !recentlyFailed(model));
  if (!candidates.length) candidates = [chain[chain.length - 1]];

  const failed = [];
  let lastError = null;
  for (let i = 0; i < candidates.length; i += 1) {
    const model = candidates[i];
    try {
      const session = await connectLiveSessionForModel({ ...options, model });
      liveModelFailedAt.delete(model);
      const failedAtNow = Date.now();
      failed.forEach((dead) => liveModelFailedAt.set(dead, failedAtNow));
      return tagLiveSessionModel(session, model);
    } catch (error) {
      if (error?.name === "AbortError" || options.signal?.aborted) throw error;
      lastError = error;
      failed.push(model);
      const next = candidates[i + 1];
      if (next) {
        console.warn(
          `[gemini-live] ${model} could not connect; trying ${next}:`,
          error?.message || error,
        );
      }
    }
  }
  throw lastError || new Error("Could not connect to Gemini Live.");
}

async function connectLiveSessionForModel({
  signal = null,
  voice = DEFAULT_GEMINI_LIVE_VOICE,
  classicVoice = DEFAULT_GEMINI_LIVE_VOICE,
  requireVoice = false,
  includeTranscriptions = true,
  inputLanguageCodes = null,
  tools = null,
  systemInstruction = null,
  minimizeThinking = false,
  enableContextCompression = false,
  realtimeInputConfig = null,
  useSparePass = false,
  model: requestedModel = GEMINI_LIVE_MODEL,
} = {}) {
  signal?.throwIfAborted();
  const model = getEffectiveGeminiLiveModel(requestedModel);
  const hasCustomThinkingConfig =
    minimizeThinking && Boolean(buildMinimizeThinkingConfig(model));
  const hasLanguageHints =
    includeTranscriptions &&
    Array.isArray(inputLanguageCodes) &&
    inputLanguageCodes.length > 0;
  const contextWindowCompression = buildContextWindowCompression(
    enableContextCompression,
    { systemInstruction, tools },
  );
  if (contextWindowCompression?.triggerTokens) {
    console.info(
      `[gemini-live] short memory window: trim at ~${contextWindowCompression.triggerTokens} tokens, keep ~${contextWindowCompression.slidingWindow?.targetTokens ?? "default"}`,
    );
  }
  const configs = [
    ...(hasCustomThinkingConfig || contextWindowCompression
      ? [
          buildLiveGenerationConfig({
            includeTranscriptions,
            includeSpeechConfig: true,
            voice,
            classicVoice,
            inputLanguageCodes,
            minimizeThinking: hasCustomThinkingConfig,
            contextWindowCompression,
            model,
          }),
          ...(hasLanguageHints
            ? [
                buildLiveGenerationConfig({
                  includeTranscriptions,
                  includeSpeechConfig: true,
                  voice,
                  classicVoice,
                  inputLanguageCodes: null,
                  minimizeThinking: hasCustomThinkingConfig,
                  contextWindowCompression,
                  model,
                }),
              ]
            : []),
        ]
      : []),
    buildLiveGenerationConfig({
      includeTranscriptions,
      includeSpeechConfig: true,
      voice,
      classicVoice,
      inputLanguageCodes,
      model,
    }),
    ...(hasLanguageHints
      ? [
          buildLiveGenerationConfig({
            includeTranscriptions,
            includeSpeechConfig: true,
            voice,
            classicVoice,
            inputLanguageCodes: null,
            model,
          }),
        ]
      : []),
    buildLiveGenerationConfig({
      includeTranscriptions: false,
      includeSpeechConfig: true,
      voice,
      classicVoice,
      inputLanguageCodes,
      model,
    }),
    buildLiveGenerationConfig({
      includeTranscriptions,
      includeSpeechConfig: false,
      voice,
      classicVoice,
      inputLanguageCodes: null,
      model,
    }),
    buildLiveGenerationConfig({
      includeTranscriptions: false,
      includeSpeechConfig: false,
      voice,
      classicVoice,
      inputLanguageCodes: null,
      model,
    }),
  ].filter((config) => !requireVoice || config.speechConfig);

  if (GEMINI_LIVE_USES_EPHEMERAL) {
    return connectEphemeralLiveSession({
      signal,
      configs,
      tools,
      systemInstruction,
      realtimeInputConfig,
      useSparePass,
      model,
    });
  }

  const ai = await getGeminiLiveAI();
  signal?.throwIfAborted();
  let firstError = null;

  for (const config of configs) {
    signal?.throwIfAborted();
    try {
      const liveModel = getLiveGenerativeModel(ai, {
        model,
        generationConfig: config,
        ...(systemInstruction ? { systemInstruction } : {}),
        ...(Array.isArray(tools) && tools.length ? { tools } : {}),
      });
      let session = null;
      let triedRealtimeInputConfig = false;
      if (realtimeInputConfig && !realtimeInputConfigUnsupported) {
        triedRealtimeInputConfig = true;
        try {
          session = await connectWithRealtimeInputConfig(
            liveModel,
            realtimeInputConfig,
          );
        } catch (error) {
          signal?.throwIfAborted();
          console.warn(
            "[gemini-live] longer end-of-turn pause unavailable; retrying with default turn detection:",
            error,
          );
          session = null;
        }
      }
      if (!session) {
        session = await liveModel.connect();
        // Only latch unsupported when the exact same config succeeds without
        // realtimeInputConfig (not on transient network/config errors).
        if (triedRealtimeInputConfig) {
          realtimeInputConfigUnsupported = true;
        }
      }
      if (signal?.aborted) {
        await session.close();
        signal.throwIfAborted();
      }
      return session;
    } catch (error) {
      signal?.throwIfAborted();
      firstError ||= error;
    }
  }

  console.error("[gemini-live] connectLiveSession failed across all configs:", firstError);
  throw firstError || new Error("Could not connect to Gemini Live.");
}

// Gemini Live speaks in base64 16-bit PCM; Web Audio plays floats.
function pcm16Base64ToFloat32(base64Audio) {
  const bytes = fromBase64(base64Audio);
  const pcm = new Int16Array(bytes, 0, Math.floor(bytes.byteLength / 2));
  const samples = new Float32Array(pcm.length);
  for (let i = 0; i < pcm.length; i += 1) samples[i] = pcm[i] / 32768;
  return samples;
}

function schedulePcmAudio({
  audioContext,
  destination,
  scheduledSources,
  nextStartTime,
  base64Audio,
  capturedChunks,
  play = true,
}) {
  const samples = pcm16Base64ToFloat32(base64Audio);
  const buffer = audioContext.createBuffer(
    1,
    samples.length,
    OUTPUT_SAMPLE_RATE,
  );
  buffer.getChannelData(0).set(samples);
  capturedChunks?.push(samples);
  if (!play) return nextStartTime;
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.connect(destination);
  scheduledSources.add(source);
  source.onended = () => scheduledSources.delete(source);
  const startTime = Math.max(audioContext.currentTime + 0.02, nextStartTime);
  source.start(startTime);
  return startTime + buffer.duration;
}

function encodeCapturedLiveAudio(audioContext, chunks) {
  const length = chunks.reduce((count, chunk) => count + chunk.length, 0);
  if (!length) return null;
  const audio = audioContext.createBuffer(1, length, OUTPUT_SAMPLE_RATE);
  const samples = audio.getChannelData(0);
  let offset = 0;
  for (const chunk of chunks) {
    samples.set(chunk, offset);
    offset += chunk.length;
  }
  return isAudibleSpeech(audio) ? encodeTTSWav(audio) : null;
}

function waitForAudioSchedule(audioContext, nextStartTime) {
  const delayMs = Math.max(
    0,
    (nextStartTime - audioContext.currentTime) * 1000,
  );
  return new Promise((resolve) => setTimeout(resolve, delayMs + 120));
}

// One spoken line, one session. Connecting comes apart from speaking so a line
// can connect while its saved recording is still being looked for: nothing is
// said, or billed, until speak(). Aborting the signal hangs up at any point.
//
// Resolves with the model and voice that will speak (either can differ from
// the request after a fallback). speak() hands each piece of speech to onAudio
// as it arrives, and what is being said to onTranscript. It hangs up when the
// turn is over, and resolves to { complete }: false if the line was cut short.
export async function connectGeminiLiveNarration({
  voice = DEFAULT_GEMINI_LIVE_VOICE,
  classicVoice = DEFAULT_GEMINI_LIVE_VOICE,
  systemInstruction = null,
  signal = null,
} = {}) {
  const session = await connectLiveSession({
    voice,
    classicVoice,
    // Never a stand-in voice under this one's name: the clip gets saved.
    requireVoice: true,
    includeTranscriptions: true,
    minimizeThinking: true,
    useSparePass: true,
    systemInstruction,
    signal,
  });
  const hangUp = () => {
    signal?.removeEventListener("abort", hangUp);
    void Promise.resolve(session.close?.()).catch(() => {});
  };
  signal?.addEventListener("abort", hangUp, { once: true });
  if (signal?.aborted) {
    hangUp();
    signal.throwIfAborted();
  }

  const speak = async ({ text, onAudio, onTranscript }) => {
    let interrupted = false;
    try {
      signal?.throwIfAborted();
      await session.send(text, true);
      for await (const message of session.receive()) {
        if (signal?.aborted) break;
        const serverContent = serverContentFromMessage(message);
        if (!serverContent) continue;
        if (serverContent.outputTranscription?.text) {
          onTranscript?.(serverContent.outputTranscription.text);
        }
        interrupted ||= Boolean(serverContent.interrupted);
        for (const inlineData of audioPartsFromModelTurn(
          serverContent.modelTurn,
        )) {
          onAudio?.(pcm16Base64ToFloat32(inlineData.data));
        }
        if (serverContent.turnComplete) return { complete: !interrupted };
      }
      return { complete: false };
    } finally {
      hangUp();
    }
  };

  const model = session.nosabosLiveModel || GEMINI_LIVE_MODEL;
  return {
    model,
    voice: getGeminiLiveVoiceForModel(voice, model, classicVoice),
    // False once either side has hung up. A lost network can go unnoticed.
    isOpen: () => !session.isClosed,
    speak,
  };
}

export async function createGeminiLiveVoicePreviewPlayer({
  text = "",
  voice = DEFAULT_GEMINI_LIVE_VOICE,
  personality = "",
  language = "en",
  // How to say particular sounds or words, kept apart from personality so
  // it isn't cut short.
  pronunciation = "",
  model = "",
  signal,
  playbackContext,
  captureAudio = false,
  // Record without playing (with captureAudio): the caller plays the clip
  // itself once it has finished and been edited.
  muted = false,
} = {}) {
  if (
    typeof AudioContext === "undefined" &&
    typeof webkitAudioContext === "undefined"
  ) {
    throw new Error("Web Audio is not supported in this browser.");
  }

  signal?.throwIfAborted();
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const audioContext = playbackContext || new Ctx();
  if (!playbackContext && audioContext.state === "suspended") await audioContext.resume();

  const destination = playbackContext
    ? audioContext.destination
    : audioContext.createMediaStreamDestination();
  const audio = playbackContext || muted ? null : new Audio();
  if (audio) {
    audio.srcObject = destination.stream;
    audio.autoplay = true;
    audio.playsInline = true;
    audio.volume = 1;
  }

  // A library voice only plays on Gemini 4 Live: preview it there, and never
  // let a fallback model play a different voice under its name.
  const libraryModel = model || (isGeminiLiveLibraryVoice(voice)
    ? [GEMINI_LIVE_MODEL, ...GEMINI_LIVE_FALLBACK_MODELS].find(
        geminiLiveModelSupportsLibraryVoices,
      )
    : null);
  let session;
  try {
    session = await connectLiveSession({
      voice: normalizeGeminiLiveVoice(voice),
      ...(libraryModel ? { model: libraryModel, allowModelFallback: false } : {}),
      requireVoice: Boolean(libraryModel),
      includeTranscriptions: false,
      minimizeThinking: true,
      signal,
    });
  } catch (error) {
    if (!playbackContext) void audioContext.close().catch(() => {});
    throw error;
  }
  const scheduledSources = new Set();
  let nextStartTime = audioContext.currentTime + 0.02;
  let cleanedUp = false;
  let readyResolved = false;
  let resolveReady;
  let rejectReady;
  let resolveFinalize;
  let rejectFinalize;

  const ready = new Promise((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  const finalize = new Promise((resolve, reject) => {
    resolveFinalize = resolve;
    rejectFinalize = reject;
  });

  const cleanup = async () => {
    if (cleanedUp) return;
    cleanedUp = true;
    signal?.removeEventListener("abort", abort);
    for (const source of scheduledSources) {
      try {
        source.stop(0);
      } catch {
        // The preview source may already have ended.
      }
    }
    scheduledSources.clear();
    try {
      await session?.close?.();
    } catch {
      // The preview socket may already be closed.
    }
    try {
      if (!playbackContext) await audioContext.close?.();
    } catch {
      // The preview context may already be closed.
    }
  };

  function abort() {
    if (!readyResolved) rejectReady(signal.reason);
    rejectFinalize(signal.reason);
    void cleanup();
  }

  const previewPrompt = [
    personality
      ? `Use this tutor personality and style: ${String(personality).slice(0, 240)}.`
      : "Use a friendly, encouraging tutor style.",
    `Speak in ${language}.`,
    pronunciation ? `Pronunciation: ${String(pronunciation).slice(0, 800)}` : "",
    `Say only this short voice preview, without adding extra words: ${text || "Hi, I am ready to practice with you."}`,
  ].filter(Boolean).join(" ");

  if (signal) {
    // Some callers only await the full turn.
    void ready.catch(() => {});
    void finalize.catch(() => {});
    if (signal.aborted) {
      abort();
      return { audio, ready, finalize, cleanup };
    }
    signal.addEventListener("abort", abort, { once: true });
  }
  (async () => {
    const capturedChunks = captureAudio ? [] : null;
    let turnComplete = false;
    let interrupted = false;
    try {
      await session.send(previewPrompt, true);
      for await (const message of session.receive()) {
        if (cleanedUp) break;
        const serverContent = serverContentFromMessage(message);
        if (!serverContent) continue;
        interrupted ||= Boolean(serverContent.interrupted);
        for (const inlineData of audioPartsFromModelTurn(
          serverContent.modelTurn,
        )) {
          nextStartTime = schedulePcmAudio({
            audioContext,
            destination,
            scheduledSources,
            nextStartTime,
            base64Audio: inlineData.data,
            capturedChunks,
            play: !muted,
          });
          if (!readyResolved) {
            readyResolved = true;
            resolveReady?.();
          }
        }
        if (serverContent.turnComplete) {
          turnComplete = true;
          break;
        }
      }
      if (!readyResolved) {
        readyResolved = true;
        resolveReady?.();
      }
      if (!muted) await waitForAudioSchedule(audioContext, nextStartTime);
      let clip;
      if (capturedChunks && turnComplete && !interrupted && !cleanedUp) {
        clip = encodeCapturedLiveAudio(audioContext, capturedChunks);
      }
      resolveFinalize?.(clip);
    } catch (error) {
      if (!readyResolved) rejectReady?.(error);
      rejectFinalize?.(error);
    } finally {
      await cleanup();
    }
  })();

  return { audio, ready, finalize, cleanup };
}

export async function createGeminiLiveRealtimeBridge({
  signal = null,
  audioContext = null,
  audioElement = null,
  inputAudioEnabled = true,
  allowBargeIn = false,
  allowAutoTurns = false,
  settleExerciseToolsWithTranscript = false,
  sessionResponseLimit = SESSION_RESPONSE_LIMIT,
  minimizeThinking = false,
  enableContextCompression = false,
  initialInstructions = "",
  responseInstructionsSuffix = "",
  voice = DEFAULT_GEMINI_LIVE_VOICE,
  // Backup voice for 3.1 / 3.8 fallback models (library voices are 4-only).
  classicVoice = DEFAULT_GEMINI_LIVE_VOICE,
  inputLanguageCodes = null,
  tools = null,
  realtimeInputConfig = null,
  model = "",
  allowModelFallback = true,
  onEvent,
  onAudioGraph,
  onError,
} = {}) {
  const bridge = new GeminiLiveRealtimeBridge({
    model,
    allowModelFallback,
    audioElement,
    inputAudioEnabled,
    allowBargeIn,
    allowAutoTurns,
    settleExerciseToolsWithTranscript,
    sessionResponseLimit,
    minimizeThinking,
    enableContextCompression,
    initialInstructions,
    responseInstructionsSuffix,
    voice,
    classicVoice,
    inputLanguageCodes,
    tools,
    realtimeInputConfig,
    onEvent,
    onAudioGraph,
    onError,
  });
  bridge.signal = signal;
  bridge.audioContext = audioContext;
  bridge.ownsAudioContext = !audioContext;
  const abort = () => { void bridge.close(); };
  if (signal?.aborted) {
    await bridge.close();
    throw new DOMException("Connection canceled.", "AbortError");
  }
  signal?.addEventListener("abort", abort, { once: true });
  bridge.abortCleanup = () => signal?.removeEventListener("abort", abort);
  try {
    await bridge.connect();
  } catch (error) {
    await bridge.close();
    throw error;
  }
  return bridge;
}

class GeminiLiveRealtimeBridge {
  constructor({
    audioElement,
    inputAudioEnabled,
    allowBargeIn = false,
    allowAutoTurns = false,
    settleExerciseToolsWithTranscript = false,
    sessionResponseLimit = SESSION_RESPONSE_LIMIT,
    minimizeThinking = false,
    enableContextCompression = false,
    initialInstructions,
    responseInstructionsSuffix,
    voice,
    classicVoice,
    inputLanguageCodes,
    tools,
    realtimeInputConfig = null,
    model = "",
    allowModelFallback = true,
    onEvent,
    onAudioGraph,
    onError,
  }) {
    this.audioElement = audioElement;
    // Per-session model override (e.g. the /voicetest scene). Empty means the
    // env-configured Live model, so production sessions are unchanged.
    this.model = String(model || "").trim();
    // A/B tools turn this off so a failing model never silently becomes 3.8.
    this.allowModelFallback = allowModelFallback !== false;
    // The model the open session actually uses (after any fallback).
    this.connectedModel = "";
    this.realtimeInputConfig = realtimeInputConfig || null;
    this.allowBargeIn = Boolean(allowBargeIn);
    this.allowAutoTurns = Boolean(allowAutoTurns);
    this.settleExerciseToolsWithTranscript = Boolean(settleExerciseToolsWithTranscript);
    this.sessionResponseLimit = Math.max(
      0,
      Number.isFinite(Number(sessionResponseLimit))
        ? Number(sessionResponseLimit)
        : SESSION_RESPONSE_LIMIT,
    );
    this.minimizeThinking = Boolean(minimizeThinking);
    this.enableContextCompression =
      enableContextCompression && typeof enableContextCompression === "object"
        ? { ...enableContextCompression }
        : Boolean(enableContextCompression);
    this.autoTurnCanceledByClient = false;
    this.bargeInSpeechMs = 0;
    this.bargeInSilenceMs = 0;
    this.bargeInResponseId = null;
    this.playbackStartedAt = 0;
    this.instructions = initialInstructions || "";
    this.responseInstructionsSuffix = String(
      responseInstructionsSuffix || "",
    ).trim();
    this.voice = normalizeGeminiLiveVoice(voice);
    this.classicVoice = normalizeGeminiLiveVoice(classicVoice);
    this.inputLanguageCodes = Array.isArray(inputLanguageCodes)
      ? inputLanguageCodes
      : null;
    this.tools = Array.isArray(tools) && tools.length ? tools : null;
    this.speechHoldMs = INPUT_SPEECH_HOLD_MS;
    this.onEvent = onEvent;
    this.onAudioGraph = onAudioGraph;
    this.onError = onError;
    this.readyState = "connecting";
    this.session = null;
    this.audioContext = null;
    this.mediaStream = null;
    this.workletNode = null;
    this.micSource = null;
    this.micAnalyser = null;
    this.micFloatBuffer = null;
    this.playbackDestination = null;
    this.playbackAnalyser = null;
    this.playbackFloatBuffer = null;
    this.playbackGain = null;
    this.outputGain = 1;
    this.receiveLoopPromise = null;
    this.closed = false;
    this.pendingResponses = [];
    this.pendingManualResponses = [];
    this.activeResponse = null;
    this.scheduledSources = new Set();
    this.savedPlayback = null;
    this.nextStartTime = 0;
    this.inputTranscript = "";
    this.suppressAutoTurn = false;
    // Navigation and call-control tool calls wait for the learner's final
    // words (see receiveIntentToolCall).
    this.intentToolSettleMs = 450;
    this.intentToolMaxWaitMs = 1600;
    this.parkedIntentToolCall = null;
    this.holdingManualDispatch = false;
    this.lastExerciseExplanationTurn = new Map();
    this.lastLearnerTranscript = "";
    this.lastLearnerTranscriptAt = 0;
    this.learnerTurnClaimed = false;
    // Intent tool calls are numbered; a claim drops every call received up
    // to that point, even after the app's own reply clears the claim.
    this.intentToolSeq = 0;
    this.claimedThroughSeq = 0;
    this.localSpeechStartedAt = 0;
    this.desiredInputAudioEnabled = !!inputAudioEnabled;
    this.inputAudioEnabled = !!inputAudioEnabled;
    this.inputSpeechActiveUntil = 0;
    this.lastLocalSpeechActivityAt = 0;
    this.completedResponsesSinceReset = 0;
    this.resetPending = false;
    this.resettingSession = false;
    this.responseBuffer = [];
    this.responseTimer = null;
    this.serverTurnComplete = false;
  }

  setResponseInstructionsSuffix(instructions = "") {
    this.responseInstructionsSuffix = String(instructions || "").trim();
  }

  async connect() {
    if (
      typeof AudioContext === "undefined" &&
      typeof webkitAudioContext === "undefined"
    ) {
      throw new Error("Web Audio is not supported in this browser.");
    }
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      const error = new Error("Microphone access is not supported in this browser.");
      error.name = "NotSupportedError";
      reportMicAccessFailure(error);
      throw error;
    }

    let session = null;
    const sessionPromise = this.connectLiveSession().then((s) => {
      session = s;
      return s;
    });
    try {
      await Promise.all([sessionPromise, this.setupAudio()]);
    } catch (err) {
      if (session) {
        await session.close?.().catch?.(() => {});
      } else {
        sessionPromise.then((s) => s?.close?.().catch?.(() => {})).catch(() => {});
      }
      throw err;
    }
    if (this.closed) {
      await session?.close?.().catch?.(() => {});
      throw new DOMException("Connection canceled.", "AbortError");
    }
    this.session = session;
    this.readyState = "open";
    // Billing visibility: which model/backend this session bills against.
    console.info(
      "[gemini-live] connected — model:",
      this.connectedModel || this.model || GEMINI_LIVE_MODEL,
      "backend:",
      GEMINI_LIVE_USES_EPHEMERAL
        ? "ephemeral-token"
        : GEMINI_LIVE_USES_VERTEX
          ? "vertex"
          : "google-ai",
      "location:",
      GEMINI_LIVE_LOCATION,
    );
    this.emit({ type: "session.updated" });
    this.receiveLoopPromise = this.receiveLoop();
  }

  async connectLiveSession() {
    // TEMP debug (remove after verifying the input-language hint): logs exactly what
    // inputAudioTranscription this live session will send — fires on the initial
    // connect and on every periodic session reset, so the hint should persist.
    console.info(
      "[gemini-live] live session inputAudioTranscription:",
      Array.isArray(this.inputLanguageCodes) && this.inputLanguageCodes.length
        ? { languageCodes: this.inputLanguageCodes }
        : {},
    );
    const systemInstruction = [
      this.instructions,
      this.responseInstructionsSuffix,
    ]
      .filter(Boolean)
      .join("\n\n");

    return connectLiveSession({
      signal: this.signal,
      voice: this.voice,
      classicVoice: this.classicVoice,
      includeTranscriptions: true,
      inputLanguageCodes: this.inputLanguageCodes,
      tools: this.tools,
      systemInstruction: systemInstruction || null,
      minimizeThinking: this.minimizeThinking,
      enableContextCompression: this.enableContextCompression,
      realtimeInputConfig: this.realtimeInputConfig,
      model: this.model || undefined,
      allowModelFallback: this.allowModelFallback,
    }).then((session) => {
      this.connectedModel = session?.nosabosLiveModel || this.connectedModel;
      return session;
    });
  }

  async setupAudio() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx =
      this.audioContext && this.audioContext.state !== "closed"
        ? this.audioContext
        : new Ctx();
    if (ctx !== this.audioContext) {
      this.ownsAudioContext = true;
    }
    this.audioContext = ctx;
    if (ctx.state === "suspended") await ctx.resume();
    if (this.closed) throw new DOMException("Connection canceled.", "AbortError");
    // Must precede getUserMedia: a "playback" audioSession (set by the TTS
    // unlock) makes mobile Safari throw "AudioSession category not compatible
    // with audio capture". "play-and-talk" allows mic + speaker.
    try {
      if (typeof navigator !== "undefined" && navigator.audioSession &&
          navigator.audioSession.type !== "play-and-talk") {
        navigator.audioSession.type = "play-and-talk";
      }
    } catch {
      // Best-effort; getUserMedia will surface real failures.
    }
    const mediaStream = await requestMicrophone({
      audio: {
        echoCancellation: INPUT_ECHO_CANCELLATION,
        noiseSuppression: INPUT_NOISE_SUPPRESSION,
        autoGainControl: INPUT_AUTO_GAIN_CONTROL,
      },
    });
    if (this.closed) {
      mediaStream.getTracks().forEach((track) => track.stop());
      throw new DOMException("Connection canceled.", "AbortError");
    }
    this.mediaStream = mediaStream;
    this.applyInputAudioEnabled();

    if (!registeredWorkletContexts.has(ctx)) {
      const workletBlob = new Blob([AUDIO_WORKLET_SOURCE], {
        type: "application/javascript",
      });
      const workletUrl = URL.createObjectURL(workletBlob);
      try {
        await ctx.audioWorklet.addModule(workletUrl);
        registeredWorkletContexts.add(ctx);
      } finally {
        URL.revokeObjectURL(workletUrl);
      }
    }
    if (this.closed) throw new DOMException("Connection canceled.", "AbortError");

    this.micSource = ctx.createMediaStreamSource(this.mediaStream);
    this.workletNode = new AudioWorkletNode(ctx, AUDIO_WORKLET_NAME, {
      processorOptions: { targetSampleRate: INPUT_SAMPLE_RATE },
    });
    this.workletNode.port.onmessage = (event) => {
      if (this.closed || this.readyState !== "open") return;
      const buffer = event.data;
      if (!buffer?.byteLength) return;
      // Do not send raw worklet buffers directly. This path enforces the
      // cost gate so muted/thinking/silent time does not become billable audio.
      this.handleInputAudioBuffer(buffer);
    };
    this.micSource.connect(this.workletNode);
    try {
      this.micAnalyser = ctx.createAnalyser();
      this.micAnalyser.fftSize = 256;
      this.micAnalyser.smoothingTimeConstant = 0.18;
      this.micSource.connect(this.micAnalyser);
      this.micSilent = ctx.createGain();
      this.micSilent.gain.value = 0;
      this.micAnalyser.connect(this.micSilent);
      this.micSilent.connect(ctx.destination);
      this.micFloatBuffer = new Float32Array(this.micAnalyser.fftSize);
    } catch {
      this.micAnalyser = null;
      this.micFloatBuffer = null;
    }

    this.playbackDestination = ctx.createMediaStreamDestination();
    this.playbackAnalyser = ctx.createAnalyser();
    this.playbackAnalyser.fftSize = 256;
    this.playbackAnalyser.smoothingTimeConstant = 0.12;
    // Keep both playback processing nodes AFTER the analyser so neither the user's
    // volume boost nor peak limiting changes the turn-taking quiet detector.
    this.playbackGain = ctx.createGain();
    this.playbackGain.gain.value = this.outputGain;
    this.playbackAnalyser.connect(this.playbackGain);
    // Connect directly to the hardware audio destination for clean, unclipped,
    // natural speech output without compressor intermodulation distortion.
    this.playbackGain.connect(ctx.destination);
    // Keep playbackDestination solely for the capture stream used by MediaRecorder (clip replay).
    this.playbackGain.connect(this.playbackDestination);
    this.playbackFloatBuffer = new Float32Array(this.playbackAnalyser.fftSize);

    if (this.audioElement) {
      this.audioElement.srcObject = null;
    }

    this.onAudioGraph?.({
      audioContext: ctx,
      analyser: this.playbackAnalyser,
      floatBuffer: this.playbackFloatBuffer,
      stream: this.playbackDestination.stream,
      micAnalyser: this.micAnalyser,
      micFloatBuffer: this.micFloatBuffer,
    });
  }

  send(raw) {
    if (this.closed || this.readyState !== "open") {
      throw new Error("Gemini Live session is not open.");
    }
    let payload;
    try {
      payload = JSON.parse(raw);
    } catch {
      return;
    }

    if (payload?.type === "session.update") {
      const session = payload.session || {};
      if (typeof session.instructions === "string") {
        this.instructions = session.instructions;
      }
      if (typeof session.voice === "string") {
        this.voice = normalizeGeminiLiveVoice(session.voice);
      }
      if (typeof session.classic_voice === "string") {
        this.classicVoice = normalizeGeminiLiveVoice(session.classic_voice);
      }
      if (Object.prototype.hasOwnProperty.call(session, "turn_detection")) {
        this.setInputAudioEnabled(!!session.turn_detection);
      }
      this.emit({ type: "session.updated" });
      return;
    }

    if (payload?.type === "input_audio_buffer.clear") {
      this.inputTranscript = "";
      return;
    }

    if (payload?.type === "response.create") {
      const response = payload.response || {};
      this.requestResponse(
        response.instructions || "",
        response.metadata || {},
      );
      return;
    }

    if (payload?.type === "response.cancel") {
      this.autoTurnCanceledByClient = true;
      if (this.holdingManualDispatch && this.activeResponse?.isAutoTurn && !this.serverTurnComplete) {
        // Suppress the canceled turn immediately. Its terminal frame can
        // arrive while the app is still awaiting the command's result.
        this.suppressAutoTurn = true;
      }
      this.pendingManualResponses = [];
      this.pendingResponses = [];
      this.finishActiveResponse("response.canceled");
      this.interruptPlayback();
      return;
    }
  }

  requestResponse(instructions, metadata = {}) {
    const rid = `gemini_${uid()}`;
    const response = {
      id: rid,
      metadata,
      text: "",
      modelTextFallback: "",
      hasOutputTranscription: false,
      started: false,
      prompt: "",
      startTimeoutId: null,
    };

    const trimmed = String(instructions || "").trim();
    // Keep mid-turn prompts clean and minimal: the full persona and session rules
    // are already established in systemInstruction. Stripping "Internal tutor control message..."
    // and session repeats prevents Gemini 2.5 native-audio decoder artifacts (control token leakage).
    response.prompt = trimmed || "Respond to the learner now.";

    this.pendingManualResponses.push(response);
    this.dispatchNextManualResponse();
  }

  clearManualResponseStartTimeout(response) {
    if (!response?.startTimeoutId) return;
    clearTimeout(response.startTimeoutId);
    response.startTimeoutId = null;
  }

  emitResponseCanceled(response, reason = "") {
    if (!response) return;
    this.clearManualResponseStartTimeout(response);
    this.emit({
      type: "response.canceled",
      response_id: response.id,
      response: { id: response.id, metadata: response.metadata || {} },
      ...(reason ? { error: { message: reason } } : {}),
    });
  }

  scheduleManualResponseStartTimeout(response) {
    this.clearManualResponseStartTimeout(response);
    response.startTimeoutId = setTimeout(() => {
      if (this.closed || this.resettingSession) return;
      if (this.activeResponse === response || response.started) return;
      const pendingIndex = this.pendingResponses.indexOf(response);
      if (pendingIndex === -1) return;
      this.pendingResponses.splice(pendingIndex, 1);
      this.emitResponseCanceled(
        response,
        "Gemini Live did not start a response in time.",
      );
      this.dispatchNextManualResponse();
    }, MANUAL_RESPONSE_START_TIMEOUT_MS);
  }

  dispatchNextManualResponse({ allowWhileSuppressingAutoTurn = false } = {}) {
    if (
      this.closed ||
      !this.session ||
      this.resettingSession ||
      this.holdingManualDispatch ||
      this.activeResponse ||
      (this.suppressAutoTurn && !allowWhileSuppressingAutoTurn) ||
      this.pendingResponses.length ||
      !this.pendingManualResponses.length
    ) {
      return;
    }

    if (this.resetPending) {
      this.resetLiveSessionSoon();
      return;
    }

    const response = this.pendingManualResponses.shift();
    this.pendingResponses.push(response);
    // From here the model answers the app's own request, whose tool calls
    // are not duplicates of a learner command the app already handled.
    this.learnerTurnClaimed = false;
    this.scheduleManualResponseStartTimeout(response);
    if (!this.allowBargeIn) {
      this.setInputAudioEnabled(false);
    }
    this.session
      .send(response.prompt || "Respond now.", true)
      .catch((error) => {
        this.clearManualResponseStartTimeout(response);
        this.pendingResponses = this.pendingResponses.filter(
          (item) => item !== response,
        );
        this.emitResponseCanceled(response, error?.message || String(error));
        this.handleError(error);
        this.dispatchNextManualResponse();
      });
  }

  clockNow() {
    return typeof performance !== "undefined" && performance.now
      ? performance.now()
      : Date.now();
  }

  traceVoiceRoute(message) {
    if (!VOICE_ROUTE_TRACING_ENABLED) return;
    try {
      const line = `gemini ${this.allowAutoTurns ? "guide" : "surface"}: ${message}`;
      console.info(`[voice-route] ${line}`);
      globalThis.__voiceRouteSink?.(line);
    } catch {
      // Logging is best-effort.
    }
  }

  isIntentToolCall(call) {
    return (
      call?.name === "navigate_app" ||
      call?.name === "control_activity" ||
      call?.name === "control_app" ||
      call?.name === "manage_session_timer" ||
      call?.name === "pause_or_end_voice_mode"
    );
  }

  emitToolCall(functionCalls, learnerTranscript = "") {
    const speechTurn = this.localSpeechStartedAt || this.lastLearnerTranscriptAt;
    if (this.allowAutoTurns && speechTurn) {
      const duplicates = [];
      functionCalls = functionCalls.filter((call) => {
        if (call.name !== "request_hint" && call.name !== "request_explanation") return true;
        if (this.lastExerciseExplanationTurn.get(call.name) === speechTurn) {
          duplicates.push(call);
          return false;
        }
        this.lastExerciseExplanationTurn.set(call.name, speechTurn);
        return true;
      });
      if (duplicates.length) void this.declineClaimedToolCalls(duplicates);
      if (!functionCalls.length) return;
    }
    this.emitOrBuffer(
      {
        type: "event",
        event: {
          type: "tool.call",
          functionCalls,
          ...(learnerTranscript ? { learnerTranscript } : {}),
        },
      },
      0,
    );
  }

  // The app acted on the learner's last utterance itself (a call control, a
  // panel question, a screen switch). The model's own tool calls for that
  // utterance are answered here and never reach the app.
  claimLearnerTurn() {
    this.learnerTurnClaimed = true;
    this.claimedThroughSeq = this.intentToolSeq;
  }

  async declineClaimedToolCalls(functionCalls) {
    await this.sendToolResponses(
      functionCalls.map((call) => ({
        id: call.id,
        name: call.name,
        response: {
          ok: false,
          handledByApp: true,
          note: "The app already handled what the learner said. Do not call this again; wait for the learner.",
        },
      })),
    );
  }

  // Screen changes and call controls follow what the learner actually said,
  // not the model's guess. Gemini can send the call while speech recognition
  // is still streaming, so hold it until the words settle and let the app see
  // the final transcript first.
  receiveIntentToolCall(functionCalls) {
    this.traceVoiceRoute(`model called ${functionCalls.map((call) => `${call?.name}(${JSON.stringify(call?.args || {})})`).join(", ")}${this.learnerTurnClaimed ? " -> declined, app already handled it" : ""}`);
    const seq = ++this.intentToolSeq;
    if (this.learnerTurnClaimed) {
      void this.declineClaimedToolCalls(functionCalls);
      return;
    }
    if (this.parkedIntentToolCall) {
      this.parkedIntentToolCall.functionCalls.push(...functionCalls);
      this.parkedIntentToolCall.seq = seq;
      return;
    }
    const transcriptIsFinal =
      !this.inputTranscript.trim() &&
      this.lastLearnerTranscript &&
      this.lastLearnerTranscriptAt >= this.localSpeechStartedAt;
    if (transcriptIsFinal) {
      this.emitToolCall(functionCalls, this.lastLearnerTranscript);
      return;
    }
    const parked = { functionCalls: [...functionCalls], seq, settleTimer: null, maxTimer: null };
    this.parkedIntentToolCall = parked;
    parked.maxTimer = setTimeout(
      () => void this.flushParkedIntentToolCall(parked),
      this.intentToolMaxWaitMs,
    );
    this.scheduleParkedIntentToolFlush();
  }

  dropParkedIntentToolCall() {
    const parked = this.parkedIntentToolCall;
    if (!parked) return;
    this.parkedIntentToolCall = null;
    clearTimeout(parked.settleTimer);
    clearTimeout(parked.maxTimer);
  }

  scheduleParkedIntentToolFlush() {
    const parked = this.parkedIntentToolCall;
    if (!parked) return;
    clearTimeout(parked.settleTimer);
    parked.settleTimer = setTimeout(
      () => void this.flushParkedIntentToolCall(parked),
      this.intentToolSettleMs,
    );
  }

  async flushParkedIntentToolCall(parked = this.parkedIntentToolCall) {
    if (!parked || parked !== this.parkedIntentToolCall) return;
    this.parkedIntentToolCall = null;
    clearTimeout(parked.settleTimer);
    clearTimeout(parked.maxTimer);
    if (this.closed) return;
    // Hold manual prompts queued while inspecting the transcript so any open
    // toolCall is answered (sendFunctionResponses) BEFORE clientContent is sent,
    // and canceling a parked tool turn does not swallow the app's own reply.
    this.holdingManualDispatch = true;
    try {
      if (this.inputTranscript.trim()) {
        this.autoTurnCanceledByClient = false;
        await this.finalizeInputTranscript({ hasModelOutput: this.allowAutoTurns });
        this.autoTurnCanceledByClient = false;
      }
      if (this.closed) return;
      if (this.learnerTurnClaimed || parked.seq <= this.claimedThroughSeq) {
        await this.declineClaimedToolCalls(parked.functionCalls);
        return;
      }
      const recent = this.clockNow() - this.lastLearnerTranscriptAt < 8000;
      this.emitToolCall(parked.functionCalls, recent ? this.lastLearnerTranscript : "");
    } finally {
      this.holdingManualDispatch = false;
      if (!this.closed) {
        this.dispatchNextManualResponse({
          allowWhileSuppressingAutoTurn: Boolean(this.pendingManualResponses.length),
        });
      }
    }
  }

  // Answer a model tool call (e.g. markTurnSuccessful) so the live turn can
  // continue. On the Vertex backend FunctionResponse.id is undefined and the
  // SDK matches responses by name; on the Google AI backend the id is echoed.
  async sendToolResponses(functionResponses) {
    if (this.closed || !this.session) return;
    if (!Array.isArray(functionResponses) || !functionResponses.length) return;
    try {
      await this.session.sendFunctionResponses(functionResponses);
    } catch (error) {
      this.handleError(error);
    }
  }

  async receiveLoop() {
    try {
      for await (const message of this.session.receive()) {
        if (this.closed) break;
        await this.handleServerMessage(message);
      }
      if (!this.closed && !this.resettingSession) await this.emit({ type: "session.closed" });
    } catch (error) {
      if (!this.closed && !this.resettingSession) this.handleError(error);
    }
  }

  // Live usage accounting: the Live API reports usageMetadata per generation —
  // prompt tokens INCLUDE the accumulated session context (all prior audio +
  // text re-processed each turn), which is the compounding cost driver on long
  // sessions. Logs a per-turn breakdown plus a running cost estimate at the
  // Agent Platform Gemini 2.5 Flash Live pricing ($/1M: audio-in 3,
  // text-in 0.50, audio-out 12, text-out/thoughts 2.00).
  recordUsageMetadata(usage) {
    if (!usage || typeof usage !== "object") return;
    if (!this.sessionUsage) {
      this.sessionUsage = {
        turns: 0,
        promptAudio: 0,
        promptText: 0,
        promptOther: 0,
        outputAudio: 0,
        outputText: 0,
        thoughts: 0,
      };
    }
    const modalitySum = (details, modality) =>
      (Array.isArray(details) ? details : [])
        .filter(
          (entry) =>
            String(entry?.modality || "").toUpperCase() === modality,
        )
        .reduce((sum, entry) => sum + (Number(entry?.tokenCount) || 0), 0);
    const promptDetails =
      usage.promptTokensDetails || usage.promptTokenDetails || [];
    const outputDetails =
      usage.candidatesTokensDetails ||
      usage.responseTokensDetails ||
      usage.candidatesTokenDetails ||
      [];
    const promptAudio = modalitySum(promptDetails, "AUDIO");
    const promptText = modalitySum(promptDetails, "TEXT");
    const outputAudio = modalitySum(outputDetails, "AUDIO");
    const outputText = modalitySum(outputDetails, "TEXT");
    const thoughts = Number(usage.thoughtsTokenCount) || 0;
    const promptTotal =
      Number(usage.promptTokenCount) || promptAudio + promptText;
    const promptOther = Math.max(0, promptTotal - promptAudio - promptText);

    const totals = this.sessionUsage;
    totals.turns += 1;
    totals.promptAudio += promptAudio;
    totals.promptText += promptText;
    totals.promptOther += promptOther;
    totals.outputAudio += outputAudio;
    totals.outputText += outputText;
    totals.thoughts += thoughts;

    const isGemini25Live = String(
      this.connectedModel || this.model || GEMINI_LIVE_MODEL,
    ).includes("2.5");
    const estUsd = isGemini25Live
      ? (totals.promptAudio * 3 +
          (totals.promptText + totals.promptOther) * 0.5 +
          totals.outputAudio * 12 +
          (totals.outputText + totals.thoughts) * 2) /
        1e6
      : (totals.promptAudio * 3 +
          (totals.promptText + totals.promptOther) * 0.75 +
          totals.outputAudio * 12 +
          (totals.outputText + totals.thoughts) * 4.5) /
        1e6;
    console.info(
      `[gemini-live] usage turn ${totals.turns}: prompt ${promptTotal} (audio ${promptAudio}, text ${promptText}), output audio ${outputAudio} / text ${outputText} / thoughts ${thoughts} | session ≈ $${estUsd.toFixed(4)}`,
    );
  }

  async handleServerMessage(message) {
    if (message?.usageMetadata) this.recordUsageMetadata(message.usageMetadata);
    // Tutor no longer applies learner-pause output buffering. Manual responses
    // should surface as soon as Gemini emits them; input gating still controls what
    // mic audio is sent upstream.
    const delayRemaining = 0;

    // Tool calls and cancellations arrive on the same receive() stream as
    // serverContent. Surface them to the consumer (Tutor) before the
    // serverContent early-return below would silently drop them.
    if (message?.type === "toolCall" && Array.isArray(message.functionCalls)) {
      this.bargeInResponseId = null;
      const response = this.activeResponse || this.pendingResponses[0];
      const responseKind = response?.metadata?.kind;
      if (responseKind === "pause_resume" ||
          (["localized_tool_result", "repeat_learner_turn"].includes(responseKind) && !this.inputTranscript.trim())) {
        // These app prompts only speak an existing result or repeat a line.
        // Do not run a second action unless a new learner transcript arrives.
        await this.sendToolResponses(message.functionCalls.map((call) => ({
          id: call.id,
          name: call.name,
          response: { allowed: false, reason: "Read the requested reply without using tools." },
        })));
        return;
      }
      // In an automatic learner turn, the app may claim the transcript for
      // an exercise command as well as a navigation or call-control command.
      const hasUnsettledSpeech =
        Boolean(this.inputTranscript.trim()) ||
        (this.localSpeechStartedAt > 0 && this.localSpeechStartedAt > this.lastLearnerTranscriptAt);
      const autoLearnerTurn = this.allowAutoTurns && this.settleExerciseToolsWithTranscript &&
        (!response || response.isAutoTurn || Boolean(this.inputTranscript.trim())) &&
        (hasUnsettledSpeech || this.learnerTurnClaimed);
      if (autoLearnerTurn || message.functionCalls.some((call) => this.isIntentToolCall(call))) {
        this.receiveIntentToolCall(message.functionCalls);
        return;
      }
      const learnerTranscript = this.inputTranscript.replace(/\s+/g, " ").trim();
      if (this.allowAutoTurns) this.inputTranscript = "";
      this.emitToolCall(message.functionCalls, learnerTranscript);
      return;
    }
    if (message?.type === "toolCallCancellation") {
      const functionIds = Array.isArray(message.functionIds)
        ? message.functionIds
        : Array.isArray(message.ids)
          ? message.ids
          : [];
      this.emitOrBuffer(
        { type: "event", event: { type: "tool.cancel", functionIds } },
        delayRemaining,
      );
      return;
    }

    const serverContent = serverContentFromMessage(message);
    if (!serverContent) return;

    const hasInputTranscriptionChunk = Boolean(
      serverContent.inputTranscription?.text,
    );
    const inputTranscriptionFinished = Boolean(
      serverContent.inputTranscription?.finished,
    );
    if (hasInputTranscriptionChunk) {
      if (!this.inputTranscript.trim()) {
        // A new utterance: the previous one's claim and transcript are done.
        this.learnerTurnClaimed = false;
        this.lastLearnerTranscript = "";
      }
      this.inputTranscript += serverContent.inputTranscription.text;
    }
    if (this.parkedIntentToolCall) {
      // A completed turn can be the only boundary signal. Let the parked tool
      // own transcript finalization so the store does not also ask for a reply.
      if (inputTranscriptionFinished || serverContent.turnComplete) void this.flushParkedIntentToolCall();
      else if (hasInputTranscriptionChunk) this.scheduleParkedIntentToolFlush();
    }

    const interruptedSuppressedAutoTurn =
      !!serverContent.interrupted && this.suppressAutoTurn;
    if (serverContent.interrupted) {
      this.bargeInResponseId = null;
      this.suppressAutoTurn = false;
      this.finishActiveResponse("response.canceled");
      this.interruptPlayback();
      if (this.responseTimer) {
        clearTimeout(this.responseTimer);
        this.responseTimer = null;
      }
      this.responseBuffer = [];
      if (interruptedSuppressedAutoTurn) {
        // A manual Tutor prompt intentionally interrupted Gemini's automatic VAD
        // reply. Drop every remaining fragment from that old reply; the next
        // server payload belongs to the already-pending manual response.
        this.dispatchNextManualResponse();
        return;
      }
    }

    const hasModelTurn = !!serverContent.modelTurn;
    const hasOutput = hasModelTurn || !!serverContent.outputTranscription?.text;
    // Gemini sends the words separately from the voice, so the last ones can
    // arrive after the reply was closed. With the mic shut and nothing heard
    // from the learner, words without a voice can only be the end of this reply.
    const isLateCaption =
      !hasModelTurn && !this.inputAudioEnabled && !this.inputTranscript.trim();
    if (hasOutput && this.activeResponse && this.serverTurnComplete && !isLateCaption) {
      // The server already ended this reply; its audio is only still playing
      // here. New output is a new turn (usually Gemini answering the learner
      // on its own), never more of the old reply, so the app gets to decide
      // what the learner said before anything else is played.
      this.emit({
        type: "response.output_audio.done",
        response_id: this.activeResponse.id,
      });
      this.finishActiveResponse("response.done");
    }
    const isUnrequestedOutput =
      hasOutput &&
      !this.activeResponse &&
      this.pendingResponses.length === 0 &&
      this.pendingManualResponses.length === 0;
    let beganSuppressingAutoTurn = false;
    let finalizedAutoTurnInputBeforeEnsure = false;

    if (this.allowAutoTurns) {
      const shouldFinalizeInitialAutoTurn =
        (isUnrequestedOutput || (hasModelTurn && !this.activeResponse)) &&
        this.inputTranscript.trim();
      // In Gemini Live native audio, inputTranscription often arrives one or
      // more frames AFTER the first modelTurn audio chunk. Finalize it as soon
      // as ASR settles on an active auto-turn so client fast-paths (such as
      // post-answer "yes" -> next_item or navigation) can cancel hallucinated
      // speech immediately instead of waiting for turnComplete.
      const shouldFinalizeLateAutoTurn =
        Boolean(this.activeResponse?.isAutoTurn) &&
        !this.activeResponse.autoTurnInputFinalized &&
        Boolean(this.inputTranscript.trim()) &&
        (inputTranscriptionFinished ||
          (hasOutput && !hasInputTranscriptionChunk));

      if (shouldFinalizeInitialAutoTurn || shouldFinalizeLateAutoTurn) {
        this.autoTurnCanceledByClient = false;
        if (this.activeResponse?.isAutoTurn) {
          this.activeResponse.autoTurnInputFinalized = true;
        } else {
          finalizedAutoTurnInputBeforeEnsure = true;
        }
        await this.finalizeInputTranscript({ hasModelOutput: true });
        if (this.autoTurnCanceledByClient) {
          this.autoTurnCanceledByClient = false;
          this.suppressAutoTurn = true;
          beganSuppressingAutoTurn = true;
        }
      }
    } else {
      if (isUnrequestedOutput) {
        if (!this.suppressAutoTurn) {
          this.traceVoiceRoute("model began answering on its own -> held back until the app decides");
        }
        // Gemini's default automatic VAD has already started an unsolicited model
        // turn. Gate manual dispatch BEFORE delivering the transcript: the transcript
        // callback synchronously queues the app-directed Tutor response, and setting
        // this afterward lets that second request interrupt/overlap the automatic one.
        this.suppressAutoTurn = true;
        beganSuppressingAutoTurn = true;
        if (this.inputTranscript.trim()) {
          await this.finalizeInputTranscript({ hasModelOutput: false });
        }
      }

      if (hasModelTurn && this.inputTranscript.trim() && !this.activeResponse) {
        // Same ordering guarantee for payload shapes where modelTurn is the first
        // indication that Gemini began its automatic response.
        this.suppressAutoTurn = true;
        beganSuppressingAutoTurn = true;
        await this.finalizeInputTranscript({ hasModelOutput: false });
      }
    }

    if (beganSuppressingAutoTurn) {
      // Preserve the existing low-latency behavior: send the queued app-directed
      // prompt now so it interrupts the unwanted automatic reply. Suppression stays
      // active until the matching interrupted/turnComplete signal is discarded.
      this.dispatchNextManualResponse({
        allowWhileSuppressingAutoTurn: true,
      });
    }

    if (this.suppressAutoTurn) {
      if (serverContent.turnComplete || serverContent.interrupted) {
        this.suppressAutoTurn = false;
        this.dispatchNextManualResponse();
      }
      return;
    }

    if (hasModelTurn || serverContent.outputTranscription?.text) {
      const active = this.ensureActiveResponse(delayRemaining);
      if (finalizedAutoTurnInputBeforeEnsure && active?.isAutoTurn) {
        active.autoTurnInputFinalized = true;
      }
    }

    if (this.activeResponse && serverContent.outputTranscription?.text) {
      this.activeResponse.hasOutputTranscription = true;
      this.activeResponse.text += serverContent.outputTranscription.text;
      this.emitOrBuffer(
        {
          type: "event",
          event: {
            type: "response.audio_transcript.delta",
            response_id: this.activeResponse.id,
            delta: serverContent.outputTranscription.text,
          },
        },
        delayRemaining,
      );
    }

    const modelText = textFromModelTurn(serverContent.modelTurn);
    if (this.activeResponse && modelText) {
      // In AUDIO mode, outputTranscription is the learner-facing transcript of
      // modelTurn's audio. Some Gemini/SDK payloads also contain text parts in
      // modelTurn; emitting both produces two paraphrased replies in one bubble.
      // Hold model text only as a fallback for sessions where transcription was
      // unavailable, and choose that fallback once the server closes the turn.
      this.activeResponse.modelTextFallback += `${
        this.activeResponse.modelTextFallback ? " " : ""
      }${modelText}`;
    }

    const audioParts = audioPartsFromModelTurn(serverContent.modelTurn);
    const isMutedByBargeIn = Boolean(
      this.bargeInResponseId &&
        (!this.activeResponse ||
          this.activeResponse.id === this.bargeInResponseId ||
          this.bargeInResponseId === "__pending__"),
    );
    if (audioParts.length && !isMutedByBargeIn) {
      for (const inlineData of audioParts) {
        this.emitOrBuffer(
          { type: "audio", data: inlineData.data },
          delayRemaining,
        );
      }
    }

    if (serverContent.turnComplete && this.activeResponse) {
      this.bargeInResponseId = null;
      this.flushModelTextFallback(delayRemaining);
      this.serverTurnComplete = true;
      this.emitOrBuffer({ type: "turnComplete" }, delayRemaining);
    } else if (serverContent.turnComplete) {
      this.bargeInResponseId = null;
    }

    if (serverContent.turnComplete && this.inputTranscript.trim()) {
      await this.finalizeInputTranscript({ hasModelOutput: false });
    }
  }

  applyInputAudioEnabled() {
    // This is the billing gate, not only a UI mute. Disabled means no PCM
    // audio is sent to Gemini Live. Session resets temporarily force the
    // effective gate closed without changing the Tutor's latest desired state.
    const enabled = !!this.desiredInputAudioEnabled && !this.resettingSession;
    this.inputAudioEnabled = enabled;
    try {
      this.mediaStream?.getAudioTracks?.().forEach((track) => {
        track.enabled = enabled;
      });
    } catch {
      // Track state is best-effort; the bridge-level gate below is authoritative.
    }
    if (enabled && this.audioContext?.state === "suspended") {
      // Mobile browsers can suspend Web Audio between Tutor turns. Re-arm the
      // worklet whenever listening resumes so a live mic track cannot appear
      // enabled while producing no PCM buffers.
      this.audioContext.resume().catch(() => {});
    }
    if (!enabled) {
      this.inputSpeechActiveUntil = 0;
    }
  }

  setInputAudioEnabled(enabled) {
    this.desiredInputAudioEnabled = !!enabled;
    this.applyInputAudioEnabled();
  }

  handleInputAudioBuffer(buffer) {
    if (
      this.closed ||
      this.readyState !== "open" ||
      this.resettingSession ||
      !this.inputAudioEnabled
    ) {
      return;
    }

    const rms = getPcm16Rms(buffer);
    const now =
      typeof performance !== "undefined" && performance.now
        ? performance.now()
        : Date.now();
    const isSpeech = rms >= INPUT_SILENCE_RMS_THRESHOLD;

    if (isSpeech) {
      const wasSpeechActive = now <= this.inputSpeechActiveUntil;
      this.inputSpeechActiveUntil =
        now + (this.speechHoldMs || INPUT_SPEECH_HOLD_MS);
      if (!wasSpeechActive) {
        this.lastLocalSpeechActivityAt = now;
        this.localSpeechStartedAt = now;
        void this.emit({ type: "input_audio_buffer.local_speech_started" });
      } else if (now - this.lastLocalSpeechActivityAt >= 1000) {
        this.lastLocalSpeechActivityAt = now;
        void this.emit({ type: "input_audio_buffer.local_speech_active" });
      }
      if (this.scheduledSources.size === 0) {
        if (this.responseTimer) {
          clearTimeout(this.responseTimer);
          this.responseTimer = null;
        }
        if (this.responseBuffer.length > 0) {
          console.log(
            `[gemini-live] User started speaking, discarding ${this.responseBuffer.length} buffered items`,
          );
          this.responseBuffer = [];
        }
      }
    }

    // Smart local barge-in (opt-in for Voice-Only Mode): wait ~350ms after
    // playback starts so browser AEC converges on the assistant's audio, then
    // cut local playback only after >= 180ms of sustained speech above an
    // elevated threshold (preventing 5ms echo transients from clipping greetings
    // while still letting the learner interrupt naturally mid-sentence).
    if (this.allowBargeIn && this.scheduledSources.size > 0) {
      const frameMs = getPcm16DurationMs(buffer);
      const playbackElapsedMs = this.playbackStartedAt
        ? now - this.playbackStartedAt
        : 0;
      const bargeInThreshold = Math.max(
        INPUT_SILENCE_RMS_THRESHOLD * 6.5,
        0.045,
      );
      if (playbackElapsedMs >= 350 && rms >= bargeInThreshold) {
        this.bargeInSpeechMs += frameMs;
        this.bargeInSilenceMs = 0;
        if (this.bargeInSpeechMs >= 180) {
          this.bargeInSpeechMs = 0;
          this.bargeInSilenceMs = 0;
          this.bargeInResponseId = this.activeResponse?.id || "__pending__";
          if (this.responseTimer) {
            clearTimeout(this.responseTimer);
            this.responseTimer = null;
          }
          this.responseBuffer = [];
          this.interruptPlayback();
          void this.emit({ type: "input_audio_buffer.barge_in" });
        }
      } else if (this.bargeInSpeechMs > 0) {
        this.bargeInSilenceMs += frameMs;
        if (this.bargeInSilenceMs >= 80) {
          this.bargeInSpeechMs = 0;
          this.bargeInSilenceMs = 0;
        }
      }
    } else {
      this.bargeInSpeechMs = 0;
      this.bargeInSilenceMs = 0;
    }

    // Gemini Live's automatic VAD is designed for a continuous audio stream.
    // Filtering here used to discard quiet/short answers before Gemini could
    // recognize them, and gaps in the stream could leave its turn detector
    // waiting. Input is already disabled while the tutor speaks and sessions
    // auto-close after inactivity, so forwarding every enabled buffer is bounded.
    this.sendInputAudioBuffer(buffer);
  }

  sendInputAudioBuffer(buffer) {
    if (
      this.closed ||
      this.readyState !== "open" ||
      this.resettingSession ||
      !this.inputAudioEnabled ||
      !this.session ||
      !buffer?.byteLength
    ) {
      return;
    }
    this.session
      .sendAudioRealtime({
        mimeType: `audio/pcm;rate=${INPUT_SAMPLE_RATE}`,
        data: toBase64(buffer),
      })
      .catch((error) => this.handleError(error));
  }

  ensureActiveResponse(delayRemaining = 0) {
    if (this.activeResponse) return this.activeResponse;
    const queued = this.pendingResponses.shift();
    this.traceVoiceRoute(queued
      ? `reply playing for app request "${queued.metadata?.kind || "turn"}"`
      : this.allowAutoTurns
        ? "auto reply playing"
        : "reply playing WITHOUT an app request");
    this.activeResponse = queued || {
      id: `gemini_${uid()}`,
      metadata: {},
      text: "",
      modelTextFallback: "",
      hasOutputTranscription: false,
      started: false,
      startTimeoutId: null,
      isAutoTurn: true,
      autoTurnInputFinalized: false,
    };
    this.serverTurnComplete = false;
    if (
      this.bargeInResponseId &&
      this.bargeInResponseId !== this.activeResponse.id
    ) {
      this.bargeInResponseId = null;
    }
    this.clearManualResponseStartTimeout(this.activeResponse);
    if (!this.activeResponse.started) {
      this.activeResponse.started = true;
      this.emitOrBuffer(
        {
          type: "event",
          event: {
            type: "response.created",
            response: {
              id: this.activeResponse.id,
              metadata: this.activeResponse.metadata || {},
            },
          },
        },
        delayRemaining,
      );
    }
    return this.activeResponse;
  }

  flushModelTextFallback(delayRemaining = 0) {
    const response = this.activeResponse;
    if (
      !response ||
      response.hasOutputTranscription ||
      !response.modelTextFallback
    ) {
      return;
    }
    const text = response.modelTextFallback;
    response.modelTextFallback = "";
    response.text += text;
    this.emitOrBuffer(
      {
        type: "event",
        event: {
          type: "response.text.delta",
          response_id: response.id,
          delta: text,
        },
      },
      delayRemaining,
    );
  }

  async finalizeInputTranscript({ hasModelOutput = false } = {}) {
    const transcript = this.inputTranscript.replace(/\s+/g, " ").trim();
    this.inputTranscript = "";
    this.bargeInResponseId = null;
    if (!transcript) return;
    this.lastLearnerTranscript = transcript;
    this.lastLearnerTranscriptAt = this.clockNow();
    this.traceVoiceRoute(`heard "${transcript}"${this.activeResponse ? ` while reply ${this.activeResponse.metadata?.kind || this.activeResponse.id} is active` : ""}`);
    await this.emit({ type: "input_audio_buffer.speech_stopped" });
    await this.emit({ type: "input_audio_buffer.committed" });
    await this.emit({
      type: "conversation.item.input_audio_transcription.completed",
      transcript,
      hasModelOutput: Boolean(hasModelOutput),
    });
  }

  playAudio(base64Audio) {
    if (!base64Audio || !this.audioContext || !this.playbackAnalyser) return;
    try {
      const bytes = fromBase64(base64Audio);
      const evenLength = bytes.byteLength - (bytes.byteLength % 2);
      const samples = new Int16Array(bytes, 0, evenLength / 2);
      const buffer = this.audioContext.createBuffer(
        1,
        samples.length,
        OUTPUT_SAMPLE_RATE,
      );
      const channel = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i += 1) {
        channel[i] = samples[i] / 32768;
      }
      const source = this.audioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(this.playbackAnalyser);
      source.onended = () => {
        this.scheduledSources.delete(source);
        if (this.scheduledSources.size === 0) {
          this.playbackStartedAt = 0;
        }
        this.checkAndFinalizeResponse();
      };
      if (this.scheduledSources.size === 0) {
        this.playbackStartedAt =
          typeof performance !== "undefined" && performance.now
            ? performance.now()
            : Date.now();
      }
      this.scheduledSources.add(source);
      if (this.audioContext.state === "suspended") {
        this.audioContext.resume().catch(() => {});
      }
      this.nextStartTime = Math.max(
        this.audioContext.currentTime + 0.02,
        this.nextStartTime,
      );
      source.start(this.nextStartTime);
      // Keep only scheduled/unplayed PCM; completed chunks are released by
      // onended. Pause can trim the current chunk at its exact sample offset.
      source.pausedPcm = bytes;
      source.pausedStartTime = this.nextStartTime;
      this.nextStartTime += buffer.duration;
    } catch (error) {
      this.handleError(error);
    }
  }

  emitOrBuffer(item, delayRemaining) {
    if (delayRemaining > 0) {
      this.responseBuffer.push(item);
      this.scheduleResponseBuffer(delayRemaining);
    } else {
      this.flushResponseItem(item);
    }
  }

  flushResponseItem(item) {
    if (item.type === "audio") {
      this.playAudio(item.data);
    } else if (item.type === "event") {
      this.emit(item.event);
    } else if (item.type === "turnComplete") {
      this.checkAndFinalizeResponse();
    }
  }

  scheduleResponseBuffer(delayMs) {
    if (this.responseTimer) return;
    this.responseTimer = setTimeout(() => {
      this.responseTimer = null;
      if (this.closed || this.resettingSession) return;
      console.log(
        `[gemini-live] VAD pause elapsed, flushing ${this.responseBuffer.length} buffered items`,
      );
      const items = this.responseBuffer;
      this.responseBuffer = [];
      for (const item of items) {
        this.flushResponseItem(item);
      }
    }, delayMs);
  }

  checkAndFinalizeResponse() {
    if (this.savedPlayback && this.scheduledSources.size === 0) {
      const { onComplete } = this.savedPlayback;
      this.savedPlayback = null;
      if (!this.closed) onComplete();
      return;
    }
    if (
      this.serverTurnComplete &&
      this.activeResponse &&
      this.responseBuffer.length === 0 &&
      this.scheduledSources.size === 0 &&
      !this.responseTimer
    ) {
      this.emit({
        type: "response.output_audio.done",
        response_id: this.activeResponse.id,
      });
      this.finishActiveResponse("response.done");
    }
  }

  // How much of the voice's speech is already scheduled but not yet heard
  // (ms). Lets app audio wait for the voice's sentence instead of clipping it.
  pendingOutputMs() {
    if (!this.audioContext || this.scheduledSources.size === 0) return 0;
    return Math.max(0, (this.nextStartTime - this.audioContext.currentTime) * 1000);
  }

  interruptPlayback() {
    this.savedPlayback = null;
    this.playbackStartedAt = 0;
    for (const source of this.scheduledSources) {
      try {
        source.stop(0);
      } catch {
        // The source may already have ended.
      }
    }
    this.scheduledSources.clear();
    if (this.audioContext) {
      this.nextStartTime = this.audioContext.currentTime;
    }
  }

  capturePausedOutput() {
    const response = this.savedPlayback?.snapshot || this.activeResponse;
    if (!response) return null;
    const now = this.audioContext?.currentTime || 0;
    const chunks = [];
    for (const source of this.scheduledSources) {
      const bytes = source.pausedPcm;
      if (!bytes) continue;
      const offset = Math.min(bytes.byteLength,
        Math.max(0, Math.floor((now - source.pausedStartTime) * OUTPUT_SAMPLE_RATE)) * 2);
      if (offset < bytes.byteLength) chunks.push(toBase64(bytes.slice(offset)));
    }
    for (const item of this.responseBuffer) {
      if (item.type === "audio") chunks.push(item.data);
    }
    return {
      chunks,
      text: response.text || response.modelTextFallback || "",
      complete: this.savedPlayback ? response.complete : this.serverTurnComplete,
    };
  }

  playSavedOutput(snapshot, onComplete) {
    this.savedPlayback = { snapshot, onComplete };
    snapshot.chunks.forEach((chunk) => this.playAudio(chunk));
    this.checkAndFinalizeResponse();
  }

  setOutputGain(value) {
    const raw = Number(value);
    if (!Number.isFinite(raw)) return;
    // Gemini Live PCM audio is 16-bit normalized full-scale speech.
    // Digital gain multipliers above 1.0 push waveform peaks past 0 dBFS into
    // severe digital clipping, turning vocal formants into buzzing square waves (honks).
    // Safely clamp gain to 1.0 (unity) and map any legacy boosted setting (e.g. 3.5) back to 1.0.
    const v = raw > 1.2 ? 1.0 : Math.max(0, Math.min(1.0, raw));
    this.outputGain = v;
    if (!this.playbackGain) return;
    try {
      const now = this.audioContext?.currentTime ?? 0;
      this.playbackGain.gain.setTargetAtTime(v, now, 0.02);
    } catch {
      this.playbackGain.gain.value = v;
    }
  }

  finishActiveResponse(type = "response.done") {
    if (!this.activeResponse) return;
    const response = this.activeResponse;
    this.clearManualResponseStartTimeout(response);
    this.emit({
      type,
      response_id: response.id,
      response: { id: response.id, metadata: response.metadata || {} },
    });
    this.activeResponse = null;
    if (type === "response.done") {
      this.completedResponsesSinceReset += 1;
      if (
        this.sessionResponseLimit > 0 &&
        this.completedResponsesSinceReset >= this.sessionResponseLimit
      ) {
        this.resetPending = true;
        this.resetLiveSessionSoon();
      }
    }
    this.dispatchNextManualResponse();
  }

  resetLiveSessionSoon() {
    if (
      this.closed ||
      this.resettingSession ||
      this.activeResponse ||
      this.pendingResponses.length
    ) {
      return;
    }
    this.resetLiveSession().catch((error) => this.handleError(error));
  }

  async resetLiveSession() {
    if (this.closed || this.resettingSession) return;
    // Live bills the accumulated session context on later turns, so reset
    // periodically to bound multi-turn lesson cost.
    console.info(
      `[gemini-live] resetting session to truncate context after ${this.completedResponsesSinceReset} responses`,
    );
    this.resettingSession = true;
    this.applyInputAudioEnabled();
    const oldSession = this.session;
    this.session = null;
    this.suppressAutoTurn = false;
    this.inputTranscript = "";
    this.dropParkedIntentToolCall();
    try {
      await oldSession?.close?.();
    } catch {
      // The old socket may already be closed.
    }
    try {
      if (this.closed) return;
      this.session = await this.connectLiveSession();
      this.completedResponsesSinceReset = 0;
      this.resetPending = false;
      this.fullInstructionPromptsRemaining = 1;
      this.receiveLoopPromise = this.receiveLoop();
      this.resettingSession = false;
      this.applyInputAudioEnabled();
      this.dispatchNextManualResponse();
    } finally {
      this.resettingSession = false;
      this.applyInputAudioEnabled();
    }
  }

  getSenders() {
    return [];
  }

  getReceivers() {
    return [];
  }

  async close() {
    if (this.closed) return;
    this.closed = true;
    this.abortCleanup?.();
    this.readyState = "closed";
    this.dropParkedIntentToolCall();
    if (this.responseTimer) {
      clearTimeout(this.responseTimer);
      this.responseTimer = null;
    }
    this.responseBuffer = [];
    [
      ...this.pendingManualResponses,
      ...this.pendingResponses,
      this.activeResponse,
    ]
      .filter(Boolean)
      .forEach((response) => this.clearManualResponseStartTimeout(response));
    this.pendingManualResponses = [];
    this.pendingResponses = [];
    this.interruptPlayback();
    try {
      this.workletNode?.port && (this.workletNode.port.onmessage = null);
      this.workletNode?.disconnect();
    } catch {
      // Audio graph cleanup is best-effort.
    }
    try {
      this.micSource?.disconnect();
    } catch {
      // Audio graph cleanup is best-effort.
    }
    try {
      this.micAnalyser?.disconnect();
    } catch {
      // Audio graph cleanup is best-effort.
    }
    this.micAnalyser = null;
    this.micFloatBuffer = null;
    try {
      this.playbackAnalyser?.disconnect();
    } catch {
      // Audio graph cleanup is best-effort.
    }
    try {
      this.playbackGain?.disconnect();
    } catch {
      // Audio graph cleanup is best-effort.
    }
    try {
      this.mediaStream?.getTracks?.().forEach((track) => track.stop());
    } catch {
      // Media tracks may already be stopped by the Tutor cleanup.
    }
    try {
      await this.session?.close();
    } catch {
      // The WebSocket may already be closed by the server.
    }
    if (this.ownsAudioContext !== false) {
      try {
        await this.audioContext?.close?.();
      } catch {
        // The context may already be closed by the Tutor cleanup.
      }
    }
  }

  handleError(error) {
    const message = error?.message || String(error);
    this.onError?.(message);
    this.emit({
      type: "error",
      error: { message },
    });
  }

  async emit(event) {
    if (!this.onEvent) return;
    await this.onEvent({ data: JSON.stringify(event) });
  }
}
