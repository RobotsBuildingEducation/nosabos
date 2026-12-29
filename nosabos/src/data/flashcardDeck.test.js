import assert from "node:assert/strict";
import test from "node:test";

import { SUPPORT_LANGUAGE_CODES } from "../constants/supportLanguages.js";
import { transliterateLatinToHindi } from "../utils/hindiTransliteration.js";
import { FLASHCARD_DATA } from "./flashcardData.js";
import { getConceptText } from "./flashcards/common.js";
import { CEFR_LEVEL_COUNTS } from "./flashcards/constants.js";
import { loadAllFlashcards } from "./flashcards/index.js";

const cards = await loadAllFlashcards();
const sayings = cards.filter((card) =>
  ["idiom", "proverb"].includes(card.category),
);

test("every level has its full set of cards, each with its own id", () => {
  assert.equal(new Set(cards.map((card) => card.id)).size, cards.length);
  for (const [level, count] of Object.entries(CEFR_LEVEL_COUNTS)) {
    assert.equal(
      cards.filter((card) => card.cefrLevel === level).length,
      count,
      level,
    );
  }
});

test("every card is written in every support language", () => {
  for (const card of cards) {
    assert.deepEqual(
      Object.keys(card.concept).sort(),
      [...SUPPORT_LANGUAGE_CODES].sort(),
      card.id,
    );
    for (const lang of SUPPORT_LANGUAGE_CODES) {
      assert.ok(card.concept[lang].trim(), `${card.id} ${lang}`);
      assert.equal(getConceptText(card, lang), card.concept[lang]);
    }
  }
});

test("each language uses its own script, not a stand-in", () => {
  const scripts = {
    zh: /\p{Script=Han}/u,
    ja: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u,
    hi: /\p{Script=Devanagari}/u,
    ar: /\p{Script=Arabic}/u,
  };
  // Real loanwords that Hindi spells just as they sound.
  const hindiLoanwords = new Set(["pen", "car", "coat"]);
  for (const card of cards) {
    const { en, ...concept } = card.concept;
    for (const [lang, script] of Object.entries(scripts)) {
      if (en === "Wi-Fi" && lang === "ja") continue;
      assert.match(concept[lang], script, `${card.id} ${lang}`);
    }
    assert.notEqual(concept.zh, "词汇练习", card.id);
    if (!hindiLoanwords.has(en.toLowerCase())) {
      assert.notEqual(concept.hi, transliterateLatinToHindi(en), card.id);
    }
  }
});

test("Portuguese is Portuguese and French keeps its accents", () => {
  for (const { id, concept } of cards) {
    assert.doesNotMatch(concept.pt, /[ñ¿¡]|\b(el|los|las|una|muy|pero|estoy)\b/iu, id);
    assert.doesNotMatch(
      concept.fr,
      /(?<!\p{L})(ca|frere|soeur|etre|meme|probleme|s'il (vous|te) plait)(?!\p{L})/iu,
      id,
    );
  }
});

test("sayings are matched to each language, never left in English or Spanish", () => {
  assert.equal(sayings.length, 45);
  for (const { id, concept } of sayings) {
    for (const lang of SUPPORT_LANGUAGE_CODES) {
      if (lang !== "en") assert.notEqual(concept[lang], concept.en, `${id} ${lang}`);
    }
    assert.notEqual(concept.pt, concept.es, id);
  }
});

test("the game uses the same cards as the flashcards", () => {
  assert.deepEqual(
    FLASHCARD_DATA,
    cards.filter((card) => card.cefrLevel !== "Pre-A1"),
  );
});
