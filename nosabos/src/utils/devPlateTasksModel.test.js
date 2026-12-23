import assert from "node:assert/strict";
import test from "node:test";
import { finishedTasksPatch } from "./devPlateTasksModel.js";

const today = {
  langKey: "es",
  dayKey: "2026-12-23",
  fields: { review: "cards", speak: "speak", goal: "goals" },
};

test("a finished task reaches its target and keeps other days", () => {
  const user = {
    progress: { cards: { es: { "2026-12-22": 4, "2026-12-23": 2 } } },
  };
  const { days, bucket } = finishedTasksPatch(
    user,
    [
      { kind: "review", target: 5 },
      { kind: "speak", target: 1 },
    ],
    today,
  );
  assert.deepEqual(days, {
    cards: { "2026-12-22": 4, "2026-12-23": 5 },
    speak: { "2026-12-23": 1 },
  });
  assert.equal(bucket, null);
});

test("extra practice is never lowered to the target", () => {
  const user = { progress: { cards: { es: { "2026-12-23": 9 } } } };
  const { days } = finishedTasksPatch(
    user,
    [{ kind: "review", target: 5 }],
    today,
  );
  assert.equal(days.cards["2026-12-23"], 9);
});

test("today's goal finishes every step, an older one is left alone", () => {
  const goal = (dayKey) => ({
    learningIntelligence: {
      es: { dailyGoal: { blueprint: { dayKey, mode: "tutor" } } },
    },
  });
  const run = (dayKey) =>
    finishedTasksPatch(goal(dayKey), [{ kind: "goal", target: 1 }], today);
  const { bucket, days } = run("2026-12-23");
  assert.equal(bucket.dailyGoal.completed, true);
  assert.deepEqual(bucket.dailyGoal.modeProgress, { tutor: 25 });
  assert.equal(days.goals["2026-12-23"], 1);
  assert.equal(run("2026-12-20").bucket, null);
});
