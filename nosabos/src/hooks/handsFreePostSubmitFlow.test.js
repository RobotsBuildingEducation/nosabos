// Regression tests for the post-answer -> confirmation -> next_item / grade_flashcard
// flow in useHandsFreeVoiceStore. Ensures the screen always advances when the
// learner confirms ("yes") after answering — whether Gemini directly invokes
// next_item/grade_flashcard OR begins speaking a hallucinated question instead.
import { Buffer } from "node:buffer";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

globalThis.location = new URL("http://localhost");

const handsFreeVoiceUrl = new URL("../utils/handsFreeVoice.js", import.meta.url).href;

const harness = {
  bridges: [],
};
globalThis.__voicePostSubmitTest = harness;

function fakeBridge(options) {
  const sent = [];
  const toolResponses = [];
  let playbackInterrupts = 0;
  return {
    options,
    sent,
    toolResponses,
    get playbackInterrupts() {
      return playbackInterrupts;
    },
    readyState: "open",
    closed: false,
    send(raw) {
      sent.push(JSON.parse(raw));
    },
    async sendToolResponses(responses) {
      toolResponses.push(responses);
    },
    setInputAudioEnabled() {},
    setOutputGain() {},
    setResponseInstructionsSuffix() {},
    interruptPlayback() {
      playbackInterrupts += 1;
    },
    async resetLiveSession() {},
    async close() {
      this.closed = true;
    },
  };
}

const stubs = {
  react: "const useEffect = () => {}; const useRef = (value) => ({ current: value });",
  zustand: `
    const create = (init) => {
      let state;
      const setState = (partial) => {
        const next = typeof partial === "function" ? partial(state) : partial;
        state = { ...state, ...next };
      };
      const getState = () => state;
      const hook = (selector) => (selector ? selector(state) : state);
      hook.getState = getState;
      hook.setState = setState;
      state = init(setState, getState);
      return hook;
    };
  `,
  "firebase/ai": "const Schema = new Proxy({}, { get: () => (value) => value ?? {} });",
  "../utils/geminiLiveBridge": `
    const createGeminiLiveRealtimeBridge = async (options) => {
      const bridge = globalThis.__voicePostSubmitTest.makeBridge(options);
      globalThis.__voicePostSubmitTest.bridges.push(bridge);
      return bridge;
    };
    const buildThinkingPauseInputConfig = () => null;
    const thinkingPauseMsForLevel = () => 0;
  `,
  "../utils/geminiLiveVoices": "const normalizeGeminiLiveVoice = (value) => value;",
  "./useSoundSettings": "const useSoundSettings = { getState: () => ({ tutorVolume: 1 }) };",
};
harness.makeBridge = fakeBridge;

let source = await readFile(new URL("./useHandsFreeVoiceStore.js", import.meta.url), "utf8");
source = source.replace(/import\s+([\s\S]*?)\s+from\s+"([^"]+)";/g, (match, clause, specifier) => {
  if (specifier === "../utils/handsFreeVoice") {
    return `import ${clause} from "${handsFreeVoiceUrl}";`;
  }
  assert.ok(stubs[specifier] !== undefined, `Missing test stub for ${specifier}`);
  return stubs[specifier];
});
const storeModule = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
const useHandsFreeVoiceStore = storeModule.default;

async function startSession(supportLang = "en") {
  harness.bridges.length = 0;
  const store = useHandsFreeVoiceStore.getState();
  const started = await store.startSession({ targetLang: "es", supportLang });
  assert.equal(started, true);
  return harness.bridges.at(-1);
}

function emit(bridge, event) {
  return bridge.options.onEvent(event);
}

test("same-turn next_item is blocked, but direct next_item after celebration response.done advances the screen", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();

  let currentItem = "translate:El gato es negro";
  let currentSentence = "El gato es negro";
  let result = "unanswered";
  let nextCalls = 0;

  const registerCurrent = () => {
    store.registerAdapter({
      id: "lesson-vocabulary",
      courseKind: "learn",
      priority: 40,
      itemKey: currentItem,
      hostingStyle: "Repeat the phrase.",
      snapshot: { mode: "repeat", sentence: currentSentence, result },
      allowedTools: result === "unanswered" ? ["submit_answer"] : ["submit_answer", "next_item"],
      handlers: {
        submitAnswer: async () => {
          result = "correct";
          registerCurrent();
          return { ok: true, correct: true, xpEarned: 6 };
        },
        nextItem: async () => {
          nextCalls += 1;
          currentItem = "mc:¿Cómo estás?";
          currentSentence = "¿Cómo estás?";
          result = "unanswered";
          registerCurrent();
          return { ok: true };
        },
      },
    });
  };
  registerCurrent();

  // 1. Model submits answer and tries to call next_item in the same batch -> blocked.
  await emit(bridge, {
    type: "tool.call",
    functionCalls: [
      { id: "c1", name: "submit_answer", args: { answer: "El gato es negro" } },
      { id: "c2", name: "next_item", args: {} },
    ],
  });
  const firstBatch = bridge.toolResponses.at(-1);
  assert.equal(firstBatch[0].response.ok, true);
  assert.equal(firstBatch[0].response.correct, true);
  assert.equal(firstBatch[1].response.ok, false);
  assert.equal(firstBatch[1].response.blocked, true);
  assert.equal(nextCalls, 0, "screen must not advance in the same turn as submit_answer");

  // 2. Host speaks celebration ("Correct! Ready for your next question?") and finishes.
  await emit(bridge, { type: "response.created" });
  await emit(bridge, { type: "response.done" });

  // 3. Learner says "yes" and Gemini directly invokes next_item via toolCall
  //    (even without an input_audio_transcription.completed event firing first).
  await emit(bridge, {
    type: "tool.call",
    functionCalls: [{ id: "c3", name: "next_item", args: {} }],
  });
  const nextBatch = bridge.toolResponses.at(-1);
  assert.equal(nextBatch[0].response.ok, true);
  assert.equal(nextBatch[0].response.destinationReady, true);
  assert.equal(nextCalls, 1, "screen must advance immediately after celebration + learner confirmation");
  assert.match(nextBatch[0].response.nextScreenPrompt, /¿Cómo estás\?/);

  store.unregisterAdapter("lesson-vocabulary");
  await store.stopSession();
});

