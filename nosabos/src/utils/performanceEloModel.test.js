import test from "node:test";
import assert from "node:assert/strict";
import {
  applyGradedOutcome,
  eloDelta,
  eloForUser,
  generationPerformanceContextFor,
  internalEloForUser,
  curriculumLevelsForUser,
  eloToScore,
  scoreToElo,
  performanceContextFor,
  practiceLevelForElo,
  questionWorthForUser,
  migrateLegacyEloRating,
  migrateScoreV2,
  skillEloForUser,
  skillProfileForUser,
  skillDisplayProfileForUser,
  exactScoreForUser,
  bestScoreForUser,
  HOLDING_ACCURACY,
  SCORE_LEVEL_BANDS,
} from "./performanceEloModel.js";
import { seedPlacementElo } from "./proficiencySelfAssessment.js";

test("an easier missed question costs more Score across CEFR levels", () => {
  const rating = scoreToElo(46); // B1 learner
  const a1Miss = eloDelta({ rating, questionLevel: "A1", success: false });
  const b1Miss = eloDelta({ rating, questionLevel: "B1", success: false });
  const c2Miss = eloDelta({ rating, questionLevel: "C2", success: false });
  assert.ok(a1Miss < b1Miss);
  assert.ok(b1Miss < c2Miss);
  assert.ok(c2Miss <= 0);
});

test("a harder correct answer gives more Elo than a same-level correct answer", () => {
  const rating = scoreToElo(18); // A1 starting estimate
  const a1Correct = eloDelta({ rating, questionLevel: "A1", success: true });
  const b1Correct = eloDelta({ rating, questionLevel: "B1", success: true });
  assert.ok(b1Correct > a1Correct);
  assert.ok(a1Correct > 0);
});

test("the Score holds at seven right answers in ten and falls at five in ten", () => {
  const rating = scoreToElo(21); // exactly as hard as an A1 question
  const change = (rightAnswers) =>
    rightAnswers * eloDelta({ rating, questionLevel: "A1", success: true }) +
    (10 - rightAnswers) * eloDelta({ rating, questionLevel: "A1", success: false });
  assert.equal(HOLDING_ACCURACY, 0.7);
  assert.ok(Math.abs(change(7)) < 1e-9);
  assert.ok(change(8) > 0);
  assert.ok(change(6) < 0);
  assert.ok(change(5) < change(6));
});

test("a dip keeps the best Score, and picking a level starts it over", () => {
  const user = (bucket) => ({ learningIntelligence: { es: bucket } });
  const start = { elo: { rating: scoreToElo(21) - 6, scaleVersion: 4 } };
  let bucket = start;
  for (let i = 0; i < 12; i += 1) {
    bucket = applyGradedOutcome(bucket, { id: `miss-${i}`, questionLevel: "A1", success: false }, "A1");
  }
  assert.ok(eloForUser(user(bucket), "es") < 21);
  assert.equal(bestScoreForUser(user(bucket), "es"), 21);
  assert.equal(bestScoreForUser(user(start), "es"), 21);
  const restarted = seedPlacementElo(bucket, { level: "Pre-A1", source: "completely_new" });
  assert.equal(bestScoreForUser(user(restarted), "es"), 0);
});

test("a question keeps its quoted Elo gain and loss after the learner rating changes", () => {
  const user = { learningIntelligence: { de: { elo: {
    rating: scoreToElo(18), scaleVersion: 4,
  } } } };
  const easy = questionWorthForUser(user, "de", "A1");
  const hard = questionWorthForUser(user, "de", "B1");
  assert.ok(hard.gainBySupport.independent > easy.gainBySupport.independent);
  assert.ok(easy.loss > hard.loss);
  assert.equal(hard.ratingAtGeneration, scoreToElo(18));
  const moved = { elo: { rating: scoreToElo(25), scaleVersion: 4 } };
  const next = applyGradedOutcome(moved, {
    id: "quoted", questionLevel: "B1", worth: hard, success: true,
  }, "A1");
  assert.equal(next.elo.rating, scoreToElo(25) + hard.gainBySupport.independent);
  const missed = applyGradedOutcome(moved, {
    id: "quoted-miss", questionLevel: "A1", worth: easy, success: false,
  }, "A1");
  assert.equal(missed.elo.rating, scoreToElo(25) - easy.loss);
});

