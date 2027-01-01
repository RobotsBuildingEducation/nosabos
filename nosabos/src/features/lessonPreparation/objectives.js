// The app, not the model, decides which lesson objective each vocabulary or
// grammar question tests. Picks are pure; the record of what was asked is kept
// per learner, language and lesson on this device.
import { getAgendaGoal, getAgendaTargetForms, isReviewLesson } from '../../utils/lessonCurriculum.js';

const QUESTION_MODES = ['vocabulary', 'grammar'];
const STORAGE_KEY = 'lesson-objectives:v1';
const MAX_LESSONS = 40;
const MAX_RECENT = 12;
const RECENT_IN_PROMPT = 6;

const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();
const formKey = value => clean(value).toLocaleLowerCase();
const uniqueForms = values => [...new Map(values.map(clean).filter(Boolean).map(value => [formKey(value), value])).values()];

export function getLessonModeContent(lesson, mode) {
  const content = lesson?.content?.[mode];
  return lesson?.gameReviewContext && content && typeof content === 'object' ? {
    ...content,
    curriculumContext: lesson.gameReviewContext
  } : content;
}

// Review lessons inherit objectives from reading, story and conversation
// lessons. Those are practiced by kind, so nothing on the agenda is unreachable.
const itemModes = item => {
  const modes = (Array.isArray(item?.modes) ? item.modes : []).filter(mode => QUESTION_MODES.includes(mode));
  if (modes.length || !item?.modes?.length) return modes;
  return [item.kind === 'vocabulary' ? 'vocabulary' : 'grammar'];
};

const takeTurnsBySource = objectives => {
  const bySource = new Map();
  objectives.forEach(objective => bySource.set(objective.sourceLessonId, [...(bySource.get(objective.sourceLessonId) || []), objective]));
  const queues = [...bySource.values()];
  const longest = Math.max(0, ...queues.map(queue => queue.length));
  return Array.from({ length: longest }, (_, index) => queues.map(queue => queue[index]).filter(Boolean)).flat();
};

// "lunes, martes, miércoles" is three words to practice. Two parts are often one
// phrase ("la cuenta, por favor"), "enero... diciembre" is a range, and German
// and Polish put a comma inside some phrases.
export const splitWordList = value => {
  const text = clean(value);
  if (/\.{2,}|…|[()?!¿¡;+。？！]|, (dass|żeby|że)(?=\s|$)/.test(text)) return [text];
  const parts = text.replace(/^[^:：,、،]*[:：]\s*/, '').split(/\s*[,、،]\s*/).filter(Boolean);
  return parts.length > 2 ? parts : [text];
};
const itemForms = item => uniqueForms(getAgendaTargetForms(item).flatMap(splitWordList));

const toObjective = item => ({
  key: `${item.sourceLessonId || ''}:${item.sourceAgendaItemId || item.agendaItemId || item.id}`,
  sourceLessonId: item.sourceLessonId || '',
  kind: item.kind || '',
  goal: getAgendaGoal(item),
  forms: itemForms(item).slice(0, 8),
  examples: (Array.isArray(item.targetExamples) ? item.targetExamples : []).slice(0, 2),
  brief: clean(item.activityBrief),
  evidence: clean(item.evidence?.criteria)
});

