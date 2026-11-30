import test from "node:test";
import assert from "node:assert/strict";

import {
  buildAdapterStatePrompt,
  buildHandsFreeLiveTools,
  buildHandsFreeResponseInstructionsSuffix,
  buildHandsFreeSystemInstructions,
  buildRollingResetSummary,
  detectNativeVoiceEscapeIntent,
  detectVoiceNavigationIntent,
  handsFreeCopy,
  isAffirmativeVoiceConfirmation,
  isSkipVoiceCommand,
  resolveVoiceCategory,
  resolveVoiceChoiceIndex,
  resolveVoiceChoiceIndices,
  resolveVoiceDelightResponse,
  resolveVoiceDestination,
  resolveVoiceMorphologyPieces,
  resolveVoicePairMatch,
  resolveVoicePairMatches,
  resolveVoiceTokensFromSentence,
} from "./handsFreeVoice.js";

test("handsFreeCopy falls back cleanly to English for unknown locales", () => {
  assert.equal(handsFreeCopy("en", "toggleLabel"), "Voice-only mode");
  assert.equal(handsFreeCopy("es-MX", "toggleLabel"), "Modo solo voz");
  assert.equal(handsFreeCopy("xx", "toggleLabel"), "Voice-only mode");
  assert.equal(handsFreeCopy("en", "globalVoiceButton"), "Voice mode");
  assert.equal(handsFreeCopy("es", "globalVoiceButton"), "Modo voz");
});

test("buildHandsFreeLiveTools builds all Phase 1 + Phase 2 function declarations", () => {
  const fakeSchema = {
    object: (cfg) => ({ type: "object", ...cfg }),
    string: (cfg) => ({ type: "string", ...cfg }),
    integer: (cfg) => ({ type: "integer", ...cfg }),
    boolean: (cfg) => ({ type: "boolean", ...cfg }),
    array: (cfg) => ({ type: "array", ...cfg }),
  };
  const tools = buildHandsFreeLiveTools(fakeSchema);
  const names = tools.functionDeclarations.map((fn) => fn.name);
  assert.deepEqual(names, [
    "start_daily_focus",
    "submit_answer",
    "reveal_answer",
    "grade_flashcard",
    "request_hint",
    "request_explanation",
    "bookmark_current_item",
    "play_reference_audio",
    "next_item",
    "skip_item",
    "advance_to_next_course",
    "pause_or_end_voice_mode",
    "navigate_app",
    "control_app",
    "manage_session_timer",
    "get_progress_summary",
    "list_saved_notes",
  ]);
});

test("buildHandsFreeSystemInstructions includes target/support language and course lineup", () => {
  const prompt = buildHandsFreeSystemInstructions({
    targetLang: "es",
    supportLang: "en",
    cefrLevel: "A2",
    petName: "Taco",
    courses: [
      { kind: "review", count: 0, target: 5, done: false },
      { kind: "learn", count: 0, target: 1, done: false },
    ],
  });
  assert.match(prompt, /Spanish/);
  assert.match(prompt, /English/);
  assert.match(prompt, /Taco/);
  assert.match(prompt, /review \(0\/5\) -> learn \(0\/1\)/);
});

test("resolveVoiceChoiceIndex matches letters, ordinals, indices, and spoken text", () => {
  const choices = ["el desayuno", "la cena", "el almuerzo"];
  assert.equal(resolveVoiceChoiceIndex({ choiceIndex: 1 }, choices), 1);
  assert.equal(resolveVoiceChoiceIndex({ answer: "option B" }, choices), 1);
  assert.equal(resolveVoiceChoiceIndex({ answer: "third one" }, choices), 2);
  assert.equal(resolveVoiceChoiceIndex({ answer: "el desayuno" }, choices), 0);
  assert.equal(resolveVoiceChoiceIndex({ answer: "almuerzo" }, choices), 2);
  assert.equal(resolveVoiceChoiceIndex({ answer: "banana" }, choices), -1);
});

