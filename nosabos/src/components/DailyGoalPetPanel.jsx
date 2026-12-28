import React, { useMemo } from "react";
import {
  Badge,
  Box,
  HStack,
  IconButton,
  Text,
  VStack,
  useDisclosure,
} from "@chakra-ui/react";
import { FiHeart, FiTrendingDown, FiTrendingUp } from "react-icons/fi";
import { MdShowChart } from "react-icons/md";
import { TbEdit } from "react-icons/tb";
import {
  WaveBar,
  WAVE_BAR_PROGRESS_END,
  WAVE_BAR_PROGRESS_START,
} from "./WaveBar";
import { useThemeStore } from "../useThemeStore";
import {
  DEFAULT_SUPPORT_LANGUAGE,
  normalizeSupportLanguage,
} from "../constants/languages.js";
import {
  DAILY_GOAL_PET_DEFAULT_HEALTH,
  DAILY_GOAL_PET_HEALTH_GAIN,
  DAILY_GOAL_PET_HEALTH_LOSS,
  clampDailyGoalPetHealth,
} from "../utils/dailyGoalPet";
import { getEffectivePetType } from "../utils/petTypes";
import CompanionCustomizeModal from "./CompanionCustomizeModal";
import { getCustomizeModalCopy } from "./companionCustomizeCopy";
import { getPetStage } from "./companionStage";
import PaperPet from "./paperPet/PaperPet";

const APP_SURFACE_ELEVATED = "var(--app-surface-elevated)";
const APP_SURFACE_MUTED = "var(--app-surface-muted)";
const APP_BORDER = "var(--app-border)";
const APP_TEXT_PRIMARY = "var(--app-text-primary)";
const APP_TEXT_SECONDARY = "var(--app-text-secondary)";
const DAILY_XP_LABELS = {
  ar: "XP اليومية",
  de: "Tages-XP",
  en: "Daily XP",
  es: "XP diario",
  fr: "XP du jour",
  hi: "दैनिक XP",
  it: "XP giornalieri",
  ja: "デイリーXP",
  pt: "XP diário",
  zh: "每日 XP",
};

const COMPANION_LEVEL_LABELS = {
  ar: "المستوى",
  de: "Level",
  en: "Level",
  es: "Nivel",
  fr: "Niveau",
  hi: "स्तर",
  it: "Livello",
  ja: "レベル",
  pt: "Nível",
  zh: "等级",
};

