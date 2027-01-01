import { ModalContent } from "@chakra-ui/react";
import { flashcardAccent } from "./flashcardAccent";
import { CEFR_COLORS } from "../data/flashcards/constants";
import { APP_CARD_RADIUS, APP_SQUIRCLE_SHAPE } from "../theme";
import { nativeModalMotionProps } from "../utils/modalMotion";
import { useThemeStore } from "../useThemeStore";

const APP_BORDER = "var(--app-border)";
const APP_SHADOW = "var(--app-shadow-soft)";
const APP_SURFACE_ELEVATED = "var(--app-surface-elevated)";

function getTrim(practiceStatus, cefrColor, isLightTheme) {
  switch (practiceStatus) {
    case "due":
      return {
        borderColor: isLightTheme
          ? "rgba(181, 137, 71, 0.34)"
          : "rgba(251, 191, 36, 0.55)",
        ringColor: isLightTheme
          ? "rgba(181, 137, 71, 0.1)"
          : "rgba(251, 191, 36, 0.22)",
      };
    case "weak":
      return {
        borderColor: isLightTheme
          ? "rgba(194, 103, 132, 0.3)"
          : "rgba(244, 114, 182, 0.36)",
        ringColor: isLightTheme
          ? "rgba(194, 103, 132, 0.1)"
          : "rgba(244, 114, 182, 0.18)",
      };
    case "learning":
      return {
        borderColor: isLightTheme
          ? "rgba(69, 145, 122, 0.28)"
          : "rgba(45, 212, 191, 0.34)",
        ringColor: isLightTheme
          ? "rgba(69, 145, 122, 0.1)"
          : "rgba(45, 212, 191, 0.18)",
      };
    case "scheduled":
      return {
        borderColor: isLightTheme ? APP_BORDER : "rgba(255, 255, 255, 0.22)",
        ringColor: isLightTheme
          ? "rgba(122, 94, 61, 0.08)"
          : "rgba(255, 255, 255, 0.12)",
      };
    default:
      return {
        borderColor: isLightTheme
          ? `${cefrColor.primary}52`
          : `${cefrColor.primary}80`,
        ringColor: isLightTheme
          ? `${cefrColor.primary}14`
          : `${cefrColor.primary}26`,
      };
  }
}

function getBackground(state, isLightTheme) {
  if (state === "self") {
    return {
      bg: isLightTheme ? APP_SURFACE_ELEVATED : "#10233d",
      background: isLightTheme
        ? "linear-gradient(180deg, rgba(249, 247, 243, 0.98) 0%, rgba(236, 242, 250, 0.96) 100%)"
        : "radial-gradient(circle at 20% 15%, rgba(125,211,252,0.14) 0%, transparent 42%), " +
          "radial-gradient(circle at 82% 22%, rgba(96,165,250,0.16) 0%, transparent 38%), " +
          "radial-gradient(circle at 50% 100%, rgba(37,99,235,0.24) 0%, transparent 60%), " +
          "linear-gradient(180deg, rgba(18,44,84,0.95) 0%, rgba(10,26,54,0.98) 100%)",
    };
  }
  if (state === "correct") {
    return {
      bg: isLightTheme ? APP_SURFACE_ELEVATED : "#1c6668",
      background: isLightTheme
        ? "linear-gradient(180deg, rgba(248, 250, 244, 0.98) 0%, rgba(230, 242, 234, 0.98) 100%)"
        : "radial-gradient(circle at 20% 15%, rgba(74,222,128,0.14) 0%, transparent 40%), " +
          "radial-gradient(circle at 82% 20%, rgba(45,212,191,0.18) 0%, transparent 38%), " +
          "radial-gradient(circle at 50% 100%, rgba(34,197,94,0.16) 0%, transparent 60%), " +
          "linear-gradient(180deg, rgba(58,155,155,0.95) 0%, rgba(49,140,140,0.98) 100%)",
    };
  }
  if (state === "incorrect") {
    return {
      bg: isLightTheme ? APP_SURFACE_ELEVATED : "#6b1d25",
      background: isLightTheme
        ? "linear-gradient(180deg, rgba(252, 246, 246, 0.98) 0%, rgba(248, 233, 236, 0.98) 100%)"
        : "radial-gradient(circle at 20% 15%, rgba(251,113,133,0.12) 0%, transparent 40%), " +
          "radial-gradient(circle at 82% 20%, rgba(248,113,113,0.18) 0%, transparent 36%), " +
          "radial-gradient(circle at 50% 100%, rgba(127,29,29,0.22) 0%, transparent 60%), " +
          "linear-gradient(180deg, rgba(112,28,39,0.96) 0%, rgba(96,22,32,0.98) 100%)",
    };
  }
  return {
    bg: isLightTheme ? APP_SURFACE_ELEVATED : "#08142b",
    background: isLightTheme
      ? "linear-gradient(180deg, rgba(255, 251, 245, 0.98) 0%, rgba(246, 237, 224, 0.98) 100%)"
      : "radial-gradient(circle at 20% 15%, rgba(56,189,248,0.14) 0%, transparent 42%), " +
        "radial-gradient(circle at 82% 25%, rgba(45,212,191,0.12) 0%, transparent 40%), " +
        "radial-gradient(circle at 50% 100%, rgba(30,64,175,0.28) 0%, transparent 62%), " +
        "linear-gradient(180deg, rgba(8,20,43,0.95) 0%, rgba(5,16,36,0.98) 100%)",
  };
}

