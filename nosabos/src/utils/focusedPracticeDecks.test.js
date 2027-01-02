import { grammarExerciseForMemory } from "./grammarReview.js";
import { Buffer } from "node:buffer";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getAuthoredPhonicsDeck, getAuthoredPhonicsFocusCards, PHONICS_VERSION, PHONICS_LEVELS } from "../data/phonics/index.js";

const clone = (value) => structuredClone(value);
const remote = new Map();
const cache = new Map();
let generated = "invalid JSON";
let modelCalls = 0;
const day = "2026-09-09";
globalThis.__deckTest = {
  getAuthoredPhonicsDeck, getAuthoredPhonicsFocusCards, PHONICS_VERSION, PHONICS_LEVELS,
  doc: (_db, ...path) => path.join("/"),
  getDoc: async (key) => ({ data: () => clone(remote.get(key)) }),
  runTransaction: async (_db, fn) =>
    fn({
      get: async (key) => ({ data: () => clone(remote.get(key)) }),
      set: (key, patch) =>
        remote.set(key, { ...remote.get(key), ...clone(patch) }),
    }),
  callResponses: async () => {
    modelCalls++;
    if (generated instanceof Error) throw generated;
    return generated;
  },
  readAccountScopedJson: (key, account) =>
    clone(cache.get(`${account}:${key}`)),
  writeAccountScopedJson: (key, account, value) =>
    cache.set(`${account}:${key}`, clone(value)),
  getLocalDayKey: (value) => {
    assert.ok(value instanceof Date);
    return day;
  },
};
let source = await readFile(
  new URL("./focusedPracticeDecks.js", import.meta.url),
  "utf8",
);
source = source.replace(/import\s+[\s\S]*?from\s+"([^"]+)";/g, () => "");
source =
  "const database = {}; const loadPhonicsLanguage = async () => null; const { doc, getDoc, runTransaction, callResponses, readAccountScopedJson, writeAccountScopedJson, getLocalDayKey, getAuthoredPhonicsDeck, getAuthoredPhonicsFocusCards, PHONICS_VERSION, PHONICS_LEVELS } = globalThis.__deckTest; const useUserStore = { getState: () => ({ user: {} }) }; const generationPerformanceContextFor = () => ({ eloRating: 800, curriculumCefrLevel: 'Pre-A1' });\n" +
  source;
const decks = await import(
  `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`
);
function repair(account = "a") {
  return {
    npub: account,
    targetLang: "es",
    supportLang: "en",
    stepIndex: 0,
    plan: {
      dayKey: day,
      items: [
        {
          concept: "rolled r",
          expectedAnswer: "a freshly generated phrase",
          originalAnswer: "perro",
          sourceContext: {
            card: {
              id: "r",
              letter: "rr",
              phoneme: "r",
              practiceWord: "perro",
            },
          },
        },
      ],
    },
  };
}
test("authored phonics retains the captured word without a model, with account isolation", async () => {
  remote.clear();
  cache.clear();
  modelCalls = 0;
  generated = new Error("offline model");
  const a = await decks.getFocusedPhonicsDeck(repair());
  assert.equal(a.cards.length, 3);
  assert.equal(a.cards[0].practiceWord, "perro");
  assert.match(a.cards[0].letter, /rr/);
  assert.equal(a.cards[0].cefrLevel, "A1");
  assert.equal(a.cards[0].authored, true);
  assert.equal(a.cards[0].isRepair, true);
  assert.equal(a.cards[0].isGoal, false);
  await decks.getFocusedPhonicsDeck(repair("b"));
  assert.equal(modelCalls, 0);
  assert.equal(remote.size, 2);
});
test("a focused mini-deck persists item and transfer outcomes across device/cache loss", async () => {
  remote.clear();
  cache.clear();
  modelCalls = 0;
  generated = JSON.stringify([
    { word: "perro", grapheme: "rr", role: "original" },
    { word: "pero", grapheme: "r", role: "contrast" },
    { word: "rojo", grapheme: "r", role: "transfer" },
  ]);
  const focus = repair();
  const first = await decks.getFocusedPhonicsDeck(focus);
  assert.equal(first.cards.length, 3);
  assert.equal(first.cards[2].practiceRole, "transfer");
  assert.equal(
    await decks.savePracticeOutcome(
      focus,
      "phonics",
      { id: "unrelated" },
      true,
    ),
    null,
  );
  await decks.savePracticeOutcome(
    focus,
    "phonics",
    first.cards[0],
    true,
    "modeled",
  );
  const result = await decks.savePracticeOutcome(
    focus,
    "phonics",
    first.cards[2],
    false,
    "modeled",
  );
  assert.equal(result.outcomes[first.cards[0].id].success, true);
  assert.equal(result.outcomes[first.cards[2].id].success, false);
  assert.equal(result.outcomes[first.cards[2].id].transfer, true);
  cache.clear();
  const restored = await decks.getFocusedPhonicsDeck(focus);
  assert.deepEqual(restored, result);
  assert.equal(modelCalls, 0);
});
test("goal recall fallback preserves exact goal chunks and uses separate artifacts", async () => {
  remote.clear();
  cache.clear();
  generated = "bad response";
  const focus = {
    npub: "a",
    targetLang: "ja",
    supportLang: "en",
    blueprint: {
      goalId: "family",
      dayKey: day,
      cefrLevel: "Pre-A1",
      objective: "Ask about childhood",
      targetLanguage: ["子供の頃はどこに住んでいましたか？"],
    },
  };
  const first = await decks.getGoalFlashcards(focus);
  assert.equal(first.cards[0].concept.ja, focus.blueprint.targetLanguage[0]);
  assert.equal(first.cards[0].isGoal, true);
  assert.equal(first.cards[0].isRepair, undefined);
  const replacement = {
    ...focus,
    blueprint: {
      ...focus.blueprint,
      goalId: "work",
      targetLanguage: ["質問があります。"],
    },
  };
  const second = await decks.getGoalFlashcards(replacement);
  assert.notEqual(first.ownerKey, second.ownerKey);
  assert.equal(second.cards[0].concept.ja, "質問があります。");
  // Only one bounded goal flashcard field per language/day, even after replacement.
  assert.equal(Object.keys([...remote.values()][0]).length, 1);
});

