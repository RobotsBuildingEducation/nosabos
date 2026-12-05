// All coordinates are native game pixels. A seed keeps the same stones, leaves
// and roof tiles in place when the player revisits the village.
export function randomSeed(seed) {
  return (min = 0, max = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return min + (seed / 4294967296) * (max - min);
  };
}

export function surface(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  return canvas;
}

export function rect(ctx, color, x, y, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Scanline ellipses keep foliage and clouds on the same grid as the dog.
export function oval(ctx, color, x, y, rx, ry) {
  ctx.fillStyle = color;
  const height = Math.max(1, Math.round(ry));
  for (let dy = -height; dy <= height; dy++) {
    const dx = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / height) ** 2)));
    ctx.fillRect(Math.round(x) - dx, Math.round(y) + dy, 2 * dx + 1, 1);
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
  const steps = Math.ceil(Math.max(Math.abs(x2 - x), Math.abs(y2 - y), 1));
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    ctx.fillRect(
      Math.round(x + ((x2 - x) * i) / steps),
      Math.round(y + ((y2 - y) * i) / steps),
      weight,
      weight,
    );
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
