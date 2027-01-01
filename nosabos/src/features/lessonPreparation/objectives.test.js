import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLearningPath } from '../../data/skillTree/index.js';
import { CEFR_LEVELS } from '../../data/flashcards/constants.js';
import { buildGameReviewContext } from '../../utils/gameReviewContext.js';
import { buildCurriculumPromptContext } from '../../utils/lessonCurriculum.js';
import { buildDelightQuestionPrompt, buildSentenceDetectivePrompt } from '../../utils/delightQuestionVariants.js';
import { createPreparedQuestionConsumer } from './consumer.js';
import { createQuestionOptionSelector } from './options.js';
import { createLessonPreparationSession } from './session.js';
import {
  describeQuestion, emptyObjectiveRecord, focusLessonContent, getLessonModeContent, getQuestionObjectives,
  markObjectiveMissed, markObjectiveShown, pickQuestionFocus, readObjectiveRecord, rememberQuestion, splitWordList
} from './objectives.js';

const LANGUAGES = ['es', 'en', 'pt', 'fr', 'it', 'nl', 'nah', 'ja', 'ru', 'de', 'el', 'pl', 'ga', 'yua'];
let account = 0;

async function questionLessons(targetLang, levels = CEFR_LEVELS) {
  const units = (await Promise.all(levels.map(level => loadLearningPath(targetLang, level)))).flat();
  return units.flatMap(unit => unit.lessons
    .filter(lesson => !lesson.isGame && !lesson.isTutorial && lesson.modes.some(mode => mode === 'vocabulary' || mode === 'grammar'))
    .map(lesson => ({ ...lesson, gameReviewContext: buildGameReviewContext({ lesson, unit, targetLang }) })));
}

// Plays a lesson through the real scheduling code, preparing one question ahead.
async function play(lesson, targetLang, count, { missed = () => false, user = ++account, prepareEarly = true } = {}) {
  const context = { lesson, targetLang, supportLang: 'en', account: `learner-${user}`, user: {} };
  const session = createLessonPreparationSession(context, async ticket => {
    ticket.text = `question ${ticket.id}`;
    return { raw: ticket.text };
  }, Math.random, createQuestionOptionSelector());
  const asked = [];
  let consumer;
  for (let index = 0; index < count; index += 1) {
    const ticket = session.current;
    const { mode } = ticket;
    // A quiz stays on one screen; a lesson opens a fresh screen per question.
    if (!consumer || !lesson.isFinalQuiz) consumer = createPreparedQuestionConsumer(ticket, mode, lesson.id, {
      getUser: () => ({}),
      focusShown: focus => { asked.push(focus); markObjectiveShown(context, focus); },
      focusMissed: focus => markObjectiveMissed(context, focus),
      remember: text => rememberQuestion(context, mode, text)
    });
    if (prepareEarly && !lesson.isFinalQuiz) session.prepareNext(mode, context);
    consumer.focusContent(getLessonModeContent(lesson, mode));
    await consumer.load(async () => null);
    consumer.answered(!missed(asked.at(-1), index));
    if (!lesson.isFinalQuiz) session.advance(session.current.id, context);
  }
  session.dispose();
  return asked;
}

const tally = focuses => {
  const counts = new Map();
  focuses.forEach(focus => counts.set(focus.key, (counts.get(focus.key) || 0) + 1));
  return counts;
};

test('My Family covers all seven objectives and does not fixate on mom', async () => {
  const lesson = (await questionLessons('es', ['Pre-A1'])).find(({ id }) => id === 'lesson-pre-a1-1-1');
  assert.equal(lesson.xpReward, 80);
  for (const prepareEarly of [true, false]) {
    // 80 XP at 5 or 6 a question.
    const asked = await play(lesson, 'es', 16, { prepareEarly });
    assert.equal(tally(asked).size, 7);
    const words = asked.filter(focus => focus.kind === 'grammar').map(focus => focus.word);
    assert.deepEqual(new Set(words), new Set(['mamá', 'papá', 'hermano', 'hermana', 'familia']));
    const aboutMom = asked.filter(focus => focus.forms.includes('mamá') || focus.word === 'mamá').length;
    assert.ok(aboutMom <= 4, `mom was asked ${aboutMom} times`);
    const tested = asked.map(focus => focus.word || focus.forms[0]);
    tested.slice(1).forEach((word, index) => assert.notEqual(word, tested[index], `${word} came up twice in a row`));
    asked.slice(2).forEach((focus, index) => assert.notEqual(focus.key, asked[index].key));
  }
});