test("resolveVoiceChoiceIndices handles multi-answer spoken selections", () => {
  const choices = ["correr", "comer", "dormir", "mesa"];
  assert.deepEqual(
    resolveVoiceChoiceIndices({ answer: "A and C" }, choices),
    [0, 2],
  );
  assert.deepEqual(
    resolveVoiceChoiceIndices({ choiceIndices: [2, 0] }, choices),
    [0, 2],
  );
});

test("resolveVoiceTokensFromSentence maps spoken words onto word-bank casing", () => {
  const bank = ["Yo", "quiero", "un", "café", "por", "favor"];
  assert.deepEqual(
    resolveVoiceTokensFromSentence("yo quiero un cafe", bank),
    ["Yo", "quiero", "un", "café"],
  );
});

test("resolveVoicePairMatch supports 1-by-1 lightning round matching", () => {
  const left = ["el pan", "el agua", "la leche"];
  const right = ["milk", "bread", "water"];
  // First unmatched left slot is index 0 ("el pan")
  assert.deepEqual(
    resolveVoicePairMatch({ answer: "bread" }, left, right, [null, null, null]),
    { leftIndex: 0, rightIndex: 1 },
  );
  // Explicit left + right
  assert.deepEqual(
    resolveVoicePairMatch(
      { pairMatchLeft: "la leche", pairMatchRight: "milk" },
      left,
      right,
      [1, null, null],
    ),
    { leftIndex: 2, rightIndex: 0 },
  );
});

test("resolveVoiceMorphologyPieces assembles spoken word from pieces", () => {
  const pieces = ["habl", "amos", "ó", "com"];
  assert.deepEqual(resolveVoiceMorphologyPieces("hablamos", pieces), [0, 1]);
  assert.deepEqual(resolveVoiceMorphologyPieces("habló", pieces), [0, 2]);
});

test("resolveVoiceDelightResponse handles incremental Word Neighborhoods and all variants", () => {
  // Word Neighborhoods: 2 items sorted one-by-one
  const wnQuestion = {
    variant: "word_neighborhoods",
    groups: [
      { label: "Kitchen", items: ["la cuchara"] },
      { label: "Outdoors", items: ["el árbol"] },
    ],
  };
  const step1 = resolveVoiceDelightResponse(
    wnQuestion,
    { category: "Kitchen" },
    { assignments: {} },
  );
  assert.equal(step1.readyToSubmit, false);
  assert.deepEqual(step1.nextResponse.assignments, { "la cuchara": 0 });
  assert.match(step1.partialMessage, /el árbol/);

  const step2 = resolveVoiceDelightResponse(
    wnQuestion,
    { category: "Outdoors" },
    step1.nextResponse,
  );
  assert.equal(step2.readyToSubmit, true);
  assert.deepEqual(step2.nextResponse.assignments, {
    "la cuchara": 0,
    "el árbol": 1,
  });

  // Natural or Weird
  const nowQuestion = { variant: "natural_or_weird", isNatural: false };
  const nowRes = resolveVoiceDelightResponse(nowQuestion, { verdict: "weird" }, {});
  assert.equal(nowRes.readyToSubmit, true);
  assert.equal(nowRes.nextResponse.choice, false);

  // Sentence Detective (1-shot token + repair)
  const sdQuestion = {
    variant: "sentence_detective",
    tokens: ["Yo", "es", "feliz"],
    repairs: ["soy", "estoy", "son"],
  };
  const sdRes = resolveVoiceDelightResponse(
    sdQuestion,
    { selectedToken: "es", repairText: "estoy" },
    {},
  );
  assert.equal(sdRes.readyToSubmit, true);
  assert.equal(sdRes.nextResponse.tokenIndex, 1);
  assert.equal(sdRes.nextResponse.replacement, "estoy");
});

