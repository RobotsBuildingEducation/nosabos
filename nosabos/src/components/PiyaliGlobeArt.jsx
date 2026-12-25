import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Box, Text } from "@chakra-ui/react";
import VoiceOrb from "./VoiceOrbNext";
import { createPiyaliEarth } from "./piyaliEarth.js";
import {
  brazilianFlag,
  chineseFlag,
  egyptianFlag,
  frenchFlag,
  germanFlag,
  greekFlag,
  indianFlag,
  irishFlag,
  italianFlag,
  japaneseFlag,
  mexicanFlag,
  netherlandsFlag,
  polishFlag,
  russianFlag,
  usaFlag,
} from "./flagsIcons/flags";

// Hello in each language Piyali teaches, where it's spoken (a city or
// region the globe turns to), the language's own name and the place's.
const GREETINGS = [
  { code: "ja", text: "こんにちは!", language: "日本語", place: "日本", flag: japaneseFlag, lat: 35.7, lon: 139.7 },
  { code: "fr", text: "Bonjour !", language: "Français", place: "France", flag: frenchFlag, lat: 48.9, lon: 2.35 },
  { code: "pt", text: "Olá!", language: "Português", place: "Brasil", flag: brazilianFlag, lat: -15.8, lon: -47.9 },
  { code: "zh", text: "你好!", language: "中文", place: "中国", flag: chineseFlag, lat: 39.9, lon: 116.4 },
  { code: "ar", text: "أهلاً!", language: "العربية", place: "مصر", flag: egyptianFlag, lat: 30.0, lon: 31.2 },
  { code: "en", text: "Hello!", language: "English", place: "USA", flag: usaFlag, lat: 39.5, lon: -98.4 },
  { code: "hi", text: "नमस्ते!", language: "हिन्दी", place: "भारत", flag: indianFlag, lat: 28.6, lon: 77.2 },
  { code: "de", text: "Hallo!", language: "Deutsch", place: "Deutschland", flag: germanFlag, lat: 52.5, lon: 13.4 },
  { code: "es", text: "¡Hola!", language: "Español", place: "México", flag: mexicanFlag, lat: 19.4, lon: -99.1 },
  { code: "ru", text: "Привет!", language: "Русский", place: "Россия", flag: russianFlag, lat: 55.8, lon: 37.6 },
  { code: "it", text: "Ciao!", language: "Italiano", place: "Italia", flag: italianFlag, lat: 41.9, lon: 12.5 },
  { code: "el", text: "Γειά σου!", language: "Ελληνικά", place: "Ελλάδα", flag: greekFlag, lat: 38.0, lon: 23.7 },
  { code: "pl", text: "Cześć!", language: "Polski", place: "Polska", flag: polishFlag, lat: 52.2, lon: 21.0 },
  { code: "nl", text: "Hoi!", language: "Nederlands", place: "Nederland", flag: netherlandsFlag, lat: 52.4, lon: 4.9 },
  { code: "ga", text: "Dia duit!", language: "Gaeilge", place: "Éire", flag: irishFlag, lat: 53.35, lon: -6.26 },
];

// Scripts that keep an upright face (no italic serif) in a bubble.
const UPRIGHT = new Set(["ja", "zh", "hi", "ar"]);

// The landing page's atlas card tones (landingLanguageAtlas.css).
const THEMES = {
  light: {
    page: "#fdf9f2",
    ink: "#2f261d",
    muted: "rgba(47, 38, 29, 0.62)",
    edge: "rgba(47, 38, 29, 0.16)",
    green: "#087d6b",
    paper: "#fffdf6",
    tones: ["#e1ebd9", "#f5dfc9", "#eae1f1"],
    shadow: "rgba(47, 38, 29, 0.14)",
  },
  dark: {
    page: "#141e2a",
    ink: "#e5e7eb",
    muted: "rgba(229, 231, 235, 0.66)",
    edge: "rgba(229, 231, 235, 0.16)",
    green: "#78d9bf",
    paper: "#182731",
    tones: ["#293e33", "#443629", "#383148"],
    shadow: "rgba(0, 0, 0, 0.35)",
  },
};

// How many greetings stay up, and how long each one holds once the globe
// has turned to it.
const SHOWN = 3;
const HOLD = 2300;

