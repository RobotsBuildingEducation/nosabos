import test from "node:test";
import assert from "node:assert/strict";
import { SUPPORT_LANGUAGE_CODES } from "../../constants/supportLanguages.js";
import {
  GRAMMAR_PATTERN_COUNTS,
  GRAMMAR_COUNTS,
  GRAMMAR_KINDS,
  GRAMMAR_THREADS,
  hasGrammarDeck,
} from "./constants.js";
import { loadGrammarPatternCatalog, loadGrammarLevel } from "./loader.js";
import { grammarCopy, taskCopy, threadCopy } from "./copy.js";
import { gradeGrammar, matchGrammar } from "../../utils/grammarGrading.js";
import {
  grammarCredit,
  grammarLevels,
  grammarQueues,
  grammarXp,
  suggestedGrammarRating,
} from "../../utils/grammarReview.js";

const LEVELS = Object.keys(GRAMMAR_COUNTS.es);
const cards = await loadGrammarPatternCatalog("es", undefined, "en");
const bySlug = (slug) => cards.find((card) => card.slug === slug);
const noJudge = () => assert.fail("a saved answer must not need the AI");

test("the Spanish deck has every planned card, in an order that can be followed", async () => {
  const seen = new Map();
  const labels = new Set();
  for (const [level, count] of Object.entries(GRAMMAR_PATTERN_COUNTS.es)) {
    const deck = cards.filter((card) => card.level === level);
    assert.equal(deck.length, count, level);
    assert.deepEqual(new Set(deck.map((card) => card.thread)), new Set(GRAMMAR_THREADS), level);
    for (const card of deck) {
      assert.ok(GRAMMAR_KINDS.includes(card.kind), card.id);
      assert.ok(card.id.startsWith("grammar:es:") && !seen.has(card.id), card.id);
      assert.ok(card.label.length <= 36 && !labels.has(card.label), card.label);
      // Only earlier cards of the same level: a learner placed higher never saw the others.
      for (const id of card.buildsOn) assert.equal(seen.get(id), level, `${card.id} needs ${id}`);
      seen.set(card.id, level);
      labels.add(card.label);
    }
  }
  assert.equal(cards.length, 234);
  assert.deepEqual(new Set(cards.map((card) => card.kind)), new Set(GRAMMAR_KINDS));

  const firstMeetings = cards.filter((card) => card.taughtBy);
  assert.equal(firstMeetings.length, 25);
  for (const card of firstMeetings) {
    const lesson = cards.find((other) => other.id === card.taughtBy);
    assert.ok(LEVELS.indexOf(lesson?.level) > LEVELS.indexOf(card.level), card.id);
  }
});

test("every sentence shows its pattern and never starts out as the answer", () => {
  const ids = new Set();
  for (const card of cards) {
    assert.equal(card.sentences.length, 4, card.id);
    assert.equal(new Set(card.sentences.map((s) => s.answer)).size, 4, card.id);
    for (const s of card.sentences) {
      assert.ok(!ids.has(s.id), s.id);
      ids.add(s.id);
      assert.ok(taskCopy[s.task], s.id);
      assert.ok(s.offsets.length && s.start && s.start !== s.answer, s.id);
      assert.deepEqual(
        s.offsets.map(([from, to]) => s.answer.slice(from, to)),
        s.highlight,
        s.id,
      );
      // Marks the author uses to write a card must not reach the learner.
      assert.doesNotMatch(`${s.answer}${s.from || ""}`, /[[\]>|]/, s.id);
      if (s.task === "choose") {
        assert.equal(s.options.length, 2, s.id);
        assert.ok(s.options.includes(s.correct), s.id);
      }
    }
  }
});

test("each app language has its own words for every card", async () => {
  for (const table of [grammarCopy, threadCopy, taskCopy]) {
    for (const [key, line] of Object.entries(table)) {
      for (const lang of SUPPORT_LANGUAGE_CODES) assert.ok(line[lang]?.trim(), `${key} ${lang}`);
    }
  }
  for (const lang of SUPPORT_LANGUAGE_CODES) {
    const deck = await loadGrammarPatternCatalog("es", undefined, lang);
    const names = new Set();
    for (const card of deck) {
      for (const key of ["name", "why", "hint"]) {
        assert.ok(card[key]?.trim(), `${lang} ${card.id} ${key}`);
      }
      assert.ok(!names.has(`${card.level} ${card.name}`), `${lang} ${card.name} twice`);
      names.add(`${card.level} ${card.name}`);
      for (const s of card.sentences) {
        // Nobody needs Spanish translated into Spanish.
        assert.equal(Boolean(s.meaning), lang !== "es", `${lang} ${s.id}`);
        assert.ok(!card.hint.includes(s.answer), `${lang} ${card.id} gives the answer away`);
      }
    }
  }
});

