import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Buffer } from "node:buffer";
import * as progress from "./lessonProgress.js";
import * as model from "./learningIntelligenceModel.js";
import { applyUserGradedOutcome } from "./performanceEloModel.js";
import * as pet from "./dailyGoalPet.js";
import * as schema from "./userDataSchema.js";

// Exercise the real XP transaction with an isolated, serialized Firestore boundary.
let records, localUser, focus, failWrite, loseAcknowledgement;
let queue = Promise.resolve();
const clone = (value) => structuredClone(value);
const merge = (a, b) => {
  for (const [key, value] of Object.entries(b)) a[key] = value && typeof value === "object" && !Array.isArray(value) ? merge(a[key] || {}, value) : clone(value);
  return a;
};
const setPath = (object, path, value) => {
  const parts = path.split(".");
  let parent = object;
  for (const part of parts.slice(0, -1)) parent = parent[part] ||= {};
  parent[parts.at(-1)] = clone(value);
};
const firestore = {
  doc: (_db, ...parts) => parts.join("/"),
  serverTimestamp: () => "test-timestamp",
  runTransaction: (_db, fn) => {
    const task = queue.then(async () => {
      const draft = clone(records);
      await fn({
        get: async (ref) => ({ exists: () => Boolean(draft[ref]), data: () => clone(draft[ref]) }),
        set: (ref, data) => { draft[ref] = merge(draft[ref] || {}, data); },
        update: (ref, data) => { for (const [path, value] of Object.entries(data)) setPath(draft[ref], path, value); },
      });
      if (failWrite) throw new Error("Test write rejected");
      records = draft;
      if (loseAcknowledgement) throw new Error("Connection lost after commit");
    });
    queue = task.catch(() => {});
    return task;
  },
};
const store = { getState: () => ({ user: localUser, patchUser: (patch) => { localUser = { ...localUser, ...patch }; } }) };
globalThis.__goalXpTest = { applyUserGradedOutcome, progress, model, pet, schema, firestore, store, getFocus: () => focus };
const imports = {
  "./performanceEloModel": "const { applyUserGradedOutcome } = globalThis.__goalXpTest;",
  "./lessonProgress": "const { nextGoalPreparationXp, getGoalPreparationXp } = globalThis.__goalXpTest.progress;",
  "./learningIntelligenceModel": "const { practiceXpAttribution } = globalThis.__goalXpTest.model;",
  "./learningIntelligence": "const currentGoalFocus = globalThis.__goalXpTest.getFocus;",
  "../hooks/useRepairFocusStore": "const currentRepairFocus = () => null;",
  "firebase/firestore": "const { doc, runTransaction, serverTimestamp } = globalThis.__goalXpTest.firestore;",
  "../firebaseResources/firebaseResources": "const database = {};",
  "../hooks/useUserStore": "const useUserStore = globalThis.__goalXpTest.store;",
  "./dailyGoalPet": "const { DAILY_GOAL_PET_HEALTH_GAIN, applyDailyGoalPetDelta, buildDailyGoalResetFields, getConfiguredDailyGoalXp, getDailyGoalPetHealth, getEffectiveDailyGoalXp, hasDailyGoalResetExpired } = globalThis.__goalXpTest.pet;",
  "./dailyPlate": 'const PLATE_XP_SOURCE_FIELDS = { lesson: "lessonDailyActivity" };',
  "./userDataSchema": "const { buildDailyXpRecent, getLocalCalendarDayKey, getNextGoalSummary, monthKeyFromDayKey, pruneDayEntries } = globalThis.__goalXpTest.schema;",
};
let source = await readFile(new URL("./utils.js", import.meta.url), "utf8");
source = source.replace(/import\s+[\s\S]*?from\s+"([^"]+)";/g, (_match, specifier) => {
  assert.ok(imports[specifier], `Explicit test boundary: ${specifier}`);
  return imports[specifier];
});
const { awardXp } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
function reset() {
  const dayKey = schema.getLocalCalendarDayKey(new Date());
  const blueprint = { goalId: "coffee", dayKey, mode: "lesson" };
  focus = { npub: "learner", targetLang: "en", blueprint };
  const user = { local_npub: "learner", dailyGoalXp: 1000, dailyResetAt: new Date(Date.now() + 86400000).toISOString(), progress: { targetLang: "en", languageXp: { en: 0 } }, learningIntelligence: { en: { activeGoal: { id: "coffee", status: "active" }, dailyGoal: { blueprint, completed: false } } } };
  records = { "users/learner": user };
  localUser = clone(user); failWrite = false; loseAcknowledgement = false;
  return { skillTreeLessonId: `goal-coffee-${dayKey}` };
}
test("Goal XP is atomic, shared across exercises, and isolated from curriculum completion", async () => {
  const options = reset();
  await awardXp("learner", 5, "en", options);
  assert.equal(localUser.learningIntelligence.en.dailyGoal.preparationXp, 5);
  await Promise.all([awardXp("learner", 7, "en", options), awardXp("learner", 6, "en", options)]);
  assert.equal(records["users/learner"].learningIntelligence.en.dailyGoal.preparationXp, 18);
  assert.equal(localUser.learningIntelligence.en.dailyGoal.preparationXp, 18);
  assert.equal(records["users/learner"].learningIntelligence.en.dailyGoal.completed, false);
  assert.equal(localUser.progress.goalDailyActivity, undefined);
  assert.equal(localUser.progress.languageLessons, undefined);
  assert.ok(!Object.keys(records).some((key) => key.includes("languageLessons")));
  localUser = clone(records["users/learner"]); // Reload sees the same counter.
  assert.equal(progress.getGoalPreparationXp(localUser.learningIntelligence.en, focus.blueprint), 18);
  await awardXp("learner", 4, "en", { source: "speak" });
  assert.equal(localUser.learningIntelligence.en.dailyGoal.preparationXp, 18);
});
test("failed writes and replaced goals cannot gain preparation progress", async () => {
  const options = reset();
  failWrite = true;
  await assert.rejects(awardXp("learner", 5, "en", options), /rejected/);
  assert.equal(localUser.learningIntelligence.en.dailyGoal.preparationXp, undefined);
  failWrite = false;
  records["users/learner"].learningIntelligence.en.activeGoal.id = "replacement";
  await awardXp("learner", 5, "en", options);
  assert.equal(records["users/learner"].learningIntelligence.en.dailyGoal.preparationXp, undefined);
});