// The globe sits in the middle with the orb in front of it; the place being
// greeted turns to just under the orb, `tilt` below the middle of the disk.
function layoutFor(width, height) {
  const r = Math.min(width * 0.86, height * 0.37);
  const cx = width / 2;
  const cy = height * 0.54;
  const tilt = 0.46;
  const orb = Math.round(r * 0.9);
  const orbY = cy - r * 0.14;
  const stem = Math.min(22, Math.max(14, width * 0.05));
  return {
    width,
    height,
    r,
    cx,
    cy,
    tilt,
    targetY: cy + r * Math.sin(tilt),
    orb,
    orbY,
    // The 3D orb draws its sphere smaller than its box and a little high
    // (its shadow sits below): bubbles come out of the sphere itself.
    sphereY: orbY - orb * 0.08,
    sphereR: orb * 0.3,
    stem,
    gap: Math.max(6, width * 0.022),
  };
}

const reducedMotion = () =>
  typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

// A chat bubble's stem: one curved wedge whose fill covers the bubble's edge
// where they meet, so bubble and stem read as one outline. Drawn leaning
// right; `flip` leans it left.
function Stem({ width, fill, edge, flip }) {
  return (
    <Box
      as="svg"
      viewBox="0 -3 24 21"
      w={`${width}px`}
      h={`${width * (21 / 24)}px`}
      position="absolute"
      top="calc(100% - 1.5px)"
      mt={`-${(3 / 21) * width * (21 / 24)}px`}
      overflow="visible"
      transform={flip ? "translateX(-50%) scaleX(-1)" : "translateX(-50%)"}
      aria-hidden="true"
    >
      <path d="M3 -3V0.6Q7 9 21 17Q14 8 16 0.6V-3Z" fill={fill} />
      <path
        d="M3 0.6Q7 9 21 17Q14 8 16 0.6"
        fill="none"
        stroke={edge}
        strokeWidth="1.5"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </Box>
  );
}

// One greeting. It is born at the middle of the orb and grows out to its
// place, stem first; older ones rise above it and fade.
function Bubble({ greeting, tone, theme, side, slot, layout, rise, bubbleRef }) {
  const [out, setOut] = useState(false);
  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setOut(true));
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const left = side < 0;
  // The stem's tip touches the top of the orb, a little to this side.
  const tipX = layout.cx + side * layout.sphereR * 0.42;
  const tipY = layout.sphereY - layout.sphereR * 0.86;
  // Where the bubble's bottom edge meets the stem: the stem's tip sits
  // 21/24 across and 17/24 down its drawing from there (see Stem).
  const baseX = tipX + side * layout.stem * 0.375;
  const baseY = tipY - (layout.stem * (17 / 24) - 3);
  const settled = out || slot > 0;
  const fading = slot >= SHOWN;
  const Flag = greeting.flag;

  return (
    <Box
      position="absolute"
      left={0}
      top={0}
      transform={
        settled
          ? `translate(${baseX}px, ${baseY - rise}px) scale(${1 - Math.min(slot, SHOWN) * 0.05})`
          : `translate(${layout.cx}px, ${layout.sphereY}px) scale(0.12)`
      }
      opacity={settled ? (fading ? 0 : 1 - slot * 0.28) : 0}
      transition={
        slot === 0
          ? "transform 620ms cubic-bezier(.18,.9,.26,1.12), opacity 260ms ease"
          : "transform 620ms cubic-bezier(.2,.8,.25,1), opacity 520ms ease"
      }
      filter={`drop-shadow(0 6px 10px ${theme.shadow})`}
    >
      <Box
        ref={bubbleRef}
        position="relative"
        transform={left ? "translate(-74%, -100%)" : "translate(-26%, -100%)"}
        bg={tone}
        color={theme.ink}
        border="1.5px solid"
        borderColor={theme.edge}
        borderRadius="14px"
        px="clamp(8px, 3.4cqw, 15px)"
        py="clamp(5px, 2cqw, 9px)"
        whiteSpace="nowrap"
      >
        <Text
          m={0}
          lang={greeting.code}
          dir="auto"
          fontFamily={UPRIGHT.has(greeting.code) ? "'DM Sans', sans-serif" : "Georgia, 'Times New Roman', serif"}
          fontStyle={UPRIGHT.has(greeting.code) ? "normal" : "italic"}
          fontWeight={UPRIGHT.has(greeting.code) ? 600 : 400}
          fontSize="clamp(13px, 5.4cqw, 24px)"
          lineHeight="1.15"
          letterSpacing={UPRIGHT.has(greeting.code) ? 0 : "-0.03em"}
        >
          {greeting.text}
        </Text>
        <Box
          mt="clamp(2px, 1cqw, 5px)"
          display="flex"
          alignItems="center"
          gap="clamp(3px, 1.4cqw, 6px)"
          fontFamily="'DM Sans', sans-serif"
          fontSize="clamp(8px, 2.7cqw, 12px)"
          color={theme.muted}
          lineHeight="1.2"
        >
          <Box as="span" flex="none" w="1.25em" h="1.25em" display="inline-flex" sx={{ "& svg": { width: "100%", height: "100%" } }}>
            <Flag />
          </Box>
          <Box as="span" dir="auto">{greeting.language}</Box>
        </Box>
        <Box
          position="absolute"
          left={left ? "74%" : "26%"}
          top={0}
          bottom={0}
          opacity={slot === 0 ? 1 : 0}
          transition="opacity 300ms ease"
          pointerEvents="none"
        >
          <Stem width={layout.stem} fill={tone} edge={theme.edge} flip={!left} />
        </Box>
      </Box>
    </Box>
  );
}

