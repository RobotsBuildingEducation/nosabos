// Furniture and props drawn on the WORLD pixel grid (16 texels per tile), at
// their real size, with the same dark outline and upper-left lighting as the
// NPCs. They render at canvas.width/16 × canvas.height/16 tiles with square
// pixels — the old props were 16×16 drawings stretched to odd aspect ratios.
// Three.js-free: shared by the game (via pixelArt.js) and the loader.

export const PROP_TEXELS_PER_TILE = 16;
const OUTLINE = 0x241a2a;

function rgb(hex) {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}
function mixInt(hex, target, amt) {
  const [r, g, b] = rgb(hex);
  const [tr, tg, tb] = rgb(target);
  return (
    (Math.round(r + (tr - r) * amt) << 16) |
    (Math.round(g + (tg - g) * amt) << 8) |
    Math.round(b + (tb - b) * amt)
  );
}
const lo = (hex, a = 0.24) => mixInt(hex, 0x281846, a);
const hi = (hex, a = 0.22) => mixInt(hex, 0xfff8e1, a);
export function propTones(base) {
  return { hi: hi(base), base, lo: lo(base), lo2: lo(base, 0.45), hi2: hi(base, 0.45) };
}

function css(hex) {
  const [r, g, b] = rgb(hex);
  return `rgb(${r},${g},${b})`;
}

function makeProp(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  const R = (c, x, y, ww = 1, hh = 1) => {
    if (c == null || ww <= 0 || hh <= 0) return;
    ctx.fillStyle = css(c);
    ctx.fillRect(x, y, ww, hh);
  };
  const A = (c, a, x, y, ww = 1, hh = 1) => {
    const [r, g, b] = rgb(c);
    ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
    ctx.fillRect(x, y, ww, hh);
  };
  const block = (t, x, y, ww, hh, { top = true, left = true, right = true, bottom = true } = {}) => {
    R(t.base, x, y, ww, hh);
    if (top && hh > 1) R(t.hi, x, y, ww, 1);
    if (left && ww > 2) R(t.hi, x, y + (top ? 1 : 0), 1, hh - (top ? 1 : 0));
    if (right && ww > 1) R(t.lo, x + ww - 1, y, 1, hh);
    if (bottom && hh > 2) R(t.lo, x, y + hh - 1, ww, 1);
  };
  const rows = (c, oy, spans) => spans.forEach(([a, b], i) => R(c, a, oy + i, b - a + 1, 1));
  return { canvas, ctx, R, A, block, rows };
}

// Dark silhouette outline from alpha (same as NPCs), then a soft contact
// shadow strip under the base so props sit on the floor.
function finish(p, { shadow = true } = {}) {
  const { canvas, ctx } = p;
  const { width: w, height: h } = canvas;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 100;
  const marks = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 0) continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) marks.push((y * w + x) * 4);
    }
  }
  const [r, g, b] = rgb(OUTLINE);
  marks.forEach((i) => {
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
    d[i + 3] = 255;
  });
  ctx.putImageData(img, 0, 0);
  if (shadow) {
    // darken transparent pixels in the bottom two rows just outside the base
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "rgba(20,12,24,0.22)";
    ctx.fillRect(1, h - 2, w - 2, 2);
    ctx.globalCompositeOperation = "source-over";
  }
  return canvas;
}

const WOOD = propTones(0xa0683a);
const WOOD_DARK = propTones(0x6e4428);
const METAL = propTones(0xb9c3cc);
const WHITE = propTones(0xf2efe8);

