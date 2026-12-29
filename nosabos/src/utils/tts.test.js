import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { createStoryAudio } from "../features/stories/storyAudio.js";
import { CHARACTER_VOICES } from "./geminiLiveVoices.js";
import { flush, harness } from "./ttsTestHarness.js";

const options = { text: "Lee esta frase completa hasta la última palabra.", langTag: "es-MX" };
const TAIL_MS = 400; // the last scheduled sound, then the element's own delay

const localKey = ({ model = "gemini-4-live", lang = "es-MX", voice = "es-419-advisor-4", text = options.text } = {}) =>
  ["v2", "gemini-live-v1", model, lang, voice, "", text].join("::");

// Plays a line to its natural end.
async function narrate(h, opts = options, seconds = 2) {
  const player = await h.api.getTTSPlayer(opts);
  const line = h.narrations.at(-1);
  line.say(seconds);
  line.finish();
  await h.advance(seconds * 1000 + TAIL_MS);
  await player.finalize;
  return player;
}

test("a line opens one Gemini session with verbatim instructions and never touches OpenAI", async () => {
  const h = harness();
  const player = await h.api.getTTSPlayer(options);
  assert.equal(h.narrations.length, 1);
  const [line] = h.narrations;
  assert.ok(line.text.endsWith(`\n\n${options.text}`), "Nothing follows the line");
  assert.match(line.text, /^Say only the line below, exactly as written/);
  assert.doesNotMatch(line.text, /Spanish|es-MX/, "A named language gets lines in another one translated");
  assert.match(line.systemInstruction, /es-MX/);
  assert.match(line.systemInstruction, /EXACTLY as written/);
  assert.equal(h.posts, 0);
  assert.equal(h.peers.length, 0);
  player.cleanup();
  await player.finalize;
});

test("nothing connects before Play, and the old warm-up calls do nothing", async () => {
  const h = harness();
  assert.equal(await h.api.warmRealtimeTTS({ force: true }), false);
  h.api.setTTSConnectionWarmupEnabled(true);
  await h.api.primeTTSAudio();
  await h.advance(60000);
  assert.equal(h.narrations.length, 0);
  assert.equal(h.posts, 0);
  assert.equal(h.peers.length, 0);
});

test("the player is ready on the first sound, and playback follows the audio clock to the end", async () => {
  const h = harness();
  const player = await h.api.getTTSPlayer(options);
  const [line] = h.narrations;
  let ready = false;
  let finished = false;
  let ended = 0;
  player.ready.then(() => { ready = true; });
  player.completion.then(() => { finished = true; });
  player.audio.addEventListener("ended", () => { ended++; });
  await h.advance(1000);
  assert.equal(ready, false, "Connected is not the same as speaking");
  line.say(1);
  await flush();
  assert.equal(ready, true);
  assert.equal(await player.playbackStarted, true);
  line.say(2);
  line.finish(); // Written faster than it's spoken.
  await h.advance(2900);
  assert.equal(finished, false, "The end of the text is not the end of the speech");
  await h.advance(100 + TAIL_MS);
  assert.equal((await player.completion).status, "ended");
  await player.responseComplete;
  await player.finalize;
  assert.equal(ended, 1);
  // Pieces are scheduled back to back.
  assert.equal(h.sources[1].at, h.sources[0].at + 1);
});

test("a finished line is saved on the device and on Cloudflare, and replays without a session", async () => {
  const h = harness();
  await narrate(h);
  assert.deepEqual([...h.stored.keys()], [localKey()]);
  const upload = h.requests.find((request) => request.method === "PUT");
  assert.match(decodeURIComponent(upload.url), /\/audio\/gemini-tts-v1-[0-9a-f]{64}$/);
  assert.equal(upload.body.type, "audio/wav");

  const replay = await h.api.getTTSPlayer(options);
  assert.ok(replay.audioUrl);
  assert.equal(h.narrations.length, 1);
  replay.cleanup();

  // Another learner's device finds it on Cloudflare.
  const other = harness({ edgeStored: h.edgeStored });
  const phases = [];
  const shared = await other.api.getTTSPlayer({ ...options, onDiagnostic: (event) => phases.push(`${event.phase}:${event.source || ""}`) });
  assert.ok(shared.audioUrl);
  assert.equal(other.narrations[0].hungUp, true, "It had started connecting");
  assert.equal(other.narrations[0].text, undefined, "And said nothing");
  assert.ok(phases.includes("cache-hit:edge"));
  await flush();
  assert.ok(other.stored.has(localKey()));
  shared.cleanup();
});

