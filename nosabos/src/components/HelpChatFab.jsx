// components/HelpChatFab.jsx
import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Badge,
  Box,
  Button,
  HStack,
  IconButton,
  Input,
  Text,
  Tooltip,
  VStack,
  useDisclosure,
    Link as ChakraLink,
  Heading,
  UnorderedList,
  OrderedList,
  ListItem,
  Code as ChakraCode,
  Drawer,
  DrawerBody,
  DrawerHeader,
  DrawerOverlay,
  DrawerContent,
    Switch,
  FormControl,
  FormLabel,
  Divider,
  useBreakpointValue,
  Flex,
  Textarea,
  Spinner,
} from "@chakra-ui/react";
import { DrawerCloseButton, useToast } from "../paperIcons/chakra";
import {
  FaMicrophone, FaSave, FaTrash, FaBars, FaPlus, MdOutlineSupportAgent, FiSend, RiVolumeUpLine,
} from "../paperIcons";
import VoiceWaveIcon from "./VoiceWaveIcon";
import { TTS_LANG_TAG, getTTSPlayer, startTTSPlayback } from "../utils/tts";
import useSpeechReady from "../hooks/useSpeechReady";

const SAVED_CHATS_KEY = "nosabos_helpchat_saved_chats";
const MORPHEME_MODE_KEY = "nosabos_helpchat_morpheme_mode";

// Language colors for saved chat badges
const LANG_COLORS = {
  es: { bg: "yellow.500", label: "ES" },
  en: { bg: "blue.600", label: "EN" },
  pt: { bg: "green.600", label: "PT" },
  fr: { bg: "purple.600", label: "FR" },
  it: { bg: "orange.600", label: "IT" },
  hi: { bg: "orange.500", label: "HI" },
  zh: { bg: "red.600", label: "ZH" },
  nl: { bg: "orange.400", label: "NL" },
  nah: { bg: "teal.600", label: "NAH" },
  ru: { bg: "cyan.600", label: "RU" },
  de: { bg: "var(--app-gray-500-surface)", label: "DE" },
  el: { bg: "blue.400", label: "EL" },
  pl: { bg: "pink.600", label: "PL" },
  ga: { bg: "green.500", label: "GA" },
  yua: { bg: "purple.500", label: "YUA" },
};

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { simplemodel } from "../firebaseResources/firebaseResources";
import { translations } from "../utils/translation";
import { getGermanCopy } from "../utils/germanCopy";
import useSoundSettings from "../hooks/useSoundSettings";
import useUserStore from "../hooks/useUserStore";
import { selectSound, submitActionSound, clickSound } from "../constants/sounds";
import BottomDrawerDragHandle from "./BottomDrawerDragHandle";
import useBottomDrawerSwipeDismiss from "../hooks/useBottomDrawerSwipeDismiss";
import AnimatedEllipsis from "./AnimatedEllipsis";
import { useThemeStore } from "../useThemeStore";
import { APP_SQUIRCLE_SHAPE } from "../theme";
import {
  DEFAULT_SUPPORT_LANGUAGE,
  LANGUAGE_LOCALES,
  normalizePracticeLanguage,
  normalizeSupportLanguage,
} from "../constants/languages";
import {
  nativeAnchoredDrawerMotionProps,
  nativeOverlayMotionProps,
} from "../utils/modalMotion";
import { buildAssistantLanguagePolicy } from "../utils/assistantLanguagePolicy";
import { captureAssistantQuestion, removeAssistantNote } from "../utils/companionMemory";
import { ASSISTANT_REVIEW_COPY, memoryCopy } from "../utils/companionMemoryCopy";
import {
  buildMorphemeBreakdownPrompt,
  buildMorphemeTranslationPlanPrompt,
  hasMorphemeBreakdown,
  parseMorphemeTranslationPlan,
} from "../utils/helpChatMorpheme";

import { resolveConversationVoices } from "../utils/conversationVoicePreferences";
import { buildThinkingPauseInputConfig } from "../utils/geminiLiveBridge";
import { openGeminiCall } from "../utils/geminiPracticeCall";
import { getReportedMicIssue } from "../utils/micAccess";

// A question can take a moment to put together: don't answer over it.
const THINKING_PAUSE_MS = 2000;
const AUTO_DISCONNECT_MS = 15000;
const APP_SURFACE = "var(--app-surface)";
const APP_SURFACE_ELEVATED = "var(--app-surface-elevated)";
const APP_BORDER = "var(--app-border)";
const APP_TEXT_PRIMARY = "var(--app-text-primary)";
const APP_TEXT_MUTED = "var(--app-text-muted)";

const ARABIC_SUPPORT_COPY = {
  "No messages": "ما فيش رسائل",
  "No messages to save.": "ما فيش رسائل تتسجّل.",
  "Saved chat": "محادثة محفوظة",
  "Chat saved": "اتحفظت المحادثة",
  "Chat deleted": "اتحذفت المحادثة",
  "Sorry, I couldn’t complete that request. Please try again.":
    "آسف، ما قدرتش أكمّل الطلب ده. جرّب مرة تانية.",
  "Chat error": "خطأ في المحادثة",
  "Connection error": "خطأ في الاتصال",
  "Your chats": "محادثاتك",
  "No saved chats": "ما فيش محادثات محفوظة",
  Delete: "حذف",
  "Morpheme mode": "وضع المورفيمات",
  "Break down words": "قسّم الكلمات",
  "New chat": "محادثة جديدة",
  Help: "مساعدة",
  Menu: "القائمة",
  Morphemes: "مورفيمات",
  "Save chat": "احفظ المحادثة",
  "What do you want to learn today?": "حابب تتعلم إيه النهارده؟",
  "Stop voice chat": "أوقف المحادثة الصوتية",
  "Start voice chat": "ابدأ المحادثة الصوتية",
  Play: "تشغيل",
  "Ask about this lesson...": "اسأل عن الدرس ده...",
  Send: "إرسال",
  Stop: "إيقاف",
};

const CHINESE_SUPPORT_COPY = {
  "No messages": "没有消息",
  "No messages to save.": "没有可保存的消息。",
  "Saved chat": "已保存的聊天",
  "Chat saved": "聊天已保存",
  "Chat deleted": "聊天已删除",
  "Sorry, I couldn’t complete that request. Please try again.":
    "抱歉，我无法完成这个请求。请再试一次。",
  "Chat error": "聊天错误",
  "Connection error": "连接错误",
  "Your chats": "你的聊天",
  "No saved chats": "没有保存的聊天",
  Delete: "删除",
  "Morpheme mode": "语素模式",
  "Break down words": "拆解词语",
  "New chat": "新聊天",
  Help: "帮助",
  Menu: "菜单",
  Morphemes: "语素",
  "Save chat": "保存聊天",
  "What do you want to learn today?": "今天你想学什么？",
  "Stop voice chat": "停止语音聊天",
  "Start voice chat": "开始语音聊天",
  Play: "播放",
  "Ask about this lesson...": "询问这个课程...",
  Send: "发送",
  Stop: "停止",
};

function supportCopy(
  lang,
  en,
  es,
  it,
  fr,
  ja,
  pt = null,
  hi = null,
  ar = null,
) {
  if (lang === "de") return getGermanCopy(en) || en;
  if (lang === "zh") return CHINESE_SUPPORT_COPY[en] || en;
  if (lang === "ar") {
    if (ar) return ar;
    return ARABIC_SUPPORT_COPY[en] || en;
  }
  if (lang === "ja") return ja || en;
  if (lang === "fr") return fr || en;
  if (lang === "it") return it || en;
  if (lang === "pt") return pt || en;
  if (lang === "hi") return hi || en;
  if (lang === "es") return es || en;
  return en;
}

/**
 * Small Markdown renderer mapped to Chakra components
 */
function Markdown({ children }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        p: ({ children }) => <Text mb={2}>{children}</Text>,
        a: ({ href, children }) => (
          <ChakraLink href={href} isExternal textDecoration="underline">
            {children}
          </ChakraLink>
        ),
        strong: ({ children }) => <Text as="strong">{children}</Text>,
        em: ({ children }) => <Text as="em">{children}</Text>,
        h1: ({ children }) => (
          <Heading as="h1" size="lg" mt={3} mb={2}>
            {children}
          </Heading>
        ),
        h2: ({ children }) => (
          <Heading as="h2" size="md" mt={3} mb={2}>
            {children}
          </Heading>
        ),
        h3: ({ children }) => (
          <Heading as="h3" size="sm" mt={3} mb={2}>
            {children}
          </Heading>
        ),
        ul: ({ children }) => (
          <UnorderedList pl={5} mb={2}>
            {children}
          </UnorderedList>
        ),
        ol: ({ children }) => (
          <OrderedList pl={5} mb={2}>
            {children}
          </OrderedList>
        ),
        li: ({ children }) => <ListItem>{children}</ListItem>,
        blockquote: ({ children }) => (
          <Box
            pl={3}
            borderLeft="3px solid"
            borderColor="gray.600"
            opacity={0.95}
            my={2}
          >
            <Text>{children}</Text>
          </Box>
        ),
        code: ({ inline, children }) =>
          inline ? (
            <ChakraCode fontSize="0.95em">{children}</ChakraCode>
          ) : (
            <Box
              as="pre"
              bg="gray.900"
              border="1px solid"
              borderColor="gray.700"
              rounded="md"
              p={3}
              overflowX="auto"
              fontSize="0.95em"
              lineHeight="1.45"
            >
              <ChakraCode whiteSpace="pre">{children}</ChakraCode>
            </Box>
          ),
        hr: () => <Box as="hr" my={3} borderColor="gray.700" />,
        table: ({ children }) => (
          <Box as="div" overflowX="auto" my={2}>
            <Box as="table" width="100%" borderCollapse="collapse">
              {children}
            </Box>
          </Box>
        ),
        th: ({ children }) => (
          <Box
            as="th"
            textAlign="left"
            borderBottom="1px solid"
            borderColor="gray.700"
            py={1}
            pr={3}
          >
            {children}
          </Box>
        ),
        td: ({ children }) => (
          <Box
            as="td"
            borderBottom="1px solid"
            borderColor="gray.800"
            py={1}
            pr={3}
          >
            {children}
          </Box>
        ),
      }}
    >
      {typeof children === "string" ? children : String(children || "")}
    </ReactMarkdown>
  );
}

/**
 * Floating Help Chat (Gemini, client-side streaming via generateContentStream)
 */
