// TEMP: phrase sets for the /voicetest scene (code-switching pronunciation
// A/B). Every line is spoken in the SUPPORT language with TARGET-language
// words embedded, the same shape the hands-free host produces.

export const VOICE_TEST_SUPPORT_LANGS = [
  "en", "es", "pt", "it", "fr", "de", "ja", "hi", "ar", "zh",
];

export const VOICE_TEST_TARGET_LANGS = [
  "es", "fr", "de", "it", "pt", "nl", "ru", "pl", "el", "ga", "ar", "hi", "zh", "ja", "en",
];

// Shared concepts: one table serves as both the target rendering and the
// support-language gloss (every support language is also a target here).
const CONCEPTS = {
  goodMorning: {
    kind: "word",
    en: "good morning", es: "buenos días", pt: "bom dia", it: "buongiorno",
    fr: "bonjour", de: "guten Morgen", nl: "goedemorgen", ja: "おはようございます",
    zh: "早上好", hi: "सुप्रभात", ar: "صباح الخير", el: "καλημέρα",
    ru: "доброе утро", pl: "dzień dobry", ga: "maidin mhaith",
  },
  thanks: {
    kind: "word",
    en: "thank you very much", es: "muchas gracias", pt: "muito obrigado",
    it: "grazie mille", fr: "merci beaucoup", de: "vielen Dank",
    nl: "hartelijk bedankt", ja: "どうもありがとうございます", zh: "非常感谢",
    hi: "बहुत धन्यवाद", ar: "شكراً جزيلاً", el: "ευχαριστώ πολύ",
    ru: "большое спасибо", pl: "dziękuję bardzo", ga: "go raibh míle maith agat",
  },
  water: {
    kind: "word",
    en: "water", es: "agua", pt: "água", it: "acqua", fr: "l'eau",
    de: "Wasser", nl: "water", ja: "お水", zh: "水", hi: "पानी", ar: "ماء",
    el: "νερό", ru: "вода", pl: "woda", ga: "uisce",
  },
  dog: {
    kind: "word",
    en: "dog", es: "perro", pt: "cachorro", it: "cane", fr: "chien",
    de: "Hund", nl: "hond", ja: "犬", zh: "狗", hi: "कुत्ता", ar: "كلب",
    el: "σκύλος", ru: "собака", pl: "pies", ga: "madra",
  },
  trainStation: {
    kind: "word",
    en: "the train station", es: "la estación de tren", pt: "a estação de trem",
    it: "la stazione dei treni", fr: "la gare", de: "der Bahnhof",
    nl: "het treinstation", ja: "駅", zh: "火车站", hi: "रेलवे स्टेशन",
    ar: "محطة القطار", el: "ο σιδηροδρομικός σταθμός", ru: "вокзал",
    pl: "dworzec kolejowy", ga: "an stáisiún traenach",
  },
  whereBathroom: {
    kind: "phrase",
    en: "Where is the bathroom?", es: "¿Dónde está el baño?",
    pt: "Onde fica o banheiro?", it: "Dov'è il bagno?",
    fr: "Où sont les toilettes ?", de: "Wo ist die Toilette?",
    nl: "Waar is de wc?", ja: "トイレはどこですか？", zh: "洗手间在哪里？",
    hi: "शौचालय कहाँ है?", ar: "أين الحمّام؟", el: "Πού είναι η τουαλέτα;",
    ru: "Где туалет?", pl: "Gdzie jest toaleta?", ga: "Cá bhfuil an leithreas?",
  },
  coffee: {
    kind: "phrase",
    en: "I'd like a coffee, please.", es: "Quisiera un café, por favor.",
    pt: "Eu queria um café, por favor.", it: "Vorrei un caffè, per favore.",
    fr: "Je voudrais un café, s'il vous plaît.",
    de: "Ich hätte gern einen Kaffee, bitte.",
    nl: "Ik wil graag een koffie, alstublieft.", ja: "コーヒーを一つお願いします。",
    zh: "请给我一杯咖啡。", hi: "कृपया मुझे एक कॉफ़ी दीजिए।",
    ar: "أريد قهوة من فضلك.", el: "Θα ήθελα έναν καφέ, παρακαλώ.",
    ru: "Мне кофе, пожалуйста.", pl: "Poproszę kawę.",
    ga: "Ba mhaith liom caife, le do thoil.",
  },
  niceToMeet: {
    kind: "phrase",
    en: "Nice to meet you.", es: "Mucho gusto.", pt: "Muito prazer.",
    it: "Piacere di conoscerti.", fr: "Enchanté.",
    de: "Freut mich, dich kennenzulernen.", nl: "Leuk je te ontmoeten.",
    ja: "はじめまして。", zh: "很高兴认识你。", hi: "आपसे मिलकर खुशी हुई।",
    ar: "تشرفنا.", el: "Χάρηκα πολύ.", ru: "Очень приятно.",
    pl: "Miło mi cię poznać.", ga: "Is deas bualadh leat.",
  },
  dontUnderstand: {
    kind: "feedback",
    en: "I don't understand.", es: "No entiendo.", pt: "Não entendo.",
    it: "Non capisco.", fr: "Je ne comprends pas.", de: "Ich verstehe nicht.",
    nl: "Ik begrijp het niet.", ja: "わかりません。", zh: "我不明白。",
    hi: "मुझे समझ नहीं आया।", ar: "لا أفهم.", el: "Δεν καταλαβαίνω.",
    ru: "Я не понимаю.", pl: "Nie rozumiem.", ga: "Ní thuigim.",
  },
  seeYouTomorrow: {
    kind: "feedback",
    en: "See you tomorrow.", es: "Hasta mañana.", pt: "Até amanhã.",
    it: "A domani.", fr: "À demain.", de: "Bis morgen.", nl: "Tot morgen.",
    ja: "また明日。", zh: "明天见。", hi: "कल मिलते हैं।", ar: "أراك غداً.",
    el: "Τα λέμε αύριο.", ru: "До завтра.", pl: "Do jutra.",
    ga: "Feicfidh mé amárach thú.",
  },
};

