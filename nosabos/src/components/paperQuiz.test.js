import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import test from "node:test";
import { build } from "esbuild";

// The app's files import each other without their endings, which only a bundler
// understands, so what is tested here is put together first.
const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from "./RPGGame/paper/quiz";
      export { QUESTS } from "./RPGGame/paper/maps/quests";
      export { ITEM_IDS } from "./RPGGame/paper/items";
      export { PAPERS, SLIPS } from "./RPGGame/paper/forms";
      export { dealRun } from "./RPGGame/content/slots";
      export * as manifests from "./RPGGame/episodes/manifests";
      export { STORIES } from "../../tests/browser/paper-questions";`,
    resolveDir: import.meta.dirname,
  },
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "error",
});
const { createQuiz, createStory, fromBeat, gradeSpoken, wordsFor, QUESTS, ITEM_IDS, PAPERS, SLIPS, dealRun, manifests, STORIES } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);

// Only the parts that are named have to be the same
const like = (got, want) => { for (const [k, v] of Object.entries(want)) if (v && typeof v === "object") like(got[k], v); else assert.equal(got[k], v); };
const pick = { kind: "pick", ask: ["¿Qué es?"], yes: ["¡Sí!"], no: ["No."], options: [{ text: "a", right: true }, { text: "b", reply: ["Eso es b."] }, { text: "c" }] };
const form = { kind: "form", ask: ["Escribe."], yes: ["¡Sí!"], no: ["No."], fields: [1, 2].map((n) => ({ name: [`${n}`], options: [{ text: `bien${n}`, right: true }, { text: `mal${n}`, reply: [`no ${n}`] }, { text: `peor${n}` }, { text: `nada${n}` }] })) };
const say = { kind: "say", ask: ["¿Y tú?"], yes: ["¡Sí!"], no: ["¿Cómo?"], samples: ["Un café con leche, por favor."] };
const at = (quiz, text, field = 0) => quiz.lists[field].findIndex((o) => o.text === text);
const fill = (quiz, ...words) => words.forEach((w, f) => quiz.fill(f, at(quiz, w, f)));

test("a question with answers to choose from: gives fewer points each time it is tried again", () => {
  const [first, second, third] = [[], ["b"], ["b", "c"]].map((wrong) => { const quiz = createQuiz(pick); for (const w of wrong) assert.equal(quiz.pick(at(quiz, w)).kind, "wrong"); assert.equal(quiz.pick(at(quiz, "a")).kind, "right"); return quiz.end.points; });
  assert.deepEqual([first, second, third], [100, 50, 25]);
});
test("a question with answers to choose from: answers a wrong one in their own words, strikes it out and does not take it twice", () => {
  const quiz = createQuiz(pick), b = at(quiz, "b");
  assert.deepEqual(quiz.pick(b).reply, ["Eso es b."]);
  assert.equal(quiz.out(b), true);
  assert.equal(quiz.pick(b), null);
  assert.equal(quiz.missed, 1);
  assert.deepEqual(quiz.pick(at(quiz, "c")).reply, ["No."]);
});
test("a question with answers to choose from: shows the answer after the last miss and lets the story go on", () => {
  const quiz = createQuiz({ ...pick, options: [...pick.options, { text: "d" }] });
  const kinds = ["b", "c", "d"].map((w) => quiz.pick(at(quiz, w)).kind);
  assert.deepEqual(kinds, ["wrong", "wrong", "shown"]);
  assert.deepEqual(quiz.end, { how: "shown", points: 0 });
  assert.equal(quiz.lists[0][quiz.filled[0]].text, "a");
  assert.equal(quiz.pick(at(quiz, "a")), null);
});
test("a question with answers to choose from: deals the answers in no fixed order", () => {
  const places = new Set(Array.from({ length: 80 }, () => at(createQuiz(pick), "a")));
  assert.equal(places.size, 3);
  assert.equal(pick.options[0].text, "a");
});
test("a question with answers to choose from: remembers what went wrong, for the pet to bring back", () => {
  const quiz = createQuiz({ ...pick, kind: "listen" });
  quiz.pick(at(quiz, "c"));
  assert.deepEqual(quiz.miss, { concept: "a", expectedAnswer: "a", userAnswer: "c", primitive: "listen-and-pick" });
});

test("a form: cannot be handed in half empty", () => {
  const quiz = createQuiz(form);
  fill(quiz, "bien1");
  assert.equal(quiz.full, false);
  assert.equal(quiz.check(), null);
});
test("a form: can be changed until it is handed in, and keeps what was right", () => {
  const quiz = createQuiz(form);
  fill(quiz, "mal1", "mal2");
  fill(quiz, "bien1");
  like(quiz.check(), { kind: "wrong", wrong: [1], reply: ["no 2"] });
  assert.deepEqual([quiz.sure(0), quiz.sure(1)], [true, false]);
  assert.equal(quiz.filled[1], null);
  assert.equal(quiz.fill(0, at(quiz, "mal1")), false);
  assert.equal(quiz.fill(1, at(quiz, "mal2", 1)), false);
  quiz.fill(1, at(quiz, "bien2", 1));
  assert.equal(quiz.check().kind, "right");
  assert.equal(quiz.end.points, 50);
});
test("a form: is filled in for you after the last miss", () => {
  const quiz = createQuiz(form);
  fill(quiz, "bien1");
  const kinds = ["mal2", "peor2", "nada2"].map((w) => { quiz.fill(1, at(quiz, w, 1)); return quiz.check().kind; });
  assert.deepEqual(kinds, ["wrong", "wrong", "shown"]);
  assert.deepEqual(quiz.filled.map((i, f) => quiz.lists[f][i].text), ["bien1", "bien2"]);
});

test("saying it aloud: never keeps anybody waiting", () => {
  const quiz = createQuiz(say);
  assert.deepEqual(quiz.leave(), { how: "left", points: 0 });
});
test("saying it aloud: takes whatever is said the first time, as the live game does", () => {
  const ends = ["full", "part", "miss"].map((grade) => { const quiz = createQuiz(say); quiz.say(grade, "mesa"); assert.equal(quiz.say("full"), null); return [quiz.end.how, quiz.end.points, Boolean(quiz.miss)]; });
  assert.deepEqual(ends, [["right", 100, false], ["done", 50, true], ["done", 25, true]]);
});
test("saying it aloud: hears whether it was near enough", () => {
  assert.equal(gradeSpoken("un cafe con leche por favor", say.samples), "full");
  assert.equal(gradeSpoken("xyz", say.samples), "part");
});

test("a story: goes from question to errand and back, and counts the last one twice", () => {
  const story = createStory([pick, "errand", say, pick]);
  assert.equal(story.next(), false);
  story.quiz.pick(at(story.quiz, "b")); story.quiz.pick(at(story.quiz, "a"));
  assert.equal(story.next(), true);
  assert.deepEqual([story.errand, story.quiz], [true, null]);
  story.next(); story.quiz.leave(); story.next();
  story.quiz.pick(at(story.quiz, "a")); story.next();
  // Not wanting to speak costs nothing
  assert.deepEqual([story.over, story.score, story.best], [true, 250, 300]);
  like(story.misses, [{ step: 0, userAnswer: "b" }]);
  assert.equal(story.next(), false);
});
test("a story: puts a stamp on its card for every step, by how it went", () => {
  const story = createStory([pick, pick, "errand", say, pick, pick]), hows = () => story.marks.map((m) => m.how);
  assert.deepEqual(story.marks.map((m) => m.kind), ["ask", "ask", "errand", "ask", "ask", "ask"]);
  assert.deepEqual(hows(), ["now", null, null, null, null, null]);
  story.quiz.pick(at(story.quiz, "a"));
  assert.equal(hows()[0], "now"); // not before it is put away
  story.next();
  story.quiz.pick(at(story.quiz, "b")); story.quiz.pick(at(story.quiz, "a")); story.next();
  assert.deepEqual(hows(), ["star", "tick", "now", null, null, null]);
  story.next(); story.quiz.leave(); story.next();
  assert.deepEqual(hows(), ["star", "tick", "star", "skip", "now", null]);
  story.quiz.pick(at(story.quiz, "a")); story.next(); story.quiz.pick(at(story.quiz, "a")); story.next();
  assert.deepEqual(hows(), ["star", "tick", "star", "skip", "star", "star"]);
});
test("a story: stamps no star on an answer it had to show", () => {
  const story = createStory([{ ...pick, options: [...pick.options, { text: "d" }] }, pick]);
  for (const w of ["b", "c", "d"]) story.quiz.pick(at(story.quiz, w));
  story.next();
  assert.equal(story.marks[0].how, "skip");
});

const all = Object.entries(STORIES).flatMap(([map, steps]) => steps.filter((s) => s !== "errand").map((q, i) => [`${map} ${i + 1}`, map, q]));
test("the twelve places: each have a story with every stage of their errand in it", () => {
  assert.deepEqual(Object.keys(STORIES).sort(), Object.keys(QUESTS).sort());
  for (const [map, steps] of Object.entries(STORIES)) assert.equal(steps.filter((s) => s === "errand").length, QUESTS[map].stages.length);
});
test("the twelve places: do not all go the same way", () => {
  const ways = Object.values(STORIES).map((steps) => steps.map((s) => s.kind ?? "errand").join(" "));
  assert.ok(new Set(ways).size > 8);
  assert.equal(new Set(all.map(([, , q]) => q.kind)).size, 5);
});
for (const [name, , q] of all) test(`the twelve places: ${name} can be asked`, () => {
  assert.equal(q.ask.length, 2);
  assert.equal(q.ask.every(Boolean), true);
  const lists = q.kind === "say" ? [] : q.kind === "form" ? q.fields.map((f) => f.options) : [q.options];
  for (const list of lists) {
    assert.equal(list.filter((o) => o.right).length, 1);
    assert.equal(new Set(list.map((o) => o.text)).size, list.length);
    assert.ok(list.length > 1);
    for (const o of list) if (o.pic) assert.ok(ITEM_IDS.includes(o.pic));
  }
  if (q.kind === "listen") assert.ok(q.hear?.[0]);
  if (q.kind === "say") assert.equal(q.samples.every((s) => gradeSpoken(s, q.samples) === "full"), true);
  if (q.look) assert.ok(q.look in { ...PAPERS, ...SLIPS });
  // The right answer to a listening question is not given away in writing
  if (q.kind === "listen") assert.ok(!q.ask[0].includes(q.options[0].text));
});

const list = Object.values(manifests).flatMap((v) => (Array.isArray(v) ? v : v && typeof v === "object" ? Object.values(v) : [])).filter((m) => m?.beats);
test("the questions of the lessons: can all be asked on paper, in every language and at every level", () => {
  assert.ok(list.length > 11);
  const kinds = new Set();
  for (const manifest of list) for (const [targetLang, level] of [["es", "A1"], ["ja", "A2"], ["ar", "B1"], ["de", "C1"], ["hi", "Pre-A1"], ["zh", "B2"], ["en", "C2"]]) {
    const { beats, reactions } = dealRun({ manifest, targetLang, supportLang: targetLang === "en" ? "es" : "en", level, seed: 7 });
    for (const beat of beats) {
      const q = fromBeat(beat, { level, reactions });
      if (beat.kind === "fetch") { assert.equal(q, null); continue; }
      kinds.add(q.kind);
      const quiz = createQuiz(q);
      assert.ok(q.ask[0]);
      if (q.kind === "say") quiz.say("full");
      else quiz.lists.forEach((l, f) => { const i = l.findIndex((o) => o.right); assert.ok(i > -1); if (q.kind === "form") quiz.fill(f, i); else quiz.pick(i); });
      if (q.kind === "form") quiz.check();
      assert.deepEqual(quiz.end, { how: "right", points: 100 });
    }
  }
  assert.deepEqual([...kinds].sort(), ["form", "odd", "pick", "say"]);
});
test("the questions of the lessons: show what is spoken by level", () => {
  assert.deepEqual(["A1", "B1", "C1"].map(wordsFor), ["shown", "later", "hidden"]);
});
