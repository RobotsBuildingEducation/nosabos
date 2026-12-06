import { randomSeed } from "./pixelArt.js";
import { jar } from "./villageHomes.js";
import { createEagle } from "./villageMagic.js";
import { corn, marigolds } from "./villagePlanting.js";
import { fishSprite } from "./villageSky.js";
import { drawHummingbird, moonHare } from "./villageVisitors.js";
import { createXolo } from "./xolo.js";
import { XOLOTL_LOOK } from "./xolotl.js";
import { drawXochitl } from "./xochitl.js";

/* ----------------------------------------------------------- HUD icons -- */

// 16×16 pixel icons in the RPG's style: shapes are filled, then every empty
// pixel touching them becomes outline, so the edge is always one clean pixel.
const OUTLINE = "#2b2233";

function pixelIcon(paint) {
  return (canvas) => {
    canvas.width = 16;
    canvas.height = 16;
    const grid = new Map();
    const fill = (x, y, w, h, color) => {
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid.set(i + j * 16, color);
    };
    paint(fill);
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, 16, 16);
    for (let j = 0; j < 16; j++) {
      for (let i = 0; i < 16; i++) {
        const color = grid.get(i + j * 16);
        const edge =
          !color &&
          [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
            const a = i + dx,
              b = j + dy;
            return a >= 0 && a < 16 && b >= 0 && b < 16 && grid.has(a + b * 16);
          });
        if (color || edge) {
          ctx.fillStyle = color || OUTLINE;
          ctx.fillRect(i, j, 1, 1);
        }
      }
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

/* --------------------------------------------------------- codex glyphs -- */

// Each lesson is illustrated with the village's own art, drawn small.
let fish = null;
const art = {
  dog(ctx) {
    ctx.scale(0.7, 0.7);
    createXolo()(ctx, 21, 44, 1, { gait: 0, time: 0.4 });
  },
  itskwintsin(ctx) {
    ctx.translate(16, 16);
    ctx.scale(1.12, 1.12);
    createXolo()(ctx, -15, 28, 1, { time: 0.4 });
  },
  xochitl(ctx) {
    ctx.translate(16, 16);
    ctx.scale(1.5, 1.5);
    drawXochitl(ctx, 0, 44, -1, 0.4, false);
  },
  xolotl(ctx) {
    ctx.translate(16, 16);
    ctx.scale(1.12, 1.12);
    createXolo(XOLOTL_LOOK)(ctx, -15, 28, 1, { time: 0.4 });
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
  hummingbird(ctx) {
    ctx.translate(16, 17);
    ctx.scale(1.6, 1.6);
    ctx.translate(-510, -203);
    drawHummingbird(ctx, 0, 1, 0, 0);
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

export function paintCodexIcon(canvas, kind, locked) {
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  art[kind]?.(ctx);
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
