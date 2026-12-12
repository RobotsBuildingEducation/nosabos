// src/components/VoiceConfirmationCard.jsx
//
// On-screen Confirm / Cancel for destructive Voice-Only actions (delete a note,
// clear the learning goal, switch target/support language, change level).
// Shown exactly while the voice host is waiting for the learner's yes/no, so
// confirming works in every UI language — including ones whose spoken
// "yes"/"no" the app can't recognize — and never depends on speech at all.
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Box, Button, HStack, Text } from "@chakra-ui/react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FiAlertTriangle, FiHelpCircle } from "react-icons/fi";

import useHandsFreeVoiceStore from "../hooks/useHandsFreeVoiceStore";
import { confirmationCardCopy } from "../utils/handsFreeVoice";
import { APP_SQUIRCLE_SHAPE } from "../theme";

const MotionBox = motion.create(Box);

export default function VoiceConfirmationCard({ appLanguage = "en", dir = "ltr" }) {
  const pending = useHandsFreeVoiceStore((s) => s.pendingConfirmation);
  const confirmPendingAction = useHandsFreeVoiceStore((s) => s.confirmPendingAction);
  const cancelPendingAction = useHandsFreeVoiceStore((s) => s.cancelPendingAction);
  const reduceMotion = useReducedMotion();
  const [busyId, setBusyId] = useState(null);

  // Escape cancels, mirroring a spoken "no".
  useEffect(() => {
    if (!pending) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") void cancelPendingAction();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending, cancelPendingAction]);

  if (typeof document === "undefined") return null;

  const copy = pending ? confirmationCardCopy(appLanguage, pending) : null;
  const busy = Boolean(pending && busyId === pending.id);
  const Icon = copy?.destructive ? FiAlertTriangle : FiHelpCircle;

  const handleConfirm = async () => {
    if (!pending || busy) return;
    setBusyId(pending.id);
    try {
      await confirmPendingAction();
    } finally {
      setBusyId(null);
    }
  };

  return createPortal(
    <AnimatePresence>
      {pending && copy?.title ? (
        <Box
          key={pending.id}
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
            role="alertdialog"
            aria-labelledby={`voice-confirm-title-${pending.id}`}
            aria-describedby={`voice-confirm-hint-${pending.id}`}
            pointerEvents="auto"
            w="100%"
            maxW="420px"
            bg="var(--app-surface-elevated)"
            color="var(--app-text-primary)"
            border="1px solid"
            borderColor={copy.destructive ? "rgba(225, 29, 72, 0.35)" : "var(--app-border)"}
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
              <Box
                mt="2px"
                flexShrink={0}
                color={copy.destructive ? "red.400" : "teal.400"}
                aria-hidden="true"
              >
                <Icon size={18} />
              </Box>
              <Box minW={0} flex={1}>
                <Text
                  id={`voice-confirm-title-${pending.id}`}
                  fontSize="sm"
                  fontWeight="bold"
                  lineHeight="1.4"
                  noOfLines={3}
                >
                  {copy.title}
                </Text>
                <Text
                  id={`voice-confirm-hint-${pending.id}`}
                  fontSize="xs"
                  color="var(--app-text-secondary)"
                  mt={0.5}
                >
                  {copy.hint}
                </Text>
              </Box>
            </HStack>
            <HStack mt={3} spacing={2} justify="flex-end">
              <Button
                size="sm"
                variant="outline"
                borderColor="var(--app-border)"
                onClick={() => void cancelPendingAction()}
                isDisabled={busy}
              >
                {copy.cancelLabel}
              </Button>
              <Button
                size="sm"
                colorScheme={copy.destructive ? "red" : "teal"}
                onClick={handleConfirm}
                isLoading={busy}
              >
                {copy.confirmLabel}
              </Button>
            </HStack>
          </MotionBox>
        </Box>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
