import { usePreparedLessonQuestion } from "../features/lessonPreparation/PreparedLessonContext";
import { prepareDelightQuestion } from "../utils/prepareDelightQuestion";
import { getSpeechPracticeErrorFeedback } from "../utils/speechPracticeFeedback.js";
import { getReportedMicIssue } from "../utils/micAccess";
import ActivityActionRow from "./ActivityActionRow";
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  IconButton,
  Input,
  Select,
  SimpleGrid,
  Skeleton,
  Spinner,
  Text,
    VStack,
  Wrap,
  WrapItem,
} from "@chakra-ui/react";
import { useToast } from "../paperIcons/chakra";
import {
  FiRefreshCw, FiVolume2, FaMicrophone, MdKeyboard, MdOutlineSupportAgent,
  FiCheck, Party, RiSeedlingLine,
} from "../paperIcons";
import ReactMarkdown from "react-markdown";
import useUserStore from "../hooks/useUserStore";
import { createLessonSubmission } from "../utils/lessonSubmission.js";
import useSoundSettings from "../hooks/useSoundSettings";
import useNotesStore from "../hooks/useNotesStore";
import useHandsFreeVoiceStore, {
  useHandsFreeVoiceAdapter,
} from "../hooks/useHandsFreeVoiceStore";
import { resolveVoiceDelightResponse } from "../utils/handsFreeVoice";
import { useSpeechPractice } from "../hooks/useSpeechPractice";
import VoiceWaveIcon from "./VoiceWaveIcon";
import FeedbackRail from "./FeedbackRail";
import QuestionActionArea from "./QuestionActionArea";
import { useDndContext } from "@dnd-kit/core";
import { SortableArea, SortableList, SortableItem } from "./dnd/Sortable";
import {
  simplemodel,
} from "../firebaseResources/firebaseResources";
import translations from "../utils/translation";
import { callResponses, DEFAULT_RESPONSES_MODEL } from "../utils/llm";
import { awardXp } from "../utils/utils";
import { recordGradedOutcome } from "../utils/learningIntelligence";
import { eloForUser, practiceLevelForElo, questionWorthForUser } from "../utils/performanceEloModel";
import { captureCompanionMemory } from "../utils/companionMemory";
import { extractCEFRLevel } from "../utils/cefrUtils";
import { generateNoteContent, buildNoteObject } from "../utils/noteGeneration";
import { buildAssistantLanguagePolicy, buildExerciseAssistancePolicy } from "../utils/assistantLanguagePolicy";
import {
  getDelightQuizOutcome,
  normalizeDelightQuizProgress,
  serializeDelightQuizProgress,
} from "../utils/delightQuizProgress";
import {
  DEFAULT_SUPPORT_LANGUAGE,
  DEFAULT_TARGET_LANGUAGE,
  getLanguageDirection,
  isBetaPracticeLanguage,
  normalizePracticeLanguage,
  normalizeSupportLanguage,
} from "../constants/languages";
import {
  TTS_LANG_TAG,
  getTTSPlayer,
  stopAllTTSPlayback,
} from "../utils/tts";
import {
  clickSound,
  nextButtonSound,
  selectSound,
  submitActionSound,
  submitSound,
} from "../constants/sounds";
import {
  getQuestionAssistantPanelProps,
  getQuestionChoiceCardProps,
  getQuestionChipProps,
  getQuestionToolButtonProps,
  questionAssistantMarkdownStyles,
  questionAssistantText,
  questionDropTargetActiveStyles,
  questionSquircleStyle,
} from "./questionUiStyles";
import {
  DELIGHT_VARIANTS,
  DELIGHT_VARIANT_IDS,
  buildDelightResponseJudgePrompt,
  calculateDelightQuestionXp,
  getDelightLanguageName,
  getInitialDelightResponse,
  gradeDelightResponse,
  isDelightResponseReady,
  isSingleDelightCueWord,
  parseDelightJudgeVerdict,
} from "../utils/delightQuestionVariants";
import {
  formatDialogueForkCopy,
  getDialogueForkCopy,
} from "../utils/dialogueForkI18n";
import {
  formatSentenceDetectiveCopy,
  getSentenceDetectiveCopy,
} from "../utils/sentenceDetectiveI18n";
import {
  formatSentenceShapeshifterCopy,
  getSentenceShapeshifterCopy,
} from "../utils/sentenceShapeshifterI18n";
import {
  formatWordNeighborhoodsCopy,
  getWordNeighborhoodsCopy,
} from "../utils/wordNeighborhoodsI18n";
import {
  getMorphologyForgeCopy,
} from "../utils/morphologyForgeI18n";
import {
  formatThreeClueMysteryCopy,
  getThreeClueMysteryCopy,
} from "../utils/threeClueMysteryI18n";
import { getListenDifferenceCopy } from "../utils/listenDifferenceI18n";
import { getThreeWordChallengeCopy } from "../utils/threeWordChallengeI18n";
import { getNaturalOrWeirdCopy } from "../utils/naturalOrWeirdI18n";
import VirtualKeyboard from "./VirtualKeyboard";
import {
  SOFT_STOP_BUTTON_BG,
  SOFT_STOP_BUTTON_HOVER_BG,
} from "../utils/softStopButton";

const APP_SURFACE = "var(--app-surface)";
const APP_SURFACE_ELEVATED = "var(--app-surface-elevated)";
const APP_SURFACE_MUTED = "var(--app-surface-muted)";
const APP_BORDER = "var(--app-border)";
const APP_BORDER_STRONG = "var(--app-border-strong)";
const APP_TEXT_PRIMARY = "var(--app-text-primary)";
const APP_TEXT_SECONDARY = "var(--app-text-secondary)";
const APP_TEXT_MUTED = "var(--app-text-muted)";
const AVAILABLE_VARIANTS = DELIGHT_VARIANT_IDS.map((variantId) =>
  DELIGHT_VARIANTS.find(({ id }) => id === variantId),
).filter(Boolean);
const SENTENCE_DETECTIVE_CACHE_VERSION = "minimal-contract-v1";

const SPEECH_RESPONSE_VARIANTS = new Set([
  "sentence_shapeshifter",
  "three_clue_mystery",
  "three_word_challenge",
]);


function useT(uiLang = "en") {
  const lang = normalizeSupportLanguage(uiLang, DEFAULT_SUPPORT_LANGUAGE);
  const dict = (translations && translations[lang]) || {};
  const enDict = (translations && translations.en) || {};
  return useCallback(
    (key, params) => {
      const raw = (dict[key] ?? enDict[key] ?? key) + "";
      if (!params) return raw;
      return raw.replace(/{(\w+)}/g, (_, k) =>
        k in params ? String(params[k]) : `{${k}}`,
      );
    },
    [dict, enDict],
  );
}

function strongNpub(user) {
  return (
    user?.id ||
    user?.local_npub ||
    (typeof window !== "undefined"
      ? window.localStorage?.getItem("local_npub")
      : "") ||
    ""
  ).trim();
}

function stableShuffle(items = []) {
  const score = (value) => {
    let hash = 2166136261;
    for (const char of String(value || "")) {
      hash ^= char.codePointAt(0);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  };

  return [...items].sort((left, right) => score(left) - score(right));
}

function QuestionAssistantButton({
  label,
  onAskAssistant,
  isLoading = false,
  isOpen = false,
}) {
  if (!onAskAssistant) return null;

  return (
    <IconButton
      aria-label={label || "Help"}
      icon={<MdOutlineSupportAgent />}
      size="sm"
      fontSize="lg"
      rounded="xl"
      onClick={onAskAssistant}
      isDisabled={isLoading}
      {...getQuestionToolButtonProps({ active: isOpen })}
    />
  );
}

function ChoiceCard({ selected, children, onClick, disabled = false }) {
  return (
    <Box
      as="button"
      type="button"
      width="100%"
      textAlign="left"
      p={4}
      borderRadius="xl"
      cursor={disabled ? "default" : "pointer"}
      opacity={disabled && !selected ? 0.72 : 1}
      {...getQuestionChoiceCardProps({
        selected,
        interactive: !disabled,
      })}
      onClick={disabled ? undefined : onClick}
    >
      <HStack spacing={3} align="flex-start">
        <Flex
          w="24px"
          h="24px"
          borderRadius="full"
          align="center"
          justify="center"
          flexShrink={0}
          borderWidth="2px"
          borderColor={
            selected ? "var(--question-choice-single-accent)" : APP_BORDER_STRONG
          }
          bg={selected ? "var(--question-choice-single-accent)" : "transparent"}
          color="white"
          fontSize="xs"
          fontWeight="800"
        >
          {selected ? <FiCheck size={13} /> : null}
        </Flex>
        <Text color={APP_TEXT_PRIMARY} lineHeight="1.5">
          {children}
        </Text>
      </HStack>
    </Box>
  );
}

function SpeechAnswerButton({
  onClick,
  isRecording = false,
  isConnecting = false,
  isEvaluating = false,
  isSupported = false,
  isDisabled = false,
  labels = {},
  stream = null,
}) {
  const label = isConnecting
    ? labels.connecting || "Connecting…"
    : isRecording
      ? labels.recording || "Listening…"
      : labels.record || "Record answer";

  return (
    <IconButton
      type="button"
      aria-label={label}
      title={label}
      icon={
        isConnecting || isEvaluating ? (
          <Spinner size="xs" thickness="2px" color="currentColor" />
        ) : isRecording ? (
          <VoiceWaveIcon stream={stream} size={18} color="currentColor" />
        ) : (
          <FaMicrophone size={18} />
        )
      }
      size="lg"
      minW="54px"
      minH="54px"
      flexShrink={0}
      rounded="xl"
      colorScheme="teal"
      variant={isRecording ? "solid" : "outline"}
      onClick={onClick}
      isDisabled={isDisabled || isConnecting || isEvaluating || !isSupported}
      {...getQuestionToolButtonProps({
        active: isRecording || isConnecting || isEvaluating,
      })}
      style={questionSquircleStyle}
    />
  );
}

function BetaVirtualKeyboard({
  targetLang,
  supportLang,
  value = "",
  onChange,
  isDisabled = false,
  labels = {},
}) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setIsOpen(false);
  }, [targetLang]);

  if (!isBetaPracticeLanguage(targetLang)) return null;

  const handleKeyPress = (key) => {
    if (isDisabled) return;
    if (key === "BACKSPACE" || key === "⌫") {
      onChange?.(String(value).slice(0, -1));
      return;
    }
    onChange?.(`${value}${key}`);
  };

  return (
    <VStack spacing={2} align="stretch" mt={2}>
      {isOpen && (
        <VirtualKeyboard
          lang={targetLang}
          userLanguage={supportLang}
          onKeyPress={handleKeyPress}
          onClose={() => setIsOpen(false)}
        />
      )}
      <Button
        type="button"
        variant="ghost"
        leftIcon={<MdKeyboard />}
        alignSelf="flex-end"
        onClick={() => setIsOpen((current) => !current)}
        isDisabled={isDisabled}
        style={questionSquircleStyle}
      >
        {isOpen
          ? labels.close || "Close keyboard"
          : labels.open || "Open keyboard"}
      </Button>
    </VStack>
  );
}

function Chip({
  children,
  selected = false,
  onClick,
  disabled = false,
  status = "default",
  phase = "find",
}) {
  const isRepair = phase === "repair";
  const phaseStyle = isRepair
    ? {
        bg: selected ? "teal.600" : "teal.500",
        borderColor: selected ? "teal.700" : "teal.500",
        hoverBg: selected ? "teal.700" : "teal.600",
      }
    : {
        bg: selected ? "purple.600" : "purple.500",
        borderColor: selected ? "purple.700" : "purple.500",
        hoverBg: selected ? "purple.700" : "purple.600",
      };
  const statusStyle =
    status === "rejected"
      ? {
          borderColor: "var(--question-error-accent)",
          bg: "var(--question-error-bg)",
          color: APP_TEXT_PRIMARY,
          hoverBg: "var(--question-error-bg)",
        }
      : status === "confirmed"
        ? {
            borderColor: "teal.500",
            bg: "rgba(49, 151, 149, 0.14)",
            color: APP_TEXT_PRIMARY,
            hoverBg: "rgba(49, 151, 149, 0.14)",
          }
        : { ...phaseStyle, color: "white" };
  return (
    <Button
      size="md"
      px={4}
      minH="44px"
      whiteSpace="normal"
      isDisabled={disabled}
      onClick={onClick}
      {...getQuestionChipProps()}
      borderColor={statusStyle.borderColor}
      bg={statusStyle.bg}
      color={statusStyle.color}
      _hover={{
        bg: statusStyle.hoverBg || phaseStyle.hoverBg,
        borderColor: statusStyle.borderColor,
      }}
      _disabled={{
        opacity: 1,
        cursor: "default",
        color: statusStyle.color,
      }}
    >
      {children}
    </Button>
  );
}

function textFromChunk(chunk) {
  try {
    if (!chunk) return "";
    if (typeof chunk.text === "function") return chunk.text() || "";
    if (typeof chunk.text === "string") return chunk.text;
    const cand = chunk.candidates?.[0];
    if (cand?.content?.parts?.length) {
      return cand.content.parts.map((p) => p.text || "").join("");
    }
  } catch {
    // Ignore malformed provider chunks until more text arrives.
  }
  return "";
}

function QuestionShell({
  meta,
  question,
  description,
  title,
  language,
  direction,
  showIcon = true,
  showDescription = true,
  headerAction = null,
  children,
}) {
  return (
    <VStack
      spacing={5}
      align="stretch"
      lang={language}
      dir={direction}
    >
      <Box>
        <HStack spacing={2} mb={showDescription ? 1 : 0} justify="space-between">
          <HStack spacing={2} minW={0}>
            {showIcon && (
              <Text fontSize="2xl" aria-hidden="true">
                {meta.icon}
              </Text>
            )}
            <Text fontSize="xl" fontWeight="800" color={APP_TEXT_PRIMARY}>
              {title || meta.label}
            </Text>
          </HStack>
          {headerAction}
        </HStack>
        {showDescription && (
          <Text fontSize="sm" color={APP_TEXT_SECONDARY}>
            {description || question.instruction || meta.description}
          </Text>
        )}
      </Box>
      {children}
    </VStack>
  );
}

function SentenceDetective({
  question,
  response,
  setResponse,
  locked,
  targetLang,
  supportLang,
  copy,
  onAskAssistant,
  isLoadingAssistantSupport = false,
  assistantSupportText = "",
  assistantLabel = "Assistant",
  isAssistantOpen = false,
  onSelectSound = () => {},
}) {
  const targetDirection = getLanguageDirection(targetLang, "ltr");
  const supportDirection = getLanguageDirection(supportLang, "ltr");
  const guidanceJoiner = ["ja", "zh"].includes(supportLang) ? "" : " ";
  const rejectedTokenIndices = response.rejectedTokenIndices || [];
  const foundBrokenWord = response.tokenIndex === question.incorrectIndex;
  const previewTokens = [...question.tokens];
  if (foundBrokenWord && response.replacement) {
    previewTokens[question.incorrectIndex] = response.replacement;
  }
  const repairedPreview = previewTokens.join(question.joiner);

  const handleTokenClick = (index) => {
    onSelectSound();
    if (index === question.incorrectIndex) {
      setResponse((current) => ({
        ...current,
        tokenIndex: index,
        replacement: "",
        rejectedTokenIndices: [],
      }));
      return;
    }
    setResponse((current) => ({
      ...current,
      tokenIndex: null,
      replacement: "",
      rejectedTokenIndices: Array.from(
        new Set([...(current.rejectedTokenIndices || []), index]),
      ),
    }));
  };

  return (
    <QuestionShell
      meta={DELIGHT_VARIANTS[0]}
      question={question}
      title={copy.title}
      language={supportLang}
      direction={supportDirection}
      showIcon={false}
      showDescription={false}
      headerAction={
        <QuestionAssistantButton
          label={copy.askForHelp}
          onAskAssistant={onAskAssistant}
          isLoading={isLoadingAssistantSupport}
          isOpen={isAssistantOpen}
        />
      }
    >
      {!foundBrokenWord && (
        <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal">
          {`${copy.findTitle}${guidanceJoiner}${copy.findHelp}`}
        </Text>
      )}

      <Wrap
        spacing={2}
        justify="center"
        py={3}
        dir={targetDirection}
        lang={targetLang}
      >
        {question.tokens.map((token, index) => (
          <WrapItem key={`${token}-${index}`}>
            <Chip
              selected={response.tokenIndex === index}
              status={
                response.tokenIndex === index
                  ? "confirmed"
                  : rejectedTokenIndices.includes(index)
                    ? "rejected"
                    : "default"
              }
              disabled={
                locked ||
                foundBrokenWord ||
                rejectedTokenIndices.includes(index)
              }
              onClick={() => handleTokenClick(index)}
            >
              <HStack as="span" spacing={2}>
                <Text as="span">{token}</Text>
                {response.tokenIndex === index && (
                  <FiCheck size="0.9em" />
                )}
              </HStack>
            </Chip>
          </WrapItem>
        ))}
      </Wrap>

      {foundBrokenWord && (
        <Box
          p={{ base: 4, md: 5 }}
          borderWidth="1px"
          borderColor="var(--question-choice-single-accent)"
          bg={APP_SURFACE_MUTED}
          borderRadius="xl"
          style={questionSquircleStyle}
        >
          <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal" mb={3}>
            {copy.chooseRepair}
          </Text>
          <Wrap spacing={2} dir={targetDirection} lang={targetLang}>
            {question.replacements.map((replacement) => (
              <WrapItem key={replacement}>
                <Chip
                  phase="repair"
                  selected={response.replacement === replacement}
                  disabled={locked}
                  onClick={() => {
                    onSelectSound();
                    setResponse((current) => ({
                      ...current,
                      replacement,
                    }));
                  }}
                >
                  {replacement}
                </Chip>
              </WrapItem>
            ))}
          </Wrap>
          {response.replacement && (
            <Box
              mt={4}
              p={3}
              bg={APP_SURFACE_ELEVATED}
              borderWidth="1px"
              borderColor={APP_BORDER}
              borderRadius="lg"
              style={questionSquircleStyle}
            >
              <Text
                fontSize="lg"
                fontWeight="750"
                color={APP_TEXT_PRIMARY}
                dir={targetDirection}
                lang={targetLang}
              >
                {repairedPreview}
              </Text>
            </Box>
          )}
        </Box>
      )}
    </QuestionShell>
  );
}

function SentenceDetectiveSkeleton({
  streamingQuestion = null,
  copy,
  targetLang = "es",
  supportLang = "en",
}) {
  const targetDirection = getLanguageDirection(targetLang, "ltr");
  const supportDirection = getLanguageDirection(supportLang, "ltr");
  const guidanceJoiner = ["ja", "zh"].includes(supportLang) ? "" : " ";
  const placeholderWidths = [85, 110, 65, 95, 75, 100];
  // `sentence` arrives before the fields that prove the draft reconstructs
  // correctly. Stream completed token chips instead, so prose that is later
  // rejected never presents itself as a finished question.
  const streamingTokens = streamingQuestion?.tokens || null;

  return (
    <VStack
      spacing={5}
      align="stretch"
      lang={supportLang}
      dir={supportDirection}
    >
      <Box>
        <HStack spacing={2} mb={1} justify="space-between">
          <Text fontSize="xl" fontWeight="800" color={APP_TEXT_PRIMARY}>
            {copy?.title || "Sentence Detective"}
          </Text>
          <IconButton
            aria-label={copy?.askForHelp || "Help"}
            icon={<MdOutlineSupportAgent />}
            size="sm"
            fontSize="lg"
            rounded="xl"
            isDisabled
            {...getQuestionToolButtonProps()}
          />
        </HStack>
        <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal">
          {`${copy?.findTitle || "Find the error"}${guidanceJoiner}${copy?.findHelp || "Tap the word that feels out of place."}`}
        </Text>
      </Box>

      <Wrap
        spacing={2}
        justify="center"
        py={3}
        dir={targetDirection}
        lang={targetLang}
      >
        {streamingTokens && streamingTokens.length > 0
          ? streamingTokens.map((token, i) => (
              <WrapItem key={`stream-tok-${i}`}>
                <Chip disabled status="default">
                  {token}
                </Chip>
              </WrapItem>
            ))
          : placeholderWidths.map((width, i) => (
              <WrapItem key={`skel-${i}`}>
                <Skeleton
                  height="44px"
                  width={`${width}px`}
                  borderRadius="xl"
                  startColor="rgba(128, 90, 213, 0.12)"
                  endColor="rgba(128, 90, 213, 0.28)"
                  style={questionSquircleStyle}
                />
              </WrapItem>
            ))}
      </Wrap>
    </VStack>
  );
}

