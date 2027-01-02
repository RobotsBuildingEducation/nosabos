import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import {
  DELIGHT_VARIANT_IDS,
  getDelightFallbackQuestion,
  getInitialDelightResponse,
} from "./delightQuestionVariants.js";

const read = (file) =>
  fs.readFileSync(new URL(`../components/${file}`, import.meta.url), "utf8");

// Runs a screen's own function. Every name it doesn't declare is a recorder,
// unless the test gives it a value.
function screen(file, start, known, close = "}") {
  const source = read(file);
  const from = source.indexOf(start);
  assert.notEqual(from, -1, `${file} still has ${start}`);
  const indent = source.slice(source.lastIndexOf("\n", from) + 1, from);
  const end = source.indexOf(`\n${indent}${close}`, from) + indent.length + close.length + 1;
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
  const name = start.match(/(?:function|const) (\w+)/)[1];
  const run = new Function("scope", `with (scope) { ${source.slice(from, end)}\nreturn ${name}; }`)(scope);
  return { run, called: (wanted) => calls.filter(([called]) => called === wanted) };
}

const QUESTIONS = [
  ["Vocabulary.jsx", "mc", { qMC: "the bill?", answerMC: "la cuenta" }, "the bill?", "la cuenta"],
  ["Vocabulary.jsx", "ma", { qMA: "drinks?", answersMA: ["agua", "café"] }, "drinks?", "agua, café"],
  ["Vocabulary.jsx", "translate", { tSentence: "the water", tCorrectWords: ["el", "agua"] }, "the water", "el agua"],
  ["Vocabulary.jsx", "speak", { sPrompt: "Say this aloud", sTarget: "agua" }, "agua", "agua"],
  ["Vocabulary.jsx", "fill", { qFill: "Yo ___ agua" }, "Yo ___ agua", undefined],
  ["GrammarBook.jsx", "mc", { mcQ: "I went", mcAnswer: "fui" }, "I went", "fui"],
  ["GrammarBook.jsx", "ma", { maQ: "past?", maAnswers: ["fui", "comí"] }, "past?", "fui, comí"],
  ["GrammarBook.jsx", "translate", { tSentence: "I went", tCorrectWords: ["yo", "fui"] }, "I went", "yo fui"],
  ["GrammarBook.jsx", "speak", { sPrompt: "Say this aloud", sTarget: "fui" }, "fui", "fui"],
  ["Vocabulary.jsx", "match", { mStem: "Match", mHint: "drinks" }, "Match", undefined],
  ["Vocabulary.jsx", "ma", { qMA: "drinks?", answersMA: [], hMA: "you sip them" }, "drinks?", ""],
  ["GrammarBook.jsx", "match", { mStem: "Match", mHint: "past", matchAnswerText: () => "yo → fui" }, "Match", "yo → fui"],
  ["GrammarBook.jsx", "fill", { question: "Yo ___ ayer" }, "Yo ___ ayer", undefined],
];

for (const [file, mode, known, question, correctAnswer] of QUESTIONS) {
  test(`${file} ${mode}: help that gave the answer is saved with that question`, async () => {
    const ask = (reply) => screen(file, "async function handleAskAssistant(", {
      mode, isFinalQuiz: false, isAssistantOpen: false, assistantSupportText: "",
      isLoadingAssistantSupport: false, console: { error() {} },
      callResponses: async () => reply, ...known,
    });
    const helped = ask("It is fui.");
    await helped.run("the question on screen");
    const saved = helped.called("saveHelpToMemory");
    assert.equal(saved.length, 1);
    assert.equal(saved[0][1].question, question);
    assert.equal(saved[0][1].correctAnswer, correctAnswer);
    assert.equal(saved[0][1].helpText, "It is fui.");

    const failed = ask("");
    await failed.run("the question on screen");
    assert.equal(failed.called("saveHelpToMemory").length, 0, "help that never came is not saved");
  });

  test(`${file} ${mode}: help after a right answer is only curiosity`, () => {
    for (const [lastOk, times] of [[true, 0], [null, 1], [false, 1]]) {
      const captured = [];
      const { run } = screen(file, "function saveHelpToMemory(", {
        lastOkRef: { current: lastOk },
        captureCompanionMemory: async (args) => void captured.push(args),
        npub: "", targetLang: "es", supportCode: "en", cefrLevel: "A1",
      });
      run({ question, correctAnswer });
      assert.equal(captured.length, times);
      if (times) assert.equal(captured[0].assisted, true);
    }
  });
}

