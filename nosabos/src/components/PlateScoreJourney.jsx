import React, { useRef, useState } from "react";
import {
  Box, HStack, IconButton, Popover, PopoverArrow, PopoverBody,
  PopoverContent, PopoverTrigger, Portal, Text, VStack,
} from "@chakra-ui/react";
import { FiInfo } from "../paperIcons";
import { APP_DAILY_QUEST_RADIUS, APP_SQUIRCLE_SHAPE } from "../theme";
import { LANGUAGE_FALLBACK_LABELS } from "../constants/languages";
import { useThemeStore } from "../useThemeStore";
import { CEFR_LEVELS, getCefrLevelDetails } from "../utils/cefrLevelInfo";
import { getChallenges, getNextMilestoneFill, getScoreMilestoneProgress } from "../utils/scoreMilestones";
import { ImmersionTasksContent } from "./ImmersionTasksContent";
import ScoreInfo from "./ScoreInfo";
import ScorePath from "./ScorePath";
import SkillArcs from "./SkillArcs";

const COPY = {
  en: { score: "Score", challenges: "Challenges", done: "Completed", open: "Open", opensAt: "Unlocks at Score {score}", skills: "Your skills", ahead: "Strength", focus: "Focus area" },
  es: { score: "Puntuación", challenges: "Retos", done: "Completado", open: "Abierto", opensAt: "Se abre con puntuación {score}", skills: "Tus habilidades", ahead: "Fuerte", focus: "Por reforzar" },
  pt: { score: "Pontuação", challenges: "Desafios", done: "Concluído", open: "Aberto", opensAt: "Abre com pontuação {score}", skills: "Suas habilidades", ahead: "Ponto forte", focus: "Para reforçar" },
  fr: { score: "Score", challenges: "Défis", done: "Terminé", open: "Ouvert", opensAt: "S'ouvre au score {score}", skills: "Tes compétences", ahead: "Point fort", focus: "À renforcer" },
  de: { score: "Punktzahl", challenges: "Herausforderungen", done: "Geschafft", open: "Offen", opensAt: "Öffnet sich bei Punktzahl {score}", skills: "Deine Fähigkeiten", ahead: "Stärke", focus: "Ausbaufähig" },
  it: { score: "Punteggio", challenges: "Sfide", done: "Completata", open: "Aperta", opensAt: "Si apre al punteggio {score}", skills: "Le tue abilità", ahead: "Punto forte", focus: "Da rinforzare" },
  ja: { score: "スコア", challenges: "チャレンジ", done: "達成", open: "挑戦できます", opensAt: "スコア{score}で開きます", skills: "スキル", ahead: "得意", focus: "伸ばしどころ" },
  zh: { score: "分数", challenges: "挑战", done: "已完成", open: "已开启", opensAt: "分数达到 {score} 时开启", skills: "你的技能", ahead: "强项", focus: "待加强" },
  ru: { score: "Счёт", challenges: "Испытания", done: "Пройдено", open: "Открыто", opensAt: "Откроется при счёте {score}", skills: "Твои навыки", ahead: "Сильная сторона", focus: "Над чем работать" },
  ar: { score: "النقاط", challenges: "التحديات", done: "اكتمل", open: "مفتوح", opensAt: "بيفتح عند {score} نقطة", skills: "مهاراتك", ahead: "نقطة قوة", focus: "محتاجة شغل" },
  hi: { score: "स्कोर", challenges: "चुनौतियाँ", done: "पूरी हुई", open: "खुली है", opensAt: "स्कोर {score} पर खुलेगी", skills: "आपके कौशल", ahead: "मज़बूत", focus: "सुधार करें" },
};

