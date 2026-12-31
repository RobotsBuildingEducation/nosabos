// The voice picker on the first onboarding step, and the title of the second.
export const ONBOARDING_STEPS_COPY = {
  en: {
    voiceTitle: "Tutor Voice",
    voiceDescription: "Pick a voice to hear it.",
    detailsTitle: "Set Your Goal",
  },
  es: {
    voiceTitle: "Voz del Tutor",
    voiceDescription: "Elige una voz para escucharla.",
    detailsTitle: "Define tu meta",
  },
  pt: {
    voiceTitle: "Voz do Tutor",
    voiceDescription: "Escolha uma voz para ouvi-la.",
    detailsTitle: "Defina sua meta",
  },
  it: {
    voiceTitle: "Voce del Tutor",
    voiceDescription: "Scegli una voce per ascoltarla.",
    detailsTitle: "Fissa il tuo obiettivo",
  },
  fr: {
    voiceTitle: "Voix du tuteur",
    voiceDescription: "Choisis une voix pour l’écouter.",
    detailsTitle: "Fixe ton objectif",
  },
  de: {
    voiceTitle: "Stimme des Tutors",
    voiceDescription: "Wähle eine Stimme, um sie zu hören.",
    detailsTitle: "Lege dein Ziel fest",
  },
  ja: {
    voiceTitle: "チューターの声",
    voiceDescription: "声を選ぶと試聴できます。",
    detailsTitle: "目標を決めよう",
  },
  hi: {
    voiceTitle: "ट्यूटर की आवाज़",
    voiceDescription: "कोई आवाज़ चुनें और उसे सुनें।",
    detailsTitle: "अपना लक्ष्य तय करें",
  },
  ar: {
    voiceTitle: "صوت المعلّم",
    voiceDescription: "اختار صوت عشان تسمعه.",
    detailsTitle: "حدّد هدفك",
  },
  zh: {
    voiceTitle: "导师声音",
    voiceDescription: "选择一个声音即可试听。",
    detailsTitle: "设定你的目标",
  },
};

export const onboardingStepsCopy = (lang) =>
  ONBOARDING_STEPS_COPY[lang] || ONBOARDING_STEPS_COPY.en;
