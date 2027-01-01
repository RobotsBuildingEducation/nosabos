import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  appType: "custom",
  cacheDir: "/private/tmp/flashcard-timing-test-cache",
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, entries: [] },
});
const { buildFlashcardReviewUpdate, FSRS_DEFAULTS, getSchedulerRatingOptions } =
  await server.ssrLoadModule("/src/utils/flashcardReview.js");
await server.close();

const START = new Date("2026-12-31T12:00:00.000Z");
const RATINGS = ["again", "hard", "good", "easy"];
const LONGEST_WAIT = FSRS_DEFAULTS.maximumIntervalDays * 24 * 60;
const minutesAfter = (now, patch) => (new Date(patch.nextReviewAt) - now) / 60000;

test("a new card comes back later the better it went", () => {
  const options = getSchedulerRatingOptions({}, START);
  assert.deepEqual(options.map((option) => option.rating), RATINGS);
  assert.deepEqual(options.slice(0, 3).map((option) => option.delayLabel), ["1m", "6m", "10m"]);
  assert.match(options[3].delayLabel, /^\d+d$/);
});

test("a better rating never comes back sooner, whatever happened before", () => {
  // Every history of up to five reviews, each one answered when it was due.
  let histories = [{ path: "new", progress: {}, now: START }];
  for (let round = 0; round <= 5; round++) {
    const next = [];
    for (const { path, progress, now } of histories) {
      const options = getSchedulerRatingOptions(progress, now);
      const waits = options.map((option) => minutesAfter(now, option.patch));
      for (let i = 1; i < waits.length; i++) {
        assert.ok(waits[i] >= waits[i - 1], `${path}: ${options.map((o) => o.delayLabel)}`);
      }
      // Know it is always later than Still learning, until both hit the longest wait.
      assert.ok(waits[2] > waits[1] || waits[1] >= LONGEST_WAIT, `${path}: ${options.map((o) => o.delayLabel)}`);
      for (const { rating, patch } of options) {
        next.push({
          path: `${path} > ${rating}`,
          progress: { ...progress, ...patch },
          now: new Date(patch.nextReviewAt),
        });
      }
    }
    histories = next;
  }
});

test("two Good answers in a row finish a new card", () => {
  const first = buildFlashcardReviewUpdate({}, "good", START);
  assert.equal(first.completed, false);
  const second = buildFlashcardReviewUpdate(first, "good", new Date(first.nextReviewAt));
  assert.equal(second.completed, true);
  assert.equal(second.schedulerState, "review");
});