test('every vocabulary and grammar lesson takes even turns through its objectives in all practice languages', async () => {
  let pairs = 0;
  let repeats = 0;
  for (const targetLang of LANGUAGES) {
    const lessons = (await questionLessons(targetLang)).filter(lesson => !lesson.isFinalQuiz);
    assert.equal(lessons.length, 181, targetLang);
    for (const lesson of lessons) {
      const objectives = new Set(lesson.modes.flatMap(mode => getQuestionObjectives(lesson, mode).map(({ key }) => `${mode}|${key}`)));
      const asked = await play(lesson, targetLang, 16);
      const tested = asked.map(focus => focus.word || focus.forms[0]);
      pairs += tested.length - 1;
      repeats += tested.slice(1).filter((word, index) => word && word === tested[index]).length;
      assert.ok(asked.every(focus => focus?.goal), `${targetLang} ${lesson.id} has an empty objective`);
      for (const mode of lesson.modes) {
        const inMode = asked.filter(focus => focus.mode === mode);
        const total = [...objectives].filter(key => key.startsWith(`${mode}|`)).length;
        const counts = [...tally(inMode).values()];
        assert.equal(counts.length, Math.min(total, inMode.length), `${targetLang} ${lesson.id} ${mode} skipped an objective`);
        assert.ok(Math.max(...counts) - (counts.length < total ? 0 : Math.min(...counts)) <= 1, `${targetLang} ${lesson.id} ${mode} favored one objective`);
      }
    }
  }
  // Lessons with only three or four words cannot avoid it completely.
  assert.ok(repeats / pairs < 0.03, `the same word came up twice in a row ${repeats} of ${pairs} times`);
});

test('a review reaches every objective on its agenda and starts across all of its lessons', async () => {
  for (const lesson of (await questionLessons('es')).filter(({ id }) => id.includes('skill-builder'))) {
    const all = lesson.modes.flatMap(mode => getQuestionObjectives(lesson, mode));
    const agenda = new Set(lesson.gameReviewContext.agendaItems.map(item => `${item.sourceLessonId}:${item.id}`));
    assert.deepEqual(new Set(all.map(({ key }) => key)), agenda, lesson.id);
    for (const mode of lesson.modes) {
      const objectives = getQuestionObjectives(lesson, mode);
      const sources = new Set(objectives.map(({ sourceLessonId }) => sourceLessonId));
      assert.equal(new Set(objectives.slice(0, sources.size).map(({ sourceLessonId }) => sourceLessonId)).size, sources.size);
    }
  }
});

test('quizzes follow their question plan without repeating, even after a miss or a second try', async () => {
  for (const targetLang of ['es', 'ja', 'nah']) {
    for (const lesson of (await questionLessons(targetLang)).filter(({ isFinalQuiz }) => isFinalQuiz)) {
      const plan = getQuestionObjectives(lesson, lesson.modes[0]);
      const count = Math.min(10, plan.length);
      const asked = await play(lesson, targetLang, count, { missed: () => true, user: `quiz-${targetLang}` });
      assert.deepEqual(asked.map(({ key }) => key), plan.slice(0, count).map(({ key }) => key), `${targetLang} ${lesson.id}`);
      const again = await play(lesson, targetLang, plan.length, { user: `quiz-${targetLang}` });
      assert.equal(tally(again).size, plan.length);
    }
  }
});

test('a missed objective comes back early, but never twice in a row', async () => {
  const lesson = (await questionLessons('es', ['Pre-A1'])).find(({ id }) => id === 'lesson-pre-a1-1-1');
  const asked = (await play(lesson, 'es', 12, { missed: (focus, index) => index === 0 })).filter(({ mode }) => mode === 'vocabulary');
  assert.equal(asked[0].forms[0], 'mamá');
  assert.notEqual(asked[1].forms[0], 'mamá');
  assert.equal(asked[2].forms[0], 'mamá');
  assert.notEqual(asked[3].forms[0], 'mamá');
});

test('an objective with several words takes turns through them', async () => {
  const lesson = (await questionLessons('es', ['A1'])).find(({ id }) => id === 'lesson-a1-5-1');
  const asked = await play(lesson, 'es', 30);
  const times = new Map();
  asked.forEach(({ word }) => times.set(word, (times.get(word) || 0) + 1));
  assert.deepEqual(new Set(times.keys()), new Set(['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo', 'hoy', 'mañana', 'ayer']));
  assert.ok(times.get('lunes') <= 5, `Monday was asked ${times.get('lunes')} times`);
  const scopeOf = focus => buildCurriculumPromptContext(focusLessonContent(getLessonModeContent(lesson, focus.mode), focus).curriculumContext, { mode: focus.mode });
  const weekday = asked.find(focus => focus.forms.includes(focus.word));
  assert.match(scopeOf(weekday), new RegExp(`under test is "${weekday.word}"`));
  // "el lunes vs los lunes" cannot use every word in the lesson, such as "ayer".
  assert.match(scopeOf(asked.find(focus => focus.kind === 'grammar')), /Only if this pattern is impossible with that word/);
});

