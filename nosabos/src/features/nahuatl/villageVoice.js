import {
  getPracticeLanguageVoiceOptions,
  HUITZILIN_GEMINI_LIVE_VOICE,
  ITSKWINTSIN_FEMALE_GEMINI_LIVE_VOICE,
  XOCHITL_GEMINI_LIVE_VOICE,
} from "../../utils/geminiLiveVoices.js";
import { encodeTTSWav } from "../../utils/ttsCacheAudio.js";
import {
  playVillageVoiceClip, readVillageVoiceClip, storeVillageVoiceClip, villageVoiceCacheUrl,
} from "./villageVoiceCache.js";
import { takeIsTooLong, trimFinalVowel } from "./villageVoiceTrim.js";
import { nahuatlVoice } from "./nahuatlSay.js";
import { MICTECACIHUATL } from "./mictlanLevels.js";
import { getPromisePractice } from "./villageCheckCopy.js";
import { huitzilinNote } from "./villageNoteCopy.js";

const VOICE_KEY = "nahuatl-village:voice";
// Part of each clip's cache key: changing it re-records every line.
const NAHUATL_DIRECTION = "Speak Eastern Huasteca Nahuatl. Say only the line. Read ll as a long l and j as a soft breath.";
// Gemini doesn't know Nahuatl's tl: one sound, a t released with the air
// hissing past both sides of the tongue (IPA t͡ɬ), almost a soft, airy click.
// Left to itself the voice says a t and a voiced l, like the "cl" in "class",
// and a "tla-" example (Tlaxcala) made it add a vowel. The Welsh "ll" is the
// best-known example of that hiss, so the voice is pointed at it.
const TL_SOUND = "In Nahuatl, \"tl\" is ONE sound (IPA t͡ɬ), not a t followed by an l. Say a t, and instead of "
  + "releasing it into a vowel or a normal l, release it straight into the Welsh \"ll\" of \"Llanelli\": the "
  + "voice stays OFF and a puff of air hisses out past both sides of the tongue, so it sounds like one soft, "
  + "airy click. It is NOT the \"cl\" in \"class\" or the \"tl\" in \"atlas\": there the l is voiced; "
  + "here there is no voice in it at all, only air.";
const LINE_ONLY_DIRECTION = "Speak Eastern Huasteca Nahuatl. Say only this line, without adding a greeting.";
const mexicanVoices = getPracticeLanguageVoiceOptions("es");
const dogVoices = {
  female: ITSKWINTSIN_FEMALE_GEMINI_LIVE_VOICE,
  male: mexicanVoices.find(({ type }) => type === "boy").value,
};

export const voiceChoices = Object.keys(dogVoices);

export function voicePreference() {
  try {
    return localStorage.getItem(VOICE_KEY) === "male" ? "male" : "female";
  } catch {
    return "female";
  }
}

export function saveVoicePreference(voice) {
  try {
    localStorage.setItem(VOICE_KEY, voice);
  } catch {
    // The selection lasts for the current visit.
  }
}

// mood directs the person on the path, even when the dog or a letter speaks.
// It is independent of the translated text and the recording's voice direction.
const xochitlLine = {
  speaker: "Xochitl",
  portrait: "xochitl",
  mood: "hello",
  text: "Piyalli!",
  say: "Piyali!",
  voice: () => XOCHITL_GEMINI_LIVE_VOICE,
  style: "A happy, welcoming girl greeting a friend.",
};

// Lines show the standard spelling (Itskwintsin); `say` is what the voice
// reads, spelled the way it pronounces right (Itskuintsin). A clip is cached
// under what's said, so recordings made from the old on-screen spelling keep
// playing.
export const greeting = [
  {
    speaker: "Itskwintsin",
    portrait: "itskwintsin",
    mood: "listen",
    ...nahuatlVoice("Piyalli! Notokaj Itskwintsin", "Hold the second o in Notokaj long."),
    voice: (choice) => dogVoices[choice],
    style: "A friendly, curious dog introducing himself.",
  },
  xochitlLine,
];