// Info popovers. {language} is the practice language's display name; {ahead}
// and {focus} are the tag labels above, so the explanation always matches the
// tags on screen. ru/ar avoid {language} because their grammar needs a case
// the display name doesn't carry.
const INFO_COPY = {
  en: {
    scoreAria: "About your Score", skillsAria: "About skill levels",
    scoreTitle: "How your Score works",
    scoreIntro: "Your Score (0–100) estimates what you can really do in {language}. Your answers move it, not the number of lessons you finish.",
    timeTitle: "It takes time to be accurate",
    timeBody: "It jumps around at first, then settles as you answer more questions.",
    weightTitle: "Hard questions raise it more",
    weightBody: "Missing an easy one lowers it more.",
    easy: "Easy",
    hard: "Hard",
    milestoneTitle: "Your Score unlocks challenges",
    milestoneBody: "Pass that chapter's quiz to complete one. If your Score drops, unfinished ones lock again.",
    skillsTitle: "What the levels mean",
    skillsTags: "Every skill starts at the level your Score puts you at. When your answers show one clearly ahead or behind, it's marked ▲ {ahead} or ▼ {focus} and gets its own level.",
    skillsArc: "The arc shows how close a skill is to its next level. It grows with good answers and can slip back a little after wrong ones.",
    skillsCefr: "Levels follow the CEFR, the international scale for language ability:",
  },
  es: {
    scoreAria: "Sobre tu puntuación", skillsAria: "Sobre los niveles",
    scoreTitle: "Cómo funciona tu puntuación",
    scoreIntro: "Tu puntuación (0–100) estima lo que de verdad puedes hacer en {language}. La mueven tus respuestas, no la cantidad de lecciones que terminas.",
    timeTitle: "Necesita tiempo para ser precisa",
    timeBody: "Al principio cambia mucho y se estabiliza a medida que respondes más preguntas.",
    weightTitle: "Las preguntas difíciles la suben más",
    weightBody: "Fallar una fácil la baja más.",
    easy: "Fácil",
    hard: "Difícil",
    milestoneTitle: "Tu puntuación abre retos",
    milestoneBody: "Aprueba la prueba final de ese capítulo para completarlo. Si tu puntuación baja, los que no hayas completado se vuelven a cerrar.",
    skillsTitle: "Qué significan los niveles",
    skillsTags: "Cada habilidad empieza en el nivel que corresponde a tu puntuación. Cuando tus respuestas muestran una claramente por delante o por detrás, se marca como ▲ {ahead} o ▼ {focus} y recibe su propio nivel.",
    skillsArc: "El arco muestra cuánto le falta a una habilidad para llegar al siguiente nivel. Crece con las buenas respuestas y puede bajar un poco con los errores.",
    skillsCefr: "Los niveles siguen el MCER, la escala internacional del dominio de idiomas:",
  },
  pt: {
    scoreAria: "Sobre sua pontuação", skillsAria: "Sobre os níveis",
    scoreTitle: "Como funciona sua pontuação",
    scoreIntro: "Sua pontuação (0–100) estima o que você realmente consegue fazer em {language}. São suas respostas que a movem, não a quantidade de lições concluídas.",
    timeTitle: "Leva tempo para ficar precisa",
    timeBody: "No começo ela muda bastante e vai se estabilizando conforme você responde mais perguntas.",
    weightTitle: "Perguntas difíceis aumentam mais",
    weightBody: "Errar uma fácil diminui mais.",
    easy: "Fácil",
    hard: "Difícil",
    milestoneTitle: "Sua pontuação abre desafios",
    milestoneBody: "Passe no teste final do capítulo para concluir um. Se sua pontuação cair, os que você não concluiu se fecham de novo.",
    skillsTitle: "O que os níveis significam",
    skillsTags: "Cada habilidade começa no nível que sua pontuação indica. Quando suas respostas mostram uma claramente à frente ou atrás, ela ganha ▲ {ahead} ou ▼ {focus} e seu próprio nível.",
    skillsArc: "O arco mostra o quanto falta para uma habilidade chegar ao próximo nível. Ele cresce com boas respostas e pode recuar um pouco com os erros.",
    skillsCefr: "Os níveis seguem o QECR, a escala internacional de proficiência em idiomas:",
  },
  fr: {
    scoreAria: "À propos de ton score", skillsAria: "À propos des niveaux",
    scoreTitle: "Comment fonctionne ton score",
    scoreIntro: "Ton score (0–100) estime ce que tu sais vraiment faire en {language}. Ce sont tes réponses qui le font bouger, pas le nombre de leçons terminées.",
    timeTitle: "Il lui faut du temps pour être précis",
    timeBody: "Au début, il varie beaucoup, puis il se stabilise à mesure que tu réponds à des questions.",
    weightTitle: "Les questions difficiles le font monter davantage",
    weightBody: "Rater une question facile le fait baisser davantage.",
    easy: "Facile",
    hard: "Difficile",
    milestoneTitle: "Ton score ouvre des défis",
    milestoneBody: "Réussis le quiz final du chapitre pour en terminer un. Si ton score baisse, ceux qui ne sont pas terminés se referment.",
    skillsTitle: "Ce que veulent dire les niveaux",
    skillsTags: "Chaque compétence part du niveau qui correspond à ton score. Quand tes réponses en montrent une nettement en avance ou en retard, elle reçoit ▲ {ahead} ou ▼ {focus} et son propre niveau.",
    skillsArc: "L'arc montre à quel point une compétence est proche du niveau suivant. Il grandit avec les bonnes réponses et peut reculer un peu après des erreurs.",
    skillsCefr: "Les niveaux suivent le CECRL, l'échelle internationale des compétences en langues :",
  },
  de: {
    scoreAria: "Über deine Punktzahl", skillsAria: "Über die Niveaus",
    scoreTitle: "So funktioniert deine Punktzahl",
    scoreIntro: "Deine Punktzahl (0–100) schätzt, was du auf {language} wirklich kannst. Deine Antworten bewegen sie, nicht die Zahl der abgeschlossenen Lektionen.",
    timeTitle: "Sie braucht Zeit, um genau zu werden",
    timeBody: "Am Anfang schwankt sie stark und pendelt sich ein, je mehr Fragen du beantwortest.",
    weightTitle: "Schwere Fragen bringen mehr",
    weightBody: "Eine leichte falsch zu beantworten kostet mehr.",
    easy: "Leicht",
    hard: "Schwer",
    milestoneTitle: "Deine Punktzahl öffnet Herausforderungen",
    milestoneBody: "Bestehe das Abschlussquiz des Kapitels, um eine zu schaffen. Sinkt deine Punktzahl, schließen sich die noch nicht geschafften wieder.",
    skillsTitle: "Was die Niveaus bedeuten",
    skillsTags: "Jede Fähigkeit startet auf dem Niveau deiner Punktzahl. Zeigen deine Antworten eine klar vorn oder hinten, bekommt sie ▲ {ahead} oder ▼ {focus} und ihr eigenes Niveau.",
    skillsArc: "Der Bogen zeigt, wie nah eine Fähigkeit am nächsten Niveau ist. Er wächst mit guten Antworten und kann nach Fehlern etwas zurückgehen.",
    skillsCefr: "Die Niveaus folgen dem GER, der internationalen Skala für Sprachkenntnisse:",
  },
  it: {
    scoreAria: "Info sul punteggio", skillsAria: "Info sui livelli",
    scoreTitle: "Come funziona il tuo punteggio",
    scoreIntro: "Il tuo punteggio (0–100) stima cosa sai fare davvero in {language}. A muoverlo sono le tue risposte, non il numero di lezioni completate.",
    timeTitle: "Ci vuole tempo perché sia preciso",
    timeBody: "All'inizio cambia molto, poi si stabilizza man mano che rispondi ad altre domande.",
    weightTitle: "Le domande difficili lo alzano di più",
    weightBody: "Sbagliarne una facile lo abbassa di più.",
    easy: "Facile",
    hard: "Difficile",
    milestoneTitle: "Il tuo punteggio apre sfide",
    milestoneBody: "Supera il quiz finale del capitolo per completarne una. Se il punteggio scende, quelle non completate si richiudono.",
    skillsTitle: "Cosa significano i livelli",
    skillsTags: "Ogni abilità parte dal livello che corrisponde al tuo punteggio. Quando le tue risposte ne mostrano una nettamente avanti o indietro, riceve ▲ {ahead} o ▼ {focus} e un livello tutto suo.",
    skillsArc: "L'arco mostra quanto un'abilità è vicina al livello successivo. Cresce con le risposte giuste e può calare un po' dopo gli errori.",
    skillsCefr: "I livelli seguono il QCER, la scala internazionale delle competenze linguistiche:",
  },
  ja: {
    scoreAria: "スコアについて", skillsAria: "レベルについて",
    scoreTitle: "スコアのしくみ",
    scoreIntro: "スコア（0〜100）は、{language}で実際にできることの推定値です。終えたレッスンの数ではなく、あなたの回答で変わります。",
    timeTitle: "正確になるまで時間がかかります",
    timeBody: "最初は大きく上下しますが、答えるほど落ち着いていきます。",
    weightTitle: "難しい問題ほど大きく上がります",
    weightBody: "簡単な問題を間違えると大きく下がります。",
    easy: "簡単",
    hard: "難しい",
    milestoneTitle: "スコアが上がるとチャレンジが開きます",
    milestoneBody: "その章の最終クイズに合格すると達成です。スコアが下がると、未達成のものはまた閉じます。",
    skillsTitle: "レベルの意味",
    skillsTags: "各スキルはスコアに対応するレベルから始まります。回答から明らかに進んでいる・遅れているスキルには ▲ {ahead} または ▼ {focus} が付き、独自のレベルが表示されます。",
    skillsArc: "弧は、そのスキルが次のレベルにどれだけ近いかを示します。正しく答えると伸び、間違えると少し戻ることがあります。",
    skillsCefr: "レベルは言語能力の国際基準 CEFR に基づいています：",
  },
  zh: {
    scoreAria: "关于分数", skillsAria: "关于等级",
    scoreTitle: "分数如何计算",
    scoreIntro: "你的分数（0–100）估算你用{language}实际能做到的事。影响它的是你的回答，而不是完成了多少课程。",
    timeTitle: "需要一段时间才会准确",
    timeBody: "刚开始波动较大，答题越多就越稳定。",
    weightTitle: "难题加分更多",
    weightBody: "答错简单题扣分更多。",
    easy: "简单",
    hard: "困难",
    milestoneTitle: "分数会开启挑战",
    milestoneBody: "通过该章节的最终测验即可完成。如果分数下降，未完成的挑战会重新锁上。",
    skillsTitle: "等级的含义",
    skillsTags: "每项技能都从与你分数对应的等级开始。当你的回答显示某项技能明显领先或落后时，它会标记为 ▲ {ahead} 或 ▼ {focus}，并显示自己的等级。",
    skillsArc: "弧线显示该技能离下一等级还有多远。答得好会增长，答错后可能会稍微回落。",
    skillsCefr: "等级采用国际通用的语言能力标准 CEFR：",
  },
  ru: {
    scoreAria: "О твоём счёте", skillsAria: "Об уровнях",
    scoreTitle: "Как устроен счёт",
    scoreIntro: "Счёт (0–100) показывает, что ты реально умеешь в этом языке. Его меняют твои ответы, а не число пройденных уроков.",
    timeTitle: "Точным он становится не сразу",
    timeBody: "Сначала он сильно колеблется, но чем больше ответов, тем он стабильнее.",
    weightTitle: "Сложные вопросы поднимают его сильнее",
    weightBody: "Ошибка в лёгком сильнее его снижает.",
    easy: "Лёгкий",
    hard: "Сложный",
    milestoneTitle: "Счёт открывает испытания",
    milestoneBody: "Сдай итоговый тест главы, чтобы пройти испытание. Если счёт снизится, непройденные снова закроются.",
    skillsTitle: "Что значат уровни",
    skillsTags: "Каждый навык начинается с уровня, который соответствует твоему счёту. Если по ответам видно, что навык заметно впереди или позади, он получает ▲ {ahead} или ▼ {focus} и свой уровень.",
    skillsArc: "Дуга показывает, насколько навык близок к следующему уровню. Она растёт от верных ответов и может немного уменьшиться после ошибок.",
    skillsCefr: "Уровни соответствуют CEFR — международной шкале владения языком:",
  },
  ar: {
    scoreAria: "عن نقاطك", skillsAria: "عن المستويات",
    scoreTitle: "النقاط بتشتغل إزاي",
    scoreIntro: "نقاطك (0–100) بتقدّر انت تقدر تعمل إيه فعلًا في اللغة دي. إجاباتك هي اللي بتحرّكها، مش عدد الدروس اللي خلّصتها.",
    timeTitle: "محتاجة وقت عشان تبقى دقيقة",
    timeBody: "في الأول بتتغيّر كتير، وبتثبت كل ما تجاوب على أسئلة أكتر.",
    weightTitle: "الأسئلة الصعبة بتزوّدها أكتر",
    weightBody: "والغلط في سؤال سهل بينقّصها أكتر.",
    easy: "سهل",
    hard: "صعب",
    milestoneTitle: "نقاطك بتفتح تحديات",
    milestoneBody: "انجح في الاختبار النهائي للفصل عشان تكمّل التحدي. لو نقاطك نزلت، التحديات اللي لسه ما كملتهاش هتتقفل تاني.",
    skillsTitle: "المستويات معناها إيه",
    skillsTags: "كل مهارة بتبدأ من المستوى اللي نقاطك بتحطك فيه. لما إجاباتك توضّح إن مهارة متقدمة أو متأخرة بشكل واضح، بتاخد ▲ {ahead} أو ▼ {focus} ومستوى خاص بيها.",
    skillsArc: "القوس بيوضّح المهارة قرّبت قد إيه من المستوى اللي بعده. بيكبر مع الإجابات الصح وممكن يرجع شوية بعد الغلط.",
    skillsCefr: "المستويات ماشية على CEFR، المقياس الدولي لإتقان اللغات:",
  },
  hi: {
    scoreAria: "आपके स्कोर के बारे में", skillsAria: "स्तरों के बारे में",
    scoreTitle: "आपका स्कोर कैसे काम करता है",
    scoreIntro: "आपका स्कोर (0–100) अंदाज़ा देता है कि आप {language} में असल में क्या कर सकते हैं। इसे आपके जवाब बदलते हैं, पूरे किए गए पाठों की संख्या नहीं।",
    timeTitle: "सटीक होने में समय लगता है",
    timeBody: "शुरू में यह काफ़ी ऊपर-नीचे होता है, फिर ज़्यादा जवाब देने पर स्थिर होता जाता है।",
    weightTitle: "कठिन सवाल इसे ज़्यादा बढ़ाते हैं",
    weightBody: "आसान सवाल गलत होने पर यह ज़्यादा घटता है।",
    easy: "आसान",
    hard: "कठिन",
    milestoneTitle: "आपका स्कोर चुनौतियाँ खोलता है",
    milestoneBody: "चुनौती पूरी करने के लिए उस अध्याय का अंतिम क्विज़ पास करें। स्कोर घटने पर अधूरी चुनौतियाँ फिर से बंद हो जाती हैं।",
    skillsTitle: "स्तरों का मतलब",
    skillsTags: "हर कौशल उस स्तर से शुरू होता है जो आपके स्कोर से मेल खाता है। जब आपके जवाब दिखाते हैं कि कोई कौशल साफ़ तौर पर आगे या पीछे है, तो उसे ▲ {ahead} या ▼ {focus} और अपना स्तर मिलता है।",
    skillsArc: "चाप दिखाता है कि कोई कौशल अगले स्तर के कितने पास है। अच्छे जवाबों से यह बढ़ता है और गलत जवाबों के बाद थोड़ा घट सकता है।",
    skillsCefr: "स्तर CEFR पर आधारित हैं, जो भाषा दक्षता का अंतरराष्ट्रीय पैमाना है:",
  },
};