test("curriculum positions stay separate while Elo is shared", () => {
  const user = { progress: { courseSummary: {
    skillTree: { levels: { pre_a1: { completed: 86 } } },
    flashcards: { levels: { pre_a1: { completed: 100 }, a1: { completed: 300 } } },
  } } };
  const levels = curriculumLevelsForUser(user, "de");
  assert.equal(levels.skillTree, "A1");
  assert.equal(levels.flashcards, "A2");
  assert.equal(levels.overall, "A2");
  const context = generationPerformanceContextFor(user, "de", { curriculumCefrLevel: "A1" });
  assert.equal(context.curriculumCefrLevel, "A1");
  assert.equal(context.curriculumLevels.flashcards, "A2");
});

test("independent success counts more than success after a model", () => {
  const independent = eloDelta({ rating: scoreToElo(32), questionLevel: "A2", success: true, support: "independent" });
  const modeled = eloDelta({ rating: scoreToElo(32), questionLevel: "A2", success: true, support: "modeled" });
  assert.ok(independent > modeled);
});

test("one per-language rating evolves across levels with bounded memory and idempotent events", () => {
  const initial = { learningIntelligence: {}, proficiencyPlacements: { de: "B1", es: "A1" } };
  assert.equal(eloForUser(initial, "de"), 46);
  assert.equal(eloForUser(initial, "es"), 18);
  assert.equal(eloForUser({ progress: { targetLang: "de", level: "Pre-A1" } }, "de"), 1);
  const first = applyGradedOutcome({}, {
    id: "question-1", success: false, questionLevel: "A1", mode: "lesson", concept: "greetings",
  }, "B1");
  const duplicate = applyGradedOutcome(first, {
    id: "question-1", success: false, questionLevel: "A1", mode: "lesson", concept: "greetings",
  }, "B1");
  assert.deepEqual(duplicate, first);
  const second = applyGradedOutcome(first, {
    id: "question-2", success: true, questionLevel: "C2", mode: "tutor", concept: "greetings",
  }, "B1");
  assert.equal(second.elo.totalGraded, 2);
  assert.equal(second.elo.scaleVersion, 4);
  assert.equal(second.performanceSummary.byLevel.A1.missed, 1);
  assert.equal(second.performanceSummary.byLevel.C2.correct, 1);
  assert.equal(second.performanceSummary.weakConcepts.length, 0);
  const context = performanceContextFor({ learningIntelligence: { de: second }, proficiencyPlacements: { de: "B1" } }, "de");
  assert.equal(context.score, eloToScore(second.elo.rating));
  assert.equal(context.eloRating, Math.round(second.elo.rating));
  assert.equal(context.curriculumCefrLevel, "B1");
  assert.equal(practiceLevelForElo(18), "A1");
  assert.equal(practiceLevelForElo(14), "Pre-A1");
  assert.equal(practiceLevelForElo(15), "A1");
});

test("legacy ratings migrate without losing graded history", () => {
  assert.equal(migrateLegacyEloRating(800), 1);
  assert.equal(migrateLegacyEloRating(1400), 46);
  const legacy = { elo: { rating: 1500, totalGraded: 3, recentEventIds: ["old"] } };
  assert.equal(eloForUser({ learningIntelligence: { de: legacy } }, "de"), 53);
  const next = applyGradedOutcome(legacy, { id: "new", success: true, questionLevel: "B1" }, "B1");
  assert.equal(next.elo.scaleVersion, 4);
  assert.equal(next.elo.totalGraded, 4);
  assert.equal(next.elo.recentEventIds[1], "old");
});

