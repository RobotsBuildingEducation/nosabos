import { Box, Text, VStack } from "@chakra-ui/react";
import { LockMark } from "../paperIcons";
import { APP_SQUIRCLE_SHAPE } from "../theme";
import { taskCopy, threadCopy } from "../data/grammar/copy";
import { GRAMMAR_PAPER_BACKGROUND, GRAMMAR_PAPER_SHADOW, GRAMMAR_INK, GRAMMAR_THREAD_COLORS } from "./grammarLook";

const corners = { cornerShape: APP_SQUIRCLE_SHAPE };

// Preview the prompt without giving away the answer.
export default function GrammarTile({ card, status, lang, onClick }) {
  const { paper } = GRAMMAR_THREAD_COLORS[card.thread];
  const locked = status === "locked";
  const open = ["active", "due", "weak", "learning"].includes(status);
  return (
    <VStack
      as={open ? "button" : "div"}
      type={open ? "button" : undefined}
      onClick={open ? onClick : undefined}
      align="stretch"
      justify="space-between"
      spacing={3}
      w="220px"
      h="280px"
      p={5}
      textAlign="start"
      bg={locked ? "var(--app-surface-muted)" : paper}
      color={locked ? "var(--app-text-secondary)" : GRAMMAR_INK}
      // Resting cards step back, so the ones to practice stand out.
      opacity={open ? 1 : 0.62}
      filter={locked ? "grayscale(1)" : undefined}
      border="2px solid"
      borderColor={locked ? "var(--app-border)" : "rgba(34, 48, 60, 0.18)"}
      borderTopColor={locked ? undefined : "rgba(255,255,255,0.72)"}
      borderLeftColor={locked ? undefined : "rgba(255,255,255,0.48)"}
      boxShadow={open ? GRAMMAR_PAPER_SHADOW : "inset 0 1px 0 rgba(255,255,255,0.4), 0 4px 10px rgba(34,48,60,0.06)"}
      borderRadius="48px"
      style={{ ...corners, backgroundImage: GRAMMAR_PAPER_BACKGROUND, backgroundSize: "28px 28px, 100% 100%", backgroundRepeat: "repeat, no-repeat" }}
      cursor={open ? "pointer" : "default"}
      transition="transform 0.15s ease, box-shadow 0.15s ease"
      _hover={open ? { transform: "translateY(-3px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.85), inset 0 0 0 1px rgba(255,255,255,0.3), 0 3px 0 rgba(34,48,60,0.10), 0 14px 26px rgba(34,48,60,0.16)" } : undefined}
      _focusVisible={{ outline: "3px solid var(--app-text-primary)", outlineOffset: "3px" }}
    >
      <Box>
        <Text fontSize="xs" fontWeight="semibold" opacity={0.85}>{threadCopy[card.thread][lang]}</Text>
        <Text mt={0.5} fontSize="lg" fontWeight="black" lineHeight="1.2" noOfLines={3} dir="auto">
          {taskCopy[card.sentence.task][lang]}
        </Text>
      </Box>
      {locked && <LockMark size={18} />}

    </VStack>
  );
}
