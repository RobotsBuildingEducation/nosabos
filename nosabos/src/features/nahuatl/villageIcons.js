import { randomSeed } from "./pixelArt.js";
import { jar } from "./villageHomes.js";
import { createEagle } from "./villageMagic.js";
import { corn, marigolds } from "./villagePlanting.js";
import { fishSprite } from "./villageSky.js";
import { drawStitchedHummingbird, moonHare } from "./villageVisitors.js";
import { drawJaguar } from "./jaguar.js";
import { createXolo } from "./xolo.js";
import { XOLOTL_LOOK } from "./xolotl.js";
import { drawXochitl } from "./xochitl.js";
import { drawAbuelo } from "./abuelo.js";
import { createHuitzilin } from "./huitzilin.js";
import { createMictecacihuatl } from "./mictecacihuatl.js";

// Portraits have their own figures, so their poses don't touch the ones in
// the scene.
const portraitDog = createXolo();
const portraitXolotl = createXolo(XOLOTL_LOOK);
const portraitHuitzilin = createHuitzilin();
const portraitMictecacihuatl = createMictecacihuatl();

/* ----------------------------------------------------------- HUD icons -- */

// 16×16 pixel icons in the RPG's style: shapes are filled, then every empty
// pixel touching them becomes outline, so the edge is always one clean pixel.
const OUTLINE = "#2b2233";

// Fills a w×h grid with paint(fill), then outlines it: the pixels to draw, as
// [x, y, color]. fill(x, y, w, h, null) erases.
function outlinedPixels(width, height, paint) {
  const grid = new Map();
  const fill = (x, y, w, h, color) => {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        if (color) grid.set(i + j * width, color);
        else grid.delete(i + j * width);
      }
    }
  };
  paint(fill);
  const pixels = [];
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const color = grid.get(i + j * width);
      const edge =
        !color &&
        [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
          const a = i + dx,
            b = j + dy;
          return a >= 0 && a < width && b >= 0 && b < height && grid.has(a + b * width);
        });
      if (color || edge) pixels.push([i, j, color || OUTLINE]);
    }
  }
  return pixels;
}

function pixelIcon(paint) {
  return (canvas) => {
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, 16, 16);
    for (const [x, y, color] of outlinedPixels(16, 16, paint)) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  };
}

function note(on) {
  return pixelIcon((fill) => {
    const cream = "#fff0d4",
      shade = "#e7c58c";
    fill(6, 2, 7, 2, cream);
    fill(6, 4, 1, 7, cream);
    fill(12, 4, 1, 7, cream);
    fill(4, 10, 3, 1, cream);
    fill(3, 11, 4, 1, cream);
    fill(3, 12, 3, 1, shade);
    fill(10, 10, 3, 1, cream);
    fill(9, 11, 4, 1, cream);
    fill(9, 12, 3, 1, shade);
    if (!on) for (let i = 0; i < 12; i++) fill(2 + i, 2 + i, 2, 1, "#d0524a");
  });
}

export const musicOnIcon = note(true);
export const musicOffIcon = note(false);

// A megaphone calling out: the lessons' button for hearing a line again.
export const listenIcon = pixelIcon((fill) => {
  const cream = "#fff0d4",
    shade = "#e7c58c",
    red = "#d0524a";
  fill(1, 7, 2, 2, shade);
  fill(3, 6, 2, 4, cream);
  fill(5, 5, 2, 6, cream);
  fill(7, 4, 2, 8, cream);
  fill(9, 3, 1, 10, cream);
  fill(10, 2, 1, 12, shade);
  fill(4, 10, 2, 3, red);
  fill(12, 4, 1, 1, cream);
  fill(13, 7, 2, 1, cream);
  fill(12, 11, 1, 1, cream);
});

