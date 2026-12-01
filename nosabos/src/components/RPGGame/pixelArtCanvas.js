// Three.js-free pixel painters for the RPG look. Everything here returns plain
// <canvas> elements so lightweight surfaces (the loading mini-game) can share
// the exact in-game art without pulling three.js into their chunk.
// pixelArt.js wraps these canvases as THREE textures for the game scene.

import { createGridPropCanvas, GRID_PROP_PAINTERS } from "./propSprites";

export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ─── Color helpers ───────────────────────────────────────────────────────────
function hexToRgb(hex) {
  return [(hex >> 16) & 0xff, (hex >> 8) & 0xff, hex & 0xff];
}

function rgbToHex(r, g, b) {
  return (
    ((Math.max(0, Math.min(255, r)) << 16) |
      (Math.max(0, Math.min(255, g)) << 8) |
      Math.max(0, Math.min(255, b))) >>>
    0
  );
}

function darken(hex, amount) {
  const [r, g, b] = hexToRgb(hex);
  return rgbToHex(
    Math.round(r * (1 - amount)),
    Math.round(g * (1 - amount)),
    Math.round(b * (1 - amount)),
  );
}

function lighten(hex, amount) {
  const [r, g, b] = hexToRgb(hex);
  return rgbToHex(
    Math.round(r + (255 - r) * amount),
    Math.round(g + (255 - g) * amount),
    Math.round(b + (255 - b) * amount),
  );
}

// ─── Canvas pixel helpers ────────────────────────────────────────────────────
function px(ctx, x, y, hex, s = 1) {
  const [r, g, b] = hexToRgb(hex);
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(x * s, y * s, s, s);
}

function pxA(ctx, x, y, hex, alpha, s = 1) {
  const [r, g, b] = hexToRgb(hex);
  ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
  ctx.fillRect(x * s, y * s, s, s);
}

function rect(ctx, x, y, w, h, hex, s = 1) {
  const [r, g, b] = hexToRgb(hex);
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(x * s, y * s, w * s, h * s);
}

// Sprites authored on the world grid (16 texels per tile). They render at
// canvas.width/16 × canvas.height/16 tiles with square pixels, bottom-anchored
// on their tile, so props, characters and terrain share one pixel size.
export const WORLD_TEXELS_PER_TILE = 16;
export const GRID_SPRITE_TYPES = new Set([
  ...Object.keys(GRID_PROP_PAINTERS),
  "column",
  "chest",
  "rock",
  "bed",
  "fireplace",
  "tree",
  "fountain",
  "house",
]);
export function gridSpriteTiles(canvas) {
  return {
    width: canvas.width / WORLD_TEXELS_PER_TILE,
    height: canvas.height / WORLD_TEXELS_PER_TILE,
  };
}

function finishCanvas(canvas) {
  return canvas;
}

const COHESIVE_TILE_DETAILS = new Set([
  "tile_floor",
  "linoleum",
  "wood_floor",
  "rug",
  "mat",
  "wall",
  "produce",
  "runway",
]);

// Collision-only cells under furniture props (episodes/mapRecipes.js).
export function isPropFootprint(def) {
  return !!def && def.name === "prop footprint";
}

// "flower" accents whose palette isn't leafy green (festival yellow/pink/
// sky) used to paint as flat colored squares that read as puddles. They
// render as planted beds instead: leafy cover + blooms in the theme colors.
const FLOWER_BED_LEAVES = [0x3f6a34, 0x4a7a3a, 0x568644, 0x64944e];
const flowerBedCache = new WeakMap();
function isFlowerBed(tileDef) {
  if (!tileDef || tileDef.detail !== "flower") return false;
  if (flowerBedCache.has(tileDef)) return flowerBedCache.get(tileDef);
  const colors = (tileDef.colors || []).flat();
  const leafy = colors.every((c) => {
    const r = (c >> 16) & 0xff;
    const g = (c >> 8) & 0xff;
    const b = c & 0xff;
    return g >= r && g >= b;
  });
  flowerBedCache.set(tileDef, !leafy);
  return !leafy;
}

function paintFlowerBed(ctx, tileDef, tileX, tileY, seed) {
  const SIZE = 16;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const wx = tileX * SIZE + x;
      const wy = tileY * SIZE + y;
      const n = hash2d(wx >> 1, wy >> 1, (seed | 0) ^ 0x5eed);
      const leaf =
        FLOWER_BED_LEAVES[
          n < 0.22 ? 0 : n < 0.62 ? 1 : n < 0.9 ? 2 : 3
        ];
      const grain = pixelGrain(wx, wy, seed) * 5;
      const [r, g, b] = hexToRgb(leaf);
      ctx.fillStyle = `rgb(${clamp(r + grain)},${clamp(g + grain)},${clamp(b + grain)})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const blooms = (tileDef.colors || []).flat();
  if (!blooms.length) return;
  const count = 3 + Math.floor(hash2d(tileX, tileY, seed ^ 0xf10) * 2);
  for (let i = 0; i < count; i++) {
    const bx = 2 + Math.floor(hash2d(tileX * 7 + i, tileY * 3, seed ^ 0xb1) * 12);
    const by = 2 + Math.floor(hash2d(tileX * 3, tileY * 7 + i, seed ^ 0xb2) * 11);
    const petal =
      blooms[Math.floor(hash2d(tileX + i * 5, tileY - i, seed) * blooms.length)];
    pxA(ctx, bx, by + 2, 0x23511a, 0.55);
    px(ctx, bx, by - 1, petal);
    px(ctx, bx - 1, by, petal);
    px(ctx, bx + 1, by, petal);
    px(ctx, bx, by + 1, darken(petal, 0.12));
    px(ctx, bx, by, 0xfff3b0);
    pxA(ctx, bx - 1, by - 1, 0xffffff, 0.35);
  }
}

// ─── World-space noise ───────────────────────────────────────────────────────
// All ground color decisions sample these world-pixel-space functions instead
// of per-tile RNG, so color patches flow across tile borders. That is the
// single biggest "modern indie vs. 2004 tile grid" difference: no seams.
function hash2d(x, y, seed) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + (seed | 0);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

let macroNoiseCache = { seed: null, sample: null };
function getMacroNoise(seed) {
  const key = Math.floor(seed);
  if (macroNoiseCache.seed === key) return macroNoiseCache.sample;
  const smooth = (t) => t * t * (3 - 2 * t);
  const lattice = (x, y, freq, offset) => {
    const fx = x * freq + offset;
    const fy = y * freq + offset * 1.7;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const tx = smooth(fx - ix);
    const ty = smooth(fy - iy);
    const a = hash2d(ix, iy, key);
    const b = hash2d(ix + 1, iy, key);
    const c = hash2d(ix, iy + 1, key);
    const d = hash2d(ix + 1, iy + 1, key);
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
  // Two octaves in world-pixel units: broad ~2.6-tile patches plus a smaller
  // ripple so patch borders wander organically instead of tracing blobs.
  const sample = (wx, wy) =>
    0.68 * lattice(wx, wy, 1 / 42, 11.31) + 0.32 * lattice(wx, wy, 1 / 13, 57.77);
  macroNoiseCache = { seed: key, sample };
  return sample;
}

// Classic-era look: surfaces are flat color fields — no per-pixel grain.
// (Kept as a function so every painter's call site stays uniform.)
function pixelGrain() {
  return 0;
}

function luminanceOf(hex) {
  const [r, g, b] = hexToRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

const paletteCache = new WeakMap();
function sortedPalette(tileDef) {
  let palette = paletteCache.get(tileDef);
  if (!palette) {
    palette = (tileDef.colors || [[0x808080]])
      .flat()
      .slice()
      .sort((a, b) => luminanceOf(a) - luminanceOf(b));
    paletteCache.set(tileDef, palette);
  }
  return palette;
}


/**
 * Deterministic base color of a terrain at a world pixel. Cohesive man-made
 * floors keep one base hue with gentle large-scale light variation; organic
 * terrains resolve to multi-tile patches of the theme's palette entries
 * (Stardew's mottled two-tone lawns) with per-pixel grain on top.
 */
function terrainBaseColor(tileDef, seed, wx, wy) {
  const palette = sortedPalette(tileDef);
  if (COHESIVE_TILE_DETAILS.has(tileDef.detail)) {
    // Man-made floors: one flat color; their pattern lines do the work.
    return palette[Math.abs(Math.floor(seed)) % palette.length];
  }
  // Organic ground: hard-edged patches of the theme's exact tones. A chunky
  // 2×2 jitter on the threshold gives the jagged, clumpy borders of classic
  // console grass instead of smooth gradients.
  const t = getMacroNoise(seed)(wx, wy);
  const jitter = (hash2d(wx >> 1, wy >> 1, (seed | 0) ^ 0x77) - 0.5) * 0.09;
  const shaped = Math.min(0.999, Math.max(0, t + jitter));
  if (tileDef.detail === "grass" && palette.length >= 2) {
    // Lawns read as two crisp tones (shade + sunlit clearings), not blotches.
    return shaped > 0.5 ? palette[palette.length - 1] : palette[Math.floor((palette.length - 1) / 2)];
  }
  return palette[Math.min(palette.length - 1, Math.floor(shaped * palette.length))];
}

// ─── Solid tile treatments (edge-aware) ──────────────────────────────────────
// `edges` describes the neighborhood of a solid tile:
//   exposedUp/Down/Left/Right — that neighbor is walkable floor
//   linkedUp/Down/Left/Right  — that neighbor is the same tile type
// With it, furniture runs and wall spans render as one connected mass with a
// single silhouette instead of a grid of individually-outlined boxes.
function paintWallTile(ctx, tileDef, tileX, tileY, seed, edges) {
  const SIZE = 16;
  const palette = sortedPalette(tileDef);
  const base = palette[Math.min(palette.length - 1, 1)] ?? palette[0];
  // Face mode whenever anything non-void sits below — floor OR furniture —
  // so a counter run against the back wall keeps the wall face above it.
  const faceMode = edges
    ? !!(edges.faceDown !== undefined ? edges.faceDown : edges.exposedDown)
    : true;

  if (faceMode && edges && edges.tall) {
    paintWainscotTile(ctx, tileDef, tileX, tileY, seed, edges);
    return;
  }

  if (faceMode) {
    // Back wall: lit cap strip on top, masonry face below, dark baseboard.
    const cap = lighten(base, 0.2);
    const face = base;
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const wx = tileX * SIZE + x;
        const wy = tileY * SIZE + y;
        const grain = pixelGrain(wx, wy, seed) * 6;
        const src = y < 5 ? cap : face;
        const [r, g, b] = hexToRgb(src);
        ctx.fillStyle = `rgb(${clamp(r + grain)},${clamp(g + grain)},${clamp(b + grain)})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    for (let x = 0; x < SIZE; x++) {
      pxA(ctx, x, 0, 0x000000, 0.32);
      pxA(ctx, x, 1, lighten(base, 0.34), 0.5);
      pxA(ctx, x, 4, 0x000000, 0.3);
      pxA(ctx, x, 5, lighten(base, 0.22), 0.4);
      pxA(ctx, x, SIZE - 2, 0x000000, 0.2);
      pxA(ctx, x, SIZE - 1, 0x000000, 0.45);
    }
    // Brick coursing on the face, offset per row, phase-locked to world X so
    // the pattern runs continuously along a wall span.
    for (let row = 0; row < 3; row++) {
      const y = 7 + row * 3;
      for (let x = 0; x < SIZE; x++) pxA(ctx, x, y, 0x000000, 0.13);
      const phase = (tileX * SIZE + row * 4) % 8;
      for (let x = ((8 - phase) % 8); x < SIZE; x += 8) {
        pxA(ctx, x, y + 1, 0x000000, 0.12);
        pxA(ctx, x, y + 2, 0x000000, 0.12);
      }
    }
    if (hash2d(tileX, tileY, seed) > 0.62) {
      const mx = 3 + Math.floor(hash2d(tileX * 3, tileY * 7, seed) * 10);
      const my = 7 + Math.floor(hash2d(tileX * 7, tileY * 3, seed) * 6);
      pxA(ctx, mx, my, 0x000000, 0.12);
      pxA(ctx, mx + 1, my, 0xffffff, 0.07);
    }
    if (edges && !edges.linkedLeft) {
      for (let y = 0; y < SIZE; y++) pxA(ctx, 0, y, 0x000000, 0.28);
    }
    if (edges && !edges.linkedRight) {
      for (let y = 0; y < SIZE; y++) pxA(ctx, SIZE - 1, y, 0x000000, 0.28);
    }
    return;
  }

  // Cap/slab mode: seen from above (side borders, thick wall interiors).
  const slab = darken(base, 0.3);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const wx = tileX * SIZE + x;
      const wy = tileY * SIZE + y;
      const grain = pixelGrain(wx, wy, seed) * 5;
      const [r, g, b] = hexToRgb(slab);
      ctx.fillStyle = `rgb(${clamp(r + grain)},${clamp(g + grain)},${clamp(b + grain)})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  if (edges) {
    const rim = lighten(base, 0.16);
    if (edges.exposedUp) for (let x = 0; x < SIZE; x++) pxA(ctx, x, 0, rim, 0.55);
    if (edges.exposedDown)
      for (let x = 0; x < SIZE; x++) pxA(ctx, x, SIZE - 1, 0x000000, 0.4);
    if (edges.exposedLeft)
      for (let y = 0; y < SIZE; y++) pxA(ctx, 0, y, rim, 0.4);
    if (edges.exposedRight)
      for (let y = 0; y < SIZE; y++) pxA(ctx, SIZE - 1, y, 0x000000, 0.32);
  }
}

// ─── Two-tile back wall ──────────────────────────────────────────────────────
// Interiors used to end in a single 16px brick band. The back wall now stands
// two tiles tall: the map's top row is a paneled wainscot with chair rail and
// baseboard, and an extra row painted ABOVE the map carries wallpaper, crown
// molding, windows and small wall decor. Placement is planned once per map so
// the game and the loader mini-map agree.
function wallBaseColor(tileDef) {
  const palette = sortedPalette(tileDef);
  return palette[Math.min(palette.length - 1, 1)] ?? palette[0];
}

function paintWainscotTile(ctx, tileDef, tileX, tileY, seed, edges) {
  const SIZE = 16;
  const base = wallBaseColor(tileDef);
  const panel = darken(base, 0.2);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const wx = tileX * SIZE + x;
      const wy = tileY * SIZE + y;
      const grain = pixelGrain(wx, wy, seed) * 4;
      const src = y < 2 ? lighten(base, 0.18) : y >= 13 ? darken(base, 0.42) : panel;
      const [r, g, b] = hexToRgb(src);
      ctx.fillStyle = `rgb(${clamp(r + grain)},${clamp(g + grain)},${clamp(b + grain)})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  for (let x = 0; x < SIZE; x++) {
    pxA(ctx, x, 0, 0xffffff, 0.22);
    pxA(ctx, x, 2, 0x000000, 0.26);
    pxA(ctx, x, 3, lighten(panel, 0.2), 0.35);
    pxA(ctx, x, 12, 0x000000, 0.2);
    pxA(ctx, x, 13, lighten(base, 0.12), 0.4);
    pxA(ctx, x, SIZE - 1, 0x000000, 0.4);
  }
  // Raised panels, phase-locked to world X so a wall span reads continuous.
  for (let x = 0; x < SIZE; x++) {
    const phase = (tileX * SIZE + x) % 8;
    if (phase === 0) {
      for (let y = 4; y < 12; y++) pxA(ctx, x, y, 0x000000, 0.2);
    } else if (phase === 1) {
      for (let y = 4; y < 12; y++) pxA(ctx, x, y, 0xffffff, 0.1);
    } else {
      pxA(ctx, x, 4, 0xffffff, 0.08);
      pxA(ctx, x, 11, 0x000000, 0.12);
    }
  }
  if (edges && !edges.linkedLeft) {
    for (let y = 0; y < SIZE; y++) pxA(ctx, 0, y, 0x000000, 0.28);
  }
  if (edges && !edges.linkedRight) {
    for (let y = 0; y < SIZE; y++) pxA(ctx, SIZE - 1, y, 0x000000, 0.28);
  }
}