// Language-specific sounds a support-language accent tends to break. The
// hint is for the tester only; it is never sent to the model.
const HARD_WORDS = {
  es: [
    ["ferrocarril", "trilled rr"], ["mañana", "ñ"], ["jugo", "j = throat h"],
    ["pero, perro", "tap r vs trilled rr"], ["ciudad", "soft final d"],
    ["guitarra", "gu + rr"],
  ],
  fr: [
    ["grenouille", "uvular r + ouille"], ["écureuil", "euil"],
    ["rue, roue", "u vs ou"], ["vingt-et-un", "nasal vowels"],
    ["serrurerie", "r cluster"], ["oiseau", "wa + o"],
  ],
  de: [
    ["Eichhörnchen", "ich-laut + ö"], ["Brötchen", "ö + ch"],
    ["Bach", "ach-laut"], ["Straße", "long a + ß"], ["Müller", "ü"],
    ["Österreich", "Ö + eich"],
  ],
  it: [
    ["gli gnocchi", "gli + gn"], ["aglio", "gl"], ["sciarpa", "sc"],
    ["nonno, nono", "double vs single consonant"], ["ragazzo", "zz"],
    ["pizza", "ts"],
  ],
  pt: [
    ["pão", "nasal ão"], ["coração", "nasal ão + r"], ["trabalho", "lh"],
    ["ilha", "lh"], ["avô, avó", "closed vs open o"], ["leite", "ei"],
  ],
  nl: [
    ["Scheveningen", "sch"], ["gezellig", "guttural g"],
    ["achtentachtig", "ch"], ["huis", "ui"], ["uur", "long uu"],
    ["water", "same spelling as English, Dutch sounds"],
  ],
  ru: [
    ["здравствуйте", "consonant cluster"], ["вы", "ы vowel"], ["щи", "щ"],
    ["рыба", "trilled р + ы"], ["мать", "soft sign"],
    ["достопримечательность", "long word stress"],
  ],
  pl: [
    ["Szczebrzeszyn", "szcz + rz"], ["chrząszcz", "nasal ą + szcz"],
    ["źdźbło", "ź + dź"], ["żółw", "ż + ó + ł"], ["cześć", "cz + ść"],
    ["mąka", "nasal ą"],
  ],
  el: [
    ["ευχαριστώ", "ευ + χ"], ["θάλασσα", "θ"], ["γάλα", "γ fricative"],
    ["χαρά", "χ"], ["δέντρο", "δ = soft th"], ["Αθήνα", "θ + stress"],
  ],
  ga: [
    ["Dia dhuit", "dh"], ["Gaeilge", "broad vs slender"],
    ["oíche mhaith", "mh = v/w, ch"], ["beannacht", "slender b + ch"],
    ["slán", "long á"], ["An bhfuil tú go maith?", "bhf eclipsis"],
  ],
  ar: [
    ["عين", "ع (ʿayn)"], ["حب", "ح (pharyngeal h)"], ["قلب", "ق (q)"],
    ["خبز", "خ (kh)"], ["ضوء", "ض (emphatic d)"], ["صباح", "ص + ح"],
  ],
  hi: [
    ["ठंडा", "retroflex aspirated ठ"], ["गाड़ी", "flap ड़"],
    ["धन्यवाद", "aspirated dental ध"], ["ख़ुश", "ख़"],
    ["दाल, डाल", "dental vs retroflex d"], ["पढ़ना", "ढ़"],
  ],
  zh: [
    ["妈，麻，马，骂", "four tones"], ["四十四", "sì shí sì"],
    ["女儿", "ü + er"], ["绿色", "lǜ"], ["谢谢", "x"], ["出租车", "ch / z"],
  ],
  ja: [
    ["橋、箸", "pitch accent"], ["つなみ", "tsu"], ["ラーメン", "r flap + long vowel"],
    ["おばさん、おばあさん", "vowel length"], ["きって、きて", "geminate"],
    ["雰囲気", "fun'iki"],
  ],
  en: [
    ["think, this", "voiceless vs voiced th"], ["world", "rl"],
    ["squirrel", "skw + rl"], ["right, light", "r vs l"],
    ["comfortable", "reduced vowels"], ["three thirty", "th + r"],
  ],
};

