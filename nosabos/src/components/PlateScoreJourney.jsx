import React, { useEffect, useRef } from "react";
import { Box, HStack, Text, VStack } from "@chakra-ui/react";
import {
  FiBookOpen, FiCalendar, FiCompass, FiHeadphones, FiHeart,
  FiHome, FiMapPin, FiMessageCircle, FiPenTool, FiStar,
  FiUsers, FiBriefcase, FiZap, FiCoffee,
} from "react-icons/fi";
import { APP_DAILY_QUEST_RADIUS, APP_SQUIRCLE_SHAPE } from "../theme";
import { LANGUAGE_FALLBACK_LABELS } from "../constants/languages";
import { useThemeStore } from "../useThemeStore";
import { ELO_SKILLS, practiceLevelForScore } from "../utils/performanceEloModel";
import { getScoreMilestoneProgress, SCORE_MILESTONES } from "../utils/scoreMilestones";
import { ImmersionTasksContent } from "./ImmersionTasksContent";

const ICONS = {
  spark: FiZap, voice: FiMessageCircle, heart: FiHeart, people: FiUsers,
  ear: FiHeadphones, book: FiBookOpen, calendar: FiCalendar, food: FiCoffee,
  home: FiHome, note: FiPenTool, map: FiMapPin, story: FiBookOpen,
  compass: FiCompass, work: FiBriefcase, star: FiStar,
};
const COPY = {
  en: { score: "Score", calibrating: "Calibrating — your Score settles as you practice", skills: "Your skills", ahead: "Strength", focus: "Focus area" },
  es: { score: "Puntuación", calibrating: "Calibrando: tu puntuación se ajusta mientras practicas", skills: "Tus habilidades", ahead: "Fuerte", focus: "Por reforzar" },
  pt: { score: "Pontuação", calibrating: "Calibrando — sua pontuação se ajusta enquanto você pratica", skills: "Suas habilidades", ahead: "Ponto forte", focus: "Para reforçar" },
  fr: { score: "Score", calibrating: "Calibrage — ton score se stabilise à mesure que tu pratiques", skills: "Tes compétences", ahead: "Point fort", focus: "À renforcer" },
  de: { score: "Punktzahl", calibrating: "Kalibrierung — deine Punktzahl pendelt sich beim Üben ein", skills: "Deine Fähigkeiten", ahead: "Stärke", focus: "Ausbaufähig" },
  it: { score: "Punteggio", calibrating: "Calibrazione: il punteggio si assesta mentre ti eserciti", skills: "Le tue abilità", ahead: "Punto forte", focus: "Da rinforzare" },
  ja: { score: "スコア", calibrating: "調整中 — 練習するほどスコアが安定します", skills: "スキル", ahead: "得意", focus: "伸ばしどころ" },
  zh: { score: "分数", calibrating: "校准中——练习越多，分数越稳定", skills: "你的技能", ahead: "强项", focus: "待加强" },
  ru: { score: "Счёт", calibrating: "Калибровка — счёт стабилизируется по мере практики", skills: "Твои навыки", ahead: "Сильная сторона", focus: "Над чем работать" },
  ar: { score: "النقاط", calibrating: "بنظبط — نقاطك هتستقر وانت بتتمرن", skills: "مهاراتك", ahead: "نقطة قوة", focus: "محتاجة شغل" },
  hi: { score: "स्कोर", calibrating: "कैलिब्रेट हो रहा है — अभ्यास के साथ स्कोर स्थिर होगा", skills: "आपके कौशल", ahead: "मज़बूत", focus: "सुधार करें" },
};

const SKILL_LABELS = {
  speaking: { en: "Speaking", es: "Hablar", pt: "Fala", fr: "Oral", de: "Sprechen", it: "Parlato", ja: "スピーキング", zh: "口语", ru: "Говорение", ar: "التحدث", hi: "बोलना" },
  grammar: { en: "Grammar", es: "Gramática", pt: "Gramática", fr: "Grammaire", de: "Grammatik", it: "Grammatica", ja: "文法", zh: "语法", ru: "Грамматика", ar: "القواعد", hi: "व्याकरण" },
  vocabulary: { en: "Vocabulary", es: "Vocabulario", pt: "Vocabulário", fr: "Vocabulaire", de: "Wortschatz", it: "Lessico", ja: "語彙", zh: "词汇", ru: "Лексика", ar: "المفردات", hi: "शब्दावली" },
  comprehension: { en: "Understanding", es: "Comprensión", pt: "Compreensão", fr: "Compréhension", de: "Verstehen", it: "Comprensione", ja: "理解", zh: "理解", ru: "Понимание", ar: "الفهم", hi: "समझ" },
  pronunciation: { en: "Pronunciation", es: "Pronunciación", pt: "Pronúncia", fr: "Prononciation", de: "Aussprache", it: "Pronuncia", ja: "発音", zh: "发音", ru: "Произношение", ar: "النطق", hi: "उच्चारण" },
};

// An offset this far (internal Elo points) from the overall rating reads as a
// real strength or focus area rather than noise.
const SKILL_SIGNAL_OFFSET = 25;

function SkillProfile({ skillProfile, copy, appLanguage, isLightTheme }) {
  const entries = ELO_SKILLS.filter((skill) => skillProfile?.[skill]);
  if (!entries.length) return null;
  const accentUp = isLightTheme ? "#15803D" : "#86efac";
  const accentDown = isLightTheme ? "#B45309" : "#fcd34d";
  return (
    <Box mt={4} pt={4} borderTop="1px solid var(--app-border)">
      <Text fontSize="xs" fontWeight="bold" color="var(--app-text-secondary)" letterSpacing="0.08em" textTransform="uppercase" mb={2}>
        {copy.skills}
      </Text>
      <Box display="grid" gridTemplateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap={2}>
        {entries.map((skill) => {
          const { level, offset } = skillProfile[skill];
          const ahead = offset >= SKILL_SIGNAL_OFFSET;
          const behind = offset <= -SKILL_SIGNAL_OFFSET;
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

export default function PlateScoreJourney({ score, targetLang = "es", appLanguage = "en", immersion = null, petType = "ghost", skillProfile = null, calibrating = false }) {
  const isLightTheme = useThemeStore((s) => s.themeMode) === "light";
  const progress = getScoreMilestoneProgress(score);
  const copy = COPY[appLanguage] || COPY.en;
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
          <Text fontSize="xs" fontWeight="bold" color="var(--app-text-secondary)" letterSpacing="0.08em" textTransform="uppercase">
            {language} {copy.score}
          </Text>
          <HStack spacing={3} align="baseline">
            <Text fontSize={{ base: "56px", md: "64px" }} lineHeight="1" fontWeight="black" color="var(--app-text-primary)" fontVariantNumeric="tabular-nums">
              {progress.score.toLocaleString(appLanguage)}
            </Text>
          </HStack>
        </VStack>
        <Text fontSize="sm" fontWeight="bold" color="var(--app-text-secondary)" pt={1}>
          {practiceLevelForScore(progress.score)}
        </Text>
      </HStack>
      {calibrating ? (
        <Text
          mt={2}
          display="inline-block"
          fontSize="xs"
          fontWeight="semibold"
          color={isLightTheme ? "#0e7490" : "#a5f3fc"}
          bg={isLightTheme ? "rgba(8, 145, 178, 0.10)" : "rgba(103, 232, 249, 0.12)"}
          borderRadius="full"
          px={2.5}
          py={0.5}
        >
          {copy.calibrating}
        </Text>
      ) : null}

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
