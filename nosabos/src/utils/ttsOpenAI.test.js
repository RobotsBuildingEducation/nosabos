// The OpenAI player behind VITE_TTS_PROVIDER=openai. Delete with it.
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import test from "node:test";
import { createStoryAudio } from "../features/stories/storyAudio.js";
import { flush, harness as baseHarness } from "./ttsTestHarness.js";

const harness = (options) => baseHarness({ provider: "openai", ...options });
const options = { text: "Lee esta frase completa hasta la última palabra.", voice: "ash", langTag: "es-MX" };
const generated = { type: "response.done", response: { status: "completed", usage: { output_token_details: { audio_tokens: 1 } } } };
const drained = { type: "output_audio_buffer.stopped" };

async function start(h, opts = options) {
  const player = await h.api.getTTSPlayer(opts);
  await player.ready;
  await player.audio.play();
  h.send({ type: "session.updated" });
  return player;
}

test("narration is configured at call creation and starts without waiting for session.updated", async () => {
  const h = harness();
  const player = await h.api.getTTSPlayer({ ...options, personality: "a wise toad" });
  const request = h.requests[0];
  assert.equal(request.headers["Content-Type"], "application/json");
  const { sdp, session, model } = JSON.parse(request.body);
  assert.equal(sdp, "offer");
  assert.equal(model, "gpt-realtime-2.1-mini");
  assert.equal(session.audio.output.voice, "ash");
  assert.equal(session.audio.input.turn_detection, null);
  assert.match(session.instructions, /a wise toad/);
  assert.match(session.instructions, /es-MX/);
  assert.match(session.instructions, /EXACTLY as written/);
  assert.deepEqual(h.peers[0].channel.sent.map((event) => event.type), ["conversation.item.create", "response.create"]);
  h.send({ type: "session.updated" });
  assert.equal(h.peers[0].channel.sent.filter((event) => event.type === "response.create").length, 1);
  player.cleanup();
  await player.finalize;
});

test("an old complete v7 cache entry is repaired once with no new connection or TTL extension", async () => {
  const key = `v2::realtime-v7::es-MX::ash::::${options.text}`;
  const stored = new Map([[key, { key, blob: new Blob(["old silence and speech"]), timestamp: 9000 }]]);
  let repairs = 0;
  const prepareCache = async () => { repairs++; return { blob: new Blob(["speech only"], { type: "audio/wav" }), prepared: true }; };
  const h = harness({ stored, prepareCache });
  const player = await h.api.getTTSPlayer(options);
  assert.equal(h.posts, 0);
  assert.equal(await h.urls.get(player.audioUrl).text(), "speech only");
  assert.equal(stored.get(key).timestamp, 9000);
  assert.equal(stored.get(key).audioPreparationVersion, 1);
  player.cleanup();
  const reloaded = harness({ stored, prepareCache });
  const replay = await reloaded.api.getTTSPlayer(options);
  assert.equal(repairs, 1);
  assert.equal(reloaded.posts, 0);
  replay.cleanup();
});

test("new completed recordings are prepared before caching and cache repair failures preserve playback", async () => {
  let prepared = 0;
  const h = harness({ prepareCache: async (blob) => { prepared++; return { blob, prepared: true }; } });
  const player = await start(h);
  h.recorders[0].finalChunk = "complete recording ".repeat(100);
  h.send(generated); h.send(drained); await h.advance(1000);
  await player.finalize;
  assert.equal(prepared, 1);
  assert.equal([...h.stored.values()][0].audioPreparationVersion, 1);
  const fallback = harness({ stored: new Map([...h.stored].map(([key, entry]) => [key, { ...entry, audioPreparationVersion: 0 }])), prepareCache: async (blob) => ({ blob, prepared: false }) });
  const replay = await fallback.api.getTTSPlayer(options);
  assert.equal(fallback.posts, 0);
  assert.equal(await fallback.urls.get(replay.audioUrl).text(), "complete recording ".repeat(100));
  replay.cleanup();
});

