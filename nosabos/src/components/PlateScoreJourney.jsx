import React, { memo, useEffect, useRef } from "react";
import {
  Box, HStack, IconButton, Popover, PopoverArrow, PopoverBody,
  PopoverContent, PopoverTrigger, Portal, Text, VStack,
} from "@chakra-ui/react";
import {
  FiBookOpen, FiCalendar, FiCompass, FiHeadphones, FiHeart,
  FiHome, FiInfo, FiMapPin, FiMessageCircle, FiPenTool, FiStar,
  FiUsers, FiBriefcase, FiZap, FiCoffee,
} from "react-icons/fi";
import { APP_DAILY_QUEST_RADIUS, APP_SQUIRCLE_SHAPE } from "../theme";
import { LANGUAGE_FALLBACK_LABELS } from "../constants/languages";
import { useThemeStore } from "../useThemeStore";
import { CEFR_LEVELS, getCefrLevelDetails } from "../utils/cefrLevelInfo";
import { getScoreMilestoneProgress, SCORE_MILESTONES } from "../utils/scoreMilestones";
import { ImmersionTasksContent } from "./ImmersionTasksContent";

const ICONS = {
  spark: FiZap, voice: FiMessageCircle, heart: FiHeart, people: FiUsers,
  ear: FiHeadphones, book: FiBookOpen, calendar: FiCalendar, food: FiCoffee,
  home: FiHome, note: FiPenTool, map: FiMapPin, story: FiBookOpen,
  compass: FiCompass, work: FiBriefcase, star: FiStar,
};
const COPY = {
  en: { score: "Score", skills: "Your skills", ahead: "Strength", focus: "Focus area" },
  es: { score: "Puntuación", skills: "Tus habilidades", ahead: "Fuerte", focus: "Por reforzar" },
  pt: { score: "Pontuação", skills: "Suas habilidades", ahead: "Ponto forte", focus: "Para reforçar" },
  fr: { score: "Score", skills: "Tes compétences", ahead: "Point fort", focus: "À renforcer" },
  de: { score: "Punktzahl", skills: "Deine Fähigkeiten", ahead: "Stärke", focus: "Ausbaufähig" },
  it: { score: "Punteggio", skills: "Le tue abilità", ahead: "Punto forte", focus: "Da rinforzare" },
  ja: { score: "スコア", skills: "スキル", ahead: "得意", focus: "伸ばしどころ" },
  zh: { score: "分数", skills: "你的技能", ahead: "强项", focus: "待加强" },
  ru: { score: "Счёт", skills: "Твои навыки", ahead: "Сильная сторона", focus: "Над чем работать" },
  ar: { score: "النقاط", skills: "مهاراتك", ahead: "نقطة قوة", focus: "محتاجة شغل" },
  hi: { score: "स्कोर", skills: "आपके कौशल", ahead: "मज़बूत", focus: "सुधार करें" },
};

