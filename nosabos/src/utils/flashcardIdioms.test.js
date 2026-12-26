import assert from "node:assert/strict";
import test from "node:test";

import {
  authoredSaying,
  buildFlashcardAnswerPrompt,
  sayingExplanationRule,
  sayingGradingRules,
} from "./flashcardIdioms.js";

const idiom = {
  category: "idiom",
  concept: { en: "Piece of cake", es: "Pan comido", ja: "朝飯前" },
};
const word = { category: "food", concept: { en: "Bread", es: "Pan" } };

test("a saying's answer is the deck's own when it has one", () => {
  assert.equal(authoredSaying(idiom, "ja"), "朝飯前");
  assert.equal(authoredSaying(idiom, "pl"), "");
  assert.equal(authoredSaying(word, "es"), "");
});

test("only sayings ask the model for an equivalent", () => {
  const saying = buildFlashcardAnswerPrompt({
    card: idiom,
    concept: "Pan comido",
    targetName: "Polish",
  });
  assert.match(saying, /in English: "Piece of cake"/);
  assert.match(saying, /Never translate it word for word/);
  const plain = buildFlashcardAnswerPrompt({
    card: word,
    concept: "Pan",
    targetName: "Polish",
  });
  assert.match(plain, /^Translate "Pan" to Polish\./);
});

test("grading and explaining know the good answer for a saying", () => {
  const args = { card: idiom, targetLang: "ja", targetName: "Japanese" };
  assert.match(sayingGradingRules(args), /"朝飯前"/);
  assert.match(sayingGradingRules(args), /Say NO to a word-for-word copy/);
  assert.match(sayingExplanationRule(args), /Use "朝飯前"/);
  assert.doesNotMatch(
    sayingGradingRules({ ...args, targetLang: "pl", targetName: "Polish" }),
    /known good answer/,
  );
  assert.equal(sayingGradingRules({ ...args, card: word }), "");
  assert.equal(sayingExplanationRule({ ...args, card: word }), "");
});