const WALL_CURTAINS = [0xc75b45, 0x5f86b5, 0x6a9a5b, 0xb5779f];

/**
 * Deterministic decor plan for a back wall `mapWidth` tiles wide. Returns an
 * array indexed by tile x: null or { kind, part } where kind is window |
 * frame | clock | shelf | board and part is "left"/"right" for 2-wide windows.
 */
export function planBackWall(mapWidth, seed) {
  const plan = new Array(mapWidth).fill(null);
  if (mapWidth < 6) return plan;
  const inset = Math.max(2, Math.round(mapWidth * 0.25) - 1);
  const windowStarts =
    mapWidth >= 12 ? [inset, mapWidth - 2 - inset] : [Math.floor(mapWidth / 2) - 1];
  windowStarts.forEach((x) => {
    if (x < 1 || x + 1 > mapWidth - 2) return;
    plan[x] = { kind: "window", part: "left" };
    plan[x + 1] = { kind: "window", part: "right" };
  });
  const kinds = ["frame", "clock", "shelf", "board"];
  const center = Math.floor(mapWidth / 2);
  const candidates = [
    center - (mapWidth % 2 === 0 ? 1 : 0),
    2,
    mapWidth - 3,
    Math.floor((inset + 2 + center) / 2),
    mapWidth - 1 - Math.floor((inset + 2 + center) / 2),
  ];
  candidates.forEach((x, i) => {
    if (x < 1 || x > mapWidth - 2 || plan[x]) return;
    if (plan[x - 1] || plan[x + 1]) return;
    if (i > 0 && hash2d(x, i, seed ^ 0xdec0) < 0.3) return;
    const kind =
      i === 0 ? "clock" : kinds[Math.floor(hash2d(x * 7, i, seed) * kinds.length)];
    plan[x] = { kind, part: null };
  });
  return plan;
}

export function createWallUpperCanvas(tileDef, tileX, seed, feature, edges) {
  const SIZE = 16;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const base = wallBaseColor(tileDef);
  const paper = lighten(base, 0.07);
  const stripe = darken(base, 0.05);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const wx = tileX * SIZE + x;
      const grain = pixelGrain(wx, y - 16, seed) * 3;
      const src = (wx % 6) < 2 ? stripe : paper;
      const [r, g, b] = hexToRgb(src);
      ctx.fillStyle = `rgb(${clamp(r + grain)},${clamp(g + grain)},${clamp(b + grain)})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Wall top + crown molding, then soft shade under it.
  for (let x = 0; x < SIZE; x++) {
    px(ctx, x, 0, darken(base, 0.55));
    px(ctx, x, 1, darken(base, 0.38));
    px(ctx, x, 2, lighten(base, 0.28));
    pxA(ctx, x, 3, darken(base, 0.2), 0.6);
    pxA(ctx, x, 4, 0x000000, 0.07);
  }
  const lightWall = luminanceOf(base) > 150;
  const wood = lightWall ? 0x8f633b : 0xe9e4da;
  const woodDark = darken(wood, 0.28);
  const kind = feature?.kind;
  if (kind === "window") {
    // 26px window spanning two tiles: u is window-local x.
    const startX = feature.part === "left" ? 3 : -13;
    const curtain = WALL_CURTAINS[Math.abs(Math.floor(seed)) % WALL_CURTAINS.length];
    for (let x = 0; x < SIZE; x++) {
      const u = x - startX;
      if (u < -1 || u > 26) continue;
      for (let y = 5; y <= 15; y++) {
        const v = y - 5;
        if (u === -1 || u === 26) {
          if (v === 9) px(ctx, x, y, lighten(wood, 0.12));
          if (v === 10) pxA(ctx, x, y, 0x000000, 0.18);
          continue;
        }
        if (v === 9) {
          px(ctx, x, y, lighten(wood, 0.12));
          continue;
        }
        if (v === 10) {
          pxA(ctx, x, y, 0x000000, 0.22);
          continue;
        }
        const frame = u === 0 || u === 25 || v === 0 || v === 8;
        const mullion = u === 12 || u === 13 || v === 4;
        if (frame) {
          px(ctx, x, y, v === 0 ? lighten(wood, 0.1) : wood);
        } else if (mullion) {
          px(ctx, x, y, u === 13 ? woodDark : wood);
        } else {
          const sky = v < 3 ? 0x8fcbef : v < 6 ? 0xaedcf5 : 0xcdebf9;
          px(ctx, x, y, sky);
          const diag = u - v;
          if (diag === 3 || diag === 4 || diag === 17) pxA(ctx, x, y, 0xffffff, 0.55);
        }
        // Tied-back curtains over the outer panes.
        if ((u >= 1 && u <= 3) || (u >= 22 && u <= 24)) {
          if (v >= 1 && v <= 7) {
            const fold = (u === 2 || u === 23) ? darken(curtain, 0.18) : curtain;
            const pinch = v === 5 && (u === 3 || u === 22);
            if (!pinch) px(ctx, x, y, fold);
            if (v === 5) px(ctx, x, y, lighten(curtain, 0.3));
          }
        }
      }
    }
  } else if (kind === "frame") {
    pxA(ctx, 5, 13, 0x000000, 0.16);
    for (let x = 5; x <= 12; x++) pxA(ctx, x, 13, 0x000000, 0.16);
    for (let y = 6; y <= 12; y++) pxA(ctx, 12, y, 0x000000, 0.16);
    for (let y = 5; y <= 12; y++) {
      for (let x = 4; x <= 11; x++) {
        const edge = x === 4 || x === 11 || y === 5 || y === 12;
        let c = edge ? wood : y < 9 ? 0x9fd4f2 : 0x6aa84f;
        if (!edge && y === 9 && (x + tileX) % 3 === 0) c = 0x7fbf5e;
        if (!edge && y >= 10) c = 0x4f8f3a;
        px(ctx, x, y, c);
      }
    }
    px(ctx, 9, 7, 0xffe08a);
    px(ctx, 5, 5, lighten(wood, 0.25));
  } else if (kind === "clock") {
    const rows = [[6, 9], [5, 10], [5, 10], [5, 10], [5, 10], [6, 9]];
    rows.forEach(([a, b], i) => {
      for (let x = a - 1; x <= b + 1; x++) px(ctx, x, 5 + i, woodDark);
    });
    pxA(ctx, 5, 12, 0x000000, 0.14);
    for (let x = 5; x <= 11; x++) pxA(ctx, x, 12, 0x000000, 0.14);
    rows.forEach(([a, b], i) => {
      for (let x = a; x <= b; x++) px(ctx, x, 5 + i, 0xf8f3e6);
    });
    px(ctx, 7, 6, 0x2b2b35);
    px(ctx, 7, 7, 0x2b2b35);
    px(ctx, 8, 8, 0x2b2b35);
    px(ctx, 9, 8, 0x2b2b35);
    px(ctx, 7, 8, 0xc0392b);
    px(ctx, 4, 7, lighten(woodDark, 0.25));
  } else if (kind === "shelf") {
    for (let x = 2; x <= 13; x++) {
      px(ctx, x, 11, wood);
      pxA(ctx, x, 12, 0x000000, 0.2);
    }
    px(ctx, 3, 12, woodDark);
    px(ctx, 12, 12, woodDark);
    // little potted plant
    px(ctx, 4, 10, 0xb5603a);
    px(ctx, 5, 10, 0xb5603a);
    px(ctx, 6, 10, 0x9c4f2e);
    px(ctx, 5, 9, 0x4c9135);
    px(ctx, 4, 8, 0x5fa640);
    px(ctx, 6, 8, 0x5fa640);
    px(ctx, 5, 7, 0x78bd52);
    // books
    [[8, 0xc0392b, 3], [9, 0x2f6fb0, 4], [10, 0xe0b040, 3], [11, 0x4a8a5a, 2]].forEach(
      ([x, c, h]) => {
        for (let y = 11 - h; y < 11; y++) px(ctx, x, y, c);
        px(ctx, x, 11 - h, lighten(c, 0.25));
      },
    );
  } else if (kind === "board") {
    const cork = 0xc8955c;
    for (let y = 5; y <= 12; y++) {
      for (let x = 3; x <= 12; x++) {
        const edge = x === 3 || x === 12 || y === 5 || y === 12;
        px(ctx, x, y, edge ? woodDark : cork);
        if (!edge && hash2d(x + tileX * 16, y, seed) > 0.8) pxA(ctx, x, y, 0x000000, 0.12);
      }
    }
    for (let x = 4; x <= 13; x++) pxA(ctx, x, 13, 0x000000, 0.14);
    [[5, 7, 0xf8f4e8, 0xd9534f], [9, 6, 0xfff3b0, 0x2f6fb0], [7, 9, 0xe8f1f8, 0x4a8a5a]].forEach(
      ([x, y, paperC, pin]) => {
        for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) px(ctx, x + dx, y + dy, paperC);
        pxA(ctx, x, y + 1, 0x6b7a90, 0.5);
        pxA(ctx, x + 1, y + 1, 0x6b7a90, 0.5);
        px(ctx, x + 1, y, pin);
      },
    );
  }
  if (edges && !edges.linkedLeft) {
    for (let y = 0; y < SIZE; y++) pxA(ctx, 0, y, 0x000000, 0.28);
  }
  if (edges && !edges.linkedRight) {
    for (let y = 0; y < SIZE; y++) pxA(ctx, SIZE - 1, y, 0x000000, 0.28);
  }
  return canvas;
}

// Sunlight falling from a back-wall window onto the floor: a stepped, slanted
// band (light from the upper left) in a few hard alpha bands — no smooth
// gradients, so it stays pixel art at any zoom. 40×44 px ≈ 2.5×2.75 tiles.
export function createWindowLightCanvas() {
  // One flat, slanted patch of light (light from the upper left) — a single
  // tone, like sunlight drawn into a classic tileset, no gradient bands.
  const W = 40;
  const H = 40;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "rgba(255, 244, 210, 0.13)";
  for (let y = 0; y < H; y++) {
    const shift = Math.floor(y / 3);
    ctx.fillRect(2 + shift, y, 12, 1);
    ctx.fillRect(16 + shift, y, 12, 1);
  }
  return canvas;
}

function paintHedgeTile(ctx, tileDef, tileX, tileY, seed, edges) {
  const SIZE = 16;
  const rng = mulberry32(seed + tileX * 31 + tileY * 97);
  const palette = sortedPalette(tileDef);
  const dark = darken(palette[0], 0.24);
  const mid = palette[Math.min(1, palette.length - 1)];
  const light = lighten(palette[palette.length - 1], 0.12);

  // Rounded leafy mass. Corners adjacent to non-hedge tiles pull in by two
  // pixels so a hedge run reads as one clipped shrub wall, Stardew-style.
  const roundTL = !edges || (!edges.linkedUp && !edges.linkedLeft);
  const roundTR = !edges || (!edges.linkedUp && !edges.linkedRight);
  const roundBL = !edges || (!edges.linkedDown && !edges.linkedLeft);
  const roundBR = !edges || (!edges.linkedDown && !edges.linkedRight);
  const inset = (x, y) => {
    const stair = (cx, cy) => cx + cy < 3; // pixel quarter-round
    if (roundTL && stair(x, y)) return true;
    if (roundTR && stair(SIZE - 1 - x, y)) return true;
    if (roundBL && stair(x, SIZE - 1 - y)) return true;
    if (roundBR && stair(SIZE - 1 - x, SIZE - 1 - y)) return true;
    return false;
  };
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (inset(x, y)) continue;
      const wx = tileX * SIZE + x;
      const wy = tileY * SIZE + y;
      // Half-resolution leaf noise: 2px clumps read as foliage instead of
      // per-pixel static.
      const n = hash2d(wx >> 1, wy >> 1, seed);
      let c = n < 0.3 ? dark : n < 0.78 ? mid : light;
      if (y < 4) c = lighten(c, 0.1);
      if (y > 11) c = darken(c, 0.18);
      const grain = pixelGrain(wx, wy, seed) * 4;
      const [r, g, b] = hexToRgb(c);
      ctx.fillStyle = `rgb(${clamp(r + grain)},${clamp(g + grain)},${clamp(b + grain)})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Leaf clumps: bright top-left cluster + dark undercut per clump.
  const clumps = 4 + Math.floor(rng() * 3);
  for (let i = 0; i < clumps; i++) {
    const cx = 2 + Math.floor(rng() * 12);
    const cy = 2 + Math.floor(rng() * 11);
    px(ctx, cx, cy, light);
    px(ctx, cx + 1, cy, mid);
    pxA(ctx, cx, cy + 1, dark, 0.7);
    pxA(ctx, cx + 2, cy + 1, dark, 0.4);
  }
  if (!edges || edges.exposedDown) {
    for (let x = 0; x < SIZE; x++) {
      pxA(ctx, x, SIZE - 1, 0x000000, 0.35);
      pxA(ctx, x, SIZE - 2, 0x000000, 0.16);
    }
  }
  if (!edges || edges.exposedUp) {
    for (let x = 1; x < SIZE - 1; x++) pxA(ctx, x, 0, lighten(light, 0.15), 0.3);
  }
}

