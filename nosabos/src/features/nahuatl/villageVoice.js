import {
  getPracticeLanguageVoiceOptions,
  XOCHITL_GEMINI_LIVE_VOICE,
} from "../../utils/geminiLiveVoices.js";
import {
  playVillageVoiceClip, readVillageVoiceClip, storeVillageVoiceClip, villageVoiceCacheUrl,
} from "./villageVoiceCache.js";

const VOICE_KEY = "nahuatl-village:voice";
// Part of each clip's cache key: changing it re-records every line.
const NAHUATL_DIRECTION = "You are speaking Nahuatl. Use Nahuatl pronunciation and say the line exactly as written. "
  + "Pronounce \"Piyali\" as \"pillali\".";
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

// Xolotl, the dog who keeps the river in Mictlan.
const xolotlLine = {
  speaker: "Xolotl",
  portrait: "xolotl",
  text: "Niomikwa",
  voice: () => dogVoices.male,
  style: "An ancient, gentle dog spirit who keeps the river of the dead, speaking slowly and warmly.",
};

export const xolotlGreeting = [xolotlLine];

export const xolotlThanks = [
  { ...xolotlLine, text: "Tlasokamati!", style: "An ancient dog spirit, delighted and grateful to be given a bone." },
];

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
        text: line.text,
        voice: line.voice(voice),
        personality: `${line.style} ${NAHUATL_DIRECTION}`,
        language: "Nahuatl",
        model: "gemini-4-live",
      };
      const url = await villageVoiceCacheUrl(options).catch(() => "");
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