// Info popovers. {language} is the practice language's display name; {ahead}
// and {focus} are the tag labels above, so the explanation always matches the
// tags on screen. ru/ar avoid {language} because their grammar needs a case
// the display name doesn't carry.
const INFO_COPY = {
  en: {
    scoreAria: "About your Score", skillsAria: "About skill levels",
    scoreTitle: "How your Score works",
    scoreBody: [
      "Your Score (0–100) estimates what you can really do in {language}. Like a chess rating, every graded answer moves it, in any activity.",
      "Harder questions earn more, and missing an easy one costs more. Finishing activities alone doesn't raise it; answering well does.",
      "Each milestone on this card is something learners can usually do at that Score. Reaching it means you've shown the skill it takes.",
    ],
    skillsTitle: "What the levels mean",
    skillsTags: "Every skill starts at the level your Score puts you at. When your answers show one clearly ahead or behind, it's marked ▲ {ahead} or ▼ {focus} and gets its own level.",
    skillsCefr: "Levels follow the CEFR, the international scale for language ability:",
  },
  es: {
    scoreAria: "Sobre tu puntuación", skillsAria: "Sobre los niveles",
    scoreTitle: "Cómo funciona tu puntuación",
    scoreBody: [
      "Tu puntuación (0–100) estima lo que de verdad puedes hacer en {language}. Como una puntuación de ajedrez, cada respuesta calificada la mueve, en cualquier actividad.",
      "Las preguntas difíciles suman más y fallar una fácil resta más. Terminar actividades no la sube por sí solo; responder bien, sí.",
      "Cada hito de esta tarjeta es algo que se suele poder hacer con esa puntuación. Alcanzarlo significa que has demostrado la habilidad que requiere.",
    ],
    skillsTitle: "Qué significan los niveles",
    skillsTags: "Cada habilidad empieza en el nivel que corresponde a tu puntuación. Cuando tus respuestas muestran una claramente por delante o por detrás, se marca como ▲ {ahead} o ▼ {focus} y recibe su propio nivel.",
    skillsCefr: "Los niveles siguen el MCER, la escala internacional del dominio de idiomas:",
  },
  pt: {
    scoreAria: "Sobre sua pontuação", skillsAria: "Sobre os níveis",
    scoreTitle: "Como funciona sua pontuação",
    scoreBody: [
      "Sua pontuação (0–100) estima o que você realmente consegue fazer em {language}. Como uma pontuação de xadrez, cada resposta avaliada a movimenta, em qualquer atividade.",
      "Perguntas difíceis valem mais, e errar uma fácil custa mais. Só concluir atividades não a aumenta; responder bem, sim.",
      "Cada marco deste cartão é algo que geralmente se consegue fazer com essa pontuação. Alcançá-lo significa que você mostrou a habilidade que ele exige.",
    ],
    skillsTitle: "O que os níveis significam",
    skillsTags: "Cada habilidade começa no nível que sua pontuação indica. Quando suas respostas mostram uma claramente à frente ou atrás, ela ganha ▲ {ahead} ou ▼ {focus} e seu próprio nível.",
    skillsCefr: "Os níveis seguem o QECR, a escala internacional de proficiência em idiomas:",
  },
  fr: {
    scoreAria: "À propos de ton score", skillsAria: "À propos des niveaux",
    scoreTitle: "Comment fonctionne ton score",
    scoreBody: [
      "Ton score (0–100) estime ce que tu sais vraiment faire en {language}. Comme un classement aux échecs, chaque réponse notée le fait bouger, quelle que soit l'activité.",
      "Les questions difficiles rapportent plus, et rater une question facile coûte plus. Terminer des activités ne suffit pas à le faire monter ; bien répondre, si.",
      "Chaque étape de cette carte correspond à ce qu'on sait généralement faire avec ce score. L'atteindre, c'est avoir montré la compétence qu'elle demande.",
    ],
    skillsTitle: "Ce que veulent dire les niveaux",
    skillsTags: "Chaque compétence part du niveau qui correspond à ton score. Quand tes réponses en montrent une nettement en avance ou en retard, elle reçoit ▲ {ahead} ou ▼ {focus} et son propre niveau.",
    skillsCefr: "Les niveaux suivent le CECRL, l'échelle internationale des compétences en langues :",
  },
  de: {
    scoreAria: "Über deine Punktzahl", skillsAria: "Über die Niveaus",
    scoreTitle: "So funktioniert deine Punktzahl",
    scoreBody: [
      "Deine Punktzahl (0–100) schätzt, was du auf {language} wirklich kannst. Wie eine Schach-Wertung bewegt sie jede bewertete Antwort, in jeder Aktivität.",
      "Schwierige Fragen bringen mehr, und eine leichte zu verpassen kostet mehr. Aktivitäten nur abzuschließen hebt sie nicht – gut zu antworten schon.",
      "Jeder Meilenstein auf dieser Karte ist etwas, das man mit dieser Punktzahl meist kann. Ihn zu erreichen heißt, dass du die nötige Fähigkeit gezeigt hast.",
    ],
    skillsTitle: "Was die Niveaus bedeuten",
    skillsTags: "Jede Fähigkeit startet auf dem Niveau deiner Punktzahl. Zeigen deine Antworten eine klar vorn oder hinten, bekommt sie ▲ {ahead} oder ▼ {focus} und ihr eigenes Niveau.",
    skillsCefr: "Die Niveaus folgen dem GER, der internationalen Skala für Sprachkenntnisse:",
  },
  it: {
    scoreAria: "Info sul punteggio", skillsAria: "Info sui livelli",
    scoreTitle: "Come funziona il tuo punteggio",
    scoreBody: [
      "Il tuo punteggio (0–100) stima cosa sai fare davvero in {language}. Come un punteggio negli scacchi, ogni risposta valutata lo sposta, in qualsiasi attività.",
      "Le domande difficili valgono di più, e sbagliarne una facile costa di più. Completare le attività da solo non lo alza; rispondere bene sì.",
      "Ogni traguardo di questa scheda è qualcosa che di solito si sa fare con quel punteggio. Raggiungerlo vuol dire che hai dimostrato l'abilità che richiede.",
    ],
    skillsTitle: "Cosa significano i livelli",
    skillsTags: "Ogni abilità parte dal livello che corrisponde al tuo punteggio. Quando le tue risposte ne mostrano una nettamente avanti o indietro, riceve ▲ {ahead} o ▼ {focus} e un livello tutto suo.",
    skillsCefr: "I livelli seguono il QCER, la scala internazionale delle competenze linguistiche:",
  },
  ja: {
    scoreAria: "スコアについて", skillsAria: "レベルについて",
    scoreTitle: "スコアのしくみ",
    scoreBody: [
      "スコア（0〜100）は、{language}で実際にできることの推定値です。チェスのレーティングのように、どのアクティビティでも採点された回答ごとに変動します。",
      "難しい問題ほど大きく上がり、簡単な問題を間違えると大きく下がります。アクティビティを終えるだけでは上がらず、正しく答えることで上がります。",
      "このカードの各マイルストーンは、そのスコアで一般的にできることです。到達すれば、それに必要な力を示したことになります。",
    ],
    skillsTitle: "レベルの意味",
    skillsTags: "各スキルはスコアに対応するレベルから始まります。回答から明らかに進んでいる・遅れているスキルには ▲ {ahead} または ▼ {focus} が付き、独自のレベルが表示されます。",
    skillsCefr: "レベルは言語能力の国際基準 CEFR に基づいています：",
  },
  zh: {
    scoreAria: "关于分数", skillsAria: "关于等级",
    scoreTitle: "分数如何计算",
    scoreBody: [
      "你的分数（0–100）估算你用{language}实际能做到的事。就像国际象棋等级分，任何活动中每一道评分题都会让它变化。",
      "难题加分更多，答错简单题扣分更多。只完成活动不会加分，答得好才会。",
      "这张卡片上的每个里程碑，都是在该分数时通常能做到的事。达到它，说明你已展示出所需的能力。",
    ],
    skillsTitle: "等级的含义",
    skillsTags: "每项技能都从与你分数对应的等级开始。当你的回答显示某项技能明显领先或落后时，它会标记为 ▲ {ahead} 或 ▼ {focus}，并显示自己的等级。",
    skillsCefr: "等级采用国际通用的语言能力标准 CEFR：",
  },
  ru: {
    scoreAria: "О твоём счёте", skillsAria: "Об уровнях",
    scoreTitle: "Как устроен счёт",
    scoreBody: [
      "Счёт (0–100) показывает, что ты реально умеешь в этом языке. Как рейтинг в шахматах, его меняет каждый оценённый ответ в любом занятии.",
      "Сложные вопросы дают больше, а ошибка в лёгком стоит дороже. Просто закончить занятие недостаточно — счёт растёт от хороших ответов.",
      "Каждая веха на этой карточке — то, что обычно умеют при таком счёте. Достичь её — значит показать навык, который для этого нужен.",
    ],
    skillsTitle: "Что значат уровни",
    skillsTags: "Каждый навык начинается с уровня, который соответствует твоему счёту. Если по ответам видно, что навык заметно впереди или позади, он получает ▲ {ahead} или ▼ {focus} и свой уровень.",
    skillsCefr: "Уровни соответствуют CEFR — международной шкале владения языком:",
  },
  ar: {
    scoreAria: "عن نقاطك", skillsAria: "عن المستويات",
    scoreTitle: "النقاط بتشتغل إزاي",
    scoreBody: [
      "نقاطك (0–100) بتقدّر انت تقدر تعمل إيه فعلًا في اللغة دي. زي تصنيف الشطرنج، كل إجابة بتتقيّم بتحرّكها، في أي نشاط.",
      "الأسئلة الصعبة بتزوّد أكتر، والغلط في سؤال سهل بينقّص أكتر. إنك تخلّص الأنشطة بس مش بيزوّدها؛ الإجابة الكويسة هي اللي بتزوّدها.",
      "كل محطة في الكارت ده حاجة الناس عادةً بتقدر تعملها عند النقاط دي. لما توصلها، تبقى أثبتّ المهارة اللي محتاجاها.",
    ],
    skillsTitle: "المستويات معناها إيه",
    skillsTags: "كل مهارة بتبدأ من المستوى اللي نقاطك بتحطك فيه. لما إجاباتك توضّح إن مهارة متقدمة أو متأخرة بشكل واضح، بتاخد ▲ {ahead} أو ▼ {focus} ومستوى خاص بيها.",
    skillsCefr: "المستويات ماشية على CEFR، المقياس الدولي لإتقان اللغات:",
  },
  hi: {
    scoreAria: "आपके स्कोर के बारे में", skillsAria: "स्तरों के बारे में",
    scoreTitle: "आपका स्कोर कैसे काम करता है",
    scoreBody: [
      "आपका स्कोर (0–100) बताता है कि आप {language} में असल में क्या कर सकते हैं। शतरंज की रेटिंग की तरह, किसी भी गतिविधि में हर जाँचा गया जवाब इसे बदलता है।",
      "कठिन सवालों पर ज़्यादा बढ़ता है, और आसान सवाल गलत होने पर ज़्यादा घटता है। सिर्फ़ गतिविधियाँ पूरी करने से नहीं बढ़ता; अच्छे जवाब देने से बढ़ता है।",
      "इस कार्ड का हर पड़ाव वह काम है जो आम तौर पर उस स्कोर पर किया जा सकता है। वहाँ पहुँचने का मतलब है कि आपने उसके लिए ज़रूरी कौशल दिखा दिया है।",
    ],
    skillsTitle: "स्तरों का मतलब",
    skillsTags: "हर कौशल उस स्तर से शुरू होता है जो आपके स्कोर से मेल खाता है। जब आपके जवाब दिखाते हैं कि कोई कौशल साफ़ तौर पर आगे या पीछे है, तो उसे ▲ {ahead} या ▼ {focus} और अपना स्तर मिलता है।",
    skillsCefr: "स्तर CEFR पर आधारित हैं, जो भाषा दक्षता का अंतरराष्ट्रीय पैमाना है:",
  },
};

