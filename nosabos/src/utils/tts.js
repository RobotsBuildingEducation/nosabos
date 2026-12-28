import { appCheckFetch } from "../firebaseResources/firebaseResources";
import useUserStore from "../hooks/useUserStore.js";
import { connectGeminiLiveNarration, getActiveGeminiLiveModel, OUTPUT_SAMPLE_RATE, prepareGeminiLivePass } from "./geminiLiveBridge.js";
import { CHARACTER_VOICES, getGeminiLiveVoiceForModel, resolveGeminiTTSVoice } from "./geminiLiveVoices.js";
import { isStrayNarration, prepareTTSCacheAudio, prepareTTSRecording } from "./ttsCacheAudio.js";
import { createPcmPlayer } from "./ttsPcmPlayer.js";
import { createSpareConnection } from "./ttsSpareConnection.js";

// Speech comes from Gemini Live. VITE_TTS_PROVIDER=openai goes back to OpenAI
// Realtime (one voice, since the cast's voices are Gemini's) until Gemini
// speech is verified on every device. After that, delete this switch and
// getOpenAIPlayer; the ?tutorRealtime=openai voice preview is its other user.
const TTS_PROVIDER = import.meta.env?.VITE_TTS_PROVIDER === "openai" ? "openai" : "gemini";
const REALTIME_MODEL =
  (import.meta.env?.VITE_REALTIME_MODEL || "gpt-realtime-2.1-mini") + "";
const PROXIED_HOSTNAMES = new Set([
  "piyali.app",
  "www.piyali.app",
  "nosabos.app",
  "www.nosabos.app",
]);

function getProxyBaseUrl() {
  if (typeof window !== "undefined" && window.location?.hostname) {
    const host = window.location.hostname.toLowerCase();
    if (PROXIED_HOSTNAMES.has(host)) {
      return `${window.location.origin}/api/tts-proxy`;
    }
  }
  return import.meta.env?.VITE_REALTIME_URL || "";
}

// OpenAI voices, for live OpenAI calls and the OpenAI player. Gemini speech
// treats these names as "no voice chosen".
export const DEFAULT_TTS_VOICE = "ash";

const REALTIME_URL = getProxyBaseUrl()
  ? `${getProxyBaseUrl()}?model=${encodeURIComponent(REALTIME_MODEL)}`
  : "";

export const TTS_LANG_TAG = {
  ar: "ar-EG",
  zh: "zh-CN",
  en: "en-US",
  es: "es-MX",
  pt: "pt-BR",
  fr: "fr-FR",
  it: "it-IT",
  hi: "hi-IN",
  nl: "nl-NL",
  nah: "es-MX",
  ru: "ru-RU",
  ja: "ja-JP",
  de: "de-DE",
  el: "el-GR",
  pl: "pl-PL",
  ga: "ga-IE",
  yua: "es-MX",
};

// Default to opus for size efficiency; allow callers to request lower-latency formats
export const DEFAULT_TTS_FORMAT = "opus";
export const LOW_LATENCY_TTS_FORMAT = "wav";
// Only recordings made after successful generation AND complete playout are
// reusable. Older versions may contain truncated audio; never promote them.
// Bump the Gemini one whenever the narration instructions change.
const GEMINI_CACHE_FORMAT = "gemini-live-v1";
const REALTIME_CACHE_FORMAT = "realtime-v7";
const CACHE_AUDIO_PREPARATION_VERSION = 1;
const REALTIME_CACHE_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4;codecs=mp4a.40.2",
  "audio/mp4",
];

// Voices supported by BOTH TTS API and Realtime API
// Note: fable, onyx, nova are TTS-only and NOT supported by Realtime API
const SUPPORTED_TTS_VOICES = new Set([
  "alloy",
  "echo",
  "shimmer",
  "coral",
  "verse",
  "ballad",
  "ash",
  "sage",
  "marin",
  "cedar",
]);

export const TTS_VOICE_OPTIONS = [
  { value: "alloy", type: "boy", description: "Balanced and neutral" },
  { value: "coral", type: "girl", description: "Bright and friendly" },
  { value: "ash", type: "boy", description: "Calm and steady" },
  { value: "shimmer", type: "girl", description: "Soft and upbeat" },
  { value: "ballad", type: "boy", description: "Smooth and dramatic" },
  { value: "sage", type: "girl", description: "Warm and composed" },
  { value: "cedar", type: "boy", description: "Deep and grounded" },
  { value: "marin", type: "girl", description: "Cheerful and warm" },
  { value: "echo", type: "boy", description: "Crisp and energetic" },
  { value: "verse", type: "boy", description: "Expressive and clear" },
];

// Array version for random selection
const TTS_VOICES_ARRAY = Array.from(SUPPORTED_TTS_VOICES);
/**
 * Returns a randomly selected voice from the available TTS voices.
 * Use this only when a truly fresh random voice is needed.
 */
export function getRandomVoice() {
  const index = Math.floor(Math.random() * TTS_VOICES_ARRAY.length);
  return TTS_VOICES_ARRAY[index];
}

/**
 * A character's own voice. "" (the learner's tutor voice) for anyone else.
 */
export function getCharacterVoice(characterId) {
  return CHARACTER_VOICES[characterId]?.voice || "";
}

/**
 * Returns the voice personality description for a given character type.
 */
export function getCharacterPersonality(characterId) {
  return CHARACTER_VOICES[characterId]?.personality || null;
}

function sanitizeVoice(voice) {
  return SUPPORTED_TTS_VOICES.has(voice) ? voice : DEFAULT_TTS_VOICE;
}

// The voice to ask OpenAI Realtime for. Live OpenAI calls (Chat,
// Conversations, Help Chat, placement test) must use this: a Gemini voice
// name makes OpenAI reject the session. Speech buttons don't need it.
export function normalizeTTSVoice(voice) {
  return sanitizeVoice(voice);
}

export function getTTSVoiceOption(voice) {
  const normalized = sanitizeVoice(voice);
  return (
    TTS_VOICE_OPTIONS.find((option) => option.value === normalized) ||
    TTS_VOICE_OPTIONS[0]
  );
}

// Kept for older callers. Speech screens get ready through openSpeechScreen().
export function warmRealtimeTTS() {
  return Promise.resolve(false);
}
export function setTTSConnectionWarmupEnabled() {}

// On screens with speech buttons, the next line gets a head start: an access
// pass from the moment the screen opens and, once the learner has played a line,
// a connection waiting in that line's voice. Both are renewed after each line
// and on taps, never on a timer, so a screen left alone goes quiet.
let speechScreens = 0;
let spareScreens = 0; // Those that keep a connection waiting.
let lastLineSetup = null;
const spareConnection = createSpareConnection({ connect: connectGeminiLiveNarration });

function getReadyToSpeak() {
  if (!speechScreens || TTS_PROVIDER !== "gemini") return;
  if (typeof document !== "undefined" && document.hidden) return;
  if (spareScreens && lastLineSetup) spareConnection.open(lastLineSetup);
  else prepareGeminiLivePass();
}

// Returns the function to call when the screen closes. Components use the
// useSpeechReady hook.
export function openSpeechScreen({ keepConnection = true } = {}) {
  speechScreens++;
  if (keepConnection) spareScreens++;
  getReadyToSpeak();
  let open = true;
  return () => {
    if (!open) return;
    open = false;
    speechScreens--;
    if (keepConnection && !--spareScreens) spareConnection.close();
  };
}

// A real 50ms silent PCM clip. An empty WAV can leave play() pending on iOS.
const TTS_UNLOCK_AUDIO = "data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA";

// "play-and-talk" (PlayAndRecord) supports both TTS playback and mic capture.
// "playback" is output-only and makes getUserMedia throw
// "AudioSession category not compatible with audio capture" on mobile Safari,
// which broke Tutor / Conversations / every other mic surface.
export function ensureTalkAudioSession() {
  if (typeof navigator !== "undefined" && navigator.audioSession) {
    try {
      if (navigator.audioSession.type !== "play-and-talk") {
        navigator.audioSession.type = "play-and-talk";
      }
    } catch {
      // Best-effort audio session configuration.
    }
  }
}