const HelpChatFab = forwardRef(
  (
    {
      progress,
      appLanguage = "en",
      isOpen: controlledIsOpen,
      onOpen: controlledOnOpen,
      onClose: controlledOnClose,
      showFloatingTrigger = true,
    },
    ref,
  ) => {
    const disclosure = useDisclosure();
    const isControlled = typeof controlledIsOpen === "boolean";
    const isOpen = isControlled ? controlledIsOpen : disclosure.isOpen;
    useSpeechReady(isOpen);
    const onOpen = controlledOnOpen || disclosure.onOpen;
    const onClose = controlledOnClose || disclosure.onClose;
    const chatSwipeDismiss = useBottomDrawerSwipeDismiss({
      isOpen,
      onClose,
    });
    const toast = useToast();
    const playSound = useSoundSettings((s) => s.playSound);
    const themeMode = useThemeStore((s) => s.themeMode);
    const isLightTheme = themeMode === "light";
    const uiLang = normalizeSupportLanguage(
      appLanguage,
      DEFAULT_SUPPORT_LANGUAGE,
    );

    const ui = translations[uiLang] || translations.en;
    const helpUi = useMemo(
      () => ({
        noMessagesTitle: supportCopy(
          uiLang,
          "No messages",
          "Sin mensajes",
          "Nessun messaggio",
          "Aucun message",
          "メッセージなし",
          "Sem mensagens",
          "कोई संदेश नहीं",
        ),
        noMessagesDesc: supportCopy(
          uiLang,
          "No messages to save.",
          "No hay mensajes para guardar.",
          "Non ci sono messaggi da salvare.",
          "Aucun message à enregistrer.",
          "保存するメッセージがありません。",
          "Nenhuma mensagem para salvar.",
          "सहेजने के लिए कोई संदेश नहीं है।",
        ),
        savedChatTitle: supportCopy(
          uiLang,
          "Saved chat",
          "Chat guardado",
          "Chat salvata",
          "Chat enregistré",
          "チャットを保存しました",
          "Chat salvo",
          "सहेजी गई चैट",
        ),
        chatSavedTitle: supportCopy(
          uiLang,
          "Chat saved",
          "Chat guardado",
          "Chat salvata",
          "Chat enregistré",
          "チャットを保存しました",
          "Chat salvo",
          "चैट सहेज ली गई",
        ),
        chatDeletedTitle: supportCopy(
          uiLang,
          "Chat deleted",
          "Chat eliminado",
          "Chat eliminata",
          "Chat supprimé",
          "チャットを削除しました",
          "Chat excluído",
          "चैट हटा दी गई",
        ),
        requestFailed: supportCopy(
          uiLang,
          "Sorry, I couldn’t complete that request. Please try again.",
          "Lo siento, no pude completar esa solicitud. Inténtalo nuevamente.",
          "Mi dispiace, non sono riuscito a completare la richiesta. Riprova.",
          "Désolé, je n'ai pas pu terminer cette demande. Réessaie.",
          "すみません、そのリクエストを完了できませんでした。もう一度お試しください。",
          "Desculpe, não consegui concluir essa solicitação. Tente novamente.",
          "माफ़ कीजिए, मैं यह अनुरोध पूरा नहीं कर सका। कृपया फिर से कोशिश करें।",
        ),
        chatErrorTitle: supportCopy(
          uiLang,
          "Chat error",
          "Error de chat",
          "Errore chat",
          "Erreur de chat",
          "チャットエラー",
          "Erro no chat",
          "चैट त्रुटि",
        ),
        connectionErrorTitle: supportCopy(
          uiLang,
          "Connection error",
          "Error de conexión",
          "Errore di connessione",
          "Erreur de connexion",
          "接続エラー",
          "Erro de conexão",
          "कनेक्शन त्रुटि",
        ),
        yourChats: supportCopy(
          uiLang,
          "Your chats",
          "Tus chats",
          "Le tue chat",
          "Tes chats",
          "あなたのチャット",
          "Seus chats",
          "आपकी चैट्स",
        ),
        noSavedChats: supportCopy(
          uiLang,
          "No saved chats",
          "No hay chats guardados",
          "Nessuna chat salvata",
          "Aucun chat enregistré",
          "保存済みチャットはありません",
          "Nenhum chat salvo",
          "कोई सहेजी गई चैट नहीं",
        ),
        delete: supportCopy(
          uiLang,
          "Delete",
          "Eliminar",
          "Elimina",
          "Supprimer",
          "削除",
          "Excluir",
          "हटाएं",
        ),
        morphemeMode: supportCopy(
          uiLang,
          "Morpheme mode",
          "Modo morfemas",
          "Modalità morfemi",
          "Mode morphèmes",
          "形態素モード",
          "Modo morfemas",
          "मॉर्फीम मोड",
        ),
        breakDownWords: supportCopy(
          uiLang,
          "Break down words",
          "Desglosa palabras",
          "Scomponi le parole",
          "Décomposer les mots",
          "単語を分解",
          "Quebrar palavras",
          "शब्दों को तोड़कर समझाएं",
        ),
        newChat: supportCopy(
          uiLang,
          "New chat",
          "Nuevo chat",
          "Nuova chat",
          "Nouveau chat",
          "新しいチャット",
          "Novo chat",
          "नई चैट",
        ),
        help: supportCopy(
          uiLang,
          "Help",
          "Ayuda",
          "Aiuto",
          "Aide",
          "ヘルプ",
          "Ajuda",
          "मदद",
        ),
        menu: supportCopy(
          uiLang,
          "Menu",
          "Menú",
          "Menu",
          "Menu",
          "メニュー",
          "Menu",
          "मेनू",
        ),
        morphemes: supportCopy(
          uiLang,
          "Morphemes",
          "Morfemas",
          "Morfemi",
          "Morphèmes",
          "形態素",
          "Morfemas",
          "मॉर्फीम",
        ),
        saveChat: supportCopy(
          uiLang,
          "Save chat",
          "Guardar",
          "Salva chat",
          "Enregistrer le chat",
          "チャットを保存",
          "Salvar chat",
          "चैट सहेजें",
        ),
        emptyPrompt: supportCopy(
          uiLang,
          "What do you want to learn today?",
          "¿Qué quieres aprender hoy?",
          "Che cosa vuoi imparare oggi?",
          "Qu'est-ce que tu veux apprendre aujourd'hui ?",
          "今日は何を学びたいですか？",
          "O que você quer aprender hoje?",
          "आज आप क्या सीखना चाहते हैं?",
        ),
        stopVoiceChat: supportCopy(
          uiLang,
          "Stop voice chat",
          "Detener chat de voz",
          "Interrompi chat vocale",
          "Arrêter le chat vocal",
          "音声チャットを停止",
          "Encerrar chat por voz",
          "वॉइस चैट रोकें",
        ),
        startVoiceChat: supportCopy(
          uiLang,
          "Start voice chat",
          "Iniciar chat de voz",
          "Avvia chat vocale",
          "Démarrer le chat vocal",
          "音声チャットを開始",
          "Iniciar chat por voz",
          "वॉइस चैट शुरू करें",
        ),
        play: supportCopy(
          uiLang,
          "Play",
          "Reproducir",
          "Riproduci",
          "Lire",
          "再生",
          "Reproduzir",
          "चलाएं",
        ),
        askPlaceholder: supportCopy(
          uiLang,
          "Ask about this lesson...",
          "Pregunta sobre esta lección...",
          "Chiedi qualcosa su questa lezione...",
          "Pose une question sur cette leçon...",
          "このレッスンについて質問...",
          "Pergunte sobre esta lição...",
          "इस पाठ के बारे में पूछें...",
        ),
        send: supportCopy(
          uiLang,
          "Send",
          "Enviar",
          "Invia",
          "Envoyer",
          "送信",
          "Enviar",
          "भेजें",
        ),
        stop: supportCopy(
          uiLang,
          "Stop",
          "Detener",
          "Ferma",
          "Arrêter",
          "停止",
          "Parar",
          "रोकें",
        ),
      }),
      [uiLang],
    );

    const [input, setInput] = useState("");
    const [sending, setSending] = useState(false);
    const [messages, setMessages] = useState([]); // {id, role, text, done}
    const stopRef = useRef(false);
    const scrollRef = useRef(null);
    const ttsAudioRef = useRef(null);
    const ttsPcRef = useRef(null);
    const [replayingId, setReplayingId] = useState(null);
    const [replayLoadingId, setReplayLoadingId] = useState(null);
    const inputRef = useRef(null);

    // Drawer and saved chats state
    const drawerDisclosure = useDisclosure();
    const [savedChats, setSavedChats] = useState(() => {
      try {
        const stored = localStorage.getItem(SAVED_CHATS_KEY);
        return stored ? JSON.parse(stored) : [];
      } catch {
        return [];
      }
    });
    const [morphemeMode, setMorphemeMode] = useState(() => {
      try {
        const stored = localStorage.getItem(MORPHEME_MODE_KEY);
        return stored === "true";
      } catch {
        return false;
      }
    });

    // Realtime voice chat state
    const [realtimeStatus, setRealtimeStatus] = useState("disconnected"); // disconnected | connecting | connected
    const [realtimeStream, setRealtimeStream] = useState(null);
    const audioRef = useRef(null);
    const localRef = useRef(null);
    const dcRef = useRef(null);
    // Lets a call that is still connecting be hung up
    const realtimeAttemptRef = useRef(null);
    // The saved Tutor volume applies here too, live during a call.
    const tutorVolume = useSoundSettings((s) => s.tutorVolume);
    useEffect(() => {
      dcRef.current?.setOutputGain?.(tutorVolume);
    }, [tutorVolume]);
    const realtimeAliveRef = useRef(false);
    const realtimeAutoStopTimerRef = useRef(null);
    const stopRealtimeRef = useRef(() => {});
    const currentAssistantIdRef = useRef(null);
    const messageSortOrderRef = useRef(0);
    const realtimeTurnQueueRef = useRef([]);
    const lastUserMessageIdRef = useRef(null);
    const realtimeResponseToMessageRef = useRef(new Map());

    // -- helpers ---------------------------------------------------------------

    const getOrderedMessages = (list = []) =>
      list
        .map((message, index) => ({
          message,
          index,
          sortOrder: Number.isFinite(message?.sortOrder)
            ? message.sortOrder
            : index,
        }))
        .sort((a, b) => {
          if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
          const aCreatedAt = Number.isFinite(a.message?.createdAt)
            ? a.message.createdAt
            : 0;
          const bCreatedAt = Number.isFinite(b.message?.createdAt)
            ? b.message.createdAt
            : 0;
          if (aCreatedAt !== bCreatedAt) return aCreatedAt - bCreatedAt;
          return a.index - b.index;
        })
        .map(({ message }) => message);

    const pushMessage = (m) => {
      const nextSortOrder = Number.isFinite(m?.sortOrder)
        ? m.sortOrder
        : messageSortOrderRef.current++;
      setMessages((prev) => [
        ...prev,
        {
          createdAt: Date.now(),
          sortOrder: nextSortOrder,
          ...m,
        },
      ]);
    };

    const updateMessageById = (id, updater) =>
      setMessages((prev) => {
        const idx = prev.findIndex((message) => message.id === id);
        if (idx < 0) return prev;
        const updated = [...prev];
        updated[idx] = updater(updated[idx]);
        return updated;
      });

    const patchLastAssistant = (updater) =>
      setMessages((prev) => {
        const next = [...prev];
        for (let i = next.length - 1; i >= 0; i--) {
          if (next[i].role === "assistant") {
            next[i] = updater(next[i]);
            break;
          }
        }
        return next;
      });

    const reserveRealtimeTurn = () => {
      const userSortOrder = messageSortOrderRef.current++;
      const assistantSortOrder = messageSortOrderRef.current++;
      const turn = {
        id: crypto.randomUUID?.() || `turn-${Date.now()}`,
        userSortOrder,
        assistantSortOrder,
        userMessageId: null,
        assistantMessageId: null,
        responseId: null,
        userDone: false,
        assistantDone: false,
      };
      realtimeTurnQueueRef.current.push(turn);
      return turn;
    };

    const ensurePendingRealtimeTurn = () => {
      const queue = realtimeTurnQueueRef.current;
      for (let i = queue.length - 1; i >= 0; i -= 1) {
        if (!queue[i].responseId) return queue[i];
      }
      return reserveRealtimeTurn();
    };

    const findRealtimeTurnAwaitingTranscript = () =>
      realtimeTurnQueueRef.current.find((turn) => !turn.userDone) ||
      ensurePendingRealtimeTurn();

    const findRealtimeTurnForResponse = (responseId) => {
      if (responseId) {
        const existing = realtimeTurnQueueRef.current.find(
          (turn) => turn.responseId === responseId,
        );
        if (existing) return existing;
      }

      const turn =
        realtimeTurnQueueRef.current.find(
          (candidate) => !candidate.responseId,
        ) || reserveRealtimeTurn();

      if (responseId) {
        turn.responseId = responseId;
      }
      return turn;
    };

    const pruneCompletedRealtimeTurns = () => {
      while (realtimeTurnQueueRef.current.length > 0) {
        const firstTurn = realtimeTurnQueueRef.current[0];
        if (!firstTurn.userDone || !firstTurn.assistantDone) break;
        if (firstTurn.responseId) {
          realtimeResponseToMessageRef.current.delete(firstTurn.responseId);
        }
        realtimeTurnQueueRef.current.shift();
      }
    };

    const ensureRealtimeAssistantMessage = (turn, responseId) => {
      if (turn.assistantMessageId) {
        if (responseId) {
          realtimeResponseToMessageRef.current.set(
            responseId,
            turn.assistantMessageId,
          );
        }
        return turn.assistantMessageId;
      }

      const assistantId = crypto.randomUUID?.() || String(Date.now());
      turn.assistantMessageId = assistantId;
      if (responseId) {
        turn.responseId = responseId;
        realtimeResponseToMessageRef.current.set(responseId, assistantId);
      }

      pushMessage({
        id: assistantId,
        role: "assistant",
        text: "",
        done: false,
        sortOrder: turn.assistantSortOrder,
      });

      return assistantId;
    };

    const nameForLanguage = useCallback((code) => {
      return (
        {
          es: "Spanish (español)",
          en: "English",
          pt: "Portuguese (português brasileiro)",
          fr: "French (français)",
          it: "Italian (italiano)",
          hi: "Hindi (हिंदी)",
          ja: "Japanese (日本語)",
          ar: "Egyptian Arabic (العربية المصرية)",
          zh: "Mandarin Chinese (普通话中文)",
          nl: "Dutch (Nederlands)",
          nah: "Eastern Huasteca Nahuatl (náhuatl huasteco oriental)",
          ru: "Russian (русский)",
          de: "German (Deutsch)",
          el: "Greek (Ελληνικά)",
          pl: "Polish (polski)",
          ga: "Irish (Gaeilge)",
          yua: "Yucatec Maya (maaya t'aan)",
        }[code] || code
      );
    }, []);

    const resizeTextarea = useCallback(() => {
      const el = inputRef.current;
      if (!el) return;
      const maxHeight = 140;
      el.style.height = "auto";
      const nextHeight = Math.min(el.scrollHeight, maxHeight);
      el.style.height = `${nextHeight}px`;
      el.style.overflowY = el.scrollHeight > maxHeight ? "auto" : "hidden";
    }, []);

    // Split assistant text into main + gloss (lines starting with "// ")
    const splitMainAndGloss = (text) => {
      const lines = String(text || "").split("\n");
      const i = lines.findIndex((l) => l.trim().startsWith("// "));
      if (i === -1) return { main: text, gloss: "" };
      const gloss = lines[i].replace(/^\/\/\s?/, "").trim();
      const main = lines
        .filter((_, idx) => idx !== i)
        .join("\n")
        .trim();
      return { main, gloss };
    };

    // -- Saved chats & morpheme mode functions ----------------------------------

    const saveCurrentChat = useCallback(() => {
      if (messages.length === 0) {
        toast({
          status: "warning",
          title: helpUi.noMessagesTitle,
          description: helpUi.noMessagesDesc,
        });
        return;
      }

      const ordered = getOrderedMessages(messages);
      const newChat = {
        id: crypto.randomUUID?.() || String(Date.now()),
        title:
          ordered.find((m) => m.role === "user")?.text?.slice(0, 50) ||
          helpUi.savedChatTitle,
        // The review line belongs to this visit; its note may be gone later.
        messages: ordered.map((message) => ({ ...message, review: null })),
        savedAt: Date.now(),
        targetLang: progress?.targetLang || "es",
      };

      const updated = [newChat, ...savedChats].slice(0, 20); // Keep max 20 chats
      setSavedChats(updated);
      try {
        localStorage.setItem(SAVED_CHATS_KEY, JSON.stringify(updated));
      } catch (e) {
        console.warn("Could not save to localStorage:", e);
      }

      toast({
        status: "success",
        title: helpUi.chatSavedTitle,
        duration: 2000,
      });
    }, [messages, savedChats, helpUi, progress?.targetLang, toast]);

    const loadSavedChat = useCallback(
      (chat) => {
        const loadedMessages = Array.isArray(chat?.messages)
          ? chat.messages
          : [];
        setMessages(
          loadedMessages.map((message, index) => ({
            ...message,
            sortOrder: Number.isFinite(message?.sortOrder)
              ? message.sortOrder
              : index,
          })),
        );
        currentAssistantIdRef.current = null;
        realtimeTurnQueueRef.current = [];
        realtimeResponseToMessageRef.current.clear();
        drawerDisclosure.onClose();
      },
      [drawerDisclosure],
    );

    const deleteSavedChat = useCallback(
      (chatId, e) => {
        e.stopPropagation();
        const updated = savedChats.filter((c) => c.id !== chatId);
        setSavedChats(updated);
        try {
          localStorage.setItem(SAVED_CHATS_KEY, JSON.stringify(updated));
        } catch (err) {
          console.warn("Could not update localStorage:", err);
        }
        toast({
          status: "info",
          title: helpUi.chatDeletedTitle,
          duration: 1000,
        });
      },
      [savedChats, helpUi, toast],
    );

    const startNewChat = useCallback(() => {
      currentAssistantIdRef.current = null;
      messageSortOrderRef.current = 0;
      realtimeTurnQueueRef.current = [];
      realtimeResponseToMessageRef.current.clear();
      setMessages([]);
      setInput("");
      drawerDisclosure.onClose();
    }, [drawerDisclosure]);

    const toggleMorphemeMode = useCallback((e) => {
      const newValue = e.target.checked;
      setMorphemeMode(newValue);
      try {
        localStorage.setItem(MORPHEME_MODE_KEY, String(newValue));
      } catch (err) {
        console.warn("Could not save morpheme mode:", err);
      }
    }, []);

    // Build system instruction — PRIMARY ANSWER IS IN THE PRACTICE/TARGET LANGUAGE
    const buildInstruction = useCallback(() => {
      const lvl = progress?.level || "beginner";

      // Resolve support language (what the learner already speaks)
      const supportRaw =
        progress?.supportLang === "bilingual"
          ? "bilingual"
          : normalizeSupportLanguage(
              progress?.supportLang,
              DEFAULT_SUPPORT_LANGUAGE,
            );
      const supportLang =
        supportRaw === "bilingual"
          ? normalizeSupportLanguage(appLanguage, DEFAULT_SUPPORT_LANGUAGE)
          : supportRaw;

      const targetLang = normalizePracticeLanguage(progress?.targetLang, "es"); // practice language
      const primaryLang = supportLang; // replies must follow the learner's support language
      const focus = (progress?.helpRequest || "").slice(0, 200);
      const showTranslations =
        typeof progress?.showTranslations === "boolean"
          ? progress.showTranslations
          : true;

      const strict =
        primaryLang === "es"
          ? "Responde totalmente en español (idioma de apoyo/soporte), aunque el usuario escriba en otro idioma."
          : primaryLang === "zh"
            ? "请完全使用普通话中文作为支持语言回答，即使用户用其他语言书写。"
            : primaryLang === "ar"
              ? "رد بالكامل بالمصري/العربية المصرية كلغة الدعم، حتى لو المستخدم كتب بلغة تانية."
              : primaryLang === "en"
                ? "Respond entirely in English (the support language), even if the user writes in another language."
                : `Respond entirely in ${nameForLanguage(
                    primaryLang,
                  )} (support language), even if the user writes in another language.`;

      const levelHint = (() => {
        if (primaryLang === "es") {
          return lvl === "beginner"
            ? "Usa oraciones cortas y simples."
            : lvl === "intermediate"
              ? "Sé conciso y natural."
              : "Sé muy breve y con tono nativo.";
        }
        if (primaryLang === "pt") {
          return lvl === "beginner"
            ? "Use frases curtas e simples."
            : lvl === "intermediate"
              ? "Seja conciso e natural."
              : "Seja bem breve e com tom nativo.";
        }
        if (primaryLang === "ar") {
          return lvl === "beginner"
            ? "استخدم جمل قصيرة وبسيطة."
            : lvl === "intermediate"
              ? "خليك مختصر وطبيعي."
              : "خليك مختصر جدًا وطبيعي.";
        }
        if (primaryLang === "hi") {
          return lvl === "beginner"
            ? "छोटे और सरल वाक्य प्रयोग करें।"
            : lvl === "intermediate"
              ? "संक्षिप्त और स्वाभाविक रहें।"
              : "बहुत संक्षिप्त और स्वाभाविक रहें।";
        }
        if (primaryLang === "zh") {
          return lvl === "beginner"
            ? "使用简短、简单的句子。"
            : lvl === "intermediate"
              ? "保持简洁自然。"
              : "非常简洁，并使用自然语气。";
        }
        if (primaryLang === "en") {
          return lvl === "beginner"
            ? "Use short, simple sentences."
            : lvl === "intermediate"
              ? "Be concise and natural."
              : "Be very succinct and native-like.";
        }
        return lvl === "beginner"
          ? "Use short, simple sentences."
          : lvl === "intermediate"
            ? "Be concise and natural."
            : "Be succinct and native-like.";
      })();

      // Gloss (secondary) language: translate to the practice language when different
      const glossLang =
        showTranslations && targetLang !== primaryLang ? targetLang : null;

      const glossHuman = glossLang ? nameForLanguage(glossLang) : "";
      const supportNote =
        primaryLang === "pt"
          ? `Explique e oriente em ${nameForLanguage(
              primaryLang,
            )}. Inclua exemplos ou frases em ${nameForLanguage(
              targetLang,
            )} apenas quando ajudarem, mas mantenha a explicação em ${nameForLanguage(
              primaryLang,
            )}.`
          : primaryLang === "ar"
            ? `اشرح ووجّه بـ ${nameForLanguage(
                primaryLang,
              )}. ضيف أمثلة أو جمل بـ ${nameForLanguage(
                targetLang,
              )} بس لما تكون مفيدة، وخلي الشرح الأساسي بـ ${nameForLanguage(
                primaryLang,
              )}.`
            : primaryLang === "hi"
              ? `${nameForLanguage(
                  primaryLang,
                )} में समझाएँ और मार्गदर्शन दें। ${nameForLanguage(
                  targetLang,
                )} के उदाहरण या वाक्य केवल तभी शामिल करें जब वे मदद करें, लेकिन मुख्य व्याख्या ${nameForLanguage(
                  primaryLang,
                )} में रखें।`
              : primaryLang === "zh"
                ? `用${nameForLanguage(
                    primaryLang,
                  )}解释和指导。只有在有帮助时才加入${nameForLanguage(
                    targetLang,
                  )}的例句或短语，但主要解释必须保持${nameForLanguage(
                    primaryLang,
                  )}。`
                : `Explica y guía en ${nameForLanguage(
                    primaryLang,
                  )}. Incluye ejemplos o frases en ${nameForLanguage(
                    targetLang,
                  )} solo cuando ayuden, pero mantén la explicación en ${nameForLanguage(
                    primaryLang,
                  )}.`;

      const glossLine = glossLang
        ? primaryLang === "pt"
          ? `Depois da explicação, adicione uma única linha de exemplo ou tradução em ${glossHuman}. Coloque-a em uma nova linha que comece com "// ".`
          : primaryLang === "ar"
            ? `بعد الشرح، ضيف سطر واحد بس كمثال أو ترجمة بـ ${glossHuman}. ابدأ السطر الجديد بـ "// ".`
            : primaryLang === "hi"
              ? `व्याख्या के बाद ${glossHuman} में उदाहरण या अनुवाद की केवल एक पंक्ति जोड़ें। उसे नई पंक्ति में "// " से शुरू करें।`
              : `Después de la explicación, añade una sola línea de ejemplo o traducción en ${glossHuman}. Ponla en una nueva línea que comience con "// ".`
        : primaryLang === "pt"
          ? "Não adicione traduções extras."
          : primaryLang === "ar"
            ? "ما تضيفش ترجمات زيادة."
            : primaryLang === "hi"
              ? "अतिरिक्त अनुवाद न जोड़ें।"
              : "No añadas traducciones adicionales.";

      return [
        "You are a helpful language study buddy for quick questions.",
        strict,
        `The learner practices ${nameForLanguage(
          targetLang,
        )}; their support/UI language is ${nameForLanguage(primaryLang)}.`,
        buildAssistantLanguagePolicy({
          supportLanguageName: nameForLanguage(primaryLang),
          targetLanguageName: nameForLanguage(targetLang),
        }),
        levelHint,
        focus ? `Focus area: ${focus}.` : "",
        supportNote,
        "Keep replies ≤ 60 words.",
        glossLine,
        "Use concise Markdown when helpful (bullets, **bold**, code, tables).",
      ]
        .filter(Boolean)
        .join(" ");
    }, [progress, appLanguage, nameForLanguage]);

    useEffect(() => {
      resizeTextarea();
    }, [input, resizeTextarea]);

    useEffect(() => {
      const maxSortOrder = messages.reduce((maxOrder, message, index) => {
        const order = Number.isFinite(message?.sortOrder)
          ? message.sortOrder
          : index;
        return Math.max(maxOrder, order);
      }, -1);
      messageSortOrderRef.current = Math.max(
        messageSortOrderRef.current,
        maxSortOrder + 1,
      );
    }, [messages]);

    // Build a simple text history block (last ~6 messages) so we still have some context
    const buildHistoryBlock = useCallback(() => {
      const last = getOrderedMessages(messages).slice(-6);
      if (!last.length) return "";
      const lines = last.map((m) =>
        m.role === "user" ? `User: ${m.text}` : `Assistant: ${m.text}`,
      );
      return lines.join("\n");
    }, [messages]);

    // -- actions ---------------------------------------------------------------

    const normalizeQuestion = useCallback((raw, fallback = "") => {
      const isEventLike =
        raw &&
        typeof raw === "object" &&
        ("nativeEvent" in raw || "currentTarget" in raw || "target" in raw);

      const candidate = isEventLike ? undefined : raw;

      if (typeof candidate === "string") return candidate.trim();

      if (
        candidate &&
        typeof candidate === "object" &&
        typeof candidate.text === "string"
      ) {
        return candidate.text.trim();
      }

      if (candidate == null) {
        return typeof fallback === "string"
          ? fallback.trim()
          : String(fallback ?? "").trim();
      }

      return String(candidate).trim();
    }, []);

    // A question about one specific word or rule becomes a review note. Runs
    // after the reply, so the chat never waits for it.
    const saveQuestionForReview = async ({ question, reply, history, messageId }) => {
      const targetLang = normalizePracticeLanguage(progress?.targetLang, "es");
      const note = await captureAssistantQuestion({
        targetLang, supportLang: uiLang, question, reply, history, wordBreakdown: morphemeMode,
      });
      if (!note) return;
      updateMessageById(messageId, (m) => ({
        ...m,
        review: { noteId: note.id, targetLang },
      }));
    };

    const undoReview = async (message) => {
      const { noteId, targetLang } = message.review;
      const removed = await removeAssistantNote({ targetLang, noteId });
      updateMessageById(message.id, (m) => ({
        ...m,
        review: removed ? { removed: true } : null,
      }));
    };

    const handleSend = useCallback(
      // Only typed questions can be saved for review: voice mode sends its own
      // wording and the learner may not be looking at the chat.
      async (overrideText, { typed = true } = {}) => {
        const question = normalizeQuestion(overrideText, input);
        if (!question || sending) return;

        if (!simplemodel) {
          return toast({
            status: "error",
            title: "Gemini not initialized",
            description: "simplemodel is unavailable.",
          });
        }

        setInput("");
        stopRef.current = false;

        const instruction = morphemeMode ? "" : buildInstruction();
        const historyBlock = morphemeMode ? "" : buildHistoryBlock();

        const prompt = morphemeMode
          ? ""
          : instruction +
            "\n\n" +
            (historyBlock
              ? `Previous conversation (for context, keep answers concise):\n${historyBlock}\n\n`
              : "") +
            `User question:\n${question}`;

        const userId = crypto.randomUUID?.() || String(Date.now());
        pushMessage({ id: userId, role: "user", text: question, done: true });

        const assistantId = crypto.randomUUID?.() || String(Date.now() + 1);
        pushMessage({
          id: assistantId,
          role: "assistant",
          text: "",
          done: false,
        });

        try {
          setSending(true);

          if (morphemeMode) {
            const targetLang = normalizePracticeLanguage(
              progress?.targetLang,
              "es",
            );
            const supportLang = normalizeSupportLanguage(
              progress?.supportLang === "bilingual"
                ? appLanguage
                : progress?.supportLang,
              DEFAULT_SUPPORT_LANGUAGE,
            );
            const targetLangName = nameForLanguage(targetLang);
            const supportLangName = nameForLanguage(supportLang);
            const planPrompt = buildMorphemeTranslationPlanPrompt({
              targetLanguageName: targetLangName,
              supportLanguageName: supportLangName,
              question,
            });
            const planResp = await simplemodel.generateContent(planPrompt);
            const planText =
              (typeof planResp?.response?.text === "function"
                ? planResp.response.text()
                : planResp?.response?.text) || "";
            const translationPlan = parseMorphemeTranslationPlan(planText);

            if (
              !translationPlan.translation ||
              !translationPlan.targetText
            ) {
              throw new Error("Could not determine the morpheme translation.");
            }

            const translationPrefix = `// ${translationPlan.translation}`;
            patchLastAssistant((m) => ({
              ...m,
              text: translationPrefix,
            }));

            if (stopRef.current) {
              patchLastAssistant((m) => ({ ...m, done: true }));
              return;
            }

            const breakdownPrompt = buildMorphemeBreakdownPrompt({
              targetLanguageName: targetLangName,
              supportLanguageName: supportLangName,
              targetText: translationPlan.targetText,
            });
            const breakdownResult =
              await simplemodel.generateContentStream(breakdownPrompt);
            let breakdownText = "";

            for await (const chunk of breakdownResult.stream) {
              if (stopRef.current) break;

              const chunkText =
                typeof chunk.text === "function" ? chunk.text() : "";
              if (!chunkText) continue;

              breakdownText += chunkText;
              patchLastAssistant((m) => ({
                ...m,
                text: `${translationPrefix}\n\n${breakdownText}`,
              }));
            }

            if (!stopRef.current && !hasMorphemeBreakdown(breakdownText)) {
              const fallbackResp =
                await simplemodel.generateContent(breakdownPrompt);
              const fallbackText =
                (typeof fallbackResp?.response?.text === "function"
                  ? fallbackResp.response.text()
                  : fallbackResp?.response?.text) || "";
              if (fallbackText.trim()) breakdownText = fallbackText.trim();
            }

            const finalMorphemeText = breakdownText
              ? `${translationPrefix}\n\n${breakdownText}`
              : translationPrefix;
            patchLastAssistant((m) => ({
              ...m,
              text: finalMorphemeText,
              done: true,
            }));
            if (typed && !stopRef.current) {
              void saveQuestionForReview({ question, reply: finalMorphemeText, messageId: assistantId });
            }
            return finalMorphemeText;
          }

          // 🔥 STREAMING – same pattern as your working component
          const result = await simplemodel.generateContentStream(prompt);

          let fullText = "";

          for await (const chunk of result.stream) {
            if (stopRef.current) break;

            const chunkText =
              typeof chunk.text === "function" ? chunk.text() : "";

            if (!chunkText) continue;

            fullText += chunkText;

            // Update the assistant message every chunk
            const current = fullText;
            patchLastAssistant((m) => ({ ...m, text: current }));
          }

          // Mark as done (don't overwrite text; we've already streamed it)
          patchLastAssistant((m) => ({ ...m, done: true }));
          if (typed && !stopRef.current) {
            void saveQuestionForReview({ question, reply: fullText.trim(), history: historyBlock, messageId: assistantId });
          }
          return fullText.trim();
        } catch (e) {
          console.error("HelpChat streaming error:", e);
          patchLastAssistant((m) => ({
            ...m,
            text: m.text || helpUi.requestFailed,
            done: true,
          }));
          toast({
            status: "error",
            title: helpUi.chatErrorTitle,
            description: String(e?.message || e),
          });
        } finally {
          setSending(false);
        }
      },
      [
        appLanguage,
        buildHistoryBlock,
        buildInstruction,
        normalizeQuestion,
        nameForLanguage,
        patchLastAssistant,
        pushMessage,
        morphemeMode,
        helpUi,
        progress?.targetLang,
        saveQuestionForReview,
        sending,
        input,
        toast,
      ],
    );

    const handleStop = () => {
      stopRef.current = true;
      setSending(false);
    };

    const stopTtsPlayback = useCallback(() => {
      try {
        ttsAudioRef.current?.pause();
      } catch {
        // Ignore playback pause failures during cleanup.
      }
      if (ttsAudioRef.current) {
        try {
          ttsAudioRef.current.srcObject = null;
        } catch {
          // Ignore audio source cleanup failures.
        }
      }
      try {
        ttsPcRef.current?.close();
      } catch {
        // Ignore peer connection close failures during cleanup.
      }
      ttsAudioRef.current = null;
      ttsPcRef.current = null;
      setReplayingId(null);
      setReplayLoadingId(null);
    }, []);

    const playAssistantTts = useCallback(
      async (message) => {
        if (!message?.id || !message?.text) return;
        if (replayingId === message.id) {
          stopTtsPlayback();
          return;
        }

        stopTtsPlayback();
        setReplayingId(message.id);
        setReplayLoadingId(message.id);

        let loadingTimer = null;
        const clearLoading = () => {
          if (loadingTimer) {
            clearTimeout(loadingTimer);
            loadingTimer = null;
          }
          setReplayLoadingId((cur) => (cur === message.id ? null : cur));
        };

        loadingTimer = setTimeout(clearLoading, 1800);

        try {
          const langTag =
            TTS_LANG_TAG[progress?.targetLang] || TTS_LANG_TAG.es || "en-US";
          const player = await getTTSPlayer({
            text: message.text,
            langTag,
          });

          ttsAudioRef.current = player.audio;
          ttsPcRef.current = player.pc;

          await player.ready;
          clearLoading();
          await startTTSPlayback(player);

          let finished = false;
          const cleanup = () => {
            if (finished) return;
            if (ttsAudioRef.current && ttsAudioRef.current !== player.audio) return;
            finished = true;
            stopTtsPlayback();
          };
          player.audio.onended = cleanup;
          player.audio.onerror = cleanup;
          player.finalize?.then(cleanup, cleanup);
        } catch (error) {
          console.error("TTS playback error:", error);
          stopTtsPlayback();
        } finally {
          clearLoading();
        }
      },
      [progress?.targetLang, replayingId, stopTtsPlayback],
    );

    // -- Realtime voice chat functions -------------------------------------------

    const buildRealtimeInstructions = useCallback(() => {
      const lvl = progress?.level || "beginner";
      const targetLang = normalizePracticeLanguage(progress?.targetLang, "es");
      const supportLang = normalizeSupportLanguage(
        progress?.supportLang,
        DEFAULT_SUPPORT_LANGUAGE,
      );
      const focus = (progress?.helpRequest || "").slice(0, 200);

      const nameFor = (code) =>
        ({
          es: "Spanish",
          en: "English",
          pt: "Portuguese",
          fr: "French",
          it: "Italian",
          hi: "Hindi",
          ja: "Japanese",
          ar: "Egyptian Arabic",
          zh: "Mandarin Chinese",
          nl: "Dutch",
          nah: "Eastern Huasteca Nahuatl",
          ru: "Russian",
          de: "German",
          el: "Greek",
          pl: "Polish",
          ga: "Irish",
          yua: "Yucatec Maya",
        })[code] || code;

      const levelHint =
        lvl === "beginner"
          ? "Speak slowly, clearly, and keep sentences simple."
          : lvl === "intermediate"
            ? "Be concise and natural in the support language."
            : "Be succinct, natural, and keep it mostly in the support language.";

      return [
        "You are a helpful language study buddy for quick voice conversations.",
        `The learner is practicing ${nameFor(targetLang)}.`,
        `Their native/support language is ${nameFor(supportLang)}.`,
        buildAssistantLanguagePolicy({
          supportLanguageName: nameFor(supportLang),
          targetLanguageName: nameFor(targetLang),
        }),
        `Level: ${lvl}. ${levelHint}`,
        focus ? `Focus area: ${focus}.` : "",
        "Keep responses brief (under 30 seconds of speech).",
        "Be encouraging and helpful. Correct mistakes gently.",
        `Speak and explain mainly in ${nameFor(
          supportLang,
        )} (support language). Include ${nameFor(
          targetLang,
        )} examples or phrases when they help, but keep guidance in ${nameFor(
          supportLang,
        )}.`,
      ]
        .filter(Boolean)
        .join(" ");
    }, [progress]);

    const clearRealtimeAutoStopTimer = useCallback(() => {
      if (realtimeAutoStopTimerRef.current) {
        clearTimeout(realtimeAutoStopTimerRef.current);
        realtimeAutoStopTimerRef.current = null;
      }
    }, []);

    const scheduleRealtimeAutoStop = useCallback(() => {
      clearRealtimeAutoStopTimer();
      realtimeAutoStopTimerRef.current = setTimeout(() => {
        if (!realtimeAliveRef.current) return;
        stopRealtimeRef.current();
      }, AUTO_DISCONNECT_MS);
    }, [clearRealtimeAutoStopTimer]);

    // Closed means no billable audio is sent; Gemini finds the end of a turn.
    const setRealtimeListening = useCallback((listening) => {
      dcRef.current?.setInputAudioEnabled?.(listening);
      localRef.current?.getAudioTracks?.().forEach((track) => {
        track.enabled = listening;
      });
    }, []);

    /** What every reply must respect, as it stands right now. */
    const buildRealtimeTurnNotes = useCallback(() => {
      const targetLang = normalizePracticeLanguage(progress?.targetLang, "es");
      const supportLang = normalizeSupportLanguage(
        progress?.supportLang,
        DEFAULT_SUPPORT_LANGUAGE,
      );
      return [
        buildAssistantLanguagePolicy({
          supportLanguageName: nameForLanguage(supportLang),
          targetLanguageName: nameForLanguage(targetLang),
        }),
        `Speak and explain mainly in ${nameForLanguage(supportLang)}. Keep it under 30 seconds.`,
      ].join("\n");
    }, [nameForLanguage, progress]);

    const handleRealtimeEvent = useCallback(
      (evt) => {
        try {
          const data = JSON.parse(evt.data);
          const eventType = data.type;
          const responseId =
            data.response_id || data.response?.id || data.id || null;

          // The learner is making sound: start the 15 quiet seconds over.
          if (
            eventType === "input_audio_buffer.local_speech_started" ||
            eventType === "input_audio_buffer.local_speech_active"
          ) {
            scheduleRealtimeAutoStop();
            return;
          }

          if (eventType === "session.closed") {
            stopRealtimeRef.current();
            return;
          }

          if (
            eventType === "input_audio_buffer.speech_stopped" ||
            eventType === "input_audio_buffer.committed"
          ) {
            clearRealtimeAutoStopTimer();
            ensurePendingRealtimeTurn();
            setRealtimeListening(false);
            if (realtimeAliveRef.current) {
              realtimeAutoStopTimerRef.current = setTimeout(() => {
                if (!realtimeAliveRef.current) return;
                stopRealtimeRef.current();
              }, 25000);
            }
            return;
          }

          if (eventType === "response.created") {
            clearRealtimeAutoStopTimer();
            const turn = findRealtimeTurnForResponse(responseId);
            currentAssistantIdRef.current = ensureRealtimeAssistantMessage(
              turn,
              responseId,
            );
            setRealtimeListening(false);
            if (realtimeAliveRef.current) {
              realtimeAutoStopTimerRef.current = setTimeout(() => {
                if (!realtimeAliveRef.current) return;
                stopRealtimeRef.current();
              }, 45000);
            }
            return;
          }

          // The reply has been heard in full, or never came
          if (eventType === "output_audio_buffer.stopped") {
            setRealtimeListening(true);
            if (realtimeAliveRef.current) scheduleRealtimeAutoStop();
            return;
          }

          // Handle transcription of user speech
          if (
            eventType ===
              "conversation.item.input_audio_transcription.completed" ||
            eventType === "input_audio_transcription.completed"
          ) {
            const text = data.transcript?.trim();
            if (text && data.continues && lastUserMessageIdRef.current) {
              // The end of a sentence can arrive after its reply was requested.
              // It is one turn: finish that bubble instead of adding another.
              updateMessageById(lastUserMessageIdRef.current, (message) => ({
                ...message,
                text: `${message.text || ""} ${text}`.trim(),
              }));
              return;
            }
            if (!text) {
              // Misheard: the reply still comes, but there are no words to show.
              findRealtimeTurnAwaitingTranscript().userDone = true;
              pruneCompletedRealtimeTurns();
              return;
            }
            if (text) {
              const turn = findRealtimeTurnAwaitingTranscript();
              turn.userDone = true;

              if (turn.userMessageId) {
                updateMessageById(turn.userMessageId, (message) => ({
                  ...message,
                  text,
                  done: true,
                }));
              } else {
                const userId = crypto.randomUUID?.() || String(Date.now());
                turn.userMessageId = userId;
                pushMessage({
                  id: userId,
                  role: "user",
                  text,
                  done: true,
                  sortOrder: turn.userSortOrder,
                });
              }

              lastUserMessageIdRef.current = turn.userMessageId;
              pruneCompletedRealtimeTurns();
            }
            return;
          }

          // Handle assistant response transcript
          if (
            eventType === "response.audio_transcript.delta" ||
            eventType === "response.output_audio_transcript.delta" ||
            eventType === "response.output_text.delta" ||
            eventType === "response.text.delta"
          ) {
            const delta = data.delta || "";
            const turn = findRealtimeTurnForResponse(responseId);
            const assistantMessageId =
              realtimeResponseToMessageRef.current.get(responseId) ||
              ensureRealtimeAssistantMessage(turn, responseId);

            currentAssistantIdRef.current = assistantMessageId;
            updateMessageById(assistantMessageId, (message) => ({
              ...message,
              text: `${message.text || ""}${delta}`,
              done: false,
            }));
            return;
          }

          if (
            eventType === "response.audio_transcript.done" ||
            eventType === "response.output_audio_transcript.done" ||
            eventType === "response.output_text.done" ||
            eventType === "response.text.done"
          ) {
            const turn = responseId
              ? realtimeTurnQueueRef.current.find(
                  (candidate) => candidate.responseId === responseId,
                )
              : null;
            const assistantMessageId =
              realtimeResponseToMessageRef.current.get(responseId) ||
              currentAssistantIdRef.current;

            if (assistantMessageId) {
              updateMessageById(assistantMessageId, (message) => ({
                ...message,
                done: true,
              }));
            }

            if (turn) {
              turn.assistantDone = true;
            }
            currentAssistantIdRef.current = null;
            pruneCompletedRealtimeTurns();
            return;
          }

          if (
            eventType === "response.done" ||
            eventType === "response.completed" ||
            eventType === "response.canceled"
          ) {
            const turn = responseId
              ? realtimeTurnQueueRef.current.find(
                  (candidate) => candidate.responseId === responseId,
                )
              : null;
            const assistantMessageId =
              realtimeResponseToMessageRef.current.get(responseId);
            if (assistantMessageId) {
              updateMessageById(assistantMessageId, (message) => ({
                ...message,
                done: true,
              }));
            }
            if (turn) {
              turn.assistantDone = true;
            } else if (eventType === "response.canceled") {
              // Gemini never answered: don't pair the next reply with this turn.
              realtimeTurnQueueRef.current = realtimeTurnQueueRef.current.filter(
                (candidate) => candidate.responseId,
              );
            }
            currentAssistantIdRef.current = null;
            pruneCompletedRealtimeTurns();
          }
        } catch (e) {
          console.warn("Realtime event parse error:", e);
        }
      },
      [
        clearRealtimeAutoStopTimer,
        setRealtimeListening,
        ensurePendingRealtimeTurn,
        ensureRealtimeAssistantMessage,
        findRealtimeTurnAwaitingTranscript,
        findRealtimeTurnForResponse,
        scheduleRealtimeAutoStop,
      ],
    );

    // The call keeps one listener, so it must always reach this render's handler.
    const handleRealtimeEventRef = useRef(handleRealtimeEvent);
    handleRealtimeEventRef.current = handleRealtimeEvent;

    const startRealtime = useCallback(async () => {
      clearRealtimeAutoStopTimer();
      currentAssistantIdRef.current = null;
      realtimeTurnQueueRef.current = [];
      realtimeResponseToMessageRef.current.clear();
      lastUserMessageIdRef.current = null;
      const attempt = new AbortController();
      realtimeAttemptRef.current = attempt;
      setRealtimeStatus("connecting");
      try {
        const targetLang = normalizePracticeLanguage(progress?.targetLang, "es");
        const supportLang = normalizeSupportLanguage(
          progress?.supportLang,
          DEFAULT_SUPPORT_LANGUAGE,
        );
        const call = await openGeminiCall({
          signal: attempt.signal,
          audioElement: audioRef.current,
          instructions: buildRealtimeInstructions(),
          turnNotes: buildRealtimeTurnNotes,
          locales: [LANGUAGE_LOCALES[supportLang], LANGUAGE_LOCALES[targetLang]],
          // The learner's own Tutor voice, also where only languages are passed
          ...resolveConversationVoices(
            useUserStore.getState().user?.progress,
            targetLang,
          ),
          realtimeInputConfig: buildThinkingPauseInputConfig(THINKING_PAUSE_MS),
          volume: useSoundSettings.getState().tutorVolume,
          onEvent: (event) => {
            if (realtimeAttemptRef.current === attempt) {
              handleRealtimeEventRef.current(event);
            }
          },
        });
        if (realtimeAttemptRef.current !== attempt) {
          await call.close();
          return;
        }
        dcRef.current = call;
        localRef.current = call.mediaStream;

        setRealtimeStatus("connected");
        setRealtimeStream(call.mediaStream);
        realtimeAliveRef.current = true;
        scheduleRealtimeAutoStop();
      } catch (e) {
        // Hung up while it was still connecting
        if (realtimeAttemptRef.current !== attempt) return;
        realtimeAttemptRef.current = null;
        console.error("Realtime connection error:", e);
        clearRealtimeAutoStopTimer();
        setRealtimeStatus("disconnected");
        setRealtimeStream(null);
        // A blocked/missing mic already opened the mic-help modal.
        if (!getReportedMicIssue(e)) {
          toast({
            status: "error",
            title: helpUi.connectionErrorTitle,
            description: e?.message || String(e),
          });
        }
      }
    }, [
      buildRealtimeInstructions,
      buildRealtimeTurnNotes,
      clearRealtimeAutoStopTimer,
      progress,
      scheduleRealtimeAutoStop,
      helpUi,
      toast,
    ]);

    const stopRealtime = useCallback(() => {
      clearRealtimeAutoStopTimer();
      realtimeAliveRef.current = false;
      setRealtimeStream(null);
      currentAssistantIdRef.current = null;
      realtimeTurnQueueRef.current = [];
      realtimeResponseToMessageRef.current.clear();

      // Closes the call and its microphone, also while still connecting
      realtimeAttemptRef.current?.abort();
      realtimeAttemptRef.current = null;
      localRef.current = null;
      dcRef.current = null;

      setRealtimeStatus("disconnected");
    }, [clearRealtimeAutoStopTimer]);

    useEffect(() => {
      stopRealtimeRef.current = stopRealtime;
    }, [stopRealtime]);

    const toggleRealtime = useCallback(() => {
      if (realtimeStatus === "connected") {
        stopRealtime();
      } else if (realtimeStatus === "disconnected") {
        startRealtime();
      }
    }, [realtimeStatus, startRealtime, stopRealtime]);

    // Clean up realtime on unmount or modal close
    useEffect(() => {
      return () => {
        if (realtimeAttemptRef.current) {
          stopRealtime();
        }
      };
    }, [stopRealtime]);

    // Disconnect realtime when modal closes
    useEffect(() => {
      if (!isOpen && realtimeAttemptRef.current) {
        stopRealtime();
      }
    }, [isOpen, stopRealtime]);

    // Disconnect realtime when user tabs out
    useEffect(() => {
      const handleVisibilityChange = () => {
        if (document.hidden && realtimeAliveRef.current) {
          stopRealtime();
        }
      };
      document.addEventListener("visibilitychange", handleVisibilityChange);
      return () => {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      };
    }, [stopRealtime]);

    useEffect(() => {
      if (!isOpen && replayingId) {
        stopTtsPlayback();
      }
    }, [isOpen, replayingId, stopTtsPlayback]);

    useEffect(() => {
      return () => {
        stopTtsPlayback();
      };
    }, [stopTtsPlayback]);

    const openAndSend = useCallback(
      (text) => {
        const payload = normalizeQuestion(text);
        if (!payload) return Promise.resolve("");
        onOpen();
        setInput(payload);
        return new Promise((resolve) => {
          setTimeout(async () => {
            try {
              const reply = await handleSend(payload, { typed: false });
              resolve(typeof reply === "string" ? reply : "");
            } catch {
              resolve("");
            }
          }, 0);
        });
      },
      [handleSend, normalizeQuestion, onOpen],
    );

    useImperativeHandle(
      ref,
      () => ({
        open: onOpen,
        openAndSend,
      }),
      [openAndSend, onOpen],
    );

    const scrollToBottom = useCallback(() => {
      const el = scrollRef.current;
      if (!el) return;

      const doScroll = () => {
        el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      };

      if (typeof window !== "undefined" && window?.requestAnimationFrame) {
        window.requestAnimationFrame(doScroll);
      } else {
        doScroll();
      }
    }, []);

    useEffect(() => {
      if (isOpen) {
        scrollToBottom();
        const timer = setTimeout(scrollToBottom, 150);
        return () => clearTimeout(timer);
      }
    }, [isOpen, scrollToBottom]);

    useEffect(() => {
      if (isOpen && messages.length > 0) {
        scrollToBottom();
      }
    }, [isOpen, messages, scrollToBottom]);

    // -- UI --------------------------------------------------------------------

    // Responsive: detect if desktop (md and up)
    const isDesktop = useBreakpointValue({ base: false, md: true });
    const orderedMessages = getOrderedMessages(messages);
    const hasMessages = orderedMessages.length > 0;
    const composerBg = isLightTheme ? APP_SURFACE_ELEVATED : "gray.800";
    const composerBorderColor = isLightTheme ? APP_BORDER : "gray.700";
    const composerTextColor = isLightTheme ? APP_TEXT_PRIMARY : "gray.100";
    const composerPlaceholderColor = isLightTheme ? APP_TEXT_MUTED : "gray.500";
    const sendButtonBg = isLightTheme ? "#0f766e" : "white";
    const sendButtonColor = isLightTheme ? "#fffaf3" : "gray.900";
    const sendButtonHoverBg = isLightTheme ? "#115e59" : "gray.200";
    const sendButtonShadow = isLightTheme
      ? "0px 4px 0px #0b5d57"
      : "0px 4px 0px darkgray";
    const sendButtonDisabledBg = isLightTheme
      ? "rgba(15, 118, 110, 0.18)"
      : "#e5e7eb";
    const sendButtonDisabledColor = isLightTheme
      ? "rgba(15, 118, 110, 0.54)"
      : "#6b7280";
    const userBubbleBg = isLightTheme ? "#6c5842" : "gray.700";
    const userBubbleColor = isLightTheme ? "#fffaf3" : "white";
    const userBubbleShadow = isLightTheme
      ? "0 10px 20px rgba(111, 86, 54, 0.14)"
      : "none";

    // Sidebar content - shared between desktop sidebar and mobile drawer
    const SidebarContent = (
      <VStack spacing={4} align="stretch" h="100%">
        {/* Saved Chats */}
        <Box flex="1" overflowY="auto">
          <Text fontWeight="bold" mb={2} fontSize="xs" color="gray.500">
            {helpUi.yourChats}
          </Text>
          <VStack spacing={1} align="stretch">
            {savedChats.length === 0 ? (
              <Text fontSize="xs" color="gray.600" textAlign="center" py={4}>
                {helpUi.noSavedChats}
              </Text>
            ) : (
              savedChats.map((chat) => {
                const langColor =
                  LANG_COLORS[chat.targetLang] || LANG_COLORS.es;
                return (
                  <Box
                    key={chat.id}
                    px={2}
                    py={2}
                    rounded="md"
                    cursor="pointer"
                    _hover={{ bg: "gray.800" }}
                    onClick={() => {
                      playSound(selectSound);
                      loadSavedChat(chat);
                    }}
                    fontSize="sm"
                  >
                    <HStack justify="space-between" spacing={2}>
                      <HStack flex="1" spacing={2} minW={0}>
                        <Badge
                          bg={langColor.bg}
                          color="white"
                          fontSize="9px"
                          px={1.5}
                          py={0.5}
                          rounded="sm"
                          flexShrink={0}
                        >
                          {langColor.label}
                        </Badge>
                        <Text noOfLines={1} flex="1">
                          {chat.title}
                        </Text>
                      </HStack>
                      <IconButton
                        aria-label={helpUi.delete}
                        icon={<FaTrash size={10} />}
                        size="xs"
                        variant="ghost"
                        colorScheme="red"
                        opacity={0.5}
                        _hover={{ opacity: 1 }}
                        onClick={(e) => {
                          playSound(clickSound);
                          deleteSavedChat(chat.id, e);
                        }}
                      />
                    </HStack>
                  </Box>
                );
              })
            )}
          </VStack>
        </Box>

        <Divider borderColor="gray.700" />

        {/* Morpheme Mode Toggle - at bottom */}
        <Box
          bg="gray.800"
          p={3}
          rounded="lg"
          border="1px solid"
          borderColor="gray.700"
        >
          <FormControl display="flex" alignItems="center">
            <FormLabel htmlFor="morpheme-mode-sidebar" mb={0} flex="1">
              <VStack align="start" spacing={0}>
                <Text fontWeight="medium" fontSize="sm">
                  {helpUi.morphemeMode}
                </Text>
                <Text fontSize="xs" color="gray.500">
                  {helpUi.breakDownWords}
                </Text>
              </VStack>
            </FormLabel>
            <Switch
              id="morpheme-mode-sidebar"
              colorScheme="purple"
              size="sm"
              isChecked={morphemeMode}
              onChange={(e) => {
                playSound(submitActionSound);
                toggleMorphemeMode(e);
              }}
            />
          </FormControl>
        </Box>

        {/* New Chat Button - at bottom */}
        <Button
          leftIcon={<FaPlus />}
          variant="outline"
          colorScheme="gray"
          size="sm"
          onClick={() => {
            playSound(selectSound);
            startNewChat();
          }}
          w="100%"
          borderColor="gray.600"
          _hover={{ bg: "gray.800" }}
          marginBottom={6}
          padding={8}
        >
          {helpUi.newChat}
        </Button>
      </VStack>
    );

    return (
      <>
        {/* Floating button */}
        {showFloatingTrigger && (
          <Tooltip label={helpUi.help}>
            <IconButton
              aria-label={helpUi.help}
              icon={<MdOutlineSupportAgent size={20} />}
              rounded="xl"
              bg="white"
              color="blue"
              boxShadow="0 4px 0 blue"
              _hover={{
                bg: "rgba(255, 255, 255, 0.92)",
                color: "blue.500",
                boxShadow: "0 4px 0 rgba(255, 255, 255, 0.36)",
              }}
              _active={{
                bg: "rgba(255, 255, 255, 0.78)",
                color: "blue.600",
                boxShadow: "none",
                transform: "translateY(4px)",
              }}
              size="lg"
              position="fixed"
              bottom={{ base: "4", md: "4" }}
              right="20px"
              zIndex={50}
              onClick={() => {
                playSound(selectSound);
                onOpen();
              }}
            />
          </Tooltip>
        )}

        {/* Help chat bottom drawer */}
        <Drawer isOpen={isOpen} onClose={onClose} placement="bottom">
          {/* <DrawerOverlay
            {...chatSwipeDismiss.overlayProps}
            motionProps={nativeOverlayMotionProps}
            bg="blackAlpha.600"
          /> */}
          <DrawerContent
            {...chatSwipeDismiss.drawerContentProps}
            motionProps={nativeAnchoredDrawerMotionProps}
            bg="gray.900"
            color="gray.100"
            borderTopRadius="24px"
            h="90vh"
            m={0}
            overflow="hidden"
            sx={{
              "@supports (height: 100dvh)": {
                height: "90dvh",
              },
            }}
          >
            <BottomDrawerDragHandle isDragging={chatSwipeDismiss.isDragging} />

            {/* Main layout: Sidebar + Chat Area */}
            <Flex flex="1" minH="0">
              {/* Desktop Sidebar - always visible on md+ */}
              {isDesktop && (
                <Box
                  w="260px"
                  h="100%"
                  bg="gray.900"
                  borderRight="1px solid"
                  borderColor="gray.800"
                  p={3}
                  flexShrink={0}
                >
                  {SidebarContent}
                </Box>
              )}

              {/* Chat Area */}
              <Flex
                flex="1"
                direction="column"
                minH="0"
                h="100%"
                overflow="hidden"
              >
                {/* Header */}
                <HStack
                  px={4}
                  py={3}
                  borderBottom="1px solid"
                  borderColor="gray.800"
                  justify="space-between"
                >
                  <HStack spacing={3}>
                    {/* Mobile menu button */}
                    {!isDesktop && (
                      <IconButton
                        aria-label={helpUi.menu}
                        icon={<FaBars />}
                        variant="ghost"
                        colorScheme="gray"
                        onClick={() => {
                          playSound(clickSound);
                          drawerDisclosure.onOpen();
                        }}
                        size="sm"
                      />
                    )}
                    {morphemeMode && (
                      <Badge colorScheme="purple" fontSize="xs">
                        {helpUi.morphemes}
                      </Badge>
                    )}
                  </HStack>
                  <HStack spacing={2}>
                    <Button
                      leftIcon={<FaSave />}
                      variant="ghost"
                      colorScheme="gray"
                      onClick={() => {
                        playSound(submitActionSound);
                        saveCurrentChat();
                      }}
                      size="sm"
                      isDisabled={messages.length === 0}
                    >
                      {helpUi.saveChat}
                    </Button>
                    <DrawerCloseButton
                      position="static"
                      size="md"
                      border="1px solid white"
                      padding={2}
                      borderRadius="50%"
                      mr={2}
                    />
                  </HStack>
                </HStack>

                {/* Chat content area */}
                {!hasMessages ? (
                  /* Empty state - centered input */
                  <Flex
                    flex="1"
                    direction="column"
                    align="center"
                    justify="center"
                    px={4}
                  >
                    <VStack spacing={6} w="100%" maxW="600px">
                      <Text
                        fontSize={{ base: "xl", md: "2xl" }}
                        fontWeight="medium"
                        textAlign="center"
                      >
                        {helpUi.emptyPrompt}
                      </Text>
                      {/* Centered input bar */}
                      <Box w="100%" maxW="600px" mx="auto" px={4}>
                        <Box
                          bg={composerBg}
                          border="1px solid"
                          borderColor={composerBorderColor}
                          rounded="2xl"
                          p={2}
                        >
                          <HStack spacing={2} align="flex-end">
                            <IconButton
                              aria-label={
                                realtimeStatus === "connected"
                                  ? helpUi.stopVoiceChat
                                  : helpUi.startVoiceChat
                              }
                              icon={
                                realtimeStatus === "connected" ? (
                                  <VoiceWaveIcon
                                    stream={realtimeStream}
                                    size={14}
                                    color="currentColor"
                                  />
                                ) : realtimeStatus === "connecting" ? (
                                  <Spinner size="xs" thickness="2px" />
                                ) : (
                                  <FaMicrophone />
                                )
                              }
                              onClick={() => {
                                playSound(submitActionSound);
                                toggleRealtime();
                              }}
                              isDisabled={
                                realtimeStatus === "connecting" || sending
                              }
                              colorScheme={
                                realtimeStatus === "connected" ? "teal" : "gray"
                              }
                              variant={
                                realtimeStatus === "connected"
                                  ? "solid"
                                  : "ghost"
                              }
                              size="sm"
                              rounded="full"
                            />
                            <Textarea
                              ref={inputRef}
                              value={input}
                              onChange={(e) => setInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                  e.preventDefault();
                                  if (
                                    !sending &&
                                    realtimeStatus !== "connected"
                                  ) {
                                    playSound(submitActionSound);
                                    handleSend();
                                  }
                                }
                              }}
                              bg="transparent"
                              border="none"
                              color={composerTextColor}
                              _focus={{ boxShadow: "none", border: "none" }}
                              // _placeholder={{ color: composerPlaceholderColor }}
                              resize="none"
                              minH="40px"
                              maxH="140px"
                              rows={1}
                              flex="1"
                              overflowY="hidden"
                              isDisabled={realtimeStatus === "connected"}
                              // placeholder={helpUi.askPlaceholder}
                              fontSize="16px"
                              sx={{
                                scrollbarWidth: "thin",
                                scrollbarColor: "#60a5fa #0b1220",
                                "&::-webkit-scrollbar": {
                                  width: "8px",
                                },
                                "&::-webkit-scrollbar-corner": {
                                  background: "#0b1220",
                                },
                                "&::-webkit-scrollbar-thumb": {
                                  background:
                                    "linear-gradient(180deg, #60a5fa, #2563eb)",
                                  borderRadius: "8px",
                                  border: "2px solid #0b1220",
                                },
                                "&::-webkit-scrollbar-track": {
                                  background: "#0b1220",
                                  borderRadius: "8px",
                                },
                              }}
                            />
                            {sending ? (
                              <IconButton
                                aria-label={helpUi.stop}
                                onClick={() => {
                                  playSound(clickSound);
                                  handleStop();
                                }}
                                colorScheme="gray"
                                variant="solid"
                                bg="var(--app-surface-muted, rgba(255, 255, 255, 0.08))"
                                color="var(--app-text-primary, inherit)"
                                border="1px solid"
                                borderColor="var(--app-border, rgba(255, 255, 255, 0.12))"
                                _hover={{
                                  bg: "var(--app-surface-hover, rgba(255, 255, 255, 0.14))",
                                }}
                                icon={
                                  <Box
                                    as="span"
                                    w="10px"
                                    h="10px"
                                    bg="currentColor"
                                    borderRadius="2px"
                                  />
                                }
                                size="sm"
                                rounded="full"
                              />
                            ) : (
                              <IconButton
                                aria-label={helpUi.send}
                                onClick={() => {
                                  playSound(submitActionSound);
                                  handleSend();
                                }}
                                bg={sendButtonBg}
                                color={sendButtonColor}
                                icon={<FiSend />}
                                size="sm"
                                rounded="full"
                                boxShadow={sendButtonShadow}
                                isDisabled={
                                  !input.trim() ||
                                  realtimeStatus === "connected"
                                }
                                _hover={{ bg: sendButtonHoverBg }}
                                _disabled={{
                                  opacity: 1,
                                  bg: sendButtonDisabledBg,
                                  color: sendButtonDisabledColor,
                                  boxShadow: "none",
                                }}
                              />
                            )}
                          </HStack>
                        </Box>
                      </Box>
                    </VStack>
                  </Flex>
                ) : (
                  /* Chat active - messages + bottom input */
                  <>
                    {/* Messages area */}
                    <Box
                      flex="1"
                      overflowY="auto"
                      ref={scrollRef}
                      px={{ base: 4, md: 8 }}
                      py={4}
                      sx={{
                        scrollbarWidth: "thin",
                        scrollbarColor: "gray.700 transparent",
                      }}
                    >
                      <VStack
                        spacing={6}
                        align="stretch"
                        maxW="768px"
                        mx="auto"
                      >
                        {orderedMessages.map((m) => {
                          const { main, gloss } = splitMainAndGloss(m.text);
                          return m.role === "user" ? (
                            <Flex key={m.id} justify="flex-end">
                              <Box
                                bg={userBubbleBg}
                                color={userBubbleColor}
                                px={4}
                                py={3}
                                borderRadius="40px"
                                style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
                                maxW="80%"
                                boxShadow={userBubbleShadow}
                              >
                                <Markdown>{m.text}</Markdown>
                              </Box>
                            </Flex>
                          ) : (
                            <Flex
                              key={m.id}
                              justify="flex-start"
                              align="flex-start"
                            >
                              <Box maxW="100%" w="100%">
                                <HStack align="flex-start" spacing={3}>
                                  <IconButton
                                    aria-label={helpUi.play}
                                    icon={
                                      replayLoadingId === m.id ? (
                                        <Spinner size="xs" />
                                      ) : (
                                        <RiVolumeUpLine size={14} />
                                      )
                                    }
                                    size="xs"
                                    variant="ghost"
                                    colorScheme="gray"
                                    onClick={() => {
                                      playSound(clickSound);
                                      playAssistantTts(m);
                                    }}
                                    isDisabled={!m.text}
                                    mt={1}
                                  />
                                  <Box flex="1">
                                    {!m.done && !main ? (
                                      <Box py={1}>
                                        <AnimatedEllipsis
                                          justify="flex-start"
                                          color={
                                            isLightTheme ? "black" : "white"
                                          }
                                          ariaLabel={
                                            helpUi?.loading || "Loading"
                                          }
                                        />
                                      </Box>
                                    ) : null}
                                    <Markdown>{main}</Markdown>
                                    {!!gloss && (
                                      <Box
                                        opacity={0.7}
                                        fontSize="sm"
                                        mt={2}
                                        pl={3}
                                        borderLeft="2px solid"
                                        borderColor="gray.700"
                                      >
                                        <Markdown>{gloss}</Markdown>
                                      </Box>
                                    )}
                                    {m.review ? (
                                      <HStack
                                        role="status"
                                        spacing={2}
                                        mt={2}
                                        fontSize="xs"
                                        color={isLightTheme ? APP_TEXT_MUTED : "gray.400"}
                                      >
                                        <Text>
                                          {memoryCopy(
                                            uiLang,
                                            m.review.removed
                                              ? ASSISTANT_REVIEW_COPY.removed
                                              : ASSISTANT_REVIEW_COPY.saved,
                                          )}
                                        </Text>
                                        {m.review.removed ? null : (
                                          <Button
                                            size="xs"
                                            variant="ghost"
                                            colorScheme="gray"
                                            textDecoration="underline"
                                            onClick={() => {
                                              playSound(clickSound);
                                              void undoReview(m);
                                            }}
                                          >
                                            {memoryCopy(uiLang, ASSISTANT_REVIEW_COPY.undo)}
                                          </Button>
                                        )}
                                      </HStack>
                                    ) : null}
                                  </Box>
                                </HStack>
                              </Box>
                            </Flex>
                          );
                        })}
                      </VStack>
                    </Box>

                    {/* Bottom input bar */}
                    <Box py={4} borderTop="1px solid" borderColor="gray.800">
                      <Box
                        w="100%"
                        maxW="768px"
                        mx="auto"
                        px={{ base: 4, md: 8 }}
                      >
                        <Box
                          bg={composerBg}
                          border="1px solid"
                          borderColor={composerBorderColor}
                          rounded="2xl"
                          p={2}
                        >
                          <HStack spacing={2} align="flex-end">
                            <IconButton
                              aria-label={
                                realtimeStatus === "connected"
                                  ? helpUi.stopVoiceChat
                                  : helpUi.startVoiceChat
                              }
                              icon={
                                realtimeStatus === "connected" ? (
                                  <VoiceWaveIcon
                                    stream={realtimeStream}
                                    size={14}
                                    color="currentColor"
                                  />
                                ) : realtimeStatus === "connecting" ? (
                                  <Spinner size="xs" thickness="2px" />
                                ) : (
                                  <FaMicrophone />
                                )
                              }
                              onClick={() => {
                                playSound(submitActionSound);
                                toggleRealtime();
                              }}
                              isDisabled={
                                realtimeStatus === "connecting" || sending
                              }
                              colorScheme={
                                realtimeStatus === "connected" ? "teal" : "gray"
                              }
                              variant={
                                realtimeStatus === "connected"
                                  ? "solid"
                                  : "ghost"
                              }
                              size="sm"
                              rounded="full"
                            />
                            <Textarea
                              ref={inputRef}
                              value={input}
                              onChange={(e) => setInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                  e.preventDefault();
                                  if (
                                    !sending &&
                                    realtimeStatus !== "connected"
                                  ) {
                                    playSound(submitActionSound);
                                    handleSend();
                                  }
                                }
                              }}
                              bg="transparent"
                              border="none"
                              color={composerTextColor}
                              _focus={{ boxShadow: "none", border: "none" }}
                              // _placeholder={{ color: composerPlaceholderColor }}
                              resize="none"
                              minH="40px"
                              maxH="140px"
                              rows={1}
                              flex="1"
                              overflowY="hidden"
                              isDisabled={realtimeStatus === "connected"}
                              // placeholder={helpUi.askPlaceholder}
                              fontSize="16px"
                              sx={{
                                scrollbarWidth: "thin",
                                scrollbarColor: "#60a5fa #0b1220",
                                "&::-webkit-scrollbar": {
                                  width: "8px",
                                },
                                "&::-webkit-scrollbar-corner": {
                                  background: "#0b1220",
                                },
                                "&::-webkit-scrollbar-thumb": {
                                  background:
                                    "linear-gradient(180deg, #60a5fa, #2563eb)",
                                  borderRadius: "8px",
                                  border: "2px solid #0b1220",
                                },
                                "&::-webkit-scrollbar-track": {
                                  background: "#0b1220",
                                  borderRadius: "8px",
                                },
                              }}
                            />
                            {sending ? (
                              <IconButton
                                aria-label={helpUi.stop}
                                onClick={() => {
                                  playSound(clickSound);
                                  handleStop();
                                }}
                                colorScheme="gray"
                                variant="solid"
                                bg="var(--app-surface-muted, rgba(255, 255, 255, 0.08))"
                                color="var(--app-text-primary, inherit)"
                                border="1px solid"
                                borderColor="var(--app-border, rgba(255, 255, 255, 0.12))"
                                _hover={{
                                  bg: "var(--app-surface-hover, rgba(255, 255, 255, 0.14))",
                                }}
                                icon={
                                  <Box
                                    as="span"
                                    w="10px"
                                    h="10px"
                                    bg="currentColor"
                                    borderRadius="2px"
                                  />
                                }
                                size="sm"
                                rounded="full"
                              />
                            ) : (
                              <IconButton
                                aria-label={helpUi.send}
                                onClick={() => {
                                  playSound(submitActionSound);
                                  handleSend();
                                }}
                                bg={sendButtonBg}
                                color={sendButtonColor}
                                icon={<FiSend />}
                                size="sm"
                                rounded="full"
                                boxShadow={sendButtonShadow}
                                isDisabled={
                                  !input.trim() ||
                                  realtimeStatus === "connected"
                                }
                                _hover={{ bg: sendButtonHoverBg }}
                                _disabled={{
                                  opacity: 1,
                                  bg: sendButtonDisabledBg,
                                  color: sendButtonDisabledColor,
                                  boxShadow: "none",
                                }}
                              />
                            )}
                          </HStack>
                        </Box>
                      </Box>
                    </Box>
                  </>
                )}

                {/* Hidden audio element for realtime playback */}
                <audio ref={audioRef} style={{ display: "none" }} />
              </Flex>
            </Flex>
          </DrawerContent>
        </Drawer>

        {/* Mobile Drawer Menu */}
        {!isDesktop && (
          <Drawer
            isOpen={drawerDisclosure.isOpen}
            placement="left"
            onClose={drawerDisclosure.onClose}
          >
            {/* <DrawerOverlay motionProps={nativeOverlayMotionProps} /> */}
            <DrawerContent
              motionProps={nativeAnchoredDrawerMotionProps}
              bg="gray.900"
              color="gray.100"
              maxW="280px"
            >
              <DrawerHeader
                borderBottomWidth="1px"
                borderColor="gray.800"
                py={3}
              >
                <Text fontSize="sm">{helpUi.menu}</Text>
              </DrawerHeader>
              <DrawerBody p={3}>{SidebarContent}</DrawerBody>
            </DrawerContent>
          </Drawer>
        )}
      </>
    );
  },
);

export default HelpChatFab;