test("generation completion and a stalled media clock cannot truncate playback or its replay", async () => {
  const h = harness();
  const player = await start(h);
  let finished = false;
  let responseComplete = false;
  player.finalize.then(() => { finished = true; });
  player.responseComplete.then(() => { responseComplete = true; });
  const first = "first second ".repeat(100);
  const last = "last spoken word ".repeat(100);
  h.recorders[0].chunk(first);
  h.send({ type: "response.output_audio.done" });
  h.send(generated);
  await h.advance(8000); // Much longer than the old 450ms/token/stagnation timers.
  assert.equal(finished, false);
  assert.equal(responseComplete, false);
  assert.equal(h.recorders[0].state, "recording");
  assert.equal(h.peers[0].track.stopped, false);
  assert.equal(await h.api.isCached(options.text, options.langTag, options), false);

  h.send(drained);
  await h.advance(500);
  h.recorders[0].finalChunk = last; // Last RTP audio arrives after the data-channel event.
  assert.equal(finished, false);
  await h.advance(500);
  await player.finalize;
  assert.equal(responseComplete, true);
  assert.equal((await player.completion).status, "ended");
  assert.equal(h.peers[0].track.stopped, true);
  assert.equal(h.stored.size, 1);
  assert.equal(await [...h.stored.values()][0].blob.text(), first + last);

  const replay = await h.api.getTTSPlayer(options);
  assert.equal(h.posts, 1);
  assert.equal(await h.urls.get(replay.audioUrl).text(), first + last);
  let replayFinished = false;
  replay.finalize.then(() => { replayFinished = true; });
  await replay.audio.play();
  await flush();
  assert.equal(replayFinished, false);
  replay.audio.dispatchEvent(new Event("ended"));
  await replay.finalize;
  assert.equal(replayFinished, true);
  assert.equal((await replay.completion).status, "ended");

  const reloaded = harness({ stored: h.stored });
  const persistedReplay = await reloaded.api.getTTSPlayer(options);
  assert.ok(persistedReplay.audioUrl);
  assert.equal(reloaded.posts, 0);
  assert.equal(await reloaded.urls.get(persistedReplay.audioUrl).text(), first + last);
  persistedReplay.cleanup();
});

test("radio advances two real TTS lifecycles even if browser play promises never settle", async () => {
  const h = harness(); let complete = false;
  const queue = createStoryAudio({
    getPlayer: async (turn) => {
      const player = await h.api.getTTSPlayer({ ...options, text: turn.target });
      player.audio.play = () => new Promise(() => {});
      return player;
    },
    onState() {}, onError: assert.fail,
  });
  const pending = queue.play([{ speaker: "Host", target: "Hola, bienvenida a la radio." }, { speaker: "Caller", target: "Gracias, quiero hablar de mi familia." }], () => { complete = true; });
  await flush();
  h.send(generated); h.send(drained); await h.advance(1000); await flush();
  assert.equal(h.peers.length, 2, "The caller starts after the host's actual playout drain");
  assert.equal(complete, false);
  h.send(generated); h.send(drained); await h.advance(1000);
  await pending; await flush();
  assert.equal(complete, true);
  assert.equal(h.peers.every((peer) => peer.track.stopped), true);
});

for (const reason of ["cancelled", "failed", "incomplete", "cleared", "connection", "channel", "user", "timeout", "media", "recorder"]) {
  test(`${reason} attempts never cache partial recordings`, async () => {
    const h = harness({ recorderFails: reason === "recorder" });
    const player = await start(h);
    h.recorders[0].chunk("partial audio ".repeat(100));
    h.send(generated);
    if (["cancelled", "failed", "incomplete"].includes(reason)) h.send({ type: "response.done", response: { status: reason } });
    if (reason === "cleared") h.send({ type: "output_audio_buffer.cleared" });
    if (reason === "connection") { h.peers[0].connectionState = "failed"; h.peers[0].onconnectionstatechange(); }
    if (reason === "channel") h.peers[0].channel.close();
    if (reason === "user") { h.send(drained); await h.advance(500); h.api.stopAllTTSPlayback(); }
    if (reason === "timeout") await h.advance(60000);
    if (reason === "media") player.audio.dispatchEvent(new Event("error"));
    if (reason === "recorder") { h.send(drained); await h.advance(1000); }
    await player.finalize;
    assert.equal((await player.completion).status, reason === "user" ? "cancelled" : reason === "recorder" ? "ended" : "error");
    assert.equal(h.stored.size, 0);
    assert.equal(await h.api.isCached(options.text, options.langTag, options), false);
    assert.equal(h.peers[0].track.stopped, true);
    assert.equal(h.timers.size, 0);
  });
}

