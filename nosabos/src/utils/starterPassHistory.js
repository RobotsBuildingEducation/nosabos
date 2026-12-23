import {
  DAILY_QUEST_FLASHCARD_TARGET_DEFAULT,
  DAILY_QUEST_FLASHCARD_TARGET_MIN,
} from "./dailyQuestTargets.js";

// Past this, the app asks for a membership.
export const FREE_XP_LIMIT = 300;

// The least each Today's Focus task has asked for on any day.
const PAST_TASK_TARGETS = {
  flashcardDailyActivity: DAILY_QUEST_FLASHCARD_TARGET_MIN,
  lessonDailyActivity: 1,
  speakDailyActivity: 1,
  conversationDailyActivity: 4,
  phonicsDailyActivity: 3,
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

// Whether an account already did, before Guest Passes existed, what earns a new
// learner their free days. Someone waiting at the paywall counts too: they can
// no longer open a task. Today's own tasks are judged by today's targets.
export function hasEarnedStarterBefore({ progress, xp = 0, todayKey }) {
  return (
    Number(xp) >= FREE_XP_LIMIT ||
    hasFinishedPastTask(progress || {}, todayKey) ||
    hasFinishedCourseWork(progress || {})
  );
}