test("resolveVoiceCategory and prompt helpers return clean non-empty text", () => {
  assert.equal(resolveVoiceCategory({ answer: "Outdoors" }, ["Kitchen", "Outdoors"]), 1);
  const statePrompt = buildAdapterStatePrompt({
    id: "flashcards",
    courseKind: "review",
    hostingStyle: "Ask the learner to translate aloud.",
    allowedTools: ["submit_answer", "reveal_answer"],
    snapshot: { prompt: "breakfast" },
  });
  assert.match(statePrompt, /flashcards/);
  assert.match(statePrompt, /breakfast/);

  const resetSummary = buildRollingResetSummary({
    courses: [{ kind: "review", count: 2, target: 5, done: false }],
    activeAdapter: { id: "flashcards", courseKind: "review" },
    recentEvents: ["Card 1 correct", "Card 2 missed"],
  });
  assert.match(resetSummary, /review:2\/5/);
  assert.match(resetSummary, /Card 2 missed/);
});

test("isAffirmativeVoiceConfirmation recognizes multilingual readiness while rejecting negatives", () => {
  assert.equal(isAffirmativeVoiceConfirmation("yes I'm ready to start"), true);
  assert.equal(isAffirmativeVoiceConfirmation("Let's get started"), true);
  assert.equal(isAffirmativeVoiceConfirmation("let's begin next task"), true);
  assert.equal(isAffirmativeVoiceConfirmation("Yeah let's go!"), true);
  assert.equal(isAffirmativeVoiceConfirmation("Sí, listo, empecemos"), true);
  assert.equal(isAffirmativeVoiceConfirmation("No, wait a second"), false);
  assert.equal(isAffirmativeVoiceConfirmation("Not ready yet"), false);
  assert.equal(isAffirmativeVoiceConfirmation("Pause"), false);
});

test("Word Neighborhoods supports batch assignments and categoryIndex (bilingual intent)", () => {
  const wnQuestion = {
    variant: "word_neighborhoods",
    groups: [
      { label: "Greetings", items: ["hola", "buenos días"] },
      { label: "Farewells", items: ["adiós", "hasta luego"] },
    ],
  };

  // Partial batch: learner says "hola and buenos días are saludos" -> categoryIndex 0
  const batch1 = resolveVoiceDelightResponse(
    wnQuestion,
    {
      assignments: [
        { itemWord: "hola", categoryIndex: 0 },
        { itemWord: "buenos días", categoryIndex: 0 },
      ],
    },
    { assignments: {} },
  );
  assert.equal(batch1.readyToSubmit, false);
  assert.deepEqual(batch1.nextResponse.assignments, {
    hola: 0,
    "buenos días": 0,
  });
  assert.match(batch1.partialMessage, /adiós, hasta luego/);

  // Remaining batch finishes & triggers auto-submit
  const batch2 = resolveVoiceDelightResponse(
    wnQuestion,
    {
      assignments: [
        { itemWord: "adiós", categoryIndex: 1 },
        { itemWord: "hasta luego", categoryIndex: 1 },
      ],
    },
    batch1.nextResponse,
  );
  assert.equal(batch2.readyToSubmit, true);
  assert.deepEqual(batch2.nextResponse.assignments, {
    hola: 0,
    "buenos días": 0,
    adiós: 1,
    "hasta luego": 1,
  });
});

test("resolveVoicePairMatches supports batch matching in one turn", () => {
  const left = ["el pan", "el agua", "la leche"];
  const right = ["milk", "bread", "water"];
  const allAtOnce = resolveVoicePairMatches(
    {
      pairMatches: [
        { leftIndex: 0, rightIndex: 1 },
        { leftIndex: 1, rightIndex: 2 },
        { leftIndex: 2, rightIndex: 0 },
      ],
    },
    left,
    right,
    [null, null, null],
  );
  assert.equal(allAtOnce.readyToSubmit, true);
  assert.deepEqual(allAtOnce.nextSlots, [1, 2, 0]);
});

test("Sentence Detective detects single-token fix from a naturally spoken corrected sentence", () => {
  const sdQuestion = {
    variant: "sentence_detective",
    tokens: ["Yo", "es", "feliz"],
    repairs: ["soy", "estoy", "son"],
  };
  const res = resolveVoiceDelightResponse(
    sdQuestion,
    { answer: "Yo estoy feliz" },
    {},
  );
  assert.equal(res.readyToSubmit, true);
  assert.equal(res.nextResponse.tokenIndex, 1);
  assert.equal(res.nextResponse.replacement, "estoy");
});

