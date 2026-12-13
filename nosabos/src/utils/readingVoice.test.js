import test from "node:test";
import assert from "node:assert/strict";
import {
  projectedLessonPercent,
  readingScreenStage,
  scoreSpeechFeedback,
} from "./readingVoice.js";

const CRITERIA = [
  { key: "accuracy", en: "Accuracy", es: "Precisión" },
  { key: "fluency", en: "Fluency", es: "Fluidez" },
  { key: "comprehension", en: "Comprehension", es: "Comprensión" },
];

test("read-aloud card: scores clamp 1-10 and total matches the card (X / count×10)", () => {
  const card = scoreSpeechFeedback(
    {
      accuracy: { score: 12, note: "Muy bien" },
      fluency: 0,
      comprehension: { note: "no score" },
    },
    CRITERIA,
    (c) => c.es,
  );
  assert.deepEqual(card, {
    totalScore: 11,
    maxScore: 20,
    breakdown: [
      { skill: "Precisión", score: 10, note: "Muy bien" },
      { skill: "Fluidez", score: 1 },
    ],
  });
  assert.equal(scoreSpeechFeedback({}, CRITERIA), null);
  assert.equal(scoreSpeechFeedback(null, CRITERIA), null);
});

test("lesson bar: projects this reading's XP unless it was already awarded", () => {
  assert.equal(projectedLessonPercent({ earnedXp: 20, goalXp: 100, xpEarned: 15 }), 35);
  assert.equal(
    projectedLessonPercent({ earnedXp: 20, goalXp: 100, xpEarned: 15, alreadyAwarded: true }),
    20,
  );
  assert.equal(projectedLessonPercent({ earnedXp: 95, goalXp: 100, xpEarned: 15 }), 100);
  assert.equal(projectedLessonPercent({ earnedXp: 5, goalXp: 0, xpEarned: 15 }), null);
});

test("stage: skeleton and streaming passage are loading; error and passage are hostable", () => {
  assert.equal(readingScreenStage({ isLoading: true }), "loading");
  assert.equal(readingScreenStage({ isGenerating: true }), "loading");
  assert.equal(
    readingScreenStage({ isGenerating: true, hasDraft: true, hasPassage: true, reviewFormat: "question" }),
    "loading",
  );
  assert.equal(readingScreenStage({ generationError: true }), "error");
  assert.equal(readingScreenStage({ hasPassage: true, reviewFormat: null }), "loading");
  assert.equal(readingScreenStage({ hasPassage: true, reviewFormat: "speech" }), "passage");
});
