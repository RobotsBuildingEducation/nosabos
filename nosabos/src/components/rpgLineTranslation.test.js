import assert from "node:assert/strict";
import test from "node:test";
import {
  readTranslatedLine,
  splitIntoSentences,
  translationPrompt,
} from "./RPGGame/lineTranslation.js";

const CAST = ["Yoruichi", "Neko", "Jiraiya"];

test("a line that names nobody is translated without hearing about the cast", () => {
  const prompt = translationPrompt(["Excelente.", "Qué gusto verte."], CAST, "English");
  for (const name of CAST) assert.ok(!prompt.includes(name), name);
  assert.match(prompt, /Return exactly 2 lines/);
  assert.match(prompt, /Entries:\n1\. Excelente\.\n2\. Qué gusto verte\.$/);
});

test("a name that is said is kept, and only that one", () => {
  const prompt = translationPrompt(["Neko tiene mi llave."], CAST, "English");
  assert.match(prompt, /Keep these names exactly as they are: Neko\./);
  assert.doesNotMatch(prompt, /Yoruichi|Jiraiya/);
});

test("each translation lands on its own entry, even if one is left out", () => {
  assert.deepEqual(readTranslatedLine("2. Good to see you.", 0, 3), { index: 1, text: "Good to see you." });
  assert.deepEqual(readTranslatedLine("Good to see you.", 1, 3), { index: 1, text: "Good to see you." });
  assert.deepEqual(readTranslatedLine("10:30 is fine.", 0, 3), { index: 0, text: "10:30 is fine." });
  assert.deepEqual(readTranslatedLine("7. Extra", 3, 3), { index: 3, text: "7. Extra" });
  assert.deepEqual(readTranslatedLine("  ", 0, 3), { index: 0, text: "" });
});

test("a line is cut into sentences without losing or repeating anything", () => {
  const cuts = [
    ["¡Mucho gusto, Juan!", "¿Qué tal?"],
    ["¡Perfecto!", "Necesito pan rápido."],
    ["Excelente.", "Qué gusto verte."],
    ["Cuesta 3.50 euros.", "¿Pagas tú?"],
    ["Hola"],
    ["¿¡Qué!?", "No sé...", "Dijo «ven.»", "Vale"],
    ["Bonjour !", "Tu as faim ?"],
    ["مرحبا!", "كيف حالك؟", "أنا بخير."],
    ["नमस्ते।", "आप कैसे हैं?"],
  ];
  for (const sentences of cuts) assert.deepEqual(splitIntoSentences(sentences.join(" ")), sentences);
  assert.deepEqual(splitIntoSentences("こんにちは。元気ですか？「はい。」"), ["こんにちは。", "元気ですか？", "「はい。」"]);
  assert.deepEqual(splitIntoSentences(""), []);
  assert.deepEqual(splitIntoSentences(null), []);
});
