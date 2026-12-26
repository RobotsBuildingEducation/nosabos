import useUserStore from "../hooks/useUserStore";
import { useHandsFreeActivityControl, useHandsFreeVoiceAdapter } from "../hooks/useHandsFreeVoiceStore";
import { resolveVoiceChoiceIndex } from "../utils/handsFreeVoice";
import { resolveLessonMapVoiceSelection } from "../utils/lessonMapVoice.js";
import { prepareSkillTreeLesson, preparationContext } from "../features/lessonPreparation/runtime";
import { lessonPreparationScope } from "../features/lessonPreparation/session";
import useGoalFocusStore from "../hooks/useGoalFocusStore";
import React, {
  Suspense,
  lazy,
  memo,
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
} from "react";
import {
  Box,
  VStack,
  HStack,
  Text,
  Button,
  Progress,
  Badge,
  useColorModeValue,
  Container,
  Heading,
  IconButton,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  Flex,
  Center,
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
} from "@chakra-ui/react";
import { CloseIcon } from "@chakra-ui/icons";
import {
  LuBlocks,
  LuChartColumnIncreasing,
  LuSparkles,
} from "react-icons/lu";
import CEFRLevelNavigator from "./CEFRLevelNavigator";
import CourseProgressHeader from "./CourseProgressHeader";
import { useThemeStore } from "../useThemeStore";
import { APP_SQUIRCLE_SHAPE } from "../theme";
import { isMasterUnlockActive } from "../utils/masterUnlock";
import {
  RiLockLine,
  RiCheckLine,
  RiStarLine,
  RiTrophyLine,
  RiBookOpenLine,
  RiPencilLine,
  RiHistoryLine,
  RiHandHeartLine,
  RiUserVoiceLine,
  RiQuestionLine,
  RiQuestionAnswerLine,
  RiHeartLine,
  RiNumbersLine,
  RiRestaurantLine,
  RiTimeLine,
  RiCalendarLine,
  RiTeamLine,
  RiMapPinLine,
  RiCompassLine,
  RiBusLine,
  RiShoppingCartLine,
  RiShirtLine,
  RiPaletteLine,
  RiEmotionLine,
  RiFootballLine,
  RiMusicLine,
  RiBook2Line,
  RiHistoryFill,
  RiSuitcaseLine,
  RiCloudyLine,
  RiBodyScanLine,
  RiHeartPulseLine,
  RiPlantLine,
  RiGlobalLine,
  RiLightbulbLine,
  RiMegaphoneLine,
  RiNewspaperLine,
  RiBriefcaseLine,
  RiQuillPenLine,
  RiPaintBrushLine,
  RiClapperboardLine,
  RiSmartphoneLine,
  RiFlaskLine,
  RiBitCoinLine,
  RiScalesLine,
  RiEarthLine,
  // Additional icons for more variety
  RiUserAddLine,
  RiChatSmileLine,
  RiPhoneLine,
  RiMoneyDollarCircleLine,
  RiCakeLine,
  RiSunLine,
  RiMoonLine,
  RiShoppingBag3Line,
  RiHome4Line,
  RiFlightTakeoffLine,
  RiWalkLine,
  RiRunLine,
  RiRoadMapLine,
  RiDirectionLine,
  RiStore2Line,
  RiShoppingBasketLine,
  RiAppleLine,
  RiLeafLine,
  RiTShirt2Line,
  RiDoorLine,
  RiAlarmLine,
  RiCalendarCheckLine,
  RiCalendarEventLine,
  RiCalendar2Line,
  RiTimer2Line,
  RiHourglassLine,
  RiParentLine,
  RiUserHeartLine,
  RiGroupLine,
  RiBrushLine,
  RiContrastLine,
  RiDropLine,
  RiFridgeLine,
  RiKnifeLine,
  RiBookReadLine,
  RiBook3Line,
  RiBookletLine,
  RiArticleLine,
  RiFileTextLine,
  RiDraftLine,
  RiFileList3Line,
  RiHospitalLine,
  RiStethoscopeLine,
  RiMentalHealthLine,
  RiHeartAddLine,
  RiFirstAidKitLine,
  RiGraduationCapLine,
  RiSchoolLine,
  RiPencilRulerLine,
  RiGovernmentLine,
  RiAuctionLine,
  RiBarChartLine,
  RiLineChartLine,
  RiPieChartLine,
  RiPresentationLine,
  RiMicLine,
  RiVoiceprintLine,
  RiSpeakerLine,
  RiChatQuoteLine,
  RiMessageLine,
  RiQuestionAnswerFill,
  RiFeedbackFill,
  RiDiscussFill,
  RiChatCheckLine,
  RiUserSmileLine,
  RiEmotionHappyLine,
  RiEmotionNormalLine,
  RiEmotionUnhappyLine,
  RiThumbUpLine,
  RiThumbDownLine,
  RiHeart3Line,
  RiDislikeLine,
  RiEye2Line,
  RiEyeLine,
  RiUserLine,
  RiUser3Line,
  RiAccountCircleLine,
  RiMapLine,
  RiBuilding4Line,
  RiBuildingLine,
  RiCommunityLine,
  RiCarLine,
  RiSailboatLine,
  RiCompass3Line,
  RiNavigationLine,
  RiSignpostLine,
  RiRestaurant2Line,
  RiGamepadLine,
  RiBasketballLine,
  RiCameraLine,
  RiGalleryLine,
  RiImage2Line,
  RiMedalLine,
  RiAwardLine,
  RiVipCrownLine,
  RiLightbulbFlashLine,
  RiNodeTree,
  RiFocus3Line,
  RiCheckboxCircleLine,
  RiTodoLine,
  RiPlayListAddLine,
  RiFileEditLine,
  RiEditLine,
  RiEdit2Line,
  RiInkBottleLine,
  RiPenNibLine,
  RiMarkPenLine,
  RiArtboardLine,
  RiDashboardLine,
  RiPieChart2Line,
  RiStockLine,
  RiBriefcase4Line,
  RiBriefcase5Line,
  RiSuitcase2Line,
  RiAncientGateLine,
  RiBuilding2Line,
  RiSparklingLine,
  RiSparklingFill,
  RiStarSmileLine,
  RiFireLine,
  RiTreeLine,
  RiSeedlingLine,
  RiRecycleLine,
  RiGlobeLine,
  RiCompass2Line,
  RiFlagLine,
  RiFlag2Line,
  RiMedalFill,
  RiAwardFill,
  RiCheckboxLine,
} from "react-icons/ri";
import {
  loadLearningPath,
  loadMultiLevelLearningPath,
  SKILL_STATUS,
} from "../data/skillTree/index.js";
import { translateSkillTreeTextToArabic } from "../data/skillTree/arabicLocalizer";
import { translateSkillTreeTextToChinese } from "../data/skillTree/chineseLocalizer";
import { translateSkillTreeTextToHindi } from "../data/skillTree/hindiLocalizer";
import { translateSkillTreeTextToJapanese } from "../data/skillTree/japaneseLocalizer";
import { translations } from "../utils/translation";
import {
  getLanguageDirection,
  normalizeSupportLanguage,
} from "../constants/languages";
import { FiTarget } from "react-icons/fi";
import { WaveBar } from "./WaveBar";
import {
  getAllLessonProgress,
  getAllFlashcardProgress,
} from "../utils/cefrProgress";
import { getLessonProgressPercent } from "../utils/lessonProgress";
import { getSkillTreeLessonStatus, createUnitRenderProgressSelector } from "../utils/skillTreeRenderProgress";
import { CEFR_LEVELS } from "../data/flashcards/constants";
import { isContentUnlockedByPlacement } from "../utils/proficiencyPlacement.js";
import { MdOutlineDescription } from "react-icons/md";
import { FaMicrophone } from "react-icons/fa";
import { TbLanguage } from "react-icons/tb";
import useSoundSettings from "../hooks/useSoundSettings";
import useModalStore from "../hooks/useModalStore";
import { selectSound } from "../constants/sounds";
import { buildGameReviewContext } from "../utils/gameReviewContext";
import {
  getLessonAgenda,
  getLocalizedAgendaLabel,
} from "../utils/lessonCurriculum";
import {
  getTutorStarterPreviewAgendaItems,
  isTutorStarterLesson,
} from "../utils/tutorStarterAgenda";
import { prepareTutorialGameScenario } from "../utils/tutorialGameLoader";
import { waitForGameLoaderExploration } from "../utils/gameLoaderTiming";
import { GAME_LOADING_MESSAGES } from "../utils/gameLoadingMessages";
import {
  nativeModalMotionProps,
  nativeOverlayMotionProps,
} from "../utils/modalMotion";
import FeatureErrorBoundary from "./FeatureErrorBoundary.jsx";
import InactiveFreezeBoundary from "./InactiveFreezeBoundary.jsx";
import LoadingEllipsis from "./LoadingEllipsis.jsx";
import { useIsDesktop, useResponsiveValue } from "../hooks/useMediaBreakpoint";

const LoadingMiniGame = lazy(() => import("./LoadingMiniGame"));
const Conversations = lazy(() => import("./Conversations"));
const FlashcardSkillTree = lazy(() => import("./FlashcardSkillTree"));
const Tutor = lazy(() => import("./Tutor"));
const KeepAliveConversations = memo(Conversations);
const KeepAliveFlashcardSkillTree = memo(FlashcardSkillTree);
const KeepAliveTutor = memo(Tutor);

function SkillTreeModeFallback() {
  return (
    <Center minH="260px" py={12}>
      <LoadingEllipsis />
    </Center>
  );
}
const LESSON_OBJECTIVES_LABELS = {
  en: "Lesson objectives",
  es: "Objetivos de la lección",
  pt: "Objetivos da lição",
  it: "Obiettivi della lezione",
  fr: "Objectifs de la leçon",
  de: "Lernziele",
  ja: "レッスンの目標",
  hi: "पाठ के उद्देश्य",
  ar: "أهداف الدرس",
  zh: "课程目标",
};

const hexToRgb = (hex) => {
  if (typeof hex !== "string") return null;

  const normalized = hex.replace("#", "");
  const fullHex =
    normalized.length === 3
      ? normalized
          .split("")
          .map((char) => char + char)
          .join("")
      : normalized;

  if (fullHex.length !== 6) return null;

  const value = Number.parseInt(fullHex, 16);
  if (Number.isNaN(value)) return null;

  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
};

const rgbToHex = ({ r, g, b }) => {
  const toHex = (channel) =>
    Math.max(0, Math.min(255, Math.round(channel)))
      .toString(16)
      .padStart(2, "0");

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
};

const KEEP_ALIVE_PATH_MODES = [
  "path",
  "flashcards",
  "conversations",
  "tutor",
  // "plate" renders nothing inside SkillTree (the Daily Plate home is owned
  // by App.jsx) but must normalize to itself so no other mode shows through.
  "plate",
];
const normalizeKeepAlivePathMode = (mode) =>
  KEEP_ALIVE_PATH_MODES.includes(mode) ? mode : "path";
const isKeepAliveModeVisible = (pathMode, mode) =>
  normalizeKeepAlivePathMode(pathMode) === mode;

function detectTouchWebKit() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return isIOS && /WebKit/i.test(ua);
}

function detectCoarsePointer() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches
  );
}

const SHOULD_KEEP_ALIVE_MODES = !detectTouchWebKit();
const SHOULD_RENDER_DECORATIVE_FILTERS =
  !detectTouchWebKit() && !detectCoarsePointer();

const mixHexColors = (baseHex, mixHex, amount = 0.5) => {
  const base = hexToRgb(baseHex);
  const mix = hexToRgb(mixHex);
  if (!base || !mix) return baseHex;

  const weight = Math.max(0, Math.min(1, amount));

  return rgbToHex({
    r: base.r + (mix.r - base.r) * weight,
    g: base.g + (mix.g - base.g) * weight,
    b: base.b + (mix.b - base.b) * weight,
  });
};

const hexToRgba = (hex, alpha) => {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
};

const getDisplayText = (textObj, supportLang = "en") => {
  if (!textObj) return "";
  if (typeof textObj === "string") return textObj;
  const fallback = textObj.en || textObj.es || Object.values(textObj)[0] || "";
  if (supportLang === "bilingual") {
    const en = textObj.en || "";
    const es = textObj.es || "";
    if (en && es && en !== es) {
      return `${en} / ${es}`;
    }
    return en || es || fallback;
  }
  if (supportLang === "ja" && !textObj.ja) {
    return translateSkillTreeTextToJapanese(fallback);
  }
  if (supportLang === "hi" && !textObj.hi) {
    return translateSkillTreeTextToHindi(fallback);
  }
  if (supportLang === "ar" && !textObj.ar) {
    return translateSkillTreeTextToArabic(fallback);
  }
  if (supportLang === "zh" && !textObj.zh) {
    return translateSkillTreeTextToChinese(fallback);
  }
  return textObj[supportLang] || fallback;
};

// Get app language from localStorage (UI language setting)
const getAppLanguage = () => {
  if (typeof window !== "undefined") {
    return normalizeSupportLanguage(localStorage.getItem("appLanguage"));
  }
  return normalizeSupportLanguage();
};

// Helper to get UI display text using appLanguage (for titles, descriptions, etc.)
const getUIDisplayText = (textObj) => {
  if (!textObj) return "";
  if (typeof textObj === "string") return textObj;
  const lang = getAppLanguage();
  const fallback = textObj.en || textObj.es || Object.values(textObj)[0] || "";
  if (lang === "ja" && !textObj.ja) {
    return translateSkillTreeTextToJapanese(fallback);
  }
  if (lang === "hi" && !textObj.hi) {
    return translateSkillTreeTextToHindi(fallback);
  }
  if (lang === "ar" && !textObj.ar) {
    return translateSkillTreeTextToArabic(fallback);
  }
  if (lang === "zh" && !textObj.zh) {
    return translateSkillTreeTextToChinese(fallback);
  }
  return textObj[lang] || fallback;
};

// Helper to get translations for UI elements - uses appLanguage for UI text
const getTranslation = (key, params = {}, languageOverride) => {
  const lang = normalizeSupportLanguage(languageOverride || getAppLanguage());
  const dict = translations[lang] ?? translations.en;
  const raw = dict[key] || translations.en?.[key] || key;
  if (typeof raw !== "string") return raw;
  return raw.replace(/\{(\w+)\}/g, (_, k) =>
    params[k] != null ? String(params[k]) : `{${k}}`,
  );
};

const CEFR_LEVEL_COLORS = {
  "Pre-A1": "violet",
  A1: "green",
  A2: "blue",
  B1: "purple",
  B2: "orange",
  C1: "red",
  C2: "pink",
};

// Icon mapping for different learning modes
const MODE_ICONS = {
  vocabulary: RiBook2Line,
  grammar: RiPencilLine,
  realtime: FaMicrophone,
  stories: MdOutlineDescription,
  reading: RiBookOpenLine,
  game: RiGamepadLine,
};