test("Spanish endings keep their hyphen in front inside Arabic", async () => {
  for (const card of await loadGrammarPatternCatalog("es", undefined, "ar")) {
    for (const text of [card.name, card.why, card.hint]) {
      assert.doesNotMatch(text, /(^|[^\u200ea-zà-ÿ])[-¿¡][a-zà-ÿ]/i, `${card.id} ${text}`);
    }
  }
});

test("every language with a deck has Grammar, also on the live site", async () => {
  for (const lang of Object.keys(GRAMMAR_COUNTS)) {
    assert.equal(hasGrammarDeck(lang), true, lang);
    assert.ok((await loadGrammarLevel(lang, "Pre-A1", "en")).length, lang);
  }
  // Practice languages without a deck don't show it at all.
  for (const lang of ["nah", "yua", "xx", undefined]) {
    assert.equal(hasGrammarDeck(lang), false, String(lang));
  }
  assert.deepEqual(await loadGrammarLevel("xx", "A1", "en"), []);
});

test("saved answers count without the AI, and the prompt never does", async () => {
  for (const card of cards) {
    for (const s of card.sentences) {
      const grade = (text) => gradeGrammar(card, s, text, { judge: noJudge });
      if (s.task === "choose") {
        const wrong = s.options.find((option) => option !== s.correct);
        assert.equal((await grade(s.correct)).correct, true, s.id);
        assert.equal((await grade(wrong)).correct, false, s.id);
        continue;
      }
      for (const text of [s.answer, ...s.alsoRight]) {
        assert.equal((await grade(text)).correct, true, `${s.id} ${text}`);
      }
      if (s.from) assert.equal((await grade(s.from)).correct, false, `${s.id} ${s.from}`);
    }
  }
});

test("a missing accent only matters where the card is about accents", async () => {
  const everyday = cards.find((card) => !card.accents && /[áéíóúñ]/.test(card.sentences[0].answer));
  const strip = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  assert.equal(matchGrammar(everyday, everyday.sentences[0], strip(everyday.sentences[0].answer)), "right");

  const past = bySlug("past-regular");
  const s = past.sentences.find((entry) => strip(entry.answer) !== entry.answer);
  const typed = await gradeGrammar(past, s, strip(s.answer), { judge: noJudge });
  assert.deepEqual(typed, { correct: false, checkAccents: true });
  // Nobody can fix a spoken answer by typing an accent.
  const heard = await gradeGrammar(past, s, strip(s.answer), { judge: noJudge, spoken: true });
  assert.deepEqual(heard, { correct: false });
});

test("an answer the card doesn't know needs a clear verdict", async () => {
  const card = cards.find((entry) => entry.sentences[0].task !== "choose");
  const grade = (reply) => gradeGrammar(card, card.sentences[0], "otra cosa", { judge: () => reply });
  assert.equal(await grade("UNKNOWN"), null);
  assert.equal(await gradeGrammar(card, card.sentences[0], " ?", { judge: noJudge }), null);
  assert.equal((await grade("NO | Try the other form.")).feedback, "Try the other form.");
  assert.equal((await grade("YES")).correct, true);
  assert.equal((await grade(`NO | ${card.sentences[0].answer}`)).feedback, "");
});

test("one correct unrevealed answer collects just that exercise permanently", () => {
  assert.equal(grammarCredit({}, { correct: false }).collected, false);
  assert.equal(grammarCredit({}, { correct: true, revealed: true }).collected, false);
  const progress = grammarCredit({}, { correct: true, hints: 1 });
  assert.equal(progress.collected, true);
  assert.equal(grammarCredit(progress, { correct: false }).collected, true);
  assert.equal(suggestedGrammarRating({ correct: true }, {}), "good");
  assert.equal(suggestedGrammarRating({ correct: true }, progress), "easy");
});

test("picking one of two earns less than saying it", () => {
  const spoken = cards.find((card) => card.kind !== "choose");
  const picked = cards.find((card) => card.kind === "choose");
  assert.equal(grammarXp({ card: spoken, correct: true }), 5);
  assert.equal(grammarXp({ card: picked, correct: true }), 3);
  assert.equal(grammarXp({ card: spoken, correct: false }), 0);
});

test("a new card waits until the one it builds on has been practiced", () => {
  const card = cards.find((entry) => entry.buildsOn.length === 1);
  const queue = (progress) =>
    grammarQueues([card], new Map([[card.id, { reviewState: "new" }]]), progress, card.level);
  assert.deepEqual(queue({}).locked, [card]);
  assert.deepEqual(queue({ [card.buildsOn[0]]: { reviewCount: 1 } }).new, [card]);
});

