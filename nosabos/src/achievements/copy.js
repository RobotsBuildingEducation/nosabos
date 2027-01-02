import { localizeProgression } from "./progressionCopy.js";
import { ACHIEVEMENT_LOCALES, normalizeAchievementLocale } from "./catalog.js";
import { UI_COPY, achievementText } from "./uiCopy.js";
export { UI_COPY, achievementText };
// Columns always follow ACHIEVEMENT_LOCALES. Every supported UI language has
// authored copy; only unsupported languages fall back to English.
const localized = (values) => Object.fromEntries(ACHIEVEMENT_LOCALES.map((locale, i) => [locale, values[i]]));
const lines = (text) => localized(text.split(" | "));

export const CATEGORY_COPY = Object.fromEntries(Object.entries({
  tutor: "Tutor lessons | Lecciones del tutor | Lições do tutor | Lezioni del tutor | Leçons du tuteur | Tutor-Lektionen | チューターレッスン | ट्यूटर पाठ | دروس المعلّم | 导师课程",
  skillTree: "Skill tree | Árbol de habilidades | Árvore de habilidades | Albero delle abilità | Arbre de compétences | Fertigkeitenbaum | スキルツリー | कौशल वृक्ष | شجرة المهارات | 技能树",
  flashcards: "Flashcards | Tarjetas | Cartões | Schede | Cartes mémoire | Lernkarten | 単語カード | शब्द कार्ड | البطاقات التعليمية | 单词卡",
  grammar: "Grammar | Gramática | Gramática | Grammatica | Grammaire | Grammatik | 文法 | व्याकरण | القواعد | 语法",
  conversations: "Conversations | Conversaciones | Conversas | Conversazioni | Conversations | Gespräche | 会話 | बातचीत | المحادثات | 会话",
  goals: "Personal goals | Metas personales | Metas pessoais | Obiettivi personali | Objectifs personnels | Persönliche Ziele | 個人目標 | व्यक्तिगत लक्ष्य | الأهداف الشخصية | 个人目标",
  repairs: "Repair practice | Práctica de reparación | Prática de recuperação | Pratica di recupero | Remédiation | Förderpraxis | 弱点克服の練習 | सुधार अभ्यास | ممارسة العلاج | 修复练习",
  phonics: "Phonics | Fonética | Fonética | Fonetica | Phonétique | Aussprache | 発音 | उच्चारण | الصوتيات | 语音",
  immersion: "Immersion | Inmersión | Imersão | Immersione | Immersion | Immersion | イマージョン | इमर्शन | الانغماس | 沉浸",
  chapters: "Chapters | Capítulos | Capítulos | Capitoli | Chapitres | Kapitel | チャプター | अध्याय | الفصول | 章节",
  reviews: "Chapter reviews | Repasos de capítulos | Revisões de capítulos | Ripassi dei capitoli | Révisions des chapitres | Kapitelwiederholungen | チャプター復習 | अध्याय समीक्षा | مراجعات الفصول | 章节复习",
  questions: "Coding questions | Preguntas de programación | Questões de programação | Domande di programmazione | Questions de programmation | Programmieraufgaben | プログラミング問題 | प्रोग्रामिंग प्रश्न | أسئلة البرمجة | 编程问题",
  courseCompletion: "Course completion | Curso completado | Curso concluído | Corso completato | Cours terminé | Kursabschluss | コース修了 | पाठ्यक्रम पूरा | إتمام الدورة | 课程完成",
}).map(([key, value]) => [key, lines(value)]));

export const FAMILY_COPY = Object.fromEntries(Object.entries({
  voice: "Find your voice | Encuentra tu voz | Encontre sua voz | Trova la tua voce | Trouvez votre voix | Finde deine Stimme | 自分の声を見つけよう | अपनी आवाज़ खोजें | اكتشف صوتك | 找到自己的声音",
  memory: "Garden of words | Jardín de palabras | Jardim de palavras | Giardino delle parole | Jardin des mots | Wortgarten | ことばの庭 | शब्दों का बगीचा | حديقة الكلمات | 词语花园",
  discovery: "Beyond the horizon | Más allá del horizonte | Além do horizonte | Oltre l’orizzonte | Au-delà de l’horizon | Hinter dem Horizont | 地平線の向こうへ | क्षितिज के पार | وراء الأفق | 地平线之外",
  journey: "Take flight | Alza el vuelo | Levante voo | Spicca il volo | Prenez votre envol | Heb ab | 羽ばたこう | उड़ान भरें | حلّق عاليًا | 展翅起飞",
  builder: "Ideas into orbit | Ideas en órbita | Ideias em órbita | Idee in orbita | Des idées en orbite | Ideen in der Umlaufbahn | アイデアを軌道へ | विचारों की उड़ान | أفكار في المدار | 让创意启航",
  completion: "A world unlocked | Un mundo desbloqueado | Um mundo desbloqueado | Un mondo sbloccato | Un monde débloqué | Eine neue Welt | 新たな世界へ | एक नई दुनिया | عالم جديد | 解锁新世界",
}).map(([key, value]) => [key, lines(value)]));

export const TUTOR_REACH_COPY = Object.fromEntries(Object.entries({
  activity: "Tutor lessons | Lecciones del tutor | Lições do tutor | Lezioni del tutor | Leçons du tuteur | Tutor-Lektionen | チューターレッスン | ट्यूटर पाठ | دروس المعلّم | 导师课程",
  desc: "Reach {level} in Tutor lessons. | Alcanza {level} en las lecciones del tutor. | Alcance {level} nas lições do tutor. | Raggiungi {level} nelle lezioni del tutor. | Atteignez {level} dans les leçons du tuteur. | Erreiche {level} in Tutor-Lektionen. | チューターレッスンで{level}に到達する。 | ट्यूटर पाठ में {level} तक पहुँचें। | بلغ {level} في دروس المعلّم. | 在导师课时中达到{level}。",
}).map(([key, text]) => [key, lines(text)]));

const TUTOR_REACH_TITLES = Object.fromEntries(Object.entries({
  A2: "Ready for Takeoff | Listo para despegar | Pronto para decolar | Pronto al decollo | Prêt au décollage | Bereit zum Abheben | 離陸準備完了 | उड़ान के लिए तैयार | جاهز للإقلاع | 准备起飞",
  B1: "Spread Your Wings | Abre tus alas | Abra suas asas | Apri le ali | Déployez vos ailes | Breite deine Flügel aus | 翼を広げよう | अपने पंख फैलाएँ | افرد جناحيك | 展翅高飞",
  B2: "Flying High | Volando alto | Voando alto | Volando alto | En plein vol | Hoch hinaus | 高く羽ばたこう | ऊँची उड़ान | حلّق عاليًا | 翱翔天际",
}).map(([key,text])=>[key,lines(text)]));

export function localizeAchievement(item, language) {
  const locale = normalizeAchievementLocale(language);
  const base = { ...item, familyTitle: FAMILY_COPY[item.family][locale], tierTitle: UI_COPY[item.tier][locale] };
  if (item.progression) return { ...base, ...localizeProgression(item, locale) };
  if (item.tier === "completion") return { ...base, title: UI_COPY.finalTitle[locale], desc: UI_COPY.finalDesc[locale] };
  return { ...base, title: `${TUTOR_REACH_TITLES[item.requirement.level][locale]} · ${item.requirement.level}`, desc: TUTOR_REACH_COPY.desc[locale].replaceAll("{level}", item.requirement.level) };
}
