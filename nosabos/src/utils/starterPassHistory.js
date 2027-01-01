import {
  DAILY_QUEST_FLASHCARD_TARGET_DEFAULT,
  DAILY_QUEST_FLASHCARD_TARGET_MIN,
} from "./dailyQuestTargets.js";

// Past this, the app asks for a membership.
export const FREE_XP_LIMIT = 300;

// Accounts made since then earn their free days with a whole Today's Focus set.
// Older ones keep the rule they signed up under: any one task.
const FULL_SET_SINCE_MS = Date.parse("2026-12-27T13:00:00Z");

// The least each Today's Focus task has asked for on any day.
const PAST_TASK_TARGETS = {
  flashcardDailyActivity: DAILY_QUEST_FLASHCARD_TARGET_MIN,
  lessonDailyActivity: 1,
  speakDailyActivity: 1,
  conversationDailyActivity: 4,
  phonicsDailyActivity: 3,
  grammarDailyActivity: 3,
  repairDailyActivity: 1,
  goalDailyActivity: 1,
  plateBonusDailyActivity: 1,
};

function hasFinishedPastTask(progress, todayKey) {
  return Object.entries(PAST_TASK_TARGETS).some(([field, target]) =>
    Object.values(progress[field] || {}).some((days) =>
      Object.entries(days || {}).some(
        ([dayKey, count]) => dayKey < todayKey && Number(count) >= target,
      ),
    ),
  );
}

// Days are only kept for two weeks, but the course totals never go away, and a
// lesson or a set of cards is one of the tasks.
function hasFinishedCourseWork(progress) {
  const completed = (summary, mode) =>
    Object.values(summary?.[mode]?.levels || {}).reduce(
      (sum, level) => sum + (Number(level?.completed) || 0),
      0,
    );
  return Object.values(progress.courseProgress || {}).some(
    (summary) =>
      completed(summary, "skillTree") > 0 ||
      completed(summary, "tutor") > 0 ||
      completed(summary, "flashcards") >= DAILY_QUEST_FLASHCARD_TARGET_DEFAULT,
  );
}

const toMs = (value) =>
  typeof value?.toMillis === "function" ? value.toMillis() : Date.parse(value);

// NahuaStory and /links can create an account without a date; finishing setup
// then dates it. An account with no date at all is an old one.
const needsFullSet = (user) =>
  toMs(user?.createdAt || user?.onboarding?.completedAt) >= FULL_SET_SINCE_MS;

// Finishing a set saves the time its bonus was paid, in any course language.
const hasFinishedSet = (progress) =>
  Object.values(progress?.plateBonusDailyActivity || {}).some((days) =>
    Object.values(days || {}).some(Boolean),
  );

// What earns a new learner their free days, and the friend who invited them a
// bonus: a whole Today's Focus set, or one of its tasks for an older account.
export const hasCompletedFocus = ({ user, plate }) =>
  needsFullSet(user)
    ? plate.isCleared || hasFinishedSet(user?.progress)
    : plate.courses.some((course) => course.done);

// Someone waiting at the paywall has earned the free days too: they can no
// longer open a task. So has an older account that did a task or lesson before
// Guest Passes existed. Today's own tasks are judged by today's targets.
export const hasEarnedStarter = ({ user, plate, xp = 0 }) =>
  Number(xp) >= FREE_XP_LIMIT ||
  hasCompletedFocus({ user, plate }) ||
  (!needsFullSet(user) &&
    (hasFinishedPastTask(user?.progress || {}, plate.dayKey) ||
      hasFinishedCourseWork(user?.progress || {})));
