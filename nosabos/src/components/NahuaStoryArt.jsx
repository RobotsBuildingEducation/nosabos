import { useEffect, useRef, useState } from "react";
import { Box, Text } from "@chakra-ui/react";

// The speaker's face, painted by the game's own portrait painter.
function Portrait({ kind, paint }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (canvasRef.current && paint) paint(canvasRef.current, kind, false);
  }, [kind, paint]);

  return (
    <Box
      as="canvas"
      ref={canvasRef}
      aria-hidden="true"
      flex="none"
      w="clamp(26px, 13cqw, 46px)"
      h="auto"
      sx={{ aspectRatio: "1" }}
      p="1px"
      border="2px solid #241b17"
      borderRadius="7px"
      bg="#9fcbd2"
      boxShadow="inset 0 0 0 2px #f8eedb, 2px 2px 0 #241b17"
    />
  );
}

// The dialogue's width, and how near an edge its center can go (half its
// width, plus a margin so its border and shadow stay in the picture).
const TALK_WIDTH = "min(88%, 340px)";
const TALK_EDGE = "calc(min(44%, 170px) + 4%)";

// The lessons' colors (NahuatlVillage.css): subject red, verb green, the
// object pointer purple, nouns blue, a joining or ending piece purple and
// dashed.
const PIECE_STYLE = {
  prefix: { color: "#a8322a" },
  stem: { color: "#2f6b4f" },
  object: { color: "#6a3f78" },
  noun: { color: "#2b7488" },
  ending: { color: "#6a3f78", textDecoration: "underline dashed", textUnderlineOffset: ".14em" },
};

