// When to ask a new learner to save their secret key: right after their first
// finished task, once there is progress worth keeping. Saved on the user as
// saveKeyPrompt: { dueAt, shownAt }.
import { shouldUseFixedFirstQuest } from "./dailyQuestState.js";
import { getDailyQuestFlashcardTarget } from "./dailyQuestTargets.js";
import { RECENT_DAY_RETENTION } from "./userDataSchema.js";

// What finishes a task of each kind, wherever it was done. Conversations and
// Phonics count too, though a new learner's list has neither.
const FINISHED_AT = {
  lessonDailyActivity: () => 1,
  speakDailyActivity: () => 1,
  goalDailyActivity: () => 1,
  conversationDailyActivity: () => 4,
  phonicsDailyActivity: () => 3,
  grammarDailyActivity: () => 3,
  // As many as were asked for that day, so stopping early is not finishing.
  flashcardDailyActivity: (user, langKey, dayKey) =>
    getDailyQuestFlashcardTarget({
      userKey: user.local_npub || user.identity || user.id || "",
      langKey,
      dayKey,
      isFirstSession: shouldUseFixedFirstQuest(user, dayKey),
    }),
  repairDailyActivity: (user, langKey, dayKey) =>
    Math.max(
      1,
      Number(user.dailyQuestRepair?.[langKey]?.[dayKey]?.target) || 1,
    ),
};
const DAY_MS = 24 * 60 * 60 * 1000;

const toMillis = (value) => {
  if (typeof value?.toMillis === "function") return value.toMillis();
  const time = new Date(value ?? NaN).getTime();
  return Number.isFinite(time) ? time : null;
};

const hasFinishedTask = (user, isDay) =>
  Object.entries(FINISHED_AT).some(([field, target]) =>
    Object.entries(user?.progress?.[field] || {}).some(([langKey, days]) =>
      Object.entries(days || {}).some(
        ([day, count]) =>
          isDay(day) && Number(count) >= target(user, langKey, day),
      ),
    ),
  );

// Whether someone finished a task on any day before this one. Older days are
// not kept, so an account from before them counts as having done so.
export function hasFinishedTaskBefore(user, dayKey, now = Date.now()) {
  const createdAt = toMillis(user?.createdAt);
  if (createdAt !== null && now - createdAt >= RECENT_DAY_RETENTION * DAY_MS)
    return true;
  return hasFinishedTask(user, (day) => day < dayKey);
}

// True once a learner has finished their first task, until that is saved.
export function startsSaveKeyPrompt(user, dayKey, now = Date.now()) {
  return (
    !user?.saveKeyPrompt &&
    hasFinishedTask(user, (day) => day === dayKey) &&
    !hasFinishedTaskBefore(user, dayKey, now)
  );
}

export function isSaveKeyDue(user) {
  const prompt = user?.saveKeyPrompt;
  return Boolean(prompt?.dueAt && !prompt.shownAt);
}

// Where the window may open by itself: Today's Focus, and the two modes that end
// without a "task complete" screen for it to follow. In Conversations it waits
// for a call to end, so it never talks over one.
export function isSaveKeyScreen({ viewMode, pathMode, hasEndedCall = false }) {
  if (viewMode !== "skillTree") return false;
  return (
    pathMode === "plate" ||
    pathMode === "grammar" ||
    pathMode === "alphabet" ||
    (pathMode === "conversations" && hasEndedCall)
  );
}