export function activatePlaybackAudioSession() {
  ensureTalkAudioSession();
}

// Live speech plays through one shared Web Audio context. Browsers only let it
// start from a tap, so every tap starts it, and it sleeps again when nothing
// has spoken for a while.
const AUDIO_CONTEXT_IDLE_MS = 15000;
let ttsAudioContext = null;
let liveStreams = 0;
let audioContextSleepTimer = null;

function wakeTTSAudioContext() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!ttsAudioContext || ttsAudioContext.state === "closed") ttsAudioContext = new Ctx();
  // Safari also reports "interrupted" (a phone call), not just "suspended".
  if (ttsAudioContext.state !== "running") {
    void ttsAudioContext.resume().catch(() => {});
  }
  letTTSAudioContextSleep();
  return ttsAudioContext;
}

function letTTSAudioContextSleep() {
  clearTimeout(audioContextSleepTimer);
  if (liveStreams) return;
  audioContextSleepTimer = setTimeout(() => {
    void ttsAudioContext?.suspend().catch(() => {});
  }, AUDIO_CONTEXT_IDLE_MS);
}

function createUnlockedTTSAudio() {
  activatePlaybackAudioSession();
  try {
    const warm = new Audio();
    warm.playsInline = true;
    warm.muted = false;
    warm.volume = 1;
    warm.src = TTS_UNLOCK_AUDIO;
    // Call synchronously inside the gesture, with audible playback permission.
    // The samples themselves are silent. Never await this best-effort unlock or
    // pause in a later callback: by then this element may be narrating speech.
    void warm.play()?.catch(() => {});
    return warm;
  } catch {
    return null;
  }
}

export async function createWarmTTSAudio() {
  return createUnlockedTTSAudio();
}

export function primeTTSAudio() {
  try { wakeTTSAudioContext(); } catch { /* Best effort: playing reports it. */ }
  if (!sharedWarmAudio) {
    sharedWarmAudio = createUnlockedTTSAudio();
  } else {
    // A touchstart may not carry playback permission. Retry on the actual
    // click using the same element, still synchronously within the gesture.
    try { void sharedWarmAudio.play()?.catch(() => {}); } catch { /* Best effort. */ }
  }
  return Promise.resolve(sharedWarmAudio);
}

async function consumeSharedWarmAudio() {
  const audio = sharedWarmAudio;
  sharedWarmAudio = null;
  if (!audio) return createUnlockedTTSAudio();
  try { void audio.play()?.catch(() => {}); } catch { /* Best effort. */ }
  return audio;
}

function withTTSTimeout(promise, timeoutMs, message) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), timeoutMs);
    }),
  ]).finally(() => clearTimeout(timer));
}

// ============================================================================
// CACHING LAYER
// ============================================================================

// In-memory cache for current session (instant access)
const memoryCache = new Map();
let sharedWarmAudio = null;

// IndexedDB configuration
const DB_NAME = "tts-audio-cache";
const DB_VERSION = 1;
const STORE_NAME = "audio";
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// IndexedDB instance (lazy initialized)
let dbPromise = null;

/**
 * Generate a cache key from the exact playback inputs.
 */
function getCacheKey(text, langTag, responseFormat, voice, personality = "") {
  const normalizedText = (text || "").trim().replace(/\s+/g, " ");
  const normalizedPersonality = (personality || "").trim().replace(/\s+/g, " ");
  return [
    "v2",
    responseFormat,
    langTag,
    voice,
    normalizedPersonality,
    normalizedText,
  ].join("::");
}

// The model is part of the key: a line recorded by a fallback model, in its
// stand-in voice, must never answer for the voice the learner chose.
function getGeminiCacheKey({ text, langTag, model, voice }) {
  return getCacheKey(text, langTag, `${GEMINI_CACHE_FORMAT}::${model}`, voice);
}

// Voices for a line: the cast member or Gemini voice asked for, else the
// learner's tutor voice for the line's language.
function resolveGeminiVoices(voice, langTag) {
  const progress = useUserStore.getState().user?.progress;
  // Nahuatl and Yucatec Maya borrow Spanish's tag but have no voice of their
  // own, so learners practicing them hear the same backup voice as in Tutor.
  const practicing = progress?.targetLang;
  const targetLang = TTS_LANG_TAG[practicing] === langTag ? practicing : langTag;
  return resolveGeminiTTSVoice({ voice, targetLang, progress });
}

// The saved clip a line would play right now.
function resolveCacheKey({ text, langTag, voice, personality, provider = TTS_PROVIDER }) {
  if (provider === "openai") {
    return getCacheKey(text, langTag, REALTIME_CACHE_FORMAT, sanitizeVoice(voice), personality);
  }
  const voices = resolveGeminiVoices(voice, langTag);
  const model = getActiveGeminiLiveModel();
  return getGeminiCacheKey({
    text,
    langTag,
    model,
    voice: getGeminiLiveVoiceForModel(voices.voice, model, voices.classicVoice),
  });
}

// The name a clip is stored under on Cloudflare, which refuses names over 512
// characters. Long story lines pass that, so Gemini clips use a fingerprint.
async function getEdgeCacheKey(cacheKey) {
  if (!cacheKey.includes(`::${GEMINI_CACHE_FORMAT}::`)) return cacheKey;
  if (!globalThis.crypto?.subtle) return "";
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(cacheKey));
  const hex = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `gemini-tts-v1-${hex}`;
}

/**
 * Open/initialize IndexedDB
 */
function openDB() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === "undefined") {
      resolve(null);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.warn("TTS IndexedDB failed to open:", request.error);
      resolve(null);
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "key" });
        store.createIndex("timestamp", "timestamp", { unique: false });
      }
    };
  });

  return dbPromise;
}

/**
 * Get audio blob from IndexedDB
 */
async function getFromIndexedDB(key) {
  // Storage is optional. A blocked IndexedDB request must not block narration.
  return withTTSTimeout(readFromIndexedDB(key), 1500, "TTS cache lookup timed out")
    .catch(() => null);
}

async function readFromIndexedDB(key) {
  try {
    const db = await openDB();
    if (!db) return null;

    return new Promise((resolve) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(key);

      request.onsuccess = async () => {
        const result = request.result;
        if (!result) {
          resolve(null);
          return;
        }

        // Check TTL
        if (Date.now() - result.timestamp > CACHE_TTL_MS) {
          // Expired - delete async and return null
          deleteFromIndexedDB(key);
          resolve(null);
          return;
        }

        // v6 contains complete recordings, but older entries include connection
        // silence. Repair those once without generating them again.
        if (result.audioPreparationVersion !== CACHE_AUDIO_PREPARATION_VERSION) {
          const prepared = await prepareTTSCacheAudio(result.blob);
          if (prepared.isSilent) {
            deleteFromIndexedDB(key);
            resolve(null);
            return;
          }
          if (prepared.prepared && prepared.blob) {
            await saveToIndexedDB(key, prepared.blob, {
              timestamp: result.timestamp,
              audioPreparationVersion: CACHE_AUDIO_PREPARATION_VERSION,
            });
            resolve(prepared.blob);
            return;
          }
          resolve(result.blob);
          return;
        }
        resolve(result.blob);
      };

      request.onerror = () => {
        resolve(null);
      };
    });
  } catch {
    return null;
  }
}

/**
 * Save audio blob to IndexedDB
 */
async function saveToIndexedDB(key, blob, metadata = {}) {
  try {
    const db = await openDB();
    if (!db) return;

    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    await new Promise((resolve, reject) => {
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
      store.put({ key, blob, timestamp: Date.now(), ...metadata });
    });
  } catch (error) {
    console.warn("TTS IndexedDB save failed:", error);
  }
}

/**
 * Delete expired entry from IndexedDB
 */
async function deleteFromIndexedDB(key) {
  try {
    const db = await openDB();
    if (!db) return;

    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    store.delete(key);
  } catch {
    // Ignore deletion errors
  }
}