function paintSolidRim(ctx, tileDef, base, edges) {
  const SIZE = 16;
  const rimDark = darken(base, 0.28);
  const rimLight = lighten(base, 0.18);
  const cornerMark =
    tileDef.name === "furniture" ? lighten(base, 0.26) : darken(base, 0.18);
  const openUp = !edges || !edges.linkedUp;
  const openDown = !edges || !edges.linkedDown;
  const openLeft = !edges || !edges.linkedLeft;
  const openRight = !edges || !edges.linkedRight;

  if (openUp) {
    for (let i = 0; i < SIZE; i++) {
      pxA(ctx, i, 0, rimDark, 0.42);
      pxA(ctx, i, 1, rimDark, 0.18);
    }
  }
  if (openDown) {
    const strong = edges && edges.exposedDown;
    for (let i = 0; i < SIZE; i++) pxA(ctx, i, SIZE - 1, 0x000000, strong ? 0.3 : 0.2);
  }
  if (openLeft) for (let i = 0; i < SIZE; i++) pxA(ctx, 0, i, rimDark, 0.22);
  if (openRight) for (let i = 0; i < SIZE; i++) pxA(ctx, SIZE - 1, i, 0x000000, 0.18);

  for (let x = 2; x <= 13; x += 4) {
    pxA(ctx, x, 3, rimLight, 0.38);
    pxA(ctx, x + 1, 4, rimLight, 0.26);
    pxA(ctx, x, 11, 0x000000, 0.14);
    pxA(ctx, x + 1, 10, 0x000000, 0.1);
  }

  const corners = [
    { cells: [[2, 2], [3, 2], [2, 3]], open: openUp && openLeft },
    { cells: [[12, 2], [13, 2], [13, 3]], open: openUp && openRight },
    { cells: [[2, 12], [2, 13], [3, 13]], open: openDown && openLeft },
    { cells: [[13, 12], [12, 13], [13, 13]], open: openDown && openRight },
  ];
  corners.forEach(({ cells, open }) => {
    if (!open) return;
    cells.forEach(([x, y]) => pxA(ctx, x, y, cornerMark, 0.48));
  });
}

