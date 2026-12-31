import React from "react";
import { Box, HStack, Text, VStack } from "@chakra-ui/react";
import { useSeenOnce } from "../hooks/useSeenOnce";
import { FiLock, FiMessageCircle } from "../paperIcons";
import { around, inkStroke, throughPoints } from "./inkBrush";
import InkStroke from "./InkStroke";
import { scoreTones } from "./scoreTones";

// A Score finding its level: it swings a lot after the first answers, then
// calms down onto the line, which is what the learner can really do.
const LEVEL = 18;
const WAVE = Array.from({ length: 121 }, (_, i) => {
  const t = i / 120;
  return [5 + t * 190, LEVEL + 25 * Math.exp(-4.4 * t) * Math.cos(t * Math.PI * 6.4)];
});
const wave = throughPoints(WAVE);
const WAVE_INK = inkStroke({ along: wave.along, length: wave.length, width: 4.6, seed: 9, dry: 0.16, steps: 90 });
const WAVE_GUIDE = `M${WAVE.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;

// What a right and a wrong answer do to the Score. Up for right, down for wrong.
const GROUND = 27;
const bar = (x, height, seed) => ({
  d: inkStroke({
    along: (at) => [x, GROUND + Math.sign(height) * (2.5 + at), 1, 0],
    length: Math.abs(height), width: 7, seed, dry: 0.3, steps: 10,
  }),
  guide: `M${x} ${GROUND}V${GROUND + height + Math.sign(height) * 5}`,
});
const EASY = { right: bar(14, -10, 4), wrong: bar(27, 23, 12) };
const HARD = { right: bar(65, -23, 23), wrong: bar(78, 10, 31) };

const RING = 15;
const RING_START = 2.3;
const ring = (() => {
  const at = (angle) => `${(18 + Math.cos(angle) * RING).toFixed(2)} ${(18 + Math.sin(angle) * RING).toFixed(2)}`;
  const sweep = Math.PI * 1.92;
  return {
    d: inkStroke({ along: around(18, 18, RING, RING_START, -0.7), length: sweep * RING, width: 3.8, seed: 18, dry: 0.42, steps: 26 }),
    guide: `M${at(RING_START)}A${RING} ${RING} 0 0 1 ${at(RING_START + Math.PI)}A${RING} ${RING} 0 0 1 ${at(RING_START + sweep)}`,
  };
})();
const STEP = inkStroke({ along: (at) => [18, at + 40, 1, 0], length: 13, width: 3, seed: 8, dry: 0.45 });

function Drawing({ viewBox, children, ...rest }) {
  return (
    <Box as="svg" viewBox={viewBox} display="block" w="100%" overflow="visible" aria-hidden="true" sx={{ "[dir='rtl'] &": { transform: "scaleX(-1)" } }} {...rest}>
      {children}
    </Box>
  );
}

function Words({ title, body }) {
  return (
    <Box minW={0}>
      <Text fontSize="sm" fontWeight="semibold" lineHeight="1.35" color="var(--app-text-primary)">{title}</Text>
      <Text mt="2px" fontSize="sm" lineHeight="1.45" color="var(--app-text-secondary)">{body}</Text>
    </Box>
  );
}

function Row({ picture, children }) {
  return (
    <HStack align="center" spacing={4} pt={3} borderTop="1px solid var(--app-border)">
      <Box w="92px" flexShrink={0}>{picture}</Box>
      {children}
    </HStack>
  );
}

// "How your Score works", drawn with the same ink as the card it explains.
export default function ScoreInfo({ intro, info, isLightTheme }) {
  const [ref, seen] = useSeenOnce();
  const tones = scoreTones(isLightTheme);
  const brush = (stroke, color, delay, reach = 11) => (
    <InkStroke d={stroke.d} guide={stroke.guide} color={color} reach={reach} painted={seen} seconds={0.5} delay={delay} />
  );

  return (
    <VStack ref={ref} align="stretch" spacing={3}>
      <Text fontSize="sm" lineHeight="1.5" color="var(--app-text-secondary)">{intro}</Text>

      <Box pt={1}>
        <Drawing viewBox="0 0 200 46" mb={2}>
          <path d={`M2 ${LEVEL}H198`} stroke={tones.track} strokeWidth="1.2" strokeLinecap="round" />
          <InkStroke d={WAVE_INK} guide={WAVE_GUIDE} color={tones.accent} reach={9} painted={seen} seconds={2.2} delay={0.2} />
        </Drawing>
        <Words title={info.timeTitle} body={info.timeBody} />
      </Box>

      <Row
        picture={(
          <>
            <Drawing viewBox="0 0 92 54">
              <path d={`M4 ${GROUND}H37M55 ${GROUND}H88`} stroke={tones.track} strokeWidth="1.5" strokeLinecap="round" />
              {brush(EASY.right, tones.accent, 0.5)}
              {brush(EASY.wrong, tones.fall, 0.65)}
              {brush(HARD.right, tones.accent, 0.8)}
              {brush(HARD.wrong, tones.fall, 0.95)}
            </Drawing>
            <HStack spacing={0} mt={1} fontSize="11px" fontWeight="medium" lineHeight="1.2" color="var(--app-text-secondary)" textAlign="center">
              <Text flex="1" fontSize="inherit">{info.easy}</Text>
              <Text flex="1" fontSize="inherit">{info.hard}</Text>
            </HStack>
          </>
        )}
      >
        <Words title={info.weightTitle} body={info.weightBody} />
      </Row>

      <Row
        picture={(
          <Box position="relative" w="36px" mx="auto" color="var(--app-text-primary)">
            <Drawing viewBox="0 0 36 92">
              {brush(ring, tones.accent, 0.9, 7)}
              <InkStroke d={STEP} color={tones.accent} />
              <circle cx="18" cy="74" r={RING} fill="none" stroke={tones.track} strokeWidth="1.5" />
            </Drawing>
            <Box position="absolute" top="0" left="0" boxSize="36px" display="grid" placeItems="center">
              <FiMessageCircle size={14} aria-hidden="true" />
            </Box>
            <Box position="absolute" bottom="0" left="0" boxSize="36px" display="grid" placeItems="center" opacity={0.45} filter="grayscale(1)">
              <FiLock size={14} aria-hidden="true" />
            </Box>
          </Box>
        )}
      >
        <Words title={info.milestoneTitle} body={info.milestoneBody} />
      </Row>
    </VStack>
  );
}
