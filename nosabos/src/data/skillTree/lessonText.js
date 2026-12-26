/**
 * Puts the hand-written lesson text onto a built learning path.
 *
 * ./text/<level>.js holds the text itself, one file per CEFR level:
 * - copy: unit and lesson titles and descriptions, keyed by the English text in
 *   skillTreeData.js. An `en` entry replaces the English shown to learners.
 * - objectives: what the learner does, keyed by the objective's base concept.
 *   It has to hold for every practice language, so the wording of one language
 *   ("ser + adjective") never belongs here. spanishExample shows it for
 *   Spanish; the other practice languages bring their own examples in
 *   ./targetCurriculum.
 * - vocabularyNotes: names for vocabulary entries that are partly editor notes
 *   ("feeling words") instead of words to learn.
 *
 * Nothing here translates. Text that is missing stays English, and
 * ../lessonText.test.js fails until someone writes it.
 */

import { SUPPORT_LANGUAGE_CODES } from "../../constants/supportLanguages.js";
import { buildFormLabel } from "../../utils/lessonCurriculum.js";

// Every unit has the same quiz, review and game lessons. Their text names the
// unit after a colon, because a title such as "At the Restaurant" cannot be
// dropped into the middle of a sentence in any of these languages.
const REPEATED_TEXT = {
  quizTitle: {
    en: "{unit} Quiz",
    es: "Prueba: {unit}",
    pt: "Teste: {unit}",
    it: "Quiz: {unit}",
    fr: "Quiz : {unit}",
    de: "Quiz: {unit}",
    ja: "クイズ：{unit}",
    hi: "प्रश्नोत्तरी: {unit}",
    ar: "اختبار: {unit}",
    zh: "测验：{unit}",
  },
  quizDescription: {
    en: "Test what you know: {unit}",
    es: "Comprueba lo que sabes: {unit}",
    pt: "Teste o que você sabe: {unit}",
    it: "Verifica quello che sai: {unit}",
    fr: "Teste tes connaissances : {unit}",
    de: "Teste dein Wissen: {unit}",
    ja: "理解度をチェック：{unit}",
    hi: "अपना ज्ञान जाँचें: {unit}",
    ar: "اختبر معلوماتك: {unit}",
    zh: "检验你的掌握程度：{unit}",
  },
  wordsDescription: {
    en: "Learn the key words: {unit}",
    es: "Aprende las palabras clave: {unit}",
    pt: "Aprenda as palavras-chave: {unit}",
    it: "Impara le parole chiave: {unit}",
    fr: "Apprends les mots clés : {unit}",
    de: "Lerne die wichtigsten Wörter: {unit}",
    ja: "大事な言葉を学ぶ：{unit}",
    hi: "ज़रूरी शब्द सीखें: {unit}",
    ar: "اتعلّم أهم الكلمات: {unit}",
    zh: "学习重点词汇：{unit}",
  },
  conversationDescription: {
    en: "Practice in conversation: {unit}",
    es: "Practica en una conversación: {unit}",
    pt: "Pratique em uma conversa: {unit}",
    it: "Esercitati in una conversazione: {unit}",
    fr: "Entraîne-toi en conversation : {unit}",
    de: "Übe im Gespräch: {unit}",
    ja: "会話で練習する：{unit}",
    hi: "बातचीत में अभ्यास करें: {unit}",
    ar: "اتدرّب في محادثة: {unit}",
    zh: "在对话中练习：{unit}",
  },
  useDescription: {
    en: "Put it to use: {unit}",
    es: "Ponlo en práctica: {unit}",
    pt: "Coloque em prática: {unit}",
    it: "Mettilo in pratica: {unit}",
    fr: "Mets en pratique : {unit}",
    de: "Wende es an: {unit}",
    ja: "実際に使ってみる：{unit}",
    hi: "व्यवहार में लाएँ: {unit}",
    ar: "طبّق اللي اتعلمته: {unit}",
    zh: "学以致用：{unit}",
  },
  skillBuilderTitle: {
    en: "{unit} Skill Builder",
    es: "Refuerzo: {unit}",
    pt: "Reforço: {unit}",
    it: "Rinforzo: {unit}",
    fr: "Renforcement : {unit}",
    de: "Training: {unit}",
    ja: "スキルアップ：{unit}",
    hi: "कौशल अभ्यास: {unit}",
    ar: "تقوية المهارات: {unit}",
    zh: "技能强化：{unit}",
  },
  skillBuilderDescription: {
    en: "Short targeted drills to consolidate the unit language before the quiz.",
    es: "Ejercicios cortos para afianzar lo aprendido antes de la prueba.",
    pt: "Exercícios curtos para fixar o que você aprendeu antes do teste.",
    it: "Esercizi brevi per consolidare quello che hai imparato prima del quiz.",
    fr: "Des exercices courts pour consolider l'unité avant le quiz.",
    de: "Kurze Übungen, um das Gelernte vor dem Quiz zu festigen.",
    ja: "クイズの前に、学んだ内容を固める短い練習。",
    hi: "प्रश्नोत्तरी से पहले सीखी हुई बातें पक्की करने के लिए छोटे अभ्यास।",
    ar: "تمارين قصيرة تثبّت اللي اتعلمته قبل الاختبار.",
    zh: "测验前的简短练习，巩固本单元内容。",
  },
  integratedPracticeTitle: {
    en: "{unit} Integrated Practice",
    es: "Práctica integrada: {unit}",
    pt: "Prática integrada: {unit}",
    it: "Pratica integrata: {unit}",
    fr: "Pratique intégrée : {unit}",
    de: "Kombinierte Übung: {unit}",
    ja: "総合練習：{unit}",
    hi: "मिला-जुला अभ्यास: {unit}",
    ar: "تدريب شامل: {unit}",
    zh: "综合练习：{unit}",
  },
  integratedPracticeDescription: {
    en: "Link vocabulary and grammar from the unit in a guided scenario.",
    es: "Une el vocabulario y la gramática de la unidad en una situación guiada.",
    pt: "Junte o vocabulário e a gramática da unidade em uma situação guiada.",
    it: "Unisci lessico e grammatica dell'unità in una situazione guidata.",
    fr: "Combine le vocabulaire et la grammaire de l'unité dans une situation guidée.",
    de: "Verbinde Wortschatz und Grammatik der Einheit in einer angeleiteten Situation.",
    ja: "単元の語彙と文法を、場面に沿って組み合わせて使う。",
    hi: "इकाई के शब्द और व्याकरण को एक निर्देशित स्थिति में मिलाकर इस्तेमाल करें।",
    ar: "اجمع بين كلمات الوحدة وقواعدها في موقف موجّه.",
    zh: "在引导式情境中结合本单元的词汇和语法。",
  },
  gameTitle: {
    en: "Game Review",
    es: "Repaso con juego",
    pt: "Revisão com jogo",
    it: "Ripasso con gioco",
    fr: "Révision en jeu",
    de: "Spielerische Wiederholung",
    ja: "ゲームで復習",
    hi: "खेल-खेल में दोहराई",
    ar: "مراجعة باللعب",
    zh: "游戏复习",
  },
  gameDescription: {
    en: "Review with an interactive game: {unit}",
    es: "Repasa con un juego interactivo: {unit}",
    pt: "Revise com um jogo interativo: {unit}",
    it: "Ripassa con un gioco interattivo: {unit}",
    fr: "Révise avec un jeu interactif : {unit}",
    de: "Wiederhole mit einem interaktiven Spiel: {unit}",
    ja: "インタラクティブなゲームで復習する：{unit}",
    hi: "इंटरैक्टिव खेल से दोहराएँ: {unit}",
    ar: "راجع بلعبة تفاعلية: {unit}",
    zh: "用互动游戏复习：{unit}",
  },
};

