import test from "node:test";
import assert from "node:assert/strict";
import {
  getAuthoredPhonicsDeck,
  loadPhonicsLanguage,
  PHONICS_LEVELS,
  PHONICS_TARGETS,
} from "../data/phonics/loader.js";
import { SPANISH_ALPHABET } from "../data/spanishAlphabet.js";
import { RUSSIAN_ALPHABET } from "../data/russianAlphabet.js";
import { POLISH_ALPHABET } from "../data/polishAlphabet.js";
import { PHONICS_CARD_TYPES, PHONICS_TYPE_COLORS, phonicsCardType } from "./phonicsCardTypes.js";

const typeOf = (targetLang, letter, practiceWord = "~", cefrLevel = "Pre-A1") =>
  phonicsCardType({ type: "sound", targetLang, letter, practiceWord, cefrLevel });

test("letters are vowels or consonants, as in the hand-labelled alphabets", () => {
  for (const [lang, alphabet] of Object.entries({ es: SPANISH_ALPHABET, ru: RUSSIAN_ALPHABET, pl: POLISH_ALPHABET })) {
    for (const { letter, type } of alphabet) assert.equal(typeOf(lang, letter), type, `${lang} ${letter}`);
  }
});

test("how a letter sounds or is used decides the hard ones", () => {
  const cases = [
    ["es", "Y y", "consonant"], ["fr", "Y y", "vowel"], ["en", "y /j/", "consonant"],
    ["en", "ar /ɑɹ/", "sound"], ["en", "oy /ɔɪ/", "vowel"], ["en", "x /ks/", "consonant"],
    ["es", "C c /s/ o /θ/", "consonant"], ["fr", "an", "vowel"], ["fr", "oi /wa/", "vowel"],
    ["de", "Ü /ʏ/", "vowel"], ["nl", "IJ ij", "vowel"], ["el", "αυ /av/", "sound"],
    ["ja", "あ", "vowel"], ["ja", "か", "sound"], ["ja", "は /wa/", "sound"],
    ["hi", "आ", "vowel"], ["hi", "क्ष", "consonant"], ["hi", "्", "sign"],
    ["ar", "ب", "consonant"], ["ar", "أ", "consonant"], ["ar", "بَ", "sound"], ["ar", "و /uː/", "vowel"],
    ["zh", "b · bā", "consonant"], ["zh", "ai · ài", "vowel"], ["zh", "mā", "sound"],
  ];
  for (const [lang, letter, type] of cases) assert.equal(typeOf(lang, letter), type, `${lang} ${letter}`);
});

test("after the letters come words and phrases", () => {
  const cases = [
    ["es", "término", "término", "word"], ["es", "un amigo", "un amigo", "phrase"],
    ["ru", "молоко́", "молоко", "word"], ["nah", "tetl, metl", "tetl, metl", "word"],
    ["fr", "Bonjour, madame.", "Bonjour, madame.", "phrase"], ["zh", "māma", "妈妈", "word"],
    ["ja", "本当にそう思いますか。", "本当にそう思いますか。", "phrase"], ["de", "d · /t/", "Rad", "consonant"],
  ];
  for (const [lang, letter, word, type] of cases) assert.equal(typeOf(lang, letter, word, "B1"), type, letter);
  assert.equal(phonicsCardType({ type: "phrase", letter: "hola", practiceWord: "hola" }), "phrase");
});

test("every card in every deck has a type with its own color", async () => {
  await Promise.all(PHONICS_TARGETS.map(loadPhonicsLanguage));
  for (const target of PHONICS_TARGETS) for (const level of PHONICS_LEVELS) {
    for (const card of getAuthoredPhonicsDeck(target, "en", level)) {
      const type = phonicsCardType(card);
      assert.ok(PHONICS_CARD_TYPES.includes(type) && PHONICS_TYPE_COLORS[type], card.id);
    }
  }
});
