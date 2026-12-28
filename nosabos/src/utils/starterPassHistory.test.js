import test from "node:test";
import assert from "node:assert/strict";
import { hasCompletedFocus, hasEarnedStarter } from "./starterPassHistory.js";

const TODAY = "2026-12-28";
const NEW = { createdAt: "2026-12-27T18:00:00.000Z" };
const OLD = { createdAt: "2026-12-01T18:00:00.000Z" };
const plate = (done = 0, total = 3) => ({
  dayKey: TODAY,
  courses: Array.from({ length: total }, (_, index) => ({ done: index < done })),
  isCleared: done === total,
});
const earned = (account, progress, { xp = 0, done = 0 } = {}) =>
  hasEarnedStarter({ user: { ...account, progress }, plate: plate(done), xp });
const focused = (account, progress, done = 0) =>
  hasCompletedFocus({ user: { ...account, progress }, plate: plate(done) });
const day = (field, dayKey, count, lang = "es") => ({
  [field]: { [lang]: { [dayKey]: count } },
});
const course = (mode, completed) => ({
  courseProgress: {
    es: null,
    fr: { [mode]: { levels: { pre_a1: { completed, total: 20 }, a1: {} } } },
  },
});

test("a brand-new account has not earned anything yet", () => {
  for (const account of [NEW, OLD, {}]) {
    assert.equal(earned(account, undefined), false);
    assert.equal(earned(account, {}), false);
    assert.equal(
      earned(account, { lessonDailyActivity: { es: {} }, courseProgress: {} }, { xp: 299 }),
      false,
    );
  }
  assert.equal(hasEarnedStarter({ user: null, plate: plate() }), false);
});

test("an account at the paywall has always earned it", () => {
  assert.equal(earned(NEW, {}, { xp: 300 }), true);
  assert.equal(earned(OLD, undefined, { xp: "4200" }), true);
});

test("a new account needs the whole set, not one task", () => {
  for (const done of [1, 2]) {
    assert.equal(focused(NEW, {}, done), false);
    assert.equal(earned(NEW, {}, { done }), false);
  }
  assert.equal(focused(NEW, {}, 3), true);
  assert.equal(earned(NEW, {}, { done: 3 }), true);
});

test("lessons and tasks alone never earn it for a new account, on any day", () => {
  for (const progress of [
    day("lessonDailyActivity", TODAY, 4),
    day("lessonDailyActivity", "2026-12-27", 4),
    day("speakDailyActivity", "2026-12-27", 1),
    course("skillTree", 6),
    course("tutor", 2),
    course("flashcards", 40),
  ]) {
    assert.equal(focused(NEW, progress), false);
    assert.equal(earned(NEW, progress), false);
  }
});

test("a finished set still counts on later days and in another language", () => {
  const paidAt = "2026-12-27T20:00:00.000Z";
  assert.equal(focused(NEW, day("plateBonusDailyActivity", TODAY, paidAt, "ja")), true);
  assert.equal(earned(NEW, day("plateBonusDailyActivity", "2026-12-27", paidAt)), true);
  assert.equal(earned(NEW, day("plateBonusDailyActivity", TODAY, false)), false);
});

test("setup dates an account that began outside the app", () => {
  const since = (completedAt) => ({ onboarding: { completed: true, completedAt } });
  assert.equal(focused(since("2026-12-28T09:00:00.000Z"), {}, 1), false);
  assert.equal(focused(since({ toMillis: () => Date.UTC(2026, 11, 28) }), {}, 1), false);
  assert.equal(focused(since("2026-11-02T09:00:00.000Z"), {}, 1), true);
  // Setting an older account up again does not make it a new one.
  assert.equal(focused({ ...since("2026-12-28T09:00:00.000Z"), ...OLD }, {}, 1), true);
  assert.equal(focused({}, {}, 1), true);
});

test("older accounts keep the one-task rule", () => {
  assert.equal(focused(OLD, {}, 1), true);
  assert.equal(earned(OLD, {}, { done: 1 }), true);
  assert.equal(earned(OLD, day("lessonDailyActivity", "2026-12-20", 1)), true);
  assert.equal(earned(OLD, day("speakDailyActivity", "2026-09-01", 2, "ja")), true);
  assert.equal(earned(OLD, day("flashcardDailyActivity", "2026-12-22", 4)), true);
});

test("a task that was only started does not count", () => {
  assert.equal(earned(OLD, day("flashcardDailyActivity", "2026-12-22", 3)), false);
  assert.equal(earned(OLD, day("conversationDailyActivity", "2026-12-22", 3)), false);
  assert.equal(earned(OLD, day("phonicsDailyActivity", "2026-12-22", 2)), false);
});

test("today is left to today's own targets", () => {
  assert.equal(earned(OLD, day("flashcardDailyActivity", TODAY, 4)), false);
});

test("older lessons and cards count after their day is gone", () => {
  assert.equal(earned(OLD, course("skillTree", 1)), true);
  assert.equal(earned(OLD, course("tutor", 1)), true);
  assert.equal(earned(OLD, course("flashcards", 5)), true);
  assert.equal(earned(OLD, course("flashcards", 4)), false);
  assert.equal(earned(OLD, course("skillTree", 0)), false);
});
