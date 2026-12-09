import { getVillageIntroCopy } from "./villageIntroCopy.js";
import { letterLessonCopy } from "./villageLetterCopy.js";

// Quest four: Huitzilin's note. Xochitl speaks the player's support language
// (she's a heritage speaker who never practiced) and can't read the note,
// which is in Nahuatl. The dog translates it for her line by line
// (`translation`, one per note line), and she thanks him in her own
// language (`thanks`). Names stay in Latin script in every
// language, so the voice says them the Nahuatl way.
const noteCopy = {
  en: {
    quest: "Huitzilin’s note", learn: "Read the note",
    xochitl: [
      "Itskwintsin… my grandmother Huitzilin left me a note.",
      "But I can’t read it. I never practiced my Nahuatl.",
    ],
    translate: "Translate for Xochitl",
    translation: [
      "Let your sorrow inspire you.",
      "The best way to preserve is to grow.",
      "I love you, Xochi.",
    ],
    thanks: "Thank you, Itskwintsin. You are truly a blessing in my life.",
  },
  es: {
    quest: "La nota de Huitzilin", learn: "Leer la nota",
    xochitl: [
      "Itskwintsin… mi abuela Huitzilin me dejó una nota.",
      "Pero no la puedo leer. Nunca practiqué mi náhuatl.",
    ],
    translate: "Traducir para Xochitl",
    translation: [
      "Deja que tu tristeza te inspire.",
      "La mejor manera de preservar es crecer.",
      "Te quiero, Xochi.",
    ],
    thanks: "Gracias, Itskwintsin. De verdad eres una bendición en mi vida.",
  },
  pt: {
    quest: "O bilhete de Huitzilin", learn: "Ler o bilhete",
    xochitl: [
      "Itskwintsin… minha avó Huitzilin me deixou um bilhete.",
      "Mas eu não consigo ler. Nunca pratiquei meu náuatle.",
    ],
    translate: "Traduzir para Xochitl",
    translation: [
      "Deixe a sua tristeza te inspirar.",
      "A melhor maneira de preservar é crescer.",
      "Eu te amo, Xochi.",
    ],
    thanks: "Obrigada, Itskwintsin. Você é mesmo uma bênção na minha vida.",
  },
  it: {
    quest: "Il biglietto di Huitzilin", learn: "Leggi il biglietto",
    xochitl: [
      "Itskwintsin… mia nonna Huitzilin mi ha lasciato un biglietto.",
      "Ma non riesco a leggerlo. Non ho mai fatto pratica con il mio nahuatl.",
    ],
    translate: "Traduci per Xochitl",
    translation: [
      "Lascia che il tuo dolore ti ispiri.",
      "Il modo migliore per preservare è crescere.",
      "Ti voglio bene, Xochi.",
    ],
    thanks: "Grazie, Itskwintsin. Sei davvero una benedizione nella mia vita.",
  },
  fr: {
    quest: "Le mot de Huitzilin", learn: "Lire le mot",
    xochitl: [
      "Itskwintsin… ma grand-mère Huitzilin m’a laissé un mot.",
      "Mais je n’arrive pas à le lire. Je n’ai jamais pratiqué mon nahuatl.",
    ],
    translate: "Traduire pour Xochitl",
    translation: [
      "Laisse ton chagrin t’inspirer.",
      "La meilleure façon de préserver, c’est de grandir.",
      "Je t’aime, Xochi.",
    ],
    thanks: "Merci, Itskwintsin. Tu es vraiment une bénédiction dans ma vie.",
  },
  de: {
    quest: "Huitzilins Nachricht", learn: "Nachricht lesen",
    xochitl: [
      "Itskwintsin… meine Oma Huitzilin hat mir eine Nachricht hinterlassen.",
      "Aber ich kann sie nicht lesen. Ich habe mein Nahuatl nie geübt.",
    ],
    translate: "Für Xochitl übersetzen",
    translation: [
      "Lass dich von deiner Trauer inspirieren.",
      "Am besten bewahrt man etwas, indem man wächst.",
      "Ich hab dich lieb, Xochi.",
    ],
    thanks: "Danke, Itskwintsin. Du bist wirklich ein Segen in meinem Leben.",
  },
  ja: {
    quest: "Huitzilin の手紙", learn: "手紙を読む",
    xochitl: [
      "Itskwintsin… おばあちゃんの Huitzilin が、わたしに手紙を残してくれたの。",
      "でも、読めないの。ナワトル語を練習してこなかったから。",
    ],
    translate: "Xochitl のために訳す",
    translation: [
      "悲しみを、あなたを動かす力にしなさい。",
      "守るためのいちばんの方法は、成長すること。",
      "愛しているよ、Xochi。",
    ],
    thanks: "ありがとう、Itskwintsin。あなたは本当に、わたしの人生の恵みだよ。",
  },
  hi: {
    quest: "Huitzilin की चिट्ठी", learn: "चिट्ठी पढ़ें",
    xochitl: [
      "Itskwintsin… मेरी दादी Huitzilin मेरे लिए एक चिट्ठी छोड़ गई हैं।",
      "पर मैं उसे पढ़ नहीं पाती। मैंने कभी अपनी नाहुआत्ल भाषा का अभ्यास नहीं किया।",
    ],
    translate: "Xochitl के लिए अनुवाद करें",
    translation: [
      "अपने दुख को अपनी प्रेरणा बनने दो।",
      "सहेजने का सबसे अच्छा तरीका है आगे बढ़ना।",
      "मैं तुमसे प्यार करती हूँ, Xochi।",
    ],
    thanks: "धन्यवाद, Itskwintsin। तुम सच में मेरी ज़िंदगी में एक वरदान हो।",
  },
  ar: {
    quest: "رسالة Huitzilin", learn: "اقرأ الرسالة",
    xochitl: [
      "Itskwintsin… جدّتي Huitzilin تركت لي رسالة.",
      "لكنني لا أستطيع قراءتها. لم أتدرّب قطّ على لغتي، الناواتل.",
    ],
    translate: "ترجِم لـ Xochitl",
    translation: [
      "دعي حزنكِ يُلهمكِ.",
      "أفضل طريقة للحفاظ هي أن تكبري.",
      "أحبّكِ يا Xochi.",
    ],
    thanks: "شكرًا يا Itskwintsin. أنت حقًّا نعمة في حياتي.",
  },
  zh: {
    quest: "Huitzilin 的字条", learn: "读字条",
    xochitl: [
      "Itskwintsin……我的奶奶 Huitzilin 给我留了一张字条。",
      "可是我看不懂。我从来没有练习过我的纳瓦特尔语。",
    ],
    translate: "为 Xochitl 翻译",
    translation: [
      "让你的悲伤激励你。",
      "最好的守护方式，就是成长。",
      "我爱你，Xochi。",
    ],
    thanks: "谢谢你，Itskwintsin。你真的是我生命中的福气。",
  },
};

export function getVillageNoteCopy(language) {
  const { started, completed, word, morphemes, means, alternateSpellings } = getVillageIntroCopy(language);
  return {
    started, completed, word, morphemes, means, alternateSpellings,
    ...(letterLessonCopy[language] || letterLessonCopy.en),
    ...(noteCopy[language] || noteCopy.en),
  };
}

// Huitzilin's note, in Nahuatl only; `translation` above is what it says.
// Wording from the user (2026-12-09), pending a speaker check:
//   Ma motlaokol mitsyolewa;                   May your sorrow move (raise) your heart;
//   okachi kwalli tikpiyas intla timoskaltis.  you will keep it best if you grow.
//   Nimitstlasotla, Xochi.                     I love you, Xochi.
// Standardized modern spelling: kw (as in nikkwa), double ll (as in tlaxkalli,
// tlaokolli), and tlaso‑ as Weyitatah's lesson teaches it in Tlasokamati. It's
// signed with a hummingbird, her name written as a picture.
export const huitzilinNote = [
  "Ma motlaokol mitsyolewa;",
  "okachi kwalli tikpiyas intla timoskaltis.",
  "Nimitstlasotla, Xochi.",
];