// ─── Stardew-style tile textures ─────────────────────────────────────────────
export function createTileCanvas(tileDef, tileX, tileY, seed, edges) {
  const SIZE = 16;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const detail = tileDef.detail;

  // Structural solids own their whole tile: walls get a lit cap + masonry
  // face, hedges a rounded leaf mass with transparent clipped corners.
  if (detail === "wall" && (tileDef.solid || tileDef.void)) {
    paintWallTile(ctx, tileDef, tileX, tileY, seed, edges);
    return finishCanvas(canvas);
  }
  if (detail === "grass" && tileDef.solid && !tileDef.sprite) {
    paintHedgeTile(ctx, tileDef, tileX, tileY, seed, edges);
    return finishCanvas(canvas);
  }

  const rng = mulberry32(seed + tileX * 31 + tileY * 97);

  // Seamless base: color comes from world-space patch noise, not per-tile
  // RNG, so the floor reads as one continuous material across the map.
  for (let py = 0; py < SIZE; py++) {
    for (let pxI = 0; pxI < SIZE; pxI++) {
      const wx = tileX * SIZE + pxI;
      const wy = tileY * SIZE + py;
      const [r, g, b] = hexToRgb(terrainBaseColor(tileDef, seed, wx, wy));
      const grain = pixelGrain(wx, wy, seed + 101) * 5;
      ctx.fillStyle = `rgb(${clamp(r + grain)},${clamp(g + grain)},${clamp(b + grain)})`;
      ctx.fillRect(pxI, py, 1, 1);
    }
  }
  const base = terrainBaseColor(
    tileDef,
    seed,
    tileX * SIZE + 8,
    tileY * SIZE + 8,
  );

  // Detail overlays
  if (detail === "grass") {
    // Flecked lawn: mostly-tonal darker sprigs with the occasional light
    // tip. Bright marks stay rare — light variation belongs to the
    // multi-tile patch noise, not to per-blade highlights.
    const tufts = 2 + Math.floor(rng() * 3);
    for (let i = 0; i < tufts; i++) {
      const gx = 2 + Math.floor(rng() * 12);
      const gy = 3 + Math.floor(rng() * 11);
      const sprig = darken(base, 0.14 + rng() * 0.1);
      px(ctx, gx, gy, sprig);
      px(ctx, gx, gy - 1, sprig);
      pxA(ctx, gx + 1, gy, sprig, 0.6);
      if (rng() > 0.55) pxA(ctx, gx, gy - 2, lighten(base, 0.16), 0.8);
    }
    for (let i = 0; i < 3; i++) {
      const x = 1 + Math.floor(rng() * 14);
      const y = 1 + Math.floor(rng() * 14);
      pxA(ctx, x, y, rng() > 0.5 ? lighten(base, 0.1) : darken(base, 0.12), 0.3);
    }
    if (rng() > 0.9) {
      const x = 3 + Math.floor(rng() * 10);
      const y = 3 + Math.floor(rng() * 10);
      px(ctx, x, y, 0xfff1a8);
      pxA(ctx, x - 1, y, 0xf8fafc, 0.6);
      pxA(ctx, x + 1, y, 0xf8fafc, 0.6);
      px(ctx, x, y + 1, darken(base, 0.18));
    }
  } else if (detail === "dirt") {
    // Pebbles, worn ruts and hairline cracks keep paths from reading as noise.
    const pebbles = 3 + Math.floor(rng() * 4);
    for (let i = 0; i < pebbles; i++) {
      const dx = Math.floor(rng() * 13) + 1;
      const dy = Math.floor(rng() * 13) + 1;
      px(ctx, dx, dy, darken(base, 0.12));
      if (rng() > 0.35) px(ctx, dx + 1, dy, darken(base, 0.08));
      if (rng() > 0.65) px(ctx, dx, dy - 1, lighten(base, 0.13));
    }
    if (rng() > 0.45) {
      const cx = 4 + Math.floor(rng() * 8);
      const cy = 4 + Math.floor(rng() * 8);
      pxA(ctx, cx, cy, darken(base, 0.28), 0.55);
      pxA(ctx, cx + 1, cy + 1, darken(base, 0.24), 0.45);
      pxA(ctx, cx + 2, cy + 1, darken(base, 0.2), 0.35);
    }
  } else if (detail === "water") {
    // Broken wave bands, depth pixels and occasional bubbles.
    const phase = (tileX * 3 + tileY * 7) % 8;
    for (let i = 0; i < 4; i++) {
      const wx = ((phase + i * 5) % 14) + 1;
      const wy = ((phase + i * 3) % 12) + 2;
      px(ctx, wx, wy, lighten(base, 0.25));
      px(ctx, wx + 1, wy, lighten(base, 0.15));
      if (wx < 13 && i % 2 === 0) pxA(ctx, wx + 2, wy, lighten(base, 0.08), 0.7);
      pxA(ctx, wx - 1, wy + 1, darken(base, 0.18), 0.45);
    }
    if (rng() > 0.7) {
      const bx = 4 + Math.floor(rng() * 8);
      const by = 4 + Math.floor(rng() * 8);
      pxA(ctx, bx, by, 0xffffff, 0.55);
      pxA(ctx, bx + 1, by + 1, darken(base, 0.12), 0.45);
    }
  } else if (detail === "tile_floor") {
    // Continuous half-tile pavers. A shared base removes the harsh checker of
    // gameplay-cell-sized squares while small grout lines retain material scale.
    for (let py = 0; py < SIZE; py++) {
      for (let pxI = 0; pxI < SIZE; pxI++) {
        const quadrant = (Math.floor(pxI / 8) + Math.floor(py / 8)) % 2;
        pxA(ctx, pxI, py, quadrant ? 0x000000 : 0xffffff, 0.018);
      }
    }
    for (const seam of [0, 8]) {
      for (let i = 0; i < SIZE; i++) {
        pxA(ctx, i, seam, 0x000000, 0.055);
        pxA(ctx, seam, i, 0x000000, 0.055);
        if (seam + 1 < SIZE) {
          pxA(ctx, i, seam + 1, 0xffffff, 0.025);
          pxA(ctx, seam + 1, i, 0xffffff, 0.025);
        }
      }
    }
    if ((tileX * 7 + tileY * 3) % 11 === 0) {
      pxA(ctx, 12, 3, 0xffffff, 0.12);
      pxA(ctx, 13, 3, 0xffffff, 0.08);
    }
  } else if (detail === "linoleum") {
    // Fine aggregate specks plus a soft diagonal waxed-floor sheen.
    for (let i = 0; i < 12; i++) {
      const sx = Math.floor(rng() * SIZE);
      const sy = Math.floor(rng() * SIZE);
      const bright = rng() > 0.35;
      pxA(ctx, sx, sy, bright ? 0xffffff : 0x000000, bright ? 0.08 : 0.045, 1);
    }
    for (let i = 3; i < 9; i++) {
      pxA(ctx, i, 11 - Math.floor(i / 2), 0xffffff, 0.045, 1);
    }
  } else if (detail === "wood_floor") {
    // Staggered plank floor with seams, end joints, knots and directional grain.
    for (let py = 0; py < SIZE; py++) {
      if (py % 4 === 0) {
        for (let x = 0; x < SIZE; x++) pxA(ctx, x, py, 0x000000, 0.12);
        for (let x = 0; x < SIZE; x++) pxA(ctx, x, py + 1, 0xffffff, 0.045);
      }
    }
    const join = ((tileX + (tileY % 2) * 2) * 5) % 13 + 2;
    for (let band = 0; band < 4; band++) {
      const bandJoin = ((join + band * 5) % 14) + 1;
      for (let y = band * 4 + 1; y < Math.min(SIZE, band * 4 + 4); y++) {
        pxA(ctx, bandJoin, y, 0x000000, 0.065);
      }
    }
    for (let i = 0; i < 4; i++) {
      const kx = 2 + Math.floor(rng() * 12);
      const ky = 2 + Math.floor(rng() * 12);
      if (i < 2) {
        px(ctx, kx, ky, darken(base, 0.2));
        pxA(ctx, kx + 1, ky, lighten(base, 0.15), 0.5);
      } else {
        pxA(ctx, kx, ky, darken(base, 0.15), 0.35);
        if (kx < 13) pxA(ctx, kx + 1, ky, darken(base, 0.12), 0.25);
      }
    }
  } else if (detail === "runway") {
    // Airport concourse markings with embedded wear and painted lane segments.
    for (let py = 0; py < SIZE; py++) {
      for (let pxI = 0; pxI < SIZE; pxI++) {
        if ((pxI + tileX * 2) % 8 === 0) {
          pxA(ctx, pxI, py, 0xffffff, 0.18);
        }
      }
    }
    if (tileY % 3 === 0) {
      for (let x = 4; x <= 11; x++) pxA(ctx, x, 7, 0xfff3b0, 0.25);
    }
    for (let i = 0; i < 3; i++) {
      const x = 2 + Math.floor(rng() * 12);
      const y = 2 + Math.floor(rng() * 12);
      pxA(ctx, x, y, 0x000000, 0.08);
      if (rng() > 0.5) pxA(ctx, x + 1, y, 0xffffff, 0.06);
    }
  } else if (detail === "sunny_plaza") {
    // Warm sandstone pavers, subtle enough to keep the tutorial plaza cheerful.
    const seam = darken(base, 0.12);
    const bevel = lighten(base, 0.1);
    const split = (tileY % 2) * 8;
    for (let x = 0; x < SIZE; x++) {
      pxA(ctx, x, 0, seam, 0.34);
      pxA(ctx, x, 1, bevel, 0.28);
    }
    const joint = (8 + split - (tileX % 2) * 4) % SIZE;
    for (let y = 0; y < SIZE; y++) pxA(ctx, joint, y, seam, 0.18);
    for (let i = 0; i < 4; i++) {
      const x = 2 + Math.floor(rng() * 12);
      const y = 3 + Math.floor(rng() * 11);
      pxA(ctx, x, y, rng() > 0.5 ? 0xffffff : seam, 0.12);
    }
  } else if (detail === "stone_path") {
    // Individually beveled cobbles with alternating shapes and moss in the joins.
    const mortar = darken(base, 0.2);
    const moss = 0x7b8f4b;
    const rowOffset = tileY % 2 === 0 ? 0 : 4;
    for (let y = 0; y < SIZE; y += 5) {
      for (let x = -rowOffset; x < SIZE; x += 8) {
        rect(ctx, x, y, 7, 4, rng() > 0.5 ? lighten(base, 0.035) : darken(base, 0.025));
        for (let xx = Math.max(0, x); xx < Math.min(SIZE, x + 7); xx++) {
          pxA(ctx, xx, y, lighten(base, 0.18), 0.5);
          pxA(ctx, xx, Math.min(SIZE - 1, y + 4), mortar, 0.45);
        }
        if (x >= 0) for (let yy = y; yy < Math.min(SIZE, y + 5); yy++) pxA(ctx, x, yy, mortar, 0.42);
      }
    }
    if (rng() > 0.6) {
      const x = 2 + Math.floor(rng() * 12);
      const y = 2 + Math.floor(rng() * 12);
      pxA(ctx, x, y, moss, 0.34);
      pxA(ctx, x + 1, y, moss, 0.22);
    }
  } else if (detail === "flower" && isFlowerBed(tileDef)) {
    paintFlowerBed(ctx, tileDef, tileX, tileY, seed);
  } else if (detail === "flower") {
    // Flower on grass
    const colors = [0xff6b9d, 0xffd93d, 0xff8fab, 0x7eb8da, 0xd4a5ff];
    const fc = colors[Math.floor(rng() * colors.length)];
    const cx = 7 + Math.floor(rng() * 3);
    const cy = 6 + Math.floor(rng() * 3);
    // Stem
    px(ctx, cx, cy + 1, 0x3d7a2a);
    px(ctx, cx, cy + 2, 0x3d7a2a);
    px(ctx, cx, cy + 3, 0x4a8a35);
    // Leaves
    px(ctx, cx - 1, cy + 2, 0x4a8a35);
    px(ctx, cx + 1, cy + 3, 0x4a8a35);
    // Petals
    px(ctx, cx, cy - 1, fc);
    px(ctx, cx - 1, cy, fc);
    px(ctx, cx + 1, cy, fc);
    px(ctx, cx, cy + 1, fc);
    // Center
    px(ctx, cx, cy, 0xffd700);
  } else if (detail === "produce") {
    // Coordinated market-display patches. The weave continues through adjacent
    // cells while seeded bins, baskets and sacks prevent one boxed-crate stamp.
    for (let y = 0; y < SIZE; y += 3) {
      const offset = (tileX * SIZE + tileY + y) % 6;
      for (let x = offset; x < SIZE; x += 6) {
        pxA(ctx, x, y, 0xffffff, 0.075);
        if (x + 1 < SIZE) pxA(ctx, x + 1, y + 1, 0x000000, 0.055);
      }
    }
    const variant = Math.abs(tileX * 5 + tileY * 7 + Math.floor(seed)) % 4;
    const wood = darken(base, 0.22);
    const woodLight = lighten(base, 0.16);
    if (variant === 0) {
      // A low woven citrus basket.
      rect(ctx, 3, 9, 10, 4, wood);
      rect(ctx, 4, 10, 8, 2, woodLight);
      rect(ctx, 2, 8, 12, 1, darken(wood, 0.12));
      for (const [x, y] of [[4, 7], [7, 6], [10, 7], [6, 9], [9, 9]]) {
        rect(ctx, x, y, 2, 2, 0xf39c12);
        px(ctx, x, y, 0xffd166);
      }
      px(ctx, 8, 5, 0x2f855a);
    } else if (variant === 1) {
      // A slatted tomato tray that reaches the cell edges like a stall run.
      rect(ctx, 0, 7, 16, 6, wood);
      rect(ctx, 0, 8, 16, 1, woodLight);
      rect(ctx, 0, 11, 16, 1, darken(wood, 0.13));
      for (const [x, y] of [[2, 6], [5, 7], [8, 6], [11, 7], [13, 6]]) {
        rect(ctx, x, y, 2, 2, 0xd9483b);
        px(ctx, x + 1, y, 0xf47a68);
        px(ctx, x, y - 1, 0x3f7d33);
      }
    } else if (variant === 2) {
      // Leafy greens in a shallow open bin.
      rect(ctx, 2, 10, 12, 3, wood);
      rect(ctx, 3, 11, 10, 1, woodLight);
      const greens = [0x287a3e, 0x3e9650, 0x69ad52];
      for (let i = 0; i < 7; i++) {
        const x = 3 + (i * 3) % 10;
        const y = 6 + (i % 3);
        const c = greens[i % greens.length];
        px(ctx, x, y, c);
        px(ctx, x - 1, y + 1, darken(c, 0.12));
        px(ctx, x + 1, y + 1, lighten(c, 0.1));
      }
    } else {
      // Paper sacks and bread add a warm non-produce silhouette.
      rect(ctx, 2, 7, 5, 6, 0xc99b63);
      rect(ctx, 3, 6, 3, 2, 0xe1bd86);
      rect(ctx, 9, 8, 5, 5, 0xb9824f);
      rect(ctx, 10, 7, 3, 2, 0xd9aa70);
      pxA(ctx, 4, 9, 0xffffff, 0.3);
      px(ctx, 11, 10, 0x7c4a2a);
      rect(ctx, 6, 5, 5, 2, 0xe4b866);
      px(ctx, 7, 5, 0xf2d28e);
    }
  } else if (detail === "rug") {
    // Continuous woven field. Motifs use world-space phase so they span cells.
    for (let py = 0; py < SIZE; py++) {
      for (let pxI = 0; pxI < SIZE; pxI++) {
        const gx = tileX * SIZE + pxI;
        const gy = tileY * SIZE + py;
        if ((gx + gy) % 7 === 0) pxA(ctx, pxI, py, 0xffd98a, 0.12);
        if ((gx - gy + 128) % 11 === 0) pxA(ctx, pxI, py, 0x4f2f22, 0.08);
      }
    }
    const motifPhase = Math.abs(tileX + tileY * 2) % 6;
    if (motifPhase === 0) {
      const motif = lighten(base, 0.3);
      for (let d = 0; d <= 4; d++) {
        pxA(ctx, 8 - d, 4 + d, motif, 0.42);
        pxA(ctx, 8 + d, 4 + d, motif, 0.42);
        pxA(ctx, 8 - d, 12 - d, motif, 0.32);
        pxA(ctx, 8 + d, 12 - d, motif, 0.32);
      }
    }
  } else if (detail === "mat") {
    // Fine world-space basket weave, with no border stamped around every cell.
    for (let py = 0; py < SIZE; py++) {
      for (let pxI = 0; pxI < SIZE; pxI++) {
        const gx = tileX * SIZE + pxI;
        const gy = tileY * SIZE + py;
        pxA(ctx, pxI, py, 0x4a7a3a, 0.08);
        if ((gx + gy) % 5 === 0) pxA(ctx, pxI, py, 0xffffff, 0.07);
        if ((gx - gy + 128) % 7 === 0) pxA(ctx, pxI, py, 0x000000, 0.055);
      }
    }
  } else if (detail === "gravel") {
    const pebbles = 7 + Math.floor(rng() * 5);
    for (let i = 0; i < pebbles; i++) {
      const dx = Math.floor(rng() * 14) + 1;
      const dy = Math.floor(rng() * 14) + 1;
      const c = rng() > 0.5 ? darken(base, 0.1) : lighten(base, 0.08);
      px(ctx, dx, dy, c);
      if (rng() > 0.5) px(ctx, dx + 1, dy, c);
      if (rng() > 0.7) pxA(ctx, dx, dy - 1, 0xffffff, 0.18);
    }
  } else if (detail === "wall") {
    // Offset masonry with top-lit mortar and occasional age marks.
    for (let py = 0; py < SIZE; py += 4) {
      const offset = (Math.floor(py / 4) % 2) * 4;
      for (let pxI = 0; pxI < SIZE; pxI++) {
        if (py % 4 === 0 || (pxI + offset) % 8 === 0) {
          pxA(ctx, pxI, py, 0x000000, 0.08, 1);
          if (py % 4 === 0 && py + 1 < SIZE) pxA(ctx, pxI, py + 1, 0xffffff, 0.045, 1);
        }
      }
    }
    if (rng() > 0.48) {
      const x = 3 + Math.floor(rng() * 10);
      const y = 2 + Math.floor(rng() * 11);
      pxA(ctx, x, y, 0x000000, 0.13);
      pxA(ctx, x + 1, y + 1, 0x000000, 0.08);
      if (rng() > 0.6) pxA(ctx, x, y + 1, 0x68834f, 0.18);
    }
  }

  const rimEligible =
    tileDef.solid &&
    !tileDef.sprite &&
    tileDef.name !== "prop footprint" &&
    !["wall", "produce", "grass", "flower"].includes(detail);
  if (rimEligible) paintSolidRim(ctx, tileDef, base, edges);

  return finishCanvas(canvas);
}

// ─── Seamless ground layer ───────────────────────────────────────────────────
// The whole walkable floor is baked into ONE canvas: field first, walkable
// overlays (paths, rugs, accents) on top with rounded pixel-stair corners,
// terrain-aware edge treatments, clustered clutter, and contact shadows baked
// around every solid. This is where the Stardew read comes from — terrains
// meet each other with real transitions instead of butting rectangles.
const FABRIC_DETAILS = new Set(["rug", "mat", "produce"]);
const ORGANIC_DETAILS = new Set([
  "grass",
  "dirt",
  "gravel",
  "stone_path",
  "sunny_plaza",
  "flower",
  "water",
]);

function transitionStyle(detail) {
  if (FABRIC_DETAILS.has(detail)) return "fabric";
  if (ORGANIC_DETAILS.has(detail)) return "organic";
  return "hard";
}

const CLUTTER_FLOWER_TINTS = [0xf8fafc, 0xffd166, 0xff8fab, 0xc084fc];

