import { useEffect, useMemo, useRef, useState } from "react";
import { Box, Button, HStack, Text, VStack } from "@chakra-ui/react";
import { APP_SQUIRCLE_SHAPE } from "../theme";
import { DashboardStat, DeckSection } from "./DeckParts";
import GrammarPractice from "./GrammarPractice";
import GrammarTile from "./GrammarTile";
import { WaveBar } from "./WaveBar";
import { loadGrammarLevel } from "../data/grammar/loader";
import { grammarCopy } from "../data/grammar/copy";
import { GRAMMAR_DAILY_TARGET } from "../data/grammar/constants";
import { translations } from "../utils/translation";
import { formatAbsoluteReviewTime, getFlashcardReviewSnapshot } from "../utils/flashcardReview";
import { grammarQueues } from "../utils/grammarReview";
import useModalStore from "../hooks/useModalStore";
import { useHandsFreeVoiceAdapter } from "../hooks/useHandsFreeVoiceStore";

const EMPTY = [];
const corners = { cornerShape: APP_SQUIRCLE_SHAPE };

export default function GrammarDeck({
  targetLang,
  lang,
  level,
  progress,
  dailyCount,
  pauseMs,
  onComplete,
  onAttempt,
  onAssistance,
  dailyActive,
  focus,
}) {
  const t = translations[lang] || translations.en;
  const [loaded, setLoaded] = useState(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [paused, setPaused] = useState(false);
  const [now, setNow] = useState(Date.now);
  const reviewed = useRef(new Set());
  const practice = useModalStore((s) => s.grammarPractice);
  const open = useModalStore((s) => s.openGrammarPractice);
  const close = useModalStore((s) => s.closeGrammarPractice);
  const extraLevels =
    !focus && dailyActive
      ? [...new Set(Object.values(progress || {}).map((p) => p.cefrLevel))]
          .filter((l) => l && l !== level)
          .sort()
          .join(",")
      : "";

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => {
      clearInterval(timer);
      close();
    };
  }, [close]);
  useEffect(() => {
    let active = true;
    setError(false);
    const levels = [level, ...extraLevels.split(",").filter(Boolean)];
    Promise.all(levels.map((l) => loadGrammarLevel(targetLang, l, lang)))
      .then((decks) => {
        if (!active) return;
        if (!decks[0].length) setError(true);
        else setLoaded({ level, lang, extraLevels, cards: decks.flat() });
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [targetLang, lang, level, extraLevels, retry]);

  const ready =
    progress &&
    loaded?.level === level &&
    loaded.lang === lang &&
    loaded.extraLevels === extraLevels;
  const cards = ready ? loaded.cards : EMPTY;
  const snapshots = useMemo(
    () =>
      new Map(cards.map((c) => [c.id, getFlashcardReviewSnapshot(progress[c.id], new Date(now))])),
    [cards, progress, now],
  );
  const queues = grammarQueues(cards, snapshots, progress, level, now);
  const next = [
    ...queues.due,
    ...queues.learning,
    ...queues.weak,
    ...queues.new,
    ...queues.scheduled,
  ];
  const pick = next.find((c) => !reviewed.current.has(c.id)) || next[0];
  const todo = focus?.entries.filter((item) => !focus.outcomes[item.id]?.success);
  const wantsNext = focus ? !!todo?.length : dailyActive && dailyCount < GRAMMAR_DAILY_TARGET;

  function start(card = pick) {
    if (!card || (!focus && queues.locked.includes(card))) return false;
    setPaused(false);
    open({
      card,
      sentence: card.sentence,
      attemptId: crypto.randomUUID(),
    });
    return true;
  }
  function startNext() {
    if (focus) return !!todo?.length && start(todo[0].card);
    return start();
  }
  useEffect(() => {
    if (!ready || practice || !wantsNext || paused) return;
    const card = focus ? todo[0].card : pick;
    if (card)
      open({
        card,
        sentence: card.sentence,
        attemptId: crypto.randomUUID(),
      });
  }, [ready, practice, wantsNext, paused, pick, progress, open, focus, todo]);

  useHandsFreeVoiceAdapter({
    id: "grammar-deck",
    priority: 25,
    courseKind: focus?.kind || "grammar",
    ready: !!ready,
    itemKey: [level, dailyCount, pick?.id, todo?.length].join("/"),
    snapshot: { level, dailyCount, due: queues.due.length, target: GRAMMAR_DAILY_TARGET },
    hostingStyle: "Offer to practice a grammar pattern. Use next_item when asked.",
    allowedTools: ["next_item", "navigate_app", "get_progress_summary"],
    handlers: { nextItem: () => ({ ok: startNext() }), startFlow: () => ({ ok: startNext() }) },
  });

  async function finish(result) {
    await onComplete(result);
    reviewed.current.add(result.card.id);
    if (useModalStore.getState().grammarPractice === practice) close();
    setNow(Date.now());
  }

  if (error)
    return <Button onClick={() => setRetry((n) => n + 1)}>{grammarCopy.error[lang]}</Button>;
  if (!ready) return <Text>{t.flashcard_session_loading}</Text>;
  const levelCards = cards.filter((c) => c.level === level);
  const collected = levelCards.filter((c) => progress[c.id]?.collected).length;
  const done = focus ? focus.entries.length - todo.length : dailyCount;
  const goal = focus ? focus.entries.length : GRAMMAR_DAILY_TARGET;
  const sections = [
    ["due", t.flashcard_reviews_due],
    ["learning", t.flashcard_learning_card],
    ["weak", t.flashcard_weak_queue],
    ["new", t.flashcard_new_queue],
    ["scheduled", t.flashcard_scheduled_queue],
  ];
  const statusOf = (kind, card) =>
    kind !== "new" ? kind : queues.locked.includes(card) ? "locked" : "active";

  function noteFor(card, snapshot) {
    if (queues.locked.includes(card)) return "";
    if (!snapshot.nextReviewDate || snapshot.isDue) return "";
    return formatAbsoluteReviewTime(snapshot.nextReviewDate, lang);
  }

  return (
    <VStack align="stretch" spacing={6}>
      <VStack
        align="stretch"
        spacing={4}
        p={{ base: 5, md: 6 }}
        bg="var(--app-surface)"
        border="1px solid var(--app-border)"
        borderRadius="3xl"
        style={corners}
        boxShadow="var(--app-shadow-soft)"
      >
        {!focus && (
          <HStack spacing={3} align="stretch" flexWrap="wrap">
            <DashboardStat label={t.flashcard_reviews_due} value={queues.due.length} />
            <DashboardStat
              label={t.flashcard_new_queue}
              value={queues.new.length + queues.locked.length}
            />
            <DashboardStat
              label={grammarCopy.collected[lang]}
              value={`${collected}/${levelCards.length}`}
            />
          </HStack>
        )}
        <Box>
          <HStack justify="space-between" mb={2} fontSize="sm">
            <Text fontWeight="bold">{focus ? focus.title : t.flashcard_daily_target}</Text>
            <Text color="var(--app-text-secondary)">{done}/{goal}</Text>
          </HStack>
          <WaveBar
            value={(done / goal) * 100}
            height={10}
            start="#f0b429"
            end="#f0b429"
            bg="var(--app-surface-muted)"
            border="var(--app-border)"
          />
        </Box>
        {focus && <Button
          size="lg"
          alignSelf={{ base: "stretch", md: "flex-start" }}
          px={10}
          colorScheme="teal"
          isDisabled={!todo.length}
          onClick={startNext}
        >
          {grammarCopy.practice[lang]}
        </Button>}
      </VStack>
      {!focus &&
        sections.map(([kind, title]) => (
          <DeckSection
            key={kind}
            title={title}
            cards={kind === "new" ? [...queues.new, ...queues.locked] : queues[kind]}
            reviewSnapshotMap={snapshots}
            getCardStatus={(card) => statusOf(kind, card)}
            handleCardClick={(card) => start(card)}
            getCardNote={noteFor}
            renderTile={(card, status, onClick) => (
              <GrammarTile
                card={card}
                status={status}
                lang={lang}
                onClick={onClick}
              />
            )}
          />
        ))}
      {practice && (
        <GrammarPractice
          {...practice}
          key={practice.attemptId}
          progress={progress[practice.card.id] || {}}
          lang={lang}
          pauseMs={pauseMs}
          dailyCount={dailyCount}
          focusKind={focus?.kind}
          onComplete={finish}
          onAttempt={onAttempt}
          onAssistance={onAssistance}
          onClose={() => {
            setPaused(true);
            close();
          }}
        />
      )}
    </VStack>
  );
}