test("complete beginners start at zero and earn their first Score point", () => {
  const miss = applyGradedOutcome({ elo: { rating: 0, scaleVersion: 3 } },
    { id: "floor", success: false, questionLevel: "Pre-A1" }, "Pre-A1");
  assert.equal(miss.elo.rating, scoreToElo(0));
  const first = applyGradedOutcome(miss,
    { id: "first", success: true, questionLevel: "Pre-A1" }, "Pre-A1");
  assert.equal(eloToScore(first.elo.rating), 1);
  assert.equal(practiceLevelForElo(0), "Pre-A1");
});

test("the starter jump from zero is paid once, even for questions quoted together at zero", () => {
  const fresh = { onboarding: { completed: true }, xp: 0, streak: 0, progress: {} };
  // A ten-line story opened as the very first practice: all quoted at 0.
  const worths = Array.from({ length: 10 }, () =>
    questionWorthForUser(fresh, "en", "Pre-A1", { difficultyScore: 5 }));
  const answer = (bucket, worth, index) => applyGradedOutcome(bucket, {
    id: `line-${index}`, success: true, questionLevel: "Pre-A1", worth, mode: "story",
  }, "Pre-A1");
  const first = answer({ elo: { rating: scoreToElo(0), scaleVersion: 4 } }, worths[0], 0);
  assert.equal(first.elo.rating, scoreToElo(1));
  const second = answer(first, worths[1], 1);
  const requoted = questionWorthForUser(
    { learningIntelligence: { en: first } }, "en", "Pre-A1", { difficultyScore: 5 });
  assert.equal(second.elo.rating, first.elo.rating + requoted.gainBySupport.independent);
  const story = worths.slice(1).reduce((bucket, worth, index) => answer(bucket, worth, index + 1), first);
  assert.ok(eloToScore(story.elo.rating) <= 4, `ten lines reached ${eloToScore(story.elo.rating)}`);
});

test("freshly completed onboarding shows zero before a placement is saved", () => {
  const fresh = {
    onboarding: { completed: true }, xp: 0, streak: 0,
    progress: { targetLang: "en", level: "Pre-A1", xp: 0 },
  };
  assert.equal(eloForUser(fresh, "en"), 0);
  assert.equal(eloForUser({ ...fresh, proficiencyPlacements: { en: "Pre-A1" } }, "en"), 1);
  assert.equal(eloForUser({ ...fresh, xp: 20 }, "en"), 1);
  const oldBeginnerChoice = {
    elo: { rating: 1, scaleVersion: 3, initializedFrom: "self_report", totalGraded: 0 },
    selfAssessment: { selectedIds: [] },
  };
  assert.equal(eloForUser({ learningIntelligence: { en: oldBeginnerChoice } }, "en"), 0);
});

test("the full Pre-A1–C2 Score stays within 0–100", () => {
  assert.equal(practiceLevelForElo(84), "C1");
  assert.equal(practiceLevelForElo(85), "C2");
  const gain = applyGradedOutcome({ elo: { rating: 14, scaleVersion: 3 } },
    { id: "advance", success: true, questionLevel: "Pre-A1" }, "Pre-A1");
  assert.equal(practiceLevelForElo(eloToScore(gain.elo.rating)), "Pre-A1");
  const cap = applyGradedOutcome({ elo: { rating: 100, scaleVersion: 3 } },
    { id: "cap", success: true, questionLevel: "C2" }, "C2");
  assert.equal(cap.elo.rating, scoreToElo(100));
});

test("previous 1–700 Scores migrate within their CEFR band", () => {
  assert.equal(migrateScoreV2(1), 1);
  assert.equal(migrateScoreV2(100), 14);
  assert.equal(migrateScoreV2(101), 15);
  assert.equal(migrateScoreV2(325), 46);
  assert.equal(migrateScoreV2(700), 100);
  const saved = { elo: { rating: 475, scaleVersion: 2, totalGraded: 9, recentEventIds: ["old"] } };
  assert.equal(eloForUser({ learningIntelligence: { de: saved } }, "de"), 67);
  const next = applyGradedOutcome(saved, { id: "new", success: false, questionLevel: "A1" }, "B2");
  assert.equal(next.elo.scaleVersion, 4);
  assert.equal(next.elo.totalGraded, 10);
  assert.equal(next.elo.recentEventIds[1], "old");
});

