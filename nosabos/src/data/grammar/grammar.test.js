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
import { grammarQuestion, grammarCopy, taskCopy, threadCopy } from "./copy.js";
import { dialogueHelp, gradeGrammar, matchGrammar } from "../../utils/grammarGrading.js";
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

test("screen and voice get only the question for beginner replies in every language pair", async () => {
  for (const target of Object.keys(GRAMMAR_COUNTS)) {
    for (const lang of SUPPORT_LANGUAGE_CODES) {
      for (const level of ["Pre-A1", "A1"]) {
        const deck = await loadGrammarLevel(target, level, lang);
        const replies = deck.filter(c => c.sentence.task === "respond");
        assert.ok(replies.length > 0, target + level);
        for (const card of deck) {
          const s = card.sentence;
          const question = grammarQuestion(card, s, lang);
          assert.ok(question.instruction);
          assert.doesNotMatch(question.sentence, /undefined/);
          if (s.dialogue) {
            assert.equal(s.answer, "");
            assert.deepEqual(question, { instruction: taskCopy[s.instruction][lang], sentence: s.from });
          } else assert.ok(!question.sentence.includes(s.answer), card.id);
          if (s.task !== "respond") continue;
          assert.deepEqual(question, {
            instruction: taskCopy[card.slug === "home" ? "fullReply" : "respond"][lang],
            sentence: s.from,
          });
          assert.equal(s.change, undefined);
          assert.equal(s.idea, undefined);
          assert.doesNotMatch(s.from, /___/);
        }
      }
    }
  }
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
  assert.deepEqual(grammarQuestion(plurals[0], plurals[0].sentence, "en"), {
    instruction: "Say the whole phrase with 2 instead of 1",
    sentence: "un libro",
  });
});

test("personal questions never expose the saved name or pet and accept other details", async () => {
  const deck = await loadGrammarLevel("es", "Pre-A1", "en");
  for (const [slug, prompt, reply] of [
    ["name", "¿Cómo te llamas?", "Me llamo Julia."],
    ["have", "¿Qué tienes?", "Tengo dos perros."],
  ]) {
    const card = deck.find(c => c.slug === slug);
    const s = card.sentence;
    assert.equal(grammarQuestion(card, s, "en").sentence, prompt);
    for (const spoken of [true, false]) {
      const result = await gradeGrammar(card, s, reply, { spoken, judge: input => {
        assert.match(input, /Accept different facts/);
        return "YES";
      } });
      assert.equal(result.accepted, reply);
      assert.equal(grammarCredit({}, result).collected, true);
    }
  }
});

test("open replies allow different details and never award a contradictory correction", async () => {
  const card = (await loadGrammarLevel("es", "A1", "en")).find(c => c.slug === "going");
  const s = card.sentence;
  assert.equal(s.task, "respond");
  assert.equal(s.from, "¿Qué vas a hacer?");
  assert.equal(s.change, undefined);
  const grade = (value, reply) => gradeGrammar(card, s, value, { judge: prompt => {
    assert.match(prompt, /articles/);
    assert.match(prompt, /Accept different facts/);
    return reply;
  } });
  assert.deepEqual(await grade("Voy a comprar un libro.", "YES"),
    { correct: true, accepted: "Voy a comprar un libro." });
  assert.deepEqual(await grade("Voy comprar un libro", "NO | Add a after voy. | Voy a comprar un libro."),
    { correct: false, feedback: "Add a after voy.", correction: "Voy a comprar un libro." });
  assert.equal(await grade("Voy comprar un libro", "YES | You forgot a."), null);
  assert.deepEqual(await grade("Voy comprar un libro", "NO | Use a before the infinitive."),
    { correct: false, feedback: "Use a before the infinitive." });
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
      const prompts = new Set();
      for (const [i, card] of sequence.entries()) {
        const s = card.sentence;
        assert.notEqual(card.patternId, sequence[i - 1]?.patternId, card.id);
        if (sequence[i - 1]?.sentence.task === s.task) {
          assert.notEqual(sequence[i - 2]?.sentence.task, s.task, card.id);
        }
        const position = (siblings.get(card.patternId) ?? 0) + 1;
        siblings.set(card.patternId, position);
        assert.equal(card.id, card.patternId + ":" + position);
        if (!["complete", "compose"].includes(s.task)) continue;
        assert.ok(!prompts.has(s.from), card.id);
        prompts.add(s.from);
        assert.ok(!s.from.includes(s.answer), card.id);
        if (s.task === "complete") {
          assert.equal(s.before + s.highlight[0] + s.after, s.answer);
        } else {
          assert.ok(s.left && s.right && s.answer.includes(s.left) && s.answer.includes(s.right));
        }
      }
    }
  }
});

