import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import test from "node:test";
import { build } from "esbuild";

// The app's files import each other without their endings, which only a bundler
// understands, so what is tested here is put together first.
const { outputFiles } = await build({
  stdin: {
    contents: `
      export { buildLegacyEpisodeScenario } from "./RPGGame/episodes/legacyScenario";
      export { EPISODE_MANIFESTS } from "./RPGGame/episodes/manifests";
      export { chapterItems } from "./RPGGame/content/slots";
      export { QUESTS } from "./RPGGame/paper/maps/quests";
      export { getLearningPath } from "../data/skillTreeData";
      export { buildGameReviewContext } from "../utils/gameReviewContext";
      export { getPracticeLanguageOptions } from "../constants/languages";`,
    resolveDir: import.meta.dirname,
  },
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "error",
  jsx: "automatic",
});
const { buildLegacyEpisodeScenario, EPISODE_MANIFESTS, chapterItems, QUESTS, getLearningPath, buildGameReviewContext, getPracticeLanguageOptions } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);

const LEVELS = ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"];
const nodesOf = (game) => game.quest.steps.map(({ nodes }) => nodes[0]);
const errandsOf = (game) => nodesOf(game).filter((node) => node.responseMode === "gather");
const chapter = (...words) => ({ id: "test", gameReviewContext: { cefrLevel: "A1", reviewTerms: words, agendaItems: [] } });
const play = (lesson, targetLang = "es", more = {}) => buildLegacyEpisodeScenario({ lesson, targetLang, supportLang: "en", seed: 5, ...more });

test("every story sends the player for one thing, and still has seven steps", () => {
  for (const forcedEpisodeId of Object.keys(EPISODE_MANIFESTS)) {
    for (const lesson of [chapter("zzz"), chapter("uno", "dos", "tres", "cuatro")]) {
      const game = play(lesson, "es", { forcedEpisodeId });
      assert.equal(game.quest.steps.length, 7, forcedEpisodeId);
      assert.equal(errandsOf(game).length, 1, forcedEpisodeId);
    }
  }
});

test("every place has room for the three things of an errand", () => {
  for (const place of Object.keys(EPISODE_MANIFESTS)) {
    assert.ok(Object.values(QUESTS[place].spots).filter((spot) => !spot.kept).length >= 3, place);
  }
});

test("every chapter review in the app, and the tutorial, has one errand, whatever is being learned", () => {
  for (const { value: targetLang } of getPracticeLanguageOptions()) {
    for (const level of LEVELS) {
      for (const unit of getLearningPath(targetLang, level) || []) {
        for (const lesson of unit.lessons || []) {
          if (!lesson.isGame && !(lesson.isTutorial && lesson.content?.game)) continue;
          const gameReviewContext = buildGameReviewContext({ lesson, unit, fallbackLevel: level, targetLang });
          const game = play({ ...lesson, gameReviewContext }, targetLang);
          assert.equal(game.quest.steps.length, 7, `${targetLang} ${lesson.id}`);
          assert.equal(errandsOf(game).length, 1, `${targetLang} ${lesson.id}`);
        }
      }
    }
  }
});

test("things from the chapter are asked for first", () => {
  assert.deepEqual(chapterItems(["la manzana, el pan", "¿dónde está...?"], "es"), ["apple", "bread"]);
  assert.deepEqual(chapterItems(["книга, тетрадь, ручка"], "ru"), ["notebook"]);
  assert.deepEqual(chapterItems(["uno", "dos", "el panadero"], "es"), []);
  const food = play(chapter("la manzana", "el pan", "el queso", "la leche"), "es", { forcedEpisodeId: "marketRush" });
  for (const { gatherItem } of errandsOf(food)) assert.match(gatherItem.name, /manzana|pan|queso|leche/);
});

test("a chapter without things to fetch keeps its other questions", () => {
  const numbers = play(chapter("uno", "dos", "tres", "cuatro", "cinco", "seis"), "es", { forcedEpisodeId: "marketRush" });
  assert.equal(errandsOf(numbers).length, 1);
});
