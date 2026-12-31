import React from "react";
import { VStack } from "@chakra-ui/react";
import { PHONICS_TYPE_COLORS } from "./phonicsCardTypes";

// A vowel is round, a consonant has corners, a sound spreads out, a word sits on a
// plate and a phrase is in a speech bubble.
const SOUND = { minW: "122px", minH: "122px", borderRadius: "full", lines: 2 };
const SHAPES = {
  vowel: { minW: "136px", minH: "136px", borderRadius: "full" },
  consonant: { minW: "136px", minH: "136px", borderRadius: "30px" },
  sound: SOUND,
  sign: SOUND,
  word: { minW: "min(190px, 70%)", minH: "112px", borderRadius: "26px" },
  phrase: { minW: "76%", minH: "112px", borderRadius: "26px", hasTail: true },
};

export default function PhonicsTypeShape({ type, children }) {
  const { lines = 1, hasTail, ...shape } = SHAPES[type] || SOUND;
  const { line } = PHONICS_TYPE_COLORS[type] || PHONICS_TYPE_COLORS.sound;
  return (
    <VStack
      {...shape}
      className={shape.borderRadius === "full" ? "corner-round" : undefined}
      maxW="82%"
      spacing={1}
      px={5}
      py={4}
      align="center"
      justify="center"
      textAlign="center"
      position="relative"
      bg="var(--app-surface-elevated)"
      boxShadow={
        lines === 2
          ? `0 0 0 5px ${line}, 0 0 0 11px var(--phonics-paper), 0 0 0 16px ${line}`
          : `0 0 0 9px ${line}`
      }
      _after={
        hasTail
          ? {
              content: '""',
              position: "absolute",
              bottom: "-20px",
              insetInlineStart: "34px",
              w: "26px",
              h: "22px",
              bg: "inherit",
              clipPath: "polygon(0 0, 100% 0, 0 100%)",
            }
          : undefined
      }
    >
      {children}
    </VStack>
  );
}
