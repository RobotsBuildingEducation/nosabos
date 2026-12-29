// theme/duoTheme.ts
import { extendTheme, defineStyle, defineStyleConfig } from "@chakra-ui/react";
import { getColor, darken } from "@chakra-ui/theme-tools";

import { menuAnatomy, modalAnatomy } from "@chakra-ui/anatomy";
import { createMultiStyleConfigHelpers } from "@chakra-ui/styled-system";
import { oneColor } from "./paperIcons/tone.js";

const { definePartsStyle, defineMultiStyleConfig } =
  createMultiStyleConfigHelpers(menuAnatomy.keys);
const {
  definePartsStyle: defineModalPartsStyle,
  defineMultiStyleConfig: defineModalMultiStyleConfig,
} = createMultiStyleConfigHelpers(modalAnatomy.keys);

// -------------------------------------------------------
// Colors (Duolingo-ish flat palette)
// -------------------------------------------------------
const duoGreen = {
  50: "#E0FFFF",
  100: "#CCFFF7",
  200: "#A8FFF0",
  300: "#7FFFD4",
  400: "#66CDAA",
  500: "#5dade2",
  600: "#3CCB5A",
  700: "#2EB24A",
  800: "#2f7cf7",
  900: "#2f7cf7",
};

const appGray = {
  50: "#f8fafc",
  100: "#e5e7eb",
  200: "#cbd5e1",
  300: "#b7c5d8",
  400: "#a3b4c9",
  500: "#879bb4",
  600: "#334155",
  700: "#1f2937",
  750: "#182031",
  800: "#111827",
  900: "#0b1220",
  950: "#030712",
};

const redditOrange = {
  50: "#FDF2F7",
  100: "#FCE7F0",
  200: "#F8C1D8",
  300: "#F08EB8",
  400: "#D94A88",
  500: "#b0005b",
  600: "#c41a6b",
  700: "#96004d",
  800: "#72003b",
  900: "#52002a",
};

// -------------------------------------------------------
// Buttons (flat press effect by default)
// -------------------------------------------------------
export const APP_BUTTON_RADIUS = "100px";
export const APP_CARD_RADIUS = "72px";
export const APP_ACTION_BAR_RADIUS = "40px";
export const APP_DAILY_QUEST_RADIUS = "28px";
export const APP_MESSAGE_RADIUS = "28px";
export const APP_SQUIRCLE_SHAPE = "superellipse(2)";

const duoBase = defineStyle((props) => {
  const { theme, colorScheme = "duo" } = props;

  const bg500 =
    getColor(theme, `${colorScheme}.500`) ??
    getColor(theme, "gray.500") ??
    "#4A5568";

  const darker =
    getColor(theme, `${colorScheme}.900`) ||
    getColor(theme, `${colorScheme}.800`) ||
    darken(bg500, 20) ||
    "#1a1a1a";

  return {
    outline: "none",
    _focus: { outline: "none" },
    _focusVisible: { outline: "none" },

    // Flat 3D press effect
    "--button-shadow": darker,
    "--button-accent": bg500,
    boxShadow: "0 4px 0 color-mix(in srgb, var(--button-accent) var(--app-button-edge-mix), var(--button-shadow)), 0 7px 16px color-mix(in srgb, var(--button-accent) var(--app-button-glow-mix), transparent)",
    transform: "translateY(0)",
    transitionProperty: "transform, box-shadow",
    transitionDuration: "120ms",
    transitionTimingFunction: "ease",

    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    whiteSpace: "nowrap",
    userSelect: "none",
    borderRadius: APP_BUTTON_RADIUS,
    cornerShape: APP_SQUIRCLE_SHAPE,

    _hover: { outline: "none" },
    _active: {
      outline: "none",
      boxShadow: "none",
      transform: "translateY(4px)",
    },

    _disabled: {
      boxShadow: "none",
      transform: "none",
      opacity: 0.6,
      cursor: "not-allowed",
    },
  };
});

const duoSolid = defineStyle((props) => {
  const { theme, colorScheme = "duo" } = props;
  const bg =
    getColor(theme, `${colorScheme}.500`) ??
    getColor(theme, "gray.500") ??
    "#4A5568";
  const hoverBg = getColor(theme, `${colorScheme}.600`) ?? darken(bg, 8) ?? bg;
  const activeBg =
    getColor(theme, `${colorScheme}.700`) ?? darken(bg, 16) ?? hoverBg;

  return {
    // Paper icons on a colored button are drawn in the color of its text
    ...oneColor,
    bg,
    color: "white",
    _hover: {
      bg: hoverBg,
      color: "white",
      _disabled: { bg },
    },
    _active: {
      bg: activeBg,
      color: "white",
    },
  };
});

// Minimal OUTLINE (no press effect, neutral surface)
const duoOutline = defineStyle(() => {
  return {
    bg: "var(--app-surface-elevated)",
    color: "var(--app-text-primary)",
    borderWidth: "1px",
    borderColor: "var(--app-border)",
    boxShadow: "none",
    transform: "none",
    _hover: { bg: "var(--app-surface-muted)" },
    _active: {
      bg: "var(--app-surface-muted)",
      boxShadow: "none",
      transform: "none",
    },
  };
});

// Minimal GHOST (fully transparent, no press effect)
const duoGhost = defineStyle(() => ({
  bg: "transparent",
  color: "inherit",
  boxShadow: "none",
  transform: "none",
  _hover: { bg: "var(--app-surface-muted)" },
  _active: {
    bg: "var(--app-surface-muted)",
    boxShadow: "none",
    transform: "none",
  },
}));

