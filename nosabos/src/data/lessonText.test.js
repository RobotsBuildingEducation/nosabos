import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import test from "node:test";

import { SUPPORT_LANGUAGE_CODES } from "../constants/supportLanguages.js";
import { transliterateLatinToHindi } from "../utils/hindiTransliteration.js";
import { adaptIntroTutorialUnit } from "../utils/introTutorial.js";
import {
  buildUnitQuizBlueprint,
  getAgendaExample,
  getAgendaTargetRole,
  getLessonAgenda,
  getLocalizedAgendaLabel,
} from "../utils/lessonCurriculum.js";
import { fallbackTopics } from "./conversationTopics.js";
import { CEFR_LEVELS } from "./flashcards/constants.js";
import { LEARNING_PATHS } from "./skillTreeData.js";
import { loadLearningPath } from "./skillTree/index.js";
import { LESSON_TEXT } from "./skillTree/text/index.js";

const OTHER_LANGUAGES = SUPPORT_LANGUAGE_CODES.filter((lang) => lang !== "en");
const units = Object.values(LEARNING_PATHS.es).flat();

// Everything written by hand, with a name that says where to find it.
const written = [
  ...Object.entries(LESSON_TEXT).flatMap(([level, text]) => [
    ...Object.entries(text.copy).map(([en, copy]) => ({
      where: `${level} "${en}"`,
      en,
      text: copy,
    })),
    ...[...text.objectives, ...text.vocabularyNotes].map((entry) => ({
      where: `${level} "${entry.concepts[0]}"`,
      en: "",
      text: entry.text,
    })),
  ]),
  ...Object.values(fallbackTopics)
    .flat()
    .map(({ en, ...text }) => ({ where: `topic "${en}"`, en, text })),
];

const shownText = units.flatMap((unit) => [
  [unit.id, unit.title],
  [unit.id, unit.description],
  ...unit.lessons.flatMap((lesson) => [
    [lesson.id, lesson.title],
    [lesson.id, lesson.description],
    ...Object.values(lesson.content || {})
      .filter((block) => block.tutorialDescription)
      .map((block) => [lesson.id, block.tutorialDescription]),
  ]),
]);

// English words that are not also words in the other languages we write in.
const ENGLISH =
  /(?:^|[^\p{L}])(?:about|and|asking|describing|discuss|for|how|learn|practice|the|their|things|understand|using|verbs|vocabulary|with|words|your)(?![\p{L}])/iu;

test("every title and description on the path is in every app language", () => {
  for (const [id, text] of shownText) {
    for (const lang of SUPPORT_LANGUAGE_CODES) {
      assert.ok(text?.[lang]?.trim(), `${id} "${text?.en}" ${lang}`);
    }
  }
});

test("every objective is a written sentence in every app language", () => {
  for (const unit of units) {
    for (const lesson of unit.lessons) {
      for (const item of lesson.agenda.items) {
        if (getAgendaTargetRole(item) === "form") continue;
        for (const lang of OTHER_LANGUAGES) {
          const label = item.label[lang];
          // A goal that is itself a phrase keeps the phrase after its label.
          assert.ok(
            item.objectiveText
              ? label === item.objectiveText[lang]
              : label.endsWith(`: ${item.targetConcept}`),
            `${lesson.id} "${item.targetConcept}" ${lang}`,
          );
        }
      }
    }
  }
});

test("each hand-written line covers every language in its own script", () => {
  const scripts = {
    zh: /\p{Script=Han}/u,
    ja: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u,
    hi: /\p{Script=Devanagari}/u,
    ar: /\p{Script=Arabic}/u,
  };
  for (const { where, en, text } of written) {
    for (const lang of OTHER_LANGUAGES) {
      assert.ok(text[lang]?.trim(), `${where} ${lang}`);
      if (scripts[lang]) assert.match(text[lang], scripts[lang], where);
      assert.doesNotMatch(text[lang], ENGLISH, `${where} ${lang}`);
    }
    if (en) assert.notEqual(text.hi, transliterateLatinToHindi(en), where);
    // What the deleted word-by-word translators fell back to.
    assert.doesNotMatch(text.zh, /学习主题|学习内容|词汇练习/, where);
    assert.doesNotMatch(text.de, /Lerninhalt/, where);
    // Spanish letters and words that Portuguese does not have.
    assert.doesNotMatch(
      text.pt,
      /[ñ¿¡]|(?:^|[^\p{L}])(?:y|el|los|las|del|una|con|tus)(?![\p{L}])/iu,
      where,
    );
  }
});

test("the same English line reads the same on every level", () => {
  const seen = new Map();
  for (const [level, { copy }] of Object.entries(LESSON_TEXT)) {
    for (const [en, text] of Object.entries(copy)) {
      if (seen.has(en)) assert.deepEqual(text, seen.get(en), `${level} "${en}"`);
      seen.set(en, text);
    }
  }
});

test("no hand-written line is left over from a lesson that changed", () => {
  for (const [level, text] of Object.entries(LESSON_TEXT)) {
    const concepts = new Set(
      LEARNING_PATHS.es[level].flatMap((unit) =>
        unit.lessons.flatMap((lesson) =>
          lesson.agenda.items.map((item) => item.targetConcept),
        ),
      ),
    );
    for (const { concepts: used } of [
      ...text.objectives,
      ...text.vocabularyNotes,
    ]) {
      for (const concept of used) {
        assert.ok(concepts.has(concept), `${level} "${concept}"`);
      }
    }
  }
});