// Map vocabulary library topics to contextual icons
const TOPIC_ICON_MAP = {
  // Basic communication
  greetings: RiHandHeartLine,
  introductions: RiUserVoiceLine,
  "question words": RiQuestionAnswerLine,

  // Numbers and counting
  numbers: RiNumbersLine,

  // Time and dates
  time: RiTimeLine,
  "time expressions": RiHistoryLine,
  "days of week": RiCalendarLine,

  // Food and dining
  "food and drinks": RiRestaurantLine,

  // Daily life
  "daily activities": RiTimeLine,
  preferences: RiHeartLine,

  // People and relationships
  family: RiTeamLine,
  "physical descriptions": RiEmotionLine,
  personality: RiEmotionLine,

  // Places and navigation
  places: RiMapPinLine,
  directions: RiCompassLine,
  transportation: RiBusLine,

  // Shopping and commerce
  shopping: RiShoppingCartLine,
  clothing: RiShirtLine,

  // Colors and appearance
  colors: RiPaletteLine,

  // Sports and hobbies
  sports: RiFootballLine,
  entertainment: RiMusicLine,
  "arts and reading": RiBook2Line,

  // Travel
  travel: RiSuitcaseLine,

  // Weather and nature
  weather: RiCloudyLine,
  nature: RiPlantLine,
  environment: RiEarthLine,
  geography: RiGlobalLine,

  // Work and education
  careers: RiBriefcaseLine,
  professional: RiBriefcaseLine,

  // Health and wellness
  "body parts": RiBodyScanLine,
  health: RiHeartPulseLine,
  wellness: RiHeartPulseLine,

  // Advanced topics
  debate: RiMegaphoneLine,
  "current events": RiNewspaperLine,
  literature: RiQuillPenLine,
  "visual arts": RiPaintBrushLine,
  cinema: RiClapperboardLine,
  "digital communication": RiSmartphoneLine,
  science: RiFlaskLine,
  "digital economy": RiBitCoinLine,
  "social justice": RiScalesLine,
  "global issues": RiEarthLine,

  // Common objects and spaces
  "common objects": RiBookOpenLine,
  "house and rooms": RiMapPinLine,
};

// Get icon based on lesson's vocabulary topic
const getIconFromTopic = (topic) => {
  if (!topic) return RiBookOpenLine;

  // Normalize topic string (lowercase, trim)
  const normalizedTopic = topic.toLowerCase().trim();

  // Direct match
  if (TOPIC_ICON_MAP[normalizedTopic]) {
    return TOPIC_ICON_MAP[normalizedTopic];
  }

  // Partial match for compound topics (e.g., "greetings structures" -> "greetings")
  for (const [key, icon] of Object.entries(TOPIC_ICON_MAP)) {
    if (normalizedTopic.includes(key)) {
      return icon;
    }
  }

  return RiBookOpenLine; // Default fallback
};

// Direct mapping of all unique lesson titles to contextual icons
const LESSON_TITLE_ICONS = {
  // Pre-A1 - Foundations
  "My Family": RiTeamLine,
  "More Family": RiParentLine,
  "People Around Me": RiGroupLine,
  "Zero to Five": RiNumbersLine,
  "Six to Ten": RiBarChartLine,
  "Counting Objects": RiTodoLine,
  "Saying Hello": RiHandHeartLine,
  "Saying Goodbye": RiUserSmileLine,
  "Greetings in Context": RiChatSmileLine,
  "Yes and No": RiCheckboxCircleLine,
  "Maybe and I Don't Know": RiQuestionLine,
  "Quick Responses": RiMessageLine,
  "Please and Thank You": RiHeart3Line,
  "Sorry and Excuse Me": RiUserHeartLine,
  "Polite Expressions": RiChatQuoteLine,
  "Things at Home": RiHome4Line,
  "Personal Items": RiShoppingBag3Line,
  "Food and Drink": RiRestaurant2Line,
  "Primary Colors": RiPaletteLine,
  "More Colors": RiContrastLine,
  "Black, White & Neutral": RiDropLine,
  "Saying Your Name": RiAccountCircleLine,
  "Asking Names": RiQuestionAnswerLine,
  "Everyday Starters": RiSparklingLine,
  "People & Places": RiMapPinLine,
  "Actions & Essentials": RiPlayListAddLine,
  "Time, Travel & Directions": RiCompassLine,
  "People & Family": RiTeamLine,
  "Pronunciation Building Blocks": RiVoiceprintLine,
  "Survival Phrases": RiFirstAidKitLine,

  // A1 - Greetings & Introductions
  "Hello and Goodbye": RiHandHeartLine,
  "Meeting Someone New": RiUserAddLine,
  "Polite Conversations": RiChatSmileLine,
  "What's Your Name?": RiAccountCircleLine,
  "Nice to Meet You": RiUserSmileLine,
  "Tell Me About Yourself": RiMessageLine,

  // A1 - Numbers
  "Counting from Eleven to Thirty": RiNumbersLine,
  "Using Numbers Daily": RiAlarmLine,
  "Phone Numbers and Ages": RiPhoneLine,
  "Counting from Thirty-One to One Hundred": RiBarChartLine,
  "Prices and Money": RiMoneyDollarCircleLine,
  "Big Numbers in Context": RiLineChartLine,

  // A1 - Days & Time
  "Monday to Sunday": RiCalendarLine,
  "What Day Is It?": RiCalendarCheckLine,
  "Planning Your Week": RiCalendarEventLine,
  "Twelve Months": RiCalendar2Line,
  "When's Your Birthday?": RiCakeLine,
  "Important Dates": RiCalendarEventLine,
  "What Time Is It?": RiTimeLine,
  "Daily Schedule": RiTimer2Line,
  "Making Appointments": RiTodoLine,

  // A1 - Family & Colors
  "My Family Tree": RiTreeLine,
  "Talking About Family": RiParentLine,
  "Family Relationships": RiUserHeartLine,
  "Rainbow Colors": RiContrastLine,
  "Describing Things": RiEyeLine,
  "Colors Everywhere": RiDropLine,

  // A1 - Food & Dining
  "Food Vocabulary": RiAppleLine,
  "I'm Hungry!": RiEmotionUnhappyLine,
  "My Favorite Foods": RiHeart3Line,
  "Restaurant Words": RiRestaurant2Line,
  "Ordering a Meal": RiKnifeLine,
  "Paying the Bill": RiBitCoinLine,

  // A1 - Objects & Spaces
  "Everyday Items": RiBookOpenLine,
  "What Is This?": RiQuestionLine,
  "Objects Around Us": RiEye2Line,
  "Rooms of the House": RiDoorLine,
  "Where Is It?": RiCompass3Line,
  "At Home": RiHome4Line,

  // A1 - Clothing & Daily Life
  "What to Wear": RiTShirt2Line,
  "Shopping for Clothes": RiShoppingBag3Line,
  "My Wardrobe": RiShirtLine,
  "My Day": RiSunLine,
  "Daily Activities": RiWalkLine,
  "From Morning to Night": RiMoonLine,

  // A1 - Weather & Preferences
  "How's the Weather?": RiCloudyLine,
  "Four Seasons": RiLeafLine,
  "Weather Reports": RiSunLine,
  "I Like, I Love": RiThumbUpLine,
  "Expressing Preferences": RiEmotionHappyLine,
  "Favorites and Dislikes": RiThumbDownLine,

  // A1 - Questions & Descriptions
  "Question Words": RiQuestionAnswerFill,
  "Asking Questions": RiChatQuoteLine,
  "Getting Information": RiFeedbackFill,
  "Appearance Words": RiUserLine,
  "How Do They Look?": RiUser3Line,
  "Detailed Descriptions": RiEyeLine,

  // A1 - Places & Shopping
  "Places Around Town": RiBuildingLine,
  "My Neighborhood": RiCommunityLine,
  "Dream Destinations": RiFlightTakeoffLine,
  "At the Store": RiStore2Line,
  "Bargain Hunting": RiAuctionLine,
  "Smart Shopping": RiShoppingBasketLine,
  "Fresh Produce": RiLeafLine,
  "Buying Groceries": RiShoppingCartLine,
  "Market Day": RiFridgeLine,

  // A1 - Transportation & Directions
  "Getting Around": RiRoadMapLine,
  "Taking the Bus": RiBusLine,
  "Travel Options": RiCarLine,
  "Left and Right": RiDirectionLine,
  "How Do I Get There?": RiNavigationLine,
  "Finding Your Way": RiSignpostLine,

  // A2 - Future & Hobbies
  "Future Activities": RiCalendarEventLine,
  "Let's Meet Up!": RiGroupLine,
  "Scheduling Events": RiCalendarCheckLine,
  "Free Time Fun": RiGamepadLine,
  "What Do You Enjoy?": RiEmotionHappyLine,
  "Sharing Interests": RiDiscussFill,
  "Playing Sports": RiBasketballLine,
  "Staying Active": RiRunLine,
  "Fitness Goals": FiTarget,

  // A2 - Past Tense & Stories
  "Yesterday's Actions": RiHistoryLine,
  "What Did You Do?": RiChatCheckLine,
  "Recent Events": RiCalendar2Line,
  "Common Irregular Verbs": RiEditLine,
  "Last Week": RiHistoryFill,
  "Life Stories": RiBookReadLine,
  "Story Elements": RiFileList3Line,
  "Once Upon a Time": RiBook3Line,
  "My Story": RiDraftLine,

  // A2 - Future & Health
  "Dreams and Goals": RiLightbulbFlashLine,
  "What Will You Do?": RiFocus3Line,
  "Planning Ahead": RiRoadMapLine,
  "Body Parts": RiBodyScanLine,
  "How Do You Feel?": RiMentalHealthLine,
  "Healthy Living": RiHeartAddLine,
  "Medical Terms": RiStethoscopeLine,
  "Visiting the Doctor": RiHospitalLine,
  "Health Concerns": RiFirstAidKitLine,

  // A2 - Work & Education
  "Career Words": RiBriefcase4Line,
  "What Do You Do?": RiBriefcase5Line,
  "Dream Job": RiSuitcase2Line,
  "In the Classroom": RiSchoolLine,
  "School Life": RiGraduationCapLine,
  "Learning Journey": RiPencilRulerLine,

  // A2 - Technology
  "Digital Devices": RiSmartphoneLine,
  "Using Technology": RiLightbulbFlashLine,
  "Connected Life": RiGlobalLine,

  // B1 - Present Perfect & Continuous
  "Have You Ever?": RiQuestionAnswerLine,
  "Life Experiences": RiSuitcaseLine,
  Achievements: RiMedalLine,
  "While It Was Happening": RiHourglassLine,
  "Background Actions": RiFileEditLine,
  "Setting the Scene": RiCameraLine,

  // B1 - Future & Comparisons
  "Tomorrow's World": RiGlobeLine,
  Predictions: RiLightbulbFlashLine,
  "Future Possibilities": RiSparklingLine,
  "Better or Worse": RiBarChartLine,
  "Making Comparisons": RiPieChart2Line,
  Superlatives: RiAwardLine,

  // B1 - Modals & Suggestions
  "Should and Shouldn't": RiCheckboxCircleLine,
  "Helpful Suggestions": RiLightbulbLine,
  "Problem Solving": RiNodeTree,
  "Why Don't We?": RiGroupLine,
  "Let's Try This": RiPlayListAddLine,
  "Collaborative Ideas": RiTeamLine,

  // B1 - Conditionals & Travel
  "If I Were You": RiQuestionAnswerLine,
  "Hypothetical Situations": RiLightbulbLine,
  "Imagining Possibilities": RiSparklingFill,
  "Trip Planning": RiMapLine,
  "Booking a Trip": RiFlightTakeoffLine,
  "Adventure Awaits": RiSailboatLine,

  // B1 - Environment & Culture
  "Our Planet": RiEarthLine,
  "Going Green": RiRecycleLine,
  "Saving Earth": RiSeedlingLine,
  "Cultural Heritage": RiAncientGateLine,
  "Customs and Festivals": RiFlagLine,
  "Celebrating Diversity": RiFlag2Line,

  // B1 - Media & Opinions
  Headlines: RiNewspaperLine,
  "Current Events": RiArticleLine,
  "Informed Citizen": RiGovernmentLine,
  "I Think That...": RiChatQuoteLine,
  "Sharing Views": RiDiscussFill,
  "Respectful Debate": RiScalesLine,

  // B1 - Complaints & Anecdotes
  "Something's Wrong": RiEmotionUnhappyLine,
  "I'm Not Satisfied": RiDislikeLine,
  "Resolving Issues": RiCheckboxLine,
  "Memorable Moments": RiStarSmileLine,
  "Sharing Experiences": RiMessageLine,
  "Learning from Life": RiBookletLine,

  // B2 - Modal Verbs & Past Perfect
  "Maybe and Perhaps": RiQuestionLine,
  "Likely or Unlikely": RiPieChartLine,
  "Making Predictions": RiLineChartLine,
  "Before It Happened": RiHistoryFill,
  "Earlier Actions": RiTimeLine,
  "Complex Timelines": RiCalendar2Line,

  // B2 - Passive & Reported Speech
  "It Was Done": RiCheckboxCircleLine,
  "Formal Writing": RiPenNibLine,
  "Professional Tone": RiFileTextLine,
  "She Said That...": RiVoiceprintLine,
  "Quoting Others": RiChatCheckLine,
  "Retelling Stories": RiBookReadLine,

  // B2 - Relative Clauses & Register
  "Who, Which, That": RiEdit2Line,
  "Connecting Ideas": RiNodeTree,
  "Complex Sentences": RiFileList3Line,
  "Registers of Speech": RiMicLine,
  "Appropriate Language": RiSpeakerLine,
  "Context Matters": RiFocus3Line,

  // B2 - Business & Science
  "Corporate World": RiBuilding4Line,
  "Professional Meetings": RiPresentationLine,
  "Business Communication": RiBriefcaseLine,
  "Scientific Terms": RiFlaskLine,
  "Technological Advances": RiLightbulbFlashLine,
  "Future of Science": RiStockLine,

  // B2 - Social Issues & Arts
  "Society Today": RiCommunityLine,
  "Discussing Problems": RiFeedbackFill,
  "Making Change": RiFireLine,
  "Creative Expression": RiBrushLine,
  "Artistic Movements": RiGalleryLine,
  "Cultural Analysis": RiImage2Line,

  // B2 - Politics & Wellness
  "Civic Engagement": RiGovernmentLine,
  "Political Discourse": RiMegaphoneLine,
  "Active Citizenship": RiFlagLine,
  "Wellness Choices": RiHeartPulseLine,
  "Balanced Living": RiMentalHealthLine,
  "Holistic Health": RiHeartAddLine,

  // B2 - Philosophy
  "Philosophical Ideas": RiNodeTree,
  "Deep Thinking": RiLightbulbFlashLine,
  "Theoretical Discussion": RiArticleLine,

  // C1 - Subjunctive & Conditionals
  "Doubt and Desire": RiEmotionNormalLine,
  "Expressing Wishes": RiStarLine,
  "Nuanced Meaning": RiInkBottleLine,
  "If Only...": RiEmotionLine,
  "Contrary to Fact": RiQuestionLine,
  "Complex Emotions": RiMentalHealthLine,
  "Advanced If Clauses": RiMarkPenLine,
  "Mixed Conditionals": RiEdit2Line,
  "Sophisticated Logic": RiNodeTree,

  // C1 - Idioms & Academic
  "Native Phrases": RiChatSmileLine,
  "Sound Natural": RiVoiceprintLine,
  "Cultural Fluency": RiCompass2Line,
  "Scholarly Language": RiQuillPenLine,
  "Research Papers": RiDraftLine,
  "Critical Analysis": RiFileTextLine,

  // C1 - Business & Debate
  "Business Etiquette": RiBriefcase4Line,
  "Executive Presence": RiVipCrownLine,
  "Leadership Language": RiBriefcase5Line,
  "Persuasive Language": RiSpeakerLine,
  "Building Arguments": RiArtboardLine,
  "Winning Debates": RiAwardFill,

  // C1 - Culture & Literature
  "Cultural Studies": RiBuilding2Line,
  "Interpreting Culture": RiCompass2Line,
  "Cross-Cultural Understanding": RiGlobeLine,
  "Literary Devices": RiPenNibLine,
  "Analyzing Texts": RiBookReadLine,
  "Literary Criticism": RiInkBottleLine,

  // C1 - Discourse
  "Discourse Markers": RiMarkPenLine,
  "Coherent Arguments": RiDashboardLine,
  "Fluent Expression": RiMicLine,

  // C2 - Near-Native Fluency
  "Advanced Expressions": RiQuillPenLine,
  "Idiomatic Conversation": RiVipCrownLine,
  "Cultural Mastery": RiAwardFill,
  Dialects: RiVoiceprintLine,
  "Accent and Usage": RiSpeakerLine,
  "Linguistic Diversity": RiGlobeLine,

  // C2 - Refined Language
  "Refined Language": RiPenNibLine,
  "Elegant Expression": RiInkBottleLine,
  "Artistic Language": RiArtboardLine,

  // C2 - Rhetoric & Mastery
  "Persuasive Techniques": RiMegaphoneLine,
  "Powerful Speech": RiMicLine,
  "Master Rhetoric": RiPresentationLine,
  "Expert Terminology": RiFileTextLine,
  "Professional Fields": RiBriefcase5Line,
  "Domain Expertise": RiTrophyLine,

  // Game Review (all levels)
  "Game Review": RiGamepadLine,

  // C2 - Precision & Cultural Intelligence
  "Fine Distinctions": RiContrastLine,
  "Precise Meaning": FiTarget,
  "Mastery of Detail": RiFocus3Line,
  "Cultural Intelligence": RiCompass2Line,
  "Cultural Navigator": RiNavigationLine,
  "Cultural Ambassador": RiEarthLine,

  // C2 - Ultimate Mastery
  "Fluency Strategies": RiMedalFill,
  "Interactive Fluency": RiSparklingFill,
  "Sustained Fluency": RiTrophyLine,
};