export const repeatGreeting = [
  { ...xochitlLine, mood: "welcome", text: "Piyalli, Itskwintsin", say: "Piyali, itskuintsin" },
];

// What the voice is told to speak, per support language.
const LANGUAGE_NAMES = {
  en: "English", es: "Spanish", pt: "Portuguese", it: "Italian", fr: "French", de: "German",
  ja: "Japanese", hi: "Hindi", ar: "Arabic", zh: "Mandarin Chinese",
};

// How the Nahuatl names in support-language lines are said, the way a
// Mexican says them. "Nahuatl" came out as na-wah-til, with a vowel slipped
// in before the final l.
const SUPPORT_NAMES = "These are Nahuatl names, said the way Mexicans say them. Itskuintzin: eets-KWEEN-tseen, "
  + "stressed on KWEEN. Huitzilin: wee-TSEE-leen. Xochi: SHO-chee, stressed on SHO. Xochitl: SHO-cheetl. "
  + "Weyitatah: weh-yee-TA-tah. Mictecacihuatl: meek-teh-kah-SEE-watl. Náhuatl: NA-watl, only TWO syllables, "
  + "stressed on NA, ending right after \"watl\" with no vowel between t and l. Nixtamal: neesh-ta-MAL. "
  + "Cempasúchil: sem-pa-SOO-cheel.";

// Xochi (SHO-chee: Nahuatl's x is "sh") written the way each language
// reads that sound, since the voice misread "Xochi" itself.
const XOCHI_SAID = {
  en: "Shochi", es: "Shochi", pt: "Xótchi", it: "Sciòci", fr: "Chotchi", de: "Schotschi",
  ja: "ショチ", hi: "शोची", ar: "شوتشي", zh: "Shochi",
};

// What the voice reads: the dog's name spelled the way it's said
// (Itskuintzin, whatever the subtitle's spelling), Xochi respelled for the
// language, and Nahuatl with its Spanish accent mark, which steers the
// voice to NA-watl.
function spoken(text, language) {
  return text
    .replace(/Itsk[wu]intsin/g, "Itskuintzin")
    .replace(/\bXochi\b/g, XOCHI_SAID[language] || XOCHI_SAID.en)
    .replace(/\b([Nn])ahuatl\b/g, (_, n) => `${n}áhuatl`);
}

// Lines in the player's support language, each language recorded once and
// cached like the Nahuatl lines. `lang` marks the subtitle's language.
function supportLines(speaker, texts, language) {
  const name = LANGUAGE_NAMES[language] || LANGUAGE_NAMES.en;
  return texts.map((text) => ({
    ...speaker,
    text,
    say: spoken(text, language),
    lang: LANGUAGE_NAMES[language] ? language : "en",
    language: name,
    direction: `Speak ${name}. Say only the line exactly as written, nothing before or after it.`,
    pronunciation: SUPPORT_NAMES,
  }));
}

// Huitzilin's note: Xochitl, upset, in the player's support language (she
// recognizes a few words).
export function xochitlNoteLines(lines, language) {
  return supportLines({
    speaker: "Xochitl",
    portrait: "xochitl",
    voice: () => XOCHITL_GEMINI_LIVE_VOICE,
    style: "A girl, sad and frustrated, close to tears, speaking softly to her dog.",
  }, lines, language).map((line, i) => ({ ...line, mood: i === 0 ? "worry" : "sad" }));
}

// Huitzilin speaks each line of her note in Nahuatl first, followed by the
// translator speaking it in the player's support language with her Nahuatl
// line shown above as `quote` and held until the learner taps Continue.
function translatedNoteLines(speaker, lines, quotes, language) {
  return supportLines(speaker, lines, language).flatMap((line, i) => [
    writtenLine(quotes[i]),
    { ...line, quote: quotes[i], hold: true },
  ]);
}

