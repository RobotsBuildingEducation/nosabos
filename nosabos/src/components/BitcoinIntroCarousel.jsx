import { useEffect, useRef, useState } from "react";
import { Box, Button, HStack, Icon, Text, VStack } from "@chakra-ui/react";
import {
  FaArrowRight, FaBitcoin, FaGlobeAmericas, FaGraduationCap, FaQrcode, FaSchool, FaUserGraduate,
} from "react-icons/fa";
import useSoundSettings from "../hooks/useSoundSettings";
import { selectSound, submitActionSound } from "../constants/sounds";
import { getLanguageDirection } from "../constants/languages";
import { getBitcoinIntroCopy } from "../utils/bitcoinIntroCopy";

const BITCOIN_ORANGE = "#f7931a";

// "paper" matches the post-lesson Bitcoin modal; "default" follows the app's
// own surfaces (the settings drawer in dark mode).
const THEMES = {
  paper: {
    text: "#352412",
    muted: "#715331",
    tileBg: "#fff8eb",
    tileBorder: "#dcc09a",
    plateBg: "#f1e4ce",
    plateBorder: "#dcc09a",
    dot: "#dcc09a",
    buttonBg: "#319795",
    buttonHover: "#2c7a7b",
    buttonActive: "#285e61",
    buttonShadow: "#1f6f68",
    ghostHover: "#ead7b8",
  },
  default: {
    text: "var(--app-text-primary)",
    muted: "var(--app-text-secondary)",
    tileBg: "var(--app-surface-elevated)",
    tileBorder: "var(--app-border)",
    plateBg: "var(--app-surface)",
    plateBorder: "var(--app-border)",
    dot: "var(--app-border)",
    buttonBg: "#319795",
    buttonHover: "#2c7a7b",
    buttonActive: "#285e61",
    buttonShadow: "#1f6f68",
    ghostHover: "var(--app-surface-elevated)",
  },
};

function Tile({ icon, color, theme }) {
  return (
    <Box
      display="grid"
      placeItems="center"
      boxSize="52px"
      borderRadius="xl"
      bg={theme.tileBg}
      border="1px solid"
      borderColor={theme.tileBorder}
      color={color || theme.text}
    >
      <Icon as={icon} boxSize="26px" />
    </Box>
  );
}

const Coin = () => <Icon as={FaBitcoin} boxSize="46px" color={BITCOIN_ORANGE} />;

function Chip({ children }) {
  return (
    <Text
      as="span"
      dir="ltr"
      px={3}
      py={1.5}
      borderRadius="full"
      bg={BITCOIN_ORANGE}
      color="white"
      fontWeight="bold"
      fontSize="md"
      lineHeight="1"
      sx={{ fontVariantNumeric: "tabular-nums" }}
    >
      {children}
    </Text>
  );
}

function Arrow({ theme, isRtl }) {
  return (
    <Icon as={FaArrowRight} boxSize="14px" color={theme.muted} transform={isRtl ? "scaleX(-1)" : undefined} />
  );
}

// Each step's picture: learning into Bitcoin; a small ₿100; XP sending ₿1 to
// someone; scan a code; schools around the world.
function StepArt({ step, theme, isRtl }) {
  const arrow = <Arrow theme={theme} isRtl={isRtl} />;
  const rows = [
    <><Tile icon={FaGraduationCap} theme={theme} />{arrow}<Coin /></>,
    <><Coin /><Chip>₿100</Chip></>,
    <><Chip>+XP</Chip>{arrow}<Chip>₿1</Chip>{arrow}<Tile icon={FaUserGraduate} theme={theme} /></>,
    <><Tile icon={FaQrcode} theme={theme} />{arrow}<Coin /></>,
    <><Tile icon={FaSchool} theme={theme} /><Tile icon={FaGlobeAmericas} theme={theme} /><Tile icon={FaSchool} theme={theme} /></>,
  ];
  return (
    <HStack
      aria-hidden="true"
      justify="center"
      spacing={3}
      minH="92px"
      px={4}
      py={4}
      borderRadius="2xl"
      bg={theme.plateBg}
      border="1px solid"
      borderColor={theme.plateBorder}
    >
      {rows[step]}
    </HStack>
  );
}

/**
 * The Bitcoin intro: five steps shown once per account before its wallet,
 * the same words NahuaStory shows. Back / Next with dots; the last step's
 * button calls onFinish.
 */
export default function BitcoinIntroCarousel({ language = "en", onFinish, visualStyle = "default" }) {
  const copy = getBitcoinIntroCopy(language);
  const theme = THEMES[visualStyle] || THEMES.default;
  const isRtl = getLanguageDirection(language) === "rtl";
  const playSound = useSoundSettings((s) => s.playSound);
  const [index, setIndex] = useState(0);
  const heading = useRef(null);
  const moved = useRef(false);
  const step = copy.steps[index];
  const isLast = index === copy.steps.length - 1;

  // After Back or Next, reading picks up at the new step.
  useEffect(() => {
    if (moved.current) heading.current?.focus({ preventScroll: true });
  }, [index]);

  function goTo(next) {
    moved.current = true;
    playSound(selectSound);
    setIndex(Math.max(0, Math.min(copy.steps.length - 1, next)));
  }

  function finish() {
    playSound(submitActionSound);
    onFinish?.();
  }

  return (
    <VStack
      align="stretch"
      spacing={4}
      w="100%"
      maxW="460px"
      mx="auto"
      color={theme.text}
      dir={isRtl ? "rtl" : "ltr"}
      textAlign="start"
    >
      <StepArt step={index} theme={theme} isRtl={isRtl} />
      <VStack ref={heading} tabIndex={-1} align="stretch" spacing={3} outline="none" aria-live="polite">
        {step.title ? (
          <Text fontWeight="bold" fontSize={{ base: "lg", md: "xl" }} lineHeight="1.25">
            {step.title}
          </Text>
        ) : null}
        {step.body.map((paragraph, at) => (
          <Text key={at} fontSize={{ base: "sm", md: "md" }} lineHeight="1.6" color={at === 0 ? theme.text : theme.muted}>
            {paragraph}
          </Text>
        ))}
      </VStack>
      <HStack justify="space-between" align="center" pt={1} spacing={3}>
        <Box flex="1" display="flex" justifyContent="flex-start">
          {index > 0 ? (
            <Button variant="ghost" size="sm" color={theme.text} _hover={{ bg: theme.ghostHover }}
              onClick={() => goTo(index - 1)}>
              {copy.back}
            </Button>
          ) : null}
        </Box>
        <HStack spacing={1.5} aria-hidden="true">
          {copy.steps.map((_, dot) => (
            <Box
              key={dot}
              h="8px"
              w={dot === index ? "22px" : "8px"}
              borderRadius="full"
              bg={dot === index ? BITCOIN_ORANGE : theme.dot}
              transition="width 0.15s ease, background 0.15s ease"
            />
          ))}
        </HStack>
        <Box flex="1" display="flex" justifyContent="flex-end">
          <Button
            size="sm"
            bg={theme.buttonBg}
            color="white"
            boxShadow={`0 4px 0 ${theme.buttonShadow}`}
            _hover={{ bg: theme.buttonHover }}
            _active={{ bg: theme.buttonActive, boxShadow: "none", transform: "translateY(4px)" }}
            onClick={isLast ? finish : () => goTo(index + 1)}
          >
            {isLast ? copy.finish : copy.next}
          </Button>
        </Box>
      </HStack>
    </VStack>
  );
}
