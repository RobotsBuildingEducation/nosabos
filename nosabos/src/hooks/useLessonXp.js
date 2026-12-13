import { useCallback, useMemo, useSyncExternalStore } from "react";
import { awardXp } from "../utils/utils";
import { createLessonAward } from "../utils/lessonSubmission.js";

export function useLessonXp({ exercise, npub, targetLang, lessonId, cefrLevel, mode, prompted, worthRef }) {
  const award = useMemo(createLessonAward, [exercise, npub, targetLang]);
  const result = useSyncExternalStore(award.subscribe, award.getResult);
  const saveXp = useCallback((amount) => {
    const gradedOutcome = {
      questionLevel: cefrLevel,
      worth: worthRef.current,
      mode,
      support: prompted ? "prompted" : "independent",
    };
    return award.save((lessonAttemptId) => awardXp(npub, amount, targetLang, {
      skillTreeLessonId: lessonId,
      lessonAttemptId,
      gradedOutcome,
    }));
  }, [award, npub, targetLang, lessonId, cefrLevel, mode, prompted, worthRef]);
  return { ...result, saveXp, retryXp: award.retry };
}