test("a new line connects while Cloudflare is still looking for a recording", async () => {
  let answer;
  const h = harness({ fetchImpl: () => new Promise((resolve) => { answer = () => resolve({ status: 404 }); }) });
  const pending = h.api.getTTSPlayer(options);
  await flush();
  assert.equal(h.narrations.length, 1);
  assert.equal(h.narrations[0].text, undefined, "Nothing is said until there's no recording");
  answer();
  const player = await pending;
  assert.ok(h.narrations[0].text);
  player.cleanup();
});

test("a connection that fails doesn't matter when there is a recording", async () => {
  const recorded = harness();
  await narrate(recorded);
  const h = harness({ edgeStored: recorded.edgeStored, connect: async () => { throw new Error("busy"); } });
  const player = await h.api.getTTSPlayer(options);
  assert.ok(player.audioUrl);
  player.cleanup();
});

test("access passes are fetched ahead only while a speech screen is open", async () => {
  const h = harness();
  (await h.api.getTTSPlayer(options)).cleanup();
  assert.equal(h.passes, 0);
  const close = h.api.openSpeechScreen();
  const closeOther = h.api.openSpeechScreen();
  assert.equal(h.passes, 2, "Asked on opening; the spare itself is shared");
  (await h.api.getTTSPlayer(options)).cleanup();
  assert.equal(h.passes, 3, "And again once a line has used it");
  close(); close();
  (await h.api.getTTSPlayer(options)).cleanup();
  assert.equal(h.passes, 4, "Closing twice doesn't close the other screen");
  closeOther();
  await h.advance(10 * 60 * 1000);
  (await h.api.getTTSPlayer(options)).cleanup();
  assert.equal(h.passes, 4);
  const openai = harness({ provider: "openai" });
  openai.api.openSpeechScreen();
  assert.equal(openai.passes, 0);
});

// Plays a line through on an open speech screen, leaving a connection waiting.
async function playOne(h, line = options) {
  const player = await h.api.getTTSPlayer({ ...line, disableCache: true });
  const narration = h.narrations.filter(({ text }) => text).at(-1);
  narration.say(1); narration.finish();
  await flush();
  await h.advance(1000 + TAIL_MS);
  assert.equal((await player.completion).status, "ended");
}
const next = { ...options, text: "Otra frase nueva" };

test("after a line, one connection waits and the next line speaks on it", async () => {
  const h = harness();
  const close = h.api.openSpeechScreen();
  assert.equal(h.narrations.length, 0, "Nothing opens until the learner plays a line");
  await playOne(h);
  assert.equal(h.narrations.length, 2);
  const waiting = h.narrations[1];
  assert.equal(waiting.text, undefined, "Nothing is said on it");
  await h.advance(60 * 1000);
  const events = [];
  const player = await h.api.getTTSPlayer({ ...next, onDiagnostic: (event) => events.push(event) });
  assert.match(waiting.text, /Otra frase nueva$/);
  assert.equal(h.narrations.length, 2, "No other connection is opened for it");
  assert.equal(events.find(({ phase }) => phase === "connected").wasWaiting, true);
  waiting.say(1);
  await player.ready;
  player.cleanup();
  assert.equal(waiting.hungUp, true);
  close();
});

test("a waiting connection closes after 90 seconds, and nothing reopens it by itself", async () => {
  const h = harness();
  h.api.openSpeechScreen();
  await playOne(h);
  await h.advance(85 * 1000);
  assert.equal(h.narrations[1].hungUp, undefined);
  await h.advance(10 * 1000);
  assert.equal(h.narrations[1].hungUp, true);
  await h.advance(10 * 60 * 1000);
  assert.equal(h.narrations.length, 2);
  const player = await h.api.getTTSPlayer(next);
  assert.ok(h.narrations[2].text, "The next line connects as usual");
  player.cleanup();
});

