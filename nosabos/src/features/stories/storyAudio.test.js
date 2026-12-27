import test from "node:test";
import assert from "node:assert/strict";
import { createStoryAudio } from "./storyAudio.js";
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const fakePlayer = () => ({ audio: { play: async () => {}, pause() {}, onended: null, onerror: null }, ready: Promise.resolve(), cleanup() { this.cleaned = true; } });

test("each learner line requires speech before later turns or the question can appear", async () => {
  const players = Array.from({ length: 2 }, fakePlayer);
  let requested = 0; let complete = false; const states = [];
  const queue = createStoryAudio({ getPlayer: async (turn) => { assert.equal(turn.speaker, "Host", "Learner turns must never request TTS"); return players[requested++]; }, onState: (state) => states.push(state), onError: assert.fail });
  const pending = queue.play([{ speaker: "Host" }, { speaker: "You" }, { speaker: "Host" }, { speaker: "You" }], () => { complete = true; }, { requiresSpeech: (turn) => turn.speaker === "You" });
  await tick(); players[0].audio.onended(); await tick();
  assert.equal(states.at(-1), "awaiting_speech");
  assert.equal(requested, 1); assert.equal(complete, false);
  queue.completeSpeech(); await tick();
  assert.equal(requested, 2);
  players[1].audio.onended(); await tick();
  assert.equal(states.at(-1), "awaiting_speech"); assert.equal(complete, false);
  queue.completeSpeech(); await pending;
  assert.equal(complete, true);
});

test("leaving a speech turn cancels its gate and late speech cannot unlock the next segment", async () => {
  const players = [fakePlayer(), fakePlayer()]; let requested = 0; let complete = 0;
  const queue = createStoryAudio({ getPlayer: async () => players[requested++], onState() {}, onError: assert.fail });
  const pending = queue.play([{ speaker: "You" }], () => complete++, { requiresSpeech: () => true });
  assert.equal(requested, 0, "A first learner turn opens speech immediately without requesting audio");
  queue.stop(); queue.completeSpeech(); await pending;
  assert.equal(complete, 0);
  const replay = queue.play([{ speaker: "Host" }], () => complete++);
  await tick(); players[0].audio.onended(); await replay;
  assert.equal(complete, 1, "A completed segment can be replayed without recording again");
});

test("queue completes only after every turn ends, and supports pause/resume", async () => {
  const players = [fakePlayer(), fakePlayer()]; let index = 0; let completed = false;
  const states = [];
  const controller = createStoryAudio({ getPlayer: async () => players[index++], onState: (state) => states.push(state), onError: assert.fail });
  const playing = controller.play([{ speaker: "A" }, { speaker: "B" }], () => { completed = true; });
  await tick(); controller.pause(); assert.equal(states.at(-1), "paused");
  await controller.resume(); assert.equal(states.at(-1), "playing");
  players[0].audio.onended(); await tick(); assert.equal(completed, false);
  players[1].audio.onended(); await playing; assert.equal(completed, true);
  assert.equal(players.every((player) => player.cleaned), true);
});