export function createGroundLayerCanvas({
  mapData,
  tiles,
  mapWidth,
  mapHeight,
  seed,
}) {
  const SIZE = 16;
  const canvas = document.createElement("canvas");
  canvas.width = mapWidth * SIZE;
  canvas.height = mapHeight * SIZE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const groundDef = tiles[0];
  if (!groundDef) return canvas;
  const macro = getMacroNoise(seed);

  const defAt = (x, y) => {
    if (x < 0 || y < 0 || x >= mapWidth || y >= mapHeight) return null;
    return tiles[mapData[y * mapWidth + x]] || null;
  };
  // What this layer paints in a cell: its own walkable terrain, plain ground
  // beneath solids and sprites, nothing (-1) for void cells.
  const rawTerrainAt = (x, y) => {
    const def = defAt(x, y);
    if (!def || def.void) return -1;
    // Liquids (ponds) are solid for collision but paint as a terrain overlay,
    // so they get organic shorelines instead of boxy solid tiles.
    if (def.liquid) return mapData[y * mapWidth + x];
    if (def.solid || def.sprite) return 0;
    return mapData[y * mapWidth + x];
  };
  // Prop footprints are collision-only cells under furniture. Visually they
  // are floor: they continue the terrain around them (a table on a rug sits
  // ON the rug) and never cast the wall-style contact shadow — the prop's own
  // soft shadow grounds it. Without this every prop sat on a pale plinth.
  const footprintAt = (x, y) => isPropFootprint(defAt(x, y));
  const footprintTerrain = new Map();
  for (let y = 0; y < mapHeight; y++) {
    for (let x = 0; x < mapWidth; x++) {
      if (!footprintAt(x, y)) continue;
      const votes = new Map();
      [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([dx, dy]) => {
        if (footprintAt(x + dx, y + dy)) return;
        const t = rawTerrainAt(x + dx, y + dy);
        if (t > 0) votes.set(t, (votes.get(t) || 0) + 1);
      });
      let best = 0;
      votes.forEach((count, terrain) => {
        if (count >= 2 && count > (votes.get(best) || 0)) best = terrain;
      });
      footprintTerrain.set(y * mapWidth + x, best);
    }
  }
  const terrainAt = (x, y) => {
    if (footprintAt(x, y)) return footprintTerrain.get(y * mapWidth + x) || 0;
    return rawTerrainAt(x, y);
  };
  const walkableAt = (x, y) => {
    const def = defAt(x, y);
    if (isPropFootprint(def)) return true;
    return !!def && !def.void && !def.solid && !def.sprite;
  };
  const blockedAt = (x, y) => {
    const def = defAt(x, y);
    if (isPropFootprint(def) || def?.liquid) return false;
    return !def || def.void || def.solid;
  };
  const fieldColor = (wx, wy) => terrainBaseColor(groundDef, seed, wx, wy);
  const setPixel = (wx, wy, hex, alpha = 1) => {
    const [r, g, b] = hexToRgb(hex);
    ctx.fillStyle =
      alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
    ctx.fillRect(wx, wy, 1, 1);
  };

  // Pass 1 — bases: field under everything paintable, overlays on top.
  for (let y = 0; y < mapHeight; y++) {
    for (let x = 0; x < mapWidth; x++) {
      const terrain = terrainAt(x, y);
      if (terrain < 0) continue;
      ctx.drawImage(
        createTileCanvas(groundDef, x, y, seed),
        x * SIZE,
        y * SIZE,
      );
      if (terrain === 0) continue;
      const overlayDef = tiles[terrain];
      if (!overlayDef) continue;
      ctx.drawImage(
        createTileCanvas(overlayDef, x, y, seed),
        x * SIZE,
        y * SIZE,
      );
    }
  }

  // Pass 2 — transitions where an overlay meets the field.
  for (let y = 0; y < mapHeight; y++) {
    for (let x = 0; x < mapWidth; x++) {
      const terrain = terrainAt(x, y);
      if (terrain <= 0) continue;
      const overlayDef = tiles[terrain];
      if (!overlayDef) continue;
      // Flower accents on organic ground are just lusher lawn with blooms —
      // outlining them would read as raised platforms.
      if (
        overlayDef.detail === "flower" &&
        ["grass", "dirt", "sunny_plaza"].includes(groundDef.detail)
      )
        continue;
      const style = transitionStyle(overlayDef.detail);
      const ox = x * SIZE;
      const oy = y * SIZE;
      const isField = (nx, ny) => terrainAt(nx, ny) === 0 && walkableAt(nx, ny);
      const up = isField(x, y - 1);
      const down = isField(x, y + 1);
      const left = isField(x - 1, y);
      const right = isField(x + 1, y);
      const overlayBase = isFlowerBed(overlayDef)
        ? FLOWER_BED_LEAVES[0]
        : terrainBaseColor(overlayDef, seed, ox + 8, oy + 8);
      const seamDark = darken(overlayBase, 0.34);
      const grassField = groundDef.detail === "grass";

      // Rounded corners: field pixels stair-stepped back over the overlay.
      const stairs =
        style === "organic" ? [4, 2, 1, 1] : style === "fabric" ? [2, 1] : [];
      const carveCorner = (cornerX, cornerY, dirX, dirY) => {
        stairs.forEach((width, row) => {
          for (let i = 0; i < width; i++) {
            const wx = cornerX + dirX * i;
            const wy = cornerY + dirY * row;
            setPixel(wx, wy, fieldColor(wx, wy));
          }
        });
        if (stairs.length > 2) {
          // one dark pixel tucked into the curve grounds it
          setPixel(cornerX + dirX, cornerY + dirY, seamDark, 0.35);
        }
      };
      if (stairs.length) {
        if (up && left) carveCorner(ox, oy, 1, 1);
        if (up && right) carveCorner(ox + SIZE - 1, oy, -1, 1);
        if (down && left) carveCorner(ox, oy + SIZE - 1, 1, -1);
        if (down && right) carveCorner(ox + SIZE - 1, oy + SIZE - 1, -1, -1);
      }

      const drawSide = (side) => {
        const horizontal = side === "up" || side === "down";
        for (let i = 0; i < SIZE; i++) {
          let sx;
          let sy;
          let inX = 0;
          let inY = 0;
          if (side === "up") {
            sx = ox + i;
            sy = oy;
            inY = 1;
          } else if (side === "down") {
            sx = ox + i;
            sy = oy + SIZE - 1;
            inY = -1;
          } else if (side === "left") {
            sx = ox;
            sy = oy + i;
            inX = 1;
          } else {
            sx = ox + SIZE - 1;
            sy = oy + i;
            inX = -1;
          }
          // One hard, opaque edge tone per style — no soft alpha lines.
          if (style === "fabric") {
            setPixel(sx, sy, darken(overlayBase, 0.28));
            setPixel(sx + inX, sy + inY, lighten(overlayBase, 0.18));
          } else if (style === "organic") {
            setPixel(sx, sy, darken(overlayBase, 0.18));
          } else {
            setPixel(sx, sy, darken(overlayBase, 0.15));
          }
        }
        if (style !== "organic") return;

        // Organic interlock: bites of field pushed into the overlay edge,
        // plus grass blades flopping over the lip when the field is grass.
        for (let s = 0; s < 3; s++) {
          const offset =
            2 +
            Math.floor(
              hash2d(x * 5 + s * 17, y * 9 + (horizontal ? 1 : 5) + (side === "down" || side === "right" ? 43 : 0), seed) *
                (SIZE - 5),
            );
          let bx;
          let by;
          let inX2 = 0;
          let inY2 = 0;
          if (side === "up") {
            bx = ox + offset;
            by = oy;
            inY2 = 1;
          } else if (side === "down") {
            bx = ox + offset;
            by = oy + SIZE - 1;
            inY2 = -1;
          } else if (side === "left") {
            bx = ox;
            by = oy + offset;
            inX2 = 1;
          } else {
            bx = ox + SIZE - 1;
            by = oy + offset;
            inX2 = -1;
          }
          setPixel(bx, by, fieldColor(bx, by));
          if (horizontal) setPixel(bx + 1, by, fieldColor(bx + 1, by));
          else setPixel(bx, by + 1, fieldColor(bx, by + 1));
          if (s % 2 === 0)
            setPixel(bx + inX2, by + inY2, fieldColor(bx, by), 0.85);
          if (grassField && s < 2) {
            const bladeDark = darken(fieldColor(bx, by), 0.2);
            const bladeLight = lighten(fieldColor(bx, by), 0.3);
            setPixel(bx - inX2, by - inY2, bladeDark);
            setPixel(bx + inX2, by + inY2, bladeLight, 0.9);
          }
        }
      };
      if (up) drawSide("up");
      if (down) drawSide("down");
      if (left) drawSide("left");
      if (right) drawSide("right");

      // Rugs and mats get a woven border band a few pixels in from their
      // outer edge — continuous across cells and mitred at inner corners —
      // so a big rug reads as one crafted piece instead of a flat fill.
      if (overlayDef.detail === "rug" || overlayDef.detail === "mat") {
        const same = (nx, ny) => terrainAt(nx, ny) === terrain;
        const eU = !same(x, y - 1);
        const eD = !same(x, y + 1);
        const eL = !same(x - 1, y);
        const eR = !same(x + 1, y);
        const cTL = !eU && !eL && !same(x - 1, y - 1);
        const cTR = !eU && !eR && !same(x + 1, y - 1);
        const cBL = !eD && !eL && !same(x - 1, y + 1);
        const cBR = !eD && !eR && !same(x + 1, y + 1);
        if (eU || eD || eL || eR || cTL || cTR || cBL || cBR) {
          const band = lighten(overlayBase, 0.3);
          const bandDark = darken(overlayBase, 0.3);
          const motif =
            overlayDef.detail === "rug" ? 0xffd98a : lighten(overlayBase, 0.45);
          for (let py = 0; py < SIZE; py++) {
            for (let pxI = 0; pxI < SIZE; pxI++) {
              const ix = SIZE - 1 - pxI;
              const iy = SIZE - 1 - py;
              let d = 99;
              if (eU) d = Math.min(d, py);
              if (eD) d = Math.min(d, iy);
              if (eL) d = Math.min(d, pxI);
              if (eR) d = Math.min(d, ix);
              if (cTL) d = Math.min(d, Math.max(pxI, py));
              if (cTR) d = Math.min(d, Math.max(ix, py));
              if (cBL) d = Math.min(d, Math.max(pxI, iy));
              if (cBR) d = Math.min(d, Math.max(ix, iy));
              const wx = ox + pxI;
              const wy = oy + py;
              if (d === 3 || d === 6) {
                setPixel(wx, wy, bandDark, 0.32);
              } else if (d === 4 || d === 5) {
                setPixel(wx, wy, band, 0.42);
                if (d === 4 && (wx + wy) % 4 === 0) setPixel(wx, wy, motif, 0.7);
              }
            }
          }
        }
      }

      // Overlay meeting a different overlay: single subtle seam.
      const seamTo = (nx, ny, sideDraw) => {
        const other = terrainAt(nx, ny);
        if (other > 0 && other !== terrain && terrain < other) sideDraw();
      };
      seamTo(x + 1, y, () => {
        for (let i = 0; i < SIZE; i++)
          setPixel(ox + SIZE - 1, oy + i, seamDark, 0.2);
      });
      seamTo(x, y + 1, () => {
        for (let i = 0; i < SIZE; i++)
          setPixel(ox + i, oy + SIZE - 1, seamDark, 0.2);
      });
    }
  }

  // Pass 3 — clustered clutter on open field cells. Clumps follow their own
  // noise channel so tufts, blooms, and pebbles gather in drifts, with calm
  // floor between them, instead of uniform confetti.
  for (let y = 0; y < mapHeight; y++) {
    for (let x = 0; x < mapWidth; x++) {
      if (terrainAt(x, y) !== 0 || !walkableAt(x, y) || footprintAt(x, y))
        continue;
      const detail = groundDef.detail;
      if (!["grass", "dirt", "gravel"].includes(detail)) continue;
      const n = macro(x * SIZE + 313, y * SIZE + 517);
      if (n < 0.56) continue;
      const cellSeed = hash2d(x, y, seed ^ 0x51ed);
      const ox = x * SIZE;
      const oy = y * SIZE;
      const spots = 1 + (n > 0.7 ? 1 : 0);
      for (let s = 0; s < spots; s++) {
        const tx = ox + 2 + Math.floor(hash2d(x * 3 + s, y * 7, seed ^ 0xabc) * 12);
        const ty = oy + 3 + Math.floor(hash2d(x * 7, y * 3 + s, seed ^ 0xdef) * 11);
        const local = fieldColor(tx, ty);
        if (detail === "grass") {
          const dark = darken(local, 0.2);
          setPixel(tx, ty, dark);
          setPixel(tx, ty - 1, darken(local, 0.12));
          setPixel(tx + 1, ty, darken(local, 0.16), 0.7);
          setPixel(tx, ty - 2, lighten(local, 0.2), 0.85);
        } else {
          const stone = s % 2 === 0 ? lighten(local, 0.14) : darken(local, 0.16);
          setPixel(tx, ty, stone);
          setPixel(tx + 1, ty, stone, 0.8);
          setPixel(tx, ty + 1, darken(local, 0.3), 0.35);
        }
      }
      if (detail === "grass" && n > 0.74 && cellSeed > 0.45) {
        const fx = ox + 4 + Math.floor(cellSeed * 8);
        const fy = oy + 4 + Math.floor(hash2d(y, x, seed ^ 0x777) * 8);
        const tint =
          CLUTTER_FLOWER_TINTS[
            Math.floor(hash2d(x + 9, y + 9, seed) * CLUTTER_FLOWER_TINTS.length)
          ];
        setPixel(fx, fy - 1, tint);
        setPixel(fx - 1, fy, tint);
        setPixel(fx + 1, fy, tint);
        setPixel(fx, fy + 1, tint);
        setPixel(fx, fy, 0xffd700);
        setPixel(fx, fy + 2, darken(fieldColor(fx, fy), 0.22));
      }
    }
  }

  // Pass 4 — contact shadow as hard bands (classic top-down light): two
  // flat rows under anything solid above, one flat column beside walls.
  for (let y = 0; y < mapHeight; y++) {
    for (let x = 0; x < mapWidth; x++) {
      if (terrainAt(x, y) < 0 || !walkableAt(x, y)) continue;
      const ox = x * SIZE;
      const oy = y * SIZE;
      ctx.fillStyle = "rgba(26, 16, 30, 0.22)";
      if (blockedAt(x, y - 1)) ctx.fillRect(ox, oy, SIZE, 2);
      ctx.fillStyle = "rgba(26, 16, 30, 0.14)";
      if (blockedAt(x - 1, y)) ctx.fillRect(ox, oy, 1, SIZE);
      if (blockedAt(x + 1, y)) ctx.fillRect(ox + SIZE - 1, oy, 1, SIZE);
    }
  }

  return canvas;
}