// A codex scroll on its two rods, inked with glyphs and sealed in red.
export const scrollIcon = pixelIcon((fill) => {
  const wood = "#a8703f",
    woodLit = "#dba468",
    paper = "#f6e6bf",
    paperShade = "#dcc290",
    ink = "#8a4f3a";
  fill(1, 2, 14, 2, wood);
  fill(1, 2, 14, 1, woodLit);
  fill(3, 4, 10, 8, paper);
  fill(3, 11, 10, 1, paperShade);
  fill(12, 4, 1, 8, paperShade);
  fill(5, 6, 3, 1, ink);
  fill(9, 6, 2, 1, ink);
  fill(5, 8, 2, 1, ink);
  fill(8, 8, 2, 1, ink);
  fill(5, 10, 3, 1, ink);
  fill(10, 9, 2, 2, "#cf4f4a");
  fill(1, 12, 14, 2, wood);
  fill(1, 12, 14, 1, woodLit);
});

// A Bitcoin coin: orange face, a rim along the bottom-right, a glint at the
// top-left, and the ₿ struck in cream over its own shadow.
export const bitcoinIcon = pixelIcon((fill) => {
  const rim = "#c96a12",
    face = "#f7931a",
    glint = "#ffc566",
    cream = "#fff4dc",
    strike = "#a2520c";
  for (const [y, x, w] of [[1, 5, 6], [2, 3, 10], [3, 2, 12], [12, 2, 12], [13, 3, 10], [14, 5, 6]]) {
    fill(x, y, w, 1, rim);
  }
  fill(1, 4, 14, 8, rim);
  for (const [y, x, w] of [[1, 5, 5], [2, 3, 9], [3, 2, 11], [11, 1, 13], [12, 2, 11], [13, 3, 9]]) {
    fill(x, y, w, 1, face);
  }
  fill(1, 4, 13, 7, face);
  fill(4, 2, 3, 1, glint);
  fill(3, 3, 2, 1, glint);
  fill(2, 4, 1, 3, glint);
  const glyph = (dx, color) => {
    for (const [x, y, w, h] of [
      [6, 3, 1, 1], [8, 3, 1, 1], [5, 4, 2, 8], [7, 4, 3, 1], [10, 5, 1, 2],
      [7, 7, 4, 1], [11, 8, 1, 3], [7, 11, 4, 1], [6, 12, 1, 1], [8, 12, 1, 1],
    ]) fill(x + dx, y + dx, w, h, color);
  };
  glyph(1, strike);
  glyph(0, cream);
});

// A QR code, as the purse's intro draws it: three finder squares and a
// scatter of modules on cream. Not a real code; it only says "scan".
export const qrIcon = pixelIcon((fill) => {
  const cream = "#fff4dc",
    ink = OUTLINE;
  fill(1, 1, 14, 14, cream);
  for (const [x, y] of [[2, 2], [9, 2], [2, 9]]) {
    fill(x, y, 5, 5, ink);
    fill(x + 1, y + 1, 3, 3, cream);
    fill(x + 2, y + 2, 1, 1, ink);
  }
  for (const [x, y] of [
    [8, 8], [10, 8], [13, 8], [9, 9], [12, 9], [8, 10], [11, 10], [13, 10], [10, 11],
    [9, 12], [12, 12], [8, 13], [11, 13], [13, 13], [8, 3], [8, 5], [3, 8], [5, 8],
  ]) fill(x, y, 1, 1, ink);
});

/* ------------------------------------------------------- toast glyphs -- */

