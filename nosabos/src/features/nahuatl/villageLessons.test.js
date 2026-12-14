import assert from "node:assert/strict";
import test from "node:test";
import { LEVELS, MICTECACIHUATL, levelById } from "./mictlanLevels.js";
import { nahuatlVoice } from "./nahuatlSay.js";
import { getLessonCheck, getPromisePractice } from "./villageCheckCopy.js";
import { codexEntries } from "./villageCodex.js";
import { getVillageDescentCopy } from "./villageDescentCopy.js";
import { getMemoryLessonCopy } from "./villageMemoryLessonCopy.js";
import { getVillageNoteCopy, huitzilinNote } from "./villageNoteCopy.js";
import { BONE_LESSON, boneReviewStart, introductionLine } from "./villageQuest.js";
import { getLessonSpellings } from "./villageSpellings.js";
import {
  deliveryLines, dogTranslationLines, finaleLines, greeting, huitzilinNoteVoiceLines, memoryNoteVoiceLines,
  memorySceneLines, noteReadingLines, reunionLines, weyitatahReply, xolotlEating, xolotlGreeting, xolotlThanks,
} from "./villageVoice.js";

const languages = ["en", "es", "pt", "it", "fr", "de", "ja", "hi", "ar", "zh"];

test("delivering the bone resumes at the first missed slide, even after jumping ahead", () => {
  const seen = new Set();
  assert.equal(boneReviewStart(seen), "lines");
  seen.add("swap");
  seen.add("lines");
  assert.equal(boneReviewStart(seen), "blocks");
  assert.equal(BONE_LESSON.length, 8);
  for (const id of BONE_LESSON) seen.add(id);
  assert.equal(boneReviewStart(seen), "thanks");
  assert.equal(xolotlGreeting[0].text, "Nikneki se omitl.");
  assert.equal(xolotlEating[0].text, "Nikkwa omitl");
  assert.equal(xolotlThanks[0].text, "Tlaskamati!");
  for (const line of [...xolotlGreeting, ...xolotlEating]) {
    assert.match(line.say, /ómitla\.?$/);
    assert.equal(line.trim, "final-vowel-v1");
  }
});

test("the identity answer uses the opening name, independent of the learner's practice name", () => {
  assert.equal(introductionLine("Luz"), "Piyalli, notokaj Luz!");
  const answer = MICTECACIHUATL.answers[MICTECACIHUATL.correct];
  assert.equal(answer, "Notokaj Itskwintsin.");
  assert.ok(greeting[0].text.endsWith(answer.slice(0, -1)));
});

test("only Xochitl's last line after ¿Na? cuts to the shared photo in every language", () => {
  for (const language of languages) {
    const words = getVillageDescentCopy(language);
    const lines = LEVELS.flatMap((level) => deliveryLines(level, words, language));
    assert.equal(lines.at(-2).text, "¿Na?");
    const last = lines.at(-1);
    assert.equal(last.speaker, "Xochitl");
    assert.equal(last.text, words.reveal[2]);
    assert.deepEqual(lines.filter((line) => line.ofrendaAlt), [last]);
    assert.equal(last.ofrendaAlt, words.ofrendaAlt);
    assert.equal(last.hold, undefined);
  }
});

test("reviews distinguish each speaker from Huitzilin's written lines in every language", () => {
  for (const language of languages) {
    const { gloss, notes } = getVillageDescentCopy(language);
    for (const level of LEVELS) {
      const scene = memorySceneLines(level.id, gloss);
      const speakers = level.n === 9 ? ["Mictecacihuatl", "Itskwintsin", "Mictecacihuatl"]
        : level.n === 4 || level.n === 5 ? ["Weyitatah"] : [];
      assert.deepEqual(scene.map(({ line }) => line.speaker), speakers);
      assert.equal(notes[level.id].length, level.note.length);
      assert.equal(level.readers.length, level.note.length);
      assert.deepEqual(memoryNoteVoiceLines(level).map(({ text }) => text), level.note);
      for (const { line, meaning } of scene) {
        assert.ok(meaning && line.portrait);
        assert.ok(!level.note.includes(line.text));
      }
    }
    assert.equal(memorySceneLines("chicunamictlan", gloss)[1].meaning, gloss.identity);
    assert.ok(reunionLines(gloss).at(-1).gloss);
  }
});