export function dogTranslationLines(lines, quotes, language) {
  return translatedNoteLines({
    speaker: "Itskwintsin",
    portrait: "itskwintsin",
    mood: "hearTranslation",
    voice: (choice) => dogVoices[choice],
    style: "A gentle, loyal dog reading a grandmother's note aloud to a young girl, slowly and warmly.",
  }, lines, quotes, language);
}

// Then Xochitl thanks him, in her own language.
export function xochitlThanksLines(lines, language) {
  return supportLines({
    speaker: "Xochitl",
    portrait: "xochitl",
    mood: "grateful",
    voice: () => XOCHITL_GEMINI_LIVE_VOICE,
    style: "A girl, moved and grateful after hearing her grandmother's words, speaking softly to her dog.",
  }, lines, language);
}

// Xolotl, the dog who keeps the river in Mictlan. say is what the voice
// reads when it differs from the text on screen (the accent marks the
// stress the way Spanish writes náhuatl); pronunciation guides the tl.
const xolotlSpeaker = {
  speaker: "Xolotl",
  portrait: "xolotl",
  voice: () => dogVoices.male,
};

// The voice can't end a word on tl, but says "tla" well (Tlaskamati): it
// reads "ómitla" and trim cuts the final vowel off the recording, so the
// line ends on the tl's airy hiss. The trim's version is part of the clip's
// cache key.
const boneVoice = {
  ...xolotlSpeaker,
  trim: "final-vowel-v1",
  pronunciation: TL_SOUND + ' Read "ómitla" as Ó-mi-tla, stressed on the O, with a short, light final a.',
};

export const xolotlGreeting = [{
  ...boneVoice,
  text: "Nikneki se omitl.",
  say: "Nikneki se ómitla.",
  style: "An ancient dog spirit gently asking for a bone.",
}];

export const xolotlEating = [{
  ...boneVoice,
  text: "Nikkwa omitl",
  say: "Nikkwa ómitla",
  style: "An ancient, gentle dog spirit who keeps the river of the dead, speaking slowly and warmly.",
}];

export const xolotlThanks = [
  {
    ...xolotlSpeaker,
    text: "Tlaskamati!",
    say: "Tlaskamati!",
    pronunciation: `${TL_SOUND} "Tlaskamati" starts with that airy tl: tlas-ka-MA-ti.`,
    style: "An ancient dog spirit, delighted and grateful to be given a bone.",
  },
];

// Abuelo, Huitzilin's husband, out in his milpa. He knows the dog by name.
// He speaks with the game's male voice, read as an old farmer.
const abueloSpeaker = {
  speaker: "Weyitatah",
  portrait: "abuelo",
  voice: () => dogVoices.male,
};
const ABUELO_STYLE = "An old Nahua farmer at dawn in his cornfield: warm, slow, a little hoarse, fond of the dog.";

export const abueloGreeting = [
  {
    ...abueloSpeaker,
    mood: "hello",
    text: "Piyalli, Itskwintsin.",
    say: "Piyali, Itskuintsin.",
    style: `${ABUELO_STYLE} Glad to see an old friend.`,
  },
  {
    speaker: "Itskwintsin",
    portrait: "itskwintsin",
    mood: "listen",
    text: "¿Tiapismiki?",
    direction: LINE_ONLY_DIRECTION,
    voice: (choice) => dogVoices[choice],
    pronunciation: "Tiapismiki is ti-a-pis-MI-ki. It is a question: the voice rises at the end.",
    style: "A friendly, curious dog asking an old friend if he's hungry.",
  },
  {
    ...abueloSpeaker,
    mood: "hungry",
    text: "Kena, niapismiki.",
    direction: LINE_ONLY_DIRECTION,
    pronunciation: "Kena is KE-na, and means yes. Niapismiki is ni-a-pis-MI-ki.",
    style: `${ABUELO_STYLE} He answers yes, he's very hungry, with a small, tired smile.`,
  },
];

