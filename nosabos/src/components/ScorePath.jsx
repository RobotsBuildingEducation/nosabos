import React, { useLayoutEffect, useMemo, useRef } from "react";
import { Box, HStack, Text } from "@chakra-ui/react";
import { useSeenOnce } from "../hooks/useSeenOnce";
import { FiCheck, FiLock } from "../paperIcons";
import { CHALLENGE_QUIZZES } from "../utils/challengeQuizzes";
import { CIRCLE, RING, RINGS, challengeIcon } from "./challengeArt";
import { inkStroke } from "./inkBrush";
import InkStroke from "./InkStroke";
import { scoreTones } from "./scoreTones";

const AIR = 6; // clear space between a circle and the line
const BRUSH = 14; // width of the strip a line is painted in
const LINK = 22;
const GAP = LINK + AIR * 2;
// The stretch being walked right now gets extra room, so its progress is easy to read.
const ROAD = 58;
// Room for about three rows. The rest is a swipe away, up for what is done and
// down for what is still to come.
const WINDOW = 288;
const TOP = 8; // from the header down to the first row
const EDGE = "linear-gradient(transparent, #000 10px, #000 calc(100% - 22px), transparent)";

const down = (at) => [BRUSH / 2, at, 1, 0];
const bare = (length) => `M${BRUSH / 2} 0V${length}`;

// A few brushed lines, used in turn so that neighbours differ.
const LINKS = [3, 8, 21, 34].map((seed) => inkStroke({ along: down, length: LINK, width: 3, seed, dry: 0.45 }));

// Fills the space from one circle to the next, also when long text makes a row taller.
function Strip({ length, children, ...rest }) {
  return (
    <Box position="absolute" top={`${CIRCLE + AIR}px`} bottom={`${AIR}px`} w={`${BRUSH}px`} style={{ insetInlineStart: `${(CIRCLE - BRUSH) / 2}px` }} {...rest}>
      <Box as="svg" viewBox={`0 0 ${BRUSH} ${length}`} preserveAspectRatio="none" display="block" w="100%" h="100%" overflow="visible" aria-hidden="true">
        {children}
      </Box>
    </Box>
  );
}

function NextLine({ fill, seen, tones, label }) {
  // A touch of ink always shows, so the first answers on a new stretch count.
  const length = fill > 0 ? Math.max(11, fill * ROAD) : 0;
  const stroke = useMemo(
    () => inkStroke({ along: down, length, width: Math.min(8.5, 3.5 + length * 0.2), seed: 5, dry: Math.min(0.5, 34 / Math.max(1, length)), steps: 20 }),
    [length],
  );
  return (
    <Strip
      length={ROAD}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(fill * 100)}
    >
      <path d={bare(ROAD)} stroke={tones.track} strokeWidth="1.5" strokeLinecap="round" />
      <InkStroke d={stroke} color={tones.accent} guide={`M${BRUSH / 2} -3V${length + 3}`} painted={seen} seconds={1.2} delay={0.65} />
    </Strip>
  );
}