export function createGroundDecalCanvas(kind, seed) {
  const SIZE = 16;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const rng = mulberry32(seed * 17 + 991);

  if (kind === "grass_tuft") {
    const blade = [0x3f7f2f, 0x4d9640, 0x6bb85a];
    for (let i = 0; i < 3; i++) {
      const baseX = 5 + i * 2 + Math.floor(rng() * 2);
      const baseY = 14 - Math.floor(rng() * 2);
      px(ctx, baseX, baseY, blade[0]);
      px(ctx, baseX - 1, baseY - 1, blade[1]);
      px(ctx, baseX, baseY - 2, blade[2]);
      if (rng() > 0.5) px(ctx, baseX + 1, baseY - 1, blade[1]);
    }
    pxA(ctx, 6, 15, 0x000000, 0.15);
    pxA(ctx, 9, 15, 0x000000, 0.12);
  }

  if (kind === "flower_patch") {
    const petals = [0xff6ea8, 0xffd166, 0xc084fc, 0x7dd3fc, 0xfb7185];
    const bloomCount = 2 + Math.floor(rng() * 3);
    for (let i = 0; i < bloomCount; i++) {
      const cx = 4 + Math.floor(rng() * 8);
      const cy = 5 + Math.floor(rng() * 7);
      const p = petals[Math.floor(rng() * petals.length)];
      px(ctx, cx, cy, 0xfef08a);
      px(ctx, cx - 1, cy, p);
      px(ctx, cx + 1, cy, p);
      px(ctx, cx, cy - 1, p);
      px(ctx, cx, cy + 1, p);
      px(ctx, cx, cy + 2, 0x4a8a35);
    }
  }

  if (kind === "stones") {
    const tone = [0xcbd5e1, 0x94a3b8, 0x64748b];
    const pebbleCount = 3 + Math.floor(rng() * 5);
    for (let i = 0; i < pebbleCount; i++) {
      const x = 3 + Math.floor(rng() * 10);
      const y = 6 + Math.floor(rng() * 8);
      const c = tone[Math.floor(rng() * tone.length)];
      px(ctx, x, y, c);
      if (rng() > 0.4) px(ctx, x + 1, y, darken(c, 0.12));
    }
  }

  if (kind === "wood_scraps") {
    const woods = [0x8b5e3c, 0xa36f43, 0x6b4226];
    const pieceCount = 2 + Math.floor(rng() * 3);
    for (let i = 0; i < pieceCount; i++) {
      const x = 3 + Math.floor(rng() * 10);
      const y = 6 + Math.floor(rng() * 8);
      const w = 2 + Math.floor(rng() * 3);
      const c = woods[Math.floor(rng() * woods.length)];
      rect(ctx, x, y, w, 1, c);
      pxA(ctx, x, y + 1, 0x000000, 0.2);
    }
  }

  if (kind === "paper_bits") {
    // One dropped note (folded corner + ruled line) rather than a spray of
    // white squares — bright scattered pixels read as lint at game zoom.
    const paper = rng() > 0.5 ? 0xf3ede0 : 0xe8eef4;
    const x = 4 + Math.floor(rng() * 6);
    const y = 6 + Math.floor(rng() * 5);
    pxA(ctx, x + 1, y + 4, 0x3b2f24, 0.18);
    pxA(ctx, x + 2, y + 4, 0x3b2f24, 0.18);
    pxA(ctx, x + 3, y + 4, 0x3b2f24, 0.18);
    rect(ctx, x, y, 4, 4, paper);
    px(ctx, x + 3, y, darken(paper, 0.14));
    pxA(ctx, x + 1, y + 1, 0x6b8bb5, 0.5);
    pxA(ctx, x + 2, y + 1, 0x6b8bb5, 0.5);
    pxA(ctx, x + 1, y + 2, 0x6b8bb5, 0.35);
    if (rng() > 0.55) {
      const sx = x + 6 + Math.floor(rng() * 2);
      const sy = y + 2 + Math.floor(rng() * 3);
      pxA(ctx, sx, sy, paper, 0.8);
      pxA(ctx, sx + 1, sy, paper, 0.6);
    }
  }

  if (kind === "confetti") {
    const palette = [0xff6b6b, 0xffd166, 0x4ecdc4, 0x8ecae6, 0xc77dff];
    for (let i = 0; i < 10; i++) {
      const x = 2 + Math.floor(rng() * 12);
      const y = 3 + Math.floor(rng() * 10);
      const c = palette[Math.floor(rng() * palette.length)];
      px(ctx, x, y, c);
      if (rng() > 0.5) px(ctx, x + 1, y, darken(c, 0.12));
    }
  }

  if (kind === "leaf_litter") {
    const leaves = [0x8f6d32, 0x6b8f3a, 0xa05a2c, 0x5a7d2f];
    for (let i = 0; i < 6; i++) {
      const x = 2 + Math.floor(rng() * 11);
      const y = 5 + Math.floor(rng() * 8);
      const c = leaves[Math.floor(rng() * leaves.length)];
      px(ctx, x, y, c);
      px(ctx, x + 1, y, lighten(c, 0.08));
      if (rng() > 0.5) px(ctx, x, y + 1, darken(c, 0.12));
    }
  }

  if (kind === "floor_marks") {
    // A worn painted guide arrow / scuff instead of a dotted grid patch.
    const mark = rng() > 0.5 ? 0xf8fafc : 0xfcd34d;
    if (rng() > 0.45) {
      for (let x = 4; x <= 10; x++) pxA(ctx, x, 8, mark, x % 3 === 0 ? 0.2 : 0.42);
      pxA(ctx, 10, 7, mark, 0.4);
      pxA(ctx, 11, 8, mark, 0.42);
      pxA(ctx, 10, 9, mark, 0.4);
    } else {
      for (let i = 0; i < 4; i++) pxA(ctx, 5 + i * 2, 9 - (i % 2), 0x000000, 0.1);
      pxA(ctx, 6, 10, 0x000000, 0.07);
    }
  }

  if (kind === "book_pages") {
    const papers = [0xf8f1dc, 0xf5efe6, 0xfaf7ef];
    for (let i = 0; i < 4; i++) {
      const x = 3 + Math.floor(rng() * 9);
      const y = 5 + Math.floor(rng() * 7);
      const c = papers[Math.floor(rng() * papers.length)];
      rect(ctx, x, y, 3, 2, c);
      pxA(ctx, x + 1, y + 1, 0x8b7355, 0.28);
    }
  }

  return finishCanvas(canvas);
}

// ─── Stardew-style character sprite (32x32 with rich detail) ─────────────────
export function createCharacterCanvas(colors, direction = "down", frame = 0) {
  const SIZE = 40;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SIZE, SIZE);

  const outline = 0x1a1a2e;
  const fur = colors.fur;
  const furDark = darken(fur, 0.22);
  const furLight = lighten(fur, 0.2);
  const belly = colors.belly || lighten(fur, 0.28);
  const ear = colors.ear || darken(fur, 0.3);
  const paw = colors.paw || furDark;
  const accent = colors.accent || 0xe11d48;
  const species = colors.species || "animal";
  const isDog = species === "dog";

  const phase = frame % 6;
  const stride = phase === 1 || phase === 5 ? 1 : phase === 3 ? -1 : 0;
  const bob = phase === 2 || phase === 4 ? 1 : 0;
  const tailWag = phase % 2 === 0 ? -1 : 1;

  const draw = (x, y, c) => px(ctx, x, y + bob, c);

  const mirror = (cx, off, y, c) => {
    draw(cx - off, y, c);
    draw(cx + off - 1, y, c);
  };

  const drawHeadFront = () => {
    // ears (dog has longer floppy ears)
    const earTop = isDog ? 4 : 5;
    const earBottom = isDog ? 13 : 10;
    for (let y = earTop; y <= earBottom; y++) {
      draw(12, y, outline);
      draw(27, y, outline);
      for (let x = 13; x <= 15; x++) draw(x, y, ear);
      for (let x = 24; x <= 26; x++) draw(x, y, ear);
      if (isDog && y >= 10) {
        draw(11, y, furDark);
        draw(28, y, furDark);
      }
    }

    // head
    for (let y = 9; y <= 22; y++) {
      const w = y < 13 ? 8 : y < 19 ? 9 : 8;
      for (let x = 20 - w; x <= 19 + w; x++) {
        const edge = x === 20 - w || x === 19 + w;
        draw(x, y, edge ? outline : y < 14 ? furLight : fur);
      }
    }

    // muzzle (dog gets longer snout)
    const muzzleStart = isDog ? 15 : 16;
    const muzzleEnd = isDog ? 23 : 22;
    for (let y = muzzleStart; y <= muzzleEnd; y++) {
      for (let x = 14; x <= 25; x++) draw(x, y, belly);
    }

    // eyes + nose
    mirror(20, 4, 14, 0xffffff);
    mirror(20, 4, 15, 0x1f2937);
    draw(19, 18, 0x111827);
    draw(20, 18, 0x111827);
    draw(19, 19, 0xb45309);
    draw(20, 19, 0xb45309);
    if (isDog) {
      draw(19, 20, 0xfb7185);
      draw(20, 20, 0xfb7185);
      draw(25, 13, darken(fur, 0.28)); // face spot
    }
  };

  const drawHeadBack = () => {
    for (let y = 6; y <= 22; y++) {
      const w = y < 12 ? 8 : y < 19 ? 9 : 8;
      for (let x = 20 - w; x <= 19 + w; x++) {
        const edge = x === 20 - w || x === 19 + w;
        draw(x, y, edge ? outline : y < 12 ? furLight : furDark);
      }
    }
  };

  const drawHeadSide = (flip) => {
    const xf = (x) => (flip ? SIZE - 1 - x : x);
    for (let y = 6; y <= 22; y++) {
      const w = y < 12 ? 8 : y < 19 ? 9 : 8;
      for (let x = 11; x <= 11 + w * 2; x++) {
        const edge = x === 11 || x === 11 + w * 2;
        const muzzle = x <= 15;
        draw(xf(x), y, edge ? outline : muzzle && y > 14 ? belly : fur);
      }
    }
    draw(xf(14), 15, 0xffffff);
    draw(xf(14), 16, 0x1f2937);
    draw(xf(12), 18, 0x111827);
    draw(xf(12), 19, 0xb45309);
    if (isDog) {
      draw(xf(11), 19, 0xb45309);
      draw(xf(12), 20, 0xfb7185);
    }
  };

  const drawBody = (flip = false) => {
    const xf = (x) => (flip ? SIZE - 1 - x : x);

    for (let y = 23; y <= 33; y++) {
      const w = y < 27 ? 8 : 9;
      for (let x = 20 - w; x <= 19 + w; x++) {
        const edge = x === 20 - w || x === 19 + w;
        draw(xf(x), y, edge ? outline : y < 28 ? fur : furDark);
      }
    }

    // belly patch
    for (let y = 27; y <= 33; y++) {
      for (let x = 16; x <= 23; x++) draw(xf(x), y, belly);
    }

    // scarf/collar
    for (let x = 13; x <= 26; x++) draw(xf(x), 24, accent);
    draw(xf(19), 24, lighten(accent, 0.2));

    // tail (dog tail thicker with tip)
    const tailX = flip ? 10 : 29;
    draw(tailX + tailWag, 28, outline);
    draw(tailX + tailWag, 29, furDark);
    draw(tailX + tailWag, 30, furDark);
    if (isDog) {
      draw(tailX + tailWag + (flip ? -1 : 1), 29, fur);
      draw(tailX + tailWag + (flip ? -1 : 1), 30, furLight);
    }
  };

  const drawPaws = (flip = false) => {
    const xf = (x) => (flip ? SIZE - 1 - x : x);
    const leftOffset = stride;
    const rightOffset = -stride;

    for (let y = 34; y <= 38; y++) {
      for (let x = 14 + leftOffset; x <= 17 + leftOffset; x++)
        draw(xf(x), y, y > 36 ? paw : furDark);
      for (let x = 22 + rightOffset; x <= 25 + rightOffset; x++)
        draw(xf(x), y, y > 36 ? paw : furDark);
      draw(xf(13 + leftOffset), y, outline);
      draw(xf(26 + rightOffset), y, outline);
    }
  };

  if (direction === "up") {
    drawHeadBack();
    drawBody();
    drawPaws();
  } else if (direction === "left") {
    drawHeadSide(false);
    drawBody(false);
    drawPaws(false);
  } else if (direction === "right") {
    drawHeadSide(true);
    drawBody(true);
    drawPaws(true);
  } else {
    drawHeadFront();
    drawBody();
    drawPaws();
  }

  for (let x = 13; x <= 26; x++) {
    pxA(ctx, x, 39, 0x000000, 0.16);
  }

  return finishCanvas(canvas);
}