export const abueloThanks = [
  {
    ...abueloSpeaker,
    mood: "grateful",
    text: "Tlaskamati, Itskwintsin.",
    say: "Tlaskamati, Itskuintsin.",
    direction: LINE_ONLY_DIRECTION,
    pronunciation: `${TL_SOUND} "Tlaskamati" starts with that airy tl: tlas-ka-MA-ti.`,
    style: `${ABUELO_STYLE} Grateful.`,
  },
  {
    ...abueloSpeaker,
    mood: "remember",
    text: "Nikilnamiki itlaxkal Huitzilin.",
    direction: LINE_ONLY_DIRECTION,
    pronunciation: `${TL_SOUND} Say it slowly: ni-kil-na-MI-ki i-TLASH-kal wi-TSI-lin. The x is "sh", and the tl `
      + "in itlaxkal is that airy tl, straight into the a.",
    style: `${ABUELO_STYLE} Quietly, remembering someone he misses.`,
  },
];

export const abueloRepeat = [abueloThanks[0]];

// Huitzilin, the dog's grandmother, waiting at Apanohuayan. She has her own
// voice, never Xochitl's or the dog's (she used to borrow Xochitl's whenever
// the dog's voice was female), read as an old woman, and the hummingbird
// that leads him to her speaks with it too. `mood` sets her face while the
// line plays.
const huitzilinVoice = () => HUITZILIN_GEMINI_LIVE_VOICE;
const huitzilinSpeaker = { speaker: "Huitzilin", portrait: "huitzilin", voice: huitzilinVoice };
const HUITZILIN_STYLE = "An old Nahua grandmother by a river at night: warm, gentle, a little frail.";

// From part five on, every Nahuatl line is read from its respelling with the
// shared guide (nahuatlSay.js), so the voice says each one the same way.
export const hummingbirdCall = [
  {
    speaker: "Huitzilin",
    portrait: "hummingbird",
    voice: huitzilinVoice,
    ...nahuatlVoice("¡Xinechtoka!", "An eager call, not a question."),
    style: "A tiny magical hummingbird speaking with a kind old woman's voice, quick and bright, "
      + "beckoning a dog to follow.",
  },
];

export const huitzilinReunion = [
  {
    ...huitzilinSpeaker,
    mood: "shock",
    ...nahuatlVoice("¿Itskwintsin? ¿Ta?", "Two questions: the voice rises on each."),
    style: `${HUITZILIN_STYLE} She sees her dog and can't believe it: stunned, her voice trembling.`,
  },
  {
    speaker: "Itskwintsin",
    portrait: "itskwintsin",
    mood: "tender",
    ...nahuatlVoice("¡Kena, na!"),
    voice: (choice) => dogVoices[choice],
    style: "A loyal dog, overjoyed, finding the grandmother he has been waiting for.",
  },
  {
    ...huitzilinSpeaker,
    mood: "worry",
    ...nahuatlVoice("¿Tlen tikchiwa nikan?", "A question."),
    style: `${HUITZILIN_STYLE} Shocked and worried, almost a whisper.`,
  },
  {
    ...huitzilinSpeaker,
    mood: "joy",
    ...nahuatlVoice("¡Nipaki! Nimitstlasotla, Itskwintsin."),
    style: `${HUITZILIN_STYLE} Overjoyed, laughing through tears, holding her dog.`,
  },
];

export const huitzilinRepeat = [huitzilinReunion.at(-1)];

export function reunionLines(gloss) {
  return [...huitzilinReunion, {
    ...huitzilinSpeaker,
    mood: "tender",
    ...nahuatlVoice("Xiktemo notlajtol. Xikmaka Xochi."),
    gloss: gloss.findWords,
    hold: true,
    style: HUITZILIN_STYLE + " Softly asking her dog to carry her words home.",
  }];
}

