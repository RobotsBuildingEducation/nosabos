import { board, blossom, brass, gold, ink, paper } from "./studio";

// The back wall of a room, 64 units to a tile. Bays repeat between windows;
// everything on them comes from the place's own list.
const FLOOR = 172;
const DADO = 104;
const steel = ["#5a6a94", "#b4c8dc", "#ffffff"];
const flame = ["#ff5a3c", "#ffb23a", "#fff3a0"];

// Rounded solid with a hard edge of shade and a hard edge of light.
export function slab(b, x, y, w, h, [lo, mid, hi], { r = 3, stroke = 1.5, edge = Math.min(4, w * 0.14, h * 0.2) } = {}) {
  const path = b.round(x, y, w, h, r);
  b.fill(path, lo);
  b.clip(path, () => {
    b.fill(b.round(x - 2, y - 2, w + 2 - edge, h + 2 - edge, r), mid);
    b.rect(x, y, w - edge, Math.min(1.8, h * 0.2), hi);
    b.rect(x, y, Math.min(1.8, w * 0.1), h - edge, hi);
  });
  if (stroke) b.paint(path, null, ink, stroke);
  return path;
}
const star = (x, y, r) =>
  `M${x} ${y - r}Q${x + r * 0.14} ${y - r * 0.14} ${x + r} ${y}Q${x + r * 0.14} ${y + r * 0.14} ${x} ${y + r}Q${x - r * 0.14} ${y + r * 0.14} ${x - r} ${y}Q${x - r * 0.14} ${y - r * 0.14} ${x} ${y - r}Z`;
const crescent = (x, y, r) =>
  `M${x + r * 0.3} ${y - r}A${r} ${r} 0 1 0 ${x + r} ${y + r * 0.35}A${r * 0.82} ${r * 0.82} 0 0 1 ${x + r * 0.3} ${y - r}Z`;

export function candle(b, x, y, h, w = 7, halo = 26) {
  b.fill(`M${x - w / 2} ${y}v-${h}h${w}v${h}Z`, "#ffe9cf");
  b.rect(x + w * 0.12, y - h, w * 0.38, h, "#e8a48c");
  b.paint(`M${x - w / 2} ${y}v-${h}h${w}v${h}Z`, null, ink, 1.2);
  b.paint(`M${x} ${y - h - 13}q6 8 0 12q-6 -4 0 -12Z`, flame[1], flame[0], 1.4);
  b.dot(x, y - h - 4, 1.4, 2.4, flame[2]);
  b.glow(x, y - h - 6, halo, "#ffac3c", 0.6);
}

export function books(b, x, y, w, h, tones, lean = true) {
  for (let u = x; u < x + w - 4; ) {
    const t = b.pick(tones);
    const tw = b.rand(4.5, 9);
    const th = h * b.rand(0.66, 0.96);
    if (u + tw > x + w) break;
    const tilt = lean && b.random() > 0.9 ? 0.16 : 0;
    b.at(u, y, tilt, () => {
      b.rect(0, -th, tw, th, t[1]);
      b.rect(tw * 0.68, -th, tw * 0.32, th, t[0]);
      b.rect(0.8, -th + th * 0.16, tw - 1.6, 1.6, t[2]);
      b.rect(0.8, -th * 0.24, tw - 1.6, 1.4, t[2]);
      b.paint(`M0 0V${-th}H${tw}V0`, null, ink, 0.9);
    });
    u += tw + 0.4 + tilt * 18;
  }
}

// ── Paper and wainscot ────────────────────────────────────────────────
const papers = {
  stripe(b, w, [lo, mid]) {
    for (let x = 0; x < w; x += 32) b.rect(x, 0, 16, DADO, lo);
    return mid;
  },
  plaster(b, w, [lo, , line]) {
    for (let x = -20; x < w; x += 170) b.fill(`M${x} 104L${x + 70} 14h54L${x + 54} 104Z`, lo);
    b.rect(0, 26, w, 1.4, line);
  },
  subway(b, w, [lo, , line]) {
    for (let y = 14, j = 0; y < DADO; y += 13, j++)
      for (let x = -(j % 2) * 16; x < w; x += 32) {
        if ((x * 7 + j * 5) % 11 < 3) b.rect(x, y, 32, 13, lo);
        b.line(`M${x} ${y + 13}V${y}H${x + 32}`, line, 1.1);
        b.line(`M${x + 3} ${y + 3}h11`, "#ffffff", 1.1);
      }
  },
  fans(b, w, [lo, , line]) {
    for (let y = 26, j = 0; y < DADO + 20; y += 17, j++)
      for (let x = (j % 2) * 17; x < w + 17; x += 34) {
        b.dot(x, y, 16.6, 16.6, lo);
        b.ctx.globalAlpha = 0.55;
        for (const r of [15.5, 10, 5]) b.oval(x, y, r, r, null, line, 0.9);
        b.ctx.globalAlpha = 1;
      }
  },
  stars(b, w, [lo, , line]) {
    for (let x = 0; x < w; x += 64) b.rect(x, 0, 32, DADO, lo);
    for (let i = 0; i < w / 9; i++) {
      const x = b.rand(0, w);
      const y = b.rand(18, 98);
      if (i % 3) b.dot(x, y, 0.9, 0.9, line);
      else b.fill(star(x, y, b.rand(2.4, 5)), line);
    }
  },
  brick(b, w, [lo, , line]) {
    for (let y = 14, j = 0; y < DADO; y += 11, j++)
      for (let x = -(j % 2) * 14; x < w; x += 28) {
        if ((x * 5 + j * 7) % 13 < 5) b.rect(x, y, 28, 11, lo);
        b.line(`M${x} ${y + 11}V${y}H${x + 28}`, line, 1.6);
        b.line(`M${x + 2.4} ${y + 2.2}h20`, "#8ea6d8", 0.8);
      }
  },
  damask(b, w, [lo, , hi]) {
    for (let y = 28, j = 0; y < DADO + 10; y += 25, j++)
      for (let x = (j % 2) * 21; x < w + 20; x += 42)
        b.at(x, y, 0, () => {
          b.fill("M0 -12Q9 -5 5 2Q12 1 12 8Q5 11 0 6Q-5 11 -12 8Q-12 1 -5 2Q-9 -5 0 -12Z", lo);
          b.fill("M0 -7Q4 -3 0 3Q-4 -3 0 -7Z", hi);
        });
  },
  curtain(b, w, [lo, , hi]) {
    for (let x = 0; x < w; x += 22) {
      b.fill(`M${x} 14Q${x + 5} 90 ${x + 1} 172H${x + 9}Q${x + 11} 90 ${x + 8} 14Z`, lo);
      b.fill(`M${x + 13} 14Q${x + 17} 90 ${x + 14} 172h3Q${x + 19} 90 ${x + 17} 14Z`, hi);
    }
  },
};
const dados = {
  subway(b, w, [lo, mid, hi]) {
    b.rect(0, DADO, w, 68, mid);
    for (let y = DADO, j = 0; y < FLOOR; y += 15, j++)
      for (let x = -(j % 2) * 16; x < w; x += 32) {
        b.line(`M${x} ${y + 15}V${y}H${x + 32}`, lo, 1.4);
        b.line(`M${x + 3} ${y + 3.4}h17`, hi, 1.6);
      }
  },
  tile(b, w, [lo, mid, hi]) {
    b.rect(0, DADO, w, 68, mid);
    for (let y = DADO; y < FLOOR; y += 23)
      for (let x = 0; x < w; x += 32) {
        b.paint(`M${x} ${y}h32v23h-32Z`, (x / 32 + y) % 3 ? null : hi, lo, 1.2);
        b.line(`M${x + 4} ${y + 9}V${y + 4}h9`, "#ffffff", 1.5);
      }
    b.rect(0, DADO + 6, w, 5, "#ffb0ba");
  },
  band(b, w, [lo, mid, hi]) {
    b.rect(0, DADO, w, 68, mid);
    b.rect(0, DADO + 44, w, 24, lo);
    b.rect(0, DADO + 3, w, 5, hi);
    b.rect(0, DADO + 40, w, 4, gold);
    for (let x = 0; x < w; x += 64) b.line(`M${x} ${DADO}v68`, lo, 1.3);
  },
  slat(b, w, [lo, mid, hi]) {
    b.rect(0, DADO, w, 68, lo);
    for (let x = 3; x < w; x += 10.6) {
      b.rect(x, DADO, 7.4, 68, mid);
      b.rect(x, DADO, 1.6, 68, hi);
    }
  },
  panel(b, w, tones) {
    b.rect(0, DADO, w, 68, tones[0]);
    for (let x = 0; x < w; x += 64) {
      slab(b, x + 4, DADO + 11, 56, 45, tones, { r: 2, stroke: 1.2 });
      slab(b, x + 11, DADO + 18, 42, 31, [tones[1], tones[0], tones[0]], { r: 1, stroke: 0.9 });
      b.line(`M${x + 12} ${DADO + 48}h40V${DADO + 20}`, tones[2], 1);
    }
  },
  drape(b, w, [lo, mid, hi]) {
    b.rect(0, DADO, w, 68, lo);
    for (let x = 0; x < w; x += 32) {
      b.fill(`M${x + 2} ${DADO}q3 34 -1 68h13q3 -34 -1 -68Z`, mid);
      b.fill(`M${x + 20} ${DADO}q2 34 0 68h5q2 -34 0 -68Z`, mid);
      b.fill(`M${x + 4} ${DADO}q3 34 0 68h3q3 -34 0 -68Z`, hi);
    }
    for (let x = 0; x < w; x += 64) {
      b.paint(`M${x} ${DADO}Q${x + 32} ${DADO + 32} ${x + 64} ${DADO}v5Q${x + 32} ${DADO + 40} ${x} ${DADO + 5}Z`, gold, ink, 1);
      b.paint(`M${x - 2.5} ${DADO + 2}h5l2 20h-9Z`, gold, ink, 1);
    }
  },
  stage(b, w, tones) {
    b.rect(0, DADO + 30, w, 40, tones[0]);
    slab(b, -4, DADO + 24, w + 8, 14, tones, { r: 0 });
    for (let x = 16; x < w; x += 32) {
      b.dot(x, DADO + 52, 5.4, 5.4, ink);
      b.dot(x, DADO + 52, 4, 4, gold);
      b.dot(x - 1, DADO + 51, 1.6, 1.6, paper);
      b.glow(x, DADO + 52, 17, "#ffc44c", 0.6);
    }
  },
};