export function getQuestionObjectives(lesson, mode, lessonContent = getLessonModeContent(lesson, mode)) {
  const context = lessonContent?.curriculumContext;
  if (!QUESTION_MODES.includes(mode) || !context || lesson?.isTutorial || lesson?.isGoal || lesson?.isRepair || lesson?.isGame ||
    lessonContent.isGoal || lessonContent.topic === 'tutorial' || lessonContent.tutorialPracticeLevel) return [];

  // A quiz already has an authored, balanced question plan.
  const plan = lesson?.isFinalQuiz ? context.quizBlueprint?.questionTargets : null;
  if (plan?.length) return plan.map(toObjective);

  const items = (context.agendaItems || []).filter(item => {
    const modes = itemModes(item);
    return !modes.length || modes.includes(mode);
  });
  // Languages without an authored curriculum have one broad objective. Take
  // turns through the lesson's own word list instead.
  if (mode === 'vocabulary' && items.length === 1 && items[0].source === 'target-language-adapter' && lessonContent.focusPoints?.length > 1) {
    return lessonContent.focusPoints.map(clean).filter(Boolean).map(point => ({
      ...toObjective(items[0]),
      key: `${items[0].sourceLessonId || ''}:word:${formKey(point)}`,
      goal: `The practice-language word or phrase that means "${point}"`,
      examples: []
    }));
  }
  const objectives = items.map(toObjective);
  return isReviewLesson(lesson) ? takeTurnsBySource(objectives) : objectives;
}

export const emptyObjectiveRecord = () => ({ asked: {}, words: {}, previous: '', due: [], last: {}, recent: [] });

const leastUsed = (values, count) => values.reduce((best, value) => best === undefined || count(value) < count(best) ? value : best, undefined);

const testedWord = focus => focus.word || focus.forms[0] || '';

/**
 * Choose what the next question tests. `pending` holds questions already chosen
 * but not yet on screen, so preparing one ahead never picks the same thing twice.
 */
export function pickQuestionFocus({ lesson, mode, lessonContent = getLessonModeContent(lesson, mode), record = emptyObjectiveRecord(), pending = [], pendingText = '' }) {
  const objectives = getQuestionObjectives(lesson, mode, lessonContent);
  if (!objectives.length) return null;

  const asked = objective => (record.asked[objective.key] || 0) + pending.filter(focus => focus.key === objective.key).length;
  const lastKey = pending.findLast(focus => focus.mode === mode)?.key || record.last[mode];
  const choices = objectives.length > 1 ? objectives.filter(objective => objective.key !== lastKey) : objectives;
  // Missed objectives come back early in a lesson. A quiz keeps to its plan.
  const due = lesson.isFinalQuiz ? null : choices.find(objective => record.due.includes(objective.key) && !pending.some(focus => focus.key === objective.key));
  // The word just practiced sits out, so back-to-back questions never share one.
  const previous = formKey(pending.length ? testedWord(pending.at(-1)) : record.previous);
  const objective = due || leastUsed(choices, choice => asked(choice) + (!lesson.isFinalQuiz && previous && choice.forms.length === 1 && formKey(choice.forms[0]) === previous ? 0.5 : 0));

  const lessonWords = uniqueForms((lessonContent.curriculumContext.agendaItems || [])
    .filter(item => item.kind === 'vocabulary' && (!objective.sourceLessonId || item.sourceLessonId === objective.sourceLessonId))
    .flatMap(itemForms));
  // A pattern such as "my mom, my dad" should travel across the lesson's words.
  const timesUsed = value => (record.words[formKey(value)] || 0) +
    pending.flatMap(focus => [...focus.forms, focus.word]).filter(used => used && formKey(used) === formKey(value)).length;
  const rested = values => {
    const others = values.filter(value => formKey(value) !== previous);
    return others.length ? others : values;
  };
  // An objective with several words, such as weekdays, takes turns through them
  // too. A pattern borrows from the end of the word list, because vocabulary
  // questions work through the same list from the start.
  const word = objective.forms.length > 1 ? leastUsed(rested(objective.forms), timesUsed) :
    objective.kind === 'vocabulary' || objective.forms.length ? '' : leastUsed([...rested(lessonWords)].reverse(), timesUsed) || '';
  const own = new Set([...objective.forms, word].map(formKey));

  return {
    ...objective,
    mode,
    word,
    // Least practiced first, so spare slots do not always fall to the first word.
    support: lessonWords.filter(value => !own.has(formKey(value))).sort((a, b) => timesUsed(a) - timesUsed(b)).slice(0, 8),
    recent: uniqueForms([...record.recent.filter(entry => QUESTION_MODES.includes(entry.mode)).map(entry => entry.text), pendingText]).slice(-RECENT_IN_PROMPT)
  };
}