function getWorkerAudioUrl(realtimeUrl, key) {
  if (!key) return "";
  const target = realtimeUrl || getProxyBaseUrl();
  if (!target) return "";
  try {
    const base = new URL(
      target,
      typeof window !== "undefined" && window.location?.origin
        ? window.location.origin
        : "https://piyali.app",
    );
    const basePath = base.pathname.replace(/\/+$/, "");
    return `${base.origin}${basePath}/audio/${encodeURIComponent(key)}`;
  } catch {
    return "";
  }
}

function safeLogInfo(...args) {
  if (import.meta.env?.DEV && typeof console !== "undefined" && typeof console.info === "function") {
    console.info(...args);
  }
}

function safeLogWarn(...args) {
  if (import.meta.env?.DEV && typeof console !== "undefined" && typeof console.warn === "function") {
    console.warn(...args);
  }
}

// The Worker's own limit (MAX_AUDIO_BYTES): about 43 seconds of speech.
const MAX_EDGE_AUDIO_BYTES = 2 * 1024 * 1024;

async function fetchFromEdgeCache(key, realtimeUrl, options = {}) {
  const fetchFn = typeof fetch === "function" ? fetch : null;
  if (!fetchFn) return null;
  const url = getWorkerAudioUrl(realtimeUrl, await getEdgeCacheKey(key));
  if (!url) return null;
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timeoutMs = options?.timeoutMs || 1500;
  const timeout = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  if (options?.signal) {
    if (options.signal.aborted) return null;
    options.signal.addEventListener("abort", () => controller?.abort(), { once: true });
  }
  try {
    const fetchInit = {
      method: "GET",
      signal: controller?.signal,
    };
    if (options?.priority) {
      fetchInit.priority = options.priority;
    }
    const response = await fetchFn(url, fetchInit);
    if (!response || response.status !== 200) {
      safeLogInfo(`[TTS Edge Cache] Miss (${response?.status || "network"}) for: ${key}`);
      return null;
    }
    const blob = await response.blob();
    if (!blob || blob.size === 0) return null;
    safeLogInfo(`[TTS Edge Cache] 🎯 HIT! (${blob.size}B, source=${response.headers?.get?.("X-TTS-Cache") || "EDGE"}) for: ${key}`);
    return blob;
  } catch (err) {
    safeLogWarn("[TTS Edge Cache] Probe error:", err);
    return null;
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

async function uploadToEdgeCache(key, blob, realtimeUrl) {
  if (!blob || blob.size === 0 || blob.size > MAX_EDGE_AUDIO_BYTES) return;
  const url = getWorkerAudioUrl(realtimeUrl, await getEdgeCacheKey(key));
  if (!url) return;
  try {
    const contentType = blob.type || "audio/wav";
    safeLogInfo(`[TTS Edge Cache] 📤 Uploading to edge: ${key} (${blob.size}B, ${contentType})`);
    const res = await appCheckFetch(url, {
      method: "PUT",
      headers: { "Content-Type": contentType },
      body: blob,
    });
    const data = await res.json().catch(() => ({}));
    safeLogInfo(`[TTS Edge Cache] 📤 Upload result (${res.status}):`, data);
  } catch (err) {
    safeLogWarn("[TTS Edge Cache] 📤 Upload failed:", err);
  }
}

/**
 * Clean up expired entries (call periodically)
 */
export async function cleanupExpiredCache() {
  try {
    const db = await openDB();
    if (!db) return;

    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const index = store.index("timestamp");
    const expiredBefore = Date.now() - CACHE_TTL_MS;

    const range = IDBKeyRange.upperBound(expiredBefore);
    const request = index.openCursor(range);

    request.onsuccess = (event) => {
      const cursor = event.target.result;
      if (cursor) {
        store.delete(cursor.primaryKey);
        cursor.continue();
      }
    };
  } catch {
    // Ignore cleanup errors
  }
}

// ============================================================================
// CORE TTS FUNCTIONS
// ============================================================================

const activeTTSPlayers = new Map();

function registerActiveTTSPlayer(audio, cleanup) {
  if (!audio || typeof cleanup !== "function") return;
  activeTTSPlayers.set(audio, cleanup);
}

function unregisterActiveTTSPlayer(audio, cleanup) {
  if (!audio) return;
  if (!cleanup || activeTTSPlayers.get(audio) === cleanup) {
    activeTTSPlayers.delete(audio);
  }
}

export function stopTTSPlayback(audio) {
  if (!audio) return;

  const cleanup = activeTTSPlayers.get(audio) || audio._ttsCleanup;
  unregisterActiveTTSPlayer(audio, cleanup);

  try {
    audio.pause?.();
  } catch {
    // Best-effort media cleanup.
  }

  try {
    audio.currentTime = 0;
  } catch {
    // Best-effort media cleanup.
  }

  try {
    cleanup?.();
  } catch {
    // Best-effort media cleanup.
  }
}

export function stopAllTTSPlayback() {
  Array.from(activeTTSPlayers.keys()).forEach((audio) => {
    stopTTSPlayback(audio);
  });

  if (
    typeof window !== "undefined" &&
    typeof window.speechSynthesis?.cancel === "function"
  ) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Best-effort media cleanup.
    }
  }
}

export async function fetchTTSBlob() {
  throw new Error("Legacy REST TTS is disabled in favor of realtime playback");
}

/**
 * A player for one line of speech: the saved clip when there is one (this
 * session, this device, then Cloudflare), else a live narration that is saved
 * once it has played through.
 *
 * @param {Object} options
 * @param {string} options.text - Text to read aloud
 * @param {string} options.langTag - Language tag (e.g., "es-MX")
 * @param {string} options.voice - A Gemini voice (e.g. getCharacterVoice()).
 *   Without one the learner's tutor voice for the language speaks.
 * @param {string} options.personality - The character reading the line. OpenAI
 *   acts it out; with Gemini the character's own voice does that.
 * @param {boolean} options.preload - Load the line without a sound; it speaks
 *   when the caller plays player.audio.
 * @param {"gemini"|"openai"} options.provider
 */
export async function getTTSPlayer({ provider = TTS_PROVIDER, ...options } = {}) {
  if (provider !== "openai") return getGeminiPlayer(options);
  if (options.preload) throw new Error("OpenAI speech starts as soon as it connects");
  return getOpenAIPlayer(options);
}

export async function startTTSPlayback(player) {
  const audio = player?.audio;
  if (!audio) return false;
  if (audio.srcObject) {
    if (player.playbackStarted) {
      return Boolean(await player.playbackStarted.catch(() => false));
    }
    return !audio.paused;
  }
  try {
    await audio.play();
    return true;
  } catch {
    return !audio.paused;
  }
}

// The recording of a line saved on this device.
async function findLocalClip(cacheKey, mark) {
  const blob = memoryCache.get(cacheKey) || (await getFromIndexedDB(cacheKey));
  if (!blob) return null;
  safeLogInfo(`[TTS Cache] ⚡ Served from local browser cache (IndexedDB 0ms): ${cacheKey}`);
  mark("cache-hit", { source: "local" });
  memoryCache.set(cacheKey, blob);
  return blob;
}

// The recording another learner's device saved on Cloudflare.
async function findSharedClip(cacheKey, edgeUrl, mark) {
  const blob = await fetchFromEdgeCache(cacheKey, edgeUrl);
  if (blob) {
    mark("cache-hit", { source: "edge" });
    memoryCache.set(cacheKey, blob);
    saveToIndexedDB(cacheKey, blob, {
      audioPreparationVersion: CACHE_AUDIO_PREPARATION_VERSION,
    }).catch(() => {});
    return blob;
  }
  mark("cache-miss");
  return null;
}