test("legacy recordings are neither replayed nor reported as ready", async () => {
  const stored = new Map();
  for (let v = 1; v <= 5; v++) {
    const key = `v2::realtime-v${v}::es-MX::alloy::::${options.text}`;
    stored.set(key, { key, blob: new Blob(["truncated".repeat(100)]), timestamp: 10000 });
  }
  const h = harness({ stored });
  assert.equal(await h.api.isCached(options.text, options.langTag, options), false);
  const player = await start(h);
  assert.equal(player.audioUrl, null);
  assert.equal(h.posts, 1);
  player.cleanup();
  await player.finalize;
});

test("buffer drain still requires a successful response, including reordered events", async () => {
  const h = harness();
  const player = await start(h);
  h.recorders[0].finalChunk = "complete ".repeat(100);
  h.send(drained);
  await h.advance(2000);
  assert.equal(h.recorders[0].state, "recording");
  assert.equal(h.stored.size, 0);
  h.send(generated);
  h.send(drained); // Duplicate events must not reschedule or save twice.
  await h.advance(1000);
  await player.finalize;
  assert.equal(h.stored.size, 1);
});

test("receiver buffering extends the recording tail", async () => {
  const h = harness({ stats: new Map([["audio", { type: "inbound-rtp", kind: "audio", jitterBufferEmittedCount: 100, jitterBufferDelay: 200 }]]) });
  const player = await start(h);
  h.recorders[0].finalChunk = "complete ".repeat(100);
  h.send(generated);
  h.send(drained);
  await h.advance(2000);
  assert.equal(h.recorders[0].state, "recording");
  await h.advance(500);
  await player.finalize;
  assert.equal(h.stored.size, 1);
});

test("setup failure closes the peer and cancels timers", async () => {
  const h = harness({ setupFails: true });
  await assert.rejects(h.api.getTTSPlayer(options), /SDP exchange failed/);
  assert.equal(h.peers[0].connectionState, "closed");
  assert.equal(h.timers.size, 0);
});

test("missing tracks time out and reject ready instead of hanging", async () => {
  const h = harness({ noTracks: true });
  const player = await h.api.getTTSPlayer(options);
  const rejection = assert.rejects(player.ready, /timed out/);
  await h.advance(60000);
  await rejection;
  await player.finalize;
  assert.equal(h.stored.size, 0);
});

test("storage failure preserves the complete in-memory replay and releases the peer", async () => {
  const h = harness({ storageFails: true });
  const player = await start(h);
  h.recorders[0].finalChunk = "complete ".repeat(100);
  h.send(generated);
  h.send(drained);
  await h.advance(1000);
  await player.finalize;
  assert.equal(h.stored.size, 0);
  assert.equal(h.peers[0].connectionState, "closed");
  const replay = await h.api.getTTSPlayer(options);
  assert.ok(replay.audioUrl);
  assert.equal(h.posts, 1);
  replay.cleanup();
});

test("disableCache still waits for complete playback without storing audio", async () => {
  const h = harness();
  const player = await start(h, { ...options, disableCache: true });
  h.send(generated);
  await h.advance(2000);
  assert.equal(h.peers[0].track.stopped, false);
  h.send(drained);
  await h.advance(1000);
  await player.finalize;
  assert.equal(h.recorders.length, 0);
  assert.equal(h.stored.size, 0);
});

test("cancelling before a track arrives settles ready and releases the player", async () => {
  const h = harness({ noTracks: true });
  const player = await h.api.getTTSPlayer(options);
  const rejection = assert.rejects(player.ready, /cancelled/);
  h.api.stopAllTTSPlayback();
  await rejection;
  await player.finalize;
  assert.equal(h.peers[0].connectionState, "closed");
  assert.equal(h.timers.size, 0);
});