function DialogueForkSkeleton({
  streamingQuestion = null,
  copy,
  targetLang = "es",
  supportLang = "en",
}) {
  const targetDirection = getLanguageDirection(targetLang, "ltr");
  const supportDirection = getLanguageDirection(supportLang, "ltr");

  return (
    <VStack
      spacing={5}
      align="stretch"
      lang={supportLang}
      dir={supportDirection}
    >
      <Box>
        <HStack spacing={2} mb={1} justify="space-between">
          <Text fontSize="xl" fontWeight="800" color={APP_TEXT_PRIMARY}>
            {copy?.title || "Dialogue Fork"}
          </Text>
          <IconButton
            aria-label={copy?.askForHelp || "Help"}
            icon={<MdOutlineSupportAgent />}
            size="sm"
            fontSize="lg"
            rounded="xl"
            isDisabled
            {...getQuestionToolButtonProps()}
          />
        </HStack>
        <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal">
          {copy?.instruction || "Choose the natural response to continue the conversation."}
        </Text>
      </Box>

      {/* Dialogue Line with TTS Button to the left */}
      <HStack
        spacing={3}
        align="center"
        dir={targetDirection}
        lang={targetLang}
        py={1}
      >
        <IconButton
          aria-label="Play dialogue audio"
          icon={<FiVolume2 />}
          size="sm"
          variant="ghost"
          rounded="full"
          color="var(--question-assistant-accent-strong)"
          isDisabled
          flexShrink={0}
        />
        {streamingQuestion?.line ? (
          <Text
            color={APP_TEXT_PRIMARY}
            fontSize="xl"
            fontWeight="semibold"
          >
            {streamingQuestion.line}
          </Text>
        ) : (
          <Skeleton
            height="24px"
            width="240px"
            borderRadius="md"
            startColor="rgba(128, 90, 213, 0.12)"
            endColor="rgba(128, 90, 213, 0.28)"
          />
        )}
      </HStack>

      {/* 4 Option Cards */}
      <VStack spacing={3} align="stretch" dir={targetDirection} lang={targetLang}>
        {[0, 1, 2, 3].map((i) => {
          const opt = streamingQuestion?.options?.[i];
          return opt ? (
            <ChoiceCard key={`dialogue-opt-${i}`} disabled selected={false}>
              {opt}
            </ChoiceCard>
          ) : (
            <Skeleton
              key={`dialogue-skel-opt-${i}`}
              height="52px"
              width="100%"
              borderRadius="xl"
              startColor="rgba(128, 90, 213, 0.12)"
              endColor="rgba(128, 90, 213, 0.28)"
              style={questionSquircleStyle}
            />
          );
        })}
      </VStack>
    </VStack>
  );
}

function SentenceShapeshifterSkeleton({
  streamingQuestion = null,
  copy,
  targetLang = "es",
  supportLang = "en",
}) {
  const targetDirection = getLanguageDirection(targetLang, "ltr");
  const supportDirection = getLanguageDirection(supportLang, "ltr");
  const sentenceText =
    streamingQuestion?.source || streamingQuestion?.sentence;

  return (
    <VStack
      spacing={5}
      align="stretch"
      lang={supportLang}
      dir={supportDirection}
    >
      <Box>
        <HStack spacing={2} mb={1} justify="space-between">
          <Text fontSize="xl" fontWeight="800" color={APP_TEXT_PRIMARY}>
            {copy?.title || "Sentence Shapeshifter"}
          </Text>
          <IconButton
            aria-label={copy?.askForHelp || "Help"}
            icon={<MdOutlineSupportAgent />}
            size="sm"
            fontSize="lg"
            rounded="xl"
            isDisabled
            {...getQuestionToolButtonProps()}
          />
        </HStack>
        <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal">
          {copy?.instruction || "Transform the sentence according to the rule."}
        </Text>
      </Box>

      {/* Source Sentence Card with left-aligned TTS */}
      <Box
        p={4}
        bg={APP_SURFACE_MUTED}
        borderWidth="1px"
        borderColor={APP_BORDER}
        borderRadius="xl"
        style={questionSquircleStyle}
      >
        <HStack
          spacing={3}
          align="center"
          dir={targetDirection}
          lang={targetLang}
        >
          <IconButton
            aria-label="Play source sentence audio"
            icon={<FiVolume2 />}
            size="sm"
            variant="ghost"
            rounded="full"
            color="var(--question-assistant-accent-strong)"
            isDisabled
            flexShrink={0}
          />
          {sentenceText ? (
            <Text
              color={APP_TEXT_PRIMARY}
              fontSize="lg"
              fontWeight="semibold"
            >
              {sentenceText}
            </Text>
          ) : (
            <Skeleton
              height="24px"
              width="220px"
              borderRadius="md"
              startColor="rgba(128, 90, 213, 0.12)"
              endColor="rgba(128, 90, 213, 0.28)"
            />
          )}
        </HStack>
      </Box>

      {/* Transformation Rule Text */}
      <HStack justify="center" align="center" spacing={2} maxW="100%" px={2}>
        <Text fontSize="md" color={APP_TEXT_SECONDARY} fontWeight="bold" flexShrink={0}>
          ↓
        </Text>
        {streamingQuestion?.constraint ? (
          <Text
            color={APP_TEXT_SECONDARY}
            fontSize="sm"
            fontWeight="medium"
            textAlign="center"
            noOfLines={2}
          >
            {streamingQuestion.constraint}
          </Text>
        ) : (
          <Skeleton
            height="18px"
            width="160px"
            borderRadius="md"
            startColor="rgba(128, 90, 213, 0.12)"
            endColor="rgba(128, 90, 213, 0.28)"
          />
        )}
      </HStack>

      {/* Input Box Skeleton */}
      <Skeleton
        height="50px"
        width="100%"
        borderRadius="xl"
        startColor="rgba(128, 90, 213, 0.12)"
        endColor="rgba(128, 90, 213, 0.28)"
        style={questionSquircleStyle}
      />
    </VStack>
  );
}

function WordNeighborhoodsSkeleton({
  streamingQuestion = null,
  copy,
  targetLang = "es",
  supportLang = "en",
}) {
  const targetDirection = getLanguageDirection(targetLang, "ltr");
  const supportDirection = getLanguageDirection(supportLang, "ltr");
  const groups = streamingQuestion?.groups || [];
  const streamingItems = stableShuffle(groups.flatMap((g) => g.items || []));
  const groupCount = Math.max(2, groups.length);

  return (
    <VStack
      spacing={5}
      align="stretch"
      lang={supportLang}
      dir={supportDirection}
    >
      <Box>
        <HStack spacing={2} mb={1} justify="space-between">
          <Text fontSize="xl" fontWeight="800" color={APP_TEXT_PRIMARY}>
            {copy?.title || "Word Neighborhoods"}
          </Text>
          <IconButton
            aria-label={copy?.askForHelp || "Help"}
            icon={<MdOutlineSupportAgent />}
            size="sm"
            fontSize="lg"
            rounded="xl"
            isDisabled
            {...getQuestionToolButtonProps()}
          />
        </HStack>
        <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal">
          {copy?.instruction || "Sort each word into its matching neighborhood."}
        </Text>
      </Box>

      {/* Word Bank */}
      <Box
        minH="86px"
        p={4}
        borderWidth="1.5px"
        borderStyle="dashed"
        borderColor={APP_BORDER_STRONG}
        bg={APP_SURFACE_MUTED}
        borderRadius="xl"
        style={questionSquircleStyle}
      >
        <Wrap spacing={2.5} justify="center" dir={targetDirection} lang={targetLang}>
          {streamingItems.length > 0
            ? streamingItems.map((item, i) => (
                <WrapItem key={`stream-wn-item-${i}`}>
                  <Box
                    style={questionSquircleStyle}
                    px={3.5}
                    py={2}
                    borderRadius="lg"
                    fontSize="md"
                    fontWeight="semibold"
                    borderWidth="1.5px"
                    borderColor={APP_BORDER}
                    bg={APP_SURFACE_ELEVATED}
                    color={APP_TEXT_PRIMARY}
                    boxShadow="sm"
                  >
                    {item}
                  </Box>
                </WrapItem>
              ))
            : [1, 2, 3, 4, 5, 6].map((i) => (
                <WrapItem key={`word-bank-skel-${i}`}>
                  <Skeleton
                    height="38px"
                    width="76px"
                    borderRadius="lg"
                    startColor="rgba(128, 90, 213, 0.12)"
                    endColor="rgba(128, 90, 213, 0.28)"
                    style={questionSquircleStyle}
                  />
                </WrapItem>
              ))}
        </Wrap>
      </Box>

      {/* Group cards stay empty while their labels stream in. */}
      <SimpleGrid columns={{ base: 1, sm: groupCount }} spacing={3.5}>
        {Array.from({ length: groupCount }, (_, i) => {
          const grp = groups[i];
          return (
            <Box
              key={`word-group-skel-${i}`}
              minH="150px"
              p={4}
              borderWidth="2px"
              borderColor={APP_BORDER}
              bg={APP_SURFACE_ELEVATED}
              borderRadius="xl"
              style={questionSquircleStyle}
              textAlign="left"
            >
              {grp?.label ? (
                <Text fontWeight="800" fontSize="md" color={APP_TEXT_PRIMARY} mb={3}>
                  {grp.label}
                </Text>
              ) : (
                <Box mb={3}>
                  <Skeleton height="20px" width="110px" borderRadius="md" />
                </Box>
              )}
              <Text
                fontSize="xs"
                color={APP_TEXT_SECONDARY}
                fontStyle="italic"
                py={2}
                dir={supportDirection}
              >
                {copy?.dropPlaceholder || "Drag a word here or tap to place"}
              </Text>
            </Box>
          );
        })}
      </SimpleGrid>
    </VStack>
  );
}

function MorphologyForgeSkeleton({
  streamingQuestion = null,
  copy,
  targetLang = "es",
  supportLang = "en",
}) {
  const targetDirection = getLanguageDirection(targetLang, "ltr");
  const supportDirection = getLanguageDirection(supportLang, "ltr");
  const pieces = streamingQuestion?.pieces || [];
  const sentence = streamingQuestion?.sentence || "";

  return (
    <VStack spacing={5} align="stretch" lang={supportLang} dir={supportDirection}>
      {/* Header */}
      <Box>
        <HStack spacing={2} mb={1} justify="space-between">
          <Text fontSize="xl" fontWeight="800" color={APP_TEXT_PRIMARY}>
            {copy?.title || "Morphology Forge"}
          </Text>
          <IconButton
            aria-label={copy?.askForHelp || "Help"}
            icon={<MdOutlineSupportAgent />}
            size="sm"
            fontSize="lg"
            rounded="xl"
            isDisabled
            {...getQuestionToolButtonProps()}
          />
        </HStack>
        <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal">
          {copy?.instruction || "Build the missing word from meaningful morphemes."}
        </Text>
      </Box>

      {/* Context Sentence Card */}
      <Box
        p={5}
        borderWidth="1.5px"
        borderColor={APP_BORDER}
        bg={APP_SURFACE_ELEVATED}
        borderRadius="xl"
        style={questionSquircleStyle}
        textAlign="center"
        dir={targetDirection}
        lang={targetLang}
      >
        {sentence ? (
          <Text
            fontSize={{ base: "lg", md: "xl" }}
            fontWeight="semibold"
            color={APP_TEXT_PRIMARY}
            lineHeight="tall"
          >
            {sentence}
          </Text>
        ) : (
          <Skeleton height="24px" width="85%" borderRadius="md" mx="auto" />
        )}
      </Box>

      {/* Forge Slot Box */}
      <Box
        minH="88px"
        p={4}
        borderWidth="2px"
        borderStyle="dashed"
        borderColor={APP_BORDER_STRONG}
        bg={APP_SURFACE_MUTED}
        borderRadius="xl"
        style={questionSquircleStyle}
        display="flex"
        alignItems="center"
        justifyContent="center"
      >
        <Text
          fontSize="xs"
          color={APP_TEXT_SECONDARY}
          fontStyle="italic"
          py={2}
        >
          {copy?.emptyForge || "Drag or tap pieces below to forge the missing word"}
        </Text>
      </Box>

      {/* Available Pieces Bank */}
      <Box
        p={4}
        borderWidth="1.5px"
        borderColor={APP_BORDER}
        bg={APP_SURFACE_ELEVATED}
        borderRadius="xl"
        style={questionSquircleStyle}
      >
        <Wrap spacing={2.5} justify="center" dir={targetDirection} lang={targetLang}>
          {pieces.length > 0
            ? pieces.map((piece, i) => (
                <WrapItem key={`stream-piece-${i}`}>
                  <Box
                    style={questionSquircleStyle}
                    px={3.5}
                    py={2}
                    borderRadius="lg"
                    fontSize="md"
                    fontWeight="semibold"
                    borderWidth="1.5px"
                    borderColor={APP_BORDER}
                    bg={APP_SURFACE_MUTED}
                    color={APP_TEXT_PRIMARY}
                    boxShadow="sm"
                  >
                    {piece}
                  </Box>
                </WrapItem>
              ))
            : [1, 2, 3, 4, 5].map((i) => (
                <WrapItem key={`forge-piece-skel-${i}`}>
                  <Skeleton
                    height="38px"
                    width="72px"
                    borderRadius="lg"
                    startColor="rgba(128, 90, 213, 0.12)"
                    endColor="rgba(128, 90, 213, 0.28)"
                    style={questionSquircleStyle}
                  />
                </WrapItem>
              ))}
        </Wrap>
      </Box>
    </VStack>
  );
}

function ThreeClueMysterySkeleton({
  streamingQuestion = null,
  copy,
  targetLang = "es",
  supportLang = "en",
}) {
  const supportDirection = getLanguageDirection(supportLang, "ltr");
  const targetDirection = getLanguageDirection(targetLang, "ltr");
  const clues = streamingQuestion?.clues || [];
  const firstClue = clues[0] || "";

  return (
    <VStack spacing={5} align="stretch" lang={supportLang} dir={supportDirection}>
      {/* Header */}
      <Box>
        <HStack spacing={2} mb={1} justify="space-between">
          <Text fontSize="xl" fontWeight="800" color={APP_TEXT_PRIMARY}>
            {copy?.title || "Three-Clue Mystery"}
          </Text>
          <IconButton
            aria-label={copy?.askForHelp || "Help"}
            icon={<MdOutlineSupportAgent />}
            size="sm"
            fontSize="lg"
            rounded="xl"
            isDisabled
            {...getQuestionToolButtonProps()}
          />
        </HStack>
        <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal">
          {copy?.instruction || "Deduce the mystery word using as few clues as possible."}
        </Text>
      </Box>

      {/* Clues Card Stack: Strictly show only Clue 1 during loading to prevent spoilers */}
      <VStack spacing={3} align="stretch">
        <Box
          p={4}
          borderWidth="1.5px"
          borderColor="purple.400"
          bg={APP_SURFACE_ELEVATED}
          borderRadius="xl"
          style={questionSquircleStyle}
          boxShadow="0 2px 10px rgba(128, 90, 213, 0.12)"
        >
          <HStack spacing={3} align="flex-start">
            <Badge
              colorScheme="purple"
              variant="solid"
              borderRadius="full"
              px={2.5}
              py={0.5}
              fontSize="xs"
              fontWeight="bold"
              textTransform="none"
              flexShrink={0}
            >
              {formatThreeClueMysteryCopy(copy?.clueBadge || "Clue {index}", {
                index: 1,
              })}
            </Badge>
            {firstClue ? (
              <Text
                fontSize={{ base: "sm", md: "md" }}
                color={APP_TEXT_PRIMARY}
                fontWeight="medium"
                lineHeight="tall"
              >
                {firstClue}
              </Text>
            ) : (
              <Skeleton height="20px" width="75%" borderRadius="md" />
            )}
          </HStack>
        </Box>
      </VStack>

      {/* Clue Control Row: Live XP Badge & Reveal Action */}
      <HStack justify="space-between" align="center" flexWrap="wrap" gap={2} px={1}>
        <Text
          fontSize="xs"
          fontWeight="semibold"
          color="purple.500"
          bg="rgba(128, 90, 213, 0.08)"
          px={3}
          py={1}
          borderRadius="full"
        >
          {formatThreeClueMysteryCopy(copy?.potentialXp || "+{xp} XP", {
            xp: 10,
          })}
        </Text>
        <Button
          size="sm"
          variant="ghost"
          colorScheme="purple"
          isDisabled
          style={questionSquircleStyle}
        >
          {copy?.revealNext || "Reveal next clue"}
        </Button>
      </HStack>

      {/* Target Word Input Field Skeleton */}
      <Box>
        <Input
          value=""
          isDisabled
          placeholder={copy?.inputPlaceholder || "Type your answer…"}
          size="lg"
          variant="filled"
          borderRadius="xl"
          bg={APP_SURFACE_MUTED}
          borderColor={APP_BORDER}
          dir={targetDirection}
          lang={targetLang}
          style={questionSquircleStyle}
        />
      </Box>
    </VStack>
  );
}

function ListenDifferenceSkeleton({
  streamingQuestion = null,
  copy,
  targetLang = "es",
  supportLang = "en",
}) {
  const targetDirection = getLanguageDirection(targetLang, "ltr");
  const supportDirection = getLanguageDirection(supportLang, "ltr");
  const options = streamingQuestion?.options || [];

  return (
    <VStack spacing={5} align="stretch" lang={supportLang} dir={supportDirection}>
      {/* Header */}
      <Box>
        <HStack spacing={2} mb={1} justify="space-between">
          <Text fontSize="xl" fontWeight="800" color={APP_TEXT_PRIMARY}>
            {copy?.title || "Listen for the Difference"}
          </Text>
          <IconButton
            aria-label={copy?.askForHelp || "Help"}
            icon={<MdOutlineSupportAgent />}
            size="sm"
            fontSize="lg"
            rounded="xl"
            isDisabled
            {...getQuestionToolButtonProps()}
          />
        </HStack>
        <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal">
          {copy?.instruction || "Listen carefully. Which sentence did you hear?"}
        </Text>
      </Box>

      {/* Prominent Play Audio Button */}
      <Button
        leftIcon={<FiVolume2 size={22} />}
        size="lg"
        py={7}
        isDisabled
        {...getQuestionToolButtonProps({ active: false })}
        style={questionSquircleStyle}
        fontSize="md"
        fontWeight="semibold"
        boxShadow="0 2px 12px rgba(128, 90, 213, 0.15)"
      >
        {copy?.playAudio || "Play audio"}
      </Button>

      {/* Options Cards */}
      <VStack spacing={3} align="stretch" dir={targetDirection} lang={targetLang}>
        {[0, 1].map((i) => {
          const opt = options[i];
          return opt ? (
            <ChoiceCard key={`stream-ld-opt-${i}`} disabled selected={false}>
              {opt}
            </ChoiceCard>
          ) : (
            <Skeleton
              key={`ld-skel-${i}`}
              height="54px"
              width="100%"
              borderRadius="xl"
              startColor="rgba(128, 90, 213, 0.12)"
              endColor="rgba(128, 90, 213, 0.28)"
              style={questionSquircleStyle}
            />
          );
        })}
      </VStack>
    </VStack>
  );
}

function ThreeWordChallengeSkeleton({
  streamingQuestion = null,
  copy,
  targetLang = "es",
  supportLang = "en",
}) {
  const targetDirection = getLanguageDirection(targetLang, "ltr");
  const supportDirection = getLanguageDirection(supportLang, "ltr");
  const cues = (streamingQuestion?.cues || [])
    .filter(isSingleDelightCueWord)
    .slice(0, 3);

  return (
    <VStack spacing={5} align="stretch" lang={supportLang} dir={supportDirection}>
      {/* Header */}
      <Box>
        <HStack spacing={2} mb={1} justify="space-between">
          <Text fontSize="xl" fontWeight="800" color={APP_TEXT_PRIMARY}>
            {copy?.title || "Three-Word Challenge"}
          </Text>
          <IconButton
            aria-label={copy?.askForHelp || "Help"}
            icon={<MdOutlineSupportAgent />}
            size="sm"
            fontSize="lg"
            rounded="xl"
            isDisabled
            {...getQuestionToolButtonProps()}
          />
        </HStack>
        <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal">
          {copy?.instruction || "Create an original sentence using all three words."}
        </Text>
      </Box>

      {/* 3 Cue Chips */}
      <HStack
        spacing={3}
        justify="center"
        flexWrap="wrap"
        py={2}
        dir={targetDirection}
        lang={targetLang}
      >
        {[0, 1, 2].map((index) =>
          cues[index] ? (
            <Box
              key={`stream-cue-${index}`}
              px={4}
              py={2.5}
              borderRadius="xl"
              borderWidth="1.5px"
              borderColor="purple.300"
              bg="rgba(128, 90, 213, 0.12)"
              color={APP_TEXT_PRIMARY}
              style={questionSquircleStyle}
              boxShadow="0 2px 8px rgba(128, 90, 213, 0.1)"
            >
              <Text
                as="span"
                fontWeight="800"
                fontSize={{ base: "md", md: "lg" }}
              >
                {cues[index]}
              </Text>
            </Box>
          ) : (
            <Skeleton
              key={`skel-cue-${index}`}
              height="46px"
              width="115px"
              borderRadius="xl"
              startColor="rgba(128, 90, 213, 0.12)"
              endColor="rgba(128, 90, 213, 0.28)"
              style={questionSquircleStyle}
            />
          ),
        )}
      </HStack>

      {/* Input Field Skeleton */}
      <Skeleton
        height="50px"
        width="100%"
        borderRadius="xl"
        startColor="rgba(128, 90, 213, 0.12)"
        endColor="rgba(128, 90, 213, 0.28)"
        style={questionSquircleStyle}
      />
    </VStack>
  );
}