test("pausing a pending browser play request is not reported as an audio failure", async () => {
  const player = fakePlayer();
  let rejectStartingPlay;
  let starting = true;
  player.audio.play = () => starting
    ? new Promise((resolve, reject) => { rejectStartingPlay = reject; })
    : Promise.resolve();
  player.audio.pause = () => {
    if (!rejectStartingPlay) return;
    const error = new Error("The play() request was interrupted by pause().");
    error.name = "AbortError";
    rejectStartingPlay(error);
    rejectStartingPlay = null;
  };

  const states = [];
  const errors = [];
  const controller = createStoryAudio({
    getPlayer: async () => player,
    onState: (state) => states.push(state),
    onError: (error) => errors.push(error),
  });
  const playing = controller.play([{ speaker: "Host" }]);

  await tick();
  controller.pause();
  await tick();
  assert.equal(states.at(-1), "paused");
  assert.equal(errors.length, 0);

  starting = false;
  await controller.resume();
  assert.equal(states.at(-1), "playing");
  player.audio.onended();
  await playing;
  assert.equal(errors.length, 0);
});
test("stopping pending generation disposes late audio without playing or unlocking a question", async () => {
  let resolvePlayer; let played = false; let completed = false;
  const player = fakePlayer(); player.audio.play = async () => { played = true; };
  const controller = createStoryAudio({ getPlayer: () => new Promise((resolve) => { resolvePlayer = resolve; }), onState() {}, onError: assert.fail });
  const pending = controller.play([{ speaker: "A" }], () => { completed = true; });
  controller.stop(); resolvePlayer(player); await pending;
  assert.equal(played, false); assert.equal(completed, false); assert.equal(player.cleaned, true);
});
test("audio failure reports error and never completes listening", async () => {
  const player = fakePlayer(); let error; let completed = false;
  const controller = createStoryAudio({ getPlayer: async () => player, onState() {}, onError: (value) => { error = value; } });
  const pending = controller.play([{ speaker: "A" }], () => { completed = true; });
  await tick(); player.audio.onerror(); await pending;
  assert.ok(error); assert.equal(completed, false); assert.equal(player.cleaned, true);
});
test("replaying cancels the old queue and only the new queue can advance", async () => {
  const players = [fakePlayer(), fakePlayer()]; let index = 0; const completed = [];
  const controller = createStoryAudio({ getPlayer: async () => players[index++], onState() {}, onError: assert.fail });
  const first = controller.play([{ speaker: "A" }], () => completed.push("old")); await tick();
  const second = controller.play([{ speaker: "B" }], () => completed.push("new")); await tick();
  players[1].audio.onended(); await Promise.all([first, second]);
  assert.deepEqual(completed, ["new"]); assert.equal(players[0].cleaned, true);
});

test("realtime playout completion advances even when play() stays pending and no ended event fires", async () => {
  let endHost; let endCaller; let requests = 0; let complete = false;
  const host = fakePlayer(); const caller = fakePlayer();
  host.audio.play = () => new Promise(() => {});
  caller.audio.play = () => new Promise(() => {});
  host.completion = new Promise((resolve) => { endHost = resolve; });
  caller.completion = new Promise((resolve) => { endCaller = resolve; });
  const queue = createStoryAudio({ getPlayer: async () => [host, caller][requests++], onState() {}, onError: assert.fail });
  const pending = queue.play([{ speaker: "Host" }, { speaker: "Caller" }], () => { complete = true; });
  await tick(); endHost({ status: "ended" }); await tick();
  assert.equal(requests, 2); assert.equal(complete, false);
  endCaller({ status: "ended" }); await pending;
  assert.equal(complete, true);
  assert.equal(host.cleaned, undefined, "Natural completion must not cancel cache finalization");
});

test("early realtime failure cannot be mistaken for a finished turn", async () => {
  const player = fakePlayer(); let error; let complete = false;
  player.ready = new Promise(() => {});
  player.completion = Promise.resolve({ status: "error", error: new Error("RTC failed") });
  const queue = createStoryAudio({ getPlayer: async () => player, onState() {}, onError: (value) => { error = value; } });
  await queue.play([{ speaker: "Host" }], () => { complete = true; });
  assert.match(error.message, /RTC failed/); assert.equal(complete, false);
});

for (const stage of ["setup", "readiness", "starting playback", "playback"]) {
  test(`a stalled ${stage} returns to idle without unlocking the checkpoint`, async () => {
    const player = fakePlayer(); let error; let complete = false; const states = [];
    if (stage === "readiness") player.ready = new Promise(() => {});
    if (stage === "starting playback") player.audio.play = () => new Promise(() => {});
    const queue = createStoryAudio({
      getPlayer: () => stage === "setup" ? new Promise(() => {}) : Promise.resolve(player),
      setupTimeoutMs: 10, playbackTimeoutMs: 10,
      onState: (value) => states.push(value), onError: (value) => { error = value; },
    });
    await queue.play([{ speaker: "Host" }], () => { complete = true; });
    assert.equal(error.message, `Radio audio timed out during ${stage}`);
    assert.equal(states.at(-1), "idle"); assert.equal(complete, false);
    if (stage !== "setup") assert.equal(player.cleaned, true);
  });
}