test("direct grade_flashcard after celebration response.done succeeds instead of blocking", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();

  let gradedRatings = [];
  let cardId = "card-1";
  let showResult = false;

  const registerCard = () => {
    store.registerAdapter({
      id: "flashcard-practice",
      courseKind: "review",
      priority: 80,
      itemKey: `flashcard:${cardId}`,
      hostingStyle: "Host flashcard.",
      snapshot: { showResult, isCorrect: showResult ? true : undefined },
      allowedTools: ["submit_answer", "grade_flashcard", "next_item"],
      handlers: {
        submitAnswer: async () => {
          showResult = true;
          registerCard();
          return { ok: true, correct: true };
        },
        gradeCard: async (rating) => {
          gradedRatings.push(rating);
          cardId = "card-2";
          showResult = false;
          registerCard();
          return { ok: true, rating };
        },
      },
    });
  };
  registerCard();

  await emit(bridge, {
    type: "tool.call",
    functionCalls: [{ id: "f1", name: "submit_answer", args: { answer: "hola" } }],
  });
  await emit(bridge, { type: "response.created" });
  await emit(bridge, { type: "response.done" });

  await emit(bridge, {
    type: "tool.call",
    functionCalls: [{ id: "f2", name: "grade_flashcard", args: { rating: "easy" } }],
  });
  const res = bridge.toolResponses.at(-1)[0].response;
  assert.equal(res.ok, true);
  assert.deepEqual(gradedRatings, ["easy"]);

  store.unregisterAdapter("flashcard-practice");
  await store.stopSession();
});

test("saying 'yes' after a correct answer cancels hallucinated speech and advances the screen, while a follow-up question does not", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();

  let nextCalls = 0;
  store.registerAdapter({
    id: "lesson-vocabulary",
    courseKind: "learn",
    priority: 40,
    itemKey: "repeat:El gato es negro",
    hostingStyle: "Repeat phrase.",
    snapshot: { mode: "repeat", result: "correct" },
    allowedTools: ["submit_answer", "next_item"],
    handlers: {
      nextItem: async () => {
        nextCalls += 1;
        return { ok: true };
      },
    },
  });

  // Follow-up question starting with "yes" should pass through to the coach, not skip!
  await emit(bridge, {
    type: "conversation.item.input_audio_transcription.completed",
    transcript: "Yes, why did we use es instead of está?",
    hasModelOutput: true,
  });
  assert.equal(nextCalls, 0);
  assert.equal(bridge.sent.some((m) => m.type === "response.cancel"), false);

  // Pure "Yes." cancels any hallucinated auto-turn and advances the screen immediately!
  await emit(bridge, {
    type: "conversation.item.input_audio_transcription.completed",
    transcript: "Yes.",
    hasModelOutput: true,
  });
  assert.equal(nextCalls, 1);
  assert.equal(bridge.sent.some((m) => m.type === "response.cancel"), true);
  assert.equal(bridge.playbackInterrupts, 1);

  store.unregisterAdapter("lesson-vocabulary");
  await store.stopSession();
});

test("stalled/blank lesson adapter automatically self-recovers once and never leaves the screen stuck", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();

  let recoverCalls = 0;
  store.registerAdapter({
    id: "lesson-vocabulary",
    courseKind: "learn",
    priority: 40,
    itemKey: "recovery:vocabulary:mc:blank",
    hostingStyle: "Recover blank screen.",
    snapshot: { screenStatus: "blank_or_stalled", mode: "mc" },
    allowedTools: ["next_item", "skip_item"],
    handlers: {
      recover: async () => {
        recoverCalls += 1;
        store.registerAdapter({
          id: "lesson-vocabulary",
          courseKind: "learn",
          priority: 40,
          itemKey: "mc:Recovered question",
          hostingStyle: "Read choices.",
          snapshot: { mode: "mc", sentence: "Recovered question", result: "unanswered" },
          allowedTools: ["submit_answer"],
          handlers: {},
        });
        return { ok: true, recovered: true };
      },
    },
  });

  await new Promise((r) => setTimeout(r, 150));
  assert.equal(recoverCalls, 1, "orchestrator should auto-recover a blank/stalled lesson screen once");
  assert.ok(
    bridge.sent.some((m) => /Recovered question/.test(m.response?.instructions || "")),
    "orchestrator should prompt the recovered question automatically",
  );

  store.unregisterAdapter("lesson-vocabulary");
  await store.stopSession();
});

