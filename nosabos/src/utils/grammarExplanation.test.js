import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readExplanation } from "./grammarGrading.js";
import { loadGrammarLevel } from "../data/grammar/loader.js";
import { GRAMMAR_COUNTS } from "../data/grammar/constants.js";

const SENTENCES = "Your answer is grammatically correct. However, you should capitalize the proper noun 'Anna'.";

test("an explanation shows its sentences, however the reply is wrapped", () => {
  for (const reply of [
    SENTENCES,
    JSON.stringify({ feedback: SENTENCES }),
    JSON.stringify({ explanation: SENTENCES }, null, 2),
    "```json\n" + JSON.stringify({ feedback: SENTENCES }) + "\n```",
    "Here is the feedback: " + JSON.stringify({ feedback: SENTENCES }),
    JSON.stringify([{ feedback: SENTENCES }]),
    JSON.stringify({ language: "en", result: { text: SENTENCES } }),
    JSON.stringify({ feedback: SENTENCES, exampleAnswer: "Anna arrived and the phone rang." }),
    "**" + SENTENCES + "**",
  ]) assert.equal(readExplanation(reply), SENTENCES, reply);
  assert.equal(
    readExplanation('{"rule":"Use \\"and\\" to join.","fix":"Add a comma."}'),
    'Use "and" to join. Add a comma.',
  );
  assert.equal(readExplanation('{"feedback":"「から」は理由を表します。"}'), "「から」は理由を表します。");
});

test("a sentence that only looks a little like data is left alone", () => {
  for (const text of ['"Anna" is a name, so it takes a capital.', "Use a (or an) before a noun [singular].", "{to be} changes with the person."]) {
    assert.equal(readExplanation(text), text);
  }
});

test("a reply that can't be read is empty, so the card offers another try", () => {
  for (const reply of ["", null, undefined, '{"feedback":"Your answer is', '{"ok":true}', "{}"]) {
    assert.doesNotMatch(readExplanation(reply), /["]|feedback|ok/, String(reply));
  }
});

test("every written rule on the cards still reads the same", async () => {
  for (const lang of Object.keys(GRAMMAR_COUNTS)) {
    for (const level of ["Pre-A1", "B1", "C2"]) {
      for (const { why } of await loadGrammarLevel(lang, level, "en")) {
        if (why) assert.equal(readExplanation(why), why.replace(/[*_`]/g, "").replace(/\s+/g, " ").trim(), lang);
      }
    }
  }
});

test("the card asks for plain sentences and reads the reply through this", () => {
  const card = readFileSync(new URL("../components/GrammarPractice.jsx", import.meta.url), "utf8");
  assert.match(card, /No JSON, field names/);
  assert.match(card, /readExplanation\(await ask\(explainPrompt\(/);
});