test('only clear word lists are split', () => {
  assert.deepEqual(splitWordList('las estaciones: primavera, verano, otoño, invierno'), ['primavera', 'verano', 'otoño', 'invierno']);
  assert.deepEqual(splitWordList('月曜日、火曜日、水曜日'), ['月曜日', '火曜日', '水曜日']);
  for (const whole of ['la cuenta, por favor', 'enero, febrero, marzo... diciembre', 'claro / oscuro', 'no articles: just мама, папа', 'mi ... favorito',
    'vorausgesetzt, sofern, unter der Bedingung, dass', 'poprosił, żeby / zasugerował, żeby', 'said, commented, added + that']) {
    assert.deepEqual(splitWordList(whole), [whole]);
  }
});

test('progress through the objectives survives leaving the lesson, and stays separate per learner and language', async () => {
  const lesson = (await questionLessons('es', ['Pre-A1'])).find(({ id }) => id === 'lesson-pre-a1-1-1');
  const first = await play(lesson, 'es', 4, { user: 'returning' });
  const second = await play(lesson, 'es', 6, { user: 'returning' });
  const vocabulary = [...first, ...second].filter(({ mode }) => mode === 'vocabulary').map(({ forms }) => forms[0]);
  assert.deepEqual(vocabulary, ['mamá', 'papá', 'hermano', 'hermana', 'familia']);
  assert.deepEqual(readObjectiveRecord({ account: 'learner-returning', targetLang: 'fr', lesson }), emptyObjectiveRecord());
  assert.deepEqual(readObjectiveRecord({ account: 'someone-else', targetLang: 'es', lesson }), emptyObjectiveRecord());
});

test('the instructions name one objective and leave the rest of the agenda out', async () => {
  const lesson = (await questionLessons('fr', ['Pre-A1'])).find(({ id }) => id === 'lesson-pre-a1-1-1');
  const record = { ...emptyObjectiveRecord(), recent: [{ mode: 'vocabulary', text: 'Maman est ici.' }] };
  const content = getLessonModeContent(lesson, 'vocabulary');
  const objectives = getQuestionObjectives(lesson, 'vocabulary');
  record.asked = Object.fromEntries(objectives.slice(0, 3).map(({ key }) => [key, 1]));
  const focus = pickQuestionFocus({ lesson, mode: 'vocabulary', record });
  assert.deepEqual(focus.forms, ['sœur']);
  const focused = focusLessonContent(content, focus);
  const scope = buildCurriculumPromptContext(focused.curriculumContext, { mode: 'vocabulary' });
  assert.match(scope, /under test is "sœur"/);
  assert.match(scope, /Maman est ici/);
  assert.doesNotMatch(scope, /CURRICULUM OBJECTIVES/);
  const args = { moduleType: 'vocabulary', targetLang: 'fr', supportLang: 'it', cefrLevel: 'Pre-A1', lessonContent: focused };
  for (const prompt of [buildSentenceDetectivePrompt(args), buildDelightQuestionPrompt({ ...args, variant: 'dialogue_fork' })]) {
    assert.match(prompt, /THIS QUESTION'S OBJECTIVE/);
    // The Spanish source list and the full agenda no longer compete with it.
    assert.doesNotMatch(prompt, /agendaItems|hermano|mamá/);
  }
});

test('tutorials, goal lessons, repairs and free practice keep their own rules', async () => {
  const lesson = (await questionLessons('es', ['Pre-A1']))[0];
  for (const flag of ['isTutorial', 'isGoal', 'isRepair', 'isGame']) {
    assert.equal(pickQuestionFocus({ lesson: { ...lesson, [flag]: true }, mode: 'vocabulary' }), null);
  }
  assert.equal(pickQuestionFocus({ lesson, mode: 'reading' }), null);
  assert.equal(pickQuestionFocus({ lesson, mode: 'realtime' }), null);
  assert.equal(pickQuestionFocus({ lesson: null, mode: 'vocabulary', lessonContent: null }), null);
  const content = { topic: 'free' };
  assert.equal(focusLessonContent(content, null), content);
});

test('questions are remembered by what they say', () => {
  assert.equal(describeQuestion('{"type":"vocab_fill","phase":"q","question":"Mi ___ es alta."}\n{"type":"done"}'), 'Mi ___ es alta.');
  assert.equal(describeQuestion('```json\n{"stem":"Empareja","left":["mamá","papá"],"right":["mom","dad"]}\n```'), 'mamá papá');
  assert.equal(describeQuestion({ variant: 'sentence_detective', tokens: ['La', 'hermano', 'canta.'], answer: 'hermana' }), 'La hermano canta.');
  assert.equal(describeQuestion('not a question'), '');
});
