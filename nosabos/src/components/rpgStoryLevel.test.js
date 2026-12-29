import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { parse } from "@babel/parser";
import {
  CEFR_LEVEL_ORDER,
  getCefrProfile,
  isTooLongForLevel,
  spokenLevelRule,
} from "./RPGGame/episodes/profile.js";

// legacyScenario.js can't be imported by plain node (extensionless imports),
// so the functions under test are lifted out of it.
const source = fs.readFileSync(
  new URL("./RPGGame/episodes/legacyScenario.js", import.meta.url),
  "utf8",
);
const ast = parse(source, { sourceType: "module" });
const code = (name) => {
  const node = ast.program.body
    .map((item) => item.declaration || item)
    .find((item) => item.id?.name === name);
  return source.slice(node.start, node.end);
};

test("every level tells the story writer its own word limit and tenses", () => {
  for (const level of CEFR_LEVEL_ORDER) {
    const rule = spokenLevelRule(level, "Spanish");
    const { maxUtteranceWords, tenses } = getCefrProfile(level);
    assert.ok(rule.includes(`CEFR ${level}.`));
    assert.ok(rule.includes(`at most ${maxUtteranceWords} words`));
    assert.ok(rule.includes(tenses));
  }
});

test("a line is measured by its longest sentence", () => {
  assert.equal(isTooLongForLevel("¿Qué día es hoy?", "Pre-A1"), false);
  assert.equal(isTooLongForLevel("Hola. Hoy es lunes. ¿Y tú? Yo soy Luca.", "Pre-A1"), false);
  const long = "Necesito saber cuándo dejé mi bolso azul en la sala de espera.";
  assert.equal(isTooLongForLevel(long, "A1"), true);
  assert.equal(isTooLongForLevel(long, "B1"), false);
  assert.equal(isTooLongForLevel("今日は何曜日ですか。", "A1", "ja"), false);
  assert.equal(isTooLongForLevel("", "A1"), false);
});

test("a caption names whoever speaks the step", () => {
  const captionAbout = new Function(`${code("captionAbout")}; return captionAbout;`)();
  const npcs = [{ name: "Dana" }, { name: "Iris" }];
  assert.equal(captionAbout("Dana offers a gift.", "Iris", npcs), "Iris offers a gift.");
  assert.equal(captionAbout("Dana hands Iris the keys.", "Iris", npcs), "Dana hands Iris the keys.");
  assert.equal(captionAbout("Night falls.", "Iris", npcs), "Night falls.");
  assert.equal(captionAbout("", "Iris", npcs), "");
});

// The real function with stand-ins for the writer and the phone's storage.
function library(writes) {
  const kept = new Map();
  const asked = [];
  const scenario = {
    authoredEpisode: { level: "A1", id: "x" },
    quest: { steps: [], title: "T", intro: "I" },
    npcs: [],
  };
  const stand = {
    buildLegacyEpisodeScenario: () => scenario,
    resolveRuntimeLang: (value) => value,
    storyKeyFor: () => "k",
    planSteps: (_scenario, seed) => seed,
    hashSeed: (text) => text,
    readStoredStory: (key) => (kept.has(key) ? JSON.parse(kept.get(key)) : null),
    storeStory: (key, story) => kept.set(key, JSON.stringify(story)),
    cleanStory: (story) => (story === "stale" ? null : story),
    storyMatchesLanguages: () => true,
    getLanguagePromptName: (lang) => lang,
    writeStory: async (request) => {
      asked.push(request);
      const next = writes[asked.length - 1];
      if (next instanceof Error) throw next;
      return next ?? null;
    },
    applyPreparedBeats: (_scenario, story, key) => `${story} (${key})`,
    storiesInProgress: new Map(),
  };
  const run = new Function(
    ...Object.keys(stand),
    `return ${code("prepareLegacyEpisodeScenario").replace(/await import\("[^"]*askGemini"\)/, "{}")}`,
  )(...Object.values(stand));
  const prepare = async () => {
    const story = await run({ lesson: {}, targetLang: "es", supportLang: "en" });
    return story === scenario ? "built-in" : story;
  };
  const play = () => kept.set("k", JSON.stringify({ ...JSON.parse(kept.get("k")), played: true }));
  return { prepare, play, asked, kept };
}

test("a story written ahead is kept until it is played, then replaced", async () => {
  const { prepare, play, asked } = library(["first", "second"]);
  assert.equal(await prepare(), "first (k)");
  assert.equal(await prepare(), "first (k)");
  assert.equal(asked.length, 1);
  assert.equal(asked[0].played, null);
  play();
  assert.equal(await prepare(), "second (k)");
  assert.equal(asked[1].played, "first");
  // Another number, so the spoken steps can fall elsewhere
  assert.deepEqual(asked.map(({ plan }) => plan), ["k:0", "k:1"]);
});

test("without a new story the last one is played again, or the built-in run", async () => {
  const again = library(["first", new Error("offline"), null, "second"]);
  await again.prepare();
  again.play();
  assert.equal(await again.prepare(), "first (k)");
  assert.equal(await again.prepare(), "first (k)");
  assert.equal(await again.prepare(), "second (k)");
  const none = library([new Error("offline"), null, "late"]);
  assert.equal(await none.prepare(), "built-in");
  assert.equal(await none.prepare(), "built-in");
  assert.equal(await none.prepare(), "late (k)");
  const stale = library(["fresh"]);
  stale.kept.set("k", JSON.stringify({ number: 3, played: false, story: "stale" }));
  assert.equal(await stale.prepare(), "fresh (k)");
});

test("a game started while its story is being written waits for that one", async () => {
  const { prepare, asked } = library(["first"]);
  assert.deepEqual(await Promise.all([prepare(), prepare()]), ["first (k)", "first (k)"]);
  assert.equal(asked.length, 1);
});
