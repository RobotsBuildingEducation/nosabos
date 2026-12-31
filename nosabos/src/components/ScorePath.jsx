import React, { useEffect, useMemo, useRef } from "react";
import { Box, HStack, Text, VStack } from "@chakra-ui/react";
import { useSeenOnce } from "../hooks/useSeenOnce";
import { SCORE_MILESTONES } from "../utils/scoreMilestones";
import { around, inkStroke, straight } from "./inkBrush";
import InkStroke from "./InkStroke";
import { scoreTones } from "./scoreTones";

const CELL = 96;
const GAP = 12;
const CIRCLE = 44;
// The stretch being walked right now gets extra room, so its progress is easy to read.
const STRETCH = 84;
const AIR = 7; // clear space between a circle and the line
const BRUSH = 14; // height of the strip a line is painted in
const LINK = CELL + GAP - CIRCLE - AIR * 2;
const ROAD = LINK + STRETCH;

const lineBox = (width) => ({
  position: "absolute",
  top: `${(CIRCLE - BRUSH) / 2}px`,
  h: `${BRUSH}px`,
  w: `${width}px`,
  // Plain CSS, so it follows the reading direction of the page.
  style: { insetInlineStart: `calc(50% + ${CIRCLE / 2 + AIR}px)` },
});

// A few brushed circles and lines, used in turn so that neighbours differ.
const RING = CIRCLE / 2 - 2.6;
const RINGS = [2.2, 2.75, 1.85, 2.5, 3.05].map((start, i) => {
  const sweep = Math.PI * 2 * (0.95 + (i % 3) * 0.012);
  const at = (angle) => `${(22 + Math.cos(angle) * RING).toFixed(2)} ${(22 + Math.sin(angle) * RING).toFixed(2)}`;
  return {
    d: inkStroke({ along: around(22, 22, RING, start, -0.9), length: sweep * RING, width: 4.4, seed: 11 + i * 7, dry: 0.42, steps: 26 }),
    guide: `M${at(start)}A${RING} ${RING} 0 0 1 ${at(start + Math.PI)}A${RING} ${RING} 0 0 1 ${at(start + sweep)}`,
  };
});
const LINKS = [3, 8, 21, 34].map((seed) => inkStroke({ along: straight(BRUSH / 2), length: LINK, width: 3, seed, dry: 0.45 }));

function Strip({ width, children, ...rest }) {
  return (
    <Box {...lineBox(width)} {...rest}>
      <Box as="svg" viewBox={`0 0 ${width} ${BRUSH}`} display="block" w="100%" h="100%" overflow="visible" aria-hidden="true" sx={{ "[dir='rtl'] &": { transform: "scaleX(-1)" } }}>
        {children}
      </Box>
    </Box>
  );
}

function NextLine({ fill, seen, tones, label }) {
  // A touch of ink always shows, so the first answers on a new stretch count.
  const length = fill > 0 ? Math.max(11, fill * ROAD) : 0;
  const stroke = useMemo(
    () => inkStroke({ along: straight(BRUSH / 2), length, width: Math.min(8.5, 3.5 + length * 0.2), seed: 5, dry: Math.min(0.5, 34 / Math.max(1, length)), steps: 20 }),
    [length],
  );
  return (
    <Strip
      width={ROAD}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(fill * 100)}
      data-score-stretch
    >
      <path d={`M0 ${BRUSH / 2}H${ROAD}`} stroke={tones.track} strokeWidth="1.5" strokeLinecap="round" />
      <InkStroke d={stroke} color={tones.accent} guide={`M-3 ${BRUSH / 2}H${length + 3}`} painted={seen} seconds={1.2} delay={0.65} />
    </Strip>
  );
}