function getCopy(lang) {
  if (lang === "ar") {
    return {
      title: "صاحبك",
      subtitle: "حافظ على صحته لما تحقق هدف XP اليومي.",
      health: "الصحة",
      happy: "مبسوط",
      healthy: "صحي",
      unhappy: "زعلان",
      stressed: "متوتر",
      unhealthy: "تعبان",
      dead: "غير نشط",
      reward: "الهدف اتحقق",
      penalty: "الهدف فاتك",
      rewardFooter: "الصحة بتعلى لحد {health}%",
      penaltyFooter: "الصحة بتنزل لحد {health}%",
      latestAchieved: "آخر تحديث: +{delta}% بعد تحقيق الهدف",
      latestMissed: "آخر تحديث: {delta}% بعد فوات الهدف",
      managementHint: "حقق هدف النهارده علشان يفضل قوي.",
      celebrationHint: "صحة صاحبك زادت النهارده.",
      rewardBadge: "مكافأة +{delta}%",
      penaltyBadge: "خطر -{delta}%",
      previewHint:
        "دي مجرد معاينة ومش هتغير الصحة الحقيقية لصاحبك.",
    };
  }

  if (lang === "hi") {
    return {
      title: "आपका साथी",
      subtitle: "अपना रोज़ का XP लक्ष्य पूरा करके इसकी सेहत अच्छी रखें।",
      health: "सेहत",
      happy: "खुश",
      healthy: "स्वस्थ",
      unhappy: "उदास",
      stressed: "तनावग्रस्त",
      unhealthy: "अस्वस्थ",
      dead: "निष्क्रिय",
      reward: "लक्ष्य पूरा",
      penalty: "लक्ष्य छूटा",
      rewardFooter: "सेहत {health}% तक बढ़ती है",
      penaltyFooter: "सेहत {health}% तक घटती है",
      latestAchieved: "नवीनतम अपडेट: लक्ष्य पूरा करने पर +{delta}%",
      latestMissed: "नवीनतम अपडेट: लक्ष्य चूकने पर {delta}%",
      managementHint: "इसे मजबूत रखने के लिए आज का लक्ष्य पूरा करें।",
      celebrationHint: "आज आपके साथी की सेहत बढ़ी है।",
      rewardBadge: "इनाम +{delta}%",
      penaltyBadge: "जोखिम -{delta}%",
      previewHint:
        "यह केवल पूर्वावलोकन है। इससे आपके साथी की असली सेहत नहीं बदलती।",
    };
  }

  if (lang === "zh") {
    return {
      title: "你的伙伴",
      subtitle: "完成每日 XP 目标，照顾它的健康。",
      health: "健康",
      happy: "开心",
      healthy: "健康",
      unhappy: "难过",
      stressed: "紧张",
      unhealthy: "不舒服",
      dead: "未激活",
      reward: "目标已完成",
      penalty: "目标未完成",
      rewardFooter: "健康值提升到 {health}%",
      penaltyFooter: "健康值下降到 {health}%",
      latestAchieved: "最新更新：完成目标获得 +{delta}%",
      latestMissed: "最新更新：未完成目标 {delta}%",
      managementHint: "完成今天的目标，让它保持强壮。",
      celebrationHint: "你的伙伴获得了健康提升。",
      rewardBadge: "奖励 +{delta}%",
      penaltyBadge: "风险 -{delta}%",
      previewHint: "这只是预览，不会改变真实健康值。",
    };
  }

  if (lang === "ja") {
    return {
      title: "あなたの相棒",
      subtitle: "毎日のXP目標を達成して元気を保ちましょう。",
      health: "健康",
      happy: "ごきげん",
      healthy: "元気",
      unhappy: "悲しい",
      stressed: "ストレス",
      unhealthy: "弱っています",
      dead: "力尽きた",
      reward: "目標達成",
      penalty: "目標未達",
      rewardFooter: "健康度が{health}%に上がります",
      penaltyFooter: "健康度が{health}%に下がります",
      latestAchieved: "最新更新: 目標達成で+{delta}%",
      latestMissed: "最新更新: 目標未達で{delta}%",
      managementHint: "今日の目標を達成して元気を保ちましょう。",
      celebrationHint: "相棒の健康度が上がりました。",
      rewardBadge: "報酬 +{delta}%",
      penaltyBadge: "リスク -{delta}%",
      previewHint:
        "プレビューのみです。実際の健康度は変わりません。",
    };
  }

  if (lang === "fr") {
    return {
      title: "Ton compagnon",
      subtitle: "Garde sa santé élevée en atteignant ton objectif XP quotidien.",
      health: "Santé",
      happy: "Heureux",
      healthy: "En forme",
      unhappy: "Triste",
      stressed: "Stressé",
      unhealthy: "Fragile",
      dead: "Épuisé",
      reward: "Objectif atteint",
      penalty: "Objectif manqué",
      rewardFooter: "La santé monte à {health}%",
      penaltyFooter: "La santé descend à {health}%",
      latestAchieved: "Dernière mise à jour : +{delta}% pour l'objectif atteint",
      latestMissed: "Dernière mise à jour : {delta}% pour l'objectif manqué",
      managementHint: "Atteins l'objectif aujourd'hui pour le garder fort.",
      celebrationHint: "Ton compagnon a reçu un bonus de santé.",
      rewardBadge: "Récompense +{delta}%",
      penaltyBadge: "Risque -{delta}%",
      previewHint:
        "Aperçu seulement. Cela ne change pas sa vraie santé.",
    };
  }

  if (lang === "it") {
    return {
      title: "Il tuo compagno",
      subtitle: "Mantieni alta la sua salute raggiungendo il tuo obiettivo XP giornaliero.",
      health: "Salute",
      happy: "Felice",
      healthy: "In salute",
      unhappy: "Triste",
      stressed: "Stressato",
      unhealthy: "Malaticcio",
      dead: "Morto",
      reward: "Obiettivo raggiunto",
      penalty: "Obiettivo mancato",
      rewardFooter: "La salute sale a {health}%",
      penaltyFooter: "La salute scende a {health}%",
      latestAchieved: "Ultimo aggiornamento: +{delta}% per aver raggiunto l'obiettivo",
      latestMissed: "Ultimo aggiornamento: {delta}% per aver mancato l'obiettivo",
      managementHint: "Raggiungi l'obiettivo oggi per mantenerlo forte.",
      celebrationHint: "Il tuo compagno ha ricevuto un aumento di salute.",
      rewardBadge: "Ricompensa +{delta}%",
      penaltyBadge: "Rischio -{delta}%",
      previewHint:
        "Solo anteprima. Non cambia la salute reale del compagno.",
    };
  }

  if (lang === "de") {
    return {
      title: "Dein Begleiter",
      subtitle: "Halte ihn gesund, indem du dein tägliches XP-Ziel erreichst.",
      health: "Gesundheit",
      happy: "Glücklich",
      healthy: "Gesund",
      unhappy: "Traurig",
      stressed: "Gestresst",
      unhealthy: "Kränklich",
      dead: "Inaktiv",
      reward: "Ziel erreicht",
      penalty: "Ziel verfehlt",
      rewardFooter: "Die Gesundheit steigt auf {health}%",
      penaltyFooter: "Die Gesundheit sinkt auf {health}%",
      latestAchieved: "Letzte Aktualisierung: +{delta}% für dein erreichtes Ziel",
      latestMissed: "Letzte Aktualisierung: {delta}% für dein verfehltes Ziel",
      managementHint: "Erreiche heute dein Ziel, damit er stark bleibt.",
      celebrationHint: "Dein Begleiter hat einen Gesundheitsschub bekommen.",
      rewardBadge: "Belohnung +{delta}%",
      penaltyBadge: "Risiko -{delta}%",
      previewHint:
        "Nur Vorschau. Das ändert die echte Gesundheit deines Begleiters nicht.",
    };
  }

  if (lang === "pt") {
    return {
      title: "Seu companheiro",
      subtitle: "Cuide da saúde dele alcançando sua meta diária de XP.",
      health: "Saúde",
      happy: "Feliz",
      healthy: "Saudável",
      unhappy: "Triste",
      stressed: "Estressado",
      unhealthy: "Doentinho",
      dead: "Morto",
      reward: "Meta concluída",
      penalty: "Meta não concluída",
      rewardFooter: "A saúde sobe para {health}%",
      penaltyFooter: "A saúde cai para {health}%",
      latestAchieved: "Última atualização: +{delta}% por cumprir sua meta",
      latestMissed: "Última atualização: {delta}% por não cumprir sua meta",
      managementHint: "Cumpra a meta de hoje para mantê-lo forte.",
      celebrationHint: "Seu companheiro recebeu um aumento de saúde.",
      rewardBadge: "Recompensa +{delta}%",
      penaltyBadge: "Risco -{delta}%",
      previewHint:
        "Isto é apenas uma visualização. Não muda a saúde real do seu companheiro.",
    };
  }

  if (lang === "es") {
    return {
      title: "Tu compañero",
      subtitle: "Cuida su salud cumpliendo tu meta diaria de XP.",
      health: "Salud",
      happy: "Feliz",
      healthy: "Saludable",
      unhappy: "Triste",
      stressed: "Estresado",
      unhealthy: "Enfermito",
      dead: "Muerto",
      reward: "Meta lograda",
      penalty: "Meta fallida",
      rewardFooter: "La salud sube a {health}%",
      penaltyFooter: "La salud baja a {health}%",
      latestAchieved: "Última actualización: +{delta}% por cumplir tu meta",
      latestMissed: "Última actualización: {delta}% por fallar tu meta",
      managementHint: "Cumple hoy para mantenerlo fuerte.",
      celebrationHint: "Tu compañero recibió un boost de salud.",
      rewardBadge: "Recompensa +{delta}%",
      penaltyBadge: "Riesgo -{delta}%",
      previewHint:
        "Vista previa solamente. No cambia la salud real de tu compañero.",
    };
  }

  return {
    title: "Your companion",
    subtitle: "Stay healthy by hitting your daily XP goal.",
    health: "Health",
    happy: "Happy",
    healthy: "Healthy",
    unhappy: "Unhappy",
    stressed: "Stressed",
    unhealthy: "Unhealthy",
    dead: "Dead",
    reward: "Goal success",
    penalty: "Goal failed",
    rewardFooter: "Health rises to {health}%",
    penaltyFooter: "Health drops to {health}%",
    latestAchieved: "Latest update: +{delta}% for hitting your goal",
    latestMissed: "Latest update: {delta}% for missing your goal",
    managementHint: "Hit today's goal to keep it strong.",
    celebrationHint: "Your companion got a health boost today.",
    rewardBadge: "Reward +{delta}%",
    penaltyBadge: "Risk -{delta}%",
    previewHint: "Preview only. This does not change your companion's real health.",
  };
}

