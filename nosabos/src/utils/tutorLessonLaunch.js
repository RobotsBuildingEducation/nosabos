export const TUTOR_LESSON_LAUNCH_MODE = Object.freeze({
  VOICE: "voice",
  RPG_GAME: "rpg_game",
});

export function getTutorLessonLaunchMode(lesson) {
  const modes = Array.isArray(lesson?.modes) ? lesson.modes : [];
  const isGameOnlyModes = modes.length === 1 && modes[0] === "game";
  if (
    lesson?.tutorPurpose === TUTOR_LESSON_LAUNCH_MODE.RPG_GAME ||
    lesson?.isGame === true ||
    (!lesson?.isTutorial && isGameOnlyModes)
  ) {
    return TUTOR_LESSON_LAUNCH_MODE.RPG_GAME;
  }
  return TUTOR_LESSON_LAUNCH_MODE.VOICE;
}

export function resolveTutorPathLevel({
  activeLevel,
  resumeLevel,
  storedLevel,
  hasManualSelection = false,
}) {
  if (hasManualSelection) return activeLevel;
  return resumeLevel || storedLevel || activeLevel;
}
