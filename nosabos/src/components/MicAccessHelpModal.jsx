import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Button,
  Flex,
  Icon,
  Modal,
  ModalBody,
    ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Stack,
  Text,
} from "@chakra-ui/react";
import { ModalCloseButton } from "../paperIcons/chakra";
import { FaMicrophoneSlash } from "../paperIcons/shared";
import { APP_BUTTON_RADIUS, APP_SQUIRCLE_SHAPE } from "../theme";
import {
  nativeModalMotionProps,
  nativeOverlayMotionProps,
} from "../utils/modalMotion";
import {
  DEFAULT_SUPPORT_LANGUAGE,
  normalizeSupportLanguage,
} from "../constants/languages";
import {
  MIC_ISSUE,
  classifyMicError,
  detectSilentMicrophone,
  getMicFixNote,
  getMicFixSteps,
  getMicSilentSteps,
  queryMicPermission,
  readMicEnvironment,
} from "../utils/micAccess";
import { formatMicAccessText, getMicAccessCopy } from "../utils/micAccessCopy";

const SQUIRCLE_STYLE = { cornerShape: APP_SQUIRCLE_SHAPE };
const TIGHT_HEADER_SX = { "&&&": { paddingBottom: "8px !important" } };
const TIGHT_BODY_SX = { "&&&": { paddingTop: "4px !important" } };
// Above other sheets (Chakra modals are 1400) so a screen opening a sheet
// right after the mic failed can't hide this help; still under toasts.
const MIC_HELP_Z_INDEX = 1500;
const MIC_HELP_CONTAINER_PROPS = { zIndex: MIC_HELP_Z_INDEX };

