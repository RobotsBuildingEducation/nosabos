import React from "react";
import { Box, HStack, Text } from "@chakra-ui/react";
import { useSeenOnce } from "../hooks/useSeenOnce";
import { challengeCompleteText } from "../utils/chapterCompletion";
import { CIRCLE, RINGS, challengeIcon } from "./challengeArt";
import InkStroke from "./InkStroke";
import { scoreTones } from "./scoreTones";

const PAPER = "#fdf8ef", INK = "#2c2320";
const tones = scoreTones(true);

// Inside a celebration: the challenge that was just completed, on a slip of the
// Score card's paper. Its circle is painted in front of the learner.
export default function ChallengeCompleteNote({ challenge, appLanguage }) {
  const [ref, seen] = useSeenOnce();
  if (!challenge) return null;
  const Icon = challengeIcon(challenge);
  const ring = RINGS[challenge.score % RINGS.length];
  return (
    <HStack ref={ref} data-challenge-complete w="100%" spacing={3} px={3} py={2} borderRadius="16px" bg={PAPER} color={INK} textAlign="start">
      <Box position="relative" flexShrink={0} w={`${CIRCLE}px`} h={`${CIRCLE}px`} display="grid" placeItems="center">
        <Box as="svg" viewBox={`0 0 ${CIRCLE} ${CIRCLE}`} position="absolute" inset={0} w="100%" h="100%" overflow="visible" aria-hidden="true">
          <InkStroke d={ring.d} guide={ring.guide} color={tones.accent} reach={8} painted={seen} seconds={0.9} delay={0.45} />
        </Box>
        <Icon size={18} aria-hidden="true" />
      </Box>
      <Box minW={0}>
        <Text fontSize="xs" lineHeight="1.4" fontWeight="semibold" color={tones.accentText}>{challengeCompleteText(appLanguage)}</Text>
        <Text fontSize="sm" lineHeight="1.35" fontWeight="semibold" color={INK}>{challenge[appLanguage] || challenge.en}</Text>
      </Box>
    </HStack>
  );
}