function NaturalOrWeirdSkeleton({
  streamingQuestion = null,
  copy,
  targetLang = "es",
  supportLang = "en",
}) {
  const targetDirection = getLanguageDirection(targetLang, "ltr");
  const supportDirection = getLanguageDirection(supportLang, "ltr");

  return (
    <VStack spacing={5} align="stretch" lang={supportLang} dir={supportDirection}>
      {/* Header */}
      <Box>
        <HStack spacing={2} mb={1} justify="space-between">
          <Text fontSize="xl" fontWeight="800" color={APP_TEXT_PRIMARY}>
            {copy?.title || "Natural or Weird?"}
          </Text>
          <IconButton
            aria-label={copy?.askForHelp || "Help"}
            icon={<MdOutlineSupportAgent />}
            size="sm"
            fontSize="lg"
            rounded="xl"
            isDisabled
            {...getQuestionToolButtonProps()}
          />
        </HStack>
        <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal">
          {copy?.instruction || "Decide if this sentence sounds natural in everyday use."}
        </Text>
      </Box>

      {/* Sentence Presentation Card with Audio Button */}
      <Box
        p={{ base: 5, md: 6 }}
        bg={APP_SURFACE_MUTED}
        borderWidth="1px"
        borderColor={APP_BORDER}
        borderRadius="2xl"
        style={questionSquircleStyle}
      >
        <HStack justify="space-between" align="center" spacing={3}>
          <Text
            fontSize={{ base: "lg", md: "xl" }}
            fontWeight="bold"
            color={APP_TEXT_PRIMARY}
            textAlign="left"
            dir={targetDirection}
            lang={targetLang}
            flex="1"
          >
            {streamingQuestion?.sentence ? (
              `“${streamingQuestion.sentence}”`
            ) : (
              <Skeleton
                height="28px"
                width="75%"
                borderRadius="md"
                startColor="rgba(128, 90, 213, 0.12)"
                endColor="rgba(128, 90, 213, 0.28)"
              />
            )}
          </Text>
          <IconButton
            aria-label="Listen to sentence"
            icon={<FiVolume2 />}
            size="md"
            rounded="xl"
            variant="ghost"
            color={APP_TEXT_PRIMARY}
            isDisabled
            {...getQuestionToolButtonProps()}
          />
        </HStack>
      </Box>

      {/* Binary Choice Cards */}
      <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
        <ChoiceCard disabled selected={false}>
          {copy?.soundsWeird || "Sounds weird"}
        </ChoiceCard>
        <ChoiceCard disabled selected={false}>
          {copy?.soundsNatural || "Sounds natural"}
        </ChoiceCard>
      </SimpleGrid>
    </VStack>
  );
}

function DialogueFork({
  question,
  response,
  setResponse,
  locked,
  targetLang,
  supportLang,
  copy,
  onAskAssistant,
  isLoadingAssistantSupport = false,
  assistantSupportText = "",
  assistantLabel = "Assistant",
  isAssistantOpen = false,
  onPlayAudio,
  isLoadingAudio = false,
  isPlayingAudio = false,
  onSelectSound = () => {},
}) {
  const targetDirection = getLanguageDirection(targetLang, "ltr");
  const supportDirection = getLanguageDirection(supportLang, "ltr");

  return (
    <VStack
      spacing={5}
      align="stretch"
      lang={supportLang}
      dir={supportDirection}
    >
      <Box>
        <HStack spacing={2} mb={1} justify="space-between">
          <Text fontSize="xl" fontWeight="800" color={APP_TEXT_PRIMARY}>
            {copy?.title || "Dialogue Fork"}
          </Text>
          <QuestionAssistantButton
            label={copy?.askForHelp}
            onAskAssistant={onAskAssistant}
            isLoading={isLoadingAssistantSupport}
            isOpen={isAssistantOpen}
          />
        </HStack>
        <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal">
          {copy?.instruction || "Choose the natural response to continue the conversation."}
        </Text>
      </Box>

      {/* Dialogue Line with TTS Button to the left */}
      <HStack
        spacing={3}
        align="center"
        dir={targetDirection}
        lang={targetLang}
        py={1}
      >
        {onPlayAudio && (
          <IconButton
            aria-label={copy?.playAudio || "Play dialogue audio"}
            icon={
              isLoadingAudio ? (
                <Spinner size="xs" color="purple.500" />
              ) : (
                <FiVolume2 />
              )
            }
            size="sm"
            variant="ghost"
            rounded="full"
            color={
              isPlayingAudio
                ? "purple.400"
                : "var(--question-assistant-accent-strong)"
            }
            onClick={() => onPlayAudio(question.line)}
            isDisabled={locked || isLoadingAudio}
            flexShrink={0}
            {...getQuestionToolButtonProps({ active: isLoadingAudio || isPlayingAudio })}
          />
        )}
        <Text
          color={APP_TEXT_PRIMARY}
          fontSize="xl"
          fontWeight="semibold"
        >
          {question.line}
        </Text>
      </HStack>

      {/* Choice Cards */}
      <VStack spacing={3} align="stretch" dir={targetDirection} lang={targetLang}>
        {question.options.map((option, index) => (
          <ChoiceCard
            key={`${option}-${index}`}
            selected={response.selectedIndex === index}
            disabled={locked}
            onClick={() => {
              onSelectSound();
              setResponse({ selectedIndex: index });
            }}
          >
            {option}
          </ChoiceCard>
        ))}
      </VStack>

    </VStack>
  );
}

function SentenceShapeshifter({
  question,
  response,
  setResponse,
  locked,
  targetLang,
  supportLang,
  copy,
  onAskAssistant,
  isLoadingAssistantSupport = false,
  assistantSupportText = "",
  assistantLabel = "Assistant",
  isAssistantOpen = false,
  onPlayAudio,
  isLoadingAudio = false,
  isPlayingAudio = false,
  onToggleSpeech,
  isSpeechRecording = false,
  isSpeechConnecting = false,
  isSpeechEvaluating = false,
  speechStream = null,
  supportsSpeech = false,
  speechLabels,
  keyboardLabels,
  onSubmit,
  canSubmit = false,
  submitting = false,
}) {
  const targetDirection = getLanguageDirection(targetLang, "ltr");
  const supportDirection = getLanguageDirection(supportLang, "ltr");

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && canSubmit && !submitting && !locked) {
      e.preventDefault();
      onSubmit?.();
    }
  };

  return (
    <VStack
      spacing={5}
      align="stretch"
      lang={supportLang}
      dir={supportDirection}
    >
      <Box>
        <HStack spacing={2} mb={1} justify="space-between">
          <Text fontSize="xl" fontWeight="800" color={APP_TEXT_PRIMARY}>
            {copy?.title || "Sentence Shapeshifter"}
          </Text>
          <QuestionAssistantButton
            label={copy?.askForHelp}
            onAskAssistant={onAskAssistant}
            isLoading={isLoadingAssistantSupport}
            isOpen={isAssistantOpen}
          />
        </HStack>
        <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal">
          {copy?.instruction || "Transform the sentence according to the rule."}
        </Text>
      </Box>

      {/* Source Sentence Card with left-aligned TTS */}
      <Box
        p={4}
        bg={APP_SURFACE_MUTED}
        borderWidth="1px"
        borderColor={APP_BORDER}
        borderRadius="xl"
        style={questionSquircleStyle}
      >
        <HStack
          spacing={3}
          align="center"
          dir={targetDirection}
          lang={targetLang}
        >
          {onPlayAudio && (
            <IconButton
              aria-label={copy?.playAudio || "Play source sentence audio"}
              icon={
                isLoadingAudio ? (
                  <Spinner size="xs" color="purple.500" />
                ) : (
                  <FiVolume2 />
                )
              }
              size="sm"
              variant="ghost"
              rounded="full"
              color={
                isPlayingAudio
                  ? "purple.400"
                  : "var(--question-assistant-accent-strong)"
              }
              onClick={() => onPlayAudio(question.source)}
              isDisabled={
                isLoadingAudio || isSpeechRecording || isSpeechConnecting
              }
              flexShrink={0}
              {...getQuestionToolButtonProps({ active: isLoadingAudio || isPlayingAudio })}
            />
          )}
          <Text
            color={APP_TEXT_PRIMARY}
            fontSize="lg"
            fontWeight="semibold"
          >
            {question.source}
          </Text>
        </HStack>
      </Box>

      {/* Transformation Rule Text */}
      <HStack justify="center" align="center" spacing={2} maxW="100%" px={2}>
        <Text fontSize="md" color={APP_TEXT_SECONDARY} fontWeight="bold" flexShrink={0}>
          ↓
        </Text>
        <Text
          color={APP_TEXT_SECONDARY}
          fontSize="sm"
          fontWeight="medium"
          textAlign="center"
          wordBreak="break-word"
          lineHeight="normal"
        >
          {question.constraint}
        </Text>
      </HStack>

      {/* Text Input */}
      <Box lang={targetLang}>
        <HStack align="stretch" spacing={2} dir="ltr">
          <SpeechAnswerButton
            onClick={onToggleSpeech}
            isRecording={isSpeechRecording}
            isConnecting={isSpeechConnecting}
            isEvaluating={isSpeechEvaluating}
            stream={speechStream}
            isSupported={supportsSpeech}
            isDisabled={locked || submitting}
            labels={speechLabels}
          />
          <Input
            value={response.text || ""}
            onChange={(event) => setResponse({ text: event.target.value })}
            onKeyDown={handleKeyDown}
            isDisabled={locked || submitting || isSpeechConnecting || isSpeechRecording}
            placeholder={copy?.placeholder || "Type the transformed sentence…"}
            dir={targetDirection}
            lang={targetLang}
            size="lg"
            minH="54px"
            bg={APP_SURFACE_ELEVATED}
            borderColor={APP_BORDER_STRONG}
            _hover={{ borderColor: "purple.400" }}
            _focus={{ borderColor: "purple.400", boxShadow: "0 0 0 1px #9f7aea" }}
            style={questionSquircleStyle}
            autoFocus
          />
        </HStack>
        <BetaVirtualKeyboard
          targetLang={targetLang}
          supportLang={supportLang}
          value={response.text || ""}
          onChange={(text) => setResponse({ text })}
          isDisabled={locked || submitting}
          labels={keyboardLabels}
        />
      </Box>
    </VStack>
  );
}

function WordBank({
  unassigned,
  selectedWord,
  locked,
  onSelectSound,
  setSelectedWord,
  targetDirection,
  targetLang,
}) {
  const dndContext = useDndContext();
  const active = dndContext?.active;
  const over = dndContext?.over;
  const isDraggingPlacedWord = Boolean(
    active && !unassigned.includes(String(active.id))
  );
  const isDropTarget = Boolean(
    isDraggingPlacedWord &&
      over &&
      (over.id === "bank" || unassigned.includes(String(over.id)))
  );

  return (
    <Box
      minH="86px"
      p={4}
      borderWidth="2px"
      borderStyle={isDropTarget ? "solid" : "dashed"}
      borderColor={
        isDropTarget
          ? "purple.300"
          : selectedWord
            ? "purple.400"
            : APP_BORDER_STRONG
      }
      bg={isDropTarget ? "rgba(128, 90, 213, 0.08)" : APP_SURFACE_MUTED}
      borderRadius="xl"
      style={questionSquircleStyle}
      boxShadow={
        isDropTarget
          ? "0 0 0 2px rgba(168, 85, 247, 0.25), 0 4px 12px rgba(128, 90, 213, 0.12)"
          : selectedWord
            ? "0 0 12px rgba(128, 90, 213, 0.15)"
            : "none"
      }
      transform={isDropTarget ? "translateY(-1px)" : "none"}
      transition="border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease"
    >
      <SortableList
        id="bank"
        items={unassigned}
        flexWrap="wrap"
        gap={2.5}
        minH="42px"
        w="100%"
        dir={targetDirection}
        lang={targetLang}
      >
        {unassigned.map((word) => {
          const isSelected = selectedWord === word;
          return (
            <SortableItem key={word} id={word} disabled={locked}>
              {({ setNodeRef, attributes, listeners, style, isDragging }) => (
                <Box
                  ref={setNodeRef}
                  style={{
                    ...style,
                    ...questionSquircleStyle,
                    cursor: locked ? "default" : isDragging ? "grabbing" : "grab",
                    userSelect: "none",
                  }}
                  {...attributes}
                  {...listeners}
                  px={3.5}
                  py={2}
                  borderRadius="lg"
                  fontSize="md"
                  fontWeight="semibold"
                  borderWidth="1.5px"
                  borderColor={isSelected ? "purple.400" : APP_BORDER}
                  bg={isSelected ? "purple.500" : APP_SURFACE_ELEVATED}
                  color={isSelected ? "white" : APP_TEXT_PRIMARY}
                  boxShadow={
                    isDragging
                      ? "0 8px 20px rgba(128,90,213,0.35)"
                      : isSelected
                        ? "0 0 0 2px rgba(159, 122, 234, 0.4)"
                        : "sm"
                  }
                  transition="border-color 0.15s ease, background-color 0.15s ease, transform 0.15s ease"
                  _hover={
                    !locked && !isSelected
                      ? {
                          borderColor: "purple.300",
                          transform: "translateY(-1px)",
                        }
                      : {}
                  }
                  onClick={() => {
                    onSelectSound();
                    setSelectedWord(isSelected ? "" : word);
                  }}
                >
                  {word}
                </Box>
              )}
            </SortableItem>
          );
        })}
      </SortableList>
    </Box>
  );
}

function WordNeighborhoodBucket({
  group,
  groupIndex,
  members,
  selectedWord,
  locked,
  assign,
  returnToBank,
  targetDirection,
  targetLang,
  copy,
}) {
  const dndContext = useDndContext();
  const active = dndContext?.active;
  const over = dndContext?.over;
  const droppableId = `group-${groupIndex}`;
  const isTargetGroup = !!selectedWord;
  const isDraggingForeignWord = Boolean(
    active && !members.includes(String(active.id))
  );
  const isDropTarget = Boolean(
    isDraggingForeignWord &&
      over &&
      (over.id === droppableId || members.includes(String(over.id)))
  );

  return (
    <Box
      key={group.label}
      display="flex"
      flexDirection="column"
      textAlign="left"
      minH="150px"
      p={4}
      borderWidth="2px"
      borderColor={
        isDropTarget
          ? "purple.300"
          : isTargetGroup
            ? "purple.400"
            : APP_BORDER
      }
      bg={
        isDropTarget
          ? "rgba(128, 90, 213, 0.08)"
          : APP_SURFACE_ELEVATED
      }
      borderRadius="xl"
      style={questionSquircleStyle}
      boxShadow={
        isDropTarget
          ? "0 0 0 2px rgba(168, 85, 247, 0.25), 0 4px 12px rgba(128, 90, 213, 0.12)"
          : isTargetGroup
            ? "0 0 12px rgba(128, 90, 213, 0.15)"
            : "none"
      }
      transform={isDropTarget ? "translateY(-1px)" : "none"}
      transition="border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease"
      _hover={
        isTargetGroup && !locked && !isDropTarget
          ? {
              borderColor: "purple.300",
              transform: "translateY(-2px)",
              boxShadow: "0 0 16px rgba(128, 90, 213, 0.25)",
              cursor: "pointer",
            }
          : {}
      }
      onClick={() => {
        if (selectedWord && !locked) {
          assign(selectedWord, groupIndex);
        }
      }}
    >
      <HStack justify="space-between" align="center" mb={3}>
        <Text
          fontWeight="800"
          fontSize="md"
          color={isDropTarget ? "purple.400" : APP_TEXT_PRIMARY}
          transition="color 0.15s ease"
        >
          {group.label}
        </Text>
      </HStack>
      <SortableList
        id={droppableId}
        items={members}
        flexWrap="wrap"
        alignContent="flex-start"
        flex="1"
        w="100%"
        gap={2}
        minH="50px"
        dir={targetDirection}
        lang={targetLang}
      >
        {members.map((word) => (
          <SortableItem key={word} id={word} disabled={locked}>
            {({ setNodeRef, attributes, listeners, style, isDragging }) => (
              <Box
                ref={setNodeRef}
                style={{
                  ...style,
                  ...questionSquircleStyle,
                  cursor: locked ? "default" : isDragging ? "grabbing" : "grab",
                  userSelect: "none",
                }}
                {...attributes}
                {...listeners}
                px={3}
                py={1.5}
                borderRadius="lg"
                fontSize="sm"
                fontWeight="semibold"
                bg={APP_SURFACE_MUTED}
                borderWidth="1px"
                borderColor={APP_BORDER_STRONG}
                color={APP_TEXT_PRIMARY}
                title={copy?.tapToReturn}
                boxShadow={isDragging ? "0 6px 16px rgba(128,90,213,0.3)" : "none"}
                _hover={
                  !locked
                    ? {
                        borderColor: "purple.300",
                        color: APP_TEXT_PRIMARY,
                        bg: "var(--question-chip-bg-hover)",
                        transform: "translateY(-1px)",
                      }
                    : {}
                }
                onClick={(event) => {
                  event.stopPropagation();
                  returnToBank(word);
                }}
              >
                {word}
              </Box>
            )}
          </SortableItem>
        ))}
        {!members.length && (
          <Text
            fontSize="xs"
            color={isDropTarget ? "purple.400" : APP_TEXT_SECONDARY}
            fontWeight={isDropTarget ? "semibold" : "normal"}
            fontStyle="italic"
            py={2}
            pointerEvents="none"
            transition="color 0.15s ease"
          >
            {isDropTarget
              ? copy?.dropPlaceholder || "Drop here"
              : selectedWord
                ? formatWordNeighborhoodsCopy(copy?.tapToPlace, {
                    word: selectedWord,
                  }) || `Tap to place “${selectedWord}”`
                : copy?.dropPlaceholder ||
                  "Drag a word here or tap to place"}
          </Text>
        )}
      </SortableList>
    </Box>
  );
}

function WordNeighborhoods({
  question,
  response,
  setResponse,
  locked,
  wordOrder,
  targetLang,
  supportLang,
  copy,
  onAskAssistant,
  isLoadingAssistantSupport = false,
  assistantSupportText = "",
  assistantLabel = "Assistant",
  isAssistantOpen = false,
  onSelectSound = () => {},
}) {
  const [selectedWord, setSelectedWord] = useState("");
  const targetDirection = getLanguageDirection(targetLang, "ltr");
  const supportDirection = getLanguageDirection(supportLang, "ltr");

  const assignments = response.assignments || {};
  const unassigned = wordOrder.filter((word) => assignments[word] === undefined);

  const assign = useCallback(
    (word, groupIndex) => {
      if (!word || locked) return;
      onSelectSound();
      setResponse((current) => ({
        assignments: {
          ...(current.assignments || {}),
          [word]: groupIndex,
        },
      }));
      setSelectedWord((prev) => (prev === word ? "" : prev));
    },
    [locked, onSelectSound, setResponse],
  );

  const returnToBank = useCallback(
    (word) => {
      if (!word || locked) return;
      onSelectSound();
      setResponse((current) => {
        const assignmentsNext = { ...(current.assignments || {}) };
        delete assignmentsNext[word];
        return { assignments: assignmentsNext };
      });
      setSelectedWord((prev) => (prev === word ? "" : prev));
    },
    [locked, onSelectSound, setResponse],
  );

  const handleDragEnd = useCallback(
    (dragResult) => {
      if (locked || !dragResult) return;
      const draggableId = dragResult.draggableId || dragResult.active?.id;
      const destination =
        dragResult.destination ||
        (dragResult.over ? { droppableId: dragResult.over.id } : null);
      const source =
        dragResult.source ||
        (dragResult.active?.data?.current?.containerId
          ? { droppableId: dragResult.active.data.current.containerId }
          : null);

      if (!destination?.droppableId || !draggableId) return;
      if (source?.droppableId === destination.droppableId) return;

      if (destination.droppableId === "bank") {
        returnToBank(draggableId);
        return;
      }

      if (destination.droppableId.startsWith("group-")) {
        const targetGroupIndex = Number(
          destination.droppableId.replace("group-", ""),
        );
        if (!isNaN(targetGroupIndex)) {
          assign(draggableId, targetGroupIndex);
        }
      }
    },
    [assign, locked, returnToBank],
  );

  return (
    <SortableArea onDragEnd={handleDragEnd}>
      <VStack
        spacing={5}
        align="stretch"
        lang={supportLang}
        dir={supportDirection}
      >
        <Box>
          <HStack spacing={2} mb={1} justify="space-between">
            <Text fontSize="xl" fontWeight="800" color={APP_TEXT_PRIMARY}>
              {copy?.title || "Word Neighborhoods"}
            </Text>
            <QuestionAssistantButton
              label={copy?.askForHelp}
              onAskAssistant={onAskAssistant}
              isLoading={isLoadingAssistantSupport}
              isOpen={isAssistantOpen}
            />
          </HStack>
          <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal">
            {copy?.instruction || "Sort each word into its matching neighborhood."}
          </Text>
        </Box>

        {/* Word Bank */}
        <WordBank
          unassigned={unassigned}
          selectedWord={selectedWord}
          locked={locked}
          onSelectSound={onSelectSound}
          setSelectedWord={setSelectedWord}
          targetDirection={targetDirection}
          targetLang={targetLang}
        />

        {/* Group Buckets */}
        <SimpleGrid columns={{ base: 1, sm: question.groups?.length || 2 }} spacing={3.5}>
          {(question.groups || []).map((group, groupIndex) => {
            const members = wordOrder.filter(
              (word) => Number(assignments[word]) === groupIndex,
            );
            return (
              <WordNeighborhoodBucket
                key={group.label}
                group={group}
                groupIndex={groupIndex}
                members={members}
                selectedWord={selectedWord}
                locked={locked}
                assign={assign}
                returnToBank={returnToBank}
                targetDirection={targetDirection}
                targetLang={targetLang}
                copy={copy}
              />
            );
          })}
        </SimpleGrid>
      </VStack>
    </SortableArea>
  );
}

