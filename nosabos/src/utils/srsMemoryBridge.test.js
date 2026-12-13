import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

import {
  allowedCefrLevelsForEloLevel,
  getEloAppropriateSrsWords,
  isCleanLexicalCandidate,
  matchExistingSrsCard,
  planMemorySlipSrsSync,
  prioritizePhonicsCardsBySrsWords,
} from "./srsMemoryBridgePure.js";

async function loadFlashcardScheduler() {
  const server = await createServer({
    configFile: false,
    appType: "custom",
    cacheDir: "/private/tmp/fsrs-scheduler-test-cache",
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, entries: [] },
  });
  try {
    return await server.ssrLoadModule("/src/utils/flashcardReview.js");
  } finally {
    await server.close();
  }
}

test("FSRS scheduler preserves learning-step graduation contract, fixes Easy interval, and protects learning-phase difficulty", async () => {
  const scheduler = await loadFlashcardScheduler();
  const now = new Date("2026-11-28T12:00:00Z");

  // NEW + good stays in learning (achievement contract)
  const goodFirst = scheduler.buildFlashcardReviewUpdate({}, "good", now, {
    skipFuzz: true,
  });
  assert.equal(goodFirst.completed, false);
  assert.equal(goodFirst.schedulerState, "learning");
  assert.equal(goodFirst.successfulReviews, 1);

  // NEW + easy graduates immediately to >= 4 days (no longer stuck at 1 day)
  const easyFirst = scheduler.buildFlashcardReviewUpdate({}, "easy", now, {
    skipFuzz: true,
  });
  assert.equal(easyFirst.completed, true);
  assert.equal(easyFirst.schedulerState, "review");
  assert.ok(easyFirst.intervalDays >= 4);

  // NEW + hard does NOT permanently penalize difficulty/ease
  const hardFirst = scheduler.buildFlashcardReviewUpdate({}, "hard", now, {
    skipFuzz: true,
  });
  assert.equal(hardFirst.fsrsDifficulty, goodFirst.fsrsDifficulty);
});

test("FSRS handles mature lapses without full wipeout, rewards overdue recall, and stays monotonic", async () => {
  const scheduler = await loadFlashcardScheduler();
  const baseDate = new Date("2026-10-01T12:00:00Z");
  const matureProgress = {
    cardId: "a1-test-1",
    completed: true,
    schedulerState: "review",
    intervalDays: 60,
    fsrsStability: 60,
    fsrsDifficulty: 5.0,
    lastReviewedAt: baseDate.toISOString(),
    nextReviewAt: new Date("2026-11-30T12:00:00Z").toISOString(),
    reviewCount: 8,
    successfulReviews: 8,
    consecutiveCorrect: 8,
    lapseCount: 0,
  };

  // Mature lapse preserves partial post-lapse stability (> 1 day on a 60d card)
  const onTimeNow = new Date("2026-11-30T12:00:00Z");
  const lapsed = scheduler.buildFlashcardReviewUpdate(
    matureProgress,
    "again",
    onTimeNow,
    { skipFuzz: true },
  );
  assert.equal(lapsed.schedulerState, "relearning");
  assert.equal(lapsed.lapseCount, 1);
  assert.ok(lapsed.postLapseIntervalDays >= 2);
  assert.ok(lapsed.postLapseIntervalDays < 60);

  // Overdue recall earns more stability than an early review
  const earlyNow = new Date("2026-10-15T12:00:00Z"); // 14d elapsed on 60d interval
  const overdueNow = new Date("2026-12-20T12:00:00Z"); // 80d elapsed
  const earlyGood = scheduler.buildFlashcardReviewUpdate(
    matureProgress,
    "good",
    earlyNow,
    { skipFuzz: true },
  );
  const overdueGood = scheduler.buildFlashcardReviewUpdate(
    matureProgress,
    "good",
    overdueNow,
    { skipFuzz: true },
  );
  assert.ok(overdueGood.fsrsStability > earlyGood.fsrsStability);

  // Monotonic rating previews: hard <= good < easy
  const options = scheduler.getSchedulerRatingOptions(matureProgress, onTimeNow);
  const byRating = Object.fromEntries(options.map((o) => [o.rating, o.patch]));
  assert.ok(byRating.hard.intervalDays <= byRating.good.intervalDays);
  assert.ok(byRating.good.intervalDays < byRating.easy.intervalDays);

  // Deterministic fuzzing bounded within +-7%
  const fuzzed = scheduler.applyIntervalFuzz(30, { seed: "card-seed-1" });
  assert.ok(fuzzed >= 27 && fuzzed <= 33);

  // Implicit signal updates stability without inflating reviewCount or achievements
  const slipped = scheduler.applyImplicitSrsSignal(matureProgress, {
    outcome: "slip",
    now: onTimeNow,
  });
  assert.ok(slipped.fsrsStability < matureProgress.fsrsStability);
  assert.equal(slipped.reviewCount, matureProgress.reviewCount);
  assert.equal(slipped.successfulReviews, matureProgress.successfulReviews);

  // Leech detection
  assert.equal(
    scheduler.isLeechFlashcardSnapshot({ lapseCount: 4, fsrsDifficulty: 7.0 }),
    true,
  );
  assert.equal(
    scheduler.isLeechFlashcardSnapshot({ lapseCount: 1, fsrsDifficulty: 5.0 }),
    false,
  );
});