for (const file of ["Vocabulary.jsx", "GrammarBook.jsx"]) {
  test(`${file}: a new question never starts with the last question's help`, async () => {
    for (const start of ["function startExercise(", "function handleSkip(", "function handleNext("]) {
      const { run, called } = screen(file, start, { isFinalQuiz: false, lockedType: null, modeLocked: false });
      run("mc");
      assert.ok(called("clearAssistantHelp").length, `${start} clears it`);
    }

    const helpRequestRef = { current: 0 };
    const late = screen(file, "async function handleAskAssistant(", {
      mode: "mc", isFinalQuiz: false, isAssistantOpen: false, assistantSupportText: "",
      isLoadingAssistantSupport: false, helpRequestRef,
      callResponses: async ({ onChunk }) => {
        onChunk("It is");
        screen(file, "function clearAssistantHelp(", { helpRequestRef }).run(); // Skip
        onChunk("It is fui.");
        return "It is fui.";
      },
    });
    await late.run("the question on screen");
    assert.deepEqual(late.called("setAssistantSupportText").map(([, text]) => text), ["", "It is"]);
    assert.equal(late.called("saveHelpToMemory").length, 1, "help they asked for still counts");
  });
}

test("a matching question saves its real pairs, and nothing while it is loading", () => {
  const pairs = (mAnswerMap) => screen("GrammarBook.jsx", "function matchAnswerText(", {
    mLeft: ["yo", "tú"], mRight: ["fuiste", "fui"], mAnswerMap,
  }).run();
  assert.equal(pairs([1, 0]), "yo → fui, tú → fuiste");
  assert.equal(pairs([]), "");
});

test("a flipped practice card is saved once, and only before it was graded", async () => {
  const card = (known) => screen("FlashcardPractice.jsx", "const revealAnswer = async (", {
    isStreaming: false, isFlipped: false, streamedAnswer: "", streamingRef: { current: false },
    showResult: false, card: {}, authoredSaying: () => "de nada", console: { error() {} }, ...known,
  }, "};");
  const front = card({});
  assert.equal(await front.run(false), "de nada");
  assert.deepEqual(front.called("saveRevealToMemory"), [["saveRevealToMemory", "de nada"]]);

  const graded = card({ showResult: true });
  await graded.run(false);
  assert.equal(graded.called("saveRevealToMemory").length, 0);

  const captured = [];
  const missed = { current: null };
  const { run } = screen("FlashcardPractice.jsx", "const saveRevealToMemory = (", {
    card: { id: "c1", cefrLevel: "A2" }, targetLang: "es", effectiveCardLanguage: "en",
    revealCapturedRef: { current: null }, companionCapturedRef: missed,
    captureCompanionMemory: async (args) => void captured.push(args),
  }, "};");
  run("de nada");
  run("de nada");
  assert.equal(captured.length, 1);
  assert.equal(captured[0].expectedAnswer, "de nada");
  assert.equal(missed.current, null, "a wrong answer after peeking is still recorded");
});

test("a flipped lesson card reports once, and not after a right answer", () => {
  const report = (showResult, isCorrect) => {
    const card = screen("LessonFlashcard.jsx", "const reportReveal = (", {
      revealReportedRef: { current: false }, showResult, isCorrect,
    }, "};");
    card.run();
    card.run();
    return card.called("onReveal").length;
  };
  assert.equal(report(false, false), 1);
  assert.equal(report(true, true), 0);
});

test("every exercise type saves its real question and answer", () => {
  const { run } = screen("DelightQuestionLab.jsx", "function extractDelightMemoryItem(", {});
  for (const variant of DELIGHT_VARIANT_IDS) {
    const question = getDelightFallbackQuestion(variant);
    for (const response of [null, getInitialDelightResponse(question)]) {
      const item = run(question, response);
      assert.ok(item.concept, `${variant} names what to practice`);
      assert.ok(item.expectedAnswer, `${variant} keeps the right answer`);
    }
  }
  const reply = getDelightFallbackQuestion("dialogue_fork");
  assert.equal(run(reply, { selectedIndex: 0 }).userAnswer, reply.options[0]);
  const forge = getDelightFallbackQuestion("morphology_forge");
  assert.equal(run(forge, { pieceIndices: [0, 2] }).userAnswer, forge.pieces[0] + forge.pieces[2]);
});

