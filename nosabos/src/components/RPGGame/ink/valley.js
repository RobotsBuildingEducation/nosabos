import { board, gold, ink, paper } from "./studio";

// A skyline in map coordinates. Keep the gap between the last ridgeline and
// the street low so even shallow views get a glimpse of the town.
function cloud(b, x, y, w, h) {
  const [body, lit, shadow] = b.style.cloud;
  b.at(
    x,
    y,
    0,
    () => {
      const cloud =
        "M-1 0 Q-.99 -.09 -.75 -.1 Q-.73 -.24 -.61 -.23 Q-.52 -.46 -.4 -.42 Q-.38 -.65 -.24 -.6 C-.15 -1.03 .13 -1.13 .21 -.71 Q.34 -.68 .34 -.44 Q.48 -.49 .53 -.21 Q.64 -.26 .73 -.08 L1 0 L.78 .02 L.9 .06 L-.86 .07 L-.48 .025Z";
      b.form(
        cloud,
        lit,
        () => {
          b.fill(
            "M-1 -.06 Q-.85 -.15 -.79 -.09 Q-.63 -.24 -.45 -.17 Q-.38 -.45 -.2 -.4 Q-.22 -.61 -.03 -.63 Q.04 -.79 .13 -.86 L.6 -1 L1 0V.14H-1Z",
            body,
          );
          b.fill(
            "M-.61 .02 Q-.54 -.17 -.33 -.1 Q-.28 -.25 -.12 -.22 Q-.06 -.46 .14 -.44 Q.26 -.66 .45 -.6L1 .07Z",
            shadow,
          );
          b.fill("M-.2 0L.29 -.08 L.19 -.02L.79 0Z", lit);
        },
        null,
      );
      b.fill("M-.77 .16 L.21 .11L-.46 .2Z M.44 .16L1.15 .11L.93 .17Z", lit);
    },
    w,
    h,
  );
}

function ridges(b, y, height, color, facet) {
  // Recursively split the skyline; a few long slopes, many little breaks.
  const ridge = new Path2D();
  ridge.moveTo(-1, b.height);
  let lastX = -1,
    lastY = y - 17;
  function segment(x0, y0, x1, y1, step) {
    if (step <= 0) {
      ridge.lineTo(x1, y1);
      return;
    }
    const x = (x0 + x1) / 2;
    const v = (y0 + y1) / 2 + b.rand(-1, 1) * (x1 - x0) * 0.096;
    segment(x0, y0, x, v, step - 1);
    segment(x, v, x1, y1, step - 1);
  }
  const peaks = [];
  while (lastX < b.width) {
    const x = lastX + b.rand(130, 320),
      v = y - height * b.rand(0.71, 1.12);
    const right = y - 8 - b.rand(1, 25);
    const peak = lastX + (x - lastX) * b.rand(0.32, 0.69);
    segment(lastX, lastY, peak, v, 5);
    segment(peak, v, x, right, 5);
    peaks.push([peak, v, lastX, lastY]);
    lastX = x;
    lastY = right;
  }
  ridge.lineTo(lastX, b.height);
  ridge.closePath();
  b.fill(ridge, b.grad(0, y - height, 0, y + 25, color, b.style.far[0]));
  b.clip(ridge, () => {
    for (const [x, top, left, base] of peaks) {
      const dx = x - left;
      b.fill(
        `M${left} ${base - 55}L${x + 6} ${top - 15}l-25 40 8 -3 -25 22 -4 -2 -38 34 10 -15 -38 15 -7 10 -19 2 Z`,
        facet,
      );
      b.fill(
        `M${x - dx * 0.44} ${top + 10}L${x} ${top - 9}l22 17 7 9 -23 -10 4 5 -12 -6 -10 11 1 -4 -15 6 3 -5 -21 10Z`,
        b.style.cloud[1] + "a3",
      );
      for (let k = 0; k < 5; k++) {
        b.at(
          x + b.rand(-40, 72),
          top + b.rand(22, 49),
          -0.28,
          () => b.fill("M-45 0L12 -1 41 0 2 1Z", b.style.cloud[0] + "72"),
          b.rand(0.3, 1),
        );
      }
    }
  });
}
function spire(b, x, y, h, color) {
  b.at(
    x,
    y,
    0,
    () => {
      b.rect(-4, -86, 8, 90, color);
      b.rect(-0.7, -107, 1.4, 32, color);
      for (let i = 0; i < 5; i++) {
        b.at(
          0,
          -72 + i * 14,
          0,
          () => {
            b.fill("M-24 -3Q-10 -2 0 -14 Q10 -2 24 -3 L21 1H-21Z", color);
            b.rect(-13, 1, 26, 12, color);
            for (let j = -10; j <= 10; j += 4)
              b.rect(j, 3, 1.7, 4, b.style.night ? gold : "#ffd78b94");
            b.rect(-17, 9, 34, 1.7, color);
          },
          0.66 + 0.08 * i,
        );
      }
      for (let j = 0; j < 5; j++) b.rect(-2, -100 + j * 3, 4, 1.4, color);
    },
    h / 100,
  );
}
function town(b, y, depth, shade) {
  const s = b.style;
  for (let x = -20; x < b.width + 30; ) {
    const w = b.rand(16, 43) * depth;
    const base = y + b.rand(-10, 8);
    const h = b.rand(12, 31) * depth;
    b.rect(x, base - h, w, Math.max(h, b.height - base + h), shade);
    b.fill(
      `M${x - 6} ${base - h + 2} l${w * 0.23} -9h${w * 0.66 + 10}l${w * 0.23} 9Z`,
      shade,
    );
    if (b.random() > 0.55) b.rect(x + 4, base - h - 14, 3, 14, shade);
    b.rect(x, base - h + 2, 2, h, s.cloud[0] + "99");
    for (let j = 4; j < w - 3; j += 6) {
      if (b.random() < 0.53)
        b.rect(
          x + j,
          base - h + 6,
          3.5,
          b.rand(3, 6),
          b.pick([s.sky[3], gold, paper]),
        );
    }
    x += w + b.rand(-2, 6);
  }
}

