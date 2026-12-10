// All coordinates are native game pixels. A seed keeps the same stones, leaves
// and roof tiles in place when the player revisits the village.
export function randomSeed(seed) {
  return (min = 0, max = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return min + (seed / 4294967296) * (max - min);
  };
}

// The game is drawn on a grid RES times finer than its game pixels: still
// pixel art, but with twice the detail in every curve, face and glow. All
// drawing code keeps working in game pixels; the canvases underneath are
// RES times larger. A baked canvas from `surface` carries its game-pixel
// size as `w`/`h` (its `width`/`height` are the larger real ones) and its
// `res`; draw it with `blit`, never a bare three-argument drawImage.
export const RES = 2;

// Rounds onto the fine grid.
const snap = (v) => Math.round(v * RES) / RES;

// The smooth places reuse the pixel painters: inside `bakeSmooth`, every
// surface is baked `res` times finer and marked smooth, and the pixel tools
// below draw true curves on a smooth canvas (the screen's, or one of these):
// ovals are ellipses, lines are strokes, and specks (rects up to 2.5 game
// pixels across) are soft dots.
let bakeRes = null;
export function bakeSmooth(res, make) {
  const before = bakeRes;
  bakeRes = res;
  try {
    return make();
  } finally {
    bakeRes = before;
  }
}

export function surface(width, height, draw, res = bakeRes ?? RES) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(width * res));
  canvas.height = Math.max(1, Math.ceil(height * res));
  canvas.w = width;
  canvas.h = height;
  canvas.res = res;
  canvas.smooth = bakeRes != null;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = canvas.smooth;
  ctx.scale(res, res);
  draw(ctx);
  return canvas;
}

// A layer that only has content between game rows `top` and `bottom`:
// baked as just that strip (drawing code still uses full-height
// coordinates), and `blit` puts it back at its row.
export function band(width, top, bottom, draw, res = bakeRes ?? RES) {
  const canvas = surface(width, bottom - top, (ctx) => {
    ctx.translate(0, -top);
    draw(ctx);
  }, res);
  canvas.top = top;
  return canvas;
}

// Draws a baked canvas at its game-pixel size (or the size given); a band
// lands back at its own row.
export function blit(ctx, image, x, y, w = image.w ?? image.width, h = image.h ?? image.height) {
  ctx.drawImage(image, x, y + (image.top || 0), w, h);
}

// The size of the view a context draws into, in game pixels.
export const viewW = (ctx) => ctx.canvas.w ?? ctx.canvas.width;
export const viewH = (ctx) => ctx.canvas.h ?? ctx.canvas.height;

export function rect(ctx, color, x, y, w = 1, h = 1) {
  ctx.fillStyle = color;
  if (ctx.canvas.smooth) {
    if (w <= 2.5 && h <= 2.5) {
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, Math.max(0.3, w * 0.6), Math.max(0.3, h * 0.6), 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(x, y, w, h);
    }
    return;
  }
  ctx.fillRect(snap(x), snap(y), snap(w), snap(h));
}

// Scanline ellipses keep foliage and clouds on the same grid as the dog.
export function oval(ctx, color, x, y, rx, ry) {
  ctx.fillStyle = color;
  if (ctx.canvas.smooth) {
    ctx.beginPath();
    ctx.ellipse(x + 0.25, y + 0.25, Math.max(0.05, rx + 0.25), Math.max(0.05, ry + 0.25), 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const step = 1 / RES;
  const height = Math.max(step, snap(ry));
  const cx = snap(x);
  const cy = snap(y);
  for (let dy = -height; dy <= height + 1e-6; dy += step) {
    const dx = snap(rx * Math.sqrt(Math.max(0, 1 - (dy / height) ** 2)));
    ctx.fillRect(cx - dx, cy + dy, 2 * dx + step, step);
  }
}

export function polygon(ctx, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
  ctx.fill();
}

export function line(ctx, color, x, y, x2, y2, weight = 1) {
  if (ctx.canvas.smooth) {
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x + weight / 2, y + weight / 2);
    ctx.lineTo(x2 + weight / 2, y2 + weight / 2);
    ctx.stroke();
    return;
  }
  const steps = Math.ceil(Math.max(Math.abs(x2 - x), Math.abs(y2 - y), 1) * RES);
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    ctx.fillRect(snap(x + ((x2 - x) * i) / steps), snap(y + ((y2 - y) * i) / steps), weight, weight);
  }
}

// A tapered mark with a broken bristle at its edge. Use while painting a
// cached map layer, so the marks belong to the surface as the camera moves.
export function brush(ctx, color, x, y, dx, dy, breadth, bow = 0) {
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length,
    ny = dx / length;
  const mx = x + dx * 0.47 + nx * bow,
    my = y + dy * 0.47 + ny * bow;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(mx + nx * breadth, my + ny * breadth, x + dx, y + dy);
  ctx.quadraticCurveTo(mx - nx * breadth * 0.35, my - ny * breadth * 0.35, x, y);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(mx + nx * breadth * 0.72, my + ny * breadth * 0.72);
  ctx.lineTo(x + dx * 0.91 + nx, y + dy * 0.91 + ny);
  ctx.stroke();
}

// The water mirrors the band of picture just above it, flipped, in strips
// that ripple. `strip` is a scratch canvas the caller keeps; `top` is how
// far the view is lifted; `y0` is the waterline.
export function reflect(ctx, strip, t, top, { speed = 1.4, alpha = 0.24, y0 = 306, depth = 54 } = {}) {
  const screen = ctx.canvas;
  const res = screen.res || 1;
  const width = screen.width;
  const deep = depth * res;
  if (strip.width !== width) strip.width = width;
  if (strip.height !== deep) strip.height = deep;
  const s = strip.getContext("2d");
  s.setTransform(1, 0, 0, -1, 0, deep);
  s.clearRect(0, 0, width, deep);
  s.imageSmoothingEnabled = false;
  s.drawImage(screen, 0, (y0 - top - depth * 5) * res, width, depth * 5 * res, 0, 0, width, deep);
  ctx.globalAlpha = alpha;
  for (let row = 0; row < depth; row += 2) {
    const ripple = Math.round(Math.sin(t * speed + row * 1.8) * 2 + Math.cos(row * 0.6 + t));
    ctx.drawImage(strip, 0, row * res, width, 2 * res, ripple, y0 + row, width / res, 2);
  }
  ctx.globalAlpha = 1;
}