test("radio follows transport playback start when WebRTC emits no media playing event", async () => {
  const h = harness();
  const player = await h.api.getTTSPlayer(options);
  player.audio.play = () => new Promise(() => {});
  const states = [];
  const queue = createStoryAudio({ getPlayer: async () => player, onState: (state) => states.push(state), onError: assert.fail });
  const pending = queue.play([{ speaker: "Host" }]);
  await flush();
  assert.equal(states.at(-1), "loading");
  h.send({ type: "output_audio_buffer.started" });
  await flush();
  assert.equal(states.at(-1), "playing");
  assert.equal(await player.playbackStarted, true);
  h.send(generated); h.send(drained);
  await h.advance(1100); await pending;
  assert.equal(states.at(-1), "idle");
});

test("cancelled TTS does not claim that transport playback started", async () => {
  const h = harness();
  const player = await h.api.getTTSPlayer(options);
  player.cleanup();
  assert.equal(await player.playbackStarted, false);
});

test("startTTSPlayback does not call play() again on a live realtime stream", async () => {
  const h = harness();
  const player = await h.api.getTTSPlayer(options);
  await player.ready;
  let extraPlays = 0;
  player.audio.play = async () => {
    extraPlays += 1;
    throw new Error("second play() would abort WebRTC audio");
  };
  h.send({ type: "output_audio_buffer.started" });
  assert.equal(await h.api.startTTSPlayback(player), true);
  assert.equal(extraPlays, 0);
  player.cleanup();
  await player.finalize;
});

test("a pending gesture unlock cannot block startup or pause speech when it resolves late", async () => {
  const h = harness({ unlockPlayPending: true });
  let unlocked;
  const priming = h.api.primeTTSAudio().then((audio) => { unlocked = audio; return audio; });
  await flush();
  assert.equal(unlocked, h.audios[0], "Unlock returns the element without awaiting browser play()");
  assert.equal(unlocked.muted, false, "A silent clip requests permission for unmuted audio during the gesture");
  const wav = Buffer.from(unlocked.src.split(",")[1], "base64");
  assert.equal(wav.readUInt32LE(40), wav.length - 44, "The WAV contains real PCM data");
  assert.ok(wav.length > 44);
  const player = await h.api.getTTSPlayer(options);
  assert.equal(player.audio, await priming);
  await player.audio.play();
  unlocked.resolveUnlock();
  await flush();
  assert.equal(player.audio.paused, false, "A late unlock completion must not pause the new source");
  player.cleanup(); await player.finalize;
  await h.advance(15000); // The gesture's audio context goes back to sleep.
  assert.equal(h.timers.size, 0);
});

test("an IndexedDB replay uses the element unlocked by the gesture", async () => {
  const key = `v2::realtime-v7::es-MX::ash::::${options.text}`;
  const stored = new Map([[key, { key, blob: new Blob(["complete recording"]), timestamp: 9000, audioPreparationVersion: 1 }]]);
  const h = harness({ stored, unlockPlayPending: true });
  const warm = await h.api.primeTTSAudio();
  const player = await h.api.getTTSPlayer(options);
  assert.equal(player.audio, warm);
  assert.ok(player.audioUrl);
  assert.equal(h.posts, 0);
  warm.rejectUnlock(new Error("Source replaced"));
  await flush();
  player.cleanup();
});

test("blocked IndexedDB falls back to narration without leaving a loading promise", async () => {
  const h = harness({ storageStalls: true });
  const pending = h.api.getTTSPlayer(options);
  await h.advance(1500);
  const player = await pending;
  assert.equal(h.posts, 1);
  player.cleanup(); await player.finalize;
  assert.equal(h.timers.size, 0);
});