const fillInfo = (text, values) =>
  String(text || "").replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match);

// Small "i" button that opens a short explanation next to a section label.
function InfoPopover({ ariaLabel, title, children }) {
  return (
    <Popover trigger="click" placement="bottom-start" isLazy>
      <PopoverTrigger>
        <IconButton
          aria-label={ariaLabel}
          icon={<FiInfo size={14} />}
          size="xs"
          variant="ghost"
          minW="22px"
          h="22px"
          borderRadius="full"
          color="var(--app-text-secondary)"
          _hover={{ bg: "var(--app-surface-muted)", color: "var(--app-text-primary)" }}
          _active={{ bg: "var(--app-surface-muted)" }}
        />
      </PopoverTrigger>
      <Portal>
        <PopoverContent
          bg="var(--app-surface-elevated)"
          border="2px solid"
          borderColor="var(--app-border-strong)"
          color="var(--app-text-primary)"
          boxShadow="var(--app-shadow-soft)"
          w="min(340px, calc(100vw - 32px))"
          zIndex={1600}
          // Chakra draws the arrow's edge as a 1px shadow; match the 2px border
          // for whichever side the popover opens on.
          sx={{
            "--popper-arrow-shadow-color": "var(--app-border-strong)",
            "[data-popper-placement^='bottom'] &": { "--popper-arrow-shadow": "-2px -2px 0 0 var(--app-border-strong)" },
            "[data-popper-placement^='top'] &": { "--popper-arrow-shadow": "2px 2px 0 0 var(--app-border-strong)" },
          }}
        >
          <PopoverArrow bg="var(--app-surface-elevated)" />
          <PopoverBody py={4} px={4} maxH="min(70vh, 480px)" overflowY="auto">
            <Text fontSize="sm" fontWeight="bold" mb={2}>
              {title}
            </Text>
            {children}
          </PopoverBody>
        </PopoverContent>
      </Portal>
    </Popover>
  );
}