// Quest 4 lesson audio: Huitzilin's note read aloud in Nahuatl so learners can
// listen to each line inside the lesson review.
const HUITZILIN_WRITES = "An old Nahua grandmother reading her letter to her granddaughter, warm and gentle.";
function writtenLine(text) {
  return { ...huitzilinSpeaker, ...nahuatlVoice(text), mood: "hearLetter", style: HUITZILIN_WRITES };
}
export const huitzilinNoteVoiceLines = huitzilinNote.map(writtenLine);

// Act 2: the notes from below. A line with `gloss` shows its meaning in the
// support language under the Nahuatl (the note's meaning matters here).
const dogSpeaker = { speaker: "Itskwintsin", portrait: "itskwintsin", voice: (choice) => dogVoices[choice] };
const xochitlSpeaker = { speaker: "Xochitl", portrait: "xochitl", voice: () => XOCHITL_GEMINI_LIVE_VOICE };
const XOCHITL_READS = "A girl reading her late grandmother's handwriting in Nahuatl, slowly and carefully, getting it right.";
const WEYITATAH_TRANSLATES = `${ABUELO_STYLE} Translating his late wife's note aloud, moved.`;

// Xochitl, in the support language (she opens a note, and answers it).
export function xochitlSays(texts, language, mood, style = "A girl, moved, speaking softly to her dog.") {
  return supportLines({ ...xochitlSpeaker, mood, style }, texts, language);
}

export function abueloTranslationLines(lines, quotes, language) {
  return translatedNoteLines({ ...abueloSpeaker, mood: "read", style: WEYITATAH_TRANSLATES }, lines, quotes, language);
}

// Who reads each line of a note: Huitzilin speaks her line in Nahuatl followed
// by the dog (d) or Weyitatah (a) translating it into the support language, or
// Xochitl reading the Nahuatl herself (x).
export function noteReadingLines(note, meanings, readers, language, readingMoods = {}) {
  return note.flatMap((nahuatl, i) => {
    const who = readers[i] || "d";
    if (who === "d") return dogTranslationLines([meanings[i]], [nahuatl], language);
    if (who === "a") return abueloTranslationLines([meanings[i]], [nahuatl], language);
    return [{
      ...xochitlSpeaker,
      ...nahuatlVoice(nahuatl),
      mood: readingMoods[i] || "read",
      gloss: meanings[i],
      hold: true,
      style: XOCHITL_READS,
    }];
  });
}

// Weyitatah, in Nahuatl, before and after he reads.
export function weyitatahLines(lines) {
  return lines.map(([text, gloss, style, mood]) => ({
    ...abueloSpeaker, ...nahuatlVoice(text), gloss, mood,
    style: `${ABUELO_STYLE} ${style}`,
  }));
}

// Mictecacihuatl, lady of the ninth level: ancient, kind, unhurried.
const MICTECACIHUATL_STYLE = "An ancient, kind goddess of the resting dead, speaking slowly and gently, "
  + "her voice low and calm as still water.";
export function mictecacihuatlLines(lines) {
  return lines.map(([text, gloss]) => ({
    speaker: "Mictecacihuatl", portrait: "mictecacihuatl", voice: huitzilinVoice, ...nahuatlVoice(text), gloss,
    style: MICTECACIHUATL_STYLE,
  }));
}

// The dog, in Nahuatl, with a gloss.
export function dogSaysNahuatl(text, gloss, style) {
  return { ...dogSpeaker, ...nahuatlVoice(text), gloss, style };
}

// Story and review share the words, speaker and recording for each reply.
export function weyitatahReply(levelId, gloss) {
  return weyitatahLines([levelId === "itzehecayan"
    ? ["Kena, nitlakwas.", gloss.eats, "Quietly, a promise to her.", "promise"]
    : ["Nikintokas.", gloss.plants, "Quietly, with a small smile, a promise to her.", "promise"],
  ])[0];
}

