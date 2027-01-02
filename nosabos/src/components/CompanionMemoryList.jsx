// src/components/CompanionMemoryList.jsx
//
// The "companion brain" view inside the Memory drawer: a short, bounded list
// of what the companion saved to practice. Today's captures read "Saved for
// tomorrow"; earlier sessions' slips (kept until repaired) show whether they're
// waiting for repair, scheduled for a follow-up check, back in practice after
// a miss, or locked in for good. A "This week" row recaps the payoff.
import React, { useEffect, useMemo, useState } from "react";
import { Badge, Box, Button, HStack, Text, VStack } from "@chakra-ui/react";

import useUserStore from "../hooks/useUserStore";
import {
  cleanMemoryConceptForSupportLanguage,
  daysUntilVerification,
  ensureCompanionMemoryLocalization,
  getCachedMemorySummaryText,
  getCompanionNotes,
  getCompanionDayKey,
  getMemoryWeeklyStats,
  getOrBuildMemorySummary,
  getPriorSessionNotes,
  isNoteDueForVerification,
  isNoteLockedIn,
  MEMORY_STATUS,
  memoryNoteMatchesSupportLanguage,
} from "../utils/companionMemory";
import {
  MEMORY_CARD_COPY,
  MEMORY_DRAWER_COPY,
  memoryCheckLabel,
  memoryCopy,
  memoryStatusLabel,
} from "../utils/companionMemoryCopy";

const SOURCE_LABELS = {
  assistant: {
    en: "Assistant",
    es: "Asistente",
    pt: "Assistente",
    it: "Assistente",
    fr: "Assistant",
    de: "Assistent",
    ja: "アシスタント",
    zh: "助手",
    ru: "Помощник",
    hi: "सहायक",
    ar: "المساعد",
  },
  flashcard: {
    en: "Flashcard",
    es: "Tarjeta",
    pt: "Cartão",
    it: "Scheda",
    fr: "Carte",
    de: "Karte",
    ja: "カード",
    zh: "抽认卡",
    ru: "Карточка",
    hi: "फ्लैशकार्ड",
    ar: "بطاقة",
  },
  vocabulary: {
    en: "Vocabulary",
    es: "Vocabulario",
    pt: "Vocabulário",
    it: "Vocabolario",
    fr: "Vocabulaire",
    de: "Wortschatz",
    ja: "語彙",
    zh: "词汇",
    ru: "Лексика",
    hi: "शब्दावली",
    ar: "مفردات",
  },
  grammar: {
    en: "Grammar",
    es: "Gramática",
    pt: "Gramática",
    it: "Grammatica",
    fr: "Grammaire",
    de: "Grammatik",
    ja: "文法",
    zh: "语法",
    ru: "Грамматика",
    hi: "व्याकरण",
    ar: "قواعد",
  },
  tutor: {
    en: "Tutor",
    es: "Tutor",
    pt: "Tutor",
    it: "Tutor",
    fr: "Tuteur",
    de: "Tutor",
    ja: "チューター",
    zh: "导师",
    ru: "Репетитор",
    hi: "ट्यूटर",
    ar: "المعلّم",
  },
  conversation: {
    en: "Conversation",
    es: "Conversación",
    pt: "Conversa",
    it: "Conversazione",
    fr: "Conversation",
    de: "Gespräch",
    ja: "会話",
    zh: "对话",
    ru: "Разговор",
    hi: "बातचीत",
    ar: "محادثة",
  },
  phonics: {
    en: "Phonics",
    es: "Fonética",
    pt: "Fonética",
    it: "Fonetica",
    fr: "Phonétique",
    de: "Phonetik",
    ja: "発音",
    zh: "拼读",
    ru: "Фонетика",
    hi: "ध्वनि",
    ar: "صوتيات",
  },
};

// Status → accent color (works on both themes via rgba).
const STATUS_ACCENT = {
  captured: { fg: "#2563EB", bg: "rgba(37, 99, 235, 0.14)" },
  queued_for_repair: { fg: "#D97706", bg: "rgba(217, 119, 6, 0.15)" },
  used_in_quest: { fg: "#7C3AED", bg: "rgba(124, 58, 237, 0.14)" },
  reinforced: { fg: "#0d9488", bg: "rgba(13, 148, 136, 0.16)" },
  check_scheduled: { fg: "#0d9488", bg: "rgba(13, 148, 136, 0.16)" },
  check_due: { fg: "#D97706", bg: "rgba(217, 119, 6, 0.15)" },
  locked_in: { fg: "#15803D", bg: "rgba(22, 163, 74, 0.16)" },
  reopened: { fg: "#BE123C", bg: "rgba(225, 29, 72, 0.12)" },
};