// Piyali's chapter art on the links page, in the landing page's atlas
// style: the orb greets you in each of its languages while the Earth behind
// it turns to where that language is spoken. It only moves while it's on
// screen and the tab is visible.
export default function PiyaliGlobeArt({ orbState, dark = false }) {
  const theme = dark ? THEMES.dark : THEMES.light;
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const earthRef = useRef(null);
  const bubbleRefs = useRef(new Map());
  const [box, setBox] = useState(null);
  const [count, setCount] = useState(0);
  const [arrived, setArrived] = useState(-1);
  const [rises, setRises] = useState({});
  const countRef = useRef(0);
  countRef.current = count;
  const liveRef = useRef(false);
  const landedRef = useRef(-1);
  const holdRef = useRef(0);

  // The next greeting comes a while after the globe lands on this one.
  const holdThenNext = () => {
    window.clearTimeout(holdRef.current);
    if (!liveRef.current) return;
    holdRef.current = window.setTimeout(() => setCount((n) => n + 1), reducedMotion() ? HOLD * 1.6 : HOLD);
  };

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const measure = () => {
      const { width, height } = root.getBoundingClientRect();
      if (width < 1 || height < 1) return;
      setBox((current) =>
        current && Math.abs(current.width - width) < 1 && Math.abs(current.height - height) < 1
          ? current
          : { width, height },
      );
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(root);
    return () => observer?.disconnect();
  }, []);

  const layout = box ? layoutFor(box.width, box.height) : null;

  useEffect(() => {
    const earth = createPiyaliEarth(canvasRef.current, {
      reducedMotion: reducedMotion(),
      dark,
      onArrive: () => {
        landedRef.current = countRef.current;
        setArrived(countRef.current);
        holdThenNext();
      },
    });
    earthRef.current = earth;
    return () => earth.destroy();
    // The palette follows `dark` below without rebuilding the globe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    earthRef.current?.setDark(dark);
  }, [dark]);

  useEffect(() => {
    if (box) earthRef.current?.setLayout(layoutFor(box.width, box.height));
  }, [box]);

  useEffect(() => {
    const greeting = GREETINGS[count % GREETINGS.length];
    earthRef.current?.turnTo(greeting.lat, greeting.lon);
  }, [count]);

  // Greet only while on screen and the tab is visible.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    let onScreen = typeof IntersectionObserver === "undefined";
    const sync = () => {
      const live = onScreen && !document.hidden;
      if (live === liveRef.current) return;
      liveRef.current = live;
      if (live) {
        earthRef.current?.start();
        // Already landed: hold, then move on. Mid-turn: landing will.
        if (landedRef.current === countRef.current) holdThenNext();
      } else {
        earthRef.current?.stop();
        window.clearTimeout(holdRef.current);
      }
    };
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            onScreen = Boolean(entry?.isIntersecting);
            sync();
          });
    observer?.observe(root);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      window.clearTimeout(holdRef.current);
      liveRef.current = false;
    };
  }, []);

  // The newest greeting sits on the orb; older ones rise above it in turn.
  // One more than shown lingers, fading out at the top.
  const thread = [];
  for (let slot = 0; slot <= SHOWN; slot++) {
    const id = count - slot;
    if (id < 0) break;
    thread.push({ id, slot, greeting: GREETINGS[id % GREETINGS.length] });
  }

  useLayoutEffect(() => {
    if (!layout) return;
    const next = {};
    let y = 0;
    for (const { id } of thread) {
      next[id] = y;
      y += (bubbleRefs.current.get(id)?.offsetHeight || 0) + layout.gap;
    }
    setRises((current) => {
      const same = Object.keys(next).length === Object.keys(current).length
        && Object.entries(next).every(([id, value]) => Math.abs((current[id] ?? -1) - value) < 0.5);
      return same ? current : next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, box]);

  const current = GREETINGS[count % GREETINGS.length];
  const showPlace = arrived === count;
  const PlaceFlag = current.flag;

  return (
    <Box
      ref={rootRef}
      position="relative"
      w="100%"
      h="100%"
      overflow="hidden"
      aria-hidden="true"
      dir="ltr"
      bg={theme.page}
      sx={{ containerType: "inline-size" }}
    >
      <Box as="canvas" ref={canvasRef} position="absolute" inset={0} w="100%" h="100%" display="block" />

      {layout && (
        <>
          {/* Where the greeting is spoken, under the orb. */}
          <Box
            key={`place-${count}`}
            position="absolute"
            left={`${layout.cx}px`}
            top={`${layout.targetY + layout.r * 0.08}px`}
            transform="translateX(-50%)"
            opacity={showPlace ? 1 : 0}
            transition="opacity 240ms ease"
            display="flex"
            alignItems="center"
            gap="clamp(3px, 1.2cqw, 5px)"
            px="clamp(5px, 2cqw, 9px)"
            py="2px"
            bg={theme.paper}
            color={theme.green}
            border="1.5px solid"
            borderColor={theme.green}
            borderRadius="999px"
            fontFamily="'DM Sans', sans-serif"
            fontWeight="700"
            fontSize="clamp(8px, 2.8cqw, 12px)"
            lineHeight="1.3"
            whiteSpace="nowrap"
            className="corner-round"
          >
            <Box as="span" flex="none" w="1.2em" h="1.2em" display="inline-flex" sx={{ "& svg": { width: "100%", height: "100%" } }}>
              <PlaceFlag />
            </Box>
            <Box as="span" dir="auto">{current.place}</Box>
          </Box>

          {/* A ripple off the orb each time it speaks. */}
          <Box
            key={`ripple-${count}`}
            position="absolute"
            left={`${layout.cx - layout.sphereR}px`}
            top={`${layout.sphereY - layout.sphereR}px`}
            w={`${layout.sphereR * 2}px`}
            h={`${layout.sphereR * 2}px`}
            borderRadius="50%"
            border="2px solid"
            borderColor={theme.green}
            pointerEvents="none"
            className="corner-round"
            sx={{
              animation: "piyali-orb-ripple 900ms cubic-bezier(.2,.7,.3,1) both",
              "@keyframes piyali-orb-ripple": {
                from: { opacity: 0.6, transform: "scale(1)" },
                to: { opacity: 0, transform: "scale(1.7)" },
              },
              "@media (prefers-reduced-motion: reduce)": { animation: "none", opacity: 0 },
            }}
          />

          <Box
            position="absolute"
            left={`${layout.cx}px`}
            top={`${layout.orbY}px`}
            transform="translate(-50%, -50%)"
            w={`${layout.orb}px`}
            h={`${layout.orb}px`}
          >
            <VoiceOrb defer3D state={orbState} excludeThinking sharedRenderer size={layout.orb} centered={false} />
          </Box>

          <Box position="absolute" inset={0} pointerEvents="none">
            {thread.map(({ id, slot, greeting }) => (
              <Bubble
                key={id}
                greeting={greeting}
                tone={theme.tones[id % theme.tones.length]}
                theme={theme}
                side={id % 2 ? 1 : -1}
                slot={slot}
                layout={layout}
                rise={rises[id] ?? 0}
                bubbleRef={(node) => {
                  if (node) bubbleRefs.current.set(id, node);
                  else bubbleRefs.current.delete(id);
                }}
              />
            ))}
          </Box>
        </>
      )}
    </Box>
  );
}