test("planMemorySlipSrsSync matches existing cards first, rejects grammar noise, and enforces responsible caps", () => {
  const now = new Date("2026-11-28T15:00:00Z");
  const libraryCards = [
    {
      id: "pre-a1-food-1",
      concept: { en: "coffee", es: "café" },
      cefrLevel: "Pre-A1",
    },
  ];

  // Matches existing library card even with article + punctuation + accents
  const matched = planMemorySlipSrsSync({
    sourceMode: "tutor",
    concept: "coffee",
    expectedAnswer: "¡El cafe!",
    targetLang: "es",
    supportLang: "en",
    libraryCards,
    now,
  });
  assert.equal(matched.action, "nudge_existing");
  assert.equal(matched.cardId, "pre-a1-food-1");

  // Rejects meta-grammar descriptions
  assert.equal(isCleanLexicalCandidate("past tense conjugation error"), false);
  const noisy = planMemorySlipSrsSync({
    sourceMode: "lesson",
    concept: "past tense",
    expectedAnswer: "remember to use past tense conjugation",
    targetLang: "es",
    supportLang: "en",
    now,
  });
  assert.equal(noisy.action, "skip");

  // Never loops flashcards back onto themselves
  const selfLoop = planMemorySlipSrsSync({
    sourceMode: "flashcards",
    concept: "receipt",
    expectedAnswer: "la cuenta",
    targetLang: "es",
    supportLang: "en",
    now,
  });
  assert.equal(selfLoop.action, "skip");

  // FlashcardPractice's actual sourceMode is singular "flashcard".
  const practiceSelfLoop = planMemorySlipSrsSync({
    sourceMode: "flashcard",
    concept: "receipt",
    expectedAnswer: "la cuenta",
    targetLang: "es",
    supportLang: "en",
    now,
  });
  assert.equal(practiceSelfLoop.action, "skip");

  // Seeds a clean memory card with completed:false and reviewCount:0
  const seeded = planMemorySlipSrsSync({
    sourceMode: "tutor",
    concept: "the bill",
    expectedAnswer: "la cuenta",
    targetLang: "es",
    supportLang: "en",
    cefrLevel: "A1",
    progressMap: {},
    libraryCards,
    now,
  });
  assert.equal(seeded.action, "seed_memory_card");
  assert.equal(seeded.card.isMemoryCard, true);
  assert.equal(seeded.initialRecord.completed, false);
  assert.equal(seeded.initialRecord.reviewCount, 0);
  assert.equal(seeded.initialRecord.successfulReviews, 0);

  // Goal-scoped slips tag seeded memory cards with goalId while keeping strict bounds
  const goalSeeded = planMemorySlipSrsSync({
    sourceMode: "tutor",
    concept: "her childhood",
    expectedAnswer: "su niñez",
    targetLang: "es",
    supportLang: "en",
    cefrLevel: "A2",
    goalId: "goal-grandmother",
    progressMap: {},
    libraryCards,
    now,
  });
  assert.equal(goalSeeded.action, "seed_memory_card");
  assert.equal(goalSeeded.card.goalId, "goal-grandmother");
  assert.equal(goalSeeded.initialRecord.completed, false);

  // Enforces daily cap (max 2/day)
  const capped = planMemorySlipSrsSync({
    sourceMode: "conversation",
    concept: "to pay attention",
    expectedAnswer: "hacer caso",
    targetLang: "es",
    supportLang: "en",
    cefrLevel: "A2",
    progressMap: {
      "mem-es-1": { card: { isMemoryCard: true }, memorySeededDayKey: "2026-11-28", intervalDays: 1 },
      "mem-es-2": { card: { isMemoryCard: true }, memorySeededDayKey: "2026-11-28", intervalDays: 1 },
    },
    now,
  });
  assert.equal(capped.action, "skip");
  assert.equal(capped.reason, "daily_memory_cap_reached");
});

