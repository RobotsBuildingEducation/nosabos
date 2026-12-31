import assert from "node:assert/strict";
import test from "node:test";
import { TEXT_FLOW_MS, nextWordCount, nextWordDelay, splitTextForFlow } from "./textFlow.js";

// One line as each model really sent it (measured 2026-12-29): [ms, words].
const GEMINI_4 = [
  [0, "¡Muy bien! "], [198, "\"Good morning\""], [797, " es para el día."], [1789, " Ahora, completa"],
  [2797, " esta frase"], [3799, " para la tarde:"], [4816, " \"Good\". Después"], [5801, " vamos"],
  [6803, " a practicar cómo despedirte"], [7879, " de un amigo."],
];
const GEMINI_3_1 = [
  [0, "¡Muy bien!"], [269, " \"Good"], [421, " morning\""], [516, " es"], [573, " para"], [682, " el día."],
  [824, " Ahora,"], [1083, " completa"], [1124, " esta"], [1223, " frase"], [1282, " para"], [1453, " la tarde:"],
  [1586, " \"Good\"."], [1901, " Después"], [2133, " vamos"], [2222, " a practicar"], [2370, " cómo"],
  [2472, " despedirte"], [2598, " de un"], [2781, " amigo."],
];

// Plays the blocks against a clock the way useFlowingText does.
function play(blocks, { lateBy = 0 } = {}) {
  const shownAt = [];
  let text = "", shown = 1, lastWordAt = 0, doneBy = 0, arrived = 0;
  for (let now = 0, due = 0; now <= blocks.at(-1)[0] + 5000; now += 1) {
    if (blocks[arrived]?.[0] === now) {
      const before = splitTextForFlow(text).length;
      text += blocks[arrived][1];
      arrived += 1;
      if (splitTextForFlow(text).length !== before) doneBy = now + TEXT_FLOW_MS;
      due = -1;
    }
    const words = splitTextForFlow(text);
    if (shown < words.length) {
      if (due < 0) due = now + lateBy + nextWordDelay({ waiting: words.length - shown, now, lastWordAt, doneBy });
      if (now >= due) {
        shown = nextWordCount({ shown, total: words.length, now, doneBy });
        lastWordAt = now;
        due = -1;
      }
    }
    if (shownAt.at(-1)?.shown !== Math.min(shown, words.length)) {
      shownAt.push({ now, shown: Math.min(shown, words.length), text: words.slice(0, shown).join("") });
    }
  }
  return { shownAt, text };
}

test("splitting never loses or changes a character", () => {
  for (const text of [
    "¡Muy bien! \"Good morning\" es para el día.", "今日は、いい天気ですね。 Say \"ohayō\" now.", "ラーメンを ください！",
    "صباح الخير، كيف حالك؟", "नमस्ते, आप कैसे हैं?", "Wie geht's dir – gut?", "Ça va\u00a0? Très bien !", "one",
  ]) assert.equal(splitTextForFlow(text).join(""), text);
  assert.deepEqual(splitTextForFlow(""), []);
  assert.deepEqual(splitTextForFlow(null), []);
  assert.deepEqual(splitTextForFlow("Ahora, di \"hola\"."), ["Ahora, ", "di ", "\"hola\"."]);
  assert.deepEqual(splitTextForFlow("今日は、いい"), ["今", "日", "は", "、", "い", "い"]);
});

for (const [name, blocks] of [["Gemini 4", GEMINI_4], ["Gemini 3.1", GEMINI_3_1]]) {
  test(`${name}: words come one at a time, in order, and all of them within a second`, () => {
    const { shownAt, text } = play(blocks);
    assert.equal(text, blocks.map(([, words]) => words).join(""));
    assert.equal(shownAt.at(-1).text, text);
    shownAt.forEach((step, index) => {
      assert.equal(step.shown, index + 1, "one word per step");
      assert.ok(text.startsWith(step.text.trimEnd()));
    });
    const lastBlockAt = blocks.at(-1)[0];
    assert.ok(shownAt.at(-1).now <= lastBlockAt + TEXT_FLOW_MS, "never more than a second behind");
  });
}

test("Gemini 4: no block lands as a block, and no word waits long for the next", () => {
  const { shownAt } = play(GEMINI_4);
  const gaps = shownAt.slice(1).map((step, index) => step.now - shownAt[index].now);
  assert.ok(Math.min(...gaps) >= 100, `closest words: ${Math.min(...gaps)} ms`);
  assert.ok(Math.max(...gaps) <= 1100, `longest wait: ${Math.max(...gaps)} ms`);
});

test("a busy phone or a hidden tab catches up instead of falling behind", () => {
  const { shownAt, text } = play(GEMINI_4, { lateBy: 1500 });
  assert.equal(shownAt.at(-1).text, text);
  assert.equal(nextWordCount({ shown: 3, total: 40, now: 5000, doneBy: 4000 }), 40);
});
