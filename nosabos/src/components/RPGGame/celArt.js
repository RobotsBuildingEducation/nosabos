// Canvas paths use logical coordinates. The backing resolution never controls
// the size of a character or object in the world.
export function surface(width, height, scale = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  ctx.scale(canvas.width / width, canvas.height / height);
  return ctx;
}

export function brush(ctx, ink = "#302335", weight = 3) {
  ctx.lineCap = ctx.lineJoin = "round";

  function paint(shape, color, stroke = ink, width = weight) {
    const path = typeof shape === "string" ? new Path2D(shape) : shape;
    if (color) {
      ctx.fillStyle = color;
      ctx.fill(path);
    }
    if (stroke) {
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.stroke(path);
    }
    return path;
  }
  function oval(x, y, rx, ry, ...style) {
    const path = new Path2D();
    path.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    return paint(path, ...style);
  }
  function box(x, y, w, h, r, ...style) {
    const path = new Path2D();
    path.roundRect(x, y, w, h, r);
    return paint(path, ...style);
  }
  function clip(path, draw) {
    ctx.save();
    ctx.clip(path);
    draw();
    ctx.restore();
  }
  function line(shape, color = ink, width = weight) {
    paint(shape, null, color, width);
  }
  // A second, offset silhouette cuts a crisp shadow along the lower rim.
  function cel(x, y, rx, ry, base, shadow, stroke = ink) {
    const path = oval(x, y, rx, ry, shadow, null);
    clip(path, () => oval(x - rx * 0.09, y - ry * 0.2, rx, ry, base, null));
    return paint(path, null, stroke);
  }
  return { ctx, paint, oval, box, clip, line, cel };
}

// Drawing tools for anything alive: outlined shapes with shading cut to the
// silhouette, bendy limbs, and the shared eyes and mouth.
export function figure(ctx, ink, weight) {
  const b = brush(ctx, ink, weight);
  const { paint, clip, oval, line } = b;

  function form(shape, base, inside, stroke = ink, width = weight) {
    const path = typeof shape === "string" ? new Path2D(shape) : shape;
    paint(path, base, null);
    if (inside) clip(path, inside);
    if (stroke) paint(path, null, stroke, width);
    return path;
  }
  function ellipse(x, y, rx, ry, turn = 0) {
    const path = new Path2D();
    path.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
    return path;
  }
  function round(x, y, w, h, r) {
    const path = new Path2D();
    path.roundRect(x, y, w, h, r);
    return path;
  }
  function at(x, y, turn, draw, sx = 1, sy = sx) {
    ctx.save();
    ctx.translate(x, y);
    if (turn) ctx.rotate(turn);
    if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    draw();
    ctx.restore();
  }
  const dot = (x, y, rx, ry, color) => oval(x, y, rx, ry, color, null);
  // An arm or leg through its joints, with a soft bend at the middle one.
  function limb([start, bend, end], width, color, shadow) {
    const d = end
      ? `M${start[0]} ${start[1]} Q${bend[0]} ${bend[1]} ${end[0]} ${end[1]}`
      : `M${start[0]} ${start[1]} L${bend[0]} ${bend[1]}`;
    line(d, ink, width + weight * 1.75);
    line(d, color, width);
    if (shadow) at(width * 0.22, width * 0.12, 0, () => line(d, shadow, width * 0.5));
  }
  // Several shapes sharing one outline.
  function union(paths, color, width = weight) {
    for (const path of paths) paint(path, null, ink, width * 2);
    for (const path of paths) paint(path, color, null);
  }
  function eye(x, y, rx, ry, glint, { color = ink, blink = 0, happy = false, look = 0 } = {}) {
    if (happy) {
      line(`M${x - rx} ${y + 0.5} Q${x} ${y - ry * 0.95} ${x + rx} ${y + 0.5}`, color, 0.72);
      return;
    }
    if (blink > 0.55) {
      line(`M${x - rx} ${y + 0.1} Q${x} ${y + 1.1} ${x + rx} ${y + 0.1}`, color, 0.66);
      return;
    }
    const h = ry * (1 - blink * 0.8);
    form(ellipse(x, y, rx, h), color, () => dot(x + look * 0.2, y + h * 0.72, rx * 0.72, h * 0.42, glint), null);
    const shine = x - rx * 0.3 + look * 0.5;
    dot(shine, y - h * 0.38, rx * 0.36, h * 0.3, "#ffffff");
    dot(shine + rx * 0.72, y + h * 0.3, rx * 0.16, h * 0.13, "#ffffff");
  }
  // A small smile that opens into a laugh as `open` goes from 0 to 1.
  function mouth(x, y, open, width = 1.5) {
    const dark = "#772e46";
    if (open < 0.12) {
      line(`M${x - width * 0.55} ${y - 0.1} q${width * 0.55} .85 ${width * 1.1} 0`, dark, 0.5);
      return;
    }
    const h = 0.55 + open * 1.6;
    form(
      `M${x - width * 0.72} ${y - 0.45} Q${x} ${y - 0.15} ${x + width * 0.72} ${y - 0.45} Q${x + width * 0.62} ${y - 0.45 + h} ${x} ${y - 0.4 + h} Q${x - width * 0.62} ${y - 0.45 + h} ${x - width * 0.72} ${y - 0.45}Z`,
      dark,
      () => dot(x, y - 0.1 + h, width * 0.55, h * 0.55, "#f57683"),
      dark,
      0.4,
    );
  }
  return { ...b, form, ellipse, round, at, dot, limb, union, eye, mouth };
}