export function horizon(style, span, seed) {
  const w = span * 60;
  const b = board(w, 390, seed, style);
  const { rect, grad, dot, glow, rand, fill } = b;
  const center = w * 0.5;
  rect(0, 0, w, 390, grad(0, 20, 0, 289, ...style.sky));
  if (style.night)
    for (let i = 0; i < w / 4; i++) {
      let x = rand(0, w),
        y = rand(0, 254),
        r = rand(0.3, 1.2);
      dot(x, y, r, r, paper);
      if (i % 24 === 0)
        fill(`M${x} ${y - 5}l.8 4 3 1 -3 1 -.8 4 -.8 -4 -3 -1 3 -1Z`, paper);
    }
  for (let i = 0; i < 25; i++) {
    const x = rand(0, w),
      y = rand(30, 260);
    rect(x, y, rand(21, 130), rand(0.4, 1.7), style.cloud[1] + "75");
  }
  const sunX = center - 54,
    sunY = 228;
  glow(sunX, sunY, 220, style.glow, 0.87);
  dot(sunX, sunY, 39, 39, style.night ? "#fff9d8" : "#fffbd2");
  if (style.night) {
    dot(sunX + 14, sunY - 10, 32, 32, "#da6397");
    glow(sunX, sunY, 80, "#ffc877", 0.22);
  }
  for (let i = 0; i < 3; i++) {
    for (let x = -30; x < w + 50; x += rand(140, 300)) {
      if (Math.abs(x - sunX) < 133) continue;
      cloud(b, x, rand(68, 159) + i * 43, rand(66, 172), rand(17, 69));
    }
  }
  cloud(b, center - 211, 240, 150, 58);
  cloud(b, center + 194, 213, 156, 74);
  fill(`M${center - 162} 231 l145 -5 -52 4 77 1 -101 3Z`, style.cloud[1]);
  const [far, mid, near, front] = style.far;
  ridges(b, 301, 69, far, style.sky[3] + "83");
  ridges(b, 310, 51, mid, style.cloud[0] + "55");
  rect(
    0,
    267,
    w,
    65,
    grad(0, 267, 0, 332, style.sky[2] + "00", style.sky[3] + "99"),
  );
  town(b, 335, 0.65, near);
  if (style.theme === "civic") {
    for (let i = 0; i < 3; i++) {
      const x = center + 67 + i * 36,
        h = [67, 105, 53][i];
      rect(x, 325 - h, 33, h, near);
      rect(x + 2, 313 - h, 20, 14, near);
      rect(x + 3, 307 - h, 1, 14, near);
      for (let j = 0; j < h - 9; j += 7)
        rect(x + 3, 328 - h + j, 26, 2, style.sky[3] + "98");
    }
    for (let j = 0; j < 2; j++) {
      const x = center - 140 + j * 25;
      rect(x, 273, 5, 65, near);
      b.line(`M${x} 272 q-28 22 -67 5`, near, 1);
    }
  } else spire(b, center + 89, 318, 100, near);
  town(b, 354, 1.08, front);
  for (let i = 0; i < 7; i++) {
    const x = center + rand(-49, 64),
      y = rand(170, 224);
    b.at(
      x,
      y,
      rand(-0.3, 0.3),
      () => fill("M-7 -2Q-2 -2 0 1Q1 -2 6 -3Q1 -.6 0 3Q-2 0 -7 -2", near),
      rand(0.43, 0.86),
    );
  }
  glow(sunX, sunY + 21, 146, style.glow, 0.6);
  return b.ctx.canvas;
}

// A second depth plane. Wires follow independent catenaries between poles.
export function streetLine(style, span, seed) {
  const w = span * 60,
    b = board(w, 390, seed, style);
  const { rect, line, at, fill } = b;
  const step = Math.min(540, span * 24);
  const pole = style.night ? "#211634" : "#432642";
  for (let x = w / 2 - step * 1.5; x < w + step; x += step) {
    const y = 86 + 9 * Math.sin(x * 0.003);
    rect(x - 3, y, 7, 260, pole);
    rect(x - 3, y, 1.6, 260, "#ed8060");
    for (const offset of [12, 33]) {
      rect(x - 26, y + offset, 52, 3, pole);
      for (let a = -22; a <= 22; a += 11)
        rect(x + a, y + offset - 6, 3, 6, pole);
    }
    rect(x - 11, y + 45, 12, 22, pole);
    rect(x + 5, y + 49, 10, 21, pole);
    for (const [dx, dy, sag] of [
      [-20, 10, 46],
      [-10, 15, 47],
      [22, 33, 68],
    ]) {
      line(
        `M${x + dx} ${y + dy} q${step * 0.49} ${sag} ${step} ${86 + 9 * Math.sin((x + step) * 0.003) - y}`,
        pole,
        dy > 20 ? 1.3 : 0.86,
      );
    }
    at(x + 30, y + 22, 0, () =>
      fill("M0 0L-4 -8Q-3 -18 3 -13L7 -11L4 -10L4 -4L9 1Z", ink),
    );
  }
  return b.ctx.canvas;
}