// Cream glyphs for the toasts' colored tiles: a check, a cross, a warning
// mark and an "i", each with the icons' one-pixel outline.
const GLYPH = "#fff4dc";
const GLYPH_SHADE = "#e7c58c";
export const toastIcons = {
  success: pixelIcon((fill) => {
    for (const [x, y, w] of [
      [11, 3, 2], [10, 4, 3], [9, 5, 3], [8, 6, 3], [2, 7, 2], [7, 7, 3], [2, 8, 3], [6, 8, 3], [3, 9, 5], [4, 10, 3],
    ]) fill(x, y, w, 1, GLYPH);
    fill(5, 11, 1, 1, GLYPH_SHADE);
  }),
  error: pixelIcon((fill) => {
    for (let i = 0; i < 8; i++) {
      fill(3 + i, 3 + i, 2, 1, GLYPH);
      fill(11 - i, 3 + i, 2, 1, GLYPH);
    }
  }),
  warning: pixelIcon((fill) => {
    fill(7, 2, 2, 8, GLYPH);
    fill(8, 3, 1, 7, GLYPH_SHADE);
    fill(7, 12, 2, 2, GLYPH);
  }),
  info: pixelIcon((fill) => {
    fill(7, 2, 2, 2, GLYPH);
    fill(6, 5, 3, 1, GLYPH);
    fill(7, 6, 2, 6, GLYPH);
    fill(5, 12, 6, 1, GLYPH);
    fill(5, 13, 6, 1, GLYPH_SHADE);
  }),
};

/* ------------------------------------------------------- quest helper -- */

// The quest helper's gold arrow: pointing right (the toast mirrors it to
// point left) or down, for "right here".
const ARROW = { lit: "#fff2b8", gold: "#ffcf55", shade: "#e08a24" };
export const guideIcons = {
  right: pixelIcon((fill) => {
    const { lit, gold, shade } = ARROW;
    fill(1, 6, 8, 4, gold);
    fill(1, 6, 8, 1, lit);
    fill(1, 9, 8, 1, shade);
    for (let i = 0; i < 6; i++) {
      fill(9 + i, 2 + i, 1, 12 - 2 * i, gold);
      fill(9 + i, 2 + i, 1, 1, lit);
      fill(9 + i, 13 - i, 1, 1, shade);
    }
  }),
  here: pixelIcon((fill) => {
    const { lit, gold, shade } = ARROW;
    fill(6, 1, 4, 8, gold);
    fill(6, 1, 1, 8, lit);
    fill(9, 1, 1, 8, shade);
    for (let i = 0; i < 6; i++) {
      fill(2 + i, 9 + i, 12 - 2 * i, 1, gold);
      fill(2 + i, 9 + i, 1, 1, lit);
      fill(13 - i, 9 + i, 1, 1, shade);
    }
  }),
};

/* ---------------------------------------------------------- secret key -- */

// The account's key as a codex treasure: a gold sun-disc bow around a
// turquoise mosaic with a gold quincunx, red studs on the ring, a mosaic
// shaft and stepped-fret teeth. Drawn at 1 texel per pixel, shown at 4×.
const KEY_W = 45;
const KEY_H = 21;
const KEY = {
  gold: "#e8a83a",
  goldLit: "#ffd77a",
  goldDark: "#a8651e",
  jade: "#36b5a0",
  jadeLit: "#9be8d2",
  jadeDark: "#1f7469",
  seal: "#cf4f4a",
};
// What each color turns into under the passing glint.
const KEY_SHINE = {
  [KEY.gold]: "#fff1bf",
  [KEY.goldLit]: "#ffffff",
  [KEY.goldDark]: "#f6c35e",
  [KEY.jade]: "#c9fff1",
  [KEY.jadeLit]: "#ffffff",
  [KEY.jadeDark]: "#7fe0c8",
  [KEY.seal]: "#ffa596",
};