test("only typed questions to the menu assistant are checked, once the reply is complete", async () => {
  const send = async (options, { stop = false, morphemeMode = false, reply = "Bread is pan." } = {}) => {
    const stopRef = { current: false };
    const chat = screen("HelpChatFab.jsx", "const handleSend = useCallback(", {
      useCallback: (run) => run, normalizeQuestion: (text, typed) => text || typed, input: "bread?",
      sending: false, morphemeMode, stopRef, progress: { targetLang: "es", supportLang: "en" }, appLanguage: "en",
      buildInstruction: () => "", buildHistoryBlock: () => "User: hi", helpUi: {}, console: { error() {} },
      normalizePracticeLanguage: (code) => code, normalizeSupportLanguage: (code) => code, nameForLanguage: (code) => code,
      parseMorphemeTranslationPlan: () => ({ translation: "pan", targetText: "pan" }), hasMorphemeBreakdown: () => true,
      simplemodel: {
        generateContent: async () => ({ response: { text: () => "{}" } }),
        generateContentStream: async () => ({ stream: (async function* () {
          yield { text: () => reply };
          stopRef.current = stop;
          yield { text: () => "" };
        })() }),
      },
    }, ");");
    await chat.run(options.text, options.how);
    return chat.called("saveQuestionForReview").map(([, args]) => [args.question, args.reply]);
  };
  assert.deepEqual(await send({}), [["bread?", "Bread is pan."]]);
  assert.deepEqual(await send({}, { morphemeMode: true }), [["bread?", "// pan\n\nBread is pan."]]);
  assert.deepEqual(await send({}, { stop: true }), [], "a stopped reply is not checked");
  assert.deepEqual(await send({ text: "bread?", how: { typed: false } }), [], "voice mode's question is not checked");
  assert.match(read("HelpChatFab.jsx"), /await handleSend\(payload, \{ typed: false \}\)/);
});

test("Grammar logs help once without submitting or completing the card", async () => {
  const guidance = { answer: "la casa blanca", explanation: "The adjective agrees with casa." };
  const state = {
    card: { id: "grammar:es:agreement:1" },
    result: null, help: null, input: "la casa", mounted: { current: true },
    sentence: { answer: guidance.answer },
    grammarHelp: async () => guidance.explanation,
    run: (action, work) => {
      assert.equal(action, "help");
      return work();
    },
  };
  const { run, called } = screen("GrammarPractice.jsx", "function showHelp(", state);
  assert.equal((await run()).ok, true);
  assert.deepEqual(called("setHelp"), [["setHelp", guidance]]);
  Object.assign(state, { help: guidance, example: guidance.answer, helpText: guidance.explanation });
  assert.equal((await run()).ok, true);
  assert.deepEqual(called("onAssistance"), [["onAssistance", state.card, guidance.answer]]);
  for (const action of ["setInput", "setResult", "onAttempt", "onComplete", "submit", "rate"]) {
    assert.equal(called(action).length, 0, action);
  }
});

test("Grammar saves the revealed exercise as assisted, then records only a real miss", () => {
  const saved = [];
  const card = {
    id: "grammar:es:agreement:1", language: "es", level: "A1",
    name: "Agreement", label: "grammar:es-agreement", buildsOn: [],
  };
  const { run: saveGrammarMemory } = screen("GrammarMode.jsx", "function saveGrammarMemory(", {
    captureCompanionMemory: async (args) => { saved.push(args); },
  });
  saveGrammarMemory("learner", "en", card, "la casa blanca", "", true);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].sourceContext, card.id);
  assert.equal(saved[0].skillTag, card.label);
  assert.equal(saved[0].expectedAnswer, "la casa blanca");
  assert.equal(saved[0].assisted, true);
  assert.equal(saved[0].gradedOutcome, false);

  const { run, called } = screen("GrammarMode.jsx", "function recordAttempt(", { saveGrammarMemory });
  const result = { card, revealed: true, exampleAnswer: "la casa blanca" };
  run("learner", "en", { ...result, correct: true, answer: "la casa blanca" });
  assert.equal(saved.length, 1);
  run("learner", "en", { ...result, correct: false, answer: "la casa blanco" });
  assert.equal(saved.length, 2);
  assert.equal(saved[1].userAnswer, "la casa blanco");
  assert.equal(saved[1].assisted, false);
  assert.equal(called("recordGradedOutcome").length, 0);
});

