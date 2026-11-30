// src/components/GlobalVoiceControlBar.jsx
//
// Persistent app-wide Voice-Only Mode control bar & one-tap quick-start pill.
// - When Voice-Only Mode is active and FocusFlowBar is NOT mounted, displays
//   a sleek floating status bar (live dot, status, caption, pause/resume, exit).
// - When Voice-Only Mode is inactive (outside DailyPlateHome which has its own
//   checkbox next to Start tasks), displays a subtle compact "Voice mode" pill
//   so learners can activate hands-free voice UX from any screen in the app.

import React from "react";
import { Box, HStack, IconButton, Text, Tooltip } from "@chakra-ui/react";
import { FiHeadphones, FiPause, FiPlay, FiX } from "react-icons/fi";
import { useThemeStore } from "../useThemeStore";
import useHandsFreeVoiceStore from "../hooks/useHandsFreeVoiceStore";
import { handsFreeCopy } from "../utils/handsFreeVoice";
import { APP_SQUIRCLE_SHAPE } from "../theme";

export default function GlobalVoiceControlBar({
  appLanguage = "en",
  focusFlowBarVisible = false,
  showQuickStart = true,
  showActiveBar = false,
  onStartVoiceMode,
}) {
  const isLightTheme = useThemeStore((s) => s.themeMode) === "light";
  const active = useHandsFreeVoiceStore((s) => s.active);
  const status = useHandsFreeVoiceStore((s) => s.status);
  const togglePause = useHandsFreeVoiceStore((s) => s.togglePause);
  const stopSession = useHandsFreeVoiceStore((s) => s.stopSession);

  // On screens with BottomActionBar, the Voice Orb menu button integrates
  // status & pause/exit controls directly — no floating top status bar needed.
  if (active && (!showActiveBar || focusFlowBarVisible)) {
    return null;
  }

  const activeAccent = isLightTheme ? "teal.700" : "teal.200";
  const statusLabelKey =
    status === "connecting"
      ? "statusConnecting"
      : status === "speaking"
        ? "statusSpeaking"
        : status === "thinking"
          ? "statusThinking"
          : status === "paused"
            ? "statusPaused"
            : status === "yielding"
              ? "statusYielding"
              : "statusListening";
  const dotColor =
    status === "paused"
      ? "gray.400"
      : status === "speaking"
        ? "purple.400"
        : status === "thinking"
          ? "orange.400"
          : "teal.400";

  if (active) {
    return (
      <Box
        position="fixed"
        top={{ base: "calc(env(safe-area-inset-top, 0px) + 10px)", md: "14px" }}
        left="50%"
        transform="translateX(-50%)"
        zIndex={1350}
        pointerEvents="none"
      >
        <HStack
          pointerEvents="auto"
          bg="var(--app-glass-bg-soft)"
          backdropFilter="blur(16px)"
          border="1px solid"
          borderColor={
            isLightTheme
              ? "rgba(13, 148, 136, 0.35)"
              : "rgba(45, 212, 191, 0.42)"
          }
          boxShadow="var(--app-shadow-soft)"
          borderRadius="full"
          style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
          px={3.5}
          py={1.5}
          spacing={2.5}
          justify="space-between"
          align="center"
        >
          <HStack spacing={2}>
            <Box
              w="8px"
              h="8px"
              borderRadius="full"
              bg={dotColor}
              flexShrink={0}
              boxShadow={
                status === "listening" || status === "speaking"
                  ? "0 0 8px rgba(45, 212, 191, 0.75)"
                  : "none"
              }
            />
            <HStack spacing={1.5} flexShrink={0} color={activeAccent}>
              <FiHeadphones size={13} />
              <Text fontSize="xs" fontWeight="bold" whiteSpace="nowrap">
                {handsFreeCopy(appLanguage, statusLabelKey)}
              </Text>
            </HStack>
          </HStack>

          <HStack spacing={1} flexShrink={0}>
            {status !== "yielding" ? (
              <IconButton
                size="xs"
                variant="ghost"
                borderRadius="full"
                icon={
                  status === "paused" ? (
                    <FiPlay size={12} />
                  ) : (
                    <FiPause size={12} />
                  )
                }
                aria-label={handsFreeCopy(
                  appLanguage,
                  status === "paused" ? "resumeAria" : "pauseAria",
                )}
                onClick={togglePause}
              />
            ) : null}
            <IconButton
              size="xs"
              variant="ghost"
              borderRadius="full"
              icon={<FiX size={13} />}
              aria-label={handsFreeCopy(appLanguage, "exitAria")}
              onClick={() => void stopSession()}
            />
          </HStack>
        </HStack>
      </Box>
    );
  }

  if (!showQuickStart || typeof onStartVoiceMode !== "function") {
    return null;
  }

  return (
    <Box
      position="fixed"
      bottom={{ base: "calc(env(safe-area-inset-bottom, 0px) + 84px)", md: "22px" }}
      right={{ base: "14px", md: "22px" }}
      zIndex={1250}
    >
      <Tooltip
        label={handsFreeCopy(appLanguage, "toggleHint")}
        placement="left"
        hasArrow
        openDelay={300}
      >
        <Box
          as="button"
          type="button"
          onClick={onStartVoiceMode}
          aria-label={handsFreeCopy(appLanguage, "globalStartAria")}
          display="inline-flex"
          alignItems="center"
          gap={1.5}
          px={3}
          py={2}
          borderRadius="full"
          bg="var(--app-glass-bg-soft)"
          backdropFilter="blur(14px)"
          border="1px solid"
          borderColor="var(--app-border-strong)"
          boxShadow="var(--app-shadow-soft)"
          color={activeAccent}
          transition="transform 0.14s ease, border-color 0.16s ease, background 0.16s ease"
          _hover={{
            borderColor: isLightTheme ? "teal.500" : "teal.300",
            transform: "translateY(-1px)",
          }}
          _active={{ transform: "scale(0.96)" }}
        >
          <FiHeadphones size={15} />
          <Text
            fontSize="xs"
            fontWeight="bold"
            display={{ base: "none", sm: "inline" }}
            whiteSpace="nowrap"
          >
            {handsFreeCopy(appLanguage, "globalVoiceButton")}
          </Text>
        </Box>
      </Tooltip>
    </Box>
  );
}