test("leaving the last speech screen closes the waiting connection", async () => {
  const h = harness();
  const close = h.api.openSpeechScreen();
  const closeOther = h.api.openSpeechScreen();
  await playOne(h);
  close();
  assert.equal(h.narrations[1].hungUp, undefined);
  closeOther();
  assert.equal(h.narrations[1].hungUp, true);
});

test("no connection waits outside speech screens, or on screens that opt out", async () => {
  const h = harness();
  await playOne(h);
  assert.equal(h.narrations.length, 1);
  h.api.openSpeechScreen({ keepConnection: false });
  await playOne(h);
  assert.equal(h.narrations.length, 2);
  assert.ok(h.passes > 0, "They still get a pass early");
});

test("a line in another voice doesn't speak on the waiting connection", async () => {
  const h = harness();
  h.api.openSpeechScreen();
  await playOne(h);
  const other = { ...next, langTag: "ja-JP" };
  const player = await h.api.getTTSPlayer(other);
  assert.equal(h.narrations[1].text, undefined);
  assert.notEqual(h.narrations[2].voice, h.narrations[1].voice);
  h.narrations[2].say(1); h.narrations[2].finish();
  await flush();
  assert.equal(h.narrations[1].hungUp, true, "Replaced by one in the new voice");
  assert.equal(h.narrations[3].voice, h.narrations[2].voice);
  player.cleanup();
});

test("a saved recording leaves the connection waiting for the next line", async () => {
  const recorded = harness();
  await narrate(recorded);
  const h = harness({ edgeStored: recorded.edgeStored });
  h.api.openSpeechScreen();
  const shared = await h.api.getTTSPlayer(options);
  assert.ok(shared.audioUrl);
  assert.equal(h.narrations[0].hungUp, undefined, "Opened during the lookup, kept instead of dropped");
  (await h.api.getTTSPlayer(options)).cleanup();
  assert.equal(h.narrations.length, 1, "A clip on this device doesn't touch it");
  const player = await h.api.getTTSPlayer(next);
  assert.equal(h.narrations.length, 1);
  assert.match(h.narrations[0].text, /Otra frase nueva$/);
  player.cleanup();
});

test("a waiting connection that hung up is replaced before the line needs it", async () => {
  const h = harness();
  h.api.openSpeechScreen();
  await playOne(h);
  h.narrations[1].closed = true;
  const player = await h.api.getTTSPlayer(next);
  assert.equal(h.narrations[1].text, undefined);
  assert.ok(h.narrations[2].text);
  player.cleanup();
});

test("a line restarts on a new connection when the waiting one turns out to be dead", async () => {
  for (const die of [
    async (h) => { await h.advance(3000); },
    async (h) => { h.narrations[1].drop(new Error("socket closed")); },
    async (h) => { h.narrations[1].finish(false); },
  ]) {
    const h = harness();
    h.api.openSpeechScreen();
    await playOne(h);
    const player = await h.api.getTTSPlayer(next);
    await die(h);
    await flush();
    assert.equal(h.narrations[1].hungUp, true);
    assert.match(h.narrations[2].text, /Otra frase nueva$/);
    h.narrations[2].say(1); h.narrations[2].finish();
    await flush();
    await h.advance(1000 + TAIL_MS);
    assert.equal((await player.completion).status, "ended");
    await player.finalize;
    assert.equal(h.stored.size, 1);
  }
});

test("a line cut off mid-sentence is reported, not started again", async () => {
  const h = harness();
  h.api.openSpeechScreen();
  await playOne(h);
  const player = await h.api.getTTSPlayer(next);
  h.narrations[1].say(1);
  await h.advance(5000);
  h.narrations[1].drop(new Error("socket closed"));
  assert.equal((await player.completion).status, "error");
  assert.equal(h.narrations.filter(({ text }) => /Otra/.test(text)).length, 1);
});

test("stopping while a dead connection is being replaced says nothing", async () => {
  const h = harness();
  h.api.openSpeechScreen();
  await playOne(h);
  const player = await h.api.getTTSPlayer(next);
  player.cleanup();
  await h.advance(5000);
  assert.equal((await player.completion).status, "cancelled");
  assert.equal(h.narrations.filter(({ text }) => /Otra/.test(text)).length, 1);
});

