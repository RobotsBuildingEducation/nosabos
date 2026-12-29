import { resolveGeminiLiveSessionVoices } from "./geminiLiveVoices.js";
import { normalizeVoicePersona } from "./voicePersonaPrompt.js";

// Conversations speaks with the learner's own Tutor voice for the language
// they are practicing. `voice` is the Gemini 4 Live voice; `classicVoice` is
// the one an older Live model uses if Gemini 4 can't connect.
export function resolveConversationVoices(progress = {}, targetLang = "") {
  return resolveGeminiLiveSessionVoices({
    voiceByLang: progress?.tutorVoiceByLang,
    classicVoice: progress?.tutorVoice || progress?.voice,
    targetLang,
  });
}

export function resolveConversationPersona(progress = {}, fallback = "") {
  return normalizeVoicePersona(
    progress?.tutorVoicePersona || progress?.voicePersona || fallback,
  );
}
