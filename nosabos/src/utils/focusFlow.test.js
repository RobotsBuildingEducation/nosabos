import test from "node:test";
import assert from "node:assert/strict";

import {
  buildFocusStepStates,
  extractProgressCefrLevels,
  formatFocusStepCounter,
  formatNextCourseCta,
  getFocusNextHint,
  pickNextFlashcardForFocus,
  resolveActiveFocusCourse,
  scoreSrsUrgency,
} from "./focusFlow.js";

test("pickNextFlashcardForFocus prioritizes active Goal/Repair deck cards first", () => {
  const repairDeck = [
    { id: "r1", concept: { es: "hola" } },
    { id: "r2", concept: { es: "gracias" } },
  ];
  const dueCards = [{ id: "d1" }];

  const result = pickNextFlashcardForFocus({
    activePracticeFocus: { surface: "flashcards" },
    repairDeck,
    isRepairCardAnswered: (c) => c.id === "r1",
    dueCards,
  });

  assert.equal(result?.card.id, "r2");
  assert.equal(result?.practiceMode, "learn");
  assert.equal(result?.practiceStatus, "active");
});

test("pickNextFlashcardForFocus returns null when focused Goal/Repair deck is finished", () => {
  const repairDeck = [{ id: "r1" }];
  const result = pickNextFlashcardForFocus({
    activePracticeFocus: { surface: "flashcards" },
    repairDeck,
    isRepairCardAnswered: () => true,
    dueCards: [{ id: "d1" }],
  });

  assert.equal(result, null);
});

test("pickNextFlashcardForFocus ranks due cards by SRS forgetting urgency (relearning & overdue ratio)", () => {
  const nowMs = Date.parse("2026-11-28T12:00:00Z");
  const dayMs = 24 * 60 * 60 * 1000;

  const cards = [
    { id: "strong-overdue" }, // 30-day interval, 1 day overdue
    { id: "fragile-overdue" }, // 1-day interval, 2 days overdue + lapses
    { id: "relearning-due" }, // lapsed card in relearning
  ];
  const reviewSnapshotMap = new Map([
    [
      "strong-overdue",
      {
        schedulerState: "review",
        reviewState: "due",
        isDue: true,
        intervalDays: 30,
        nextReviewDate: new Date(nowMs - 1 * dayMs),
        easeFactor: 2.6,
        lapseCount: 0,
        masteryStage: 5,
        consecutiveCorrect: 6,
      },
    ],
    [
      "fragile-overdue",
      {
        schedulerState: "review",
        reviewState: "due",
        isDue: true,
        intervalDays: 1,
        nextReviewDate: new Date(nowMs - 2 * dayMs),
        easeFactor: 1.9,
        lapseCount: 2,
        masteryStage: 2,
        consecutiveCorrect: 0,
      },
    ],
    [
      "relearning-due",
      {
        schedulerState: "relearning",
        reviewState: "due",
        isDue: true,
        intervalDays: 0,
        nextReviewDate: new Date(nowMs - 60_000),
        easeFactor: 1.8,
        lapseCount: 1,
        masteryStage: 1,
        consecutiveCorrect: 0,
      },
    ],
  ]);

  // Relearning due comes first
  const pick1 = pickNextFlashcardForFocus({
    dueCards: cards,
    reviewSnapshotMap,
    nowMs,
  });
  assert.equal(pick1?.card.id, "relearning-due");

  // Next, fragile short-interval overdue card beats strong 30-day card
  const pick2 = pickNextFlashcardForFocus({
    dueCards: cards,
    reviewSnapshotMap,
    sessionReviewedIds: new Set(["relearning-due"]),
    nowMs,
  });
  assert.equal(pick2?.card.id, "fragile-overdue");
  assert.ok(
    scoreSrsUrgency(reviewSnapshotMap.get("fragile-overdue"), nowMs) >
      scoreSrsUrgency(reviewSnapshotMap.get("strong-overdue"), nowMs),
  );
});

test("pickNextFlashcardForFocus prioritizes active learning steps and weak cards before new cards, with smart interleaving", () => {
  const nowMs = Date.parse("2026-11-28T12:00:00Z");
  const reviewSnapshotMap = new Map([
    [
      "l1",
      {
        schedulerState: "learning",
        reviewState: "learning",
        nextReviewDate: new Date(nowMs + 5 * 60_000),
        easeFactor: 2.3,
        lapseCount: 0,
        masteryStage: 1,
        consecutiveCorrect: 0,
      },
    ],
    [
      "w1",
      {
        schedulerState: "review",
        reviewState: "scheduled",
        nextReviewDate: new Date(nowMs + 24 * 60 * 60_000),
        easeFactor: 1.7,
        lapseCount: 3,
        masteryStage: 2,
        consecutiveCorrect: 0,
      },
    ],
    [
      "w2",
      {
        schedulerState: "review",
        reviewState: "scheduled",
        nextReviewDate: new Date(nowMs + 48 * 60 * 60_000),
        easeFactor: 2.1,
        lapseCount: 1,
        masteryStage: 2,
        consecutiveCorrect: 1,
      },
    ],
  ]);

  // 1. Fresh learning card beats weak & new
  const learningPick = pickNextFlashcardForFocus({
    learningCards: [{ id: "l1" }],
    weakCards: [{ id: "w1" }, { id: "w2" }],
    newCards: [{ id: "n1" }],
    reviewSnapshotMap,
    nowMs,
  });
  assert.equal(learningPick?.card.id, "l1");
  assert.equal(learningPick?.practiceStatus, "learning");

  // 2. Weak card beats new card (most urgent weak card first)
  const weakPick = pickNextFlashcardForFocus({
    learningCards: [{ id: "l1" }],
    weakCards: [{ id: "w2" }, { id: "w1" }],
    newCards: [{ id: "n1" }],
    reviewSnapshotMap,
    sessionReviewedIds: new Set(["l1"]),
    sessionWeakReviewedCount: 0,
    nowMs,
  });
  assert.equal(weakPick?.card.id, "w1");
  assert.equal(weakPick?.practiceStatus, "weak");

  // 3. After 2 weak cards in this session, interleave an unlocked new card
  const interleavedNew = pickNextFlashcardForFocus({
    weakCards: [{ id: "w1" }, { id: "w2" }],
    newCards: [{ id: "n1" }, { id: "n2" }],
    getCardStatus: (c) => (c.id === "n1" ? "locked" : "active"),
    reviewSnapshotMap,
    sessionWeakReviewedCount: 2,
    nowMs,
  });
  assert.equal(interleavedNew?.card.id, "n2");
  assert.equal(interleavedNew?.practiceMode, "learn");
  assert.equal(interleavedNew?.practiceStatus, "active");
});

