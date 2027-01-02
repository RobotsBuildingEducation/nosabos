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
import { loadGrammarCatalog, loadGrammarPatternCatalog, loadGrammarLevel } from "./loader.js";
import { grammarQuestion, grammarCopy, taskCopy, threadCopy } from "./copy.js";
import { gradeGrammar, matchGrammar } from "../../utils/grammarGrading.js";
import {
  grammarCredit,
  grammarFocusSuccess,
  pickGrammarForFocus,
  grammarLevels,
  grammarQueues,
  grammarSequence,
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
      assert.ok(taskCopy[s.instruction || s.task], s.id);
      // Their own idea has no marked answer and no first letters to give away.
      if (!s.open) assert.ok(s.offsets.length && s.start && s.start !== s.answer, s.id);
      if (!s.open) assert.deepEqual(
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
      for (const text of [card.name, card.tip.rule, card.hint]) {
        assert.ok(text?.trim(), `${lang} ${card.id}`);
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
    for (const text of [card.name, card.tip.rule, card.hint]) {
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
  // An accent on any other word is only a missing key.
  const aqui = past.sentences.find((entry) => entry.answer === "Anoche comimos aquí.");
  assert.deepEqual(await gradeGrammar(past, aqui, "Anoche comimos aqui", { judge: noJudge }), { correct: true });
  // Nobody can fix a spoken answer by typing an accent.
  const heard = await gradeGrammar(past, s, strip(s.answer), { judge: noJudge, spoken: true });
  assert.deepEqual(heard, { correct: false });
});

test("an accent counts where it is the only difference between right and wrong", async () => {
  const friends = (await loadGrammarLevel("pl", "A1", "en")).filter((card) => card.slug === "friend");
  const say = (n, text, spoken) => gradeGrammar(friends[n - 1], friends[n - 1].sentence, text, { judge: noJudge, spoken });
  for (const spoken of [true, false]) {
    assert.deepEqual(await say(2, "Sara jest moją przyjaciółką", spoken), { correct: true });
    assert.deepEqual(await say(2, "Sara jest moją przyjaciółka", spoken), { correct: false });
  }
  assert.deepEqual(await say(4, "przyjaciółką"), { correct: true });
  assert.deepEqual(await say(4, "przyjaciółka"), { correct: false, checkAccents: true });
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
        assert.ok(card.sentence.from && taskCopy[card.sentence.instruction || card.sentence.task], card.id);
        // "What does this mean?" shows the sentence. Its answer is the meaning.
        if (card.sentence.instruction !== "meaning") assert.notEqual(card.sentence.from, card.sentence.answer);
        assert.ok(!ids.has(card.id), card.id);
        ids.add(card.id);
        const s = card.sentence;
        const prompt = JSON.stringify([s.instruction, s.task, s.from, s.change, s.options, s.answer]);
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

test("Grammar waits for progress even when the level loads first", async () => {
  const deck = await loadGrammarLevel("es", "Pre-A1", "en");
  const empty = { due: [], learning: [], weak: [], new: [], scheduled: [], locked: [] };
  for (const pending of [null, undefined]) {
    assert.deepEqual(grammarQueues([], new Map(), pending, "Pre-A1"), empty);
    assert.deepEqual(grammarQueues(deck, new Map(), pending, "Pre-A1"), empty);
  }
  const snapshots = new Map(deck.map(card => [card.id, { reviewState: "new" }]));
  assert.deepEqual(grammarQueues(deck, snapshots, {}, "Pre-A1").new, [deck[0]]);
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

test("plural questions put the quantity in the instruction and leave the original phrase alone", async () => {
  const deck = await loadGrammarLevel("es", "Pre-A1", "en");
  const plurals = deck.filter(card => card.slug === "plural");
  assert.equal(plurals.length, 4);
  for (const lang of SUPPORT_LANGUAGE_CODES) {
    plurals.forEach((card, i) => {
      const question = grammarQuestion(card, card.sentence, lang);
      assert.equal(question.sentence, card.sentence.from);
      assert.ok(question.instruction.includes(String([2, 3, 4, 2][i])));
      assert.ok(!question.instruction.includes(card.sentence.change));
    });
  }
  const { instruction, sentence } = grammarQuestion(plurals[0], plurals[0].sentence, "en");
  assert.deepEqual([instruction, sentence], ["Say the whole phrase with 2 instead of 1", "un libro"]);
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

test("new grammar cards rotate formats without losing cards or reordering siblings", async () => {
  for (const [lang, levels] of Object.entries(GRAMMAR_COUNTS)) {
    for (const level of Object.keys(levels)) {
      const deck = await loadGrammarLevel(lang, level, "en");
      const sequence = grammarSequence(deck);
      assert.equal(sequence.length, deck.length);
      assert.deepEqual(new Set(sequence), new Set(deck));
      assert.deepEqual(grammarSequence(deck), sequence);
      const siblings = new Map();
      for (const [i, card] of sequence.entries()) {
        const s = card.sentence;
        assert.notEqual(card.patternId, sequence[i - 1]?.patternId, card.id);
        const formatOf = (entry) => entry?.sentence.instruction || entry?.sentence.task;
        if (formatOf(sequence[i - 1]) === formatOf(card)) {
          assert.notEqual(formatOf(sequence[i - 2]), formatOf(card), card.id);
        }
        const position = (siblings.get(card.patternId) ?? 0) + 1;
        siblings.set(card.patternId, position);
        assert.equal(card.id, card.patternId + ":" + position);
        if (s.task === "complete" && !s.open) assert.equal(s.before + s.highlight[0] + s.after, s.answer);
      }
    }
  }
});

test("color questions name the requested color and leave the noun phrase alone", async () => {
  const deck = await loadGrammarLevel("es", "Pre-A1", "en");
  const colors = deck.filter(card => card.slug === "colors");
  assert.equal(colors.length, 4);
  // The third one is put in order, so it has no color to name.
  assert.equal(colors[2].sentence.task, "order");
  for (const [i, card] of colors.entries()) {
    if (i === 2) continue;
    const color = ["white", "red", "black", "blue"][i];
    const { instruction, sentence } = grammarQuestion(card, card.sentence, "en");
    assert.equal(instruction, "Add the color " + color + " and say the whole phrase");
    assert.equal(sentence, ["la casa", "el coche", "la mesa", "la puerta"][i]);
    for (const lang of SUPPORT_LANGUAGE_CODES) {
      const q = grammarQuestion(card, card.sentence, lang);
      assert.equal(q.sentence, card.sentence.from);
      assert.ok(!q.instruction.includes(card.sentence.answer));
      assert.notEqual(q.instruction, taskCopy.change[lang]);
    }
  }
});

test("screen and voice prompts never use arrows, color symbols or unresolved instructions", async () => {
  for (const [language, levels] of Object.entries(GRAMMAR_COUNTS)) {
    for (const level of Object.keys(levels)) {
      for (const card of await loadGrammarLevel(language, level, "en")) {
        for (const lang of SUPPORT_LANGUAGE_CODES) {
          const q = grammarQuestion(card, card.sentence, lang);
          assert.equal(q.sentence, card.sentence.from);
          assert.ok(q.instruction?.trim(), card.id);
          assert.doesNotMatch(q.instruction + q.sentence, /[→⚪🔴⚫🔵]|undefined|\{\w+\}/u, card.id);
        }
      }
    }
  }
});

test("Grammar Focus uses the Vocabulary queue without exposing locked cards", () => {
  const [weak, fresh, locked, due] = cards;
  const queues = { due: [], learning: [], weak: [weak], new: [fresh], scheduled: [], locked: [locked] };
  const snapshots = new Map([
    [weak.id, { reviewState: "scheduled", lapseCount: 2, masteryStage: 2, consecutiveCorrect: 0 }],
    [fresh.id, { reviewState: "new" }],
    [due.id, { reviewState: "due", schedulerState: "relearning" }],
  ]);
  const pick = session => pickGrammarForFocus(queues, snapshots, null, session, 1000);
  assert.equal(pick({}).practiceStatus, "weak");
  assert.equal(pick({ weak: 2 }).card, fresh);
  queues.due.push(due);
  assert.equal(pick({ reviewed: new Set([due.id]) }).card, due);
  assert.equal(pick({ last: due.id }).card, weak);
  queues.due = queues.new = queues.weak = [];
  assert.equal(pick({}), null);
});

test("Grammar Focus rotates missed cards and keeps the final unfinished exercise playable", () => {
  const [a, b] = cards;
  const focus = { entries: [a, b].map(card => ({ id: card.id, card })), outcomes: {} };
  const queues = { due: [], learning: [], weak: [], new: [cards[2]], scheduled: [] };
  const pick = () => pickGrammarForFocus(queues, new Map(), focus, { last: a.id });
  assert.equal(pick().card, b);
  focus.outcomes[b.id] = { success: true };
  assert.equal(pick().card, a);
  focus.outcomes[a.id] = { success: true };
  assert.equal(pick(), null);
});

test("Grammar Goal and Repair require both independent correctness and a passing recall rating", () => {
  for (const rating of ["again", "hard", "good", "easy"]) {
    assert.equal(grammarFocusSuccess({ rating, correct: true }), ["good", "easy"].includes(rating));
    assert.equal(grammarFocusSuccess({ rating, correct: false }), false);
    assert.equal(grammarFocusSuccess({ rating, correct: true, revealed: true }), false);
  }
});

test("ideas to join are shown as they read on their own", async () => {
  for (const language of Object.keys(GRAMMAR_COUNTS)) {
    for (const card of await loadGrammarCatalog(language, null, "en")) {
      const s = card.sentence;
      if (s.task !== "join") continue;
      assert.equal(s.from, `${s.left} + ${s.right}`);
      assert.doesNotMatch(s.left + "|" + s.right, /(?:^|\|)[\s,、]|[,、](?:\||$)/u, card.id);
    }
  }
  const second = async (language, level, id) =>
    (await loadGrammarLevel(language, level, "en")).find(c => c.id === `grammar:${language}:${id}`).sentence;
  // The learner moves the verb, so the card can't have moved it already.
  assert.equal((await second("de", "A1", "because:2")).right, "es war kalt");
  assert.equal((await second("nl", "A1", "because:2")).right, "het was koud");
  assert.equal((await second("ga", "A1", "because:2")).right, "bhí sé fuar");
});

test("sentences have no repeated or unjoined words", async () => {
  // Words these languages really do say twice in a row.
  const twice = { fr: ["nous", "vous"], nl: ["je"], en: ["had", "that"] };
  for (const language of Object.keys(GRAMMAR_COUNTS)) {
    for (const card of await loadGrammarCatalog(language, null, "en")) {
      const text = card.sentence.answer || card.sentence.from;
      for (const [, word] of text.matchAll(/(?<![\p{L}’'])(\p{L}+) \1(?![\p{L}’'])/giu)) {
        assert.ok(twice[language]?.includes(word.toLowerCase()), card.id + " " + text);
      }
      if (language === "fr") assert.doesNotMatch(text, /\b(?:si|que) ils?\b/i, card.id);
    }
  }
});

test("a form card names its helper and accepts every form that fits", async () => {
  const deck = await loadGrammarLevel("es", "A2", "en");
  const find = id => deck.find(c => c.id === "grammar:es:" + id);
  const just = find("just:2");
  assert.equal(grammarQuestion(just, just.sentence, "en").instruction, "Put the marked word in the right form with “acabar de”");
  const past = find("past-regular:2");
  assert.equal(grammarQuestion(past, past.sentence, "en").instruction, taskCopy.form.en);
  for (const [card, answer, rule] of [
    [past, "Anoche comí aquí", /any form that is also correct here/],
    [just, "Ana acababa de llamar", /with “acabar de”/],
    [deck.find(c => c.sentence.task === "order"), "Pan compró Ana", /Accept any natural word order/],
  ]) {
    const result = await gradeGrammar(card, card.sentence, answer, { judge: prompt => {
      assert.match(prompt, rule);
      return "YES";
    } });
    assert.equal(result.correct, true);
  }
});

test("a guided card has one clear job and only its own grammar can make it wrong", async () => {
  for (const lang of SUPPORT_LANGUAGE_CODES) {
    const cards = (await loadGrammarLevel("en", "A2", lang)).filter(c => c.slug === "used");
    assert.equal(cards.length, 16);
    for (const card of cards) {
      const s = card.sentence;
      const question = grammarQuestion(card, s, lang);
      assert.ok(s.focus && /used to/.test(s.answer), card.id);
      assert.ok(question.instruction && question.tip.includes("used to"), card.id);
      assert.equal(card.why, question.tip);
      // A gap they fill with their own idea comes with an example.
      assert.equal(Boolean(question.example), s.task === "complete" && s.open === true, card.id);
    }
  }
  const cards = (await loadGrammarLevel("en", "A2", "es")).filter(c => c.slug === "used");
  const say = (n, attempt, verdict, spoken) => gradeGrammar(cards[n - 1], cards[n - 1].sentence, attempt, {
    supportLang: "es", spoken, judge: prompt => {
      assert.match(prompt, /Check ONE thing/);
      assert.equal(/This was spoken/.test(prompt), Boolean(spoken));
      return verdict;
    },
  });
  // Just the missing words are enough, and a slip elsewhere still counts.
  assert.deepEqual(await say(3, "used to"), { correct: true });
  assert.deepEqual(await say(4, "I used to work in museum", "YES | I used to work in a museum."), { correct: true });
  assert.deepEqual(await say(7, "I used to have dog", "YES | I used to have a dog.", true),
    { correct: true, accepted: "I used to have a dog." });
  assert.deepEqual(await say(7, "I used to going", "NO | I used to go. | Usa el verbo simple."),
    { correct: false, feedback: "Usa el verbo simple.", correction: "I used to go." });
  assert.equal(await say(7, "hm", "UNKNOWN"), null);
  assert.deepEqual(await say(1, "No"), { correct: true });
  assert.deepEqual(await say(1, "Yes"), { correct: false });
});

test("every card says what to do, explains its grammar and leaves nothing to guess", async () => {
  for (const language of Object.keys(GRAMMAR_COUNTS)) {
    for (const lang of SUPPORT_LANGUAGE_CODES) {
      for (const card of await loadGrammarCatalog(language, null, lang)) {
        const s = card.sentence;
        const q = grammarQuestion(card, s, lang);
        const id = `${card.id} in ${lang}`;
        // The job, the thing to work on and a line that explains the grammar.
        assert.ok(q.instruction.trim() && q.sentence.trim() && q.tip.trim(), id);
        assert.equal(card.why, q.tip, id);
        assert.doesNotMatch(q.instruction + q.sentence + q.tip, /\bundefined\b|\bnull\b|\{\w+\}|[[\]~]/, id);
        // Every card has an answer of its own, so none of them is a chat.
        assert.ok(s.answer.trim(), id);
        // A learner who finishes a sentence their own way always sees one done.
        assert.equal(Boolean(q.example), s.open === true && s.task === "complete", id);
        // The example is the sentence on the card with the gap filled in.
        if (q.example && !s.focus) assert.ok(s.example.startsWith(s.before) && s.example.endsWith(s.after) && s.example.length > s.from.length - 3, id);
        // They know what the sentence should say, unless that is the question
        // or up to them.
        const said = s.open || ["meaning", "which"].includes(s.instruction) || language === lang;
        // The guided cards carry their own meaning in the tip.
        if (!s.focus) assert.equal(Boolean(q.shouldMean), !said, id);
        if (s.task === "choose") {
          assert.equal(new Set(q.options).size, 2, id);
          assert.ok(q.options.includes(s.correct) && q.options.includes(s.wrong), id);
        } else if (!s.open) {
          assert.ok(!q.sentence.includes(s.answer), id);
        }
      }
    }
  }
});

test("a parts card gives every word of its answer", async () => {
  const letters = (text) => [...text.toLowerCase().replace(/[^\p{L}\p{M}\d]/gu, "")].sort().join("");
  for (const language of Object.keys(GRAMMAR_COUNTS)) {
    for (const { id, sentence: s } of await loadGrammarCatalog(language, null, "en")) {
      if (s.task !== "order") continue;
      assert.equal(letters(s.from), letters(s.answer), id);
      assert.ok(s.from.split(" · ").length >= 3, id);
    }
  }
});

test("each course mixes picking, building and their own ideas at every level", async () => {
  for (const [language, levels] of Object.entries(GRAMMAR_COUNTS)) {
    for (const level of Object.keys(levels)) {
      const deck = await loadGrammarLevel(language, level, "en");
      const formats = new Map();
      for (const { sentence: s } of deck) {
        const format = s.instruction || s.task;
        formats.set(format, (formats.get(format) || 0) + 1);
      }
      assert.ok(formats.size >= 6, `${language} ${level} ${formats.size}`);
      for (const [format, n] of formats) assert.ok(n / deck.length <= 0.6, `${language} ${level} ${format}`);
      // Most answers are checked on the phone, so few cards wait for the AI.
      assert.ok((formats.get("yours") || 0) / deck.length <= 0.2, `${language} ${level}`);
    }
  }
});

test("a meaning card is read in the app's language", async () => {
  const deck = await loadGrammarLevel("de", "Pre-A1", "ar");
  const meaning = deck.find((card) => card.sentence.instruction === "meaning");
  const q = grammarQuestion(meaning, meaning.sentence, "ar");
  assert.equal(q.sentence, meaning.sentence.answer);
  assert.equal(meaning.sentence.optionsInAppLanguage, true);
  for (const option of q.options) assert.match(option, /\p{Script=Arabic}/u);
  const which = deck.find((card) => card.sentence.instruction === "which");
  const asked = grammarQuestion(which, which.sentence, "ar");
  assert.equal(which.sentence.fromInAppLanguage, true);
  assert.match(asked.sentence, /\p{Script=Arabic}/u);
  for (const option of asked.options) assert.doesNotMatch(option, /\p{Script=Arabic}/u);
  for (const card of [meaning, which]) {
    const grade = (text) => gradeGrammar(card, card.sentence, text, { judge: noJudge });
    assert.deepEqual(await grade(card.sentence.correct), { correct: true });
    assert.deepEqual(await grade(card.sentence.wrong), { correct: false });
  }
});

test("a word printed on the card has to stay as it is", async () => {
  const say = async (language, slug, attempt, fixed) => {
    const level = { want: "Pre-A1", because: "A1" }[slug];
    const card = (await loadGrammarLevel(language, level, "en")).filter((entry) => entry.slug === slug)[3];
    return gradeGrammar(card, card.sentence, attempt, { judge: () => `WORD | ${fixed} | Change it.` });
  };
  const wrong = (fixed) => ({ correct: false, feedback: "Change it.", correction: fixed });
  const right = (fixed) => ({ correct: true, accepted: fixed });
  for (const [language, slug, attempt, fixed, verdict] of [
    ["fr", "want", "Je veut du café", "Je veux du café.", wrong],
    ["ja", "want", "水を欲しいです", "水が欲しいです。", wrong],
    ["es", "want", "Quiere agua", "Quiero agua.", wrong],
    ["es", "want", "agua", "Quiero agua.", right],
    ["de", "because", "Wir blieben zu Hause, weil ich war krank", "Wir blieben zu Hause, weil ich krank war.", wrong],
    ["de", "want", "Ich möchte ein Hund", "Ich möchte einen Hund.", right],
    // Accents are only a missing key, and the gap alone is enough.
    ["de", "want", "ich mochte ein hund", "Ich möchte einen Hund.", right],
    ["de", "want", "ein Hund", "Ich möchte einen Hund.", right],
    ["ja", "want", "水", "水が欲しいです。", right],
    ["fr", "because", "On est restés à la maison parce que j’étais malades", "On est restés à la maison parce que j’étais malade.", right],
    ["fr", "because", "On est restés à la maison parce qu'il était malades", "On est restés à la maison parce qu’il était malade.", right],
  ]) assert.deepEqual(await say(language, slug, attempt, fixed), verdict(fixed), attempt);
});

test("their own idea can be anything, and only the card's grammar can be wrong", async () => {
  for (const language of Object.keys(GRAMMAR_COUNTS)) {
    const card = (await loadGrammarLevel(language, "A1", "en")).find((entry) => entry.sentence.instruction === "yours");
    const s = card.sentence;
    const say = (attempt, verdict) => gradeGrammar(card, s, attempt, { judge: (prompt) => {
      assert.match(prompt, /finished a sentence with their own idea/);
      assert.match(prompt, /They may give only the missing words/);
      assert.match(prompt, /only slips are in their own nouns/);
      // The example's own detail is never what the answer is checked for.
      assert.equal(JSON.parse(prompt.split("\n").at(-1)).focus, undefined, card.id);
      return verdict;
    } });
    const idea = s.from.replace("___", "xyz");
    assert.deepEqual(await say(idea, "WORD | A tidy sentence."), { correct: true, accepted: "A tidy sentence." }, card.id);
    assert.deepEqual(await say(idea, "CLEAN"), { correct: true, accepted: idea }, card.id);
    assert.deepEqual(await say(idea, "PATTERN | Fixed. | One thing."), { correct: false, feedback: "One thing.", correction: "Fixed." }, card.id);
    assert.equal(await say(idea, "UNKNOWN"), null, card.id);
    // The question said back is not an answer.
    assert.deepEqual(await gradeGrammar(card, s, s.from, { judge: noJudge }), { correct: false }, card.id);
  }
});