// ─── Kitchen / market ────────────────────────────────────────────────────────
function counter(rng) {
  const p = makeProp(28, 22);
  const top = propTones(0xd8c3a0);
  // body
  p.block(WOOD, 1, 9, 26, 12);
  for (let x = 2; x < 26; x += 8) {
    p.R(WOOD.lo, x + 7, 10, 1, 10);
    p.R(WOOD.hi2, x + 1, 11, 5, 1);
    p.R(WOOD.lo2, x + 3, 15, 2, 1);
  }
  p.R(WOOD.lo2, 1, 20, 26, 1);
  // worktop slab
  p.block(top, 0, 6, 28, 4);
  p.R(top.hi2, 1, 6, 20, 1);
  // goods on top
  const goods = Math.floor(rng() * 3);
  if (goods === 0) {
    // fruit basket + bread
    p.block(WOOD_DARK, 3, 3, 8, 3);
    [[4, 1, 0xd9483b], [6, 1, 0xf39c12], [8, 1, 0xd9483b], [5, 0, 0x6fbf4a], [7, 0, 0xf39c12]].forEach(([x, y, c]) => {
      p.R(c, x, y + 1, 2, 2);
      p.R(hi(c, 0.4), x, y + 1, 1, 1);
    });
    p.block(propTones(0xd9a35a), 16, 3, 7, 3);
    p.R(0xf2cf8c, 17, 3, 2, 1);
    p.R(0xf2cf8c, 20, 3, 2, 1);
  } else if (goods === 1) {
    // jars and a scale
    [[3, 0xe36f5a], [7, 0xf2c14e], [11, 0x7cb86a]].forEach(([x, c]) => {
      p.block(propTones(0xdfeef2), x, 2, 3, 4);
      p.R(c, x, 4, 3, 2);
      p.R(0x8a5a33, x, 1, 3, 1);
    });
    p.block(METAL, 18, 3, 7, 3);
    p.R(METAL.hi2, 19, 2, 5, 1);
  } else {
    // cutting board + greens
    p.block(propTones(0xc99a5e), 4, 4, 10, 2);
    [[5, 0x3e9650], [7, 0x69ad52], [9, 0x3e9650], [11, 0x287a3e]].forEach(([x, c]) => p.R(c, x, 2, 2, 2));
    p.block(WHITE, 18, 3, 6, 3);
    p.R(0xd9483b, 19, 3, 2, 1);
  }
  return finish(p);
}

function register() {
  const p = makeProp(14, 16);
  const body = propTones(0x4a5568);
  p.block(WOOD, 0, 9, 14, 6);
  p.block(body, 2, 4, 10, 6);
  p.block(propTones(0x2d3748), 3, 0, 8, 4);
  p.R(0x67e8a6, 4, 1, 6, 2);
  p.R(0xc6f6d5, 4, 1, 2, 1);
  for (let y = 5; y < 9; y += 2) for (let x = 3; x < 11; x += 2) p.R(0xe2e8f0, x, y, 1, 1);
  p.block(propTones(0x2d3748), 2, 10, 10, 2);
  p.R(0xf2c14e, 6, 10, 2, 1);
  return finish(p);
}

function shelf(rng) {
  const p = makeProp(18, 26);
  p.block(WOOD_DARK, 0, 0, 18, 25);
  p.R(WOOD_DARK.lo2, 2, 2, 14, 22);
  const goods = [0xd9483b, 0xf39c12, 0x6fbf4a, 0xf2c14e, 0x7aa7d9, 0xe58fb0, 0xc0843c];
  for (let s = 0; s < 3; s++) {
    const y = 3 + s * 7;
    let x = 3;
    while (x < 15) {
      const kind = Math.floor(rng() * 3);
      const c = goods[Math.floor(rng() * goods.length)];
      if (kind === 0) {
        // jar
        p.R(0xdfeef2, x, y + 1, 3, 4);
        p.R(c, x, y + 3, 3, 2);
        p.R(0x8a5a33, x, y, 3, 1);
        x += 4;
      } else if (kind === 1) {
        // box
        p.block(propTones(c), x, y + 1, 4, 4);
        p.R(0xffffff, x + 1, y + 2, 2, 1);
        x += 5;
      } else {
        // produce pile
        p.R(c, x, y + 3, 4, 2);
        p.R(c, x + 1, y + 2, 2, 1);
        p.R(hi(c, 0.45), x + 1, y + 2, 1, 1);
        x += 5;
      }
    }
    p.block(WOOD, 1, y + 5, 16, 2);
  }
  return finish(p);
}

