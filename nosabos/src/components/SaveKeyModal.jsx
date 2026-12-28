import React, { useMemo, useRef, useState } from "react";
import {
  Accordion,
  AccordionButton,
  AccordionIcon,
  AccordionItem,
  AccordionPanel,
  Box,
  Button,
  Center,
  HStack,
  Text,
  VStack,
} from "@chakra-ui/react";
import { SettingsIcon } from "@chakra-ui/icons";
import { keyframes } from "@emotion/react";
import {
  LuArrowLeftRight,
  LuCheck,
  LuCopy,
  LuDownload,
  LuLayoutGrid,
  LuMonitorSmartphone,
} from "react-icons/lu";
import { selectSound, submitActionSound } from "../constants/sounds";
import {
  noteHandsFreeHandAction,
  useHandsFreeVoiceAdapter,
} from "../hooks/useHandsFreeVoiceStore";
import useSoundSettings from "../hooks/useSoundSettings";
import { PLATE_COURSE_META, plateUiCopy } from "../utils/dailyPlateCopy";
import {
  buildSaveKeyVoiceConfig,
  saveKeyCloseResult,
  saveKeyCopyResult,
  saveKeyExplanation,
  saveKeyInstallResult,
} from "../utils/saveKeyVoice";
import GuestPassModal from "./GuestPassModal";
import SecretKeyArt from "./SecretKeyArt";
import { appInstallSteps, appInstallStepTexts } from "./appInstallSteps";
import { saveKeyCopy } from "./saveKeyCopy";
import { storedSecretKey, useCopyText } from "./useGuestPassSharing";

// What the key is good for.
const USES = [
  { key: "device", icon: LuMonitorSmartphone, color: "#0284c7" },
  { key: "platform", icon: LuArrowLeftRight, color: "#a855f7" },
  { key: "apps", icon: LuLayoutGrid, color: "#f59e0b" },
];
const HERO_SIZE = 84;

// Points at the copy button when the voice needs the learner to tap it.
const tapHere = keyframes`
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.035); }
`;

const scrollTo = (ref) =>
  ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });

const maskKey = (key) => `${key.slice(0, 5)}${"•".repeat(12)}${key.slice(-4)}`;

