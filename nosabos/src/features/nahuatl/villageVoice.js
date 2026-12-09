import {
  getPracticeLanguageVoiceOptions,
  XOCHITL_GEMINI_LIVE_VOICE,
} from "../../utils/geminiLiveVoices.js";
import { encodeTTSWav } from "../../utils/ttsCacheAudio.js";
import {
  playVillageVoiceClip, readVillageVoiceClip, storeVillageVoiceClip, villageVoiceCacheUrl,
} from "./villageVoiceCache.js";
import { takeIsTooLong, trimFinalVowel } from "./villageVoiceTrim.js";

const VOICE_KEY = "nahuatl-village:voice";
// Part of each clip's cache key: changing it re-records every line.
const NAHUATL_DIRECTION = "You are speaking Nahuatl. Use Nahuatl pronunciation and say the line exactly as written. "
  + "Pronounce \"Piyali\" as \"pillali\".";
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
// The shared direction names "Piyali", and a voice once said "Piyali" before
// a line that doesn't have it. Lines without it can carry this instead (as
// `direction`); it's part of their clips' cache keys, so changing it
// re-records only them.
const LINE_ONLY_DIRECTION = "You are speaking Nahuatl. Use Nahuatl pronunciation. Say only the line exactly as "
  + "written: no greeting, and no other word before or after it.";
const mexicanVoices = getPracticeLanguageVoiceOptions("es");
const dogVoices = {
  female: mexicanVoices.find(({ type }) => type === "girl").value,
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

const xochitlLine = {
  speaker: "Xochitl",
  portrait: "xochitl",
  text: "Piyali!",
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
    // No `say`: this line's original recording is the approved one.
    text: "Piyali! Notoka Itskwintsin",
    voice: (choice) => dogVoices[choice],
    style: "A friendly, curious dog introducing himself.",
  },
  xochitlLine,
];

export const repeatGreeting = [
  { ...xochitlLine, text: "Piyali, Itskwintsin", say: "Piyali, itskuintsin" },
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
  + "stressed on KWEEN. Huitzilin: wee-TSEE-leen. The girl's nickname, Xochi, is written as it sounds: "
  + "SHO-chee, stressed on SHO. Náhuatl: NA-watl, only TWO syllables, "
  + "stressed on NA. It ends right after \"watl\": no vowel between the t and the l, so never na-wah-til or "
  + "na-wa-tul.";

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
// never practiced her Nahuatl).
export function xochitlNoteLines(lines, language) {
  return supportLines({
    speaker: "Xochitl",
    portrait: "xochitl",
    voice: () => XOCHITL_GEMINI_LIVE_VOICE,
    style: "A girl, sad and frustrated, close to tears, speaking softly to her dog.",
  }, lines, language);
}

// The dog reads the note to her in her own language: each line carries the
// Nahuatl it translates as `quote`, shown above it (not spoken).
export function dogTranslationLines(lines, quotes, language) {
  return supportLines({
    speaker: "Itskwintsin",
    portrait: "itskwintsin",
    voice: (choice) => dogVoices[choice],
    style: "A gentle, loyal dog reading a grandmother's note aloud to a sad girl, slowly and warmly.",
  }, lines, language).map((line, i) => ({
    ...line, quote: quotes[i],
  }));
}

// Then Xochitl thanks him, in her own language.
export function xochitlThanksLines(lines, language) {
  return supportLines({
    speaker: "Xochitl",
    portrait: "xochitl",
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

// The voice can't end a word on tl, but says "tla" well (Tlasokamati): it
// reads "ómitla" and trim cuts the final vowel off the recording, so the
// line ends on the tl's airy hiss. The trim's version is part of the clip's
// cache key.
export const xolotlGreeting = [
  {
    ...xolotlSpeaker,
    text: "Nikkwa omitl",
    say: "Nikkwa ómitla",
    trim: "final-vowel-v1",
    pronunciation: `${TL_SOUND} Read "ómitla" as Ó-mi-tla, stressed on the O. Its "tla" is the same airy "tla" `
      + "as at the start of \"Tlasokamati\", followed by a short, light \"a\".",
    style: "An ancient, gentle dog spirit who keeps the river of the dead, speaking slowly and warmly.",
  },
];

export const xolotlThanks = [
  {
    ...xolotlSpeaker,
    text: "Tlasokamati!",
    say: "Tlasokamati!",
    pronunciation: `${TL_SOUND} "Tlasokamati" starts with that airy tl: tla-so-ka-MA-ti.`,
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
    text: "Piyali, Itskwintsin.",
    say: "Piyali, Itskuintsin.",
    style: `${ABUELO_STYLE} Glad to see an old friend.`,
  },
  {
    speaker: "Itskwintsin",
    portrait: "itskwintsin",
    text: "¿Tiapismiki?",
    direction: LINE_ONLY_DIRECTION,
    voice: (choice) => dogVoices[choice],
    pronunciation: "Tiapismiki is ti-a-pis-MI-ki. It is a question: the voice rises at the end.",
    style: "A friendly, curious dog asking an old friend if he's hungry.",
  },
  {
    ...abueloSpeaker,
    text: "Kema, niapismiki.",
    direction: LINE_ONLY_DIRECTION,
    pronunciation: "Kema is KE-ma, and means yes. Niapismiki is ni-a-pis-MI-ki.",
    style: `${ABUELO_STYLE} He answers yes, he's very hungry, with a small, tired smile.`,
  },
];

export const abueloThanks = [
  {
    ...abueloSpeaker,
    text: "Tlasokamati, Itskwintsin.",
    say: "Tlasokamati, Itskuintsin.",
    direction: LINE_ONLY_DIRECTION,
    pronunciation: `${TL_SOUND} "Tlasokamati" starts with that airy tl: tla-so-ka-MA-ti.`,
    style: `${ABUELO_STYLE} Grateful.`,
  },
  {
    ...abueloSpeaker,
    text: "Nikilnamiki itlaxkal Huitzilin.",
    direction: LINE_ONLY_DIRECTION,
    pronunciation: `${TL_SOUND} Say it slowly: ni-kil-na-MI-ki i-TLASH-kal wi-TSI-lin. The x is "sh", and the tl `
      + "in itlaxkal is that airy tl, straight into the a.",
    style: `${ABUELO_STYLE} Quietly, remembering someone he misses.`,
  },
];

export const abueloRepeat = [abueloThanks[0]];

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
      personality: `${line.style} ${line.direction || NAHUATL_DIRECTION}`,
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
    const url = await villageVoiceCacheUrl({ ...options, trim: line.trim }).catch(() => "");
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