function bookshelf(rng) {
  const p = makeProp(18, 28);
  p.block(WOOD, 0, 0, 18, 27);
  p.R(WOOD.lo2, 2, 3, 14, 23);
  p.block(WOOD, 0, 0, 18, 3);
  const colors = [0xc0392b, 0x2f6fb0, 0x3e9650, 0x8e44ad, 0xe0a030, 0x1f7a7a, 0xd96a8a, 0xece2c6];
  for (let s = 0; s < 3; s++) {
    const base = 10 + s * 8;
    let x = 2;
    while (x < 16) {
      const w = rng() > 0.7 ? 2 : 1;
      const hgt = 4 + Math.floor(rng() * 3);
      const c = colors[Math.floor(rng() * colors.length)];
      if (rng() > 0.88 && x < 13) {
        // leaning book
        p.R(c, x, base - 3, 3, 3);
        p.R(lo(c), x, base - 1, 3, 1);
        x += 3;
        continue;
      }
      p.R(c, x, base - hgt, w, hgt);
      p.R(hi(c, 0.35), x, base - hgt, 1, 1);
      p.R(lo(c, 0.35), x + w - 1, base - 2, 1, 1);
      x += w;
    }
    p.block(WOOD, 1, base, 16, 2);
  }
  return finish(p);
}

function fridge() {
  const p = makeProp(16, 30);
  p.block(WHITE, 0, 0, 16, 29);
  p.R(WHITE.lo, 0, 11, 16, 1);
  p.R(WHITE.lo2, 0, 28, 16, 1);
  p.R(METAL.lo, 12, 3, 1, 6);
  p.R(METAL.lo, 12, 14, 1, 10);
  p.R(METAL.hi2, 11, 3, 1, 6);
  // magnets + note
  p.R(0xd9483b, 3, 4, 2, 2);
  p.R(0x2f6fb0, 6, 6, 2, 2);
  p.block(propTones(0xfff3b0), 3, 15, 5, 6);
  p.R(0x9aa7b8, 4, 17, 3, 1);
  p.R(0x9aa7b8, 4, 19, 2, 1);
  p.R(0xd9483b, 5, 14, 1, 1);
  return finish(p);
}

function stove() {
  const p = makeProp(16, 22);
  const body = propTones(0xe5e2dc);
  p.block(body, 0, 5, 16, 16);
  // cooktop
  p.block(propTones(0x2d3748), 0, 4, 16, 3);
  p.R(0x1a202c, 2, 5, 4, 1);
  p.R(0x1a202c, 10, 5, 4, 1);
  // pot on a burner
  p.block(propTones(0xc0504a), 2, 0, 6, 4);
  p.R(0xe8e8e8, 3, 0, 4, 1);
  p.R(0x2d3748, 1, 1, 1, 1);
  p.R(0x2d3748, 8, 1, 1, 1);
  // knobs + oven window
  for (let x = 2; x < 15; x += 4) p.R(0x4a5568, x, 8, 2, 1);
  p.block(propTones(0x2d3748), 3, 11, 10, 7);
  p.R(0xf6ad55, 4, 15, 8, 2);
  p.R(0xffe0a0, 5, 15, 3, 1);
  p.R(0x4a5568, 4, 10, 8, 1);
  return finish(p);
}

function freezer() {
  const p = makeProp(24, 16);
  const body = propTones(0xdfe8ef);
  p.block(body, 0, 5, 24, 10);
  p.R(body.lo2, 0, 14, 24, 1);
  // glass lid with tubs
  p.block(propTones(0x9fd4f2), 1, 1, 22, 5);
  [[2, 0xf7a1c4], [6, 0xfff3b0], [10, 0x8b5a3c], [14, 0xa7e3c5], [18, 0xf7a1c4]].forEach(([x, c]) => {
    p.R(c, x, 2, 3, 3);
    p.R(hi(c, 0.5), x, 2, 1, 1);
  });
  p.A(0xffffff, 0.55, 3, 1, 6, 1);
  p.R(0x2f6fb0, 8, 9, 8, 2);
  p.R(0xffffff, 9, 9, 3, 1);
  return finish(p);
}

