import test from "node:test";
import assert from "node:assert/strict";
import { SUPPORT_LANGUAGE_CODES } from "../../constants/supportLanguages.js";
import { gradeGrammar } from "../../utils/grammarGrading.js";
import { GRAMMAR_PATTERN_COUNTS, GRAMMAR_THREADS, GRAMMAR_KINDS, PARALLEL_TARGETS } from "./constants.js";
import { loadGrammarLevel, loadGrammarPatternCatalog } from "./loader.js";
import { orderSyllabus } from "./orderSyllabus.js";
import { grammarQuestion, taskCopy } from "./copy.js";

for (const target of PARALLEL_TARGETS) {
  test(`${target} exercises load and grade locally across all support languages`, async () => {
    const raw = await loadGrammarPatternCatalog(target);
    const ids = new Set();
    assert.deepEqual(new Set(raw.map(c => c.kind)), new Set(GRAMMAR_KINDS));
    for (const [level, count] of Object.entries(GRAMMAR_PATTERN_COUNTS[target])) {
      const cards = raw.filter(c => c.level === level);
      assert.equal(cards.length, count);
      assert.deepEqual(new Set(cards.map(c => c.thread)), new Set(GRAMMAR_THREADS));
    }
    for (const card of raw) {
      assert.equal(card.id, `grammar:${target}:${card.slug}`);
      const expanded = orderSyllabus[card.level].some(([slug]) => slug === card.slug);
      assert.equal(card.sentences.length, expanded ? 16 : 4, card.id);
      assert.equal(new Set(card.sentences.map(s => s.answer)).size, card.sentences.length, card.id);
      for (const s of card.sentences) {
        assert.ok(!ids.has(s.id), s.id);
        ids.add(s.id);
        assert.ok(taskCopy[s.instruction || s.task], s.id);
        if (!s.open) assert.ok(s.start && s.highlight.length, s.id);
        if (!s.open) assert.deepEqual(s.offsets.map(([a,b]) => s.answer.slice(a,b)), s.highlight);
        assert.doesNotMatch(s.answer + s.from, /[[\]~>|]/);
        const grade = (value) => gradeGrammar(card, s, value, { judge: () => assert.fail(s.id) });
        assert.equal((await grade(s.correct ?? s.answer)).correct, true, s.id);
        if (s.slot) assert.equal((await grade(s.slot)).correct, true, s.id);
        if (s.wrong) assert.equal((await grade(s.wrong)).correct, false, s.id);
        else assert.equal((await grade(s.from)).correct, false, s.id);
      }
    }
    for (const lang of SUPPORT_LANGUAGE_CODES) {
      const deck = await loadGrammarPatternCatalog(target, undefined, lang);
      assert.deepEqual(deck.map(c => c.id), raw.map(c => c.id));
      for (const [index, card] of deck.entries()) {
        for (const field of [card.name, card.hint]) {
          assert.ok(field?.trim(), card.id + lang);
          assert.doesNotMatch(field, /[[\]~>|]|undefined/);
        }
        for (const [i,s] of card.sentences.entries()) {
          assert.equal(s.id, raw[index].sentences[i].id);
          assert.equal(s.answer, raw[index].sentences[i].answer);
          assert.equal(Boolean(s.meaning), lang !== target, s.id + lang);
          assert.doesNotMatch(s.meaning || "", /[[\]~>|]|undefined/);
        }
      }
    }
  });
}

test("the tip on a gap card always shows the words that go in the gap", async () => {
  const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replaceAll("’", "'");
  const missing = [];
  await Promise.all(["es", ...PARALLEL_TARGETS].flatMap((target) => ["en", "es", "hi", "zh"].filter((lang) => lang !== target).flatMap((lang) =>
    ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"].map(async (level) => {
      for (const card of await loadGrammarLevel(target, level, lang)) {
        if (card.sentence.task !== "complete" || card.sentence.open) continue;
        const shown = plain(grammarQuestion(card, card.sentence, lang).tip);
        if (!card.sentence.highlight.every((part) => shown.includes(plain(part)))) missing.push(`${card.id} in ${lang}`);
      }
    }))));
  assert.deepEqual(missing, []);
});

test("each shared translation matches the answer when that language is practiced", async () => {
  const reference = await loadGrammarPatternCatalog("en", undefined, "es");
  const answers = (cards) => cards.flatMap(c => c.sentences.map(s => s.answer));
  for (const lang of SUPPORT_LANGUAGE_CODES.filter(code => PARALLEL_TARGETS.includes(code))) {
    const translated = await loadGrammarPatternCatalog(lang === "en" ? "de" : "en", undefined, lang);
    const target = await loadGrammarPatternCatalog(lang);
    assert.deepEqual(target.map(c => c.slug), reference.map(c => c.slug));
    assert.deepEqual(translated.flatMap(c => c.sentences.map(s => s.meaning)), answers(target));
  }
});

test("Japanese speech can omit sentence punctuation", async () => {
  const [card] = await loadGrammarPatternCatalog("ja", "Pre-A1", "ar");
  const sentence = card.sentences[0];
  const result = await gradeGrammar(card, sentence, sentence.answer.replace(/。$/, ""), {
    spoken: true,
    judge: () => assert.fail("saved answer should match"),
  });
  assert.equal(result.correct, true);
});

test("a word that has to change with its sentence does", async () => {
  const expected = {
    nl: ["Ik zou een brief moeten schrijven.", "Ik had de dokter moeten bellen."],
    pl: ["Wolałbym nie pisać listu.", "Nie wolno tu zostawać!"],
    ru: ["У нас есть рыба и вода.", "Здесь нельзя оставаться!", "Я предпочитаю писать письмо."],
    fr: ["Ils insistent pour qu’Anna soit présente."],
    el: ["Χρειαζόμαστε περισσότερη σούπα από ό,τι χθες."],
  };
  for (const [lang, sentences] of Object.entries(expected)) {
    const cards = await loadGrammarPatternCatalog(lang);
    const answers = new Set(cards.flatMap((card) => card.sentences.map((s) => s.answer)));
    for (const sentence of sentences) assert.ok(answers.has(sentence), sentence);
  }
});
