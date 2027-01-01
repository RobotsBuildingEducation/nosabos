import { createContext, useContext, useMemo } from 'react';
import useUserStore from '../../hooks/useUserStore';
import { DEFAULT_TARGET_LANGUAGE, normalizePracticeLanguage } from '../../constants/languages';
import { assessGeneratedQuestionWorth, assessGeneratedQuestionWorths } from '../../utils/questionDifficultyAssessment';
import { createPreparedQuestionConsumer } from './consumer';
import { markObjectiveMissed, markObjectiveShown, pickQuestionFocus, readObjectiveRecord, recentQuestionTexts, rememberQuestion } from './objectives';
export const PreparedLessonContext = createContext(null);
export function usePreparedLessonQuestion(mode, lesson) {
  const ticket = useContext(PreparedLessonContext);
  return useMemo(() => {
    // A reopened lesson can run without a prepared question, so the record is
    // found the same way with or without one.
    const context = () => {
      if (ticket && ticket.context.lesson.id === lesson?.id) return ticket.context;
      const user = useUserStore.getState().user;
      return {
        lesson,
        account: user?.id || user?.local_npub || '',
        targetLang: normalizePracticeLanguage(user?.progress?.targetLang, DEFAULT_TARGET_LANGUAGE)
      };
    };
    const consumer = createPreparedQuestionConsumer(ticket, mode, lesson?.id, {
      getUser: () => useUserStore.getState().user,
      assess: assessGeneratedQuestionWorth,
      assessMany: assessGeneratedQuestionWorths,
      pickFocus: lessonContent => lesson ? pickQuestionFocus({ lesson, mode, lessonContent, record: readObjectiveRecord(context()) }) : null,
      focusShown: focus => markObjectiveShown(context(), focus),
      focusMissed: focus => markObjectiveMissed(context(), focus),
      remember: text => lesson && rememberQuestion(context(), mode, text)
    });
    consumer.previousTexts = () => lesson ? recentQuestionTexts(context(), mode) : [];
    return consumer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticket, mode, lesson?.id]);
}
