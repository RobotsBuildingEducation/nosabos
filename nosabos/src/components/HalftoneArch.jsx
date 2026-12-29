import { useEffect, useRef } from "react";

const INK = "#07080F";
const CREAM = "#FFF0DC";
const PAPER = "#FDF9F2";

// Each level leads with its own color; `accent` is the far band that sets it off.
const LEVEL_INKS = {
  "Pre-A1": { main: "#8B5CF6", deep: "#4C2BB8", accent: "#FF8F2B" },
  A1: { main: "#3B82F6", deep: "#1D3FC4", accent: "#FF8F2B" },
  A2: { main: "#8B5CF6", deep: "#5B21B6", accent: "#14B8A6" },
  B1: { main: "#A855F7", deep: "#6B21C8", accent: "#FF5A5F" },
  B2: { main: "#FF8F2B", deep: "#E8382C", accent: "#1F4BFF" },
  C1: { main: "#EF4444", deep: "#A3162A", accent: "#1F4BFF" },
  C2: { main: "#EC4899", deep: "#A3195F", accent: "#1F4BFF" },
};

const SCREEN_ANGLE = 0.38;

function drawArch(canvas, bands) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;

  const density = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  const ctx = canvas.getContext("2d");
  ctx.scale(density, density);

  // The arch leaves a calm middle for the text. On a wide card the bands fill
  // the sides; on a narrow one they fill the headroom above the badge.
  const wide = width > 640;
  const centerX = width * 0.53;
  const centerY = wide ? height : height * 0.86;
  const radiusX = wide ? Math.min(width * 0.28, 320) : width * 0.62;
  const radiusY = wide ? height * 1.02 : height * 0.86 - 92;
  const bandSize = wide ? 0.27 : 0.12;
  const spacing = wide ? 7 : 5.5;

  // 0 at the edge of the calm middle, then +1 for every band outwards.
  const depthAt = (x, y) => {
    const dx = (x - centerX) / radiusX;
    const dy = (y - centerY) / radiusY;
    return (Math.hypot(dx, dy) * (1 + 0.08 * dx) - 1) / bandSize;
  };

  const cos = Math.cos(SCREEN_ANGLE);
  const sin = Math.sin(SCREEN_ANGLE);
  const reach = Math.hypot(width, height) / 2 + spacing;
  bands.forEach((color, index) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let u = -reach; u < reach; u += spacing) {
      for (let v = -reach; v < reach; v += spacing) {
        const x = width / 2 + u * cos - v * sin;
        const y = height / 2 + u * sin + v * cos;
        if (x < -spacing || y < -spacing || x > width + spacing || y > height + spacing) continue;
        const depth = depthAt(x, y) - index;
        // Dots grow until they merge; the next band then covers them.
        const covered = depth > 2.6 && index < bands.length - 1;
        if (depth <= 0 || covered) continue;
        const radius = Math.min(1, depth) * spacing * 0.74;
        ctx.moveTo(x + radius, y);
        ctx.arc(x, y, radius, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  });
}

/** Printed halftone bands behind a centered result. Fills its parent. */
export default function HalftoneArch({ level, isLight = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const { main, deep, accent } = LEVEL_INKS[level] || LEVEL_INKS.A1;
    const bands = isLight
      ? [main, deep, INK, accent, PAPER]
      : [deep, main, CREAM, accent, INK];
    const observer = new ResizeObserver(() => drawArch(canvas, bands));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [level, isLight]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
      }}
    />
  );
}
