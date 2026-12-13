import { getVillageIntroCopy } from "./villageIntroCopy.js";
import { letterLessonCopy } from "./villageLetterCopy.js";

// Quest four: Huitzilin's note. Xochitl speaks the player's support language
// and recognizes some words in the note,
// which is in Nahuatl. The dog translates it for her line by line
// (`translation`, one per note line), and she thanks him in her own
// language (`thanks`). Names stay in Latin script in every
// language, so the voice says them the Nahuatl way.
const noteCopy = {
  en: {
    quest: "Huitzilin’s note", learn: "Read the note",
    xochitl: [
      "Itskwintsin… my grandmother Huitzilin left me a note.",
      "I know some of these words. I can’t read the whole thing yet.",
    ],
    translate: "Translate for Xochitl",
    translation: [
      "Let your sorrow inspire you.",
      "The best way to preserve is to grow.",
      "I love you, Xochi.",
    ],
    thanks: "Thank you, Itskwintsin. That last line sounds just like her.",
  },
  es: {
    quest: "La nota de Huitzilin", learn: "Leer la nota",
    xochitl: [
      "Itskwintsin… mi abuela Huitzilin me dejó una nota.",
      "Reconozco algunas palabras. Todavía no puedo leerla toda.",
    ],
    translate: "Traducir para Xochitl",
    translation: [
      "Deja que tu tristeza te inspire.",
      "La mejor manera de preservar es crecer.",
      "Te quiero, Xochi.",
    ],
    thanks: "Gracias, Itskwintsin. Esa última frase… así hablaba ella.",
  },
  pt: {
    quest: "O bilhete de Huitzilin", learn: "Ler o bilhete",
    xochitl: [
      "Itskwintsin… minha avó Huitzilin me deixou um bilhete.",
      "Conheço algumas palavras. Ainda não consigo ler tudo.",
    ],
    translate: "Traduzir para Xochitl",
    translation: [
      "Deixe a sua tristeza te inspirar.",
      "A melhor maneira de preservar é crescer.",
      "Eu te amo, Xochi.",
    ],
    thanks: "Obrigada, Itskwintsin. Essa última frase é a cara dela.",
  },
  it: {
    quest: "Il biglietto di Huitzilin", learn: "Leggi il biglietto",
    xochitl: [
      "Itskwintsin… mia nonna Huitzilin mi ha lasciato un biglietto.",
      "Riconosco alcune parole. Non riesco ancora a leggerla tutta.",
    ],
    translate: "Traduci per Xochitl",
    translation: [
      "Lascia che il tuo dolore ti ispiri.",
      "Il modo migliore per preservare è crescere.",
      "Ti voglio bene, Xochi.",
    ],
    thanks: "Grazie, Itskwintsin. Quell’ultima frase è proprio da lei.",
  },
  fr: {
    quest: "Le mot de Huitzilin", learn: "Lire le mot",
    xochitl: [
      "Itskwintsin… ma grand-mère Huitzilin m’a laissé un mot.",
      "Je reconnais quelques mots. Je n’arrive pas encore à tout lire.",
    ],
    translate: "Traduire pour Xochitl",
    translation: [
      "Laisse ton chagrin t’inspirer.",
      "La meilleure façon de préserver, c’est de grandir.",
      "Je t’aime, Xochi.",
    ],
    thanks: "Merci, Itskwintsin. Cette dernière phrase, c’est tout elle.",
  },
  de: {
    quest: "Huitzilins Nachricht", learn: "Nachricht lesen",
    xochitl: [
      "Itskwintsin… meine Oma Huitzilin hat mir eine Nachricht hinterlassen.",
      "Ein paar Wörter kenne ich. Ich kann aber noch nicht alles lesen.",
    ],
    translate: "Für Xochitl übersetzen",
    translation: [
      "Lass dich von deiner Trauer inspirieren.",
      "Am besten bewahrt man etwas, indem man wächst.",
      "Ich hab dich lieb, Xochi.",
    ],
    thanks: "Danke, Itskwintsin. Der letzte Satz klingt genau wie sie.",
  },
  ja: {
    quest: "Huitzilin の手紙", learn: "手紙を読む",
    xochitl: [
      "Itskwintsin… おばあちゃんの Huitzilin が、わたしに手紙を残してくれたの。",
      "知ってる言葉もあるよ。まだ全部は読めないの。",
    ],
    translate: "Xochitl のために訳す",
    translation: [
      "悲しみを、あなたを動かす力にしなさい。",
      "守るためのいちばんの方法は、成長すること。",
      "愛しているよ、Xochi。",
    ],
    thanks: "ありがとう、Itskwintsin。最後の一言、おばあちゃんらしいね。",
  },
  hi: {
    quest: "Huitzilin की चिट्ठी", learn: "चिट्ठी पढ़ें",
    xochitl: [
      "Itskwintsin… मेरी दादी Huitzilin मेरे लिए एक चिट्ठी छोड़ गई हैं।",
      "कुछ शब्द पहचानती हूँ। अभी पूरी चिट्ठी नहीं पढ़ पाती।",
    ],
    translate: "Xochitl के लिए अनुवाद करें",
    translation: [
      "अपने दुख को अपनी प्रेरणा बनने दो।",
      "सहेजने का सबसे अच्छा तरीका है आगे बढ़ना।",
      "मैं तुमसे प्यार करती हूँ, Xochi।",
    ],
    thanks: "शुक्रिया, Itskwintsin। आख़िरी बात तो बिल्कुल उन्हीं जैसी है।",
  },
  ar: {
    quest: "رسالة ‎Huitzilin‎", learn: "اقرا الرسالة",
    xochitl: [
      "‎Itskwintsin‎… جدّتي ‎Huitzilin‎ سابتلي رسالة.",
      "أعرف بعض الكلمات. لا أستطيع قراءة الرسالة كلها بعد.",
    ],
    translate: "ترجِم لـ ‎Xochitl‎",
    translation: [
      "خلّي حزنك يلهمك.",
      "أحسن طريقة تحافظي بيها هي إنك تكبري.",
      "بحبك يا ‎Xochi‎.",
    ],
    thanks: "شكرًا يا ‎Itskwintsin. تلك الجملة الأخيرة تشبه كلامها تمامًا.",
  },
  zh: {
    quest: "Huitzilin 的字条", learn: "读字条",
    xochitl: [
      "Itskwintsin……我的奶奶 Huitzilin 给我留了一张字条。",
      "有些词我认识。可我还读不懂整封信。",
    ],
    translate: "为 Xochitl 翻译",
    translation: [
      "让你的悲伤激励你。",
      "最好的守护方式，就是成长。",
      "我爱你，Xochi。",
    ],
    thanks: "谢谢你，Itskwintsin。最后这句话，真像她说的。",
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
// tlaokolli). It's
// signed with a hummingbird, her name written as a picture.
export const huitzilinNote = [
  "Ma motlaokol mitsyolewa;",
  "okachi kwalli tikpiyas intla timoskaltis.",
  "Nimitstlasotla, Xochi.",
];