test("a waiting connection that can't open is left alone for a while and costs the line nothing", async () => {
  let fail = false;
  const h = harness({ connect: async () => { if (fail) throw new Error("offline"); } });
  h.api.openSpeechScreen();
  fail = true;
  const first = h.api.getTTSPlayer({ ...options, disableCache: true });
  await assert.rejects(first);
  h.api.openSpeechScreen(); await flush();
  h.api.openSpeechScreen(); await flush();
  assert.equal(h.narrations.length, 2, "One line, one spare, no repeats");
  fail = false;
  const player = await h.api.getTTSPlayer(next);
  assert.ok(h.narrations[2].text);
  player.cleanup();
  await h.advance(31 * 1000);
  h.api.openSpeechScreen(); await flush();
  assert.equal(h.narrations.length, 4);
});

test("OpenAI speech never keeps a Gemini connection", async () => {
  const h = harness({ provider: "openai" });
  h.api.openSpeechScreen();
  assert.equal(h.narrations.length, 0);
});

test("a preloaded line stays silent until it's played, then plays from its start", async () => {
  const h = harness();
  const player = await h.api.getTTSPlayer({ ...options, preload: true });
  const [line] = h.narrations;
  let started = false;
  player.playbackStarted.then((value) => { started = value; });
  line.say(1); line.say(1);
  await player.ready;
  line.finish();
  await h.advance(5 * 60 * 1000);
  assert.equal(h.sources.length, 0);
  assert.equal(started, false);
  await player.audio.play();
  await flush();
  assert.equal(started, true);
  assert.equal(h.sources.reduce((sum, source) => sum + source.buffer.duration, 0), 2);
  await h.advance(2000 + TAIL_MS);
  assert.equal((await player.completion).status, "ended");
  await player.finalize;
  assert.equal(h.stored.size, 1);
});

test("a line that was fully narrated is kept even if the learner leaves", async () => {
  const h = harness();
  const player = await h.api.getTTSPlayer({ ...options, preload: true });
  h.narrations[0].say(2);
  h.narrations[0].finish();
  await flush();
  player.cleanup();
  await player.finalize;
  assert.equal((await player.completion).status, "cancelled");
  assert.deepEqual([...h.stored.keys()], [localKey()]);
});

test("OpenAI speech can't load ahead, so it never talks over the current line", async () => {
  const h = harness({ provider: "openai" });
  await assert.rejects(h.api.getTTSPlayer({ ...options, preload: true }));
  assert.equal(h.peers.length, 0);
});

test("lines too long for the Worker's 512-character names still reach Cloudflare", async () => {
  const h = harness();
  const text = "Una frase larga de una historia. ".repeat(30).trim();
  await narrate(h, { ...options, text, personality: CHARACTER_VOICES.frog.personality }, 40);
  const [key] = h.edgeStored.keys();
  assert.ok(localKey({ text }).length > 512);
  assert.ok(key.length < 100);
});

test("speech buttons use the learner's tutor voice for the language of the line", async () => {
  const progress = { targetLang: "es", tutorVoiceByLang: { es: "es-419-commercial-1", fr: "fr-ca-advisor-3" }, tutorVoice: "Charon", tutorVoicePersona: "a pirate" };
  const h = harness({ progress });
  const heard = async (opts) => {
    const player = await h.api.getTTSPlayer({ ...options, ...opts });
    player.cleanup();
    await player.finalize;
    const { voice, classicVoice, systemInstruction } = h.narrations.at(-1);
    assert.doesNotMatch(systemInstruction, /pirate/, "The persona would split the shared cache per learner");
    return [voice, classicVoice];
  };
  assert.deepEqual(await heard({}), ["es-419-commercial-1", "Charon"]);
  assert.deepEqual(await heard({ langTag: "fr-FR" }), ["fr-ca-advisor-3", "Charon"]);
  assert.deepEqual(await heard({ langTag: "de-DE" }), ["de-de-advisor-10", "Charon"], "No pick yet: the language's default");
  assert.deepEqual(await heard({ langTag: "ar-EG" }), ["Charon", "Charon"], "No native voice: the backup voice");
  assert.deepEqual(await heard({ langTag: "" }), ["es-419-commercial-1", "Charon"]);
  for (const voice of ["ash", "marin", "alloy", undefined, "", "nobody"]) {
    assert.deepEqual(await heard({ voice }), ["es-419-commercial-1", "Charon"], `${voice} is not a choice of voice`);
  }
});