test("new open formats accept other sentences and keep the model behind help", async () => {
  const deck = await loadGrammarLevel("en", "Pre-A1", "es");
  for (const [id, answer, rule] of [
    ["bag:2", "I lost my bag.", /Accept any natural completion/],
    ["at:2", "They are at the market.", /using both supplied parts/],
  ]) {
    const card = deck.find(c => c.id === "grammar:en:" + id);
    const s = card.sentence;
    assert.notEqual(answer, s.answer);
    const question = grammarQuestion(card, s, "es");
    assert.deepEqual(question, { instruction: taskCopy[s.task].es, sentence: s.from });
    for (const spoken of [false, true]) {
      const result = await gradeGrammar(card, s, answer, { spoken, judge: prompt => {
        assert.match(prompt, rule);
        return "YES";
      } });
      assert.deepEqual(result, { correct: true, accepted: answer });
      assert.equal(grammarCredit({}, result).collected, true);
      assert.equal((await gradeGrammar(card, s, s.answer, { spoken, judge: noJudge })).correct, true);
      assert.equal((await gradeGrammar(card, s, s.from, { spoken, judge: noJudge })).correct, false);
    }
  }
});

test("each course distributes the eleven skills and reserves reporting for B1 onward", async () => {
  const totals = {};
  for (const [language, levels] of Object.entries(GRAMMAR_COUNTS)) {
    const counts = {};
    let size = 0;
    for (const level of Object.keys(levels)) {
      const deck = await loadGrammarLevel(language, level, "en");
      size += deck.length;
      const formats = new Set();
      for (const card of deck) {
        const s = card.sentence;
        formats.add(s.task);
        counts[s.task] = (counts[s.task] || 0) + 1;
        totals[s.task] = (totals[s.task] || 0) + 1;
        const q = grammarQuestion(card, s, "en");
        assert.ok(q.instruction && q.sentence && !q.sentence.includes("undefined"), card.id);
        if (s.dialogue) {
          assert.equal(matchGrammar(card, s, s.from), null);
          assert.equal(s.meaning, undefined);
          assert.equal(s.options, undefined);
          assert.equal(s.change, undefined);
        } else {
          const saved = s.correct ?? s.answer;
          assert.ok(saved, card.id);
          assert.ok((await gradeGrammar(card, s, saved, { judge: noJudge })).correct, card.id);
        }
      }
      assert.equal(formats.has("report"), ["B1", "B2", "C1", "C2"].includes(level));
      assert.ok(formats.size >= 9, language + level);
    }
    assert.equal(Object.keys(counts).length, 11);
    for (const [task, n] of Object.entries(counts)) {
      assert.ok(n / size >= 0.08 && n / size <= 0.10, language + task + n);
    }
  }
  for (const n of Object.values(totals)) assert.ok(n / 11848 >= 0.085 && n / 11848 <= 0.095);
});

test("dialogue grades the stated task and only generates an example on explicit help", async () => {
  const deck = await loadGrammarLevel("en", "B1", "es");
  for (const task of ["respond", "answer", "change", "ask", "report", "join"]) {
    const card = deck.find(c => c.sentence.dialogue && c.sentence.task === task);
    const s = card.sentence;
    const grade = (attempt, verdict) => gradeGrammar(card, s, attempt, {
      supportLang: "es",
      judge: prompt => {
        assert.ok(prompt.includes(taskCopy[s.instruction].en));
        assert.ok(prompt.includes(s.from));
        return verdict;
      },
    });
    assert.equal(await grade(s.from, "YES"), null);
    assert.equal(await grade("test", "UNKNOWN"), null);
    assert.equal(await grade("test", "NO | try again"), null);
    assert.deepEqual(await grade("my reply", "YES"), { correct: true, accepted: "my reply" });
    assert.deepEqual(await grade("oops", "NO | Revisa el verbo. | A corrected reply."),
      { correct: false, feedback: "Revisa el verbo.", correction: "A corrected reply." });
    const example = { answer: "A possible reply.", explanation: "Una explicación." };
    assert.deepEqual(await dialogueHelp(card, s, "es", "", prompt => {
      assert.ok(prompt.includes(taskCopy[s.instruction].en));
      return JSON.stringify(example);
    }), example);
    await assert.rejects(dialogueHelp(card, s, "es", "", () => JSON.stringify({ ...example, answer: s.from })));
  }
});

test("color questions name the requested color and leave the noun phrase alone", async () => {
  const deck = await loadGrammarLevel("es", "Pre-A1", "en");
  const colors = deck.filter(card => card.slug === "colors");
  assert.equal(colors.length, 4);
  for (const [i, card] of colors.entries()) {
    const color = ["white", "red", "black", "blue"][i];
    assert.deepEqual(grammarQuestion(card, card.sentence, "en"), {
      instruction: "Add the color " + color + " and say the whole phrase",
      sentence: ["la casa", "el coche", "la mesa", "la puerta"][i],
    });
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
