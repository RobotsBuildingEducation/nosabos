import { useEffect, useRef } from "react";
import { Box, HStack } from "@chakra-ui/react";
import { INK } from "./RPGGame/paper/brush";
import { paperFrame } from "./RPGGame/paper/frame";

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

// What is being prepared, and a way out, along the top of the waiting game.
export function PaperLoadingBar({ text, action, onAction }) {
  return (
    <HStack
      position="absolute"
      top={{ base: "calc(14px + env(safe-area-inset-top, 0px))", md: "16px" }}
      insetInline={{ base: "14px", md: "18px" }}
      zIndex={2}
      justify="space-between"
      spacing={4}
      pointerEvents="none"
    >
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