test("a lesson does not repeat one objective for all its goals", () => {
  for (const unit of units) {
    for (const lesson of unit.lessons) {
      const goals = lesson.agenda.items.filter((item) => item.objectiveText);
      const concepts = new Set(goals.map((item) => item.targetConcept));
      if (concepts.size < 3) continue;
      for (const lang of OTHER_LANGUAGES) {
        const labels = new Set(goals.map((item) => item.label[lang]));
        assert.ok(labels.size > 1, `${lesson.id} ${lang}`);
      }
    }
  }
});

test("no practice language shows English notes to other learners", () => {
  // Grammar shorthand the curriculum uses for its authors.
  const notes =
    /\+ (?:adjective|infinitive|noun|participle|subjunctive|verb)\b|(?:^|[^\p{L}])(?:adjectives?|asking|clauses|endings?|gerunds?|infinitive|participles?|stems?|verbs|vocabulary|words)(?![\p{L}])/iu;
  for (const [targetLang, levels] of Object.entries(LEARNING_PATHS)) {
    if (targetLang === "en") continue;
    for (const unit of Object.values(levels).flat()) {
      for (const lesson of unit.lessons) {
        for (const item of getLessonAgenda(lesson, { unit, targetLang })) {
          for (const lang of OTHER_LANGUAGES) {
            const label = getLocalizedAgendaLabel(item, lang);
            assert.ok(label, `${targetLang} ${lesson.id} ${item.id} ${lang}`);
            assert.doesNotMatch(
              label,
              notes,
              `${targetLang} ${lesson.id} ${item.id} ${lang}`,
            );
          }
        }
      }
    }
  }
});

test("a goal shows an example in the practice language", () => {
  const agendaOf = (targetLang, lessonId) => {
    const unit = Object.values(LEARNING_PATHS[targetLang])
      .flat()
      .find(({ lessons }) => lessons.some(({ id }) => id === lessonId));
    const lesson = unit.lessons.find(({ id }) => id === lessonId);
    return getLessonAgenda(lesson, { unit, targetLang });
  };
  const goalOf = (agenda) =>
    agenda.find((item) => getAgendaTargetRole(item) === "goal");

  const french = goalOf(agendaOf("fr", "lesson-a2-1-1"));
  assert.equal(getAgendaExample(french, "de"), french.targetExamples[0]);
  assert.equal(french.spanishExample, undefined);

  const spanish = goalOf(LEARNING_PATHS.es["Pre-A1"][0].lessons[0].agenda.items);
  assert.equal(getAgendaExample(spanish, "de"), spanish.spanishExample || "");

  // Nothing to add when the goal already is the phrase.
  const question = agendaOf("ja", "lesson-a1-5-1").find(
    (item) => item.targetExamples[0] === `${item.targetConcept}。`,
  );
  assert.equal(getAgendaExample(question, "zh"), "");

  const word = agendaOf("fr", "lesson-a2-1-1").find(
    (item) => getAgendaTargetRole(item) === "form",
  );
  assert.equal(getAgendaExample(word, "de"), "");
});

test("quiz questions keep the learner's wording of each objective", () => {
  const unit = LEARNING_PATHS.fr.A2[0];
  const quiz = unit.lessons.find((lesson) => lesson.isFinalQuiz);
  const { questionTargets } = buildUnitQuizBlueprint(unit, {
    beforeLessonId: quiz.id,
    targetLang: "fr",
  });
  for (const target of questionTargets) {
    for (const lang of SUPPORT_LANGUAGE_CODES) {
      assert.ok(target.label[lang], `${target.agendaItemId} ${lang}`);
    }
  }
});

test("the tutorial for placed learners is in every app language", () => {
  const { lessons } = adaptIntroTutorialUnit(LEARNING_PATHS.es["Pre-A1"][0], "B1");
  const [{ description, content, agenda }] = lessons;
  const texts = [
    description,
    ...Object.values(content).map((block) => block.tutorialDescription),
    ...agenda.items.map((item) => item.label),
  ];
  for (const text of texts) {
    for (const lang of SUPPORT_LANGUAGE_CODES) {
      assert.match(text[lang], lang === "en" ? /./ : /B1/, `${text.en} ${lang}`);
      assert.doesNotMatch(text[lang], /[{}]/, text.en);
    }
  }
});

test("the app loads one level's text and builds the same path", async () => {
  for (const level of CEFR_LEVELS) {
    assert.deepEqual(
      await loadLearningPath("es", level),
      LEARNING_PATHS.es[level],
      level,
    );
  }
});

test("the word-by-word translators stay deleted", async () => {
  for (const name of [
    "arabic",
    "chinese",
    "french",
    "german",
    "hindi",
    "italian",
    "japanese",
    "portuguese",
  ]) {
    await assert.rejects(
      access(new URL(`./skillTree/${name}Localizer.js`, import.meta.url)),
      name,
    );
  }
});
