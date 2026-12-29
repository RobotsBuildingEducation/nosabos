export const DEFAULT_GEMINI_LIVE_VOICE = "Vindemiatrix";
export const XOCHITL_GEMINI_LIVE_VOICE = "es-419-commercial-8";
// NahuaStory's grandmother: her own voice, never Xochitl's or the dog's.
export const HUITZILIN_GEMINI_LIVE_VOICE = "es-419-csagent-8";
// NahuaStory's dog when the player picks the female voice.
export const ITSKWINTSIN_FEMALE_GEMINI_LIVE_VOICE = "es-419-commercial-6";
export const YORUICHI_GEMINI_LIVE_VOICE = "ja-jp-storyteller-3";

// The game and story cast: one definition for every screen that speaks as
// them. `classicVoice` stands in when a session falls back to 3.1 / 3.8 Live.
export const CHARACTER_VOICES = {
  // Sheilfer
  hamster: {
    voice: "es-419-commercial-1",
    classicVoice: "Enceladus",
    personality:
      "the narrator of the app, a relaxed but confident male voice guiding the experience",
  },
  // Yoruichi
  "purple-girl": {
    voice: YORUICHI_GEMINI_LIVE_VOICE,
    classicVoice: "Vindemiatrix",
    personality: "a joyful woman with a Japanese accent, warm and enthusiastic",
  },
  // Jiraiya
  frog: {
    voice: "ja-jp-assistant-11",
    classicVoice: "Charon",
    personality:
      "an ancient male toad sage, wise and measured with a deep gravelly tone",
  },
  // Neko
  cat: {
    voice: "pt-br-assistant-1",
    classicVoice: "Zephyr",
    personality:
      "a sarcastic female cat humanoid, dry wit and playful disdain in every word",
  },
  yachiru: {
    voice: "ja-jp-assistant-8",
    classicVoice: "Zephyr",
    personality:
      "an adorable, bubbly companion with childlike energy, excitable, warm, and playful",
  },
};

// Classic preset voices: the only voices 3.1 / 3.8 Live can play. Used for
// practice languages without a mapped voice, and as same-gender stand-ins when
// a session falls back from Gemini 4 Live to an older model.
export const GEMINI_LIVE_VOICE_OPTIONS = [
  { value: "Vindemiatrix", label: "Naomi", type: "girl" },
  { value: "Enceladus", label: "John", type: "boy" },
  { value: "Zephyr", label: "Zephyr", type: "girl" },
  { value: "Charon", label: "Michael", type: "boy" },
];

const libraryVoice = (value, label, type, isDefault = false) =>
  isDefault ? { value, label, type, isDefault } : { value, label, type };

// Gemini 4 Live library voices, chosen per PRACTICE language. A voice native to
// the language being practiced pronounces it natively inside support-language
// teacher talk (its accent in the support language is fine). Learners pick one
// per language (progress.tutorVoiceByLang); until then they get the default,
// listed first. Personality comes from the learner's persona field.
export const PRACTICE_LANGUAGE_VOICES = {
  es: [
    libraryVoice("es-419-advisor-4", "Xochitl", "girl", true),
    libraryVoice("es-419-commercial-1", "Alonso", "boy"),
  ],
  en: [
    libraryVoice("en-us-knox", "Knox", "boy", true),
    libraryVoice("en-us-enya", "Naomi", "girl"),
  ],
  fr: [
    libraryVoice("fr-ca-advisor-4", "Marie", "girl", true),
    libraryVoice("fr-ca-advisor-3", "Jean", "boy"),
  ],
  de: [
    libraryVoice("de-de-advisor-10", "Johann", "boy", true),
    libraryVoice("de-de-advisor-3", "Clara", "girl"),
  ],
  it: [
    libraryVoice("it-it-advisor-2", "Giuseppe", "boy", true),
    libraryVoice("it-it-assistant-5", "Isabela", "girl"),
  ],
  pt: [
    libraryVoice("pt-br-assistant-1", "Iracema", "girl", true),
    libraryVoice("pt-br-advisor-9", "Paulo", "boy"),
  ],
  nl: [
    libraryVoice("nl-nl-assistant-1", "Bram", "boy", true),
    libraryVoice("nl-nl-advisor-3", "Sofie", "girl"),
  ],
  ru: [
    libraryVoice("ru-ru-concierge-1", "Alosha", "boy", true),
    libraryVoice("ru-ru-podcaster-1", "Katya", "girl"),
  ],
  pl: [
    libraryVoice("pl-pl-advisor-6", "Katarzyna", "girl", true),
    libraryVoice("pl-pl-concierge-5", "Andrzej", "boy"),
  ],
  el: [
    libraryVoice("el-gr-advisor-1", "Nikos", "boy", true),
    libraryVoice("el-gr-tutor-3", "Elena", "girl"),
  ],
  ga: [
    libraryVoice("en-ie-advisor-5", "Maeve", "girl", true),
    libraryVoice("en-ie-advisor-3", "Sean", "boy"),
  ],
  ja: [
    libraryVoice("ja-jp-assistant-8", "Hinata", "girl", true),
    libraryVoice("ja-jp-assistant-11", "Ichiro", "boy"),
  ],
};

