// src/components/FocusTransitionOverlay.jsx
//
// Full-stage luminous single-tap transition between Today's Focus courses
// (and the golden finale when Today's Focus is cleared).
// Features the learner's dancing companion, a glowing journey stepper with
// an animated handoff beam into "Up Next", optional earned XP pop, and
// one-tap advancement directly into the next live moment.
import React, { useEffect, useMemo, useState } from "react";
import {
  Accordion,
  AccordionButton,
    AccordionItem,
  AccordionPanel,
  Box,
  Button,
  HStack,
  Portal,
  Text,
  VStack,
} from "@chakra-ui/react";
import { AccordionIcon } from "../paperIcons/chakra";
import { CheckIcon, FiArrowRight, FiBookOpen } from "../paperIcons";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { keyframes } from "@emotion/react";

import ChallengeCompleteNote from "./ChallengeCompleteNote";
import CompanionRewardDance from "./CompanionRewardDance";
import { chapterCompleteText } from "../utils/chapterCompletion";
import useHandsFreeVoiceStore, {
  useHandsFreeVoiceAdapter,
} from "../hooks/useHandsFreeVoiceStore";
import { APP_SQUIRCLE_SHAPE } from "../theme";
import { DAILY_PLATE_BONUS_XP } from "../utils/dailyPlate";
import {
  PLATE_BONUS_TOAST_COPY,
  PLATE_CLEARED_COPY,
  PLATE_CLOSE_COPY,
  PLATE_CONTINUE_COPY,
  PLATE_COURSE_META,
  PLATE_EXERCISE_COMPLETE_COPY,
  PLATE_NEXT_COPY,
  PLATE_PRACTICE_DETAILS_COPY,
  PLATE_VIEW_NOTES_COPY,
  plateUiCopy,
} from "../utils/dailyPlateCopy";
import {
  buildFocusStepStates,
  formatNextCourseCta,
  getFocusNextHint,
} from "../utils/focusFlow";

const MotionBox = motion(Box);

const shimmerSweep = keyframes`
  0% { transform: translateX(-140%) skewX(-18deg); }
  100% { transform: translateX(240%) skewX(-18deg); }
`;

const haloPulse = keyframes`
  0%, 100% { transform: scale(1); opacity: 0.45; }
  50% { transform: scale(1.14); opacity: 0.78; }
`;

const nextNodeBreathe = keyframes`
  0%, 100% { box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.48); }
  50% { box-shadow: 0 0 0 8px rgba(255, 255, 255, 0); }
`;

// Deterministic burst geometry around the companion halo (lightweight, zero canvas).
const SPARKLE_PARTICLES = [
  { id: 0, angle: -82, dist: 76, size: 10, delay: 0.05, shape: "star" },
  { id: 1, angle: -42, dist: 88, size: 7, delay: 0.1, shape: "dot" },
  { id: 2, angle: -12, dist: 82, size: 11, delay: 0.08, shape: "star" },
  { id: 3, angle: 24, dist: 78, size: 6, delay: 0.14, shape: "dot" },
  { id: 4, angle: 64, dist: 84, size: 9, delay: 0.06, shape: "star" },
  { id: 5, angle: 112, dist: 74, size: 6, delay: 0.16, shape: "dot" },
  { id: 6, angle: 148, dist: 86, size: 10, delay: 0.09, shape: "star" },
  { id: 7, angle: 192, dist: 80, size: 7, delay: 0.12, shape: "dot" },
  { id: 8, angle: 228, dist: 90, size: 11, delay: 0.04, shape: "star" },
  { id: 9, angle: 256, dist: 72, size: 6, delay: 0.15, shape: "dot" },
];

function FourPointStar({ size = 10, color = "#fef08a" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M8 0L9.9 6.1L16 8L9.9 9.9L8 16L6.1 9.9L0 8L6.1 6.1L8 0Z"
        fill={color}
      />
    </svg>
  );
}

