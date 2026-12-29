import {
  geminiLiveModelSupportsLibraryVoices,
  getPracticeLanguageVoiceOption,
  getPracticeLanguageVoiceOptions,
  normalizeGeminiLiveVoice,
  normalizePracticeLanguageVoices,
  resolvePracticeLanguageVoice,
} from "./geminiLiveVoices";
import { getActiveGeminiLiveModel } from "./geminiLiveBridge";
import {
  getTutorVoiceOption,
  getTutorVoiceOptions,
  getTutorVoicePreviewProvider,
  isOpenAITutorProvider,
  normalizeTutorVoice,
} from "./tutorRealtime";

// The voice picker offers the voices of the model sessions are on: the
// practice language's Gemini 4 Live voices (saved per language), or the
// classic voices (progress.tutorVoice, default Naomi) when sessions run on
// 3.1 / 3.8 — e.g. after Gemini 4 Live failed to connect. Sessions always get
// both and use whichever their model can play.
export const usesPracticeLanguageVoices = (targetLang) =>
  !isOpenAITutorProvider() &&
  getPracticeLanguageVoiceOptions(targetLang).length > 0 &&
  geminiLiveModelSupportsLibraryVoices(getActiveGeminiLiveModel());

// What VoicePreferenceField needs to show the learner's voice for targetLang,
// in Settings and in onboarding.
export function tutorVoicePickerProps({ targetLang, voiceByLang, tutorVoice }) {
  const previewProvider = getTutorVoicePreviewProvider();
  if (!usesPracticeLanguageVoices(targetLang)) {
    return {
      voice: tutorVoice,
      voiceOptions: getTutorVoiceOptions(),
      normalizeVoice: normalizeTutorVoice,
      getVoiceOption: getTutorVoiceOption,
      previewProvider,
    };
  }
  return {
    voice: resolvePracticeLanguageVoice(voiceByLang, targetLang),
    voiceOptions: getPracticeLanguageVoiceOptions(targetLang),
    normalizeVoice: normalizeGeminiLiveVoice,
    getVoiceOption: (value) =>
      getPracticeLanguageVoiceOption({ [targetLang]: value }, targetLang),
    previewProvider,
  };
}

// The progress field a picked voice is saved in: for this practice language
// only, or as the classic voice shared by all of them.
export function tutorVoicePick(targetLang, voice) {
  return usesPracticeLanguageVoices(targetLang)
    ? {
        tutorVoiceByLang: normalizePracticeLanguageVoices({
          [targetLang]: voice,
        }),
      }
    : { tutorVoice: normalizeTutorVoice(voice) };
}