// The opening and reply bookend each letter. The few changes of feeling
// while she reads are indexed by the original note line, before translations.
const xochitlReactions = {
  tepeme: { arrival: "surprise", reply: "promise" },
  iztepetl: { arrival: "welcome", reply: "remember" },
  timiminaloyan: { arrival: "welcome", reply: "promise" },
  teocoyocualoyan: { arrival: "grateful", reply: "promise", reading: { 4: "readSad" } },
  apochcalolca: { arrival: "grateful", reply: "remember", reading: { 2: "lullaby", 3: "lullaby" } },
  chicunamictlan: { arrival: "worry", reply: "tender", reading: { 2: "readSad", 4: "readSad", 5: "readSad" } },
};

// Act 2: what's said when a level's note is delivered (opener, reading,
// answer, and on the ninth, the reveal).
export function deliveryLines(level, words, language) {
  const { arrival, reply, reading: moods } = xochitlReactions[level.id] || {};
  const reading = noteReadingLines(level.note, words.notes[level.id], level.readers, language, moods);
  if (level.recipient === "abuelo") {
    const eats = level.id === "itzehecayan";
    const opener = eats
      ? ["¿Huitzilin?", words.gloss.huitzilin, "Surprised and moved to see her handwriting.", "surprise"]
      : ["¿Ok se amatl?", words.gloss.anotherNote, "Quietly moved to see another note in her handwriting.", "tender"];
    // Pause on the last line of the letter, before he says the answer.
    reading.at(-1).practice = getPromisePractice(level.id, words, language);
    return [
      ...weyitatahLines([opener]),
      ...reading,
      weyitatahReply(level.id, words.gloss),
    ];
  }
  const reveal = level.id === "chicunamictlan"
    ? [
      ...xochitlSays(words.reveal.slice(0, 2), language, "sad", "A girl, gently, telling her dog something hard and true."),
      { ...dogSaysNahuatl("¿Na?", words.gloss.me, "A dog, stunned, quietly understanding."), mood: "listen" },
      {
        ...xochitlSays([words.reveal[2]], language, "tender", "A girl, tender, through tears.")[0],
        ofrendaAlt: words.ofrendaAlt,
        minimumMs: 6500, // Linger on the shared photo before the lesson opens.
      },
    ]
    : [];
  const opener = words.xochitlOpen?.[level.id] || words.xochitl.open;
  return [
    ...xochitlSays([opener], language, arrival),
    ...reading,
    ...xochitlSays([words.xochitl[level.id]], language, reply),
    ...reveal,
  ];
}

export function identityAnswer() {
  return dogSaysNahuatl(MICTECACIHUATL.answers[MICTECACIHUATL.correct], undefined,
    "A small dog, standing tall, saying his name.");
}

// The question happens before the letter. The farmer's replies follow it.
export function memorySceneLines(id, gloss) {
  if (id === "itzehecayan" || id === "paniecatacoyan") {
    const line = weyitatahReply(id, gloss);
    return [{ line, meaning: line.gloss }];
  }
  if (id === "chicunamictlan") {
    const [ask, place] = mictecacihuatlLines([
      [MICTECACIHUATL.ask, gloss.ask],
      [MICTECACIHUATL.place, gloss.place],
    ]);
    return [
      { line: ask, meaning: ask.gloss },
      { line: identityAnswer(), meaning: gloss.identity },
      { line: place, meaning: place.gloss },
    ];
  }
  return [];
}

// Lesson audio for Act 2 notes: reuses the exact cached Xochitl clip where she
// reads a line aloud in Nahuatl, and Huitzilin's cached clip where she speaks
// her own line before the dog or Weyitatah translates it.
export function memoryNoteVoiceLines(level) {
  return level.note.map((nahuatl, i) => {
    const who = level.readers[i] || "d";
    if (who === "x") {
      return {
        ...xochitlSpeaker,
        ...nahuatlVoice(nahuatl),
        style: XOCHITL_READS,
      };
    }
    return writtenLine(nahuatl);
  });
}