test("course totals count collected exercises only and never contribute to Vocabulary", async () => {
  const {
    buildCourseProgressSummary,
    mergeCourseProgressSummaries,
    shouldSubscribeToCourseProgressMode,
  } = await import("../../utils/courseProgress.js");
  const { planMemorySlipSrsSync } = await import("../../utils/srsMemoryBridgePure.js");
  const summary = buildCourseProgressSummary({
    languageGrammarCards: [
      { cardId: cards[0].sentences[0].id, cefrLevel: "Pre-A1", completed: true },
      { cardId: cards[1].sentences[0].id, cefrLevel: "Pre-A1", collected: true },
    ],
  });
  assert.deepEqual(summary.grammar.levels.pre_a1, { completed: 1, total: 80 });
  assert.equal(summary.flashcards.levels.pre_a1.completed, 0);
  const old = buildCourseProgressSummary();
  delete old.grammar;
  assert.equal(mergeCourseProgressSummaries(summary, old).grammar.levels.pre_a1.completed, 1);
  assert.equal(buildCourseProgressSummary({ targetLang: "ja" }).grammar.levels.a1.total, GRAMMAR_COUNTS.ja.A1);
  assert.equal(buildCourseProgressSummary({ targetLang: "nah" }).grammar.levels.a1.total, 0);
  assert.equal(shouldSubscribeToCourseProgressMode("grammar", "grammar"), true);
  assert.equal(shouldSubscribeToCourseProgressMode("flashcards", "grammar"), false);
  assert.equal(
    planMemorySlipSrsSync({ sourceMode: "grammar", expectedAnswer: "casa", concept: "house" })
      .action,
    "skip",
  );
});

test("due patterns outrank learning, weak and new in a shared queue", () => {
  const snapshots = new Map(
    cards
      .slice(0, 4)
      .map((card, i) => [
        card.id,
        [{ reviewState: "new" }, { reviewState: "learning" }, { isLeech: true }, { isDue: true }][
          i
        ],
      ]),
  );
  const q = grammarQueues(cards.slice(0, 4), snapshots, {}, "Pre-A1");
  assert.deepEqual(
    [q.due[0], q.learning[0], q.weak[0], q.new[0]],
    [cards[3], cards[1], cards[2], cards[0]],
  );
});

test("a sibling unlocks the pattern prerequisite without sharing its own schedule", async () => {
  const level = await loadGrammarLevel("es", "A1", "en");
  const child = level.find(c => c.buildsOn.length === 1);
  const related = level.filter(c => c.patternId === child.buildsOn[0]);
  const progress = { [related[2].id]: { reviewCount: 1 } };
  const snapshots = new Map(level.map(c => [c.id, { reviewState: "new" }]));
  const queue = grammarQueues(level, snapshots, progress, "A1");
  assert.equal(queue.new.length, 1);
  assert.equal(queue.locked.length, level.length - 1);
  assert.deepEqual(grammarQueues([child], snapshots, progress, "A1").new, [child]);
});

test("placement, saved level and collection determine Grammar's own ceiling", () => {
  const levels = LEVELS;
  const totals = GRAMMAR_COUNTS.es;
  const setup = {
    levels,
    totals,
    completed: (level) => (level === "A2" ? totals.A2 : 0),
    selected: "C2",
  };
  assert.equal(grammarLevels(setup).level, "Pre-A1");
  const placed = grammarLevels({ ...setup, placement: "A2", selected: "A1" });
  assert.equal(placed.current, "B1");
  assert.equal(placed.level, "A1");
  assert.equal(placed.status.A2.percent, 100);
  assert.equal(placed.status.B1.percent, 0);
});

test("each exercise has one independently scheduled card with a prompt", async () => {
  for (const [lang, counts] of Object.entries(GRAMMAR_COUNTS)) {
    const ids = new Set();
    const prompts = new Set();
    for (const [level, total] of Object.entries(counts)) {
      const deck = await loadGrammarLevel(lang, level, "en");
      assert.equal(deck.length, total, lang + level);
      for (const card of deck) {
        assert.equal(card.sentence.id, card.id);
        assert.ok(card.id.startsWith(card.patternId + ":"));
        assert.ok(card.sentence.from && taskCopy[card.sentence.task], card.id);
        assert.notEqual(card.sentence.task, "swap");
        assert.notEqual(card.sentence.from, card.sentence.answer);
        assert.ok(!ids.has(card.id), card.id);
        ids.add(card.id);
        const s = card.sentence;
        const prompt = JSON.stringify([s.task, s.from, s.change, s.options, s.answer]);
        assert.ok(!prompts.has(prompt), card.id);
        prompts.add(prompt);
      }
    }
    assert.equal(ids.size, lang === "es" ? 936 : 992);
  }
});