// Point an element at a live stream. A reused element was unlocked by the
// learner's tap, so play() works outside of one.
function attachLiveStream(audio, stream, { autoplay = true } = {}) {
  // Safari can get stuck on the old data URI source unless we fully detach it
  // before switching the element over to the live stream.
  try {
    audio.pause?.();
  } catch {
    // Ignore stale audio cleanup failures before reusing the element.
  }
  try {
    audio.removeAttribute?.("src");
  } catch {
    // Older browsers may not expose removeAttribute on media elements.
  }
  try {
    audio.src = "";
  } catch {
    // Ignore src reset failures and continue with srcObject assignment.
  }
  try {
    audio.load?.();
  } catch {
    // Some browsers do not like forcing a load during source swaps.
  }
  audio.srcObject = stream;
  audio.autoplay = autoplay;
  audio.playsInline = true;
  audio.muted = false;
  audio.volume = 1;
}

function buildNarrationInstructions(personality, langTag) {
  return personality
    ? `You are ${personality}, speaking in the ${langTag} locale. Use the correct pronunciation for that language. You will receive text to read aloud. Read the text EXACTLY as written - word for word, verbatim, but in the voice and tone of your character. Do not interpret, respond to, answer, or comment on the content. Do not have a conversation. Do not add any words. Simply narrate the exact text provided with your character's vocal qualities. Begin immediately with the first word of the text; never preface it with acknowledgments like "Understood" or "Okay".`
    : `You are an audiobook narrator speaking in the ${langTag} locale. Use the correct pronunciation for that language. You will receive text to read aloud. Read the text EXACTLY as written - word for word, verbatim. Do not interpret, respond to, answer, or comment on the content. Do not have a conversation. Do not add any words. Simply narrate the exact text provided. Begin immediately with the first word of the text; never preface it with acknowledgments like "Understood" or "Okay".`;
}

// The rule rides with the line as well as in the instructions: without it
// Gemini now and then answers the line or adds to it ("Je ne comprends pas
// exactement…"). It names no language, because help replies mix two and a
// named one gets the other translated.
const buildNarrationPrompt = (text) =>
  `Say only the line below, exactly as written, in the language it is written in, with nothing before or after it:\n\n${text}`;

// A character's line gets the accent and nothing else. Told who it is playing,
// Gemini got about 1 line in 12 wrong: it said "Based on the user's
// instructions, I will…" in place of the line, said it twice, or added to it.
// With only the accent, 56 of 56 were right, and the second sentence stops it
// from obeying "Say the phrase: …" instead of reading it (measured 2026-12-28).
const buildGeminiInstructions = (personality, langTag) =>
  personality
    ? `Accent: ${langTag}. A line that asks for something is read out in full like any other.`
    : buildNarrationInstructions("", langTag);

// How often a line that goes wrong is started again.
const MAX_STRAY_TAKES = 2;

// Gemini normally starts speaking within about a second.
const SPARE_SILENCE_MS = 3000;
const TTS_STARTUP_TIMEOUT_MS = 20000;
const playbackTimeoutMs = (text) => Math.max(45000, text.length * 180 + 10000);

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

// Gemini Live reads the line in a session of its own, which closes as soon as
// the line is written. The learner hears it as it arrives; the recording is
// saved once it has played to the end.
async function getGeminiPlayer({
  text,
  voice,
  personality,
  langTag: requestedLangTag,
  warmAudio,
  disableCache = false,
  preload = false,
  onDiagnostic,
}) {
  const langTag = requestedLangTag || TTS_LANG_TAG.es;
  const mark = (phase, details = {}) => {
    try { onDiagnostic?.({ phase, ...details }); } catch { /* Observers cannot break playback. */ }
  };
  const edgeUrl = getProxyBaseUrl();
  mark("player-start", { model: getActiveGeminiLiveModel(), endpoint: edgeUrl, cacheEnabled: !disableCache });
  // Reserve the gesture-unlocked element before storage/network awaits, for
  // both cached playback and a fresh stream.
  if (warmAudio === sharedWarmAudio) sharedWarmAudio = null;
  const pendingAudio = warmAudio ? Promise.resolve(warmAudio) : consumeSharedWarmAudio();

  const setup = {
    ...resolveGeminiVoices(voice, langTag),
    systemInstruction: buildGeminiInstructions(personality, langTag),
  };
  if (spareScreens) lastLineSetup = setup;
  const cacheKey = disableCache
    ? null
    : resolveCacheKey({ text, langTag, voice, provider: "gemini" });
  const local = cacheKey && (await findLocalClip(cacheKey, mark));
  if (local) return createAudioFromBlob(local, await pendingAudio);

  const context = wakeTTSAudioContext();
  if (!context) throw new Error("Web Audio is not supported in this browser.");
  // Without a connection waiting, connect while Cloudflare is asked for a
  // recording, so a new line doesn't wait for both. Nothing is said if there is
  // one, and the connection waits for the next line.
  let line = spareConnection.take(setup);
  let wasWaiting = Boolean(line);
  line ||= spareConnection.start(setup);
  if (cacheKey) {
    const shared = await findSharedClip(cacheKey, edgeUrl, mark).catch(() => null);
    if (shared) {
      if (spareScreens) spareConnection.keep(line);
      else line.controller.abort();
      return createAudioFromBlob(shared, await pendingAudio);
    }
  } else {
    mark("cache-miss");
  }

  const audio = (await pendingAudio) || new Audio();
  const output = context.createMediaStreamDestination();
  attachLiveStream(audio, output.stream, { autoplay: !preload });
  const speech = createPcmPlayer({ context, destination: output, sampleRate: OUTPUT_SAMPLE_RATE });
  liveStreams++;
  clearTimeout(audioContextSleepTimer);

  const ready = deferred();
  const playbackStarted = deferred();
  const responseComplete = deferred();
  const completion = deferred();
  const finalize = deferred();
  // Setup can fail before the caller receives the player and awaits ready.
  void ready.promise.catch(() => {});
  let narration = null;
  let heardSpeech = false;
  let started = false;
  let narrated = false;
  let settled = false;
  let startupTimer = null;
  let playbackTimer = null;
  let transcript = "";
  let strayTakes = 0;

  const saveRecording = async () => {
    const recording =
      !isStrayNarration(transcript, text) &&
      prepareTTSRecording(speech.recording(), OUTPUT_SAMPLE_RATE, text);
    if (!recording) {
      safeLogWarn("[TTS Cache] ⚠️ Not saved, silent or not its text:", text);
      return;
    }
    await storeClip(
      getGeminiCacheKey({ text, langTag, model: narration.model, voice: narration.voice }),
      recording,
      edgeUrl,
    );
  };

  // status: "ended" (played through), "cancelled" or "error".
  const settle = (status, error = null) => {
    if (settled) return;
    settled = true;
    clearTimeout(startupTimer);
    clearTimeout(playbackTimer);
    line.controller.abort();
    speech.stop();
    liveStreams--;
    letTTSAudioContextSleep();
    unregisterActiveTTSPlayer(audio, cleanup);
    for (const type of ["play", "pause"]) audio.removeEventListener(type, followElement);
    audio.removeEventListener("error", onElementError);
    output.stream.getTracks().forEach((track) => track.stop());
    if (error) mark("playback-error", { message: error.message });
    ready.reject(error || new Error("TTS playback cancelled"));
    playbackStarted.resolve(false);
    completion.resolve({ status, error });
    responseComplete.resolve();
    void (async () => {
      // Tell the screen after this call returns, and before the saving.
      await null;
      try {
        if (status === "error") audio.dispatchEvent(new Event("error"));
        if ((status === "ended" || audio.onended) && !audio.ended) {
          audio.dispatchEvent(new Event("ended"));
        }
      } catch { /* Best-effort media notification. */ }
      // Paid for once narrated, so kept even if the learner didn't hear it out.
      if (narrated && !disableCache) {
        await withTTSTimeout(saveRecording(), 2000, "TTS recording save timed out").catch(() => {});
      }
      finalize.resolve();
    })();
  };
  const fail = (error) => settle("error", error);
  const cleanup = () => settle("cancelled");
  const onElementError = () => fail(new Error("TTS audio playback failed"));
  const watchPlayback = () => {
    clearTimeout(playbackTimer);
    playbackTimer = setTimeout(
      () => fail(new Error("TTS playback timed out")),
      playbackTimeoutMs(text),
    );
  };
  // A paused element drops whatever a live stream plays into it, so the
  // speech itself pauses and picks up where it stopped. A paused line may wait
  // as long as the learner likes.
  const followElement = () => {
    if (audio.paused) {
      speech.pause();
      clearTimeout(playbackTimer);
    } else {
      speech.resume();
      watchPlayback();
      if (heardSpeech) start();
    }
  };
  for (const type of ["play", "pause"]) audio.addEventListener(type, followElement);
  audio.addEventListener("error", onElementError);
  registerActiveTTSPlayer(audio, cleanup);
  audio._ttsCleanup = cleanup;
  if (preload) {
    // Collect the speech without a sound until the caller plays the element.
    speech.pause();
  } else {
    try { void audio.play()?.catch(() => {}); } catch { /* The caller's play() reports it. */ }
    watchPlayback();
  }

  startupTimer = setTimeout(
    () => fail(new Error("TTS startup timed out. Please try again.")),
    TTS_STARTUP_TIMEOUT_MS,
  );

  function start() {
    if (settled || context.state !== "running") return;
    clearTimeout(startupTimer);
    ready.resolve();
    if (started || (preload && audio.paused)) return;
    started = true;
    mark("audio-started", { stream: output.stream });
    playbackStarted.resolve(true);
  }
  const onAudio = (samples) => {
    if (settled) return;
    speech.push(samples);
    if (heardSpeech) return;
    heardSpeech = true;
    // Scheduled speech waits for the context. It can still be held back here
    // when nothing was tapped yet.
    if (context.state === "running") start();
    else void context.resume().then(start, () => {});
  };

  // A timeout or cancel must settle this call even if the connection attempt
  // underneath ignores it.
  const stopped = completion.promise.then(({ error }) => {
    throw error || new Error("TTS playback cancelled");
  });
  void stopped.catch(() => {});
  const connected = async () => {
    narration = await Promise.race([line.connecting, stopped]);
    mark("connected", { model: narration.model, voice: narration.voice, wasWaiting });
  };
  const startOver = () => {
    wasWaiting = false;
    line.controller.abort();
    line = spareConnection.start(setup);
    return connected();
  };
  try {
    await connected().catch((error) => {
      if (!wasWaiting || settled) throw error;
      return startOver();
    });
  } catch (error) {
    fail(error);
    await finalize.promise;
    throw error;
  }
  if (speechScreens) prepareGeminiLivePass();

  const speak = async () => {
    const strayed = deferred();
    let dropped = false;
    transcript = "";
    const spoken = narration.speak({
      text: buildNarrationPrompt(text),
      onAudio: (samples) => { if (!dropped) onAudio(samples); },
      onTranscript: (piece) => {
        if (dropped || settled) return;
        transcript += piece;
        if (strayTakes >= MAX_STRAY_TAKES || !isStrayNarration(transcript, text)) return;
        // It is saying something else: go quiet at once and say the line again.
        dropped = true;
        strayTakes++;
        speech.clear();
        mark("narration-strayed", { said: transcript });
        strayed.resolve();
      },
    });
    if (wasWaiting) {
      // A connection can die while it waits without the page noticing, such as
      // when the phone changes networks. Unless it speaks up, use a new one.
      let silenceTimer;
      const silence = new Promise((resolve) => { silenceTimer = setTimeout(resolve, SPARE_SILENCE_MS); });
      await Promise.race([spoken, silence, strayed.promise]).catch(() => {});
      clearTimeout(silenceTimer);
      if (!heardSpeech && !settled) dropped = true;
    }
    if (!dropped) await Promise.race([spoken, strayed.promise]);
    if (!dropped || settled) return spoken;
    await startOver();
    return speak();
  };
  speak().then(async ({ complete }) => {
    if (settled) return;
    if (!complete || !heardSpeech) throw new Error("The narration was cut short");
    mark("generation-done");
    narrated = true;
    getReadyToSpeak();
    speech.end();
    await speech.drained;
    settle("ended");
  }).catch(fail);

  return {
    audio,
    audioUrl: null,
    ready: ready.promise,
    playbackStarted: playbackStarted.promise,
    completion: completion.promise,
    responseComplete: responseComplete.promise,
    finalize: finalize.promise,
    done: finalize.promise,
    cleanup,
  };
}