test("Nahuatl and Maya share Spanish's tag but not its voice", async () => {
  for (const targetLang of ["nah", "yua"]) {
    const h = harness({ progress: { targetLang, tutorVoice: "Zephyr" } });
    const player = await h.api.getTTSPlayer(options);
    assert.equal(h.narrations[0].voice, "Zephyr");
    player.cleanup();
  }
});

test("each character speaks with their own voice whatever the language or tutor voice", async () => {
  const h = harness({ progress: { targetLang: "de", tutorVoiceByLang: { de: "de-de-advisor-3" } } });
  for (const [id, { voice, classicVoice, personality }] of Object.entries(CHARACTER_VOICES)) {
    const player = await h.api.getTTSPlayer({ ...options, langTag: "de-DE", voice: h.api.getCharacterVoice(id), personality: h.api.getCharacterPersonality(id) });
    const line = h.narrations.at(-1);
    assert.equal(line.voice, voice);
    assert.equal(line.classicVoice, classicVoice);
    assert.match(line.systemInstruction, /^Accent: de-DE\./);
    assert.ok(!line.systemInstruction.includes(personality), "Told who it plays, Gemini talks about it instead of reading");
    player.cleanup();
  }
  assert.equal(h.api.getCharacterVoice("stranger"), "", "Anyone else gets the tutor voice");
});

test("live OpenAI calls never receive a Gemini voice", () => {
  const { normalizeTTSVoice } = harness().api;
  assert.equal(normalizeTTSVoice("marin"), "marin");
  assert.equal(normalizeTTSVoice("es-419-advisor-4"), "ash");
  assert.equal(normalizeTTSVoice(), "ash");
});

test("a fallback model's recording is kept apart from the chosen voice", async () => {
  const h = harness({ progress: { tutorVoice: "Charon" }, connect: async () => ({ model: "gemini-3.8-live" }) });
  await narrate(h);
  assert.deepEqual([...h.stored.keys()], [localKey({ model: "gemini-3.8-live", voice: "Charon" })]);
  // Gemini 4 is back: its slot is still empty, so it gets to record the line.
  assert.equal(await h.api.isCached(options.text, options.langTag), false);
  // While it stays down, the stand-in's recording is found.
  h.setActiveModel("gemini-3.8-live");
  assert.equal(await h.api.isCached(options.text, options.langTag), true);
});

test("changing the tutor voice plays the new voice, not the old recording", async () => {
  const progress = { targetLang: "es", tutorVoiceByLang: { es: "es-419-advisor-4" } };
  const h = harness({ progress });
  await narrate(h);
  progress.tutorVoiceByLang.es = "es-419-commercial-1";
  const player = await h.api.getTTSPlayer(options);
  assert.equal(player.audioUrl, null);
  assert.equal(h.narrations.at(-1).voice, "es-419-commercial-1");
  player.cleanup();
});

for (const [why, play] of Object.entries({
  "silent": (line) => { line.say(2, 0); line.finish(); },
  "far longer than its text": (line) => { line.say(30); line.finish(); },
})) {
  test(`a take that is ${why} plays but is never saved`, async () => {
    const h = harness();
    const player = await h.api.getTTSPlayer(options);
    play(h.narrations[0]);
    await h.advance(32000);
    await player.finalize;
    assert.equal((await player.completion).status, "ended");
    assert.equal(h.stored.size, 0);
    assert.equal(h.edgeStored.size, 0);
    assert.equal(await h.api.isCached(options.text, options.langTag), false);
  });
}

for (const [reason, interrupt, status] of [
  ["stopped by the learner", (h) => h.api.stopAllTTSPlayback(), "cancelled"],
  ["cut short by the server", (h) => h.narrations[0].finish(false), "error"],
  ["dropped by the network", (h) => h.narrations[0].drop(new Error("socket closed")), "error"],
  ["broken in the media element", (h, player) => player.audio.dispatchEvent(new Event("error")), "error"],
  ["stalled", (h) => h.advance(60000), "error"],
]) {
  test(`a line ${reason} hangs up, goes quiet and saves nothing`, async () => {
    const h = harness();
    const player = await h.api.getTTSPlayer(options);
    h.narrations[0].say(3);
    await h.advance(500);
    await interrupt(h, player);
    await player.finalize;
    assert.equal((await player.completion).status, status);
    assert.equal(h.narrations[0].hungUp, true);
    assert.equal(h.sources.every((source) => source.stopped || source.at < 3), true);
    assert.equal(player.audio.srcObject.getTracks()[0].stopped, true);
    assert.equal(h.stored.size, 0);
    await h.advance(15000);
    assert.equal(h.timers.size, 0);
  });
}

