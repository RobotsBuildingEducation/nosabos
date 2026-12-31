// What a phonics card practices. The decks call every card a "sound", so it is read
// from what the card shows: a letter, a word of its own or a whole phrase. Anything
// that is not plainly one of the others (syllables, endings, tones) stays a sound.

const SPOKEN = /\/([^/]+)\//g;
const IPA_VOWEL = /[aeiouyæøœɐɑɒʌəɚɜɝɛɪɨɔʊʉɯɤɵʏɶɘɞ]/;
const IPA_GLIDE = /[jwɥ]/;
const IPA_CONSONANT = /[^aeiouyæøœɐɑɒʌəɚɜɝɛɪɨɔʊʉɯɤɵʏɶɘɞjwɥ\s]/;

const VOWELS = new Set("aeiouæøœı" + "аеиоуыэюя" + "αεηιουω" + "あいうえおアイウエオ" + "اويى");
// These write y for a consonant; the other languages for a vowel.
const Y_IS_CONSONANT = new Set(["en", "es", "nah", "yua", "zh"]);
// Spellings that don't sound the way their letters look.
const SPELLINGS = {
  el: [/^[αε]υ$/, "sound"],
  fr: [/^[aeiouy]+[nm]$/, "vowel"],
  nl: [/^(ij)+$/, "vowel"],
};
const RUSSIAN_SIGN = /[ьъ]/g;
const INDIC_VOWEL = /[\u0904-\u0914\u0960\u0961]/;
const INDIC_VOWEL_MARK = /[\u093e-\u094c\u0962\u0963]/;
const KANA = /[\u3040-\u30ff]/;
// Letters of their own, though they can be split into another one and an accent.
const UNDIVIDED = /[й\u0620-\u064a\u3040-\u30ff]/;
const ARABIC_VOWEL_MARK = /[\u064b-\u0650]/;

const settle = (hasVowel, hasConsonant) =>
  hasVowel === hasConsonant ? "sound" : hasVowel ? "vowel" : "consonant";

// "ɔɪ" is a vowel, "ks" a consonant and "av" a bit of both.
function typeOfSpoken(parts) {
  const text = parts.join(" ").normalize("NFD").replace(/[\p{M}\p{Lm}ːˑˈˌ.]/gu, "");
  const hasVowel = IPA_VOWEL.test(text);
  const hasConsonant = IPA_CONSONANT.test(text);
  // A glide alone can be written either way (y, or the "ill" in "fille").
  return !hasVowel && !hasConsonant && IPA_GLIDE.test(text) ? null : settle(hasVowel, hasConsonant);
}

function typeOfLetters(text, targetLang) {
  if (ARABIC_VOWEL_MARK.test(text)) return "sound";
  const letters = [...text.toLowerCase()].filter((letter) => /\p{L}/u.test(letter));
  if (!letters.length) return INDIC_VOWEL_MARK.test(text) ? "vowel" : "sign";
  const written = letters.join("").replace(RUSSIAN_SIGN, "");
  if (!written) return "sign";
  const [spelling, type] = SPELLINGS[targetLang] || [];
  if (spelling?.test(written)) return type;
  let hasVowel = false;
  let hasConsonant = false;
  for (const letter of written) {
    const plain = UNDIVIDED.test(letter) ? letter : letter.normalize("NFD")[0];
    const isVowel =
      VOWELS.has(plain) ||
      INDIC_VOWEL.test(plain) ||
      (plain === "y" && !Y_IS_CONSONANT.has(targetLang));
    if (isVowel) hasVowel = true;
    else if (KANA.test(plain)) return "sound";
    else hasConsonant = true;
  }
  return settle(hasVowel, hasConsonant);
}

const plainWord = (text) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").replace(/\s+/g, " ").trim().toLowerCase();

const isPhrase = (text) =>
  /[.!?。！？।؟]$/.test(text) ||
  // "tetl, metl" are words to compare, not a phrase.
  (/\s/.test(text) && !/^\S+(,\s\S+)+$/.test(text));

// Pinyin of more than one syllable, like "māma".
const isSpelledWord = (text) =>
  /^\p{Script=Latin}+$/u.test(text) && /[aeiouü]+[^aeiouü]+[aeiouü]/i.test(plainWord(text));

export const PHONICS_CARD_TYPES = ["vowel", "consonant", "sign", "sound", "word", "phrase"];

// Chinese and Japanese characters are twice as wide, and accents take no room.
const widthOf = (text) => {
  let wide = 0;
  for (const letter of text.normalize("NFC")) {
    if (!/\p{M}/u.test(letter)) wide += letter.codePointAt(0) > 0x2e7f ? 2 : 1;
  }
  return wide;
};

// A letter or two is written big, the sentences of the higher levels small.
export function phonicsTextSize(text = "") {
  const width = widthOf(text);
  if (width <= 5) return { fontSize: "5xl", lineHeight: "1.1" };
  if (width <= 9) return { fontSize: "3xl", lineHeight: "1.2" };
  if (width <= 18) return { fontSize: "2xl", lineHeight: "1.25" };
  return { fontSize: "lg", lineHeight: "1.35" };
}

export function phonicsCardType(card) {
  if (!card) return "sound";
  if (card.type !== "sound" && PHONICS_CARD_TYPES.includes(card.type)) return card.type;
  const shown = String(card.letter || "").trim();
  const word = String(card.practiceWord || "").trim();
  const spoken = [...shown.matchAll(SPOKEN)].map((match) => match[1]);
  // Beginner decks are all letters, also when the letter is what you say.
  if (!spoken.length && card.cefrLevel !== "Pre-A1") {
    const isOwnWord = plainWord(shown) === plainWord(word);
    if (isPhrase(isOwnWord ? word : shown)) return "phrase";
    if (isOwnWord || isSpelledWord(shown)) return "word";
  }
  // "b · bā" and "a · /a/" name the letter first and then how it sounds.
  const letters = shown.replace(SPOKEN, "").split("·")[0];
  const bySound = spoken.length && !KANA.test(letters) ? typeOfSpoken(spoken) : null;
  return bySound || typeOfLetters(letters, card.targetLang);
}

// One flat color per type, a lighter one for the line around the letter. Dark text
// reads well on all of them.
const SOUND_COLORS = { paper: "#62c4b6", line: "#a9e0d7" };
export const PHONICS_TYPE_COLORS = {
  vowel: { paper: "#f39480", line: "#fac6b9" },
  consonant: { paper: "#7fb8e6", line: "#bcdcf4" },
  sound: SOUND_COLORS,
  sign: SOUND_COLORS,
  word: { paper: "#f5bf5a", line: "#fbdf9f" },
  phrase: { paper: "#b8a0e3", line: "#dacdf3" },
};