test("Grammar scores focused attempts without creating another memory or rescheduling prerequisites", async () => {
  const grades = [];
  const evidence = [];
  const missed = [];
  const { run, called } = screen("GrammarMode.jsx", "function recordAttempt(", {
    recordGradedOutcome: async event => { grades.push(event); },
    recordLearningEvidence: async entry => { evidence.push(entry); },
    practiceArtifactKey: focus => focus.blueprint ? "goal" : "repair",
    noteRepairMiss: async entry => { missed.push(entry.memoryIds); },
  });
  const card = { id: "grammar:es:origin:1", language: "es", level: "A1", name: "Origin",
    label: "grammar:es-origin", kind: "build", buildsOn: ["grammar:es:home"] };
  const dayKey = "2026-09-10";
  const goal = { blueprint: { dayKey, goalId: "introductions" } };
  const repair = { plan: { dayKey, grammarCardId: card.id, items: [{ memoryId: "note" }, { memoryId: "other" }] } };
  const attempt = (focus, overrides) =>
    run("learner", "en", { card, correct: true, answer: "Soy de Perú", evidenceId: "visit:" + evidence.length, revealed: false, ...overrides }, focus);
  attempt(goal, { revealed: true });
  attempt(repair, { revealed: true, correct: false });
  assert.equal(grades.length, 0);
  assert.deepEqual(missed, [["note"]], "a repair miss keeps its own note open");
  const worth = { difficultyScore: 22 };
  attempt(goal, { correct: false, worth: Promise.resolve(worth) });
  attempt(goal);
  attempt(repair);
  attempt(repair, { card: { ...card, id: "grammar:es:origin:2" } });
  attempt(repair, { card: { ...card, kind: "choose" } });
  attempt(goal, { card: { ...card, kind: "choose" } });
  await Promise.resolve();
  assert.equal(grades[0].worth, worth);
  assert.deepEqual(evidence.map(e => e.event.success), [false, false, true, true]);
  assert.equal(evidence[0].event.support, "modeled");
  assert.equal(new Set(evidence.map(e => e.event.id)).size, 4);
  assert.ok(evidence.every(e => e.kind === "goal" && e.event.goalId === "introductions" &&
    e.event.skillTag === card.label && e.event.observation === "Soy de Perú"));
  assert.equal(called("recordGoalAttempt").length, 0);
  assert.deepEqual(grades.map(g => g.support), [
    "independent", "independent", "lightly supported", "independent", "modeled", "prompted",
  ]);
  assert.equal(grades[0].success, false);
  assert.equal(grades[1].success, true);
  assert.equal(grades[0].id, grades[1].id);
  assert.notEqual(grades[1].id, grades[2].id);
  assert.notEqual(grades[2].id, grades[3].id);
  assert.ok(grades.every(g => g.focusDayKey === dayKey && g.mode === "grammar" &&
    g.questionLevel === card.level && g.skillTag === card.label && g.targetLang === "es"));
  assert.equal(called("saveGrammarMemory").length, 0);
  assert.equal(called("signalGrammar").length, 0);
  assert.equal(missed.length, 1, "goal misses and right answers reopen nothing");
  attempt(null);
  await Promise.resolve();
  assert.equal(grades.at(-1).focusDayKey, undefined);
  assert.equal(grades.at(-1).id, undefined);
});

test("Grammar captures an abandoned draft or a self-rated struggle once, never a blank close or duplicate", async () => {
  const card = { id: "grammar:es:origin:2" };
  const sentence = { answer: "Soy de Chile." };
  const saved = [];
  const state = {
    card, sentence, input: "  ", heard: "", result: null, busy: "", help: null,
    struggleCaptured: { current: false }, onStruggle: (...args) => saved.push(args),
    speech: { cancelRecording() {} },
  };
  state.captureStruggle = screen("GrammarPractice.jsx", "function captureStruggle(", state).run;
  const close = screen("GrammarPractice.jsx", "function closeByHand(", state).run;
  close();
  assert.equal(saved.length, 0);
  state.heard = "Estoy de Chile";
  close();
  close();
  assert.deepEqual(saved, [[card, sentence.answer, state.heard]]);
  state.struggleCaptured.current = false;
  state.help = { answer: sentence.answer };
  close();
  assert.equal(saved.length, 1);
  state.help = null;
  const patch = { nextReviewAt: "2027-01-01T00:01:00Z" };
  Object.assign(state, {
    result: { correct: true, answer: sentence.answer }, displayedAnswer: sentence.answer,
    ratings: [{ rating: "again", patch }], run: (_, work) => work(),
  });
  const rate = screen("GrammarPractice.jsx", "function rate(", state);
  await rate.run("again");
  await rate.run("again");
  assert.deepEqual(saved[1], [card, sentence.answer, sentence.answer]);
  assert.equal(saved.length, 2);
  assert.equal(rate.called("onComplete")[0][1].reviewPatch, patch);
});

test("Grammar Try again resets the question without rating, recapturing help, or granting progress", () => {
  const state = { result: { correct: false }, working: { current: false } };
  const retry = screen("GrammarPractice.jsx", "function tryAgain(", state);
  assert.equal(retry.run(), true);
  assert.deepEqual(retry.called("setResult"), [["setResult", null]]);
  assert.deepEqual(retry.called("setInput"), [["setInput", ""]]);
  for (const action of ["setHelp", "onComplete", "onAttempt", "onAssistance", "onStruggle"]) {
    assert.equal(retry.called(action).length, 0, action);
  }
  state.result.correct = true;
  assert.equal(retry.run(), false);
});