function getCompanionLevelLabel(lang) {
  return COMPANION_LEVEL_LABELS[lang] || COMPANION_LEVEL_LABELS.en;
}

function CompanionCanvas({
  stage,
  petType = "ghost",
  isLightTheme,
  isCelebration = false,
  celebrationTone = "default",
  petLabel = "",
}) {
  const isUnlockCelebration = isCelebration && celebrationTone === "unlock";
  const canvasBackground = isCelebration
    ? isUnlockCelebration
      ? "rgba(255, 255, 255, 0.74)"
      : isLightTheme
      ? "rgba(255, 253, 249, 0.52)"
      : "rgba(255, 255, 255, 0.22)"
    : stage.background;

  return (
    <PaperPet
      petType={petType}
      mood={stage.key}
      label={`${petLabel}: ${stage.label}`}
      size={{ base: "96px", md: "144px" }}
      borderRadius={{ base: "lg", md: "xl" }}
      border="1px solid"
      borderColor={
        isUnlockCelebration
          ? "rgba(14, 165, 233, 0.18)"
          : isCelebration
          ? "rgba(255, 255, 255, 0.38)"
          : isLightTheme
            ? "rgba(91, 75, 58, 0.12)"
            : "whiteAlpha.300"
      }
      bg={canvasBackground}
    />
  );
}

