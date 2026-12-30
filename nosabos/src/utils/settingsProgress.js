// The parts of `progress` a settings save may write. XP totals and everything
// else in there belong to the code that earns them: writing this screen's copy
// back could undo XP earned a moment ago or on another device.
const SETTINGS_FIELDS = [
  "level",
  "supportLang",
  "targetLang",
  "voice",
  "tutorVoice",
  "tutorVoiceByLang",
  "tutorVoicePersona",
  "showTranslations",
  "pauseMs",
  "helpRequest",
  "practicePronunciation",
];

export function pickSettingsProgress(progress = {}) {
  return Object.fromEntries(
    SETTINGS_FIELDS.filter((field) => progress[field] !== undefined).map(
      (field) => [field, progress[field]],
    ),
  );
}