// Painted one texel in from the top-left, so the rays keep their outline.
const keyPixels = () => outlinedPixels(KEY_W, KEY_H, (paint) => {
  const fill = (x, y, w, h, color) => paint(x + 1, y + 1, w, h, color);
  const { gold, goldLit, goldDark, jade, jadeLit, jadeDark, seal } = KEY;
  // The bow: a ring of gold around a turquoise disc, centered on (9, 9).
  for (let y = 0; y < 19; y++) {
    for (let x = 0; x < 19; x++) {
      const dx = x - 9,
        dy = y - 9;
      const d = Math.hypot(dx, dy);
      if (d > 8.4) continue;
      let color;
      if (d <= 4.6) color = dx + dy <= -3 && d > 2.2 ? jadeLit : dx + dy >= 3 && d > 2.2 ? jadeDark : jade;
      else color = d > 6.6 && dx + dy <= -5 ? goldLit : d > 6.6 && dx + dy >= 5 ? goldDark : gold;
      fill(x, y, 1, 1, color);
    }
  }
  // A quincunx of gold on the turquoise, and the four red studs of the ring.
  for (const [x, y] of [[9, 9], [7, 7], [11, 7], [7, 11], [11, 11]]) fill(x, y, 1, 1, goldLit);
  for (const [x, y] of [[4, 4], [13, 4], [4, 13], [13, 13]]) fill(x, y, 2, 2, seal);
  // Sun rays on the rim, all around but where the collar meets it.
  for (const [x, y, w, h] of [[8, 0, 3, 1], [0, 8, 1, 3], [8, 18, 3, 1], [2, 2, 2, 2], [2, 15, 2, 2], [15, 2, 2, 2], [15, 15, 2, 2]]) {
    fill(x, y, w, h, gold);
  }
  // The collar where the shaft meets the bow, banded in red.
  fill(17, 5, 4, 9, gold);
  fill(17, 5, 4, 1, goldLit);
  fill(17, 13, 4, 1, goldDark);
  fill(18, 6, 2, 7, seal);
  // The shaft, inlaid with turquoise tiles.
  fill(21, 7, 19, 5, gold);
  fill(21, 7, 19, 1, goldLit);
  fill(21, 11, 19, 1, goldDark);
  for (const x of [23, 27, 31]) {
    fill(x, 8, 2, 3, jade);
    fill(x, 8, 2, 1, jadeLit);
    fill(x + 1, 9, 1, 2, jadeDark);
  }
  // The end cap.
  fill(40, 6, 3, 7, gold);
  fill(40, 6, 3, 1, goldLit);
  fill(42, 7, 1, 6, goldDark);
  // Teeth in a stepped fret, the codex border's own motif, ending in a hook.
  const tooth = (x, w, h) => {
    fill(x, 12, w, h, gold);
    fill(x, 12, 1, h, goldLit);
    fill(x + w - 1, 12, 1, h, goldDark);
  };
  tooth(29, 2, 2);
  tooth(31, 2, 4);
  tooth(33, 5, 6);
  fill(34, 14, 2, 2, null);
  fill(33, 17, 5, 1, goldDark);
  tooth(39, 2, 3);
});

// Paints the key into the canvas, with a glint that sweeps across it every
// few seconds (still, with reduced motion). Returns a stop function.
export function paintSecretKey(canvas) {
  const pixels = keyPixels();
  canvas.width = KEY_W;
  canvas.height = KEY_H;
  const ctx = canvas.getContext("2d");
  const draw = (glint) => {
    ctx.clearRect(0, 0, KEY_W, KEY_H);
    for (const [x, y, color] of pixels) {
      const band = glint === null ? -1 : x + y * 0.6 - glint;
      ctx.fillStyle = band >= 0 && band < 3 ? KEY_SHINE[color] || color : color;
      ctx.fillRect(x, y, 1, 1);
    }
  };
  draw(null);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  let frame = 0;
  let timer = 0;
  let start = 0;
  let shown = null;
  const sweep = (now) => {
    start ||= now;
    // One texel at a time, like the rest of the pixel art.
    const glint = Math.floor((now - start) * 0.08) - 14;
    if (glint > KEY_W) {
      draw(null);
      start = 0;
      shown = null;
      timer = window.setTimeout(() => (frame = requestAnimationFrame(sweep)), 2800);
      return;
    }
    if (glint !== shown) draw((shown = glint));
    frame = requestAnimationFrame(sweep);
  };
  timer = window.setTimeout(() => (frame = requestAnimationFrame(sweep)), 600);
  return () => {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
  };
}

/* --------------------------------------------------------- codex glyphs -- */

function fillShape(ctx, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) {
    if (i) ctx.lineTo(points[i], points[i + 1]);
    else ctx.moveTo(points[i], points[i + 1]);
  }
  ctx.closePath();
  ctx.fill();
}

