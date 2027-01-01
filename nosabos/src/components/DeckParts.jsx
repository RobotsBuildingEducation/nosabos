import React, { useState, useEffect, useMemo, useRef } from "react";
import { Box, VStack, HStack, Text } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { motion, AnimatePresence, useInView } from "framer-motion";
import { RiCheckLine, LockMark } from "../paperIcons";
import { flashcardAccent } from "./flashcardAccent";
import { CEFR_COLORS } from "../data/flashcards/constants.js";
import { useThemeStore } from "../useThemeStore";
import { APP_SQUIRCLE_SHAPE } from "../theme";

const MotionBox = motion(Box);
const APP_SURFACE_ELEVATED = "var(--app-surface-elevated)";
const APP_BORDER = "var(--app-border)";
const APP_TEXT_PRIMARY = "var(--app-text-primary)";
const APP_TEXT_SECONDARY = "var(--app-text-secondary)";
const APP_TEXT_MUTED = "var(--app-text-muted)";
const APP_SHADOW = "var(--app-shadow-soft)";
const APP_SQUIRCLE_STYLE = { cornerShape: APP_SQUIRCLE_SHAPE };

function getCardDecor(status, cefrColor, isLightTheme) {
  if (isLightTheme) {
    switch (status) {
      case "due":
        return {
          bg: "#f6ebd9",
          bgGradient:
            "linear(180deg, rgba(248, 238, 221, 0.98) 0%, rgba(240, 224, 198, 0.98) 100%)",
          borderColor: "rgba(181, 137, 71, 0.36)",
          opacity: 1,
        };
      case "active":
        return {
          bg: "#f4f0ea",
          bgGradient: `linear(180deg, ${cefrColor.primary}1a 0%, rgba(255, 252, 247, 0.98) 58%, rgba(241, 232, 219, 0.98) 100%)`,
          borderColor: `${cefrColor.primary}55`,
          opacity: 1,
        };
      case "learning":
        return {
          bg: "#edf5f0",
          bgGradient:
            "linear(180deg, rgba(222, 243, 236, 0.98) 0%, rgba(240, 248, 244, 0.98) 100%)",
          borderColor: "rgba(69, 145, 122, 0.28)",
          opacity: 0.94,
        };
      case "weak":
        return {
          bg: "#f7ecef",
          bgGradient:
            "linear(180deg, rgba(248, 229, 236, 0.98) 0%, rgba(252, 242, 246, 0.98) 100%)",
          borderColor: "rgba(194, 103, 132, 0.28)",
          opacity: 0.96,
        };
      case "scheduled":
        return {
          bg: APP_SURFACE_ELEVATED,
          bgGradient:
            "linear(180deg, rgba(255, 252, 247, 0.98) 0%, rgba(243, 236, 226, 0.98) 100%)",
          borderColor: APP_BORDER,
          opacity: 0.78,
        };
      case "locked":
        return {
          bg: "#efe5d8",
          bgGradient:
            "linear(180deg, rgba(244, 238, 229, 0.98) 0%, rgba(231, 220, 204, 0.98) 100%)",
          borderColor: "rgba(120, 101, 77, 0.16)",
          opacity: 0.76,
        };
      default:
        return {
          bg: "#f4f0ea",
          bgGradient: `linear(180deg, ${cefrColor.primary}16 0%, rgba(255, 252, 247, 0.98) 60%, rgba(241, 232, 219, 0.98) 100%)`,
          borderColor: `${cefrColor.primary}4a`,
          opacity: 1,
        };
    }
  }

  switch (status) {
    case "due":
      return {
        bg: "#24140b",
        bgGradient:
          "linear(180deg, rgba(124,45,18,0.96) 0%, rgba(69,26,3,0.98) 100%)",
        borderColor: "rgba(251, 191, 36, 0.55)",
        opacity: 1,
      };
    case "active":
      return {
        bg: "#08142b",
        bgGradient: undefined,
        borderColor: "rgba(56,189,248,0.36)",
        opacity: 1,
      };
    case "learning":
      return {
        bg: "#0f172a",
        bgGradient:
          "linear(180deg, rgba(15,23,42,0.92) 0%, rgba(8,20,43,0.98) 100%)",
        borderColor: "rgba(45,212,191,0.34)",
        opacity: 0.86,
      };
    case "weak":
      return {
        bg: "#11243d",
        bgGradient:
          "linear(180deg, rgba(17,36,61,0.95) 0%, rgba(10,24,45,0.98) 100%)",
        borderColor: "rgba(244,114,182,0.36)",
        opacity: 0.92,
      };
    case "scheduled":
      return {
        bg: APP_SURFACE_ELEVATED,
        bgGradient: undefined,
        borderColor: APP_BORDER,
        opacity: 0.62,
      };
    case "locked":
      return {
        bg: cefrColor.primary,
        bgGradient: cefrColor.gradient,
        borderColor: `${cefrColor.primary}55`,
        opacity: 0.38,
      };
    default:
      return {
        bg: cefrColor.primary,
        bgGradient: cefrColor.gradient,
        borderColor: `${cefrColor.primary}80`,
        opacity: 1,
      };
  }
}

