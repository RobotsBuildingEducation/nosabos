import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_DAILY_GOAL_XP,
  buildDailyGoalResetFields,
  countMissedDailyGoalWindows,
  getEffectiveDailyGoalXp,
} from "./dailyGoalPet.js";
const now = new Date(2026,9,3,12);
const profile = { dailyGoalXp:100,dailyGoalPetHealth:100,dailyGoalPetLastAccountedDay:"2026-09-30",dailyGoalPetTrackedDay:"2026-10-01",dailyGoalPetStartedFull:true,completedGoalDates:["2026-10-01","2026-10-02"] };
test("healthy-day history only counts finalized, observed days starting and staying at full health", () => {
  const fields=buildDailyGoalResetFields(profile,now);
  assert.deepEqual(fields.dailyGoalPetHealthyDates,["2026-10-01","2026-10-02"]);
  assert.equal(fields.dailyGoalPetTrackedDay,"2026-10-03");
  assert.deepEqual(buildDailyGoalResetFields({...profile,...fields},now).dailyGoalPetHealthyDates,fields.dailyGoalPetHealthyDates);
  for (const patch of [{dailyGoalPetStartedFull:false},{dailyGoalPetTrackedDay:undefined},{dailyGoalPetHealth:90},{completedGoalDates:[]}]) {
    assert.deepEqual(buildDailyGoalResetFields({...profile,...patch},now).dailyGoalPetHealthyDates,[]);
  }
});


test("Score and companion unlocks stay outside the completion transcript", async () => {
  const { SCORE_MILESTONES } = await import("./scoreMilestones.js");
  const { ACHIEVEMENTS } = await import("../achievements/catalog.js");
  const { PET_TYPE_UNLOCK_LEVELS } = await import("./petTypes.js");
  for (const {score} of SCORE_MILESTONES) assert.equal(ACHIEVEMENTS[`piyali_score_landmark_${score}`], undefined);
  for (const pet of Object.keys(PET_TYPE_UNLOCK_LEVELS)) assert.equal(ACHIEVEMENTS[`piyali_pet_${pet}`], undefined);
});

test("healthy days survive goal-history pruning and cannot be regained after a same-day health drop", () => {
  const compact = { ...profile, completedGoalDates:undefined, dailyGoalPetReachedDates:profile.completedGoalDates, lastGoalDayKey:"2026-10-03" };
  assert.deepEqual(buildDailyGoalResetFields(compact,now).dailyGoalPetHealthyDates,["2026-10-01","2026-10-02"]);
  const damaged = buildDailyGoalResetFields({ ...compact, dailyGoalPetTrackedDay:"2026-10-03", dailyGoalPetHealth:90 }, now);
  assert.equal(damaged.dailyGoalPetStartedFull,false);
  const recovered = buildDailyGoalResetFields({ ...compact, ...damaged, dailyGoalPetHealth:100 }, now);
  assert.equal(recovered.dailyGoalPetStartedFull,false);
});

test("dailyGoalPetHealthyDates stays bounded at 400 recent days", () => {
  const manyDates = Array.from({ length: 450 }, (_, index) => {
    const date = new Date(Date.UTC(2025, 0, 1 + index));
    return date.toISOString().slice(0, 10);
  });
  const fields = buildDailyGoalResetFields({ ...profile, dailyGoalPetHealthyDates: manyDates }, now);
  assert.equal(fields.dailyGoalPetHealthyDates.length, 400);
  assert.equal(fields.dailyGoalPetHealthyDates.at(-1), "2026-10-02");
});

test("default dailyGoalXp matches the 100 XP UI fallback without retroactively penalizing unconfigured legacy accounts", () => {
  assert.equal(DEFAULT_DAILY_GOAL_XP, 100);
  assert.equal(getEffectiveDailyGoalXp({}), 100);
  assert.equal(getEffectiveDailyGoalXp({ dailyGoalXp: 0 }), 100);
  assert.equal(getEffectiveDailyGoalXp({ dailyGoalXp: 250 }), 250);

  // Legacy account created 10 days ago with no persisted dailyGoalXp and no
  // accounted day should not lose retroactive pet health on its first load;
  // reset backfills dailyGoalXp: 100 and anchors future days from yesterday.
  const legacy = {
    createdAt: new Date(2026, 8, 23, 12).toISOString(),
    dailyGoalPetHealth: 100,
  };
  assert.equal(countMissedDailyGoalWindows(legacy, now), 0);
  const backfilled = buildDailyGoalResetFields(legacy, now);
  assert.equal(backfilled.dailyGoalXp, 100);
  assert.equal(backfilled.dailyGoalPetHealth, 100);
  assert.equal(backfilled.dailyGoalPetLastAccountedDay, "2026-10-02");

  // Once backfilled, skipping the next two days deducts health normally.
  const twoDaysLater = new Date(2026, 9, 5, 12);
  assert.equal(
    countMissedDailyGoalWindows({ ...legacy, ...backfilled }, twoDaysLater),
    2,
  );
  const afterSkip = buildDailyGoalResetFields(
    { ...legacy, ...backfilled },
    twoDaysLater,
  );
  assert.equal(afterSkip.dailyGoalPetHealth, 80);
});