const Button = defineStyleConfig({
  baseStyle: duoBase,
  variants: {
    // keep custom names
    duo: duoSolid,
    duoOutline,
    // map Chakra's common names so other code can safely use them
    solid: duoSolid,
    outline: duoOutline,
    ghost: duoGhost,
  },
  defaultProps: { variant: "duo", colorScheme: "duo" },
});

// IconButton inherits the same minimal options
const iconBase = defineStyle((props) => ({
  ...duoBase(props),
  borderRadius: "full",
  cornerShape: "round",
  px: 0,
  minW: 11,
}));

const IconButton = defineStyleConfig({
  baseStyle: iconBase,
  variants: {
    duo: duoSolid,
    duoOutline,
    solid: duoSolid,
    outline: duoOutline,
    ghost: duoGhost,
  },
  defaultProps: { variant: "duo", colorScheme: "duo" },
});

// -------------------------------------------------------
// Menu (minimalist, dark, readable)
// -------------------------------------------------------
const minimalMenu = definePartsStyle(() => ({
  // Dropdown panel
  list: {
    bg: "var(--app-surface-elevated)",
    color: "var(--app-text-primary)",
    border: "1px solid",
    borderColor: "var(--app-border)",
    rounded: "lg",
    boxShadow: "var(--app-shadow-soft)",
    p: "6px",
  },

  // Items (applies to MenuItem & MenuItemOption)
  item: {
    bg: "transparent",
    color: "var(--app-text-primary)",
    px: 3,
    py: 2,
    rounded: "md",
    _hover: { bg: "var(--app-surface-muted)" },
    _focus: { bg: "var(--app-surface-muted)" },
    _active: {
      bg: "var(--app-surface-muted)",
      color: "var(--app-text-primary)",
    },
    _expanded: { bg: "var(--app-surface-muted)" },
    _disabled: { opacity: 0.45, cursor: "not-allowed" },
    _checked: {
      bg: "teal.600",
      color: "white",
      _hover: { bg: "teal.600" },
      _focus: { bg: "teal.600" },
      _active: { bg: "teal.600", color: "white" },
    },
  },

  groupTitle: {
    px: 3,
    py: 1.5,
    fontSize: "xs",
    textTransform: "uppercase",
    letterSpacing: "0.02em",
    color: "var(--app-text-muted)",
  },

  command: { color: "var(--app-text-muted)" },

  divider: { my: 1, borderColor: "var(--app-border)" },
}));

const Menu = defineMultiStyleConfig({
  variants: { minimal: minimalMenu },
  defaultProps: { variant: "minimal" },
});

// -------------------------------------------------------
// Modal (rounded squircle shell by default)
// -------------------------------------------------------
const Modal = defineModalMultiStyleConfig({
  baseStyle: defineModalPartsStyle({
    dialog: {
      borderRadius: { base: "64px", md: APP_CARD_RADIUS },
      cornerShape: APP_SQUIRCLE_SHAPE,
      overflow: "hidden",
    },
  }),
});

// -------------------------------------------------------
// Export theme
// -------------------------------------------------------
export const theme = extendTheme({
  colors: { duo: duoGreen, gray: appGray, reddit: redditOrange },
  components: {
    Button,
    IconButton,
    Menu,
    Modal,
  },
  styles: {
    global: {
      "html, body": {
        bg: "var(--app-page-bg)",
        color: "var(--app-text-primary)",
      },
      "::selection": {
        background: "rgba(59, 130, 246, 0.28)",
      },
      ".chakra-modal__content": {
        borderRadius: {
          base: "48px !important",
          md: `${APP_CARD_RADIUS} !important`,
        },
        cornerShape: `${APP_SQUIRCLE_SHAPE} !important`,
        border: "none !important",
        outline: "none",
        overflow: "hidden !important",
      },
      ".chakra-modal__content[data-fullscreen='true'], .chakra-modal__content--fullscreen": {
        borderRadius: "0 !important",
        cornerShape: "initial !important",
        border: "none !important",
      },
      // Corner-aware padding keeps the content boundary visually concentric
      // with the large modal squircle instead of letting content crowd its
      // curved corners. Compact modals use a 28px safe inset; the 72px desktop
      // shell uses 40px.
      ".chakra-modal__header, .chakra-modal__body, .chakra-modal__footer": {
        paddingInlineStart: {
          base: "28px !important",
          md: "40px !important",
        },
        paddingInlineEnd: {
          base: "28px !important",
          md: "40px !important",
        },
      },
      ".chakra-modal__header, .app-modal-header": {
        paddingInlineStart: {
          base: "32px !important",
          md: "48px !important",
        },
        paddingInlineEnd: {
          base: "32px !important",
          md: "48px !important",
        },
        paddingTop: {
          base: "28px !important",
          md: "32px !important",
        },
        paddingBottom: {
          base: "28px !important",
          md: "32px !important",
        },
      },
      ".chakra-modal__footer": {
        paddingBottom: {
          base: "28px !important",
          md: "40px !important",
        },
      },
      ".chakra-modal__body:first-of-type": {
        paddingTop: {
          base: "28px !important",
          md: "40px !important",
        },
      },
      ".chakra-modal__body:last-child": {
        paddingBottom: {
          base: "28px !important",
          md: "40px !important",
        },
      },
      ".chakra-modal__close-btn": {
        top: {
          base: "20px !important",
          md: "28px !important",
        },
        insetInlineEnd: {
          base: "20px !important",
          md: "28px !important",
        },
        "&:focus, &:focus-visible, &[data-focus-visible]": {
          boxShadow: "none !important",
          outline: "none !important",
        },
      },
    },
  },
  // fonts: { heading: "Nunito, system-ui, sans-serif", body: "Nunito, system-ui, sans-serif" },
});