// The end, at the river. Xochitl's answer has no gloss: by now it's read unaided.
export function finaleLines(gloss) {
  return [
    {
      ...huitzilinSpeaker, mood: "joy", ...nahuatlVoice("Itskwintsin. Nimitschiyaya."), gloss: gloss.waiting,
      style: `${HUITZILIN_STYLE} At peace at last, tender, smiling.`,
    },
    dogSaysNahuatl("Noijki na.", gloss.meToo, "A loyal dog, quiet and sure, understanding at last."),
    {
      ...huitzilinSpeaker, mood: "tender", ...nahuatlVoice("Nimitstlasotla, Xochitl."), gloss: gloss.love,
      style: `${HUITZILIN_STYLE} Saying goodbye to her granddaughter through the water, full of love.`,
    },
    {
      ...xochitlSpeaker, mood: "tender", ...nahuatlVoice("Noijki nimitstlasotla."),
      style: "A girl answering her grandmother in Nahuatl for the first time, through tears, sure of every word.",
    },
    {
      ...huitzilinSpeaker, mood: "joy", ...nahuatlVoice("¡Tiawij!"), gloss: gloss.go,
      style: `${HUITZILIN_STYLE} Light and happy, ready to go, to her dog.`,
    },
  ];
}

// A recording without its final vowel, as a WAV; null if it couldn't be cut.
async function trimRecording(blob) {
  const Offline = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  if (!Offline) return null;
  const decoded = await new Offline(1, 1, 24000).decodeAudioData(await blob.arrayBuffer()).catch(() => null);
  if (!decoded) return null;
  const samples = trimFinalVowel(decoded.getChannelData(0), decoded.sampleRate);
  if (!samples) return null;
  const trimmed = new Offline(1, samples.length, decoded.sampleRate).createBuffer(1, samples.length, decoded.sampleRate);
  trimmed.copyToChannel(samples, 0);
  return encodeTTSWav(trimmed);
}

// A recording's length in seconds, or null if it can't be read.
async function clipSeconds(blob) {
  const Offline = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  if (!Offline) return null;
  const decoded = await new Offline(1, 1, 24000).decodeAudioData(await blob.arrayBuffer()).catch(() => null);
  return decoded ? decoded.duration : null;
}

// At most this many lines are recorded at once; the rest wait their turn.
const MAX_RECORDINGS = 3;

// Waits for promise, unless signal aborts first.
function untilAborted(promise, signal) {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener("abort", abort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
  });
}

