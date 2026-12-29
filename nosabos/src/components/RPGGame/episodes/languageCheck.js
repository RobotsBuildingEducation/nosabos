// Whether a line is in the language it is meant to be in. The story writer
// slips now and then: into the learner's own language, or into English when
// neither of the two is English.

import { splitIntoSentences } from "../lineTranslation.js";

const SCRIPTS = {
  ja: /[぀-ヿ一-鿿]/,
  zh: /[一-鿿]/,
  ar: /[؀-ۿ]/,
  hi: /[ऀ-ॿ]/,
  ru: /[Ѐ-ӿ]/,
  el: /[Ͱ-Ͽἀ-῿]/,
};
const KANA = /[぀-ヿ]/;
const HAN = /[一-鿿]/g;

// Written in letters of its own, not in the ones the characters' names have
export const hasOwnLetters = (lang) => lang in SCRIPTS;

function matchesExpectedScript(lang, text) {
  const sample = String(text || "");
  if (!SCRIPTS[lang] || !sample.trim()) return true;
  if (lang === "zh" && KANA.test(sample)) return false;
  // Only a very short Japanese line does without kana
  if (lang === "ja" && !KANA.test(sample) && (sample.match(HAN) || []).length > 6) return false;
  return SCRIPTS[lang].test(sample);
}

// Small words that give a language away. A word two languages share is in both
// lists, so it never counts against either.
const TELLTALE_WORDS = {
  en: "the you is are not that and what with my it your have this to of for in we he she they do me no so at on but how was a an i am can will his her him them their there here who where when why by from be been has had very yes please thanks as",
  es: "el la los las que es no y con mi tu te se lo le me nos está muy por una un para de en son a o yo ya he ha si como del al ella di da e sus os esta este eso qué cómo aquí pero",
  fr: "le la les que est pas et avec mon ton vous je tu te se me on une un pour de des du en ne y il elle ce a non es son par plus nous si ma sa ta as dans où au aux qui mais ici cette ça di à hier",
  de: "der die das ist nicht und mit mein dein ich du ein eine zu für in es sie wir er an am war so was den dem um von nach je etwas man auf ja nein wie wo a hier dir mir sich",
  it: "il la lo i le gli che è non e con mio tuo di da in sono una un per si a no mi ti ci te se me tu ma del al o son come ha lei questo questa qui anche dove dei delle della nel",
  pt: "o a os as que é não e com meu seu você uma um para de em do da no na eu está por me te se lhe como já ele ela muito sim são mas ao tu nos la lo depois à isso isto mais aqui mi esta este",
  nl: "de het een is en van ik je jij hij zij ze we wij dat die in te niet met op voor aan er maar om ook als dan wat wie waar hoe mijn jouw zijn ben bent heb hebt heeft was naar bij uit nog nu zo dit deze me of nee so had na haar hadden la zou hier",
  pl: "nie to jest w i z na się że do co jak ty ja on ona my mój moja moje twój twoja twoje jestem jesteś są ma mam masz tak dla o po za u ale czy gdzie kto kiedy tu tam już bardzo ten ta te od a we no by mi ci je ton",
  ga: "tá an na is ní níl agus ar ag i le sé sí mé tú mo do a go cad conas cén cá cé ach seo sin agam agat leat liom bhfuil bhí as de don ón ina anois inniu in am maith thú é í atá nach gan faoi so me di den sa",
};
const wordSets = Object.fromEntries(
  Object.entries(TELLTALE_WORDS).map(([lang, words]) => [lang, new Set(words.split(" "))]),
);

export const wordsOf = (text) =>
  String(text || "").toLowerCase().split(/[^\p{L}\p{M}]+/u).filter(Boolean);

function looksLike(words, lang, expected) {
  const theirs = wordSets[lang];
  const ours = wordSets[expected];
  if (!theirs || !ours) return false;
  return (
    words.some((word) => theirs.has(word) && !ours.has(word)) &&
    !words.some((word) => ours.has(word) && !theirs.has(word))
  );
}

export function isWrongLanguage(line, expected, other) {
  if (!wordsOf(line).length) return false;
  // A name or "OK" may stand between the letters of the right language
  if (SCRIPTS[expected]) {
    return (
      !matchesExpectedScript(expected, line) ||
      splitIntoSentences(line).some(
        (sentence) => !matchesExpectedScript(expected, sentence) && wordsOf(sentence).length > 2,
      )
    );
  }
  if (expected !== other && SCRIPTS[other]?.test(line)) return true;
  return splitIntoSentences(line).some((sentence) => {
    const words = wordsOf(sentence);
    return [other, "en"].some((lang) => lang !== expected && looksLike(words, lang, expected));
  });
}