function PracticeDetailsPanel({ details, appLanguage }) {
  if (!details?.what && !details?.why) return null;
  return (
    <Accordion allowToggle width="100%">
      <AccordionItem
        border="1px solid rgba(255, 255, 255, 0.24)"
        borderRadius="xl"
        overflow="hidden"
        bg="rgba(255, 255, 255, 0.10)"
      >
        <AccordionButton
          py={2.5}
          px={4}
          _hover={{ bg: "rgba(255, 255, 255, 0.12)" }}
        >
          <Box flex="1" textAlign="left" fontSize="sm" fontWeight="semibold">
            {plateUiCopy(appLanguage, PLATE_PRACTICE_DETAILS_COPY.title)}
          </Box>
          <AccordionIcon />
        </AccordionButton>
        <AccordionPanel pb={3.5} px={4} textAlign="left" fontSize="sm">
          {details.what ? (
            <Box mb={details.why ? 2.5 : 0}>
              <Text
                fontSize="2xs"
                fontWeight="bold"
                opacity={0.75}
                textTransform="uppercase"
                letterSpacing="wider"
              >
                {plateUiCopy(appLanguage, PLATE_PRACTICE_DETAILS_COPY.what)}
              </Text>
              <Text mt={0.5} opacity={0.95}>
                {details.what}
              </Text>
            </Box>
          ) : null}
          {details.why ? (
            <Box>
              <Text
                fontSize="2xs"
                fontWeight="bold"
                opacity={0.75}
                textTransform="uppercase"
                letterSpacing="wider"
              >
                {plateUiCopy(appLanguage, PLATE_PRACTICE_DETAILS_COPY.why)}
              </Text>
              <Text mt={0.5} opacity={0.95}>
                {details.why}
              </Text>
            </Box>
          ) : null}
        </AccordionPanel>
      </AccordionItem>
    </Accordion>
  );
}

function AnimatedXpCounter({ target, reduceMotion }) {
  const [display, setDisplay] = useState(reduceMotion ? target : 0);

  useEffect(() => {
    const end = Math.max(0, Number(target) || 0);
    if (reduceMotion || end === 0) {
      setDisplay(end);
      return undefined;
    }
    let frameId;
    const duration = 560;
    const startTime = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      // Cubic ease-out for a snappy, rewarding count-up.
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(end * eased));
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target, reduceMotion]);

  return <>+{display}</>;
}