test("Grammar repairs rotate three authored sentences and goals cannot invent cards", async () => {
  const { loadGrammarLevel } = await import("../data/grammar/loader.js");
  const catalog = await loadGrammarLevel("es", "Pre-A1");
  const focus = repair("grammar");
  const siblings = catalog.filter(c => c.patternId === catalog[0].patternId);
  const latest = siblings.at(-1);
  const pattern = { sentences: siblings.map(c => c.sentence) };
  const item = { sourceContext: latest.id, expectedAnswer: siblings[0].sentence.answer };
  focus.plan.grammarCardId = grammarExerciseForMemory(pattern, item).id;
  const calls = modelCalls;
  const { entries } = await decks.getFocusedGrammarDeck(focus, catalog);
  assert.equal(modelCalls, calls);
  assert.equal(entries[0].id, latest.id);
  assert.equal(new Set(entries.map(e => e.id)).size, 3);
  assert.ok(entries.every(e => e.card.patternId === catalog[0].patternId && e.card.sentence === e.sentence));
  await decks.savePracticeOutcome(focus, "grammar", entries[0], true);
  const restored = await decks.getFocusedGrammarDeck(focus, catalog);
  assert.equal(restored.outcomes[entries[0].id].success, true);

  const goal = { ...focus, blueprint: { dayKey: day, goalId: "grammar", objective: "Introduce myself" } };
  generated = JSON.stringify([catalog[0].patternId, catalog[4].patternId]);
  const selected = await decks.getFocusedGrammarDeck(goal, catalog);
  assert.deepEqual(selected.entries.map(e => e.card), [catalog[0], catalog[4]]);
  assert.deepEqual(selected.outcomes, {});
});

test("a Grammar goal always gets two cards from the learner's own level", async () => {
  const { loadGrammarCatalog, loadGrammarLevel } = await import("../data/grammar/loader.js");
  const { GRAMMAR_COUNTS } = await import("../data/grammar/constants.js");
  const catalog = await loadGrammarCatalog("es", "A2");
  let goals = 0;
  const pick = async (reply, cards = catalog, blueprint = {}) => {
    generated = reply;
    const goal = { npub: "backup", targetLang: "es", supportLang: "en",
      blueprint: { dayKey: day, goalId: `backup-${goals++}`, objective: "Order food", ...blueprint } };
    return { goal, ...(await decks.getFocusedGrammarDeck(goal, cards)) };
  };
  const patterns = [...new Set(catalog.map(c => c.patternId))];
  const ids = ({ entries }) => entries.map(e => e.card.patternId);

  for (const reply of [new Error("offline"), "", "Sorry, I can't.", JSON.stringify(["grammar:es:invented"])]) {
    const picked = await pick(reply);
    assert.equal(new Set(ids(picked)).size, 2, String(reply));
    assert.ok(picked.entries.every(e => e.card.level === "A2"), String(reply));
  }
  // Good picks are kept, including one from an easier level.
  const one = await pick(JSON.stringify([patterns[0], "grammar:es:invented"]));
  assert.equal(ids(one)[0], patterns[0]);
  assert.notEqual(ids(one)[1], patterns[0]);
  assert.equal(one.entries[1].card.level, "A2");
  assert.deepEqual(ids(await pick(JSON.stringify(patterns.slice(3, 8)))), patterns.slice(3, 5));

  // The backup is saved with the goal, so reopening it shows the same cards.
  const saved = await pick("");
  generated = JSON.stringify(patterns.slice(0, 2));
  assert.deepEqual(ids(await decks.getFocusedGrammarDeck(saved.goal, catalog)), ids(saved));
  // A failing service must not show the same two cards every day.
  const days = [];
  for (const dayKey of ["2026-09-10", "2026-09-11", "2026-09-12"]) days.push(ids(await pick("", catalog, { goalId: "daily", dayKey })).join());
  assert.equal(new Set(days).size, 3);

  await Promise.all(Object.entries(GRAMMAR_COUNTS).flatMap(([language, levels]) => Object.keys(levels).map(async level => {
    const own = new Set((await loadGrammarLevel(language, level)).map(c => c.patternId));
    assert.ok(own.size >= 3, `${language} ${level} has enough cards for a backup`);
  })));
});
