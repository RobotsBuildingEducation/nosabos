import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Buffer } from "node:buffer";
import * as progress from "./lessonProgress.js";
import * as model from "./learningIntelligenceModel.js";
import { applyUserGradedOutcome } from "./performanceEloModel.js";
import * as pet from "./dailyGoalPet.js";
import * as schema from "./userDataSchema.js";
import { GRAMMAR_COUNTS } from "../data/grammar/constants.js";
import { CEFR_LEVELS as COURSE_LEVELS } from "../data/flashcards/constants.js";
import { loadGrammarLevel } from "../data/grammar/loader.js";
import { grammarCredit, grammarXp } from "./grammarReview.js";
import { COURSE_PROGRESS_COLLECTION, COURSE_PROGRESS_SCHEMA_VERSION, getCourseLevelStats, isChallengeLesson, normalizeCourseLevel, toCourseLevelKey } from "./courseProgress.js";
import { LESSON_COUNTS, getLessonLevelFromId } from "./cefrProgress.js";

// Exercise the real XP transaction with an isolated, serialized Firestore boundary.
let records, localUser, focus, failWrite, loseAcknowledgement;
let queue = Promise.resolve();
const clone = (value) => structuredClone(value);
const merge = (a, b) => {
  for (const [key, value] of Object.entries(b)) {
    if (value?.deleteField) delete a[key];
    else if (value?.incrementBy) a[key] = (a[key] || 0) + value.incrementBy;
    else a[key] = value && typeof value === "object" && !Array.isArray(value) ? merge(a[key] || {}, value) : clone(value);
  }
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
      let hasWritten = false;
      const result = await fn({
        get: async (ref) => {
          assert.ok(!hasWritten, "Firestore needs every read before the first write");
          return { exists: () => Boolean(draft[ref]), data: () => clone(draft[ref]) };
        },
        set: (ref, data) => { hasWritten = true; draft[ref] = merge(draft[ref] || {}, data); },
        update: (ref, data) => { hasWritten = true; for (const [path, value] of Object.entries(data)) setPath(draft[ref], path, value); },
      });
      if (failWrite) throw new Error("Test write rejected");
      records = draft;
      if (loseAcknowledgement) throw new Error("Connection lost after commit");
      return result;
    });
    queue = task.catch(() => {});
    return task;
  },
};
const store = { getState: () => ({ user: localUser, patchUser: (patch) => { localUser = { ...localUser, ...patch }; } }) };
let repairLesson = null;
const repairLessonStore = { getState: () => ({ addXp: award => { repairLesson = progress.addRepairLessonXp(repairLesson, award); } }) };
globalThis.__goalXpTest = { repairLessonStore, applyUserGradedOutcome, progress, model, pet, schema, firestore, store, getFocus: () => focus };
const imports = {
  "./performanceEloModel": "const { applyUserGradedOutcome } = globalThis.__goalXpTest;",
  "./lessonProgress": "const { nextGoalPreparationXp, getGoalPreparationXp } = globalThis.__goalXpTest.progress;",
  "./learningIntelligenceModel": "const { practiceXpAttribution } = globalThis.__goalXpTest.model;",
  "./learningIntelligence": "const currentGoalFocus = globalThis.__goalXpTest.getFocus;",
  "../hooks/useRepairFocusStore": "const currentRepairFocus = () => null;",
  "../hooks/useRepairLessonStore": "const useRepairLessonStore = globalThis.__goalXpTest.repairLessonStore;",
  "firebase/firestore": "const { doc, runTransaction, serverTimestamp } = globalThis.__goalXpTest.firestore;",
  "../firebaseResources/firebaseResources": "const database = {};",
  "../hooks/useUserStore": "const useUserStore = globalThis.__goalXpTest.store;",
  "./dailyGoalPet": "const { DAILY_GOAL_PET_HEALTH_GAIN, applyDailyGoalPetDelta, buildDailyGoalResetFields, getConfiguredDailyGoalXp, getDailyGoalPetHealth, getEffectiveDailyGoalXp, hasDailyGoalResetExpired } = globalThis.__goalXpTest.pet;",
  "./dailyPlate": 'const PLATE_XP_SOURCE_FIELDS = { lesson: "lessonDailyActivity", grammar: "grammarDailyActivity" };',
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
// App.jsx's real Grammar save, with the windows around it replaced.
async function grammarSave(screen = {}) {
  const app = await readFile(new URL("../App.jsx", import.meta.url), "utf8");
  const callback = app.slice(app.indexOf("  const persistGrammarReview ="), app.indexOf("  const persistFlashcardReview ="));
  const scheduler = (await readFile(new URL("./flashcardReview.js", import.meta.url), "utf8"))
    .replace(/import\s+[\s\S]*?from\s+"[^"]+";/g, "");
  const scheduling = await import(`data:text/javascript;base64,${Buffer.from(scheduler).toString("base64")}`);
  const dependencies = {
    ...firestore, awardXp, database: {}, useUserStore: store, patchUser: store.getState().patchUser,
    increment: incrementBy => ({ incrementBy }), useCallback: fn => fn, resolveNpub: () => "learner",
    resolvedTargetLang: "es", hasGrammarDeck: lang => lang === "es", GRAMMAR_COUNTS,
    COURSE_PROGRESS_COLLECTION, COURSE_PROGRESS_SCHEMA_VERSION, toCourseLevelKey,
    buildFlashcardReviewUpdate: scheduling.buildFlashcardReviewUpdate,
    grammarCredit, grammarXp, getLocalDayKey: schema.getLocalCalendarDayKey,
    pruneDayEntries: schema.pruneDayEntries, COURSE_LEVELS, getCourseLevelStats,
    shownGrammarLevelRef: { current: "Pre-A1" }, wasCelebrationShown: () => false, setFinishedGrammarLevel() {},
    ...screen,
  };
  const save = Function(...Object.keys(dependencies), callback + "\nreturn persistGrammarReview;")(...Object.values(dependencies));
  return { save, scheduling };
}

test("Grammar saves XP, daily credit and distinct sentences together, isolated from Vocabulary", async () => {
  reset();
  focus = null;
  const { save, scheduling } = await grammarSave();
  const { getSchedulerRatingOptions, applyImplicitSrsSignal } = scheduling;
  const cards = await loadGrammarLevel("es", "Pre-A1");
  const review = (i, attemptId, correct = true) => save({
    card: cards[i], sentence: cards[i].sentence, attemptId, correct, rating: correct ? "easy" : "again",
  });
  const record = i => "users/learner/languageGrammarCards/es_" + cards[i].id;
  const path = record(0);
  const summary = "users/learner/courseProgress/es";
  failWrite = true;
  await assert.rejects(review(0, "first"), /rejected/);
  assert.equal(records[path], undefined);
  assert.equal(records["users/learner"].progress.grammarDailyActivity, undefined);
  failWrite = false;
  await review(0, "first");
  await review(0, "first");
  assert.equal(records[path].reviewCount, 1);
  assert.equal(records[path].collected, true);
  await review(1, "miss", false);
  await review(1, "miss", false);
  await review(2, "third");
  assert.equal(records[record(1)].collected, false);
  assert.equal(records[summary].grammar.levels.pre_a1.completed, 2);
  const day = schema.getLocalCalendarDayKey(new Date());
  assert.equal(localUser.progress.grammarDailyActivity.es[day], 3);
  await Promise.all([review(1, "fourth"), review(3, "fifth")]);
  assert.equal(records[path].reviewCount, 1);
  assert.equal(records[record(1)].reviewCount, 2);
  assert.equal(records[path].collected, true);
  assert.equal(records[summary].grammar.levels[toCourseLevelKey("Pre-A1")].completed, 4);
  assert.equal(records[summary].flashcards, undefined);
  const { progress } = records["users/learner"];
  assert.equal(progress.grammarDailyActivity.es[day], 5);
  assert.equal(progress.languageXp.es, 20);
  assert.equal(progress.flashcardDailyActivity, undefined);
  assert.ok(!Object.keys(records).some(key => key.includes("languageFlashcards")));

  const bridge = await readFile(new URL("./grammarMemoryBridge.js", import.meta.url), "utf8");
  const signal = Function("database", "doc", "runTransaction", "applyImplicitSrsSignal",
    bridge.slice(bridge.indexOf("async function signalGrammarExercise")) + "\nreturn signalGrammarExercise;"
  )({}, firestore.doc, firestore.runTransaction, applyImplicitSrsSignal);
  const sibling = clone(records[path]);
  const now = new Date();
  await signal("learner", cards[5], "slip", now);
  assert.equal(records[record(5)].nextReviewAt, now.toISOString());
  assert.equal(records[record(5)].reviewCount, undefined);
  assert.deepEqual(records[path], sibling);
  assert.equal(records["users/learner"].progress.grammarDailyActivity.es[day], 5);
  const preview = getSchedulerRatingOptions(records[path], now).find(o => o.rating === "easy");
  await save({ card: cards[0], correct: true, attemptId: "preview", rating: "easy", reviewPatch: preview.patch });
  assert.equal(records[path].nextReviewAt, preview.patch.nextReviewAt);
  await signal("learner", cards[0], "slip", new Date(now.getTime() - 1000));
  assert.equal(records[path].nextReviewAt, preview.patch.nextReviewAt, "late help respects a newer rating");
  await signal("learner", cards[0], "slip", new Date(now.getTime() + 1000));
  assert.equal(records[path].reviewCount, 2);
  assert.equal(records[path].collected, true);
  assert.equal(records[path].nextReviewAt, new Date(now.getTime() + 1000).toISOString());
});

test("collecting a Grammar level's last card queues its celebration once, ahead of the daily goal", async () => {
  const cards = await loadGrammarLevel("es", "Pre-A1");
  const total = GRAMMAR_COUNTS.es["Pre-A1"];
  const play = async ({ collected = total - 1, shownLevel = "Pre-A1", celebrated = [] } = {}) => {
    reset();
    focus = null;
    records["users/learner"].dailyGoalXp = 1;
    records["users/learner/courseProgress/es"] = { grammar: { levels: { pre_a1: { completed: collected } } } };
    const events = [];
    const { save } = await grammarSave({
      shownGrammarLevelRef: { current: shownLevel },
      wasCelebrationShown: (level, mode) => celebrated.includes(level + "-" + mode),
      setFinishedGrammarLevel: (data) => events.push(data),
    });
    const answer = { card: cards[0], sentence: cards[0].sentence, attemptId: "last", correct: true, rating: "easy" };
    globalThis.window = { dispatchEvent: (event) => events.push(event.type) };
    try { await save(answer); await save(answer); await save({ ...answer, attemptId: "again" }); }
    finally { delete globalThis.window; }
    return events.filter((event) => event !== "xp:awarded");
  };
  const finished = { level: "Pre-A1", nextLevel: "A1", mode: "grammar", lang: "es", celebration: "grammar-es" };
  assert.deepEqual(await play(), [finished, "daily:goalAchieved"]);
  assert.deepEqual(await play({ collected: total - 2 }), ["daily:goalAchieved"]);
  assert.deepEqual(await play({ celebrated: ["Pre-A1-grammar-es"] }), ["daily:goalAchieved"]);
  assert.deepEqual(await play({ celebrated: ["Pre-A1-grammar-fr"] }), [finished, "daily:goalAchieved"]);
  assert.deepEqual(await play({ shownLevel: "B1" }), ["daily:goalAchieved"], "an older level in the daily reviews stays quiet");
});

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

// The real completeLesson, saving through the real awardXp above.
const trackingSource = await readFile(new URL("./progressTracking.js", import.meta.url), "utf8");
const declaration = (name) => {
  const start = trackingSource.search(new RegExp(`(async )?function ${name}\\(`));
  assert.ok(start >= 0, name);
  return trackingSource.slice(start, trackingSource.indexOf("\n}\n", start) + 2);
};
const lessonDependencies = {
  ...firestore, database: {}, awardXp, SKILL_STATUS: { COMPLETED: "completed" },
  deleteField: () => ({ deleteField: true }), increment: (incrementBy) => ({ incrementBy }),
  COURSE_PROGRESS_COLLECTION, COURSE_PROGRESS_SCHEMA_VERSION, LESSON_COUNTS,
  getLessonLevelFromId, isChallengeLesson, normalizeCourseLevel, toCourseLevelKey,
};
const completeLesson = Function(...Object.keys(lessonDependencies),
  `${["getLessonCourseLevel", "getCourseSummaryCompletionPatch", "completeLesson"].map(declaration).join("\n")}\nreturn completeLesson;`,
)(...Object.values(lessonDependencies));

const LESSON = "users/learner/languageLessons/en_lesson-a1-1";
const SUMMARY = "users/learner/courseProgress/en";
function startedLesson() {
  reset();
  focus = null;
  Object.assign(records["users/learner"].progress, { currentLesson: "lesson-a1-1", totalXp: 40 });
  records["users/learner"].xp = 40;
  records[LESSON] = { status: "in_progress", earnedXp: 25, lessonStartXp: 3, cefrLevel: "A1" };
  localUser = clone(records["users/learner"]);
}
const finish = (options) => completeLesson("learner", "lesson-a1-1", 25, "en", "A1", options);
async function withoutErrorLog(run) {
  const original = console.error;
  console.error = () => {};
  try { return await run(); } finally { console.error = original; }
}

test("finishing a lesson saves its completion and its XP together", async () => {
  startedLesson();
  const seen = [];
  const award = await finish({ receiptKey: "finish-1", onSaved: () => seen.push(localUser.xp) });

  assert.equal(records[LESSON].status, "completed");
  assert.equal(records[LESSON].lessonStartXp, undefined);
  assert.equal(records[SUMMARY].skillTree.levels.a1.completed, 1);
  assert.equal(records[SUMMARY].finishedQuizzes, undefined, "Only quizzes complete challenges");
  const saved = records["users/learner"];
  assert.equal(saved.xp, 65);
  assert.equal(saved.progress.totalXp, 65);
  assert.equal(saved.progress.currentLesson, null);
  assert.equal(saved.progress.lessonDailyActivity.en[schema.getLocalCalendarDayKey(new Date())], 1);
  assert.equal(award.languageXp, 25);
  assert.equal(localUser.xp, 65);
  assert.deepEqual(seen, [40], "The lesson is marked done before its XP reaches the screen");
});

test("finishing a chapter's quiz is remembered for its challenge", async () => {
  startedLesson();
  await completeLesson("learner", "lesson-a1-11-quiz", 60, "en", "A1", { receiptKey: "quiz-1" });
  assert.deepEqual(records[SUMMARY].finishedQuizzes, { "lesson-a1-11-quiz": true });
});

test("a failed lesson save leaves nothing half done, and a retry completes it", async () => {
  startedLesson();
  let saves = 0;
  const options = { receiptKey: "finish-1", onSaved: () => { saves += 1; } };
  failWrite = true;
  await withoutErrorLog(() => assert.rejects(finish(options), /rejected/));
  assert.equal(records[LESSON].status, "in_progress");
  assert.equal(records[SUMMARY], undefined);
  assert.equal(records["users/learner"].xp, 40);
  assert.equal(localUser.xp, 40);
  assert.equal(saves, 0);

  failWrite = false;
  await finish(options);
  assert.equal(records[LESSON].status, "completed");
  assert.equal(records["users/learner"].xp, 65);
  assert.equal(saves, 1);
});

test("retrying a lesson that did save, but whose answer was lost, never pays twice", async () => {
  startedLesson();
  let saves = 0;
  const options = { receiptKey: "finish-1", onSaved: () => { saves += 1; } };
  loseAcknowledgement = true;
  await withoutErrorLog(() => assert.rejects(finish(options), /Connection lost/));
  loseAcknowledgement = false;
  assert.equal(localUser.xp, 40);
  assert.equal((await finish(options)).duplicate, true);
  assert.equal(localUser.xp, 65, "The screen catches up with what was saved");
  assert.equal(localUser.progress.lessonDailyActivity.en[schema.getLocalCalendarDayKey(new Date())], 1);
  assert.equal(saves, 1, "The screen still learns that the lesson is done");
  assert.equal(records["users/learner"].xp, 65);
  assert.equal(records[SUMMARY].skillTree.levels.a1.completed, 1);

  // Playing a finished lesson again is a new finish: XP, but no second lesson.
  await finish({ receiptKey: "finish-2" });
  assert.equal(records["users/learner"].xp, 90);
  assert.equal(records[SUMMARY].skillTree.levels.a1.completed, 1);
});

test("the daily goal is still announced only after the lesson is saved", async () => {
  startedLesson();
  records["users/learner"].dailyGoalXp = 20;
  const events = [];
  globalThis.window = { dispatchEvent: (event) => events.push([event.type, records[LESSON].status]) };
  try { await finish({ receiptKey: "finish-1", onSaved: () => events.push(["saved"]) }); }
  finally { delete globalThis.window; }
  assert.deepEqual(events, [["saved"], ["xp:awarded", "completed"], ["daily:goalAchieved", "completed"]]);
});

test("completing a lesson works for accounts saved without a progress record", async () => {
  startedLesson();
  delete records["users/learner"].progress;
  await finish({ receiptKey: "finish-1" });
  assert.equal(records["users/learner"].progress.currentLesson, null);
  assert.equal(records["users/learner"].progress.languageXp.en, 25);
  assert.equal(records[LESSON].status, "completed");
});

test("right answers in a repair lesson finish it, and nothing else does", async () => {
  reset();
  focus = null;
  const lesson = { id: "repair-en-2027-01-01-s1", isRepair: true, xpReward: 10 };
  repairLesson = progress.startRepairLesson(null, { npub: "learner", lessonId: lesson.id });
  const answer = (amount, options) => awardXp("learner", amount, "en", { skillTreeLessonId: lesson.id, ...options });

  await awardXp("learner", 50, "en", { skillTreeLessonId: "lesson-a1-1" });
  await awardXp("learner", 50, "en", "repairLesson");
  assert.equal(progress.getRepairLessonXp(repairLesson, lesson), 0);

  await answer(5, { lessonAttemptId: "one" });
  assert.equal(progress.getRepairLessonXp(repairLesson, lesson), 5);
  assert.equal(progress.isRepairLessonReady(repairLesson, lesson), false);
  await answer(5, { lessonAttemptId: "one" });
  assert.equal(progress.getRepairLessonXp(repairLesson, lesson), 5, "a retried save counts once");

  // The answer was saved but the reply got lost; the retry still has to count.
  loseAcknowledgement = true;
  await assert.rejects(answer(6, { lessonAttemptId: "two" }));
  loseAcknowledgement = false;
  await answer(6, { lessonAttemptId: "two" });
  assert.equal(progress.getRepairLessonXp(repairLesson, lesson), 11);
  assert.equal(progress.isRepairLessonReady(repairLesson, lesson), true);
  assert.equal(Object.keys(records).some(key => key.includes("repair-")), false, "never stored on the learning path");
});

test("a repair lesson keeps its points when reopened and starts over once finished", () => {
  const lesson = { id: "repair-es-2027-01-01-s0", isRepair: true, xpReward: 10 };
  const open = { npub: "learner", lessonId: lesson.id };
  let saved = progress.startRepairLesson(null, open);
  saved = progress.addRepairLessonXp(saved, { lessonId: lesson.id, amount: 6 });
  saved = progress.startRepairLesson(JSON.parse(JSON.stringify(saved)), open);
  assert.equal(progress.getRepairLessonXp(saved, lesson), 6);
  saved = { ...progress.addRepairLessonXp(saved, { lessonId: lesson.id, amount: 6 }), finished: true };
  assert.equal(progress.isRepairLessonReady(saved, lesson), false, "a finished lesson can't finish twice");
  assert.equal(progress.getRepairLessonXp(progress.startRepairLesson(saved, open), lesson), 0);
  assert.equal(progress.getRepairLessonXp(progress.startRepairLesson(saved, { ...open, npub: "someone else" }), lesson), 0);
});

test("the app finishes a repair lesson from its own points", async () => {
  const app = await readFile(new URL("../App.jsx", import.meta.url), "utf8");
  assert.match(app, /repairLessonReady &&\s+!lessonCompletionTriggeredRef\.current\s+\) \{\s+triggerLessonCompletion\("repair_goal"\)/);
  assert.match(app, /if \(enrichedLesson\.isRepair\) \{\s+useRepairLessonStore\s+\.getState\(\)\s+\.start\(/);
});