async function getOpenAIPlayer({
  text,
  voice,
  personality,
  langTag,
  warmAudio,
  disableCache = false,
  onDiagnostic,
  benchmarkEndpoint,
}) {
  let realtimeUrl = REALTIME_URL;
  if (benchmarkEndpoint) {
    if (!import.meta.env.DEV) throw new Error("Endpoint overrides are development-only");
    const endpoint = new URL(benchmarkEndpoint);
    const configured = REALTIME_URL ? new URL(REALTIME_URL) : null;
    const allowed = endpoint.origin === configured?.origin ||
      endpoint.hostname === "nosabos-tts-proxy-staging.robotsbuildingeducation.workers.dev" ||
      endpoint.hostname === "nosabos-tts-proxy.robotsbuildingeducation.workers.dev" ||
      endpoint.hostname === "localhost" ||
      endpoint.hostname === "127.0.0.1";
    if (!allowed || endpoint.username || endpoint.password) throw new Error("Unsupported benchmark endpoint");
    endpoint.searchParams.set("model", REALTIME_MODEL);
    realtimeUrl = endpoint.href;
  }
  if (!realtimeUrl) throw new Error("Realtime URL not configured");
  const mark = (phase, details = {}) => {
    try { onDiagnostic?.({ phase, ...details }); } catch { /* Observers cannot break playback. */ }
  };
  mark("player-start", { model: REALTIME_MODEL, endpoint: realtimeUrl, cacheEnabled: !disableCache });
  // Reserve the gesture-unlocked element before storage/network awaits, for
  // both cached playback and a fresh stream.
  if (warmAudio === sharedWarmAudio) sharedWarmAudio = null;
  const pendingAudio = warmAudio ? Promise.resolve(warmAudio) : consumeSharedWarmAudio();

  const sanitizedVoice = sanitizeVoice(voice);
  const targetLangTag = langTag || TTS_LANG_TAG.es;
  const cacheKey = resolveCacheKey({ text, langTag: targetLangTag, voice, personality, provider: "openai" });

  if (disableCache) {
    mark("cache-miss");
  } else {
    const saved = (await findLocalClip(cacheKey, mark)) || (await findSharedClip(cacheKey, realtimeUrl, mark));
    if (saved) return createAudioFromBlob(saved, await pendingAudio);
  }

  const remoteStream = new MediaStream();
  const audio = (await pendingAudio) || new Audio();
  attachLiveStream(audio, remoteStream);

  const pc = new RTCPeerConnection();
  pc.addTransceiver("audio", { direction: "recvonly" });

  let responseSucceeded = false;
  let playbackError = null;
  let resolveCompletion;
  // Natural playout is distinct from cleanup, and does not wait on cache writes.
  const completion = new Promise((resolve) => { resolveCompletion = resolve; });
  // WebRTC does not reliably resolve HTMLMediaElement.play() or emit playing.
  // Expose the transport's start signal separately from generation/completion.
  let resolvePlaybackStarted;
  const playbackStarted = new Promise((resolve) => { resolvePlaybackStarted = resolve; });
  let outputBufferStopped = false;
  let resolveResponseComplete;
  // Consumers use this to update playback UI, so it must follow playout,
  // not the faster-than-realtime generation events.
  const responseComplete = new Promise((resolve) => {
    resolveResponseComplete = resolve;
  });
  let finalizeResolved = false;
  let hardFallbackTimer = null;
  let startupTimer = null;
  const setupController = new AbortController();
  let startupStage = "connecting";
  let playbackDrainTimer = null;
  let drainScheduled = false;
  let playbackCompletedNaturally = false;
  let recorderFailed = false;
  let cacheRecorder = null;
  let cacheRecorderDone = Promise.resolve();
  let resolveCacheRecorderDone = null;
  const cacheChunks = [];

  const getRealtimeCacheMimeType = () => {
    if (typeof MediaRecorder === "undefined") return "";
    if (typeof MediaRecorder.isTypeSupported !== "function") return "";
    return (
      REALTIME_CACHE_MIME_TYPES.find((type) =>
        MediaRecorder.isTypeSupported(type),
      ) || ""
    );
  };

  const startRealtimeCacheRecording = () => {
    if (disableCache || cacheRecorder || typeof MediaRecorder === "undefined") {
      return;
    }
    if (!remoteStream.getAudioTracks().length) return;

    try {
      const mimeType = getRealtimeCacheMimeType();
      cacheRecorder = mimeType
        ? new MediaRecorder(remoteStream, { mimeType })
        : new MediaRecorder(remoteStream);
      cacheRecorderDone = new Promise((resolve) => {
        resolveCacheRecorderDone = resolve;
      });
      cacheRecorder.addEventListener("dataavailable", (event) => {
        if (event.data?.size) cacheChunks.push(event.data);
      });
      cacheRecorder.addEventListener(
        "stop",
        async () => {
          if (
            playbackCompletedNaturally &&
            responseSucceeded &&
            !recorderFailed &&
            !intentionalEnd &&
            cacheChunks.length
          ) {
            const blob = new Blob(cacheChunks, {
              type:
                cacheRecorder.mimeType ||
                cacheChunks[0]?.type ||
                "audio/webm",
            });
            if (blob.size > 512) await addToCache(cacheKey, blob, realtimeUrl);
          }
          resolveCacheRecorderDone?.();
        },
        { once: true },
      );
      cacheRecorder.addEventListener(
        "error",
        () => {
          recorderFailed = true;
          resolveCacheRecorderDone?.();
        },
        { once: true },
      );
      cacheRecorder.start(250);
    } catch {
      cacheRecorder = null;
      resolveCacheRecorderDone?.();
      cacheRecorderDone = Promise.resolve();
    }
  };

  const stopRealtimeCacheRecording = () => {
    if (!cacheRecorder || cacheRecorder.state === "inactive") {
      return cacheRecorderDone;
    }
    try {
      cacheRecorder.requestData?.();
    } catch {
      // Some browsers reject requestData during recorder shutdown.
    }
    try {
      cacheRecorder.stop();
    } catch {
      resolveCacheRecorderDone?.();
    }
    return cacheRecorderDone;
  };

  let resolveFinalize;
  let rejectReady;
  const clearFinalizeTimers = () => {
    clearTimeout(playbackDrainTimer);
    clearTimeout(hardFallbackTimer);
    clearTimeout(startupTimer);
  };
  const finishFinalize = () => {
    if (finalizeResolved) return;
    finalizeResolved = true;
    clearFinalizeTimers();
    resolveFinalize?.();
    resolveCompletion?.(playbackCompletedNaturally
      ? { status: "ended" }
      : { status: playbackError ? "error" : "cancelled", error: playbackError });
  };
  const failPlayback = (error) => {
    if (finalizeResolved) return;
    playbackCompletedNaturally = false;
    playbackError = error;
    mark("playback-error", { stage: startupStage, message: error.message });
    rejectReady?.(error);
    finishFinalize();
    audio.dispatchEvent(new Event("error"));
  };
  const onPlaybackError = () =>
    failPlayback(new Error("TTS audio playback failed"));
  audio.addEventListener("error", onPlaybackError);

  const finishAfterPlaybackDrain = async () => {
    if (
      !responseSucceeded ||
      !outputBufferStopped ||
      drainScheduled ||
      finalizeResolved
    ) return;
    drainScheduled = true;
    // The data channel can beat the last RTP packets and the browser's jitter
    // buffer. Keep recording through that tail before stopping any tracks.
    let tailMs = 1000;
    try {
      const stats = await withTTSTimeout(pc.getStats(), 500, "TTS receiver stats timed out");
      stats.forEach((report) => {
        if (report.type !== "inbound-rtp" || report.kind !== "audio") return;
        const emitted = report.jitterBufferEmittedCount;
        if (emitted > 0) {
          const delay =
            Math.max(
              report.jitterBufferDelay || 0,
              report.jitterBufferTargetDelay || 0,
            ) / emitted;
          tailMs = Math.max(tailMs, delay * 1000 + 500);
        }
      });
    } catch {
      // Safari/older WebViews may not expose receiver jitter-buffer stats.
    }
    if (finalizeResolved) return;
    playbackDrainTimer = setTimeout(() => {
      playbackCompletedNaturally = true;
      finishFinalize();
    }, tailMs);
  };

  const ready = new Promise((resolve, reject) => {
    rejectReady = reject;
    pc.ontrack = (event) => {
      if (finalizeResolved) return;
      // ontrack can be streamless on some browsers.
      const tracks = event.streams?.[0]?.getTracks() || [event.track];
      tracks.filter(Boolean).forEach((track) => {
        if (!remoteStream.getTracks().includes(track)) remoteStream.addTrack(track);
      });
      startRealtimeCacheRecording();
      mark("remote-track", { stream: remoteStream });
      try { void audio.play()?.catch(() => {}); } catch { /* Best effort. */ }
      resolve();
    };
    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === "failed") {
        failPlayback(new Error("RTC connection failed"));
      }
    };
  });
  // Setup can fail before the caller receives the player and awaits ready.
  void ready.catch(() => {});

  const dc = pc.createDataChannel("oai-events");

  // Track when we're intentionally ending to prevent spurious error events
  let intentionalEnd = false;
  let cleanupFn = null;

  // Response-scoped instructions apply atomically with inference.
  let narrationRequested = false;
  const requestNarration = () => {
    if (narrationRequested || finalizeResolved) return;
    narrationRequested = true;
    try {
      dc.send(
        JSON.stringify({
          type: "response.create",
          response: {
            output_modalities: ["audio"],
            instructions: narrationSession.instructions,
          },
        }),
      );
      mark("narration-requested");
    } catch (err) {
      failPlayback(err);
    }
  };

  // Track when response is done via data channel messages
  const finalize = new Promise((resolve) => {
    resolveFinalize = resolve;
    pc.onconnectionstatechange = () => {
      if (["closed", "failed"].includes(pc.connectionState || "")) {
        failPlayback(
          new Error("RTC connection closed before playback completed"),
        );
      }
    };
    // Long safety net for cases where the stream never settles cleanly.
    hardFallbackTimer = setTimeout(
      () => failPlayback(new Error("Realtime TTS playback timed out")),
      playbackTimeoutMs(text),
    );
    // Startup has its own deadline, independent of narration length. This also
    // covers App Check, HTTP, SDP, and a connected transport that never speaks.
    startupTimer = setTimeout(
      () => failPlayback(new Error(`TTS startup timed out (${startupStage}). Please try again.`)),
      TTS_STARTUP_TIMEOUT_MS,
    );
  }).finally(async () => {
    setupController.abort();
    unregisterActiveTTSPlayer(audio, cleanupFn);
    audio.removeEventListener("error", onPlaybackError);
    resolvePlaybackStarted(false);
    clearFinalizeTimers();
    resolveResponseComplete?.();
    // Notify UI before optional recording/cache work, which can stall on iOS.
    try {
      if (audio.onended && !audio.ended) audio.dispatchEvent(new Event("ended"));
    } catch { /* Best-effort media notification. */ }
    await withTTSTimeout(stopRealtimeCacheRecording(), 2000, "TTS recorder shutdown timed out")
      .catch(() => { recorderFailed = true; });
    // Mark as intentionally ended so components can ignore errors
    intentionalEnd = true;
    // Clear error handler first to prevent AbortError from firing
    try {
      audio.onerror = null;
    } catch {
      // Best-effort media cleanup.
    }
    try {
      dc.close();
    } catch {
      // Best-effort RTC cleanup.
    }
    try {
      pc.close();
    } catch {
      // Best-effort RTC cleanup.
    }
    try {
      remoteStream.getTracks().forEach((t) => t.stop());
    } catch {
      // Best-effort media cleanup.
    }
    // Note: Don't set audio.srcObject = null as it causes AbortError
    // Stopping the tracks is sufficient cleanup
  });

  dc.onmessage = (event) => {
    if (finalizeResolved) return;
    let msg;
    try {
      msg = JSON.parse(event.data);
    } catch {
      return;
    }
    if (msg.type === "error") {
      safeLogWarn("[TTS WebRTC] OpenAI Realtime error:", JSON.stringify(msg.error));
      failPlayback(new Error(msg.error?.message || "Realtime TTS failed"));
    } else if (msg.type === "response.done") {
      clearTimeout(startupTimer);
      mark("generation-done", { status: msg.response?.status });
      // Audio-done events also arrive on failed/cancelled/incomplete responses.
      // Only a completed response is eligible to become a replay recording.
      if (msg.response?.status !== "completed") {
        failPlayback(
          new Error(`Realtime TTS response ${msg.response?.status || "unsuccessful"}`),
        );
        return;
      }
      responseSucceeded = true;
      void finishAfterPlaybackDrain();
    } else if (msg.type === "output_audio_buffer.started") {
      clearTimeout(startupTimer);
      startupStage = "playing";
      mark("server-audio-started");
      resolvePlaybackStarted(true);
    } else if (msg.type === "output_audio_buffer.stopped") {
      mark("server-audio-stopped");
      outputBufferStopped = true;
      void finishAfterPlaybackDrain();
    } else if (msg.type === "output_audio_buffer.cleared") {
      failPlayback(new Error("Realtime TTS playback interrupted"));
    } else if (msg.type === "response.output_audio_transcript.done") {
      mark("transcript", { transcript: msg.transcript });
    }
    // response.output_audio.done and response.done describe generation, not
    // playback. Never stop the recorder or infer duration from their tokens.
  };
  dc.onclose = () => {
    if (!finalizeResolved) {
      failPlayback(new Error("Realtime TTS data channel closed"));
    }
  };

  // Expose intentionalEnd flag on audio element for components to check
  audio._ttsIntentionalEnd = () => intentionalEnd;

  const narrationSession = {
    type: "realtime",
    output_modalities: ["audio"],
    instructions: buildNarrationInstructions(personality, targetLangTag),
    audio: {
      input: { turn_detection: null },
      output: {
        format: { type: "audio/pcm", rate: 24000 },
        voice: sanitizedVoice,
      },
    },
  };

  dc.onopen = () => {
    if (finalizeResolved) return;
    mark("data-channel-open");
    try {
      // Send text as content to narrate
      dc.send(
        JSON.stringify({
          type: "conversation.item.create",
          item: {
            type: "message",
            role: "user",
            content: [
              {
                type: "input_text",
                text: `[NARRATE THIS TEXT EXACTLY]: ${text}`,
              },
            ],
          },
        }),
      );
      requestNarration();
    } catch (err) {
      failPlayback(err);
    }
  };

  cleanupFn = () => {
    if (finalizeResolved) return;
    intentionalEnd = true;
    rejectReady?.(new Error("TTS playback cancelled"));
    unregisterActiveTTSPlayer(audio, cleanupFn);
    finishFinalize();
  };
  registerActiveTTSPlayer(audio, cleanupFn);
  audio._ttsCleanup = cleanupFn;

  // A timeout/cancel must settle getTTSPlayer even if an underlying browser or
  // App Check promise ignores cancellation. Guard each continuation so late
  // results cannot start speech after the caller has already stopped waiting.
  const assertSetupActive = () => {
    if (finalizeResolved) throw playbackError || new Error("TTS playback cancelled");
  };
  const setupStopped = completion.then(() => { assertSetupActive(); });
  try {
    await Promise.race([setupStopped, (async () => {
      mark("offer-start");
      const offer = await pc.createOffer();
      assertSetupActive();
      await pc.setLocalDescription(offer);
      assertSetupActive();
      mark("offer-ready");
      startupStage = "authentication / SDP exchange";
      const resp = await appCheckFetch(realtimeUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sdp: offer.sdp, model: REALTIME_MODEL, session: narrationSession }),
        signal: setupController.signal,
      }, { onTiming: (event) => { startupStage = event.phase; mark(event.phase, event); } });
      assertSetupActive();
      const answer = await resp.text();
      assertSetupActive();
      mark("sdp-answer", {
        status: resp.status,
        serverTiming: resp.headers?.get("Server-Timing"),
        runtime: resp.headers?.get("X-TTS-Runtime"),
        appCheck: resp.headers?.get("X-TTS-AppCheck"),
        colo: resp.headers?.get("X-TTS-Colo"),
      });
      if (!resp.ok) throw new Error(`SDP exchange failed: ${resp.status}`);
      startupStage = "connecting audio";
      await pc.setRemoteDescription({ type: "answer", sdp: answer });
      assertSetupActive();
    })()]);
  } catch (error) {
    failPlayback(error);
    await finalize;
    throw error;
  }

  return {
    audio,
    audioUrl: null,
    ready,
    playbackStarted,
    completion,
    responseComplete,
    finalize,
    done: finalize,
    cleanup: cleanupFn,
  };
}