const fillInfo = (text, values) =>
  String(text || "").replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match);

// Keeps the popover off the edges of a phone screen. Where neither side of the
// button has room for all of it, it slides over the button instead of hiding
// its last lines, and drops the arrow that would then point at nothing.
const SCREEN_MARGIN = 16;
const POPOVER_HEIGHT = 600;
const POPOVER_MODIFIERS = [
  { name: "preventOverflow", options: { padding: SCREEN_MARGIN, altAxis: true } },
  {
    name: "coversButton",
    enabled: true,
    phase: "main",
    requires: ["preventOverflow"],
    fn: ({ state }) => {
      const moved = Math.abs(state.modifiersData.preventOverflow?.y || 0) > 1;
      state.elements.popper.toggleAttribute("data-covers-button", moved);
    },
  },
];

function popoverSide(button) {
  if (!button) return "bottom-start";
  const { top, bottom } = button.getBoundingClientRect();
  const below = window.innerHeight - bottom;
  return below >= POPOVER_HEIGHT || below >= top ? "bottom-start" : "top-start";
}

// Small "i" button that opens a short explanation next to a section label.
function InfoPopover({ ariaLabel, title, children }) {
  const buttonRef = useRef(null);
  const [side, setSide] = useState("bottom-start");
  return (
    <Popover
      trigger="click"
      isLazy
      flip={false}
      placement={side}
      modifiers={POPOVER_MODIFIERS}
      onOpen={() => setSide(popoverSide(buttonRef.current))}
    >
      <PopoverTrigger>
        <IconButton
          ref={buttonRef}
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
          w={`min(340px, calc(100vw - ${SCREEN_MARGIN * 2}px))`}
          zIndex={1600}
          // Chakra draws the arrow's edge as a 1px shadow; match the 2px border
          // for whichever side the popover opens on.
          sx={{
            "--popper-arrow-shadow-color": "var(--app-border-strong)",
            "[data-popper-placement^='bottom'] &": { "--popper-arrow-shadow": "-2px -2px 0 0 var(--app-border-strong)" },
            "[data-popper-placement^='top'] &": { "--popper-arrow-shadow": "2px 2px 0 0 var(--app-border-strong)" },
            "[data-covers-button] & .chakra-popover__arrow-positioner": { visibility: "hidden" },
          }}
        >
          <PopoverArrow bg="var(--app-surface-elevated)" />
          <PopoverBody py={4} px={4} maxH={`min(${POPOVER_HEIGHT}px, calc(100vh - ${SCREEN_MARGIN * 2 + 4}px))`} overflowY="auto">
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

function SkillLevelsInfo({ info, copy, appLanguage, currentLevels }) {
  return (
    <VStack align="stretch" spacing={2}>
      <Text fontSize="sm" lineHeight="1.5" color="var(--app-text-secondary)">
        {fillInfo(info.skillsTags, { ahead: copy.ahead, focus: copy.focus })}
      </Text>
      <Text fontSize="sm" lineHeight="1.5" color="var(--app-text-secondary)">
        {info.skillsArc}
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
      <SkillArcs
        isLightTheme={isLightTheme}
        skills={entries.map(({ skill, level, signal, progress = 0 }) => ({
          skill,
          level,
          progress,
          label: SKILL_LABELS[skill]?.[appLanguage] || SKILL_LABELS[skill]?.en || skill,
          tag: signal === "strength" ? `▲ ${copy.ahead}` : signal === "focus" ? `▼ ${copy.focus}` : null,
          tagColor: signal === "strength" ? accentUp : accentDown,
        }))}
      />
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

export default function PlateScoreJourney({ score, exactScore = score, targetLang = "es", appLanguage = "en", immersion = null, petType = "ghost", skillProfile = null, bestScore = score, finishedQuizzes = null, placement = null }) {
  const isLightTheme = useThemeStore((s) => s.themeMode) === "light";
  const progress = getScoreMilestoneProgress(score);
  const copy = COPY[appLanguage] || COPY.en;
  const info = INFO_COPY[appLanguage] || INFO_COPY.en;
  const language = displayLanguage(targetLang, appLanguage);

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
              <ScoreInfo intro={fillInfo(info.scoreIntro, { language })} info={info} isLightTheme={isLightTheme} />
            </InfoPopover>
          </HStack>
          <HStack spacing={3} align="baseline">
            <Text fontSize={{ base: "56px", md: "64px" }} lineHeight="1" fontWeight="black" color="var(--app-text-primary)" fontVariantNumeric="tabular-nums">
              {progress.score.toLocaleString(appLanguage)}
            </Text>
          </HStack>
        </VStack>
      </HStack>

      <Text mt={4} fontSize="xs" fontWeight="bold" color="var(--app-text-secondary)" letterSpacing="0.08em" textTransform="uppercase">
        {copy.challenges}
      </Text>
      <ScorePath
        challenges={getChallenges({ score, bestScore, finishedQuizzes, placement })}
        copy={copy}
        progress={progress}
        fill={getNextMilestoneFill(exactScore)}
        appLanguage={appLanguage}
        isLightTheme={isLightTheme}
      />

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
