import { useCallback, useEffect, useRef, useState } from "react";
import { Box } from "@chakra-ui/react";
import * as Tone from "tone";
import useSoundSettings from "../hooks/useSoundSettings";
import useUserStore from "../hooks/useUserStore";
import { useThemeStore } from "../useThemeStore";
import { normalizePetType } from "../utils/petTypes";
import { LOADING_GAME_TEXT } from "../utils/loadingGameText";
import {
  DEFAULT_SUPPORT_LANGUAGE,
  getLanguageDirection,
  normalizeSupportLanguage,
} from "../constants/languages";
import { DESK } from "./RPGGame/paper/bookArt";
import { magnifier, stamp } from "./RPGGame/paper/marks";
import PaperNote from "./PaperNote";
import PaperPet from "./paperPet/PaperPet";

// The book needs the 3D library, which the game needs next anyway. Start
// fetching both as soon as this file is here.
let book = null;
const fetchBook = () =>
  (book ??= import("./RPGGame/paper/book").catch((error) => {
    book = null;
    throw error;
  }));
fetchBook().catch(() => {});

const PAGES = 3;
const NAME_MS = 2400;
const MESSAGE_MS = 5000;
const OTHER_CONTROLS = "a, button, input, select, textarea, [contenteditable]";

function Magnifier() {
  const ref = useRef(null);
  useEffect(() => {
    stamp(ref.current, magnifier);
  }, []);
  return (
    <canvas ref={ref} style={{ width: 32, height: 32 }} aria-hidden="true" />
  );
}

// The game's waiting room: a pop-up book the learner's own pet can walk
// around in. It fills whatever box it is put in.
export default function LoadingMiniGame({ supportLang = "en" }) {
  const stageRef = useRef(null);
  const markerRef = useRef(null);
  const worldRef = useRef(null);
  const toldRef = useRef({});
  const { playSound, warmupAudio } = useSoundSettings();
  const dark = useThemeStore((s) => s.themeMode) !== "light";
  const pet = normalizePetType(useUserStore((s) => s.user?.dailyGoalPetType));
  const [place, setPlace] = useState(null);
  const [near, setNear] = useState(null);
  const [message, setMessage] = useState(null);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  const lang = normalizeSupportLanguage(supportLang, DEFAULT_SUPPORT_LANGUAGE);
  const words = LOADING_GAME_TEXT[lang] || LOADING_GAME_TEXT.en;
  const direction = getLanguageDirection(lang);

  const play = useCallback(
    async (name) => {
      await warmupAudio();
      await playSound(name);
    },
    [playSound, warmupAudio],
  );

  // Phones only allow sound that starts from a touch.
  useEffect(() => {
    const unlock = () => {
      Tone.start();
      void warmupAudio();
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, [warmupAudio]);

  const read = useCallback(
    (kind) => {
      const count = toldRef.current[kind] ?? 0;
      toldRef.current[kind] = count + 1;
      setMessage({ kind, count });
      void play("rpgDialogueOpen");
    },
    [play],
  );

  // The book outlives any one render, so it reads the newest of these.
  const latest = useRef(null);
  latest.current = { dark, pet, play, read };

  useEffect(() => {
    let gone = false;
    let world = null;
    fetchBook()
      .then(({ openBook }) => {
        if (gone) return;
        world = openBook(stageRef.current, {
          pet: latest.current.pet,
          dark: latest.current.dark,
          first: Math.floor(Math.random() * PAGES),
          onPlace: (name) => {
            setPlace(name);
            setMessage(null);
          },
          onNear: (kind, look) => {
            setNear(kind);
            if (look) latest.current.read(kind);
          },
          onStep: () => void latest.current.play("rpgStep"),
          onTurn: () => void latest.current.play("rpgDialogueSelect"),
          onLost: () => setFailed(true),
          onFrame: (w) => {
            const at = w.above();
            const marker = markerRef.current;
            if (!at || !marker) return;
            const x = Math.max(30, Math.min(stageRef.current.clientWidth - 30, at.x));
            marker.style.transform = `translate(${Math.round(x)}px, ${Math.round(Math.max(84, at.y))}px) translate(-50%, -100%)`;
          },
        });
        worldRef.current = world;
        setOpen(true);
        // The button that started this is gone, so the keys come here. Left
        // to itself, a window would hand them to its Cancel button.
        if (!document.activeElement?.matches("input, textarea, [contenteditable]")) {
          stageRef.current.focus({ preventScroll: true });
        }
      })
      .catch((error) => {
        console.warn("The waiting game could not open:", error);
        if (!gone) setFailed(true);
      });
    return () => {
      gone = true;
      worldRef.current = null;
      world?.close();
    };
  }, []);

  useEffect(() => worldRef.current?.setPet(pet), [pet]);
  useEffect(() => worldRef.current?.setDark(dark), [dark]);

  useEffect(() => {
    if (!place) return undefined;
    const timer = setTimeout(() => setPlace(null), NAME_MS);
    return () => clearTimeout(timer);
  }, [place]);
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(null), MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (!["e", "E", "Enter", " "].includes(event.key)) return;
      // Leave the keys to a button somebody has moved to with the keyboard.
      const other = event.target.closest?.(OTHER_CONTROLS);
      if (other && (other.matches("input, textarea, [contenteditable]") || other.matches(":focus-visible"))) return;
      event.preventDefault();
      const kind = worldRef.current?.near;
      if (kind && !event.repeat) latest.current.read(kind);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const lines = message ? words[message.kind] : null;
  return (
    <Box
      position="relative"
      w="100%"
      h="100%"
      bg={DESK[dark ? "dark" : "light"][0]}
      overflow="hidden"
      userSelect="none"
    >
      {failed ? (
        <Box position="absolute" inset={0} display="grid" placeItems="center">
          <PaperPet petType={pet} dance size={220} />
        </Box>
      ) : (
        <Box
          ref={stageRef}
          tabIndex={-1}
          position="absolute"
          inset={0}
          outline="none"
          opacity={open ? 1 : 0}
          transition="opacity 0.25s ease-out"
        />
      )}

      {!failed && near && !message && (
        <PaperNote
          key={near}
          as="button"
          type="button"
          outerRef={markerRef}
          position="absolute"
          top={0}
          left={0}
          seed={5}
          line={4}
          p="6px"
          aria-label={words.look}
          onClick={() => read(near)}
        >
          <Magnifier />
        </PaperNote>
      )}

      <Box
        position="absolute"
        insetInline="14px"
        bottom="calc(16px + env(safe-area-inset-bottom, 0px))"
        display="flex"
        justifyContent="center"
        pointerEvents="none"
        dir={direction}
        role="status"
        sx={{
          "& > *": { animation: "paperRise 0.22s ease-out" },
          "@keyframes paperRise": {
            from: { opacity: 0, transform: "translateY(8px)" },
          },
          "@media (prefers-reduced-motion: reduce)": {
            "& > *": { animation: "none" },
          },
        }}
      >
        {lines ? (
          <PaperNote key="message" w="100%" maxW="560px" px={5} py={3} seed={7}>
            {lines[message.count % lines.length]}
          </PaperNote>
        ) : place ? (
          <PaperNote key={place} px={5} py={2} fontWeight="700" seed={3}>
            {words.places[place]}
          </PaperNote>
        ) : null}
      </Box>
    </Box>
  );
}