test("Natural or Weird recognizes multilingual verdicts", () => {
  const q = { variant: "natural_or_weird", isNatural: true };
  assert.equal(resolveVoiceDelightResponse(q, { answer: "suena bien" }, {}).nextResponse.choice, true);
  assert.equal(resolveVoiceDelightResponse(q, { answer: "suena raro" }, {}).nextResponse.choice, false);
});

test("isSkipVoiceCommand matches skip commands and ignores negations or normal answers", () => {
  assert.equal(isSkipVoiceCommand("skip"), true);
  assert.equal(isSkipVoiceCommand("skip this one"), true);
  assert.equal(isSkipVoiceCommand("Saltar"), true);
  assert.equal(isSkipVoiceCommand("omitir"), true);
  assert.equal(isSkipVoiceCommand("don't skip"), false);
  assert.equal(isSkipVoiceCommand("el desayuno"), false);
});

test("resolveVoiceDestination maps multilingual app destinations and rejects unknown values", () => {
  assert.equal(resolveVoiceDestination("home"), "home");
  assert.equal(resolveVoiceDestination("Today's Focus"), "home");
  assert.equal(resolveVoiceDestination("flashcards"), "flashcards");
  assert.equal(resolveVoiceDestination("tarjetas"), "flashcards");
  assert.equal(resolveVoiceDestination("stories"), "stories");
  assert.equal(resolveVoiceDestination("historias"), "stories");
  assert.equal(resolveVoiceDestination("RPG game"), "game");
  assert.equal(resolveVoiceDestination("proficiency test"), "proficiency");
  assert.equal(resolveVoiceDestination("ciudadanía"), "citizenship");
  assert.equal(resolveVoiceDestination("next task"), "next_task");
  assert.equal(resolveVoiceDestination("siguiente tarea"), "next_task");
  assert.equal(resolveVoiceDestination("go back"), "back");
  assert.equal(resolveVoiceDestination("completely unknown place"), "");
});

test("detectVoiceNavigationIntent catches explicit task switches and ignores ordinary speech", () => {
  assert.equal(
    detectVoiceNavigationIntent("let's skip this and go to the next task"),
    "next_task",
  );
  assert.equal(
    detectVoiceNavigationIntent("skip this and go to flashcards"),
    "flashcards",
  );
  assert.equal(
    detectVoiceNavigationIntent("let's skip this and go to lessons"),
    "lessons",
  );
  assert.equal(
    detectVoiceNavigationIntent("take me to stories"),
    "stories",
  );
  assert.equal(detectVoiceNavigationIntent("go home"), "home");
  assert.equal(detectVoiceNavigationIntent("siguiente tarea"), "next_task");
  assert.equal(
    detectVoiceNavigationIntent("open the menu then open the teams drawer"),
    "teams",
  );
  assert.equal(detectVoiceNavigationIntent("open the menu"), "menu");
  assert.equal(detectVoiceNavigationIntent("open modes"), "modes");
  assert.equal(detectVoiceNavigationIntent("open settings"), "settings");
  assert.equal(detectVoiceNavigationIntent("open daily goal"), "daily_goal");
  assert.equal(
    detectVoiceNavigationIntent("open session timer"),
    "session_timer",
  );
  assert.equal(detectVoiceNavigationIntent("open help chat"), "help");
  assert.equal(detectVoiceNavigationIntent("open the assistant"), "help");
  assert.equal(detectVoiceNavigationIntent("close teams"), "close_overlays");
  assert.equal(detectVoiceNavigationIntent("close the menu"), "close_overlays");
  assert.equal(
    detectVoiceNavigationIntent("vamos a tarjetas"),
    "flashcards",
  );
  // Must NOT swallow compound / parameterized intents (let Gemini execute full intent directly)
  assert.equal(
    detectVoiceNavigationIntent(
      "open the daily goal modal and change my xp to 400",
    ),
    "",
  );
  assert.equal(
    detectVoiceNavigationIntent(
      "open the session timer modal, set it to 20 minutes, then pause it",
    ),
    "",
  );
  assert.equal(
    detectVoiceNavigationIntent(
      "open menu, then assistant, ask how are you and read the response",
    ),
    "",
  );
  // Must NOT trigger on negations or ordinary conversation
  assert.equal(
    detectVoiceNavigationIntent("don't skip to the next task"),
    "",
  );
  assert.equal(detectVoiceNavigationIntent("I need help"), "");
  assert.equal(detectVoiceNavigationIntent("I really like stories"), "");
  assert.equal(detectVoiceNavigationIntent("My tutor is helpful"), "");
  assert.equal(detectVoiceNavigationIntent("Buenos días, ¿cómo estás?"), "");
});

