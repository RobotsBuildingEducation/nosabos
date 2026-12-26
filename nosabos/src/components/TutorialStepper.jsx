import React from "react";
import {
  Box,
  HStack,
  VStack,
  Text,
  Circle,
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverArrow,
  PopoverBody,
} from "@chakra-ui/react";
import { useIsDesktop } from "../hooks/useMediaBreakpoint";
import { CheckIcon } from "@chakra-ui/icons";
import {
  FaBook,
  FaGraduationCap,
  FaBookOpen,
  FaTheaterMasks,
  FaMicrophone,
  FaGamepad,
} from "react-icons/fa";
import { RiBook2Line, RiPencilLine } from "react-icons/ri";
import { MdOutlineDescription } from "react-icons/md";
import { TbLanguage } from "react-icons/tb";

const APP_SURFACE = "var(--app-surface)";
const APP_SURFACE_ELEVATED = "var(--app-surface-elevated)";
const APP_BORDER = "var(--app-border)";
const APP_BORDER_STRONG = "var(--app-border-strong)";
const APP_TEXT_PRIMARY = "var(--app-text-primary)";
const APP_TEXT_SECONDARY = "var(--app-text-secondary)";
const APP_TEXT_MUTED = "var(--app-text-muted)";

// Module configuration with icons, colors, and descriptions
const MODULE_CONFIG = {
  vocabulary: {
    icon: RiBook2Line,
    color: "#10B981",
    label: {
      en: "Vocabulary",
      es: "Vocabulario",
      pt: "Vocabulário",
      it: "Vocabolario",
      fr: "Vocabulaire",
      ja: "語彙",
      hi: "शब्दावली",
      ar: "المفردات",
      zh: "词汇",
      de: "Wortschatz",
    },
    shortLabel: {
      en: "Vocab",
      es: "Vocab",
      pt: "Vocabul.",
      it: "Vocab",
      fr: "Vocab",
      ja: "語彙",
      hi: "शब्द",
      ar: "كلمات",
      zh: "词汇",
      de: "Wörter",
    },
    description: {
      en: "Learn new words through interactive questions.",
      es: "Aprende nuevas palabras mediante preguntas interactivas.",
      pt: "Aprenda novas palavras com perguntas interativas.",
      it: "Impara nuove parole con domande interattive.",
      fr: "Apprends de nouveaux mots avec des questions interactives.",
      ja: "インタラクティブな質問で新しい単語を学びます。",
      hi: "इंटरैक्टिव प्रश्नों के माध्यम से नए शब्द सीखें।",
      ar: "اتعلّم كلمات جديدة من خلال أسئلة تفاعلية.",
      zh: "通过互动问题学习新单词。",
      de: "Lerne neue Wörter mit interaktiven Fragen.",
    },
  },
  grammar: {
    icon: RiPencilLine,
    color: "#3B82F6",
    label: {
      en: "Grammar",
      es: "Gramática",
      pt: "Gramática",
      it: "Grammatica",
      fr: "Grammaire",
      ja: "文法",
      hi: "व्याकरण",
      ar: "القواعد",
      zh: "语法",
      de: "Grammatik",
    },
    shortLabel: {
      en: "Grammar",
      es: "Gram",
      pt: "Gram.",
      it: "Gram",
      fr: "Gram",
      ja: "文法",
      hi: "व्याक.",
      ar: "قواعد",
      zh: "语法",
      de: "Gramm.",
    },
    description: {
      en: "Master grammar rules through exercises.",
      es: "Domina las reglas gramaticales mediante ejercicios.",
      pt: "Domine as regras gramaticais com exercícios.",
      it: "Padroneggia le regole grammaticali con esercizi.",
      fr: "Maitrise les regles de grammaire avec des exercices.",
      ja: "練習問題で文法ルールを身につけます。",
      hi: "अभ्यासों के ज़रिए व्याकरण के नियमों में पकड़ बनाइए।",
      ar: "اتقن قواعد اللغة من خلال التمارين.",
      zh: "通过练习掌握语法规则。",
      de: "Meistere Grammatikregeln mit Übungen.",
    },
  },
  reading: {
    icon: FaBookOpen,
    color: "#F59E0B",
    label: {
      en: "Reading",
      es: "Lectura",
      pt: "Leitura",
      it: "Lettura",
      fr: "Lecture",
      ja: "読解",
      hi: "पठन",
      ar: "القراءة",
      zh: "阅读",
      de: "Lesen",
    },
    shortLabel: {
      en: "Read",
      es: "Leer",
      pt: "Ler",
      it: "Leggi",
      fr: "Lire",
      ja: "読む",
      hi: "पढ़ें",
      ar: "اقرأ",
      zh: "阅读",
      de: "Lesen",
    },
    description: {
      en: "Improve your reading skills by following along with passages.",
      es: "Mejora tus habilidades de lectura siguiendo los textos.",
      pt: "Melhore sua leitura acompanhando os textos.",
      it: "Migliora la tua lettura seguendo i testi.",
      fr: "Ameliore ta lecture en suivant les textes.",
      ja: "文章を追いながら読解力を高めます。",
      hi: "पैसेज के साथ पढ़ते हुए अपनी पठन क्षमता बेहतर बनाइए।",
      ar: "حسّن مهارات القراءة وأنت بتتابع النصوص.",
      zh: "跟读文章，提升阅读能力。",
      de: "Verbessere dein Lesen, indem du Texten folgst.",
    },
  },
  stories: {
    icon: MdOutlineDescription,
    color: "#EC4899",
    label: {
      en: "Stories",
      es: "Historias",
      pt: "Histórias",
      it: "Storie",
      fr: "Histoires",
      ja: "ストーリー",
      hi: "कहानियाँ",
      ar: "القصص",
      zh: "故事",
      de: "Geschichten",
    },
    shortLabel: {
      en: "Story",
      es: "Historia",
      pt: "História",
      it: "Storia",
      fr: "Histoire",
      ja: "物語",
      hi: "कहानी",
      ar: "قصة",
      zh: "故事",
      de: "Geschichte",
    },
    description: {
      en: "Practice with interactive stories by reading and speaking sentence by sentence.",
      es: "Practica con historias interactivas leyendo y hablando oración por oración.",
      pt: "Pratique com histórias interativas lendo e falando frase por frase.",
      it: "Pratica con storie interattive leggendo e parlando frase per frase.",
      fr: "Pratique avec des histoires interactives, phrase par phrase, a l'ecrit et a l'oral.",
      ja: "文ごとに読んで話すインタラクティブなストーリーで練習します。",
      hi: "इंटरैक्टिव कहानियों के साथ वाक्य-दर-वाक्य पढ़कर और बोलकर अभ्यास करें।",
      ar: "اتدرّب بقصص تفاعلية من خلال القراءة والكلام جملة بجملة.",
      zh: "通过逐句阅读和朗读互动故事进行练习。",
      de: "Übe mit interaktiven Geschichten, Satz für Satz beim Lesen und Sprechen.",
    },
  },
  realtime: {
    icon: FaMicrophone,
    color: "#8B5CF6",
    label: {
      en: "Chat",
      es: "Chat",
      pt: "Chat",
      it: "Chat",
      fr: "Chat",
      ja: "チャット",
      hi: "चैट",
      ar: "محادثة",
      zh: "聊天",
      de: "Chat",
    },
    shortLabel: {
      en: "Chat",
      es: "Hablar",
      pt: "Falar",
      it: "Parla",
      fr: "Parler",
      ja: "話す",
      hi: "बोलें",
      ar: "تكلّم",
      zh: "说话",
      de: "Sprechen",
    },
    description: {
      en: "Practice speaking with realtime conversations.",
      es: "Practica la expresión oral con conversaciones en tiempo real.",
      pt: "Pratique a fala com conversas em tempo real.",
      it: "Pratica la conversazione in tempo reale.",
      fr: "Pratique l'expression orale avec des conversations en temps reel.",
      ja: "リアルタイム会話で話す練習をします。",
      hi: "रीयलटाइम बातचीत के साथ बोलने का अभ्यास करें।",
      ar: "اتدرّب على الكلام من خلال محادثات مباشرة.",
      zh: "通过实时对话练习口语。",
      de: "Übe Sprechen mit Echtzeitgesprächen.",
    },
  },
  game: {
    icon: FaGamepad,
    color: "#F97316",
    label: {
      en: "Game",
      es: "Juego",
      pt: "Jogo",
      it: "Gioco",
      fr: "Jeu",
      ja: "ゲーム",
      hi: "गेम",
      ar: "لعبة",
      zh: "游戏",
      de: "Spiel",
    },
    shortLabel: {
      en: "Game",
      es: "Juego",
      pt: "Jogo",
      it: "Gioco",
      fr: "Jeu",
      ja: "ゲーム",
      hi: "गेम",
      ar: "لعبة",
      zh: "游戏",
      de: "Spiel",
    },
    description: {
      en: "Review what you learned by playing an interactive game.",
      es: "Repasa lo aprendido jugando un juego interactivo.",
      pt: "Revise o que você aprendeu com um jogo interativo.",
      it: "Ripassa ciò che hai imparato con un gioco interattivo.",
      fr: "Revise ce que tu as appris avec un jeu interactif.",
      ja: "インタラクティブなゲームで学んだことを復習します。",
      hi: "इंटरैक्टिव गेम खेलकर जो सीखा है उसका पुनरावलोकन करें।",
      ar: "راجع اللي اتعلمته من خلال لعبة تفاعلية.",
      zh: "通过互动游戏复习所学内容。",
      de: "Wiederhole, was du gelernt hast, mit einem interaktiven Spiel.",
    },
  },
};