// Get icon based on exact lesson title match
const getTitleBasedIcon = (title) => {
  if (!title) return RiBookOpenLine;

  // Direct lookup from comprehensive title mapping
  return LESSON_TITLE_ICONS[title] || RiBookOpenLine;
};

// Get unique icon for each individual lesson based on lesson content
const getLessonIcon = (lesson, unitId) => {
  // Game lessons always get the gamepad icon
  if (lesson.isGame) return RiGamepadLine;

  // Quiz lessons always get the question mark icon
  if (lesson.id.includes("-quiz")) return RiQuestionLine;

  // Get title for pattern matching
  const titleEn = lesson.title?.en || "";

  // Skill Builder lessons get blocks icon
  if (titleEn.endsWith("Skill Builder")) return LuBlocks;

  // Integrated Practice lessons get sparkles icon
  if (titleEn.endsWith("Integrated Practice")) return LuSparkles;

  // Get icon based on lesson title (primary method)
  const titleIcon = getTitleBasedIcon(titleEn);

  // If we got a non-default icon from the title, use it
  if (titleIcon !== RiBookOpenLine) {
    return titleIcon;
  }

  // Fallback: try vocabulary topic if title didn't produce a specific icon
  if (lesson.content?.vocabulary?.topic) {
    return getIconFromTopic(lesson.content.vocabulary.topic);
  }

  // Final fallback
  return RiBookOpenLine;
};

/**
 * Individual Lesson Node Component
 * Represents a single lesson in the skill tree
 *
 * This version is optimized for mobile taps:
 * - Single real <button> element (VStack as="button")
 * - No Framer whileTap / whileHover
 * - touchAction: "manipulation" to avoid scroll interference
 */
const LessonNode = React.memo(function LessonNode({
  lesson,
  unit,
  status,
  onLessonClick,
  supportLang,
  inProgressPercent = 0,
  animateDecorations = true,
}) {
  const themeMode = useThemeStore((s) => s.themeMode);
  const isLightTheme = themeMode === "light";

  const lessonTitle = getUIDisplayText(lesson.title);

  const getNodeIcon = () => {
    if (status === SKILL_STATUS.COMPLETED) return RiCheckLine;
    if (status === SKILL_STATUS.LOCKED) return RiLockLine;
    return getLessonIcon(lesson, unit.id);
  };

  const Icon = getNodeIcon();

  const isClickable =
    status === SKILL_STATUS.AVAILABLE ||
    status === SKILL_STATUS.IN_PROGRESS ||
    status === SKILL_STATUS.COMPLETED;

  const handlePress = () => {
    if (!isClickable) return;
    onLessonClick?.(lesson, unit, status);
  };

  const ringPercent = Math.max(0, Math.min(100, inProgressPercent));
  const ringRadius = 48;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - ringPercent / 100);
  const ringViewport = 106;
  const ringCenter = ringViewport / 2;
  const isLocked = status === SKILL_STATUS.LOCKED;
  const progressRingTrackColor = isLightTheme
    ? "rgba(247, 199, 74, 0.46)"
    : "rgba(224,170,44,0.34)";
  const progressRingStrokeColor = isLightTheme ? "#F7C74A" : "#E0AA2C";
  const shouldPastelizeNode =
    isLightTheme && !isLocked && status !== SKILL_STATUS.COMPLETED;
  const lightNodeColorStart = shouldPastelizeNode
    ? mixHexColors(unit.color, "#fffaf3", 0.26)
    : unit.color;
  const lightNodeColorEnd = shouldPastelizeNode
    ? mixHexColors(unit.color, "#f2e6d4", 0.18)
    : unit.color;
  const lightNodeGlowColor = shouldPastelizeNode
    ? mixHexColors(unit.color, "#fff8ef", 0.34)
    : unit.color;
  const nodeBackground = isLocked
    ? isLightTheme
      ? "linear(135deg, rgba(245, 239, 230, 0.98), rgba(224, 212, 194, 0.98))"
      : "linear(to-br, gray.700, gray.800)"
    : status === SKILL_STATUS.COMPLETED
      ? "linear(135deg, #FFD700, #FFA500, #FFD700)"
      : shouldPastelizeNode
        ? `linear(135deg, ${lightNodeColorStart}, ${lightNodeColorEnd})`
        : `linear(135deg, ${unit.color}dd, ${unit.color})`;
  const nodeShadow = isLocked
    ? isLightTheme
      ? "0 8px 0px rgba(168, 146, 119, 0.26), 0 0 0 1px rgba(168, 146, 119, 0.18)"
      : "0 8px 0px rgba(0,0,0,0.4)"
    : status === SKILL_STATUS.COMPLETED
      ? "0 8px 0px #DAA520, 0 0 15px rgba(255,215,0,0.3)"
      : shouldPastelizeNode
        ? `0 8px 0px ${hexToRgba(lightNodeColorEnd, 0.58)}, 0 0 0 1px ${hexToRgba(
            lightNodeColorStart,
            0.18,
          )}`
        : `0 8px 0px ${unit.color}AA`;
  const nodeOpacity = isLocked ? (isLightTheme ? 0.92 : 0.4) : 1;
  const iconColor = isLocked
    ? isLightTheme
      ? "#8B7A63"
      : "gray"
    : isLightTheme
      ? "#fffaf3"
      : "white";
  const titleColor = isLocked
    ? isLightTheme
      ? "#c4b4a0"
      : "gray.600"
    : isLightTheme
      ? "#746250"
      : "white";
  const titleShadow = isLocked
    ? "none"
    : isLightTheme
      ? "0 1px 6px rgba(255, 249, 241, 0.72)"
      : "0 2px 8px rgba(0,0,0,0.5)";

  return (
    <Box>
      <Box position="relative">
        <VStack
          as="button"
          type="button"
          spacing={2}
          onClick={handlePress}
          disabled={!isClickable}
          cursor={isClickable ? "pointer" : "not-allowed"}
          bg="transparent"
          border="none"
          _focus={{ outline: "none" }}
          _focusVisible={
            isClickable ? { boxShadow: `0 0 0 3px ${unit.color}` } : {}
          }
          _active={
            isClickable ? { transform: "translateY(2px) scale(0.97)" } : {}
          }
          sx={{
            touchAction: "manipulation",
            WebkitTapHighlightColor: "transparent",
          }}
        >
          <Box position="relative">
            {/* Glow Effect for active lessons */}
            {status !== SKILL_STATUS.LOCKED && (
              <Box
                position="absolute"
                top="50%"
                left="50%"
                transform="translate(-50%, -50%)"
                w="90px"
                h="90px"
                borderRadius="full"
                bg={
                  status === SKILL_STATUS.COMPLETED
                    ? "#FFD700"
                    : shouldPastelizeNode
                      ? lightNodeGlowColor
                      : unit.color
                }
                filter="blur(16px)"
                opacity={
                  status === SKILL_STATUS.COMPLETED
                    ? 0.6
                    : shouldPastelizeNode
                      ? 0.24
                      : 0.4
                }
                pointerEvents="none"
              />
            )}

            {/* Lesson Circle */}
            <Box
              w="90px"
              h="90px"
              borderRadius="full"
              bgGradient={nodeBackground}
              border="4px solid"
              borderColor={
                isLocked && isLightTheme
                  ? "rgba(168, 146, 119, 0.16)"
                  : "transparent"
              }
              display="flex"
              alignItems="center"
              justifyContent="center"
              position="relative"
              boxShadow={nodeShadow}
              opacity={nodeOpacity}
              transition="transform 0.15s ease, box-shadow 0.15s ease"
              sx={{
                "button:active &": {
                  boxShadow: "none",
                },
              }}
            >
              {status === SKILL_STATUS.IN_PROGRESS && (
                <Box
                  as="svg"
                  pointerEvents="none"
                  position="absolute"
                  top="50%"
                  left="50%"
                  transform="translate(-50%, -50%)"
                  width={`${ringViewport}px`}
                  height={`${ringViewport}px`}
                  viewBox={`0 0 ${ringViewport} ${ringViewport}`}
                >
                  <circle
                    cx={ringCenter}
                    cy={ringCenter}
                    r={ringRadius}
                    fill="none"
                    stroke={progressRingTrackColor}
                    strokeWidth="10"
                  />
                  <circle
                    cx={ringCenter}
                    cy={ringCenter}
                    r={ringRadius}
                    fill="none"
                    stroke={progressRingStrokeColor}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    transform={`rotate(-90 ${ringCenter} ${ringCenter})`}
                    style={{ transition: "stroke-dashoffset 0.4s ease" }}
                  />
                </Box>
              )}

              <Icon
                size={36}
                color={iconColor}
                style={{
                  filter: !isLocked
                    ? isLightTheme
                      ? "drop-shadow(0 1px 2px rgba(118, 92, 60, 0.18))"
                      : "drop-shadow(0 2px 4px rgba(0,0,0,0.3))"
                    : "none",
                }}
              />

              {/* Sparkle effect for completed lessons */}
              {status === SKILL_STATUS.COMPLETED && animateDecorations && (
                <>
                  <Box
                    pointerEvents="none"
                    position="absolute"
                    top="10%"
                    right="15%"
                    w="9px"
                    h="9px"
                    borderRadius="full"
                    bg="white"
                    boxShadow="0 0 10px 3px rgba(255,255,255,0.7), 0 0 18px rgba(255,255,255,0.5)"
                    animation="sparkle 2.4s ease-in-out infinite"
                    sx={{
                      "@keyframes sparkle": {
                        "0%, 100%": {
                          opacity: 0,
                          transform: "scale(0.5) rotate(0deg)",
                        },
                        "50%": {
                          opacity: 0.55,
                          transform: "scale(0.6) rotate(15deg)",
                          filter:
                            "drop-shadow(0 0 8px rgba(255, 255, 255, 0.8))",
                        },
                      },
                    }}
                  />
                  <Box
                    pointerEvents="none"
                    position="absolute"
                    bottom="15%"
                    left="10%"
                    w="7px"
                    h="7px"
                    borderRadius="full"
                    bg="white"
                    boxShadow="0 0 8px 2px rgba(255,255,255,0.6), 0 0 14px rgba(255,255,255,0.4)"
                    animation="sparkle 2.7s ease-in-out infinite 1.2s"
                    sx={{
                      "@keyframes sparkle": {
                        "0%, 100%": {
                          opacity: 0,
                          transform: "scale(0.4) rotate(0deg)",
                        },
                        "50%": {
                          opacity: 0.9,
                          transform: "scale(1.3) rotate(-10deg)",
                          filter: "drop-shadow(0 0 6px rgba(255,255,255,0.8))",
                        },
                      },
                    }}
                  />
                  <Box
                    pointerEvents="none"
                    position="absolute"
                    top="45%"
                    left="60%"
                    w="5px"
                    h="5px"
                    borderRadius="full"
                    bg="white"
                    boxShadow="0 0 8px 2px rgba(255,255,255,0.7), 0 0 16px rgba(255,255,255,0.5)"
                    animation="sparkle 2.2s ease-in-out infinite 0.6s"
                    sx={{
                      "@keyframes sparkle": {
                        "0%, 100%": {
                          opacity: 0,
                          transform: "scale(0.3) rotate(0deg)",
                        },
                        "50%": {
                          opacity: 0.9,
                          transform: "scale(1.1) rotate(8deg)",
                          filter: "drop-shadow(0 0 7px rgba(255,255,255,0.8))",
                        },
                      },
                    }}
                  />
                </>
              )}
            </Box>
          </Box>

          {/* Lesson Title */}
          <Text
            fontSize="sm"
            fontWeight="bold"
            textAlign="center"
            maxW="140px"
            lineHeight="1.15"
            color={titleColor}
            textShadow={titleShadow}
          >
            {lessonTitle}
          </Text>
        </VStack>
      </Box>
    </Box>
  );
});

