// src/hooks/useRepairLessonStore.js
//
// Points earned inside the open repair lesson. A repair lesson isn't on the
// learning path, so it has no saved lesson record to count them in; without
// this count its goal could never be reached and the repair never finished.
import { create } from "zustand";
import { addRepairLessonXp, startRepairLesson } from "../utils/lessonProgress";

const STORAGE_KEY = "repairLessonProgress";

function readSaved() {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) || "null");
  } catch {
    return null;
  }
}

const useRepairLessonStore = create((set, get) => {
  const save = (progress) => {
    if (progress === get().progress) return;
    set({ progress });
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // The count still works until the page closes.
    }
  };
  return {
    // { npub, lessonId, earnedXp, attemptIds, finished }
    progress: readSaved(),
    start: (lesson) => save(startRepairLesson(get().progress, lesson)),
    addXp: (award) => save(addRepairLessonXp(get().progress, award)),
    finish: () =>
      get().progress && save({ ...get().progress, finished: true }),
    reset: () => save(null),
  };
});

export default useRepairLessonStore;