for (const stall of ["authentication / HTTP", "SDP body"]) {
  test(`a stalled ${stall} times out, aborts, and cannot start a late narration`, async () => {
    let resume;
    const stalled = new Promise((resolve) => { resume = resolve; });
    let calls = 0;
    const h = harness({ exchange: async () => {
      calls++;
      if (calls === 1 && stall === "authentication / HTTP") await stalled;
      return { ok: true, status: 200, text: async () => {
        if (calls === 1 && stall === "SDP body") await stalled;
        return "answer";
      } };
    } });
    const failure = assert.rejects(h.api.getTTSPlayer(options), /startup timed out/);
    await h.advance(20000);
    await failure;
    assert.equal(h.requests[0].signal.aborted, true);
    assert.equal(h.peers[0].connectionState, "closed");
    assert.equal(h.peers[0].channel.sent.length, 0);
    resume(); await flush();
    assert.equal(h.peers[0].channel.sent.length, 0, "A late response cannot trigger unwanted speech");
    const retry = await h.api.getTTSPlayer(options);
    assert.equal(h.posts, 2);
    assert.equal(h.peers[1].channel.sent[1].type, "response.create");
    retry.cleanup(); await retry.finalize;
    assert.equal(h.timers.size, 0);
  });
}

test("stop all cancels an in-flight SDP exchange before a player is returned", async () => {
  const h = harness({ exchange: () => new Promise(() => {}) });
  const failure = assert.rejects(h.api.getTTSPlayer(options), /cancelled/);
  await flush();
  assert.equal(h.posts, 1);
  h.api.stopAllTTSPlayback();
  await failure;
  assert.equal(h.requests[0].signal.aborted, true);
  assert.equal(h.peers[0].connectionState, "closed");
  assert.equal(h.timers.size, 0);
});

test("stalled recorder shutdown releases playback UI and eventually closes transport", async () => {
  const h = harness({ recorderStalls: true });
  const player = await start(h);
  let ended = false;
  player.audio.onended = () => { ended = true; player.cleanup(); };
  h.send(generated); h.send(drained);
  await h.advance(1000);
  await player.responseComplete;
  assert.equal(ended, true);
  assert.equal((await player.completion).status, "ended");
  await h.advance(2000);
  await player.finalize;
  assert.equal(h.peers[0].connectionState, "closed");
  assert.equal(h.stored.size, 0);
  assert.equal(h.timers.size, 0);
});

test("a cache decoder stall cannot hold playback UI or transport open", async () => {
  const h = harness({ prepareCache: () => new Promise(() => {}) });
  const player = await start(h);
  h.recorders[0].finalChunk = "complete recording ".repeat(100);
  h.send(generated); h.send(drained);
  await h.advance(1000);
  await player.responseComplete;
  await h.advance(2000);
  await player.finalize;
  assert.equal(h.peers[0].connectionState, "closed");
  assert.equal(h.timers.size, 0);
});

test("gesture priming retries the same element and explicit handoff cannot share it with another player", async () => {
  const h = harness({ unlockPlayPending: true });
  const firstGesture = h.api.primeTTSAudio();
  const nextGesture = h.api.primeTTSAudio();
  assert.equal(h.audios.length, 1);
  assert.equal(await firstGesture, await nextGesture);
  const warmAudio = await firstGesture;
  const first = await h.api.getTTSPlayer({ ...options, warmAudio });
  const second = await h.api.getTTSPlayer({ ...options, text: "Otra frase." });
  assert.notEqual(second.audio, first.audio, "A provided primed element is consumed exactly once");
  first.cleanup(); second.cleanup();
  await Promise.all([first.finalize, second.finalize]);
  await h.advance(15000);
  assert.equal(h.timers.size, 0);
});

test("edge cache hit bypasses WebRTC and saves audio into IndexedDB", async () => {
  const edgeStored = new Map();
  const testBlob = new Blob(["edge audio content"], { type: "audio/wav" });
  const key = "v2::realtime-v7::es-MX::ash::::Lee esta frase completa hasta la última palabra.";
  edgeStored.set(key, testBlob);

  const h = harness({ edgeStored });
  const diagnostics = [];
  const player = await h.api.getTTSPlayer({
    ...options,
    onDiagnostic: (d) => diagnostics.push(d),
  });

  assert.equal(h.peers.length, 0, "No WebRTC peer created on edge cache hit");
  assert.equal(h.posts, 0, "No SDP exchange POST made on edge cache hit");
  assert.ok(diagnostics.some((d) => d.phase === "cache-hit" && d.source === "edge"));

  // Verify it saved to IndexedDB for next time
  await flush();
  assert.ok(h.stored.has(key), "Saved to IndexedDB after edge hit");

  player.cleanup();
  await player.finalize;
});