// ── What stands outside ───────────────────────────────────────────────
function skyBands(b, x, y, w, h, sky) {
  b.rect(x, y, w, h, sky[0]);
  b.fill(`M${x} ${y + h * 0.24}q${w * 0.3} ${-h * 0.08} ${w * 0.55} 0t${w * 0.45} 0V${y + h}H${x}Z`, sky[1]);
  b.fill(`M${x} ${y + h * 0.5}q${w * 0.25} ${h * 0.08} ${w * 0.5} 0t${w * 0.5} 0V${y + h}H${x}Z`, sky[2]);
  b.fill(`M${x} ${y + h * 0.72}q${w * 0.2} ${-h * 0.05} ${w * 0.45} 0t${w * 0.55} 0V${y + h}H${x}Z`, sky[3]);
}
function cloud(b, x, y, s, [mid, hi]) {
  b.at(x, y, 0, () => {
    b.fill("M-20 5q-3 -8 6 -9q2 -9 11 -7q8 -7 14 2q10 0 9 9q5 1 4 5Z", mid);
    b.fill("M-14 1q1 -7 9 -6q7 -7 13 1q7 -1 8 4Z", hi);
  }, s);
}
function skyline(b, x, base, w, tall, color, lit) {
  for (let u = x; u < x + w; ) {
    const bw = b.rand(9, 18);
    const h = b.rand(tall * 0.35, tall);
    b.rect(u, base - h, bw, h, color);
    if (b.random() > 0.7) b.rect(u + bw / 2 - 0.7, base - h - 9, 1.4, 9, color);
    for (let v = base - h + 5; v < base - 4; v += 7)
      for (let q = u + 2.4; q < u + bw - 3; q += 4.6) if (b.random() > 0.44) b.rect(q, v, 2.4, 3.4, lit);
    u += bw;
  }
}
function crown(b, x, y, r, [lo, mid, hi]) {
  const lobes = (dx, dy, s, c) => {
    for (const [u, v, q] of [[-0.62, 0.12, 0.5], [0.6, 0.1, 0.52], [-0.3, -0.42, 0.52], [0.32, -0.4, 0.5], [0, 0.1, 0.72]]) b.dot(x + dx + u * r * s, y + dy + v * r * s, q * r * s, q * r * s, c);
  };
  lobes(0, 0, 1.06, ink);
  lobes(0, 0, 1, lo);
  lobes(-r * 0.06, -r * 0.12, 0.86, mid);
  lobes(-r * 0.2, -r * 0.3, 0.46, hi);
}
const glare = (b, x, y, w, h) =>
  b.fill(`M${x + w * 0.3} ${y}h${w * 0.2}L${x + w * 0.16} ${y + h}H${x}V${y + h * 0.86}Z M${x + w * 0.58} ${y}h${w * 0.07}L${x + w * 0.31} ${y + h}h${-w * 0.07}Z`, "#ffffff4d");