/**
 * Pre-fetch TTS audio in the background.
 * Call this when content loads to warm the cache before user needs it.
 *
 * @param {Array<{text: string, langTag?: string}>} items - Items to pre-fetch
 * @returns {Promise<void>} Resolves when all pre-fetches complete (or fail silently)
 */
export async function prefetchTTS(items) {
  if (!items || items.length === 0) return;
  const queue = items
    .map((item) => ({
      text: (item?.text || "").trim(),
      langTag: item?.langTag || TTS_LANG_TAG.es,
      voice: item?.voice,
      personality: item?.personality,
    }))
    .filter((item) => item.text);

  const workerCount = Math.min(2, queue.length);
  let nextIndex = 0;
  const workers = Array.from({ length: workerCount }, async () => {
    while (nextIndex < queue.length) {
      const item = queue[nextIndex];
      nextIndex += 1;
      try {
        if (
          await isCached(item.text, item.langTag, {
            voice: item.voice,
            personality: item.personality,
          })
        ) {
          continue;
        }
        const player = await getTTSPlayer({
          ...item,
          disableCache: false,
        });
        // Another request may have filled the cache since isCached(). A blob
        // does not autoplay, so there is no playback to await for prefetch.
        if (player.audioUrl) {
          player.cleanup?.();
          continue;
        }
        await player.ready.catch(() => undefined);
        await player.finalize.catch(() => undefined);
        player.cleanup?.();
      } catch {
        // Prefetch should never block the current lesson.
      }
    }
  });
  await Promise.all(workers);
}