test("a connection that fails rejects the player and leaves nothing running", async () => {
  const h = harness({ connect: async () => { throw new Error("token refused"); } });
  await assert.rejects(h.api.getTTSPlayer(options), /token refused/);
  assert.equal(h.narrations[0].hungUp, true);
  await h.advance(15000);
  assert.equal(h.timers.size, 0);
});

test("a connection that never answers times out, and one that answers late stays silent", async () => {
  let answer;
  const h = harness({ connect: () => new Promise((resolve) => { answer = resolve; }) });
  const failure = assert.rejects(h.api.getTTSPlayer(options), /startup timed out/);
  await h.advance(20000);
  await failure;
  answer();
  h.narrations[0].say(1);
  await flush();
  assert.equal(h.sources.length, 0);
});

test("stop during connecting cancels before a player is returned", async () => {
  const h = harness({ connect: () => new Promise(() => {}) });
  const failure = assert.rejects(h.api.getTTSPlayer(options), /cancelled/);
  await h.advance(10);
  h.api.stopAllTTSPlayback();
  await failure;
  assert.equal(h.narrations[0].hungUp, true);
});

test("stopping before the first sound settles ready and reports no playback", async () => {
  const h = harness();
  const player = await h.api.getTTSPlayer(options);
  player.cleanup();
  await assert.rejects(player.ready, /cancelled/);
  assert.equal(await player.playbackStarted, false);
});

test("pause holds the line for as long as the learner likes, and resume loses nothing", async () => {
  const h = harness();
  const player = await h.api.getTTSPlayer(options);
  const [line] = h.narrations;
  line.say(2);
  await h.advance(1050); // one second in
  player.audio.pause();
  await flush();
  line.say(2); // still arriving while paused
  line.finish();
  await flush();
  const scheduled = h.sources.length;
  assert.equal(h.sources[0].stopped, true);
  await h.advance(10 * 60 * 1000);
  assert.equal(h.sources.length, scheduled, "Nothing plays into a paused element");
  await player.audio.play();
  const resumed = h.sources.slice(scheduled);
  const seconds = resumed.reduce((sum, source) => sum + source.buffer.duration, 0);
  assert.ok(seconds >= 3 && seconds < 3.3, `Three seconds were left, ${seconds} play`);
  await h.advance(seconds * 1000 + TAIL_MS);
  assert.equal((await player.completion).status, "ended");
  await player.finalize;
  assert.equal(h.stored.size, 1, "The recording is whole");
});

test("story audio pauses, resumes and moves on through live lines", async () => {
  const h = harness();
  const states = [];
  let complete = false;
  const queue = createStoryAudio({
    getPlayer: (turn) => h.api.getTTSPlayer({ ...options, text: turn.target }),
    onState: (state) => states.push(state), onError: assert.fail,
  });
  const pending = queue.play([{ speaker: "Sheilfer", target: "Hola, bienvenida a la radio." }, { speaker: "Neko", target: "Gracias, quiero hablar." }], () => { complete = true; });
  await h.advance(10);
  assert.equal(states.at(-1), "loading");
  h.narrations[0].say(2);
  h.narrations[0].finish();
  await h.advance(500);
  assert.equal(states.at(-1), "playing");
  queue.pause();
  await h.advance(5000);
  assert.equal(h.narrations.length, 1);
  await queue.resume();
  assert.equal(states.at(-1), "playing");
  await h.advance(2000 + TAIL_MS);
  assert.equal(h.narrations.length, 2, "The second speaker waits for the first to finish");
  h.narrations[1].say(1);
  h.narrations[1].finish();
  await h.advance(1000 + TAIL_MS);
  await pending;
  assert.equal(complete, true);
  assert.equal(h.stored.size, 2);
});

