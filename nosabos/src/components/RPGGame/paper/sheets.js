import { brush } from "./brush";

// Cut paper, painted: everything the app needs to show a paper figure without
// the 3D library. paper.js stands the same sheets up in a real space.
export const BARE = "#f0dcc4", EDGE = [[-1.2, 0.3], [-0.6, -0.5], [0.5, -0.4], [0.5, 0.5], [0, 1.1], [-0.8, 1]];

export const quality = { res: 1.6 };

// Paints one pose as several sheets, back to front. `draw` calls
// `h.part(sheet, draw)` for each piece of the body; every piece is cut out on
// its own and shades whatever already lies under it, on any sheet.
const LIGHT = [9, 13];
const under = "#deb4bc";
let desk, mask, rimmed, covered;
export function paintParts(w, h, draw, { below = 0.08, seed = 1, res = quality.res, loose = 0.9, again = 0.12, bare = 1.1, scale = 1, pen = 1 } = {}) {
  const width = Math.ceil(w * 100 * res), height = Math.ceil(h * 100 * res);
  const blank = () => { const c = document.createElement("canvas"); c.width = width; c.height = height; return c; };
  desk ??= document.createElement("canvas"); mask ??= document.createElement("canvas"); rimmed ??= document.createElement("canvas"); covered ??= document.createElement("canvas");
  for (const c of [desk, mask, rimmed, covered]) { c.width = width; c.height = height; }
  const e = rimmed.getContext("2d"), under0 = covered.getContext("2d");
  const ctx = desk.getContext("2d"), m = mask.getContext("2d"), sheets = {};
  ctx.scale(res, res);
  ctx.translate(w * 50, (h - below) * 100);
  ctx.scale(scale, scale);
  const b = brush(ctx, seed, { pen, loose, again, dabs: false });
  // Says where the rest of the body will be, when it is painted elsewhere.
  b.cover = (d) => { under0.setTransform(ctx.getTransform()); under0.fill(new Path2D(d)); under0.setTransform(1, 0, 0, 1, 0, 0); };
  b.part = (name, piece, { shade = 1 } = {}) => {
    ctx.save(); piece(); ctx.restore();
    // Bare paper shows round the outside of the figure, never across it.
    const r = bare * res;
    e.globalCompositeOperation = "source-over"; e.clearRect(0, 0, width, height);
    for (const [x, y] of EDGE) e.drawImage(desk, x * r, y * r);
    e.globalCompositeOperation = "source-in"; e.fillStyle = BARE; e.fillRect(0, 0, width, height);
    e.globalCompositeOperation = "destination-out"; e.drawImage(covered, 0, 0);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "destination-over"; ctx.drawImage(rimmed, 0, 0); ctx.restore();
    under0.drawImage(desk, 0, 0);
    if (shade) for (const c of Object.values(sheets)) {
      m.globalCompositeOperation = "copy";
      m.drawImage(desk, LIGHT[0] * scale * res * shade, LIGHT[1] * scale * res * shade);
      m.globalCompositeOperation = "source-in"; m.fillStyle = under; m.fillRect(0, 0, width, height);
      m.globalCompositeOperation = "destination-in"; m.drawImage(c, 0, 0);
      const g = c.getContext("2d");
      g.globalCompositeOperation = "multiply"; g.drawImage(mask, 0, 0); g.globalCompositeOperation = "source-over";
    }
    (sheets[name] ??= blank()).getContext("2d").drawImage(desk, 0, 0);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, width, height); ctx.restore();
  };
  // Cuts a piece out of a sheet already painted and lays it on another, nearer
  // one, so both show the very same strokes and no seam.
  b.lift = (name, from, paths) => {
    const g = (sheets[name] ??= blank()).getContext("2d");
    g.save(); g.setTransform(ctx.getTransform());
    for (const p of paths) g.clip(p);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sheets[from], 0, 0); g.restore();
  };
  draw(b);
  return sheets;
}

// Most of a figure's sheet is empty, and dozens of them add up to more picture
// memory than a phone has. This keeps only the painted part, and says where on
// the full sheet that was.
let small;
export function cropped(canvas, cell = 8) {
  const { width: W, height: H } = canvas, cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
  small ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  small.canvas.width = cols; small.canvas.height = rows;
  small.drawImage(canvas, 0, 0, W / cell, H / cell);
  const { data } = small.getImageData(0, 0, cols, rows);
  let l = cols, r = 0, t = rows, b = 0;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (data[(j * cols + i) * 4 + 3]) { l = Math.min(l, i); r = Math.max(r, i + 1); t = Math.min(t, j); b = Math.max(b, j + 1); }
  if (r <= l) { l = t = 0; r = b = 1; }
  // A cell to spare all round
  const x = Math.max(0, l - 1) * cell, y = Math.max(0, t - 1) * cell, w = Math.min(W, (r + 1) * cell) - x, h = Math.min(H, (b + 1) * cell) - y;
  const kept = document.createElement("canvas");
  kept.width = w; kept.height = h;
  kept.getContext("2d").drawImage(canvas, -x, -y);
  canvas.width = canvas.height = 0;
  return { kept, x, y, w, h, W, H };
}