export default function DailyGoalPetPanel({
  lang = "en",
  health = DAILY_GOAL_PET_DEFAULT_HEALTH,
  variant = "setup",
  celebrationTone = "default",
  showPreview = true,
  // Custom companion name; falls back to the localized default ("Your
  // companion") when empty. Edited from the daily-quest pet panel.
  petName = "",
  petType = "ghost",
  companionLevel = 1,
  dailyXp = null,
  dailyGoalXp = null,
  // When provided, a pencil button by the title opens the customize modal.
  onCustomizePet = null,
}) {
  const themeMode = useThemeStore((s) => s.themeMode);
  const isLightTheme = themeMode === "light";
  const resolvedLang = normalizeSupportLanguage(lang, DEFAULT_SUPPORT_LANGUAGE);
  const copy = useMemo(() => getCopy(resolvedLang), [resolvedLang]);
  const safeHealth = clampDailyGoalPetHealth(health);
  const safeCompanionLevel = Math.max(
    1,
    Math.floor(Number(companionLevel) || 1),
  );
  const displayTitle =
    (typeof petName === "string" && petName.trim()) || copy.title;
  const resolvedPetType = getEffectivePetType(petType, safeCompanionLevel);
  const companionLevelText = `${getCompanionLevelLabel(
    resolvedLang,
  )} ${safeCompanionLevel}`;
  const stage = useMemo(
    () => getPetStage(safeHealth, copy, isLightTheme),
    [copy, isLightTheme, safeHealth],
  );
  const isCelebration = variant === "celebration";
  const isUnlockCelebration = isCelebration && celebrationTone === "unlock";
  const canCustomize = typeof onCustomizePet === "function" && !isCelebration;
  const customizeModalCopy = getCustomizeModalCopy(resolvedLang);
  const customizeModal = useDisclosure();
  const rewardColor = isLightTheme ? "#48765f" : "green.200";
  const penaltyColor = isLightTheme ? "#a06a3b" : "orange.200";
  const previewCardBg = isLightTheme ? APP_SURFACE_ELEVATED : "blackAlpha.220";
  const panelBg = isUnlockCelebration
    ? "linear-gradient(180deg, rgba(252, 254, 255, 0.96) 0%, rgba(232, 250, 255, 0.92) 100%)"
    : isCelebration
    ? isLightTheme
      ? stage.background
      : "rgba(255, 255, 255, 0.18)"
    : stage.background;
  const panelBorderColor = isUnlockCelebration
    ? "rgba(207, 250, 254, 0.86)"
    : isCelebration
    ? "rgba(255, 255, 255, 0.38)"
    : isLightTheme
      ? APP_BORDER
      : "transparent";
  const panelTextColor = isUnlockCelebration
    ? "#1f2937"
    : isLightTheme
      ? APP_TEXT_PRIMARY
      : undefined;
  const panelSecondaryTextColor = isUnlockCelebration
    ? "#0f766e"
    : isLightTheme
      ? APP_TEXT_SECONDARY
      : undefined;
  const panelBadgeBg = isUnlockCelebration
    ? "rgba(6, 182, 212, 0.16)"
    : isLightTheme
      ? stage.badgeBg
      : undefined;
  const panelBadgeColor = isUnlockCelebration
    ? "#0f766e"
    : isLightTheme
      ? stage.badgeColor
      : undefined;

  return (
    <>
    <Box
      bg={panelBg}
      border="1px solid"
      borderColor={panelBorderColor}
      borderRadius="2xl"
      boxShadow={
        isUnlockCelebration
          ? "inset 0 1px 0 rgba(255,255,255,0.72), 0 18px 38px rgba(8,145,178,0.16)"
          : undefined
      }
      p={{ base: isCelebration ? 2.5 : 3, md: isCelebration ? 4 : 5 }}
      w="100%"
    >
      <VStack spacing={{ base: 3, md: 4 }} align="stretch">
        <HStack
          align="flex-start"
          justify="space-between"
          spacing={{ base: 3, md: 4 }}
          flexDirection="row"
        >
          <VStack align="stretch" spacing={{ base: 1.5, md: 2 }} flexShrink={0}>
            <CompanionCanvas
              stage={stage}
              petType={resolvedPetType}
              petLabel={petName || customizeModalCopy[resolvedPetType]}
              isLightTheme={isLightTheme}
              isCelebration={isCelebration}
              celebrationTone={celebrationTone}
            />
            <Badge
              colorScheme={stage.colorScheme}
              bg={panelBadgeBg}
              color={panelBadgeColor}
              alignSelf="center"
              px={{ base: 2, md: 3 }}
              py={{ base: 0.35, md: 1 }}
              borderRadius="md"
              fontSize={{ base: "0.62rem", md: "0.78rem" }}
            >
              {stage.label}
            </Badge>
          </VStack>

          <VStack
            align="stretch"
            spacing={{ base: 2, md: 3 }}
            flex="1"
            minW={0}
          >
            <VStack align="stretch" spacing={{ base: 0.5, md: 1 }}>
              <HStack
                spacing={{ base: 1, md: 1.5 }}
                align="center"
                flexWrap="wrap"
                rowGap={1}
              >
                {canCustomize ? (
                  <IconButton
                    aria-label={customizeModalCopy.edit}
                    icon={<Box as={TbEdit} boxSize={{ base: 3.5, md: 5 }} position="relative" top={{ base: "-0.5px", md: "0.25px" }} />}
                    size="sm"
                    variant="ghost"
                    w={{ base: 5, md: 8 }}
                    h={{ base: 5, md: 8 }}
                    minW={{ base: 5, md: 8 }}
                    p={0}
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    alignSelf="center"
                    flexShrink={0}
                    color={isLightTheme ? APP_TEXT_SECONDARY : "whiteAlpha.800"}
                    _hover={{
                      bg: isLightTheme ? APP_SURFACE_MUTED : "whiteAlpha.200",
                    }}
                    onClick={customizeModal.onOpen}
                  />
                ) : null}
                <Text
                  fontSize={{ base: "sm", sm: "lg", md: "xl" }}
                  fontWeight="bold"
                  lineHeight="1.1"
                  color={panelTextColor}
                  noOfLines={2}
                  wordBreak="break-word"
                >
                  {displayTitle}
                </Text>
              </HStack>
              {!isCelebration ? (
                <Text
                  fontSize="10px"
                  color={isLightTheme ? APP_TEXT_SECONDARY : undefined}
                  opacity={isLightTheme ? 1 : 0.9}
                  lineHeight="1.35"
                >
                  {copy.subtitle}
                </Text>
              ) : null}
            </VStack>

            <VStack align="stretch" spacing={{ base: 1.5, md: 2 }}>
              <HStack justify="space-between" align="center">
                <HStack spacing={2}>
                  <Box
                    as={FiHeart}
                    color={isLightTheme ? "#ce7a8c" : "pink.200"}
                    boxSize={{ base: 3.5, md: 4 }}
                  />
                  <Text
                    fontSize={{ base: "xs", md: "sm" }}
                    fontWeight="semibold"
                    color={panelSecondaryTextColor}
                  >
                    {copy.health}
                  </Text>
                </HStack>
                <Text
                  fontSize={{ base: "sm", md: "md" }}
                  fontWeight="bold"
                  lineHeight="1"
                  color={panelTextColor}
                >
                  {safeHealth}%
                </Text>
              </HStack>

              <Box w="100%">
                <WaveBar
                  value={safeHealth}
                  height={14}
                  start={WAVE_BAR_PROGRESS_START}
                  end={WAVE_BAR_PROGRESS_END}
                  // Health is a static state here (e.g. full at onboarding) — only
                  // animate the fill when a celebration is showing a health gain.
                  animateFill={isCelebration}
                  bg={
                    isLightTheme
                      ? "rgba(255, 255, 255, 0.58)"
                      : "rgba(255,255,255,0.22)"
                  }
                  border={
                    isLightTheme
                      ? "rgba(91, 75, 58, 0.10)"
                      : "rgba(255,255,255,0.14)"
                  }
                />
              </Box>
            </VStack>

            {Number(dailyGoalXp) > 0 && dailyXp !== null ? (() => {
              const goal = Math.max(1, Number(dailyGoalXp) || 0);
              const earned = Math.max(0, Number(dailyXp) || 0);
              const rawPercent = Math.round((earned / goal) * 100);
              const pct = Math.min(100, rawPercent);
              return (
                <VStack align="stretch" spacing={{ base: 1.5, md: 2 }}>
                  <HStack justify="space-between" align="center">
                    <HStack spacing={2}>
                      <Box
                        as={MdShowChart}
                        color={isLightTheme ? "#b7791f" : "yellow.200"}
                        boxSize={{ base: 3.5, md: 4 }}
                      />
                      <Text
                        fontSize={{ base: "xs", md: "sm" }}
                        fontWeight="semibold"
                        color={panelSecondaryTextColor}
                      >
                        {DAILY_XP_LABELS[resolvedLang] || DAILY_XP_LABELS.en}
                      </Text>
                    </HStack>
                    <Text
                      fontSize={{ base: "sm", md: "md" }}
                      fontWeight="bold"
                      lineHeight="1"
                      color={panelTextColor}
                    >
                      {rawPercent}%
                    </Text>
                  </HStack>

                  <Box w="100%">
                    <WaveBar
                      value={pct}
                      height={14}
                      start="#fbbf24"
                      end="#f59e0b"
                      bg={
                        isLightTheme
                          ? "rgba(255, 255, 255, 0.58)"
                          : "rgba(255,255,255,0.22)"
                      }
                      border={
                        isLightTheme
                          ? "rgba(91, 75, 58, 0.10)"
                          : "rgba(255,255,255,0.14)"
                      }
                    />
                  </Box>
                </VStack>
              );
            })() : null}
          </VStack>
        </HStack>

        {showPreview ? (
          <HStack
            spacing={{ base: 2, md: 3 }}
            align="stretch"
            w="100%"
            maxW={{ base: "100%", md: "520px" }}
            alignSelf="center"
          >
            <Box
              flex="1"
              bg={previewCardBg}
              border="1px solid"
              borderColor={isLightTheme ? APP_BORDER : "transparent"}
              borderRadius="xl"
              p={{ base: 2.5, md: 3 }}
              textAlign="center"
            >
              <HStack
                spacing={{ base: 1.5, md: 2 }}
                mb={{ base: 1, md: 2 }}
                align="flex-start"
                justify="center"
              >
                <Box
                  as={FiTrendingUp}
                  color={rewardColor}
                  boxSize={{ base: 3.5, md: 4 }}
                  mt="1px"
                />
                <Text
                  fontSize={{ base: "xs", md: "sm" }}
                  fontWeight="semibold"
                  lineHeight="1.2"
                  color={isLightTheme ? APP_TEXT_PRIMARY : undefined}
                >
                  {copy.reward}
                </Text>
              </HStack>
              <HStack spacing={1.5} align="baseline" justify="center">
                <Text
                  fontSize={{ base: "2xl", md: "lg" }}
                  fontWeight="bold"
                  color={rewardColor}
                  lineHeight="1"
                >
                  +{DAILY_GOAL_PET_HEALTH_GAIN}%
                </Text>
                <Text
                  fontSize="xs"
                  fontWeight="medium"
                  color={isLightTheme ? APP_TEXT_SECONDARY : "whiteAlpha.700"}
                  lineHeight="1"
                  textTransform="lowercase"
                >
                  {copy.health}
                </Text>
              </HStack>
            </Box>

            <Box
              flex="1"
              bg={previewCardBg}
              border="1px solid"
              borderColor={isLightTheme ? APP_BORDER : "transparent"}
              borderRadius="xl"
              p={{ base: 2.5, md: 3 }}
              textAlign="center"
            >
              <HStack
                spacing={{ base: 1.5, md: 2 }}
                mb={{ base: 1, md: 2 }}
                align="flex-start"
                justify="center"
              >
                <Box
                  as={FiTrendingDown}
                  color={penaltyColor}
                  boxSize={{ base: 3.5, md: 4 }}
                  mt="1px"
                />
                <Text
                  fontSize={{ base: "xs", md: "sm" }}
                  fontWeight="semibold"
                  lineHeight="1.2"
                  color={isLightTheme ? APP_TEXT_PRIMARY : undefined}
                >
                  {copy.penalty}
                </Text>
              </HStack>
              <HStack spacing={1.5} align="baseline" justify="center">
                <Text
                  fontSize={{ base: "2xl", md: "lg" }}
                  fontWeight="bold"
                  color={penaltyColor}
                  lineHeight="1"
                >
                  -{DAILY_GOAL_PET_HEALTH_LOSS}%
                </Text>
                <Text
                  fontSize="xs"
                  fontWeight="medium"
                  color={isLightTheme ? APP_TEXT_SECONDARY : "whiteAlpha.700"}
                  lineHeight="1"
                  textTransform="lowercase"
                >
                  {copy.health}
                </Text>
              </HStack>
            </Box>
          </HStack>
        ) : null}
      </VStack>
    </Box>
    {canCustomize ? (
      <CompanionCustomizeModal
        isOpen={customizeModal.isOpen}
        onClose={customizeModal.onClose}
        lang={resolvedLang}
        isLightTheme={isLightTheme}
        petName={petName}
        petType={petType}
        companionLevel={safeCompanionLevel}
        placeholder={copy.title}
        stage={stage}
        onSubmit={onCustomizePet}
      />
    ) : null}
    </>
  );
}