// ─── Sprite textures for map objects ─────────────────────────────────────────
export function createSpriteCanvas(type, seed) {
  const rng = mulberry32(seed);
  if (GRID_PROP_PAINTERS[type]) return createGridPropCanvas(type, rng);

  if (type === "tree") return createTreeSprite(rng);
  if (type === "house") return createHouseSprite();
  if (type === "building") return createBuildingSprite();
  if (type === "pavilion") return createPavilionSprite();
  if (type === "greenhouse") return createGreenhouseSprite();
  if (type === "doorway") return createDoorwaySprite();
  if (type === "fence") return createFenceSprite();
  if (type === "fountain") return createFountainSprite();
  if (type === "column") return createColumnSprite();
  if (type === "chest") return createChestSprite();
  if (type === "rock") return createRockSprite(rng);
  if (type === "bed") return createBedSprite(rng);
  if (type === "fireplace") return createFireplaceSprite();
  return null;
}

function createTreeSprite(rng) {
  const SIZE = 32;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SIZE, SIZE);

  const S = 1;
  const trunkC = 0x6b4226;
  const trunkD = 0x4a2e1a;
  const trunkL = 0x8b5a3a;

  // Trunk with bark texture
  for (let y = 20; y <= 31; y++) {
    for (let x = 13; x <= 18; x++) {
      const c = x <= 14 ? trunkD : x >= 17 ? trunkL : trunkC;
      px(ctx, x, y, c, S);
    }
    // Bark detail
    if (y % 3 === 0) {
      px(ctx, 15, y, trunkD, S);
      px(ctx, 16, y, trunkL, S);
    }
  }
  // Trunk outline
  for (let y = 20; y <= 31; y++) {
    px(ctx, 12, y, 0x1a1a2e, S);
    px(ctx, 19, y, 0x1a1a2e, S);
  }

  // Canopy - layered, varied greens (Stardew style)
  const leafColors = [0x2d6b2d, 0x3a8a3a, 0x4a9e4a, 0x2a5e2a, 0x358535];
  const layers = [
    { y: 3, xStart: 10, xEnd: 21 },
    { y: 4, xStart: 8, xEnd: 23 },
    { y: 5, xStart: 6, xEnd: 25 },
    { y: 6, xStart: 5, xEnd: 26 },
    { y: 7, xStart: 4, xEnd: 27 },
    { y: 8, xStart: 3, xEnd: 28 },
    { y: 9, xStart: 3, xEnd: 28 },
    { y: 10, xStart: 4, xEnd: 27 },
    { y: 11, xStart: 4, xEnd: 27 },
    { y: 12, xStart: 5, xEnd: 26 },
    { y: 13, xStart: 5, xEnd: 26 },
    { y: 14, xStart: 6, xEnd: 25 },
    { y: 15, xStart: 7, xEnd: 24 },
    { y: 16, xStart: 8, xEnd: 23 },
    { y: 17, xStart: 9, xEnd: 22 },
    { y: 18, xStart: 10, xEnd: 21 },
    { y: 19, xStart: 11, xEnd: 20 },
  ];

  layers.forEach(({ y, xStart, xEnd }) => {
    for (let x = xStart; x <= xEnd; x++) {
      const cIdx = Math.floor(rng() * leafColors.length);
      let c = leafColors[cIdx];
      // Light on top, dark on bottom
      if (y <= 8) c = lighten(c, 0.1);
      if (y >= 16) c = darken(c, 0.15);
      // Left side darker, right lighter
      if (x <= xStart + 2) c = darken(c, 0.1);
      if (x >= xEnd - 2) c = lighten(c, 0.05);
      px(ctx, x, y, c, S);
    }
    // Outline
    px(ctx, xStart - 1, y, 0x1a3a1a, S);
    px(ctx, xEnd + 1, y, 0x1a3a1a, S);
  });
  // Top outline
  for (let x = 10; x <= 21; x++) px(ctx, x, 2, 0x1a3a1a, S);

  // Highlights (light spots)
  for (let i = 0; i < 8; i++) {
    const hx = 7 + Math.floor(rng() * 18);
    const hy = 5 + Math.floor(rng() * 10);
    pxA(ctx, hx, hy, 0x8bdd6b, 0.4, S);
  }

  // Shadow at base
  for (let x = 10; x <= 21; x++) {
    pxA(ctx, x, 31, 0x000000, 0.15, S);
  }

  return finishCanvas(canvas);
}

function createHouseSprite() {
  const SIZE = 48;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SIZE, SIZE);

  const S = 1;
  const wallC = 0xd4a574;
  const wallD = darken(wallC, 0.15);
  const roofC = 0x8b3a3a;
  const roofD = darken(roofC, 0.2);
  const roofL = lighten(roofC, 0.15);

  // ── Roof ──
  for (let y = 0; y < 18; y++) {
    const halfW = Math.floor(y * 1.3) + 4;
    for (let x = 24 - halfW; x <= 24 + halfW; x++) {
      if (x < 0 || x >= SIZE) continue;
      const c = x < 24 - halfW + 3 ? roofD : x > 24 + halfW - 3 ? roofL : roofC;
      px(ctx, x, y, c, S);
    }
    // Shingle lines
    if (y % 3 === 0 && y > 2) {
      for (let x = 24 - halfW; x <= 24 + halfW; x++) {
        if (x >= 0 && x < SIZE) pxA(ctx, x, y, 0x000000, 0.1, S);
      }
    }
  }

  // ── Walls ──
  for (let y = 18; y < 44; y++) {
    for (let x = 6; x < 42; x++) {
      const c = x < 10 ? wallD : x > 38 ? wallD : y > 40 ? wallD : wallC;
      px(ctx, x, y, c, S);
    }
    // Outline
    px(ctx, 5, y, 0x1a1a2e, S);
    px(ctx, 42, y, 0x1a1a2e, S);
  }

  // ── Door ──
  for (let y = 30; y < 44; y++) {
    for (let x = 19; x < 29; x++) {
      px(ctx, x, y, y < 32 ? 0x6b4226 : 0x5c3317, S);
    }
  }
  // Door knob
  px(ctx, 26, 37, 0xffd700, S);
  px(ctx, 26, 38, 0xdaa520, S);
  // Door frame
  for (let y = 29; y < 44; y++) {
    px(ctx, 18, y, 0x8b6e50, S);
    px(ctx, 29, y, 0x8b6e50, S);
  }

  // ── Windows ──
  const winColor = 0x87ceeb;
  const winFrame = 0x8b6e50;
  // Left window
  for (let y = 22; y < 29; y++) {
    for (let x = 10; x < 17; x++) {
      px(ctx, x, y, winColor, S);
    }
  }
  px(ctx, 13, 22, winFrame, S);
  px(ctx, 13, 23, winFrame, S);
  px(ctx, 13, 24, winFrame, S);
  px(ctx, 13, 25, winFrame, S);
  px(ctx, 13, 26, winFrame, S);
  px(ctx, 13, 27, winFrame, S);
  px(ctx, 13, 28, winFrame, S);
  for (let x = 10; x < 17; x++) {
    px(ctx, x, 25, winFrame, S);
    px(ctx, x, 21, winFrame, S);
    px(ctx, x, 29, winFrame, S);
  }
  // Curtain hint
  pxA(ctx, 10, 22, 0xffffff, 0.3, S);
  pxA(ctx, 11, 22, 0xffffff, 0.2, S);

  // Right window
  for (let y = 22; y < 29; y++) {
    for (let x = 31; x < 38; x++) {
      px(ctx, x, y, winColor, S);
    }
  }
  px(ctx, 34, 22, winFrame, S);
  px(ctx, 34, 23, winFrame, S);
  px(ctx, 34, 24, winFrame, S);
  px(ctx, 34, 25, winFrame, S);
  px(ctx, 34, 26, winFrame, S);
  px(ctx, 34, 27, winFrame, S);
  px(ctx, 34, 28, winFrame, S);
  for (let x = 31; x < 38; x++) {
    px(ctx, x, 25, winFrame, S);
    px(ctx, x, 21, winFrame, S);
    px(ctx, x, 29, winFrame, S);
  }

  // Shadow
  for (let x = 6; x < 42; x++) {
    pxA(ctx, x, 44, 0x000000, 0.15, S);
    pxA(ctx, x, 45, 0x000000, 0.08, S);
  }

  return finishCanvas(canvas);
}

function createBuildingSprite() {
  const SIZE = 48;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SIZE, SIZE);

  const wall = 0xb8c4d4;
  const wallD = darken(wall, 0.18);
  const wallL = lighten(wall, 0.12);
  const trim = 0x415a77;
  const glass = 0x87c8f2;
  const awning = 0xc75b39;

  rect(ctx, 7, 10, 34, 32, wall);
  rect(ctx, 7, 10, 34, 2, wallL);
  rect(ctx, 7, 40, 34, 2, wallD);
  rect(ctx, 5, 8, 38, 3, trim);
  rect(ctx, 8, 17, 32, 4, awning);
  rect(ctx, 9, 20, 30, 2, darken(awning, 0.18));

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const x = 11 + col * 10;
      const y = 13 + row * 10;
      rect(ctx, x, y, 7, 5, glass);
      rect(ctx, x, y, 7, 1, lighten(glass, 0.15));
      rect(ctx, x, y + 4, 7, 1, darken(glass, 0.15));
      rect(ctx, x + 3, y, 1, 5, 0xf1f5f9);
    }
  }

  rect(ctx, 19, 26, 10, 14, 0x4b5563);
  rect(ctx, 20, 27, 8, 12, 0x111827);
  rect(ctx, 21, 28, 6, 10, 0x1f2937);
  rect(ctx, 25, 31, 1, 2, 0xfbbf24);

  rect(ctx, 11, 26, 5, 10, wallD);
  rect(ctx, 32, 26, 5, 10, wallD);
  rect(ctx, 13, 28, 1, 6, wallL);
  rect(ctx, 34, 28, 1, 6, wallL);

  rect(ctx, 10, 43, 28, 2, 0x000000);
  return finishCanvas(canvas);
}

function createPavilionSprite() {
  const SIZE = 40;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SIZE, SIZE);

  const roof = 0x8b3a3a;
  const roofL = lighten(roof, 0.14);
  const roofD = darken(roof, 0.18);
  const wood = 0x8b6e50;
  const woodD = darken(wood, 0.2);
  const floor = 0xd4b483;

  for (let y = 4; y < 15; y++) {
    const half = Math.floor((y - 4) * 1.3) + 5;
    rect(ctx, 20 - half, y, half * 2, 1, roof);
    rect(ctx, 20 - half, y, 2, 1, roofD);
    rect(ctx, 20 + half - 2, y, 2, 1, roofL);
  }

  rect(ctx, 7, 15, 26, 3, roofD);
  rect(ctx, 10, 18, 2, 14, woodD);
  rect(ctx, 28, 18, 2, 14, woodD);
  rect(ctx, 14, 20, 2, 12, wood);
  rect(ctx, 24, 20, 2, 12, wood);
  rect(ctx, 11, 31, 18, 4, floor);
  rect(ctx, 11, 34, 18, 1, darken(floor, 0.16));
  rect(ctx, 8, 35, 24, 2, 0x000000);

  return finishCanvas(canvas);
}

function createGreenhouseSprite() {
  const SIZE = 44;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SIZE, SIZE);

  const glass = 0xa7f3d0;
  const glassL = lighten(glass, 0.16);
  const frame = 0x4b6b5a;
  const frameL = lighten(frame, 0.1);
  const soil = 0x755532;

  for (let y = 4; y < 14; y++) {
    const half = Math.floor((y - 4) * 1.1) + 4;
    rect(ctx, 22 - half, y, half * 2, 1, frame);
    rect(ctx, 22 - half + 1, y + 1, half * 2 - 2, 1, glassL);
  }

  rect(ctx, 9, 14, 26, 20, glass);
  rect(ctx, 9, 14, 26, 1, frameL);
  rect(ctx, 9, 33, 26, 1, frame);
  for (let x = 9; x <= 35; x += 6) rect(ctx, x, 14, 1, 20, frame);
  for (let y = 18; y <= 30; y += 6) rect(ctx, 9, y, 26, 1, frame);
  rect(ctx, 18, 22, 8, 12, frame);
  rect(ctx, 19, 23, 6, 10, 0xe6fffa);
  rect(ctx, 12, 34, 20, 3, soil);
  rect(ctx, 13, 31, 4, 3, 0x16a34a);
  rect(ctx, 26, 30, 4, 4, 0x22c55e);
  rect(ctx, 8, 37, 28, 2, 0x000000);

  return finishCanvas(canvas);
}

function createDoorwaySprite() {
  const SIZE = 40;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SIZE, SIZE);

  const trim = 0x71829a;
  const trimL = lighten(trim, 0.18);
  const trimD = darken(trim, 0.2);
  const plaque = 0xf5efe4;
  const plaqueD = darken(plaque, 0.12);
  const opening = 0x1e293b;
  const openingL = lighten(opening, 0.12);
  const step = 0xaa7b4f;
  const stepL = lighten(step, 0.12);
  const shadow = 0x000000;

  rect(ctx, 13, 3, 14, 4, plaque);
  rect(ctx, 14, 4, 12, 2, plaqueD);
  rect(ctx, 11, 7, 18, 3, trimL);
  rect(ctx, 8, 10, 4, 22, trim);
  rect(ctx, 28, 10, 4, 22, trim);
  rect(ctx, 12, 10, 16, 3, trimL);
  rect(ctx, 12, 13, 16, 18, opening);
  rect(ctx, 14, 15, 12, 2, openingL);
  rect(ctx, 14, 19, 12, 1, lighten(opening, 0.22));
  rect(ctx, 10, 31, 20, 3, stepL);
  rect(ctx, 10, 33, 20, 2, step);
  rect(ctx, 9, 35, 22, 1, trimD);
  rect(ctx, 10, 36, 20, 2, shadow);

  rect(ctx, 6, 12, 2, 18, trimD);
  rect(ctx, 32, 12, 2, 18, trimD);
  rect(ctx, 12, 8, 16, 1, trimD);

  rect(ctx, 17, 23, 6, 5, 0xe2e8f0);
  rect(ctx, 18, 24, 4, 3, 0x94a3b8);
  rect(ctx, 16, 29, 8, 1, 0xf8fafc);

  return finishCanvas(canvas);
}

