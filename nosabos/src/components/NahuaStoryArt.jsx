import { useEffect, useRef } from "react";
import { Box } from "@chakra-ui/react";

// NahuaStory's chapter art on the links page: the live village, painted by
// the game's own code. It loads when the chapter nears the screen and only
// draws while it's on screen and the tab is visible.
export default function NahuaStoryArt() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof IntersectionObserver === "undefined") return undefined;
    let poster = null;
    let visible = false;
    let loading = false;
    let alive = true;
    const sync = () => {
      if (!poster) return;
      if (visible && !document.hidden) poster.start();
      else poster.stop();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible && !poster && !loading) {
        loading = true;
        import("../features/nahuatl/villagePoster.js").then(({ createVillagePoster }) => {
          if (!alive) return;
          poster = createVillagePoster(canvas);
          sync();
        }).catch((error) => console.warn("Could not paint the NahuaStory village", error));
      }
      sync();
    }, { rootMargin: "240px 0px" });
    observer.observe(canvas);
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => poster?.redraw());
    resize?.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    return () => {
      alive = false;
      observer.disconnect();
      resize?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      poster?.stop();
    };
  }, []);

  return (
    <Box
      as="canvas"
      ref={canvasRef}
      aria-hidden="true"
      display="block"
      w="100%"
      h="100%"
      bg="#2b2236"
      sx={{ imageRendering: "pixelated", objectFit: "cover" }}
    />
  );
}