const LEGACY_ALIASES = {
  // Spelling variants
  vindematrix: "Vindemiatrix",
  vindemeatrix: "Vindemiatrix",

  // OpenAI voice settings map to Naomi (Vindemiatrix)
  marin: "Vindemiatrix",
  cedar: "Vindemiatrix",
  alloy: "Vindemiatrix",
  echo: "Vindemiatrix",
  ash: "Vindemiatrix",
  ballad: "Vindemiatrix",
  coral: "Vindemiatrix",
  sage: "Vindemiatrix",
  shimmer: "Vindemiatrix",
  verse: "Vindemiatrix",

  // Previous Gemini nicknames / mappings
  trey: "Enceladus",
  sadachbia: "Enceladus",
  chloe: "Vindemiatrix",
  gacrux: "Vindemiatrix",
  david: "Charon",
  algenib: "Charon",
  puck: "Charon",
  fenrir: "Charon",
  kore: "Zephyr",
  aoede: "Zephyr",
};

const CLASSIC_VOICE_BY_KEY = new Map([
  ...GEMINI_LIVE_VOICE_OPTIONS.map((option) => [
    option.value.toLowerCase(),
    option.value,
  ]),
  ...GEMINI_LIVE_VOICE_OPTIONS.map((option) => [
    option.label.toLowerCase(),
    option.value,
  ]),
]);

const LIBRARY_VOICE_ALIASES = {
  knox: "en-us-knox",
  enya: "en-us-enya",
};

const LIBRARY_VOICE_BY_KEY = new Map(
  [
    ...Object.values(PRACTICE_LANGUAGE_VOICES).flat(),
    libraryVoice(XOCHITL_GEMINI_LIVE_VOICE, "Xochitl", "girl"),
    libraryVoice(HUITZILIN_GEMINI_LIVE_VOICE, "Huitzilin", "girl"),
    libraryVoice(ITSKWINTSIN_FEMALE_GEMINI_LIVE_VOICE, "Itskwintsin", "girl"),
    libraryVoice(YORUICHI_GEMINI_LIVE_VOICE, "Yoruichi", "girl"),
  ]
    .map((option) => [option.value.toLowerCase(), option]),
);

function voiceKey(voice) {
  return String(voice || "").trim().toLowerCase();
}

function libraryVoiceKey(voice) {
  const key = voiceKey(voice);
  return LIBRARY_VOICE_ALIASES[key] || key;
}

function practiceLanguageKey(targetLang) {
  return voiceKey(targetLang).split(/[-_]/)[0];
}

// The backup (classic) voice: what 3.1 / 3.8 Live speak with, and the only
// voice for practice languages without mapped voices. Classic names, labels
// and legacy settings map to a classic voice; anything else → Naomi.
export function normalizeClassicGeminiLiveVoice(voice) {
  const key = voiceKey(voice);
  if (LEGACY_ALIASES[key]) return LEGACY_ALIASES[key];
  return CLASSIC_VOICE_BY_KEY.get(key) || DEFAULT_GEMINI_LIVE_VOICE;
}

export function isGeminiLiveLibraryVoice(voice) {
  return LIBRARY_VOICE_BY_KEY.has(libraryVoiceKey(voice));
}

// Any voice a Live session may request: library voice IDs pass through.
export function normalizeGeminiLiveVoice(voice) {
  return (
    LIBRARY_VOICE_BY_KEY.get(libraryVoiceKey(voice))?.value ||
    normalizeClassicGeminiLiveVoice(voice)
  );
}

// Library voices exist only on Gemini 4 Live (3.1 / 3.8 have the classic 30).
export function geminiLiveModelSupportsLibraryVoices(model = "") {
  const id = voiceKey(model);
  return id.includes("gemini-4-live") && !id.includes("translate");
}

// The voice name to request from `model`: a fallback model that can't play
// library voices speaks with the learner's backup voice instead.
export function getGeminiLiveVoiceForModel(
  voice,
  model,
  classicVoice = DEFAULT_GEMINI_LIVE_VOICE,
) {
  const normalized = normalizeGeminiLiveVoice(voice);
  if (
    !isGeminiLiveLibraryVoice(normalized) ||
    geminiLiveModelSupportsLibraryVoices(model)
  ) {
    return normalized;
  }
  return normalizeClassicGeminiLiveVoice(classicVoice);
}

export function getPracticeLanguageVoiceOptions(targetLang) {
  return PRACTICE_LANGUAGE_VOICES[practiceLanguageKey(targetLang)] || [];
}