// Portraits use the scene painters in a 32-unit frame, rendered at higher resolution.
const portraits = {
  dog(ctx) {
    ctx.scale(0.7, 0.7);
    portraitDog(ctx, 21, 44, 1, { gait: 0, time: 0.4 });
  },
  itskwintsin(ctx) {
    ctx.translate(16, 16);
    ctx.scale(1.12, 1.12);
    portraitDog(ctx, -15, 28, 1, { time: 0.4 });
  },
  xolotl(ctx) {
    ctx.translate(16, 16);
    ctx.scale(1.12, 1.12);
    portraitXolotl(ctx, -15, 28, 1, { time: 0.4 });
  },
  xochitl(ctx, mood) {
    ctx.translate(16, 16);
    ctx.scale(1.5, 1.5);
    drawXochitl(ctx, 0, 44, -1, 0.4, Boolean(mood), { expression: mood });
  },
  abuelo(ctx, mood) {
    ctx.translate(16, 16);
    ctx.scale(1.03, 1.03);
    drawAbuelo(ctx, 6, 49, -1, 0.4, Boolean(mood), { expression: mood });
  },
  huitzilin(ctx) {
    ctx.translate(16, 16);
    ctx.scale(1.36, 1.36);
    portraitHuitzilin(ctx, 2, 40.5, -1, 0.4, false, { standing: true, still: true });
  },
  mictecacihuatl(ctx) {
    ctx.translate(16, 16);
    ctx.scale(0.72, 0.72);
    portraitMictecacihuatl(ctx, 2, 118, -1, 0.4, false, { still: true });
  },
  hummingbird(ctx) {
    ctx.translate(14, 19);
    ctx.scale(1.5, 1.5);
    drawStitchedHummingbird(ctx, 0, 0, 1, 0, 1);
  },
  jaguar(ctx) {
    drawJaguar(ctx, -11, 46, 1, 0.4, { stand: 1, size: 1.1 });
  },
};

