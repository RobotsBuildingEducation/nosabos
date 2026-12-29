import { useEffect, useRef } from "react";
import { Box, HStack } from "@chakra-ui/react";
import { INK, P } from "./RPGGame/paper/brush";
import { paperFrame } from "./RPGGame/paper/frame";
import { away, stamp } from "./RPGGame/paper/marks";

// A piece of cut paper with a brushed edge, behind whatever it is given.
export default function PaperNote({
  fill,
  line,
  seed,
  shadow,
  outerRef,
  children,
  ...box
}) {
  const own = useRef(null);
  const ref = outerRef ?? own;
  useEffect(() => {
    const frame = paperFrame(ref.current, { fill, line, seed, shadow });
    return frame.stop;
  }, [ref, fill, line, seed, shadow]);
  return (
    <Box
      ref={ref}
      position="relative"
      color={INK}
      fontWeight="600"
      lineHeight="1.35"
      {...box}
    >
      {/* Its own element, so new words never wipe the painted paper away */}
      <Box as="span" display="block" flex="1">
        {children}
      </Box>
    </Box>
  );
}

// Where the game writes the way out down, and where it has only a cross
const ROOMY = "@media (min-width: 768px) and (min-height: 481px)";
function Cross() {
  const ref = useRef(null);
  useEffect(() => stamp(ref.current, away), []);
  return (
    <Box
      as="canvas"
      ref={ref}
      display="block"
      w="32px"
      h="32px"
      m="6px"
      sx={{ [ROOMY]: { display: "none" } }}
      aria-hidden="true"
    />
  );
}

// What is being prepared, and a way out, along the top of the waiting game.
// What can be skipped has that in the corner, the same as in the game.
export function PaperLoadingBar({ text, action, onAction, skip, onSkip }) {
  return (
    <HStack
      position="absolute"
      top={{ base: "calc(14px + env(safe-area-inset-top, 0px))", md: "16px" }}
      insetInline={{ base: "14px", md: "18px" }}
      zIndex={2}
      justify={onSkip ? "flex-start" : "space-between"}
      spacing={4}
      pointerEvents="none"
    >
      {onSkip ? (
        <PaperNote
          as="button"
          type="button"
          onClick={onSkip}
          aria-label={skip}
          fill={P.coral}
          line={4.4}
          seed={20}
          flexShrink={0}
          minH="44px"
          fontSize="17px"
          fontWeight="700"
          whiteSpace="nowrap"
          pointerEvents="auto"
          _active={{ transform: "translateY(2px)" }}
        >
          <Cross />
          <Box
            as="span"
            display="none"
            px="18px"
            sx={{ [ROOMY]: { display: "inline" } }}
          >
            {skip}
          </Box>
        </PaperNote>
      ) : null}
      {/* As tall as two lines, so longer words do not make it jump */}
      <PaperNote
        flex="1"
        maxW="310px"
        minH="44px"
        display="flex"
        alignItems="center"
        px={{ base: 3, md: 4 }}
        py="4px"
        fontSize={{ base: "13px", md: "sm" }}
      >
        <Box
          as="span"
          display="block"
          dir="auto"
          key={text}
          sx={{
            animation: "paperWordsIn 0.3s ease-out",
            "@keyframes paperWordsIn": { from: { opacity: 0 } },
          }}
        >
          {text}
        </Box>
      </PaperNote>
      {onAction ? (
        <PaperNote
          as="button"
          type="button"
          onClick={onAction}
          fill="#f3c15f"
          line={4.4}
          seed={9}
          flexShrink={0}
          minH="44px"
          px={4}
          fontSize="sm"
          fontWeight="700"
          pointerEvents="auto"
          _active={{ transform: "translateY(2px)" }}
        >
          {action}
        </PaperNote>
      ) : null}
    </HStack>
  );
}