function MorphologyForge({
  question,
  response,
  setResponse,
  locked,
  targetLang,
  supportLang,
  copy,
  onAskAssistant,
  isLoadingAssistantSupport = false,
  assistantSupportText = "",
  assistantLabel = "Assistant",
  isAssistantOpen = false,
  onSelectSound = () => {},
}) {
  const targetDirection = getLanguageDirection(targetLang, "ltr");
  const supportDirection = getLanguageDirection(supportLang, "ltr");

  const chosenIndices = response.pieceIndices || [];
  const pieces = question.pieces || [];

  // Available pieces that haven't been chosen yet
  const available = pieces
    .map((piece, index) => ({ piece, index }))
    .filter(({ index }) => !chosenIndices.includes(index));

  // The live forged word assembled from chosen pieces in order
  const forgedWord = chosenIndices
    .map((idx) => pieces[idx])
    .filter(Boolean)
    .join("");

  const addPiece = useCallback(
    (index) => {
      if (locked || chosenIndices.includes(index)) return;
      onSelectSound();
      setResponse((current) => ({
        pieceIndices: [...(current.pieceIndices || []), index],
      }));
    },
    [chosenIndices, locked, onSelectSound, setResponse],
  );

  const removePiece = useCallback(
    (position) => {
      if (locked) return;
      onSelectSound();
      setResponse((current) => ({
        pieceIndices: (current.pieceIndices || []).filter(
          (_, idx) => idx !== position,
        ),
      }));
    },
    [locked, onSelectSound, setResponse],
  );

  const handleDragEnd = useCallback(
    (dragResult) => {
      if (locked || !dragResult?.destination) return;
      const { draggableId, source, destination } = dragResult;
      if (source.droppableId === destination.droppableId) return;

      const match = draggableId.match(/piece-(\d+)/);
      if (!match) return;
      const pieceIndex = Number(match[1]);

      if (destination.droppableId === "forge") {
        if (!chosenIndices.includes(pieceIndex)) {
          addPiece(pieceIndex);
        }
      } else if (destination.droppableId === "bank") {
        const removePos = chosenIndices.indexOf(pieceIndex);
        if (removePos !== -1) {
          removePiece(removePos);
        }
      }
    },
    [addPiece, chosenIndices, locked, removePiece],
  );

  // Split sentence at "___"
  const sentenceParts = (question.sentence || "").split("___");
  const beforeBlank = sentenceParts[0] || "";
  const afterBlank = sentenceParts.slice(1).join("___");

  return (
    <SortableArea onDragEnd={handleDragEnd}>
      <VStack
        spacing={5}
        align="stretch"
        lang={supportLang}
        dir={supportDirection}
      >
        {/* Header */}
        <Box>
          <HStack spacing={2} mb={1} justify="space-between">
            <Text fontSize="xl" fontWeight="800" color={APP_TEXT_PRIMARY}>
              {copy?.title || "Morphology Forge"}
            </Text>
            <QuestionAssistantButton
              label={copy?.askForHelp}
              onAskAssistant={onAskAssistant}
              isLoading={isLoadingAssistantSupport}
              isOpen={isAssistantOpen}
            />
          </HStack>
          <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal">
            {copy?.instruction || "Build the missing word piece by piece."}
          </Text>
        </Box>

        {/* Context Sentence Card */}
        <Box
          p={5}
          borderWidth="1.5px"
          borderColor={APP_BORDER}
          bg={APP_SURFACE_ELEVATED}
          borderRadius="xl"
          style={questionSquircleStyle}
          textAlign="center"
          dir={targetDirection}
          lang={targetLang}
        >
          <Text
            fontSize={{ base: "lg", md: "xl" }}
            fontWeight="semibold"
            color={APP_TEXT_PRIMARY}
            lineHeight="tall"
          >
            {beforeBlank}
            <Box
              as="span"
              display="inline-block"
              minW="70px"
              px={2.5}
              py={0.5}
              mx={1.5}
              borderBottomWidth="2.5px"
              borderBottomColor={forgedWord ? "purple.400" : "purple.300"}
              color={forgedWord ? "purple.600" : APP_TEXT_MUTED}
              fontWeight="bold"
              bg={forgedWord ? "rgba(128, 90, 213, 0.08)" : "transparent"}
              borderRadius="md"
              transition="all 0.2s ease"
            >
              {forgedWord || "___"}
            </Box>
            {afterBlank}
          </Text>
        </Box>

        {/* Forge Slot / Assembled Word Box */}
        <SortableList
          id="forge"
          items={chosenIndices.map((idx) => `piece-${idx}`)}
          minH="88px"
          p={4}
          borderWidth="2px"
          borderStyle="dashed"
          borderColor={chosenIndices.length ? "purple.400" : APP_BORDER_STRONG}
          bg={APP_SURFACE_MUTED}
          borderRadius="xl"
          style={questionSquircleStyle}
          flexWrap="wrap"
          justify="center"
          align="center"
          gap={2}
          dir={targetDirection}
          lang={targetLang}
          boxShadow={chosenIndices.length ? "0 0 12px rgba(128, 90, 213, 0.12)" : "none"}
          transition="border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease"
          activeStyles={questionDropTargetActiveStyles}
        >
          {chosenIndices.map((pieceIndex, position) => {
            const piece = pieces[pieceIndex];
            return (
              <SortableItem
                key={`chosen-${pieceIndex}-${position}`}
                id={`piece-${pieceIndex}`}
                disabled={locked}
              >
                {({ setNodeRef, attributes, listeners, style, isDragging }) => (
                  <Box
                    ref={setNodeRef}
                    style={{
                      ...style,
                      ...questionSquircleStyle,
                      cursor: locked ? "default" : isDragging ? "grabbing" : "grab",
                      userSelect: "none",
                    }}
                    {...attributes}
                    {...listeners}
                    px={3.5}
                    py={2}
                    borderRadius="lg"
                    fontSize="md"
                    fontWeight="bold"
                    bg="purple.500"
                    color="white"
                    borderWidth="1.5px"
                    borderColor="purple.400"
                    boxShadow={
                      isDragging
                        ? "0 8px 20px rgba(128,90,213,0.35)"
                        : "0 2px 8px rgba(128,90,213,0.2)"
                    }
                    title={copy?.tapToRemove}
                    _hover={
                      !locked
                        ? {
                            bg: "purple.600",
                            transform: "translateY(-1px)",
                          }
                        : {}
                    }
                    onClick={(event) => {
                      event.stopPropagation();
                      removePiece(position);
                    }}
                  >
                    {piece}
                  </Box>
                )}
              </SortableItem>
            );
          })}
          {!chosenIndices.length && (
            <Text
              fontSize="xs"
              color={APP_TEXT_SECONDARY}
              fontStyle="italic"
              py={2}
            >
              {copy?.emptyForge || "Drag or tap pieces below to forge the missing word"}
            </Text>
          )}
        </SortableList>

        {/* Available Pieces Bank */}
        <SortableList
          id="bank"
          items={available.map(({ index }) => `piece-${index}`)}
          p={4}
          borderWidth="1.5px"
          borderColor={APP_BORDER}
          bg={APP_SURFACE_ELEVATED}
          borderRadius="xl"
          style={questionSquircleStyle}
          flexWrap="wrap"
          justify="center"
          gap={2.5}
          minH="58px"
          dir={targetDirection}
          lang={targetLang}
          transition="border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease"
          activeStyles={questionDropTargetActiveStyles}
        >
            {available.map(({ piece, index }) => (
              <SortableItem
                key={`avail-${index}`}
                id={`piece-${index}`}
                disabled={locked}
              >
                {({ setNodeRef, attributes, listeners, style, isDragging }) => (
                  <Box
                    ref={setNodeRef}
                    style={{
                      ...style,
                      ...questionSquircleStyle,
                      cursor: locked ? "default" : isDragging ? "grabbing" : "grab",
                      userSelect: "none",
                    }}
                    {...attributes}
                    {...listeners}
                    px={3.5}
                    py={2}
                    borderRadius="lg"
                    fontSize="md"
                    fontWeight="semibold"
                    borderWidth="1.5px"
                    borderColor={APP_BORDER}
                    bg={APP_SURFACE_MUTED}
                    color={APP_TEXT_PRIMARY}
                    boxShadow={
                      isDragging
                        ? "0 8px 20px rgba(128,90,213,0.35)"
                        : "sm"
                    }
                    transition="border-color 0.15s ease, background-color 0.15s ease, transform 0.15s ease"
                    _hover={
                      !locked
                        ? {
                            borderColor: "purple.300",
                            transform: "translateY(-1px)",
                            bg: "rgba(128, 90, 213, 0.08)",
                          }
                        : {}
                    }
                    onClick={() => addPiece(index)}
                  >
                    {piece}
                  </Box>
                )}
              </SortableItem>
            ))}
            {!available.length && (
              <Text
                fontSize="xs"
                color={APP_TEXT_SECONDARY}
                fontStyle="italic"
                py={2}
              >
                {copy?.allPiecesUsed || "All pieces placed."}
              </Text>
            )}
          </SortableList>
      </VStack>
    </SortableArea>
  );
}

function ThreeClueMystery({
  question,
  response,
  setResponse,
  locked,
  revealedClues = 1,
  setRevealedClues,
  targetLang,
  supportLang,
  copy,
  onAskAssistant,
  isLoadingAssistantSupport = false,
  assistantSupportText = "",
  assistantLabel = "Assistant",
  isAssistantOpen = false,
  onToggleSpeech,
  isSpeechRecording = false,
  isSpeechConnecting = false,
  isSpeechEvaluating = false,
  speechStream = null,
  supportsSpeech = false,
  speechLabels,
  keyboardLabels,
  onSubmit,
  canSubmit = false,
  submitting = false,
  onSelectSound = () => {},
}) {
  const targetDirection = getLanguageDirection(targetLang, "ltr");
  const supportDirection = getLanguageDirection(supportLang, "ltr");

  const clues = question.clues || [];
  const activeClueCount = Math.min(Math.max(1, revealedClues), clues.length);
  const visibleClues = clues.slice(0, activeClueCount);
  const potentialXp = Math.max(4, 10 - (activeClueCount - 1) * 3);
  const hasMoreClues = activeClueCount < clues.length;

  const handleRevealNextClue = useCallback(() => {
    if (locked || !hasMoreClues || !setRevealedClues) return;
    onSelectSound();
    setRevealedClues((count) => Math.min(clues.length, count + 1));
  }, [clues.length, hasMoreClues, locked, onSelectSound, setRevealedClues]);

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === "Enter" && canSubmit && !submitting && !locked) {
        event.preventDefault();
        onSubmit?.();
      }
    },
    [canSubmit, locked, onSubmit, submitting],
  );

  return (
    <VStack
      spacing={5}
      align="stretch"
      lang={supportLang}
      dir={supportDirection}
    >
      {/* Header */}
      <Box>
        <HStack spacing={2} mb={1} justify="space-between">
          <Text fontSize="xl" fontWeight="800" color={APP_TEXT_PRIMARY}>
            {copy?.title || "Three-Clue Mystery"}
          </Text>
          <QuestionAssistantButton
            label={copy?.askForHelp}
            onAskAssistant={onAskAssistant}
            isLoading={isLoadingAssistantSupport}
            isOpen={isAssistantOpen}
          />
        </HStack>
        <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal">
          {copy?.instruction || "Deduce the mystery word using as few clues as possible."}
        </Text>
      </Box>

      {/* Progressive Clue Cards */}
      <VStack spacing={3} align="stretch">
        {visibleClues.map((clue, index) => {
          const isLatest = index === activeClueCount - 1;
          const badgeText = formatThreeClueMysteryCopy(copy?.clueBadge || "Clue {index}", {
            index: index + 1,
          });
          return (
            <Box
              key={`clue-${index}`}
              p={4}
              borderWidth="1.5px"
              borderColor={isLatest ? "purple.400" : APP_BORDER}
              bg={isLatest ? APP_SURFACE_ELEVATED : APP_SURFACE_MUTED}
              borderRadius="xl"
              style={questionSquircleStyle}
              boxShadow={isLatest ? "0 2px 10px rgba(128, 90, 213, 0.12)" : "none"}
              transition="all 0.2s ease"
            >
              <HStack spacing={3} align="flex-start">
                <Badge
                  colorScheme={isLatest ? "purple" : "gray"}
                  variant={isLatest ? "solid" : "subtle"}
                  borderRadius="full"
                  px={2.5}
                  py={0.5}
                  fontSize="xs"
                  fontWeight="bold"
                  textTransform="none"
                  flexShrink={0}
                >
                  {badgeText}
                </Badge>
                <Text
                  fontSize={{ base: "sm", md: "md" }}
                  color={APP_TEXT_PRIMARY}
                  fontWeight={isLatest ? "medium" : "normal"}
                  lineHeight="tall"
                >
                  {clue}
                </Text>
              </HStack>
            </Box>
          );
        })}
      </VStack>

      {/* Clue Control Row: Live XP Badge & Reveal Action */}
      <HStack justify="space-between" align="center" flexWrap="wrap" gap={2} px={1}>
        <Text
          fontSize="xs"
          fontWeight="semibold"
          color="purple.500"
          bg="rgba(128, 90, 213, 0.08)"
          px={3}
          py={1}
          borderRadius="full"
        >
          {formatThreeClueMysteryCopy(copy?.potentialXp || "+{xp} XP", {
            xp: potentialXp,
          })}
        </Text>
        {hasMoreClues && !locked && (
          <Button
            size="sm"
            variant="ghost"
            colorScheme="purple"
            onClick={handleRevealNextClue}
            style={questionSquircleStyle}
          >
            {copy?.revealNext || "Reveal next clue"}
          </Button>
        )}
      </HStack>

      {/* Target Word Input Field */}
      <Box>
        <HStack align="stretch" spacing={2} dir="ltr" lang={targetLang}>
          <SpeechAnswerButton
            onClick={onToggleSpeech}
            isRecording={isSpeechRecording}
            isConnecting={isSpeechConnecting}
            isEvaluating={isSpeechEvaluating}
            stream={speechStream}
            isSupported={supportsSpeech}
            isDisabled={locked || submitting}
            labels={speechLabels}
          />
          <Input
            value={response?.text || ""}
            onChange={(event) =>
              setResponse((current) => ({
                ...current,
                text: event.target.value,
              }))
            }
            onKeyDown={handleKeyDown}
            isDisabled={locked || submitting || isSpeechConnecting || isSpeechRecording}
            placeholder={copy?.inputPlaceholder || "Type your answer…"}
            dir={targetDirection}
            lang={targetLang}
            size="lg"
            minH="54px"
            fontSize={{ base: "md", md: "lg" }}
            fontWeight="semibold"
            bg={APP_SURFACE_ELEVATED}
            borderColor={APP_BORDER_STRONG}
            focusBorderColor="purple.400"
            style={questionSquircleStyle}
            autoComplete="off"
            autoCorrect="off"
            spellCheck="false"
          />
        </HStack>
        <BetaVirtualKeyboard
          targetLang={targetLang}
          supportLang={supportLang}
          value={response?.text || ""}
          onChange={(text) =>
            setResponse((current) => ({ ...current, text }))
          }
          isDisabled={locked || submitting}
          labels={keyboardLabels}
        />
      </Box>
    </VStack>
  );
}

function ListenDifference({
  question,
  response,
  setResponse,
  locked,
  targetLang,
  supportLang,
  copy,
  onAskAssistant,
  isLoadingAssistantSupport = false,
  assistantSupportText = "",
  assistantLabel = "Assistant",
  isAssistantOpen = false,
  onPlayAudio,
  isLoadingAudio = false,
  isPlayingAudio = false,
  onSubmit,
  canSubmit = false,
  submitting = false,
  onSelectSound = () => {},
}) {
  const targetDirection = getLanguageDirection(targetLang, "ltr");
  const supportDirection = getLanguageDirection(supportLang, "ltr");

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === "Enter" && !locked && canSubmit && !submitting && onSubmit) {
        event.preventDefault();
        onSubmit();
      }
    },
    [canSubmit, locked, onSubmit, submitting],
  );

  return (
    <VStack
      spacing={5}
      align="stretch"
      lang={supportLang}
      dir={supportDirection}
      onKeyDown={handleKeyDown}
    >
      {/* Minimalist Question Header */}
      <Box>
        <HStack spacing={2} mb={1} justify="space-between">
          <Text fontSize="xl" fontWeight="800" color={APP_TEXT_PRIMARY}>
            {copy?.title || "Listen for the Difference"}
          </Text>
          <QuestionAssistantButton
            label={copy?.askForHelp}
            onAskAssistant={onAskAssistant}
            isLoading={isLoadingAssistantSupport}
            isOpen={isAssistantOpen}
          />
        </HStack>
        <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal">
          {copy?.instruction || "Listen carefully. Which sentence did you hear?"}
        </Text>
      </Box>

      {/* Prominent Play Audio Button */}
      <Button
        leftIcon={
          isLoadingAudio ? (
            <Spinner size="sm" color="purple.500" />
          ) : (
            <FiVolume2 size={22} />
          )
        }
        size="lg"
        py={7}
        onClick={() => onPlayAudio?.(question.audioText)}
        isDisabled={isLoadingAudio}
        {...getQuestionToolButtonProps({ active: isLoadingAudio || isPlayingAudio })}
        style={questionSquircleStyle}
        fontSize="md"
        fontWeight="semibold"
        boxShadow="0 2px 12px rgba(128, 90, 213, 0.15)"
      >
        {isLoadingAudio
          ? (copy?.playingAudio || "Playing…")
          : isPlayingAudio
            ? (copy?.playingAudio || "Playing…")
            : (copy?.playAudio || "Play audio")}
      </Button>

      {/* Options List */}
      <VStack spacing={3} align="stretch" dir={targetDirection} lang={targetLang}>
        {(question.options || []).map((option, index) => (
          <ChoiceCard
            key={`${option}-${index}`}
            selected={response?.selectedIndex === index}
            disabled={locked}
            onClick={() => {
              onSelectSound();
              setResponse({ selectedIndex: index });
            }}
          >
            {option}
          </ChoiceCard>
        ))}
      </VStack>
    </VStack>
  );
}

function ThreeWordChallenge({
  question,
  response,
  setResponse,
  locked,
  targetLang,
  supportLang,
  copy,
  onAskAssistant,
  isLoadingAssistantSupport = false,
  assistantSupportText = "",
  assistantLabel = "Assistant",
  isAssistantOpen = false,
  onToggleSpeech,
  isSpeechRecording = false,
  isSpeechConnecting = false,
  isSpeechEvaluating = false,
  speechStream = null,
  supportsSpeech = false,
  speechLabels,
  keyboardLabels,
  onSubmit,
  canSubmit = false,
  submitting = false,
}) {
  const targetDirection = getLanguageDirection(targetLang, "ltr");
  const supportDirection = getLanguageDirection(supportLang, "ltr");

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === "Enter" && !locked && canSubmit && !submitting && onSubmit) {
        event.preventDefault();
        onSubmit();
      }
    },
    [canSubmit, locked, onSubmit, submitting],
  );

  return (
    <VStack
      spacing={5}
      align="stretch"
      lang={supportLang}
      dir={supportDirection}
      onKeyDown={handleKeyDown}
    >
      {/* Minimalist Question Header */}
      <Box>
        <HStack spacing={2} mb={1} justify="space-between">
          <Text fontSize="xl" fontWeight="800" color={APP_TEXT_PRIMARY}>
            {copy?.title || "Three-Word Challenge"}
          </Text>
          <QuestionAssistantButton
            label={copy?.askForHelp}
            onAskAssistant={onAskAssistant}
            isLoading={isLoadingAssistantSupport}
            isOpen={isAssistantOpen}
          />
        </HStack>
        <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal">
          {copy?.instruction || "Create an original sentence using all three words."}
        </Text>
      </Box>

      {/* 3 Cue Chips */}
      <HStack
        spacing={3}
        justify="center"
        flexWrap="wrap"
        py={2}
        dir={targetDirection}
        lang={targetLang}
      >
        {(question.cues || []).map((cue, index) => (
          <Box
            key={`${cue}-${index}`}
            px={4}
            py={2.5}
            borderRadius="xl"
            borderWidth="1.5px"
            borderColor="purple.300"
            bg="rgba(128, 90, 213, 0.12)"
            color={APP_TEXT_PRIMARY}
            style={questionSquircleStyle}
            boxShadow="0 2px 8px rgba(128, 90, 213, 0.1)"
          >
            <Text
              as="span"
              fontWeight="800"
              fontSize={{ base: "md", md: "lg" }}
            >
              {cue}
            </Text>
          </Box>
        ))}
      </HStack>

      {/* Target Language Input Field */}
      <Box>
        <HStack align="stretch" spacing={2} dir="ltr" lang={targetLang}>
          <SpeechAnswerButton
            onClick={onToggleSpeech}
            isRecording={isSpeechRecording}
            isConnecting={isSpeechConnecting}
            isEvaluating={isSpeechEvaluating}
            stream={speechStream}
            isSupported={supportsSpeech}
            isDisabled={locked || submitting}
            labels={speechLabels}
          />
          <Input
            value={response?.text || ""}
            onChange={(event) =>
              setResponse((current) => ({
                ...current,
                text: event.target.value,
              }))
            }
            isDisabled={locked || submitting || isSpeechConnecting || isSpeechRecording}
            placeholder={copy?.inputPlaceholder || "Write your sentence here…"}
            dir={targetDirection}
            lang={targetLang}
            size="lg"
            minH="54px"
            fontSize={{ base: "md", md: "lg" }}
            fontWeight="semibold"
            bg={APP_SURFACE_ELEVATED}
            borderColor={APP_BORDER_STRONG}
            focusBorderColor="purple.400"
            style={questionSquircleStyle}
            autoComplete="off"
            autoCorrect="off"
            spellCheck="false"
          />
        </HStack>
        <BetaVirtualKeyboard
          targetLang={targetLang}
          supportLang={supportLang}
          value={response?.text || ""}
          onChange={(text) =>
            setResponse((current) => ({ ...current, text }))
          }
          isDisabled={locked || submitting}
          labels={keyboardLabels}
        />
      </Box>
    </VStack>
  );
}