test("fine grained Elo slows visible progression and preserves difficulty weighting", () => {
  let bucket = { elo: { rating: 46, scaleVersion: 3 } };
  for (let index = 0; index < 4; index += 1) {
    bucket = applyGradedOutcome(bucket, { id: `b1-${index}`, success: true, questionLevel: "B1" }, "B1");
  }
  assert.ok(bucket.elo.rating > scoreToElo(46));
  assert.ok(eloToScore(bucket.elo.rating) <= 47);
  assert.equal(bucket.elo.totalGraded, 4);
  const afterMiss = applyGradedOutcome(bucket, { id: "miss", success: false, questionLevel: "C2" }, "B1");
  assert.ok(afterMiss.elo.rating < bucket.elo.rating);
  assert.ok(bucket.elo.rating - afterMiss.elo.rating < 1, "missing a far harder question costs little");
  const user = { learningIntelligence: { de: afterMiss } };
  assert.equal(internalEloForUser(user, "de"), afterMiss.elo.rating);
  assert.equal(eloForUser(user, "de"), eloToScore(afterMiss.elo.rating));
});

test("a CEFR-sized Score gain takes sustained independent practice", () => {
  let bucket = { elo: { rating: scoreToElo(46), scaleVersion: 4 } };
  let attempts = 0;
  while (eloToScore(bucket.elo.rating) < 57 && attempts < 300) {
    bucket = applyGradedOutcome(bucket, { id: `steady-${attempts}`, success: true, questionLevel: "B1" }, "B1");
    attempts += 1;
  }
  assert.ok(attempts >= 70 && attempts <= 150);
  assert.equal(eloToScore(bucket.elo.rating), 57);
  assert.equal(bucket.elo.totalGraded, attempts);
});

test("saved public Scores retain their number through the internal Elo migration", () => {
  for (const score of [0, 1, 3, 14, 15, 46, 53, 85, 100]) {
    const user = { learningIntelligence: { de: { elo: { rating: score, scaleVersion: 3 } } } };
    assert.equal(eloForUser(user, "de"), score);
    const bucket = applyGradedOutcome(user.learningIntelligence.de,
      { id: `migrate-${score}`, success: true, questionLevel: "C2" }, "B1");
    assert.equal(bucket.elo.scaleVersion, 4);
    assert.ok(bucket.elo.rating >= 800 && bucket.elo.rating <= 2200);
  }
});

test("generation receives compact Elo evidence without public Score or answer history", () => {
  const user = { proficiencyPlacements: { de: "B1" }, learningIntelligence: { de: {
    elo: { rating: scoreToElo(46), scaleVersion: 4 },
    performanceSummary: {
      recentResults: [1, 0, 1, 1],
      weakConcepts: Array.from({ length: 5 }, (_, index) => ({
        concept: `concept-${index}`, questionLevel: "A1", misses: index + 1,
        lastSeen: "2026-09-23T00:00:00.000Z",
      })),
      byLevel: { A1: { correct: 20, missed: 4 } },
    },
  } } };
  const context = generationPerformanceContextFor(user, "de");
  assert.equal(context.eloRating, Math.round(scoreToElo(46)));
  assert.equal(context.curriculumCefrLevel, "B1");
  assert.equal(context.recentAccuracy, 0.75);
  assert.equal(context.recentAccuracySampleCount, 4);
  assert.equal(context.weakConcepts.length, 3);
  assert.deepEqual(Object.keys(context.weakConcepts[0]), ["concept", "questionLevel", "misses"]);
  assert.equal("score" in context, false);
  assert.equal(context.byLevel.A1.correct, 20);
  assert.deepEqual(context.selfReportedStatements, []);
  assert.equal("ratingGuide" in context, false);
  assert.equal("recentResults" in context, false);
});