/**
 * Unit Component
 * Represents a unit containing multiple lessons
 */
const SKILL_TREE_ZIGZAG_OFFSET_MAP = { base: 90, sm: 110, md: 140, lg: 180 };
const SKILL_TREE_SVG_WIDTH_MAP = { base: 240, sm: 260, md: 300, lg: 320 };

const UnitSection = React.memo(function UnitSection({
  unit,
  lessonProgressById = {},
  previousUnitLastLessonStatus = "",
  onLessonClick,
  index,
  supportLang,
  hasNextUnit,
  latestUnlockedLessonId,
  latestUnlockedRef,
  isTutorialComplete = true,
  isPlacementUnlocked = false,
  animateEntrance = false,
  zigzagOffset = 90,
  svgWidth = 240,
}) {
  const themeMode = useThemeStore((s) => s.themeMode);
  const isLightTheme = themeMode === "light";
  const unitRootRef = useRef(null);
  const [isNearViewport, setIsNearViewport] = useState(index < 2);

  useEffect(() => {
    const element = unitRootRef.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      setIsNearViewport(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setIsNearViewport(entry.isIntersecting),
      { rootMargin: "600px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const completedCount = unit.lessons.filter(
    (lesson) =>
      lessonProgressById[lesson.id]?.status === SKILL_STATUS.COMPLETED,
  ).length;

  const unitTitle = getUIDisplayText(unit.title);
  const unitDescription = getUIDisplayText(unit.description);
  const intrinsicUnitHeight = Math.max(
    420,
    unit.lessons.length * 140 + 180,
  );

  return (
    <Box
      id={`skill-tree-unit-${unit.id}`}
      ref={unitRootRef}
      mb={-8}
      position="relative"
      sx={{
        contentVisibility: "auto",
        containIntrinsicSize: `auto ${intrinsicUnitHeight}px`,
        animation: animateEntrance
          ? "skillTreeUnitEntrance 180ms ease-out both"
          : undefined,
        "@keyframes skillTreeUnitEntrance": {
          from: { opacity: 0 },
          to: { opacity: 1 },
        },
      }}
    >
      {/* Decorative gradient orb behind unit */}
      <Box
        position="absolute"
        top="0"
        left="50%"
        transform="translateX(-50%)"
        w="300px"
        h="300px"
        bgGradient={`radial(${unit.color}15, transparent 70%)`}
        filter="blur(60px)"
        opacity={0.6}
        pointerEvents="none"
        zIndex={0}
      />

      <VStack spacing={4} align="stretch" position="relative" zIndex={1}>
        {/* Unit Header with glassmorphism */}
        <Box
          bgGradient={`linear(135deg, ${unit.color}15, ${unit.color}08)`}
          backdropFilter="blur(10px)"
          borderRadius="2xl"
          style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
          p={4}
          pl={6}
          pr={6}
          border="2px solid"
          borderColor={`${unit.color}40`}
          boxShadow={
            isLightTheme
              ? "none"
              : `0 8px 32px ${unit.color}20, 0 4px 16px rgba(0,0,0,0.3)`
          }
          position="relative"
          overflow="hidden"
          _hover={{
            borderColor: `${unit.color}60`,
            boxShadow: isLightTheme
              ? "none"
              : `0 12px 40px ${unit.color}30, 0 6px 20px rgba(0,0,0,0.4)`,
          }}
          transition="all 0.3s ease"
        >
          {/* Subtle pattern overlay */}
          <Box
            position="absolute"
            top="0"
            left="0"
            right="0"
            bottom="0"
            opacity={0.03}
            bgImage="radial-gradient(circle at 1px 1px, white 1px, transparent 1px)"
            bgSize="24px 24px"
            pointerEvents="none"
          />
          <HStack justify="space-between" position="relative">
            <VStack align="start" spacing={2}>
              <HStack spacing={3}>
                <Box
                  w={2}
                  h={2}
                  borderRadius="full"
                  bg={unit.color}
                  boxShadow={`0 0 20px ${unit.color}80`}
                  animation={
                    isNearViewport ? "pulse 3s ease-in-out infinite" : "none"
                  }
                />
                <Heading
                  size="sm"
                  color={isLightTheme ? "var(--app-text-primary)" : undefined}
                  bgGradient={
                    isLightTheme ? undefined : `linear(to-r, white, gray.200)`
                  }
                  bgClip={isLightTheme ? undefined : "text"}
                  fontWeight="bold"
                >
                  {unitTitle}
                </Heading>
              </HStack>
              <Text
                fontSize="sm"
                color={isLightTheme ? "var(--app-text-secondary)" : "gray.300"}
                ml={8}
              >
                {unitDescription}
              </Text>
            </VStack>

            <VStack spacing={1}>
              <Text
                fontSize="sm"
                fontWeight="bold"
                color={isLightTheme ? "var(--app-text-primary)" : "white"}
              >
                {completedCount}/{unit.lessons.length}
              </Text>
            </VStack>
          </HStack>
        </Box>

        {/* Connector from unit header to first lesson */}
        <Box
          as="svg"
          position="absolute"
          top="0"
          left="50%"
          transform="translateX(-50%)"
          width="200px"
          height="80px"
          overflow="visible"
          zIndex={0}
          pointerEvents="none"
        >
          <defs>
            <linearGradient
              id={`unit-start-${unit.id}`}
              x1="0%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor={unit.color} stopOpacity={0.4} />
              <stop offset="100%" stopColor={unit.color} stopOpacity={0.7} />
            </linearGradient>
          </defs>
          <path
            d="M 100 0 Q 100 40, 100 60"
            stroke={`url(#unit-start-${unit.id})`}
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
          />
        </Box>

        {/* Lessons in this unit - Game-like zigzag layout */}
        <Box position="relative" py={4} minH="200px">
          {unit.lessons.map((lesson, lessonIndex) => {
            const lessonProgress = lessonProgressById[lesson.id];
            const status = getSkillTreeLessonStatus({
              unit, unitIndex: index, lessonIndex, lessonProgressById,
              previousUnitLastLessonStatus, isTutorialComplete, isPlacementUnlocked,
              isTestUnlocked: isMasterUnlockActive(),
            });

            // Create zigzag pattern - alternating positions
            const isEven = lessonIndex % 2 === 0;
            const offset = isEven ? 0 : zigzagOffset; // Horizontal offset for zigzag (responsive)
            const yPosition = lessonIndex * 140; // Vertical spacing

            // Calculate connection path
            const nextIsEven = (lessonIndex + 1) % 2 === 0;
            const nextOffset = nextIsEven ? 0 : zigzagOffset;

            const inProgressPercent = (() => {
              if (status !== SKILL_STATUS.IN_PROGRESS) return 0;
              return Math.round(
                getLessonProgressPercent(lessonProgress, lesson.xpReward),
              );
            })();

            return (
              <Box key={lesson.id}>
                {/* SVG Path connecting to next lesson */}
                {lessonIndex < unit.lessons.length - 1 && (
                  <Box
                    as="svg"
                    position="absolute"
                    top={`${yPosition + 45}px`}
                    left="50%"
                    transform="translateX(-50%)"
                    width={`${svgWidth}px`}
                    height="140px"
                    overflow="visible"
                    zIndex={0}
                    pointerEvents="none"
                  >
                    <defs>
                      <linearGradient
                        id={`gradient-${lesson.id}`}
                        x1="0%"
                        y1="0%"
                        x2="0%"
                        y2="100%"
                      >
                        <stop
                          offset="0%"
                          stopColor={
                            status === SKILL_STATUS.COMPLETED
                              ? unit.color
                              : isLightTheme
                                ? "#d3c4b0"
                                : "#374151"
                          }
                          stopOpacity={
                            status === SKILL_STATUS.COMPLETED
                              ? 0.8
                              : isLightTheme
                                ? 0.7
                                : 0.5
                          }
                        />
                        <stop
                          offset="100%"
                          stopColor={
                            status === SKILL_STATUS.COMPLETED
                              ? unit.color
                              : isLightTheme
                                ? "#d3c4b0"
                                : "#374151"
                          }
                          stopOpacity={
                            status === SKILL_STATUS.COMPLETED
                              ? 0.4
                              : isLightTheme
                                ? 0.42
                                : 0.3
                          }
                        />
                      </linearGradient>
                      {status === SKILL_STATUS.COMPLETED && (
                        <filter id={`glow-${lesson.id}`}>
                          <feGaussianBlur
                            stdDeviation="3"
                            result="coloredBlur"
                          />
                          <feMerge>
                            <feMergeNode in="coloredBlur" />
                            <feMergeNode in="SourceGraphic" />
                          </feMerge>
                        </filter>
                      )}
                    </defs>
                    <path
                      d={`M ${svgWidth / 2 + offset} 0 Q ${
                        svgWidth / 2 + (offset + nextOffset) / 2
                      } 70, ${svgWidth / 2 + nextOffset} 95`}
                      stroke={`url(#gradient-${lesson.id})`}
                      strokeWidth="5"
                      fill="none"
                      strokeLinecap="round"
                      filter={
                        status === SKILL_STATUS.COMPLETED
                          ? `url(#glow-${lesson.id})`
                          : "none"
                      }
                    />
                  </Box>
                )}

                {/* Lesson Node */}
                <Box
                  ref={
                    lesson.id === latestUnlockedLessonId
                      ? latestUnlockedRef
                      : null
                  }
                  position="absolute"
                  top={`${yPosition}px`}
                  left="50%"
                  transform={`translateX(calc(-50% + ${offset}px))`}
                  zIndex={1}
                >
                  <LessonNode
                    lesson={lesson}
                    unit={unit}
                    status={status}
                    inProgressPercent={inProgressPercent}
                    onLessonClick={onLessonClick}
                    supportLang={supportLang}
                    animateDecorations={isNearViewport}
                  />
                </Box>
              </Box>
            );
          })}
          {/* Connector from last lesson to next unit */}
          {hasNextUnit &&
            (() => {
              const lastLessonIndex = unit.lessons.length - 1;
              const lastIsEven = lastLessonIndex % 2 === 0;
              const lastOffset = lastIsEven ? 0 : zigzagOffset;
              return (
                <Box
                  as="svg"
                  position="absolute"
                  top={`${lastLessonIndex * 140 + 45}px`}
                  left="50%"
                  transform="translateX(-50%)"
                  width={`${svgWidth}px`}
                  height="140px"
                  overflow="visible"
                  zIndex={0}
                  pointerEvents="none"
                >
                  <defs>
                    <linearGradient
                      id={`unit-end-${unit.id}`}
                      x1="0%"
                      y1="0%"
                      x2="0%"
                      y2="100%"
                    >
                      <stop
                        offset="0%"
                        stopColor={unit.color}
                        stopOpacity={0.8}
                      />
                      <stop
                        offset="100%"
                        stopColor={unit.color}
                        stopOpacity={0.3}
                      />
                    </linearGradient>
                  </defs>
                  <path
                    d={`M ${svgWidth / 2 + lastOffset} 0 Q ${svgWidth / 2 + lastOffset / 2} 70, ${svgWidth / 2} 95`}
                    stroke={`url(#unit-end-${unit.id})`}
                    strokeWidth="5"
                    fill="none"
                    strokeLinecap="round"
                  />
                </Box>
              );
            })()}
          {/* Spacer to ensure container height accommodates all lessons */}
          <Box h={`${unit.lessons.length * 140}px`} />
        </Box>
      </VStack>
    </Box>
  );
});

/**
 * Lesson Detail Modal
 * Shows detailed information about a lesson
 */
export { GAME_LOADING_MESSAGES };

export function LessonDetailModal({
  isOpen,
  onClose,
  lesson,
  unit,
  onStartLesson,
  supportLang,
  targetLang,
  activeNpub,
}) {
  const themeMode = useThemeStore((s) => s.themeMode);
  const isLightTheme = themeMode === "light";
  const [gameLoading, setGameLoading] = useState(false);
  const [lessonLoading, setLessonLoading] = useState(false);
  const [objectivesExpanded, setObjectivesExpanded] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [loadingModalSize, setLoadingModalSize] = useState(null);
  const isDesktop = useIsDesktop(false, isOpen);
  const modalContentRef = useRef(null);
  const generationTokenRef = useRef(0);
  const preparationRef = useRef(null);
  const startingLessonRef = useRef(null);
  const preparationUser = useUserStore((state) => (isOpen ? state.user : null));
  const prepareContext = preparationContext({ lesson: lesson && unit
    ? { ...lesson, gameReviewContext: buildGameReviewContext({ lesson, unit, targetLang }) } : lesson, account: activeNpub, targetLang, supportLang, user: preparationUser });
  const prepareScope = lessonPreparationScope(prepareContext);
  useEffect(() => {
    if (!isOpen || !lesson || lesson.isGame) return;
    const session = prepareSkillTreeLesson(prepareContext);
    preparationRef.current = session;
    return () => {
      if (!session.started) session.dispose();
      if (preparationRef.current === session) preparationRef.current = null;
    };
    // The scope includes the lesson, languages, account and generation settings.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, prepareScope]);

  const isTransitioningToLesson = gameLoading || lessonLoading;
  const blockModalClose = useCallback(() => undefined, []);
  const resolvedSupportLang = normalizeSupportLanguage(supportLang);
  const isRtl = getLanguageDirection(resolvedSupportLang) === "rtl";
  const t = useCallback(
    (key, params = {}) => getTranslation(key, params, resolvedSupportLang),
    [resolvedSupportLang],
  );

  const loadingMessages =
    GAME_LOADING_MESSAGES[resolvedSupportLang] || GAME_LOADING_MESSAGES.en;

  const captureModalSize = useCallback(() => {
    if (!isDesktop || !modalContentRef.current) return;
    const rect = modalContentRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    setLoadingModalSize({
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    });
  }, [isDesktop]);

  // Rotate loading messages every 1.5 seconds
  useEffect(() => {
    if (!gameLoading) return;
    const interval = setInterval(() => {
      setLoadingMsgIdx((prev) => (prev + 1) % loadingMessages.length);
    }, 1500);
    return () => clearInterval(interval);
  }, [gameLoading, loadingMessages]);

  // Reset loading state when modal closes
  useEffect(() => {
    if (!isOpen) {
      generationTokenRef.current += 1;
      setGameLoading(false);
      setLessonLoading(false);
      setLoadingMsgIdx(0);
      setLoadingModalSize(null);
      setObjectivesExpanded(false);
    }
  }, [isOpen]);

  useEffect(() => {
    setObjectivesExpanded(false);
  }, [lesson?.id]);

  useEffect(() => {
    if (!isOpen || gameLoading) return;
    captureModalSize();
  }, [captureModalSize, gameLoading, isOpen, lesson]);

  const handleCancelGameLoading = useCallback(() => {
    generationTokenRef.current += 1;
    startingLessonRef.current = null;
    setGameLoading(false);
    setLoadingMsgIdx(0);
    onClose();
  }, [onClose]);

  const handleStartStandardLesson = async () => {
    setLessonLoading(true);

    try {
      const didStartLesson = await onStartLesson?.(lessonWithReviewContext, null, preparationRef.current);
      if (!didStartLesson) {
        setLessonLoading(false);
      }
      return didStartLesson;
    } catch (error) {
      console.error("Failed to start lesson from modal:", error);
      setLessonLoading(false);
      return false;
    }
  };

  const handleStartGame = async () => {
    // Prepare authored Game Reviews behind the existing companion mini-map
    // transition. Only content is prepared here; the original RPG renderer
    // still owns the actual game screen.
    if (!lesson.isTutorial) {
      captureModalSize();
      const requestToken = generationTokenRef.current + 1;
      generationTokenRef.current = requestToken;
      setGameLoading(true);
      setLoadingMsgIdx(0);
      try {
        const [{ prepareLegacyEpisodeScenario }] = await Promise.all([
          import("./RPGGame/episodes/legacyScenario.js"),
          // Prime the RPG client chunk while the companion mini-map is still
          // visible so App's pre-flip await of the game component resolves
          // instantly and the mini-map hands off straight to the game.
          import("./RPGGame/GameRouter.jsx"),
        ]);
        const scenario = await prepareLegacyEpisodeScenario({
          lesson: lessonWithReviewContext,
          targetLang: targetLang || "es",
          supportLang: supportLang || "en",
        });
        if (requestToken !== generationTokenRef.current) return;
        // Scenario preparation is complete. Keep the interactive mini-map up
        // for another randomized exploration window before handing off.
        await waitForGameLoaderExploration();
        if (requestToken !== generationTokenRef.current) return;
        const didStartLesson = await onStartLesson?.(
          lessonWithReviewContext,
          scenario,
        );
        if (requestToken !== generationTokenRef.current) return;
        if (!didStartLesson) setGameLoading(false);
        return didStartLesson;
      } catch (error) {
        console.error("Failed to start episode game:", error);
        if (requestToken === generationTokenRef.current) {
          setGameLoading(false);
        }
      }
      return false;
    }

    captureModalSize();
    const requestToken = generationTokenRef.current + 1;
    generationTokenRef.current = requestToken;
    setGameLoading(true);
    setLoadingMsgIdx(0);

    try {
      const scenario = await prepareTutorialGameScenario({
        lesson: lessonWithReviewContext,
        targetLang: targetLang || "es",
        supportLang: supportLang || "en",
      });

      if (requestToken !== generationTokenRef.current) return;

      await waitForGameLoaderExploration();
      if (requestToken !== generationTokenRef.current) return;

      const didStartLesson = await onStartLesson?.(
        lessonWithReviewContext,
        scenario,
      );

      if (requestToken !== generationTokenRef.current) return;
      if (!didStartLesson) {
        setGameLoading(false);
      }
      return didStartLesson;
    } catch (e) {
      if (requestToken !== generationTokenRef.current) return;
      console.error("Failed to generate game scenario:", e);

      try {
        const didStartLesson = await onStartLesson?.(lessonWithReviewContext);

        if (requestToken !== generationTokenRef.current) return;
        if (!didStartLesson) {
          setGameLoading(false);
        }
        return didStartLesson;
      } catch (startError) {
        if (requestToken !== generationTokenRef.current) return;
        console.error(
          "Failed to start fallback lesson from modal:",
          startError,
        );
        setGameLoading(false);
        return false;
      }
    }
  };

  async function startSelectedLesson() {
    if (!isOpen || !lesson || !unit || startingLessonRef.current || isTransitioningToLesson) return false;
    const attempt = {};
    startingLessonRef.current = attempt;
    try {
      return await (lesson.isGame ? handleStartGame() : handleStartStandardLesson());
    } finally {
      if (startingLessonRef.current === attempt) startingLessonRef.current = null;
    }
  }

  useHandsFreeActivityControl(isOpen && lesson && unit ? "lesson_detail" : "", async (action) => {
    if (action !== "start") return { ok: false, message: "Start the selected lesson first." };
    const started = await startSelectedLesson();
    return started
      ? { ok: true, handingOff: true, instruction: "The selected lesson is opening." }
      : { ok: false, message: "The selected lesson could not start." };
  });

  if (!isOpen || !lesson || !unit) return null;

  const lessonTitle = getUIDisplayText(lesson.title);
  const unitTitle = getUIDisplayText(unit.title);
  const lessonDescription = getUIDisplayText(lesson.description);
  const lessonAgendaItems = isTutorStarterLesson(lesson)
    ? getTutorStarterPreviewAgendaItems({ targetLang, supportLang: resolvedSupportLang })
    : getLessonAgenda(lesson, { unit, targetLang });
  const reviewContext = buildGameReviewContext({ lesson, unit, targetLang });
  const lessonWithReviewContext = reviewContext
    ? { ...lesson, gameReviewContext: reviewContext }
    : lesson;

  return (
    <Modal
      isOpen={isOpen}
      onClose={
        gameLoading
          ? handleCancelGameLoading
          : lessonLoading
            ? blockModalClose
            : onClose
      }
      size={gameLoading && !isDesktop ? "full" : "xl"}
      isCentered={!gameLoading || isDesktop}
      closeOnOverlayClick={!isTransitioningToLesson}
      closeOnEsc={!lessonLoading}
      motionPreset="none"
    >
      <ModalOverlay
        motionProps={nativeOverlayMotionProps}
        bg="var(--app-overlay)"
      />
      <ModalContent
        ref={modalContentRef}
        motionProps={nativeModalMotionProps}
        bg="gray.900"
        color="var(--app-text-primary)"
        data-fullscreen={gameLoading && !isDesktop ? "true" : undefined}
        className={
          gameLoading && !isDesktop
            ? "chakra-modal__content--fullscreen"
            : undefined
        }
        borderRadius={
          gameLoading && !isDesktop
            ? "0 !important"
            : gameLoading
              ? { base: "0 !important", md: "2xl" }
              : "2xl"
        }
        style={{
          cornerShape:
            gameLoading && !isDesktop ? "initial" : APP_SQUIRCLE_SHAPE,
        }}
        overflow="hidden"
        boxShadow={
          gameLoading && !isDesktop
            ? "none !important"
            : isLightTheme
              ? `0 28px 64px rgba(112, 88, 57, 0.16), 0 0 0 1px ${unit.color}24`
              : `0 20px 60px rgba(0, 0, 0, 0.5), 0 0 0 1px ${unit.color}40`
        }
        border={gameLoading && !isDesktop ? "none !important" : "1px solid"}
        borderColor={isLightTheme ? "var(--app-border)" : `${unit.color}30`}
        sx={{
          ...(gameLoading && !isDesktop
            ? {
                borderRadius: "0 !important",
                cornerShape: "initial !important",
                border: "none !important",
                boxShadow: "none !important",
                "&::before": {
                  display: "none !important",
                },
              }
            : {}),
        }}
        {...(gameLoading
          ? {
              w: {
                base: "100vw",
                md: loadingModalSize?.width
                  ? `${loadingModalSize.width}px`
                  : undefined,
              },
              h: {
                base: "100dvh",
                md: loadingModalSize?.height
                  ? `${loadingModalSize.height}px`
                  : undefined,
              },
              maxW: {
                base: "100vw",
                md: loadingModalSize?.width
                  ? `${loadingModalSize.width}px`
                  : undefined,
              },
              maxH: {
                base: "100dvh",
                md: loadingModalSize?.height
                  ? `${loadingModalSize.height}px`
                  : undefined,
              },
              minH: {
                base: "100dvh",
                md: loadingModalSize?.height
                  ? `${loadingModalSize.height}px`
                  : undefined,
              },
              m: { base: 0, md: "auto" },
              borderRadius: { base: "0 !important", md: "2xl" },
            }
          : {})}
      >
        {/* Decorative gradient background */}
        {!gameLoading && (
          <Box
            position="absolute"
            top="0"
            left="0"
            right="0"
            h="200px"
            bgGradient={`linear(135deg, ${unit.color}20, transparent)`}
            opacity={0.5}
            pointerEvents="none"
          />
        )}

        {gameLoading ? (
          /* ── Interactive mini-map while game generates ── */
          <Box display="flex" flexDirection="column" h="100%" overflow="hidden">
            <Box
              position="absolute"
              top={0}
              left={0}
              right={0}
              zIndex={2}
              px={{ base: 3, md: 4 }}
              py={{ base: 3, md: 4 }}
              bgGradient="linear(to-b, rgba(10, 13, 27, 0.96), rgba(10, 13, 27, 0.72), transparent)"
            >
              <Flex align="center" justify="space-between" gap={3}>
                <Text
                  flex="1"
                  fontSize={{ base: "sm", md: "md" }}
                  color="blue.100"
                  minH="24px"
                  key={loadingMsgIdx}
                  fontFamily="monospace"
                  sx={{
                    animation: "fadeIn 0.4s ease-in-out",
                    "@keyframes fadeIn": {
                      "0%": { opacity: 0, transform: "translateY(-4px)" },
                      "100%": { opacity: 1, transform: "translateY(0)" },
                    },
                  }}
                >
                  {loadingMessages[loadingMsgIdx]}
                </Text>
                <Button
                  size="sm"
                  variant="ghost"
                  color="#FFFFFF"
                  onClick={handleCancelGameLoading}
                  flexShrink={0}
                  _hover={{
                    bg: "rgba(255, 255, 255, 0.16)",
                    color: "#FFFFFF",
                  }}
                  _active={{
                    bg: "rgba(255, 255, 255, 0.24)",
                    color: "#FFFFFF",
                  }}
                >
                  {t("common_cancel")}
                </Button>
              </Flex>
            </Box>
            <Box flex="1" overflow="hidden" position="relative">
              <Suspense fallback={null}>
                <LoadingMiniGame supportLang={supportLang} />
              </Suspense>
            </Box>
          </Box>
        ) : (
          /* ── Normal modal content ── */
          <>
            <ModalHeader
              borderBottomWidth="1px"
              borderColor="var(--app-border)"
              position="relative"
              pt={6}
              pb={4}
            >
              <Flex align="flex-start" gap={{ base: 2, sm: 3 }}>
                <VStack align="start" spacing={2} flex="1" minW={0}>
                  <HStack spacing={3} w="full" align="flex-start">
                    <Box
                      w={4}
                      h={4}
                      mt="6px"
                      borderRadius="full"
                      bg={unit.color}
                      boxShadow={`0 0 15px ${unit.color}80`}
                      flexShrink={0}
                    />
                    <Text
                      minW={0}
                      fontSize={{ base: "xl", sm: "2xl" }}
                      lineHeight="shorter"
                      overflowWrap="anywhere"
                      fontWeight="bold"
                      color={
                        isLightTheme ? "var(--app-text-primary)" : "white"
                      }
                      bgGradient={
                        isLightTheme
                          ? undefined
                          : `linear(to-r, white, gray.200)`
                      }
                      bgClip={isLightTheme ? undefined : "text"}
                    >
                      {lessonTitle}
                    </Text>
                  </HStack>
                  <Text
                    fontSize="sm"
                    fontWeight="normal"
                    color={
                      isLightTheme ? "var(--app-text-secondary)" : "gray.400"
                    }
                    ms={7}
                  >
                    {unitTitle}
                  </Text>
                </VStack>
                <ModalCloseButton
                  position="static"
                  inset="auto"
                  flexShrink={0}
                  color="gray.400"
                  _hover={{
                    color: isLightTheme ? "gray.100" : "white",
                    bg: isLightTheme
                      ? "var(--app-glass-bg-soft)"
                      : "whiteAlpha.200",
                  }}
                  borderRadius="lg"
                  isDisabled={lessonLoading}
                />
              </Flex>
            </ModalHeader>
            <ModalBody pb={6} pt={6} position="relative">
              <VStack align="stretch" spacing={6}>
                <Text
                  color={
                    isLightTheme ? "var(--app-text-secondary)" : "gray.300"
                  }
                  fontSize="md"
                  lineHeight="tall"
                >
                  {lessonDescription}
                </Text>

                <Flex gap={2} flexWrap="wrap">
                  {lesson.modes.map((mode) => {
                    const Icon = MODE_ICONS[mode] || RiStarLine;
                    const modeKey = `mode_${mode}`;
                    const modeName =
                      t(modeKey) !== modeKey ? t(modeKey) : mode;
                    return (
                      <Badge
                        key={mode}
                        px={3}
                        py={1.5}
                        borderRadius="full"
                        style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
                        display="flex"
                        alignItems="center"
                        gap={1.5}
                        bg={unit.color}
                        color="white"
                        fontWeight="bold"
                        fontSize="xs"
                        border="1px solid"
                        borderColor={
                          isLightTheme
                            ? "rgba(255,255,255,0.58)"
                            : "whiteAlpha.300"
                        }
                        boxShadow={
                          isLightTheme
                            ? "0 6px 14px rgba(99, 102, 241, 0.12)"
                            : "0 2px 6px rgba(0, 0, 0, 0.25)"
                        }
                      >
                        <Icon size={14} />
                        <Text
                          textTransform={
                            resolvedSupportLang === "ar"
                              ? "none"
                              : "capitalize"
                          }
                        >
                          {modeName}
                        </Text>
                      </Badge>
                    );
                  })}
                </Flex>

                {lessonAgendaItems.length > 0 && (
                  <Accordion
                    index={objectivesExpanded ? 0 : -1}
                    onChange={(index) => setObjectivesExpanded(index === 0)}
                    allowToggle
                    bg={
                      isLightTheme ? "var(--app-surface-muted)" : "whiteAlpha.50"
                    }
                    borderRadius="xl"
                    style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
                    border="1px solid"
                    borderColor={
                      isLightTheme ? "var(--app-border)" : "whiteAlpha.100"
                    }
                    overflow="hidden"
                  >
                    <AccordionItem border="0">
                      <AccordionButton
                        px={5}
                        py={4}
                        gap={3}
                        border="0"
                        boxShadow="none"
                        _focus={{ boxShadow: "none", outline: "none" }}
                        _focusVisible={{ boxShadow: "none", outline: "none" }}
                        _expanded={{ boxShadow: "none" }}
                        _hover={{
                          bg: isLightTheme
                            ? "var(--app-glass-bg-soft)"
                            : "whiteAlpha.100",
                        }}
                      >
                        <Text
                          flex="1"
                          textAlign={isRtl ? "right" : "left"}
                          fontWeight="bold"
                          color={
                            isLightTheme ? "var(--app-text-primary)" : "white"
                          }
                          fontSize="sm"
                        >
                          {LESSON_OBJECTIVES_LABELS[resolvedSupportLang] ||
                            LESSON_OBJECTIVES_LABELS.en}
                        </Text>
                        <Badge
                          borderRadius="full"
                          px={2}
                          bg={
                            isLightTheme ? "blackAlpha.100" : "whiteAlpha.100"
                          }
                          color={
                            isLightTheme
                              ? "var(--app-text-secondary)"
                              : "gray.300"
                          }
                        >
                          {lessonAgendaItems.length}
                        </Badge>
                        <AccordionIcon color={unit.color} boxSize={5} />
                      </AccordionButton>
                      <AccordionPanel px={5} pt={4} pb={5}>
                        <VStack
                          align="stretch"
                          spacing={4}
                          maxH="220px"
                          overflowY="auto"
                          sx={{
                            scrollbarWidth: "none",
                            msOverflowStyle: "none",
                            "&::-webkit-scrollbar": { display: "none" },
                          }}
                        >
                          {lessonAgendaItems.map((item) => (
                            <HStack key={item.id} align="start" spacing={3}>
                              <Box
                                as={RiCheckboxCircleLine}
                                boxSize="18px"
                                color={unit.color}
                                mt="2px"
                                flexShrink={0}
                              />
                              <Text
                                fontSize="sm"
                                lineHeight="1.45"
                                color={
                                  isLightTheme
                                    ? "var(--app-text-secondary)"
                                    : "gray.300"
                                }
                              >
                                {getLocalizedAgendaLabel(
                                  item,
                                  resolvedSupportLang,
                                )}
                              </Text>
                            </HStack>
                          ))}
                        </VStack>
                      </AccordionPanel>
                    </AccordionItem>
                  </Accordion>
                )}

                {/* XP Goal / Passing Score / Tutorial / Game */}
                <Box
                  bg={
                    isLightTheme ? "rgba(255, 252, 247, 0.92)" : "transparent"
                  }
                  p={5}
                  borderRadius="xl"
                  style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
                  position="relative"
                  overflow="hidden"
                  border="1px solid"
                  borderColor={
                    lesson.isTutorial
                      ? "blue.600"
                      : lesson.isGame
                        ? "teal.600"
                        : lesson.isFinalQuiz
                          ? "purple.600"
                          : "yellow.600"
                  }
                  boxShadow={
                    lesson.isTutorial
                      ? "0 4px 12px rgba(99, 102, 241, 0.2)"
                      : lesson.isGame
                        ? "0 4px 12px rgba(45, 212, 191, 0.2)"
                        : lesson.isFinalQuiz
                          ? "0 4px 12px rgba(159, 122, 234, 0.2)"
                          : "0 4px 12px rgba(251, 191, 36, 0.2)"
                  }
                >
                  <Box
                    position="absolute"
                    top="-50%"
                    right="-20%"
                    w="150px"
                    h="150px"
                    filter="blur(40px)"
                    opacity={0.3}
                  />
                  <HStack justify="space-between" position="relative">
                    <HStack spacing={3}>
                      <Box
                        p={2}
                        borderRadius="lg"
                        style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
                        bg={
                          isLightTheme
                            ? lesson.isTutorial
                              ? "rgba(99, 102, 241, 0.10)"
                              : lesson.isGame
                                ? "rgba(13, 148, 136, 0.10)"
                                : lesson.isFinalQuiz
                                ? "rgba(147, 51, 234, 0.10)"
                                  : "rgba(234, 179, 8, 0.12)"
                            : undefined
                        }
                        bgGradient={
                          isLightTheme
                            ? undefined
                            : lesson.isTutorial
                              ? "linear(135deg, blue.400, indigo.600)"
                              : lesson.isGame
                                ? "linear(135deg, teal.400, teal.600)"
                                : lesson.isFinalQuiz
                                  ? "linear(135deg, purple.400, purple.600)"
                                  : "linear(135deg, yellow.400, orange.400)"
                        }
                        border="1px solid"
                        borderColor={
                          isLightTheme
                            ? lesson.isTutorial
                              ? "rgba(99, 102, 241, 0.22)"
                              : lesson.isGame
                                ? "rgba(13, 148, 136, 0.22)"
                                : lesson.isFinalQuiz
                                ? "rgba(147, 51, 234, 0.22)"
                                  : "rgba(202, 138, 4, 0.24)"
                            : "transparent"
                        }
                        boxShadow={
                          isLightTheme
                            ? "0 1px 0 rgba(255,255,255,0.6), 0 10px 18px rgba(90, 72, 48, 0.08)"
                            : lesson.isTutorial
                              ? "0 2px 10px rgba(99, 102, 241, 0.4)"
                              : lesson.isGame
                                ? "0 2px 10px rgba(45, 212, 191, 0.4)"
                                : lesson.isFinalQuiz
                                  ? "0 2px 10px rgba(159, 122, 234, 0.4)"
                                  : "0 2px 10px rgba(251, 191, 36, 0.4)"
                        }
                      >
                        {lesson.isTutorial ? (
                          <RiTrophyLine
                            color={isLightTheme ? "#4f46e5" : "white"}
                            size={24}
                          />
                        ) : lesson.isGame ? (
                          <RiGamepadLine
                            color={isLightTheme ? "#0f766e" : "white"}
                            size={24}
                          />
                        ) : lesson.isFinalQuiz ? (
                          <RiTrophyLine
                            color={isLightTheme ? "#7c3aed" : "white"}
                            size={24}
                          />
                        ) : (
                          <LuChartColumnIncreasing
                            color={isLightTheme ? "#d69e2e" : "white"}
                            size={24}
                          />
                        )}
                      </Box>
                      <Text
                        fontWeight="bold"
                        color={
                          isLightTheme ? "var(--app-text-primary)" : "white"
                        }
                        fontSize="md"
                      >
                        {lesson.isTutorial
                          ? t("skill_tree_tutorial_goal")
                          : lesson.isGame
                            ? t("skill_tree_game_reward") || "Game Reward"
                            : lesson.isFinalQuiz
                              ? t("skill_tree_passing_score")
                              : t("skill_tree_xp_reward")}
                      </Text>
                    </HStack>
                    <Text
                      color={isLightTheme ? "var(--app-text-primary)" : "white"}
                      fontSize={{
                        base: "xs",
                        sm: "sm",
                        md: lesson.isTutorial ? "md" : "xl",
                      }}
                      px={{ base: 2, md: 5 }}
                      py={2}
                      fontWeight="bold"
                      whiteSpace={{ base: "normal", md: "nowrap" }}
                      textAlign="right"
                      maxW={{ base: "140px", sm: "200px", md: "none" }}
                    >
                      {lesson.isTutorial
                        ? t("skill_tree_tutorial_activities")
                        : lesson.isGame
                          ? `+${lesson.xpReward} XP`
                          : lesson.isFinalQuiz
                            ? `${Math.round(
                                ((lesson.quizConfig?.passingScore ?? 8) /
                                  (lesson.quizConfig?.questionsRequired ??
                                    10)) *
                                  100,
                              )}%`
                            : `+${lesson.xpReward} XP`}
                    </Text>
                  </HStack>
                </Box>

                {/* Start button */}
                <Button
                  size="lg"
                  h="60px"
                  onClick={startSelectedLesson}
                  isLoading={lessonLoading}
                  loadingText={t("skill_tree_starting_lesson")}
                  bgGradient={`linear(135deg, ${unit.color}, ${unit.color}dd)`}
                  color="white"
                  fontSize="lg"
                  fontWeight="bold"
                  borderRadius="xl"
                  boxShadow={`0 8px 25px ${unit.color}40`}
                  _hover={{
                    bgGradient: `linear(135deg, ${unit.color}dd, ${unit.color})`,
                    boxShadow: `0 12px 35px ${unit.color}60`,
                    transform: "translateY(-2px)",
                  }}
                  _active={{
                    transform: "translateY(0)",
                  }}
                  transition="all 0.2s"
                >
                  {t("skill_tree_start_lesson")}
                </Button>
              </VStack>
            </ModalBody>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}

/**
 * Main SkillTree Component
 */
export default function SkillTree({
  autoStartConversations = true,
  targetLang = "es",
  level = "A1",
  supportLang = "en",
  userProgress = { totalXp: 0, lessons: {} },
  dailyPlateSnapshot = null,
  onStartLesson,
  onCompleteFlashcard, // Callback for flashcard completion with XP
  onRandomPracticeFlashcard, // Callback for random practice (awards XP, resets card)
  pauseMs = 1200,
  showMultipleLevels = true, // New prop to show multiple levels
  levels = ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"], // Default to showing all CEFR levels
  // Mode-specific level props
  activeLessonLevel = "Pre-A1", // Currently active/visible level in lesson mode
  activeFlashcardLevel = "Pre-A1", // Currently active/visible level in flashcard mode
  currentLessonLevel = "Pre-A1", // User's current progress level in lesson mode
  currentFlashcardLevel = "Pre-A1", // User's current progress level in flashcard mode
  tutorUnlockedLevel = null, // Level earned by completing tutor lessons (persisted by Tutor)
  placementLevel = null,
  onLessonLevelChange, // Callback when user navigates to different level in lesson mode
  onFlashcardLevelChange, // Callback when user navigates to different level in flashcard mode
  lessonLevelCompletionStatus = {}, // Status of all levels in lesson mode
  flashcardLevelCompletionStatus = {}, // Status of all levels in flashcard mode
  isLessonProgressReady = true, // Active lesson slice has received its first Firestore snapshot
  isFlashcardProgressReady = true, // Active flashcard slice has received its first Firestore snapshot
  // Legacy props (for backwards compatibility)
  activeCEFRLevel = "Pre-A1", // Currently active/visible CEFR level
  currentCEFRLevel = "Pre-A1", // User's current progress level
  onLevelChange, // Callback when user navigates to different level
  levelCompletionStatus = {}, // Status of all levels (unlocked/locked, progress, etc.)
  // Conversations props
  activeNpub = "", // User's npub for conversations
  // Path mode props (controlled by parent)
  pathMode = "path",
  onPathModeChange,
  scrollToLatestUnlockedRef,
  scrollToLatestTrigger = 0,
  onVoiceConnectionStatusChange,
  bottomActionBarMinimized = false,
  onTutorFirstLessonComplete,
  onTutorDailyGoalCelebration,
  // Tutorial props
  isTutorialComplete = true, // Whether skill tree tutorial is complete (lessons locked until complete)
  initialUnits = null,
  initialUnitsKey = "",
  introTutorialLevel = null,
  plateSessionActive = false,
}) {
  // Lesson-detail modal state lives in useModalStore so clicking a lesson
  // node does NOT re-render this 3,000-line SkillTree component before the
  // modal can open. The modal subscribes via LessonDetailModalGate below.
  const openLessonDetail = useModalStore((s) => s.openLessonDetail);
  const closeLessonDetail = useModalStore((s) => s.closeLessonDetail);

  const goalSessionKey = useGoalFocusStore((s) =>
    s.focus
      ? `${s.focus.npub}:${s.focus.blueprint.goalId}:${s.focus.blueprint.dayKey}:${s.focus.surface}:${s.focus.blueprint.mode}`
      : "curriculum",
  );
  const isModeVisible = (mode) => isKeepAliveModeVisible(pathMode, mode);
  const [visitedModes, setVisitedModes] = useState(
    () => new Set([normalizeKeepAlivePathMode(pathMode)]),
  );
  useEffect(() => {
    const mode = normalizeKeepAlivePathMode(pathMode);
    setVisitedModes((current) => {
      if (current.has(mode)) return current;
      const next = new Set(current);
      next.add(mode);
      return next;
    });
  }, [pathMode]);
  const shouldMountMode = (mode) =>
    isModeVisible(mode) || visitedModes.has(mode);

  // Sound settings
  const playSound = useSoundSettings((s) => s.playSound);

  // Ref for the latest unlocked lesson element
  const latestUnlockedRef = useRef(null);

  // Scroll to latest unlocked lesson function
  const scrollToLatestUnlocked = useCallback(() => {
    if (latestUnlockedRef.current) {
      latestUnlockedRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, []);

  // Expose scroll function to parent via ref
  useEffect(() => {
    if (scrollToLatestUnlockedRef) {
      scrollToLatestUnlockedRef.current = scrollToLatestUnlocked;
    }
  }, [scrollToLatestUnlocked, scrollToLatestUnlockedRef]);

  // Select appropriate level props based on current mode
  const effectiveActiveLevel =
    pathMode === "path" ? activeLessonLevel : activeFlashcardLevel;
  const effectiveCurrentLevel =
    pathMode === "path" ? currentLessonLevel : currentFlashcardLevel;
  const effectiveOnLevelChange =
    pathMode === "path" ? onLessonLevelChange : onFlashcardLevelChange;
  const effectiveLevelCompletionStatus =
    pathMode === "path"
      ? lessonLevelCompletionStatus
      : flashcardLevelCompletionStatus;
  const isConversationStyleMode =
    pathMode === "conversations" || pathMode === "tutor" || pathMode === "plate";
  const totalXp = Math.max(0, Number(userProgress?.totalXp) || 0);

  const levelsKey = Array.isArray(levels) ? levels.join("|") : "";
  const requestedUnitsKey = `${showMultipleLevels ? "multi" : "single"}:${targetLang}:${
    showMultipleLevels ? levelsKey : level
  }${introTutorialLevel ? `:intro-${introTutorialLevel}` : ""}`;
  const hasInitialUnits =
    Array.isArray(initialUnits) && initialUnitsKey === requestedUnitsKey;
  const [units, setUnits] = useState(() =>
    hasInitialUnits ? initialUnits : [],
  );
  const [loadedUnitsKey, setLoadedUnitsKey] = useState(() =>
    hasInitialUnits ? requestedUnitsKey : "",
  );
  const renderUnits = hasInitialUnits ? initialUnits : units;
  const renderLoadedUnitsKey = hasInitialUnits
    ? requestedUnitsKey
    : loadedUnitsKey;

  useEffect(() => {
    if (pathMode !== "path") return undefined;

    let isMounted = true;

    if (hasInitialUnits) {
      return () => {
        isMounted = false;
      };
    }

    async function loadUnits() {
      try {
        const nextUnits = showMultipleLevels
          ? await loadMultiLevelLearningPath(
              targetLang,
              levelsKey ? levelsKey.split("|") : [],
              { introTutorialLevel },
            )
          : await loadLearningPath(targetLang, level);

        if (isMounted) {
          setUnits(nextUnits);
          setLoadedUnitsKey(requestedUnitsKey);
        }
      } catch (error) {
        console.error("Failed to load skill tree units:", error);
        if (isMounted) {
          setUnits([]);
          setLoadedUnitsKey(requestedUnitsKey);
        }
      }
    }

    loadUnits();

    return () => {
      isMounted = false;
    };
  }, [
    showMultipleLevels,
    targetLang,
    levelsKey,
    level,
    hasInitialUnits,
    initialUnits,
    pathMode,
    requestedUnitsKey,
    introTutorialLevel,
  ]);

  // Filter units to show only the effective active level for the current mode
  const visibleUnits = useMemo(() => {
    return renderUnits.filter(
      (unit) => unit.cefrLevel === effectiveActiveLevel,
    );
  }, [renderUnits, effectiveActiveLevel]);
  const unitRenderProgressSelectorRef = useRef(null);
  if (!unitRenderProgressSelectorRef.current) {
    unitRenderProgressSelectorRef.current =
      createUnitRenderProgressSelector();
  }
  const unitRenderProgress = useMemo(
    () =>
      unitRenderProgressSelectorRef.current(
        visibleUnits,
        userProgress.lessons || {},
      ),
    [userProgress.lessons, visibleUnits],
  );

  // Calculate max unlocked proficiency level for conversations
  // Uses the highest unlocked level between skill tree, flashcards, and
  // tutor-earned progress (so tutor-only learners aren't stuck at Pre-A1)
  const maxProficiencyLevel = useMemo(() => {
    const levelsOrder = ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"];
    const lessonIndex = Math.max(0, levelsOrder.indexOf(currentLessonLevel));
    const flashcardIndex = Math.max(
      0,
      levelsOrder.indexOf(currentFlashcardLevel),
    );
    const tutorIndex = levelsOrder.indexOf(tutorUnlockedLevel); // -1 when absent
    const maxIndex = Math.max(lessonIndex, flashcardIndex, tutorIndex);
    return levelsOrder[maxIndex] || "Pre-A1";
  }, [currentLessonLevel, currentFlashcardLevel, tutorUnlockedLevel]);

  const bgColor = "gray.950";
  const shouldKeepAliveModes = SHOULD_KEEP_ALIVE_MODES;
  const shouldRenderDecorativeFilters = SHOULD_RENDER_DECORATIVE_FILTERS;

  const handleLessonClick = useCallback(
    (lesson, unit, status) => {
      if (
        status === SKILL_STATUS.AVAILABLE ||
        status === SKILL_STATUS.IN_PROGRESS ||
        status === SKILL_STATUS.COMPLETED
      ) {
        // Flip the modal in the store first so the open animation can start
        // on the next paint; fire the sound after so its sync portion (Tone.js
        // synth scheduling + haptic) doesn't sit between tap and open.
        openLessonDetail(lesson, unit);
        void playSound(selectSound);
      }
    },
    [openLessonDetail, playSound],
  );

  const handleStartLesson = useCallback(
    async (lesson, preGeneratedScenario, preparationSession) => {
      playSound("lessonStart");
      if (onStartLesson) {
        const startResult = await onStartLesson(lesson, preGeneratedScenario, preparationSession);
        if (startResult !== false) {
          // Clear the modal payload in the store once the lesson view is
          // taking over. Without this, the store still holds
          // lessonDetailOpen=true with the previous lesson, so when the user
          // returns to SkillTree (mode switch) the Gate re-mounts and the
          // modal pops up unprompted.
          closeLessonDetail();
        }
        return startResult !== false;
      }
      return false;
    },
    [closeLessonDetail, onStartLesson, playSound],
  );

  // Separate handler for flashcard completion - doesn't trigger lesson logic
  const handleFlashcardComplete = useCallback(
    (card) => {
      // Call parent callback to award XP and update progress
      if (onCompleteFlashcard) {
        onCompleteFlashcard(card);
      }
    },
    [onCompleteFlashcard],
  );

  // Handler for random practice - awards XP and resets card to be practiced again
  const handleRandomPractice = useCallback(
    (card) => {
      if (onRandomPracticeFlashcard) {
        onRandomPracticeFlashcard(card);
      }
    },
    [onRandomPracticeFlashcard],
  );

  const [conversationsVoiceActive, setConversationsVoiceActive] = useState(false);
  const [tutorVoiceActive, setTutorVoiceActive] = useState(false);

  const handleConversationsConnectionStatusChange = useCallback(
    (status) => {
      const nextActive = status === "connecting" || status === "connected";
      setConversationsVoiceActive((prev) => (prev === nextActive ? prev : nextActive));
      onVoiceConnectionStatusChange?.("conversations", status);
    },
    [onVoiceConnectionStatusChange],
  );

  const handleTutorConnectionStatusChange = useCallback(
    (status) => {
      const nextActive = status === "connecting" || status === "connected";
      setTutorVoiceActive((prev) => (prev === nextActive ? prev : nextActive));
      onVoiceConnectionStatusChange?.("tutor", status);
    },
    [onVoiceConnectionStatusChange],
  );

  const isPathModeActive = isModeVisible("path");
  const skillTreeZigzagOffset =
    useResponsiveValue(SKILL_TREE_ZIGZAG_OFFSET_MAP, {
      fallback: 90,
      enabled: isPathModeActive,
    }) || 90;
  const skillTreeSvgWidth =
    useResponsiveValue(SKILL_TREE_SVG_WIDTH_MAP, {
      fallback: 240,
      enabled: isPathModeActive,
    }) || 240;

  // Calculate overall progress
  const totalLessons = renderUnits.reduce(
    (sum, unit) => sum + unit.lessons.length,
    0,
  );
  const completedLessons = renderUnits.reduce(
    (sum, unit) =>
      sum +
      unit.lessons.filter(
        (lesson) =>
          userProgress.lessons?.[lesson.id]?.status === SKILL_STATUS.COMPLETED,
      ).length,
    0,
  );
  const overallProgress =
    totalLessons > 0 ? (completedLessons / totalLessons) * 100 : 0;

  // Find the latest unlocked lesson (first AVAILABLE or IN_PROGRESS lesson)
  const latestUnlockedLessonId = useMemo(() => {
    // If tutorial not complete, no lesson is available
    if (!isTutorialComplete && !isContentUnlockedByPlacement(placementLevel, effectiveActiveLevel)) return null;

    for (let unitIndex = 0; unitIndex < visibleUnits.length; unitIndex++) {
      const unit = visibleUnits[unitIndex];
      const previousUnit = unitIndex > 0 ? visibleUnits[unitIndex - 1] : null;

      for (
        let lessonIndex = 0;
        lessonIndex < unit.lessons.length;
        lessonIndex++
      ) {
        const lesson = unit.lessons[lessonIndex];
        const lessonProgress = userProgress.lessons?.[lesson.id];

        // Check if this lesson is IN_PROGRESS
        if (lessonProgress?.status === SKILL_STATUS.IN_PROGRESS) {
          return lesson.id;
        }

        // Check if this lesson is AVAILABLE (not completed, not in progress)
        if (lessonProgress?.status !== SKILL_STATUS.COMPLETED) {
          // Check if it should be available based on previous lesson
          let isPreviousCompleted = false;

          if (lessonIndex === 0) {
            if (unitIndex === 0) {
              isPreviousCompleted = true;
            } else if (previousUnit) {
              const prevUnitLastLesson =
                previousUnit.lessons[previousUnit.lessons.length - 1];
              isPreviousCompleted =
                userProgress.lessons?.[prevUnitLastLesson.id]?.status ===
                SKILL_STATUS.COMPLETED;
            }
          } else {
            isPreviousCompleted =
              userProgress.lessons?.[unit.lessons[lessonIndex - 1].id]
                ?.status === SKILL_STATUS.COMPLETED;
          }

          if (isPreviousCompleted || isContentUnlockedByPlacement(placementLevel, unit.cefrLevel || effectiveActiveLevel)) {
            return lesson.id;
          }
        }
      }
    }
    return null;
  }, [visibleUnits, userProgress, isTutorialComplete, placementLevel, effectiveActiveLevel]);

  // Wait for the selected level's units before scrolling from the daily quest.
  useEffect(() => {
    if (
      scrollToLatestTrigger <= 0 ||
      pathMode !== "path" ||
      renderLoadedUnitsKey !== requestedUnitsKey ||
      !latestUnlockedLessonId
    ) return undefined;
    const timer = setTimeout(scrollToLatestUnlocked, 300);
    return () => clearTimeout(timer);
  }, [
    scrollToLatestTrigger,
    pathMode,
    renderLoadedUnitsKey,
    requestedUnitsKey,
    latestUnlockedLessonId,
    scrollToLatestUnlocked,
  ]);

  const voiceUnitRef = useRef("");
  useEffect(() => {
    voiceUnitRef.current = "";
  }, [effectiveActiveLevel, pathMode, targetLang]);
  const voiceUnits = useMemo(() => {
    const labels = (value) => [
      getUIDisplayText(value), getDisplayText(value, supportLang),
      ...(typeof value === "object" && value ? Object.values(value) : []),
    ].filter((text) => typeof text === "string" && text);
    const isTestUnlocked = isMasterUnlockActive();
    return visibleUnits.map((unit, unitIndex) => ({
      id: unit.id,
      title: getUIDisplayText(unit.title),
      titles: labels(unit.title),
      lessons: unit.lessons.map((lesson, lessonIndex) => ({
        lesson,
        unit,
        title: getUIDisplayText(lesson.title),
        titles: labels(lesson.title),
        status: getSkillTreeLessonStatus({
          unit, unitIndex, lessonIndex, ...unitRenderProgress[unitIndex], isTutorialComplete,
          isPlacementUnlocked: isContentUnlockedByPlacement(placementLevel, unit.cefrLevel || effectiveActiveLevel),
          isTestUnlocked,
        }),
      })),
    }));
  }, [effectiveActiveLevel, isTutorialComplete, placementLevel, supportLang, unitRenderProgress, visibleUnits]);
  const voiceVisibleLessons = useMemo(
    () => voiceUnits.flatMap((unit) => unit.lessons),
    [voiceUnits],
  );
  const latestUnlockedEntry =
    voiceVisibleLessons.find((entry) => entry.lesson.id === latestUnlockedLessonId) ||
    voiceVisibleLessons.find((entry) => entry.status === SKILL_STATUS.AVAILABLE || entry.status === SKILL_STATUS.IN_PROGRESS) ||
    voiceVisibleLessons.find((entry) => entry.status === SKILL_STATUS.COMPLETED);

  // Same gate as the map's own spinner: the voice describes the lesson map
  // only once the learner could see it (level units + progress loaded), so
  // the "next lesson" it names is never a pre-progress placeholder.
  const isVoiceMapReady =
    renderLoadedUnitsKey === requestedUnitsKey && isLessonProgressReady;

  useHandsFreeVoiceAdapter(
    pathMode === "path" && voiceVisibleLessons.length > 0
      ? {
          id: "skill-tree-map",
          courseKind: "learn",
          priority: 20,
          ready: isVoiceMapReady,
          itemKey: `skill-tree:${effectiveActiveLevel}:${latestUnlockedEntry?.lesson?.id || ""}`,
          hostingStyle:
            "You are on the Skill Tree lesson map! Briefly tell the learner their current level and next unlocked lesson title, and ask if they want to start it (call next_item or start_daily_focus), pick another lesson by name (call submit_answer), or navigate somewhere else (navigate_app).",
          snapshot: {
            level: effectiveActiveLevel,
            nextUnlockedLesson: latestUnlockedEntry?.title || "",
            availableLessons: voiceVisibleLessons.slice(0, 8).map((e, index) => ({
              index,
              title: e.title,
            })),
          },
          allowedTools: [
            "start_daily_focus",
            "submit_answer",
            "next_item",
            "navigate_app",
            "get_progress_summary",
            "pause_or_end_voice_mode",
          ],
          handlers: {
            voiceCommand: async (transcript, claimTurn) => {
              const selection = resolveLessonMapVoiceSelection(transcript, {
                units: voiceUnits, selectedUnitId: voiceUnitRef.current, supportLang: getAppLanguage(),
              });
              if (!selection) return null;
              claimTurn?.();
              if (selection.action === "clarify") {
                const line = {
                  duplicate_unit: "More than one unit matches. Ask for the unit number.",
                  duplicate_lesson: "More than one lesson matches. Ask for the unit name or number.",
                  unknown_unit: "That unit was not found at the current level. Ask which unit they mean.",
                  unknown_lesson: "That lesson was not found. Ask for the lesson name or number.",
                }[selection.reason];
                return { ok: false, line };
              }
              if (selection.action === "unit") {
                voiceUnitRef.current = selection.unit.id;
                document.getElementById(`skill-tree-unit-${selection.unit.id}`)?.scrollIntoView({ block: "start" });
                return { ok: true, line: `Showing ${selection.unit.title}. Ask which lesson they want.` };
              }
              const { lesson, unit, title, status } = selection.lesson;
              if (status === SKILL_STATUS.LOCKED) {
                return { ok: false, line: `"${title}" is locked. Ask which available lesson they want.` };
              }
              if (selection.action === "start") {
                const started = await handleStartLesson(lesson);
                return started
                  ? { ok: true, handingOff: true, line: `Starting "${title}".` }
                  : { ok: false, line: `"${title}" couldn't start.` };
              }
              handleLessonClick(lesson, unit, status);
              return { ok: true, line: `Previewing "${title}". Say start to begin.` };
            },
            startFlow: async () => {
              if (latestUnlockedEntry?.lesson) {
                await handleStartLesson(latestUnlockedEntry.lesson);
                return { ok: true, started: latestUnlockedEntry.title };
              }
              return { ok: false, error: "No unlocked lesson found." };
            },
            nextItem: async () => {
              if (latestUnlockedEntry?.lesson) {
                await handleStartLesson(latestUnlockedEntry.lesson);
                return { ok: true, started: latestUnlockedEntry.title };
              }
              return { ok: false, error: "No unlocked lesson found." };
            },
            submitAnswer: async (payload = {}) => {
              const titles = voiceVisibleLessons.map((e) => e.title);
              const idx = resolveVoiceChoiceIndex(payload, titles);
              const chosen = idx !== -1 ? voiceVisibleLessons[idx] : null;
              if (!chosen) return { ok: false, error: "Could not find that lesson. Ask for its name or number." };
              if (chosen.status === SKILL_STATUS.LOCKED) return { ok: false, error: `"${chosen.title}" is locked.` };
              const started = await handleStartLesson(chosen.lesson);
              return started
                ? { ok: true, started: chosen.title }
                : { ok: false, error: `"${chosen.title}" couldn't start.` };
            },
          },
        }
      : null,
  );

  const pathModeContent = useMemo(() => {
    const isLevelReady =
      renderLoadedUnitsKey === requestedUnitsKey && isLessonProgressReady;

    return (
      <Box minH="320px" position="relative" sx={{ overflowAnchor: "none" }}>
        {isLevelReady ? (
          <VStack spacing={8} align="stretch">
            {visibleUnits.length > 0 ? (
              visibleUnits.map((unit, index) => {
                const renderProgress = unitRenderProgress[index] || {};
                const unitOwnsLatestUnlockedLesson =
                  latestUnlockedLessonId &&
                  unit.lessons.some(
                    (lesson) => lesson.id === latestUnlockedLessonId,
                  );
                return (
                  <UnitSection
                    key={unit.id}
                    unit={unit}
                    lessonProgressById={renderProgress.lessonProgressById}
                    previousUnitLastLessonStatus={
                      renderProgress.previousUnitLastLessonStatus
                    }
                    onLessonClick={handleLessonClick}
                    index={index}
                    supportLang={supportLang}
                    hasNextUnit={index < visibleUnits.length - 1}
                    latestUnlockedLessonId={
                      unitOwnsLatestUnlockedLesson
                        ? latestUnlockedLessonId
                        : null
                    }
                    latestUnlockedRef={latestUnlockedRef}
                    isTutorialComplete={isTutorialComplete}
                    isPlacementUnlocked={isContentUnlockedByPlacement(placementLevel, unit.cefrLevel || effectiveActiveLevel)}
                    animateEntrance={index < 2}
                    zigzagOffset={skillTreeZigzagOffset}
                    svgWidth={skillTreeSvgWidth}
                  />
                );
              })
            ) : (
              <Box textAlign="center" py={12}>
                <Text fontSize="lg" color="gray.400">
                  {getTranslation("skill_tree_no_path")}
                </Text>
                <Text fontSize="sm" color="gray.500" mt={2}>
                  {getTranslation("skill_tree_check_back")}
                </Text>
              </Box>
            )}
          </VStack>
        ) : null}
      </Box>
    );
  }, [
    effectiveActiveLevel,
    handleLessonClick,
    isLessonProgressReady,
    isTutorialComplete,
    latestUnlockedLessonId,
    placementLevel,
    latestUnlockedRef,
    renderLoadedUnitsKey,
    requestedUnitsKey,
    supportLang,
    targetLang,
    unitRenderProgress,
    visibleUnits,
    skillTreeZigzagOffset,
    skillTreeSvgWidth,
  ]);

  // Calculate current level progress (for the active CEFR level)
  const levelProgress = useMemo(() => {
    if (visibleUnits.length === 0) return 0;

    const levelTotalLessons = visibleUnits.reduce(
      (sum, unit) => sum + unit.lessons.length,
      0,
    );
    const levelCompletedLessons = visibleUnits.reduce(
      (sum, unit) =>
        sum +
        unit.lessons.filter(
          (lesson) =>
            userProgress.lessons?.[lesson.id]?.status ===
            SKILL_STATUS.COMPLETED,
        ).length,
      0,
    );

    return levelTotalLessons > 0
      ? (levelCompletedLessons / levelTotalLessons) * 100
      : 0;
  }, [visibleUnits, userProgress.lessons]);

  const activeModeCoursePercentage = useMemo(() => {
    if (isConversationStyleMode) return 0;
    const progressByLevel =
      pathMode === "path"
        ? getAllLessonProgress(userProgress, targetLang)
        : getAllFlashcardProgress(userProgress, targetLang);
    return progressByLevel?.[effectiveActiveLevel]?.percentage ?? 0;
  }, [
    isConversationStyleMode,
    pathMode,
    userProgress,
    targetLang,
    effectiveActiveLevel,
  ]);

  return (
    <Box
      minH={isConversationStyleMode ? undefined : "100vh"}
      position="relative"
      overflow={isConversationStyleMode ? "visible" : "hidden"}
    >
      {/* Animated Background Gradients */}
      {shouldRenderDecorativeFilters && (
        <>
          <Box
            position="absolute"
            top="-20%"
            left="-10%"
            w="600px"
            h="600px"
            bgGradient="radial(circle, teal.500, transparent 70%)"
            filter="blur(32px)"
            opacity={0.15}
          />
          <Box
            position="absolute"
            top="30%"
            right="-10%"
            w="500px"
            h="500px"
            bgGradient="radial(circle, purple.500, transparent 70%)"
            filter="blur(28px)"
            opacity={0.12}
          />
          <Box
            position="absolute"
            bottom="10%"
            left="20%"
            w="400px"
            h="400px"
            bgGradient="radial(circle, blue.500, transparent 70%)"
            filter="blur(24px)"
            opacity={0.1}
          />
        </>
      )}

      <Container
        maxW={pathMode === "path" ? "container.lg" : "100%"}
        py={isConversationStyleMode ? 0 : 6}
        pt={isConversationStyleMode ? { base: 4, md: 3 } : 3}
        px={{ base: 3, sm: 4, md: 6 }}
        position="relative"
        zIndex={1}
      >
        {/* CEFR Level Navigator - hidden in conversation-style modes */}
        {effectiveOnLevelChange && !isConversationStyleMode && (
          <CEFRLevelNavigator
            currentLevel={effectiveCurrentLevel}
            activeCEFRLevel={effectiveActiveLevel}
            onLevelChange={effectiveOnLevelChange}
            levelProgress={levelProgress}
            supportLang={supportLang}
            levelCompletionStatus={effectiveLevelCompletionStatus}
          />
        )}

        {/* Shared course progress header */}
        {!isConversationStyleMode && (
          <CourseProgressHeader
            totalXp={totalXp}
            activeLevel={effectiveActiveLevel}
            supportLang={supportLang}
            percentage={activeModeCoursePercentage}
          />
        )}

        {/* Desktop keeps these modes mounted for fast switching. On iOS WebKit,
            keeping the hidden tutor/flashcard/conversation surfaces alive makes
            fixed top-bar overlays repaint the entire hidden tree. */}
        {shouldKeepAliveModes ? (
          <>
            <Box
              display={isModeVisible("path") ? "block" : "none"}
              aria-hidden={!isModeVisible("path")}
              sx={
                isModeVisible("path")
                  ? {
                      animation: "focusStageEnter 220ms cubic-bezier(0.22, 1, 0.36, 1)",
                      "@keyframes focusStageEnter": {
                        from: { opacity: 0, transform: "translateY(8px)" },
                        to: { opacity: 1, transform: "translateY(0)" },
                      },
                      "@media (prefers-reduced-motion: reduce)": {
                        animation: "none",
                      },
                    }
                  : undefined
              }
            >
              <InactiveFreezeBoundary isActive={isModeVisible("path")}>
                {pathModeContent}
              </InactiveFreezeBoundary>
            </Box>

            {shouldMountMode("flashcards") ? (
              <Box
                display={isModeVisible("flashcards") ? "block" : "none"}
                aria-hidden={!isModeVisible("flashcards")}
                sx={
                  isModeVisible("flashcards")
                    ? {
                        animation: "focusStageEnter 220ms cubic-bezier(0.22, 1, 0.36, 1)",
                        "@keyframes focusStageEnter": {
                          from: { opacity: 0, transform: "translateY(8px)" },
                          to: { opacity: 1, transform: "translateY(0)" },
                        },
                        "@media (prefers-reduced-motion: reduce)": {
                          animation: "none",
                        },
                      }
                    : undefined
                }
              >
                <FeatureErrorBoundary>
                  <Suspense fallback={<SkillTreeModeFallback />}>
                    <InactiveFreezeBoundary isActive={isModeVisible("flashcards")}>
                      <KeepAliveFlashcardSkillTree key={goalSessionKey}
                        userProgress={userProgress}
                        dailyPlateSnapshot={dailyPlateSnapshot}
                        plateSessionActive={plateSessionActive}
                        onStartFlashcard={handleFlashcardComplete}
                        onRandomPractice={handleRandomPractice}
                        targetLang={targetLang}
                        supportLang={supportLang}
                        activeCEFRLevel={effectiveActiveLevel}
                        placementLevel={placementLevel}
                        pauseMs={pauseMs}
                        isActive={isModeVisible("flashcards")}
                        isProgressReady={isFlashcardProgressReady}
                      />
                    </InactiveFreezeBoundary>
                  </Suspense>
                </FeatureErrorBoundary>
              </Box>
            ) : null}

            {shouldMountMode("conversations") ? (
              <Box
                display={isModeVisible("conversations") ? "block" : "none"}
                aria-hidden={!isModeVisible("conversations")}
                sx={
                  isModeVisible("conversations")
                    ? {
                        animation: "focusStageEnter 220ms cubic-bezier(0.22, 1, 0.36, 1)",
                        "@keyframes focusStageEnter": {
                          from: { opacity: 0, transform: "translateY(8px)" },
                          to: { opacity: 1, transform: "translateY(0)" },
                        },
                        "@media (prefers-reduced-motion: reduce)": {
                          animation: "none",
                        },
                      }
                    : undefined
                }
              >
                <FeatureErrorBoundary>
                  <Suspense fallback={<SkillTreeModeFallback />}>
                    <InactiveFreezeBoundary
                      isActive={
                        isModeVisible("conversations") || conversationsVoiceActive
                      }
                    >
                      <KeepAliveConversations key="conversations"
                        autoStartOnEntry={autoStartConversations}
                        activeNpub={activeNpub}
                        targetLang={targetLang}
                        supportLang={supportLang}
                        pauseMs={pauseMs}
                        maxProficiencyLevel={maxProficiencyLevel}
                        isActive={isModeVisible("conversations")}
                        bottomActionBarMinimized={bottomActionBarMinimized}
                        onConnectionStatusChange={
                          handleConversationsConnectionStatusChange
                        }
                      />
                    </InactiveFreezeBoundary>
                  </Suspense>
                </FeatureErrorBoundary>
              </Box>
            ) : null}

            {shouldMountMode("tutor") ? (
              <Box
                display={isModeVisible("tutor") ? "block" : "none"}
                aria-hidden={!isModeVisible("tutor")}
                sx={
                  isModeVisible("tutor")
                    ? {
                        animation: "focusStageEnter 220ms cubic-bezier(0.22, 1, 0.36, 1)",
                        "@keyframes focusStageEnter": {
                          from: { opacity: 0, transform: "translateY(8px)" },
                          to: { opacity: 1, transform: "translateY(0)" },
                        },
                        "@media (prefers-reduced-motion: reduce)": {
                          animation: "none",
                        },
                      }
                    : undefined
                }
              >
                <FeatureErrorBoundary>
                  <Suspense fallback={<SkillTreeModeFallback />}>
                    <InactiveFreezeBoundary
                      isActive={isModeVisible("tutor") || tutorVoiceActive}
                    >
                      <KeepAliveTutor key={goalSessionKey}
                        activeNpub={activeNpub}
                        targetLang={targetLang}
                        supportLang={supportLang}
                        pauseMs={pauseMs}
                        maxProficiencyLevel={maxProficiencyLevel}
                        onFirstLessonComplete={onTutorFirstLessonComplete}
                        onDailyGoalCelebration={onTutorDailyGoalCelebration}
                        isActive={isModeVisible("tutor")}
                        plateSessionActive={plateSessionActive}
                        bottomActionBarMinimized={bottomActionBarMinimized}
                        onConnectionStatusChange={handleTutorConnectionStatusChange}
                      />
                    </InactiveFreezeBoundary>
                  </Suspense>
                </FeatureErrorBoundary>
              </Box>
            ) : null}
          </>
        ) : (
          <>
            {isModeVisible("path") && pathModeContent}
            {isModeVisible("flashcards") && (
              <FeatureErrorBoundary>
                <Suspense fallback={<SkillTreeModeFallback />}>
                  <KeepAliveFlashcardSkillTree key={goalSessionKey}
                    userProgress={userProgress}
                    dailyPlateSnapshot={dailyPlateSnapshot}
                    plateSessionActive={plateSessionActive}
                    onStartFlashcard={handleFlashcardComplete}
                    onRandomPractice={handleRandomPractice}
                    targetLang={targetLang}
                    supportLang={supportLang}
                    activeCEFRLevel={effectiveActiveLevel}
                    pauseMs={pauseMs}
                    isActive
                    isProgressReady={isFlashcardProgressReady}
                  />
                </Suspense>
              </FeatureErrorBoundary>
            )}
            {isModeVisible("conversations") && (
              <FeatureErrorBoundary>
                <Suspense fallback={<SkillTreeModeFallback />}>
                  <KeepAliveConversations key="conversations"
                    autoStartOnEntry={autoStartConversations}
                    activeNpub={activeNpub}
                    targetLang={targetLang}
                    supportLang={supportLang}
                    pauseMs={pauseMs}
                    maxProficiencyLevel={maxProficiencyLevel}
                    isActive
                    bottomActionBarMinimized={bottomActionBarMinimized}
                    onConnectionStatusChange={
                      handleConversationsConnectionStatusChange
                    }
                  />
                </Suspense>
              </FeatureErrorBoundary>
            )}
            {isModeVisible("tutor") && (
              <FeatureErrorBoundary>
                <Suspense fallback={<SkillTreeModeFallback />}>
                  <KeepAliveTutor key={goalSessionKey}
                    activeNpub={activeNpub}
                    targetLang={targetLang}
                    supportLang={supportLang}
                    pauseMs={pauseMs}
                    maxProficiencyLevel={maxProficiencyLevel}
                    onFirstLessonComplete={onTutorFirstLessonComplete}
                    onDailyGoalCelebration={onTutorDailyGoalCelebration}
                    isActive
                    plateSessionActive={plateSessionActive}
                    bottomActionBarMinimized={bottomActionBarMinimized}
                    onConnectionStatusChange={handleTutorConnectionStatusChange}
                  />
                </Suspense>
              </FeatureErrorBoundary>
            )}
          </>
        )}

        {/* Lesson Detail Modal — rendered via a Gate that subscribes to
            useModalStore for isOpen + lesson + unit, so toggling the modal
            doesn't re-render the whole SkillTree component. */}
        <LessonDetailModalGate
          activeNpub={activeNpub}
          onStartLesson={handleStartLesson}
          supportLang={supportLang}
          targetLang={targetLang}
        />
      </Container>
    </Box>
  );
}

// Subscribes to useModalStore for isOpen + the selected lesson/unit payload.
// Static props (onStartLesson, languages) come from SkillTree but the
// modal's visibility flip stays inside this tiny wrapper.
//
// Lazy-mounts the modal subtree until first open — keeps the heavy
// LessonDetailModal hooks/effects out of every SkillTree render until
// they're actually needed.
function LessonDetailModalGate({ onStartLesson, supportLang, targetLang, activeNpub }) {
  const isOpen = useModalStore((s) => s.lessonDetailOpen);
  const lesson = useModalStore((s) => s.selectedLesson);
  const unit = useModalStore((s) => s.selectedUnit);
  const onClose = useModalStore((s) => s.closeLessonDetail);
  const hasEverOpened = useRef(false);
  if (isOpen) hasEverOpened.current = true;
  if (!hasEverOpened.current) return null;
  return (
    <LessonDetailModal
      activeNpub={activeNpub}
      isOpen={isOpen}
      onClose={onClose}
      lesson={lesson}
      unit={unit}
      onStartLesson={onStartLesson}
      supportLang={supportLang}
      targetLang={targetLang}
    />
  );
}