// Resolve the display status for one note relative to today.
function resolveStatus(note, isPriorSession, todayKey) {
  if (isNoteLockedIn(note)) return "locked_in";
  if (note.status === MEMORY_STATUS.reinforced) {
    return isNoteDueForVerification(note, todayKey)
      ? "check_due"
      : note.verifyAfterDayKey
        ? "check_scheduled"
        : "reinforced";
  }
  if (note.reopenedDayKey && note.status === MEMORY_STATUS.captured) {
    return "reopened";
  }
  if (note.status === MEMORY_STATUS.usedInQuest) return "used_in_quest";
  return isPriorSession ? "queued_for_repair" : "captured";
}

// A compact "label: value" row used for the answer / correction lines.
function MemoryField({ label, value, labelColor, valueColor }) {
  return (
    <HStack spacing={1.5} align="baseline">
      <Text
        fontSize="9px"
        fontWeight="bold"
        textTransform="uppercase"
        letterSpacing="0.04em"
        color={labelColor}
        flexShrink={0}
      >
        {label}
      </Text>
      <Text fontSize="xs" color={valueColor} noOfLines={2}>
        {value}
      </Text>
    </HStack>
  );
}

function MemoryCard({ note, lang, isYesterday, todayKey }) {
  const statusKey = resolveStatus(note, isYesterday, todayKey);
  const accent = STATUS_ACCENT[statusKey] || STATUS_ACCENT.captured;
  const sourceLabel =
    memoryCopy(lang, SOURCE_LABELS[note.sourceMode] || { en: note.sourceMode }) ||
    note.sourceMode;

  // Nothing was answered when the learner looked at the answer instead.
  const showAnswerRow = !note.assisted;
  const answer = note.correction || note.expectedAnswer || "";
  // A speaking note's title is already the sentence to say.
  const correctValue = note.assisted && answer === note.concept ? "" : answer;
  // The companion's diagnosis + tip (filled by the Flash-Lite enrichment pass).
  // Until that lands, mistake/tip are empty and we just show the answers.
  const tipText = memoryNoteMatchesSupportLanguage(note, lang)
    ? [note.mistake, note.tip].filter(Boolean).join(" ")
    : "";

  return (
    <Box
      bg="var(--app-glass-bg-soft)"
      border="1px solid"
      borderColor="var(--app-border)"
      borderRadius="12px"
      px={3}
      py={2.5}
    >
      <VStack align="stretch" spacing={2}>
        {/* Header — the concept / target phrase */}
        <Text
          fontSize="sm"
          fontWeight="semibold"
          color="var(--app-text-primary)"
          noOfLines={2}
        >
          {cleanMemoryConceptForSupportLanguage(note.concept, lang)}
        </Text>

        {/* Tags — status + source + severity */}
        <HStack spacing={2} flexWrap="wrap">
          <Badge
            bg={accent.bg}
            color={accent.fg}
            fontSize="10px"
            px={2}
            py="1px"
            borderRadius="full"
            textTransform="none"
          >
            {statusKey === "check_scheduled"
              ? memoryCheckLabel(lang, daysUntilVerification(note, todayKey))
              : memoryStatusLabel(lang, statusKey)}
          </Badge>
          <Badge
            variant="outline"
            colorScheme="gray"
            fontSize="9px"
            textTransform="none"
            color="var(--app-text-muted)"
          >
            {sourceLabel}
          </Badge>
          {note.assisted && note.sourceMode !== "assistant" ? (
            <Badge
              variant="outline"
              colorScheme="gray"
              fontSize="9px"
              textTransform="none"
              color="var(--app-text-muted)"
            >
              {memoryCopy(lang, MEMORY_CARD_COPY.withHelp)}
            </Badge>
          ) : null}
          {Number(note.severity) > 1 ? (
            <Text fontSize="9px" color="var(--app-text-muted)">
              ×{note.severity}
            </Text>
          ) : null}
        </HStack>

        {/* What the learner did / the correction / the explainer */}
        <VStack align="stretch" spacing={1.5}>
          {showAnswerRow || correctValue ? (
            <Box
              bg="color-mix(in srgb, var(--app-surface-muted) 55%, transparent)"
              borderRadius="8px"
              px={2.5}
              py={2}
            >
              <VStack align="stretch" spacing={1.5}>
                {showAnswerRow ? (
                  <MemoryField
                    label={memoryCopy(lang, MEMORY_CARD_COPY.youSaid)}
                    value={
                      note.userAnswer ||
                      memoryCopy(lang, MEMORY_CARD_COPY.noAnswer)
                    }
                    labelColor="var(--app-text-muted)"
                    valueColor={
                      note.userAnswer
                        ? "var(--app-text-primary)"
                        : "var(--app-text-muted)"
                    }
                  />
                ) : null}
                {correctValue ? (
                  <MemoryField
                    label={memoryCopy(
                      lang,
                      note.assisted
                        ? MEMORY_CARD_COPY.answer
                        : MEMORY_CARD_COPY.correct,
                    )}
                    value={correctValue}
                    labelColor="#0d9488"
                    valueColor="var(--app-text-primary)"
                  />
                ) : null}
              </VStack>
            </Box>
          ) : null}

          {tipText ? (
            <Text
              fontSize="xs"
              color="var(--app-text-secondary)"
              fontStyle="italic"
              noOfLines={3}
            >
              {tipText}
            </Text>
          ) : null}
        </VStack>
      </VStack>
    </Box>
  );
}