test("skipping through a story stops every line it leaves", async () => {
  const h = harness();
  const queue = createStoryAudio({ getPlayer: (turn) => h.api.getTTSPlayer({ ...options, text: turn.target }), onState() {}, onError: assert.fail });
  for (const target of ["Uno.", "Dos.", "Tres."]) {
    void queue.play([{ speaker: "Sheilfer", target }]);
    await h.advance(10);
    h.narrations.at(-1).say(1);
    await h.advance(100);
  }
  queue.stop();
  await flush();
  assert.equal(h.narrations.length, 3);
  assert.equal(h.narrations.every((line) => line.hungUp), true);
});

test("speech held back by the browser waits for a tap instead of claiming to play", async () => {
  const h = harness({ audioBlocked: true });
  const player = await h.api.getTTSPlayer(options);
  let started = false;
  player.playbackStarted.then((value) => { started = value; });
  h.narrations[0].say(1);
  await h.advance(1000);
  assert.equal(started, false);
  h.contexts[0].allow();
  await flush();
  assert.equal(started, true);
  player.cleanup();
});

test("a tap wakes one shared audio context, which sleeps when nothing speaks", async () => {
  const h = harness();
  await h.api.primeTTSAudio();
  const player = await h.api.getTTSPlayer(options);
  assert.equal(h.contexts.length, 1);
  h.narrations[0].say(30);
  await h.advance(20000);
  assert.equal(h.contexts[0].state, "running", "Never mid-line");
  player.cleanup();
  await h.advance(15000);
  assert.equal(h.contexts[0].state, "suspended");
  assert.equal(h.timers.size, 0);
  await h.api.primeTTSAudio();
  assert.equal(h.contexts[0].state, "running");
});

test("disableCache neither reads nor writes recordings", async () => {
  const h = harness({ stored: new Map([[localKey(), { key: localKey(), blob: new Blob(["old"]), timestamp: 10000, audioPreparationVersion: 1 }]]) });
  await narrate(h, { ...options, text: "Otra frase.", disableCache: true }, 1);
  const player = await h.api.getTTSPlayer({ ...options, disableCache: true });
  assert.equal(player.audioUrl, null);
  assert.equal(h.stored.size, 1);
  assert.equal(h.requests.length, 0);
  player.cleanup();
});

test("blocked or failing storage never stops a line from playing or replaying", async () => {
  const stalled = harness({ storageStalls: true });
  const pending = stalled.api.getTTSPlayer(options);
  await stalled.advance(1500);
  (await pending).cleanup();
  assert.equal(stalled.narrations.length, 1);
  const failing = harness({ storageFails: true, fetchImpl: async () => { throw new Error("offline"); } });
  await narrate(failing);
  const replay = await failing.api.getTTSPlayer(options);
  assert.ok(replay.audioUrl);
  replay.cleanup();
});

test("prefetch downloads shared recordings for the tutor voice without generating any", async () => {
  const recorded = harness();
  await narrate(recorded, { ...options, text: "gato" }, 1);
  const h = harness({ edgeStored: recorded.edgeStored });
  const cancel = h.api.prefetchTTSAudio(["gato", "perro"], { langTag: "es-MX", intervalMs: 0 });
  await h.advance(100);
  assert.equal(await h.api.isCached("gato", "es-MX"), true);
  assert.equal(await h.api.isCached("perro", "es-MX"), false);
  const { played, player } = await h.api.playCachedTTS({ text: "gato", langTag: "es-MX" });
  assert.equal(played, true);
  assert.equal((await h.api.playCachedTTS({ text: "perro", langTag: "es-MX" })).played, false);
  assert.equal(h.narrations.length, 0);
  player.cleanup();
  cancel();
});

test("a cached clip keeps playing however many times it is stopped and replayed", async () => {
  const blob = new Blob(["cached audio word"], { type: "audio/wav" });
  const key = localKey({ text: "perro" });
  const h = harness({ stored: new Map([[key, { key, blob, timestamp: Date.now(), audioPreparationVersion: 1 }]]) });
  for (let play = 1; play <= 4; play++) {
    const player = await h.api.getTTSPlayer({ text: "perro", langTag: "es-MX" });
    assert.equal(h.urls.get(player.audioUrl), blob, `Play ${play} points at the saved clip`);
    assert.equal(player.audio.src, player.audioUrl);
    await player.audio.play();
    h.api.stopAllTTSPlayback();
  }
  assert.equal(h.urls.size, 1, "Replays reuse one URL instead of adding more");
});

