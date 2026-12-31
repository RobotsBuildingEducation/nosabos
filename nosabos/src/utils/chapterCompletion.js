// The words for the two bigger wins a finished lesson can bring. They are shown
// in the lesson windows and on the Today's Focus card.
const CHAPTER_COMPLETE = {
  en: "Chapter Complete!", es: "¡Capítulo completado!", pt: "Capítulo concluído!", fr: "Chapitre terminé !",
  de: "Kapitel abgeschlossen!", it: "Capitolo completato!", ja: "チャプター完了！", zh: "章节完成！",
  ru: "Глава пройдена!", ar: "الفصل اكتمل!", hi: "अध्याय पूरा हुआ!",
};
const CHALLENGE_COMPLETE = {
  en: "Challenge complete", es: "Reto completado", pt: "Desafio concluído", fr: "Défi terminé",
  de: "Herausforderung geschafft", it: "Sfida completata", ja: "チャレンジ達成", zh: "挑战完成",
  ru: "Испытание пройдено", ar: "التحدي اكتمل", hi: "चुनौती पूरी हुई",
};
const say = (copy, lang) => copy[String(lang || "en").toLowerCase()] || copy.en;

export const chapterCompleteText = (lang) => say(CHAPTER_COMPLETE, lang);
export const challengeCompleteText = (lang) => say(CHALLENGE_COMPLETE, lang);

// The chapter a lesson finishes, or null. That is normally its Game Review, but
// it takes every lesson: someone placed higher can play the review first.
// `lessons` are the learner's records from before this lesson was saved, so
// repeating a lesson of a finished chapter doesn't finish it again.
export function chapterFinishedBy(lessonId, units, lessons = {}) {
  const chapter = (units || []).find((unit) => unit?.lessons?.some((lesson) => lesson.id === lessonId));
  // The tutorial is a chapter of one lesson and has its own ending.
  if (!chapter || chapter.lessons.length < 2) return null;
  const missing = chapter.lessons.filter((lesson) => lessons?.[lesson.id]?.status !== "completed");
  return missing.length === 1 && missing[0].id === lessonId ? chapter : null;
}