export function createVillageVoice() {
  let context;
  // Clips in memory, by cache URL.
  const clips = new Map();
  // Lines being fetched or recorded, by cache URL: a line got ready ahead of
  // time and then spoken is only ever recorded once.
  const loads = new Map();
  // A recording carries on after the line that asked for it has moved on or
  // closed (the take is kept for next time); it stops when the village does.
  const lifetime = new AbortController();
  // Lines asked for before the first tap or key, when there's no audio
  // context to record with yet. They're got ready once there is.
  const waiting = new Map();
  // Recording slots: a finished recording hands its slot to the next in line.
  let recording = 0;
  const queue = [];

  async function takeSlot() {
    if (recording < MAX_RECORDINGS) recording += 1;
    else await new Promise((resolve) => queue.push(resolve));
  }

  function freeSlot() {
    const next = queue.shift();
    if (next) next();
    else recording -= 1;
  }

  function upload(url, entry) {
    if (!entry.needsUpload || entry.uploading) return;
    entry.uploading = true;
    void storeVillageVoiceClip(url, entry.blob).then((stored) => {
      entry.needsUpload = !stored;
      entry.uploading = false;
      if (stored === "already-cached" && clips.get(url) === entry) clips.delete(url);
    });
  }

  function optionsFor(line, voice) {
    return {
      text: line.say || line.text,
      voice: line.voice(voice),
      // The voice keeps only the first 240 characters of these, so a
      // respelled line puts its direction first, where it can't be cut.
      personality: line.directionFirst
        ? `${line.direction} ${line.style}`
        : `${line.style} ${line.direction || NAHUATL_DIRECTION}`,
      language: line.language || "Nahuatl",
      model: "gemini-4-live",
      ...(line.pronunciation ? { pronunciation: line.pronunciation } : {}),
    };
  }

  // A line with no recording yet is recorded silently and checked before
  // anyone hears it. A take far longer than its line is the voice reading its
  // instructions aloud first (it happened), so it's thrown away and the line
  // recorded once more. A line to trim is cut to end on its tl; a take that
  // can't be cut plays as it is, once, and isn't kept. Resolves to
  // { blob, keep }, or null when no take was good.
  async function record(line, options) {
    await takeSlot();
    try {
      return await recordTakes(line, options);
    } finally {
      freeSlot();
    }
  }

  async function recordTakes(line, options) {
    const { createGeminiLiveVoicePreviewPlayer } = await import("../../utils/geminiLiveBridge.js");
    const signal = lifetime.signal;
    let uncut = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      signal.throwIfAborted();
      const player = await createGeminiLiveVoicePreviewPlayer({
        ...options, playbackContext: context, captureAudio: true, muted: true, signal,
      });
      const recorded = await player.finalize;
      const seconds = recorded && await clipSeconds(recorded);
      if (!seconds || takeIsTooLong(seconds, options.text)) continue;
      if (!line.trim) return { blob: recorded, keep: true };
      uncut ||= recorded;
      const trimmed = await trimRecording(recorded);
      if (trimmed) return { blob: trimmed, keep: true };
    }
    return uncut ? { blob: uncut, keep: false } : null;
  }

  // The line's clip: from memory, the shared cache, or a new recording, which
  // is kept and stored when it's good. Resolves to a Blob, or null.
  async function load(line, voice) {
    const options = optionsFor(line, voice);
    const url = await villageVoiceCacheUrl({ ...options, trim: line.trim, take: line.take }).catch(() => "");
    if (url && clips.has(url)) return clips.get(url).blob;
    if (url && loads.has(url)) return loads.get(url);
    const job = (async () => {
      const saved = url ? await readVillageVoiceClip(url, lifetime.signal) : null;
      if (saved) {
        clips.set(url, { blob: saved });
        return saved;
      }
      const take = await record(line, options);
      if (take?.keep && url) {
        const entry = { blob: take.blob, needsUpload: true };
        clips.set(url, entry);
        upload(url, entry);
      }
      return take?.blob ?? null;
    })().catch(() => null).finally(() => {
      if (loads.get(url) === job) loads.delete(url);
    });
    if (url) loads.set(url, job);
    return job;
  }

  return {
    unlock() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      context ||= new AudioCtx();
      if (context.state === "suspended") void context.resume().catch(() => {});
      const ready = [...waiting.values()];
      waiting.clear();
      for (const [line, voice] of ready) void load(line, voice);
    },
    async speak(line, voice, signal, onSpeechReady) {
      if (!context) return;
      if (context.state === "suspended") await context.resume();
      if (context.state !== "running") return;
      const blob = await untilAborted(load(line, voice), signal);
      if (!blob) return;
      const buffer = await context.decodeAudioData(await blob.arrayBuffer()).catch(() => null);
      signal.throwIfAborted();
      if (buffer) await playVillageVoiceClip(context, buffer, signal, onSpeechReady);
    },
    // Gets a line ready before it's spoken (fetched, or recorded silently), so
    // it plays at once when its turn comes. Before the first tap or key it
    // waits for one.
    prepare(line, voice) {
      if (!line) return;
      if (context) void load(line, voice);
      else waiting.set(`${voice}|${line.speaker}|${line.language || ""}|${line.say || line.text}`, [line, voice]);
    },
    destroy() {
      lifetime.abort();
      void context?.close().catch(() => {});
    },
  };
}