// Words taken apart like the game's lesson slides: the title, the Nahuatl in
// color, what it means, and each piece with its own meaning. A piece joins
// the one before with "+" (or its own joiner, "·" for a separate word).
function LessonBreakdown({ line }) {
  return (
    <Box minW={0} w="100%">
      <Text m={0} dir="auto" fontFamily="Georgia, serif" fontWeight="700" fontSize="clamp(9px, 4.8cqw, 15px)"
        lineHeight="1.15" color="#a8322a">
        {line.title}
      </Text>
      <Text m={0} mt="2px" lang="nah" dir="ltr" fontFamily="Georgia, serif" fontWeight="700"
        fontSize="clamp(13px, 8cqw, 24px)" lineHeight="1.1">
        {line.word.map(([role, text], i) => <Box as="span" key={i} {...PIECE_STYLE[role]}>{text}</Box>)}
      </Text>
      {line.meaning && (
        <Text m={0} dir="auto" fontFamily="'DM Sans', sans-serif" fontWeight="600" fontSize="clamp(8px, 4.2cqw, 13px)"
          lineHeight="1.2" color="#4a3a30">
          {line.meaning}
        </Text>
      )}
      <Box mt="clamp(3px, 1.6cqw, 6px)" display="flex" flexWrap="wrap" alignItems="center" gap="3px 5px" color="#4a3a30">
        {line.chips.map(([role, text, gloss, joiner = "+"], i) => (
          // Each joiner wraps with the piece after it.
          <Box key={i} display="flex" alignItems="center" gap="5px">
            {i > 0 && <Box as="span" aria-hidden="true" fontSize="clamp(8px, 4cqw, 13px)">{joiner}</Box>}
            <Box display="grid" textAlign="center" px="clamp(3px, 2cqw, 7px)" py="1px" border="2px solid #241b17"
              borderRadius="3px" bg="#f8eedb">
              <Box as="b" lang="nah" dir="ltr" fontFamily="Georgia, serif" fontSize="clamp(9px, 5cqw, 16px)"
                lineHeight="1.2" {...PIECE_STYLE[role]}>
                {text}
              </Box>
              <Box as="span" dir="auto" fontFamily="'DM Sans', sans-serif" fontWeight="600"
                fontSize="clamp(7px, 3.4cqw, 11px)" lineHeight="1.2">
                {gloss}
              </Box>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

// What's being said in the reel, on a small codex page like the game's
// dialogue: jade trim for talk, the speaker, the Nahuatl, and its meaning;
// gold trim for a lesson (a word taken apart). Either sits just above the
// speaker's head (`anchor`: their feet and height, in % of the picture),
// kept inside the picture. A toast (a word caught, a memory found) is a
// single line with gold trim along the top.
function ReelLine({ line, paint, anchor }) {
  const card = {
    position: "absolute",
    top: "6%",
    zIndex: 1,
    bg: "#efe1c2",
    color: "#241b17",
    border: `3px solid ${line.toast || line.lesson ? "#b57a16" : "#2c7a57"}`,
    borderRadius: "3px",
    boxShadow: "inset 0 0 0 1px #241b17, 0 0 0 1px #241b17, 3px 3px 0 #241b17",
    pointerEvents: "none",
    sx: {
      animation: "nahua-reel-line .28s cubic-bezier(.2, .8, .25, 1) both",
      "@keyframes nahua-reel-line": {
        from: { opacity: 0, transform: "translateY(-6px)" },
        to: { opacity: 1, transform: "none" },
      },
      "@media (prefers-reduced-motion: reduce)": { animation: "none" },
    },
  };
  if (line.toast) {
    return (
      <Box display="flex" justifyContent="center" insetInline="5%" position="absolute" top="6%" zIndex={1}>
        <Box
          {...card}
          key={line.text}
          position="relative"
          top={0}
          px="clamp(8px, 4cqw, 14px)"
          py="clamp(3px, 2cqw, 7px)"
          fontFamily="'DM Sans', sans-serif"
          fontWeight="700"
          fontSize="clamp(9px, 4.6cqw, 15px)"
          lineHeight="1.2"
          textAlign="center"
          dir="auto"
        >
          {line.text}
        </Box>
      </Box>
    );
  }
  return (
    <Box
      position="absolute"
      zIndex={1}
      w={TALK_WIDTH}
      left={anchor ? `clamp(${TALK_EDGE}, ${anchor.left}%, calc(100% - ${TALK_EDGE}))` : "50%"}
      top={anchor ? undefined : "6%"}
      bottom={anchor ? `calc(${100 - anchor.top + anchor.height}% + 8px)` : undefined}
      transform="translateX(-50%)"
      pointerEvents="none"
    >
    <Box
      {...card}
      position="relative"
      top={0}
      display="flex"
      alignItems="center"
      gap="clamp(5px, 3cqw, 12px)"
      px="clamp(6px, 4cqw, 14px)"
      py="clamp(5px, 3cqw, 10px)"
    >
      {line.lesson ? <LessonBreakdown line={line} /> : <>
      <Portrait kind={line.portrait} paint={paint} />
      <Box minW={0}>
        <Text
          m={0}
          fontFamily="'DM Sans', sans-serif"
          fontSize="clamp(7px, 3.6cqw, 11px)"
          fontWeight="700"
          letterSpacing=".22em"
          textTransform="uppercase"
          color="#2b7488"
        >
          {line.speaker}
        </Text>
        <Text
          m={0}
          lang="nah"
          dir="ltr"
          fontFamily="Georgia, serif"
          fontWeight="700"
          fontSize="clamp(10px, 6cqw, 19px)"
          lineHeight="1.15"
          sx={{ overflowWrap: "anywhere" }}
        >
          {line.text}
        </Text>
        {line.gloss && (
          <Text
            m={0}
            mt="1px"
            dir="auto"
            fontFamily="'DM Sans', sans-serif"
            fontSize="clamp(8px, 4.2cqw, 13px)"
            lineHeight="1.2"
            color="#4a3a30"
          >
            {line.gloss}
          </Text>
        )}
      </Box>
      </>}
    </Box>
    </Box>
  );
}

// Where the speaker stands, read from the marker the scene keeps over them
// (left and top of their feet, and their height, in % of the picture).
function readAnchor(marker) {
  if (!marker || marker.hidden) return null;
  const left = parseFloat(marker.style.left);
  const top = parseFloat(marker.style.top);
  const height = parseFloat(marker.style.getPropertyValue("--npc-height"));
  return [left, top, height].every(Number.isFinite) ? { left, top, height } : null;
}

// NahuaStory's chapter art on the links page: a reel of the game itself,
// played by its own scene code (villageReel.js). It loads when the chapter
// nears the screen and only plays while it's on screen and the tab is visible.
export default function NahuaStoryArt({ language = "en" }) {
  const canvasRef = useRef(null);
  const markerRef = useRef(null);
  const talkingRef = useRef(false);
  const [line, setLine] = useState(null);
  const [paint, setPaint] = useState(null);
  const [anchor, setAnchor] = useState(null);

  // The scene moves the marker over whoever is here; while someone is
  // talking, their line follows it.
  useEffect(() => {
    talkingRef.current = Boolean(line && !line.toast);
    if (talkingRef.current) setAnchor(readAnchor(markerRef.current));
  }, [line]);

  useEffect(() => {
    const marker = markerRef.current;
    if (!marker || typeof MutationObserver === "undefined") return undefined;
    const observer = new MutationObserver(() => {
      if (talkingRef.current) setAnchor(readAnchor(marker));
    });
    observer.observe(marker, { attributes: true, attributeFilter: ["style", "hidden"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof IntersectionObserver === "undefined") return undefined;
    let reel = null;
    let visible = false;
    let loading = false;
    let alive = true;
    const sync = () => {
      if (!reel) return;
      if (visible && !document.hidden) reel.start();
      else reel.stop();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible && !reel && !loading) {
        loading = true;
        import("../features/nahuatl/villageReel.js").then(({ createVillageReel, paintPortrait }) => {
          if (!alive) return;
          setPaint(() => paintPortrait);
          reel = createVillageReel(canvas, {
            language,
            onLine: (next) => alive && setLine(next),
            targets: { npc: markerRef.current },
          });
          sync();
        }).catch((error) => console.warn("Could not play the NahuaStory reel", error));
      }
      sync();
    }, { rootMargin: "240px 0px" });
    observer.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    return () => {
      alive = false;
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reel?.destroy();
    };
  }, [language]);

  return (
    <Box position="relative" w="100%" h="100%" sx={{ containerType: "inline-size" }}>
      <Box
        as="canvas"
        ref={canvasRef}
        aria-hidden="true"
        display="block"
        w="100%"
        h="100%"
        bg="#2b2236"
        sx={{ imageRendering: "pixelated", "&.is-smooth": { imageRendering: "auto" } }}
      />
      <Box ref={markerRef} position="absolute" w={0} h={0} hidden aria-hidden="true" pointerEvents="none" />
      {line && (line.toast || paint) && <ReelLine line={line} paint={paint} anchor={anchor} />}
    </Box>
  );
}
