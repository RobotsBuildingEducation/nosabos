export function getLessonEarnedXp(lessonProgress) {
  const earnedXp = Number(lessonProgress?.earnedXp);
  return Number.isFinite(earnedXp) ? Math.max(0, earnedXp) : 0;
}

export function getLessonProgressPercent(lessonProgress, xpReward) {
  const goal = Number(xpReward);
  if (!Number.isFinite(goal) || goal <= 0) return 0;

  return Math.min(100, (getLessonEarnedXp(lessonProgress) / goal) * 100);
}

export function hasCompletedLessonXp(lessonProgress, xpReward) {
  const goal = Number(xpReward);
  return (
    Number.isFinite(goal) &&
    goal > 0 &&
    getLessonEarnedXp(lessonProgress) >= goal
  );
}

// Goal lesson work has its own per-goal/day counter. Finishing today's lesson
// does not advance the curriculum or mark the learner's long-term goal achieved.
export function getGoalPreparationXp(bucket, blueprint) {
  const saved = bucket?.dailyGoal?.blueprint;
  if (
    !blueprint ||
    saved?.goalId !== blueprint.goalId ||
    saved?.dayKey !== blueprint.dayKey
  )
    return 0;
  return getLessonEarnedXp({ earnedXp: bucket.dailyGoal.preparationXp });
}

export function nextGoalPreparationXp({
  bucket,
  focus,
  npub,
  targetLang,
  dayKey,
  lessonId,
  amount,
}) {
  const blueprint = focus?.blueprint;
  if (
    !blueprint ||
    focus.npub !== npub ||
    focus.targetLang !== targetLang ||
    blueprint.dayKey !== dayKey ||
    blueprint.mode !== "lesson" ||
    lessonId !== `goal-${blueprint.goalId}-${blueprint.dayKey}` ||
    bucket?.activeGoal?.id !== blueprint.goalId ||
    bucket.activeGoal.status !== "active" ||
    bucket.dailyGoal?.blueprint?.goalId !== blueprint.goalId ||
    bucket.dailyGoal.blueprint.dayKey !== blueprint.dayKey ||
    !Number.isFinite(amount) ||
    amount <= 0
  )
    return null;
  return getGoalPreparationXp(bucket, blueprint) + amount;
}

export function isGoalLessonReady(bucket, lesson) {
  const blueprint = lesson?.goalBlueprint;
  if (!lesson?.isGoal || blueprint?.mode !== "lesson" ||
      lesson.id !== `goal-${blueprint.goalId}-${blueprint.dayKey}` ||
      bucket?.activeGoal?.id !== blueprint.goalId || bucket.activeGoal.status !== "active" ||
      bucket.dailyGoal?.blueprint?.goalId !== blueprint.goalId ||
      bucket.dailyGoal.blueprint.dayKey !== blueprint.dayKey) return false;
  return bucket.dailyGoal.completed === true || hasCompletedLessonXp(
    { earnedXp: getGoalPreparationXp(bucket, blueprint) }, lesson.xpReward,
  );
}

// Repair lessons are practice outside the learning path, so their points are
// counted here per lesson instead of in a saved lesson record. Reopening an
// unfinished lesson keeps its points; a finished one starts over.
export function startRepairLesson(progress, { npub, lessonId }) {
  if (
    progress?.lessonId === lessonId &&
    progress.npub === npub &&
    !progress.finished
  )
    return progress;
  return { npub, lessonId, earnedXp: 0, attemptIds: [], finished: false };
}

export function addRepairLessonXp(
  progress,
  { lessonId, amount, attemptId = "" },
) {
  // Points from any other lesson or mode never move the open repair lesson.
  if (!progress || progress.lessonId !== lessonId || !(Number(amount) > 0))
    return progress;
  // A retried save must not count the same answer twice.
  if (attemptId && progress.attemptIds.includes(attemptId)) return progress;
  return {
    ...progress,
    earnedXp: getLessonEarnedXp(progress) + Number(amount),
    attemptIds: attemptId
      ? [...progress.attemptIds, attemptId]
      : progress.attemptIds,
  };
}

export function getRepairLessonXp(progress, lesson) {
  return progress && progress.lessonId === lesson?.id
    ? getLessonEarnedXp(progress)
    : 0;
}

export function isRepairLessonReady(progress, lesson) {
  return (
    Boolean(lesson?.isRepair && progress) &&
    progress.lessonId === lesson.id &&
    !progress.finished &&
    hasCompletedLessonXp(progress, lesson.xpReward)
  );
}