// Support-language frames. t = target text, g = support gloss, L = target
// language name in the support language.
const FRAMES = {
  en: {
    word: (t, g, L) => `The word for "${g}" in ${L} is ${t}. Try saying ${t}.`,
    phrase: (t, g) => `Here's how you say "${g}": ${t}. Now you try.`,
    feedback: (t, g) => `Nice! ${t} means "${g}". Ready for the next one?`,
    drill: (t) => `Listen closely: ${t}. Repeat after me: ${t}.`,
  },
  es: {
    word: (t, g, L) => `La palabra para «${g}» en ${L} es ${t}. Intenta decir ${t}.`,
    phrase: (t, g) => `Así se dice «${g}»: ${t}. Ahora tú.`,
    feedback: (t, g) => `¡Muy bien! ${t} significa «${g}». ¿Listo para la siguiente?`,
    drill: (t) => `Escucha con atención: ${t}. Repite conmigo: ${t}.`,
  },
  pt: {
    word: (t, g, L) => `A palavra para “${g}” em ${L} é ${t}. Tente dizer ${t}.`,
    phrase: (t, g) => `É assim que se diz “${g}”: ${t}. Agora é sua vez.`,
    feedback: (t, g) => `Muito bem! ${t} significa “${g}”. Pronto para a próxima?`,
    drill: (t) => `Ouça com atenção: ${t}. Repita comigo: ${t}.`,
  },
  it: {
    word: (t, g, L) => `La parola per «${g}» in ${L} è ${t}. Prova a dire ${t}.`,
    phrase: (t, g) => `Ecco come si dice «${g}»: ${t}. Ora tocca a te.`,
    feedback: (t, g) => `Bravo! ${t} significa «${g}». Pronto per la prossima?`,
    drill: (t) => `Ascolta bene: ${t}. Ripeti dopo di me: ${t}.`,
  },
  fr: {
    word: (t, g, L) => `Le mot pour « ${g} » en ${L}, c'est ${t}. Essaie de dire ${t}.`,
    phrase: (t, g) => `Voici comment on dit « ${g} » : ${t}. À toi maintenant.`,
    feedback: (t, g) => `Très bien ! ${t} veut dire « ${g} ». Prêt pour la suivante ?`,
    drill: (t) => `Écoute bien : ${t}. Répète après moi : ${t}.`,
  },
  de: {
    word: (t, g, L) => `Das Wort für „${g}“ auf ${L} ist ${t}. Versuch mal, ${t} zu sagen.`,
    phrase: (t, g) => `So sagt man „${g}“: ${t}. Jetzt du.`,
    feedback: (t, g) => `Super! ${t} bedeutet „${g}“. Bereit für die nächste?`,
    drill: (t) => `Hör genau hin: ${t}. Sprich mir nach: ${t}.`,
  },
  ja: {
    word: (t, g, L) => `「${g}」は${L}で${t}と言います。${t}と言ってみてください。`,
    phrase: (t, g) => `「${g}」はこう言います：${t}。では、どうぞ。`,
    feedback: (t, g) => `いいですね！${t}は「${g}」という意味です。次に進みますか？`,
    drill: (t) => `よく聞いてください：${t}。続けて言ってみましょう：${t}。`,
  },
  zh: {
    word: (t, g, L) => `“${g}”用${L}说是${t}。试着说一下${t}。`,
    phrase: (t, g) => `“${g}”是这样说的：${t}。现在你来试试。`,
    feedback: (t, g) => `很好！${t}的意思是“${g}”。准备好下一个了吗？`,
    drill: (t) => `仔细听：${t}。跟我说：${t}。`,
  },
  hi: {
    word: (t, g, L) => `${L} में “${g}” को ${t} कहते हैं। ${t} बोलकर देखिए।`,
    phrase: (t, g) => `“${g}” ऐसे कहते हैं: ${t}। अब आप बोलिए।`,
    feedback: (t, g) => `बहुत बढ़िया! ${t} का मतलब है “${g}”। अगले के लिए तैयार हैं?`,
    drill: (t) => `ध्यान से सुनिए: ${t}। मेरे बाद दोहराइए: ${t}।`,
  },
  ar: {
    word: (t, g, L) => `كلمة «${g}» باللغة ${L} هي ${t}. حاول أن تقول ${t}.`,
    phrase: (t, g) => `هكذا نقول «${g}»: ${t}. الآن دورك.`,
    feedback: (t, g) => `أحسنت! ${t} تعني «${g}». هل أنت مستعد للتالي؟`,
    drill: (t) => `استمع جيداً: ${t}. كرّر بعدي: ${t}.`,
  },
};

