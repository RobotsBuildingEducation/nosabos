import { CEFR_LEVELS } from "../data/flashcards/constants.js";

export const INTRO_TUTORIAL_LESSON_ID = "lesson-tutorial-1";

const PRACTICE_CONTEXTS = {
  A1: "introducing yourself and sharing a few personal details",
  A2: "introducing yourself, describing your routine, and making a simple plan",
  B1: "introducing yourself through a past experience, a current interest, and an opinion",
  B2: "introducing yourself while explaining a viewpoint and weighing alternatives",
  C1: "introducing yourself with precise detail, nuance, and an appropriate register",
  C2: "introducing yourself with subtlety, stylistic range, and precise distinctions",
};

const ACTIVITY_NAMES = {
  en: { vocabulary: "vocabulary", grammar: "grammar", reading: "reading", stories: "stories", realtime: "conversation", game: "the game" },
  es: { vocabulary: "vocabulario", grammar: "gramática", reading: "lectura", stories: "historias", realtime: "conversación", game: "juego" },
  pt: { vocabulary: "vocabulário", grammar: "gramática", reading: "leitura", stories: "histórias", realtime: "conversação", game: "jogo" },
  it: { vocabulary: "lessico", grammar: "grammatica", reading: "lettura", stories: "storie", realtime: "conversazione", game: "gioco" },
  fr: { vocabulary: "vocabulaire", grammar: "grammaire", reading: "lecture", stories: "récit", realtime: "conversation", game: "jeu" },
  de: { vocabulary: "Wortschatz", grammar: "Grammatik", reading: "Lesen", stories: "Geschichten", realtime: "Gespräch", game: "Spiel" },
  ja: { vocabulary: "語彙", grammar: "文法", reading: "読解", stories: "ストーリー", realtime: "会話", game: "ゲーム" },
  hi: { vocabulary: "शब्दावली", grammar: "व्याकरण", reading: "पठन", stories: "कहानियाँ", realtime: "बातचीत", game: "खेल" },
  ar: { vocabulary: "الكلمات", grammar: "القواعد", reading: "القراءة", stories: "القصص", realtime: "المحادثة", game: "اللعبة" },
  zh: { vocabulary: "词汇", grammar: "语法", reading: "阅读", stories: "故事", realtime: "对话", game: "游戏" },
};

const TRY_ACTIVITY = {
  en: "Try {activity} with material suited to CEFR {level}.",
  es: "Prueba la actividad de {activity} con contenido de nivel {level}.",
  pt: "Experimente a atividade de {activity} com conteúdo de nível {level}.",
  it: "Prova l'attività di {activity} con contenuti di livello {level}.",
  fr: "Essaie l'activité de {activity} avec du contenu de niveau {level}.",
  de: "Probiere die Übung „{activity}“ mit Inhalten auf Niveau {level} aus.",
  ja: "{level}レベルの内容で「{activity}」を試しましょう。",
  hi: "{level} स्तर की सामग्री के साथ “{activity}” गतिविधि आज़माएँ।",
  ar: "جرّب نشاط {activity} بمحتوى مستوى {level}.",
  zh: "用{level}级别的内容体验“{activity}”练习。",
};

const EXPLORE_ACTIVITY = {
  en: "Explore {activity} at {level}",
  es: "Explora la actividad de {activity} en el nivel {level}",
  pt: "Explore a atividade de {activity} no nível {level}",
  it: "Esplora l'attività di {activity} al livello {level}",
  fr: "Découvre l'activité de {activity} au niveau {level}",
  de: "Die Übung „{activity}“ auf Niveau {level} kennenlernen",
  ja: "{level}レベルで「{activity}」を体験する",
  hi: "{level} स्तर पर “{activity}” गतिविधि को जानें",
  ar: "اكتشف نشاط {activity} في مستوى {level}",
  zh: "在{level}级别体验“{activity}”练习",
};

const EXPLORE_ALL = {
  es: "Explora todas las actividades con contenido de nivel {level}.",
  pt: "Explore todas as atividades com conteúdo de nível {level}.",
  it: "Esplora tutte le attività con contenuti di livello {level}.",
  fr: "Découvre toutes les activités avec du contenu de niveau {level}.",
  de: "Lerne alle Übungen mit Inhalten auf Niveau {level} kennen.",
  ja: "{level}レベルの内容ですべてのアクティビティを体験しましょう。",
  hi: "{level} स्तर की सामग्री के साथ सभी गतिविधियाँ आज़माएँ।",
  ar: "اكتشف كل الأنشطة بمحتوى مستوى {level}.",
  zh: "用{level}级别的内容体验所有练习。",
};