// ─── Home / civic ────────────────────────────────────────────────────────────
function bench() {
  const p = makeProp(26, 14);
  const slat = propTones(0xb07a48);
  const iron = propTones(0x3f4654);
  p.block(slat, 1, 0, 24, 2);
  p.block(slat, 1, 3, 24, 2);
  p.R(iron.base, 3, 0, 1, 9);
  p.R(iron.base, 22, 0, 1, 9);
  p.block(slat, 0, 6, 26, 3);
  p.R(slat.hi2, 1, 6, 22, 1);
  p.block(iron, 2, 9, 2, 4);
  p.block(iron, 22, 9, 2, 4);
  return finish(p);
}

function tv(rng) {
  const p = makeProp(20, 20);
  p.block(WOOD, 1, 12, 18, 7);
  p.R(WOOD.lo, 10, 13, 1, 5);
  p.R(0xf2c14e, 6, 15, 2, 1);
  p.R(0xf2c14e, 13, 15, 2, 1);
  p.block(propTones(0x2a2f3a), 2, 0, 16, 11);
  const shows = [[0x5fb0e8, 0x6fbf4a], [0xf6ad55, 0xd9483b], [0x8f6ad8, 0xf7a1c4]];
  const [sky, land] = shows[Math.floor(rng() * shows.length)];
  p.R(sky, 3, 1, 14, 6);
  p.R(land, 3, 7, 14, 3);
  p.R(0xffffff, 12, 2, 2, 2);
  p.A(0xffffff, 0.3, 4, 1, 3, 1);
  return finish(p);
}

function sofa(rng) {
  const fabrics = [0x5f86b5, 0xc75b45, 0x6a9a5b, 0xb5779f, 0xd9a35a];
  const f = propTones(fabrics[Math.floor(rng() * fabrics.length)]);
  const p = makeProp(28, 18);
  p.block(f, 2, 0, 24, 8);
  p.R(f.lo, 14, 1, 1, 6);
  p.block(f, 0, 5, 4, 12);
  p.block(f, 24, 5, 4, 12);
  p.block(f, 3, 8, 11, 6);
  p.block(f, 14, 8, 11, 6);
  p.R(f.lo2, 3, 14, 22, 2);
  p.R(WOOD_DARK.base, 1, 16, 2, 2);
  p.R(WOOD_DARK.base, 25, 16, 2, 2);
  // throw pillow
  p.block(propTones(0xf2c14e), 5, 4, 4, 4);
  return finish(p);
}

function plant(rng) {
  const p = makeProp(14, 22);
  const pot = propTones(0xc2673f);
  const leaf = [0x2f7a32, 0x3e9650, 0x5fb04a, 0x86c86a];
  // foliage clusters (back to front)
  const clusters = [[7, 3, 4], [3, 7, 3], [10, 7, 3], [5, 10, 3], [9, 11, 3], [7, 7, 3]];
  clusters.forEach(([cx, cy, r], i) => {
    for (let dy = -r; dy <= r; dy++) {
      const hw = Math.round(Math.sqrt(r * r - dy * dy));
      for (let dx = -hw; dx <= hw; dx++) {
        const shade = dy < -1 || dx < -1 ? 2 : dy > 1 ? 0 : 1;
        p.R(leaf[Math.min(3, shade + (i % 2))], cx + dx, cy + dy, 1, 1);
      }
    }
  });
  if (rng() > 0.5) {
    p.R(0xf7a1c4, 4, 5, 1, 1);
    p.R(0xf7a1c4, 9, 4, 1, 1);
    p.R(0xffd166, 11, 9, 1, 1);
  }
  p.block(pot, 3, 14, 8, 7);
  p.block(pot, 2, 13, 10, 2);
  p.R(pot.hi2, 3, 13, 6, 1);
  return finish(p);
}

