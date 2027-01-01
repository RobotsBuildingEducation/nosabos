import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getHighestProficiencyPlacement, isHigherProficiencyPlacement } from "./proficiencyPlacement.js";
import { grammarLevels } from "./grammarReview.js";
import { GRAMMAR_COUNTS } from "../data/grammar/constants.js";
import { CEFR_LEVELS } from "../data/flashcards/constants.js";

// ProficiencyTest.jsx's real "return to app" step, with the account replaced.
const source = readFileSync(
  new URL("../components/ProficiencyTest.jsx", import.meta.url),
  "utf8",
);
const start = source.indexOf("  const handleReturnToApp = useCallback(");
const callback = source.slice(start, source.indexOf("  /* ---- Confirm exit", start));

async function finishTest(assessedLevel, user) {
  const writes = [], patches = [], tutorStarts = [];
  const dependencies = {
    useCallback: (fn) => fn, currentNpub: "learner", targetLang: "es", assessedLevel, assessmentScores: {}, user,
    database: {}, doc: (_db, ...parts) => parts.join("/"),
    runTransaction: (_db, run) => run({ get: async () => ({ data: () => user }), set: (_ref, data) => writes.push(data) }),
    patchUser: (patch) => patches.push(patch), useUserStore: { getState: () => ({ user }) },
    getHighestProficiencyPlacement, isHigherProficiencyPlacement,
    scoreFromPlacementEvidence: () => 50, seedPlacementElo: () => ({ seeded: true }),
    queueTutorPlacementStart: (...args) => tutorStarts.push(args),
    navigate() {}, window: { localStorage: { setItem() {} } },
  };
  await Function(...Object.keys(dependencies), callback + "\nreturn handleReturnToApp;")(...Object.values(dependencies))();
  assert.equal(writes.length, 1);
  assert.equal(patches.length, 1);
  return { saved: writes[0], local: patches[0], tutorStarts };
}

const learner = () => ({
  proficiencyPlacements: { es: "A1" },
  progress: {
    activeLessonLevels: { es: "A1", fr: "A2" },
    activeFlashcardLevels: { es: "A1", fr: "A2" },
    activeGrammarLevels: { es: "A1", fr: "A2" },
  },
});

test("a higher spoken test moves Lessons, Vocabulary and Grammar together", async () => {
  const { saved, local } = await finishTest("B1", learner());
  for (const mode of ["activeLessonLevels", "activeFlashcardLevels", "activeGrammarLevels"]) {
    assert.deepEqual(saved.progress[mode], { es: "B1" }, mode + " saved");
    assert.deepEqual(local.progress[mode], { es: "B1", fr: "A2" }, mode + " on screen, other languages kept");
  }
  const course = grammarLevels({
    levels: CEFR_LEVELS, totals: GRAMMAR_COUNTS.es, completed: () => 0,
    placement: local.proficiencyPlacements.es, selected: local.progress.activeGrammarLevels.es,
  });
  assert.equal(course.level, "B1");
  assert.deepEqual(course.unlocked, ["Pre-A1", "A1", "A2", "B1"]);
});

test("a lower or equal spoken test leaves every mode where it was", async () => {
  for (const level of ["Pre-A1", "A1"]) {
    const { saved, local, tutorStarts } = await finishTest(level, learner());
    assert.equal(saved.progress, undefined);
    assert.equal(local.progress, undefined);
    assert.equal(local.proficiencyPlacements.es, "A1");
    assert.deepEqual(tutorStarts, []);
  }
});
