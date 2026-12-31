import assert from "node:assert/strict";
import test from "node:test";
import { SCORE_LEVEL_BANDS } from "./performanceEloModel.js";
import { getNextMilestoneFill, getScoreMilestoneProgress, getScoreMilestoneWindow, SCORE_MILESTONES } from "./scoreMilestones.js";

test("the horizontal capability trail covers every Score band in order", () => {
  const scores = SCORE_MILESTONES.map((item) => item.score);
  assert.deepEqual(scores, [...new Set(scores)].sort((a, b) => a - b));
  assert.equal(scores[0], 1);
  assert.equal(scores.at(-1), 100);
  for (const milestone of SCORE_MILESTONES) {
    const [floor, ceiling] = SCORE_LEVEL_BANDS[milestone.level];
    assert.ok(milestone.score >= floor && milestone.score <= ceiling);
    assert.ok(milestone.modes.length > 0);
    for (const lang of ["en", "es", "de", "fr", "it", "pt", "ja", "zh", "ru", "ar", "hi"]) {
      assert.ok(typeof milestone[lang] === "string" && milestone[lang].length > 0, `Missing ${lang} on milestone ${milestone.score}`);
    }
  }
  const modes = new Set(SCORE_MILESTONES.flatMap((item) => item.modes));
  for (const mode of ["lesson", "flashcards", "phonics", "tutor", "realtime", "reading", "stories", "game", "conversations"])
    assert.ok(modes.has(mode));
});

test("current and next landmarks follow the live Score", () => {
  assert.equal(getScoreMilestoneProgress(0).score, 0);
  assert.equal(getScoreMilestoneProgress(0).current, null);
  assert.equal(getScoreMilestoneProgress(0).next.score, 1);
  assert.equal(getScoreMilestoneProgress(1).current.score, 1);
  assert.equal(getScoreMilestoneProgress(1).next.score, 2);
  assert.equal(getScoreMilestoneProgress(32).reached[0].score, 1);
  assert.equal(getScoreMilestoneProgress(32).current.score, 32);
  assert.equal(getScoreMilestoneProgress(50).current.score, 49);
  assert.equal(getScoreMilestoneProgress(50).next.score, 53);
  assert.equal(getScoreMilestoneProgress(100).next, null);
  assert.equal(getScoreMilestoneProgress(900).score, 100);
});

test("the visible achievement window follows Score through the final milestone", () => {
  assert.deepEqual(getScoreMilestoneWindow(0).map((item) => item.score), [1, 2, 4]);
  assert.deepEqual(getScoreMilestoneWindow(50).map((item) => item.score), [46, 49, 53]);
  assert.deepEqual(getScoreMilestoneWindow(100).map((item) => item.score), [92, 96, 100]);
});

test("the line to the next landmark fills with the fraction of the Score", () => {
  assert.equal(getNextMilestoneFill(49), 0);
  assert.equal(getNextMilestoneFill(51), 0.5);
  assert.ok(Math.abs(getNextMilestoneFill(50.4) - 0.35) < 1e-9);
  // Just short of the next landmark is nearly full, and reaching it starts the next line.
  assert.ok(getNextMilestoneFill(52.99) > 0.99);
  assert.equal(getNextMilestoneFill(53), 0);
  // Nothing before the first landmark, nothing after the last.
  for (const value of [0, 0.7, 100, null, undefined, NaN]) assert.equal(getNextMilestoneFill(value), 0);
});
