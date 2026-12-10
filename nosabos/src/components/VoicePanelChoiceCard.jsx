// src/components/VoicePanelChoiceCard.jsx
//
// On-screen "which one?" for the two Voice-Only requests that name two panels:
// "lessons" in Tutor (Tutor lessons or the main Lessons) and "settings" in
// Conversations (Conversation settings or app settings). Shown exactly while
// the voice is waiting for that choice, so it can be answered by tap or voice.
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Box, Button, HStack, IconButton, Stack, Text } from "@chakra-ui/react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FiHelpCircle, FiX } from "react-icons/fi";

import useHandsFreeVoiceStore from "../hooks/useHandsFreeVoiceStore";
import { panelChoiceCardCopy } from "../utils/handsFreeVoice";
import { APP_SQUIRCLE_SHAPE } from "../theme";

const MotionBox = motion.create(Box);

export default function VoicePanelChoiceCard({ appLanguage = "en", dir = "ltr" }) {
  const choice = useHandsFreeVoiceStore((s) => s.panelChoice);
  const chooseVoicePanel = useHandsFreeVoiceStore((s) => s.chooseVoicePanel);
  const dismissVoicePanelChoice = useHandsFreeVoiceStore((s) => s.dismissVoicePanelChoice);
  const reduceMotion = useReducedMotion();
  const [busyDestination, setBusyDestination] = useState("");

  useEffect(() => {
    if (!choice) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") dismissVoicePanelChoice();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choice, dismissVoicePanelChoice]);

  if (typeof document === "undefined") return null;
  const copy = choice ? panelChoiceCardCopy(appLanguage, choice.surface) : null;

  const handleChoose = async (destination) => {
    if (busyDestination) return;
    setBusyDestination(destination);
    try {
      await chooseVoicePanel(destination);
    } finally {
      setBusyDestination("");
    }
  };

  return createPortal(
    <AnimatePresence>
      {choice && copy ? (
        <Box
          key={choice.id}
          position="fixed"
          left={0}
          right={0}
          bottom="calc(max(12px, env(safe-area-inset-bottom, 0px)) + 88px)"
          zIndex={1500}
          display="flex"
          justifyContent="center"
          px={3}
          pointerEvents="none"
          dir={dir}
        >
          <MotionBox
            role="dialog"
            aria-labelledby={`voice-panel-choice-${choice.id}`}
            pointerEvents="auto"
            w="100%"
            maxW="420px"
            bg="var(--app-surface-elevated)"
            color="var(--app-text-primary)"
            border="1px solid"
            borderColor="var(--app-border)"
            borderRadius="18px"
            style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
            boxShadow="var(--app-shadow-soft)"
            px={4}
            py={3.5}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
          >
            <HStack align="start" spacing={3}>
              <Box mt="2px" flexShrink={0} color="teal.400" aria-hidden="true">
                <FiHelpCircle size={18} />
              </Box>
              <Box minW={0} flex={1}>
                <Text id={`voice-panel-choice-${choice.id}`} fontSize="sm" fontWeight="bold" lineHeight="1.4">
                  {copy.title}
                </Text>
                <Text fontSize="xs" color="var(--app-text-secondary)" mt={0.5}>
                  {copy.hint}
                </Text>
              </Box>
              <IconButton
                size="xs"
                variant="ghost"
                aria-label={copy.cancelLabel}
                icon={<FiX />}
                onClick={dismissVoicePanelChoice}
              />
            </HStack>
            <Stack direction={{ base: "column", sm: "row" }} mt={3} spacing={2}>
              {copy.options.map((option, index) => (
                <Button
                  key={option.destination}
                  size="sm"
                  flex={1}
                  colorScheme="teal"
                  variant={index === 0 ? "solid" : "outline"}
                  onClick={() => void handleChoose(option.destination)}
                  isLoading={busyDestination === option.destination}
                  isDisabled={Boolean(busyDestination) && busyDestination !== option.destination}
                >
                  {option.label}
                </Button>
              ))}
            </Stack>
          </MotionBox>
        </Box>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
