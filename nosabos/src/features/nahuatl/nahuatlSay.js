// How the voice reads Nahuatl, the same way for every line from part five on.
// The game's voices are Mexican Spanish voices: they read the screen spelling
// the way Spanish reads it, so "Xinechtoka" came out with the j of México and
// "tikchiwa" lost its ch. A line is therefore spoken from a respelling with
// one sound per letter, where Spanish reading rules land on the Nahuatl:
//   x → sh        (the sh of "she")
//   w → hu        (before a vowel; u at the end of a syllable)
//   kw → ku       (Itskwintsin → Itskuintsin, as in the live lines)
//   ll → l        (so Spanish doesn't say a y)
//   consonant + ch → a hyphen before the ch, so it isn't swallowed
// and an accent mark wherever Spanish would stress the wrong syllable:
// Nahuatl stresses the second-to-last one. j (a soft, breathy h) and tl
// stay as they are; the guide says how to say them.
//
// Parts one to four keep the hand-made respellings their approved
// recordings were made from: none of this touches them.

const VOWELS = new Set(["a", "e", "i", "o", "u"]);
const ACCENT = { a: "á", e: "é", i: "í", o: "ó", u: "ú" };

// A word as sounds: [{ kind: "v" | "c", sound, spell }]. Digraphs are one
// sound; `spell` is how the voice should see it.
function sounds(word) {
  const out = [];
  for (let i = 0; i < word.length; ) {
    const two = word.slice(i, i + 2);
    const next = word[i + 2];
    if (two === "tl" || two === "ts" || two === "tz" || two === "ch") {
      out.push({ kind: "c", sound: two, spell: two });
      i += 2;
    } else if (two === "kw" || (two === "hu" && next && VOWELS.has(next) && next !== "u")) {
      out.push({ kind: "c", sound: two === "kw" ? "kw" : "w", spell: two === "kw" ? "ku" : "hu" });
      i += 2;
    } else if (two === "ll") {
      out.push({ kind: "c", sound: "l", spell: "l" });
      i += 2;
    } else if (VOWELS.has(word[i])) {
      out.push({ kind: "v", sound: word[i], spell: word[i] });
      i += 1;
    } else {
      const letter = word[i];
      const spell = letter === "x" ? "sh" : letter === "w" ? "w" : letter;
      out.push({ kind: "c", sound: letter, spell });
      i += 1;
    }
  }
  // w is hu before a vowel and u anywhere else.
  out.forEach((part, i) => {
    if (part.sound === "w" && part.spell === "w") part.spell = out[i + 1]?.kind === "v" ? "hu" : "u";
  });
  return out;
}

// ${length} Syllables: every vowel is a nucleus. One consonant between vowels starts
// the next syllable; of two or more, the first closes the syllable before.
function syllables(parts) {
  const nuclei = parts.map((part, i) => (part.kind === "v" ? i : -1)).filter((i) => i >= 0);
  if (!nuclei.length) return [parts];
  const starts = [0];
  for (let k = 1; k < nuclei.length; k++) {
    const run = nuclei[k] - nuclei[k - 1] - 1;
    starts.push(run <= 1 ? nuclei[k] - run : nuclei[k - 1] + 2);
  }
  return starts.map((start, k) => parts.slice(start, starts[k + 1] ?? parts.length));
}