const REPEATED_DESCRIPTIONS = [
  [/^Learn key vocabulary for /, "wordsDescription"],
  [/^Practice .+ in conversation$/, "conversationDescription"],
  [/^Apply .+ skills$/, "useDescription"],
];

const EMPTY_TEXT = { copy: {}, objectives: [], vocabularyNotes: [] };

const indexByConcept = (entries) =>
  new Map(
    entries.flatMap((entry) =>
      entry.concepts.map((concept) => [concept, entry]),
    ),
  );

const fillUnit = (name, unitTitle) =>
  Object.fromEntries(
    SUPPORT_LANGUAGE_CODES.map((lang) => [
      lang,
      REPEATED_TEXT[name][lang].replace(
        "{unit}",
        () => unitTitle[lang] || unitTitle.en,
      ),
    ]),
  );

const getRepeatedText = (lesson, unitTitle) => {
  if (lesson.isTutorial) return {};
  const fill = (name) => fillUnit(name, unitTitle);
  if (lesson.isGame) {
    return { title: fill("gameTitle"), description: fill("gameDescription") };
  }
  if (lesson.isFinalQuiz) {
    return { title: fill("quizTitle"), description: fill("quizDescription") };
  }
  if (lesson.tutorPurpose === "targeted_review") {
    return {
      title: fill("skillBuilderTitle"),
      description: fill("skillBuilderDescription"),
    };
  }
  if (lesson.tutorPurpose === "integrated_scenario") {
    return {
      title: fill("integratedPracticeTitle"),
      description: fill("integratedPracticeDescription"),
    };
  }
  const match = REPEATED_DESCRIPTIONS.find(([pattern]) =>
    pattern.test(lesson.description?.en || ""),
  );
  return match ? { description: fill(match[1]) } : {};
};