// The user's proven test sentence, rendered for every pair so results are
// comparable across languages. Names are transliterated in non-Latin scripts.
const STANDARD_SENTENCE = {
  en: "thank you for inviting me, my name is Juanzino and this is my sister Juanzina",
  es: "gracias por invitarme, me llamo Juanzino y ella es mi hermana Juanzina",
  pt: "obrigado por me convidar, meu nome é Juanzino e esta é a minha irmã Juanzina",
  it: "grazie per avermi invitato, mi chiamo Juanzino e questa è mia sorella Juanzina",
  fr: "merci de m'avoir invité, je m'appelle Juanzino et voici ma sœur Juanzina",
  de: "danke für die Einladung, ich heiße Juanzino und das ist meine Schwester Juanzina",
  nl: "bedankt voor de uitnodiging, ik heet Juanzino en dit is mijn zus Juanzina",
  ru: "спасибо, что пригласили меня, меня зовут Хуанзино, а это моя сестра Хуанзина",
  pl: "dziękuję za zaproszenie, mam na imię Juanzino, a to jest moja siostra Juanzina",
  el: "ευχαριστώ που με προσκαλέσατε, με λένε Χουανζίνο και αυτή είναι η αδερφή μου η Χουανζίνα",
  ga: "go raibh maith agat as cuireadh a thabhairt dom, Juanzino is ainm dom agus seo í mo dheirfiúr Juanzina",
  ar: "شكراً لدعوتي، اسمي خوانزينو وهذه أختي خوانزينا",
  hi: "मुझे बुलाने के लिए धन्यवाद, मेरा नाम हुआनज़ीनो है और यह मेरी बहन हुआनज़ीना है",
  zh: "谢谢你邀请我，我叫胡安齐诺，这是我妹妹胡安齐娜",
  ja: "招待してくれてありがとう、私の名前はフアンジーノで、こちらは妹のフアンジーナです",
};

