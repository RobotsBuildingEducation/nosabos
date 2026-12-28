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

// The real function with a stand-in for the AI.
async function prepare(replies, { hardLines = {} } = {}) {
  const calls = [];
  const saved = new Map();
  const scenario = { authoredEpisode: { level: "A1", episodeId: "x" }, quest: { steps: [] }, npcs: [] };
  const body = code("prepareLegacyEpisodeScenario");
  const from = body.indexOf("  let prepared = null;");
  const run = new Function(
    "scenario", "callResponses", "window", "validatePreparedStory", "parsePreparedJson",
    "preparedStoryMatchesLanguages", "linesAboveLevel", "applyPreparedBeats",
    `return (async () => { const prompt = "P", targetLang = "es", supportLang = "en", cacheKey = "k";
    ${body.slice(from, body.lastIndexOf("}")).replace('const { callResponses } = await import("../../../utils/llm");', "")} })();`,
  );
  const story = await run(
    scenario,
    async (request) => { calls.push(request); const reply = replies[calls.length - 1]; if (reply instanceof Error) throw reply; return reply; },
    { localStorage: { setItem: (key, value) => saved.set(key, JSON.parse(value)) } },
    (raw) => (raw === "bad" ? null : { id: raw }), (text) => text,
    ({ id }) => id !== "wrong-language", ({ id }) => hardLines[id] || [],
    (_scenario, prepared) => prepared.id,
  );
  return { story: story === scenario ? "built-in" : story, calls, saved: saved.get("k")?.id };
}

test("a story that can't be used is asked for once more", async () => {
  assert.deepEqual(pick(await prepare(["good"])), ["good", 1, "good"]);
  assert.deepEqual(pick(await prepare(["bad", "good"])), ["good", 2, "good"]);
  assert.deepEqual(pick(await prepare(["wrong-language", "good"])), ["good", 2, "good"]);
  assert.deepEqual(pick(await prepare(["bad", "bad"])), ["built-in", 2, undefined]);
  assert.deepEqual(pick(await prepare(["bad", new Error("offline")])), ["built-in", 2, undefined]);
  assert.deepEqual(pick(await prepare([new Error("offline")])), ["built-in", 1, undefined]);
});

test("a story that is too hard is rewritten, and the easier one is kept", async () => {
  const hardLines = { hard: ["a", "b"], harder: ["a", "b", "c"], easier: ["a"] };
  const rewritten = await prepare(["hard", "good"], { hardLines });
  assert.deepEqual(pick(rewritten), ["good", 2, "good"]);
  assert.match(rewritten.calls[1].input, /too hard for this learner.*\["a","b"\]/);
  assert.deepEqual(pick(await prepare(["hard", "easier"], { hardLines })), ["easier", 2, "easier"]);
  assert.deepEqual(pick(await prepare(["hard", "harder"], { hardLines })), ["hard", 2, "hard"]);
  assert.deepEqual(pick(await prepare(["hard", "bad"], { hardLines })), ["hard", 2, "hard"]);
});

function pick({ story, calls, saved }) {
  return [story, calls.length, saved];
}
