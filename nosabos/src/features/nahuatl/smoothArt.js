// Tools for the smooth places: painted at the screen's own resolution with
// soft edges, gradients and light, rather than on the pixel grid. All
// coordinates are still game pixels (the frame is 360 tall); the canvases
// underneath are as fine as the display.
import { randomSeed, surface } from "./pixelArt.js";

export const tau = Math.PI * 2;
export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const frac = (v) => v - Math.floor(v);

const hexCache = new Map();
function channels(hex) {
  let rgb = hexCache.get(hex);
  if (!rgb) {
    let h = hex.slice(1);
    if (h.length === 3) h = h.replace(/./g, (c) => c + c);
    rgb = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    hexCache.set(hex, rgb);
  }
  return rgb;
}

// "#rrggbb" (or "#rgb") at an alpha, as an rgba() string.
export function rgba(hex, alpha = 1) {
  const [r, g, b] = channels(hex);
  return `rgba(${r},${g},${b},${clamp(alpha, 0, 1).toFixed(3)})`;
}

// Two hex colors mixed, t of the way from a to b.
export function mix(a, b, t) {
  const ca = channels(a), cb = channels(b);
  const out = ca.map((v, i) => Math.round(lerp(v, cb[i], t)));
  return `#${out.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

// Three flat tones along a form's local light axis. Paired stops keep the
// edges crisp at every display scale, including mirrored or moving poses.
// Cached per context so static local-space fills don't allocate gradients each frame.
const celCache = new WeakMap();
export function celFill(ctx, x0, y0, x1, y1, light, base, shade) {
  let map = celCache.get(ctx);
  if (!map) {
    map = new Map();
    celCache.set(ctx, map);
  }
  const key = `${x0}|${y0}|${x1}|${y1}|${light}|${base}|${shade}`;
  let fill = map.get(key);
  if (!fill) {
    if (map.size >= 512) map.clear();
    fill = ctx.createLinearGradient(x0, y0, x1, y1);
    fill.addColorStop(0.33, light);
    fill.addColorStop(0.33, base);
    fill.addColorStop(0.57, base);
    fill.addColorStop(0.57, shade);
    map.set(key, fill);
  }
  return fill;
}

// Local paint shapes turn with the head; clipping keeps the jaw and hairline clean.
export function paintCelPlanes(ctx, { outline, shadow, light }, base, shade, lit) {
  ctx.fillStyle = base;
  ctx.fill(outline);
  ctx.save();
  ctx.clip(outline);
  ctx.fillStyle = shade;
  ctx.fill(shadow);
  ctx.fillStyle = lit;
  ctx.fill(light);
  ctx.restore();
}

// Baked scenery has its own palettes, sometimes with a narrow rim or
// multiple facets. Put the break halfway between each pair of tone samples.
// Unlike animated celFill poses, these one-off coordinates need no cache.
export function celBands(gradient, stops) {
  for (let i = 1; i < stops.length; i++) {
    const [left, from] = stops[i - 1], [right, to] = stops[i];
    const edge = (left + right) / 2;
    gradient.addColorStop(edge, from);
    gradient.addColorStop(edge, to);
  }
  return gradient;
}

export function verticalCel(ctx, y0, y1, stops) {
  return celBands(ctx.createLinearGradient(0, y0, 0, y1), stops);
}

export function horizontalCel(ctx, x0, x1, stops) {
  return celBands(ctx.createLinearGradient(x0, 0, x1, 0), stops);
}

// Continuous fades for mist and transmitted light.
export function vgrad(ctx, y0, y1, stops, x = 0) {
  const g = ctx.createLinearGradient(x, y0, x, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

// Each bank has a single sweeping contour. The smaller scallops cut
// into the blue underside, leaving a broad, unbroken cap of light.
const cloud = {
  outline: new Path2D("M-12 4 Q-14 0 -6 -1 Q-4 -10 6 -8 Q10 -18 19 -13 C27 -28 42 -21 43 -12 Q54 -13 56 -5 Q65 -6 68 1 L82 3 Q67 6 54 5 Q46 11 28 7 Q18 11 12 7 Q0 9 -12 4Z"),
  light: new Path2D("M-13 3 Q-4 0 0 2 Q4 -4 10 -2 Q15 -9 23 -5 Q26 -13 36 -11 Q33 -16 30 -17 Q44 -16 45 -8 Q53 -11 56 -3 L64 -4 V-26 H-14Z"),
  shadow: new Path2D("M-15 4 Q2 5 9 1 Q20 6 29 -1 Q33 2 41 0 Q46 -5 51 -3 Q47 0 49 1 Q58 -1 62 2 L84 1 V14 H-15Z"),
};
export function celCloud(ctx, x, y, size, palette, rand) {
  ctx.save();
  ctx.translate(x, y);
  if (rand() < 0.5) {
    ctx.translate(size * 5.5, 0);
    ctx.scale(-1, 1);
  }
  ctx.scale(size / 10, size * rand(0.075, 0.12));
  const [shade, base, light] = palette.lobes;
  paintCelPlanes(ctx, cloud, base, shade, light);
  ctx.strokeStyle = mix(shade, "#30245c", 0.62);
  ctx.lineWidth = 11 / size;
  ctx.lineJoin = "round";
  ctx.stroke(cloud.outline);
  blade(ctx, base, 22, 10, 70, 9, 1.6, 0.3);
  blade(ctx, light, -19, 6, 1, 5, 1.1, -0.2);
  ctx.restore();
}

// Broad sweeps in the sky, and shorter, broken reflections in the water.
// The contours stay fixed in the layer as its time-of-day colors change.
export function paintCelSky(ctx, width, horizon, colors, phase = 0) {
  const bottom = ctx.canvas.h ?? ctx.canvas.height;
  ctx.fillStyle = colors[0];
  ctx.fillRect(0, 0, width, bottom);
  const step = horizon / (colors.length - 1);
  for (let i = 1; i < colors.length; i++) {
    const y = (i - 0.5) * step;
    ctx.beginPath();
    ctx.moveTo(0, bottom);
    for (let x = 0; x <= width + 5; x += 5) {
      const lift = Math.sin(x / 126 + i * 1.4 + phase) * 0.22 + Math.sin(x / 52 + i - phase) * 0.07;
      ctx.lineTo(x, y + step * lift);
    }
    ctx.lineTo(width, bottom);
    ctx.fillStyle = colors[i];
    ctx.fill();
  }
}

export function paintCelWater(ctx, width, y, bottom, colors, glint) {
  const rand = randomSeed(6617);
  const glints = randomSeed(4132);
  ctx.fillStyle = colors[0];
  ctx.fillRect(0, y, width, bottom - y);
  const step = (bottom - y) / (colors.length - 1);
  for (let i = 1; i < colors.length; i++) {
    const seam = y + step * (i - 0.5);
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.moveTo(0, bottom);
    for (let x = 0; x < width; x += rand(22, 65)) {
      const sy = seam + rand(-0.17, 0.17) * step;
      ctx.lineTo(x, sy);
      ctx.lineTo(x + rand(12, 36), sy);
    }
    ctx.lineTo(width, seam);
    ctx.lineTo(width, bottom);
    ctx.fill();
    for (let j = 0; j < width / 10; j++) {
      const dy = rand(-0.43, 0.43) * step;
      const x = rand(0, width), sy = seam + dy, length = rand(6, 28);
      const h = rand(0.65, 2.4);
      ctx.fillStyle = colors[dy > 0 ? i - 1 : i];
      ctx.beginPath();
      ctx.moveTo(x, sy);
      ctx.lineTo(x + length, sy - h);
      ctx.lineTo(x + length * 0.7, sy);
      ctx.lineTo(x + length * 1.35, sy + h * 0.2);
      ctx.lineTo(x + length * 0.25, sy + h);
      ctx.fill();
    }
  }
  // Broken ribbons of sky and pinpricks of reflected light. These stay
  // on the water plane as the moving reflection shimmers over them.
  for (let x = 0; x < width; x += glints(8, 22)) {
    const sy = glints(y + 4, bottom - 2);
    const len = glints(8, 34);
    const tint = rgba(glint, glints(0.22, 0.74));
    blade(ctx, tint, x, sy, x + len, sy - 0.6, glints(0.65, 1.6), 0.45);
    disc(ctx, tint, x + len * 0.6, sy + 2, len * 0.14, 0.42);
    if (glints() < 0.19) {
      blade(ctx, glint, x, sy + 2.8, x, sy - 3, 0.3, 0);
      disc(ctx, glint, x, sy, 1, 0.85);
    }
  }
}

// A soft round light: `color` at `alpha` in the middle, nothing at the rim.
// `ry` squashes it into an ellipse.
export function glow(ctx, x, y, r, color, alpha = 1, ry = r) {
  if (r <= 0 || alpha <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / r);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.3, rgba(color, alpha * 0.5));
  g.addColorStop(0.65, rgba(color, alpha * 0.14));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, tau);
  ctx.fill();
  ctx.restore();
}

export function disc(ctx, color, x, y, rx, ry = rx, rotation = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rotation, 0, tau);
  ctx.fill();
}

// Smooth value noise in [-1, 1]: n(x) varies over about one unit of x.
export function makeNoise(seed) {
  const rand = randomSeed(seed);
  const table = Array.from({ length: 256 }, () => rand(-1, 1));
  return (x) => {
    const i = Math.floor(x);
    const f = x - i;
    const u = f * f * (3 - 2 * f);
    return lerp(table[i & 255], table[(i + 1) & 255], u);
  };
}

// Points along a Catmull-Rom curve through `pts` (each [x, y]), `steps`
// samples per segment.
export function sampleCurve(pts, steps = 8) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts.at(-1));
  return out;
}

// Adds a smooth curve through `pts` to the current path.
export function curveThrough(ctx, pts, { closed = false, move = true } = {}) {
  const n = pts.length;
  if (move) ctx.moveTo(pts[0][0], pts[0][1]);
  const at = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    ctx.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
      p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6,
      p2[0], p2[1],
    );
  }
  if (closed) ctx.closePath();
}

// A closed smooth blob through `pts`, filled.
export function blob(ctx, fill, pts) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  curveThrough(ctx, pts, { closed: true });
  ctx.fill();
}

// Three planes on a clustered crown. Ragged edges keep the lighting
// legible through the individual leaves and blossom sprays laid over it.
const crownPlanes = {
  outline: new Path2D("M-1 0 Q-1 -.58 -.66 -.65 Q-.46 -1 -.18 -.9 Q.16 -1.2 .54 -.76 Q.87 -.8 .89 -.35 Q1.2 .1 .87 .4 Q.75 .87 .28 .88 Q0 1.15 -.32 .89 Q-.82 .99 -.9 .46 Q-1.13 .25 -1 0Z"),
  shadow: new Path2D("M-1 .6 Q-.74 .4 -.5 .58 Q-.48 .32 -.24 .37 L-.33 .23 Q0 .38 .22 .02 L.31 .16 Q.4 -.2 .64 -.18 Q.57 -.48 1 -.57 L1.2 1.2 H-1.2Z"),
  light: new Path2D("M-1.1 .34 Q-.92 -.12 -.65 -.02 L-.72 -.18 Q-.35 -.1 -.29 -.39 Q-.03 -.27 .15 -.6 L.11 -.44 Q.45 -.7 .71 -.67 L.7 -1.3 H-1.1Z"),
};
export function paintCrown(ctx, x, y, rx, ry, light, base, shade) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  paintCelPlanes(ctx, crownPlanes, base, shade, light);
  ctx.lineWidth = 1.35 / ry;
  ctx.strokeStyle = mix(shade, "#1d0d36", 0.68);
  ctx.stroke(crownPlanes.outline);
  ctx.restore();
}

// Riverbank stones share a seven-point silhouette. The bevel follows
// each stone's chipped upper edge, with a deeper face toward the water.
const inset = ([x, y], [, bottom], t) => [x, lerp(y, bottom, t)];
export function bankStone(ctx, pts, light, base, shade) {
  const [left, a, b, c, right, lowerRight, lowerLeft] = pts;
  blob(ctx, mix(shade, "#1d1235", 0.48), pts);
  ctx.strokeStyle = "#161128";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  const near = inset(c, lowerRight, 0.55);
  const mid = inset(b, lowerLeft, 0.74);
  blob(ctx, base, [left, a, b, c, right, near, mid]);
  blob(ctx, mix(light, "#ffdfaa", 0.18), [a, b, c, inset(b, lowerLeft, 0.32), inset(a, lowerLeft, 0.27)]);
}

// A tapered shape from a base to a tip that bows sideways by `bow`: grass,
// reeds, leaves, petals, moss. `width` is across the base.
export function blade(ctx, fill, x, y, tipX, tipY, width, bow = 0) {
  const dx = tipX - x, dy = tipY - y;
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length, ny = dx / length;
  const mx = x + dx * 0.5 + nx * bow, my = y + dy * 0.5 + ny * bow;
  const half = width / 2;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x - nx * half, y - ny * half);
  ctx.quadraticCurveTo(mx - nx * half * 0.7, my - ny * half * 0.7, tipX, tipY);
  ctx.quadraticCurveTo(mx + nx * half * 0.7, my + ny * half * 0.7, x + nx * half, y + ny * half);
  ctx.closePath();
  ctx.fill();
}

// A leaf or petal: pointed at both ends, `length` long, turned to `angle`.
export function leaf(ctx, fill, x, y, length, width, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.45, -width, length, 0);
  ctx.quadraticCurveTo(length * 0.45, width, 0, 0);
  ctx.fill();
  ctx.restore();
}

// A rounded quadrilateral through four corners (clockwise from top left),
// each corner eased by `r`: flagstones, steps, slabs.
export function roundQuad(ctx, corners, r) {
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const [px, py] = corners[(i + 3) % 4], [cx, cy] = corners[i], [nx, ny] = corners[(i + 1) % 4];
    const la = Math.hypot(cx - px, cy - py) || 1, lb = Math.hypot(nx - cx, ny - cy) || 1;
    const ra = Math.min(r, la / 2), rb = Math.min(r, lb / 2);
    const ax = cx + ((px - cx) / la) * ra, ay = cy + ((py - cy) / la) * ra;
    const bx = cx + ((nx - cx) / lb) * rb, by = cy + ((ny - cy) / lb) * rb;
    if (i === 0) ctx.moveTo(ax, ay);
    else ctx.lineTo(ax, ay);
    ctx.quadraticCurveTo(cx, cy, bx, by);
  }
  ctx.closePath();
}

// A soft round light baked once: drawn with `stamp`, often in "lighter".
export function glowSprite(radius, color, strength = 0.85, res = 3) {
  return surface(radius * 2, radius * 2, (ctx) => glow(ctx, radius, radius, radius, color, strength), res);
}

// A long, flat bank of mist.
export function mistSprite(width, height, color, alpha = 0.5, res = 1.5) {
  return surface(width, height, (ctx) => glow(ctx, width / 2, height / 2, width / 2, color, alpha, height / 2), res);
}

// Draws a baked sprite centred on (x, y).
export function stamp(ctx, sprite, x, y, alpha = 1, scale = 1) {
  if (alpha <= 0.01) return;
  const w = sprite.w * scale, h = sprite.h * scale;
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(sprite, x - w / 2, y - h / 2, w, h);
  ctx.globalAlpha = 1;
}

// Rounds onto the screen's own pixels on a smooth canvas, or whole game
// pixels on a pixel one.
export function snap(ctx, v) {
  const canvas = ctx.canvas;
  if (!canvas.smooth) return Math.round(v);
  const r = canvas.res || 1;
  return Math.round(v * r) / r;
}

// The water mirrors the picture above it, flipped and squashed, in fine
// strips that ripple smoothly and fade with depth. `strip` is a scratch
// canvas the caller keeps; `top` is how far the view is lifted; `y0` is
// the waterline.
export function reflectSmooth(ctx, strip, t, top, { speed = 1.3, alpha = 0.3, y0 = 306, depth = 54, squash = 5, amp = 1.6 } = {}) {
  const screen = ctx.canvas;
  const res = screen.res || 1;
  const viewWidth = screen.width / res;
  // Water reflections are squashed, rippled and semi-transparent: capping the
  // scratch strip at 2x and stepping 2 game rows halves strip blits and cuts
  // copy bandwidth by up to 4x with no visible softness.
  const stripRes = Math.min(res, 2);
  const width = Math.max(1, Math.round(viewWidth * stripRes));
  const deep = Math.ceil(depth * stripRes);
  if (strip.width !== width) strip.width = width;
  if (strip.height !== deep) strip.height = deep;
  const s = strip.getContext("2d");
  s.setTransform(1, 0, 0, -1, 0, deep);
  s.clearRect(0, 0, width, deep);
  s.imageSmoothingEnabled = true;
  s.drawImage(screen, 0, (y0 - top - depth * squash) * res, screen.width, depth * squash * res, 0, 0, width, deep);
  const step = 2;
  for (let row = 0; row < depth; row += step) {
    const d = row / depth;
    const ripple = Math.sin(t * speed + row * 0.9) * amp * (1.2 + d * 3) + Math.sin(row * 0.37 + t * 0.6) * 0.6;
    ctx.globalAlpha = alpha * (row % 6 ? 1.2 : 0.42) * (1 - d * 0.75);
    ctx.drawImage(strip, 0, row * stripRes, width, step * stripRes, ripple, y0 + row, viewWidth, step);
  }
  ctx.globalAlpha = 1;
}

// Cel water is painted once, flat, into its scenery layer (paintCelWater).
// Called right after that layer is drawn, this sets the water moving with
// its own paint: rows `y0` to `y1` are lifted off the screen and laid back
// one game row at a time, each pushed sideways by swells rolling in toward
// the viewer, so the bands' stepped edges and the flecks and glints on
// them sway like a surface. The swells are small and fine far off, longer
// and wider close to. The first `ease` rows settle to stillness, so the
// stones on the bank stay put. Offsets land on whole screen pixels, so the
// paint stays crisp. `scratch` is a canvas the caller keeps.
export function swayWater(ctx, scratch, t, { y0 = 307, y1 = 360, ease = 8, amp = 1.1, speed = 1.5 } = {}) {
  const screen = ctx.canvas;
  const m = ctx.getTransform();
  const rowAt = (y) => Math.round(m.d * y + m.f);
  const top = Math.max(0, rowAt(y0));
  const bottom = Math.min(screen.height, rowAt(y1));
  const height = bottom - top;
  if (height <= 0) return;
  if (scratch.width !== screen.width) scratch.width = screen.width;
  if (scratch.height < height) scratch.height = height;
  const s = scratch.getContext("2d");
  s.globalCompositeOperation = "copy";
  s.drawImage(screen, 0, top, screen.width, height, 0, 0, screen.width, height);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  const span = y1 - y0;
  for (let y = y0; y < y1; y++) {
    const from = Math.max(top, rowAt(y));
    const to = Math.min(bottom, rowAt(y + 1));
    if (to <= from) continue;
    const d = (y - y0) / span;
    const settle = Math.min(1, (y - y0) / ease);
    // The swells' phase runs slower down the water, so they lengthen as
    // they come near.
    const phase = (y - y0) * (1 - d * 0.35);
    const swell = Math.sin(phase * 0.6 - t * speed) * 0.7 + Math.sin(phase * 0.23 - t * speed * 0.55 + 1.3) * 0.3;
    const shift = Math.round(amp * settle * settle * (3 - 2 * settle) * (0.45 + d * 1.55) * swell * m.a);
    if (!shift) continue;
    ctx.drawImage(scratch, 0, from - top, screen.width, to - from, shift, from, screen.width, to - from);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Mountains

function findPeaks(line, reach = 6) {
  const peaks = [];
  for (let i = 1; i < line.length - 1; i++) {
    let top = true;
    for (let j = Math.max(0, i - reach); j <= Math.min(line.length - 1, i + reach); j++) {
      if (line[j][1] < line[i][1]) {
        top = false;
        break;
      }
    }
    if (top && (!peaks.length || i - peaks.at(-1) > reach)) peaks.push(i);
  }
  return peaks;
}

// A mountain range through `pts`: lit faces to the west, shadowed faces to
// the east, gullies down the fall line, snow on the high ground (above row
// `o.snow`), fog over its foot, and a thin rim of the sky's light along the
// crest. Colors: body, foot, shade, rim, fog; amounts: shadeAlpha, rimAlpha,
// haze, rough; `seed` keeps its strokes in place. Returns the crest line.
export function paintRange(ctx, pts, o) {
  const rand = randomSeed(o.seed);
  const noise = makeNoise(o.seed);
  const line = sampleCurve(pts, 6).map(([x, y]) => [x, y + noise(x / 9) * o.rough + noise(x / 3.1 + 50) * o.rough * 0.32]);
  const top = Math.min(...line.map((p) => p[1]));
  const outline = () => {
    ctx.beginPath();
    ctx.moveTo(line[0][0], o.bottom);
    for (const [x, y] of line) ctx.lineTo(x, y);
    ctx.lineTo(line.at(-1)[0], o.bottom);
    ctx.closePath();
  };
  outline();
  ctx.fillStyle = o.body;
  ctx.fill();
  ctx.save();
  outline();
  ctx.clip();
  // Interlocking lower ridges follow the crest instead of cutting it
  // with a horizontal color boundary.
  ctx.beginPath();
  ctx.moveTo(line[0][0], o.bottom);
  for (const [x, y] of line) ctx.lineTo(x, lerp(y, o.bottom, 0.48 + noise(x / 36) * 0.18));
  ctx.lineTo(line.at(-1)[0], o.bottom);
  ctx.fillStyle = o.foot;
  ctx.fill();
  if (o.snow) {
    ctx.beginPath();
    ctx.moveTo(line[0][0], line[0][1] - 4);
    for (const [x, y] of line) ctx.lineTo(x, y - 4);
    for (let i = line.length - 1; i >= 0; i--) {
      const x = line[i][0];
      const drip = Math.max(0, noise(x / 2.3 + 40)) * 10;
      ctx.lineTo(x, o.snow + noise(x / 7 + 20) * 4 + drip);
    }
    ctx.closePath();
    ctx.fillStyle = verticalCel(ctx, top, o.snow + 12, [[0, rgba("#c4e6ea", 0.62)], [1, rgba("#a9d2da", 0.22)]]);
    ctx.fill();
  }
  // Shadowed east faces: from each summit down to the next valley, with a
  // broken spine down from the summit.
  const peaks = findPeaks(line, 4);
  for (const [n, p] of peaks.entries()) {
    const end = n + 1 < peaks.length ? peaks[n + 1] : line.length - 1;
    let v = p;
    for (let i = p; i <= end; i++) if (line[i][1] > line[v][1]) v = i;
    if (v - p < 2) continue;
    const [px, py] = line[p];
    const rise = (o.bottom - py) * rand(0.65, 1.12);
    const span = Math.min(line[v][0] - px, rise * rand(0.38, 0.8));
    const spineX = px + span * 0.42;
    // Split the sunward slope into large, angular planes.
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - span * rand(0.3, 1), py + rise * rand(0.36, 0.72));
    if (rand() < 0.55) {
      ctx.lineTo(px - span * 0.18, py + rise * 0.32);
      ctx.lineTo(px - span * rand(0.21, 0.57), py + rise * 0.74);
    }
    ctx.lineTo(px + span * 0.18, py + rise * rand(0.31, 0.64));
    ctx.lineTo(px + span * 0.06, py + rise * 0.18);
    ctx.fillStyle = rgba(o.rim, rand(0.2, 0.44));
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px, py);
    for (let i = p; i <= v; i++) ctx.lineTo(line[i][0], line[i][1]);
    ctx.lineTo(line[v][0] - span * 0.34, lerp(line[v][1], o.bottom, 0.62));
    ctx.lineTo(line[v][0], o.bottom);
    ctx.lineTo(spineX, o.bottom);
    ctx.lineTo(spineX - 4, lerp(py, o.bottom, 0.58));
    ctx.lineTo(spineX + 1, lerp(py, o.bottom, 0.53));
    ctx.lineTo(lerp(px, spineX, 0.3), lerp(py, o.bottom, 0.24));
    ctx.closePath();
    ctx.fillStyle = rgba(o.shade, o.shadeAlpha * 2.25);
    ctx.fill();
  }
  // Gullies down the fall line.
  for (let i = 3; i < line.length; i += 3) {
    const [x, y] = line[i];
    const slope = (y - line[i - 3][1]) / (x - line[i - 3][0] || 1);
    const length = rand(4, Math.max(5, (o.bottom - y) * 0.35));
    const drift = slope * length * 0.9 + rand(-2, 2);
    const lit = slope < 0;
    blade(ctx, rgba(lit ? o.rim : o.shade, lit ? 0.3 : 0.34), x, y + 0.8, x + drift, y + length, rand(2, 7), rand(-1.5, 1.5));
  }
  // Fog settles over the foot of the range.
  ctx.fillStyle = vgrad(ctx, top + (o.bottom - top) * 0.3, o.bottom, [[0, rgba(o.fog, 0)], [1, rgba(o.fog, o.haze)]]);
  ctx.fillRect(line[0][0], top, line.at(-1)[0] - line[0][0], o.bottom - top);
  ctx.restore();
  ctx.beginPath();
  for (const [x, y] of line) ctx.lineTo(x, y);
  ctx.strokeStyle = mix(o.shade, "#191130", 0.55);
  ctx.lineWidth = 1.7;
  ctx.lineJoin = "round";
  ctx.stroke();
  // The crest catches the light of the sky's rivers, brightest on the west
  // faces.
  ctx.lineCap = "round";
  for (let i = 1; i < line.length; i++) {
    const [x0, y0] = line[i - 1], [x1, y1] = line[i];
    const lit = y1 < y0;
    ctx.strokeStyle = rgba(o.rim, lit ? o.rimAlpha : o.rimAlpha * 0.35);
    ctx.lineWidth = lit ? 1.45 : 0.6;
    ctx.beginPath();
    ctx.moveTo(x0, y0 + 1.25);
    ctx.lineTo(x1, y1 + 1.25);
    ctx.stroke();
  }
  return line;
}

// ---------------------------------------------------------------------------
// The ground nearest the viewer

// Grass tufts along the front edge of a walk, drawn after the characters:
// tapered blades that sway and part around the walker, some tipped with a
// flower. Returns draw(ctx, camera, t, playerX, tint = identity).
export function createSmoothTufts(width, seed, { colors, flowers = [], y = 295, spread = 2, count = 150, low = 4, high = 10, flowerChance = 0.18 }) {
  const rand = randomSeed(seed);
  const tufts = Array.from({ length: count }, () => {
    const n = Math.floor(rand(3, 6));
    return {
      x: rand(0, width), y: y + rand(-spread, spread), phase: rand(0, tau),
      flower: flowers.length && rand() < flowerChance ? flowers[Math.floor(rand(0, flowers.length))] : null,
      blades: Array.from({ length: n }, (_, k) => ({
        dx: (k - n / 2) * rand(0.5, 0.9), h: rand(low, high), lean: rand(-0.35, 0.35), width: rand(0.7, 1.1),
        color: colors[Math.floor(rand(0, colors.length))],
      })),
    };
  }).sort((a, b) => a.y - b.y);
  return (ctx, camera, t, playerX, tint = (c) => c) => {
    const right = camera + (ctx.canvas.w ?? ctx.canvas.width) + 12;
    ctx.save();
    ctx.translate(-camera, 0);
    for (const tuft of tufts) {
      if (tuft.x < camera - 12 || tuft.x > right) continue;
      const near = tuft.x - playerX;
      const push = Math.abs(near) < 9 ? Math.sign(near || 1) * (1 - Math.abs(near) / 9) * 0.9 : 0;
      const wind = Math.sin(t * 1.3 + tuft.phase + tuft.x * 0.04) * 0.18;
      let tip = null;
      for (const b of tuft.blades) {
        const bend = b.lean + wind + push;
        const x = tuft.x + b.dx;
        const tx = x + Math.sin(bend) * b.h, ty = tuft.y - Math.cos(bend) * b.h;
        blade(ctx, tint(b.color), x, tuft.y, tx, ty, b.width, Math.sin(bend) * b.h * 0.15);
        if (!tip || ty < tip[1]) tip = [tx, ty];
      }
      if (tuft.flower) disc(ctx, tint(tuft.flower), tip[0], tip[1], 0.8);
    }
    ctx.restore();
  };
}

// A cosmos flower on its stem: eight soft petals round a golden eye.
export function cosmosFlower(ctx, x, y, height, color, lean = 0) {
  const tx = x + lean, ty = y - height;
  ctx.strokeStyle = "#3f6a3c";
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + lean * 0.2, y - height * 0.6, tx, ty);
  ctx.stroke();
  leaf(ctx, "#5b8a4e", x + lean * 0.3, y - height * 0.4, 2.6, 0.5, -Math.PI * 0.75);
  for (let k = 0; k < 8; k++) leaf(ctx, color, tx, ty, 2.1, 0.75, (k / 8) * tau);
  disc(ctx, "#f2c14e", tx, ty, 0.6);
}

// ---------------------------------------------------------------------------
// Things of the places

// A tapered branch along a bow, `w0` wide at the start and `w1` at the end.
export function taper(ctx, fill, x0, y0, cx, cy, x1, y1, w0, w1) {
  const n0 = Math.hypot(cx - x0, cy - y0) || 1, n1 = Math.hypot(x1 - cx, y1 - cy) || 1;
  const ax = -(cy - y0) / n0, ay = (cx - x0) / n0;
  const bx = -(y1 - cy) / n1, by = (x1 - cx) / n1;
  const mx = (ax + bx) / 2, my = (ay + by) / 2;
  const wm = (w0 + w1) / 2;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x0 + ax * w0 / 2, y0 + ay * w0 / 2);
  ctx.quadraticCurveTo(cx + mx * wm / 2, cy + my * wm / 2, x1 + bx * w1 / 2, y1 + by * w1 / 2);
  ctx.lineTo(x1 - bx * w1 / 2, y1 - by * w1 / 2);
  ctx.quadraticCurveTo(cx - mx * wm / 2, cy - my * wm / 2, x0 - ax * w0 / 2, y0 - ay * w0 / 2);
  ctx.closePath();
  ctx.fill();
}

// A spirit lily (a spider lily, cyan): a thin stem, six recurved petals and
// long stamens. Pair it with a glow in "lighter".
export function spiderLily(ctx, x, y, h, lean) {
  const hx = x + lean, hy = y - h;
  ctx.strokeStyle = "#2c6660";
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + lean * 0.2, y - h * 0.6, hx, hy);
  ctx.stroke();
  for (let j = 0; j < 6; j++) {
    const a = -Math.PI / 2 + (j - 2.5) * 0.55;
    leaf(ctx, j % 2 ? "#7fdcf5" : "#9fe8ff", hx, hy, 2.3, 0.45, a + Math.sign(j - 2.5) * 0.3);
  }
  ctx.strokeStyle = rgba("#e2fbff", 0.85);
  ctx.lineWidth = 0.18;
  for (let j = 0; j < 5; j++) {
    const a = -Math.PI / 2 + (j - 2) * 0.42;
    const ex = hx + Math.cos(a) * 3.4, ey = hy + Math.sin(a) * 3.4;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.quadraticCurveTo(hx + Math.cos(a) * 2, hy + Math.sin(a) * 2 - 0.6, ex, ey);
    ctx.stroke();
    disc(ctx, "#f4ffff", ex, ey, 0.22);
  }
  disc(ctx, "#e8ffff", hx, hy, 0.5);
}

// A cempasuchil head: a round ruffled bloom, lit from the upper left.
// Baked once per color at high detail so live crowns and floating blooms stamp
// without allocating radial gradients every frame.
const marigoldSprites = new Map();
function marigoldSprite(color) {
  let sprite = marigoldSprites.get(color);
  if (!sprite) {
    const r = 12, pad = 2, size = (r + pad) * 2;
    sprite = surface(size, size, (c) => {
      const cx = size / 2, cy = size / 2;
      const g = c.createRadialGradient(cx - r * 0.25, cy - r * 0.35, r * 0.1, cx, cy, r);
      c.fillStyle = celBands(g, [[0, "#ffe08a"], [0.55, color], [1, mix(color, "#8a3416", 0.48)]]);
      c.beginPath();
      c.arc(cx, cy, r, 0, tau);
      c.fill();
      c.strokeStyle = rgba("#a8441a", 0.45);
      c.lineWidth = 0.18 * (r / 2.2);
      for (let j = 0; j < 2; j++) {
        c.beginPath();
        c.arc(cx, cy + r * 0.15, r * (0.35 + j * 0.28), Math.PI * 1.1, Math.PI * 1.9);
        c.stroke();
      }
    }, 2);
    marigoldSprites.set(color, sprite);
  }
  return sprite;
}

export function marigoldBloom(ctx, x, y, r, color = "#f7a334") {
  if (r <= 0) return;
  const sprite = marigoldSprite(color);
  const size = sprite.w * (r / 12);
  ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
}

// Overlapping ruffled petals for a flower worn in the hair, seen close up.
const marigoldRuff = new Path2D("M-1 0 Q-1.15 -.35 -.83 -.48 Q-.96 -.77 -.57 -.8 Q-.52 -1.1 -.24 -.93 Q0 -1.19 .24 -.92 Q.55 -1.03 .6 -.73 Q.96 -.8 .89 -.49 Q1.17 -.34 .96 -.09 Q1.16 .2 .88 .36 Q.94 .67 .61 .7 Q.5 1.06 .22 .88 Q-.04 1.14 -.27 .9 Q-.59 1.01 -.66 .72 Q-.98 .72 -.9 .42 Q-1.18 .29 -1 0Z");
export function hairMarigold(ctx, x, y, radius) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius, radius * 0.92);
  ctx.fillStyle = "#aa542d";
  ctx.fill(marigoldRuff);
  for (const [dx, dy, scale, angle, color] of [
    [-0.04, -0.14, 0.84, 0.4, "#db8034"],
    [0.09, -0.24, 0.58, -0.45, "#efab4b"],
    [-0.02, -0.13, 0.31, 0.3, "#de893a"],
  ]) {
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    ctx.fill(marigoldRuff);
    ctx.restore();
  }
  ctx.restore();
}

// A candle or brazier flame, `h` tall and `w` wide at the base.
// Baked once at high detail and scaled into place per flicker.
let flameCanvas = null;
function getFlameSprite() {
  if (!flameCanvas) {
    const w = 10, h = 30, cx = 12, baseY = 33;
    flameCanvas = surface(24, 40, (c) => {
      c.fillStyle = celFill(c, cx - 3, baseY, cx + 3, baseY - h, "#fff4c8", "#ffb347", "#ff782e");
      c.beginPath();
      c.moveTo(cx - w, baseY);
      c.quadraticCurveTo(cx - w, baseY - h * 0.5, cx, baseY - h);
      c.quadraticCurveTo(cx + w, baseY - h * 0.5, cx + w, baseY);
      c.quadraticCurveTo(cx, baseY + w * 0.6, cx - w, baseY);
      c.fill();
    }, 2);
  }
  return flameCanvas;
}

export function flame(ctx, x, y, h, w) {
  if (h <= 0 || w <= 0) return;
  const sx = w / 10, sy = h / 30;
  ctx.drawImage(getFlameSprite(), x - 12 * sx, y - 33 * sy, 24 * sx, 40 * sy);
}

// A glowing paw print, fading.
export function pawPrint(ctx, x, y, alpha, color = "#9ff5e4") {
  ctx.fillStyle = rgba(color, alpha);
  ctx.beginPath();
  ctx.ellipse(x, y, 1.1, 0.55, 0, 0, tau);
  ctx.fill();
  for (const dx of [-1.2, -0.4, 0.4, 1.2]) {
    ctx.beginPath();
    ctx.ellipse(x + dx, y - 0.9 - (Math.abs(dx) < 1 ? 0.2 : 0), 0.32, 0.24, 0, 0, tau);
    ctx.fill();
  }
}

// Papel picado: cut paper flags on a sagging string, a diamond and small
// holes cut through each, a scalloped hem that flutters.
let papelFlag = null;
function getPapelFlag() {
  if (!papelFlag) {
    papelFlag = new Path2D();
    papelFlag.moveTo(0, 0);
    papelFlag.lineTo(9, 0);
    papelFlag.lineTo(9, 7.4);
    for (let k = 0; k < 4; k++) papelFlag.quadraticCurveTo(9 - k * 2.25 - 1.1, 9, 9 - (k + 1) * 2.25, 7.4);
    papelFlag.closePath();
    papelFlag.moveTo(4.5, 2.2);
    papelFlag.lineTo(6.1, 3.9);
    papelFlag.lineTo(4.5, 5.6);
    papelFlag.lineTo(2.9, 3.9);
    papelFlag.closePath();
    for (const [hx, hy] of [[1.6, 2.2], [7.4, 2.2], [1.6, 5.6], [7.4, 5.6]]) {
      papelFlag.moveTo(hx + 0.55, hy);
      papelFlag.arc(hx, hy, 0.55, 0, tau);
    }
  }
  return papelFlag;
}

export function papelPicado(ctx, x1, y1, x2, y2, t, colors, { spacing = 14, sag = 12, string = "#725860" } = {}) {
  const count = Math.floor((x2 - x1) / spacing);
  const at = (f) => [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f + Math.sin(f * Math.PI) * sag];
  ctx.strokeStyle = string;
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  for (let k = 0; k <= 24; k++) {
    const [x, y] = at(k / 24);
    if (k === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  const flag = getPapelFlag();
  for (let i = 1; i < count; i++) {
    const [x, y] = at(i / count);
    ctx.save();
    ctx.translate(x, y);
    ctx.transform(1, 0, Math.sin(t * 2.6 + i) * 0.16, 1, 0, 0);
    const paper = colors[i % colors.length];
    ctx.fillStyle = celFill(ctx, 0, 0, 10, 2, mix(paper, "#fff4c8", 0.26), paper, mix(paper, "#452240", 0.28));
    ctx.fill(flag, "evenodd");
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    ctx.fillRect(0, 0, 9, 0.8);
    ctx.restore();
  }
}
