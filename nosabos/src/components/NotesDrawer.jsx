// src/components/NotesDrawer.jsx
import React, { useEffect, useMemo, useState, useRef } from "react";
import {
  Accordion,
  AccordionButton,
    AccordionItem,
  AccordionPanel,
  Badge,
  Box,
  Button,
  Drawer,
  DrawerBody,
    DrawerContent,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  HStack,
  IconButton,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Text,
  VStack,
} from "@chakra-ui/react";
import { DrawerCloseButton, AccordionIcon } from "../paperIcons/chakra";
import { RemoveScroll } from "react-remove-scroll";
import { RiDeleteBinLine, RiVolumeUpLine, RiStopLine, FiCheck, FiX } from "../paperIcons";
import useNotesStore from "../hooks/useNotesStore";
import useSoundSettings from "../hooks/useSoundSettings";
import { selectSound } from "../constants/sounds";
import { getTTSPlayer, TTS_LANG_TAG } from "../utils/tts";
import useSpeechReady from "../hooks/useSpeechReady";
import useHandsFreeVoiceStore from "../hooks/useHandsFreeVoiceStore";
import BottomDrawerDragHandle from "./BottomDrawerDragHandle";
import useBottomDrawerSwipeDismiss from "../hooks/useBottomDrawerSwipeDismiss";
import useEscapeToClose from "../hooks/useEscapeToClose";
import VoiceOrb from "./VoiceOrbNext";
import { useThemeStore } from "../useThemeStore";
import {
  DEFAULT_SUPPORT_LANGUAGE,
  getLanguageLocale,
  normalizeSupportLanguage,
} from "../constants/languages";
import { nativeAnchoredDrawerMotionProps } from "../utils/modalMotion";
import CompanionMemoryList from "./CompanionMemoryList";
import MemoryGoals from "./MemoryGoals";
import VoiceJourney from "./VoiceJourney";
import useUserStore from "../hooks/useUserStore";
import { journeyCopy } from "../utils/voiceJourneyCopy";
import {
  MEMORY_DRAWER_COPY,
  memoryCopy,
} from "../utils/companionMemoryCopy";

const APP_SURFACE = "var(--app-surface)";
const APP_SURFACE_ELEVATED = "var(--app-surface-elevated)";
const APP_SURFACE_MUTED = "var(--app-surface-muted)";
const APP_BORDER = "var(--app-border)";
const APP_TEXT_PRIMARY = "var(--app-text-primary)";
const APP_TEXT_SECONDARY = "var(--app-text-secondary)";
const APP_TEXT_MUTED = "var(--app-text-muted)";
const APP_SHADOW = "var(--app-shadow-soft)";

// CEFR levels in order
const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

// CEFR level colors
const CEFR_COLORS = {
  A1: "#3B82F6",
  A2: "#22C55E",
  B1: "#EAB308",
  B2: "#F97316",
  C1: "#EF4444",
  C2: "#A855F7",
};
const CEFR_TEXT_COLORS = {
  A1: "white",
  A2: "#083344",
  B1: "#3b2f13",
  B2: "#431407",
  C1: "white",
  C2: "white",
};