test("translated note lines play Huitzilin in Nahuatl followed by the dog or Weyitatah translating", () => {
  const firstNote = getVillageNoteCopy("es");
  const firstLines = dogTranslationLines(firstNote.translation, huitzilinNote, "es");
  assert.equal(firstLines.length, huitzilinNote.length * 2);
  for (let i = 0; i < huitzilinNote.length; i++) {
    const grandma = firstLines[i * 2];
    const dog = firstLines[i * 2 + 1];
    assert.deepEqual(grandma, huitzilinNoteVoiceLines[i]);
    assert.equal(grandma.speaker, "Huitzilin");
    assert.equal(grandma.hold, undefined);
    assert.equal(dog.speaker, "Itskwintsin");
    assert.equal(dog.text, firstNote.translation[i]);
    assert.equal(dog.quote, huitzilinNote[i]);
    assert.equal(dog.hold, true);
  }

  for (const [id, translator] of [["tepeme", "Itskwintsin"], ["itzehecayan", "Weyitatah"]]) {
    const level = levelById[id];
    const meanings = getVillageDescentCopy("es").notes[id];
    const lines = noteReadingLines(level.note, meanings, level.readers, "es");
    const originals = memoryNoteVoiceLines(level);
    assert.equal(lines.length, level.note.length * 2);
    for (let i = 0; i < level.note.length; i++) {
      const grandma = lines[i * 2];
      const reply = lines[i * 2 + 1];
      assert.deepEqual(grandma, originals[i]);
      assert.equal(grandma.speaker, "Huitzilin");
      assert.equal(grandma.hold, undefined);
      assert.equal(reply.speaker, translator);
      assert.equal(reply.text, meanings[i]);
      assert.equal(reply.quote, level.note[i]);
      assert.equal(reply.hold, true);
    }
  }

  const mixed = levelById.timiminaloyan;
  const mixedMeanings = getVillageDescentCopy("en").notes.timiminaloyan;
  const mixedLines = noteReadingLines(mixed.note, mixedMeanings, mixed.readers, "en");
  assert.deepEqual(
    mixedLines.map(({ speaker }) => speaker),
    ["Huitzilin", "Itskwintsin", "Xochitl", "Huitzilin", "Itskwintsin", "Huitzilin", "Itskwintsin", "Xochitl"],
  );
  assert.deepEqual(
    memoryNoteVoiceLines(mixed).map(({ speaker }) => speaker),
    ["Huitzilin", "Xochitl", "Huitzilin", "Huitzilin", "Xochitl"],
  );
});

test("both promises can be assembled and match the reply heard next", () => {
  for (const language of languages) {
    const words = getVillageDescentCopy(language);
    for (const [id, parts] of [
      ["itzehecayan", ["ni", "tla", "kwa", "s"]],
      ["paniecatacoyan", ["ni", "kin", "toka", "s"]],
    ]) {
      const task = getPromisePractice(id, words, language);
      assert.ok(task.title && task.meaning && task.futureHint && task.subjectHint);
      assert.ok(levelById[id].note.includes(task.command + "."));
      assert.ok(parts.every((piece) => task.pieces.includes(piece)));
      assert.equal(parts.join(""), task.answer);
      assert.ok(weyitatahReply(id, words.gloss).text.toLowerCase().endsWith(task.answer + "."));
    }
  }
});

test("the key forms, local spelling reference and ending are consistent across locales", () => {
  for (const language of languages) {
    for (const { id } of codexEntries) {
      const spelling = getLessonSpellings(id, language);
      assert.ok(spelling.title && spelling.pairTitle && spelling.lead && spelling.pair);
      const classical = spelling.groups.find((group) => group.category === "classical");
      assert.ok(classical?.items?.length && classical.note, `missing Classical note for ${language}/${id}`);
      const check = getLessonCheck(id, language);
      if (!check) continue;
      assert.ok(check.prompt && check.options[check.correct]);
      assert.equal(new Set(check.options).size, 3);
    }
    for (const id of ["tepeme", "iztepetl"]) {
      const { options, correct } = getLessonCheck(id, language);
      const word = options[correct];
      assert.ok(getMemoryLessonCopy(language)[id].title.includes(word));
      assert.ok(levelById[id].note.join(" ").toLowerCase().includes(word.toLowerCase()));
    }
    const bird = getLessonCheck("huitzilin", language);
    assert.deepEqual(bird.options, ["¡Xinechtoka!", "Tinechtoka.", "¡Xikochi!"]);
    assert.equal(bird.options[bird.correct], "¡Xinechtoka!");
    const { context } = getMemoryLessonCopy(language).ending;
    for (const part of ["¡Tiawij!", "ti‑", "‑j"]) assert.ok(context.includes(part));
    const end = finaleLines(getVillageDescentCopy(language).gloss);
    assert.equal(end.at(-1).text, "¡Tiawij!");
    assert.equal(end.at(-2).gloss, undefined);
  }
});

test("the thank-you card offers the subscription, final lesson and village in every language", () => {
  for (const language of languages) {
    const { end } = getVillageDescentCopy(language);
    assert.match(end.thanks, /NahuaStory/);
    assert.match(end.subscribe, /Patreon/);
    assert.ok(end.subscription && end.review && end.next, language);
  }
});

test("voice instructions distinguish following from planting", () => {
  assert.match(nahuatlVoice("¡Xinechtoka!").pronunciation, /o of toka short/);
  assert.match(nahuatlVoice("Xikintoka.").pronunciation, /o of toka long/);
  assert.match(nahuatlVoice("Nikintokas.").pronunciation, /o of toka long/);
});
