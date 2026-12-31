/* eslint-disable react-refresh/only-export-components -- Standalone browser preview. */
// Flip a flashcard, then see what the Memory list saved. No account: nothing
// reaches the database. /tests/browser/review-help.html?lang=es&target=en&theme=dark
// Add &view=vocabulary or &view=grammar for real exercises with their help button,
// or &view=assistant for the menu assistant.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Box, Button, ChakraProvider, HStack } from "@chakra-ui/react";
import { theme } from "../../src/theme";
import { useThemeStore } from "../../src/useThemeStore";
import useLanguage from "../../src/hooks/useLanguage";
import useUserStore from "../../src/hooks/useUserStore";
import "../../src/index.css";
import FlashcardPractice from "../../src/components/FlashcardPractice";
import Vocabulary from "../../src/components/Vocabulary";
import GrammarBook from "../../src/components/GrammarBook";
import HelpChatFab from "../../src/components/HelpChatFab";
import CompanionMemoryList from "../../src/components/CompanionMemoryList";
import { captureAssistantQuestion, captureCompanionMemory } from "../../src/utils/companionMemory";
import { loadFlashcardsForLevels } from "../../src/data/flashcards/index.js";

const query = new URLSearchParams(window.location.search);
const lang = query.get("lang") || "en", target = query.get("target") || "es";
useThemeStore.getState().syncThemeMode(query.get("theme") || "light");
document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
await useLanguage.getState().setLanguage(lang);
useUserStore.setState({ user: { appLanguage: lang, companionMemory: {}, companionBucketsLoaded: { [target]: true }, progress: { targetLang: target, supportLang: lang } } });
window.clearReview = () => useUserStore.getState().patchUser({ companionMemory: {} });
window.checkQuestion = (question, reply, more) => captureAssistantQuestion({ targetLang: target, supportLang: lang, question, reply, ...more });
window.reviewNotes = () => useUserStore.getState().user.companionMemory?.[target]?.notes || [];
const cards = (await loadFlashcardsForLevels(["A1"])).slice(0, 6);

const lessonHelp = (assisted) => captureCompanionMemory({
  targetLang: target, supportLang: lang, sourceMode: "grammar", cefrLevel: "A1",
  concept: "Ayer yo ___ al mercado.", userAnswer: assisted ? "" : "voy",
  assisted, gradedOutcome: false,
  helpText: assisted ? "La respuesta es **fui**. Es el pasado de \"ir\" para \"yo\"." : "",
});

const Lesson = { vocabulary: Vocabulary, grammar: GrammarBook }[query.get("view")];
const content = { topic: "going to the market", focusPoints: ["food words", "past tense of ir"], words: ["mercado", "pan", "agua"] };

function Preview() {
  const [index, setIndex] = useState(-1);
  const [chatOpen, setChatOpen] = useState(query.get("view") === "assistant");
  return (
    <Box maxW="480px" mx="auto" p={4}>
      <HStack mb={4} flexWrap="wrap">
        {cards.map((card, i) => <Button key={card.id} size="sm" onClick={() => setIndex(i)}>{card.concept[lang] || card.concept.en}</Button>)}
        <Button size="sm" onClick={() => lessonHelp(true)}>Lesson: help</Button>
        <Button size="sm" onClick={() => lessonHelp(false)}>Lesson: miss</Button>
      </HStack>
      {Lesson && <Lesson userLanguage={lang} lesson={{ id: "preview-a1", xpReward: 100 }} lessonContent={content} onSkip={null} />}
      {query.get("view") === "assistant" && (
        <HelpChatFab progress={{ targetLang: target, supportLang: lang }} appLanguage={lang}
          isOpen={chatOpen} onOpen={() => setChatOpen(true)} onClose={() => setChatOpen(false)} />
      )}
      {!chatOpen && <CompanionMemoryList targetLang={target} lang={lang} />}
      {index >= 0 && (
        <FlashcardPractice key={index} card={cards[index]} isOpen targetLang={target} supportLang={lang}
          onClose={() => setIndex(-1)} onComplete={() => setIndex(-1)} />
      )}
    </Box>
  );
}

createRoot(document.getElementById("root")).render(<ChakraProvider theme={theme}><Preview /></ChakraProvider>);