function table(rng) {
  const p = makeProp(22, 16);
  const top = propTones(0xb67a46);
  p.block(top, 0, 0, 22, 6);
  p.R(top.hi2, 1, 0, 18, 1);
  p.block(WOOD_DARK, 0, 6, 22, 2);
  p.block(WOOD_DARK, 2, 8, 2, 7);
  p.block(WOOD_DARK, 18, 8, 2, 7);
  // tableware
  const set = Math.floor(rng() * 3);
  if (set === 0) {
    p.block(WHITE, 4, 1, 5, 3);
    p.R(0xd9483b, 5, 2, 3, 1);
    p.block(propTones(0x8fc7e8), 13, 0, 3, 4);
  } else if (set === 1) {
    p.block(propTones(0xe8e1cf), 6, 1, 10, 4);
    p.R(0x3e9650, 9, 1, 3, 2);
    p.R(0xd9483b, 12, 2, 2, 1);
  } else {
    p.block(propTones(0xf2efe8), 3, 1, 6, 3);
    p.R(0x6b4a3a, 4, 2, 4, 1);
    p.block(propTones(0xf2c14e), 14, 1, 4, 3);
  }
  return finish(p);
}

function lamp(rng) {
  const shades = [0xf6d28b, 0xf7a1a1, 0xa8d8c8];
  const s = propTones(shades[Math.floor(rng() * shades.length)]);
  const p = makeProp(12, 26);
  p.rows(s.base, 0, [[3, 8], [2, 9], [2, 9], [1, 10], [1, 10], [0, 11], [0, 11]]);
  p.R(s.hi, 3, 0, 4, 1);
  p.R(s.hi2, 2, 2, 2, 3);
  p.R(s.lo, 0, 6, 12, 1);
  p.A(0xfff3c4, 0.9, 3, 7, 6, 1);
  p.R(0x4a4a52, 5, 7, 2, 16);
  p.R(0x6a6a72, 5, 7, 1, 16);
  p.block(propTones(0x4a4a52), 2, 23, 8, 2);
  return finish(p);
}

function sign(rng) {
  const p = makeProp(16, 22);
  p.block(WOOD_DARK, 7, 9, 2, 12);
  const board = propTones(0xc8955c);
  p.block(board, 0, 1, 16, 10);
  p.R(board.lo, 1, 4, 14, 1);
  p.R(board.lo, 1, 7, 14, 1);
  // painted symbol: arrow or text lines
  if (rng() > 0.5) {
    p.R(0x2f6fb0, 4, 5, 7, 2);
    p.R(0x2f6fb0, 10, 4, 1, 4);
    p.R(0x2f6fb0, 11, 5, 1, 2);
  } else {
    p.R(0x5a3a22, 3, 3, 9, 1);
    p.R(0x5a3a22, 3, 5, 6, 1);
    p.R(0x5a3a22, 3, 8, 8, 1);
  }
  p.R(0x8a8a8a, 2, 2, 1, 1);
  p.R(0x8a8a8a, 13, 2, 1, 1);
  return finish(p);
}

function gate() {
  const p = makeProp(20, 22);
  const post = propTones(0x8794a4);
  p.block(post, 1, 2, 4, 19);
  p.block(post, 15, 2, 4, 19);
  p.R(0x67e8a6, 2, 4, 2, 2);
  p.block(propTones(0xd9483b), 5, 9, 10, 2);
  p.R(0xffffff, 7, 9, 2, 1);
  p.R(0xffffff, 11, 9, 2, 1);
  p.block(propTones(0x2d3748), 0, 0, 6, 3);
  p.block(propTones(0x2d3748), 14, 0, 6, 3);
  p.R(0xf2c14e, 16, 1, 2, 1);
  return finish(p);
}

function speaker() {
  const p = makeProp(14, 22);
  const box = propTones(0x2d2a36);
  p.block(box, 0, 0, 14, 21);
  const cone = (cx, cy, r) => {
    for (let dy = -r; dy <= r; dy++) {
      const hw = Math.round(Math.sqrt(r * r - dy * dy));
      p.R(dy === -r || dy === r ? 0x5a5868 : 0x15141c, cx - hw, cy + dy, hw * 2 + 1, 1);
    }
    p.R(0x8f8aa3, cx, cy, 1, 1);
  };
  cone(7, 5, 2);
  cone(7, 13, 4);
  p.R(0x67e8f0, 2, 19, 2, 1);
  p.R(0xf06fd8, 5, 19, 2, 1);
  return finish(p);
}