// ── Windows, 128 wide ─────────────────────────────────────────────────
const windows = {
  shopfront(b, p) {
    const s = b.style;
    slab(b, 3, 20, 122, 124, p.frame, { r: 4 });
    const glass = b.round(10, 27, 108, 98, 3);
    b.clip(glass, () => {
      skyBands(b, 10, 27, 108, 98, ["#58b8f0", "#8cd8f8", "#c4f0fa", "#fff3cf"]);
      cloud(b, 88, 56, 0.9, ["#d8f0ff", "#ffffff"]);
      for (const [x, h, c, r] of [[8, 42, "#ffd9b8", "#d86a5c"], [38, 34, "#fff0cf", "#4a8fb0"], [94, 46, "#ffc9b0", "#7a68b0"]]) {
        b.paint(`M${x} 126V${126 - h}h30v${h}Z`, c, ink, 1);
        b.paint(`M${x - 4} ${128 - h}l6 -13h26l6 13Z`, r, ink, 1);
        for (const u of [6, 18]) b.box(x + u, 136 - h, 7, 9, 1, "#7ac8e8", ink, 0.8);
      }
      b.paint("M76 126Q79 106 75 92h7Q80 108 84 126Z", "#7a3340", ink, 1);
      crown(b, 78, 82, 21, ["#d8508c", "#ff8fb0", "#ffd0d4"]);
      glare(b, 10, 27, 108, 98);
    });
    b.paint(glass, null, ink, 1.4);
    slab(b, 61, 27, 6, 98, p.frame, { r: 0, stroke: 1 });
    // Striped awning, scalloped and lit from the left.
    for (let i = 0; i < 8; i++) {
      const x = 2 + i * 15.5;
      const c = i % 2 ? ["#e8cdbc", "#fff8ec"] : ["#cf4a58", "#ff7f78"];
      b.paint(`M${x + (i - 4) * -0.7 + 1} 14h15.5L${x + 15.5} 38q-1 8 -7.75 8t-7.75 -8Z`, c[1], ink, 1.2);
      b.fill(`M${x + 0.6} 36h14.4q-1 9.4 -7.2 9.4t-7.2 -9.4Z`, c[0]);
    }
    slab(b, -2, 126, 132, 17, p.wood, { r: 2 });
    for (let i = 0; i < 9; i++) {
      crown(b, 8 + i * 14, 124, 8, s.leaves.slice(1, 4));
      blossom(b, 9 + i * 14, 120 - (i % 2) * 4, 4.6, i % 3 ? "#ff7f9c" : paper);
    }
  },
  shoji(b, p) {
    slab(b, 0, 18, 128, 132, p.frame, { r: 1 });
    // One panel stands open on the garden.
    const gap = b.round(66, 26, 54, 118, 0);
    b.clip(gap, () => {
      skyBands(b, 66, 26, 54, 118, ["#ffb27a", "#ffd08a", "#ffe9b0", "#fff6d4"]);
      b.dot(98, 60, 13, 13, "#fffbe6");
      b.fill("M60 112Q80 84 98 100T130 92V150H60Z", "#8fae78");
      b.fill("M60 126Q86 110 124 122V150H60Z", "#5d8a5c");
      b.paint("M112 146Q108 110 114 78l5 -2Q114 112 120 146Z", "#5d3436", ink, 1);
      crown(b, 108, 70, 20, ["#b8402e", "#f0683c", "#ffb04c"]);
      b.paint("M72 142v-16h-3l7 -7l7 7h-3v16Z", "#b4b8a8", ink, 1);
      b.rect(74.5, 129, 3.4, 6, gold);
    });
    b.paint(gap, null, ink, 1.4);
    const panel = (x) => {
      slab(b, x, 24, 58, 122, p.wood, { r: 0 });
      b.rect(x + 5, 29, 48, 96, "#fff3cf");
      b.fill(`M${x + 5} 100Q${x + 24} 74 ${x + 30} 29h23v96h-48Z`, "#ffe4ae");
      // Leaf shadows on the paper.
      for (const [u, v, r] of [[36, 52, -0.5], [42, 60, 0.3], [30, 62, -1.1], [44, 46, 0.9]])
        b.at(x + u, v, r, () => b.fill("M0 0Q-5 -8 0 -16Q5 -8 0 0Z", "#dfb878"));
      for (const u of [16, 28, 40]) b.rect(x + 4 + u - 1, 29, 2.6, 96, p.wood[1]);
      for (const v of [48, 67, 86, 105]) b.rect(x + 5, v, 48, 2.6, p.wood[1]);
      b.paint(b.round(x + 5, 29, 48, 96, 0), null, ink, 1.1);
      slab(b, x + 5, 128, 48, 14, [p.wood[0], p.wood[1], p.wood[2]], { r: 1, stroke: 1 });
      b.dot(x + 49, 82, 2.4, 4, ink);
    };
    panel(6);
  },
  arch(b, p) {
    for (const x of [4, 66]) {
      const shape = (g) => `M${x + g} ${146 - g}V${50}Q${x + g} ${20 + g} ${x + 29} ${20 + g}Q${x + 58 - g} ${20 + g} ${x + 58 - g} 50V${146 - g}Z`;
      b.paint(shape(0), p.frame[2], ink, 1.6);
      b.fill(shape(2), "#8a4a34");
      b.fill(shape(3.4), gold);
      const glass = new Path2D(shape(7));
      b.clip(glass, () => {
        skyBands(b, x, 20, 58, 126, ["#1c1a5c", "#3a2c88", "#7c3f9c", "#e8708c"]);
        if (x < 40) b.dot(x + 36, 52, 10, 10, "#fff6cf");
        for (let i = 0; i < 8; i++) b.dot(x + b.rand(8, 50), b.rand(30, 80), 0.9, 0.9, paper);
        skyline(b, x, 146, 60, 58, "#271f56", "#ffc95c");
        b.fill(`M${x + 24} 20h9L${x + 10} 146H${x - 2}Z`, "#ffffff2e");
      });
      b.paint(glass, null, ink, 1.4);
      b.rect(x + 27.6, 27, 2.8, 112, p.frame[1]);
      b.rect(x + 7, 78, 44, 2.8, p.frame[1]);
    }
    for (const side of [-1, 1])
      b.at(64, 0, 0, () => {
        b.paint("M66 12H34Q38 62 60 92L58 146H68Z", "#b9304c", ink, 1.5);
        b.fill("M66 12H55Q56 62 63 90L62 146H68Z", "#6d1f3f");
        b.line("M42 16Q46 58 62 84", "#f2705e", 2);
        b.paint("M56 86l11 -3v8l-10 3Z", gold, ink, 1.1);
      }, side, 1);
    slab(b, -2, 10, 132, 9, ["#8a4a34", "#e6a044", "#ffe8a0"], { r: 4 });
    slab(b, -1, 144, 130, 8, p.wood, { r: 1 });
  },
  platform(b, p) {
    slab(b, 0, 20, 128, 114, p.frame, { r: 8 });
    const glass = b.round(7, 27, 114, 98, 6);
    b.clip(glass, () => {
      skyBands(b, 7, 27, 114, 98, ["#3f9cf0", "#78c8fa", "#b8ecfc", "#eafcff"]);
      cloud(b, 36, 48, 1, ["#cfeaff", "#ffffff"]);
      cloud(b, 100, 42, 0.7, ["#cfeaff", "#ffffff"]);
      b.fill("M0 84L30 60L48 74L74 52L104 78L130 62V126H0Z", "#7ab8d0");
      // The express waits at the platform.
      b.paint("M-10 76H140V116H-10Z", "#f4fbff", ink, 1.6);
      b.rect(-10, 101, 150, 8, "#23a3a0");
      b.rect(-10, 109, 150, 7, "#a9c4d4");
      b.rect(-10, 78, 150, 2.4, "#ffffff");
      for (const x of [12, 38, 90]) {
        b.box(x, 83, 21, 14, 3, "#23456e", ink, 1.2);
        b.fill(`M${x + 9} 84h6l-7 12h-6Z`, "#6fb4dc");
      }
      b.box(65, 81, 19, 35, 2, "#d8ecf4", ink, 1.2);
      b.line("M74.5 82V115", ink, 1);
      b.rect(-10, 116, 150, 10, "#51657c");
      b.rect(-10, 116, 150, 2.6, gold);
      glare(b, 7, 27, 114, 98);
    });
    b.paint(glass, null, ink, 1.5);
    slab(b, 61, 27, 5, 98, p.frame, { r: 0, stroke: 1 });
  },
  blind(b, p) {
    slab(b, 4, 20, 120, 118, p.frame, { r: 5 });
    const glass = b.round(12, 28, 104, 98, 2);
    b.clip(glass, () => {
      skyBands(b, 12, 28, 104, 98, ["#6fcaf6", "#a4e2fb", "#d8f6fc", "#f6fff0"]);
      crown(b, 34, 112, 25, ["#3a9a74", "#6fcf86", "#c4f29a"]);
      crown(b, 88, 118, 29, ["#2f8a70", "#5cc07c", "#b4ec90"]);
      glare(b, 12, 28, 104, 98);
    });
    b.paint(glass, null, ink, 1.4);
    b.rect(62, 28, 4, 98, p.frame[1]);
    for (let j = 0; j < 7; j++) {
      b.paint(`M11 ${28 + j * 6.4}h106v4.6h-106Z`, "#ffffff", "#7ab0bc", 0.8);
      b.rect(11, 31.4 + j * 6.4, 106, 1.3, "#bfe0e4");
    }
    slab(b, 9, 71, 110, 5, p.frame, { r: 2, stroke: 1.1 });
    b.line("M106 74V106", "#7ab0bc", 1.2);
    b.dot(106, 108, 2.4, 3, "#ff9fb0");
    slab(b, -1, 124, 130, 11, p.wood, { r: 2 });
    b.paint("M22 124l2 -13h15l2 13Z", "#ff9fb0", ink, 1.2);
    for (const r of [-0.8, -0.3, 0.2, 0.7]) b.at(31, 112, r, () => b.paint("M0 0Q-6 -10 0 -20Q6 -10 0 0Z", "#5cc07c", ink, 1));
  },
  moon(b, p) {
    const R = 53;
    b.dot(64, 82, R + 7, R + 7, ink);
    b.dot(64, 82, R + 5.6, R + 5.6, "#a3602c");
    b.dot(62.8, 80.6, R + 4.4, R + 4.4, "#f0a83e");
    b.dot(64, 82, R + 1, R + 1, ink);
    const glass = b.ellipse(64, 82, R, R);
    b.clip(glass, () => {
      skyBands(b, 10, 28, 110, 110, ["#150f4a", "#2c1d7c", "#5a2f9c", "#a83f9c"]);
      for (let i = 0; i < 22; i++) b.dot(b.rand(14, 114), b.rand(30, 100), b.rand(0.6, 1.4), b.rand(0.6, 1.4), paper);
      b.glow(68, 74, 56, "#ffd98a", 0.7);
      b.dot(68, 74, 30, 30, "#ffe9a8");
      b.dot(64, 70, 27, 27, "#fffbe0");
      for (const [x, y, r] of [[58, 64, 5], [74, 72, 7], [62, 84, 4], [80, 58, 3]]) b.dot(x, y, r, r * 0.86, "#ffe0a0");
      cloud(b, 36, 104, 1.5, ["#7a3aa0", "#c45cb0"]);
      cloud(b, 100, 112, 1.6, ["#5a2f8c", "#9c48a8"]);
      b.fill("M8 126q30 -18 60 -6t58 -8v34H8Z", "#1c1048");
    });
    b.paint(glass, null, ink, 1.4);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      b.paint(star(64 + Math.cos(a) * (R + 4), 82 + Math.sin(a) * (R + 4), 7), "#ffe88c", ink, 1);
    }
    for (const side of [-1, 1])
      b.at(64, 0, 0, () => {
        b.paint("M66 12H26Q34 44 58 62Q64 100 58 146H72V12Z", p.cloth[0][1], ink, 1.5);
        b.fill("M70 12H56Q58 40 64 62Q69 100 64 146H72Z", p.cloth[0][0]);
        b.line("M36 16Q44 42 61 57", p.cloth[0][2], 2);
        b.paint("M54 58q8 6 14 3l1 6q-8 4 -16 -3Z", gold, ink, 1.1);
        b.paint("M60 66l3 15h-7Z", gold, ink, 1);
      }, side, 1);
  },
  loft(b, p) {
    slab(b, 0, 16, 128, 128, p.frame, { r: 0 });
    const glass = b.round(6, 22, 116, 114, 0);
    b.clip(glass, () => {
      skyBands(b, 6, 22, 116, 114, ["#2a2f86", "#6a3fa4", "#e8628c", "#ffb27a"]);
      cloud(b, 90, 62, 1.1, ["#c84f94", "#ff9a94"]);
      cloud(b, 30, 48, 0.8, ["#7a48ac", "#c868a4"]);
      skyline(b, 0, 138, 130, 70, "#5a3f8c", "#ffcf7a");
      skyline(b, -4, 138, 140, 42, "#26245a", "#ffd98a");
      glare(b, 6, 22, 116, 114);
    });
    for (const x of [33, 62, 91]) slab(b, x, 22, 4, 114, p.frame, { r: 0, stroke: 0.9 });
    for (const y of [48, 104]) slab(b, 6, y, 116, 4, p.frame, { r: 0, stroke: 0.9 });
    b.paint(glass, null, ink, 1.4);
    slab(b, -3, 136, 134, 9, p.wood, { r: 1 });
    b.at(18, 136, 0, () => books(b, 0, 0, 26, 20, p.cloth));
    b.paint("M96 136v-13q0 -2 2 -2h11q2 0 2 2v13Z", "#ff7f3c", ink, 1.2);
    b.line("M100 121l-3 -13M104 121v-15M107 121l4 -12", ink, 2);
  },
  library(b, p) {
    const shape = (g) => `M${8 + g} ${128 - g}V62Q${8 + g} ${14 + g} 64 ${14 + g}Q${120 - g} ${14 + g} ${120 - g} 62V${128 - g}Z`;
    b.paint(shape(0), p.wood[1], ink, 1.6);
    b.fill(shape(3), p.wood[2]);
    const glass = new Path2D(shape(7));
    b.clip(glass, () => {
      skyBands(b, 8, 14, 112, 114, ["#e8644c", "#ff9a5c", "#ffc878", "#fff0b0"]);
      b.dot(76, 66, 15, 15, "#fffbe0");
      cloud(b, 40, 52, 1.2, ["#f0745c", "#ffc08a"]);
      b.fill("M0 100Q34 76 66 94T130 82V130H0Z", "#a8506a");
      crown(b, 26, 108, 22, ["#7a2f4c", "#b8484c", "#f08a50"]);
      crown(b, 104, 112, 24, ["#6a2a4c", "#a83f50", "#e87a50"]);
      b.ctx.globalAlpha = 0.9;
      for (let i = -8; i < 12; i++) {
        b.line(`M${i * 16} 0l80 128`, p.frame[1], 1.3);
        b.line(`M${i * 16 + 64} 0l-80 128`, p.frame[1], 1.3);
      }
      b.ctx.globalAlpha = 1;
      glare(b, 12, 14, 104, 114);
    });
    b.paint(glass, null, ink, 1.5);
    // Window seat with cushions.
    slab(b, -1, 130, 130, 28, p.wood, { r: 2 });
    slab(b, 3, 124, 122, 11, p.cloth[1], { r: 5 });
    for (const [x, c, r] of [[24, 0, -0.2], [104, 2, 0.24]])
      b.at(x, 118, r, () => {
        slab(b, -12, -12, 24, 22, p.cloth[c], { r: 6 });
        blossom(b, 0, -1, 5, paper);
      });
  },
  scenery(b, p) {
    // Cardboard scenery hangs in a lit frame.
    slab(b, 2, 18, 124, 122, [p.frame[1], p.frame[2], "#ffe88c"], { r: 6 });
    const view = b.round(13, 29, 102, 100, 3);
    b.clip(view, () => {
      b.rect(13, 29, 102, 100, "#2f7fb0");
      b.fill("M13 78q50 -20 102 0v52H13Z", "#4fb4cc");
      for (const x of [34, 64, 92]) b.line(`M${x} 29v${x === 64 ? 14 : 26}`, paper, 1);
      b.paint(crescent(62, 58, 16), "#ffe07a", ink, 1.6);
      b.at(34, 62, 0, () => { b.paint("M-14 6q-3 -8 6 -9q2 -8 10 -5q8 -3 9 5q7 2 3 9Z", paper, ink, 1.5); });
      b.paint(star(94, 62, 9), "#ff9f5c", ink, 1.4);
      b.paint("M8 130V112Q22 98 36 108T66 106T96 104T122 110V132Z", "#6fc06c", ink, 1.6);
      b.paint("M44 110V88h5v-6h5v6h6V78h5v-7l5 -8l5 8v7h5v10h6v-6h5v6h5v22Z", "#f0c89c", ink, 1.6);
      b.rect(68, 96, 9, 14, "#7a3340");
      b.paint("M8 134V122Q30 110 50 122T90 120T124 124V134Z", "#3f9a68", ink, 1.6);
    });
    b.paint(view, null, ink, 1.5);
    for (let i = 0; i < 9; i++)
      for (const y of [23.5, 134.5]) {
        b.dot(12 + i * 13, y, 3.2, 3.2, ink);
        b.dot(12 + i * 13, y, 2.2, 2.2, paper);
      }
    b.glow(64, 78, 66, "#ffd98a", 0.28);
  },
};