/**
 * Check if audio is already cached (memory or IndexedDB)
 * Useful for showing "ready" indicators in UI
 */
export async function isCached(
  text,
  langTag = TTS_LANG_TAG.es,
  { voice, personality } = {},
) {
  const key = resolveCacheKey({ text, langTag, voice, personality });
  if (memoryCache.has(key)) return true;
  const cached = await getFromIndexedDB(key);
  if (cached) {
    memoryCache.set(key, cached);
    return true;
  }
  return false;
}

/**
 * Safely and non-blockingly prefetch TTS audio from Cloudflare Edge Cache / R2 into local cache.
 *
 * GUARANTEES:
 * - NEVER generates speech or opens a Live session (zero token cost).
 * - Only downloads audio that already exists in Cloudflare R2 / Edge.
 * - Respects navigator.connection.saveData (skips if Data Saver is active).
 * - Runs during idle browser time (requestIdleCallback) with priority: 'low'.
 * - Staggers fetches to avoid cellular packet congestion.
 * - Supports AbortController cancellation on component unmount.
 */
export function prefetchTTSAudio(
  items,
  {
    langTag = TTS_LANG_TAG.es,
    voice = "",
    personality = "",
    realtimeUrl = "",
    intervalMs = 120,
  } = {},
) {
  if (!items) {
    return () => {};
  }
  if (typeof navigator !== "undefined" && navigator?.connection?.saveData) {
    return () => {};
  }

  const rawList = Array.isArray(items) ? items : [items];
  const queue = rawList
    .map((item) => {
      if (typeof item === "string") {
        return {
          text: item.trim(),
          langTag,
          voice,
          personality,
        };
      }
      return {
        text: (item?.text || "").trim(),
        langTag: item?.langTag || langTag,
        voice: item?.voice || voice,
        personality: item?.personality || personality,
      };
    })
    .filter((item) => item.text);

  if (queue.length === 0) return () => {};

  const controller = new AbortController();
  const schedule =
    typeof window !== "undefined" &&
    typeof window.requestIdleCallback === "function"
      ? window.requestIdleCallback
      : (cb) => setTimeout(cb, 10);

  let handle = null;
  let timerId = null;

  handle = schedule(async (deadline) => {
    for (const item of queue) {
      if (controller.signal.aborted) break;

      const cacheKey = resolveCacheKey(item);

      // 1. Skip if already in memory cache
      if (memoryCache.has(cacheKey)) continue;

      // 2. Skip if already in IndexedDB
      try {
        const locallyCached = await getFromIndexedDB(cacheKey);
        if (locallyCached) {
          memoryCache.set(cacheKey, locallyCached);
          continue;
        }
      } catch {
        // Continue to edge check on IndexedDB error
      }

      // 3. Yield to main thread if deadline expired
      if (
        deadline &&
        typeof deadline.timeRemaining === "function" &&
        deadline.timeRemaining() <= 0
      ) {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }

      if (controller.signal.aborted) break;

      // 4. Fetch from Cloudflare edge cache (a GET never generates speech)
      try {
        const blob = await fetchFromEdgeCache(cacheKey, realtimeUrl, {
          signal: controller.signal,
          priority: "low",
          timeoutMs: 2500,
        });
        if (blob && blob.size > 0) {
          memoryCache.set(cacheKey, blob);
          saveToIndexedDB(cacheKey, blob, {
            audioPreparationVersion: CACHE_AUDIO_PREPARATION_VERSION,
          }).catch(() => {});
        }
      } catch {
        // Prefetch failures are silent and non-blocking
      }

      // 5. Stagger requests
      if (intervalMs > 0 && !controller.signal.aborted) {
        await new Promise((resolve) => {
          timerId = setTimeout(resolve, intervalMs);
        });
      }
    }
  });

  return () => {
    controller.abort();
    if (timerId) clearTimeout(timerId);
    if (
      typeof window !== "undefined" &&
      typeof window.cancelIdleCallback === "function" &&
      typeof handle === "number"
    ) {
      window.cancelIdleCallback(handle);
    } else if (handle) {
      clearTimeout(handle);
    }
  };
}