function NaturalOrWeird({
  question,
  response,
  setResponse,
  locked,
  targetLang,
  supportLang,
  copy,
  onAskAssistant,
  isLoadingAssistantSupport = false,
  assistantSupportText = "",
  assistantLabel = "Assistant",
  isAssistantOpen = false,
  onPlayAudio,
  isLoadingAudio = false,
  isPlayingAudio = false,
  onSubmit,
  canSubmit = false,
  submitting = false,
  onSelectSound = () => {},
}) {
  const targetDirection = getLanguageDirection(targetLang, "ltr");
  const supportDirection = getLanguageDirection(supportLang, "ltr");

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === "Enter" && !locked && canSubmit && !submitting && onSubmit) {
        event.preventDefault();
        onSubmit();
      }
    },
    [canSubmit, locked, onSubmit, submitting],
  );

  return (
    <VStack
      spacing={5}
      align="stretch"
      lang={supportLang}
      dir={supportDirection}
      onKeyDown={handleKeyDown}
    >
      {/* Minimalist Question Header */}
      <Box>
        <HStack spacing={2} mb={1} justify="space-between">
          <Text fontSize="xl" fontWeight="800" color={APP_TEXT_PRIMARY}>
            {copy?.title || "Natural or Weird?"}
          </Text>
          <QuestionAssistantButton
            label={copy?.askForHelp}
            onAskAssistant={onAskAssistant}
            isLoading={isLoadingAssistantSupport}
            isOpen={isAssistantOpen}
          />
        </HStack>
        <Text fontSize="sm" color={APP_TEXT_SECONDARY} fontWeight="normal">
          {copy?.instruction || "Decide if this sentence sounds natural in everyday use."}
        </Text>
      </Box>

      {/* Sentence Presentation Card with Audio Button */}
      <Box
        p={{ base: 5, md: 6 }}
        bg={APP_SURFACE_MUTED}
        borderWidth="1px"
        borderColor={APP_BORDER}
        borderRadius="2xl"
        style={questionSquircleStyle}
      >
        <HStack justify="space-between" align="center" spacing={3}>
          <Text
            fontSize={{ base: "lg", md: "xl" }}
            fontWeight="bold"
            color={APP_TEXT_PRIMARY}
            textAlign="left"
            dir={targetDirection}
            lang={targetLang}
            flex="1"
          >
            “{question.sentence}”
          </Text>
          {onPlayAudio && (
            <IconButton
              aria-label={copy?.playAudio || "Listen to sentence"}
              icon={
                isLoadingAudio ? (
                  <Spinner size="xs" color="purple.500" />
                ) : (
                  <FiVolume2 />
                )
              }
              size="md"
              rounded="xl"
              variant="ghost"
              color={isPlayingAudio ? "purple.400" : APP_TEXT_PRIMARY}
              onClick={() => onPlayAudio(question.sentence)}
              isDisabled={locked || isLoadingAudio}
              {...getQuestionToolButtonProps({ active: isLoadingAudio || isPlayingAudio })}
            />
          )}
        </HStack>
      </Box>

      {/* Binary Choice Cards (Weird vs. Natural) */}
      <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
        <ChoiceCard
          selected={response?.choice === false}
          disabled={locked}
          onClick={() => {
            onSelectSound();
            setResponse({ choice: false });
          }}
        >
          {copy?.soundsWeird || "Sounds weird"}
        </ChoiceCard>
        <ChoiceCard
          selected={response?.choice === true}
          disabled={locked}
          onClick={() => {
            onSelectSound();
            setResponse({ choice: true });
          }}
        >
          {copy?.soundsNatural || "Sounds natural"}
        </ChoiceCard>
      </SimpleGrid>
    </VStack>
  );
}



function extractDelightMemoryItem(question, response) {
  if (!question) return { concept: "", userAnswer: "", expectedAnswer: "" };
  switch (question.variant) {
    case "sentence_detective": {
      const selectedWord =
        response?.tokenIndex != null
          ? question.tokens?.[response.tokenIndex] || ""
          : "";
      return {
        concept: question.sentence || question.wrongToken || question.answer || "",
        userAnswer: selectedWord
          ? `${selectedWord} → ${response?.replacement || ""}`
          : response?.replacement || "",
        expectedAnswer: `${question.wrongToken || question.tokens?.[question.incorrectIndex] || ""} → ${question.answer || ""}`,
      };
    }
    case "dialogue_fork": {
      const selected =
        response?.selectedIndex != null
          ? question.options?.[response.selectedIndex] || ""
          : "";
      return {
        concept: question.line || "",
        userAnswer: selected,
        expectedAnswer: question.options?.[question.answerIndex] || "",
      };
    }
    case "sentence_shapeshifter": {
      return {
        concept: `${question.source || ""} (${question.constraint || ""})`.trim(),
        userAnswer: response?.text || "",
        expectedAnswer: question.answer || "",
      };
    }
    case "word_neighborhoods": {
      const summary = (question.groups || [])
        .map((g) => `${g.label}: ${(g.items || []).join(", ")}`)
        .join(" | ");
      return {
        concept: summary,
        userAnswer: JSON.stringify(response?.assignments || {}),
        expectedAnswer: summary,
      };
    }
    case "morphology_forge": {
      return {
        concept: question.sentence || "",
        userAnswer: (response?.pieceIndices || [])
          .map((index) => question.pieces?.[index] || "")
          .join(""),
        expectedAnswer: question.answerWord || "",
      };
    }
    case "three_clue_mystery": {
      return {
        concept: (question.clues || []).join(" • "),
        userAnswer: response?.text || "",
        expectedAnswer: question.answer || "",
      };
    }
    case "listen_difference": {
      return {
        concept: question.contrast || (question.options || []).join(" / "),
        userAnswer: question.options?.[response?.selectedIndex] || "",
        expectedAnswer:
          question.options?.[question.answerIndex] || question.audioText || "",
      };
    }
    case "three_word_challenge": {
      return {
        concept: (question.cues || []).join(", "),
        userAnswer: response?.text || "",
        expectedAnswer: (question.cues || []).join(", "),
      };
    }
    case "natural_or_weird": {
      return {
        concept: question.sentence || "",
        userAnswer: response?.choice ? "Sounds natural" : "Sounds weird",
        expectedAnswer: question.isNatural ? "Sounds natural" : "Sounds weird",
      };
    }
    default: {
      return {
        concept: question.sentence || question.prompt || question.instruction || "",
        userAnswer: String(response?.text || response?.replacement || ""),
        expectedAnswer: String(question.answer || ""),
      };
    }
  }
}

function getDelightQuestionVarietySummary(question) {
  if (!question) return "";
  const content =
    question.correctedSentence ||
    question.sentence ||
    question.line ||
    question.source ||
    question.audioText ||
    question.example ||
    question.answerWord ||
    question.answer ||
    (question.cues || []).join(" / ") ||
    (question.groups || [])
      .map((group) => `${group.label}: ${(group.items || []).join(", ")}`)
      .join(" / ");

  return `${question.variant || "question"}: ${String(content || "")}`.slice(
    0,
    280,
  );
}

