import React, { useEffect, useRef } from "react";
import { Box } from "@chakra-ui/react";

const BAR_PITCH = 7.4;
const BAR_WIDTH = 0.62;
const REVEAL_SECONDS = 1.2;
const PHRASE_SECONDS = 5;
const MOVES_PER_SECOND = 1.5;
// How far up its own height the bottom of a bar can move. Much more than this and
// the lower edge looks ragged; none at all and it looks like a plain bar chart.
const MAX_LIFT = 0.13;

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
// The same "random" number for the same bar every time.
const noise = (index) => {
  const value = Math.sin(index * 127.1 + 11.7) * 43758.5453;
  return value - Math.floor(value);
};
const channels = (hex) =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

// Every bar is one flat color between the two nearest stops.
function colorAt(stops, place) {
  const position = clamp(place * stops.length - 0.5, 0, stops.length - 1);
  const from = Math.min(Math.floor(position), stops.length - 2);
  const mix = position - from;
  return stops[from]
    .map((value, i) => Math.round(value + (stops[from + 1][i] - value) * mix))
    .join(",");
}

// Each bar drifts between random heights, out of step with its neighbors.
function drift(index, seconds) {
  const beat = seconds * MOVES_PER_SECOND + noise(index) * 8;
  const count = Math.floor(beat);
  const ease = (1 - Math.cos((beat - count) * Math.PI)) / 2;
  const from = noise(index + count * 57);
  return from + (noise(index + (count + 1) * 57) - from) * ease;
}

// The curve (0 to 1): almost flat at the start, then climbing faster and faster.
// A little unevenness keeps it looking like speech.
const shapeAt = (place, index) =>
  (0.03 + 0.97 * place ** 2.2) * (0.94 + 0.06 * noise(index));

// The tops keep to the curve while both ends of every bar move on their own, the
// bottoms less and slower. A slow swell runs through and stretches the bars it passes
// both ways, like a louder voice.
function voiceAt(place, index, seconds) {
  const front = ((seconds % PHRASE_SECONDS) / PHRASE_SECONDS) * 1.6 - 0.3;
  const swell = Math.exp(-(((place - front) / 0.22) ** 2));
  return {
    level:
      shapeAt(place, index) *
      (0.87 + 0.08 * drift(index, seconds) + 0.05 * swell),
    lift: MAX_LIFT * drift(index + 400, seconds * 0.6) * (1 - 0.6 * swell),
  };
}

// Speech drawn live, curving upward from quiet to strong like a graph.
export default function GrowingVoiceWave({
  colors,
  label,
  isRtl = false,
  reduceMotion = false,
  ...box
}) {
  const canvasRef = useRef(null);
  const palette = colors.join();

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!context) return undefined;
    const stops = palette.split(",").map(channels);
    let frame = 0;
    let bars = [];
    let width = 0;
    let height = 0;
    let startedAt = 0;
    let previousAt = 0;
    let inView = typeof IntersectionObserver === "undefined";

    const resize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 3);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      const count = Math.max(2, Math.floor(width / BAR_PITCH));
      if (count === bars.length) return;
      bars = Array.from({ length: count }, (_, index) => {
        const place = index / (count - 1);
        return { place, color: colorAt(stops, place), level: 0, lift: 0 };
      });
    };

    const bar = (index, level, lift, color) => {
      const pitch = width / bars.length;
      const thickness = pitch * BAR_WIDTH;
      const slot = isRtl ? bars.length - 1 - index : index;
      const x = (slot + 0.5) * pitch;
      // The round ends add the thickness; a quiet bar is just a dot.
      const top = height - Math.max(thickness, level * height) + thickness / 2;
      const bottom = height - thickness / 2 - lift * level * height;
      context.strokeStyle = color;
      context.lineWidth = thickness;
      context.lineCap = "round";
      context.beginPath();
      context.moveTo(x, Math.max(bottom, top + 0.01));
      context.lineTo(x, top);
      context.stroke();
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      bars.forEach(({ level, lift, color, shown }, index) => {
        if (shown) bar(index, level, lift, `rgb(${color})`);
      });
    };

    const tick = (now) => {
      if (!inView || (typeof document !== "undefined" && document.hidden)) {
        frame = 0;
        return;
      }
      startedAt ||= now;
      const step = Math.min((now - (previousAt || now)) / 1000, 0.05);
      previousAt = now;
      const seconds = (now - startedAt) / 1000;
      const revealed = 1 - (1 - clamp(seconds / REVEAL_SECONDS)) ** 2;
      bars.forEach((item, index) => {
        item.shown = item.place <= revealed;
        if (!item.shown) return;
        const target = voiceAt(item.place, index, seconds);
        const follow = 1 - Math.exp(-step * 7);
        item.level += (target.level - item.level) * follow;
        item.lift += (target.lift - item.lift) * follow;
      });
      draw();
      frame = requestAnimationFrame(tick);
    };

    const still = () => {
      bars.forEach((item, index) => {
        item.shown = true;
        item.level = shapeAt(item.place, index) * 0.95;
        item.lift = MAX_LIFT * noise(index + 400);
      });
      draw();
    };

    const syncPlayback = () => {
      if (reduceMotion) return;
      const canRun = inView && (typeof document === "undefined" || !document.hidden);
      if (canRun && !frame) {
        previousAt = 0;
        frame = requestAnimationFrame(tick);
      } else if (!canRun && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };

    const observer = new ResizeObserver(() => {
      resize();
      if (reduceMotion) still();
    });
    resize();
    observer.observe(canvas);

    let intersectionObserver = null;
    if (typeof IntersectionObserver !== "undefined") {
      intersectionObserver = new IntersectionObserver(([entry]) => {
        inView = Boolean(entry?.isIntersecting);
        syncPlayback();
      });
      intersectionObserver.observe(canvas);
    }

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", syncPlayback);
    }

    if (reduceMotion) still();
    else syncPlayback();

    return () => {
      observer.disconnect();
      intersectionObserver?.disconnect();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", syncPlayback);
      }
      cancelAnimationFrame(frame);
    };
  }, [isRtl, palette, reduceMotion]);

  return (
    <Box role="img" aria-label={label} {...box}>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{ display: "block", width: "100%", height: "100%" }}
      />
    </Box>
  );
}
