// src/components/FocusFlowBar.jsx
//
// Persistent top continuity rail shown while a Today's Focus guided session is
// running inside an active practice surface (Tutor, Lesson, Flashcards,
// Conversations, Phonics). Connects today's tasks into one continuous visual
// journey while leaving the bottom navigation bar visible.
import React from "react";
import { Box, HStack, Text, Tooltip } from "@chakra-ui/react";
import { CheckIcon } from "@chakra-ui/icons";
import { FiChevronLeft } from "react-icons/fi";
import { motion, useReducedMotion } from "framer-motion";

import { useThemeStore } from "../useThemeStore";
import useGoalFocusStore from "../hooks/useGoalFocusStore";
import useRepairFocusStore from "../hooks/useRepairFocusStore";
import { APP_SQUIRCLE_SHAPE } from "../theme";
import { PLATE_COURSE_META, plateUiCopy } from "../utils/dailyPlateCopy";
import {
  FOCUS_FLOW_BACK_HOME_COPY,
  formatFocusStepCounter,
  resolveActiveFocusCourse,
} from "../utils/focusFlow";

const MotionBox = motion(Box);

export default function FocusFlowBar({
  courses = [],
  activeKind: explicitActiveKind = null,
  doneCount = 0,
  appLanguage = "en",
  viewMode = "skillTree",
  pathMode = "plate",
  activeLesson = null,
  nextCourse = null,
  onReturnHome,
  onTestNextStep,
}) {
  const isLightTheme = useThemeStore((s) => s.themeMode) === "light";
  const reduceMotion = useReducedMotion();
  const goalFocus = useGoalFocusStore((s) => s.focus);
  const repairFocus = useRepairFocusStore((s) => s.focus);

  if (!Array.isArray(courses) || courses.length === 0) return null;

  const activeKind =
    explicitActiveKind ||
    resolveActiveFocusCourse({
      courses,
      viewMode,
      pathMode,
      activeLesson,
      goalFocus,
      repairFocus,
      nextCourse,
    });

  const activePillBg = isLightTheme
    ? "rgba(13, 148, 136, 0.14)"
    : "rgba(45, 212, 191, 0.18)";
  const activePillBorder = isLightTheme
    ? "rgba(13, 148, 136, 0.42)"
    : "rgba(45, 212, 191, 0.48)";
  const activeAccent = isLightTheme ? "teal.700" : "teal.200";
  const doneBg = isLightTheme
    ? "rgba(13, 148, 136, 0.9)"
    : "rgba(45, 212, 191, 0.92)";
  const upcomingBg = isLightTheme
    ? "rgba(15, 23, 42, 0.08)"
    : "rgba(255, 255, 255, 0.09)";
  const connectorDone = isLightTheme
    ? "rgba(13, 148, 136, 0.55)"
    : "rgba(45, 212, 191, 0.65)";
  const connectorIdle = isLightTheme
    ? "rgba(15, 23, 42, 0.12)"
    : "rgba(255, 255, 255, 0.14)";

  const backLabel = plateUiCopy(appLanguage, FOCUS_FLOW_BACK_HOME_COPY);
  const counterLabel = formatFocusStepCounter(
    appLanguage,
    doneCount,
    courses.length,
  );

  return (
    <Box
      w="100%"
      maxW="680px"
      mx="auto"
      px={{ base: 3, md: 4 }}
      pt={{ base: 2, md: 2.5 }}
      pb={1}
    >
      <MotionBox
        initial={reduceMotion ? false : { opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0.01 : 0.24, ease: "easeOut" }}
        bg="var(--app-glass-bg-soft)"
        backdropFilter="blur(14px)"
        border="1px solid"
        borderColor="var(--app-border)"
        boxShadow="var(--app-shadow-soft)"
        borderRadius="2xl"
        style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
        px={{ base: 2.5, md: 3.5 }}
        py={2}
      >
        <HStack justify="space-between" align="center" spacing={2}>
          {/* Subtle return-to-overview pill */}
          <Box
            as="button"
            type="button"
            onClick={onReturnHome}
            display="inline-flex"
            alignItems="center"
            gap={1}
            px={2}
            py={1}
            borderRadius="full"
            color="var(--app-text-secondary)"
            transition="background 0.16s ease, color 0.16s ease"
            _hover={{
              bg: isLightTheme
                ? "rgba(15, 23, 42, 0.06)"
                : "rgba(255, 255, 255, 0.08)",
              color: "var(--app-text-primary)",
            }}
            _active={{ transform: "scale(0.97)" }}
            flexShrink={0}
            aria-label={backLabel}
          >
            <FiChevronLeft size={15} />
            <Text
              fontSize="xs"
              fontWeight="semibold"
              display={{ base: "none", sm: "inline" }}
              whiteSpace="nowrap"
            >
              {backLabel}
            </Text>
          </Box>

          {/* Connected step rail */}
          <HStack
            spacing={0}
            align="center"
            justify="center"
            flex="1"
            minW={0}
            overflow="hidden"
          >
            {courses.map((course, idx) => {
              const meta = PLATE_COURSE_META[course.kind];
              if (!meta) return null;
              const Icon = meta.icon;
              const label = plateUiCopy(appLanguage, meta.label);
              const isCurrent = course.kind === activeKind && !course.done;
              const showCount =
                isCurrent && Number(course.target) > 1 && !course.done;

              return (
                <React.Fragment key={course.kind}>
                  {idx > 0 && (
                    <Box
                      h="2px"
                      w={{ base: "14px", sm: "22px" }}
                      mx={1}
                      borderRadius="full"
                      bg={
                        courses[idx - 1]?.done ? connectorDone : connectorIdle
                      }
                      transition="background 0.35s ease"
                      flexShrink={0}
                    />
                  )}

                  {isCurrent ? (
                    <MotionBox
                      layout={!reduceMotion}
                      px={2.5}
                      py={1}
                      borderRadius="full"
                      bg={activePillBg}
                      border="1px solid"
                      borderColor={activePillBorder}
                      display="inline-flex"
                      alignItems="center"
                      gap={1.5}
                      minW={0}
                      flexShrink={1}
                    >
                      <Box color={activeAccent} flexShrink={0}>
                        <Icon size={13} />
                      </Box>
                      <Text
                        fontSize="xs"
                        fontWeight="bold"
                        color={activeAccent}
                        noOfLines={1}
                      >
                        {label}
                      </Text>
                      {showCount && (
                        <Text
                          fontSize="2xs"
                          fontWeight="bold"
                          color={activeAccent}
                          opacity={0.85}
                          whiteSpace="nowrap"
                        >
                          {course.count}/{course.target}
                        </Text>
                      )}
                    </MotionBox>
                  ) : (
                    <Tooltip label={label} hasArrow openDelay={250}>
                      <Box
                        w="24px"
                        h="24px"
                        borderRadius="full"
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                        flexShrink={0}
                        bg={course.done ? doneBg : upcomingBg}
                        color={
                          course.done
                            ? isLightTheme
                              ? "white"
                              : "#06201e"
                            : "var(--app-text-muted)"
                        }
                        transition="all 0.3s ease"
                        boxShadow={
                          course.done
                            ? "0 0 10px rgba(45, 212, 191, 0.35)"
                            : "none"
                        }
                      >
                        {course.done ? (
                          <CheckIcon boxSize="10px" />
                        ) : (
                          <Icon size={12} />
                        )}
                      </Box>
                    </Tooltip>
                  )}
                </React.Fragment>
              );
            })}
          </HStack>

          {/* Compact progress counter + optional test-step trigger */}
          <HStack spacing={2} flexShrink={0} pr={1}>
            <Text
              fontSize="2xs"
              fontWeight="bold"
              color="var(--app-text-muted)"
              whiteSpace="nowrap"
            >
              {counterLabel}
            </Text>
            {typeof onTestNextStep === "function" && (
              <Box
                as="button"
                type="button"
                onClick={onTestNextStep}
                px={2}
                py={0.5}
                borderRadius="full"
                fontSize="2xs"
                fontWeight="bold"
                bg={activePillBg}
                color={activeAccent}
                border="1px solid"
                borderColor={activePillBorder}
                whiteSpace="nowrap"
                transition="transform 0.14s ease, opacity 0.14s ease"
                _hover={{ opacity: 0.9 }}
                _active={{ transform: "scale(0.95)" }}
              >
                Test next →
              </Box>
            )}
          </HStack>
        </HStack>
      </MotionBox>
    </Box>
  );
}