export default function TutorialStepper({
  modules = ["vocabulary", "grammar", "reading", "stories", "realtime", "game"],
  currentModule,
  completedModules = [],
  lang = "en",
  supportLang = "en",
  tutorialDescription = null,
}) {
  const isMobile = !useIsDesktop();
  // Ensure currentModule is valid, fallback to first module if not
  const validModule = MODULE_CONFIG[currentModule] ? currentModule : modules[0];
  const currentIndex = modules.indexOf(validModule);
  const getModuleDescription = (module) => {
    const config = MODULE_CONFIG[module];
    if (!config) return null;
    if (module === validModule && tutorialDescription) {
      return typeof tutorialDescription === "object"
        ? tutorialDescription[supportLang] || tutorialDescription.en
        : tutorialDescription;
    }
    return config.description?.[supportLang] || config.description?.en || null;
  };

  return (
    <VStack spacing={1} w="100%" mb={{ base: 2, md: 3 }}>
      {/* Stepper Progress */}
      <Box w="100%" px={{ base: 1, md: 2 }}>
        <HStack
          spacing={0}
          justify="center"
          align="center"
          w="100%"
          position="relative"
        >
          {modules.map((module, index) => {
            const config = MODULE_CONFIG[module];
            const Icon = config?.icon || FaBook;
            const isCompleted = completedModules.includes(module);
            const isCurrent = module === validModule;

            return (
              <React.Fragment key={module}>
                {/* Connector Line (before each step except first) */}
                {index > 0 && (
                  <Box
                    flex={1}
                    h="3px"
                    maxW={{ base: "30px", md: "60px" }}
                    bg={
                      completedModules.includes(modules[index - 1])
                        ? config?.color || "green.400"
                        : APP_BORDER
                    }
                    transition="background 0.3s ease"
                  />
                )}

                {/* Step Circle + Popover */}
                <VStack spacing={1}>
                  <Popover trigger="click" placement="bottom" isLazy>
                    <PopoverTrigger>
                      <Circle
                        as="button"
                        aria-label={`Tutorial step: ${config?.label?.[lang] || module}`}
                        size={{ base: "36px", md: "44px" }}
                        border={`1px solid ${config?.color}`}
                        bg={
                          isCompleted
                            ? config?.color || "green.500"
                            : isCurrent
                              ? APP_SURFACE_ELEVATED
                              : APP_SURFACE
                        }
                        transition="all 0.3s ease"
                        transform={isCurrent ? "scale(1.1)" : "scale(1)"}
                        boxShadow={
                          isCurrent
                            ? `0px 4px 0px ${config?.color || "#60A5FA"}`
                            : "0px 4px 0px rgba(15, 23, 42, 0.75)"
                        }
                        _hover={{
                          transform: isCurrent
                            ? "scale(1.1) translateY(1px)"
                            : "scale(1.03) translateY(1px)",
                          boxShadow: isCurrent
                            ? `0px 3px 0px ${config?.color || "#60A5FA"}`
                            : "0px 3px 0px rgba(15, 23, 42, 0.75)",
                        }}
                        _active={{
                          transform: isCurrent
                            ? "scale(1.1) translateY(4px)"
                            : "scale(1.02) translateY(4px)",
                          boxShadow: "0px 0px 0px rgba(15, 23, 42, 0.75)",
                        }}
                        mb={1}
                      >
                        {isCompleted ? (
                          <CheckIcon
                            boxSize={{ base: 4, md: 5 }}
                            color="white"
                          />
                        ) : (
                          <Icon
                            size={isMobile ? 16 : 20}
                            color={
                              isCurrent
                                ? config?.color || "#60A5FA"
                                : APP_TEXT_MUTED
                            }
                          />
                        )}
                      </Circle>
                    </PopoverTrigger>
                    <PopoverContent
                      bg={APP_SURFACE_ELEVATED}
                      borderColor={config?.color || APP_BORDER_STRONG}
                      borderWidth="2px"
                      color={APP_TEXT_PRIMARY}
                      maxW="280px"
                    >
                      <PopoverArrow bg={APP_SURFACE_ELEVATED} />
                      <PopoverBody py={3}>
                        <Text
                          fontSize="sm"
                          fontWeight="bold"
                          color={config?.color || APP_TEXT_PRIMARY}
                          mb={1}
                        >
                          {config?.label?.[supportLang] ||
                            config?.label?.en ||
                            module}
                        </Text>
                        <Text fontSize="sm" color={APP_TEXT_SECONDARY} lineHeight="1.4">
                          {getModuleDescription(module) ||
                            "No description available"}
                        </Text>
                      </PopoverBody>
                    </PopoverContent>
                  </Popover>

                  {/* Step Label */}
                  <Text
                    fontSize={{ base: "2xs", md: "xs" }}
                    fontWeight={isCurrent ? "bold" : "medium"}
                    color={
                      isCompleted || isCurrent ? APP_TEXT_PRIMARY : APP_TEXT_MUTED
                    }
                    textAlign="center"
                    whiteSpace="nowrap"
                  >
                    {isMobile
                      ? config?.shortLabel?.[lang] || module
                      : config?.label?.[lang] || module}
                  </Text>
                </VStack>
              </React.Fragment>
            );
          })}
        </HStack>
      </Box>
    </VStack>
  );
}