const STANDARD_FRAMES = {
  en: (t, g) => `This is how you say "${g}": ${t}.`,
  es: (t, g) => `Así se dice «${g}»: ${t}.`,
  pt: (t, g) => `É assim que se diz “${g}”: ${t}.`,
  it: (t, g) => `Ecco come si dice «${g}»: ${t}.`,
  fr: (t, g) => `Voici comment on dit « ${g} » : ${t}.`,
  de: (t, g) => `So sagt man „${g}“: ${t}.`,
  ja: (t, g) => `「${g}」はこう言います：${t}。`,
  zh: (t, g) => `“${g}”是这样说的：${t}。`,
  hi: (t, g) => `“${g}” ऐसे कहते हैं: ${t}।`,
  ar: (t, g) => `هكذا نقول «${g}»: ${t}.`,
};

// One fixed line per pair: support-language frame + full target sentence.
export function buildStandardTestLine(supportLang = "en", targetLang = "es") {
  const frame = STANDARD_FRAMES[supportLang] || STANDARD_FRAMES.en;
  const target = STANDARD_SENTENCE[targetLang] || STANDARD_SENTENCE.es;
  const gloss = STANDARD_SENTENCE[supportLang] || STANDARD_SENTENCE.en;
  return frame(target, gloss);
}

export function languageNameIn(code, inLang) {
  try {
    const names = new Intl.DisplayNames([inLang], { type: "language" });
    return names.of(code) || code;
  } catch {
    return code;
  }
}

export function languageNameEnglish(code) {
  return languageNameIn(code, "en");
}

// Builds the switchable list for one support/target pair.
export function buildVoiceTestPhrases(supportLang = "en", targetLang = "es") {
  const frames = FRAMES[supportLang] || FRAMES.en;
  const targetName = languageNameIn(targetLang, supportLang);
  const items = [];

  for (const [id, concept] of Object.entries(CONCEPTS)) {
    const target = concept[targetLang];
    const gloss = concept[supportLang] || concept.en;
    if (!target) continue;
    const frame = frames[concept.kind] || frames.word;
    items.push({
      id: `concept:${id}`,
      group: concept.kind === "word" ? "Words" : "Phrases",
      target,
      gloss,
      hint: "",
      line: frame(target, gloss, targetName),
    });
  }

  for (const [index, [target, hint]] of (HARD_WORDS[targetLang] || []).entries()) {
    items.push({
      id: `hard:${targetLang}:${index}`,
      group: "Hard sounds",
      target,
      gloss: "",
      hint,
      line: frames.drill(target),
    });
  }

  return items;
}
