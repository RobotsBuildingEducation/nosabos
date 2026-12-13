// Default tutor personalities shipped before 2026-12-01, when the default
// became "friendly, helpful and professional". A learner whose saved persona
// is still one of these never customized it, so it keeps counting as the
// default: it follows support-language switches and upgrades to the current
// wording.
export const LEGACY_DEFAULT_PERSONAS = [
  "A friendly and helpful assistant",
  "Un asistente amable y servicial.",
  "Um assistente amigável e prestativo",
  "Un assistente amichevole e disponibile",
  "Un assistant amical et serviable",
  "Ein freundlicher und hilfreicher Assistent",
  "親切でフレンドリーなアシスタント",
  "एक मित्रवत और सहायक सहायक",
  "مساعد ودود ومفيد",
  "友好且乐于助人的助手",
];

const normalize = (value) =>
  String(value || "")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.!]+$/g, "")
    .toLocaleLowerCase();

const LEGACY_NORMALIZED = new Set(LEGACY_DEFAULT_PERSONAS.map(normalize));

export function isLegacyDefaultPersona(value) {
  const normalized = normalize(value);
  return Boolean(normalized) && LEGACY_NORMALIZED.has(normalized);
}