function ScoreInfo({ info, language }) {
  return (
    <VStack align="stretch" spacing={2}>
      {info.scoreBody.map((line) => (
        <Text key={line} fontSize="sm" lineHeight="1.5" color="var(--app-text-secondary)">
          {fillInfo(line, { language })}
        </Text>
      ))}
    </VStack>
  );
}

function SkillLevelsInfo({ info, copy, appLanguage, currentLevels }) {
  return (
    <VStack align="stretch" spacing={2}>
      <Text fontSize="sm" lineHeight="1.5" color="var(--app-text-secondary)">
        {fillInfo(info.skillsTags, { ahead: copy.ahead, focus: copy.focus })}
      </Text>
      <Text fontSize="sm" lineHeight="1.5" color="var(--app-text-secondary)">
        {info.skillsCefr}
      </Text>
      <VStack align="stretch" spacing={1}>
        {CEFR_LEVELS.map((level) => {
          const details = getCefrLevelDetails(level, appLanguage);
          const isCurrent = currentLevels.has(level);
          return (
            <HStack
              key={level}
              align="start"
              spacing={3}
              px={2.5}
              py={1.5}
              borderRadius="8px"
              bg={isCurrent ? "var(--app-surface-muted)" : "transparent"}
            >
              <Text
                fontSize="xs"
                fontWeight="black"
                minW="44px"
                pt="1px"
                color={isCurrent ? "var(--app-text-primary)" : "var(--app-text-secondary)"}
                fontVariantNumeric="tabular-nums"
              >
                {level}
              </Text>
              <Box minW={0}>
                <Text fontSize="sm" fontWeight="semibold" lineHeight="1.3">
                  {details.name}
                </Text>
                <Text fontSize="xs" lineHeight="1.4" color="var(--app-text-secondary)">
                  {details.description}
                </Text>
              </Box>
            </HStack>
          );
        })}
      </VStack>
    </VStack>
  );
}

