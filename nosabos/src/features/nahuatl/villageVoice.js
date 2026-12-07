import {
  getPracticeLanguageVoiceOptions,
  XOCHITL_GEMINI_LIVE_VOICE,
} from "../../utils/geminiLiveVoices.js";
import { encodeTTSWav } from "../../utils/ttsCacheAudio.js";
import {
  playVillageVoiceClip, readVillageVoiceClip, storeVillageVoiceClip, villageVoiceCacheUrl,
} from "./villageVoiceCache.js";
import { trimFinalVowel } from "./villageVoiceTrim.js";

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

export const greeting = [
  {
    speaker: "Itskwintsin",
    portrait: "itskwintsin",
    text: "Piyali! Notoka Itskwintsin",
    voice: (choice) => dogVoices[choice],
    style: "A friendly, curious dog introducing himself.",
  },
  xochitlLine,
];

export const repeatGreeting = [
  { ...xochitlLine, text: "Piyali, itskuintsin" },
];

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
    text: "Piyali, Itskuintsin.",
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
    text: "Tlasokamati, Itskuintsin.",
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

export function createVillageVoice() {
  let context;
  const clips = new Map();

  function upload(url, entry) {
    if (!entry.needsUpload || entry.uploading) return;
    entry.uploading = true;
    void storeVillageVoiceClip(url, entry.blob).then((stored) => {
      entry.needsUpload = !stored;
      entry.uploading = false;
      if (stored === "already-cached" && clips.get(url) === entry) clips.delete(url);
    });
  }

  return {
    unlock() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      context ||= new AudioCtx();
      if (context.state === "suspended") void context.resume().catch(() => {});
    },
    async speak(line, voice, signal, onSpeechReady) {
      if (!context) return;
      if (context.state === "suspended") await context.resume();
      if (context.state !== "running") return;
      const options = {
        text: line.say || line.text,
        voice: line.voice(voice),
        personality: `${line.style} ${line.direction || NAHUATL_DIRECTION}`,
        language: "Nahuatl",
        model: "gemini-4-live",
        ...(line.pronunciation ? { pronunciation: line.pronunciation } : {}),
      };
      const url = await villageVoiceCacheUrl({ ...options, trim: line.trim }).catch(() => "");
      signal.throwIfAborted();

      const localClip = clips.get(url);
      const blob = localClip?.blob ?? await readVillageVoiceClip(url, signal);
      if (blob) {
        const buffer = await context.decodeAudioData(await blob.arrayBuffer()).catch(() => null);
        signal.throwIfAborted();
        if (buffer) {
          const entry = localClip || { blob };
          clips.set(url, entry);
          upload(url, entry);
          await playVillageVoiceClip(context, buffer, signal, onSpeechReady);
          return;
        }
      }

      const { createGeminiLiveVoicePreviewPlayer } = await import("../../utils/geminiLiveBridge.js");
      signal.throwIfAborted();

      // A line to trim is recorded silently, cut, then played. A take that
      // can't be cut is tried once more; failing that it plays as it is,
      // and isn't kept.
      if (line.trim) {
        let recorded = null;
        let trimmed = null;
        for (let attempt = 0; attempt < 2 && !trimmed; attempt++) {
          const player = await createGeminiLiveVoicePreviewPlayer({
            ...options, playbackContext: context, captureAudio: true, muted: true, signal,
          });
          recorded = await player.finalize;
          signal.throwIfAborted();
          trimmed = recorded && await trimRecording(recorded);
          signal.throwIfAborted();
        }
        const clip = trimmed || recorded;
        const buffer = clip && await context.decodeAudioData(await clip.arrayBuffer()).catch(() => null);
        signal.throwIfAborted();
        if (!buffer) return;
        if (trimmed && url) {
          const entry = { blob: trimmed, needsUpload: true };
          clips.set(url, entry);
          upload(url, entry);
        }
        await playVillageVoiceClip(context, buffer, signal, onSpeechReady);
        return;
      }

      const player = await createGeminiLiveVoicePreviewPlayer({
        ...options,
        playbackContext: context,
        captureAudio: Boolean(url),
        signal,
      });
      await player.ready;
      signal.throwIfAborted();
      onSpeechReady();
      const recorded = await player.finalize;
      if (recorded && !signal.aborted) {
        const entry = { blob: recorded, needsUpload: true };
        clips.set(url, entry);
        upload(url, entry);
      }
    },
    destroy() {
      void context?.close().catch(() => {});
    },
  };
}