// ── Bays, 64 wide, drawn around x = 0 ─────────────────────────────────
const shelfBoard = (b, y, tones, w = 52) => {
  slab(b, -w / 2, y, w, 6, tones, { r: 1, stroke: 1.2 });
  for (const x of [-w / 2 + 6, w / 2 - 10]) b.paint(`M${x} ${y + 6}h4v7Z`, tones[0], ink, 0.8);
};
const bays = {
  chalk(b, p, j) {
    slab(b, -24, 24, 48, 66, p.wood, { r: 3 });
    b.box(-19, 29, 38, 56, 1, "#2c3a4a", ink, 1.1);
    b.line("M-13 37h26", "#ffc64f", 2.4);
    for (let i = 0; i < 4; i++) {
      b.line(`M-14 ${48 + i * 8}h${10 + ((i * 7 + j * 3) % 8)}`, "#e8f4ec", 1.8);
      b.line(`M9 ${48 + i * 8}h5`, i % 2 ? "#ff9fa0" : "#8fdcc4", 1.8);
    }
  },
  jars(b, p) {
    for (const y of [54, 86]) {
      shelfBoard(b, y, p.wood);
      for (let i = 0; i < 4; i++) {
        const x = -21 + i * 13;
        const c = p.cloth[(i + y) % 3];
        slab(b, x - 5, y - 17, 10.6, 17, y < 60 ? c : ["#9cb8c0", "#e4f6f4", "#ffffff"], { r: 3, stroke: 1.1 });
        if (y > 60) b.rect(x - 4, y - 10, 8, 9, ["#7a4038", "#c98a4c", "#8a5040", "#e0b060"][i]);
        b.rect(x - 4, y - 20, 8.6, 4, p.wood[0]);
        b.box(x - 3, y - 11, 6, 5, 1, paper, null);
      }
    }
  },
  scroll(b, p) {
    b.line("M-9 22L0 15L9 22", ink, 1.2);
    slab(b, -18, 21, 36, 5, p.wood, { r: 2, stroke: 1.1 });
    b.box(-16, 25, 32, 66, 0, "#a8482f", ink, 1.2);
    b.box(-12, 31, 24, 53, 0, "#fff6dc", ink, 0.8);
    b.dot(3, 44, 6, 6, "#ee5a45");
    b.fill("M-12 72L-3 50L2 58L7 53L12 66V76H-12Z", "#5a6a94");
    b.fill("M-3 50L0 55L-3 58L-6 56Z", paper);
    b.fill("M-12 74q12 -7 24 0v10h-24Z", "#8fae78");
    slab(b, -19, 90, 38, 5, p.wood, { r: 2, stroke: 1.1 });
  },
  nook(b, p) {
    shelfBoard(b, 86, p.wood);
    slab(b, -22, 71, 16, 15, ["#2f4d86", "#4f7fc4", "#a2cdf2"], { r: 2, stroke: 1.2 });
    for (const [x, y, r] of [[-20, 63, 8], [-9, 60, 9], [-15, 54, 7]]) crown(b, x, y, r, ["#2f6a4c", "#5a9c58", "#b4d878"]);
    // A little lucky cat.
    b.at(11, 76, 0, () => {
      b.paint("M-9 10Q-11 -2 -5 -4H5Q11 -2 9 10Z", paper, ink, 1.4);
      b.paint("M-9 -13L-8 -22L-3 -18H3L8 -22L9 -13Q9 -3 0 -3Q-9 -3 -9 -13Z", paper, ink, 1.4);
      b.line("M-5 -12q1.6 -2.6 3.4 0M2 -12q1.6 -2.6 3.4 0M-1.6 -8.6q1.6 1.6 3.2 0", ink, 1.2);
      b.rect(-7, -3.4, 14, 2.6, "#e8344a");
      b.dot(0, 1, 2.4, 2.4, gold);
      b.paint("M8 0q6 -4 4 -14q-5 -2 -6 3Z", paper, ink, 1.3);
    });
    slab(b, -15, 27, 30, 22, p.wood, { r: 1, stroke: 1.2 });
    b.rect(-11, 31, 22, 14, "#ffe4ae");
    b.fill("M-11 45v-5q7 -7 12 -2t10 -3v10Z", "#5a9c58");
  },
  sconce(b) {
    b.glow(0, 52, 48, "#ffb85c", 0.75);
    b.paint("M-5 96V70h10v26l-5 8Z", brass[1], ink, 1.4);
    b.rect(-3.4, 71, 2.2, 25, brass[2]);
    b.line("M0 78Q-17 82 -16 66M0 78Q17 82 16 66", ink, 5);
    b.line("M0 78Q-17 82 -16 66M0 78Q17 82 16 66", brass[1], 2.8);
    for (const x of [-16, 16]) {
      b.paint(`M${x - 6} 64l-4 -22h20l-4 22Z`, "#ffe9b0", ink, 1.4);
      b.fill(`M${x + 1} 64l3 -22h6l-4 22Z`, "#ffb85c");
      b.rect(x - 5, 63, 10, 3, brass[0]);
    }
  },
  painting(b, p, j) {
    slab(b, -26, 26, 52, 62, brass, { r: 3 });
    b.box(-20, 32, 40, 50, 1, null, ink, 1.4);
    b.clip(b.round(-20, 32, 40, 50, 1), () => {
      skyBands(b, -20, 32, 40, 50, j % 2 ? ["#2f8fb0", "#6fc8c8", "#ffe0a0", "#ffc07a"] : ["#7a3f9c", "#e0608c", "#ffab7a", "#ffe0a0"]);
      if (j % 2) {
        b.paint("M-20 70q8 -20 20 -12q-6 6 2 10q8 -10 18 -6v24h-40Z", "#24589c", null);
        b.line("M-18 66q8 -14 16 -8q-4 6 4 9", paper, 2);
      } else {
        b.fill("M-20 74L-4 46L8 62L14 56L22 68V84H-20Z", "#4a3a7c");
        b.fill("M-4 46L1 53L-3 56L-8 54Z", paper);
      }
    });
    b.paint("M-10 26L0 17L10 26", null, ink, 1.1);
  },
  poster(b, p, j) {
    const bright = [["#ff7f5c", "#ffd98a"], ["#23a3a0", "#c8f4e4"], ["#6a5cc8", "#ffc0d8"]][j % 3];
    slab(b, -23, 25, 46, 66, steel, { r: 2 });
    b.rect(-19, 29, 38, 58, bright[1]);
    b.clip(b.round(-19, 29, 38, 58, 0), () => {
      b.dot(4, 47, 11, 11, paper);
      if (j % 3 === 0) {
        b.fill("M-22 80L0 48L22 80Z", bright[0]);
        b.fill("M0 48L7 58L2 57L-1 61L-6 57Z", paper);
      } else if (j % 3 === 1) {
        b.fill("M-20 74q10 -26 24 -14q-9 6 0 13q8 -8 18 -5v22h-42Z", bright[0]);
        b.line("M-18 70q10 -18 20 -9", paper, 2.4);
      } else {
        b.fill("M-14 78V54h-4l18 -9l18 9h-4v24Z", bright[0]);
        b.rect(-4, 62, 8, 16, bright[1]);
      }
      b.rect(-19, 74, 38, 14, ink);
      b.rect(-14, 78, 20, 2.4, paper);
      b.rect(-14, 82.6, 12, 2, bright[0]);
    });
  },
  routes(b) {
    slab(b, -27, 29, 54, 56, steel, { r: 3 });
    b.box(-23, 33, 46, 48, 1, "#ffffff", ink, 1);
    const lines = [["M-18 42H4L16 54V74", "#f45b5b"], ["M-18 58H-4L8 70H18", "#3a8ad0"], ["M-10 38V62L-2 74", "#ffb52e"]];
    for (const [d, c] of lines) b.line(d, c, 3.6);
    for (const [x, y] of [[-18, 42], [-10, 42], [4, 42], [16, 54], [16, 72], [-18, 58], [-10, 58], [8, 70], [-2, 74]]) b.oval(x, y, 2.7, 2.7, paper, ink, 1.2);
  },
  eyeChart(b, p) {
    slab(b, -20, 24, 40, 66, p.frame, { r: 3 });
    b.box(-16, 28, 32, 58, 1, "#ffffff", ink, 1);
    const rows = [[1, 9], [2, 7], [3, 5.4], [4, 4], [5, 3]];
    let y = 33;
    rows.forEach(([n, s]) => {
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * (s + 2.6);
        const flip = (i + n) % 2 ? 1 : -1;
        b.line(`M${x + (flip * s) / 2} ${y}H${x - (flip * s) / 2}V${y + s}H${x + (flip * s) / 2}M${x - (flip * s) / 2} ${y + s / 2}H${x + flip * s * 0.4}`, ink, s * 0.22);
      }
      y += s + 4.4;
    });
    b.rect(-14, 82, 28, 1.6, "#ff9fb0");
  },
  medicine(b, p) {
    slab(b, -26, 26, 52, 64, p.wood, { r: 4 });
    b.box(-21, 31, 42, 54, 2, "#cfeef0", ink, 1.2);
    for (const y of [56, 82]) {
      b.rect(-21, y, 42, 3, p.wood[0]);
      for (let i = 0; i < 4; i++) {
        const c = p.cloth[(i + y) % 3];
        const h = 11 + ((i * 5 + y) % 6);
        slab(b, -19 + i * 10, y - h, 8, h, c, { r: 2, stroke: 1 });
        b.rect(-17.6 + i * 10, y - h - 3, 5.4, 3, ink);
        b.rect(-17.6 + i * 10, y - h * 0.6, 5.4, 3.6, "#ffffff");
      }
    }
    b.fill("M-4 31h9l-20 54h-6V74Z", "#ffffff66");
    b.line("M0 31V85", ink, 1.4);
  },
  charms(b, p, j) {
    b.line("M-26 18Q0 30 26 18", gold, 1.4);
    [[-20, 34], [-8, 52], [6, 40], [19, 58]].forEach(([x, y], i) => {
      b.line(`M${x} ${22 + Math.abs(x) * -0.1}V${y}`, gold, 1);
      const kind = (i + j) % 4;
      if (kind === 0) b.paint(crescent(x, y + 9, 8), "#ffe07a", ink, 1.2);
      else if (kind === 1) b.paint(star(x, y + 9, 9), "#ffb84c", ink, 1.2);
      else {
        const c = p.cloth[kind - 2];
        b.paint(`M${x} ${y}l6 8l-6 17l-6 -17Z`, c[1], ink, 1.3);
        b.fill(`M${x} ${y + 1}l0 22l-5 -15Z`, c[2]);
        b.fill(`M${x} ${y + 8}h5l-5 15Z`, c[0]);
      }
    });
  },
  candleShelf(b, p) {
    shelfBoard(b, 90, [p.wood[0], p.wood[1], p.wood[2]]);
    candle(b, -17, 90, 24);
    candle(b, -5, 90, 14);
    candle(b, 17, 90, 19);
    b.at(6, 90, 0, () => {
      b.dot(0, -8, 8, 8, ink);
      b.dot(0, -8, 6.8, 6.8, "#7c5cf0");
      b.dot(-2, -10, 3, 3, "#c8f0ff");
    });
  },
  cork(b, p) {
    slab(b, -29, 24, 58, 68, p.wood, { r: 2 });
    b.box(-25, 28, 50, 60, 0, "#d9995c", ink, 1);
    const notes = [[-18, 37, -0.1, paper], [2, 34, 0.08, "#ffe07a"], [16, 44, -0.06, "#a2e0f0"], [-15, 62, 0.1, "#ff9f80"], [6, 66, -0.07, paper]];
    b.line("M-16 38L4 36L17 46L-13 63L8 68", "#e8344a", 1.4);
    for (const [x, y, r, c] of notes)
      b.at(x, y, r, () => {
        b.box(-7, -2, 15, 17, 0, c, ink, 1);
        if (c === paper) {
          b.rect(-4, 3, 9, 6, "#5f78b0");
          b.rect(-4, 11, 9, 1.4, ink);
        } else for (const v of [3, 7, 11]) b.rect(-4, v, 9, 1.3, "#0006");
        b.dot(0.5, 0, 2, 2, "#e8344a");
      });
  },
  clippings(b) {
    [[-15, 28, -0.05], [12, 34, 0.06], [-6, 62, 0.03]].forEach(([x, y, r], i) =>
      b.at(x, y, r, () => {
        b.box(-13, 0, 26, 32, 0, "#fff3dc", ink, 1.2);
        b.rect(-10, 4, 20, 4, ink);
        b.rect(-10, 11, 9, 9, i % 2 ? "#ff7f3c" : "#5f78b0");
        for (let v = 11; v < 28; v += 3.4) b.rect(v < 20 ? 1 : -10, v, v < 20 ? 9 : 19, 1.3, "#7c7a94");
        b.rect(-5, -3, 10, 5, "#ffd98ad0");
      }),
    );
  },
  books(b, p) {
    slab(b, -32, 14, 64, 156, p.wood, { r: 0 });
    b.rect(-27, 19, 54, 146, "#2a1626");
    for (const y of [47, 77, 107, 137, 165]) {
      books(b, -26, y, 52, 25, p.cloth.concat([["#2c3a6a", "#4a62a4", "#9cb8ec"], ["#8a7460", "#e4d0a8", "#fff6dc"]]));
      slab(b, -29, y, 58, 5, p.wood, { r: 0, stroke: 1 });
    }
  },
  fold() {},
};