// Shown after a learner's first finished task, behind every celebration: how to
// get back to this account, with the install steps folded away below.
export default function SaveKeyModal({
  isOpen,
  onClose,
  isContinuing = false,
  // The Today's Focus task that opens when this closes, if any.
  nextCourse = null,
  lang = "en",
}) {
  const t = useMemo(() => saveKeyCopy(lang), [lang]);
  const installSteps = useMemo(() => appInstallSteps(lang), [lang]);
  const playSound = useSoundSettings((s) => s.playSound);
  const copyText = useCopyText(t);
  // "copied", or "failed" when the browser blocks copying.
  const [copyResult, setCopyResult] = useState("");
  const [copyTaps, setCopyTaps] = useState(0);
  const [needsTap, setNeedsTap] = useState(false);
  const [isInstallOpen, setIsInstallOpen] = useState(false);
  const copyRef = useRef(null);
  const installRef = useRef(null);
  const secretKey = storedSecretKey();
  const isCopied = copyResult === "copied";

  const handleCopy = async () => {
    void playSound(selectSound);
    const copied = await copyText(secretKey, "secretKeyCopied", 4000);
    setNeedsTap(false);
    setCopyResult(copied ? "copied" : "failed");
    noteHandsFreeHandAction("Copy secret key");
    setCopyTaps((count) => count + 1);
  };

  const handleClose = () => {
    noteHandsFreeHandAction("Closed the secret key window");
    onClose();
  };

  // Many phones only copy on a tap, so a spoken "yes" may still need one.
  const copyByVoice = async () => {
    const copied =
      isCopied ||
      (await copyText(secretKey, "secretKeyCopied", 4000, {
        quietFailure: true,
      }));
    if (copied) setCopyResult("copied");
    else scrollTo(copyRef);
    setNeedsTap(!copied);
    return copied;
  };

  const nextMeta = nextCourse ? PLATE_COURSE_META[nextCourse] : null;
  const nextLabel = nextMeta ? plateUiCopy(lang, nextMeta.label) : "";
  const closeByVoice = async () => {
    await onClose();
    return saveKeyCloseResult({ t, isCopied });
  };
  useHandsFreeVoiceAdapter(
    isOpen
      ? {
          ...buildSaveKeyVoiceConfig({
            t,
            isCopied,
            isBlocked: copyResult === "failed",
            copyTaps,
            needsTap,
            nextLabel,
          }),
          handlers: {
            bookmarkNote: async () =>
              saveKeyCopyResult({ t, copied: await copyByVoice(), nextLabel }),
            requestExplanation: () => saveKeyExplanation(t),
            reveal: () => {
              setIsInstallOpen(true);
              // Once it has unfolded.
              setTimeout(() => scrollTo(installRef), 300);
              return saveKeyInstallResult(appInstallStepTexts(lang));
            },
            nextItem: closeByVoice,
            skipItem: closeByVoice,
            advanceCourse: closeByVoice,
          },
        }
      : null,
  );

  return (
    <GuestPassModal
      isOpen={isOpen}
      onClose={handleClose}
      closeOnOverlayClick={false}
      lang={lang}
      title={t("title")}
      subtitle={t("body")}
      heroHeight={HERO_SIZE}
      hero={
        <Center h={`${HERO_SIZE}px`}>
          <SecretKeyArt height={HERO_SIZE} />
        </Center>
      }
      footerBottom={isCopied ? "20px" : "8px"}
      footer={
        <VStack w="100%" spacing={isCopied ? 3 : 2}>
          {/* The same cogwheel as Settings in the menu. */}
          <Text
            fontSize="sm"
            lineHeight="1.4"
            textAlign="center"
            color="var(--app-text-secondary)"
            sx={{ textWrap: "balance" }}
          >
            <SettingsIcon
              boxSize="14px"
              me={1.5}
              verticalAlign="-2px"
              aria-hidden="true"
            />
            {t("findAgain")}
          </Text>
          <Button
            w="100%"
            size={isCopied ? "lg" : "md"}
            variant={isCopied ? "solid" : "ghost"}
            colorScheme={isCopied ? "teal" : undefined}
            isLoading={isContinuing}
            onClick={() => {
              void playSound(submitActionSound);
              handleClose();
            }}
          >
            {t("keepLearning")}
          </Button>
        </VStack>
      }
    >
      <Box
        bg="var(--app-surface-muted)"
        borderRadius="20px"
        px={3.5}
        py={3.5}
      >
        {/* When copying is blocked, the whole key is here to select by hand. */}
        <Text
          dir="ltr"
          fontFamily="mono"
          fontSize="sm"
          lineHeight="1.4"
          textAlign="center"
          color="var(--app-text-secondary)"
          overflowWrap="anywhere"
          userSelect={copyResult === "failed" ? "all" : "none"}
        >
          {copyResult === "failed" ? secretKey : maskKey(secretKey)}
        </Text>
        <Button
          ref={copyRef}
          mt={3}
          w="100%"
          size="lg"
          h="auto"
          minH={12}
          py={2.5}
          whiteSpace="normal"
          colorScheme="teal"
          variant={isCopied ? "outline" : "solid"}
          sx={
            needsTap
              ? {
                  animation: `${tapHere} 1.1s ease-in-out infinite`,
                  "@media (prefers-reduced-motion: reduce)": {
                    animation: "none",
                    outline: "3px solid",
                    outlineColor: "teal.200",
                    outlineOffset: "2px",
                  },
                }
              : undefined
          }
          leftIcon={
            isCopied ? (
              <LuCheck size={20} aria-hidden="true" />
            ) : (
              <LuCopy size={18} aria-hidden="true" />
            )
          }
          onClick={handleCopy}
        >
          {t(isCopied ? "copied" : "copySecretKey")}
        </Button>
        <Text
          mt={2.5}
          fontSize="sm"
          lineHeight="1.4"
          textAlign="center"
          color="var(--app-text-secondary)"
          sx={{ textWrap: "pretty" }}
        >
          {t("keepSafe")}
        </Text>
      </Box>

      <VStack as="ul" listStyleType="none" align="stretch" spacing={2.5} px={1}>
        {USES.map(({ key, icon, color }) => (
          <HStack as="li" key={key} spacing={3} align="center">
            <Center
              boxSize="34px"
              flexShrink={0}
              borderRadius="12px"
              bg={color}
              color="white"
            >
              {React.createElement(icon, { size: 18, "aria-hidden": true })}
            </Center>
            <Box minW={0}>
              <Text fontWeight="bold" fontSize="sm" lineHeight="1.3">
                {t(`${key}Title`)}
              </Text>
              <Text
                fontSize="sm"
                lineHeight="1.35"
                color="var(--app-text-secondary)"
                sx={{ textWrap: "pretty" }}
              >
                {t(`${key}Body`)}
              </Text>
            </Box>
          </HStack>
        ))}
      </VStack>

      <Accordion
        ref={installRef}
        allowToggle
        index={isInstallOpen ? 0 : -1}
        onChange={(index) => setIsInstallOpen(index === 0)}
      >
        <AccordionItem border="none">
          <AccordionButton
            gap={3}
            px={3.5}
            py={3}
            textAlign="start"
            bg="var(--app-surface-muted)"
            borderRadius="20px"
            _hover={{ bg: "var(--app-surface-muted)" }}
          >
            <Box
              as={LuDownload}
              boxSize="20px"
              flexShrink={0}
              color="teal.500"
              aria-hidden="true"
            />
            <Text flex="1" minW={0} fontWeight="bold" fontSize="sm" lineHeight="1.3">
              {t("installTitle")}
            </Text>
            <AccordionIcon color="var(--app-text-secondary)" />
          </AccordionButton>
          <AccordionPanel px={1} pt={3} pb={1}>
            <VStack as="ol" listStyleType="none" align="stretch" spacing={2.5}>
              {installSteps.map((step, index) => (
                <HStack as="li" key={step.id} spacing={3} align="center">
                  <Center
                    boxSize="34px"
                    flexShrink={0}
                    fontSize="22px"
                    color="teal.500"
                    aria-hidden="true"
                  >
                    {step.icon}
                  </Center>
                  <Text minW={0} fontSize="sm" lineHeight="1.4">
                    {index + 1}. {step.text}
                  </Text>
                </HStack>
              ))}
            </VStack>
          </AccordionPanel>
        </AccordionItem>
      </Accordion>
    </GuestPassModal>
  );
}