export const DeckTile = React.memo(function DeckTile({
  card,
  status,
  onClick,
  stackPosition,
  title,
  accent,
  asButton = false,
  skipInitialAnimation = false,
}) {
  const themeMode = useThemeStore((s) => s.themeMode);
  const isLightTheme = themeMode === "light";
  const cefrColor = CEFR_COLORS[card.cefrLevel];
  const isActive = status === "active";
  const isDue = status === "due";
  const isWeak = status === "weak";
  const isLocked = status === "locked";
  const isStacked = stackPosition !== undefined;
  const isCompletedStyle =
    status === "scheduled" || status === "learning" || isDue || isWeak;
  // Locked cards are gray in every mode, so they lose their subject color.
  const tint = isLocked ? null : flashcardAccent(accent, isLightTheme);
  const decor = getCardDecor(status, cefrColor, isLightTheme);
  const isActionable = isActive || isDue || isWeak;
  const cardTextColor = isLightTheme
    ? isLocked
      ? "#8c7a67"
      : isWeak
        ? "#7d6268"
        : isDue
          ? "#7a5d40"
          : "#746250"
    : status === "scheduled"
      ? APP_TEXT_PRIMARY
      : "white";
  const cardTextShadow = isLightTheme
    ? "0 1px 8px rgba(255, 249, 241, 0.52)"
    : status === "scheduled"
      ? "none"
      : "0 2px 12px rgba(0,0,0,0.4)";

  const glowColor = accent ? `${accent}90` : isDue
    ? "rgba(251, 191, 36, 0.65)"
    : isWeak
      ? "rgba(244,114,182,0.52)"
      : `${cefrColor.primary}90`;
  const softGlowColor = accent ? `${accent}66` : isDue
    ? "rgba(251, 191, 36, 0.3)"
    : isWeak
      ? "rgba(244,114,182,0.22)"
      : `${cefrColor.primary}66`;

  const activeGlow = useMemo(
    () =>
      keyframes`
        0% {
          box-shadow: 0px 2px 2px rgba(0, 0, 0, 0.28), 0 0 0 0 ${glowColor};
        }
        50% {
          box-shadow: 0px 4px 4px rgba(0, 0, 0, 1), 0 0 0 8px ${softGlowColor};
        }
        100% {
          box-shadow: 0px 2px 2px rgba(0, 0, 0, 0.28), 0 0 0 0 ${glowColor};
        }
      `,
    [glowColor, softGlowColor],
  );

  // Every glowing card costs work on each frame, so only visible ones run.
  const cardRef = useRef(null);
  const glowPlayState = useInView(cardRef) && isActionable ? "running" : "paused";

  const stackOffset = isStacked ? stackPosition * 4 : 0;
  const animateProps = {
    opacity: decor.opacity,
    scale: isStacked ? 0.96 - stackPosition * 0.03 : 1,
    y: isStacked ? stackOffset : 0,
  };

  return (
    <MotionBox
      ref={cardRef}
      {...(asButton && {
        as: "button",
        type: "button",
        borderRadius: "48px",
        _focusVisible: { outline: "3px solid var(--app-text-primary)", outlineOffset: "3px" },
      })}
      initial={skipInitialAnimation ? false : { opacity: 0.8, scale: 0.95 }}
      animate={animateProps}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={
        skipInitialAnimation
          ? { duration: 0 }
          : { duration: 0.22, ease: "easeOut" }
      }
      onClick={onClick}
      cursor={isActionable || asButton ? "pointer" : isLocked ? "not-allowed" : "default"}
      position={isStacked ? "absolute" : "relative"}
      top={isStacked ? 0 : "auto"}
      w="220px"
      h="280px"
      flexShrink={0}
      zIndex={isStacked ? 100 - stackPosition : 1}
      filter={isLocked ? "grayscale(100%)" : "none"}
      style={{ willChange: "transform, opacity" }}
    >
      <Box
        w="100%"
        h="100%"
        {...(tint
          ? { background: isLightTheme ? tint.background : "#08142b" }
          : { bg: decor.bg, bgGradient: decor.bgGradient })}
        borderRadius="48px"
        style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
        border="2px solid"
        borderColor={tint?.borderColor ?? decor.borderColor}
        boxShadow={
          isLightTheme
            ? isActionable
              ? "0 6px 14px rgba(122, 94, 61, 0.10)"
              : "0 4px 10px rgba(122, 94, 61, 0.08)"
            : isActionable
              ? "0 12px 32px rgba(0, 0, 0, 0.28), 0 0 0 0 rgba(0,0,0,0)"
              : "0 8px 24px rgba(0, 0, 0, 0.28)"
        }
        animation={
          isActionable && !isLightTheme
            ? `${activeGlow} 2s ease-in-out infinite`
            : undefined
        }
        backdropFilter={isLightTheme ? "none" : "blur(10px)"}
        position="relative"
        overflow="hidden"
        opacity={tint ? 1 : decor.opacity}
        sx={
          isLightTheme
            ? {
                "&::before": {
                  content: '""',
                  position: "absolute",
                  inset: 0,
                  backgroundImage:
                    "repeating-linear-gradient(0deg, rgba(96,77,56,0.035) 0px, rgba(96,77,56,0.035) 1px, transparent 1px, transparent 28px), repeating-linear-gradient(90deg, rgba(96,77,56,0.03) 0px, rgba(96,77,56,0.03) 1px, transparent 1px, transparent 28px)",
                  opacity: 0.36,
                  zIndex: 0,
                  pointerEvents: "none",
                },
              }
            : isActionable || tint
            ? {
                animationPlayState: glowPlayState,
                "&::before": {
                  content: '""',
                  position: "absolute",
                  inset: 0,
                  background: tint ? tint.background : isDue
                      ? "radial-gradient(circle at 20% 15%, rgba(251,191,36,0.18) 0%, transparent 40%), radial-gradient(circle at 82% 25%, rgba(249,115,22,0.16) 0%, transparent 42%), linear-gradient(180deg, rgba(36,20,11,0.94) 0%, rgba(69,26,3,0.98) 100%)"
                      : isWeak
                        ? "radial-gradient(circle at 20% 15%, rgba(244,114,182,0.14) 0%, transparent 40%), radial-gradient(circle at 82% 25%, rgba(125,211,252,0.12) 0%, transparent 40%), radial-gradient(circle at 50% 100%, rgba(59,130,246,0.18) 0%, transparent 60%), linear-gradient(180deg, rgba(17,36,61,0.95) 0%, rgba(10,24,45,0.98) 100%)"
                      : "radial-gradient(circle at 20% 15%, rgba(56,189,248,0.14) 0%, transparent 42%), radial-gradient(circle at 82% 25%, rgba(45,212,191,0.12) 0%, transparent 40%), radial-gradient(circle at 50% 100%, rgba(30,64,175,0.28) 0%, transparent 62%), linear-gradient(180deg, rgba(8,20,43,0.95) 0%, rgba(5,16,36,0.98) 100%)",
                  animation: "flashcardGlowShift 10s ease-in-out infinite",
                  animationPlayState: glowPlayState,
                  zIndex: 0,
                },
                "&::after": {
                  content: '""',
                  position: "absolute",
                  inset: 0,
                  backgroundImage:
                    "repeating-linear-gradient(0deg, rgba(148,163,184,0.06) 0px, rgba(148,163,184,0.06) 1px, transparent 1px, transparent 28px), repeating-linear-gradient(90deg, rgba(148,163,184,0.05) 0px, rgba(148,163,184,0.05) 1px, transparent 1px, transparent 28px)",
                  opacity: 0.4,
                  mixBlendMode: "screen",
                  zIndex: 0,
                },
                "@keyframes flashcardGlowShift": {
                  "0%, 100%": { transform: "translate(0, 0) scale(1)" },
                  "50%": { transform: "translate(0, -2%) scale(1.02)" },
                },
              }
            : undefined
        }
      >
        {!isActive && !isDue && !isWeak ? (
          <Box
            position="absolute"
            top="0"
            left="0"
            right="0"
            h="50%"
            bgGradient={
              isLightTheme
                ? "linear(to-b, rgba(255,255,255,0.28), transparent)"
                : "linear(to-b, rgba(255,255,255,0.12), transparent)"
            }
            pointerEvents="none"
          />
        ) : null}

        {isCompletedStyle ? (
          <Box
            position="absolute"
            top="50%"
            left="50%"
            transform="translate(-50%, -50%)"
            opacity={isLightTheme ? 0.14 : isDue ? 0.16 : 0.28}
          >
            <RiCheckLine
              size={isDue ? 96 : 120}
              color={isLightTheme ? "rgba(96,77,56,0.32)" : "white"}
            />
          </Box>
        ) : null}

        {isLocked ? (
          <Box
            position="absolute"
            top="50%"
            left="50%"
            transform="translate(-50%, -50%)"
            opacity={isLightTheme ? 0.3 : 0.5}
          >
            <LockMark
              size={80}
              color={isLightTheme ? "rgba(96,77,56,0.54)" : "white"}
            />
          </Box>
        ) : null}

        <VStack
          h="100%"
          justify="space-between"
          p={6}
          position="relative"
          zIndex={2}
          align="stretch"
        >
          <Box minH="20px" />

          <VStack spacing={4} flex={1} justify="center">
            <Text
              fontSize="3xl"
              fontWeight="black"
              color={tint && isLightTheme ? APP_TEXT_PRIMARY : cardTextColor}
              textAlign="center"
              lineHeight="1.2"
              textShadow={cardTextShadow}
            >
              {title}
            </Text>
          </VStack>

          <Box minH="20px" />
        </VStack>
      </Box>
    </MotionBox>
  );
});

