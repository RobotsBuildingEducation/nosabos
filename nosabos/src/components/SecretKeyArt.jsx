import React, { useEffect, useRef } from "react";
import { Box } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { outlinedPixels, paintWithGlint } from "../utils/pixelGlint";

const WIDTH = 54;
const HEIGHT = 28;
// The ring is drawn around this pixel.
const CENTER = 13;

const COLOR = {
  gold: "#f2b53f",
  goldLit: "#ffe08a",
  goldDark: "#c07a22",
  mint: "#8fe3cf",
  mintLit: "#d6fbf0",
  mintDark: "#5cc3ae",
};
// What each color turns into under the passing glint.
const SHINE = {
  [COLOR.gold]: "#fff3c4",
  [COLOR.goldLit]: "#ffffff",
  [COLOR.goldDark]: "#f6c35e",
  [COLOR.mint]: "#e4fff8",
  [COLOR.mintLit]: "#ffffff",
  [COLOR.mintDark]: "#aef0df",
};

// A gold key with a mint gem in its ring.
const keyPixels = outlinedPixels(
  WIDTH,
  HEIGHT,
  (fill) => {
    const { gold, goldLit, goldDark, mint, mintLit, mintDark } = COLOR;
    const bar = (x, y, w, h) => {
      fill(x, y, w, h, gold);
      fill(x, y, w, 1, goldLit);
      fill(x, y + h - 1, w, 1, goldDark);
    };
    const tooth = (x, w, h) => {
      fill(x, 15, w, h, gold);
      fill(x, 16, 1, h - 1, goldLit);
      fill(x + w - 1, 15, 1, h, goldDark);
      fill(x, 14 + h, w, 1, goldDark);
    };
    // The shaft and its teeth.
    tooth(37, 4, 6);
    tooth(44, 5, 8);
    bar(26, 11, 26, 5);
    fill(51, 11, 1, 5, goldDark);
    // The collar where the shaft meets the ring.
    bar(27, 9, 2, 9);
    bar(31, 9, 2, 9);
    // The ring and the gem inside it.
    for (let y = 1; y <= 25; y++) {
      for (let x = 1; x <= 25; x++) {
        const dx = x - CENTER;
        const dy = y - CENTER;
        const d = Math.hypot(dx, dy);
        if (d > 12.4) continue;
        const slope = dx + dy;
        let color;
        if (d > 8.6) {
          const isRim = d > 10.8;
          color =
            isRim && slope <= -6 ? goldLit : isRim && slope >= 6 ? goldDark : gold;
        } else {
          color = slope <= -8 ? mintLit : slope >= 7 ? mintDark : mint;
        }
        fill(x, y, 1, 1, color);
      }
    }
  },
  "#1f3436",
);

const bob = keyframes`
  0% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
`;
const twinkle = keyframes`
  0%, 100% { opacity: 0; }
  62%, 80% { opacity: 1; }
  70% { opacity: .45; }
`;
// A plus-shaped sparkle, made of five pixels.
const sparkle = {
  content: '""',
  position: "absolute",
  boxSize: "3px",
  bg: "#fff4d0",
  boxShadow:
    "0 -3px #fff4d0, 0 3px #fff4d0, -3px 0 #fff4d0, 3px 0 #fff4d0",
  opacity: 0,
  animation: `${twinkle} 2.6s steps(1) infinite`,
  "@media (prefers-reduced-motion: reduce)": { animation: "none" },
};

export default function SecretKeyArt({ height = 84 }) {
  const canvasRef = useRef(null);
  useEffect(
    () =>
      paintWithGlint(canvasRef.current, {
        width: WIDTH,
        height: HEIGHT,
        pixels: keyPixels,
        shine: SHINE,
        // Drawn large, so every pixel stays the same size at any display size.
        scale: 12,
      }),
    [],
  );
  return (
    <Box
      position="relative"
      w={`${(height * WIDTH) / HEIGHT}px`}
      h={`${height}px`}
      aria-hidden="true"
      _before={{ ...sparkle, top: "6px", left: "-10px" }}
      _after={{ ...sparkle, top: "12px", right: "4px", animationDelay: "1.3s" }}
    >
      <Box
        as="canvas"
        ref={canvasRef}
        display="block"
        w="100%"
        h="100%"
        animation={`${bob} 1.3s steps(1) infinite`}
        sx={{ "@media (prefers-reduced-motion: reduce)": { animation: "none" } }}
      />
    </Box>
  );
}
