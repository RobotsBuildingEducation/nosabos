import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

const SRC = new URL("../", import.meta.url);

const LANGUAGE_FILES = {
  es: "utils/translations/es.jsx",
  pt: "utils/translationPtStatic.js",
  it: "utils/translations/it.jsx",
  fr: "utils/translations/fr.jsx",
  de: "utils/translationDeStatic.js",
  ja: "utils/translations/ja.jsx",
  hi: "utils/translationHiStatic.js",
  ar: "utils/translationArStatic.js",
  zh: "utils/translationZhStatic.js",
};

// These add their own labels when their window opens.
const WINDOW_LABELS = [
  "utils/proficiencyModalTranslations.js",
  "utils/paperPencilModalTranslations.js",
];

// Spelling mistakes in Portuguese, Spanish, Italian or German: words that lost
// their accents and are not words in another app language or in code.
const UNACCENTED =
  /(?<![\p{L}\p{N}_/-])(?:licao|licoes|saude|configuracoes|concluida|atualizacao|visualizacao|traducao|explicacao|questao|opcao|revisao|exercicio|instrucao|conteudo|frequencia|indisponivel|forneca|leccion|mision|direccion|sesion|contrasena|configuracion|preparacion|generacion|todavia|tambien|piu|puo|identita|proprieta|nazionalita|attivita|perche|waehle|naechster|ueben|fuer|koennen|abschliessen)(?![\p{L}\p{N}_(/-])/iu;

// Text no learner reads: what someone says is compared without accents.
const NOT_SHOWN =
  /voiceCommandLocales|lessonMapVoice|handsFreeVoice|LessonsVoice|speechEvaluation|data\/phonics\/|features\/nahuatl\//;

const sourceFiles = (await readdir(SRC, { recursive: true })).filter(
  (file) => /\.jsx?$/.test(file) && !/\.test\.jsx?$/.test(file),
);

const read = (file) => readFile(new URL(file, SRC), "utf8");

const OWN_SCRIPT =
  /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}\p{Script=Devanagari}\p{Script=Arabic}]/u;

// label name -> its text, or null when the text is not one plain string
function labelsIn(source) {
  const labels = new Map();
  const entry =
    /^ +(?:"([\w.]+)"|([A-Za-z_][\w]*)):(?:\s*"((?:[^"\\]|\\.)*)")?/gm;
  for (const [, quoted, bare, text] of source.matchAll(entry)) {
    labels.set(quoted || bare, text ?? null);
  }
  return labels;
}

test("every label the app uses exists in all ten languages", async () => {
  const words = new Set();
  for (const file of sourceFiles) {
    if (/utils\/translation/.test(file)) continue;
    for (const [word] of (await read(file)).matchAll(/[\w.]+/g)) {
      words.add(word);
      words.add(word.split(".").at(-1));
    }
  }
  const english = labelsIn(await read("utils/translations/en.jsx"));
  const fromWindows = (await Promise.all(WINDOW_LABELS.map(read))).join("\n");
  const used = [...english]
    // Skip labels with nothing to translate, like "+{xp} XP".
    .filter(([, text]) =>
      /[a-z]{3}/i.test((text ?? "text").replace(/\{\w+\}/g, "")),
    )
    .map(([label]) => label)
    .filter((label) => /[_.]/.test(label) && words.has(label));
  assert.ok(used.length > 400, "labels were found");

  const missing = [];
  for (const [language, file] of Object.entries(LANGUAGE_FILES)) {
    const labels = labelsIn(
      (await read(file)) + (await read(`utils/translations/${language}.jsx`)),
    );
    for (const label of used) {
      if (!labels.has(label) && !fromWindows.includes(`${label}:`)) {
        missing.push(`${language}: ${label}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});

test("Japanese, Hindi, Arabic and Chinese labels are not left in English", async () => {
  const left = [];
  for (const language of ["ja", "hi", "ar", "zh"]) {
    for (const [label, text] of labelsIn(
      await read(LANGUAGE_FILES[language]),
    )) {
      const plain = (text || "").replace(/\{\w+\}/g, "");
      if (/[a-z]{3,} [a-z]{2,}/i.test(plain) && !OWN_SCRIPT.test(plain)) {
        left.push(`${language}: ${label} "${text}"`);
      }
    }
  }
  assert.deepEqual(left, []);
});

test("Portuguese, Spanish, Italian and German text keeps its accents", async () => {
  const found = [];
  for (const file of sourceFiles) {
    if (NOT_SHOWN.test(file)) continue;
    for (const [index, line] of (await read(file)).split("\n").entries()) {
      if (/^\s*(?:\/\/|\*|\/\*)/.test(line)) continue;
      const word = line.match(UNACCENTED)?.[0];
      if (word) found.push(`${file}:${index + 1} "${word}" in ${line.trim()}`);
    }
  }
  assert.deepEqual(found, []);
});

test("the main Portuguese file has no Spanish mixed in", async () => {
  const spanish =
    /(?<![\p{L}-])(?:el|los|las|y|con|del|una|tu|tus|hay|aún|inténtalo|equipos?|llave|puntaje|palabra|respuesta|miembros?|invitaciones|están|para el|empezar|tarjetas)(?![\p{L}])/iu;
  for (const [label, text] of labelsIn(await read(LANGUAGE_FILES.pt))) {
    assert.doesNotMatch(text || "", spanish, label);
  }
});

test("labels keep the same {blanks} as the English ones", async () => {
  const blanks = (text) =>
    [...new Set(text.match(/\{\w+\}/g) || [])].sort().join(" ");
  const english = labelsIn(await read("utils/translations/en.jsx"));
  const wrong = [];
  for (const [language, file] of Object.entries(LANGUAGE_FILES)) {
    const files = new Set([file, `utils/translations/${language}.jsx`]);
    for (const labels of (await Promise.all([...files].map(read))).map(
      labelsIn,
    )) {
      for (const [label, text] of labels) {
        const original = english.get(label);
        if (text && original && blanks(text) !== blanks(original)) {
          wrong.push(`${language}: ${label} "${text}"`);
        }
      }
    }
  }
  assert.deepEqual(wrong, []);
});
