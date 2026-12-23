import { goalModesFor, goalModeTarget } from "./learningIntelligenceModel.js";
import { pruneDayEntries } from "./userDataSchema.js";

// What a user document needs for these tasks to count as done today.
export function finishedTasksPatch(user, courses, { langKey, dayKey, fields }) {
  const days = {};
  let bucket = null;
  courses.forEach(({ kind, target }) => {
    const field = fields[kind];
    if (!field) return;
    const goal = user?.learningIntelligence?.[langKey];
    const blueprint = goal?.dailyGoal?.blueprint;
    // The goal task counts its own steps instead of a daily number.
    const modes =
      kind === "goal" && blueprint?.dayKey === dayKey
        ? goalModesFor(blueprint)
        : [];
    const entries = pruneDayEntries(user?.progress?.[field]?.[langKey], dayKey);
    days[field] = {
      ...entries,
      [dayKey]: Math.max(
        Number(entries[dayKey]) || 0,
        modes.length ? 1 : target,
      ),
    };
    if (modes.length) {
      bucket = {
        ...goal,
        dailyGoal: {
          ...goal.dailyGoal,
          completed: true,
          modeProgress: Object.fromEntries(
            modes.map((mode) => [mode, goalModeTarget(mode)]),
          ),
        },
      };
    }
  });
  return { days, bucket };
}