const fillCopy = (copy, level, mode = "") =>
  Object.fromEntries(
    Object.entries(copy).map(([lang, text]) => [
      lang,
      text
        .replace("{level}", level)
        .replace("{activity}", ACTIVITY_NAMES[lang][mode] || mode),
    ]),
  );

export function needsIntroTutorial({ level, lessons = {}, hasFirstQuestHistory = false }) {
  return Boolean(
    hasFirstQuestHistory &&
      PRACTICE_CONTEXTS[level] &&
      lessons?.[INTRO_TUTORIAL_LESSON_ID]?.status !== "completed",
  );
}

export function adaptIntroTutorialUnit(unit, level) {
  if (!unit?.isTutorial || !CEFR_LEVELS.includes(level) || level === "Pre-A1") {
    return unit;
  }
  const context = PRACTICE_CONTEXTS[level];
  if (!context) return unit;

  const lesson = unit.lessons.find((entry) => entry.id === INTRO_TUTORIAL_LESSON_ID);
  if (!lesson) return unit;
  const topic = context;
  const focusPoints = [context, "a relevant personal detail", "a natural follow-up question"];
  const content = Object.fromEntries(
    Object.entries(lesson.content || {}).map(([mode, block]) => [
      mode,
      {
        ...Object.fromEntries(
          Object.entries(block).filter(([key]) =>
            key !== "tutorialDescription" && !key.startsWith("successCriteria_"),
          ),
        ),
        topic: mode === "game" ? "tutorial" : topic,
        cefrLevel: level,
        tutorialPracticeLevel: level,
        focusPoints,
        tutorialDescription: fillCopy(TRY_ACTIVITY, level, mode),
        ...(mode === "reading"
          ? { prompt: `Write a short first reading encounter about ${context}, at CEFR ${level}.` }
          : {}),
        ...(mode === "stories"
          ? { prompt: `A short interactive story about ${context}, at CEFR ${level}.` }
          : {}),
        ...(mode === "realtime"
          ? {
              scenario: `A short conversation about ${context}`,
              prompt: `Help the learner practice ${context} in the target language at CEFR ${level}.`,
              successCriteria: `The learner communicates about ${context} at CEFR ${level}.`,
            }
          : {}),
        ...(mode === "game"
          ? {
              unitTitle: "Getting Started",
              sceneId: "tutorialPlaza",
              scenario: context,
            }
          : {}),
      },
    ]),
  );
  const agenda = {
    version: 1,
    items: lesson.modes.map((mode) => ({
      id: `adaptive-tutorial-${level.toLowerCase()}-${mode}`,
      kind: mode === "reading" ? "comprehension" : mode,
      modes: [mode],
      label: fillCopy(EXPLORE_ACTIVITY, level, mode),
      goal: `Practice ${context} at CEFR ${level} while learning how ${mode} works.`,
      targetConcept: context,
      targetRole: "goal",
      targetForms: [],
      evidence: {
        type: "produce_or_choose",
        criteria: `Completes the ${mode} introduction using CEFR ${level} language`,
      },
      source: "adaptive-tutorial",
    })),
  };
  return {
    ...unit,
    cefrLevel: level,
    lessons: unit.lessons.map((entry) =>
      entry.id === INTRO_TUTORIAL_LESSON_ID
        ? {
            ...entry,
            cefrLevel: level,
            tutorialPracticeLevel: level,
            description: {
              en: `Explore every lesson activity while practicing ${context}.`,
              ...fillCopy(EXPLORE_ALL, level),
            },
            content,
            agenda,
            objectives: {
              cefrLevel: level,
              communicativeObjectives: [
                `Communicate about ${context} at CEFR ${level}.`,
                "Explore vocabulary, grammar, reading, stories, speaking, and game practice.",
              ],
              successCriteria: [
                `Complete the introductory activities using language appropriate to CEFR ${level}.`,
              ],
            },
            communicativeFocus: {
              function: `Communicate about ${context}`,
              discourseSkills: [context],
              scenario: `Explore the app's lesson activities at CEFR ${level}.`,
            },
          }
        : entry,
    ),
  };
}