test("when learner reports a blank screen, orchestrator cancels 'just a moment' and self-recovers using live app context", async () => {
  const bridge = await startSession();
  const store = useHandsFreeVoiceStore.getState();

  let globalRecoverCalls = 0;
  store.registerGlobalHandlers({
    getScreenContext: () => ({
      viewMode: "lesson",
      currentTab: "grammar",
      activeLessonTitle: "Present Tense",
    }),
    recoverStalledScreen: async () => {
      globalRecoverCalls += 1;
      return { ok: true, recovered: true };
    },
  });

  // Register a stalled/failed screen after auto-recovery was already exhausted,
  // or simulate a stalled adapter where learner asks what's happening.
  store.registerAdapter({
    id: "lesson-grammar",
    courseKind: "learn",
    priority: 40,
    itemKey: "recovery:grammar:fill:failed",
    hostingStyle: "Recover.",
    snapshot: { screenStatus: "generation_failed", mode: "fill" },
    allowedTools: ["next_item"],
    handlers: {},
  });

  // First auto-recovery fires from registerAdapter using global recoverStalledScreen.
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(globalRecoverCalls, 1);

  // Now learner asks why the screen is blank while Gemini tries to say "just a moment".
  await emit(bridge, {
    type: "conversation.item.input_audio_transcription.completed",
    transcript: "Hey I see nothing on the screen what's happening?",
    hasModelOutput: true,
  });

  assert.equal(
    bridge.sent.some((m) => m.type === "response.cancel"),
    true,
    "stale 'just a moment' auto-turn must be canceled",
  );
  const healthPrompt = bridge.sent.find(
    (m) => m.response?.metadata?.kind === "screen_health_learner_turn",
  );
  assert.ok(healthPrompt, "honest live app-context prompt must be dispatched");
  assert.match(healthPrompt.response.instructions, /Present Tense/);
  assert.match(healthPrompt.response.instructions, /generation_failed/);

  // Calling next_item when adapter is missing also routes to recoverStalledScreen.
  store.unregisterAdapter("lesson-grammar");
  await emit(bridge, {
    type: "tool.call",
    functionCalls: [{ id: "r1", name: "next_item", args: {} }],
  });
  assert.equal(globalRecoverCalls, 2);
  assert.equal(bridge.toolResponses.at(-1)[0].response.ok, true);

  await store.stopSession();
});

test("Vocabulary and GrammarBook never leave OpenAI fallback timeouts uncaught", async () => {
  for (const relPath of ["../components/Vocabulary.jsx", "../components/GrammarBook.jsx"]) {
    const fileText = await readFile(new URL(relPath, import.meta.url), "utf8");
    const matches = [...fileText.matchAll(/"OpenAI question generation",\s*\)/g)];
    assert.ok(matches.length >= 5, `${relPath} should have OpenAI fallback calls`);
    for (const match of matches) {
      const after = fileText.slice(match.index + match[0].length, match.index + match[0].length + 20);
      const before = fileText.slice(Math.max(0, match.index - 450), match.index);
      const hasDotCatch = after.startsWith(".catch(");
      const insideInnerTry = /try\s*\{[\s\S]*settleProviderWithin\($/.test(before.trimEnd()) ||
        before.includes("if (!question) {") ||
        before.includes("const response = await settleProviderWithin(");
      assert.ok(
        hasDotCatch || insideInnerTry,
        `Uncaught OpenAI fallback timeout in ${relPath} near index ${match.index}`,
      );
    }
  }
});

test("Grammar hears a localized rating before treating an affirmative as Next", async () => {
  const bridge = await startSession("fr");
  const store = useHandsFreeVoiceStore.getState();
  const actions = [];
  const register = (back) => store.registerAdapter({
    id: "grammar-practice", courseKind: "grammar", priority: 80,
    itemKey: back ? "card:back" : "next:front",
    snapshot: back ? { result: "correct", suggestedRating: "good" } : {},
    allowedTools: back ? ["grade_flashcard", "next_item"] : ["submit_answer"],
    handlers: {
      nextItem: () => actions.push("next"),
      gradeCard: rating => { actions.push(rating); register(false); return { ok: true, rating }; },
    },
  });
  try {
    register(true);
    await emit(bridge, {
      type: "conversation.item.input_audio_transcription.completed",
      transcript: "Oui, difficile.",
    });
    assert.deepEqual(actions, ["hard"]);
  } finally {
    store.unregisterAdapter("grammar-practice");
    await store.stopSession();
  }
});
