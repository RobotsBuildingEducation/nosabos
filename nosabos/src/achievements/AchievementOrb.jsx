import { useEffect, useRef, useState } from "react";
import OrbRenderer from "./OrbRenderer.jsx";
import {
  PLAYGROUND_EXPRESSIONS, PLAYGROUND_FLOW, PLAYGROUND_PALETTES,
  PLAYGROUND_REACTION_DURATIONS, playgroundReactionPose, resolvePlaygroundMood,
} from "./orbPresets.js";
import "./achievements.css";
import { ACHIEVEMENT_COLOR_STAGES } from "./orbThemes.js";

const achievementPalettes = [...PLAYGROUND_PALETTES, ...ACHIEVEMENT_COLOR_STAGES];

export default function AchievementOrb({
  achievement,
  size = 180,
  animated = false,
  staticWhenIdle = false,
  label,
}) {
  const orb = achievement.orb;
  const host = useRef(null);
  const [visible, setVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [reaction, setReaction] = useState(() => ({ id: 1, kind: orb.reaction }));
  const numericSize = typeof size === "number" ? size : 76;
  const isCompactTile = numericSize <= 120;
  const paused = (staticWhenIdle && !animated) || reducedMotion;

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(Boolean(entry?.isIntersecting));
    }, { rootMargin: "100px 0px" });
    if (host.current) observer.observe(host.current);
    const media = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    const update = () => setReducedMotion(media?.matches ?? false);
    media?.addEventListener?.("change", update);
    return () => {
      observer.disconnect();
      media?.removeEventListener?.("change", update);
    };
  }, []);

  useEffect(() => {
    if (!visible || paused) return undefined;
    const intervalMs = (PLAYGROUND_REACTION_DURATIONS[orb.reaction] + 3.5) * 1000;
    let timer = 0;

    const syncTimer = () => {
      const canRun = typeof document === "undefined" || !document.hidden;
      if (canRun && !timer) {
        timer = window.setInterval(() => {
          setReaction((previous) => ({ id: previous.id + 1, kind: orb.reaction }));
        }, intervalMs);
      } else if (!canRun && timer) {
        window.clearInterval(timer);
        timer = 0;
      }
    };

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", syncTimer);
    }
    syncTimer();

    return () => {
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", syncTimer);
      }
      if (timer) window.clearInterval(timer);
    };
  }, [orb.reaction, visible, paused]);

  return (
    <span
      ref={host}
      className="achievement-orb"
      style={{ width: size, aspectRatio: "1" }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {visible && (
        <OrbRenderer
          state={orb.state}
          mood={orb.mood}
          palette={orb.palette}
          palettes={achievementPalettes}
          orbFlow={PLAYGROUND_FLOW}
          expressions={PLAYGROUND_EXPRESSIONS}
          reactionDurations={PLAYGROUND_REACTION_DURATIONS}
          reactionPose={playgroundReactionPose}
          resolveOrbMood={resolvePlaygroundMood}
          reaction={reaction}
          energy={animated ? 0.9 : 0.7}
          paused={paused}
          reducedMotion={reducedMotion}
          compact={isCompactTile}
          tileSize={numericSize}
          maxDpr={isCompactTile ? 1.25 : undefined}
          sharedRenderer
          interactive={false}
          followPointer={false}
          dark
          showShadow
        />
      )}
    </span>
  );
}
