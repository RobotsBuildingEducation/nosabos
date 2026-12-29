import React, { useRef } from "react";
import {
  Box,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalOverlay,
  Text,
  VStack,
} from "@chakra-ui/react";
import { getLanguageDirection } from "../constants/languages";
import {
  nativeModalMotionProps,
  nativeOverlayMotionProps,
} from "../utils/modalMotion";

// Shared shell for the onboarding hint and the reward: a flat teal header on the
// app's standard modal surface.
export default function GuestPassModal({
  isOpen,
  onClose,
  lang,
  title,
  subtitle,
  hero,
  heroHeight = 150,
  footer,
  footerBottom = "20px",
  closeOnOverlayClick = true,
  children,
}) {
  const dir = getLanguageDirection(lang);
  const dialogRef = useRef(null);
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      isCentered
      closeOnEsc
      closeOnOverlayClick={closeOnOverlayClick}
      initialFocusRef={dialogRef}
      motionPreset="none"
      returnFocusOnClose={false}
      scrollBehavior="inside"
    >
      <ModalOverlay
        motionProps={nativeOverlayMotionProps}
        bg="var(--app-overlay)"
      />
      <ModalContent
        ref={dialogRef}
        motionProps={nativeModalMotionProps}
        dir={dir}
        aria-label={title}
        bg="var(--app-surface-elevated)"
        color="var(--app-text-primary)"
        boxShadow="var(--app-shadow-soft)"
        overflow="hidden"
        w="calc(100% - 24px)"
        maxW="440px"
        maxH="calc(100dvh - 24px)"
        my="12px"
      >
        <Box
          className="app-modal-header"
          flexShrink={0}
          px={6}
          py={5}
          color="white"
          textAlign="center"
          bg="teal.500"
          sx={{ "@media (max-height: 860px)": { paddingBlock: "14px" } }}
        >
          {/* Small screens shrink the picture; the shortest drop it. */}
          <Box
            sx={{
              "@media (max-height: 860px)": {
                transform: "scale(0.78)",
                transformOrigin: "50% 0",
                marginBottom: `${Math.round(heroHeight * -0.22)}px`,
              },
              "@media (max-height: 700px)": {
                transform: "scale(0.7)",
                transformOrigin: "50% 0",
                marginBottom: `${Math.round(heroHeight * -0.305)}px`,
              },
              "@media (max-height: 600px)": { display: "none" },
            }}
          >
            {hero}
          </Box>
          <Text
            as="h2"
            mt={3}
            fontSize={{ base: "xl", sm: "2xl" }}
            fontWeight="black"
            lineHeight="1.2"
            sx={{ textWrap: "balance" }}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              mt={2}
              fontSize="sm"
              lineHeight="1.45"
              fontWeight="medium"
              sx={{ textWrap: "pretty" }}
            >
              {subtitle}
            </Text>
          ) : null}
        </Box>
        <ModalBody px={{ base: 5, sm: 6 }} pt={4} pb={1}>
          <VStack align="stretch" spacing={3}>
            {children}
          </VStack>
        </ModalBody>
        {/* Always in reach, however long the text above gets. */}
        <ModalFooter
          flexShrink={0}
          pt={2}
          // The theme gives every modal a deeper footer; these cards need less.
          sx={{ "&&": { paddingBottom: `${footerBottom} !important` } }}
        >
          {footer}
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