export function focusLessonContent(lessonContent, focus) {
  if (!focus || !lessonContent?.curriculumContext) return lessonContent;
  return {
    ...lessonContent,
    // The full list would compete with the one objective chosen for this question.
    focusPoints: undefined,
    curriculumContext: { ...lessonContent.curriculumContext, questionFocus: focus }
  };
}

const TEXT_FIELDS = ['question', 'sentence', 'target', 'audioText', 'answer', 'concept', 'stem'];
const LIST_FIELDS = ['tokens', 'cues', 'left', 'options'];
export function describeQuestion(value) {
  const read = item => {
    if (!item || typeof item !== 'object') return '';
    const text = TEXT_FIELDS.map(field => item[field]).find(entry => typeof entry === 'string' && entry.trim());
    // The sentence or the pairs say more than an instruction or a lone answer.
    const list = LIST_FIELDS.map(field => item[field]).find(entry => Array.isArray(entry) && entry.length);
    const useList = list && (!text || Array.isArray(item.left) || Array.isArray(item.tokens));
    return clean(useList ? list.join(' ') : text).slice(0, 120);
  };
  if (typeof value !== 'string') return read(value);
  const parse = text => {
    try { return JSON.parse(text); } catch { return null; }
  };
  const body = value.replace(/```(?:json)?/g, '');
  for (const candidate of [body.slice(body.indexOf('{'), body.lastIndexOf('}') + 1), ...body.split('\n')]) {
    const text = read(parse(candidate));
    if (text) return text;
  }
  return '';
}

let memory = {};
const storage = () => {
  try { return globalThis.localStorage || null; } catch { return null; }
};
const readAll = () => {
  const store = storage();
  if (!store) return memory;
  try {
    const saved = JSON.parse(store.getItem(STORAGE_KEY) || '{}');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return memory;
  }
};
const recordId = ({ account, targetLang, lesson }) => [account || '', targetLang || '', lesson?.id || ''].join('|');

export function readObjectiveRecord(context) {
  return { ...emptyObjectiveRecord(), ...readAll()[recordId(context)] };
}

function updateRecord(context, change) {
  if (!context?.lesson?.id) return;
  const id = recordId(context);
  const all = { ...readAll(), [id]: { ...change(readObjectiveRecord(context)), at: Date.now() } };
  memory = Object.fromEntries(Object.entries(all).sort(([, a], [, b]) => (b.at || 0) - (a.at || 0)).slice(0, MAX_LESSONS));
  // Practice must continue when a browser refuses storage.
  try { storage()?.setItem(STORAGE_KEY, JSON.stringify(memory)); } catch { /* kept in memory */ }
}

export const markObjectiveShown = (context, focus) => focus && updateRecord(context, record => ({
  ...record,
  asked: { ...record.asked, [focus.key]: (record.asked[focus.key] || 0) + 1 },
  words: [...focus.forms, focus.word].filter(Boolean).map(formKey).reduce((words, key) => ({ ...words, [key]: (words[key] || 0) + 1 }), record.words),
  due: record.due.filter(key => key !== focus.key),
  last: { ...record.last, [focus.mode]: focus.key },
  previous: testedWord(focus)
}));

export const markObjectiveMissed = (context, focus) => focus && updateRecord(context, record => ({
  ...record,
  due: [...new Set([...record.due, focus.key])]
}));

export function rememberQuestion(context, mode, value) {
  const text = clean(value).slice(0, 200);
  if (text) updateRecord(context, record => ({
    ...record,
    recent: [...record.recent.filter(entry => entry.text !== text), { mode, text }].slice(-MAX_RECENT)
  }));
}

export const recentQuestionTexts = (context, mode) => readObjectiveRecord(context).recent.filter(entry => entry.mode === mode).map(entry => entry.text);
