import assert from "node:assert/strict";
import test from "node:test";
import { loadLearningPath } from "../data/skillTree/index.js";
import { resolveLessonMapVoiceSelection } from "./lessonMapVoice.js";

const first = { titles: ["Greetings", "अभिवादन"] };
const second = { titles: ["Meals", "खाना"] };
const units = [
  { id: "one", titles: ["People", "लोग"], lessons: [first] },
  { id: "two", titles: ["Food", "भोजन"], lessons: [first, second] },
];

test("lesson map resolves a Hindi unit and selection against its visible order", () => {
  const options = { units, supportLang: "hi" };
  assert.deepEqual(resolveLessonMapVoiceSelection("यूनिट २ खोलो", options), { action: "unit", unit: units[1] });
  assert.deepEqual(resolveLessonMapVoiceSelection("यूनिट २ का दूसरा पाठ खोलो", options), { action: "preview", lesson: second });
  assert.deepEqual(resolveLessonMapVoiceSelection("दूसरा पाठ शुरू करो", {
    ...options, selectedUnitId: "two",
  }), { action: "start", lesson: second });
  assert.deepEqual(resolveLessonMapVoiceSelection("अभिवादन खोलो", options), { action: "clarify", reason: "duplicate_lesson" });
  assert.deepEqual(resolveLessonMapVoiceSelection("यूनिट ९", options), { action: "clarify", reason: "unknown_unit" });
  assert.equal(resolveLessonMapVoiceSelection("ट्यूटर खोलो", options), null);
  assert.equal(resolveLessonMapVoiceSelection("मुझे पाठ दिखाओ", options), null);
  assert.equal(resolveLessonMapVoiceSelection("पाठ की बातचीत खोलो", options), null);
  assert.equal(resolveLessonMapVoiceSelection("open lesson chat", { units, supportLang: "en" }), null);
});

test("other locale unit references use the same visible unit and lesson order", () => {
  for (const [supportLang, phrase] of [
    ["en", "open lesson 2 in unit 2"],
    ["pt", "abra lição 2 da unidade 2"],
    ["fr", "ouvre leçon 2 de unité 2"],
    ["ja", "ユニット2の二番目のレッスンを開いて"],
    ["zh", "打开第2单元的第2课"],
  ]) {
    assert.deepEqual(resolveLessonMapVoiceSelection(phrase, { units, supportLang }), {
      action: "preview", lesson: second,
    }, phrase);
  }
});

test("numbered Hindi selection can address every unit and lesson in the loaded Spanish path", async () => {
  const levels = ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"];
  const modules = new Set();
  for (const level of levels) {
    const units = (await loadLearningPath("es", level)).map((unit) => ({
      id: unit.id,
      titles: Object.values(unit.title),
      lessons: unit.lessons.map((lesson) => {
        lesson.modes.forEach((mode) => modules.add(mode));
        return { id: lesson.id, titles: Object.values(lesson.title) };
      }),
    }));
    for (const [unitIndex, unit] of units.entries()) {
      for (const [lessonIndex, lesson] of unit.lessons.entries()) {
        const request = `यूनिट ${unitIndex + 1} का पाठ ${lessonIndex + 1} खोलो`;
        assert.equal(resolveLessonMapVoiceSelection(request, { units, supportLang: "hi" })?.lesson?.id, lesson.id, request);
      }
    }
  }
  for (const mode of ["vocabulary", "grammar", "reading", "stories", "realtime", "game"]) assert.ok(modules.has(mode), mode);
});

test("English, Spanish, and localized lesson-map commands handle word ordinals, negation, next-lesson, and cross-unit fallback", () => {
  const enUnits = [
    { id: "u1", titles: ["Basics"], lessons: [
      { id: "l1", titles: ["Greetings & Introductions"] },
      { id: "l2", titles: ["Family"] },
    ] },
    { id: "u2", titles: ["Food"], lessons: [
      { id: "l3", titles: ["Breakfast"] },
    ] },
  ];
  assert.deepEqual(resolveLessonMapVoiceSelection("open lesson two", { units: enUnits, supportLang: "en" }), {
    action: "preview", lesson: enUnits[0].lessons[1],
  });
  assert.deepEqual(resolveLessonMapVoiceSelection("start the first lesson", { units: enUnits, supportLang: "en" }), {
    action: "start", lesson: enUnits[0].lessons[0],
  });
  assert.deepEqual(resolveLessonMapVoiceSelection("open unit one", { units: enUnits, supportLang: "en" }), {
    action: "unit", unit: enUnits[0],
  });
  assert.deepEqual(resolveLessonMapVoiceSelection("open greetings", { units: enUnits, selectedUnitId: "u2", supportLang: "en" }), {
    action: "preview", lesson: enUnits[0].lessons[0],
  });
  assert.deepEqual(resolveLessonMapVoiceSelection("abre la lección dos", { units: enUnits, supportLang: "es" }), {
    action: "preview", lesson: enUnits[0].lessons[1],
  });
  assert.equal(resolveLessonMapVoiceSelection("open the next lesson", { units: enUnits, supportLang: "en" }), null);
  assert.equal(resolveLessonMapVoiceSelection("abre la siguiente lección", { units: enUnits, supportLang: "es" }), null);
  assert.equal(resolveLessonMapVoiceSelection("don't open lesson 2", { units: enUnits, supportLang: "en" }), null);
  assert.equal(resolveLessonMapVoiceSelection("no abras la lección 2", { units: enUnits, supportLang: "es" }), null);
  assert.equal(resolveLessonMapVoiceSelection("अगला पाठ शुरू करो", { units, supportLang: "hi" }), null);
  assert.deepEqual(resolveLessonMapVoiceSelection("दूसरी यूनिट खोलो", { units, supportLang: "hi" }), {
    action: "unit", unit: units[1],
  });
});

test("spoken titles containing mode labels and negatives target the displayed lesson", async () => {
  for (const [level, titles] of [
    ["Pre-A1", ["Yes and No", "Maybe and I Don't Know"]],
    ["A1", ["Food Vocabulary", "At Home", "Expressing Preferences", "Game Review"]],
    ["B1", ["Why Don't We?", "I'm Not Satisfied"]],
  ]) {
    const units = (await loadLearningPath("es", level)).map((unit) => ({
      id: unit.id,
      titles: Object.values(unit.title),
      lessons: unit.lessons.map((lesson) => ({ id: lesson.id, titles: Object.values(lesson.title) })),
    }));
    for (const title of titles) {
      const unit = units.find((entry) => entry.lessons.some((lesson) => lesson.titles.includes(title)));
      assert.ok(unit, title);
      const selected = resolveLessonMapVoiceSelection(`open ${title}`, {
        units, supportLang: "en", selectedUnitId: unit.id,
      });
      assert.ok(selected?.lesson?.titles.includes(title), title);
    }
  }
});