// The trail of things a learner can do, one landmark after another: an ensō, the
// circle drawn in one stroke of the brush, for what is reached, a stroke still
// being painted for the stretch being walked, and pale circles for what is ahead.
export default function ScorePath({ progress, fill, icons, fallbackIcon, appLanguage, isLightTheme }) {
  const [ref, seen] = useSeenOnce();
  const scrollRef = useRef(null);
  const tones = scoreTones(isLightTheme);
  const reachedCount = progress.reached.length;
  const last = reachedCount - 1;

  // Bring the stretch being walked to the middle. Measured on screen, so it
  // works in both reading directions.
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      const box = scrollRef.current;
      const target = box?.querySelector("[data-score-stretch]") || box?.querySelector("[data-current='true']") || box?.querySelector("article");
      if (!target) return;
      const a = box.getBoundingClientRect(), b = target.getBoundingClientRect();
      box.scrollBy({ left: b.left + b.width / 2 - (a.left + a.width / 2), behavior: "smooth" });
    }, 60);
    return () => clearTimeout(timeoutId);
  }, [progress.score]);

  return (
    <Box ref={ref} mt={5} mx={{ base: -4, md: -5 }}>
      <Box
        ref={scrollRef}
        position="relative"
        px={{ base: 4, md: 5 }}
        py={2}
        overflowX="auto"
        overflowY="hidden"
        sx={{
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": { display: "none" },
          msOverflowStyle: "none",
          WebkitOverflowScrolling: "touch",
        }}
      >
        <HStack align="start" spacing={`${GAP}px`} display="inline-flex" minW="max-content">
          {SCORE_MILESTONES.map((item, index) => {
            const reached = index <= last;
            const current = reached ? index === last : reachedCount === 0 && index === 0;
            const next = SCORE_MILESTONES[index + 1];
            const walking = reached && index === last && Boolean(next);
            const Icon = icons[item.icon] || fallbackIcon;
            return (
              <VStack
                key={item.score}
                data-current={current}
                as="article"
                position="relative"
                align="center"
                spacing={2}
                w={`${CELL}px`}
                flexShrink={0}
                marginInlineEnd={walking ? `${STRETCH}px` : undefined}
              >
                {walking ? (
                  <NextLine fill={fill} seen={seen} tones={tones} label={next[appLanguage] || next.en} />
                ) : next ? (
                  <Strip width={LINK}>
                    {reached
                      ? <InkStroke d={LINKS[index % LINKS.length]} color={tones.accent} />
                      : <path d={`M0 ${BRUSH / 2}H${LINK}`} stroke={tones.track} strokeWidth="1.5" strokeLinecap="round" />}
                  </Strip>
                ) : null}
                <Box position="relative" w={`${CIRCLE}px`} h={`${CIRCLE}px`} display="grid" placeItems="center" color="var(--app-text-primary)">
                  <Box as="svg" viewBox={`0 0 ${CIRCLE} ${CIRCLE}`} position="absolute" inset={0} w="100%" h="100%" overflow="visible" aria-hidden="true">
                    {reached ? (
                      <InkStroke
                        d={RINGS[index % RINGS.length].d}
                        guide={current ? RINGS[index % RINGS.length].guide : undefined}
                        color={tones.accent}
                        reach={8}
                        painted={seen}
                        seconds={0.9}
                      />
                    ) : (
                      <circle cx={CIRCLE / 2} cy={CIRCLE / 2} r={RING} fill="none" stroke={tones.track} strokeWidth="1.5" />
                    )}
                  </Box>
                  <Box display="grid" placeItems="center" opacity={reached ? 1 : 0.38} filter={reached ? undefined : "grayscale(1)"}>
                    <Icon size={18} aria-hidden="true" />
                  </Box>
                </Box>
                <Text
                  fontSize="xs"
                  lineHeight="1"
                  fontWeight="semibold"
                  letterSpacing="0.04em"
                  fontVariantNumeric="tabular-nums"
                  color={reached ? tones.accentText : "var(--app-text-muted)"}
                >
                  {item.score}
                </Text>
                <Text
                  fontSize="xs"
                  textAlign="center"
                  fontWeight="medium"
                  color={reached ? "var(--app-text-primary)" : "var(--app-text-secondary)"}
                  lineHeight="1.35"
                  minH="48px"
                >
                  {item[appLanguage] || item.en}
                </Text>
              </VStack>
            );
          })}
        </HStack>
      </Box>
    </Box>
  );
}