function createFenceSprite() {
  const SIZE = 16;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SIZE, SIZE);

  const wood = 0x8b7355;
  const woodD = darken(wood, 0.2);
  const woodL = lighten(wood, 0.15);

  // Vertical posts
  for (let y = 2; y <= 14; y++) {
    px(ctx, 2, y, woodD);
    px(ctx, 3, y, wood);
    px(ctx, 4, y, woodL);
    px(ctx, 11, y, woodD);
    px(ctx, 12, y, wood);
    px(ctx, 13, y, woodL);
  }
  // Horizontal rails
  for (let x = 2; x <= 13; x++) {
    px(ctx, x, 5, woodD);
    px(ctx, x, 6, wood);
    px(ctx, x, 10, woodD);
    px(ctx, x, 11, wood);
  }
  // Post caps
  px(ctx, 2, 1, woodL);
  px(ctx, 3, 1, woodL);
  px(ctx, 4, 1, woodL);
  px(ctx, 11, 1, woodL);
  px(ctx, 12, 1, woodL);
  px(ctx, 13, 1, woodL);

  return finishCanvas(canvas);
}




















function createFountainSprite() {
  const SIZE = 32;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SIZE, SIZE);

  const stone = 0x8899aa;
  const stoneD = darken(stone, 0.2);
  const water = 0x4a9ad5;

  // Base pool
  for (let y = 22; y <= 30; y++) {
    const halfW = 12 - Math.abs(y - 26);
    for (let x = 16 - halfW; x <= 16 + halfW; x++) {
      px(ctx, x, y, y === 22 || y === 30 ? stoneD : stone);
    }
  }
  // Water in pool
  for (let y = 24; y <= 28; y++) {
    const halfW = 10 - Math.abs(y - 26);
    for (let x = 16 - halfW; x <= 16 + halfW; x++) {
      px(ctx, x, y, water);
    }
  }
  // Pillar
  for (let y = 6; y <= 22; y++) {
    for (let x = 14; x <= 17; x++) px(ctx, x, y, y < 10 ? stoneD : stone);
  }
  // Top bowl
  for (let x = 11; x <= 20; x++) px(ctx, x, 5, stone);
  for (let x = 12; x <= 19; x++) px(ctx, x, 6, water);
  // Water spray
  px(ctx, 15, 2, lighten(water, 0.4));
  px(ctx, 16, 2, lighten(water, 0.4));
  px(ctx, 15, 1, lighten(water, 0.6));
  px(ctx, 16, 1, lighten(water, 0.6));
  px(ctx, 14, 3, lighten(water, 0.3));
  px(ctx, 17, 3, lighten(water, 0.3));

  return finishCanvas(canvas);
}

// Hall pillar: plinth, fluted shaft and capital, lit from the upper left.
// 16×28 so it stands ~1.75 tiles tall over its collision cell.
function createColumnSprite() {
  const W = 16;
  const H = 28;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const stone = 0xe6dfd0;
  const light = 0xf7f3ea;
  const mid = 0xcfc5b0;
  const dark = 0xa89a7f;
  const outline = 0x6b604e;
  // capital (abacus + echinus)
  rect(ctx, 0, 0, 16, 1, outline);
  rect(ctx, 0, 1, 16, 2, light);
  rect(ctx, 0, 3, 16, 1, dark);
  rect(ctx, 2, 4, 12, 2, stone);
  rect(ctx, 2, 6, 12, 1, mid);
  px(ctx, 0, 1, outline);
  px(ctx, 15, 1, outline);
  px(ctx, 0, 2, outline);
  px(ctx, 15, 2, outline);
  px(ctx, 1, 4, outline);
  px(ctx, 14, 4, outline);
  px(ctx, 1, 5, outline);
  px(ctx, 14, 5, outline);
  // fluted shaft
  for (let y = 7; y < 22; y++) {
    px(ctx, 2, y, outline);
    px(ctx, 13, y, outline);
    for (let x = 3; x <= 12; x++) {
      let c = stone;
      if (x <= 4) c = light;
      else if (x >= 11) c = dark;
      else if (x === 7 || x === 10) c = mid;
      px(ctx, x, y, c);
    }
  }
  for (let x = 3; x <= 12; x++) pxA(ctx, x, 7, 0x000000, 0.12);
  // plinth
  rect(ctx, 1, 22, 14, 1, light);
  rect(ctx, 1, 23, 14, 2, stone);
  rect(ctx, 0, 25, 16, 2, mid);
  rect(ctx, 0, 27, 16, 1, outline);
  for (let y = 22; y < 25; y++) {
    px(ctx, 0, y, outline);
    px(ctx, 15, y, outline);
  }
  for (let x = 1; x <= 14; x++) pxA(ctx, x, 26, 0x000000, 0.12);
  pxA(ctx, 13, 23, 0x000000, 0.15);
  pxA(ctx, 14, 23, 0x000000, 0.15);
  return finishCanvas(canvas);
}

function newSpriteCanvas(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

// Treasure chest: banded wood, brass lock, lid seam. 16×14.
function createChestSprite() {
  const { canvas, ctx } = newSpriteCanvas(16, 14);
  const wood = 0x9a5f2e;
  const woodL = lighten(wood, 0.18);
  const woodD = darken(wood, 0.3);
  const band = 0xd9a72e;
  const outline = 0x3b2414;
  rect(ctx, 1, 1, 14, 12, outline);
  rect(ctx, 2, 2, 12, 4, woodL);
  rect(ctx, 2, 6, 12, 6, wood);
  rect(ctx, 2, 6, 12, 1, woodD);
  rect(ctx, 2, 11, 12, 1, woodD);
  rect(ctx, 4, 2, 2, 10, band);
  rect(ctx, 10, 2, 2, 10, band);
  rect(ctx, 7, 5, 2, 3, 0xf2d06b);
  px(ctx, 7, 7, outline);
  px(ctx, 3, 2, 0xffffff);
  rect(ctx, 2, 13, 12, 1, 0x000000);
  return finishCanvas(canvas);
}

// Mossy boulder. 16×12.
function createRockSprite(rng) {
  const { canvas, ctx } = newSpriteCanvas(16, 12);
  const stone = 0x8d929b;
  const rows = [[5, 10], [3, 12], [2, 13], [1, 14], [1, 14], [1, 14], [2, 14], [2, 13], [3, 12]];
  rows.forEach(([a, b], i) => {
    const y = 2 + i;
    px(ctx, a - 1, y, 0x3f434b);
    px(ctx, b + 1, y, 0x3f434b);
    for (let x = a; x <= b; x++) {
      let c = stone;
      if (i < 3 && x < 9) c = lighten(stone, 0.22);
      if (i > 5 || x > 11) c = darken(stone, 0.22);
      px(ctx, x, y, c);
    }
  });
  rect(ctx, 5, 1, 6, 1, 0x3f434b);
  rect(ctx, 3, 11, 10, 1, 0x3f434b);
  if (rng() > 0.4) {
    px(ctx, 4, 3, 0x6aa84f);
    px(ctx, 5, 3, 0x6aa84f);
    px(ctx, 6, 2, 0x86c06a);
  }
  px(ctx, 9, 6, darken(stone, 0.3));
  px(ctx, 10, 7, darken(stone, 0.3));
  return finishCanvas(canvas);
}

// Single bed seen from above: headboard, pillow, folded quilt. 16×22.
function createBedSprite(rng) {
  const { canvas, ctx } = newSpriteCanvas(16, 22);
  const quilts = [0x4a7abc, 0xc75b45, 0x6a9a5b, 0xb5779f];
  const quilt = quilts[Math.floor(rng() * quilts.length)];
  const frame = 0x7a4a26;
  rect(ctx, 1, 0, 14, 4, frame);
  rect(ctx, 2, 1, 12, 1, lighten(frame, 0.2));
  rect(ctx, 1, 4, 14, 17, darken(frame, 0.25));
  rect(ctx, 2, 4, 12, 16, 0xf3ede0);
  rect(ctx, 4, 5, 8, 4, 0xffffff);
  rect(ctx, 4, 8, 8, 1, 0xd9d2c3);
  rect(ctx, 2, 10, 12, 10, quilt);
  rect(ctx, 2, 10, 12, 2, lighten(quilt, 0.25));
  for (let y = 13; y < 20; y += 3) rect(ctx, 2, y, 12, 1, darken(quilt, 0.15));
  rect(ctx, 1, 20, 14, 2, frame);
  return finishCanvas(canvas);
}

// Stone hearth with mantel; the loader animates flames over the firebox
// (firebox spans x 5..10, y 9..15). 16×20.
function createFireplaceSprite() {
  const { canvas, ctx } = newSpriteCanvas(16, 20);
  const stone = 0x9a8f84;
  rect(ctx, 0, 3, 16, 17, darken(stone, 0.35));
  for (let y = 4; y < 19; y++) {
    for (let x = 1; x < 15; x++) {
      const brick = ((y >> 1) + (x >> 2)) % 2 === 0;
      px(ctx, x, y, brick ? stone : darken(stone, 0.1));
    }
  }
  rect(ctx, 0, 2, 16, 2, 0x6b4226);
  rect(ctx, 0, 2, 16, 1, 0x8a5a33);
  px(ctx, 3, 1, 0xd9a72e);
  px(ctx, 12, 1, 0x6a9a5b);
  px(ctx, 12, 0, 0x86c06a);
  rect(ctx, 4, 8, 8, 9, 0x2a1f1a);
  rect(ctx, 5, 9, 6, 7, 0x1a1210);
  rect(ctx, 5, 15, 6, 1, 0x5a3a22);
  rect(ctx, 0, 19, 16, 1, 0x000000);
  return finishCanvas(canvas);
}

// ─── NPC indicator ───────────────────────────────────────────────────────────
export function createNPCIndicatorCanvas() {
  // 12×12 world-texel speech bubble with "!", drawn natively at texel size
  // so it sits on the same pixel grid as everything else.
  const SIZE = 12;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const outline = 0x241a2a;
  const bubble = [[3, 8], [2, 9], [1, 10], [1, 10], [1, 10], [1, 10], [1, 10], [2, 9], [3, 8]];
  bubble.forEach(([x0, x1], y) => {
    px(ctx, x0 - 1, y + 1, outline);
    px(ctx, x1 + 1, y + 1, outline);
    rect(ctx, x0, y + 1, x1 - x0 + 1, 1, 0xffffff);
  });
  rect(ctx, 3, 0, 6, 1, outline);
  rect(ctx, 3, 10, 2, 1, 0xffffff);
  px(ctx, 2, 10, outline);
  px(ctx, 5, 10, outline);
  px(ctx, 3, 11, outline);
  px(ctx, 4, 11, outline);
  rect(ctx, 5, 10, 4, 1, outline);
  rect(ctx, 5, 2, 2, 4, 0xf59e0b);
  rect(ctx, 5, 7, 2, 2, 0xf59e0b);
  px(ctx, 5, 2, 0xffc857);
  return finishCanvas(canvas);
}

// ─── NPC appearance presets ──────────────────────────────────────────────────
export const NPC_PRESETS = [
  {
    species: "fox",
    fur: 0xf59e0b,
    belly: 0xfde68a,
    ear: 0xb45309,
    paw: 0x92400e,
    accent: 0xef4444,
  }, // fox
  {
    species: "wolf",
    fur: 0x9ca3af,
    belly: 0xe5e7eb,
    ear: 0x4b5563,
    paw: 0x6b7280,
    accent: 0x2563eb,
  }, // wolf
  {
    species: "cat",
    fur: 0x111827,
    belly: 0xd1d5db,
    ear: 0x1f2937,
    paw: 0x374151,
    accent: 0x22c55e,
  }, // cat
  {
    species: "bear",
    fur: 0xc08457,
    belly: 0xfde68a,
    ear: 0x92400e,
    paw: 0x78350f,
    accent: 0x8b5cf6,
  }, // bear cub
  {
    species: "bunny",
    fur: 0xec4899,
    belly: 0xfce7f3,
    ear: 0xbe185d,
    paw: 0xdb2777,
    accent: 0xf59e0b,
  }, // bunny
  {
    species: "otter",
    fur: 0x14b8a6,
    belly: 0xccfbf1,
    ear: 0x0f766e,
    paw: 0x115e59,
    accent: 0xe11d48,
  }, // fantasy pet
];

export const PLAYER_COLORS = {
  species: "dog",
  fur: 0xd97706,
  belly: 0xfef3c7,
  ear: 0x92400e,
  paw: 0x78350f,
  accent: 0x2563eb,
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
function clamp(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}