test("no screen revokes a player's audioUrl, which every replay of the clip shares", () => {
  const root = new URL("../", import.meta.url);
  const offenders = [];
  for (const file of readdirSync(root, { recursive: true })) {
    if (!/\.jsx?$/.test(file) || file.endsWith(".test.js")) continue;
    const code = readFileSync(new URL(file, root), "utf8");
    const holders = [...code.matchAll(/([\w.]+)\s*=\s*[\w.]+\.audioUrl\b/g)].map((match) => match[1]);
    for (const [, revoked] of code.matchAll(/revokeObjectURL\(\s*([\w.?]+)/g)) {
      if (holders.includes(revoked) || /\.audioUrl$/.test(revoked)) offenders.push(`${file}: ${revoked}`);
    }
  }
  assert.deepEqual(offenders, []);
});

test("screens leave voices to the player, and live OpenAI calls use the OpenAI helper", () => {
  const root = new URL("../", import.meta.url);
  for (const file of readdirSync(root, { recursive: true })) {
    if (!/\.jsx?$/.test(file) || /\.test\.js$/.test(file)) continue;
    const code = readFileSync(new URL(file, root), "utf8");
    assert.doesNotMatch(code, /getPreferredTTSVoice|warmRealtimeTTS\(\);/, file);
  }
});

const META = "Based on the user's explicit instructions, I will generate the response word-for-word.";

test("a voice that talks about its instructions goes quiet and says the line again", async () => {
  const h = harness();
  const phases = [];
  const player = await h.api.getTTSPlayer({ ...options, onDiagnostic: ({ phase }) => phases.push(phase) });
  const [wrong] = h.narrations;
  wrong.transcribe("Based on");
  wrong.say(1);
  await flush();
  wrong.transcribe(META.slice(8));
  await flush();
  assert.equal(h.sources[0].stopped, true, "Cut off at once");
  assert.equal(wrong.hungUp, true);
  assert.equal(h.narrations.length, 2);
  const right = h.narrations[1];
  assert.ok(right.text.endsWith(options.text));
  wrong.say(1);
  assert.equal(h.sources.length, 1, "What is left of the wrong take is never heard");
  right.transcribe(options.text);
  right.say(3);
  right.finish();
  await h.advance(3000 + TAIL_MS);
  assert.equal((await player.completion).status, "ended");
  await player.finalize;
  assert.ok(phases.includes("narration-strayed"));
  const { blob } = h.stored.get(localKey());
  assert.ok(Math.abs(blob.size - 3 * 48000) < 100, "Only the right take is saved");
});

test("a line that keeps going wrong is played but never saved", async () => {
  const h = harness();
  const player = await h.api.getTTSPlayer(options);
  for (let i = 0; i < 3; i++) {
    const line = h.narrations.at(-1);
    line.transcribe(META);
    line.say(3);
    await flush();
  }
  assert.equal(h.narrations.length, 3, "Two more tries, not a loop");
  h.narrations[2].finish();
  await h.advance(3000 + TAIL_MS);
  assert.equal((await player.completion).status, "ended");
  await player.finalize;
  assert.equal(h.stored.size, 0);
  assert.equal(h.edgeStored.size, 0);
});

test("stopping while a wrong take is being replaced says nothing", async () => {
  const h = harness();
  const player = await h.api.getTTSPlayer(options);
  h.narrations[0].transcribe(META);
  player.cleanup();
  await flush();
  assert.equal((await player.completion).status, "cancelled");
  await player.finalize;
  assert.ok(h.narrations.slice(1).every((line) => line.hungUp || !line.text));
  assert.equal(h.stored.size, 0);
});

test("a line loaded ahead that goes wrong is replaced before anyone hears it", async () => {
  const h = harness();
  const player = await h.api.getTTSPlayer({ ...options, preload: true });
  h.narrations[0].say(1);
  h.narrations[0].transcribe(META);
  await flush();
  h.narrations[1].say(3);
  h.narrations[1].finish();
  await flush();
  assert.equal(h.sources.length, 0);
  await player.audio.play();
  assert.equal(h.sources[0].buffer.duration, 3);
  await h.advance(3000 + TAIL_MS);
  assert.equal((await player.completion).status, "ended");
});