// The voices to offer while practicing targetLang on `model`: the language's
// Gemini 4 Live voices when the model can play them, else the classic four.
export function getGeminiLiveVoiceChoices(targetLang, model) {
  const library = getPracticeLanguageVoiceOptions(targetLang);
  return library.length && geminiLiveModelSupportsLibraryVoices(model)
    ? library
    : GEMINI_LIVE_VOICE_OPTIONS;
}

// The learner's Gemini 4 Live voice for targetLang: their saved pick for that
// language (voiceByLang = { es: "es-419-commercial-1", ... }), else the
// language's default. "" when the language has no mapped voices.
export function resolvePracticeLanguageVoice(voiceByLang, targetLang) {
  const options = getPracticeLanguageVoiceOptions(targetLang);
  if (!options.length) return "";
  const saved = libraryVoiceKey(voiceByLang?.[practiceLanguageKey(targetLang)]);
  return (
    options.find((option) => option.value.toLowerCase() === saved) ||
    options.find((option) => option.isDefault) ||
    options[0]
  ).value;
}

export function getPracticeLanguageVoiceOption(voiceByLang, targetLang) {
  const value = resolvePracticeLanguageVoice(voiceByLang, targetLang);
  return (
    getPracticeLanguageVoiceOptions(targetLang).find(
      (option) => option.value === value,
    ) || null
  );
}

// A voice of targetLang matching `name` (its label or ID), e.g. a spoken request.
export function findPracticeLanguageVoice(name, targetLang) {
  const key = voiceKey(name);
  if (!key) return null;
  const aliased = libraryVoiceKey(name);
  return (
    getPracticeLanguageVoiceOptions(targetLang).find(
      (option) =>
        option.value.toLowerCase() === aliased ||
        option.label.toLowerCase() === key,
    ) || null
  );
}

// Saved per-language picks, keeping only voices that belong to their language.
export function normalizePracticeLanguageVoices(voiceByLang) {
  const normalized = {};
  if (!voiceByLang || typeof voiceByLang !== "object") return normalized;
  for (const [lang, voice] of Object.entries(voiceByLang)) {
    const option = findPracticeLanguageVoice(voice, lang);
    if (option) normalized[practiceLanguageKey(lang)] = option.value;
  }
  return normalized;
}

// Voices for one Live session. `voice`: the practice language's Gemini 4 Live
// voice (the backup voice when the language has none). `classicVoice`: the
// backup voice 3.1 / 3.8 use if Gemini 4 Live can't connect (default Naomi).
export function resolveGeminiLiveSessionVoices({
  voiceByLang = null,
  classicVoice = DEFAULT_GEMINI_LIVE_VOICE,
  targetLang = "",
} = {}) {
  const backup = normalizeClassicGeminiLiveVoice(classicVoice);
  return {
    voice: resolvePracticeLanguageVoice(voiceByLang, targetLang) || backup,
    classicVoice: backup,
  };
}

// Voices for one spoken line (speaker buttons, stories, game characters):
// a cast member's own, else the Gemini voice asked for, else the learner's
// tutor voice for targetLang. OpenAI names left in older settings and calls
// ("ash", "marin") count as no request.
export function resolveGeminiTTSVoice({
  voice = "",
  characterId = "",
  targetLang = "",
  progress = null,
} = {}) {
  const character = CHARACTER_VOICES[characterId];
  if (character) {
    return { voice: character.voice, classicVoice: character.classicVoice };
  }
  const learner = resolveGeminiLiveSessionVoices({
    voiceByLang: progress?.tutorVoiceByLang,
    classicVoice: progress?.tutorVoice || progress?.voice,
    targetLang,
  });
  const library = LIBRARY_VOICE_BY_KEY.get(libraryVoiceKey(voice));
  if (library && library.value !== learner.voice) {
    const castMember = Object.values(CHARACTER_VOICES).find(
      (entry) => entry.voice === library.value,
    );
    return {
      voice: library.value,
      classicVoice:
        castMember?.classicVoice || classicVoicesOfType(library.type)[0],
    };
  }
  const classic = library ? "" : CLASSIC_VOICE_BY_KEY.get(voiceKey(voice));
  return classic ? { voice: classic, classicVoice: classic } : learner;
}

function classicVoicesOfType(type) {
  return GEMINI_LIVE_VOICE_OPTIONS.filter((option) => option.type === type).map(
    (option) => option.value,
  );
}

// Voices for story characters outside the cast: the native one for the
// language being practiced first, then the classic voices of that gender.
export function getStoryVoicePool(gender, targetLang) {
  const type = gender === "female" ? "girl" : "boy";
  return [
    ...getPracticeLanguageVoiceOptions(targetLang)
      .filter((option) => option.type === type)
      .map((option) => option.value),
    ...classicVoicesOfType(type),
  ];
}

export function getGeminiLiveVoiceOption(voice) {
  const normalized = normalizeClassicGeminiLiveVoice(voice);
  return (
    GEMINI_LIVE_VOICE_OPTIONS.find((option) => option.value === normalized) ||
    GEMINI_LIVE_VOICE_OPTIONS[0]
  );
}