test("getEloAppropriateSrsWords filters strictly to Elo band and prioritizePhonicsCardsBySrsWords floats matching sounds", () => {
  const nowMs = Date.parse("2026-11-28T15:00:00Z");
  assert.deepEqual(allowedCefrLevelsForEloLevel("A2"), ["A1", "A2"]);
  assert.deepEqual(allowedCefrLevelsForEloLevel("Pre-A1"), ["Pre-A1"]);

  const libraryCards = [
    { id: "a1-1", concept: { es: "perro" }, cefrLevel: "A1" },
    { id: "a2-1", concept: { es: "lluvia" }, cefrLevel: "A2" },
    { id: "c1-1", concept: { es: "imprescindible" }, cefrLevel: "C1" },
  ];
  const progressMap = {
    "a1-1": {
      schedulerState: "review",
      nextReviewAt: new Date(nowMs - 86_400_000).toISOString(),
      intervalDays: 2,
      fsrsStability: 2,
      fsrsDifficulty: 7.2,
      lapseCount: 2,
    },
    "a2-1": {
      schedulerState: "review",
      nextReviewAt: new Date(nowMs + 20 * 86_400_000).toISOString(), // mastered, not weak
      intervalDays: 30,
      fsrsStability: 30,
      fsrsDifficulty: 3.5,
      easeFactor: 2.7,
      lapseCount: 0,
    },
    "c1-1": {
      schedulerState: "relearning",
      nextReviewAt: new Date(nowMs - 60_000).toISOString(),
      lapseCount: 3,
    },
  };

  const words = getEloAppropriateSrsWords({
    progressMap,
    libraryCards,
    targetLang: "es",
    eloLevel: "A2",
    limit: 3,
    nowMs,
  });
  assert.deepEqual(
    words.map((w) => w.text),
    ["perro"],
  );

  // Phonics prioritization floats overlapping authored cards without dropping any
  const phonicsDeck = [
    { id: "a", letter: "a" },
    { id: "rr", letter: "rr" },
    { id: "m", letter: "m" },
    { id: "p", letter: "p" },
  ];
  const ordered = prioritizePhonicsCardsBySrsWords(phonicsDeck, words);
  assert.equal(ordered.length, 4);
  assert.equal(ordered[0].id, "rr");
  assert.equal(ordered[1].id, "p");

  // matchExistingSrsCard finds custom memory cards too
  const customMatch = matchExistingSrsCard({
    targetText: "la cuenta",
    targetLang: "es",
    progressMap: {
      "mem-es-abc": {
        card: { id: "mem-es-abc", concept: { es: "la cuenta", en: "the bill" }, isMemoryCard: true },
      },
    },
  });
  assert.equal(customMatch?.cardId, "mem-es-abc");
});