test("Glicko-style uncertainty calibrates misplaced learners faster and settles down over time", () => {
  const freshUser = { learningIntelligence: { es: { elo: { rating: scoreToElo(18), scaleVersion: 4, rd: 120, totalGraded: 0 } } } };
  const calibratedUser = { learningIntelligence: { es: { elo: { rating: scoreToElo(18), scaleVersion: 4, rd: 40, totalGraded: 80 } } } };
  const freshCrossLevel = questionWorthForUser(freshUser, "es", "B2");
  const calibratedCrossLevel = questionWorthForUser(calibratedUser, "es", "B2");
  assert.ok(freshCrossLevel.gainBySupport.independent > calibratedCrossLevel.gainBySupport.independent);

  const afterOne = applyGradedOutcome(freshUser.learningIntelligence.es, {
    id: "cal-1", success: true, questionLevel: "B2", mode: "tutor",
  }, "A1", "2026-10-01T12:00:00.000Z");
  assert.ok(afterOne.elo.rd < 120);

  // Returning after 45 idle days widens uncertainty again so re-calibration is responsive.
  const afterIdle = applyGradedOutcome(afterOne, {
    id: "cal-2", success: false, questionLevel: "A1", mode: "grammar",
  }, "A1", "2026-11-15T12:00:00.000Z");
  assert.ok(afterIdle.elo.rd > afterOne.elo.rd);
});

test("sub-skill Elo offsets track heritage-speaker asymmetry while sharing one public Score", () => {
  let bucket = { elo: { rating: scoreToElo(35), scaleVersion: 4, totalGraded: 20, rd: 50 } };
  // Strong speaking (tutor at B2), weaker grammar (misses at A2)
  for (let i = 0; i < 6; i += 1) {
    bucket = applyGradedOutcome(bucket, {
      id: `speak-${i}`, success: true, questionLevel: "B2", mode: "tutor",
    }, "A2");
    bucket = applyGradedOutcome(bucket, {
      id: `gram-${i}`, success: false, questionLevel: "A2", mode: "grammar",
    }, "A2");
  }
  const user = { learningIntelligence: { es: bucket } };
  assert.ok(skillEloForUser(user, "es", "tutor") > skillEloForUser(user, "es", "grammar"));
  const profile = skillProfileForUser(user, "es");
  assert.ok(profile.speaking.offset > 0);
  assert.ok(profile.grammar.offset < 0);

  const speakCtx = generationPerformanceContextFor(user, "es", { mode: "tutor" });
  const grammarCtx = generationPerformanceContextFor(user, "es", { mode: "grammar" });
  assert.ok(speakCtx.skillProfile.speaking.offset > grammarCtx.skillProfile.grammar.offset);
  assert.equal("score" in speakCtx, false);
});

test("canonical skillTag clusters and resolves weakConcepts across different question prompts", () => {
  let bucket = { elo: { rating: scoreToElo(30), scaleVersion: 4 } };
  bucket = applyGradedOutcome(bucket, {
    id: "m1", success: false, questionLevel: "A2", mode: "grammar",
    concept: "Translate: I went to the market", skillTag: "grammar:preterite-ir",
  }, "A2");
  bucket = applyGradedOutcome(bucket, {
    id: "m2", success: false, questionLevel: "A2", mode: "tutor",
    concept: "Say you went to school yesterday", skillTag: "grammar:preterite-ir",
  }, "A2");
  assert.equal(bucket.performanceSummary.weakConcepts.length, 1);
  assert.equal(bucket.performanceSummary.weakConcepts[0].misses, 2);
  assert.equal(bucket.performanceSummary.weakConcepts[0].skillTag, "grammar:preterite-ir");

  // Passing a fresh question with the same skillTag clears the weak concept.
  bucket = applyGradedOutcome(bucket, {
    id: "p1", success: true, questionLevel: "A2", mode: "lesson",
    concept: "Ayer fui al parque", skillTag: "grammar:preterite-ir",
  }, "A2");
  assert.equal(bucket.performanceSummary.weakConcepts.length, 0);
  assert.ok(bucket.performanceSummary.ewmaAccuracy > 0 && bucket.performanceSummary.ewmaAccuracy < 1);
});

