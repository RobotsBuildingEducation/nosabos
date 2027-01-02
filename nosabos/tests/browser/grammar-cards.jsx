/* eslint-disable react-refresh/only-export-components -- Local standalone practice, with in-memory progress. */
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Box, Button, ChakraProvider, Text, VStack } from "@chakra-ui/react";
import { ensureTranslationsLoaded } from "../../src/utils/translation";
import { theme } from "../../src/theme";
import { useThemeStore } from "../../src/useThemeStore";
import "../../src/index.css";
import { hasGrammarDeck } from "../../src/data/grammar/constants";
import { loadGrammarLevel } from "../../src/data/grammar/loader";
import useModalStore from "../../src/hooks/useModalStore";
import GrammarDeck from "../../src/components/GrammarDeck";
import GrammarPractice from "../../src/components/GrammarPractice";
import { grammarCredit } from "../../src/utils/grammarReview";
import { buildFlashcardReviewUpdate } from "../../src/utils/flashcardReview";

const params = new URLSearchParams(location.search);
const targetLang = params.get("target") || "es";
if (!hasGrammarDeck(targetLang)) throw new Error("Unknown grammar target " + targetLang);
const lang = params.get("lang") || "en";
const level = params.get("level") || "Pre-A1";
// ?card=present-ar opens that card at once, &sentence=3 on its third sentence.
const slug = params.get("card");
const openCard = slug && (await loadGrammarLevel(targetLang, level, lang)).filter((c) => c.slug === slug)[Number(params.get("sentence") || 1) - 1];
if (slug && !openCard) throw new Error("No card " + slug + " in " + level);
// ?play=used plays every card of one pattern in a row. Closing a card skips it.
const play = params.get("play");
const round = play ? (await loadGrammarLevel(targetLang, level, lang)).filter((c) => c.slug === play) : [];
if (play && !round.length) throw new Error("No cards for " + play + " in " + level);
await ensureTranslationsLoaded(lang);
document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
useThemeStore.getState().syncThemeMode(params.get("theme") || "light");
localStorage.setItem("appLanguage", lang);

function Preview() {
  const [progress, setProgress] = useState({});
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!openCard) return;
    useModalStore.getState().openGrammarPractice({
      card: openCard,
      sentence: openCard.sentence,
      attemptId: crypto.randomUUID(),
    });
  }, []);
  return (
    <Box maxW="1100px" mx="auto" p={4}>
      <GrammarDeck
        targetLang={targetLang}
        lang={lang}
        level={level}
        progress={progress}
        dailyCount={count}
        dailyActive={params.has("focus")}
        pauseMs={2000}
        onComplete={(result) => {
          const id = result.card.id;
          const prior = progress[id] || {};
          setProgress({
            ...progress,
            [id]: {
              ...buildFlashcardReviewUpdate(prior, result.rating),
              ...grammarCredit(prior, result),
              cefrLevel: result.card.level,
            },
          });
          setCount((n) => n + 1);
        }}
      />
    </Box>
  );
}

function PlayThrough() {
  const [at, setAt] = useState(0);
  const card = round[at];
  const next = () => setAt((n) => n + 1);
  return (
    <VStack p={4} spacing={4}>
      <Text fontWeight="bold">{Math.min(at + 1, round.length)} / {round.length}</Text>
      {card ? (
        <GrammarPractice
          key={card.id}
          card={card}
          sentence={card.sentence}
          attemptId={card.id}
          lang={lang}
          pauseMs={2000}
          onClose={next}
          onComplete={next}
        />
      ) : <Button onClick={() => setAt(0)}>Play again</Button>}
    </VStack>
  );
}

createRoot(document.getElementById("root")).render(
  <ChakraProvider theme={theme}>
    {play ? <PlayThrough /> : <Preview />}
  </ChakraProvider>,
);