function WeeklyStat({ value, label, color }) {
  return (
    <VStack
      spacing={0}
      flex={1}
      minW="0"
      bg="var(--app-glass-bg-soft)"
      border="1px solid"
      borderColor="var(--app-border)"
      borderRadius="10px"
      px={2}
      py={1.5}
    >
      <Text fontSize="lg" fontWeight="bold" color={color} lineHeight="1.2">
        {value}
      </Text>
      <Text
        fontSize="9px"
        color="var(--app-text-muted)"
        textAlign="center"
        noOfLines={2}
      >
        {label}
      </Text>
    </VStack>
  );
}

function SectionHeading({ children }) {
  return (
    <Text
      fontSize="2xs"
      fontWeight="bold"
      letterSpacing="0.08em"
      textTransform="uppercase"
      color="var(--app-text-muted)"
      mb={1.5}
    >
      {children}
    </Text>
  );
}

// The line can get long, so the drawer opens with its newest cards only.
const EARLIER_NOTES_SHOWN = 10;
const SUMMARY_MAX_NOTES = 40;

export default function CompanionMemoryList({ targetLang = "es", lang = "en" }) {
  const user = useUserStore((s) => s.user);

  const todayKey = getCompanionDayKey();
  const { todays, yesterdays } = useMemo(() => {
    const all = getCompanionNotes(user, targetLang);
    return {
      todays: all.filter((n) => n.createdDayKey === todayKey),
      yesterdays: getPriorSessionNotes(user, targetLang),
    };
  }, [user, targetLang, todayKey]);

  const [showAll, setShowAll] = useState(false);
  const shownEarlier = useMemo(
    () => (showAll ? yesterdays : yesterdays.slice(0, EARLIER_NOTES_SHOWN)),
    [showAll, yesterdays],
  );
  const hiddenCount = yesterdays.length - shownEarlier.length;

  const hasAny = todays.length > 0 || yesterdays.length > 0;
  const weekly = useMemo(
    () => getMemoryWeeklyStats(user, targetLang),
    [user, targetLang],
  );
  const showWeekly = weekly.repaired + weekly.lockedIn + weekly.reopened > 0;
  useEffect(() => {
    const notes = [...todays, ...shownEarlier];
    if (!notes.length) return;
    void ensureCompanionMemoryLocalization({
      targetLang,
      supportLang: lang,
      notes,
    });
  }, [todays, shownEarlier, targetLang, lang]);

  // Plain-text AI digest of the whole log (Flash-Lite). Keyed to the log's
  // content signature inside getOrBuildMemorySummary, so this effect is free
  // when nothing changed; when it did, the last cached text paints first and
  // the fresh one swaps in when generation lands.
  const [summary, setSummary] = useState(() =>
    getCachedMemorySummaryText(targetLang, lang),
  );
  useEffect(() => {
    const notes = [...todays, ...yesterdays].slice(0, SUMMARY_MAX_NOTES);
    if (!notes.length) {
      setSummary("");
      return undefined;
    }
    setSummary(getCachedMemorySummaryText(targetLang, lang));
    let cancelled = false;
    getOrBuildMemorySummary({ notes, targetLang, supportLang: lang }).then(
      (text) => {
        if (!cancelled && text) setSummary(text);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [todays, yesterdays, targetLang, lang]);

  // Pre-hydration guard: until the user doc has loaded, we can't tell "no
  // notes" from "notes not here yet" — showing the empty state would falsely
  // claim the log vanished (it reappears once Firestore answers). Show a quiet
  // placeholder instead of a wrong claim.
  const hydrated = Boolean(user && user.id) || Boolean(user?.companionMemory);
  if (!hydrated && !hasAny) {
    return (
      <Box mb={3}>
        <Text fontSize="xs" color="var(--app-text-secondary)" mb={3}>
          {memoryCopy(lang, MEMORY_DRAWER_COPY.subtitle)}
        </Text>
        <Box
          bg="var(--app-glass-bg-soft)"
          border="1px dashed"
          borderColor="var(--app-border)"
          borderRadius="12px"
          px={3}
          py={4}
          opacity={0.6}
        >
          <Text fontSize="sm" color="var(--app-text-secondary)">
            …
          </Text>
        </Box>
      </Box>
    );
  }

  return (
    <Box mb={hasAny ? 5 : 3}>
      {/* Title intentionally omitted — the drawer header already says "Memory". */}
      <Text fontSize="xs" color="var(--app-text-secondary)" mb={3}>
        {memoryCopy(lang, MEMORY_DRAWER_COPY.subtitle)}
      </Text>

      {hasAny && summary ? (
        <Text
          fontSize="sm"
          color="var(--app-text-primary)"
          lineHeight="1.7"
          mb={4}
        >
          {summary}
        </Text>
      ) : null}

      {showWeekly ? (
        <Box mb={4}>
          <SectionHeading>
            {memoryCopy(lang, MEMORY_DRAWER_COPY.weekHeading)}
          </SectionHeading>
          <HStack spacing={2} align="stretch">
            <WeeklyStat
              value={weekly.repaired + weekly.lockedIn}
              label={memoryCopy(lang, MEMORY_DRAWER_COPY.statRepaired)}
              color="#0d9488"
            />
            <WeeklyStat
              value={weekly.lockedIn}
              label={memoryCopy(lang, MEMORY_DRAWER_COPY.statLockedIn)}
              color="#15803D"
            />
            {weekly.reopened > 0 ? (
              <WeeklyStat
                value={weekly.reopened}
                label={memoryCopy(lang, MEMORY_DRAWER_COPY.statReopened)}
                color="#BE123C"
              />
            ) : null}
          </HStack>
        </Box>
      ) : null}

      {!hasAny ? (
        <Box
          bg="var(--app-glass-bg-soft)"
          border="1px dashed"
          borderColor="var(--app-border)"
          borderRadius="12px"
          px={3}
          py={4}
        >
          <Text fontSize="sm" color="var(--app-text-secondary)">
            {memoryCopy(lang, MEMORY_DRAWER_COPY.empty)}
          </Text>
        </Box>
      ) : (
        <VStack align="stretch" spacing={4}>
          {todays.length > 0 ? (
            <Box>
              <SectionHeading>
                {memoryCopy(lang, MEMORY_DRAWER_COPY.todayHeading)}
              </SectionHeading>
              <VStack align="stretch" spacing={2}>
                {todays.map((note) => (
                  <MemoryCard
                    key={note.id}
                    note={note}
                    lang={lang}
                    todayKey={todayKey}
                  />
                ))}
              </VStack>
            </Box>
          ) : null}
          {yesterdays.length > 0 ? (
            <Box>
              <SectionHeading>
                {memoryCopy(lang, MEMORY_DRAWER_COPY.yesterdayHeading)}
              </SectionHeading>
              <VStack align="stretch" spacing={2}>
                {shownEarlier.map((note) => (
                  <MemoryCard
                    key={note.id}
                    note={note}
                    lang={lang}
                    isYesterday
                    todayKey={todayKey}
                  />
                ))}
              </VStack>
              {hiddenCount > 0 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  w="100%"
                  mt={2}
                  color="var(--app-text-secondary)"
                  onClick={() => setShowAll(true)}
                >
                  {memoryCopy(lang, MEMORY_DRAWER_COPY.showMore).replace(
                    "{count}",
                    hiddenCount,
                  )}
                </Button>
              ) : null}
            </Box>
          ) : null}
        </VStack>
      )}
    </Box>
  );
}