test("a cold memory slip preserves a reviewed card, including when Firestore retries the transaction", async () => {
  let record;
  let user = { local_npub: "learner", progress: {} };
  let beforeRetry;
  let rejectCommit = false;
  const firestore = {
    doc: (_db, ...path) => path.join("/"),
    async runTransaction(_db, callback) {
      let pending;
      const tx = {
        get: async () => ({ exists: () => Boolean(record), data: () => record }),
        set: (_ref, data) => { pending = data; },
      };
      let result = await callback(tx);
      if (beforeRetry) {
        beforeRetry();
        beforeRetry = null;
        result = await callback(tx);
      }
      if (rejectCommit) throw new Error("Commit rejected");
      record = pending;
      return result;
    },
  };
  globalThis.__memoryBridgeFixture = {
    firestore,
    store: { getState: () => ({ user, patchUser: (patch) => Object.assign(user, patch) }) },
  };
  const overrides = {
    "firebase/firestore": "export const { doc, runTransaction } = globalThis.__memoryBridgeFixture.firestore;",
    "../firebaseResources/firebaseResources": "export const database = {};",
    "../hooks/useUserStore": "export default globalThis.__memoryBridgeFixture.store;",
    "../data/flashcards/index.js": "export const loadFlashcardsForLevels = async () => [];",
  };
  const server = await createServer({
    configFile: false,
    cacheDir: "node_modules/.vite-memory-bridge-test",
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, entries: [] },
    plugins: [{
      name: "memory-bridge-fixture",
      enforce: "pre",
      transform(source, id) {
        if (!id.endsWith("/srsMemoryBridge.js")) return;
        for (const dependency of Object.keys(overrides)) {
          source = source.replace(`from "${dependency}"`, `from "fixture:${dependency}"`);
        }
        return source;
      },
      resolveId(id) {
        if (id.startsWith("fixture:")) return "\0memory-bridge:" + id.slice("fixture:".length);
      },
      load(id) {
        if (id.startsWith("\0memory-bridge:")) return overrides[id.slice("\0memory-bridge:".length)];
      },
    }],
  });
  try {
    const { syncCompanionSlipToSrs } = await server.ssrLoadModule("/src/utils/srsMemoryBridge.js");
    const slip = () => syncCompanionSlipToSrs({
      npub: "learner", targetLang: "es", cefrLevel: "A1", concept: "my blue anchor",
      expectedAnswer: "mi ancla azul", sourceMode: "tutor",
    });
    assert.equal((await slip()).action, "seed_memory_card");
    const matureCard = {
      ...record, completed: true, completedAt: "2026-11-01", schedulerState: "review",
      intervalDays: 45, fsrsStability: 45, reviewCount: 8, successfulReviews: 6,
    };
    user = { local_npub: "learner", progress: {} };
    record = undefined;
    beforeRetry = () => { record = matureCard; };
    assert.equal((await slip()).action, "nudge_existing");
    assert.equal(record.reviewCount, 8);
    assert.equal(record.successfulReviews, 6);
    assert.equal(record.completedAt, matureCard.completedAt);
    assert.equal(record.completed, true);
    assert.equal(record.schedulerState, "review");
    assert.ok(record.fsrsStability < matureCard.fsrsStability);
    assert.equal(user.progress.languageFlashcards.es[record.cardId].reviewCount, 8);

    const committed = structuredClone(user.progress);
    rejectCommit = true;
    await assert.rejects(slip(), /Commit rejected/);
    assert.deepEqual(user.progress, committed);
  } finally {
    await server.close();
    delete globalThis.__memoryBridgeFixture;
  }
});
