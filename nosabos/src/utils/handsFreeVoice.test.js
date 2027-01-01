import test from "node:test";
import assert from "node:assert/strict";

import {
  buildAdapterStatePrompt,
  compactVoiceSnapshot,
  buildHandsFreeLiveTools,
  buildHandsFreeResponseInstructionsSuffix,
  buildHandsFreeSystemInstructions,
  buildRollingResetSummary,
  detectNativeVoiceEscapeIntent,
  detectVoiceNavigationIntent,
  detectVoiceActivityIntent,
  detectVoicePanelIntent,
  adapterExpectsSpokenAnswer,
  buildMemoryHighlightCue,
  voiceStatusLabelKey,
  isVoiceRestingStatus,
  resolveTopBarVoiceVisualMode,
  panelChoiceCardCopy,
  mightBeAppRequest,
  parseLiveIntent,
  buildLiveIntentRequest,
  isExplicitVoiceConsent,
  isClarifyingVoiceQuestion,
  confirmationCardCopy,
  isExplicitVoiceRefusal,
  normalizeVoiceText,
  describeControlActionForConfirmation,
  CONFIRM_REQUIRED_CONTROL_ACTIONS,
  canonicalControlAction,
  normalizeSpokenCefrLevel,
  resolveVoiceLevelBrowse,
  handsFreeCopy,
  isAffirmativeVoiceConfirmation,
  isPostAnswerAdvanceConfirmation,
  isSkipVoiceCommand,
  resolveImmersionTaskIndices,
  resolveVoiceCategory,
  resolveVoiceChoiceIndex,
  resolveVoiceChoiceIndices,
  resolveVoiceDelightResponse,
  resolveVoiceDestination,
  resolveVoiceFlashcardRating,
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
    "control_activity",
    "navigate_app",
    "control_app",
    "manage_session_timer",
    "get_progress_summary",
    "list_saved_notes",
    "manage_immersion_tasks",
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

test("explicit voice panel requests name the local or app-wide destination", () => {
  for (const [phrase, destination] of [
    ["open the Tutor lessons modal", "tutor_lessons"],
    ["go to lessons in Tutor", "tutor_lessons"],
    ["open the main Lessons skill tree", "lessons"],
    ["conversation settings", "conversation_settings"],
    ["open conversation settings", "conversation_settings"],
    ["open app settings", "settings"],
  ]) {
    assert.equal(resolveVoiceDestination(phrase), destination, phrase);
    assert.deepEqual(detectNativeVoiceEscapeIntent(phrase, { targetLang: "es" }), {
      action: "navigate", destination,
    }, phrase);
  }
  assert.equal(resolveVoiceDestination("abre los ajustes de conversación"), "conversation_settings");
  assert.equal(resolveVoiceDestination("abre el modal de lecciones del tutor"), "tutor_lessons");
});

test("activity commands separate hang-up, pause, and mute from navigation", () => {
  const options = { targetLang: "es", surface: "tutor" };
  for (const [phrase, action] of [
    ["stop the lesson", "end"], ["end this conversation", "end"], ["hang up", "end"],
    ["pause the call", "pause"], ["mute my microphone", "mute"], ["turn on the mic", "unmute"],
    ["start the lesson", "start"], ["launch this selected lesson", "start"], ["connect to the Tutor", "start"],
    ["resume the session", "resume"],
  ]) {
    assert.equal(detectVoiceActivityIntent(phrase, options), action, phrase);
    assert.equal(detectVoiceNavigationIntent(phrase, options), "", phrase);
  }
  assert.equal(detectVoiceActivityIntent("termina la lección", { targetLang: "en", surface: "tutor" }), "end");
  assert.equal(detectVoiceActivityIntent("stop the lesson", { targetLang: "en", surface: "tutor" }), "end");
  assert.equal(detectVoiceActivityIntent("stop", { targetLang: "en", surface: "tutor" }), "");
  assert.equal(detectVoiceActivityIntent("pause the session timer", options), "");
  assert.equal(detectVoiceActivityIntent("start the lesson with a greeting", options), "");
  assert.equal(detectVoiceActivityIntent("don't stop the lesson", options), "");
  assert.equal(detectVoiceActivityIntent("stop voice mode", options), "");
  assert.equal(detectVoiceActivityIntent("start", { targetLang: "es" }), "");
  assert.equal(detectVoiceActivityIntent("go to lessons", options), "");
  assert.equal(detectVoiceNavigationIntent("go to lessons", options), "lessons");
  assert.deepEqual(detectNativeVoiceEscapeIntent("navigate to lessons", options), { action: "navigate", destination: "lessons" });
  assert.equal(detectVoiceNavigationIntent("start the next lesson", options), "next_lesson");
  assert.equal(resolveVoiceDestination("start the lesson"), "");
});

test("conversation refers to the current call until the learner requests a mode change", () => {
  for (const surface of ["tutor", "conversations", "realtime_chat"]) {
    for (const [phrase, action] of [
      ["pause this conversation", "pause"], ["start this conversation", "start"],
      ["play the conversation", "resume"], ["hang up this conversation", "end"],
      ["mute the mic", "mute"],
    ]) {
      assert.equal(detectVoiceActivityIntent(phrase, { surface, targetLang: "en" }), action, `${surface}: ${phrase}`);
      assert.equal(detectVoiceNavigationIntent(phrase, { targetLang: "es" }), "", phrase);
    }
  }
  assert.equal(detectVoiceActivityIntent("pausa esta conversación", { surface: "tutor", targetLang: "es" }), "pause");
  // A lone control word counts in the practice language too (ASR often hears
  // "pause" as "pausa"), but everyday words like "para" stay practice.
  assert.equal(detectVoiceActivityIntent("Pausa.", { surface: "tutor", targetLang: "es" }), "pause");
  assert.equal(detectVoiceActivityIntent("Para.", { surface: "tutor", targetLang: "es" }), "");
  assert.equal(detectVoiceActivityIntent("pausa la clase", { surface: "tutor", targetLang: "es" }), "");
  assert.equal(detectVoiceActivityIntent("play", { surface: "tutor", targetLang: "en" }), "");
  assert.equal(detectVoiceActivityIntent("play", { surface: "tutor", targetLang: "en", guideOwnsMic: true }), "resume");
  for (const surface of ["", "plate", "lesson_detail"]) {
    assert.equal(detectVoiceActivityIntent("start a new conversation", { surface, targetLang: "es" }), "start_conversation");
    assert.equal(detectVoiceActivityIntent("inicia una conversación", { surface, targetLang: "en" }), "start_conversation");
    assert.equal(detectVoiceActivityIntent("pause this conversation", { surface, targetLang: "es" }), "");
  }
  for (const phrase of ["go to conversation", "navigate to Conversations", "switch to Conversations mode"]) {
    assert.equal(detectVoiceNavigationIntent(phrase, { targetLang: "en" }), "conversations", phrase);
    assert.deepEqual(detectNativeVoiceEscapeIntent(phrase, { targetLang: "es" }), { action: "navigate", destination: "conversations" });
  }
  assert.equal(detectVoiceNavigationIntent("conversation", { targetLang: "es" }), "");
  assert.equal(detectVoiceNavigationIntent("show me how to start a conversation", { targetLang: "es" }), "");
  assert.equal(detectVoiceNavigationIntent("let's practice conversation", { targetLang: "es" }), "");
  assert.equal(resolveVoiceDestination("pause this conversation"), "");
  assert.equal(detectVoiceActivityIntent("play my saved note", { surface: "tutor", targetLang: "es" }), "");
});

test("asking to see lessons in Tutor (or settings in Conversations) is a panel request", () => {
  const tutor = { surface: "tutor", targetLang: "es" };
  for (const phrase of ["let me see the lessons", "I want to see the lessons", "can I see my lessons", "let me look at the lessons please"]) {
    assert.match(detectVoicePanelIntent(phrase, tutor)?.question || "", /Tutor lessons/, phrase);
  }
  assert.deepEqual(detectVoicePanelIntent("let me see the tutor lessons", tutor), { destination: "tutor_lessons" });
  assert.match(detectVoicePanelIntent("let me see the settings", { surface: "conversations", targetLang: "es" }).question, /Conversation settings/);
  assert.equal(detectVoicePanelIntent("I want to see my family", tutor), null);
  assert.equal(detectVoicePanelIntent("let me see what the lessons are", tutor), null);
  const card = panelChoiceCardCopy("es", "tutor");
  assert.equal(card.title, "¿Qué lecciones?");
  assert.deepEqual(card.options.map((option) => option.destination), ["tutor_lessons", "lessons"]);
  assert.equal(panelChoiceCardCopy("en", "plate"), null);
});

test("only Tutor lessons and Conversations settings get a scoped choice", () => {
  const tutor = { surface: "tutor", targetLang: "es" };
  const conversations = { surface: "conversations", targetLang: "es" };
  assert.match(detectVoicePanelIntent("lessons", tutor).question, /Tutor lessons.*main Lessons skill tree/);
  assert.match(detectVoicePanelIntent("open settings", conversations).question, /Conversation settings.*app settings/);
  assert.equal(detectVoicePanelIntent("open lessons", conversations), null);
  assert.equal(detectVoicePanelIntent("settings", tutor), null);
  assert.equal(detectVoicePanelIntent("open settings", { surface: "plate" }), null);
  assert.equal(detectVoicePanelIntent("what were the lessons we learned", tutor), null);
  assert.equal(detectVoicePanelIntent("settings", { ...conversations, targetLang: "en" }), null);
  assert.match(detectVoicePanelIntent("abre los ajustes", { ...conversations, targetLang: "en" }).question, /Conversation settings/);
  assert.deepEqual(detectVoicePanelIntent("the lessons modal", tutor), { destination: "tutor_lessons" });
  assert.deepEqual(detectVoicePanelIntent("yes, the tutor one", { ...tutor, awaitingChoice: true }), { destination: "tutor_lessons" });
  assert.deepEqual(detectVoicePanelIntent("the app one", { ...conversations, awaitingChoice: true }), { destination: "settings" });
  assert.deepEqual(detectVoicePanelIntent("never mind", { ...conversations, awaitingChoice: true }), { dismissed: true });
  assert.equal(detectVoicePanelIntent("the app one", conversations), null);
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
  assert.equal(detectVoiceNavigationIntent("show me my daily activity"), "activity");
  assert.equal(detectVoiceNavigationIntent("show me my heat map"), "activity");
  assert.equal(detectVoiceNavigationIntent("show activity"), "activity");
  assert.equal(detectVoiceNavigationIntent("go back to the companion"), "companion");
  assert.equal(detectVoiceNavigationIntent("show my companion"), "companion");
  assert.equal(detectVoiceNavigationIntent("edit my companion"), "edit_companion");
  assert.equal(detectVoiceNavigationIntent("edit pet"), "edit_companion");
  assert.equal(detectVoiceNavigationIntent("customize my pet"), "edit_companion");
  assert.equal(detectVoiceNavigationIntent("rename my companion to Taco"), "");
  assert.equal(detectVoiceNavigationIntent("open goal manager"), "daily_goal");
  assert.equal(detectVoiceNavigationIntent("show me my achievements"), "achievements");
  assert.equal(detectVoiceNavigationIntent("open achievements"), "achievements");
  assert.equal(detectVoiceNavigationIntent("open my notes"), "notes");
  assert.equal(detectVoiceNavigationIntent("open repairs"), "repairs");
  assert.equal(detectVoiceNavigationIntent("open memory drawer"), "repairs");
  assert.equal(detectVoiceNavigationIntent("open my journey"), "journey");
  assert.equal(detectVoiceNavigationIntent("open the activity menu"), "menu");
  assert.equal(detectVoiceNavigationIntent("skip to the next activity"), "next_task");
  assert.equal(detectVoiceNavigationIntent("close achievements"), "close_overlays");
  assert.equal(detectVoiceNavigationIntent("hide activity"), "close_overlays");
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

test("resolveVoiceFlashcardRating maps open-ended conversational feelings into SRS ratings", () => {
  assert.equal(resolveVoiceFlashcardRating("easy"), "easy");
  assert.equal(resolveVoiceFlashcardRating("super easy, piece of cake"), "easy");
  assert.equal(resolveVoiceFlashcardRating("I knew it right away"), "easy");
  assert.equal(resolveVoiceFlashcardRating("pan comido"), "easy");

  assert.equal(resolveVoiceFlashcardRating("pretty good, felt solid"), "good");
  assert.equal(resolveVoiceFlashcardRating("I got it comfortably"), "good");
  assert.equal(resolveVoiceFlashcardRating("muy bien"), "good");

  assert.equal(resolveVoiceFlashcardRating("kinda tough, took me a second"), "hard");
  assert.equal(resolveVoiceFlashcardRating("not that easy"), "hard");
  assert.equal(resolveVoiceFlashcardRating("me costó un poco"), "hard");

  assert.equal(resolveVoiceFlashcardRating("totally blanked on that one"), "again");
  assert.equal(resolveVoiceFlashcardRating("let's see it again soon"), "again");
  assert.equal(resolveVoiceFlashcardRating("se me olvidó"), "again");

  assert.equal(resolveVoiceFlashcardRating("", "hard"), "hard");
  assert.equal(resolveVoiceFlashcardRating("hmm", "again"), "again");
});

test("resolveImmersionTaskIndices maps indices, ordinals, keywords, and 'all'", () => {
  const tasks = [
    { title: "Listen to a Spanish podcast", description: "5 minutes on your walk" },
    { title: "Label 3 kitchen items", description: "Say each word aloud" },
    { title: "Text a friend in Spanish", description: "Send one short greeting" },
  ];
  assert.deepEqual(resolveImmersionTaskIndices({ taskIndex: 1 }, tasks), [1]);
  assert.deepEqual(resolveImmersionTaskIndices({ taskIndices: [2, 0] }, tasks), [0, 2]);
  assert.deepEqual(resolveImmersionTaskIndices({ taskQuery: "all of them" }, tasks), [0, 1, 2]);
  assert.deepEqual(resolveImmersionTaskIndices({ taskQuery: "the first and third" }, tasks), [0, 2]);
  assert.deepEqual(resolveImmersionTaskIndices({ taskQuery: "the podcast one" }, tasks), [0]);
  assert.deepEqual(resolveImmersionTaskIndices({ taskQuery: "kitchen items" }, tasks), [1]);
  assert.deepEqual(resolveImmersionTaskIndices({ taskQuery: "the last one" }, tasks), [2]);
});

test("Phase 2 complete destinations: goals, start_repair, start_goal, settings sub-tabs, and compound bypasses", () => {
  assert.equal(detectVoiceNavigationIntent("open my goals"), "goals");
  assert.equal(detectVoiceNavigationIntent("go to goals"), "goals");
  assert.equal(detectVoiceNavigationIntent("open daily goal"), "daily_goal");
  assert.equal(detectVoiceNavigationIntent("open goal manager"), "daily_goal");

  assert.equal(detectVoiceNavigationIntent("start repair"), "start_repair");
  assert.equal(detectVoiceNavigationIntent("start my repair course"), "start_repair");
  assert.equal(detectVoiceNavigationIntent("open repairs"), "repairs");

  assert.equal(detectVoiceNavigationIntent("start my goal"), "start_goal");
  assert.equal(detectVoiceNavigationIntent("practice my goal course"), "start_goal");

  assert.equal(detectVoiceNavigationIntent("open my account settings"), "settings_account");
  assert.equal(detectVoiceNavigationIntent("go to account tab"), "settings_account");
  assert.equal(detectVoiceNavigationIntent("open subscription"), "settings_subscription");
  assert.equal(detectVoiceNavigationIntent("show my billing"), "settings_subscription");
  assert.equal(detectVoiceNavigationIntent("open settings"), "settings");

  // Compound / parameterized intents must bypass fast nav and go to Gemini control_app
  assert.equal(detectVoiceNavigationIntent("delete my last note"), "");
  assert.equal(detectVoiceNavigationIntent("play my last note"), "");
  assert.equal(detectVoiceNavigationIntent("record voice journey"), "");
  assert.equal(detectVoiceNavigationIntent("change tutor voice to John"), "");
  assert.equal(detectVoiceNavigationIntent("switch to A2 lessons"), "");
  // Ordinary target-language practice sentences must NOT match
  assert.equal(detectVoiceNavigationIntent("I practice reading every day"), "");

  // Schema check for expanded control_app
  const fakeSchema = {
    object: (cfg) => ({ type: "object", ...cfg }),
    string: (cfg) => ({ type: "string", ...cfg }),
    integer: (cfg) => ({ type: "integer", ...cfg }),
    boolean: (cfg) => ({ type: "boolean", ...cfg }),
    array: (cfg) => ({ type: "array", ...cfg }),
  };
  const tools = buildHandsFreeLiveTools(fakeSchema);
  const controlTool = tools.functionDeclarations.find((d) => d.name === "control_app");
  assert.ok(controlTool);
  for (const prop of [
    "supportLang",
    "level",
    "mode",
    "goalText",
    "voice",
    "persona",
    "pauseMs",
    "noteIndex",
    "noteQuery",
    "journeyAction",
    "milestone",
  ]) {
    assert.ok(controlTool.parameters.properties[prop], `Missing control_app prop: ${prop}`);
    assert.ok(
      controlTool.parameters.optionalProperties.includes(prop),
      `Missing control_app optional prop: ${prop}`,
    );
  }
});

test("compactVoiceSnapshot strips empty/null boilerplate while keeping meaningful state", () => {
  const compacted = compactVoiceSnapshot({
    prompt: "Translate hello",
    hint: "",
    error: null,
    unused: undefined,
    emptyList: [],
    count: 0,
    isCorrect: false,
    options: [{ index: 0, label: "Hola", extra: "" }],
  });
  assert.deepEqual(compacted, {
    prompt: "Translate hello",
    count: 0,
    isCorrect: false,
    options: [{ index: 0, label: "Hola" }],
  });
});

test("practice speech in the target language never navigates, skips, or escapes", () => {
  const lesson = { targetLang: "es", expectingAnswer: true };
  // Canonical A1 phrases that contain command-looking words.
  for (const answer of [
    "¿Me muestra el menú, por favor?",
    "Abre el cuaderno",
    "Vamos a hablar con el profesor",
    "Muestra tu actividad",
    "Vamos a la lectura",
    "Vamos a ver las historias",
  ]) {
    assert.equal(detectVoiceNavigationIntent(answer, lesson), "", answer);
  }
  // While an answer is expected, a command must open a short utterance.
  assert.equal(
    detectVoiceNavigationIntent("I would really love to go to the menu at the restaurant tonight", lesson),
    "",
  );
  // Support-language commands still work instantly.
  assert.equal(detectVoiceNavigationIntent("open settings", lesson), "settings");
  assert.equal(detectVoiceNavigationIntent("take me to stories", lesson), "stories");
  // English learners: English is practice, Spanish is the command language.
  assert.equal(
    detectVoiceNavigationIntent("Show me the menu please", { targetLang: "en", expectingAnswer: true }),
    "",
  );
  assert.equal(detectVoiceNavigationIntent("vamos a tarjetas", { targetLang: "en" }), "flashcards");

  // Tutor / Conversations / Proficiency Test escape detector.
  for (const sentence of [
    "El perro salta muy alto",
    "Mi hermana salta la cuerda",
    "Voy a omitir el postre",
  ]) {
    assert.equal(detectNativeVoiceEscapeIntent(sentence, { targetLang: "es" }), null, sentence);
  }
  // Directional phrases need a real app destination.
  assert.equal(detectNativeVoiceEscapeIntent("I want to move to Spain next year", { targetLang: "fr" }), null);
  assert.equal(detectNativeVoiceEscapeIntent("Can we switch to Spanish", { targetLang: "fr" }), null);
  assert.deepEqual(
    detectNativeVoiceEscapeIntent("okay can we skip this", { targetLang: "es" }),
    { action: "navigate", destination: "next_task" },
  );
  assert.deepEqual(
    detectNativeVoiceEscapeIntent("saltar esta tarea", { targetLang: "en" }),
    { action: "navigate", destination: "next_task" },
  );
  assert.equal(detectNativeVoiceEscapeIntent("skip this", { targetLang: "en" }), null);

  // One-word skip commands are vocabulary in the practiced language.
  assert.equal(isSkipVoiceCommand("salta", { targetLang: "es" }), false);
  assert.equal(isSkipVoiceCommand("skip", { targetLang: "es" }), true);
  assert.equal(isSkipVoiceCommand("pass", { targetLang: "en" }), false);
  assert.equal(isSkipVoiceCommand("saltar", { targetLang: "en" }), true);

  assert.equal(adapterExpectsSpokenAnswer({ allowedTools: ["submit_answer"] }), true);
  assert.equal(adapterExpectsSpokenAnswer({ allowedTools: ["start_daily_focus"] }), false);

  // "let's do / practice / start <destination>" still works while expecting an answer,
  // unless English is the practiced target language.
  assert.equal(detectVoiceNavigationIntent("let's do flashcards", lesson), "flashcards");
  assert.equal(detectVoiceNavigationIntent("okay let's practice stories", lesson), "stories");
  assert.equal(detectVoiceNavigationIntent("let's start stories", lesson), "stories");
  assert.equal(
    detectVoiceNavigationIntent("let's do flashcards", { targetLang: "en", expectingAnswer: true }),
    "",
  );

  // Explicit switches TO tutor/conversations work from native speech surfaces,
  // while exiting or skipping them still routes home / next_task.
  assert.deepEqual(
    detectNativeVoiceEscapeIntent("switch to tutor", { targetLang: "es" }),
    { action: "navigate", destination: "tutor" },
  );
  assert.deepEqual(
    detectNativeVoiceEscapeIntent("go to conversations", { targetLang: "es" }),
    { action: "navigate", destination: "conversations" },
  );
  assert.deepEqual(
    detectNativeVoiceEscapeIntent("exit tutor", { targetLang: "es" }),
    { action: "navigate", destination: "home" },
  );
  assert.deepEqual(
    detectNativeVoiceEscapeIntent("skip tutor", { targetLang: "es" }),
    { action: "navigate", destination: "next_task" },
  );
});

test("destructive voice actions need explicit spoken consent", () => {
  for (const yes of [
    "yes",
    "yes please delete it",
    "sí, bórralo",
    "sure",
    "do it",
    "claro que sí",
    "好的",
    "是的",
    "はい",
    "はいお願いします",
  ]) {
    assert.equal(isExplicitVoiceConsent(yes), true, yes);
  }
  // "Ready to go" words and CJK refusals are not consent to delete something.
  for (const notYes of [
    "next",
    "go",
    "start",
    "let's go",
    "no",
    "no wait",
    "cancel",
    "hmm which one",
    "いいえ",
    "不要",
    "不是",
    "算了",
    "不好",
  ]) {
    assert.equal(isExplicitVoiceConsent(notYes), false, notYes);
  }
  for (const no of ["no, keep it", "cancela", "いいえ", "不要", "不是", "算了", "やめて"]) {
    assert.equal(isExplicitVoiceRefusal(no), true, no);
  }
  // Full practice sentences opening with "Sí"/"Yes" must never confirm a deletion.
  assert.equal(isExplicitVoiceConsent("Sí, me gusta el café", { targetLang: "es" }), false);
  assert.equal(isExplicitVoiceConsent("Sí, quiero café", { targetLang: "es" }), false);
  assert.equal(isExplicitVoiceConsent("Sí, bórralo", { targetLang: "es" }), true);
  assert.equal(isExplicitVoiceConsent("yes please delete it", { targetLang: "es" }), true);
  // normalizeVoiceText preserves composed Japanese voiced kana globally.
  assert.equal(normalizeVoiceText("どれですか？"), "どれですか？");
  assert.ok(CONFIRM_REQUIRED_CONTROL_ACTIONS.includes("delete_note"));
  assert.ok(!CONFIRM_REQUIRED_CONTROL_ACTIONS.includes("set_theme"));
  assert.match(
    describeControlActionForConfirmation({ action: "delete_note", noteQuery: "cuenta" }, { deletedExample: "la cuenta" }),
    /la cuenta/,
  );
});

test("voice opens with the companion's memory and labels dozing", () => {
  const cue = buildMemoryHighlightCue({ concept: "la cuenta", correction: "la cuenta", count: 2, hasRepairCourse: true });
  assert.match(cue, /la cuenta/);
  assert.match(cue, /fix that first/);
  assert.match(cue, /1 other tricky spot/);
  const check = buildMemoryHighlightCue({ concept: "ser vs estar", isCheck: true });
  assert.match(check, /follow-up check is due/);
  assert.equal(buildMemoryHighlightCue(null), "");
  const prompt = buildAdapterStatePrompt(
    { id: "flashcard-practice", courseKind: "review", allowedTools: ["submit_answer"], snapshot: {} },
    { reason: "woke_from_doze", memoryHighlight: { concept: "la cuenta" } },
  );
  assert.match(prompt, /first words were not heard/);
  assert.match(prompt, /la cuenta/);
  assert.equal(voiceStatusLabelKey("dozing"), "statusDozing");
  assert.equal(voiceStatusLabelKey("listening"), "statusListening");
  assert.equal(isVoiceRestingStatus("dozing"), true);
  assert.equal(isVoiceRestingStatus("speaking"), false);
});

test("only short clarifying questions keep a destructive confirmation armed", () => {
  const es = { targetLang: "es" };
  for (const q of ["which note?", "what?", "can you repeat that", "sorry, which one"]) {
    assert.equal(isClarifyingVoiceQuestion(q, es), true, q);
  }
  // English learners clarify in their support language.
  assert.equal(isClarifyingVoiceQuestion("¿cuál?", { targetLang: "en" }), true);
  assert.equal(isClarifyingVoiceQuestion("どれ？", { targetLang: "es" }), true);
  // Practice phrases and answers in the target language drop the confirmation.
  for (const moveOn of [
    "¿Qué hora es?",
    "¿Cuál es tu nombre?",
    "Sí, me gusta el café",
    "la respuesta es B",
    "yo como pan",
    "let's do the lesson",
    "open my notes",
  ]) {
    assert.equal(isClarifyingVoiceQuestion(moveOn, es), false, moveOn);
  }
  assert.equal(
    isClarifyingVoiceQuestion("what is the word for the bill in the restaurant again please", es),
    false,
  );
});

test("practice sentences and hedged replies never count as consent to delete", () => {
  // Learners of every language in the consent list, not just es/pt/fr/de.
  assert.equal(isExplicitVoiceConsent("Sì, mi piace", { targetLang: "it" }), false);
  assert.equal(isExplicitVoiceConsent("Ja, ik wil koffie", { targetLang: "nl" }), false);
  assert.equal(isExplicitVoiceConsent("haan, mujhe chai", { targetLang: "hi" }), false);
  assert.equal(isExplicitVoiceConsent("sì", { targetLang: "it" }), true);
  // A questioning or hedged "yes" drops the confirmation instead of deleting.
  assert.equal(isExplicitVoiceConsent("yes, but which note?", { targetLang: "es" }), false);
  assert.equal(isExplicitVoiceConsent("yes but which one", { targetLang: "es" }), false);
  assert.equal(isExplicitVoiceConsent("sí?", { targetLang: "en" }), false);
  // Plain confirmations still work.
  assert.equal(isExplicitVoiceConsent("yes please delete it", { targetLang: "es" }), true);
  assert.equal(isExplicitVoiceConsent("sí, bórralo", { targetLang: "en" }), true);
});

test("the on-screen confirmation card is localized; only destructive actions ask first", () => {
  const del = confirmationCardCopy("es", { action: "delete_note", noteLabel: "la cuenta" });
  assert.equal(del.title, "¿Borrar tu nota “la cuenta”?");
  assert.equal(del.confirmLabel, "Borrar");
  assert.equal(del.destructive, true);
  assert.equal(confirmationCardCopy("en", { action: "delete_note" }).title, "Delete this note?");
  for (const lang of ["en", "es", "pt", "fr", "it", "de", "ja", "zh", "ru", "ar", "hi"]) {
    const copy = confirmationCardCopy(lang, { action: "clear_learning_goal" });
    assert.ok(copy.title && copy.confirmLabel && copy.cancelLabel && copy.hint, lang);
  }
  // Language switches and level browsing run immediately — no card.
  assert.deepEqual(
    [...CONFIRM_REQUIRED_CONTROL_ACTIONS].sort(),
    ["clear_learning_goal", "delete_note"],
  );
  for (const action of ["set_target_language", "set_support_language", "browse_level", "set_theme"]) {
    assert.equal(confirmationCardCopy("en", { action }).title, "", action);
  }
});

test("every level request by voice is navigation, 'change my proficiency level' included", () => {
  assert.equal(canonicalControlAction("set_proficiency_level"), "browse_level");
  assert.equal(canonicalControlAction("Change_Proficiency_Level"), "browse_level");
  assert.equal(canonicalControlAction("SET_CEFR_LEVEL"), "browse_level");
  assert.equal(canonicalControlAction("set_theme"), "set_theme");
  // Spoken level forms.
  assert.equal(normalizeSpokenCefrLevel("b2"), "B2");
  assert.equal(normalizeSpokenCefrLevel("B 2"), "B2");
  assert.equal(normalizeSpokenCefrLevel("pre a1"), "Pre-A1");
  assert.equal(normalizeSpokenCefrLevel("advanced"), "C1");
  assert.equal(normalizeSpokenCefrLevel("D4"), "");
  // The model is told which words mean which intent.
  const passthroughSchema = new Proxy({}, { get: () => (value) => value ?? {} });
  const control = buildHandsFreeLiveTools(passthroughSchema).functionDeclarations
    .find((fn) => fn.name === "control_app");
  for (const phrase of ["go to B2", "view A2", "switch to B1", "navigate to C1", "in grammar", "change my proficiency level"]) {
    assert.ok(control.description.includes(phrase), phrase);
  }
  assert.match(control.description, /never changes the learner's own level, Score or unlocked content/);
  const offered = JSON.stringify(control);
  assert.ok(!/(?:change|set)_proficiency_level/.test(offered), "no account-changing action is offered");
  // "go to B two in lessons" is level browsing, never a bare jump to lessons.
  assert.equal(detectVoiceNavigationIntent("go to B two in lessons", { targetLang: "es" }), "");
  assert.equal(detectVoiceNavigationIntent("go to b2 in flashcards", { targetLang: "es" }), "");
  assert.equal(detectVoiceNavigationIntent("go to lessons", { targetLang: "es" }), "lessons");
});

test("'go to B2' opens the skill tree on screen, or asks where on Daily Focus", () => {
  const ceilings = { lessons: "B2", flashcards: "A2", tutor: "B2" };
  // In the lessons skill tree: unlocked → go there.
  assert.deepEqual(
    resolveVoiceLevelBrowse({ level: "B2", pathMode: "path", ceilings }),
    { ok: true, level: "B2", place: "lessons", pathMode: "path", unlockedLevels: ["Pre-A1", "A1", "A2", "B1", "B2"] },
  );
  // In the tutor skill tree.
  assert.equal(resolveVoiceLevelBrowse({ level: "b2", pathMode: "tutor", ceilings }).place, "tutor");
  // Locked: says why and how to unlock, changes nothing.
  const locked = resolveVoiceLevelBrowse({ level: "B2", pathMode: "flashcards", ceilings });
  assert.equal(locked.ok, false);
  assert.equal(locked.locked, true);
  assert.match(locked.error, /B2 flashcards are still locked\. You've unlocked up to A2\./);
  assert.match(
    resolveVoiceLevelBrowse({ level: "C1", pathMode: "tutor", ceilings }).error,
    /C1 is still locked in the tutor/,
  );
  // On Daily Focus the learner names the place.
  assert.equal(resolveVoiceLevelBrowse({ level: "B2", mode: "lessons", pathMode: "plate", ceilings }).pathMode, "path");
  assert.equal(resolveVoiceLevelBrowse({ level: "A2", mode: "flash cards", pathMode: "plate", ceilings }).place, "flashcards");
  assert.equal(resolveVoiceLevelBrowse({ level: "B2", mode: "flashcards", pathMode: "plate", ceilings }).locked, true);
  // ...and if they don't, the app asks instead of guessing.
  const unclear = resolveVoiceLevelBrowse({ level: "B2", pathMode: "plate", ceilings });
  assert.equal(unclear.needsPlace, true);
  assert.match(unclear.error, /lessons, flashcards, or the tutor\?/);
  // Grammar is a place like the others, when the language has grammar cards.
  const withGrammar = { ...ceilings, grammar: "C1" };
  assert.deepEqual(
    resolveVoiceLevelBrowse({ level: "A1", pathMode: "grammar", ceilings: withGrammar }),
    { ok: true, level: "A1", place: "grammar", pathMode: "grammar", unlockedLevels: ["Pre-A1", "A1", "A2", "B1", "B2", "C1"] },
  );
  assert.equal(resolveVoiceLevelBrowse({ level: "A1", mode: "grammar", pathMode: "plate", ceilings: withGrammar }).place, "grammar");
  assert.match(resolveVoiceLevelBrowse({ level: "C2", pathMode: "grammar", ceilings: withGrammar }).error, /C2 grammar is still locked/);
  assert.match(resolveVoiceLevelBrowse({ level: "A1", pathMode: "plate", ceilings: withGrammar }).error, /flashcards, grammar, or the tutor\?/);
  assert.match(resolveVoiceLevelBrowse({ level: "A1", mode: "grammar", pathMode: "path", ceilings }).error, /No grammar deck/);
  // A named place wins over the screen; test unlock opens everything.
  assert.equal(resolveVoiceLevelBrowse({ level: "A1", mode: "tutor", pathMode: "path", ceilings }).place, "tutor");
  assert.equal(resolveVoiceLevelBrowse({ level: "C2", pathMode: "path", ceilings, allUnlocked: true }).ok, true);
  assert.equal(resolveVoiceLevelBrowse({ level: "Z9", pathMode: "path", ceilings }).ok, false);
});

test("isPostAnswerAdvanceConfirmation matches conversational confirmations while preserving follow-ups and flashcard ratings", () => {
  for (const phrase of [
    "Yes",
    "yeah",
    "sure",
    "okay",
    "alright",
    "all right",
    "of course",
    "keep going",
    "move on",
    "next question",
    "Sí, listo",
    "claro",
  ]) {
    assert.equal(isPostAnswerAdvanceConfirmation(phrase), true, phrase);
  }
  for (const followUp of [
    "No, wait",
    "Yes, why did we use es?",
    "Sure, can you explain why",
    "Okay, save that to my notes",
    "Yeah, repeat that slower",
    "Yes?",
  ]) {
    assert.equal(isPostAnswerAdvanceConfirmation(followUp), false, followUp);
  }
  assert.equal(
    isPostAnswerAdvanceConfirmation("yeah pretty hard", { isFlashcard: true }),
    false,
  );
  assert.equal(
    isPostAnswerAdvanceConfirmation("yes super easy", { isFlashcard: true }),
    false,
  );
  assert.equal(
    isPostAnswerAdvanceConfirmation("yes", { isFlashcard: true }),
    true,
  );

  const sys = buildHandsFreeSystemInstructions({ targetLang: "es", supportLang: "en" });
  assert.match(sys, /NEVER INVENT QUESTIONS/i);
  assert.match(sys, /call next_item/i);
});

test("buildHandsFreeSystemInstructions speaks in the learner's tutor personality", () => {
  const withPersona = buildHandsFreeSystemInstructions({
    targetLang: "es",
    supportLang: "en",
    persona: "A strict but funny grammar coach",
  });
  assert.match(withPersona, /User-selected personality/);
  assert.match(withPersona, /voice host personality: A strict but funny grammar coach/);

  const withoutPersona = buildHandsFreeSystemInstructions({
    targetLang: "es",
    supportLang: "en",
  });
  assert.doesNotMatch(withoutPersona, /User-selected personality/);
});

test("resolveTopBarVoiceVisualMode keeps the icon off (headphones) when orchestrator is inactive", () => {
  // Even when a standalone Tutor / native voice lesson is speaking, an inactive
  // orchestrator stays in the headphones ("off") state.
  assert.equal(
    resolveTopBarVoiceVisualMode({
      voiceActive: false,
      voiceStatus: "idle",
      tutorSpeaking: false,
    }),
    "off",
  );
  assert.equal(
    resolveTopBarVoiceVisualMode({
      voiceActive: false,
      voiceStatus: "idle",
      tutorSpeaking: true,
    }),
    "off",
  );
  assert.equal(
    resolveTopBarVoiceVisualMode({
      voiceActive: false,
      voiceStatus: "speaking",
      tutorSpeaking: true,
    }),
    "off",
  );

  // While a live call has the mic, the guide stands by: listening, never
  // mirroring the speaking partner.
  assert.equal(
    resolveTopBarVoiceVisualMode({
      voiceActive: true,
      voiceStatus: "yielding",
      tutorSpeaking: true,
    }),
    "listening",
  );
  assert.equal(
    resolveTopBarVoiceVisualMode({
      voiceActive: true,
      voiceStatus: "yielding",
      tutorSpeaking: false,
    }),
    "listening",
  );

  // When active and not yielding, orchestrator status drives the glyph directly.
  assert.equal(
    resolveTopBarVoiceVisualMode({
      voiceActive: true,
      voiceStatus: "speaking",
      tutorSpeaking: false,
    }),
    "speaking",
  );
  assert.equal(
    resolveTopBarVoiceVisualMode({
      voiceActive: true,
      voiceStatus: "thinking",
      tutorSpeaking: true,
    }),
    "thinking",
  );
  assert.equal(
    resolveTopBarVoiceVisualMode({
      voiceActive: true,
      voiceStatus: "connecting",
      tutorSpeaking: true,
    }),
    "thinking",
  );
  assert.equal(
    resolveTopBarVoiceVisualMode({
      voiceActive: true,
      voiceStatus: "listening",
      tutorSpeaking: true,
    }),
    "listening",
  );
  assert.equal(
    resolveTopBarVoiceVisualMode({
      voiceActive: true,
      voiceStatus: "paused",
      tutorSpeaking: true,
    }),
    "idle",
  );
  assert.equal(
    resolveTopBarVoiceVisualMode({
      voiceActive: true,
      voiceStatus: "dozing",
      tutorSpeaking: true,
    }),
    "idle",
  );
});

test("the guide's model is asked only about short, command-like phrasing", () => {
  assert.equal(mightBeAppRequest("can we take a break"), true);
  assert.equal(mightBeAppRequest("hold the session for a second"), true);
  assert.equal(mightBeAppRequest("Mi abuelo es alto y tiene el pelo blanco"), false);
  assert.equal(mightBeAppRequest("I need a break " + "and more words ".repeat(8)), false);
  assert.deepEqual(parseLiveIntent('{"intent":"pause"}'), { intent: "pause" });
  assert.deepEqual(parseLiveIntent('```json\n{"intent":"navigate","destination":"flashcards"}\n```'), { intent: "navigate", destination: "flashcards" });
  assert.equal(parseLiveIntent('{"intent":"navigate","destination":"bank"}'), null);
  assert.equal(parseLiveIntent('{"intent":"delete_everything"}'), null);
  assert.equal(parseLiveIntent("not json"), null);
  const request = buildLiveIntentRequest({ surface: "tutor", transcript: "hold on", targetLang: "es", supportLang: "en" });
  assert.match(request.contents[0].parts[0].text, /"hold on"/);
  assert.match(request.contents[0].parts[0].text, /When unsure, answer practice/);
});
