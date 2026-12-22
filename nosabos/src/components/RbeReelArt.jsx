import { useEffect, useRef, useState } from "react";
import { Box } from "@chakra-ui/react";
import { REEL_ASPECTS } from "./rbeReel";

// Robots Building Education's chapter art on the links page: a reel of the
// real app. You answer a question and the robots build what it asked for, then
// the school grows around it, from a time-lapse of the hall to opening day.
// The filming, the cameras and the edit live in scripts/rbe-reel/.
//
// There are three cuts, one per shape its panel takes on a phone, a tablet and
// a desktop, each in the page's language. The reel loads when the chapter
// nears the screen and only plays while it's on screen and the tab is visible.
const cutFor = (shape, language) => {
  const name = `/media/rbe-reel-${shape}-${language === "es" ? "es" : "en"}`;
  return { src: `${name}.mp4`, poster: `${name}.jpg` };
};

// The cut shaped like the panel.
const shapeFor = (aspect) => {
  const off = (shape) => Math.abs(Math.log(aspect / REEL_ASPECTS[shape]));
  return Object.keys(REEL_ASPECTS).reduce((best, shape) => (off(shape) < off(best) ? shape : best));
};

export default function RbeReelArt({ language = "en" }) {
  const boxRef = useRef(null);
  const videoRef = useRef(null);
  const [cut, setCut] = useState(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return undefined;
    const pick = () => {
      const { width, height } = box.getBoundingClientRect();
      if (width > 0 && height > 0) setCut(shapeFor(width / height));
    };
    pick();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(pick);
    observer?.observe(box);
    return () => observer?.disconnect();
  }, []);

  useEffect(() => {
    const box = boxRef.current;
    const video = videoRef.current;
    if (!box || !video || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return undefined;
    }
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // iOS only autoplays a video that is muted as a property.
    video.muted = true;
    video.defaultMuted = true;
    let onScreen = false;
    const sync = () => {
      if (still || !video.currentSrc) return;
      if (onScreen && !document.hidden) video.play().catch(() => {});
      else video.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = Boolean(entry?.isIntersecting);
      if (onScreen) setNear(true);
      sync();
    }, { rootMargin: "240px 0px" });
    observer.observe(box);
    video.addEventListener("loadeddata", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      video.removeEventListener("loadeddata", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  const still = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const source = cut && near ? cutFor(cut, language) : null;

  return (
    <Box ref={boxRef} position="relative" w="100%" h="100%" bg="#494480" overflow="hidden">
      <Box
        as="video"
        ref={videoRef}
        aria-hidden="true"
        tabIndex={-1}
        src={source && !still ? source.src : undefined}
        poster={source?.poster}
        muted
        loop
        playsInline
        preload="auto"
        disablePictureInPicture
        disableRemotePlayback
        display="block"
        w="100%"
        h="100%"
        objectFit="cover"
        pointerEvents="none"
      />
    </Box>
  );
}
