import { Box, Text } from "@chakra-ui/react";
import { FiCheckCircle } from "react-icons/fi";
import { GRAMMAR_INK } from "./grammarLook";

// The marked words sit anywhere in the sentence, in more than one place if needed.
export function MarkedText({ text, offsets = [], color }) {
  const parts = [];
  let end = 0;
  for (const [from, to] of offsets) {
    parts.push(
      text.slice(end, from),
      // The ring takes no room, so marking an ending doesn't split the word.
      <Box as="mark" key={from} bg={color} color={GRAMMAR_INK} borderRadius="4px" boxShadow={`0 0 0 2px ${color}`}>
        {text.slice(from, to)}
      </Box>,
    );
    end = to;
  }
  return (
    <>
      {parts}
      {text.slice(end)}
    </>
  );
}

// What the card's grammar means, on screen the whole time: the rule in words, or
// the pattern beside its translation ("I used to work … = Antes trabajaba …").
export function GrammarTip({ tip, targetLang }) {
  if (!tip) return null;
  const { rule, form, means } = tip;
  return (
    <Box mt={1.5} fontSize="md" fontWeight="semibold" lineHeight="1.4">
      {rule && <Text>{rule}</Text>}
      {form && (
        <Text>
          <bdi lang={targetLang}>{form}</bdi>
          {means && <> = <bdi>{means}</bdi></>}
        </Text>
      )}
    </Box>
  );
}

// What the learner starts from: the sentence to change, the two ideas to join, or
// the sentence with a gap.
export function GrammarPrompt({ sentence, color }) {
  if (sentence.left && sentence.right) {
    return (
      <>
        <Text as="span" display="block">{sentence.left}</Text>
        <Text as="span" display="block" fontSize="0.8em" opacity={0.6} aria-hidden>+</Text>
        <Text as="span" display="block">{sentence.right}</Text>
      </>
    );
  }
  // A yes or no question shows the whole sentence. There is no gap to fill.
  if (sentence.before !== undefined && (sentence.task === "choose" || sentence.task === "complete")) {
    return (
      <>
        {sentence.before}
        <Box
          as="span"
          display="inline-block"
          minW="2.6em"
          h="1.15em"
          mx="0.1em"
          verticalAlign="text-bottom"
          borderRadius="6px"
          bg={color}
          role="img"
          aria-label="…"
        />
        {sentence.after}
      </>
    );
  }
  return <MarkedText text={sentence.from} offsets={sentence.fromOffsets} color={color} />;
}

export function CollectionMark({ collected, label }) {
  return collected ? <FiCheckCircle size={18} role="img" aria-label={label} /> : null;
}
