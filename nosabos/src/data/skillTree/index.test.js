import test from "node:test";
import assert from "node:assert/strict";

import {
  getLearningPath as getAggregateLearningPath,
} from "../skillTreeData.js";
import {
  getLearningPathCacheStats,
  loadLearningPath,
} from "./index.js";
import { getTargetCurriculumCacheStats } from "./targetCurriculum/load.js";

test("split CEFR loaders preserve the aggregate Spanish curriculum", async () => {
  for (const level of ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"]) {
    assert.deepEqual(
      await loadLearningPath("es", level),
      getAggregateLearningPath("es", level),
    );
  }
});

test("split target-language chunks preserve authored curriculum", async () => {
  for (const [language, level] of [
    ["en", "A1"],
    ["ja", "C1"],
    ["de", "B2"],
  ]) {
    assert.deepEqual(
      await loadLearningPath(language, level),
      getAggregateLearningPath(language, level),
    );
  }
});

test("lazy agenda & locale hydration stays deferred on load and memoizes on access", async () => {
  const units = await loadLearningPath("fr", "A1");
  const sampleLesson = units[0]?.lessons?.[0];
  assert.ok(sampleLesson);

  // Before accessing `.agenda`, it is a lazy getter (not eagerly materialized).
  const beforeDesc = Object.getOwnPropertyDescriptor(sampleLesson, "agenda");
  assert.equal(typeof beforeDesc?.get, "function");
  assert.equal(beforeDesc?.enumerable, true);

  // Accessing `.agenda` materializes the exact canonical agenda and memoizes it.
  const agenda = sampleLesson.agenda;
  assert.ok(Array.isArray(agenda?.items) && agenda.items.length > 0);
  const afterDesc = Object.getOwnPropertyDescriptor(sampleLesson, "agenda");
  assert.equal(afterDesc?.get, undefined);
  assert.strictEqual(sampleLesson.agenda, agenda);
});

test("learning path and target curriculum caches stay bounded across language switches", async () => {
  for (const lang of ["es", "fr", "ja", "de", "ru"]) {
    for (const level of ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"]) {
      await loadLearningPath(lang, level);
    }
  }
  const pathStats = getLearningPathCacheStats();
  const currStats = getTargetCurriculumCacheStats();
  assert.ok(
    pathStats.size <= pathStats.maxEntries,
    `Expected learningPathCache.size (${pathStats.size}) <= ${pathStats.maxEntries}`,
  );
  assert.ok(
    currStats.size <= currStats.maxEntries,
    `Expected curriculumCache.size (${currStats.size}) <= ${currStats.maxEntries}`,
  );
});