test("pause suspends the watchdog and resume restores completion", async () => {
  const player = fakePlayer(); let complete = false;
  const queue = createStoryAudio({ getPlayer: async () => player, playbackTimeoutMs: 15, onState() {}, onError: assert.fail });
  const pending = queue.play([{ speaker: "Host" }], () => { complete = true; });
  await tick(); queue.pause(); await new Promise((resolve) => setTimeout(resolve, 35));
  assert.equal(complete, false); await queue.resume();
  player.audio.onended(); await pending; assert.equal(complete, true);
});

test("live playing events update the speaker while play() remains pending", async () => {
  const player = fakePlayer();
  const events = new EventTarget();
  player.audio.addEventListener = events.addEventListener.bind(events);
  player.audio.removeEventListener = events.removeEventListener.bind(events);
  player.audio.play = () => new Promise(() => {});
  let complete;
  player.completion = new Promise((resolve) => { complete = resolve; });
  const states = []; const elements = [];
  const queue = createStoryAudio({ getPlayer: async () => player, onState: (state, speaker) => states.push([state, speaker]), onPlayer: (audio) => elements.push(audio), onError: assert.fail, setupTimeoutMs: 15 });
  const pending = queue.play([{ speaker: "Yoruichi" }]);
  await tick();
  assert.equal(states.at(-1)[0], "loading");
  events.dispatchEvent(new Event("playing"));
  assert.deepEqual(states.at(-1), ["playing", "Yoruichi"]);
  await new Promise((resolve) => setTimeout(resolve, 25));
  assert.equal(states.at(-1)[0], "playing", "Audible speech must leave the setup timeout behind");
  assert.equal(elements.at(-1), player.audio);
  complete({ status: "ended" }); await pending;
  assert.equal(elements.at(-1), null);
  const count = states.length;
  events.dispatchEvent(new Event("playing"));
  assert.equal(states.length, count, "Finished players cannot change the next turn's UI");
});

test("autoplay already in progress is reflected when the player is received", async () => {
  const player = fakePlayer();
  player.audio.paused = false;
  player.audio.readyState = 4;
  player.audio.play = () => new Promise(() => {});
  let complete;
  player.completion = new Promise((resolve) => { complete = resolve; });
  const states = [];
  const queue = createStoryAudio({ getPlayer: async () => player, onState: (state) => states.push(state), onError: assert.fail });
  const pending = queue.play([{ speaker: "Host" }]);
  await tick();
  assert.equal(states.at(-1), "playing");
  queue.pause(); assert.equal(states.at(-1), "paused");
  complete({ status: "ended" }); await pending;
});

test("a transport start cannot hide a later browser playback rejection", async () => {
  const player = fakePlayer();
  let rejectPlay; let error; let completed = false;
  player.audio.play = () => new Promise((_, reject) => { rejectPlay = reject; });
  player.playbackStarted = Promise.resolve(true);
  const queue = createStoryAudio({ getPlayer: async () => player, onState() {}, onError: (value) => { error = value; } });
  const pending = queue.play([{ speaker: "Host" }], () => { completed = true; });
  await tick();
  rejectPlay(new Error("Autoplay blocked")); await pending;
  assert.match(error.message, /Autoplay blocked/);
  assert.equal(completed, false);
});

test("resuming realtime audio restores playing even if play() stays pending", async () => {
  const player = fakePlayer();
  player.audio.play = () => new Promise(() => {});
  player.playbackStarted = Promise.resolve(true);
  const states = [];
  const queue = createStoryAudio({ getPlayer: async () => player, onState: (state) => states.push(state), onError: assert.fail });
  const pending = queue.play([{ speaker: "Host" }]);
  await tick();
  queue.pause(); assert.equal(states.at(-1), "paused");
  await queue.resume(); assert.equal(states.at(-1), "playing");
  player.audio.onended(); await pending;
});

