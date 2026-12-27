import assert from "node:assert/strict";
import test, { mock } from "node:test";
import { createPcmPlayer } from "./ttsPcmPlayer.js";

const RATE = 1000; // one sample per millisecond

function setup(t) {
  mock.timers.enable({ apis: ["setTimeout"] });
  t.after(() => mock.timers.reset());
  const sources = [];
  let live = 0;
  const context = {
    currentTime: 0,
    createBuffer: (_channels, length) => {
      const data = new Float32Array(length);
      return { duration: length / RATE, getChannelData: () => data };
    },
    createBufferSource() {
      const source = {
        connect() {}, disconnect() {},
        start(at) { live++; source.at = at; source.until = at + source.buffer.duration; },
        stop() { live--; source.stopped = true; },
      };
      sources.push(source);
      return source;
    },
  };
  const player = createPcmPlayer({ context, destination: {}, sampleRate: RATE });
  let drained = false;
  player.drained.then(() => { drained = true; });
  return {
    player, sources, context,
    get live() { return live; },
    async drained() { await null; return drained; },
    // Wall-clock time; `clock: false` while the browser holds audio back.
    pass(ms, { clock = true } = {}) {
      for (let i = 0; i < ms; i += 10) {
        if (clock) context.currentTime += 0.01;
        for (const source of sources) {
          if (!source.stopped && !source.over && source.until <= context.currentTime) {
            source.over = true;
            live--;
            source.onended?.();
          }
        }
        mock.timers.tick(10);
      }
    },
  };
}
const ramp = (from, length) => Float32Array.from({ length }, (_, i) => from + i);
const heard = (source) => source.buffer.getChannelData(0);

test("pieces play back to back in order, and a late piece starts straight away", (t) => {
  const h = setup(t);
  h.player.push(ramp(0, 200));
  h.player.push(ramp(200, 300));
  assert.equal(h.sources[1].at, h.sources[0].until);
  h.pass(2000);
  h.player.push(ramp(500, 100));
  assert.ok(Math.abs(h.sources[2].at - (h.context.currentTime + 0.05)) < 1e-9);
  assert.deepEqual([...h.player.recording()], [...ramp(0, 600)]);
});

test("drained waits for the last sound, not the last piece received", async (t) => {
  const h = setup(t);
  h.player.push(ramp(0, 1000));
  h.pass(5000);
  assert.equal(await h.drained(), false, "More may be on its way");
  h.player.push(ramp(1000, 1000));
  h.player.end();
  h.pass(1000);
  assert.equal(await h.drained(), false);
  h.pass(400);
  assert.equal(await h.drained(), true);
});

test("a stopped audio clock never counts as finished speech", async (t) => {
  const h = setup(t);
  h.player.push(ramp(0, 500));
  h.player.end();
  h.pass(5000, { clock: false });
  assert.equal(await h.drained(), false);
  h.pass(1000);
  assert.equal(await h.drained(), true);
});

test("resume starts just before the pause and includes what arrived meanwhile", async (t) => {
  const h = setup(t);
  h.player.push(ramp(0, 400));
  h.player.push(ramp(400, 400));
  h.pass(550); // 500 samples heard, after the 50 ms lead
  h.player.pause();
  assert.equal(h.live, 0);
  h.player.push(ramp(800, 100));
  h.player.end();
  h.pass(60000);
  assert.equal(await h.drained(), false);
  const before = h.sources.length;
  h.player.resume();
  h.player.resume(); // Elements can report play twice.
  const resumed = h.sources.slice(before).flatMap((source) => [...heard(source)]);
  assert.ok(Math.abs(resumed[0] - 350) <= 1, `resumed at ${resumed[0]}`);
  assert.equal(resumed.at(-1), 899);
  assert.equal(resumed.length, 900 - resumed[0]);
  h.pass(1000);
  assert.equal(await h.drained(), true);
  assert.equal(h.player.recording().length, 900, "The recording has no repeats");
});

test("pausing twice in a row keeps the place", (t) => {
  const h = setup(t);
  h.player.push(ramp(0, 2000));
  h.pass(1050);
  h.player.pause();
  h.player.resume();
  h.player.pause(); // Before the resumed speech is heard.
  h.player.resume();
  const at = heard(h.sources.at(-1))[0];
  assert.ok(at >= 690 && at <= 860, `resumed at ${at}`);
});

test("stop silences everything for good", async (t) => {
  const h = setup(t);
  h.player.push(ramp(0, 1000));
  h.player.end();
  h.pass(100);
  h.player.stop();
  h.player.push(ramp(1000, 1000));
  h.player.resume();
  h.pass(5000);
  assert.equal(h.live, 0);
  assert.equal(h.sources.length, 1);
  assert.equal(await h.drained(), false);
});