test("preview migration credits seen answers once and keeps newer exercise histories", async () => {
  const { splitGrammarProgress } = await import("../../utils/grammarMigration.js");
  const id = "grammar:es:origin";
  const [a,b,c,d] = [1,2,3,4].map(n => id + ":" + n);
  const records = {
    [id]: { cardId: id, targetLang: "es", cefrLevel: "Pre-A1", collected: true,
      correctSentences: [a,b,c], seenAt: { [d]: 1 } },
    [b]: { collected: true, reviewCount: 7 },
  };
  let total = 2;
  const tx = {
    get: ref => ({ data: () => records[ref] }),
    set: (ref, patch) => { records[ref] = { ...records[ref], ...patch }; },
  };
  for (let run = 0; run < 2; run++) {
    await splitGrammarProgress(tx, id, key => key, (_, delta) => { total += delta; });
  }
  assert.equal(total, 3);
  assert.equal(records[a].collected, true);
  assert.equal(records[b].reviewCount, 7);
  assert.equal(records[c].collected, true);
  assert.equal(records[d].collected, false);
});

test("only one new exercise opens at once, and the next one practices a different pattern", async () => {
  const deck = await loadGrammarLevel("en", "Pre-A1", "en");
  const snapshots = new Map(deck.map(card => [card.id, { reviewState: "new" }]));
  const initial = grammarQueues(deck, snapshots, {}, "Pre-A1");
  assert.deepEqual(initial.new, [deck[0]]);
  assert.equal(initial.locked.length, deck.length - 1);
  snapshots.set(deck[0].id, { reviewState: "learning" });
  const next = grammarQueues(deck, snapshots, { [deck[0].id]: { reviewCount: 1 } }, "Pre-A1");
  assert.deepEqual(next.new, [initial.locked[0]]);
  assert.notEqual(next.new[0].patternId, deck[0].patternId);
  assert.deepEqual(next.learning, [deck[0]]);
});

test("open replies allow different details and never award a contradictory correction", async () => {
  const [card] = await loadGrammarLevel("en", "Pre-A1", "en");
  const s = card.sentence;
  assert.equal(s.task, "respond");
  assert.equal(s.from, "Where do you live?");
  assert.equal(s.change, undefined);
  assert.equal(s.idea, undefined);
  const grade = (value, reply) => gradeGrammar(card, s, value, { judge: prompt => {
    assert.match(prompt, /articles/);
    assert.match(prompt, /Accept different facts/);
    return reply;
  } });
  assert.deepEqual(await grade("I live in a treehouse.", "YES"),
    { correct: true, accepted: "I live in a treehouse." });
  assert.deepEqual(await grade("I live in doghouse", "NO | Add an article. | I live in a doghouse."),
    { correct: false, feedback: "Add an article.", correction: "I live in a doghouse." });
  assert.equal(await grade("I live in doghouse", "YES | You forgot the article."), null);
  assert.deepEqual(await grade("I live in doghouse", "NO | Use an article before a singular count noun."),
    { correct: false, feedback: "Use an article before a singular count noun." });
});


test("assistant gives an answer and concrete explanation without awarding collection credit", async () => {
  const { grammarHelp } = await import("../../utils/grammarGrading.js");
  const [card] = await loadGrammarLevel("es", "Pre-A1", "en");
  const text = await grammarHelp(card, card.sentence, "en", "Soy en Chile", prompt => {
    assert.ok(prompt.includes(card.sentence.answer));
    assert.ok(prompt.includes("Soy en Chile"));
    return "Use de to state where you are from.";
  });
  assert.ok(!text.includes(card.sentence.answer));
  assert.ok(text.includes("Use de"));
  assert.equal(grammarCredit({}, { correct: true, revealed: true }).collected, false);
});


test("assistant presentation rejects verbose meta commentary and removes Markdown", async () => {
  const { grammarHelp } = await import("../../utils/grammarGrading.js");
  const [card] = await loadGrammarLevel("es", "Pre-A1", "en");
  const help = reply => grammarHelp(card, card.sentence, "en", "", () => reply);
  assert.equal(await help(JSON.stringify({explanation: "Use **de** for origin."})), "Use de for origin.");
  const fallback = await help("Here is a brief explanation for a Pre-A1 learner: What the JSON data means...");
  assert.ok(!/JSON|learner|Pre-A1|Here is/.test(fallback));
});
