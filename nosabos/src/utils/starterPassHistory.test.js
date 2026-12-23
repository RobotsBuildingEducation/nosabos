import test from "node:test";
import assert from "node:assert/strict";
import { hasEarnedStarterBefore } from "./starterPassHistory.js";

const TODAY = "2026-12-23";
const earned = (progress, xp = 0) =>
  hasEarnedStarterBefore({ progress, xp, todayKey: TODAY });
const day = (field, dayKey, count, lang = "es") => ({
  [field]: { [lang]: { [dayKey]: count } },
});

test("a brand-new account has not earned anything yet", () => {
  assert.equal(earned(undefined), false);
  assert.equal(earned({}), false);
  assert.equal(earned({ lessonDailyActivity: { es: {} }, courseProgress: {} }, 299), false);
});

test("an account at the paywall has always earned it", () => {
  assert.equal(earned({}, 300), true);
  assert.equal(earned(undefined, "4200"), true);
});

test("one finished task on any past day counts, in any language", () => {
  assert.equal(earned(day("lessonDailyActivity", "2026-12-20", 1)), true);
  assert.equal(earned(day("speakDailyActivity", "2026-09-01", 2, "ja")), true);
  assert.equal(earned(day("flashcardDailyActivity", "2026-12-22", 4)), true);
  assert.equal(earned(day("plateBonusDailyActivity", "2026-12-22", true)), true);
});

test("a task that was only started does not count", () => {
  assert.equal(earned(day("flashcardDailyActivity", "2026-12-22", 3)), false);
  assert.equal(earned(day("conversationDailyActivity", "2026-12-22", 3)), false);
  assert.equal(earned(day("phonicsDailyActivity", "2026-12-22", 2)), false);
});

test("today is left to today's own targets", () => {
  assert.equal(earned(day("flashcardDailyActivity", TODAY, 4)), false);
});

test("lessons and cards finished long ago count after their day is gone", () => {
  const course = (mode, completed) => ({
    courseProgress: {
      es: null,
      fr: { [mode]: { levels: { pre_a1: { completed, total: 20 }, a1: {} } } },
    },
  });
  assert.equal(earned(course("skillTree", 1)), true);
  assert.equal(earned(course("tutor", 1)), true);
  assert.equal(earned(course("flashcards", 5)), true);
  assert.equal(earned(course("flashcards", 4)), false);
  assert.equal(earned(course("skillTree", 0)), false);
});
