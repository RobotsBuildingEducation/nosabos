// The voice picker on the first onboarding step, and the title of the second.
export const ONBOARDING_STEPS_COPY = {
  en: {
    voiceTitle: "Tutor Voice",
    voiceDescription: "Pick a voice to hear it.",
    detailsTitle: "Make it yours",
  },
  es: {
    voiceTitle: "Voz del Tutor",
    voiceDescription: "Elige una voz para escucharla.",
    detailsTitle: "Hazlo tuyo",
  },
  pt: {
    voiceTitle: "Voz do Tutor",
    voiceDescription: "Escolha uma voz para ouvi-la.",
    detailsTitle: "Deixe do seu jeito",
  },
  it: {
    voiceTitle: "Voce del Tutor",
    voiceDescription: "Scegli una voce per ascoltarla.",
    detailsTitle: "Rendilo tuo",
  },
  fr: {
    voiceTitle: "Voix du tuteur",
    voiceDescription: "Choisis une voix pour l’écouter.",
    detailsTitle: "À ta façon",
  },
  de: {
    voiceTitle: "Stimme des Tutors",
    voiceDescription: "Wähle eine Stimme, um sie zu hören.",
    detailsTitle: "Ganz auf dich abgestimmt",
  },
  ja: {
    voiceTitle: "チューターの声",
    voiceDescription: "声を選ぶと試聴できます。",
    detailsTitle: "あなたに合わせよう",
  },
  hi: {
    voiceTitle: "ट्यूटर की आवाज़",
    voiceDescription: "कोई आवाज़ चुनें और उसे सुनें।",
    detailsTitle: "इसे अपने हिसाब से बनाएँ",
  },
  ar: {
    voiceTitle: "صوت المعلّم",
    voiceDescription: "اختار صوت عشان تسمعه.",
    detailsTitle: "خلّيها على ذوقك",
  },
  zh: {
    voiceTitle: "导师声音",
    voiceDescription: "选择一个声音即可试听。",
    detailsTitle: "打造你的专属学习",
  },
};

export const onboardingStepsCopy = (lang) =>
  ONBOARDING_STEPS_COPY[lang] || ONBOARDING_STEPS_COPY.en;
