import React, { useMemo, useRef } from "react";
import {
  Box,
  Button,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalOverlay,
  Text,
  VStack,
} from "@chakra-ui/react";
import { ModalCloseButton } from "../paperIcons/chakra";
import { getLanguageDirection } from "../constants/languages";
import { emptyPassStatus } from "../utils/invitePassModel";
import {
  nativeModalMotionProps,
  nativeOverlayMotionProps,
} from "../utils/modalMotion";
import SignupInviteCode from "./SignupInviteCode";
import VoiceOrb from "./VoiceOrbNext";
import { invitePassesCopy } from "./invitePassesCopy";

// Opened from the landing header once the sign-up form has scrolled away, and
// asks for the same things that form does.
export default function LandingSignupModal({
  isOpen,
  onClose,
  lang,
  title,
  createLabel,
  asksForName,
  nameIntro,
  nameLabel,
  isCreateDisabled,
  name,
  onNameChange,
  secretKeyWarning,
  onCreate,
  isCreating,
  inviteCode,
}) {
  const dialogRef = useRef(null);
  const t = useMemo(() => invitePassesCopy(lang, emptyPassStatus()), [lang]);
  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !isCreating && onClose()}
      isCentered
      // Not the name field: on a phone the keyboard would hide the rest.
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
        dir={getLanguageDirection(lang)}
        aria-label={title}
        bg="var(--app-surface-elevated)"
        color="var(--app-text-primary)"
        boxShadow="var(--app-shadow-soft)"
        w="calc(100% - 24px)"
        maxW="420px"
        maxH="calc(100dvh - 24px)"
        my="12px"
      >
        <ModalCloseButton
          aria-label={t("close")}
          top={5}
          right="auto"
          insetInlineEnd={5}
          zIndex={1}
          isDisabled={isCreating}
        />
        <ModalBody px={6} pt={7} pb={5}>
          <VStack align="stretch" spacing={4}>
            <Box alignSelf="center" aria-hidden="true">
              <VoiceOrb size={72} centered={false} force3D showShadow={false} />
            </Box>
            <Text
              as="h2"
              fontSize="2xl"
              fontWeight="bold"
              lineHeight="1.2"
              textAlign="center"
            >
              {title}
            </Text>
            <VStack
              as="form"
              noValidate
              align="stretch"
              spacing={3}
              onSubmit={(event) => {
                event.preventDefault();
                if (!isCreateDisabled && !isCreating) onCreate();
              }}
            >
              {asksForName && (
                <>
                  <Text textAlign="center">{nameIntro}</Text>
                  <Input
                    size="lg"
                    fontSize="16px"
                    aria-label={nameLabel}
                    placeholder={nameLabel}
                    autoComplete="nickname"
                    value={name}
                    onChange={(event) => onNameChange(event.target.value)}
                    isInvalid={Boolean(secretKeyWarning)}
                    bg="var(--app-surface-elevated)"
                    borderColor="var(--app-border-strong)"
                  />
                  {secretKeyWarning}
                </>
              )}
              <Button
                type="submit"
                size="lg"
                colorScheme="teal"
                isDisabled={isCreateDisabled}
                isLoading={isCreating}
              >
                {createLabel}
              </Button>
            </VStack>
            <SignupInviteCode invite={inviteCode} lang={lang} />
          </VStack>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}
