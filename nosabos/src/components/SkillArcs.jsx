import React, { useMemo } from "react";
import { Box, Text } from "@chakra-ui/react";
import { useSeenOnce } from "../hooks/useSeenOnce";
import { around, inkStroke } from "./inkBrush";
import InkStroke from "./InkStroke";
import { scoreTones } from "./scoreTones";

const RADIUS = 43;
const HALF = Math.PI * RADIUS;
const TRACK = `M${50 - RADIUS} 50A${RADIUS} ${RADIUS} 0 0 1 ${50 + RADIUS} 50`;

function BrushedArc({ progress, seed, seen, delay, color }) {
  const full = progress >= 1;
  const length = progress > 0 ? Math.max(11, progress * HALF) : 0;
  const stroke = useMemo(
    () => inkStroke({ along: around(50, 50, RADIUS, Math.PI), length, width: Math.min(9.5, 3.5 + length * 0.2), seed, dry: full ? 0.12 : Math.min(0.5, 40 / Math.max(1, length)), steps: 22 }),
    [length, seed, full],
  );
  const end = Math.PI + Math.min(Math.PI - 0.001, length / RADIUS + 0.06);
  const guide = `M${50 - RADIUS} 56V50A${RADIUS} ${RADIUS} 0 0 1 ${(50 + Math.cos(end) * RADIUS).toFixed(2)} ${(50 + Math.sin(end) * RADIUS).toFixed(2)}${full ? "V56" : ""}`;
  return <InkStroke d={stroke} color={color} guide={guide} painted={seen} seconds={1.1} delay={delay} />;
}

// Every skill as half an ensō, brushed as far as it is toward its next level,
// with the level inside. They sit side by side where there is room, three and two on a phone.
export default function SkillArcs({ skills, isLightTheme }) {
  const [ref, seen] = useSeenOnce();
  const tones = scoreTones(isLightTheme);
  return (
    <Box ref={ref} pt={1} sx={{ containerType: "inline-size" }}>
      <Box display="flex" flexWrap="wrap" justifyContent="center" columnGap="16px" rowGap={5}>
        {skills.map(({ skill, label, level, progress, tag, tagColor }, index) => {
          const percent = Math.round(progress * 100);
          return (
            <Box
              key={skill}
              textAlign="center"
              flex="0 0 auto"
              w="calc((100% - 32px) / 3)"
              sx={{ "@container (min-width: 420px)": { width: "calc((100% - 64px) / 5)" } }}
            >
              <Box position="relative" maxW="88px" mx="auto" role="img" aria-label={`${label}: ${level}, ${percent}%`}>
                <Box as="svg" viewBox="0 0 100 54" display="block" w="100%" overflow="visible" aria-hidden="true" sx={{ "[dir='rtl'] &": { transform: "scaleX(-1)" } }}>
                  {progress < 1 ? <path d={TRACK} fill="none" stroke={tones.track} strokeWidth="1.7" strokeLinecap="round" /> : null}
                  <BrushedArc progress={progress} seed={19 + index * 13} seen={seen} delay={0.15 + index * 0.12} color={tones.accent} />
                </Box>
                <Text
                  position="absolute"
                  insetX={0}
                  bottom="0"
                  fontSize={level.length > 2 ? "14px" : "18px"}
                  lineHeight="1"
                  fontWeight="semibold"
                  letterSpacing="0.02em"
                  whiteSpace="nowrap"
                  color="var(--app-text-primary)"
                  aria-hidden="true"
                >
                  {level}
                </Text>
              </Box>
              <Text mt={2} mx="-8px" fontSize="xs" overflowWrap="normal" wordBreak="normal" fontWeight="medium" lineHeight="1.3" color="var(--app-text-secondary)">
                {label}
              </Text>
              {tag ? (
                <Text mt="2px" mx="-6px" fontSize="10px" fontWeight="semibold" lineHeight="1.3" color={tagColor}>{tag}</Text>
              ) : null}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