test("edge cache miss falls back to WebRTC and uploads completed recording to edge", async () => {
  const h = harness();
  const player = await start(h);
  h.recorders[0].finalChunk = "complete recording ".repeat(100);
  h.send(generated); h.send(drained);
  await h.advance(1000);
  await player.responseComplete;
  await h.advance(2000);
  await player.finalize;

  const uploadReq = h.requests.find((r) => r.method === "PUT" && r.url.includes("/audio/"));
  assert.ok(uploadReq, "Audio upload request sent to edge");
  assert.ok(h.edgeStored.size > 0, "Edge cache populated on completion");
});

test("edge cache network failure falls back smoothly to WebRTC", async () => {
  const h = harness({
    fetchImpl: async () => { throw new Error("Network error"); },
  });
  const player = await start(h);
  assert.equal(h.peers.length, 1, "WebRTC peer created despite edge network failure");
  player.cleanup();
  await player.finalize;
});

test("prefetchTTSAudio fetches from edge cache and saves to local IndexedDB and memory", async () => {
  const edgeStored = new Map();
  const testBlob = new Blob(["edge audio word"], { type: "audio/wav" });
  const phrase = "gato";
  const key = "v2::realtime-v7::es-MX::alloy::::gato";
  edgeStored.set(key, testBlob);

  const h = harness({ edgeStored });
  const cancel = h.api.prefetchTTSAudio([phrase], { langTag: "es-MX", voice: "alloy", intervalMs: 0 });

  await h.advance(100);
  await flush();

  assert.equal(await h.api.isCached(phrase, "es-MX", { voice: "alloy" }), true, "Phrase was cached locally by prefetch");
  cancel();
});

test("playCachedTTS plays immediately from cache without WebRTC", async () => {
  const stored = new Map();
  const testBlob = new Blob(["cached audio word"], { type: "audio/wav" });
  const phrase = "perro";
  const key = "v2::realtime-v7::es-MX::alloy::::perro";
  stored.set(key, { key, blob: testBlob, timestamp: Date.now() });

  const h = harness({ stored });
  const result = await h.api.playCachedTTS({ text: phrase, langTag: "es-MX", voice: "alloy" });

  assert.equal(result.played, true, "playCachedTTS played from cache");
  assert.ok(result.player, "Returned a player");
  assert.equal(h.peers.length, 0, "No WebRTC peer was created");
  assert.equal(h.posts, 0, "No SDP POST was made");
  result.player.cleanup();
});

test("playCachedTTS returns played: false when audio is not cached", async () => {
  const h = harness();
  const result = await h.api.playCachedTTS({ text: "uncached phrase", langTag: "es-MX", voice: "alloy" });
  assert.equal(result.played, false, "Did not play uncached audio");
  assert.equal(result.player, null);
  assert.equal(h.peers.length, 0, "Did not start WebRTC");
});

test("benchmark bypasses all cache work and does not change the app endpoint", async () => {
  let cacheWork = 0;
  const h = harness({ prepareCache: async (blob) => { cacheWork++; return { blob, prepared: true }; } });
  const events = [];
  const player = await h.api.getTTSPlayer({
    ...options, disableCache: true,
    benchmarkEndpoint: "https://nosabos-tts-proxy-staging.robotsbuildingeducation.workers.dev",
    onDiagnostic: (event) => events.push(event),
  });
  assert.match(h.requests[0].url, /nosabos-tts-proxy-staging/);
  h.send(generated); h.send(drained); await h.advance(1000); await player.finalize;
  assert.equal(h.posts, 1);
  assert.equal(h.recorders.length, 0);
  assert.equal(cacheWork, 0);
  assert.equal(h.stored.size, 0);
  assert.ok(events.some((event) => event.phase === "narration-requested"));
  const next = await h.api.getTTSPlayer({ ...options, onDiagnostic: () => { throw new Error("observer"); } });
  assert.match(h.requests[1].url, /^https:\/\/tts.test\//);
  next.cleanup(); await next.finalize;
  await assert.rejects(h.api.getTTSPlayer({ ...options, benchmarkEndpoint: "https://untrusted.test" }), /Unsupported/);
});