/**
 * Synchronously or near-instantaneously play pre-cached TTS audio on user interaction
 * (e.g. word tile drop or click).
 *
 * Checks memory cache (0ms) and IndexedDB (<5ms).
 * NEVER generates speech or opens a Live session.
 */
export async function playCachedTTS({
  text,
  langTag = TTS_LANG_TAG.es,
  voice = "",
  personality = "",
  warmAudio = null,
} = {}) {
  if (!text || typeof text !== "string") return { played: false, player: null };
  const cacheKey = resolveCacheKey({ text, langTag, voice, personality });

  let cachedBlob = memoryCache.get(cacheKey);
  if (!cachedBlob) {
    cachedBlob = await getFromIndexedDB(cacheKey);
    if (cachedBlob) memoryCache.set(cacheKey, cachedBlob);
  }

  if (cachedBlob) {
    try {
      const player = createAudioFromBlob(cachedBlob, warmAudio);
      const playPromise = player.audio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch((err) => {
          safeLogWarn("[playCachedTTS] Playback failed:", err);
        });
      }
      return { played: true, player };
    } catch (err) {
      safeLogWarn("[playCachedTTS] Error creating audio from cached blob:", err);
      return { played: false, player: null };
    }
  }

  return { played: false, player: null };
}

/**
 * Clear all TTS caches (useful for debugging or user-initiated clear)
 */
export async function clearTTSCache() {
  // Clear memory cache
  memoryCache.clear();

  // Clear IndexedDB
  try {
    const db = await openDB();
    if (db) {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      store.clear();
    }
  } catch {
    // Ignore clear errors
  }
}

// Run cleanup on module load (async, non-blocking)
if (typeof window !== "undefined") {
  setTimeout(() => {
    cleanupExpiredCache();
  }, 5000);

  const primeFromGesture = () => {
    ensureTalkAudioSession();
    void primeTTSAudio();
    getReadyToSpeak();
  };
  const gestures = ["pointerdown", "touchstart", "touchend", "click"];
  gestures.forEach((type) =>
    window.addEventListener(type, primeFromGesture, { capture: true, passive: true }),
  );
  // Phones drop connections in the background without telling the page.
  const closeWhenHidden = () => { if (document.hidden) spareConnection.close(); };
  document.addEventListener("visibilitychange", closeWhenHidden);
  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      document.removeEventListener("visibilitychange", closeWhenHidden);
      spareConnection.close();
      gestures.forEach((type) => window.removeEventListener(type, primeFromGesture, true));
      clearTimeout(audioContextSleepTimer);
      void ttsAudioContext?.close().catch(() => {});
    });
  }
}

// Every replay of a clip shares its one URL, handed out as player.audioUrl.
// Screens must stop playback through the player and never revoke that URL:
// the cached clip would then point at a dead address and replay as silence.
const blobUrlCache = new WeakMap();

function getOrCreateBlobUrl(blob) {
  if (!blob) return "";
  let url = blobUrlCache.get(blob);
  if (!url) {
    url = URL.createObjectURL(blob);
    blobUrlCache.set(blob, url);
  }
  return url;
}

async function storeClip(cacheKey, blob, edgeUrl = "", audioPreparationVersion = CACHE_AUDIO_PREPARATION_VERSION) {
  memoryCache.set(cacheKey, blob);
  await saveToIndexedDB(cacheKey, blob, { audioPreparationVersion });
  if (edgeUrl) uploadToEdgeCache(cacheKey, blob, edgeUrl).catch(() => {});
}

async function addToCache(cacheKey, blob, realtimeUrl = "") {
  const prepared = await prepareTTSCacheAudio(blob);
  if (!prepared.blob || prepared.isSilent) {
    safeLogWarn(`[TTS Cache] ⚠️ Discarded silent or unverified recording for ${cacheKey}`);
    return;
  }
  await storeClip(
    cacheKey,
    prepared.blob,
    realtimeUrl,
    prepared.prepared ? CACHE_AUDIO_PREPARATION_VERSION : 0,
  );
}

function createAudioFromBlob(blob, warmAudio = null) {
  activatePlaybackAudioSession();
  const audioUrl = getOrCreateBlobUrl(blob);
  const audio = warmAudio || new Audio();
  try {
    audio.pause?.();
  } catch {
    // Best-effort media cleanup.
  }
  try {
    audio.srcObject = null;
  } catch {
    // Best-effort media cleanup.
  }
  audio.src = audioUrl;
  audio.autoplay = false;
  audio.playsInline = true;

  let cleanedUp = false;
  let resolveCompletion;
  const completion = new Promise((resolve) => { resolveCompletion = resolve; });
  let resolveFinalize;
  const finalize = new Promise((resolve) => {
    resolveFinalize = resolve;
  });

  const cleanup = (event) => {
    if (cleanedUp) return;
    cleanedUp = true;
    unregisterActiveTTSPlayer(audio, cleanup);
    audio.removeEventListener("ended", cleanup);
    audio.removeEventListener("error", cleanup);
    resolveFinalize?.();
    resolveCompletion?.(event?.type === "ended"
      ? { status: "ended" }
      : { status: event?.type === "error" ? "error" : "cancelled", error: event?.type === "error" ? new Error("Cached TTS audio playback failed") : null });
  };
  registerActiveTTSPlayer(audio, cleanup);
  audio._ttsCleanup = cleanup;
  audio.addEventListener("ended", cleanup, { once: true });
  audio.addEventListener("error", cleanup, { once: true });

  return {
    audio,
    audioUrl,
    ready: Promise.resolve(),
    completion,
    finalize,
    done: finalize,
    cleanup,
  };
}