const SKILL_LABELS = {
  speaking: { en: "Speaking", es: "Hablar", pt: "Fala", fr: "Oral", de: "Sprechen", it: "Parlato", ja: "スピーキング", zh: "口语", ru: "Говорение", ar: "التحدث", hi: "बोलना" },
  grammar: { en: "Grammar", es: "Gramática", pt: "Gramática", fr: "Grammaire", de: "Grammatik", it: "Grammatica", ja: "文法", zh: "语法", ru: "Грамматика", ar: "القواعد", hi: "व्याकरण" },
  vocabulary: { en: "Vocabulary", es: "Vocabulario", pt: "Vocabulário", fr: "Vocabulaire", de: "Wortschatz", it: "Lessico", ja: "語彙", zh: "词汇", ru: "Лексика", ar: "المفردات", hi: "शब्दावली" },
  comprehension: { en: "Understanding", es: "Comprensión", pt: "Compreensão", fr: "Compréhension", de: "Verstehen", it: "Comprensione", ja: "理解", zh: "理解", ru: "Понимание", ar: "الفهم", hi: "समझ" },
  pronunciation: { en: "Pronunciation", es: "Pronunciación", pt: "Pronúncia", fr: "Prononciation", de: "Aussprache", it: "Pronuncia", ja: "発音", zh: "发音", ru: "Произношение", ar: "النطق", hi: "उच्चारण" },
};

