// Pure static TTS voice constants and helpers with zero runtime side effects
// (no Firebase, WebRTC, or DOM listeners), safe to import on cold boot.

export const DEFAULT_TTS_VOICE = "ash";

// Voices supported by BOTH TTS API and Realtime API
// Note: fable, onyx, nova are TTS-only and NOT supported by Realtime API
export const SUPPORTED_TTS_VOICES = new Set([
  "alloy",
  "echo",
  "shimmer",
  "coral",
  "verse",
  "ballad",
  "ash",
  "sage",
  "marin",
  "cedar",
]);

export const TTS_VOICE_OPTIONS = [
  { value: "alloy", type: "boy", description: "Balanced and neutral" },
  { value: "coral", type: "girl", description: "Bright and friendly" },
  { value: "ash", type: "boy", description: "Calm and steady" },
  { value: "shimmer", type: "girl", description: "Soft and upbeat" },
  { value: "ballad", type: "boy", description: "Smooth and dramatic" },
  { value: "sage", type: "girl", description: "Warm and composed" },
  { value: "cedar", type: "boy", description: "Deep and grounded" },
  { value: "marin", type: "girl", description: "Cheerful and warm" },
  { value: "echo", type: "boy", description: "Crisp and energetic" },
  { value: "verse", type: "boy", description: "Expressive and clear" },
];

export function normalizeTTSVoice(voice) {
  return SUPPORTED_TTS_VOICES.has(voice) ? voice : DEFAULT_TTS_VOICE;
}

export function getTTSVoiceOption(voice) {
  const normalized = normalizeTTSVoice(voice);
  return (
    TTS_VOICE_OPTIONS.find((option) => option.value === normalized) ||
    TTS_VOICE_OPTIONS[0]
  );
}