const withObjectiveText = (item, objectives, vocabularyNotes) => {
  const isForm = item.targetRole === "form";
  const entry = (isForm ? vocabularyNotes : objectives).get(item.targetConcept);
  if (!entry) return item;
  const { text, spanishExample } = entry;
  return {
    ...item,
    objectiveText: text,
    ...(spanishExample ? { spanishExample } : {}),
    label: isForm
      ? buildFormLabel(
          item.sourceModes?.[0] || item.modes?.[0],
          item.targetConcept,
          text,
        )
      : { ...item.label, ...text },
  };
};

export function applyLessonText(pathByLevel, textByLevel = {}) {
  return Object.fromEntries(
    Object.entries(pathByLevel).map(([level, units]) => {
      const text = textByLevel[level] || EMPTY_TEXT;
      const objectives = indexByConcept(text.objectives);
      const vocabularyNotes = indexByConcept(text.vocabularyNotes);
      const translate = (value) =>
        value?.en && text.copy[value.en]
          ? { ...value, ...text.copy[value.en] }
          : value;
      const translateContent = (content) =>
        content &&
        Object.fromEntries(
          Object.entries(content).map(([mode, block]) => [
            mode,
            block?.tutorialDescription
              ? {
                  ...block,
                  tutorialDescription: translate(block.tutorialDescription),
                }
              : block,
          ]),
        );

      return [
        level,
        units.map((unit) => {
          const title = translate(unit.title);
          return {
            ...unit,
            title,
            description: translate(unit.description),
            lessons: unit.lessons.map((lesson) => ({
              ...lesson,
              title: translate(lesson.title),
              description: translate(lesson.description),
              ...getRepeatedText(lesson, title),
              content: translateContent(lesson.content),
              ...(lesson.agenda?.items
                ? {
                    agenda: {
                      ...lesson.agenda,
                      items: lesson.agenda.items.map((item) => ({
                        ...withObjectiveText(item, objectives, vocabularyNotes),
                        ...(item.sourceLessonTitle
                          ? {
                              sourceLessonTitle: translate(
                                item.sourceLessonTitle,
                              ),
                            }
                          : {}),
                      })),
                    },
                  }
                : {}),
            })),
          };
        }),
      ];
    }),
  );
}