// `skillProfile` comes from skillDisplayProfileForUser: always all five skills,
// seeded from the learner's starting proficiency; `signal` is set only once
// the evidence for a real strength / focus area is in.
function SkillProfile({ skillProfile, copy, info, appLanguage, isLightTheme }) {
  const entries = Array.isArray(skillProfile) ? skillProfile : [];
  if (!entries.length) return null;
  const accentUp = isLightTheme ? "#15803D" : "#86efac";
  const accentDown = isLightTheme ? "#B45309" : "#fcd34d";
  const currentLevels = new Set(entries.map((entry) => entry.level));
  return (
    <Box mt={4} pt={4} borderTop="1px solid var(--app-border)">
      <HStack spacing={1} mb={2} align="center">
        <Text fontSize="xs" fontWeight="bold" color="var(--app-text-secondary)" letterSpacing="0.08em" textTransform="uppercase">
          {copy.skills}
        </Text>
        <InfoPopover ariaLabel={info.skillsAria} title={info.skillsTitle}>
          <SkillLevelsInfo info={info} copy={copy} appLanguage={appLanguage} currentLevels={currentLevels} />
        </InfoPopover>
      </HStack>
      <Box display="grid" gridTemplateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap={2}>
        {entries.map(({ skill, level, signal }) => {
          const ahead = signal === "strength";
          const behind = signal === "focus";
          const label = SKILL_LABELS[skill]?.[appLanguage] || SKILL_LABELS[skill]?.en || skill;
          return (
            <HStack
              key={skill}
              justify="space-between"
              spacing={2}
              bg="var(--app-surface-muted)"
              borderRadius="10px"
              px={3}
              py={1.5}
              minW={0}
            >
              <Text fontSize="sm" fontWeight="semibold" color="var(--app-text-primary)" noOfLines={1}>
                {label}
              </Text>
              <HStack spacing={1.5} flexShrink={0}>
                {ahead || behind ? (
                  <Text fontSize="10px" fontWeight="bold" color={ahead ? accentUp : accentDown}>
                    {ahead ? `▲ ${copy.ahead}` : `▼ ${copy.focus}`}
                  </Text>
                ) : null}
                <Text fontSize="xs" fontWeight="black" color="var(--app-text-secondary)" fontVariantNumeric="tabular-nums">
                  {level}
                </Text>
              </HStack>
            </HStack>
          );
        })}
      </Box>
    </Box>
  );
}

function displayLanguage(targetLang, appLanguage) {
  try {
    const name = new Intl.DisplayNames([appLanguage], { type: "language" }).of(targetLang);
    if (name && name !== targetLang) return name;
  } catch { /* use the app's language label */ }
  return LANGUAGE_FALLBACK_LABELS[targetLang] || targetLang;
}