// ── Centrepieces, 128 wide around x = 0 ───────────────────────────────
function clockFace(b, x, y, r, a, m, rim) {
  b.dot(x + 1, y + 1.4, r + 2, r + 2, ink);
  b.oval(x, y, r, r, rim, ink, 1.6);
  b.dot(x, y, r * 0.8, r * 0.8, paper);
  for (let i = 0; i < 12; i++) b.at(x, y, (i * Math.PI) / 6, () => b.rect(-0.7, -r * 0.74, 1.4, r * 0.15, ink));
  b.at(x, y, a, () => b.line(`M0 0V${-r * 0.42}`, ink, 2.4));
  b.at(x, y, m, () => b.line(`M0 0V${-r * 0.6}`, ink, 1.6));
  b.dot(x, y, 1.8, 1.8, "#e8344a");
}
const centres = {
  coffee(b, p) {
    slab(b, -60, 20, 120, 72, p.wood, { r: 5 });
    b.box(-54, 26, 108, 60, 2, "#2c3a4a", ink, 1.4);
    b.at(-26, 60, 0, () => {
      b.dot(0, 16, 21, 4.6, "#46586a");
      b.oval(18, 1, 7, 7, null, "#fff6dc", 3.4);
      b.paint("M-17 -10H17Q17 14 0 15Q-17 14 -17 -10Z", "#fff6dc", ink, 1.2);
      b.fill("M7 -10h9Q16 13 0 14Q9 6 7 -10Z", "#f0bf95");
      b.oval(0, -10, 17, 4.6, "#a8593c", "#fff6dc", 1.6);
      b.line("M-7 -19q-4 -4 0 -8M1 -19q-4 -4 0 -8M9 -19q-4 -4 0 -8", "#fff6dc", 1.8);
    });
    b.line("M10 38h34", "#ffc64f", 3.4);
    for (let i = 0; i < 4; i++) {
      b.line(`M10 ${50 + i * 9}h${[19, 14, 21, 16][i]}`, "#e8f4ec", 2.2);
      b.line(`M39 ${50 + i * 9}h6`, i % 2 ? "#ff9fa0" : "#8fdcc4", 2.2);
    }
    for (const x of [-46, 46]) b.line(`M${x} 14v7`, ink, 1.6);
  },
  frames(b, p) {
    clockFace(b, 0, 48, 23, 0.9, 5.2, p.wood[1]);
    for (const [x, y, w, h, c] of [[-54, 26, 26, 32, 0], [-48, 64, 20, 20, 1], [30, 28, 28, 24, 2], [34, 58, 22, 28, 0]]) {
      slab(b, x, y, w, h, p.wood, { r: 1, stroke: 1.3 });
      b.rect(x + 3.6, y + 3.6, w - 7.2, h - 7.2, "#fff3cf");
      b.clip(b.round(x + 3.6, y + 3.6, w - 7.2, h - 7.2, 0), () => {
        b.dot(x + w * 0.36, y + h * 0.5, 4.4, 4.4, p.cloth[c][1]);
        b.dot(x + w * 0.66, y + h * 0.54, 3.8, 3.8, p.cloth[(c + 1) % 3][1]);
        b.dot(x + w * 0.36, y + h * 0.94, 7, 7, p.cloth[c][0]);
        b.dot(x + w * 0.68, y + h * 0.96, 6, 6, p.cloth[(c + 1) % 3][0]);
      });
    }
  },
  keys(b, p) {
    b.at(0, 9, 0, () => {
    slab(b, -62, 22, 124, 72, p.wood, { r: 3 });
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 6; i++) {
        const x = -56 + i * 19;
        const y = 29 + j * 21;
        b.box(x, y, 17, 18, 1, "#2a1230", ink, 1);
        b.rect(x, y + 14, 17, 4, p.wood[1]);
        if ((i * 5 + j * 3) % 4) {
          b.dot(x + 8.5, y + 3.5, 1.4, 1.4, gold);
          b.oval(x + 8.5, y + 7, 2.4, 2.4, null, gold, 1.6);
          b.line(`M${x + 8.5} ${y + 9.5}v6m0 -1h2.6`, gold, 1.6);
        } else b.box(x + 3, y + 4, 11, 9, 0, paper, ink, 0.8);
      }
    b.paint("M-34 22Q-32 8 0 6Q32 8 34 22Z", brass[1], ink, 1.6);
    b.fill("M-28 20Q-26 11 0 9Q-14 13 -16 20Z", brass[2]);
    for (const x of [-15, 0, 15]) b.paint(star(x, 15.6 - (x ? 0 : 1), 5), paper, ink, 0.9);
    }, 0.94);
  },
  departures(b) {
    slab(b, -64, 24, 128, 68, ["#101a30", "#22304e", "#5a78a8"], { r: 5 });
    b.rect(-58, 30, 116, 11, "#23a3a0");
    b.paint("M-52 38.6v-5q0 -2 2 -2h7q2 0 2 2v5Z", paper, null);
    b.rect(-50.4, 33, 7.8, 2.6, "#23a3a0");
    b.rect(-34, 34, 30, 3, paper);
    for (let j = 0; j < 4; j++) {
      const y = 46 + j * 11;
      b.rect(-58, y - 2, 116, 9.6, j % 2 ? "#182440" : "#1f2d4c");
      b.box(-54, y - 0.6, 11, 6.8, 1.4, ["#f45b5b", "#3a8ad0", "#ffb52e", "#6fcf86"][j], null);
      for (let i = 0; i < 5; i++) b.rect(-36 + i * 5.4, y, 4.4, 5.6, "#ffd23f");
      b.rect(2, y + 1.2, [26, 20, 30, 16][j], 3.4, paper);
      b.rect(43, y + 1.2, 11, 3.4, j === 1 ? "#ff8a6a" : "#8ef0c4");
    }
    for (const x of [-44, 44]) b.line(`M${x} 14v10`, ink, 3);
  },
  cross(b) {
    slab(b, -56, 26, 112, 62, ["#7ab8b8", "#ffffff", "#ffffff"], { r: 14 });
    b.at(-26, 57, 0, () => {
      b.paint("M-7 -20H7V-7H20V7H7V20H-7V7H-20V-7H-7Z", "#ff7f94", ink, 1.8);
      b.fill("M1 -19H6V-6H19V-1H1Z M-6 1H1V19H-6Z", "#ff9fb0");
    });
    b.paint("M26 75C4 60 9 44 19 45Q25 46 27 52Q29 46 35 45C45 44 50 60 26 75Z", "#86dcc0", ink, 1.8);
    b.line("M4 60h12l4 -8l6 15l4 -10l3 3h13", ink, 2);
    b.glow(0, 57, 58, "#ffffff", 0.3);
  },
  zodiac(b) {
    b.glow(0, 56, 62, "#c98cff", 0.6);
    b.dot(0, 57, 43, 43, ink);
    b.dot(0, 56, 41, 41, "#a3602c");
    b.dot(-1, 55, 39.6, 39.6, "#f0a83e");
    b.oval(0, 56, 34, 34, "#241660", ink, 1.4);
    b.oval(0, 56, 21, 21, null, "#f0a83e", 1.6);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      b.line(`M${Math.cos(a) * 21} ${56 + Math.sin(a) * 21}L${Math.cos(a) * 34} ${56 + Math.sin(a) * 34}`, "#f0a83e", 1.2);
      const u = Math.cos(a + 0.26) * 27.6;
      const v = 56 + Math.sin(a + 0.26) * 27.6;
      if (i % 3 === 0) b.fill(star(u, v, 4.4), "#ffe88c");
      else if (i % 3 === 1) b.fill(crescent(u, v, 3.4), "#ff9fc8");
      else b.oval(u, v, 2.6, 2.6, null, "#9ce4f4", 1.5);
    }
    for (let i = 0; i < 8; i++) b.at(0, 56, (i * Math.PI) / 4, () => b.paint("M-4 -13L0 -20L4 -13Z", "#ffcb5c", ink, 0.9));
    b.oval(0, 56, 13, 13, "#ffe07a", ink, 1.4);
    b.fill("M4 45A13 13 0 0 1 4 67Q-4 56 4 45Z", "#f0a83e");
    b.line("M-6 54q2 -2.6 4 0M2 54q2 -2.6 4 0M-3.4 60q3 2.6 6 0", ink, 1.5);
    for (const side of [-1, 1]) {
      b.paint(star(side * 55, 38, 8), "#ffe07a", ink, 1.2);
      b.paint(crescent(side * 54, 72, 9), "#ffe07a", ink, 1.2);
    }
  },
  worldClocks(b) {
    clockFace(b, -42, 44, 17, 1.2, 0, "#ff7f3c");
    clockFace(b, 0, 44, 17, 3.8, 1.6, "#3c72c0");
    clockFace(b, 42, 44, 17, 5.4, 3.3, "#d4dcec");
    slab(b, -58, 69, 116, 24, ["#101a30", "#22304e", "#5a78a8"], { r: 3 });
    b.rect(-53, 73, 24, 15, "#e8344a");
    b.dot(-46, 80.5, 3.2, 3.2, paper);
    b.rect(-40, 78.6, 8, 4, paper);
    for (const [x, w] of [[-23, 24], [6, 15], [26, 26]]) b.rect(x, 78, w, 5, "#ffcf7a");
  },
  fireplace(b, p) {
    const stone = ["#8a6a74", "#d9b8a4", "#fff0d4"];
    slab(b, -50, 92, 100, 80, stone, { r: 2 });
    for (let j = 0; j < 4; j++) for (const s of [-1, 1]) b.line(`M${s * 50} ${106 + j * 16}h${-s * (13 + (j % 2) * 3)}`, stone[0], 1.4);
    b.paint("M-32 172V128Q-30 106 0 105Q30 106 32 128V172Z", "#2a1224", ink, 1.8);
    b.glow(0, 156, 62, "#ff8a3c", 0.95);
    b.paint("M-20 170Q-28 152 -15 142Q-14 150 -9 151Q-10 134 2 122Q2 136 11 142Q14 138 13 133Q26 150 18 170Z", flame[0], ink, 1.3);
    b.fill("M-13 170Q-18 158 -9 152Q-6 156 -3 155Q-2 144 4 138Q5 148 11 154Q16 162 11 170Z", flame[1]);
    b.fill("M-5 170Q-8 162 0 154Q8 162 5 170Z", flame[2]);
    for (const r of [-0.2, 0.2]) b.at(0, 168, r, () => slab(b, -20, -4, 40, 8, p.wood, { r: 4, stroke: 1.2 }));
    slab(b, -57, 84, 114, 11, p.wood, { r: 2 });
    slab(b, -30, 18, 60, 56, brass, { r: 3 });
    b.clip(b.round(-24, 24, 48, 44, 0), () => {
      skyBands(b, -24, 24, 48, 44, ["#2f6a8c", "#5aa8b0", "#ffd98a", "#ff9f6a"]);
      b.dot(8, 48, 7, 7, paper);
      b.fill("M-24 68V56Q-8 46 4 56T26 52V70Z", "#2a4a5c");
    });
    b.paint(b.round(-24, 24, 48, 44, 0), null, ink, 1.3);
    candle(b, -46, 84, 15, 6);
    candle(b, 46, 84, 11, 6);
    b.at(-40, 84, 0, () => books(b, 0, 0, 16, 16, p.cloth, false));
  },
  marquee(b) {
    b.glow(0, 54, 70, "#ffcf5c", 0.6);
    slab(b, -58, 28, 116, 56, ["#6d1c34", "#a3283f", "#f45c50"], { r: 12 });
    b.box(-48, 37, 96, 38, 6, "#2a0f28", ink, 1.4);
    for (let i = 0; i < 11; i++)
      for (const y of [32.4, 79.6]) {
        b.dot(-50 + i * 10, y, 2.9, 2.9, ink);
        b.dot(-50 + i * 10, y, 2, 2, i % 2 ? paper : gold);
      }
    // Comedy and tragedy.
    [[-19, "#ffe07a", 1], [19, "#94e4e0", -1]].forEach(([x, c, smile]) =>
      b.at(x, 55, x * 0.007, () => {
        b.paint("M-14 -14Q0 -9 14 -14Q16 6 0 16Q-16 6 -14 -14Z", c, ink, 1.6);
        b.fill("M4 -11Q9 -12 13 -13Q15 5 1 14.6Q9 2 4 -11Z", "#0002");
        b.line(`M-9 -4q3 ${-3 * smile} 6 0M3 -4q3 ${-3 * smile} 6 0`, ink, 2);
        b.paint(smile > 0 ? "M-7 3H7Q5 11 0 11Q-5 11 -7 3Z" : "M-7 10Q-5 3 0 3Q5 3 7 10Q0 6 -7 10Z", "#7a1430", ink, 1);
      }),
    );
  },
};