// The line is the Score, painted down as far as it has come. The circles on it
// are challenges: gray with a lock until the Score gets there, honey while it is
// in progress, and an ensō, the circle drawn in one stroke of the brush, once it
// is completed. Nothing here is pressed: the Score and the quizzes move it all.
export default function ScorePath({ challenges, progress, fill, appLanguage, isLightTheme, copy }) {
  const [ref, seen] = useSeenOnce();
  const placedRef = useRef(false);
  const tones = scoreTones(isLightTheme);
  const last = progress.reached.length - 1;
  const lastDone = challenges.map((item) => item.state).lastIndexOf("done");

  // Opens at the learner's place on the line, with the challenge before it on top
  // and the next one to unlock at the bottom, and follows when the Score moves.
  // Always starts on a whole row. Only this box scrolls, never the page.
  useLayoutEffect(() => {
    const box = ref.current;
    const here = box?.querySelector("[data-here]");
    if (!here) return;
    const calm = !placedRef.current || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    placedRef.current = true;
    box.scrollBy({ top: here.getBoundingClientRect().top - box.getBoundingClientRect().top - TOP, behavior: calm ? "auto" : "smooth" });
  }, [ref, progress.score, appLanguage]);

  return (
    <Box
      ref={ref}
      role="region"
      aria-label={copy.challenges}
      tabIndex={0}
      mt={1}
      maxH={`${WINDOW}px`}
      overflowY="auto"
      overflowX="hidden"
      borderRadius="12px"
      _focusVisible={{ outline: "none", boxShadow: "outline" }}
      sx={{
        scrollbarWidth: "none",
        "&::-webkit-scrollbar": { display: "none" },
        msOverflowStyle: "none",
        WebkitOverflowScrolling: "touch",
        // Comes to rest on a whole row, never on half a title under the header.
        scrollSnapType: "y proximity",
        scrollPaddingTop: `${TOP}px`,
        "& li": { scrollSnapAlign: "start" },
        // Rows slip away at the edges instead of being cut through.
        maskImage: EDGE,
        WebkitMaskImage: EDGE,
      }}
    >
      <Box as="ol" listStyleType="none" m={0} px={0} pt={`${TOP}px`} pb={5}>
        {challenges.map((item, index) => {
          const next = challenges[index + 1];
          const done = item.state === "done", open = item.state === "open";
          const reached = index <= last;
          const walking = reached && index === last && Boolean(next);
          const quiz = CHALLENGE_QUIZZES[item.lesson];
          const name = item[appLanguage] || item.en;
          const Icon = done || open ? challengeIcon(item) : FiLock;
          return (
            <HStack
              as="li"
              key={item.score}
              data-state={item.state}
              data-here={index === Math.max(0, last - 1) || undefined}
              align="start"
              spacing={3}
              position="relative"
              pb={walking ? `${ROAD + AIR * 2}px` : next ? `${GAP}px` : 0}
            >
              {walking ? (
                <NextLine fill={fill} seen={seen} tones={tones} label={next[appLanguage] || next.en} />
              ) : next ? (
                <Strip length={LINK}>
                  {reached
                    ? <InkStroke d={LINKS[index % LINKS.length]} color={tones.accent} />
                    : <path d={bare(LINK)} stroke={tones.track} strokeWidth="1.5" strokeLinecap="round" />}
                </Strip>
              ) : null}
              <Box position="relative" flexShrink={0} w={`${CIRCLE}px`} h={`${CIRCLE}px`} display="grid" placeItems="center" color="var(--app-text-primary)">
                <Box as="svg" viewBox={`0 0 ${CIRCLE} ${CIRCLE}`} position="absolute" inset={0} w="100%" h="100%" overflow="visible" aria-hidden="true">
                  {done ? (
                    <InkStroke
                      d={RINGS[index % RINGS.length].d}
                      guide={index === lastDone ? RINGS[index % RINGS.length].guide : undefined}
                      color={tones.accent}
                      reach={8}
                      painted={seen}
                      seconds={0.9}
                    />
                  ) : (
                    <circle cx={CIRCLE / 2} cy={CIRCLE / 2} r={RING} fill="none" stroke={open ? tones.going : tones.rest} strokeWidth={open ? 2.25 : 1.5} />
                  )}
                </Box>
                <Box display="grid" placeItems="center" opacity={done || open ? 1 : 0.45} filter={done || open ? undefined : "grayscale(1)"}>
                  <Icon size={18} aria-hidden="true" />
                </Box>
              </Box>
              <Box flex="1" minW={0} minH={`${CIRCLE}px`} display="flex" flexDirection="column" justifyContent="center">
                <Text fontSize="sm" fontWeight="semibold" lineHeight="1.35" color={done || open ? "var(--app-text-primary)" : "var(--app-text-secondary)"}>
                  {name}
                </Text>
                <Text mt="1px" fontSize="xs" lineHeight="1.4" color={open ? tones.goingText : "var(--app-text-secondary)"}>
                  {done ? copy.done : open ? quiz?.[appLanguage] || quiz?.en || copy.open : copy.opensAt.replace("{score}", item.score)}
                </Text>
              </Box>
              {done ? (
                <Box flexShrink={0} h={`${CIRCLE}px`} display="grid" placeItems="center" color={tones.accentText}>
                  <FiCheck size={18} aria-hidden="true" />
                </Box>
              ) : null}
            </HStack>
          );
        })}
      </Box>
    </Box>
  );
}
