import { Text } from "@chakra-ui/react";
import { grammarQuestion, threadCopy } from "../data/grammar/copy";
import { GRAMMAR_THREAD_COLORS } from "./grammarLook";
import { DeckTile } from "./DeckParts";

export default function GrammarTile({ card, status, lang, onClick }) {
  const open = ["active", "due", "weak", "learning"].includes(status);
  return (
    <DeckTile
      card={{ cefrLevel: card.level }}
      status={status}
      accent={GRAMMAR_THREAD_COLORS[card.thread].paper}
      asButton={open}
      onClick={open ? onClick : undefined}
      title={
        <>
          <Text as="span" display="block" mb={2} fontSize="xs" fontWeight="semibold" opacity={0.85}>
            {threadCopy[card.thread][lang]}
          </Text>
          <Text as="span" display="block" fontSize="lg" noOfLines={5} dir="auto">
            {grammarQuestion(card, card.sentence, lang).instruction}
          </Text>
        </>
      }
    />
  );
}
