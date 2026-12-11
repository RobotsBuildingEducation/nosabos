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