export default function DelightQuestionLab({
  moduleType = "grammar",
  userLanguage = "en",
  targetLang: propTargetLang,
  supportLang: propSupportLang,
  lesson = null,
  lessonContent = null,
  isFinalQuiz = false,
  quizConfig = { questionsRequired: 10, passingScore: 8 },
  onSkip = null,
  onExitQuiz = null,
  lessonEarnedXp = 0,
  embedded = false,
  variantId = null,
  onNextQuestion = null,
  onQuizAnswer = null,
}) {
  const user = useUserStore((state) => state.user);
  const preparedQuestion = usePreparedLessonQuestion(moduleType, lesson);
  const playSound = useSoundSettings((state) => state.playSound);
  const playSelectSound = useCallback(() => {
    void playSound(selectSound);
  }, [playSound]);
  const progress = user?.progress || {};
  const targetLang = normalizePracticeLanguage(
    propTargetLang ||
      lesson?.targetLang ||
      lessonContent?.targetLang ||
      progress.targetLang,
    DEFAULT_TARGET_LANGUAGE,
  );
  const supportLang = normalizeSupportLanguage(
    propSupportLang ||
      (progress.supportLang === "bilingual"
        ? userLanguage
        : progress.supportLang || userLanguage),
    DEFAULT_SUPPORT_LANGUAGE,
  );
  const t = useT(supportLang);
  const detectiveCopy = getSentenceDetectiveCopy(supportLang);
  const dialogueForkCopy = getDialogueForkCopy(supportLang);
  const sentenceShapeshifterCopy = getSentenceShapeshifterCopy(supportLang);
  const wordNeighborhoodsCopy = getWordNeighborhoodsCopy(supportLang);
  const morphologyForgeCopy = getMorphologyForgeCopy(supportLang);
  const threeClueMysteryCopy = getThreeClueMysteryCopy(supportLang);
  const listenDifferenceCopy = getListenDifferenceCopy(supportLang);
  const threeWordChallengeCopy = getThreeWordChallengeCopy(supportLang);
  const naturalOrWeirdCopy = getNaturalOrWeirdCopy(supportLang);
  const supportDirection = getLanguageDirection(supportLang, "ltr");
  const curriculumCefrLevel =
    lesson?.cefrLevel ||
    lessonContent?.cefrLevel ||
    (lesson?.id ? extractCEFRLevel(lesson.id) : "A1");
  const cefrLevel = preparedQuestion.ticket?.options.cefrLevel || (isFinalQuiz || lessonContent?.topic === "tutorial" || lessonContent?.tutorialPracticeLevel || lessonContent?.isGoal || lessonContent?.isRepair
    ? curriculumCefrLevel
    : practiceLevelForElo(eloForUser(user, targetLang)));
  const npub = strongNpub(user);

  const [variantIndex, setVariantIndex] = useState(0);
  const [question, setQuestion] = useState(null);
  const [response, setResponseState] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const [generationNonce, setGenerationNonce] = useState(0);
  const [result, setResult] = useState(null);
  const answerLocked = result === true || (isFinalQuiz && result === false);
  // All input methods share one grading gate for the lifetime of the question.
  const submissionGateRef = useRef(null);
  if (!submissionGateRef.current) {
    submissionGateRef.current = createLessonSubmission({ lockOnIncorrect: isFinalQuiz });
  }
  // A miss brings this question's objective back later in the lesson.
  useEffect(() => {
    if (result === null) return;
    preparedQuestion.answered(result, getDelightQuestionVarietySummary(question));
  }, [preparedQuestion, question, result]);
  const [recentXp, setRecentXp] = useState(0);
  const [revealedClues, setRevealedClues] = useState(1);
  const [wordOrder, setWordOrder] = useState([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSynthesizingAudio, setIsSynthesizingAudio] = useState(false);
  const [quizHistory, setQuizHistory] = useState([]);
  const [quizFinished, setQuizFinished] = useState(false);
  const [assistantSupportText, setAssistantSupportText] = useState("");
  const [isLoadingAssistantSupport, setIsLoadingAssistantSupport] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const helpRequestRef = useRef(0);

  useEffect(() => {
    if (isFinalQuiz) {
      setIsAssistantOpen(false);
      setAssistantSupportText("");
    }
  }, [isFinalQuiz]);
  const [explanationText, setExplanationText] = useState("");
  const [isLoadingExplanation, setIsLoadingExplanation] = useState(false);
  const [isCreatingNote, setIsCreatingNote] = useState(false);
  const [noteCreated, setNoteCreated] = useState(false);
  const [streamingQuestion, setStreamingQuestion] = useState(null);

  const addNote = useNotesStore((s) => s.addNote);
  const setNotesLoading = useNotesStore((s) => s.setLoading);
  const triggerDoneAnimation = useNotesStore((s) => s.triggerDoneAnimation);
  const toast = useToast();

  const lessonXpGoal = lesson?.xpReward || 0;
  const normalizedLessonEarnedXp = Math.max(0, Number(lessonEarnedXp) || 0);
  const currentEarnedXp = normalizedLessonEarnedXp;
  const lessonProgressPct =
    lessonXpGoal > 0
      ? Math.min(100, (currentEarnedXp / lessonXpGoal) * 100)
      : 0;
  const lessonProgress =
    lesson &&
    !lesson.isTutorial &&
    !isFinalQuiz &&
    lessonXpGoal > 0
      ? {
          pct: lessonProgressPct,
          earned: Math.min(currentEarnedXp, lessonXpGoal),
          total: lessonXpGoal,
          label:
            t("vocab_lesson_progress") === "vocab_lesson_progress"
              ? "Lesson progress"
              : t("vocab_lesson_progress"),
        }
      : null;

  const cacheRef = useRef(new Map());
  const requestRef = useRef(0);
  const audioRequestRef = useRef(0);
  const audioPlayerRef = useRef(null);
  const companionCapturedRef = useRef(null);
  const pendingSpeechSubmissionRef = useRef(null);
  const recentQuestionSummariesRef = useRef([]);

  const usesExternalQuiz =
    isFinalQuiz && typeof onQuizAnswer === "function";
  const quizStorageKey = lesson?.id ? `quiz-progress:${lesson.id}` : null;
  const quizOutcome = getDelightQuizOutcome(quizHistory, quizConfig);

  useEffect(() => {
    if (!isFinalQuiz || usesExternalQuiz || !quizStorageKey) return;
    try {
      const stored = localStorage.getItem(quizStorageKey);
      if (!stored) return;
      const restored = normalizeDelightQuizProgress(
        JSON.parse(stored),
        quizConfig,
      );
      setQuizHistory(restored.history);
      setQuizFinished(restored.completed);
    } catch (error) {
      console.warn("Failed to load delight quiz progress", error);
    }
  }, [
    isFinalQuiz,
    quizConfig.passingScore,
    quizConfig.questionsRequired,
    quizStorageKey,
    usesExternalQuiz,
  ]);

  useEffect(() => {
    if (!isFinalQuiz || usesExternalQuiz || !quizStorageKey) return;
    try {
      localStorage.setItem(
        quizStorageKey,
        JSON.stringify(serializeDelightQuizProgress(quizHistory, quizConfig)),
      );
    } catch (error) {
      console.warn("Failed to save delight quiz progress", error);
    }
  }, [
    isFinalQuiz,
    quizConfig.passingScore,
    quizConfig.questionsRequired,
    quizHistory,
    quizStorageKey,
    usesExternalQuiz,
  ]);

  useEffect(() => {
    recentQuestionSummariesRef.current = [];
    cacheRef.current.clear();
  }, [lesson?.id, moduleType, supportLang, targetLang]);

  const forcedVariantMeta = variantId
    ? DELIGHT_VARIANTS.find(({ id }) => id === variantId)
    : null;
  const variantMeta =
    forcedVariantMeta || AVAILABLE_VARIANTS[variantIndex] || AVAILABLE_VARIANTS[0];
  const activeVariantCopy =
    variantMeta?.id === "natural_or_weird"
      ? naturalOrWeirdCopy
      : variantMeta?.id === "three_word_challenge"
        ? threeWordChallengeCopy
        : variantMeta?.id === "listen_difference"
          ? listenDifferenceCopy
          : variantMeta?.id === "three_clue_mystery"
            ? threeClueMysteryCopy
            : variantMeta?.id === "morphology_forge"
              ? morphologyForgeCopy
              : variantMeta?.id === "word_neighborhoods"
                ? wordNeighborhoodsCopy
                : variantMeta?.id === "sentence_shapeshifter"
                  ? sentenceShapeshifterCopy
                  : variantMeta?.id === "dialogue_fork"
                    ? dialogueForkCopy
                    : detectiveCopy;

  const speechInputEnabled = SPEECH_RESPONSE_VARIANTS.has(question?.variant);
  const speechTargetText = speechInputEnabled
    ? question?.answer ||
      question?.sampleAnswers?.[0] ||
      (question?.cues || []).join(" ") ||
      "spoken answer"
    : "";
  const handleSpeechPracticeResult = useCallback(
    ({ recognizedText, error }) => {
      if (error) {
        pendingSpeechSubmissionRef.current = null;
        toast({
          ...getSpeechPracticeErrorFeedback(error, t),
          duration: 2800,
        });
        return;
      }

      const transcript = String(recognizedText || "").trim();
      if (!transcript) {
        pendingSpeechSubmissionRef.current = null;
        toast({
          ...getSpeechPracticeErrorFeedback({ code: "no-speech" }, t),
          status: "warning",
          duration: 2200,
        });
        return;
      }

      pendingSpeechSubmissionRef.current = transcript;
      setResponseState((current) => ({ ...current, text: transcript }));
    },
    [t, toast],
  );
  const {
    startRecording: startSpeechRecording,
    stopRecording: stopSpeechRecording,
    cancelRecording: cancelSpeechRecording,
    isRecording: isSpeechRecording,
    isConnecting: isSpeechConnecting,
    isEvaluating: isSpeechEvaluating,
    stream: speechStream,
    supportsSpeech,
  } = useSpeechPractice({
    targetText: speechTargetText,
    targetLang,
    onResult: handleSpeechPracticeResult,
    pauseMs: 2000,
  });
  const cancelQuestionSpeech = useCallback(() => {
    pendingSpeechSubmissionRef.current = null;
    cancelSpeechRecording();
  }, [cancelSpeechRecording]);

  const stopQuestionAudio = useCallback((resetState = true) => {
    audioRequestRef.current += 1;
    stopAllTTSPlayback();
    audioPlayerRef.current?.cleanup?.();
    audioPlayerRef.current = null;
    if (resetState) {
      setIsSpeaking(false);
      setIsSynthesizingAudio(false);
    }
  }, []);

  const resetForQuestion = useCallback((nextQuestion) => {
    stopQuestionAudio();
    cancelQuestionSpeech();
    companionCapturedRef.current = null;
    submissionGateRef.current = createLessonSubmission({ lockOnIncorrect: isFinalQuiz });
    setQuestion(nextQuestion);
    setResponseState(getInitialDelightResponse(nextQuestion));
    setResult(null);
    setRecentXp(0);
    setRevealedClues(1);
    helpRequestRef.current += 1; // help still on its way was for the old question
    setAssistantSupportText("");
    setIsLoadingAssistantSupport(false);
    setIsAssistantOpen(false);
    setExplanationText("");
    setIsLoadingExplanation(false);
    setNoteCreated(false);
    setIsCreatingNote(false);
    setStreamingQuestion(null);
    setWordOrder(
      nextQuestion?.variant === "word_neighborhoods"
        ? stableShuffle(nextQuestion.groups.flatMap((group) => group.items))
        : [],
    );
  }, [cancelQuestionSpeech, isFinalQuiz, stopQuestionAudio]);

  const handleCloseAssistant = useCallback(() => {
    setIsAssistantOpen(false);
  }, []);

  const setResponse = useCallback((updater) => {
    if (answerLocked) return;
    setResponseState(updater);
    if (result === false) {
      setResult(null);
      setExplanationText("");
    }
  }, [answerLocked, result]);

  // Being shown the answer saves a weak spot too, worded like a wrong answer so
  // help and a miss on one question stay one note.
  const solvedRef = useRef(false);
  solvedRef.current = result === true;
  const saveHelpToMemory = useCallback((helpedQuestion, helpText) => {
    if (solvedRef.current) return; // already solved, just curious
    const { concept, expectedAnswer } = extractDelightMemoryItem(helpedQuestion, null);
    void captureCompanionMemory({
      npub,
      targetLang,
      supportLang,
      sourceMode: moduleType === "vocabulary" ? "vocabulary" : "grammar",
      concept: concept || helpedQuestion.sentence || helpedQuestion.instruction || "",
      expectedAnswer,
      cefrLevel: helpedQuestion.questionLevel || cefrLevel,
      sourceContext: helpedQuestion.variant || moduleType || "delight_question",
      assisted: true,
      helpText,
    }).catch((error) => console.warn("Help memory save failed:", error));
  }, [cefrLevel, moduleType, npub, supportLang, targetLang]);

  const handleAskAssistant = useCallback(async ({ keepOpen = false } = {}) => {
    if (isFinalQuiz || !question) return "";
    if (isAssistantOpen) {
      if (keepOpen) return assistantSupportText || "";
      setIsAssistantOpen(false);
      return "";
    }
    setIsAssistantOpen(true);
    if (assistantSupportText) return assistantSupportText;
    if (isLoadingAssistantSupport) return "";
    playSound(submitSound);
    setIsLoadingAssistantSupport(true);
    setAssistantSupportText("");
    let generatedOutput = "";
    const request = helpRequestRef.current;
    const showHelp = (text) => {
      if (helpRequestRef.current === request) setAssistantSupportText(text);
    };

    try {
      const targetName = getDelightLanguageName(targetLang);
      const supportName = getDelightLanguageName(supportLang);
      const levelHint = question?.questionLevel
        ? `This question was generated at CEFR ${question.questionLevel}.`
        : "";

      const instruction = [
        "You are a helpful, encouraging language study buddy.",
        `The learner is practicing ${targetName}; their support/UI language is ${supportName}.`,
        levelHint,
        buildExerciseAssistancePolicy(),
        buildAssistantLanguagePolicy({
          supportLanguageName: supportName,
          targetLanguageName: targetName,
        }),
        `Explain and guide directly in ${supportName}. Clearly explain the required grammar or vocabulary, provide the relevant words/phrases in ${targetName} with translations in ${supportName}, and guide the learner to successfully answer the question.`,
        question.variant === "three_clue_mystery"
          ? "Keep replies clear, direct, and concise (≤ 80 words)."
          : "Keep replies concise (≤ 60 words).",
        "Use concise Markdown when helpful (bullets, **bold**).",
      ].join(" ");

      const questionContext =
        question.variant === "sentence_detective"
          ? formatSentenceDetectiveCopy(detectiveCopy.helpRequest, {
              sentence: question.sentence,
            })
          : question.variant === "dialogue_fork"
            ? formatDialogueForkCopy(dialogueForkCopy.helpRequest, {
                speaker: question.speaker || "Speaker",
                line: question.line || "",
              })
            : question.variant === "sentence_shapeshifter"
              ? formatSentenceShapeshifterCopy(sentenceShapeshifterCopy.helpRequest, {
                  source: question.source || "",
                  constraint: question.constraint || "",
                })
              : question.variant === "word_neighborhoods"
                ? formatWordNeighborhoodsCopy(wordNeighborhoodsCopy.helpRequest, {
                    groups: (question.groups || []).map((g) => g.label).join(", "),
                  })
                : question.variant === "morphology_forge"
                  ? "Show the exact offered pieces to select, in order, and the completed sentence. Explain the solution directly."
                  : question.variant === "three_clue_mystery"
                    ? formatThreeClueMysteryCopy(threeClueMysteryCopy.helpRequest, {
                        clues: (question.clues || []).slice(0, revealedClues || 1).join(" | "),
                      })
                  : question.variant === "listen_difference"
                    ? listenDifferenceCopy.helpRequest
                  : question.variant === "three_word_challenge"
                    ? threeWordChallengeCopy.helpRequest
                  : question.variant === "natural_or_weird"
                    ? naturalOrWeirdCopy.helpRequest
                  : question.instruction || "Help me with this question.";

      let variantContext = "";
      if (question.variant === "sentence_detective") {
        variantContext = [
          `Exercise: Sentence Detective`,
          `Sentence with error: "${question.sentence || ""}"`,
          `Incorrect word: "${question.wrongToken || ""}"`,
          `Correct repair: "${question.answer || ""}"`,
          `Task: Explain which word is incorrect ("${question.wrongToken || ""}"), why it is wrong, and provide the correct repair word ("${question.answer || ""}") with a clear explanation.`,
        ].join("\n");
      } else if (question.variant === "dialogue_fork") {
        variantContext = [
          `Exercise: Dialogue Fork (Conversational Reply)`,
          `Speaker prompt: ${question.speaker ? `${question.speaker}: ` : ""}"${question.line || ""}"`,
          `Options: ${(question.options || []).map((opt, i) => `${i + 1}. "${opt}"`).join(", ")}`,
          `Correct reply: "${question.options?.[question.answerIndex] || ""}"`,
          `Task: Recommend the best reply ("${question.options?.[question.answerIndex] || ""}") and explain why it is the most natural and appropriate conversational response in ${targetName}.`,
        ].join("\n");
      } else if (question.variant === "sentence_shapeshifter") {
        variantContext = [
          `Exercise: Sentence Shapeshifter`,
          `Original sentence: "${question.source || ""}"`,
          `Transformation rule: "${question.constraint || ""}"`,
          `Expected answer: "${question.answer || ""}"`,
          `Task: Guide the learner on how to transform the sentence according to the rule ("${question.constraint || ""}") in ${targetName}. Provide the target words/phrases and guide them to form the complete sentence ("${question.answer || ""}").`,
        ].join("\n");
      } else if (question.variant === "word_neighborhoods") {
        const groupsDesc = (question.groups || [])
          .map((g) => `- "${g.label}": [${(g.items || []).join(", ")}]`)
          .join("\n");
        variantContext = [
          `Exercise: Word Neighborhoods (Sorting words into categories)`,
          `Categories & target words:`,
          groupsDesc,
          `Task: Explain the categories clearly and guide the learner on where the words belong with helpful definitions or translations.`,
        ].join("\n");
      } else if (question.variant === "morphology_forge") {
        variantContext = [
          `Exercise: Morphology Forge (Building words from morphemes)`,
          `Sentence: "${question.sentence || ""}"`,
          `Target word to build: "${question.answerWord || ""}"`,
          `Correct morpheme pieces: ${(question.answerPieces || []).join(" + ")}`,
          `Available pieces: ${(question.pieces || []).join(", ")}`,
          `Task: Explain how to build the target word ("${question.answerWord || ""}") using the morpheme pieces (${(question.answerPieces || []).join(" + ")}), explaining their grammatical function or meaning.`,
        ].join("\n");
      } else if (question.variant === "three_clue_mystery") {
        const revealedList = (question.clues || []).slice(0, revealedClues || 1);
        const cluesDesc = revealedList
          .map((c, i) => `Clue ${i + 1}: "${c}"`)
          .join("\n");
        const allCluesDesc = (question.clues || [])
          .map((c, i) => `Clue ${i + 1}: "${c}"`)
          .join("\n");
        variantContext = [
          `Exercise: Three-Clue Mystery`,
          `Mystery word (correct answer): "${question.answer || ""}"`,
          question.acceptableAnswers?.length
            ? `Acceptable alternative answers: ${question.acceptableAnswers.map((a) => `"${a}"`).join(", ")}`
            : "",
          question.example ? `Example sentence with answer: "${question.example}"` : "",
          `Clues currently revealed to the learner (${revealedList.length} of ${question.clues?.length || 3}):`,
          cluesDesc,
          (question.clues && question.clues.length > revealedList.length)
            ? `All clues for context:\n${allCluesDesc}`
            : "",
          `Task: Provide the answer directly to the learner ("${question.answer || ""}") and explain the reasoning behind it in ${supportName}. Do NOT withhold the answer or just provide vague hints/clues. Clearly state the answer word in ${targetName} along with its meaning in ${supportName}, then explain step-by-step how the clues point to this answer so the learner is not stuck. If helpful, mention the example sentence.`,
        ].filter(Boolean).join("\n");
      } else if (question.variant === "listen_difference") {
        variantContext = [
          `Exercise: Listen for the Difference (Minimal Pairs & Phonetics)`,
          `Spoken target audio: "${question.audioText || ""}"`,
          `Available options: ${(question.options || []).map((opt, i) => `${i + 1}. "${opt}"`).join(", ")}`,
          `Correct option: Option ${typeof question.answerIndex === "number" ? question.answerIndex + 1 : 1} ("${question.options?.[question.answerIndex] || ""}")`,
          `Key phonetic/grammatical distinction: "${question.contrast || ""}"`,
          `Task: Explain the correct option ("${question.options?.[question.answerIndex] || ""}") and point out the key sound or grammatical distinction to listen for.`,
        ].join("\n");
      } else if (question.variant === "three_word_challenge") {
        variantContext = [
          `Exercise: Three-Word Challenge (Creative Sentence Construction)`,
          `Required cue words: ${(question.cues || []).map((c, i) => `${i + 1}. "${c}"`).join(", ")}`,
          `Valid sample answers: ${(question.sampleAnswers || []).map((a) => `"${a}"`).join(", ")}`,
          `Task: Provide a natural example sentence in ${targetName} connecting all 3 words with its translation in ${supportName} to guide the learner.`,
        ].join("\n");
      } else if (question.variant === "natural_or_weird") {
        variantContext = [
          `Exercise: Natural or Weird? (Intuition & Idiomatic Nuance)`,
          `Target sentence: "${question.sentence || ""}"`,
          `Correct status: ${question.isNatural ? "NATURAL (authentic everyday phrasing)" : "WEIRD / AWKWARD (unnatural phrasing or grammatical mistake)"}`,
          question.correction ? `Proper correction/repair if weird: "${question.correction}"` : "",
          question.explanation ? `Nuance explanation: "${question.explanation}"` : "",
          `Task: Explain clearly whether the sentence is natural or weird in everyday ${targetName}, why native speakers say it that way, and provide the natural phrasing.`,
        ].filter(Boolean).join("\n");
      } else {
        variantContext = `Exercise: ${question.variant || "General practice"}\nContent: "${question.line || question.sentence || question.source || question.instruction || ""}"`;
      }

      const prompt = `${instruction}\n\n${variantContext}\n\nLearner request:\n${questionContext}`;
      const solution = question.variant === "morphology_forge"
        ? `**${question.answerPieces.join(" + ")} → ${question.answerWord}**\n\n${question.sentence.replace("___", question.answerWord)}\n\n`
        : "";
      showHelp(solution);

      const response = await callResponses({
        model: DEFAULT_RESPONSES_MODEL,
        input: prompt,
        onChunk: (accumulated) => {
          if (accumulated) showHelp(solution + accumulated);
        },
      });
      generatedOutput =
        solution +
        (response ||
          t("vocab_assistant_error") ||
          "I couldn't load help right now. Please try again.");
      showHelp(generatedOutput);
      if (response || solution) {
        saveHelpToMemory(question, solution + (response || ""));
      }
    } catch (error) {
      console.error("Failed to generate assistant support:", error);
      generatedOutput =
        question.variant === "morphology_forge"
          ? `**${question.answerPieces.join(" + ")} → ${question.answerWord}**\n\n${question.sentence.replace("___", question.answerWord)}`
          : t("vocab_assistant_error") ||
            "I couldn't load help right now. Please try again.";
      showHelp(generatedOutput);
      if (question.variant === "morphology_forge") saveHelpToMemory(question, generatedOutput);
    } finally {
      if (helpRequestRef.current === request) setIsLoadingAssistantSupport(false);
    }
    return generatedOutput;
  }, [
    assistantSupportText,
    cefrLevel,
    detectiveCopy.helpRequest,
    dialogueForkCopy.helpRequest,
    isLoadingAssistantSupport,
    isAssistantOpen,
    isFinalQuiz,
    listenDifferenceCopy.helpRequest,
    naturalOrWeirdCopy.helpRequest,
    playSound,
    question,
    revealedClues,
    saveHelpToMemory,
    sentenceShapeshifterCopy.helpRequest,
    supportLang,
    t,
    targetLang,
    threeClueMysteryCopy.helpRequest,
    threeWordChallengeCopy.helpRequest,
    wordNeighborhoodsCopy.helpRequest,
  ]);

  useEffect(() => {
    const requestId = ++requestRef.current;
    const cacheKey = [
      moduleType,
      lesson?.id || "free",
      targetLang,
      supportLang,
      cefrLevel,
      variantMeta.id,
      variantMeta.id === "sentence_detective"
        ? SENTENCE_DETECTIVE_CACHE_VERSION
        : variantMeta.id === "morphology_forge" ? "v2" : "v1",
    ].join(":");
    const cached = cacheRef.current.get(cacheKey);
    if (cached && generationNonce === 0) {
      resetForQuestion(cached);
      setLoading(false);
      return;
    }

    setLoading(true);
    setStreamingQuestion(null);
    setGenerationError("");
    setQuestion(null);

    const resetStreamingPreview = () => {
      if (requestId === requestRef.current) {
        setStreamingQuestion(null);
      }
    };

    const questionContent = preparedQuestion.focusContent(lessonContent);
    const generation = preparedQuestion.load(() => prepareDelightQuestion({
      variant: variantMeta.id, moduleType, targetLang, supportLang, cefrLevel,
      curriculumCefrLevel, lessonContent: questionContent, user: useUserStore.getState().user,
      recentQuestions: recentQuestionSummariesRef.current,
      signal: preparedQuestion.ticket?.signal,
      onProviderFallback: resetStreamingPreview,
    }), `delight:${variantMeta.id}`).then((prepared) => {
      const candidate = prepared.preparedQuestion || prepared;
      return { ...candidate, worth: questionWorthForUser(useUserStore.getState().user,
        targetLang, cefrLevel, { difficultyScore: candidate.worth?.difficultyScore ?? prepared.difficultyScore }) };
    });

    generation
      .then((normalized) => {
        if (requestId !== requestRef.current) return;
        const summary = getDelightQuestionVarietySummary(normalized);
        if (summary) {
          recentQuestionSummariesRef.current = [
            ...recentQuestionSummariesRef.current,
            summary,
          ].slice(-5);
        }
        cacheRef.current.set(cacheKey, normalized);
        resetForQuestion(normalized);
      })
      .catch((error) => {
        if (requestId !== requestRef.current) return;
        if (import.meta.env.DEV) {
          console.warn(
            "Question generation failed after both providers:",
            error?.message,
          );
        }
        setQuestion(null);
        setGenerationError(
          import.meta.env.DEV ? String(error?.message || "") : "",
        );
      })
      .finally(() => {
        if (requestId === requestRef.current) {
          setLoading(false);
          setStreamingQuestion(null);
        }
      });
  }, [
    cefrLevel,
    curriculumCefrLevel,
    preparedQuestion,
    detectiveCopy,
    generationNonce,
    lesson?.id,
    lessonContent,
    moduleType,
    resetForQuestion,
    supportLang,
    targetLang,
    variantMeta.id,
  ]);

  useEffect(
    () => () => {
      requestRef.current += 1;
      stopQuestionAudio(false);
    },
    [stopQuestionAudio],
  );

  const moveToVariant = useCallback(
    (index) => {
      stopQuestionAudio();
      cancelQuestionSpeech();
      // Revisiting a format should generate fresh lesson material rather than
      // revive that format's first cached testing sample.
      setGenerationNonce((value) => value + 1);
      setVariantIndex(
        (index + AVAILABLE_VARIANTS.length) % AVAILABLE_VARIANTS.length,
      );
    },
    [cancelQuestionSpeech, stopQuestionAudio],
  );

  const handleRefresh = useCallback(() => {
    stopQuestionAudio();
    cancelQuestionSpeech();
    const cacheKey = [
      moduleType,
      lesson?.id || "free",
      targetLang,
      supportLang,
      cefrLevel,
      variantMeta.id,
      variantMeta.id === "sentence_detective"
        ? SENTENCE_DETECTIVE_CACHE_VERSION
        : variantMeta.id === "morphology_forge" ? "v2" : "v1",
    ].join(":");
    cacheRef.current.delete(cacheKey);
    setGenerationNonce((value) => value + 1);
  }, [
    cefrLevel,
    lesson?.id,
    moduleType,
    supportLang,
    targetLang,
    variantMeta.id,
    cancelQuestionSpeech,
    stopQuestionAudio,
  ]);

  const handleSkipQuestion = useCallback(() => {
    if (isFinalQuiz || submitting) return;
    setIsAssistantOpen(false);
    playSound(nextButtonSound);
    if (onSkip) {
      stopQuestionAudio();
      cancelQuestionSpeech();
      onSkip();
      return;
    }
    handleRefresh();
  }, [
    handleRefresh,
    isFinalQuiz,
    onSkip,
    playSound,
    cancelQuestionSpeech,
    stopQuestionAudio,
    submitting,
  ]);

  const handlePlay = useCallback(
    async (customText = null, { waitForEnd = false } = {}) => {
      const textToPlay =
        (typeof customText === "string" ? customText : null) ||
        question?.audioText ||
        question?.line ||
        question?.source ||
        question?.sentence;
      if (!textToPlay || isSynthesizingAudio) return;

      const executePlayback = async () => {
        stopQuestionAudio();
        const requestId = ++audioRequestRef.current;

        setIsSynthesizingAudio(true);
        setIsSpeaking(false);

        let resolveEnded = null;
        const endedPromise = waitForEnd
          ? new Promise((resolve) => {
              resolveEnded = resolve;
            })
          : null;
        const safetyTimer = waitForEnd
          ? setTimeout(() => resolveEnded?.(), 15000)
          : null;
        const finishWait = () => {
          if (safetyTimer) clearTimeout(safetyTimer);
          resolveEnded?.();
        };

        try {
          const player = await getTTSPlayer({
            text: textToPlay,
            langTag: TTS_LANG_TAG[targetLang] || TTS_LANG_TAG.es,
          });

          if (requestId !== audioRequestRef.current) {
            player.cleanup?.();
            finishWait();
            return;
          }

          audioPlayerRef.current = player;
          const audio = player.audio;
          const audioTracks = audio.srcObject?.getAudioTracks?.() || [];
          let responseHasCompleted = false;
          const handleTrackMute = () => {
            if (requestId === audioRequestRef.current) {
              setIsSpeaking(false);
            }
          };

          let isDone = false;
          const onDone = () => {
            if (isDone) return;
            isDone = true;
            audioTracks.forEach((track) =>
              track.removeEventListener("mute", handleTrackMute),
            );
            if (requestId === audioRequestRef.current) {
              setIsSpeaking(false);
              setIsSynthesizingAudio(false);
              audioPlayerRef.current = null;
            }
            player.cleanup?.();
            finishWait();
          };

          audio.onended = onDone;
          audio.onerror = onDone;
          audio.onpause = onDone;

          audioTracks.forEach((track) => {
            if (track.muted) {
              handleTrackMute();
            } else {
              track.addEventListener("mute", handleTrackMute, { once: true });
            }
          });

          // Cached blob players expose an already-resolved finalize promise, so
          // only realtime streams use it as the playback-completion signal.
          if (audio.srcObject && player.finalize) {
            player.finalize.then(onDone).catch(onDone);
          }
          if (audio.srcObject && player.responseComplete) {
            player.responseComplete
              .then(() => {
                responseHasCompleted = true;
                if (requestId === audioRequestRef.current) {
                  setIsSpeaking(false);
                }
              })
              .catch(onDone);
          }

          await player.ready;
          if (requestId !== audioRequestRef.current || isDone) {
            player.cleanup?.();
            finishWait();
            return;
          }
          setIsSynthesizingAudio(false);
          setIsSpeaking(!responseHasCompleted);
          await audio.play().catch(onDone);
          if (endedPromise) {
            await endedPromise;
          }
        } catch {
          if (requestId === audioRequestRef.current) {
            setIsSynthesizingAudio(false);
            setIsSpeaking(false);
            audioPlayerRef.current = null;
          }
          finishWait();
        }
      };

      // If Voice-Only Mode is active and the user manually taps Play Audio,
      // gate Gemini's mic + stop its playback for the entire clip so two
      // voices never talk over each other.
      if (!waitForEnd && useHandsFreeVoiceStore.getState().active) {
        return useHandsFreeVoiceStore.getState().runWithMicMuted(() =>
          handlePlay(customText, { waitForEnd: true }),
        );
      }

      return executePlayback();
    },
    [
      isSynthesizingAudio,
      question?.audioText,
      question?.line,
      question?.sentence,
      question?.source,
      stopQuestionAudio,
      targetLang,
    ],
  );

  const gradeSubmission = useCallback(async (responseOverride = null) => {
    const submittedResponse = responseOverride || response;
    if (
      !question ||
      !isDelightResponseReady(question, submittedResponse) ||
      submitting
    )
      return;
    setIsAssistantOpen(false);
    playSound(submitActionSound);
    setSubmitting(true);
    let ok = gradeDelightResponse(question, submittedResponse);
    if (ok === null) {
      const judgeInput = buildDelightResponseJudgePrompt({
        question,
        response: submittedResponse,
        targetLang,
        supportLang,
        cefrLevel,
        moduleType,
      });

      try {
        const verdict = await callResponses({
          model: DEFAULT_RESPONSES_MODEL,
          input: judgeInput,
        });
        const parsedVerdict = parseDelightJudgeVerdict(verdict);
        if (parsedVerdict === null) {
          throw new Error("Semantic grader returned no explicit verdict.");
        }
        ok = parsedVerdict;
      } catch (error) {
        console.error("Delight semantic grading error:", error);
        toast({
          title: t("flashcard_eval_error_title") || "Could not grade answer",
          description:
            t("flashcard_eval_error_desc") ||
            "Please check your connection and try again.",
          status: "error",
          duration: 3000,
        });
        setSubmitting(false);
        return;
      }
    }

    const questionLevel = question?.questionLevel || cefrLevel;
    const xp = ok
      ? calculateDelightQuestionXp(question, submittedResponse, {
          revealedClues,
          isFinalQuiz,
        })
      : 0;
    if (!isFinalQuiz && xp > 0) {
      await awardXp(npub, xp, targetLang, {
        skillTreeLessonId: lesson?.id,
        gradedOutcome: { questionLevel, worth: question.worth, mode: moduleType,
          support: assistantSupportText || revealedClues > 1 ? "prompted" : "independent" },
      }).catch(() => {});
    } else if (isFinalQuiz && ok) {
      void recordGradedOutcome({ npub, targetLang, success: true,
        questionLevel, worth: question.worth, mode: moduleType,
        concept: question.sentence || question.prompt || "",
        support: "independent" }).catch((error) => console.warn("Delight Score save failed:", error));
    }
    setResult(Boolean(ok));
    setRecentXp(isFinalQuiz ? 0 : xp);
    if (ok) {
      setExplanationText("");
    } else {
      const mem = extractDelightMemoryItem(question, submittedResponse);
      const sig = `${question.variant || ""}|${mem.concept}|${mem.userAnswer}`;
      if (companionCapturedRef.current !== sig) {
        companionCapturedRef.current = sig;
        void captureCompanionMemory({
          npub,
          targetLang,
          supportLang,
          sourceMode: moduleType === "vocabulary" ? "vocabulary" : "grammar",
          concept:
            mem.concept ||
            question.sentence ||
            question.prompt ||
            "Missed practice item",
          userAnswer: mem.userAnswer,
          expectedAnswer: mem.expectedAnswer,
          cefrLevel: questionLevel,
          questionWorth: question.worth,
          sourceContext: question.variant || moduleType || "delight_question",
        }).catch((err) => {
          console.warn("Delight question memory capture error:", err);
        });
        triggerDoneAnimation?.();
      }
    }

    if (isFinalQuiz) {
      if (usesExternalQuiz) {
        onQuizAnswer(Boolean(ok), {
          question:
            question.sentence ||
            question.line ||
            question.source ||
            question.instruction ||
            question.variant,
          userAnswer: JSON.stringify(submittedResponse),
          correctAnswer:
            question.answer ||
            question.answerWord ||
            question.options?.[question.answerIndex] ||
            question.correction ||
            "",
          questionType: question.variant,
          eloRecorded: true,
        });
      } else {
        setQuizHistory((history) => [...history, Boolean(ok)]);
      }
    }
    setSubmitting(false);
    return {
      ok: true,
      correct: Boolean(ok),
      xpEarned: isFinalQuiz ? 0 : xp,
    };
  }, [
    assistantSupportText,
    cefrLevel,
    isFinalQuiz,
    lesson?.id,
    moduleType,
    npub,
    playSound,
    question,
    response,
    revealedClues,
    submitting,
    supportLang,
    t,
    targetLang,
    toast,
    triggerDoneAnimation,
    usesExternalQuiz,
    onQuizAnswer,
  ]);

  const handleSubmit = useCallback(
    (responseOverride = null) =>
      submissionGateRef.current(gradeSubmission, responseOverride),
    [gradeSubmission],
  );

  useEffect(() => {
    const transcript = pendingSpeechSubmissionRef.current;
    if (
      !transcript ||
      submitting ||
      response?.text !== transcript ||
      !speechInputEnabled
    ) {
      return;
    }

    pendingSpeechSubmissionRef.current = null;
    void handleSubmit({ ...response, text: transcript });
  }, [
    handleSubmit,
    response,
    speechInputEnabled,
    submitting,
  ]);

  const handleToggleSpeech = useCallback(async () => {
    if (isSpeechRecording) {
      playSound(clickSound);
      stopSpeechRecording();
      return;
    }
    if (
      !speechInputEnabled ||
      isSpeechConnecting ||
      submitting ||
      answerLocked
    ) {
      return;
    }

    pendingSpeechSubmissionRef.current = null;
    stopQuestionAudio();
    setResult(null);
    setExplanationText("");
    playSound(submitActionSound);

    try {
      await startSpeechRecording();
    } catch (error) {
      if (getReportedMicIssue(error)) return; // mic-help modal is showing
      const isMicDenied = error?.code === "mic-denied";
      toast({
        title: isMicDenied
          ? t("flashcard_mic_denied_title")
          : t("flashcard_eval_error_title"),
        description: isMicDenied
          ? t("flashcard_mic_denied_desc")
          : t("flashcard_eval_error_desc"),
        status: isMicDenied ? "warning" : "error",
        duration: 3000,
      });
    }
  }, [
    isSpeechConnecting,
    isSpeechRecording,
    playSound,
    answerLocked,
    speechInputEnabled,
    startSpeechRecording,
    stopQuestionAudio,
    stopSpeechRecording,
    submitting,
    t,
    toast,
  ]);

  const handleExplainAnswer = useCallback(async () => {
    if (isFinalQuiz || !question) return "";
    if (explanationText) return explanationText;
    if (isLoadingExplanation) return "";
    playSound(submitActionSound);
    setIsLoadingExplanation(true);
    setExplanationText("");

    try {
      const targetName = getDelightLanguageName(targetLang);
      const supportName = getDelightLanguageName(supportLang);
      const variantDetails =
        question.variant === "sentence_detective"
          ? [
              `Original sentence with error: "${question.sentence || ""}"`,
              `The incorrect word was: "${question.wrongToken || question.tokens?.[question.incorrectIndex] || ""}"`,
              `The student selected: "${question.tokens?.[response?.tokenIndex] || ""}" replaced with "${response?.replacement || ""}"`,
              `The correct repair is: "${question.answer || ""}"`,
              question.correctedSentence ? `Full correct sentence: "${question.correctedSentence}"` : "",
            ]
          : question.variant === "dialogue_fork"
            ? [
                `Speaker "${question.speaker || "Speaker"}" said: "${question.line || ""}"`,
                `The student selected: "${question.options?.[response?.selectedIndex] || ""}"`,
                `The natural and correct reply is: "${question.options?.[question.answerIndex] || ""}"`,
              ]
            : question.variant === "sentence_shapeshifter"
              ? [
                  `Original source sentence: "${question.source || ""}"`,
                  `Transformation constraint: "${question.constraint || ""}"`,
                  `The student typed: "${response?.text || ""}"`,
                  `Expected correct transformation: "${question.answer || ""}"`,
                  question.acceptableAnswers?.length
                    ? `Acceptable alternatives: ${question.acceptableAnswers.map((a) => `"${a}"`).join(", ")}`
                    : "",
                ]
            : question.variant === "word_neighborhoods"
              ? [
                  `Category groups: ${(question.groups || []).map((g) => `${g.label}: ${g.items.join(", ")}`).join("; ")}`,
                  `Student placed words as: ${(question.groups || []).map((g, idx) => `${g.label}: ${Object.entries(response?.assignments || {}).filter(([, groupIndex]) => Number(groupIndex) === idx).map(([word]) => word).join(", ") || "(empty)"}`).join("; ")}`,
                ]
              : question.variant === "morphology_forge"
                ? [
                    `Sentence with blank: "${question.sentence || ""}"`,
                    `Expected correct forged word: "${question.answerWord || (question.answerPieces || []).join("")}"`,
                    `Target word morphemes: ${(question.answerPieces || []).join(" + ")}`,
                    `Student assembled pieces: ${(response?.pieceIndices || []).map((idx) => question.pieces?.[idx]).join(" + ") || "(none)"}`,
                    `Student formed word: "${(response?.pieceIndices || []).map((idx) => question.pieces?.[idx]).join("")}"`,
                  ]
              : question.variant === "three_clue_mystery"
                ? [
                    `Mystery Clues: ${(question.clues || []).map((c, i) => `Clue ${i + 1}: "${c}"`).join("; ")}`,
                    `Expected correct target word: "${question.answer || ""}"`,
                    question.example ? `Example sentence: "${question.example}"` : "",
                    `Student guessed: "${response?.text || ""}"`,
                  ]
              : [
                  `Question: "${question.sentence || question.source || question.line || ""}"`,
                  `Correct answer: "${question.answer || question.options?.[question.answerIndex] || ""}"`,
                ];

      const prompt = [
        `You are a helpful language tutor teaching ${targetName}. A student answered an exercise incorrectly.`,
        buildAssistantLanguagePolicy({
          supportLanguageName: supportName,
          targetLanguageName: targetName,
        }),
        `Question variant: ${question.variant || "Dialogue Fork"}`,
        ...variantDetails,
        "",
        `IMPORTANT: Provide your entire explanation in ${supportName}.`,
        `Provide a brief, encouraging explanation (2-3 sentences) in ${supportName} that:`,
        `1. Explains why the student's selected answer was not the best choice`,
        `2. Clarifies why the correct response fits best naturally`,
        `3. Gives a friendly tip to remember it`,
        `Keep it concise, supportive, and focused on learning. Write in ${supportName}.`,
      ].filter(Boolean).join("\n");

      const explanation = await callResponses({
        model: DEFAULT_RESPONSES_MODEL,
        input: prompt,
        onChunk: (accumulated) => {
          if (accumulated) setExplanationText(accumulated);
        },
      });
      const nextExplanation =
        explanation ||
        t("vocab_explanation_error") ||
        "I couldn't load an explanation right now. Please try again.";
      setExplanationText(nextExplanation);
      return nextExplanation;
    } catch (error) {
      console.error("Failed to generate explanation:", error);
      const fallback =
        t("vocab_explanation_error") ||
        "I couldn't load an explanation right now. Please try again.";
      setExplanationText(fallback);
      return fallback;
    } finally {
      setIsLoadingExplanation(false);
    }
    return explanationText || "";
  }, [
    explanationText,
    isFinalQuiz,
    isLoadingExplanation,
    playSound,
    question,
    response?.assignments,
    response?.pieceIndices,
    response?.replacement,
    response?.selectedIndex,
    response?.text,
    response?.tokenIndex,
    supportLang,
    t,
    targetLang,
  ]);

  const handleCreateNote = useCallback(async () => {
    if (isFinalQuiz || isCreatingNote || noteCreated || !question) return;

    setIsCreatingNote(true);
    setNotesLoading(true);

    try {
      const concept =
        question.variant === "three_clue_mystery"
          ? `${question.answer || "Mystery Word"}${question.example ? ` — ${question.example}` : ""}`
          : question.variant === "morphology_forge"
            ? `${question.answerWord || "Word"}: ${(question.answerPieces || []).join(" + ")}`
            : question.variant === "word_neighborhoods"
              ? (question.groups || []).map((g) => `${g.label}: ${g.items.join(", ")}`).join(" | ")
              : question.variant === "sentence_shapeshifter"
                ? `${question.source || "Sentence"} → ${question.constraint || "Rule"}`
                : question.correctedSentence ||
                  question.sentence ||
                  (question.speaker && question.line ? `${question.speaker}: ${question.line}` : "") ||
                  question.source ||
                  question.answer ||
                  "Exercise";

      const userAnswer =
        question.variant === "three_clue_mystery"
          ? response?.text || ""
          : question.variant === "morphology_forge"
            ? (response?.pieceIndices || []).map((idx) => question.pieces?.[idx]).join("")
            : question.variant === "word_neighborhoods"
              ? (question.groups || []).map((g, idx) => `${g.label}: ${Object.entries(response?.assignments || {}).filter(([, groupIndex]) => Number(groupIndex) === idx).map(([word]) => word).join(", ")}`).join(" | ")
              : question.variant === "dialogue_fork"
                ? question.options?.[response?.selectedIndex] || ""
                : question.variant === "sentence_shapeshifter"
                  ? response?.text || ""
                  : response?.replacement || response?.text || "";

      const { example, summary } = await generateNoteContent({
        concept,
        userAnswer,
        wasCorrect: result,
        targetLang,
        supportLang,
        cefrLevel,
        moduleType,
      });

      const lessonTitle = lesson?.title || {
        en: moduleType === "grammar" ? "Grammar" : "Vocabulary",
        es: moduleType === "grammar" ? "Gramática" : "Vocabulario",
      };

      const note = buildNoteObject({
        lessonTitle,
        cefrLevel,
        example,
        summary,
        targetLang,
        supportLang,
        moduleType,
        wasCorrect: result,
      });

      addNote(note);
      setNoteCreated(true);
      triggerDoneAnimation?.();
    } catch (error) {
      console.error("Error creating note:", error);
      toast({
        title:
          t("vocab_create_note_error") === "vocab_create_note_error"
            ? "Could not create note"
            : t("vocab_create_note_error"),
        status: "error",
        duration: 2500,
      });
    } finally {
      setIsCreatingNote(false);
      setNotesLoading(false);
    }
  }, [
    addNote,
    cefrLevel,
    isCreatingNote,
    isFinalQuiz,
    lesson?.title,
    moduleType,
    noteCreated,
    question,
    response?.assignments,
    response?.pieceIndices,
    response?.replacement,
    response?.selectedIndex,
    response?.text,
    result,
    setNotesLoading,
    supportLang,
    t,
    targetLang,
    toast,
    triggerDoneAnimation,
  ]);

  const handleNext = useCallback(() => {
    if (onNextQuestion) {
      onNextQuestion();
      return;
    }
    if (isFinalQuiz && quizOutcome.completed) {
      setQuizFinished(true);
      return;
    }
    if (AVAILABLE_VARIANTS.length === 1) {
      handleRefresh();
      return;
    }
    moveToVariant(variantIndex + 1);
  }, [
    handleRefresh,
    isFinalQuiz,
    moveToVariant,
    onNextQuestion,
    quizOutcome.completed,
    variantIndex,
  ]);

  const delightVoiceHostingStyle = (() => {
    switch (question?.variant) {
      case "sentence_detective":
        return "Read the sentence clearly at a measured pace and ask what sounded off or how they'd fix it. Accept either naming the wrong word + fix OR simply saying the corrected sentence, and map their intent to selectedTokenIndex + repairText in submit_answer.";
      case "dialogue_fork":
        return "Act out the dialogue line in character, then naturally share the response options (or let the learner improvise). Map whatever they say — even paraphrased or in either language — to the matching choiceIndex in submit_answer.";
      case "sentence_shapeshifter":
        return "Read the source sentence and transformation goal aloud naturally and ask the learner to say the transformed sentence. Call submit_answer with their spoken sentence.";
      case "word_neighborhoods":
        return "Host conversationally! Announce the categories AND read the full short list of unsortedWords upfront so the learner can sort multiple/all words at once OR go one by one. Be bilingual & intent-aware: NEVER require them to say the exact English heading (e.g., if a box is 'Greetings' and they say 'saludos' or 'saying hi', map it directly to categoryIndex 0!). Pass `assignments: [{ itemWord, categoryIndex }]` for all words they sorted in that turn in a single submit_answer call.";
      case "morphology_forge":
        return "State the target meaning/grammatical form and root naturally, and ask the learner to say the full word aloud. Call submit_answer with their spoken word (or matching choiceIndices).";
      case "three_clue_mystery":
        return "Host like a fun radio trivia game! Read ONLY the currently revealed clues (cluesRevealed) and ask for a guess. If they guess, call submit_answer. If they ask for another clue or pass, call reveal_answer.";
      case "listen_difference":
        return "Do NOT auto-call play_reference_audio and do NOT read audioText aloud yourself (that would spoil the clip or overlap voices). Tell the learner briefly this is Listen for the Difference, read the short options (A, B), and invite them to say 'play audio' (or tap Play audio) whenever they're ready to hear the clip. Call play_reference_audio ONLY when they ask to hear or replay it, and call submit_answer with choiceIndex once they pick what they heard.";
      case "three_word_challenge":
        return "Read the 3 anchor words aloud and invite the learner to make up a natural sentence using all three. Call submit_answer with their full spoken sentence.";
      case "natural_or_weird":
        return "Read the expression aloud and ask if it sounds natural or weird. Accept any bilingual/paraphrased verdict (e.g. 'suena bien', 'normal', 'raro', 'sounds off') and map to verdict: 'natural' or 'weird' in submit_answer.";
      default:
        return "Read the question conversationally and call submit_answer when the learner responds.";
    }
  })();

  const delightVoiceSnapshot = (() => {
    if (!question) return {};
    const base = {
      variant: question.variant,
      result: result === null ? "unanswered" : result ? "correct" : "incorrect",
      xpEarned: recentXp || 0,
      isFinalQuiz: Boolean(isFinalQuiz),
    };
    switch (question.variant) {
      case "sentence_detective":
        return {
          ...base,
          sentence: question.sentence || (question.tokens || []).join(" "),
          tokens: (question.tokens || []).map((text, index) => ({ index, text })),
          repairs: question.repairs || [],
        };
      case "dialogue_fork":
        return {
          ...base,
          speakerLine: question.line || question.sentence || "",
          context: question.context || "",
          options: (question.options || []).map((o, idx) => ({
            index: idx,
            label: String.fromCharCode(65 + idx),
            text: typeof o === "string" ? o : o?.text || "",
          })),
        };
      case "sentence_shapeshifter":
        return {
          ...base,
          source: question.source || question.sentence || "",
          constraint: question.constraint || question.instruction || "",
        };
      case "word_neighborhoods": {
        const groups = Array.isArray(question.groups) ? question.groups : [];
        const allItems = groups.flatMap((g) => g.items || []);
        const assigned = response?.assignments || {};
        const unsorted = allItems.filter((w) => assigned[w] === undefined);
        return {
          ...base,
          categories: groups.map((g, index) => ({
            index,
            label: g.label || g.name || "",
          })),
          unsortedWords: unsorted,
          remainingCount: unsorted.length,
          totalCount: allItems.length,
        };
      }
      case "morphology_forge":
        return {
          ...base,
          prompt: question.prompt || question.meaning || question.instruction || "",
          pieces: (question.pieces || []).map((p, index) => ({
            index,
            text: typeof p === "string" ? p : p?.text || "",
          })),
        };
      case "three_clue_mystery":
        return {
          ...base,
          cluesRevealed: (question.clues || []).slice(0, revealedClues),
          revealedCount: revealedClues,
          totalClues: (question.clues || []).length,
        };
      case "listen_difference":
        return {
          ...base,
          hasReferenceAudio: true,
          options: (question.options || []).map((o, idx) => ({
            index: idx,
            label: String.fromCharCode(65 + idx),
            text: typeof o === "string" ? o : o?.text || "",
          })),
        };
      case "three_word_challenge":
        return {
          ...base,
          anchorWords: question.words || question.anchorWords || [],
          context: question.context || "",
        };
      case "natural_or_weird":
        return {
          ...base,
          expression: question.sentence || question.expression || "",
          context: question.context || "",
        };
      default:
        return base;
    }
  })();

  useHandsFreeVoiceAdapter(
    !loading && question && !quizFinished
      ? {
          id: `delight-question-${moduleType}`,
          courseKind: "learn",
          priority: 60,
          itemKey: `delight:${question.variant}:${
            question.sentence ||
            question.line ||
            question.source ||
            question.prompt ||
            (question.clues || [])[0] ||
            (question.words || []).join(",") ||
            variantIndex
          }`,
          hostingStyle: delightVoiceHostingStyle,
          snapshot: delightVoiceSnapshot,
          allowedTools: [
            ...(answerLocked ? [] : ["submit_answer"]),
            ...(question.variant === "three_clue_mystery" ? ["reveal_answer"] : []),
            ...(question.variant === "listen_difference" ||
            question.audioText ||
            question.line ||
            question.source ||
            question.sentence
              ? ["play_reference_audio"]
              : []),
            "request_hint",
            "request_explanation",
            "bookmark_current_item",
            ...(result !== null ? ["next_item"] : []),
            ...(!isFinalQuiz ? ["skip_item"] : []),
            "pause_or_end_voice_mode",
          ],
          handlers: {
            submitAnswer: async (payload = {}) => {
              if (answerLocked) return { ok: false, error: "This question has already been graded." };
              const resolved = resolveVoiceDelightResponse(
                question,
                payload,
                response,
              );
              setResponse(resolved.nextResponse);
              if (!resolved.readyToSubmit) {
                return {
                  ok: true,
                  partial: true,
                  message: resolved.partialMessage,
                };
              }
              const graded = await handleSubmit(resolved.nextResponse);
              return (
                graded || {
                  ok: false,
                  error: "Could not evaluate answer right now.",
                }
              );
            },
            reveal: async () => {
              if (question.variant === "three_clue_mystery") {
                const clues = Array.isArray(question.clues) ? question.clues : [];
                const nextCount = Math.min(clues.length, revealedClues + 1);
                setRevealedClues(nextCount);
                return {
                  ok: true,
                  revealedCount: nextCount,
                  nextClue: clues[nextCount - 1] || "",
                };
              }
              return { ok: false, error: "Nothing to reveal for this question." };
            },
            requestHint: async () => {
              const generated = await handleAskAssistant({ keepOpen: true });
              const text = String(generated || assistantSupportText || "").trim();
              return {
                ok: true,
                hint: text,
              };
            },
            requestExplanation: async () => {
              const generated = await handleExplainAnswer();
              const text = String(generated || explanationText || "").trim();
              return {
                ok: true,
                explanation: text,
              };
            },
            bookmarkNote: async () => {
              await handleCreateNote();
              return { ok: true, message: "Bookmarked to notebook." };
            },
            playReferenceClip: async () => {
              await handlePlay(null, { waitForEnd: true });
              return {
                ok: true,
                message:
                  "The audio clip has finished playing. Now briefly ask the learner which option they heard (or wait for their answer).",
              };
            },
            nextItem: async () => {
              handleNext();
              return { ok: true };
            },
            skipItem: async () => {
              if (isFinalQuiz) {
                return { ok: false, error: "Skipping is disabled in final quizzes." };
              }
              handleSkipQuestion();
              return { ok: true };
            },
          },
        }
      : null,
  );

  const ready = question && isDelightResponseReady(question, response);
  const speechLabels = {
    record: t("flashcard_record_answer"),
    stop: t("flashcard_stop_recording"),
    connecting: t("vocab_connecting"),
  };
  const keyboardLabels = {
    open: t("history_keyboard_open"),
    close: t("history_keyboard_close"),
  };
  const isLastQuizQuestion =
    isFinalQuiz && quizOutcome.completed;
  const quizCorrect = quizOutcome.correct;

  const handleExitQuiz = useCallback(() => {
    if (quizStorageKey && typeof window !== "undefined") {
      localStorage.removeItem(quizStorageKey);
    }
    setQuizHistory([]);
    setQuizFinished(false);
    (onExitQuiz || onSkip)?.();
  }, [onExitQuiz, onSkip, quizStorageKey]);

  const handleRetryQuiz = useCallback(() => {
    if (quizStorageKey && typeof window !== "undefined") {
      localStorage.removeItem(quizStorageKey);
    }
    setQuizHistory([]);
    setQuizFinished(false);
    handleRefresh();
  }, [handleRefresh, quizStorageKey]);

  if (quizFinished) {
    const passed = quizOutcome.passed;
    return (
      <Box
        p={4}
        color={APP_TEXT_PRIMARY}
        lang={supportLang}
        dir={supportDirection}
      >
        <VStack
          maxW="620px"
          mx="auto"
          spacing={5}
          p={6}
          bg={APP_SURFACE_ELEVATED}
          borderWidth="1px"
          borderColor={APP_BORDER}
          borderRadius="2xl"
          style={questionSquircleStyle}
        >
          {passed ? <Party size={56} /> : <RiSeedlingLine size={56} />}
          <Text fontSize="2xl" fontWeight="900">
            {passed ? detectiveCopy.quizComplete : detectiveCopy.keepExploring}
          </Text>
          <Text color={APP_TEXT_SECONDARY}>
            {formatSentenceDetectiveCopy(detectiveCopy.correctCount, {
              correct: quizCorrect,
              total: quizHistory.length,
            })}
          </Text>
          <VStack spacing={3} width="100%">
            {!passed && (
              <Button
                width="100%"
                colorScheme="purple"
                onClick={handleRetryQuiz}
              >
                {t("flashcard_try_again") === "flashcard_try_again"
                  ? "Try again"
                  : t("flashcard_try_again")}
              </Button>
            )}
            <Button
              width="100%"
              colorScheme="cyan"
              variant={passed ? "solid" : "outline"}
              onClick={handleExitQuiz}
            >
              {passed
                ? detectiveCopy.continue
                : t("vocab_back_to_skill_tree") === "vocab_back_to_skill_tree"
                  ? "Back to lessons"
                  : t("vocab_back_to_skill_tree")}
            </Button>
          </VStack>
        </VStack>
      </Box>
    );
  }

  return (
    <Box
      p={embedded ? 0 : { base: 0, md: 4 }}
      color={APP_TEXT_PRIMARY}
      lang={supportLang}
      dir={supportDirection}
    >
      <VStack
        spacing={4}
        align="stretch"
        maxW={embedded ? "none" : "720px"}
        mx="auto"
      >
        {/* Final-quiz progress stays in context; account XP now appears on completion. */}
        {!embedded && isFinalQuiz && <Box display="flex" justifyContent="center">
          <Box w={{ base: "100%", md: "60%" }} justifyContent="center">
            <VStack spacing={2} w="100%">
                <HStack justify="space-between" w="100%" mb={1}>
                  <Text fontSize="sm" fontWeight="semibold" color={APP_TEXT_SECONDARY}>
                    {t("vocab_final_quiz") === "vocab_final_quiz"
                      ? "Final Quiz"
                      : t("vocab_final_quiz")}
                  </Text>
                  <Text fontSize="sm" fontWeight="semibold" color={APP_TEXT_MUTED}>
                    {quizHistory.length}/{quizConfig.questionsRequired}
                  </Text>
                </HStack>

                {/* Animated progress bar showing correct (blue) and wrong (red) answers */}
                <HStack spacing="2px" w="100%" h="16px">
                  {Array.from({ length: quizConfig.questionsRequired }).map(
                    (_, i) => {
                      const hasAnswer = i < quizHistory.length;
                      const isCorrect = hasAnswer ? quizHistory[i] : null;

                      return (
                        <Box
                          key={i}
                          flex="1"
                          h="100%"
                          bg={
                            !hasAnswer
                              ? "gray.700"
                              : isCorrect
                                ? "blue.400"
                                : "red.400"
                          }
                          borderRadius="sm"
                          position="relative"
                          overflow="hidden"
                          opacity={hasAnswer ? 1 : 0.5}
                        />
                      );
                    },
                  )}
                </HStack>

                <Text fontSize="xs" color="gray.400" textAlign="center">
                  {t("vocab_quiz_score_failed", {
                    correct: quizCorrect,
                    needed: quizConfig.passingScore,
                  })}
                </Text>
            </VStack>
          </Box>
        </Box>}

        {!embedded && !isFinalQuiz && (
          <Box
            p={3}
            bg="rgba(128, 90, 213, 0.10)"
            borderWidth="1px"
            borderColor="rgba(128, 90, 213, 0.35)"
            borderRadius="xl"
            style={questionSquircleStyle}
          >
            <Flex gap={3} align="center" flexWrap="wrap">
              <Badge colorScheme="purple" flexShrink={0}>
                {detectiveCopy.testingGate}
              </Badge>
              {AVAILABLE_VARIANTS.length > 1 ? (
                <>
                  <Select
                    aria-label="Choose delight variant"
                    size="sm"
                    flex="1"
                    minW="210px"
                    value={variantMeta.id}
                    onChange={(event) =>
                      moveToVariant(
                        AVAILABLE_VARIANTS.findIndex(
                          ({ id }) => id === event.target.value,
                        ),
                      )
                    }
                    bg={APP_SURFACE}
                    borderColor={APP_BORDER}
                    style={questionSquircleStyle}
                  >
                    {AVAILABLE_VARIANTS.map((variant, index) => (
                      <option key={variant.id} value={variant.id}>
                        {index + 1}. {variant.label}
                      </option>
                    ))}
                  </Select>
                  <Badge variant="outline" colorScheme="purple">
                    {variantIndex + 1}/{AVAILABLE_VARIANTS.length}
                  </Badge>
                </>
              ) : (
                <Text flex="1" fontSize="sm" fontWeight="800">
                  {activeVariantCopy.title}
                </Text>
              )}
              <IconButton
                aria-label={
                  activeVariantCopy.generateAnother ||
                  activeVariantCopy.tryAnother ||
                  "Generate another"
                }
                icon={<FiRefreshCw />}
                size="sm"
                onClick={handleRefresh}
                isDisabled={loading}
                {...getQuestionToolButtonProps()}
              />
            </Flex>
            <Text fontSize="xs" color={APP_TEXT_SECONDARY} mt={2}>
              {moduleType === "vocabulary"
                ? detectiveCopy.testingVocabulary
                : detectiveCopy.testingGrammar}
            </Text>
          </Box>
        )}

        <Box
          p={{ base: 4, md: 6 }}
          bg={APP_SURFACE_ELEVATED}
          borderWidth="1px"
          borderColor={APP_BORDER}
          borderRadius="2xl"
          boxShadow="var(--app-shadow-soft)"
          style={questionSquircleStyle}
        >
          {loading ? (
            variantMeta.id === "natural_or_weird" ? (
              <NaturalOrWeirdSkeleton
                streamingQuestion={streamingQuestion}
                copy={naturalOrWeirdCopy}
                targetLang={targetLang}
                supportLang={supportLang}
              />
            ) : variantMeta.id === "three_word_challenge" ? (
              <ThreeWordChallengeSkeleton
                streamingQuestion={streamingQuestion}
                copy={threeWordChallengeCopy}
                targetLang={targetLang}
                supportLang={supportLang}
              />
            ) : variantMeta.id === "listen_difference" ? (
              <ListenDifferenceSkeleton
                streamingQuestion={streamingQuestion}
                copy={listenDifferenceCopy}
                targetLang={targetLang}
                supportLang={supportLang}
              />
            ) : variantMeta.id === "three_clue_mystery" ? (
              <ThreeClueMysterySkeleton
                streamingQuestion={streamingQuestion}
                copy={threeClueMysteryCopy}
                targetLang={targetLang}
                supportLang={supportLang}
              />
            ) : variantMeta.id === "morphology_forge" ? (
              <MorphologyForgeSkeleton
                streamingQuestion={streamingQuestion}
                copy={morphologyForgeCopy}
                targetLang={targetLang}
                supportLang={supportLang}
              />
            ) : variantMeta.id === "word_neighborhoods" ? (
              <WordNeighborhoodsSkeleton
                streamingQuestion={streamingQuestion}
                copy={wordNeighborhoodsCopy}
                targetLang={targetLang}
                supportLang={supportLang}
              />
            ) : variantMeta.id === "sentence_shapeshifter" ? (
              <SentenceShapeshifterSkeleton
                streamingQuestion={streamingQuestion}
                copy={sentenceShapeshifterCopy}
                targetLang={targetLang}
                supportLang={supportLang}
              />
            ) : variantMeta.id === "dialogue_fork" ? (
              <DialogueForkSkeleton
                streamingQuestion={streamingQuestion}
                copy={dialogueForkCopy}
                targetLang={targetLang}
                supportLang={supportLang}
              />
            ) : (
              <SentenceDetectiveSkeleton
                streamingQuestion={streamingQuestion}
                copy={detectiveCopy}
                targetLang={targetLang}
                supportLang={supportLang}
              />
            )
          ) : !question ? (
            <VStack justify="center" align="center" minH="200px" spacing={4}>
              <Text fontSize="sm" color={APP_TEXT_SECONDARY}>
                {generationError || activeVariantCopy.generationFailed}
              </Text>
              <Button
                leftIcon={<FiRefreshCw />}
                colorScheme="purple"
                onClick={handleRefresh}
                style={questionSquircleStyle}
              >
                {activeVariantCopy.tryAnother}
              </Button>
            </VStack>
          ) : (
            <>
              {generationError && (
                <Text fontSize="xs" color="orange.300" mb={4}>
                  {generationError}
                </Text>
              )}
              {question.variant === "sentence_detective" && (
                <SentenceDetective
                  question={question}
                  response={response}
                  setResponse={setResponse}
                  locked={answerLocked}
                  targetLang={targetLang}
                  supportLang={supportLang}
                  copy={detectiveCopy}
                  onAskAssistant={isFinalQuiz ? null : handleAskAssistant}
                  isLoadingAssistantSupport={isLoadingAssistantSupport}
                  assistantSupportText={assistantSupportText}
                  assistantLabel={t("vocab_assistant") || "Assistant"}
                  isAssistantOpen={isAssistantOpen}
                  onSelectSound={playSelectSound}
                />
              )}
              {question.variant === "dialogue_fork" && (
                <DialogueFork
                  question={question}
                  response={response}
                  setResponse={setResponse}
                  locked={answerLocked}
                  targetLang={targetLang}
                  supportLang={supportLang}
                  copy={dialogueForkCopy}
                  onAskAssistant={isFinalQuiz ? null : handleAskAssistant}
                  isLoadingAssistantSupport={isLoadingAssistantSupport}
                  assistantSupportText={assistantSupportText}
                  assistantLabel={t("vocab_assistant") || "Assistant"}
                  isAssistantOpen={isAssistantOpen}
                  onPlayAudio={handlePlay}
                  isLoadingAudio={isSynthesizingAudio}
                  isPlayingAudio={isSpeaking}
                  onSelectSound={playSelectSound}
                />
              )}
              {question.variant === "sentence_shapeshifter" && (
                <SentenceShapeshifter
                  question={question}
                  response={response}
                  setResponse={setResponse}
                  locked={answerLocked}
                  targetLang={targetLang}
                  supportLang={supportLang}
                  copy={sentenceShapeshifterCopy}
                  onAskAssistant={isFinalQuiz ? null : handleAskAssistant}
                  isLoadingAssistantSupport={isLoadingAssistantSupport}
                  assistantSupportText={assistantSupportText}
                  assistantLabel={t("vocab_assistant") || "Assistant"}
                  isAssistantOpen={isAssistantOpen}
                  onPlayAudio={handlePlay}
                  isLoadingAudio={isSynthesizingAudio}
                  isPlayingAudio={isSpeaking}
                  onToggleSpeech={handleToggleSpeech}
                  isSpeechRecording={isSpeechRecording}
                  isSpeechConnecting={isSpeechConnecting}
                  isSpeechEvaluating={isSpeechEvaluating}
                  speechStream={speechStream}
                  supportsSpeech={supportsSpeech}
                  speechLabels={speechLabels}
                  keyboardLabels={keyboardLabels}
                  onSubmit={handleSubmit}
                  canSubmit={ready}
                  submitting={submitting}
                />
              )}
              {question.variant === "word_neighborhoods" && (
                <WordNeighborhoods
                  question={question}
                  response={response}
                  setResponse={setResponse}
                  locked={answerLocked}
                  wordOrder={wordOrder}
                  targetLang={targetLang}
                  supportLang={supportLang}
                  copy={wordNeighborhoodsCopy}
                  onAskAssistant={isFinalQuiz ? null : handleAskAssistant}
                  isLoadingAssistantSupport={isLoadingAssistantSupport}
                  assistantSupportText={assistantSupportText}
                  assistantLabel={t("vocab_assistant") || "Assistant"}
                  isAssistantOpen={isAssistantOpen}
                  onSelectSound={playSelectSound}
                />
              )}
              {question.variant === "morphology_forge" && (
                <MorphologyForge
                  question={question}
                  response={response}
                  setResponse={setResponse}
                  locked={answerLocked}
                  targetLang={targetLang}
                  supportLang={supportLang}
                  copy={morphologyForgeCopy}
                  onAskAssistant={isFinalQuiz ? null : handleAskAssistant}
                  isLoadingAssistantSupport={isLoadingAssistantSupport}
                  assistantSupportText={assistantSupportText}
                  assistantLabel={t("vocab_assistant") || "Assistant"}
                  isAssistantOpen={isAssistantOpen}
                  onSelectSound={playSelectSound}
                />
              )}
              {question.variant === "three_clue_mystery" && (
                <ThreeClueMystery
                  question={question}
                  response={response}
                  setResponse={setResponse}
                  locked={answerLocked}
                  revealedClues={revealedClues}
                  setRevealedClues={setRevealedClues}
                  targetLang={targetLang}
                  supportLang={supportLang}
                  copy={threeClueMysteryCopy}
                  onAskAssistant={isFinalQuiz ? null : handleAskAssistant}
                  isLoadingAssistantSupport={isLoadingAssistantSupport}
                  assistantSupportText={assistantSupportText}
                  assistantLabel={t("vocab_assistant") || "Assistant"}
                  isAssistantOpen={isAssistantOpen}
                  onToggleSpeech={handleToggleSpeech}
                  isSpeechRecording={isSpeechRecording}
                  isSpeechConnecting={isSpeechConnecting}
                  isSpeechEvaluating={isSpeechEvaluating}
                  speechStream={speechStream}
                  supportsSpeech={supportsSpeech}
                  speechLabels={speechLabels}
                  keyboardLabels={keyboardLabels}
                  onSubmit={handleSubmit}
                  canSubmit={ready}
                  submitting={submitting}
                  onSelectSound={playSelectSound}
                />
              )}
              {question.variant === "listen_difference" && (
                <ListenDifference
                  question={question}
                  response={response}
                  setResponse={setResponse}
                  locked={answerLocked}
                  targetLang={targetLang}
                  supportLang={supportLang}
                  copy={listenDifferenceCopy}
                  onAskAssistant={isFinalQuiz ? null : handleAskAssistant}
                  isLoadingAssistantSupport={isLoadingAssistantSupport}
                  assistantSupportText={assistantSupportText}
                  assistantLabel={t("vocab_assistant") || "Assistant"}
                  isAssistantOpen={isAssistantOpen}
                  onPlayAudio={handlePlay}
                  isLoadingAudio={isSynthesizingAudio}
                  isPlayingAudio={isSpeaking}
                  onSubmit={handleSubmit}
                  canSubmit={ready}
                  submitting={submitting}
                  onSelectSound={playSelectSound}
                />
              )}
              {question.variant === "three_word_challenge" && (
                <ThreeWordChallenge
                  question={question}
                  response={response}
                  setResponse={setResponse}
                  locked={answerLocked}
                  targetLang={targetLang}
                  supportLang={supportLang}
                  copy={threeWordChallengeCopy}
                  onAskAssistant={isFinalQuiz ? null : handleAskAssistant}
                  isLoadingAssistantSupport={isLoadingAssistantSupport}
                  assistantSupportText={assistantSupportText}
                  assistantLabel={t("vocab_assistant") || "Assistant"}
                  isAssistantOpen={isAssistantOpen}
                  onToggleSpeech={handleToggleSpeech}
                  isSpeechRecording={isSpeechRecording}
                  isSpeechConnecting={isSpeechConnecting}
                  isSpeechEvaluating={isSpeechEvaluating}
                  speechStream={speechStream}
                  supportsSpeech={supportsSpeech}
                  speechLabels={speechLabels}
                  keyboardLabels={keyboardLabels}
                  onSubmit={handleSubmit}
                  canSubmit={ready}
                  submitting={submitting}
                />
              )}
              {question.variant === "natural_or_weird" && (
                <NaturalOrWeird
                  question={question}
                  response={response}
                  setResponse={setResponse}
                  locked={answerLocked}
                  targetLang={targetLang}
                  supportLang={supportLang}
                  copy={naturalOrWeirdCopy}
                  onAskAssistant={isFinalQuiz ? null : handleAskAssistant}
                  isLoadingAssistantSupport={isLoadingAssistantSupport}
                  assistantSupportText={assistantSupportText}
                  assistantLabel={t("vocab_assistant") || "Assistant"}
                  isAssistantOpen={isAssistantOpen}
                  onPlayAudio={handlePlay}
                  isLoadingAudio={isSynthesizingAudio}
                  isPlayingAudio={isSpeaking}
                  onSubmit={handleSubmit}
                  canSubmit={ready}
                  submitting={submitting}
                  onSelectSound={playSelectSound}
                />
              )}
            </>
          )}
        </Box>

        <QuestionActionArea
          feedback={isAssistantOpen ? "assistant" : submitting ? "thinking" : result}
          actions={
            !isAssistantOpen &&
            !answerLocked && (
              <ActivityActionRow
                primary={
                  <Button
                    colorScheme="purple"
                    size="lg"
                    px={{ base: 7, md: 10 }}
                    isLoading={submitting}
                    isDisabled={
                      loading ||
                      !ready ||
                      submitting ||
                      isSpeechRecording ||
                      isSpeechConnecting
                    }
                    onClick={() => handleSubmit()}
                    style={questionSquircleStyle}
                  >
                    {submitting
                      ? activeVariantCopy.checking || "Checking…"
                      : activeVariantCopy.submit || "Check"}
                  </Button>
                }
              >
                {!isFinalQuiz && (
                  <Button
                    variant="ghost"
                    size="lg"
                    onClick={handleSkipQuestion}
                    isDisabled={submitting}
                    style={questionSquircleStyle}
                  >
                    {activeVariantCopy.skip || "Skip"}
                  </Button>
                )}
              </ActivityActionRow>
            )
          }
        >
          {question && (result !== null || submitting || isAssistantOpen) && (
            <FeedbackRail
              compact
              ok={result}
              loading={submitting}
              isAssistant={isAssistantOpen}
              assistantSupportText={assistantSupportText}
              isLoadingAssistantSupport={isLoadingAssistantSupport}
              assistantLabel={t("vocab_assistant") || "Assistant"}
              onCloseAssistant={handleCloseAssistant}
              closeAssistantLabel={t("app_close") || "Close"}
              xp={recentXp}
              showNext={result === true || isFinalQuiz}
              onNext={handleNext}
              nextLabel={
                isLastQuizQuestion
                  ? t("vocab_see_results") !== "vocab_see_results"
                    ? t("vocab_see_results")
                    : (supportLang === "es"
                        ? "Ver resultados"
                        : supportLang === "it"
                          ? "Vedi i risultati"
                          : supportLang === "fr"
                            ? "Voir les résultats"
                            : supportLang === "de"
                              ? "Ergebnisse ansehen"
                              : "See results")
                  : activeVariantCopy?.nextQuestion
                    ? activeVariantCopy.nextQuestion.replace(/\s*→\s*$/, "")
                    : t("practice_next_question") !== "practice_next_question"
                      ? t("practice_next_question")
                      : "Next question"
              }
              t={t}
              userLanguage={supportLang}
              onExplainAnswer={isFinalQuiz ? undefined : handleExplainAnswer}
              explanationText={explanationText}
              isLoadingExplanation={isLoadingExplanation}
              lessonProgress={lessonProgress}
              onCreateNote={isFinalQuiz ? undefined : handleCreateNote}
              isCreatingNote={isCreatingNote}
              noteCreated={noteCreated}
            />
          )}
        </QuestionActionArea>
      </VStack>
    </Box>
  );
}