function PlateScoreJourney({ score, targetLang = "es", appLanguage = "en", immersion = null, petType = "ghost", skillProfile = null }) {
  const isLightTheme = useThemeStore((s) => s.themeMode) === "light";
  const progress = getScoreMilestoneProgress(score);
  const copy = COPY[appLanguage] || COPY.en;
  const info = INFO_COPY[appLanguage] || INFO_COPY.en;
  const language = displayLanguage(targetLang, appLanguage);

  const scrollContainerRef = useRef(null);
  const activeMilestoneRef = useRef(null);

  // Auto-scroll to center the active milestone on mount or score change
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      const container = scrollContainerRef.current;
      const activeEl = activeMilestoneRef.current;
      if (!container || !activeEl) return;

      const containerWidth = container.clientWidth;
      const targetLeft = activeEl.offsetLeft - containerWidth / 2 + activeEl.offsetWidth / 2;

      container.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: "smooth",
      });
    }, 60);

    return () => clearTimeout(timeoutId);
  }, [progress.score]);

  return (
    <Box
      as="section"
      aria-label={`${language} ${copy.score}`}
      bg="var(--app-glass-bg-soft)"
      backdropFilter="blur(10px)"
      border="1px solid"
      borderColor="var(--app-border)"
      borderRadius={APP_DAILY_QUEST_RADIUS}
      style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
      boxShadow="var(--app-shadow-soft)"
      px={{ base: 4, md: 5 }}
      py={4}
      overflow="hidden"
    >
      <HStack align="start" justify="space-between" spacing={3}>
        <VStack align="start" spacing={0} minW={0}>
          <HStack spacing={1} align="center">
            <Text fontSize="xs" fontWeight="bold" color="var(--app-text-secondary)" letterSpacing="0.08em" textTransform="uppercase">
              {language} {copy.score}
            </Text>
            <InfoPopover ariaLabel={info.scoreAria} title={info.scoreTitle}>
              <ScoreInfo info={info} language={language} />
            </InfoPopover>
          </HStack>
          <HStack spacing={3} align="baseline">
            <Text fontSize={{ base: "56px", md: "64px" }} lineHeight="1" fontWeight="black" color="var(--app-text-primary)" fontVariantNumeric="tabular-nums">
              {progress.score.toLocaleString(appLanguage)}
            </Text>
          </HStack>
        </VStack>
      </HStack>

      <Box
        ref={scrollContainerRef}
        position="relative"
        mt={5}
        mx={{ base: -4, md: -5 }}
        px={{ base: 4, md: 5 }}
        py={2}
        overflowX="auto"
        overflowY="hidden"
        sx={{
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": {
            display: "none",
          },
          msOverflowStyle: "none",
          WebkitOverflowScrolling: "touch",
        }}
      >
        <Box position="relative" display="inline-block" minW="max-content" py={1}>
          <Box
            position="absolute"
            top="23px"
            left="48px"
            right="48px"
            h="4px"
            bg="var(--app-border-strong)"
            borderRadius="full"
          />
          <HStack align="start" spacing={3} position="relative" zIndex={1}>
            {SCORE_MILESTONES.map((item) => {
              const reached = item.score <= progress.score;
              const current = item.score === (progress.current?.score || progress.next?.score);
              const Icon = ICONS[item.icon] || FiStar;
              const title = item[appLanguage] || item.en;

              return (
                <VStack
                  key={item.score}
                  ref={current ? activeMilestoneRef : null}
                  data-current={current}
                  as="article"
                  align="center"
                  spacing={1.5}
                  w="96px"
                  flexShrink={0}
                >
                  <Box
                    w="42px"
                    h="42px"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    borderRadius="full"
                    border="2px solid"
                    borderColor={reached ? (isLightTheme ? "#0891b2" : "#67e8f9") : "var(--app-border-strong)"}
                    bg={reached ? (isLightTheme ? "#d8f4f6" : "#164e63") : "var(--app-surface-muted)"}
                    color={reached ? (isLightTheme ? "#0e7490" : "#a5f3fc") : "var(--app-text-muted)"}
                    boxShadow={current ? "0 0 0 4px rgba(34, 211, 238, 0.18)" : "none"}
                  >
                    <Icon size={19} aria-hidden="true" />
                  </Box>
                  <Text
                    fontSize="xs"
                    fontWeight="black"
                    color={reached ? (isLightTheme ? "#0e7490" : "#a5f3fc") : "var(--app-text-muted)"}
                  >
                    {item.score}
                  </Text>
                  <Text
                    fontSize="xs"
                    textAlign="center"
                    fontWeight={reached ? "bold" : "medium"}
                    color={reached ? "var(--app-text-primary)" : "var(--app-text-secondary)"}
                    lineHeight="1.25"
                    minH="45px"
                  >
                    {title}
                  </Text>
                </VStack>
              );
            })}
          </HStack>
        </Box>
      </Box>

      <SkillProfile
        skillProfile={skillProfile}
        copy={copy}
        info={info}
        appLanguage={appLanguage}
        isLightTheme={isLightTheme}
      />
      {immersion && (
        <Box mt={5} pt={5} borderTop="1px solid var(--app-border)">
          <ImmersionTasksContent immersion={immersion} appLanguage={appLanguage} petType={petType} />
        </Box>
      )}
    </Box>
  );
}

export default memo(PlateScoreJourney);