function balloons(rng) {
  const p = makeProp(18, 30);
  const colors = [0xff6b6b, 0xffd166, 0x4ecdc4, 0x8ecae6, 0xc77dff, 0xf7a1c4];
  const pick = () => colors[Math.floor(rng() * colors.length)];
  const balloon = (cx, cy, c) => {
    const t = propTones(c);
    p.rows(t.base, cy, [[cx - 1, cx + 1], [cx - 2, cx + 2], [cx - 2, cx + 2], [cx - 2, cx + 2], [cx - 1, cx + 1]]);
    p.R(t.hi2, cx - 1, cy + 1, 1, 2);
    p.R(t.lo, cx + 2, cy + 2, 1, 2);
    p.R(t.lo, cx, cy + 5, 1, 1);
  };
  // strings
  [[4, 6, 8], [9, 2, 9], [14, 5, 10], [7, 9, 8], [12, 10, 10]].forEach(([x, y, end]) => {
    for (let yy = y + 6; yy < 25; yy += 1) {
      const xx = Math.round(x + ((end - x) * (yy - y - 6)) / Math.max(1, 25 - y - 6));
      p.R(0xb8b8c6, xx, yy, 1, 1);
    }
  });
  balloon(4, 6, pick());
  balloon(14, 5, pick());
  balloon(9, 2, pick());
  balloon(7, 9, pick());
  balloon(12, 10, pick());
  p.block(propTones(0x6b6f80), 7, 25, 5, 4);
  return finish(p);
}

function desk(rng) {
  const p = makeProp(24, 18);
  const top = propTones(0x9a6a40);
  p.block(top, 0, 5, 24, 4);
  p.block(WOOD_DARK, 1, 9, 8, 8);
  p.R(WOOD_DARK.hi, 2, 11, 6, 1);
  p.R(WOOD_DARK.hi, 2, 14, 6, 1);
  p.R(0xf2c14e, 4, 12, 2, 1);
  p.R(0xf2c14e, 4, 15, 2, 1);
  p.block(WOOD_DARK, 20, 9, 3, 8);
  if (rng() > 0.5) {
    // monitor
    p.block(propTones(0x2d3748), 11, 0, 10, 6);
    p.R(0x7ac6f0, 12, 1, 8, 3);
    p.R(0xffffff, 13, 1, 2, 1);
    p.R(0x2d3748, 15, 6, 2, 1);
    p.block(WHITE, 3, 4, 6, 2);
  } else {
    // papers + mug
    p.block(WHITE, 3, 3, 7, 3);
    p.R(0x9aa7b8, 4, 4, 5, 1);
    p.block(propTones(0xc0504a), 16, 2, 3, 4);
    p.R(0x6b4a3a, 16, 2, 3, 1);
  }
  return finish(p);
}

function suitcaseStack(rng) {
  const p = makeProp(16, 20);
  const cases = [0xc0504a, 0x2f6fb0, 0xe0a030, 0x3e9650, 0x8e44ad];
  const pick = () => propTones(cases[Math.floor(rng() * cases.length)]);
  const a = pick();
  const b = pick();
  const c = pick();
  p.block(a, 0, 11, 16, 8);
  p.R(a.lo2, 0, 14, 16, 1);
  p.R(0xd8c3a0, 3, 11, 1, 8);
  p.R(0xd8c3a0, 12, 11, 1, 8);
  p.block(b, 2, 5, 12, 6);
  p.R(b.lo2, 2, 8, 12, 1);
  p.block(c, 4, 1, 8, 4);
  p.R(0x3f3f48, 6, 0, 4, 1);
  return finish(p);
}

export const GRID_PROP_PAINTERS = {
  counter,
  register,
  shelf,
  bookshelf,
  fridge,
  stove,
  freezer,
  bench,
  tv,
  sofa,
  plant,
  table,
  lamp,
  sign,
  gate,
  speaker,
  balloons,
  desk,
  suitcaseStack,
};

export function createGridPropCanvas(type, rng) {
  const painter = GRID_PROP_PAINTERS[type];
  return painter ? painter(rng) : null;
}