test("detectNativeVoiceEscapeIntent catches skip/move-on/exit commands in Tutor and ignores normal speech", () => {
  assert.deepEqual(
    detectNativeVoiceEscapeIntent("skip the task and move to the next task mode"),
    { action: "navigate", destination: "next_task" },
  );
  assert.deepEqual(detectNativeVoiceEscapeIntent("let's skip this"), {
    action: "navigate",
    destination: "next_task",
  });
  assert.deepEqual(detectNativeVoiceEscapeIntent("skip tutor"), {
    action: "navigate",
    destination: "next_task",
  });
  assert.deepEqual(
    detectNativeVoiceEscapeIntent("change to the next mode"),
    { action: "navigate", destination: "next_task" },
  );
  assert.deepEqual(
    detectNativeVoiceEscapeIntent("skip this and go to flashcards"),
    { action: "navigate", destination: "flashcards" },
  );
  assert.deepEqual(detectNativeVoiceEscapeIntent("exit tutor"), {
    action: "navigate",
    destination: "home",
  });
  assert.deepEqual(detectNativeVoiceEscapeIntent("stop voice mode"), {
    action: "stop_voice",
  });
  assert.deepEqual(detectNativeVoiceEscapeIntent("pause voice mode"), {
    action: "pause_voice",
  });
  // Ordinary target-language or conversation turns must NOT escape
  assert.equal(detectNativeVoiceEscapeIntent("Buenos días, ¿cómo estás?"), null);
  assert.equal(detectNativeVoiceEscapeIntent("Me gusta leer historias"), null);
  assert.equal(detectNativeVoiceEscapeIntent("don't skip this"), null);
});

test("buildAdapterStatePrompt includes global tools, language-pair code-switching, and optional gentle timer notice", () => {
  const prompt = buildAdapterStatePrompt(
    {
      id: "lesson-vocabulary",
      courseKind: "learn",
      allowedTools: ["submit_answer"],
      snapshot: { sentence: "Hola" },
    },
    {
      reason: "item_changed",
      timerNotice: { minutes: 20 },
      supportLang: "en",
      targetLang: "es",
    },
  );
  assert.match(prompt, /navigate_app/);
  assert.match(prompt, /manage_session_timer/);
  assert.match(prompt, /20-minute focus timer just finished/);
  assert.match(prompt, /support=English, target=Spanish/);
  assert.match(prompt, /authentic native Spanish accent/);
});

test("buildHandsFreeResponseInstructionsSuffix enforces native target-language code-switching", () => {
  const bilingual = buildHandsFreeResponseInstructionsSuffix({
    supportLang: "en",
    targetLang: "es",
  });
  assert.match(bilingual, /natural English/);
  assert.match(bilingual, /authentic native Spanish phonology/);
  assert.match(bilingual, /never pronounce Spanish with a English accent/i);

  const sameLang = buildHandsFreeResponseInstructionsSuffix({
    supportLang: "es",
    targetLang: "es",
  });
  assert.match(sameLang, /clearly and naturally in Spanish/);
});