// The next line, loaded while the current one plays.
const spokenPlayer = () => {
  const player = { cleaned: false, plays: 0 };
  player.completion = new Promise((resolve) => { player.end = (status = "ended") => resolve({ status, error: status === "error" ? new Error("dropped") : null }); });
  player.ready = new Promise((resolve, reject) => { player.load = resolve; player.fail = reject; });
  player.audio = { play: async () => { player.plays++; }, pause() {} };
  player.cleanup = () => { player.cleaned = true; player.end("cancelled"); };
  return player;
};
function aheadQueue() {
  const requested = []; const loaded = []; const players = {}; const errors = [];
  const make = (list) => async (turn) => { list.push(turn.target); const player = spokenPlayer(); (players[turn.target] ||= []).push(player); return player; };
  const queue = createStoryAudio({ getPlayer: make(requested), preloadPlayer: make(loaded), onState() {}, onError: (error) => errors.push(error) });
  return { queue, requested, loaded, players, errors };
}
const lines = (...targets) => targets.map((target) => ({ speaker: target.startsWith("you") ? "You" : "Host", target }));

test("the next line loads once the current one plays, one ahead, and isn't requested again", async () => {
  const h = aheadQueue(); let complete = false;
  const pending = h.queue.play(lines("a", "b", "c"), () => { complete = true; });
  await tick();
  assert.deepEqual(h.loaded, [], "The first line has the network to itself");
  h.players.a[0].load(); await tick();
  assert.deepEqual(h.loaded, ["b"]);
  h.players.b[0].load(); await tick();
  assert.equal(h.players.b[0].plays, 0);
  h.players.a[0].end(); await tick();
  assert.equal(h.players.b[0].plays, 1);
  assert.deepEqual(h.loaded, ["b", "c"]);
  h.players.b[0].end(); await tick();
  assert.equal(h.players.c[0].plays, 0, "It waits for a line that is still loading");
  h.players.c[0].load(); await tick();
  assert.equal(h.players.c[0].plays, 1);
  h.players.c[0].end(); await pending;
  assert.equal(complete, true);
  assert.deepEqual(h.requested, ["a"]);
});

test("the line after a learner's turn loads while they speak", async () => {
  const h = aheadQueue();
  const pending = h.queue.play(lines("you 1", "a", "you 2", "b"), () => {}, { requiresSpeech: (turn) => turn.speaker === "You" });
  await tick();
  assert.deepEqual(h.loaded, ["a"]);
  h.players.a[0].load();
  h.queue.completeSpeech(); await tick();
  assert.equal(h.players.a[0].plays, 1);
  assert.deepEqual(h.loaded, ["a", "b"]);
  h.players.b[0].load();
  h.players.a[0].end(); await tick();
  assert.equal(h.players.b[0].plays, 0);
  h.queue.completeSpeech(); await tick();
  h.players.b[0].end(); await pending;
  assert.deepEqual([h.requested, h.loaded, h.errors], [[], ["a", "b"], []]);
});

test("a line that failed to load ahead is requested normally", async () => {
  for (const breakIt of [(player) => player.fail(new Error("busy")), (player) => { player.load(); player.end("error"); }]) {
    const h = aheadQueue();
    const pending = h.queue.play(lines("a", "b"));
    await tick(); h.players.a[0].load(); await tick();
    breakIt(h.players.b[0]); await tick();
    h.players.a[0].end(); await tick();
    assert.deepEqual(h.requested, ["a", "b"]);
    h.players.b[1].load(); await tick();
    h.players.b[1].end(); await pending;
    assert.deepEqual(h.errors, []);
  }
});

test("stopping drops the line loading ahead and requests nothing more", async () => {
  const h = aheadQueue();
  void h.queue.play(lines("a", "b"));
  await tick(); h.players.a[0].load(); await tick();
  h.queue.stop(); await tick();
  assert.equal(h.players.b[0].cleaned, true);
  // Also when the queue was already waiting for it.
  void h.queue.play(lines("a", "b"));
  await tick(); h.players.a[1].load(); await tick();
  h.players.a[1].end(); await tick();
  h.queue.stop();
  h.players.b[1].fail(new Error("late")); await tick();
  assert.deepEqual(h.requested, ["a", "a"]);
  assert.deepEqual(h.errors, []);
});