// Review status sets the trim. Answer feedback changes the underlying paper.
export default function FlashcardShell({ level, status, state, accent, children, ...props }) {
  const isLightTheme = useThemeStore(s => s.themeMode === "light");
  const tint = flashcardAccent(accent, isLightTheme);
  const modalShellTheme = {
    ...getTrim(status, CEFR_COLORS[level], isLightTheme),
    ...getBackground(state, isLightTheme),
    ...(tint && { ringColor: tint.ringColor, borderColor: tint.borderColor }),
    ...(tint && state === "question" && { background: tint.background }),
  };
  return (
    <ModalContent
      motionProps={nativeModalMotionProps}
      bg={modalShellTheme.bg}
      borderRadius={{ base: "64px", md: APP_CARD_RADIUS }}
      style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
      overflow="hidden"
      w={{ base: "95%", md: "100%" }}
      mx={{ base: "auto", md: 0 }}
      boxShadow={
        isLightTheme
          ? `${APP_SHADOW}, 0 0 0 1px ${modalShellTheme.ringColor}`
          : `0 20px 60px rgba(0, 0, 0, 0.5), 0 0 0 2px ${modalShellTheme.ringColor}`
      }
      border="2px solid"
      borderColor={modalShellTheme.borderColor}
      position="relative"
      display="flex"
      flexDirection="column"
      sx={{
        "&::before": {
          content: '""',
          position: "absolute",
          inset: 0,
          background: modalShellTheme.background,
          ...(tint && { borderColor: tint.borderColor }),
          animation: isLightTheme
            ? "none"
            : "matrixGlowShift 10s ease-in-out infinite",
          zIndex: 0,
          borderRadius: "inherit",
          cornerShape: APP_SQUIRCLE_SHAPE,
        },
        "&::after": {
          content: '""',
          position: "absolute",
          inset: 0,
          backgroundImage: isLightTheme
            ? "repeating-linear-gradient(0deg, rgba(96,77,56,0.03) 0px, rgba(96,77,56,0.03) 1px, transparent 1px, transparent 28px), repeating-linear-gradient(90deg, rgba(96,77,56,0.026) 0px, rgba(96,77,56,0.026) 1px, transparent 1px, transparent 28px)"
            : "repeating-linear-gradient(0deg, rgba(148,163,184,0.06) 0px, rgba(148,163,184,0.06) 1px, transparent 1px, transparent 28px), " +
              "repeating-linear-gradient(90deg, rgba(148,163,184,0.05) 0px, rgba(148,163,184,0.05) 1px, transparent 1px, transparent 28px)",
          opacity: isLightTheme ? 0.28 : 0.45,
          mixBlendMode: isLightTheme ? "normal" : "screen",
          zIndex: 0,
          borderRadius: "inherit",
          cornerShape: APP_SQUIRCLE_SHAPE,
        },
        "@keyframes matrixGlowShift": {
          "0%, 100%": { transform: "translate(0, 0) scale(1)" },
          "50%": { transform: "translate(0, -2%) scale(1.02)" },
        },
      }}
      {...props}
    >
      {children}
    </ModalContent>
  );
}
