import React, { useState } from "react";
import { Box, Center } from "@chakra-ui/react";
import { motion, useReducedMotion } from "framer-motion";
import { LuGift } from "../paperIcons/shared";
import { APP_SQUIRCLE_SHAPE } from "../theme";
import { PET_TYPES } from "../utils/petTypes";
import CelebratingVoiceOrb from "./CelebratingVoiceOrb";
import CompanionRewardDance from "./CompanionRewardDance";
import RandomCharacter from "./RandomCharacter";

const MotionBox = motion(Box);

// Two round bites where the stub tears off. The gradients here are never seen:
// they only cut the shape, so a ticket works on any surface in both themes.
const notch = (axis, size) => {
  const bite = (x, y) =>
    `radial-gradient(circle ${size}px at ${x} ${y}, transparent 96%, #000)`;
  const image =
    axis === "x"
      ? `${bite("var(--tear)", "0%")}, ${bite("var(--tear)", "100%")}`
      : `${bite("0%", "var(--tear)")}, ${bite("100%", "var(--tear)")}`;
  return {
    WebkitMaskImage: image,
    maskImage: image,
    WebkitMaskComposite: "source-in",
    maskComposite: "intersect",
  };
};

const STUB_WIDTH = 54;
const COMPACT_STUB_WIDTH = 40;

// A Guest Pass as a list row: colored stub, tear line, then whatever it holds.
export default function GuestPassTicket({
  color = "teal.500",
  icon,
  isRtl = false,
  isMuted = false,
  isCompact = false,
  children,
}) {
  const Icon = icon;
  const stubWidth = isCompact ? COMPACT_STUB_WIDTH : STUB_WIDTH;
  return (
    <Box
      filter="drop-shadow(0 3px 0 var(--app-border-strong))"
      opacity={isMuted ? 0.72 : 1}
    >
      <Box
        display="flex"
        h="100%"
        minH={isCompact ? "56px" : "68px"}
        borderRadius="20px"
        overflow="hidden"
        bg="var(--app-surface-muted)"
        style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
        sx={{
          "--tear": isRtl ? `calc(100% - ${stubWidth}px)` : `${stubWidth}px`,
          ...notch("x", 7),
        }}
      >
        <Center w={`${stubWidth}px`} flexShrink={0} bg={color} color="white">
          <Icon size={22} aria-hidden="true" />
        </Center>
        <Box
          flex="1"
          minW={0}
          borderInlineStart="2px dashed var(--app-border-strong)"
          px={isCompact ? { base: 3, sm: 3.5 } : 3.5}
          py={isCompact ? 1.5 : 2.5}
          display="flex"
          alignItems="center"
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
}

// The app's characters, in their happy stickers only.
const STICKERS = [
  ["40", "38", "37", "24"], // Neko
  ["29", "32"], // Jiraiya
  ["33", "26", "25"], // Sheilfer
  ["31", "39"], // Yoruichi
];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

const FAN = [
  { id: "pet", color: "#6d28d9", x: -92, y: 16, rotate: -11 },
  { id: "sticker", color: "#f59e0b", x: 92, y: 16, rotate: 11 },
  { id: "orb", color: "#134e4a", x: 0, y: 0, rotate: 0 },
];
const FAN_SIZES = {
  side: { width: 92, art: 88, stub: 32 },
  front: { width: 112, art: 108, stub: 34 },
};

function FanTicket({ color, size, children }) {
  return (
    <Box filter="drop-shadow(0 4px 0 rgba(0,0,0,0.22))">
      <Box
        w={`${size.width}px`}
        borderRadius="20px"
        overflow="hidden"
        bg="#fffdf9"
        style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
        sx={{ "--tear": `${size.art}px`, ...notch("y", 7) }}
      >
        <Center h={`${size.art}px`} bg={color} overflow="hidden">
          {children}
        </Center>
        <Center
          h={`${size.stub}px`}
          borderTop="2px dashed rgba(96, 77, 56, 0.28)"
          color="teal.500"
        >
          <LuGift size={17} aria-hidden="true" />
        </Center>
      </Box>
    </Box>
  );
}

// Three passes in a hand: the voice orb in front, a companion doing its immersion
// celebration dance on the left and one of the app's characters on the right.
// Without `petType` any companion shows up.
export function GuestPassFan({ petType }) {
  const reduceMotion = Boolean(useReducedMotion());
  const [sticker] = useState(() => pick(pick(STICKERS)));
  const [anyPet] = useState(() => pick(PET_TYPES));
  return (
    <Box position="relative" h="152px" w="112px" mx="auto" aria-hidden="true" dir="ltr">
      {FAN.map(({ id, color, x, y, rotate }, index) => {
        const size = id === "orb" ? FAN_SIZES.front : FAN_SIZES.side;
        return (
          <MotionBox
            key={id}
            position="absolute"
            top="4px"
            left={`${(FAN_SIZES.front.width - size.width) / 2}px`}
            initial={reduceMotion ? false : { x: 0, y: 26, rotate: 0, opacity: 0 }}
            animate={{ x, y, rotate, opacity: 1 }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 19,
              delay: 0.08 + index * 0.07,
            }}
          >
            <FanTicket color={color} size={size}>
              {id === "orb" ? (
                <CelebratingVoiceOrb reducedMotion={reduceMotion} />
              ) : null}
              {id === "pet" ? (
                <CompanionRewardDance
                  petType={petType || anyPet}
                  prefersReducedMotion={reduceMotion}
                  size="84px"
                />
              ) : null}
              {id === "sticker" ? (
                <RandomCharacter
                  notSoRandomCharacter={sticker}
                  width="68px"
                  containerHeight="68px"
                  animate={false}
                />
              ) : null}
            </FanTicket>
          </MotionBox>
        );
      })}
    </Box>
  );
}