export function DashboardStat({ label, value }) {
  return (
    <Box
      minW={{ base: "calc(50% - 6px)", md: "170px" }}
      flex="1"
      p={4}
      borderRadius="2xl"
      style={APP_SQUIRCLE_STYLE}
      bg={APP_SURFACE_ELEVATED}
      border="1px solid"
      borderColor={APP_BORDER}
      boxShadow={APP_SHADOW}
    >
      <Text fontSize="xs" color={APP_TEXT_MUTED} textTransform="uppercase" letterSpacing="0.08em">
        {label}
      </Text>
      <Text mt={1} fontSize="2xl" fontWeight="black" color={APP_TEXT_PRIMARY}>
        {value}
      </Text>
    </Box>
  );
}

// A row can hold 300 cards with only a few on screen, so draw one batch and add
// the next before the learner scrolls to the end. Both sides get the margin
// because right-to-left rows grow the other way.
const CARD_BATCH_SIZE = 20;
const CARD_BATCH_MARGIN = "0px 2000px";

function useCardBatches(cardCount) {
  const rowRef = useRef(null);
  const rowEndRef = useRef(null);
  const [drawnCount, setDrawnCount] = useState(CARD_BATCH_SIZE);
  const hasMore = drawnCount < cardCount;

  // Runs again after each batch: if the end is still close, the next follows.
  useEffect(() => {
    if (!hasMore || !rowRef.current || !rowEndRef.current) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setDrawnCount((count) => count + CARD_BATCH_SIZE);
        }
      },
      { root: rowRef.current, rootMargin: CARD_BATCH_MARGIN },
    );
    observer.observe(rowEndRef.current);
    return () => observer.disconnect();
  }, [drawnCount, hasMore]);

  return { rowRef, rowEndRef, drawnCount, hasMore };
}

