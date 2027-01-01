import { Box, Button, Text, VStack } from "@chakra-ui/react";
import { useThemeStore } from "../useThemeStore";

const APP_BORDER_STRONG = "var(--app-border-strong)";

const themesFor = (isLightTheme) => ({
  again: {
    bg: isLightTheme ? "#ddb4c3" : "#d45b88",
    hoverBg: isLightTheme ? "#d7a8ba" : "#dc7098",
    activeBg: isLightTheme ? "#cf9bad" : "#c54d79",
    borderColor: isLightTheme
      ? "rgba(176, 94, 122, 0.32)"
      : "rgba(255, 227, 237, 0.38)",
    shadow: isLightTheme ? "0px 3px 0px #c993a3" : "0px 4px 0px #8f2950",
    activeShadow: isLightTheme
      ? "0px 1px 0px #c993a3"
      : "0px 2px 0px #8f2950",
    textColor: isLightTheme ? "#432b33" : "white",
    delayColor: isLightTheme ? "#5b4b3a" : "whiteAlpha.900",
  },
  hard: {
    bg: isLightTheme ? "#e0c28d" : "#d4951f",
    hoverBg: isLightTheme ? "#dbb777" : "#deA637",
    activeBg: isLightTheme ? "#d3ab60" : "#c78612",
    borderColor: isLightTheme
      ? "rgba(154, 109, 36, 0.28)"
      : "rgba(255, 239, 204, 0.38)",
    shadow: isLightTheme ? "0px 3px 0px #bf9b62" : "0px 4px 0px #8a5300",
    activeShadow: isLightTheme
      ? "0px 1px 0px #bf9b62"
      : "0px 2px 0px #8a5300",
    textColor: isLightTheme ? "#4a3921" : "white",
    delayColor: isLightTheme ? "#5b4b3a" : "whiteAlpha.900",
  },
  good: {
    bg: isLightTheme ? "#abd8ca" : "#27c1a5",
    hoverBg: isLightTheme ? "#9fcebf" : "#38ceb3",
    activeBg: isLightTheme ? "#92c3b4" : "#19b197",
    borderColor: isLightTheme
      ? "rgba(68, 135, 122, 0.24)"
      : "rgba(213, 255, 247, 0.34)",
    shadow: isLightTheme ? "0px 3px 0px #88b8aa" : "0px 4px 0px #0c7a6d",
    activeShadow: isLightTheme
      ? "0px 1px 0px #88b8aa"
      : "0px 2px 0px #0c7a6d",
    textColor: isLightTheme ? "#2d403a" : "white",
    delayColor: isLightTheme ? "#5b4b3a" : "whiteAlpha.900",
  },
  easy: {
    bg: isLightTheme ? "#b5cdea" : "#62b0ff",
    hoverBg: isLightTheme ? "#a6c1e2" : "#77bcff",
    activeBg: isLightTheme ? "#97b4d9" : "#4ea4fa",
    borderColor: isLightTheme
      ? "rgba(90, 124, 169, 0.26)"
      : "rgba(226, 242, 255, 0.36)",
    shadow: isLightTheme ? "0px 3px 0px #93afd2" : "0px 4px 0px #2f6fda",
    activeShadow: isLightTheme
      ? "0px 1px 0px #93afd2"
      : "0px 2px 0px #2f6fda",
    textColor: isLightTheme ? "#314256" : "white",
    delayColor: isLightTheme ? "#5b4b3a" : "whiteAlpha.900",
  },
});

// Again, Hard, Good and Easy with when each one brings the card back. Vocabulary and
// Grammar both end a card with these.
export default function ReviewRatings({ options, suggested, label, isSaving, onRate }) {
  const isLightTheme = useThemeStore((s) => s.themeMode === "light");
  const themes = themesFor(isLightTheme);
  return (
    <Box
      display="grid"
      gridTemplateColumns="repeat(2, minmax(0, 1fr))"
      gap={3}
    >
      {options.map((option) => {
        const buttonTheme =
          themes[option.rating] ||
          themes.good;
        const isSuggested =
          suggested === option.rating;

        return (
          <Button
            key={option.rating}
            size="md"
            h="auto"
            minH="84px"
            px={4}
            py={3}
            whiteSpace="normal"
            textAlign="left"
            justifyContent="flex-start"
            color={buttonTheme.textColor || "white"}
            bg={buttonTheme.bg}
            border="1px solid"
            borderColor={
              isSuggested
                ? isLightTheme
                  ? APP_BORDER_STRONG
                  : "rgba(255, 255, 255, 0.78)"
                : buttonTheme.borderColor
            }
            boxShadow={buttonTheme.shadow}
            transition="background-color 0.18s ease, transform 0.12s ease"
            _hover={{
              bg: buttonTheme.hoverBg,
              transform: "translateY(-1px)",
              boxShadow: buttonTheme.shadow,
            }}
            _active={{
              bg: buttonTheme.activeBg,
              transform: "translateY(2px)",
              boxShadow:
                buttonTheme.activeShadow ||
                buttonTheme.shadow,
            }}
            _disabled={{
              opacity: 1,
              cursor: "progress",
            }}
            onClick={() => onRate(option.rating)}
            isLoading={isSaving}
          >
            <VStack
              align="start"
              spacing={1}
              w="100%"
              pointerEvents="none"
            >
              <Text
                fontSize="sm"
                fontWeight="semibold"
                textShadow={
                  isLightTheme
                    ? "none"
                    : "0 1px 2px rgba(0,0,0,0.18)"
                }
              >
                {label(option.rating)}
              </Text>
              <Text
                fontSize="xs"
                color={
                  buttonTheme.delayColor ||
                  "whiteAlpha.900"
                }
                textShadow={
                  isLightTheme
                    ? "none"
                    : "0 1px 2px rgba(0,0,0,0.16)"
                }
              >
                {option.delayLabel}
              </Text>
            </VStack>
          </Button>
        );
      })}
    </Box>
  );
}
