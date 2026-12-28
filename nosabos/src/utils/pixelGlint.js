// Small pixel art shared by the app and /nahuatl: outlined shapes, and the glint
// that sweeps across the secret keys.

// Fills a w×h grid with paint(fill), then outlines it: the pixels to draw, as
// [x, y, color]. fill(x, y, w, h, null) erases.
export function outlinedPixels(width, height, paint, outline = "#2b2233") {
  const grid = new Map();
  const fill = (x, y, w, h, color) => {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        if (color) grid.set(i + j * width, color);
        else grid.delete(i + j * width);
      }
    }
  };
  paint(fill);
  const pixels = [];
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const color = grid.get(i + j * width);
      const edge =
        !color &&
        [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
          const a = i + dx,
            b = j + dy;
          return a >= 0 && a < width && b >= 0 && b < height && grid.has(a + b * width);
        });
      if (color || edge) pixels.push([i, j, color || outline]);
    }
  }
  return pixels;
}

// Paints the pixels into the canvas, with a glint that sweeps across them every
// few seconds (still, with reduced motion). shine is what each color turns into
// under the glint. Returns a stop function.
export function paintWithGlint(canvas, { width, height, pixels, shine, scale = 1 }) {
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  const draw = (glint) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const [x, y, color] of pixels) {
      const band = glint === null ? -1 : x + y * 0.6 - glint;
      ctx.fillStyle = band >= 0 && band < 3 ? shine[color] || color : color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  };
  draw(null);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  let frame = 0;
  let timer = 0;
  let start = 0;
  let shown = null;
  const sweep = (now) => {
    start ||= now;
    // One texel at a time, like the rest of the pixel art.
    const glint = Math.floor((now - start) * 0.08) - 14;
    if (glint > width) {
      draw(null);
      start = 0;
      shown = null;
      timer = window.setTimeout(() => (frame = requestAnimationFrame(sweep)), 2800);
      return;
    }
    if (glint !== shown) draw((shown = glint));
    frame = requestAnimationFrame(sweep);
  };
  timer = window.setTimeout(() => (frame = requestAnimationFrame(sweep)), 600);
  return () => {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
  };
}