// One word, respelled for the voice and broken into syllables for the guide.
function respell(word) {
  const lower = word.toLowerCase();
  const parts = sounds(lower);
  const syls = syllables(parts);
  const stress = syls.length >= 2 ? syls.length - 2 : -1;
  const spelled = syls.map((syl) => syl.map((part) => part.spell).join(""));
  // Would Spanish reading miss the Nahuatl stress? It stresses the
  // second-to-last syllable of a word ending in a vowel, n or s, and the
  // last otherwise; a final w glide (spelled u, e.g. walaw → huálau) closes
  // a diphthong rather than acting as a vowel, so mark the stress there too;
  // and it merges i or u into an adjacent vowel (either a following vowel like
  // ia/ua or a preceding vowel like oi/ei).
  const last = spelled.join("").at(-1);
  const lastPart = parts.at(-1);
  const endsOk = lastPart?.kind === "v" || last === "n" || last === "s";
  const stressed = syls[stress];
  const nucleus = stressed?.find((part) => part.kind === "v")?.sound;
  const prevLast = syls[stress - 1]?.at(-1);
  const glides = (nucleus === "i" || nucleus === "u")
    && (syls[stress + 1]?.[0]?.kind === "v" || (stressed?.[0]?.kind === "v" && prevLast?.kind === "v"));
  const mark = stress >= 0 && (!endsOk || glides);
  const written = spelled.map((syl, k) => (mark && k === stress ? syl.replace(/[aeiou](?!.*[aeiou])/, (v) => ACCENT[v]) : syl));
  // A ch right after a consonant gets a hyphen before it.
  let said = "";
  written.forEach((syl, k) => {
    const joinHyphen = k > 0 && syl.startsWith("ch") && !/[aeiouáéíóú]/.test(said.at(-1));
    said += (joinHyphen ? "-" : "") + syl;
  });
  const guide = syls.length >= 2
    ? spelled.map((syl, k) => (k === stress ? syl.toUpperCase() : syl)).join("-")
    : spelled.join("");
  const capital = word[0] !== lower[0];
  return { said: capital ? said[0].toUpperCase() + said.slice(1) : said, guide };
}

const WORD = /[A-Za-z]+/g;

// What the voice reads for a line of Nahuatl.
export function sayNahuatl(text) {
  return text.replace(WORD, (word) => respell(word).said);
}

// The line's words in syllables, the stressed one in capitals:
// "TLEN tik-CHI-hua NI-kan" for ¿Tlen tikchiwa nikan?
export function nahuatlSyllables(text) {
  return (text.match(WORD) || []).map((word) => respell(word).guide).join(" ");
}

// The shared guide, given with every respelled line. It is part of each
// clip's cache key: changing it re-records every line that uses it.
export const NAHUATL_SOUNDS = "This is Eastern Huasteca Nahuatl, respelled so every letter has one sound. sh is the sh of "
  + "\"she\": never the Spanish j, never the x of México. ch is the ch of \"chico\" and is always said, even "
  + "right after another consonant (tik-chíhua). hu before a vowel is a w. j is a soft, breathy h. k is always k. "
  + "Say every consonant and drop none. Stress the vowel with the accent mark; with no mark, stress the "
  + "second-to-last syllable. tl is ONE sound (IPA t͡ɬ): a t released straight into a voiceless, hissing l, "
  + "like the Welsh ll; never a t followed by a voiced l.";

// Kept short, since the voice only reads the first 240 characters of
// direction and style together (a respelled line puts its direction first).
export const NAHUATL_LINE_DIRECTION = "Eastern Huasteca Nahuatl. Say only this line, sound by sound as spelled.";

// A Nahuatl line ready to record: the screen text, the respelling the voice
// reads, the shared guide with this line's syllables (and any note), and
// the short direction.
export function nahuatlVoice(text, note = "") {
  // Stress alone doesn't distinguish follow (toka) from plant (tōka).
  const length = /\b(?:xi|ti)nechtoka\b/i.test(text) ? " Keep the o of toka short."
    : /\b(?:xi|ti|ni)k(?:in)?tokas?\b/i.test(text) ? " Hold the o of toka long without changing stress."
    : "";
  return {
    text,
    say: sayNahuatl(text),
    direction: NAHUATL_LINE_DIRECTION,
    directionFirst: true,
    pronunciation: `${NAHUATL_SOUNDS}${length} Syllables: ${nahuatlSyllables(text)}.${note ? ` ${note}` : ""}`,
  };
}