test("a settled learner's below-level slip costs no more than the steady K", () => {
  const rating = scoreToElo(50); // settled B1
  const settled = { elo: { rating, scaleVersion: 4, rd: 40, totalGraded: 200, updatedAt: "2026-10-01T00:00:00.000Z" } };
  const fresh = { elo: { rating, scaleVersion: 4, rd: 120, totalGraded: 0, updatedAt: "2026-10-01T00:00:00.000Z" } };
  const now = "2026-10-02T00:00:00.000Z";
  const steadyLoss = -eloDelta({ rating, questionLevel: "A1", success: false });
  const settledNext = applyGradedOutcome(settled, { id: "s", questionLevel: "A1", success: false, mode: "repair" }, "B1", now);
  const freshNext = applyGradedOutcome(fresh, { id: "f", questionLevel: "A1", success: false, mode: "repair" }, "B1", now);
  const settledLoss = rating - settledNext.elo.rating;
  const freshLoss = rating - freshNext.elo.rating;
  assert.ok(Math.abs(settledLoss - steadyLoss) < 1e-9, `${settledLoss} vs ${steadyLoss}`);
  assert.ok(freshLoss > settledLoss * 1.5);
});

// ---- "Your skills" (learner-facing skill profile) ----------------------------

function practiceSkills(plan, rounds, { start = 32, rd = 120 } = {}) {
  let bucket = { elo: { rating: scoreToElo(start), scaleVersion: 4, rd, totalGraded: 0, updatedAt: "2026-10-01T00:00:00.000Z" } };
  let clock = Date.parse("2026-10-01T00:00:00.000Z");
  for (let round = 0; round < rounds; round += 1) {
    for (const { mode, pattern, support = "independent" } of plan) {
      clock += 60000;
      bucket = applyGradedOutcome(bucket, {
        id: `${mode}-${round}`, mode, support, questionLevel: "A2",
        success: pattern[round % pattern.length],
      }, "A2", new Date(clock).toISOString());
    }
  }
  return { learningIntelligence: { es: bucket } };
}
const bySkill = (profile) => Object.fromEntries(profile.map((entry) => [entry.skill, entry]));

test("day one: all five skills show at the learner's starting proficiency, untagged", () => {
  const profile = skillDisplayProfileForUser({ proficiencyPlacements: { es: "B1" } }, "es");
  assert.deepEqual(profile.map((entry) => entry.skill), ["speaking", "grammar", "vocabulary", "comprehension", "pronunciation"]);
  assert.ok(profile.every((entry) => entry.level === "B1" && entry.signal === null && entry.count === 0));
  // A brand-new learner with no placement starts at the very beginning.
  const fresh = skillDisplayProfileForUser({ onboarding: { completed: true } }, "es");
  assert.ok(fresh.every((entry) => entry.level === "Pre-A1" && entry.signal === null));
});

test("a clear gap between skills shows a Strength and a Focus area", () => {
  const user = practiceSkills([
    { mode: "reading", pattern: [true] },
    { mode: "tutor", pattern: [false] },
  ], 8);
  const profile = bySkill(skillDisplayProfileForUser(user, "es"));
  assert.equal(profile.comprehension.signal, "strength");
  assert.equal(profile.speaking.signal, "focus");
  assert.equal(profile.grammar.signal, null, "unpracticed skills stay untagged");
  assert.equal(profile.grammar.level, practiceLevelForElo(eloForUser(user, "es")));
});

test("equal skills are not tagged, even when the overall Score lags behind", () => {
  // Both skills ~67% right on A2 questions: well above what a fresh A2 rating
  // predicts, so every raw offset drifts up together — no skill is ahead.
  const user = practiceSkills([
    { mode: "flashcards", pattern: [true, true, false] },
    { mode: "tutor", pattern: [true, false, true] },
    { mode: "reading", pattern: [false, true, true] },
  ], 30);
  assert.ok(skillDisplayProfileForUser(user, "es").every((entry) => entry.signal === null));
});