export function DeckSection({
  title,
  subtitle,
  cards,
  reviewSnapshotMap,
  getCardStatus,
  resolveCardStatus,
  handleCardClick,
  getCardNote,
  getTitle,
  renderTile,
  skipInitialAnimation,
}) {
  const { rowRef, rowEndRef, drawnCount, hasMore } = useCardBatches(
    cards.length,
  );
  if (cards.length === 0) return null;

  return (
    <VStack align="stretch" spacing={3}>
      <VStack align="stretch" spacing={1} px={1}>
        <Text fontSize="lg" fontWeight="black" color={APP_TEXT_PRIMARY}>
          {title}
        </Text>
        {subtitle ? (
          <Text fontSize="sm" color={APP_TEXT_SECONDARY}>
            {subtitle}
          </Text>
        ) : null}
      </VStack>

      <Box
        ref={rowRef}
        overflowX="auto"
        overflowY="hidden"
        w="100%"
        pb={4}
        sx={{
          "&::-webkit-scrollbar": {
            display: "none",
          },
          msOverflowStyle: "none",
          scrollbarWidth: "none",
        }}
      >
        <HStack spacing={6} px={4} minW="min-content" padding={6}>
          <AnimatePresence initial={false}>
            {cards.slice(0, drawnCount).map((card) => {
              const status = resolveCardStatus
                ? resolveCardStatus(card, reviewSnapshotMap.get(card.id))
                : getCardStatus(card);

              return (
                <VStack
                  key={card.id}
                  spacing={2}
                  align="stretch"
                  w="220px"
                  flexShrink={0}
                >
                  {renderTile ? (
                    renderTile(card, status, () => handleCardClick(card, status))
                  ) : (
                    <DeckTile
                      card={card}
                      status={status}
                      onClick={() => handleCardClick(card, status)}
                      title={getTitle(card)}
                      skipInitialAnimation={skipInitialAnimation}
                    />
                  )}
                  {getCardNote ? (
                    <Text
                      fontSize="sm"
                      color={APP_TEXT_SECONDARY}
                      textAlign="center"
                      px={2}
                      whiteSpace="pre-line"
                    >
                      {getCardNote(card, reviewSnapshotMap.get(card.id))}
                    </Text>
                  ) : null}
                </VStack>
              );
            })}
          </AnimatePresence>
          {hasMore ? (
            <Box ref={rowEndRef} w="1px" h="1px" flexShrink={0} aria-hidden />
          ) : null}
        </HStack>
      </Box>
    </VStack>
  );
}
