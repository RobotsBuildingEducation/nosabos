import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import { parseAnswerVerdict } from "./answerVerdict.js";

test("only a clear yes or no is a verdict", () => {
  assert.equal(parseAnswerVerdict("YES | 6"), true);
  assert.equal(parseAnswerVerdict(" yes."), true);
  assert.equal(parseAnswerVerdict("NO"), false);
  for (const noVerdict of ["", null, undefined, "   ", "The service is unavailable"])
    assert.equal(parseAnswerVerdict(noVerdict), null);
});

// Runs a screen's own checking function. Every name it doesn't declare is a
// recorder, unless the test gives it a value.
function screen(file, start, known) {
  const source = fs.readFileSync(new URL(`../components/${file}`, import.meta.url), "utf8");
  const from = source.indexOf(start);
  assert.notEqual(from, -1, `${file} still has ${start}`);
  const indent = source.slice(source.lastIndexOf("\n", from) + 1, from);
  const end = source.indexOf(`\n${indent}}`, from);
  const calls = [];
  const scope = new Proxy(known, {
    has: (_, name) => typeof name === "string",
    get: (_, name) => {
      if (typeof name !== "string") return undefined;
      if (name in known) return known[name];
      if (name in globalThis) return globalThis[name];
      return (...args) => void calls.push([name, ...args]);
    },
  });
  const helperAt = source.indexOf("  function reportCheckFailed(");
  const helper = helperAt === -1 ? "" : source.slice(helperAt, source.indexOf("\n  }\n", helperAt) + 4);
  const name = start.match(/(?:function|const) (\w+)/)[1];
  const run = new Function("scope", `with (scope) { ${helper}\n${source.slice(from, end)}\n}\nreturn ${name}; }`)(scope);
  return { run, called: (wanted) => calls.filter(([name]) => name === wanted) };
}

const lesson = (reply, extra) => ({
  parseAnswerVerdict,
  callResponses: async () => reply,
  isFinalQuiz: true,
  norm: (text) => String(text).toLowerCase(),
  questionWorthRef: {},
  questionWorthPromiseRef: {},
  recentCorrectRef: { current: [] },
  console: { error() {} },
  ...extra,
});

const CHECKS = [
  ["Vocabulary.jsx", "async function gradeFill(", "bebo", { qFill: "Yo ___ agua", ansFill: "" }],
  ["Vocabulary.jsx", "async function gradeMC(", "agua", { qMC: "?", answerMC: "", pickMC: "" }],
  ["Vocabulary.jsx", "async function gradeMA(", [0], { qMA: "?", choicesMA: ["agua"], answersMA: [], picksMA: [] }],
  ["Vocabulary.jsx", "async function gradeMatch(", [0], { mLeft: ["agua"], mRight: ["water"], mSlots: [] }],
  ["Vocabulary.jsx", "async function gradeTranslate(", ["agua"], { tSentence: "water", tCorrectWords: ["el", "agua"] }],
  ["GrammarBook.jsx", "async function gradeFill(", "bebo", { question: "Yo ___ agua", input: "" }],
  ["GrammarBook.jsx", "async function gradeMC(", "bebo", { mcQ: "?", mcAnswer: "", mcPick: "" }],
  ["GrammarBook.jsx", "async function gradeMA(", [0], { maQ: "?", maChoices: ["bebo"], maAnswers: [], maPicks: [] }],
  ["GrammarBook.jsx", "async function gradeTranslate(", ["agua"], { tSentence: "water", tCorrectWords: ["el", "agua"] }],
];

for (const [file, start, answer, known] of CHECKS) {
  const label = `${file} ${start.match(/grade\w+/)[0]}`;
  test(`${label}: a failed check is not a wrong answer`, async () => {
    const { run, called } = screen(file, start, lesson("", known));
    const result = await run(answer);
    assert.equal(result.ok, false);
    assert.equal(result.correct, undefined);
    assert.equal(called("handleQuizAnswer").length, 0, "the quiz doesn't count it");
    assert.equal(called("toast").length, 1, "the learner is told");
    assert.deepEqual(called("setLastOk").at(-1), ["setLastOk", null]);
  });

  test(`${label}: a real verdict still counts`, async () => {
    for (const [reply, expected] of [["YES", true], ["NO", false]]) {
      const { run, called } = screen(file, start, lesson(reply, known));
      await run(answer);
      assert.equal(called("handleQuizAnswer")[0][1], expected);
      assert.equal(called("toast").length, 0);
    }
  });
}

test("a flashcard whose check failed is not a miss", async () => {
  const lessonCard = screen("LessonFlashcard.jsx", "const gradeAnswer = async (", lesson("", { concept: "water", answer: "agua" }));
  assert.equal((await lessonCard.run("agua")).ok, false);
  assert.equal(lessonCard.called("onIncorrect").length, 0, "no weak spot is saved");
  assert.equal(lessonCard.called("setShowResult").length, 0);
  assert.equal(lessonCard.called("toast").length, 1);

  const review = screen("FlashcardPractice.jsx", "const checkAnswerWithAI = async (", lesson("", { card: {} }));
  assert.equal((await review.run("agua")).ok, false);
  assert.equal(review.called("setShowResult").length, 0);
  assert.equal(review.called("toast").length, 1);

  const phonics = screen("AlphabetBootcamp.jsx", "const checkAnswerWithAI = async (", lesson("", { letter: {} }));
  assert.equal((await phonics.run("agua")).ok, false);
  assert.equal(phonics.called("captureCompanionMemory").length, 0);
  assert.equal(phonics.called("recordGradedOutcome").length, 0);
  assert.equal(phonics.called("toast").length, 1);
});

test("Reading: a failed check accepts an exact answer and asks again for any other", async () => {
  const reading = (reply) => screen("History.jsx", "async function checkReviewAnswer(", lesson(reply, {
    safeParseJSON: (text) => (text ? JSON.parse(text) : null),
    reviewQuestion: { type: "text", question: "?", answer: "La casa" },
    reviewAnswer: "", isCheckingAnswer: false, viewLecture: {}, activeLecture: null, lesson: null,
  }));
  assert.equal((await reading("").run("la casa")).correct, true);

  const other = reading("");
  assert.equal((await other.run("en la casa")).ok, false);
  assert.equal(other.called("captureCompanionMemory").length, 0, "no weak spot is saved");
  assert.equal(other.called("toast").length, 1);

  assert.equal((await reading('{"correct":true}').run("en la casa")).correct, true);
  assert.equal((await reading('{"correct":false}').run("la mesa")).correct, false);
});