test("one practiced skill alone is never tagged — there is nothing to compare", () => {
  const user = practiceSkills([{ mode: "flashcards", pattern: [true] }], 30);
  assert.ok(skillDisplayProfileForUser(user, "es").every((entry) => entry.signal === null));
});

test("always-modeled phonics is not marked as a focus area for the same results", () => {
  const user = practiceSkills([
    { mode: "phonics", pattern: [true, true, false], support: "modeled" },
    { mode: "flashcards", pattern: [true, false, true] },
    { mode: "tutor", pattern: [false, true, true] },
  ], 30);
  assert.equal(bySkill(skillDisplayProfileForUser(user, "es")).pronunciation.signal, null);
});

test("a skill offset moves with that skill's own result, even while the Score calibrates", () => {
  // Old math stored the offset as (skill step − overall step); while the
  // overall step was larger (calibration) a correct answer LOWERED the skill.
  const fresh = { elo: { rating: scoreToElo(32), scaleVersion: 4, rd: 200, totalGraded: 0 } };
  const right = applyGradedOutcome(fresh, { id: "r", mode: "tutor", success: true, questionLevel: "B2" }, "A2");
  const wrong = applyGradedOutcome(fresh, { id: "w", mode: "tutor", success: false, questionLevel: "A1" }, "A2");
  assert.ok(right.elo.skills.speaking.offset > 0);
  assert.ok(wrong.elo.skills.speaking.offset < 0);
});

test("stored skill entries without the new statistics read untagged, not broken", () => {
  const legacy = { learningIntelligence: { es: { elo: { rating: scoreToElo(40), scaleVersion: 4, skills: {
    speaking: { offset: -60, count: 30 }, vocabulary: { offset: 70, count: 30 },
  } } } } };
  const profile = skillDisplayProfileForUser(legacy, "es");
  assert.ok(profile.every((entry) => entry.signal === null && entry.level === "A2"));
});

const atRating = (rating, skills) => ({ learningIntelligence: { es: { elo: { rating, scaleVersion: 4, ...(skills ? { skills } : {}) } } } });
const answered = (offset) => ({ offset, count: 30, n: 20, surprise: 0, variance: 4 });

test("the exact Score always agrees with the whole number on screen", () => {
  for (let rating = 800; rating <= 2200; rating += 3.7) {
    const user = atRating(rating), exact = exactScoreForUser(user, "es");
    assert.equal(Math.floor(exact + 1e-8), eloForUser(user, "es"));
  }
  assert.equal(exactScoreForUser(atRating(2200), "es"), 100);
  assert.equal(exactScoreForUser(atRating(800), "es"), 0);
});

test("skill arcs start where the Score is and move with each skill's own answers", () => {
  const [floor] = SCORE_LEVEL_BANDS.B1;
  const middle = 800 + (floor + 7) * 14; // halfway from B1 to B2
  const untouched = skillDisplayProfileForUser(atRating(middle), "es");
  assert.ok(untouched.every((entry) => entry.level === "B1" && Math.abs(entry.progress - 0.5) < 1e-9));
  const practiced = bySkill(skillDisplayProfileForUser(atRating(middle, { speaking: answered(28), vocabulary: answered(-28) }), "es"));
  assert.ok(practiced.speaking.progress > 0.5);
  assert.ok(practiced.vocabulary.progress < 0.5);
  assert.equal(practiced.grammar.progress, untouched[1].progress);
});

test("a skill arc is only full at the top of the Score", () => {
  const nearlyB2 = 800 + (SCORE_LEVEL_BANDS.B1[1] + 0.9) * 14;
  const ahead = bySkill(skillDisplayProfileForUser(atRating(nearlyB2, { speaking: answered(120), vocabulary: answered(-120) }), "es"));
  assert.equal(ahead.speaking.level, "B1");
  assert.ok(ahead.speaking.progress < 1);
  assert.ok(ahead.vocabulary.progress < 0.5);
  assert.ok(skillDisplayProfileForUser(atRating(2200, { speaking: answered(-60), vocabulary: answered(60) }), "es")
    .every((entry) => entry.level === "C2" && entry.progress === 1));
});
