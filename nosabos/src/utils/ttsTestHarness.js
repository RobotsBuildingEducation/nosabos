// Runs the real tts.js with controllable browser, media and network APIs. Only
// Firebase, the Gemini Live connection and Vite's environment are replaced;
// playback, completion and cache code is intact.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { CHARACTER_VOICES, getGeminiLiveVoiceForModel, resolveGeminiTTSVoice } from "./geminiLiveVoices.js";
import { isStrayNarration, prepareTTSCacheAudio, prepareTTSRecording } from "./ttsCacheAudio.js";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8")
  .replace(/^import .*;\n/gm, "")
  .replaceAll("import.meta.hot", "undefined")
  .replaceAll("export ", "");
const playerSource = read("./ttsPcmPlayer.js");
const spareSource = read("./ttsSpareConnection.js");
const ttsSource = read("./tts.js");

export const flush = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };

export function harness({ provider = "", progress = null, model = "gemini-4-live", connect, audioBlocked = false, stored = new Map(), edgeStored = new Map(), fetchImpl, setupFails = false, noTracks = false, stats = new Map(), recorderFails = false, recorderStalls = false, storageFails = false, storageStalls = false, unlockPlayPending = false, exchange, prepareCache = prepareTTSCacheAudio } = {}) {
  let now = 10000;
  let nextTimer = 0;
  const timers = new Map();
  const peers = [];
  const recorders = [];
  const audios = [];
  const urls = new Map();
  let posts = 0;
  const requests = [];
  class Audio extends EventTarget {
    constructor() { super(); audios.push(this); }
    currentTime = 0;
    paused = true;
    ended = false;
    removeAttribute() {}
    load() {}
    pause() {
      const wasPlaying = !this.paused;
      this.paused = true;
      if (wasPlaying) queueMicrotask(() => this.dispatchEvent(new Event("pause")));
    }
    async play() {
      const wasPaused = this.paused;
      this.paused = false;
      if (wasPaused) this.dispatchEvent(new Event("play"));
      this.dispatchEvent(new Event("playing"));
      if (this.src?.startsWith("data:audio/") && unlockPlayPending) return new Promise((resolve, reject) => { this.resolveUnlock = resolve; this.rejectUnlock = reject; });
    }
    dispatchEvent(event) {
      super.dispatchEvent(event);
      this[`on${event.type}`]?.(event);
      return true;
    }
  }
  // The Web Audio clock is the harness clock. Sources record when they were
  // asked to play and whether they were cut off.
  const sources = [];
  const contexts = [];
  class AudioContext {
    // audioBlocked: the browser holds audio back until the first tap (allow()).
    state = audioBlocked ? "suspended" : "running";
    blocked = audioBlocked;
    startedAt = now;
    waiting = [];
    constructor() { contexts.push(this); }
    get currentTime() { return this.blocked ? 0 : (now - this.startedAt) / 1000; }
    resume() {
      if (this.blocked) return new Promise((resolve) => this.waiting.push(resolve));
      this.state = "running";
      return Promise.resolve();
    }
    allow() {
      this.blocked = false;
      this.startedAt = now;
      this.state = "running";
      this.waiting.splice(0).forEach((resolve) => resolve());
    }
    async suspend() { this.state = "suspended"; }
    async close() { this.state = "closed"; }
    createMediaStreamDestination() {
      const stream = new MediaStream();
      stream.addTrack(new Track());
      return { stream };
    }
    createBuffer(_channels, length, sampleRate) {
      const data = new Float32Array(length);
      return { length, sampleRate, duration: length / sampleRate, getChannelData: () => data };
    }
    createBufferSource() {
      const source = {
        connect() {}, disconnect() {},
        start(at) {
          source.at = at;
          source.timer = context.setTimeout(() => source.onended?.(), (at + source.buffer.duration - contexts.at(-1).currentTime) * 1000);
        },
        stop() { source.stopped = true; context.clearTimeout(source.timer); },
      };
      sources.push(source);
      return source;
    }
  }
  // One entry per Gemini Live connection, driven by the test. `text` appears
  // once the line is sent.
  const narrations = [];
  let passes = 0;
  const connectGeminiLiveNarration = async (request) => {
    const narration = { ...request };
    narrations.push(narration);
    narration.say = (seconds, level = 0.5) => narration.onAudio?.(new Float32Array(Math.round(seconds * 24000)).fill(level));
    narration.transcribe = (piece) => narration.onTranscript?.(piece);
    const finished = new Promise((resolve, reject) => {
      narration.finish = (complete = true) => resolve({ complete });
      narration.drop = (error) => reject(error);
      request.signal.addEventListener("abort", () => { narration.hungUp = true; resolve({ complete: false }); }, { once: true });
    });
    const connected = await connect?.(narration, narrations.length);
    const spokenModel = connected?.model || model;
    return {
      model: spokenModel,
      voice: getGeminiLiveVoiceForModel(request.voice, spokenModel, request.classicVoice),
      isOpen: () => !narration.closed && !narration.hungUp,
      speak: (line) => { Object.assign(narration, line); return finished; },
    };
  };
  let activeModel = model;
  class Track extends EventTarget {
    stopped = false;
    stop() { this.stopped = true; }
  }
  class MediaStream {
    tracks = [];
    addTrack(track) { this.tracks.push(track); }
    getTracks() { return this.tracks; }
    getAudioTracks() { return this.tracks; }
  }
  class MediaRecorder extends EventTarget {
    static isTypeSupported() { return true; }
    state = "inactive";
    mimeType = "audio/webm";
    finalChunk = "";
    constructor() { super(); recorders.push(this); }
    start() { this.state = "recording"; }
    chunk(text) {
      const event = new Event("dataavailable");
      event.data = new Blob([text], { type: this.mimeType });
      this.dispatchEvent(event);
    }
    requestData() {}
    stop() {
      this.state = "inactive";
      if (recorderStalls) return;
      queueMicrotask(() => {
        if (recorderFails) this.dispatchEvent(new Event("error"));
        // The last dataavailable is asynchronous and precedes stop in browsers.
        this.chunk(this.finalChunk);
        this.dispatchEvent(new Event("stop"));
      });
    }
  }
  class RTCPeerConnection {
    connectionState = "connected";
    track = new Track();
    channel = {
      readyState: "connecting",
      sent: [],
      send: (message) => this.channel.sent.push(JSON.parse(message)),
      close: () => { this.channel.readyState = "closed"; this.channel.onclose?.(); },
    };
    constructor() { peers.push(this); }
    addTransceiver() {}
    createDataChannel() { return this.channel; }
    async createOffer() { return { sdp: "offer" }; }
    async setLocalDescription() {}
    async setRemoteDescription() {
      if (!noTracks) this.ontrack({ streams: [], track: this.track });
      this.channel.readyState = "open";
      this.channel.onopen();
    }
    async getStats() { return stats; }
    close() { this.connectionState = "closed"; this.onconnectionstatechange?.(); }
  }
  const indexedDB = {
    open() {
      const request = {};
      if (storageStalls) return request;
      queueMicrotask(() => {
        request.result = {
          transaction() {
            const transaction = {
              objectStore: () => ({
                get(key) {
                  const read = {};
                  queueMicrotask(() => { read.result = stored.get(key); read.onsuccess(); });
                  return read;
                },
                put(value) {
                  queueMicrotask(() => {
                    if (storageFails) transaction.onabort?.();
                    else { stored.set(value.key, value); transaction.oncomplete?.(); }
                  });
                },
                delete: (key) => stored.delete(key),
                clear: () => stored.clear(),
              }),
            };
            return transaction;
          },
        };
        request.onsuccess();
      });
      return request;
    },
  };
  const context = vm.createContext({
    Audio, MediaStream, MediaRecorder, RTCPeerConnection, indexedDB, Blob, Event, AbortController,
    prepareTTSCacheAudio: prepareCache,
    isStrayNarration, prepareTTSRecording, CHARACTER_VOICES, getGeminiLiveVoiceForModel, resolveGeminiTTSVoice,
    connectGeminiLiveNarration, prepareGeminiLivePass: () => { passes++; }, OUTPUT_SAMPLE_RATE: 24000,
    getActiveGeminiLiveModel: () => activeModel,
    useUserStore: { getState: () => ({ user: { progress } }) },
    // The real digest runs off-thread, where the fake clock cannot wait for it.
    crypto: { subtle: { digest: async (_algorithm, data) => new Uint8Array(createHash("sha256").update(data).digest()).buffer } },
    TextEncoder,
    Date: class extends Date { static now() { return now; } },
    URL: class extends URL { static createObjectURL(blob) { const url = `blob:test-${urls.size}`; urls.set(url, blob); return url; } static revokeObjectURL(url) { urls.delete(url); } },
    console: { warn() {} },
    setTimeout(fn, delay) { const id = ++nextTimer; timers.set(id, { fn, at: now + delay }); return id; },
    clearTimeout(id) { timers.delete(id); },
    fetch: fetchImpl || (async (_url) => {
      const match = String(_url).match(/\/audio\/(.+)$/);
      if (match) {
        const key = decodeURIComponent(match[1]);
        const blob = edgeStored.get(key);
        if (blob) {
          return {
            status: 200,
            headers: new Headers({ "Content-Type": blob.type || "audio/wav" }),
            blob: async () => blob,
          };
        }
      }
      return { status: 404, blob: async () => null };
    }),
    appCheckFetch: async (_url, request) => {
      if (request.method === "POST") { posts++; requests.push({ ...request, url: _url }); }
      if (request.method === "PUT") {
        requests.push({ ...request, url: _url });
        const match = String(_url).match(/\/audio\/(.+)$/);
        if (match) {
          const key = decodeURIComponent(match[1]);
          edgeStored.set(key, request.body);
        }
        return { ok: true, status: 201 };
      }
      if (exchange) return exchange(_url, request);
      return { ok: !setupFails, status: 502, text: async () => "answer" };
    },
  });
  // Reached as window.AudioContext, without the listeners tts.js adds in a page.
  vm.runInContext(playerSource, context);
  vm.runInContext(spareSource, context);
  const env = { DEV: true, VITE_REALTIME_URL: "https://tts.test/rtc", VITE_TTS_PROVIDER: provider };
  vm.runInContext(`${ttsSource.replaceAll("import.meta.env", `(${JSON.stringify(env)})`)}
globalThis.api = { getTTSPlayer, startTTSPlayback, stopTTSPlayback, createWarmTTSAudio, primeTTSAudio, isCached, stopAllTTSPlayback, warmRealtimeTTS, setTTSConnectionWarmupEnabled, prefetchTTSAudio, playCachedTTS, getCharacterVoice, getCharacterPersonality, normalizeTTSVoice, openSpeechScreen };`, context);
  context.window = { AudioContext };
  return {
    api: context.api, narrations, sources, contexts, peers, recorders, audios, stored, edgeStored, urls, timers, requests,
    get posts() { return posts; },
    get passes() { return passes; },
    setActiveModel(next) { activeModel = next; },
    send(message) { peers.at(-1).channel.onmessage({ data: JSON.stringify(message) }); },
    async advance(ms) {
      const target = now + ms;
      await flush();
      while (true) {
        const next = [...timers].filter(([, timer]) => timer.at <= target).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        now = next[1].at;
        timers.delete(next[0]);
        next[1].fn();
        await flush();
      }
      now = target;
      await flush();
    },
  };
}
