import { useEffect, useMemo, useState } from "react";
import { Box, Button, HStack, Text, VStack } from "@chakra-ui/react";
import { motion, AnimatePresence } from "framer-motion";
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
import { grammarQueues, pickGrammarForFocus } from "../utils/grammarReview";
import useModalStore from "../hooks/useModalStore";
import { useHandsFreeVoiceAdapter } from "../hooks/useHandsFreeVoiceStore";

const MotionBox = motion(Box);
const EMPTY = [];
const neverHeld = () => false;
// A beat after a saved card, so whatever it finished can claim the screen first.
const AFTER_CARD_MS = 140;
const HELD_RECHECK_MS = 120;
const corners = { cornerShape: APP_SQUIRCLE_SHAPE };

export default function GrammarDeck({
  targetLang,
  lang,
  level,
  progress,
  dailyCount,
  languageXp,
  pauseMs,
  onComplete,
  onAttempt,
  onAssistance,
  onStruggle,
  dailyActive,
  focus,
  isHeld = neverHeld, // true while a celebration is on screen or on its way
}) {
  const t = translations[lang] || translations.en;
  const [loaded, setLoaded] = useState(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [paused, setPaused] = useState(false);
  // A card was just saved: the deck is only the backdrop until the next card
  // opens or the celebrations are over.
  const [settling, setSettling] = useState(false);
  const [now, setNow] = useState(Date.now);
  const sessionKey = focus?.ownerKey || (dailyActive ? "daily" : "browse");
  const [session, setSession] = useState({});
  const currentSession = session.key === sessionKey ? session : {};
  useEffect(() => {
    setSession({});
    setPaused(false);
  }, [sessionKey, level]);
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
    return () => clearInterval(timer);
  }, []);
  // The deck stays mounted between levels, so leaving a level (or the mode)
  // puts its open card away.
  useEffect(() => {
    return close;
  }, [level, close]);
  useEffect(() => {
    let active = true;
    setError(false);
    const levels = [level, ...extraLevels.split(",").filter(Boolean)];
    Promise.all(levels.map((l) => loadGrammarLevel(targetLang, l, lang)))
      .then((decks) => {
        if (!active) return;
        if (!decks[0].length) setError(true);
        else setLoaded({ targetLang, levels, lang, cards: decks.flat() });
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [targetLang, lang, level, extraLevels, retry]);

  // Needing fewer levels than before keeps the page up while the deck reloads.
  const ready =
    progress != null &&
    loaded?.targetLang === targetLang &&
    loaded?.levels[0] === level &&
    loaded.lang === lang &&
    extraLevels.split(",").every((l) => !l || loaded.levels.includes(l));
  const cards = ready ? loaded.cards : EMPTY;
  const snapshots = useMemo(
    () =>
      new Map(cards.map((c) => [c.id, getFlashcardReviewSnapshot(progress[c.id], new Date(now))])),
    [cards, progress, now],
  );
  const queues = grammarQueues(cards, snapshots, progress, level, now);
  const selection = pickGrammarForFocus(queues, snapshots, focus, currentSession, now);
  const pick = selection?.card;
  const practiceStatus = selection?.practiceStatus;
  // A focus has no entries until its cards are picked.
  const todo = focus?.entries?.filter((item) => !focus.outcomes[item.id]?.success);
  const wantsNext = focus ? !!todo?.length : dailyActive && dailyCount < GRAMMAR_DAILY_TARGET;
  const opensNext = ready && !practice && !paused && wantsNext && !!pick;
  const isBackdrop = !paused && (settling || opensNext || (!!focus && !todo));

  function start(card = pick) {
    if (!ready || !card || (!focus && queues.locked.includes(card))) return false;
    setPaused(false);
    open({
      practiceStatus: card === pick ? practiceStatus : undefined,
      card,
      sentence: card.sentence,
      attemptId: crypto.randomUUID(),
    });
    return true;
  }
  function startNext() {
    return start();
  }
  useEffect(() => {
    if (practice || paused || !(settling || opensNext)) return;
    let timer = null;
    const tick = () => {
      if (isHeld()) {
        timer = setTimeout(tick, HELD_RECHECK_MS);
        return;
      }
      setSettling(false);
      if (opensNext)
        open({
          practiceStatus,
          card: pick,
          sentence: pick.sentence,
          attemptId: crypto.randomUUID(),
        });
    };
    timer = setTimeout(tick, settling ? AFTER_CARD_MS : 0);
    return () => clearTimeout(timer);
  }, [practice, paused, settling, opensNext, pick, practiceStatus, open, isHeld]);

  useHandsFreeVoiceAdapter({
    id: "grammar-deck",
    priority: 25,
    courseKind: focus?.kind || "grammar",
    // The voice never talks about the deck while a card or window is coming.
    ready: ready && !isBackdrop,
    itemKey: [level, dailyCount, pick?.id, todo?.length].join("/"),
    snapshot: { level, dailyCount, due: queues.due.length, target: GRAMMAR_DAILY_TARGET },
    hostingStyle: "Offer to practice a grammar pattern. Use next_item when asked.",
    allowedTools: ["next_item", "navigate_app", "get_progress_summary"],
    handlers: { nextItem: () => ({ ok: startNext() }), startFlow: () => ({ ok: startNext() }) },
  });

  async function finish(result) {
    await onComplete(result);
    const status = practice?.practiceStatus;
    setSession({
      key: sessionKey,
      last: result.card.id,
      reviewed: new Set(currentSession.reviewed).add(result.card.id),
      weak: status === "weak" ? (currentSession.weak || 0) + 1 : status === "active" ? 0 : currentSession.weak,
    });
    setSettling(true);
    if (useModalStore.getState().grammarPractice === practice) close();
    setNow(Date.now());
  }

  if (error)
    return <Button onClick={() => setRetry((n) => n + 1)}>{grammarCopy.error[lang]}</Button>;
  const levelCards = cards.filter((c) => c.level === level);
  const collected = levelCards.filter((c) => progress[c.id]?.collected).length;
  const done = focus ? (todo ? focus.entries.length - todo.length : 0) : dailyCount;
  const goal = focus ? focus.entries?.length : GRAMMAR_DAILY_TARGET;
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

  // Loads like Vocabulary: the space is held, then the whole page fades in.
  return (
    <Box w="100%" minH="500px" position="relative">
      <AnimatePresence initial={false} mode="wait">
        {ready ? (
          <MotionBox
            key={`${targetLang}:${level}`}
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            style={{ willChange: "opacity, transform" }}
          >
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
                    {!!goal && <Text color="var(--app-text-secondary)">{done}/{goal}</Text>}
                  </HStack>
                  {goal ? (
                    <WaveBar
                      value={(done / goal) * 100}
                      height={10}
                      start="#f0b429"
                      end="#f0b429"
                      bg="var(--app-surface-muted)"
                      border="var(--app-border)"
                    />
                  ) : (
                    <Text fontSize="sm" color="var(--app-text-secondary)">
                      {t.flashcard_session_loading}
                    </Text>
                  )}
                </Box>
                {todo && (
                  <Button
                    size="lg"
                    alignSelf={{ base: "stretch", md: "flex-start" }}
                    px={10}
                    colorScheme="teal"
                    isDisabled={!todo.length}
                    onClick={startNext}
                  >
                    {grammarCopy.practice[lang]}
                  </Button>
                )}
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
                      <GrammarTile card={card} status={status} lang={lang} onClick={onClick} />
                    )}
                  />
                ))}
            </VStack>
          </MotionBox>
        ) : null}
      </AnimatePresence>
      {ready && practice && (
        <GrammarPractice
          {...practice}
          key={practice.attemptId}
          progress={progress[practice.card.id] || {}}
          lang={lang}
          pauseMs={pauseMs}
          dailyCount={dailyCount}
          languageXp={languageXp}
          focusKind={focus?.kind}
          onComplete={finish}
          onAttempt={onAttempt}
          onAssistance={onAssistance}
          onStruggle={onStruggle}
          onClose={() => {
            setPaused(true);
            close();
          }}
        />
      )}
    </Box>
  );
}
