import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

const SRC = new URL("../", import.meta.url);

// French words that are spelling mistakes without their accents, and that no
// other app language (or code) spells this way.
const UNACCENTED =
  /(?<![\p{L}\p{N}_/-])(?:activites|annee|apercu|arreter|bientot|competences|debloquer?|deconnecter|demarrage|demarrer|derniere|desole|difficulte|ecoutez|educateurs|elementaire|eleves|enregistree|etudiants?|evaluer|felicitations|generer|lecons?|parametres|personnalisees?|peut-etre|preparez|progres|prononcees?|reessai(?:e|er)|reessayer|reponds|reponses?|secrete|securite|selectionnee?s?|selectionner?|synthese|terminees?|verifier|verrouillee?s?)(?![\p{L}\p{N}_(/-])/iu;

// Text no learner reads: spoken commands are compared without accents, and
// phonics card ids are saved with a learner's progress.
const NOT_SHOWN = new Set([
  "utils/voiceCommandLocales.js",
  "utils/lessonMapVoice.js",
  "data/phonics/fr.js",
]);

const sourceFiles = (await readdir(SRC, { recursive: true })).filter(
  (file) =>
    /\.jsx?$/.test(file) &&
    !/\.test\.jsx?$/.test(file) &&
    !NOT_SHOWN.has(file),
);

const read = (file) => readFile(new URL(file, SRC), "utf8");

// Comments aside, so only text and code are checked.
const linesOf = (source) =>
  source
    .split("\n")
    .map((text, index) => ({ text, line: index + 1 }))
    .filter(({ text }) => !/^\s*(?:\/\/|\*|\/\*)/.test(text));

test("French text keeps its accents everywhere in the app", async () => {
  const found = [];
  for (const file of sourceFiles) {
    for (const { text, line } of linesOf(await read(file))) {
      const word = text.match(UNACCENTED)?.[0];
      if (word) found.push(`${file}:${line} "${word}" in ${text.trim()}`);
    }
  }
  assert.deepEqual(found, []);
});

test("the main French file uses à, and past forms like terminé", async () => {
  const french = [
    "utils/translations/fr.jsx",
    "features/publicCopy/landing/fr.js",
    "features/publicCopy/links/fr.jsx",
  ];
  // "a" on its own is only right as a verb: "a été", "a échoué".
  const loneA =
    /(?<![\p{L}'’])a (?!été|échoué|changé|expiré|déjà|bien|pas|un |une )\p{L}/u;
  const flat =
    /(?<![\p{L}'’])(?:tu as|a|est|été|avoir) (?:gagne|termine|quitte|debloque|échoue|copie|change|refuse|enregistre|sauvegarde)(?!\p{L})/iu;
  for (const file of french) {
    for (const { text, line } of linesOf(await read(file))) {
      assert.doesNotMatch(text, loneA, `${file}:${line}`);
      assert.doesNotMatch(text, flat, `${file}:${line}`);
    }
  }
});

test("the brand name is never translated", async () => {
  for (const file of sourceFiles) {
    assert.doesNotMatch(await read(file), /Robots Building Éducation/, file);
  }
});
