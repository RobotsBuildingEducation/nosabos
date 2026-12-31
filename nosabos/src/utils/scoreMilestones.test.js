import assert from "node:assert/strict";
import test from "node:test";
import { SCORE_LEVEL_BANDS } from "./performanceEloModel.js";
import { loadLearningPath } from "../data/skillTree/index.js";
import { isChallengeLesson } from "./courseProgress.js";
import { CHALLENGE_QUIZZES } from "./challengeQuizzes.js";
import { challengeCompletedBy, getChallenges, getNextMilestoneFill, getScoreMilestoneProgress, getScoreMilestoneWindow, SCORE_MILESTONES } from "./scoreMilestones.js";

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

test("every challenge is completed by a real quiz of its level, in chapter order", async () => {
  for (const level of new Set(SCORE_MILESTONES.map((item) => item.level))) {
    const lessons = (await loadLearningPath("es", level)).flatMap((unit) => unit.lessons);
    const quizzes = lessons.filter((lesson) => lesson.isFinalQuiz || lesson.isTutorial).map((lesson) => lesson.id);
    for (const { lesson } of SCORE_MILESTONES.filter((item) => item.level === level && !item.lesson.includes("tutorial"))) {
      assert.deepEqual({ ...CHALLENGE_QUIZZES[lesson] }, { ...lessons.find((item) => item.id === lesson).title }, `${lesson} has another name on the Path`);
    }
    const places = SCORE_MILESTONES.filter((item) => item.level === level).map((item) => quizzes.indexOf(item.lesson));
    assert.ok(places.every((place) => place >= 0), `${level} has a challenge without a quiz`);
    assert.deepEqual(places, [...places].sort((a, b) => a - b), `${level} is out of order`);
  }
  for (const item of SCORE_MILESTONES) assert.ok(isChallengeLesson(item.lesson));
});

test("the Score opens a challenge and its quiz completes it", () => {
  const states = (options) => getChallenges(options).slice(0, 5).map((item) => item.state);
  assert.deepEqual(states({}), ["locked", "locked", "locked", "locked", "locked"]);
  assert.deepEqual(states({ score: 4 }), ["open", "open", "open", "locked", "locked"]);
  // A quiz passed early waits for the Score, then counts at once.
  const finishedQuizzes = { "lesson-tutorial-1": true, "lesson-pre-a1-5-quiz": true };
  assert.deepEqual(states({ score: 5, finishedQuizzes }), ["done", "open", "open", "locked", "locked"]);
  assert.deepEqual(states({ score: 6, finishedQuizzes }), ["done", "open", "open", "done", "locked"]);
  // A dip locks what isn't completed, and nothing else.
  assert.deepEqual(states({ score: 3, bestScore: 6, finishedQuizzes }), ["done", "open", "locked", "done", "locked"]);
});

test("starting at a higher level completes the levels below it, not that level", () => {
  const challenges = getChallenges({ score: 32, placement: "A2" });
  assert.ok(challenges.filter((item) => ["Pre-A1", "A1"].includes(item.level)).every((item) => item.state === "done"));
  assert.deepEqual(challenges.filter((item) => item.level === "A2").map((item) => item.state), ["open", "locked", "locked", "locked"]);
});

test("a quiz names the challenge it completes, once, and only when the Score is there", () => {
  const people = "lesson-pre-a1-1-quiz";
  assert.equal(challengeCompletedBy(people, { score: 4 })?.score, 2);
  assert.equal(challengeCompletedBy(people, { score: 1 }), null, "still waits for the Score");
  assert.equal(challengeCompletedBy(people, { score: 1, bestScore: 5 })?.score, 2, "a dip doesn't take it away");
  assert.equal(challengeCompletedBy(people, { score: 4, finishedQuizzes: { [people]: true } }), null, "already completed");
  assert.equal(challengeCompletedBy(people, { score: 32, placement: "A2" }), null, "counted as done by the placement");
  assert.equal(challengeCompletedBy("lesson-pre-a1-2-quiz", { score: 50 }), null, "a chapter without a challenge");
});
