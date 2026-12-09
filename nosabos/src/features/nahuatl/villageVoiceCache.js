import { getAudioCacheUrl } from "../../utils/proxyEndpoints.js";

const DIALOGUE_CACHE_PREFIX = "nahuatl-dialogue-v1-";
// Waiting on the cache is still faster than opening a Gemini Live session, so
// only an unresponsive Worker falls back. Once it answers, the clip downloads in full.
const LOOKUP_TIMEOUT_MS = 3500;
const MAX_CLIP_BYTES = 512 * 1024;

export async function villageVoiceCacheUrl({ model, voice, language, personality, text, pronunciation, trim, take }) {
  if (!globalThis.crypto?.subtle) return "";
  // Lines without a pronunciation guide, a trim or a take number keep the
  // keys they were recorded under. A take number (2, 3, …) re-records one
  // line whose recording came out wrong.
  const key = [
    model, voice, language, personality, text,
    ...(pronunciation ? [pronunciation] : []), ...(trim ? [trim] : []), ...(take ? [`take-${take}`] : []),
  ];
  const inputs = new TextEncoder().encode(JSON.stringify(key));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", inputs);
  const hex = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return getAudioCacheUrl(DIALOGUE_CACHE_PREFIX + hex);
}

export async function readVillageVoiceClip(url, signal) {
  if (!url) return null;
  signal.throwIfAborted();
  const lookup = new AbortController();
  const cancel = () => lookup.abort(signal.reason);
  signal.addEventListener("abort", cancel, { once: true });
  const timeout = setTimeout(() => lookup.abort(), LOOKUP_TIMEOUT_MS);
  try {
    // Clips are immutable and the Worker never lets a browser keep a dialogue 404,
    // so a line heard before plays straight from the browser cache.
    const response = await fetch(url, { signal: lookup.signal });
    clearTimeout(timeout);
    if (!response.ok || !response.headers.get("Content-Type")?.startsWith("audio/wav")) return null;
    const blob = await response.blob();
    return blob.size > 44 && blob.size <= MAX_CLIP_BYTES ? blob : null;
  } catch {
    signal.throwIfAborted();
    return null;
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener("abort", cancel);
  }
}

export async function storeVillageVoiceClip(url, clip) {
  if (!url || clip.size > MAX_CLIP_BYTES) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const { appCheckFetch } = await import("../../firebaseResources/firebaseResources.js");
    const response = await appCheckFetch(url, {
      method: "PUT",
      headers: { "Content-Type": clip.type },
      body: clip,
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const { status } = await response.json();
    return status;
  } catch {
    // Cache writes are independent of the completed dialogue.
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function playVillageVoiceClip(context, buffer, signal, onSpeechReady) {
  signal.throwIfAborted();
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  let finish;
  const ended = new Promise((resolve) => { finish = resolve; });
  source.onended = finish;
  const stop = () => {
    try {
      source.stop();
    } catch {
      // Web Audio may have already stopped the source.
    }
    finish();
  };
  try {
    source.start();
    signal.addEventListener("abort", stop, { once: true });
    onSpeechReady();
    await ended;
  } finally {
    signal.removeEventListener("abort", stop);
    source.disconnect();
  }
}