test("awardXp replaces pruned maps via update so old keys are removed from Firestore", async () => {
  reset();
  const todayKey = schema.getLocalCalendarDayKey(new Date());
  const oldDayKey = schema.shiftDayKey(todayKey, -30);
  const receipts = Object.fromEntries(
    Array.from({ length: 105 }, (_, i) => [
      `receipt-${String(i).padStart(3, "0")}`,
      `2026-01-01T00:${String(Math.floor(i / 60)).padStart(2, "0")}:${String(i % 60).padStart(2, "0")}.000Z`,
    ]),
  );
  records["users/learner"].dailyXpRecent = { [oldDayKey]: 50, [todayKey]: 10 };
  records["users/learner"].xpAwardReceipts = receipts;
  records["users/learner"].progress.lessonDailyActivity = { en: { [oldDayKey]: 3, [todayKey]: 1 } };

  await awardXp("learner", 10, "en", { source: "lesson", idempotencyKey: "receipt-new" });

  const persisted = records["users/learner"];
  assert.equal(persisted.dailyXpRecent[oldDayKey], undefined);
  assert.equal(persisted.dailyXpRecent[todayKey], 10);
  assert.equal(persisted.progress.lessonDailyActivity.en[oldDayKey], undefined);
  assert.equal(persisted.progress.lessonDailyActivity.en[todayKey], 2);
  assert.equal(Object.keys(persisted.xpAwardReceipts).length, 100);
  assert.ok(persisted.xpAwardReceipts["receipt-new"]);
  assert.equal(persisted.xpAwardReceipts["receipt-000"], undefined);
});