// Asks for the mic once and lets it go again. Deliberately not
// requestMicrophone: a failed check must not re-open this modal. For a silent
// mic it also listens briefly, since opening fine doesn't mean it hears.
async function probeMicrophone({ listen = false } = {}) {
  try {
    const session = navigator.audioSession;
    if (session && session.type !== "play-and-talk") session.type = "play-and-talk";
  } catch {
    // Best-effort, same as every other capture site.
  }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  try {
    if (listen && (await detectSilentMicrophone(stream, { windowMs: 2500 })) === true) {
      const error = new Error("The microphone only sends silence.");
      error.name = "SilentMicError";
      throw error;
    }
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}

/**
 * "Your microphone is blocked" help: explains why the mic failed and lists the
 * exact settings to change for this browser/device, then lets the learner
 * check again. Opened by MicAccessHelpHost whenever a mic request fails.
 */
export default function MicAccessHelpModal({ issue, language, onClose }) {
  const lang = normalizeSupportLanguage(language, DEFAULT_SUPPORT_LANGUAGE);
  const copy = getMicAccessCopy(lang);
  const env = useMemo(() => readMicEnvironment(), []);
  const site = typeof window !== "undefined" ? window.location.hostname : "";
  const [kind, setKind] = useState(issue?.kind || MIC_ISSUE.BLOCKED);
  const [permissionState, setPermissionState] = useState(null);
  const [check, setCheck] = useState("idle"); // idle | checking | fixed | still
  const checkingRef = useRef(false);
  const fixedRef = useRef(false);
  const kindRef = useRef(kind);
  kindRef.current = kind;

  const runCheck = useCallback(async () => {
    if (checkingRef.current || fixedRef.current) return;
    checkingRef.current = true;
    setCheck("checking");
    try {
      await probeMicrophone({ listen: kindRef.current === MIC_ISSUE.SILENT });
      fixedRef.current = true;
      setCheck("fixed");
    } catch (error) {
      setKind((current) => classifyMicError(error) || current);
      setCheck("still");
    } finally {
      checkingRef.current = false;
    }
  }, []);

  // Watch the browser permission: it picks which steps apply, and flipping to
  // "granted" while this is open (settings changed in another tab/app) is
  // re-checked straight away so the learner sees it worked.
  useEffect(() => {
    let status = null;
    let cancelled = false;
    const onChange = () => {
      if (!status) return;
      setPermissionState(status.state);
      if (status.state === "granted") runCheck();
    };
    queryMicPermission().then((result) => {
      if (cancelled || !result) return;
      status = result;
      setPermissionState(result.state);
      result.addEventListener?.("change", onChange);
    });
    return () => {
      cancelled = true;
      status?.removeEventListener?.("change", onChange);
    };
  }, [runCheck]);

  // Coming back from the phone's Settings app: when the site itself is
  // already allowed, checking can't trigger a prompt, so do it for them.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && permissionState === "granted") {
        runCheck();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [permissionState, runCheck]);

  const isBlocked = kind === MIC_ISSUE.BLOCKED;
  const isSilent = kind === MIC_ISSUE.SILENT;
  const needsPromptOnly = isBlocked && permissionState === "prompt";
  const steps = isSilent
    ? getMicSilentSteps(env)
    : isBlocked && !needsPromptOnly
      ? getMicFixSteps(env, permissionState)
      : [];
  const note = isBlocked ? getMicFixNote(env) : null;
  const body = needsPromptOnly ? copy.body.blockedPrompt : copy.body[kind];
  const canCheck = kind !== MIC_ISSUE.UNSUPPORTED && check !== "fixed";
  const fill = (template, vars) => formatMicAccessText(template, { site, ...vars });

  return (
    <Modal isOpen onClose={onClose} isCentered motionPreset="none" scrollBehavior="inside">
      <ModalOverlay
        motionProps={nativeOverlayMotionProps}
        bg="var(--app-overlay)"
        zIndex={MIC_HELP_Z_INDEX}
      />
      <ModalContent
        style={SQUIRCLE_STYLE}
        motionProps={nativeModalMotionProps}
        containerProps={MIC_HELP_CONTAINER_PROPS}
        bg="var(--app-surface)"
        color="var(--app-text-primary)"
        border="4px solid"
        borderColor="orange.400"
        mx={4}
        dir={lang === "ar" ? "rtl" : "ltr"}
        data-testid="mic-access-help"
      >
        <ModalHeader textAlign="center" sx={TIGHT_HEADER_SX}>
          <Flex direction="column" align="center" gap={2}>
            <Icon as={FaMicrophoneSlash} boxSize="28px" color="orange.400" />
            <Text>{copy.title[kind]}</Text>
          </Flex>
        </ModalHeader>
        <ModalCloseButton aria-label={copy.close} />
        <ModalBody pb={2} sx={TIGHT_BODY_SX}>
          <Stack spacing={3}>
            <Text color="var(--app-text-secondary)">{body}</Text>
            {note && (
              <Box
                bg="var(--app-surface-elevated)"
                border="1px solid"
                borderColor="var(--app-border)"
                borderRadius="lg"
                px={3}
                py={2}
              >
                <Text fontSize="sm">{fill(copy[note.key], { app: note.app })}</Text>
              </Box>
            )}
            {steps.length > 0 && (
              <Stack as="ol" spacing={2} m={0} p={0} listStyleType="none">
                {steps.map((step, index) => (
                  <Flex as="li" key={step.key} gap={3} align="flex-start">
                    <Flex
                      flexShrink={0}
                      boxSize="24px"
                      align="center"
                      justify="center"
                      borderRadius="full"
                      className="corner-round"
                      bg="orange.400"
                      color="gray.900"
                      fontSize="sm"
                      fontWeight="bold"
                    >
                      {index + 1}
                    </Flex>
                    <Text fontSize="sm" pt="2px">
                      {fill(copy.steps[step.key], { app: step.app })}
                    </Text>
                  </Flex>
                ))}
              </Stack>
            )}
            {check === "fixed" && (
              <Text fontSize="sm" fontWeight="semibold" color="green.500" role="status">
                {copy.fixed}
              </Text>
            )}
            {check === "still" && (
              <Text fontSize="sm" fontWeight="semibold" color="orange.500" role="status">
                {isSilent ? copy.stillSilent : copy.stillBlocked}
              </Text>
            )}
          </Stack>
        </ModalBody>
        <ModalFooter justifyContent="center">
          <Stack spacing={3} w="100%">
            {canCheck && (
              <Button
                onClick={runCheck}
                isLoading={check === "checking"}
                loadingText={copy.checking}
                borderRadius={APP_BUTTON_RADIUS}
                style={SQUIRCLE_STYLE}
                w="100%"
                minH="52px"
                colorScheme="orange"
              >
                {needsPromptOnly ? copy.allow : copy.checkAgain}
              </Button>
            )}
            <Button
              onClick={onClose}
              borderRadius={APP_BUTTON_RADIUS}
              style={SQUIRCLE_STYLE}
              w="100%"
              minH="52px"
              bg="var(--app-surface-elevated)"
              color="var(--app-text-primary)"
              border="1px solid"
              borderColor="var(--app-border)"
              boxShadow="0px 4px 0px var(--app-border)"
              _hover={{
                bg: "var(--app-surface-muted, var(--app-surface-elevated))",
                boxShadow: "0px 4px 0px var(--app-border)",
              }}
              _active={{ boxShadow: "none", transform: "translateY(4px)" }}
            >
              {copy.close}
            </Button>
          </Stack>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
