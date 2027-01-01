import test from "node:test";
import assert from "node:assert/strict";
import {
  hasFinishedTaskBefore,
  isSaveKeyDue,
  isSaveKeyScreen,
  startsSaveKeyPrompt,
} from "./saveKeyPrompt.js";
import { getDailyQuestFlashcardTarget } from "./dailyQuestTargets.js";

const FIRST_DAY = "2026-12-27";
const TODAY = "2026-12-28";
const NOW = new Date("2026-12-28T18:00:00Z").getTime();
const learner = (progress, extra) => ({
  createdAt: "2026-12-26T10:00:00Z",
  local_npub: "npub1test",
  ...extra,
  progress: {
    dailyQuestFirstSeen: true,
    dailyQuestFirstDayKey: FIRST_DAY,
    ...progress,
  },
});
const asks = (progress, extra) =>
  startsSaveKeyPrompt(learner(progress, extra), TODAY, NOW);
const lessonToday = { lessonDailyActivity: { es: { [TODAY]: 1 } } };

test("the first finished task asks, in any mode and on any day", () => {
  assert.equal(asks(lessonToday), true);
  assert.equal(asks({ speakDailyActivity: { es: { [TODAY]: 1 } } }), true);
  assert.equal(asks({ conversationDailyActivity: { ja: { [TODAY]: 4 } } }), true);
  assert.equal(asks({ phonicsDailyActivity: { ja: { [TODAY]: 3 } } }), true);
});

test("a task that is only started does not ask", () => {
  assert.equal(startsSaveKeyPrompt({}, TODAY, NOW), false);
  assert.equal(asks({}), false);
  assert.equal(asks({ conversationDailyActivity: { es: { [TODAY]: 3 } } }), false);
  assert.equal(asks({ phonicsDailyActivity: { es: { [TODAY]: 2 } } }), false);
});

test("the first day asks for five flashcards", () => {
  const cards = (count) =>
    startsSaveKeyPrompt(
      learner({ flashcardDailyActivity: { es: { [FIRST_DAY]: count } } }),
      FIRST_DAY,
      NOW,
    );
  assert.equal(cards(4), false);
  assert.equal(cards(5), true);
});

test("stopping partway on an earlier day does not use up the question", () => {
  const partway = (progress, extra) => asks({ ...lessonToday, ...progress }, extra);
  assert.equal(partway({ flashcardDailyActivity: { es: { [FIRST_DAY]: 4 } } }), true);
  assert.equal(partway({ conversationDailyActivity: { es: { [FIRST_DAY]: 3 } } }), true);
  assert.equal(
    partway(
      { repairDailyActivity: { es: { [FIRST_DAY]: 1 } } },
      { dailyQuestRepair: { es: { [FIRST_DAY]: { target: 2 } } } },
    ),
    true,
  );
});

test("later days ask for that day's own number of flashcards", () => {
  const target = getDailyQuestFlashcardTarget({
    userKey: "npub1test",
    langKey: "es",
    dayKey: TODAY,
  });
  const cards = (count) => asks({ flashcardDailyActivity: { es: { [TODAY]: count } } });
  assert.equal(cards(target - 1), false);
  assert.equal(cards(target), true);
});

test("learners who already finished tasks are not asked", () => {
  assert.equal(asks({ lessonDailyActivity: { es: { [TODAY]: 1 }, fr: { [FIRST_DAY]: 1 } } }), false);
  assert.equal(asks({ ...lessonToday, flashcardDailyActivity: { es: { [FIRST_DAY]: 5 } } }), false);
  assert.equal(asks({ ...lessonToday, phonicsDailyActivity: { es: { [FIRST_DAY]: 3 } } }), false);
  // Back after months: the old days are gone, the account's age is not.
  assert.equal(hasFinishedTaskBefore({ createdAt: "2025-01-01T00:00:00Z" }, TODAY, NOW), true);
  assert.equal(hasFinishedTaskBefore({ createdAt: { toMillis: () => 0 } }, TODAY, NOW), true);
});

test("it is shown once", () => {
  const at = "2026-12-28T18:00:00Z";
  assert.equal(isSaveKeyDue({}), false);
  assert.equal(isSaveKeyDue({ saveKeyPrompt: { dueAt: at } }), true);
  assert.equal(isSaveKeyDue({ saveKeyPrompt: { dueAt: at, shownAt: at } }), false);
  assert.equal(asks(lessonToday, { saveKeyPrompt: { dueAt: at } }), false);
});

test("the window opens by itself on calm screens only", () => {
  const opens = (pathMode, rest) => isSaveKeyScreen({ viewMode: "skillTree", pathMode, ...rest });
  assert.equal(opens("plate"), true);
  assert.equal(opens("alphabet"), true);
  // Conversations: before, during or while pausing a call it waits.
  assert.equal(opens("conversations"), false);
  assert.equal(opens("conversations", { hasEndedCall: true }), true);
  // These end with their own screen, which the window follows.
  for (const mode of ["path", "flashcards", "tutor"])
    assert.equal(opens(mode, { hasEndedCall: true }), false);
  assert.equal(isSaveKeyScreen({ viewMode: "lesson", pathMode: "alphabet" }), false);
});

test("a first Grammar task is due after three cards, even outside Today's Focus", () => {
  for (const firstDay of [TODAY, FIRST_DAY]) {
    const user = learner({ dailyQuestFirstDayKey: firstDay, grammarDailyActivity: { es: { [TODAY]: 2 } } });
    assert.equal(startsSaveKeyPrompt(user, TODAY, NOW), false);
    user.progress.grammarDailyActivity.es[TODAY]++;
    assert.equal(startsSaveKeyPrompt(user, TODAY, NOW), true);
    assert.equal(isSaveKeyScreen({ viewMode: "skillTree", pathMode: "grammar" }), true);
    user.saveKeyPrompt = { dueAt: NOW, shownAt: NOW };
    assert.equal(startsSaveKeyPrompt(user, TODAY, NOW), false);
    assert.equal(isSaveKeyDue(user), false);
  }
});
