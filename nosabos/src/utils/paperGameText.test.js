import assert from "node:assert/strict";
import test from "node:test";
import { fillIn, PAPER_GAME_TEXT } from "./paperGameText.js";

const LANGUAGES = ["en", "es", "pt", "it", "fr", "de", "ja", "hi", "ar", "zh"];
const blanks = (text) => [...text.matchAll(/\{\w+\}/g)].map(([b]) => b).sort();

test("the paper game has every label in all ten app languages, with the same blanks", () => {
  assert.deepEqual(Object.keys(PAPER_GAME_TEXT).sort(), [...LANGUAGES].sort());
  for (const lang of LANGUAGES) {
    assert.deepEqual(Object.keys(PAPER_GAME_TEXT[lang]), Object.keys(PAPER_GAME_TEXT.en), lang);
    for (const [key, text] of Object.entries(PAPER_GAME_TEXT[lang])) {
      assert.ok(text.trim(), `${lang}.${key} is empty`);
      assert.deepEqual(blanks(text), blanks(PAPER_GAME_TEXT.en[key]), `${lang}.${key}`);
    }
  }
});
test("no label was left in English", () => {
  const same = new Set(["menu", "xp"]);
  for (const lang of LANGUAGES.slice(1)) for (const [key, text] of Object.entries(PAPER_GAME_TEXT[lang])) if (!same.has(key)) assert.notEqual(text, PAPER_GAME_TEXT.en[key], `${lang}.${key}`);
});
test("blanks are filled in", () => {
  assert.equal(fillIn("{done} of {total}", { done: 0, total: 4 }), "0 of 4");
});