function cornice(b, w, p) {
  if (p.window === "scenery") {
    for (let x = 0; x < w; x += 43) {
      b.paint(`M${x} 0h43v9Q${x + 21.5} 32 ${x} 9Z`, p.wall.tones[1], ink, 1.6);
      b.fill(`M${x + 24} 0h19v9Q${x + 34} 18 ${x + 24} 19Z`, p.wall.tones[0]);
      b.line(`M${x} 9Q${x + 21.5} 32 ${x + 43} 9`, gold, 3);
    }
    return;
  }
  slab(b, -4, -6, w + 8, 20, p.frame, { r: 0 });
  b.rect(0, 9, w, 1.8, p.frame[2]);
}

export function elevation(style, seed, plan) {
  const p = style.place;
  const w = plan.length * 64;
  const b = board(w, FLOOR, seed, style);
  const mid = plan.length / 2;
  b.rect(0, 0, w, FLOOR, p.wall.tones[1]);
  const base = papers[p.wall.paper]?.(b, w, p.wall.tones);
  if (base) for (let x = 16; x < w; x += 32) b.rect(x, 0, 16, DADO, base);
  // The lamp-lit half of the wall ends in one hard edge.
  b.rect(0, 14, w, 7, style.shade + "55");
  dados[p.wall.dado]?.(b, w, p.wall.low);
  if (!["stage"].includes(p.wall.dado)) {
    slab(b, -4, DADO - 5, w + 8, 9, p.frame, { r: 0, stroke: 1.3 });
    slab(b, -4, 162, w + 8, 14, p.frame, { r: 0, stroke: 1.3 });
  }
  const used = new Set();
  plan.forEach((feature, x) => {
    if (feature?.kind !== "window") return;
    used.add(x);
    if (feature.part === "left") b.at(x * 64, 0, 0, () => windows[p.window](b, p));
  });
  const shift = seed % p.bays.length;
  for (let i = 1; i < plan.length - 1; i++) {
    const away = Math.abs(i + 0.5 - mid);
    if (used.has(i) || away < 1.2) continue;
    const j = Math.floor(away);
    b.at((i + 0.5) * 64, 0, 0, () => bays[p.bays[(j + shift) % p.bays.length]](b, p, j));
  }
  b.at(w / 2, 0, 0, () => centres[p.centre](b, p));
  cornice(b, w, p);
  return b.ctx.canvas;
}
