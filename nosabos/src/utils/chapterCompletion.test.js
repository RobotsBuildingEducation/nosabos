import assert from "node:assert/strict";
import test from "node:test";
import { loadLearningPath } from "../data/skillTree/index.js";
import { challengeCompleteText, chapterCompleteText, chapterFinishedBy } from "./chapterCompletion.js";

const done = (lessons) => Object.fromEntries(lessons.map((lesson) => [lesson.id, { status: "completed" }]));

test("the Game Review finishes a chapter once everything before it is done", async () => {
  for (const level of ["Pre-A1", "A1", "C2"]) {
    const units = await loadLearningPath("es", level);
    for (const unit of units.filter((entry) => entry.lessons.length > 1)) {
      const review = unit.lessons.at(-1), before = unit.lessons.slice(0, -1);
      assert.equal(review.isGame, true, `${unit.id} should end with its Game Review`);
      assert.equal(chapterFinishedBy(review.id, units, done(before)), unit);
      assert.equal(chapterFinishedBy(before.at(-1).id, units, done(before.slice(0, -1))), null, "the quiz is not the end");
    }
  }
});

test("a chapter is finished by its last missing lesson, and only once", async () => {
  const units = await loadLearningPath("es", "Pre-A1");
  const [tutorial, chapter] = units;
  const quiz = chapter.lessons.find((lesson) => lesson.isFinalQuiz), review = chapter.lessons.at(-1);
  const withoutQuiz = chapter.lessons.filter((lesson) => lesson !== quiz);
  // Placed higher: the review can come first.
  assert.equal(chapterFinishedBy(review.id, units, {}), null);
  assert.equal(chapterFinishedBy(quiz.id, units, done(withoutQuiz)), chapter);
  assert.equal(chapterFinishedBy(review.id, units, done(chapter.lessons)), null, "playing it again");
  assert.equal(chapterFinishedBy(tutorial.lessons[0].id, units, {}), null, "the tutorial has its own ending");
  assert.equal(chapterFinishedBy("unknown", units, {}), null);
  assert.equal(chapterFinishedBy(quiz.id, null), null);
});

test("both wins are named in every app language", () => {
  const languages = ["en", "es", "pt", "fr", "de", "it", "ja", "zh", "ru", "ar", "hi"];
  for (const text of [chapterCompleteText, challengeCompleteText]) {
    assert.equal(new Set(languages.map(text)).size, languages.length);
  }
});