test("a failed lesson save can be retried concurrently and after a lost acknowledgement without repeating XP or Elo", async () => {
  const options = { ...reset(), lessonAttemptId: "exercise-1", gradedOutcome: { questionLevel: "A1", mode: "grammar" } };
  const save = () => awardXp("learner", 6, "en", options);
  failWrite = true;
  await assert.rejects(save(), /rejected/);
  assert.equal(records["users/learner"].xp, undefined);
  assert.equal(records["users/learner"].learningIntelligence.en.elo, undefined);
  assert.equal(records["users/learner/lessonAwardReceipts/exercise-1"], undefined);

  failWrite = false;
  loseAcknowledgement = true;
  await assert.rejects(save(), /after commit/);
  loseAcknowledgement = false;
  const receipts = await Promise.all([save(), save()]);
  for (const receipt of receipts) {
    assert.equal(receipt.amount, 0);
    assert.equal(receipt.previousLessonCredit, 6);
    assert.equal(receipt.duplicate, true);
  }
  const user = records["users/learner"];
  assert.equal(user.xp, 6);
  assert.equal(user.learningIntelligence.en.elo.totalGraded, 1);
  assert.equal(user.learningIntelligence.en.performanceSummary.byLevel.A1.correct, 1);
  assert.equal(user.learningIntelligence.en.dailyGoal.preparationXp, 6);
  assert.equal(localUser.xp, 6);
  assert.equal(localUser.progress.languageXp.en, 6);
  assert.equal(localUser.learningIntelligence.en.elo.rating, user.learningIntelligence.en.elo.rating);
  assert.equal(localUser.learningIntelligence.en.dailyGoal.preparationXp, 6);
  const second = { ...options, lessonAttemptId: "exercise-2" };
  const concurrent = await Promise.all([awardXp("learner", 5, "en", second), awardXp("learner", 5, "en", second)]);
  assert.deepEqual(concurrent.map(receipt => receipt.amount), [5, 0]);
  assert.equal(records["users/learner"].xp, 11);
  assert.equal(records["users/learner"].learningIntelligence.en.elo.totalGraded, 2);
  assert.equal(localUser.learningIntelligence.en.elo.rating, records["users/learner"].learningIntelligence.en.elo.rating);
});

test("awardXp uses the 100 XP UI default when dailyGoalXp is missing, celebrates, heals pet, and backfills dailyGoalXp", async () => {
  reset();
  delete records["users/learner"].dailyGoalXp;
  delete localUser.dailyGoalXp;
  records["users/learner"].dailyGoalPetHealth = 80;
  records["users/learner"].dailyXp = 95;
  const todayKey = schema.getLocalCalendarDayKey(new Date());
  const monthKey = schema.monthKeyFromDayKey(todayKey);

  const result = await awardXp("learner", 10, "en");

  assert.equal(result.dailyGoalXp, 100);
  assert.equal(result.shouldCelebrateGoal, true);
  assert.equal(result.petHealth, 95);
  assert.equal(result.petDelta, pet.DAILY_GOAL_PET_HEALTH_GAIN);
  assert.equal(records["users/learner"].dailyGoalXp, 100);
  assert.equal(records["users/learner"].dailyHasCelebrated, true);
  assert.equal(records["users/learner"].dailyGoalPetHealth, 95);
  assert.equal(records["users/learner"].goalStreakCount, 1);
  assert.equal(records["users/learner"].lastGoalDayKey, todayKey);
  assert.deepEqual(records[`users/learner/xpHistory/${monthKey}`].goalDays, [todayKey]);
  assert.equal(localUser.dailyGoalXp, 100);
  assert.equal(localUser.dailyGoalPetHealth, 95);
});
