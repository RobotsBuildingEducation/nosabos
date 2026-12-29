import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import fs from "node:fs";
import test from "node:test";
import { build } from "esbuild";
import { SUPPORT_LANGUAGE_CODES } from "../constants/supportLanguages.js";
import { isWrongLanguage } from "./RPGGame/episodes/languageCheck.js";

// The app's files import each other without their endings, which only a bundler
// understands, so what is tested here is put together first.
const { outputFiles } = await build({
  stdin: {
    contents: `
      export { buildLegacyEpisodeScenario } from "./RPGGame/episodes/legacyScenario";
      export { EPISODE_MANIFESTS } from "./RPGGame/episodes/manifests";
      export { ITEM_IDS, getAskedItemName, getItemName } from "./RPGGame/episodes/itemArt";
      export { THINGS, thingLabel } from "./RPGGame/paper/things";
      export { getPracticeLanguageOptions } from "../constants/languages";`,
    resolveDir: import.meta.dirname,
  },
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "error",
  jsx: "automatic",
});
const { buildLegacyEpisodeScenario, EPISODE_MANIFESTS, ITEM_IDS, getAskedItemName, getItemName, THINGS, thingLabel, getPracticeLanguageOptions } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);

// Every language somebody can pick to learn. A new one fails here until the
// game has its words.
const LEARNED = getPracticeLanguageOptions().map(({ value }) => value);
const EPISODES = Object.keys(EPISODE_MANIFESTS);
const gameIn = (targetLang, supportLang, forcedEpisodeId, seed = 5) =>
  buildLegacyEpisodeScenario({ lesson: { id: "test" }, targetLang, supportLang, forcedEpisodeId, seed });
const nodesOf = (game) => game.quest.steps.flatMap(({ nodes }) => nodes);

test("Russian, Dutch, Polish, Greek and Irish can be learned here", () => {
  for (const lang of ["ru", "nl", "pl", "el", "ga", "it", "ja"]) assert.ok(LEARNED.includes(lang), lang);
});

test("everything in the game has a name in every language", () => {
  const types = new Set(Object.values(THINGS).flatMap((place) => Object.values(place)));
  for (const lang of new Set([...LEARNED, ...SUPPORT_LANGUAGE_CODES])) {
    if (lang === "en") continue;
    const same = ITEM_IDS.filter((id) => getItemName(id, lang) === getItemName(id, "en"));
    assert.deepEqual(same, [], lang);
    for (const type of types) assert.ok(thingLabel(type, lang), `${type} in ${lang}`);
  }
});

test("the built-in story is all in the language being learned", () => {
  for (const lang of LEARNED) {
    const support = lang === "it" ? "es" : "it";
    for (const episode of EPISODES) {
      for (const seed of [1, 2, 3]) {
        const nodes = nodesOf(gameIn(lang, support, episode, seed));
        const english = lang === "en" ? null : nodesOf(gameIn("en", support, episode, seed));
        assert.equal(nodes.length, 7, `${lang} ${episode}`);
        nodes.forEach((node, index) => {
          // A question names the word it asks for in the learner's own language
          const line = node.npcLine.replace(/["“”„«»「」].*["“”„«»「」]/u, "");
          assert.ok(!isWrongLanguage(line, lang, support), `${lang}: ${node.npcLine}`);
          assert.notEqual(node.npcLine, english?.[index].npcLine, lang);
          if (node.gatherItem) {
            assert.notEqual(node.gatherItem.name, english?.[index].gatherItem?.name, lang);
            assert.ok(!isWrongLanguage(node.gatherWrongItemTemplate, lang, support), node.gatherWrongItemTemplate);
          }
        });
      }
    }
  }
});

test("Italian and Russian: the errand asks in Russian and helps in Italian", () => {
  const errands = EPISODES.flatMap((episode) => nodesOf(gameIn("ru", "it", episode))).filter((node) => node.gatherItem);
  assert.ok(errands.length > 5);
  for (const { npcLine, supportLine, gatherItem } of errands) {
    assert.match(npcLine, /^Принеси мне, пожалуйста, [а-яё]+\.$/u);
    assert.match(supportLine, /^Mi porti .+, per favore\?$/);
    assert.equal(gatherItem.supportName, getItemName(gatherItem.episodeItemId, "it"));
  }
});

test("a thing is asked for in the form its language wants", () => {
  assert.equal(getAskedItemName("lamp", "ru"), "лампу");
  assert.equal(getAskedItemName("coffee", "pl"), "kawę");
  assert.equal(getAskedItemName("map", "el"), "τον χάρτη");
  assert.equal(getAskedItemName("bread", "ru"), "хлеб");
  const german = EPISODES.flatMap((episode) => nodesOf(gameIn("de", "en", episode))).filter((node) => node.gatherItem);
  assert.ok(german.some(({ npcLine }) => npcLine.includes(" den ")));
  for (const { npcLine } of german) assert.doesNotMatch(npcLine, /bitte der /);
});

test("English that slips in between two other languages is noticed", () => {
  assert.equal(isWrongLanguage("Nilo saluda al llegar. You are holding a red cup.", "es", "fr"), true);
  assert.equal(isWrongLanguage("Otta indica una sedia. The chair is red.", "it", "el"), true);
  assert.equal(isWrongLanguage("Otta indica una sedia. La sedia è rossa.", "it", "el"), false);
  assert.equal(isWrongLanguage("Could you bring me the cake, please?", "ru", "it"), true);
  assert.equal(isWrongLanguage("Привет, Yachiru!", "ru", "it"), false);
  assert.equal(isWrongLanguage("欢迎来到前台，请帮助客人。", "ja", "zh"), true);
  assert.equal(isWrongLanguage("Pia说「母」はどこ。", "zh", "ja"), true);
  // Nothing is known about Nahuatl, so nothing is held against it
  assert.equal(isWrongLanguage("In calli no nochan.", "nah", "en"), false);
  for (const [lang, line] of [
    ["nl", "Is dat jouw opa?"],
    ["nl", "Wie is jouw moeder?"],
    ["pl", "To nie tak, zobacz dobrze."],
    ["pl", "Nie, to za późno!"],
    ["ga", "Tá sé a haon a chlog."],
    ["ga", "Féach ar an chlog arís!"],
  ]) assert.equal(isWrongLanguage(line, lang, "en"), false, line);
});

test("a story's stand-in names become the real characters, also where words have no spaces", () => {
  // The game component can't be loaded here, so the function is lifted out of it
  const source = fs.readFileSync(new URL("./RPGGame/index.jsx", import.meta.url), "utf8");
  const code = (name) => {
    const start = source.indexOf(`function ${name}(`);
    return source.slice(start, source.indexOf("\n}\n", start) + 2);
  };
  const swap = new Function(`${code("escapeRegExp")}${code("replaceWholeName")} return replaceWholeName;`)();
  assert.equal(swap("Piaは台所にいます。", "Pia", "Yachiru"), "Yachiruは台所にいます。");
  assert.equal(swap("你好，Pia走到前台。", "Pia", "Yachiru"), "你好，Yachiru走到前台。");
  assert.equal(swap("Это Pia!", "Pia", "Yachiru"), "Это Yachiru!");
  assert.equal(swap("La Piaggio di Pia.", "Pia", "Yachiru"), "La Piaggio di Yachiru.");
});
