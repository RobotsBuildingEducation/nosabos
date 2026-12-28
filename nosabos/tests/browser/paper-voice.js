// The voice and the ear of the test page: the app's own, used the way the live
// game uses them (speakNPCText and useSpeechPractice in RPGGame/index.jsx).
import { getCharacterPersonality, getCharacterVoice, getTTSPlayer, primeTTSAudio, startTTSPlayback, TTS_LANG_TAG } from "/src/utils/tts.js";
import { extractSpokenDialogue } from "/src/utils/dialogueFormatting.js";
export { listen } from "./paper-ear.js";

export const silent = false;
// What the app calls them
const CAST = { yachiru: "yachiru", yoruichi: "purple-girl", neko: "cat", jiraiya: "frog", sheilfer: "hamster" };
let turn = 0, player = null;
addEventListener("click", () => primeTTSAudio(), true);

function hush() {
  turn++;
  try { player?.audio?.pause(); } catch { /* It had already stopped */ }
  try { player?.cleanup?.(); } catch { /* The same */ }
  player = null;
}
// `who` says it, or the learner's own tutor. `done(false)`: it never made a sound
export function speak(text, { who, done } = {}) {
  hush();
  const clean = text && extractSpokenDialogue(text), id = CAST[who], mine = turn;
  if (!clean) return false;
  (async () => {
    let heard = false;
    try {
      const line = await getTTSPlayer({ text: clean, voice: id ? getCharacterVoice(id) : undefined, personality: id ? getCharacterPersonality(id) : undefined, langTag: TTS_LANG_TAG.es });
      if (mine !== turn) return line.cleanup?.();
      player = line;
      const over = new Promise((resolve) => { for (const type of ["ended", "error"]) line.audio.addEventListener(type, resolve, { once: true }); });
      await line.ready;
      heard = await startTTSPlayback(line);
      if (heard) await over;
    } catch { /* Then it has to be read */ }
    if (mine === turn) done?.(heard);
  })();
  return true;
}