test("pickNextFlashcardForFocus resurfaces in-flight learning cards after spacing and falls back to soonest scheduled", () => {
  const nowMs = Date.parse("2026-11-28T12:00:00Z");
  const reviewSnapshotMap = new Map([
    [
      "l1",
      {
        schedulerState: "learning",
        reviewState: "learning",
        nextReviewDate: new Date(nowMs + 5 * 60_000),
      },
    ],
    [
      "s-later",
      {
        schedulerState: "review",
        reviewState: "scheduled",
        nextReviewDate: new Date(nowMs + 10 * 24 * 60 * 60_000),
        easeFactor: 2.6,
        masteryStage: 5,
      },
    ],
    [
      "s-soon",
      {
        schedulerState: "review",
        reviewState: "scheduled",
        nextReviewDate: new Date(nowMs + 3 * 60 * 60_000),
        easeFactor: 2.5,
        masteryStage: 4,
        consecutiveCorrect: 3,
      },
    ],
  ]);

  // Learning card returns for spaced retrieval once 2 other cards have been reviewed
  const spacedReturn = pickNextFlashcardForFocus({
    learningCards: [{ id: "l1" }],
    newCards: [{ id: "n1" }],
    reviewSnapshotMap,
    sessionReviewedIds: new Set(["l1", "x1", "x2"]),
    excludeCardId: "x2",
    nowMs,
  });
  assert.equal(spacedReturn?.card.id, "l1");
  assert.equal(spacedReturn?.practiceStatus, "learning");

  // Soonest-due scheduled pre-review when due/learning/weak/new are clear
  const scheduledPick = pickNextFlashcardForFocus({
    scheduledCards: [{ id: "s-later" }, { id: "s-soon" }],
    reviewSnapshotMap,
    nowMs,
  });
  assert.equal(scheduledPick?.card.id, "s-soon");
  assert.equal(scheduledPick?.practiceStatus, "scheduled");
});

test("extractProgressCefrLevels detects studied levels from explicit cefrLevel and card ids", () => {
  const levels = extractProgressCefrLevels({
    "pre-a1-001": { completed: true },
    "a1-014": { completed: true },
    "custom-repair-1": { cefrLevel: "B1", completed: true },
    "custom-no-level": { completed: true },
  });
  assert.deepEqual(levels, ["Pre-A1", "A1", "B1"]);
});

test("buildFocusStepStates marks done, just_completed, next, and upcoming steps", () => {
  const states = buildFocusStepStates(
    [
      { kind: "speak", done: true },
      { kind: "learn", done: true },
      { kind: "review", done: false },
      { kind: "conversation", done: false },
    ],
    "learn",
    "review",
  );

  assert.deepEqual(
    states.map((s) => s.visualState),
    ["done", "just_completed", "next", "upcoming"],
  );
});

test("resolveActiveFocusCourse maps surfaces and lessons to their plate course", () => {
  const courses = [
    { kind: "goal" },
    { kind: "speak" },
    { kind: "learn" },
    { kind: "review" },
  ];

  assert.equal(
    resolveActiveFocusCourse({
      courses,
      viewMode: "lesson",
      activeLesson: { isGoal: true },
    }),
    "goal",
  );
  assert.equal(
    resolveActiveFocusCourse({
      courses,
      viewMode: "lesson",
      activeLesson: { id: "l1" },
    }),
    "learn",
  );
  assert.equal(
    resolveActiveFocusCourse({
      courses,
      viewMode: "skillTree",
      pathMode: "flashcards",
    }),
    "review",
  );
});

test("getFocusNextHint and formatters produce concrete hints", () => {
  assert.equal(
    getFocusNextHint({
      kind: "learn",
      nextLessonTitle: "Ordering Coffee",
      appLanguage: "en",
    }),
    "Ordering Coffee",
  );

  assert.equal(
    getFocusNextHint({
      kind: "review",
      snapshot: { byKind: { review: { count: 1, target: 5 } } },
      appLanguage: "en",
    }),
    "4 cards queued up",
  );

  assert.equal(formatNextCourseCta("en", "Flash Cards"), "Start Flash Cards");
  assert.equal(formatFocusStepCounter("en", 1, 3), "1 of 3 done");
});