// Each lesson is illustrated with the village's own art, drawn small.
let fish = null;
const art = {
  // The levels of Mictlan, for the quest log.
  mountains(ctx) {
    fillShape(ctx, "#4a2c48", [2, 29, 10, 6, 15, 29]);
    fillShape(ctx, "#4a2c48", [17, 29, 22, 6, 30, 29]);
    fillShape(ctx, "#7a4a6a", [10, 6, 15, 29, 12, 29]);
    fillShape(ctx, "#7a4a6a", [22, 6, 17, 29, 20, 29]);
  },
  obsidian(ctx) {
    fillShape(ctx, "#0c0a18", [6, 29, 12, 3, 16, 29]);
    fillShape(ctx, "#1d1a3e", [14, 29, 21, 9, 27, 29]);
    fillShape(ctx, "#b9a6ff", [12, 3, 13, 12, 12, 14]);
    fillShape(ctx, "#5a5288", [21, 9, 22, 18, 21, 20]);
  },
  wind(ctx) {
    ctx.fillStyle = "#8ea2b6";
    for (const [y, w] of [[8, 22], [14, 16], [20, 24], [26, 12]]) ctx.fillRect(30 - w, y, w, 2);
    ctx.fillStyle = "#0c0a14";
    ctx.fillRect(6, 11, 3, 2);
    ctx.fillRect(10, 23, 3, 2);
  },
  flags(ctx) {
    ctx.fillStyle = "#3a2e34";
    ctx.fillRect(4, 4, 2, 26);
    ctx.fillRect(26, 4, 2, 26);
    ctx.fillRect(4, 6, 24, 1);
    ctx.fillStyle = "#e8f2f0";
    for (let i = 0; i < 4; i++) ctx.fillRect(8 + i * 5, 7, 3, 8 - (i % 2) * 2);
  },
  arrows(ctx) {
    ctx.fillStyle = "#5a3a24";
    for (const y of [9, 16, 23]) ctx.fillRect(5, y, 20, 1);
    ctx.fillStyle = "#0c0a14";
    for (const y of [9, 16, 23]) ctx.fillRect(25, y - 1, 3, 3);
    ctx.fillStyle = "#b23a2e";
    for (const y of [9, 16, 23]) ctx.fillRect(4, y - 1, 2, 3);
  },
  fog(ctx) {
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? "#a6a4b0" : "#7a7886";
      ctx.fillRect(3 + (i % 2) * 4, 6 + i * 5, 24 - (i % 2) * 6, 3);
    }
  },
  rest(ctx) {
    ctx.fillStyle = "#efe4cc";
    ctx.beginPath();
    ctx.arc(16, 22, 12, Math.PI, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#efe4cc";
    ctx.stroke();
    ctx.fillStyle = "#f49b2a";
    for (let a = Math.PI; a <= Math.PI * 2; a += 0.5) ctx.fillRect(16 + Math.cos(a) * 12 - 1, 22 + Math.sin(a) * 12 - 1, 2, 2);
    ctx.fillStyle = "#d4fff6";
    ctx.fillRect(15, 18, 2, 2);
  },
  crossing(ctx) {
    ctx.fillStyle = "#11293c";
    ctx.fillRect(0, 20, 32, 12);
    ctx.fillStyle = "#3a3038";
    ctx.beginPath();
    ctx.ellipse(14, 21, 7, 2, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(19, 16, 4, 4);
    ctx.fillStyle = "#d4fff6";
    ctx.fillRect(11, 12, 3, 7);
    ctx.fillStyle = "#9fe9dc";
    ctx.fillRect(6, 22, 20, 1);
  },
  bone(ctx) {
    // Drawn diagonally, the way a bone lies in the codex margins.
    ctx.translate(16, 16);
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = "#8f7d6a";
    ctx.fillRect(-9, -1, 18, 4);
    ctx.fillStyle = "#efe4cc";
    ctx.fillRect(-9, -2, 18, 4);
    for (const [x, y] of [[-10, -3], [-10, 2], [10, -3], [10, 2]]) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fffaf0";
    ctx.fillRect(-7, -2, 13, 1);
  },
  flower(ctx) {
    marigolds(ctx, 7, 29, 18, 12, randomSeed(31));
  },
  jar(ctx) {
    jar(ctx, 16, 29, 1.3, "#53918e");
    for (const [x, y] of [[13, 6], [17, 3], [19, 8], [15, 1]]) {
      ctx.fillStyle = "#91c9c9";
      ctx.fillRect(x, y, 1, 2);
    }
  },
  fish(ctx) {
    fish ||= fishSprite();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(fish, 0, 0, fish.width, fish.height, 0, 8, 32, 16);
  },
  moon(ctx) {
    ctx.translate(16, 16);
    ctx.scale(0.48, 0.48);
    ctx.translate(-369, -78);
    ctx.fillStyle = "#ffe5be";
    ctx.beginPath();
    ctx.arc(369, 78, 27, 0, 2 * Math.PI);
    ctx.fill();
    moonHare(ctx);
  },
  eagle(ctx) {
    ctx.scale(0.55, 0.55);
    createEagle()(ctx, 30, 44, 5, 1, 0);
  },
  corn(ctx) {
    corn(ctx, 16, 31, 24, randomSeed(8));
  },
  // Huitzilin's note: amate (bark paper) folded once, a corner turned down,
  // a few handwritten words, and a hummingbird, her name, in the corner.
  note(ctx) {
    const paper = "#cda16b",
      light = "#e2bb85",
      dark = "#a67647",
      ink = "#2a1d17";
    ctx.fillStyle = "#5e3f24";
    ctx.fillRect(7, 6, 21, 23);
    ctx.fillStyle = paper;
    ctx.fillRect(5, 4, 21, 23);
    // Fibers: short, faint, uneven.
    for (const [x, y, w, color] of [
      [6, 6, 5, light], [14, 9, 6, dark], [8, 13, 4, light], [17, 18, 5, light], [6, 22, 7, dark],
      [15, 25, 6, light], [20, 12, 3, dark], [10, 17, 3, dark],
    ]) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, 1);
    }
    // The turned-down corner.
    ctx.clearRect(21, 4, 5, 5);
    for (let i = 0; i < 5; i++) {
      ctx.clearRect(22 + i, 4, 1, 1 + i);
      ctx.fillStyle = light;
      ctx.fillRect(21, 4 + i, 1 + i, 1);
    }
    ctx.fillStyle = dark;
    ctx.fillRect(21, 9, 5, 1);
    // The fold.
    ctx.fillStyle = "#8a5f35";
    ctx.fillRect(5, 15, 21, 1);
    ctx.fillStyle = "#f0cf9c";
    ctx.fillRect(5, 16, 21, 1);
    // Handwriting: words of uneven length.
    ctx.fillStyle = ink;
    for (const [x, y, w] of [[8, 8, 4], [13, 8, 5], [8, 11, 6], [15, 11, 3], [19, 11, 4], [8, 20, 7], [16, 20, 3]]) {
      ctx.fillRect(x, y, w, 1);
    }
    // The hummingbird: green body, red throat, long black beak.
    ctx.fillStyle = "#2f8a6a";
    ctx.fillRect(16, 23, 4, 2);
    ctx.fillRect(15, 22, 2, 1);
    ctx.fillRect(17, 21, 1, 2);
    ctx.fillStyle = "#c8443a";
    ctx.fillRect(20, 23, 1, 1);
    ctx.fillStyle = ink;
    ctx.fillRect(21, 23, 3, 1);
  },
  house(ctx) {
    ctx.fillStyle = "#d8b996";
    ctx.fillRect(7, 16, 18, 13);
    ctx.fillStyle = "#b99678";
    ctx.fillRect(7, 26, 18, 3);
    ctx.fillStyle = "#a48356";
    ctx.beginPath();
    ctx.moveTo(3, 17);
    ctx.lineTo(16, 5);
    ctx.lineTo(29, 17);
    ctx.fill();
    ctx.fillStyle = "#cfae73";
    ctx.fillRect(9, 13, 14, 1);
    ctx.fillStyle = "#ffc574";
    ctx.fillRect(18, 19, 4, 4);
    ctx.fillStyle = "#6a4a40";
    ctx.fillRect(10, 20, 4, 9);
  },
};