// Module type labels
const MODULE_LABELS = {
  flashcard: {
    en: "Flashcard",
    es: "Tarjeta",
    pt: "Cartão",
    it: "Scheda",
    fr: "Carte",
    ja: "フラッシュカード",
    hi: "फ्लैशकार्ड",
    ar: "بطاقة",
    zh: "抽认卡",
    de: "Karte",
  },
  vocabulary: {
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
  grammar: {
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
};

// Tab styling copied from the Settings drawer's Settings/Account tabs: quiet
// label, animated gradient underline on the active tab.
const MEMORY_TAB_STYLE = {
  px: 0,
  pt: 1,
  pb: 3,
  position: "relative",
  fontWeight: "semibold",
  color: "var(--app-text-muted)",
  borderRadius: "0",
  bg: "transparent",
  border: "none",
  boxShadow: "none",
  outline: "none",
  _active: { bg: "transparent" },
  _hover: { color: "var(--app-text-primary)", borderColor: "transparent" },
  _focus: { boxShadow: "none", outline: "none", borderColor: "transparent" },
  _focusVisible: {
    boxShadow: "none",
    outline: "none",
    borderColor: "transparent",
  },
  _after: {
    content: '""',
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "3px",
    borderRadius: "full",
    bgGradient: "linear(to-r, cyan.300, teal.400)",
    opacity: 0,
    transform: "scaleX(0.7)",
    transformOrigin: "center",
    transition: "all 0.2s ease",
  },
  _selected: {
    color: "var(--app-text-primary)",
    _after: { opacity: 1, transform: "scaleX(1)" },
  },
};

export default function NotesDrawer({
  isOpen,
  onClose,
  appLanguage = "en",
  targetLang = "es",
  initialTab = "repairs",
  tabSwitchKey = 0,
  npub,
  journeyResource,
}) {
  useSpeechReady(isOpen);
  const { notes, removeNote, clearNotesForLanguage } = useNotesStore();
  const playSound = useSoundSettings((s) => s.playSound);
  const [playingNoteId, setPlayingNoteId] = useState(null);
  const [loadingTts, setLoadingTts] = useState(null);
  const user = useUserStore(state => state.user);
  const goalBucket = user?.learningIntelligence?.[targetLang];
  const hasGoal = Boolean(goalBucket?.activeGoal?.id && goalBucket.activeGoal.text);
  const tabKeys = hasGoal ? ["repairs", "goals", "notes", "journey"] : ["repairs", "notes", "journey"];
  const [activeTab, setActiveTab] = useState(initialTab);
  const tabIndex = Math.max(0, tabKeys.indexOf(activeTab));
  useEffect(() => {
    if (isOpen) setActiveTab(initialTab);
  }, [isOpen, initialTab, tabSwitchKey, targetLang]);
  const audioRef = useRef(null);
  const pcRef = useRef(null);
  // Resolves the in-flight note playback. Pausing audio fires neither "ended"
  // nor "error", so a manual stop must release it explicitly — otherwise the
  // voice guide's mic stays muted (runWithMicMuted never returns).
  const releasePlaybackRef = useRef(null);
  useEffect(
    () => () => {
      // Unmounting mid-playback: stop the clip and hand the mic back.
      try {
        audioRef.current?.pause();
        pcRef.current?.close();
      } catch {
        /* best-effort teardown */
      }
      releasePlaybackRef.current?.();
      releasePlaybackRef.current = null;
    },
    [],
  );
  const swipeDismiss = useBottomDrawerSwipeDismiss({ isOpen, onClose });
  useEscapeToClose(isOpen, onClose);
  const initialFocusRef = useRef(null);
  const themeMode = useThemeStore((s) => s.themeMode);
  const isLightTheme = themeMode === "light";

  const lang = normalizeSupportLanguage(appLanguage, DEFAULT_SUPPORT_LANGUAGE);
  const locale = getLanguageLocale(lang);

  // Filter notes by current target language
  const filteredNotes = useMemo(() => {
    return notes.filter((note) => note.targetLang === targetLang);
  }, [notes, targetLang]);

  // The notes drawer is now the companion's "Memory". Manual saved notes live
  // on as a secondary section below the companion-brain list.
  const drawerTitle = memoryCopy(lang, MEMORY_DRAWER_COPY.title);
  const clearAllLabel =
    lang === "ja"
      ? "すべて削除"
      : lang === "zh"
        ? "全部清除"
        : lang === "fr"
          ? "Tout effacer"
          : lang === "pt"
            ? "Limpar tudo"
            : lang === "it"
              ? "Cancella tutto"
              : lang === "de"
                ? "Alle löschen"
                : lang === "hi"
                  ? "सब साफ़ करें"
                  : lang === "ar"
                    ? "امسح الكل"
                    : lang === "es"
                      ? "Borrar todo"
                      : "Clear all";
  const lessonLabel =
    lang === "ja"
      ? "レッスン"
      : lang === "zh"
        ? "课程"
        : lang === "fr"
          ? "Leçon"
          : lang === "pt"
            ? "Lição"
            : lang === "it"
              ? "Lezione"
              : lang === "de"
                ? "Lektion"
                : lang === "hi"
                  ? "पाठ"
                  : lang === "ar"
                    ? "الدرس"
                    : lang === "es"
                      ? "Lección"
                      : "Lesson";
  const noNotesLabel =
    lang === "ja"
      ? "メモなし"
      : lang === "zh"
        ? "没有笔记"
        : lang === "fr"
          ? "Aucune note"
          : lang === "pt"
            ? "Sem notas"
            : lang === "it"
              ? "Nessuna nota"
              : lang === "de"
                ? "Keine Notizen"
                : lang === "hi"
                  ? "कोई नोट नहीं"
                  : lang === "ar"
                    ? "مفيش ملاحظات"
                    : lang === "es"
                      ? "Sin notas"
                      : "No notes";
  const noteTitleFallback =
    lang === "ja"
      ? "メモ"
      : lang === "zh"
        ? "笔记"
        : lang === "fr"
          ? "Note"
          : lang === "pt"
            ? "Nota"
            : lang === "it"
              ? "Nota"
              : lang === "de"
                ? "Notiz"
                : lang === "hi"
                  ? "नोट"
                  : lang === "ar"
                    ? "ملاحظة"
                    : lang === "es"
                      ? "Nota"
                      : "Note";
  const formatNoteCountLabel = (count) => {
    const formattedCount = new Intl.NumberFormat(locale).format(count);

    if (lang === "ja") {
      return `${formattedCount}件のメモ`;
    }

    if (lang === "zh") {
      return `${formattedCount} 条笔记`;
    }

    if (lang === "ar") {
      return `${formattedCount} ${count === 1 ? "ملاحظة" : "ملاحظات"}`;
    }

    if (lang === "fr") {
      return `${formattedCount} ${count === 1 ? "note" : "notes"}`;
    }

    if (lang === "pt") {
      return `${formattedCount} ${count === 1 ? "nota" : "notas"}`;
    }

    if (lang === "it") {
      return `${formattedCount} ${count === 1 ? "nota" : "note"}`;
    }

    if (lang === "de") {
      return `${formattedCount} ${count === 1 ? "Notiz" : "Notizen"}`;
    }

    if (lang === "hi") {
      return `${formattedCount} नोट`;
    }

    if (lang === "es") {
      return `${formattedCount} ${count === 1 ? "nota" : "notas"}`;
    }

    return `${formattedCount} ${count === 1 ? "note" : "notes"}`;
  };
  const listenLabel =
    lang === "ja"
      ? "聞く"
      : lang === "zh"
        ? "聆听"
        : lang === "fr"
          ? "Écouter"
          : lang === "pt"
            ? "Ouvir"
            : lang === "it"
              ? "Ascolta"
              : lang === "de"
                ? "Anhören"
                : lang === "hi"
                  ? "सुनें"
                  : lang === "ar"
                    ? "اسمع"
                    : lang === "es"
                      ? "Escuchar"
                      : "Listen";
  const deleteNoteLabel =
    lang === "ja"
      ? "メモを削除"
      : lang === "zh"
        ? "删除笔记"
        : lang === "fr"
          ? "Supprimer la note"
          : lang === "pt"
            ? "Excluir nota"
            : lang === "it"
              ? "Elimina nota"
              : lang === "de"
                ? "Notiz löschen"
                : lang === "hi"
                  ? "नोट हटाएं"
                  : lang === "ar"
                    ? "احذف الملاحظة"
                    : lang === "es"
                      ? "Eliminar nota"
                      : "Delete note";
  const noteUi = useMemo(
    () =>
      isLightTheme
        ? {
            overlay: "rgba(76, 60, 40, 0.18)",
            drawerBg: APP_SURFACE_ELEVATED,
            drawerBorder: APP_BORDER,
            drawerText: APP_TEXT_PRIMARY,
            headerBorder: APP_BORDER,
            sectionBg: APP_SURFACE,
            sectionBgHover: APP_SURFACE_MUTED,
            sectionBgExpanded: "#ebe0d0",
            sectionBorder: APP_BORDER,
            noteBg: "#f3ebdf",
            noteBgHover: "#ece1cf",
            notePanelBg: "#f7f0e4",
            noteBorder: "rgba(96, 77, 56, 0.12)",
            primaryText: APP_TEXT_PRIMARY,
            secondaryText: APP_TEXT_SECONDARY,
            mutedText: APP_TEXT_MUTED,
            icon: APP_TEXT_SECONDARY,
            moduleBadgeBg: "#433527",
            moduleBadgeColor: "#fff8ef",
            emptyOpacity: 0.78,
            closeHoverBg: APP_SURFACE_MUTED,
            shadow: APP_SHADOW,
          }
        : {
            overlay: "blackAlpha.600",
            drawerBg: "gray.900",
            drawerBorder: undefined,
            drawerText: "white",
            headerBorder: "whiteAlpha.200",
            sectionBg: "whiteAlpha.100",
            sectionBgHover: "whiteAlpha.200",
            sectionBgExpanded: "whiteAlpha.200",
            sectionBorder: "transparent",
            noteBg: "whiteAlpha.50",
            noteBgHover: "whiteAlpha.100",
            notePanelBg: "whiteAlpha.50",
            noteBorder: "transparent",
            primaryText: "white",
            secondaryText: "gray.300",
            mutedText: "gray.500",
            icon: "gray.400",
            moduleBadgeBg: undefined,
            moduleBadgeColor: undefined,
            emptyOpacity: 0.5,
            closeHoverBg: "whiteAlpha.100",
            shadow: undefined,
          },
    [isLightTheme],
  );

  const stopAudio = () => {
    const releasePlayback = releasePlaybackRef.current;
    releasePlaybackRef.current = null;
    releasePlayback?.();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.srcObject = null;
      audioRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    setPlayingNoteId(null);
  };

  const playNoteTts = async (note) => {
    // Stop any currently playing audio
    stopAudio();

    if (playingNoteId === note.id) {
      return; // Was playing, now stopped
    }

    setLoadingTts(note.id);
    try {
      const ttsLang = note.targetLang || targetLang || "es";
      const player = await getTTSPlayer({
        text: note.example,
        langTag: TTS_LANG_TAG[ttsLang] || ttsLang,
      });

      audioRef.current = player.audio;
      pcRef.current = player.pc;
      setPlayingNoteId(note.id);
      setLoadingTts(null);

      let finished = false;
      let resolvePlaybackDone = null;
      const playbackDone = new Promise((resolve) => {
        resolvePlaybackDone = resolve;
      });
      releasePlaybackRef.current = () => resolvePlaybackDone?.();
      const cleanup = () => {
        if (finished) return;
        if (audioRef.current && audioRef.current !== player.audio) {
          resolvePlaybackDone?.();
          return;
        }
        finished = true;
        setPlayingNoteId(null);
        stopAudio();
        resolvePlaybackDone?.();
      };

      player.audio.onended = cleanup;
      player.audio.onerror = cleanup;
      player.finalize?.then(cleanup, cleanup);

      await player.ready;
      const startAndAwait = async () => {
        try {
          await player.audio.play();
        } catch (err) {
          console.warn("NotesDrawer audio play non-fatal:", err);
          cleanup();
          return;
        }
        await playbackDone;
      };
      const voiceState = useHandsFreeVoiceStore.getState();
      if (voiceState.active) {
        await voiceState.runWithMicMuted(startAndAwait);
      } else {
        void startAndAwait();
      }
    } catch (error) {
      console.error("TTS playback error:", error);
      setLoadingTts(null);
      setPlayingNoteId(null);
    }
  };

  const playNoteTtsRef = useRef(playNoteTts);
  playNoteTtsRef.current = playNoteTts;

  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return undefined;
    const handleAction = (detail) => {
      if (!detail || detail.action !== "play_note") return;
      if (window.__nosabosPendingMemoryAction?.action === "play_note") {
        window.__nosabosPendingMemoryAction = null;
      }
      setActiveTab("notes");
      const target =
        (detail.noteId && filteredNotes.find((n) => n.id === detail.noteId)) ||
        filteredNotes[Number(detail.noteIndex) || 0];
      if (target) {
        void playNoteTtsRef.current(target);
      }
    };
    const pending = window.__nosabosPendingMemoryAction;
    if (pending && pending.action === "play_note") {
      window.__nosabosPendingMemoryAction = null;
      handleAction(pending);
    }
    const onEvent = (event) => handleAction(event?.detail);
    window.addEventListener("nosabos:memory-action", onEvent);
    return () => window.removeEventListener("nosabos:memory-action", onEvent);
  }, [isOpen, filteredNotes]);

  // Group notes by CEFR level (using filtered notes for current language)
  const notesByCefr = useMemo(() => {
    const groups = {};
    CEFR_LEVELS.forEach((level) => {
      groups[level] = [];
    });

    filteredNotes.forEach((note) => {
      const level = note.cefrLevel || "A1";
      if (groups[level]) {
        groups[level].push(note);
      } else {
        groups.A1.push(note);
      }
    });

    return groups;
  }, [filteredNotes]);

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString(locale, {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString(locale, {
      month: "short",
      day: "numeric",
    });
  };

  const renderNoteItem = (note) => {
    const lessonTitle =
      typeof note.lessonTitle === "object"
        ? note.lessonTitle[lang] || note.lessonTitle.en || noteTitleFallback
        : note.lessonTitle || noteTitleFallback;

    const moduleLabel =
      MODULE_LABELS[note.moduleType]?.[lang] ||
      MODULE_LABELS[note.moduleType]?.en ||
      note.moduleType;

    return (
      <AccordionItem
        key={note.id}
        border="none"
        mb={2}
        bg={noteUi.noteBg}
        borderWidth="1px"
        borderColor={noteUi.noteBorder}
        borderRadius="lg"
        overflow="hidden"
      >
        <AccordionButton
          py={3}
          px={4}
          onClick={() => playSound(selectSound)}
          _hover={{ bg: noteUi.noteBgHover }}
          _expanded={{ bg: noteUi.noteBgHover }}
        >
          <VStack align="start" spacing={1} flex="1">
            {/* Example as the title */}
            <Text
              fontSize="sm"
              fontWeight="medium"
              color={noteUi.primaryText}
              noOfLines={2}
              textAlign="left"
              fontStyle="italic"
            >
              "{note.example}"
            </Text>
            <HStack spacing={2}>
              <Badge
                variant={isLightTheme ? "solid" : "subtle"}
                bg={isLightTheme ? noteUi.moduleBadgeBg : undefined}
                color={isLightTheme ? noteUi.moduleBadgeColor : undefined}
                colorScheme={isLightTheme ? undefined : "gray"}
                fontSize="10px"
                textTransform="capitalize"
              >
                {moduleLabel}
              </Badge>
              {/* Correct/Incorrect indicator */}
              <Badge
                variant="solid"
                bg={note.wasCorrect ? "green.500" : "red.500"}
                color="white"
                fontSize="9px"
                px={1.5}
                borderRadius="sm"
              >
                {note.wasCorrect ? <FiCheck size={10} style={{ marginBlock: 2 }} /> : <FiX size={10} style={{ marginBlock: 2 }} />}
              </Badge>
              <Text fontSize="xs" color={noteUi.mutedText}>
                {formatDate(note.createdAt)} · {formatTime(note.createdAt)}
              </Text>
            </HStack>
          </VStack>
          <AccordionIcon color={noteUi.icon} ml={2} />
        </AccordionButton>

        <AccordionPanel pb={3} px={4} bg={noteUi.notePanelBg}>
          <VStack align="stretch" spacing={2}>
            {/* Summary */}
            <Text fontSize="sm" color={noteUi.secondaryText} lineHeight="tall">
              {note.summary}
            </Text>

            {/* Lesson details - compact inline */}
            <Text fontSize="xs" color={noteUi.mutedText}>
              {lessonLabel}: {lessonTitle}
            </Text>

            {/* Action buttons - TTS left, Delete right */}
            <Flex justify="space-between" align="center" pt={1}>
              <IconButton
                icon={
                  loadingTts === note.id ? (
                    <VoiceOrb
                      state={
                        ["idle", "listening", "speaking"][
                          Math.floor(Math.random() * 3)
                        ]
                      }
                      size={16}
                    />
                  ) : playingNoteId === note.id ? (
                    <RiStopLine size={16} />
                  ) : (
                    <RiVolumeUpLine size={16} />
                  )
                }
                aria-label={listenLabel}
                size="sm"
                variant="ghost"
                colorScheme="blue"
                onClick={(e) => {
                  e.stopPropagation();
                  playNoteTts(note);
                }}
                isDisabled={loadingTts === note.id}
              />
              <IconButton
                icon={<RiDeleteBinLine size={16} />}
                aria-label={deleteNoteLabel}
                size="sm"
                variant="ghost"
                colorScheme="red"
                onClick={() => {
                  playSound(selectSound);
                  removeNote(note.id);
                }}
              />
            </Flex>
          </VStack>
        </AccordionPanel>
      </AccordionItem>
    );
  };

  return (
    <Drawer
      isOpen={isOpen}
      placement="bottom"
      onClose={onClose}
      blockScrollOnMount={false}
      autoFocus={false}
      trapFocus={false}
      returnFocusOnClose={false}
      initialFocusRef={initialFocusRef}
    >
      {/* <DrawerOverlay
        {...swipeDismiss.overlayProps}
        motionProps={nativeOverlayMotionProps}
        bg={noteUi.overlay}
        backdropFilter={isLightTheme ? "blur(4px)" : undefined}
      /> */}
      {/* Chakra only locks the first modal. Let Memory own the active scroll
          boundary even when it opens above the separate Journey modal. */}
      <RemoveScroll
        as={DrawerContent}
        removeScrollBar={false}
        {...swipeDismiss.drawerContentProps}
        motionProps={nativeAnchoredDrawerMotionProps}
        display="flex"
        flexDirection="column"
        bg={noteUi.drawerBg}
        color={noteUi.drawerText}
        borderTopRadius="24px"
        h="90vh"
        maxH="90vh"
        borderTop={
          noteUi.drawerBorder ? `1px solid ${noteUi.drawerBorder}` : undefined
        }
        boxShadow={noteUi.shadow}
        sx={{
          "@supports (height: 100dvh)": {
            height: "90dvh",
            maxHeight: "90dvh",
          },
        }}
      >
        <Box
          ref={initialFocusRef}
          tabIndex={-1}
          position="absolute"
          top={0}
          left={0}
          w={0}
          h={0}
          opacity={0}
          pointerEvents="none"
          outline="none"
          _focus={{ outline: "none", boxShadow: "none" }}
        />
        <BottomDrawerDragHandle isDragging={swipeDismiss.isDragging} />
        <DrawerCloseButton
          color={noteUi.primaryText}
          _hover={{ bg: noteUi.closeHoverBg }}
          _focus={{ boxShadow: "none !important", outline: "none !important" }}
          _focusVisible={{ boxShadow: "none !important", outline: "none !important" }}
          top={4}
          right={6}
          onClick={() => {
            playSound(selectSound);
            onClose();
          }}
        />
        <DrawerHeader
          borderBottomWidth="1px"
          borderColor={noteUi.headerBorder}
          pr={14}
        >
          <Box maxW="720px" mx="auto" w="100%">
            <HStack justify="space-between" align="center">
              <Text color={noteUi.primaryText} fontWeight="semibold">
                {drawerTitle}
              </Text>
              {activeTab === "notes" && filteredNotes.length > 0 && (
                <Button
                  size="xs"
                  variant="ghost"
                  color={isLightTheme ? "#b45309" : undefined}
                  _hover={
                    isLightTheme
                      ? { bg: noteUi.closeHoverBg, color: "#92400e" }
                      : undefined
                  }
                  onClick={() => {
                    playSound(selectSound);
                    clearNotesForLanguage(targetLang);
                  }}
                >
                  {clearAllLabel}
                </Button>
              )}
            </HStack>
          </Box>
        </DrawerHeader>

        <DrawerBody
          display="flex"
          flexDirection="column"
          flex={1}
          minH={0}
          p={0}
        >
          <Tabs
            index={tabIndex}
            onChange={index => {
              playSound(selectSound);
              stopAudio();
              setActiveTab(tabKeys[index]);
            }}
            variant="unstyled"
            display="flex"
            flexDirection="column"
            flex={1}
            minH={0}
            isLazy
            lazyBehavior="keepMounted"
          >
            <Box maxW="720px" mx="auto" w="100%" px={{ base: 4, md: 6 }} pt={3} pb={2} flexShrink={0}>
              <TabList
                gap={{ base: 4, md: 6 }}
                justifyContent={{ base: "space-between", md: "center" }}
                overflowX="auto"
                overflowY="hidden"
                className="notes-drawer-tabs"
              >
                {tabKeys.map(key => <Tab key={key} {...MEMORY_TAB_STYLE} flexShrink={0} fontSize={{ base: "sm", md: "md" }}>{journeyCopy(lang, key)}</Tab>)}
              </TabList>
            </Box>

            <TabPanels flex={1} minH={0} display="flex" flexDirection="column">
              <TabPanel
                px={{ base: 4, md: 6 }}
                pt={2}
                pb={8}
                display="flex"
                flexDirection="column"
                flex={1}
                minH={0}
                overflowY="auto"
                className="notes-drawer-body"
                sx={{
                  WebkitOverflowScrolling: "touch",
                  overscrollBehavior: "contain",
                }}
              >
                <Box maxW="720px" mx="auto" w="100%">
                  <CompanionMemoryList targetLang={targetLang} lang={lang} />
                </Box>
              </TabPanel>

              {hasGoal && (
                <TabPanel
                  px={{ base: 4, md: 6 }}
                  pt={2}
                  pb={8}
                  display="flex"
                  flexDirection="column"
                  flex={1}
                  minH={0}
                  overflowY="auto"
                  className="notes-drawer-body"
                  sx={{
                    WebkitOverflowScrolling: "touch",
                    overscrollBehavior: "contain",
                  }}
                >
                  <Box maxW="720px" mx="auto" w="100%">
                    <MemoryGoals bucket={goalBucket} lang={lang} />
                  </Box>
                </TabPanel>
              )}

              <TabPanel
                px={{ base: 4, md: 6 }}
                pt={2}
                pb={8}
                display="flex"
                flexDirection="column"
                flex={1}
                minH={0}
                overflowY="auto"
                className="notes-drawer-body"
                sx={{
                  WebkitOverflowScrolling: "touch",
                  overscrollBehavior: "contain",
                }}
              >
                <Box maxW="720px" mx="auto" w="100%">
                  {filteredNotes.length > 0 ? (
                    <Accordion allowToggle>
                      {CEFR_LEVELS.map((level) => {
                        const levelNotes = notesByCefr[level];
                        const hasNotes = levelNotes.length > 0;

                        return (
                          <AccordionItem
                            key={level}
                            border="none"
                            mb={3}
                            isDisabled={!hasNotes}
                          >
                            {({ isExpanded }) => (
                              <>
                                <AccordionButton
                                  py={3}
                                  px={4}
                                  onClick={() => {
                                    if (hasNotes) {
                                      playSound(selectSound);
                                    }
                                  }}
                                  bg={
                                    hasNotes
                                      ? noteUi.sectionBg
                                      : noteUi.notePanelBg
                                  }
                                  border="1px solid"
                                  borderColor={
                                    hasNotes
                                      ? noteUi.sectionBorder
                                      : noteUi.noteBorder
                                  }
                                  borderRadius="lg"
                                  borderBottomRadius={isExpanded ? 0 : "lg"}
                                  opacity={hasNotes ? 1 : noteUi.emptyOpacity}
                                  cursor={hasNotes ? "pointer" : "not-allowed"}
                                  _hover={{
                                    bg: hasNotes
                                      ? noteUi.sectionBgHover
                                      : noteUi.notePanelBg,
                                  }}
                                  _expanded={{ bg: noteUi.sectionBgExpanded }}
                                >
                                  <HStack flex="1" spacing={3}>
                                    <Badge
                                      bg={CEFR_COLORS[level]}
                                      color={CEFR_TEXT_COLORS[level] || "white"}
                                      fontSize="sm"
                                      fontWeight="bold"
                                      px={3}
                                      py={1}
                                      borderRadius="md"
                                    >
                                      {level}
                                    </Badge>
                                    <Text
                                      fontSize="sm"
                                      color={
                                        hasNotes
                                          ? noteUi.primaryText
                                          : noteUi.mutedText
                                      }
                                      fontWeight="medium"
                                    >
                                      {hasNotes
                                        ? formatNoteCountLabel(
                                            levelNotes.length,
                                          )
                                        : noNotesLabel}
                                    </Text>
                                  </HStack>
                                  {hasNotes && (
                                    <AccordionIcon color={noteUi.icon} />
                                  )}
                                </AccordionButton>

                                {hasNotes && (
                                  <AccordionPanel
                                    pb={4}
                                    px={2}
                                    pt={2}
                                    bg={noteUi.notePanelBg}
                                    borderBottomRadius="lg"
                                  >
                                    <Accordion allowMultiple>
                                      {levelNotes.map(renderNoteItem)}
                                    </Accordion>
                                  </AccordionPanel>
                                )}
                              </>
                            )}
                          </AccordionItem>
                        );
                      })}
                    </Accordion>
                  ) : (
                    <Box
                      border="1px dashed"
                      borderColor="var(--app-border)"
                      borderRadius="12px"
                      px={3}
                      py={4}
                    >
                      <Text fontSize="sm" color={noteUi.secondaryText}>
                        {noNotesLabel}
                      </Text>
                    </Box>
                  )}
                </Box>
              </TabPanel>

              <TabPanel
                px={{ base: 4, md: 6 }}
                pt={2}
                pb={12}
                display="flex"
                flexDirection="column"
                flex={1}
                minH={0}
                overflowY="auto"
                className="notes-drawer-body"
                sx={{
                  WebkitOverflowScrolling: "touch",
                  overscrollBehavior: "contain",
                }}
              >
                <Box maxW="720px" mx="auto" w="100%">
                  {isOpen && activeTab === "journey" && journeyResource && (
                    <VoiceJourney
                      key={`${npub}:${targetLang}`}
                      npub={npub}
                      targetLang={targetLang}
                      lang={lang}
                      resource={journeyResource}
                    />
                  )}
                </Box>
              </TabPanel>
            </TabPanels>
          </Tabs>
        </DrawerBody>
      </RemoveScroll>
    </Drawer>
  );
}