export default function FocusTransitionOverlay({
  celebration = null,
  snapshot = null,
  petType = "ghost",
  appLanguage = "en",
  nextLessonTitle = "",
  isLaunchingNext = false,
  onContinue,
  onViewNotes,
}) {
  const reduceMotion = useReducedMotion();
  const isOpen = Boolean(celebration);
  const isCleared = celebration?.type === "cleared";

  const stepStates = useMemo(
    () =>
      buildFocusStepStates(
        snapshot?.courses || [],
        isCleared ? null : celebration?.completed,
        isCleared ? null : celebration?.next,
      ),
    [snapshot?.courses, isCleared, celebration?.completed, celebration?.next],
  );

  // Allow Enter / Space to advance smoothly on desktop when the overlay is open.
  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Enter" && !event.metaKey && !event.ctrlKey && !event.altKey) {
        // Don't hijack accordion button toggles.
        const tag = event.target?.tagName?.toLowerCase?.();
        if (tag === "button" || tag === "input" || tag === "textarea") return;
        event.preventDefault();
        onContinue?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onContinue]);

  const completedMeta = celebration?.completed
    ? PLATE_COURSE_META[celebration.completed]
    : null;
  const nextMeta = celebration?.next ? PLATE_COURSE_META[celebration.next] : null;
  const NextIcon = nextMeta?.icon || null;

  const completedLabel = completedMeta
    ? plateUiCopy(appLanguage, completedMeta.label)
    : "";
  const nextLabel = nextMeta ? plateUiCopy(appLanguage, nextMeta.label) : "";

  const nextHint = useMemo(
    () =>
      getFocusNextHint({
        kind: celebration?.next,
        nextLessonTitle,
        snapshot,
        appLanguage,
      }),
    [celebration?.next, nextLessonTitle, snapshot, appLanguage],
  );

  const rewardXp = Number(celebration?.reward?.xpEarned) || 0;
  const rewardTitle =
    typeof celebration?.reward?.title === "string"
      ? celebration.reward.title
      : "";

  // A lesson can also finish its chapter or complete a challenge.
  const chapterTitle = celebration?.reward?.chapterTitle || "";
  const challenge = celebration?.reward?.challenge || null;

  const ctaLabel = isCleared
    ? plateUiCopy(appLanguage, PLATE_CLOSE_COPY)
    : nextLabel
      ? formatNextCourseCta(appLanguage, nextLabel)
      : plateUiCopy(appLanguage, PLATE_CONTINUE_COPY);

  // If a native voice surface (Tutor/Conversations) just completed and opened
  // this overlay, ensure the hands-free conductor resumes immediately to host
  // the celebration and transition.
  const voiceActive = useHandsFreeVoiceStore((s) => s.active);
  useEffect(() => {
    if (isOpen && voiceActive) {
      useHandsFreeVoiceStore
        .getState()
        .resumeFromNativeVoiceSurface(null, { immediate: true });
    }
  }, [isOpen, voiceActive]);

  useHandsFreeVoiceAdapter(
    isOpen
      ? {
          id: "focus-transition-overlay",
          courseKind: "transition",
          priority: 100,
          itemKey: `transition:${isCleared ? "cleared" : `${celebration?.completed || ""}->${celebration?.next || ""}`}:${rewardXp}`,
          hostingStyle: isCleared
            ? "Celebrate enthusiastically in 1-2 short sentences that Today's Focus is completely cleared and mention the XP bonus. Ask if they are ready to wrap up; when they confirm, call advance_to_next_course."
            : "Celebrate the completed course + XP in one upbeat sentence (with the finished chapter or completed challenge when there is one), announce the next course ('Up Next'), and ask 'Ready to jump in?'. When they confirm, call advance_to_next_course.",
          snapshot: {
            isCleared,
            completedCourse: completedLabel || celebration?.completed || "",
            rewardXp: isCleared ? DAILY_PLATE_BONUS_XP : rewardXp,
            rewardTitle,
            finishedChapter: chapterTitle,
            completedChallenge: challenge?.[appLanguage] || challenge?.en || "",
            nextCourse: nextLabel || celebration?.next || "",
            nextCourseKind: celebration?.next || "",
            nextHint,
          },
          allowedTools: ["advance_to_next_course", "pause_or_end_voice_mode"],
          handlers: {
            advanceCourse: async () => {
              // The save-your-key window can come first: the voice stays for it.
              if (await onContinue?.()) {
                return { ok: true, message: "One more window comes first." };
              }
              if (isCleared) {
                setTimeout(() => {
                  void useHandsFreeVoiceStore.getState().stopSession();
                }, 400);
              }
              return {
                ok: true,
                isCleared,
                nextCourseKind: celebration?.next || "",
                message: isCleared
                  ? "Wrapped up Today's Focus."
                  : `Launching ${nextLabel || celebration?.next || "next course"}.`,
              };
            },
            nextItem: async () => {
              await Promise.resolve(onContinue?.());
              return { ok: true, isCleared, nextCourseKind: celebration?.next || "" };
            },
          },
        }
      : null,
  );

  // Palette tuned for celebratory radiance + effortless readability.
  const cardBg = isCleared
    ? "linear-gradient(155deg, rgba(180, 83, 9, 0.94) 0%, rgba(217, 119, 6, 0.94) 48%, rgba(146, 64, 14, 0.97) 100%)"
    : "linear-gradient(155deg, rgba(11, 79, 86, 0.95) 0%, rgba(13, 148, 136, 0.93) 52%, rgba(15, 118, 110, 0.96) 100%)";

  const auroraTop = isCleared
    ? "radial-gradient(circle at 50% 15%, rgba(253, 224, 71, 0.34), transparent 62%)"
    : "radial-gradient(circle at 50% 12%, rgba(94, 234, 212, 0.32), transparent 60%)";

  const auroraBottom = isCleared
    ? "radial-gradient(circle at 80% 90%, rgba(251, 146, 60, 0.34), transparent 55%)"
    : "radial-gradient(circle at 85% 92%, rgba(56, 189, 248, 0.28), transparent 55%)";

  const sparkleColor = isCleared ? "#fef08a" : "#99f6e4";
  const ctaColor = isCleared ? "orange.700" : "teal.700";
  const ctaShadow = isCleared
    ? "0 6px 20px rgba(120, 53, 15, 0.38), 0 3px 0 rgba(146, 64, 14, 0.65)"
    : "0 6px 20px rgba(6, 78, 59, 0.36), 0 3px 0 rgba(17, 94, 89, 0.65)";

  return (
    <Portal>
      <AnimatePresence>
        {isOpen && (
          <MotionBox
            key={
              isCleared
                ? "focus-transition-cleared"
                : `focus-transition-${celebration?.completed || "step"}-${celebration?.next || "end"}`
            }
            position="fixed"
            inset={0}
            zIndex={1500}
            display="flex"
            alignItems="center"
            justifyContent="center"
            px={4}
            py={6}
            bg={
              isCleared
                ? "rgba(18, 12, 6, 0.62)"
                : "rgba(4, 16, 22, 0.62)"
            }
            backdropFilter="blur(14px)"
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.22, ease: "easeOut" }}
            role="dialog"
            data-modal-surface=""
            aria-modal="true"
            aria-label={
              isCleared
                ? plateUiCopy(appLanguage, PLATE_CLEARED_COPY)
                : plateUiCopy(appLanguage, PLATE_EXERCISE_COMPLETE_COPY)
            }
          >
            <MotionBox
              position="relative"
              w="100%"
              maxW="440px"
              maxH="92dvh"
              overflowY="auto"
              overflowX="hidden"
              borderRadius="3xl"
              style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
              background={cardBg}
              color="white"
              border="1px solid"
              borderColor={
                isCleared
                  ? "rgba(254, 240, 138, 0.42)"
                  : "rgba(153, 246, 228, 0.36)"
              }
              boxShadow={
                isCleared
                  ? "0 28px 70px rgba(0, 0, 0, 0.45), 0 0 60px rgba(245, 158, 11, 0.28)"
                  : "0 28px 70px rgba(0, 0, 0, 0.45), 0 0 60px rgba(20, 184, 166, 0.28)"
              }
              px={{ base: 6, sm: 7 }}
              py={{ base: 7, sm: 8 }}
              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, scale: 0.92, y: 22 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: -14 }
              }
              transition={{
                type: "spring",
                stiffness: 340,
                damping: 26,
                mass: 0.85,
              }}
            >
              {/* Layered ambient aurora blooms */}
              <Box
                position="absolute"
                inset={0}
                pointerEvents="none"
                background={`${auroraTop}, ${auroraBottom}`}
              />

              <VStack spacing={5} textAlign="center" position="relative" zIndex={1}>
                {/* Companion Hero Stage with Halo & Particle Burst */}
                <Box
                  position="relative"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  pt={1}
                >
                  {/* Soft breathing halo */}
                  <Box
                    position="absolute"
                    w="132px"
                    h="132px"
                    borderRadius="full"
                    bg={
                      isCleared
                        ? "radial-gradient(circle, rgba(254, 240, 138, 0.45) 0%, transparent 72%)"
                        : "radial-gradient(circle, rgba(153, 246, 228, 0.42) 0%, transparent 72%)"
                    }
                    animation={
                      reduceMotion
                        ? undefined
                        : `${haloPulse} 2.6s ease-in-out infinite`
                    }
                    pointerEvents="none"
                  />

                  {/* Expanding celebratory ripple ring */}
                  {!reduceMotion && (
                    <MotionBox
                      position="absolute"
                      w="114px"
                      h="114px"
                      borderRadius="full"
                      border="2px solid"
                      borderColor={
                        isCleared
                          ? "rgba(254, 240, 138, 0.7)"
                          : "rgba(153, 246, 228, 0.7)"
                      }
                      initial={{ scale: 0.75, opacity: 0.9 }}
                      animate={{ scale: 1.48, opacity: 0 }}
                      transition={{ duration: 0.85, ease: "easeOut" }}
                      pointerEvents="none"
                    />
                  )}

                  {/* Sparkle burst particles */}
                  {!reduceMotion &&
                    SPARKLE_PARTICLES.map((p) => {
                      const rad = (p.angle * Math.PI) / 180;
                      const x = Math.cos(rad) * p.dist;
                      const y = Math.sin(rad) * p.dist;
                      return (
                        <MotionBox
                          key={p.id}
                          position="absolute"
                          pointerEvents="none"
                          initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                          animate={{
                            x,
                            y,
                            scale: [0, 1.15, 0.85],
                            opacity: [0, 1, 0],
                            rotate: p.shape === "star" ? [0, 45, 90] : 0,
                          }}
                          transition={{
                            duration: 1.05,
                            delay: p.delay,
                            ease: "easeOut",
                          }}
                        >
                          {p.shape === "star" ? (
                            <FourPointStar size={p.size} color={sparkleColor} />
                          ) : (
                            <Box
                              w={`${p.size}px`}
                              h={`${p.size}px`}
                              borderRadius="full"
                              bg={sparkleColor}
                            />
                          )}
                        </MotionBox>
                      );
                    })}

                  {/* Luminous glass orb holding the dancing companion */}
                  <MotionBox
                    position="relative"
                    w="116px"
                    h="116px"
                    borderRadius="full"
                    bg="rgba(255, 255, 255, 0.16)"
                    border="2px solid"
                    borderColor="rgba(255, 255, 255, 0.38)"
                    boxShadow="0 16px 36px rgba(0, 0, 0, 0.24), inset 0 1px 12px rgba(255, 255, 255, 0.25)"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    initial={reduceMotion ? false : { scale: 0.78, rotate: -6 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 380,
                      damping: 18,
                      delay: 0.04,
                    }}
                  >
                    <CompanionRewardDance
                      petType={petType}
                      prefersReducedMotion={Boolean(reduceMotion)}
                    />

                    {/* Crisp floating checkmark crest */}
                    <MotionBox
                      position="absolute"
                      right="-4px"
                      bottom="-2px"
                      w="34px"
                      h="34px"
                      borderRadius="full"
                      bg={isCleared ? "#fef08a" : "#ffffff"}
                      color={isCleared ? "orange.700" : "teal.600"}
                      display="flex"
                      alignItems="center"
                      justifyContent="center"
                      boxShadow="0 6px 16px rgba(0, 0, 0, 0.28)"
                      border="2px solid"
                      borderColor={isCleared ? "orange.300" : "teal.200"}
                      initial={reduceMotion ? false : { scale: 0, rotate: -35 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{
                        type: "spring",
                        stiffness: 460,
                        damping: 18,
                        delay: 0.16,
                      }}
                    >
                      <CheckIcon boxSize={3.5} />
                    </MotionBox>
                  </MotionBox>
                </Box>

                {/* Headline + Completed Course / Earned XP */}
                <VStack spacing={1.5}>
                  <MotionBox
                    initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.24, delay: 0.08 }}
                  >
                    <Text
                      fontSize={{ base: "2xl", sm: "3xl" }}
                      fontWeight="extrabold"
                      letterSpacing="-0.02em"
                      lineHeight="1.15"
                    >
                      {isCleared
                        ? plateUiCopy(appLanguage, PLATE_CLEARED_COPY)
                        : chapterTitle
                          ? chapterCompleteText(appLanguage)
                          : plateUiCopy(appLanguage, PLATE_EXERCISE_COMPLETE_COPY)}
                    </Text>
                  </MotionBox>

                  {isCleared ? (
                    <Text fontSize="sm" opacity={0.9}>
                      {plateUiCopy(appLanguage, PLATE_BONUS_TOAST_COPY)}
                    </Text>
                  ) : (
                    <HStack justify="center" spacing={2} flexWrap="wrap" pt={0.5}>
                      {completedLabel ? (
                        <Box
                          px={3}
                          py={1}
                          borderRadius="full"
                          bg="rgba(255, 255, 255, 0.16)"
                          border="1px solid rgba(255, 255, 255, 0.26)"
                        >
                          <Text fontSize="xs" fontWeight="bold" letterSpacing="0.01em" display="flex" alignItems="center" gap={1.5}>
                            {completedLabel}
                            {celebration?.progress
                              ? ` ${celebration.progress.count}/${celebration.progress.target}`
                              : ""}
                            <CheckIcon boxSize="1em" />
                          </Text>
                        </Box>
                      ) : null}

                      {rewardXp > 0 ? (
                        <MotionBox
                          px={3}
                          py={1}
                          borderRadius="full"
                          bg="rgba(254, 240, 138, 0.24)"
                          border="1px solid rgba(254, 240, 138, 0.55)"
                          initial={reduceMotion ? false : { scale: 0.7, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 20,
                            delay: 0.2,
                          }}
                        >
                          <Text
                            fontSize="xs"
                            fontWeight="extrabold"
                            color="yellow.200"
                          >
                            +{rewardXp} XP
                          </Text>
                        </MotionBox>
                      ) : null}
                    </HStack>
                  )}

                  {isCleared && chapterTitle ? (
                    <Text fontSize="sm" fontWeight="semibold" pt={0.5}>
                      {chapterCompleteText(appLanguage)} {chapterTitle}
                    </Text>
                  ) : !isCleared && (chapterTitle || rewardTitle) ? (
                    <Text fontSize="xs" opacity={0.82} noOfLines={1} pt={0.5}>
                      {chapterTitle || rewardTitle}
                    </Text>
                  ) : null}
                </VStack>

                <ChallengeCompleteNote challenge={challenge} appLanguage={appLanguage} />

                {/* Animated Journey Stepper — shows the continuous flow */}
                {stepStates.length > 1 && (
                  <HStack
                    w="100%"
                    justify="center"
                    align="center"
                    spacing={0}
                    px={2}
                    py={1}
                  >
                    {stepStates.map((step, idx) => {
                      const meta = PLATE_COURSE_META[step.kind];
                      if (!meta) return null;
                      const StepIcon = meta.icon;
                      const isDone =
                        isCleared ||
                        step.visualState === "done" ||
                        step.visualState === "just_completed";
                      const isJustDone = step.visualState === "just_completed";
                      const isNext = step.visualState === "next";
                      const prevWasJustDone =
                        idx > 0 &&
                        stepStates[idx - 1]?.visualState === "just_completed";
                      const prevWasDone =
                        idx > 0 &&
                        (isCleared ||
                          stepStates[idx - 1]?.visualState === "done" ||
                          prevWasJustDone);

                      return (
                        <React.Fragment key={step.kind}>
                          {idx > 0 && (
                            <Box
                              position="relative"
                              flex="1"
                              maxW="48px"
                              h="3px"
                              mx={1.5}
                              borderRadius="full"
                              bg="rgba(255, 255, 255, 0.20)"
                              overflow="hidden"
                            >
                              {prevWasDone && (
                                <MotionBox
                                  position="absolute"
                                  inset={0}
                                  borderRadius="full"
                                  bg={
                                    isCleared
                                      ? "#fef08a"
                                      : prevWasJustDone
                                        ? "linear-gradient(90deg, #99f6e4 0%, #ffffff 100%)"
                                        : "rgba(255, 255, 255, 0.78)"
                                  }
                                  initial={
                                    reduceMotion || (!prevWasJustDone && !isCleared)
                                      ? false
                                      : { scaleX: 0, transformOrigin: "left" }
                                  }
                                  animate={{ scaleX: 1 }}
                                  transition={{
                                    duration: 0.42,
                                    delay: isCleared ? idx * 0.08 : 0.22,
                                    ease: "easeOut",
                                  }}
                                />
                              )}
                            </Box>
                          )}

                          <MotionBox
                            w={isJustDone || isNext ? "38px" : "32px"}
                            h={isJustDone || isNext ? "38px" : "32px"}
                            borderRadius="full"
                            display="flex"
                            alignItems="center"
                            justifyContent="center"
                            flexShrink={0}
                            bg={
                              isDone
                                ? isCleared
                                  ? "#fef08a"
                                  : "#ffffff"
                                : isNext
                                  ? "rgba(255, 255, 255, 0.24)"
                                  : "rgba(255, 255, 255, 0.10)"
                            }
                            color={
                              isDone
                                ? isCleared
                                  ? "orange.700"
                                  : "teal.700"
                                : "white"
                            }
                            border="2px solid"
                            borderColor={
                              isNext
                                ? "rgba(255, 255, 255, 0.85)"
                                : isDone
                                  ? "rgba(255, 255, 255, 0.9)"
                                  : "rgba(255, 255, 255, 0.22)"
                            }
                            animation={
                              !reduceMotion && isNext
                                ? `${nextNodeBreathe} 1.8s ease-in-out infinite`
                                : undefined
                            }
                            initial={
                              reduceMotion
                                ? false
                                : isJustDone || isCleared
                                  ? { scale: 0.75 }
                                  : false
                            }
                            animate={{ scale: 1 }}
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 18,
                              delay: isCleared ? idx * 0.07 : 0.14,
                            }}
                          >
                            {isDone ? (
                              <CheckIcon boxSize={3.5} />
                            ) : (
                              <StepIcon size={15} />
                            )}
                          </MotionBox>
                        </React.Fragment>
                      );
                    })}
                  </HStack>
                )}

                {/* Practice reflection details (for Goal / Repair) */}
                <PracticeDetailsPanel
                  details={celebration?.details}
                  appLanguage={appLanguage}
                />

                {/* Finale Bonus XP Card OR Rich "Up Next" Preview Card */}
                {isCleared ? (
                  <MotionBox
                    w="100%"
                    position="relative"
                    overflow="hidden"
                    bg="rgba(255, 255, 255, 0.16)"
                    borderRadius="2xl"
                    style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
                    py={5}
                    px={6}
                    border="1.5px solid rgba(254, 240, 138, 0.45)"
                    initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.26, delay: 0.18 }}
                  >
                    {!reduceMotion && (
                      <Box
                        position="absolute"
                        top={0}
                        bottom={0}
                        w="45%"
                        bg="linear-gradient(90deg, transparent, rgba(255,255,255,0.22), transparent)"
                        animation={`${shimmerSweep} 2.6s ease-in-out infinite`}
                        pointerEvents="none"
                      />
                    )}
                    <VStack spacing={0.5} position="relative">
                      <Text
                        fontSize="5xl"
                        fontWeight="extrabold"
                        color="yellow.200"
                        lineHeight="1.05"
                      >
                        <AnimatedXpCounter
                          target={DAILY_PLATE_BONUS_XP}
                          reduceMotion={Boolean(reduceMotion)}
                        />
                      </Text>
                      <Text
                        fontSize="xs"
                        fontWeight="bold"
                        opacity={0.9}
                        textTransform="uppercase"
                        letterSpacing="widest"
                      >
                        XP BONUS
                      </Text>
                    </VStack>
                  </MotionBox>
                ) : celebration?.next && nextMeta ? (
                  <MotionBox
                    w="100%"
                    bg="rgba(255, 255, 255, 0.14)"
                    backdropFilter="blur(8px)"
                    borderRadius="2xl"
                    style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
                    py={3.5}
                    px={4}
                    border="1px solid rgba(255, 255, 255, 0.30)"
                    textAlign="left"
                    initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: 0.18 }}
                  >
                    <HStack spacing={3.5} align="center">
                      <Box
                        w="44px"
                        h="44px"
                        borderRadius="xl"
                        bg="rgba(255, 255, 255, 0.20)"
                        border="1px solid rgba(255, 255, 255, 0.34)"
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                        flexShrink={0}
                      >
                        {NextIcon ? <NextIcon size={20} /> : null}
                      </Box>
                      <VStack align="start" spacing={0.5} flex="1" minW={0}>
                        <Text
                          fontSize="2xs"
                          fontWeight="bold"
                          textTransform="uppercase"
                          letterSpacing="wider"
                          opacity={0.78}
                        >
                          {plateUiCopy(appLanguage, PLATE_NEXT_COPY)}
                        </Text>
                        <Text fontSize="md" fontWeight="bold" noOfLines={1}>
                          {nextLabel}
                        </Text>
                        {nextHint ? (
                          <Text fontSize="xs" opacity={0.86} noOfLines={1}>
                            {nextHint}
                          </Text>
                        ) : null}
                      </VStack>
                    </HStack>
                  </MotionBox>
                ) : null}

                {/* Single-Tap Primary CTA */}
                <VStack w="100%" spacing={2} pt={1}>
                  <MotionBox
                    w="100%"
                    whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                    transition={{ type: "spring", stiffness: 500, damping: 24 }}
                  >
                    <Button
                      size="lg"
                      w="100%"
                      h="56px"
                      position="relative"
                      overflow="hidden"
                      borderRadius="2xl"
                      style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
                      bg="white"
                      color={ctaColor}
                      boxShadow={ctaShadow}
                      _hover={{ bg: "rgba(255, 255, 255, 0.94)" }}
                      _active={{ bg: "rgba(255, 255, 255, 0.88)" }}
                      fontWeight="extrabold"
                      fontSize="md"
                      rightIcon={
                        !isCleared && celebration?.next ? (
                          <FiArrowRight size={18} />
                        ) : undefined
                      }
                      isLoading={isLaunchingNext}
                      onClick={onContinue}
                    >
                      {!reduceMotion && (
                        <Box
                          position="absolute"
                          top={0}
                          bottom={0}
                          w="36%"
                          bg="linear-gradient(90deg, transparent, rgba(20, 184, 166, 0.16), transparent)"
                          animation={`${shimmerSweep} 2.8s ease-in-out infinite`}
                          pointerEvents="none"
                        />
                      )}
                      {ctaLabel}
                    </Button>
                  </MotionBox>

                  {isCleared && typeof onViewNotes === "function" ? (
                    <Button
                      variant="ghost"
                      size="md"
                      w="100%"
                      color="white"
                      fontWeight="semibold"
                      leftIcon={<FiBookOpen size={15} />}
                      _hover={{ bg: "rgba(255, 255, 255, 0.14)" }}
                      _active={{ bg: "rgba(255, 255, 255, 0.22)" }}
                      onClick={onViewNotes}
                    >
                      {plateUiCopy(appLanguage, PLATE_VIEW_NOTES_COPY)}
                    </Button>
                  ) : null}
                </VStack>
              </VStack>
            </MotionBox>
          </MotionBox>
        )}
      </AnimatePresence>
    </Portal>
  );
}
