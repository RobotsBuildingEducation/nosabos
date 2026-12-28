import { board, paper } from "./studio";
import { placeFloor } from "./interiors";

// World-space patterns: course lengths and dappled light continue across
// tile seams, including under the collision footprints of furniture.
function lawn(b) {
  const { width: w, height: h, grad, rand, pick, fill, rect, style: s } = b;
  const [shadow, grass, tip] = s.grass;
  rect(0, 0, w, h, grad(0, 0, w * 0.32, h, shadow, grass, grass, shadow));
  for (let i = 0; i < (w * h) / 1650; i++) {
    const x = rand(0, w),
      y = rand(0, h);
    b.at(
      x,
      y,
      rand(-0.22, 0.16),
      () => {
        fill(
          "M-23 2L-7 -2 -10 -3 12 -4 8 -1 27 0 2 3 7 5 -17 6 -9 3Z",
          pick([tip + "24", shadow + "1a", tip + "26"]),
        );
      },
      rand(0.55, 2.35),
    );
  }
  for (let j = 0; j < (w * h) / 445; j++) {
    const x = rand(0, w),
      y = rand(0, h);
    b.at(
      x,
      y,
      rand(-0.1, 0.3),
      () => {
        fill(
          "M-4 1L-6 -2 -2 -.4 -2 -5 .6 -.5 4 -3 2 1Z",
          pick([tip + "a5", shadow + "67", tip + "96"]),
        );
        if (j % 6 === 0) b.dot(5, -1, 1.5, 1, paper);
      },
      rand(0.3, 0.94),
    );
  }
}

function masonry(b, road) {
  const { width: w, height: h, rand, rect, pick, style: s, line } = b;
  const size = road ? 38 : 58;
  const [lo, mid, hi] = s.stone;
  rect(0, 0, w, h, b.grad(0, 0, w * 0.33, h, lo, mid, mid, lo));
  for (let y = 0, j = 0; y < h; y += size * 0.57, j++) {
    for (let x = -(j % 2) * size * 0.5; x < w; x += size) {
      const k = size * 0.57;
      const shape = `M${x} ${y + 1}l3 -1 h${size - 7}l4 3v${k - 6}l-2 3h-${size - 6}l-4 -3Z`;
      b.paint(
        shape,
        pick([hi + "24", mid + "55", lo + "24", hi + "38"]),
        lo + "96",
        1.12,
      );
      line(
        `M${x + 1} ${y + k - 4}V${y + 4}l4 -2h${size - 10}`,
        hi + "b5",
        1.65,
      );
      if (rand(0, 1) < 0.42)
        b.fill(`M${x + size - 23} ${y + k - 1}l6 -2 7 1 8 -4v4Z`, lo + "86");
    }
  }
}

export function surfacePattern(w, h, style, seed, detail, road = false) {
  const b = board(w, h, seed, style, 1.6);
  if (style.place) placeFloor(b, w, h, style.place.floor);
  else if (detail === "grass") lawn(b);
  else if (detail === "dirt") {
    b.rect(0, 0, w, h, style.stone[1]);
    for (let j = 0; j < (w * h) / 215; j++)
      b.dot(
        b.rand(0, w),
        b.rand(0, h),
        b.rand(1, 5),
        b.rand(0.5, 2),
        b.pick(style.stone) + "9b",
      );
  } else masonry(b, road);
  return b.ctx.canvas;
}

export function directLight(ctx, w, h, style, seed, windows) {
  const { rand, pick } = board(1, 1, seed, style, 1);
  const shade = style.shade;
  const path = new Path2D();
  if (style.outside) {
    // Shape the edges of the tree shadow, keeping one open band of sun.
    for (const side of [0, w]) {
      for (let y = -10; y < h + 100; y += rand(19, 72)) {
        const radius = rand(0.08, 0.23) * w * (side ? 0.69 : 1);
        for (let j = 0; j < 19; j++) {
          const a = rand(-0.88, 0.88);
          let x = side + radius * rand(0.12, 0.9) * (side ? -1 : 1);
          let v = y + a * 48 + x * 0.45;
          path.moveTo(x, v);
          path.ellipse(x, v, rand(12, 61), rand(6, 28), 0.52, 0, Math.PI * 2);
        }
      }
    }
    path.rect(0, 0, w, 58);
    for (let x = 0; x < w; x += rand(25, 82))
      path.addPath(
        new Path2D(
          `M${x} 54l${rand(39, 109)} ${rand(30, 65)}h${rand(13, 84)}L${x + 43} 54Z`,
        ),
      );
    ctx.fillStyle = shade + "46";
    ctx.fill(path);
    for (let i = 0; i < (w * h) / 3100; i++) {
      const x = rand(0, w),
        y = rand(0, h);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rand(-1, 1));
      ctx.scale(rand(0.5, 1.6), rand(0.55, 0.9));
      ctx.fillStyle = pick(style.blossom.slice(2)) + "d0";
      ctx.fill(new Path2D("M-3 0Q-1 -3 3 -1L2 0 3 1Q-1 3 -3 0"));
      ctx.restore();
    }
  } else {
    path.rect(0, 0, w, h);
    const light = ctx.createLinearGradient(0, 0, 0, h);
    light.addColorStop(0, shade + "66");
    light.addColorStop(0.45, shade + "27");
    light.addColorStop(1, shade + "64");
    ctx.fillStyle = light;
    ctx.fill(path);
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    if (style.place?.spotlights) {
      // Lamps in the rig above: a hard cone ending in a pool on the boards.
      for (const [from, x, y] of [[0.3, 0.5, 0.33], [0.72, 0.5, 0.33], [0.06, 0.24, 0.68], [0.94, 0.76, 0.68]]) {
        const [cx, cy] = [x * w, y * h];
        const [rx, ry] = [w * 0.125, h * 0.11];
        ctx.fillStyle = style.glow + "1c";
        ctx.fill(new Path2D(`M${from * w - 9} 40h18L${cx + rx} ${cy}A${rx} ${ry} 0 0 1 ${cx - rx} ${cy}Z`));
        for (const [k, tone] of [[1, "2e"], [0.78, "2a"]]) {
          const pool = new Path2D();
          pool.ellipse(cx, cy, rx * k, ry * k, 0, 0, Math.PI * 2);
          ctx.fillStyle = style.glow + tone;
          ctx.fill(pool);
        }
      }
      ctx.restore();
      return;
    }
    for (const x of windows) {
      ctx.save();
      ctx.translate(x * 48 - 47, 45);
      ctx.transform(1, 0, 0.53, 1, 0, 0);
      const sun = ctx.createLinearGradient(0, 0, 0, h * 0.97);
      sun.addColorStop(0, style.glow + "ac");
      sun.addColorStop(0.6, style.glow + "45");
      sun.addColorStop(1, style.glow + "00");
      ctx.fillStyle = sun;
      for (const a of [0, 52])
        for (let q = 0; q * 82 < h; q++) ctx.fillRect(a, q * 82, 47, 75);
      ctx.globalAlpha = 0.44;
      ctx.fillRect(-37, 0, 147, h);
      ctx.fillRect(122, 0, 14, h);
      ctx.restore();
    }
    ctx.restore();
  }
}