export function paintCodexIcon(canvas, kind, locked, mood) {
  const portrait = portraits[kind];
  // Eight samples per unit keeps the 44–72 CSS-pixel frames sharp on high-DPI displays.
  const res = portrait ? 8 : 1;
  canvas.width = canvas.height = 32 * res;
  canvas.smooth = Boolean(portrait);
  canvas.res = res;
  canvas.classList.toggle("is-smooth", canvas.smooth);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = canvas.smooth;
  ctx.setTransform(res, 0, 0, res, 0, 0);
  ctx.save();
  (portrait || art[kind])?.(ctx, mood);
  ctx.restore();
  if (locked) {
    // Not yet learned: only the ink outline of the thing.
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = "#6a5040";
    ctx.fillRect(0, 0, 32, 32);
    ctx.globalCompositeOperation = "source-over";
  }
}

export const settingsIcon = pixelIcon((fill) => {
  const brass = "#e6bb80";
  fill(6, 1, 4, 14, brass);
  fill(1, 6, 14, 4, brass);
  fill(3, 3, 10, 10, brass);
  fill(2, 2, 2, 2, "#fff0d4");
  fill(12, 2, 2, 2, "#fff0d4");
  fill(2, 12, 2, 2, "#c58c58");
  fill(12, 12, 2, 2, "#c58c58");
  fill(6, 2, 4, 2, "#fff0d4");
  fill(5, 5, 6, 6, "#b57551");
  fill(6, 6, 4, 4, OUTLINE);
  fill(6, 13, 4, 2, "#c58c58");
});
