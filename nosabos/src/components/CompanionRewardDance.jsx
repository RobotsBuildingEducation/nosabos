import { useEffect, useRef, useState } from "react";
import { keyframes } from "@emotion/react";
import { Box } from "@chakra-ui/react";
import { normalizePetType } from "../utils/petTypes";
import {
  drawCachedCompanionFrame,
  getHealthyCompanionStage,
} from "./companionDrawing.js";

// The reward pose animates paws, arms, feet, tail, antenna, and gills in the
// pixel drawers. These small outer gestures add a different rhythm per pet.
const dances = {
  ghost: keyframes`
    0%, 100% { transform: translateY(0) rotate(0); }
    12% { transform: translateY(1px) rotate(-2deg); }
    30% { transform: translateY(-5px) rotate(-6deg); }
    48% { transform: translateY(-3px) rotate(0); }
    66% { transform: translateY(-6px) rotate(5deg); }
    82% { transform: translateY(-2px) rotate(2deg); }
  `,
  alien: keyframes`
    0%, 100% { transform: translate(0, 0) rotate(0) scale(1); }
    15% { transform: translateY(1px) rotate(-2deg) scale(1.02, 0.98); }
    30% { transform: translateY(0) rotate(2deg) scale(0.99, 1.01); }
    45% { transform: translateY(1px) rotate(-2deg) scale(1.02, 0.98); }
    60% { transform: translateY(0) rotate(2deg) scale(0.99, 1.01); }
    78% { transform: translateY(-2px) rotate(0) scale(0.98, 1.02); }
  `,
  robot: keyframes`
    0%, 14%, 100% { transform: translate(0, 0) rotate(0); }
    15%, 29% { transform: translateY(0) rotate(-2deg); }
    30%, 44% { transform: translateY(-1px) rotate(0); }
    45%, 59% { transform: translateY(-1px) rotate(2deg); }
    60%, 74% { transform: translateY(0) rotate(0); }
    75%, 84% { transform: translateY(-2px) rotate(0); }
  `,
  slime: keyframes`
    0%, 100% { transform: translateY(0) scale(1, 1); }
    14% { transform: translateY(1px) scale(1.06, 0.94); }
    28% { transform: translateY(-4px) scale(0.97, 1.05); }
    43% { transform: translateY(-3px) scale(0.99, 1.02); }
    58% { transform: translateY(1px) scale(1.07, 0.93); }
    72% { transform: translateY(0) scale(0.98, 1.03); }
    85% { transform: translateY(0) scale(1.02, 0.98); }
  `,
  dog: keyframes`
    0%, 100% { transform: translate(0, 0) rotate(0); }
    15% { transform: translateY(1px) rotate(-2deg); }
    30% { transform: translateY(-2px) rotate(-3deg); }
    45% { transform: translateY(0) rotate(0); }
    60% { transform: translateY(-2px) rotate(3deg); }
    75% { transform: translateY(0) rotate(0); }
    88% { transform: translateY(2px) rotate(1deg); }
  `,
  axolotl: keyframes`
    0%, 100% { transform: translateY(0) rotate(-2deg) scaleX(1); }
    20% { transform: translateY(-1px) rotate(1deg) scaleX(1.02); }
    40% { transform: translateY(-2px) rotate(3deg) scaleX(0.99); }
    60% { transform: translateY(0) rotate(0) scaleX(0.98); }
    80% { transform: translateY(1px) rotate(-3deg) scaleX(1.02); }
  `,
};

const danceSettings = {
  ghost: { frameMs: 170, easing: "ease-in-out" },
  alien: { frameMs: 150, easing: "ease-in-out" },
  robot: { frameMs: 180, easing: "steps(1, end)" },
  slime: { frameMs: 140, easing: "ease-in-out" },
  dog: { frameMs: 150, easing: "ease-in-out" },
  axolotl: { frameMs: 200, easing: "ease-in-out" },
};

const celebrationStage = { ...getHealthyCompanionStage(), motion: "celebrate" };
const GHOST_QUANTIZED_STEPS = 36;
const DEFAULT_SIZE = { base: "96px", md: "112px" };

export default function CompanionRewardDance({
  petType,
  prefersReducedMotion,
  size = DEFAULT_SIZE,
}) {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const type = normalizePetType(petType);
  const animate = !prefersReducedMotion;
  const canvasScale = type === "ghost" ? 2 : 1;
  const { frameMs, easing } = danceSettings[type];
  const [isVisible, setIsVisible] = useState(
    () => typeof IntersectionObserver === "undefined",
  );
  const [isDocVisible, setIsDocVisible] = useState(
    () => typeof document === "undefined" || !document.hidden,
  );

  useEffect(() => {
    const node = wrapperRef.current;
    let observer = null;
    if (typeof IntersectionObserver !== "undefined" && node) {
      observer = new IntersectionObserver(([entry]) => {
        setIsVisible(Boolean(entry?.isIntersecting));
      });
      observer.observe(node);
    } else {
      setIsVisible(true);
    }
    const onVisibility = () => {
      setIsDocVisible(!document.hidden);
    };
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibility);
    }
    return () => {
      observer?.disconnect();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibility);
      }
    };
  }, []);

  const isRunning = animate && isVisible && isDocVisible;

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!context) return undefined;
    context.imageSmoothingEnabled = false;
    context.setTransform(canvasScale, 0, 0, canvasScale, 0, 0);

    const draw = (frame, frameKey) => {
      context.clearRect(0, 0, 48, 48);
      drawCachedCompanionFrame(
        context,
        frame,
        celebrationStage,
        type,
        canvasScale,
        frameKey,
      );
    };

    draw(0, "0");
    if (!isRunning) return undefined;

    if (type === "ghost") {
      let startedAt = null;
      let requestId = 0;
      let lastStep = 0;
      const duration = frameMs * 12;
      const tick = (now) => {
        if (startedAt === null) startedAt = now;
        const progress = ((now - startedAt) % duration) / duration;
        const step = Math.floor(progress * GHOST_QUANTIZED_STEPS) % GHOST_QUANTIZED_STEPS;
        if (step !== lastStep) {
          lastStep = step;
          draw((step / GHOST_QUANTIZED_STEPS) * 12, `g${step}`);
        }
        requestId = window.requestAnimationFrame(tick);
      };
      requestId = window.requestAnimationFrame(tick);
      return () => window.cancelAnimationFrame(requestId);
    }

    let frame = 1;
    const interval = window.setInterval(() => {
      draw(frame, String(frame));
      frame = (frame + 1) % 12;
    }, frameMs);
    return () => window.clearInterval(interval);
  }, [isRunning, canvasScale, frameMs, type]);

  return (
    <Box
      ref={wrapperRef}
      w={size}
      h={size}
      animation={animate ? `${dances[type]} ${frameMs * 12}ms ${easing} infinite` : undefined}
      sx={animate ? { animationPlayState: isRunning ? "running" : "paused" } : undefined}
      transformOrigin="center 65%"
    >
      <canvas
        ref={canvasRef}
        width={48 * canvasScale}
        height={48 * canvasScale}
        role="img"
        aria-label={`${type} companion`}
        style={{ width: "100%", height: "100%", display: "block", imageRendering: "pixelated" }}
      />
    </Box>
  );
}
