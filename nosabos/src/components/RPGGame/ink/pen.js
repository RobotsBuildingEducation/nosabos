import { figure } from "../celArt.js";

// Pen and flat colour for everything alive. One light, up and to the left,
// decides where an outline swells, where a form turns into shade and which
// edge catches the sun; nobody paints a shadow by hand in the wrong place.
export const INK = "#1d1433";

const lerp = (a, b, t) => a + (b - a) * t;
export const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

function curve([x0, y0, cx, cy, x1, y1], t) {
  const s = 1 - t;
  return [
    s * s * x0 + 2 * s * t * cx + t * t * x1,
    s * s * y0 + 2 * s * t * cy + t * t * y1,
    2 * s * (cx - x0) + 2 * t * (x1 - cx),
    2 * s * (cy - y0) + 2 * t * (y1 - cy),
  ];
}

// A ribbon along a bend: hair strands, lashes, sleeves and legs.
function ribbon(bend, half, steps = 12) {
  const left = [];
  const right = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [x, y, dx, dy] = curve(bend, t);
    const d = Math.hypot(dx, dy) || 1;
    const w = half(t);
    left.push([x - (dy / d) * w, y + (dx / d) * w]);
    right.unshift([x + (dy / d) * w, y - (dx / d) * w]);
  }
  const path = new Path2D();
  [...left, ...right].forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}

// `sun` is -1 when the caller has mirrored the canvas, so the light stays put.
export function pen(ctx, { sun = 1, weight = 0.62 } = {}) {
  const k = figure(ctx, INK, weight);
  const asPath = (d) => (typeof d === "string" ? new Path2D(d) : d);
  const fill = (d, color) => {
    ctx.fillStyle = color;
    ctx.fill(asPath(d));
  };
  const moved = (dx, dy, draw) => {
    ctx.save();
    ctx.translate(dx, dy);
    draw();
    ctx.restore();
  };

  // Ink hugs the outside of a form and swells away from the light.
  function outline(d, w = weight) {
    const path = asPath(d);
    ctx.strokeStyle = INK;
    ctx.lineWidth = w * 1.5;
    ctx.stroke(path);
    ctx.lineWidth = w * 1.75;
    moved(w * 0.26 * sun, w * 0.36, () => ctx.stroke(path));
    return path;
  }

  // Three flat values cut from the silhouette itself. tones: light, base, shade.
  function cel(d, [light, base, shade], { dx = 1.1, dy = 0.7, rim = 0.42, w = weight, draw } = {}) {
    const path = asPath(d);
    if (w) outline(path, w);
    fill(path, light);
    ctx.save();
    ctx.clip(path);
    ctx.translate(rim * sun, rim * 1.1);
    fill(path, shade);
    ctx.clip(path);
    ctx.translate((-dx - rim) * sun, -dy - rim * 1.1);
    fill(path, base);
    ctx.restore();
    if (draw) k.clip(path, draw);
    return path;
  }

  // Several forms under one outline, for limbs that grow out of a body.
  function together(forms, tones, options = {}) {
    const path = new Path2D();
    for (const d of forms) path.addPath(asPath(d));
    for (const d of forms) outline(d, options.w);
    return cel(path, tones, { ...options, w: 0 });
  }

  // A pen stroke that starts and ends in nothing. `peak` is where it presses.
  function flick(bend, width, color = INK, peak = 0.4) {
    fill(
      ribbon(bend, (t) =>
        (width / 2) *
        (t < peak
          ? Math.sin((t / peak) * Math.PI * 0.5)
          : Math.cos(((t - peak) / (1 - peak)) * Math.PI * 0.5)),
      ),
      color,
    );
  }

  // Wound the same way as the ribbons, so forms under one outline merge.
  function ball(x, y, rx, ry = rx) {
    const path = new Path2D();
    path.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2, true);
    return path;
  }

  const tube = (bend, from, to = from) => ribbon(bend, (t) => lerp(from, to, t) / 2);

  return { ...k, sun, fill, moved, outline, cel, together, flick, tube, ball };
}
