import assert from "node:assert/strict";
import test from "node:test";
import { NAHUATL_LINE_DIRECTION, nahuatlSyllables, sayNahuatl } from "./nahuatlSay.js";

test("x is said sh, never the Spanish j", () => {
  assert.equal(sayNahuatl("¡Xinechtoka!"), "¡Shinechtoka!");
  assert.equal(sayNahuatl("Xochitl"), "Shóchitl");
  assert.equal(sayNahuatl("tenextli"), "teneshtli");
});

test("a ch after a consonant keeps its own syllable", () => {
  assert.equal(sayNahuatl("¿Tlen tikchiwa nikan?"), "¿Tlen tik-chihua nikan?");
  assert.equal(sayNahuatl("Nimitschiyaya."), "Nimits-chiyaya.");
  assert.equal(sayNahuatl("Xikitta, xikchiwa."), "Shikitta, shik-chihua.");
});

test("w, kw and ll are spelled the way Spanish reads them", () => {
  assert.equal(sayNahuatl("Itskwintsin"), "Itskuintsin");
  assert.equal(sayNahuatl("Nowewentsin, ye walaw"), "Nohuehuentsin, ye hualau");
  assert.equal(sayNahuatl("tlaxkalli"), "tlashkali");
});

test("the second-to-last syllable is stressed, marked where Spanish would miss it", () => {
  assert.equal(sayNahuatl("Nomawan kimatij."), "Nomahuan kimátij.");
  assert.equal(sayNahuatl("¡Tiawij!"), "¡Tiáhuij!");
  assert.equal(sayNahuatl("mopalewiaj"), "mopalehuíaj");
  assert.equal(sayNahuatl("Nimitstlasotla"), "Nimitstlasotla");
});

test("the guide breaks each word into syllables, the stressed one in capitals", () => {
  assert.equal(nahuatlSyllables("¿Tlen tikchiwa nikan?"), "tlen tik-CHI-hua NI-kan");
  assert.equal(nahuatlSyllables("¡Xinechtoka!"), "shi-nech-TO-ka");
});

test("every Nahuatl line from part five on fits what the voice reads of its instructions", async () => {
  const voice = await import("./villageVoice.js").catch(() => null);
  if (!voice) return;
  const levels = await import("./mictlanLevels.js");
  const copy = await import("./villageDescentCopy.js");
  const lines = [...voice.hummingbirdCall, ...voice.huitzilinReunion];
  for (const language of ["en", "es", "ja", "ar"]) {
    const words = copy.getVillageDescentCopy(language);
    for (const level of levels.LEVELS) {
      lines.push(...voice.noteReadingLines(level.note, words.notes[level.id], level.readers, language));
    }
    lines.push(...voice.finaleLines(words.gloss));
    lines.push(...voice.weyitatahLines([["¿Huitzilin?", "", "Surprised and moved to see her handwriting."]]));
    lines.push(...voice.mictecacihuatlLines([[levels.MICTECACIHUATL.ask, ""]]));
  }
  for (const line of lines.filter((l) => l.direction === NAHUATL_LINE_DIRECTION)) {
    // The recorder keeps the first 240 characters of direction and style,
    // and the first 800 of the pronunciation guide.
    assert.ok(line.directionFirst, `direction not first: ${line.text}`);
    assert.ok(`${line.direction} ${line.style}`.length <= 240, `style too long: ${line.text}`);
    assert.ok(line.pronunciation.length <= 800, `guide too long: ${line.text}`);
    assert.doesNotMatch(line.say, /x|w|ll/i, `unrespelled: ${line.say}`);
  }
});
