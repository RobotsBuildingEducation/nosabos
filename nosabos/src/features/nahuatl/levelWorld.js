import { brush, line, oval, polygon, randomSeed, rect, surface } from "./pixelArt.js";
import { glowSprite } from "./villageMagic.js";
import { drawDeepPortal } from "./villageQuestProps.js";
import { many } from "./villageDetail.js";
import { UP_PORTAL } from "./mictlanLevels.js";
import { wordX } from "./levelTrials.js";
import { drawJaguar } from "./jaguar.js";

// The levels of Mictlan below Apanohuayan, painted the way Itzcuintlan is:
// a sky, a far shape, the stone road the dog walks, the bank and the dark
// water with the deep portal back up at its west end. Each level adds its
// own marvel, drawn from its trial's live state (setTrial): mountains that
// crash together, an obsidian mountain, a wind full of obsidian, the dead
// flying like flags, arrows, jaguars, fog, and the place where the dead rest.

const W = 680;
const H = 360;
const GROUND = 284;
const tau = 2 * Math.PI;
const frac = (v) => v - Math.floor(v);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

const PALETTES = {
  tepeme: {
    sky: ["#120a1c", "#2a1838", "#52304e", "#8a4a58"], far: "#24162e", farLit: "#4b2f52",
    meadow: ["#2c2236", "#3a2c46"], stones: ["#6e5a6a", "#7c6878", "#5f4d5e", "#8a7586"], hi: "#ad97a6", gap: "#3a2c3a",
    bank: "#1f1826", water: ["#1d1630", "#150f24", "#0a0716"], glint: "#f6c66b", star: "#ffe7a8",
  },
  iztepetl: {
    sky: ["#04040c", "#0e0c22", "#1d1a3e", "#352e5e"], far: "#0b0a16", farLit: "#2e2a52",
    meadow: ["#16142a", "#201c38"], stones: ["#3b3850", "#48445e", "#322f46", "#55506c"], hi: "#8a84b0", gap: "#1c1a2c",
    bank: "#100e1c", water: ["#141230", "#0c0a22", "#060512"], glint: "#b9a6ff", star: "#d9c6ff",
  },
  itzehecayan: {
    sky: ["#3a4a62", "#6a7f98", "#a2b4c6", "#d4dee6"], far: "#56687e", farLit: "#8ea2b6",
    meadow: ["#7f93a4", "#93a6b6"], stones: ["#8a98a6", "#9aa8b4", "#7a8896", "#aab6c0"], hi: "#e2eaf0", gap: "#5a6878",
    bank: "#46566a", water: ["#3a4a62", "#2c3a50", "#1c2838"], glint: "#ffffff", star: "#ffffff",
  },
  paniecatacoyan: {
    sky: ["#2a2230", "#5a4a52", "#9a7a62", "#d4a86a"], far: "#3a2e34", farLit: "#6a5248",
    meadow: ["#5a4a3e", "#6a5846"], stones: ["#8a7660", "#9a866e", "#7a6854", "#a8947a"], hi: "#d6c2a0", gap: "#4a3c30",
    bank: "#33281f", water: ["#33281f", "#251c16", "#14100c"], glint: "#ffd58a", star: "#ffe7a8",
  },
  timiminaloyan: {
    sky: ["#1a0808", "#4a1210", "#8a2a18", "#d0602a"], far: "#2a0c0a", farLit: "#5a1e14",
    meadow: ["#3a1a12", "#4a2216"], stones: ["#6a4a3e", "#7a584a", "#5c3e34", "#8a6656"], hi: "#b08a72", gap: "#3a2420",
    bank: "#24100c", water: ["#2a1010", "#1c0a0a", "#0e0505"], glint: "#ffb347", star: "#ffd58a",
  },
  teocoyocualoyan: {
    sky: ["#020806", "#061810", "#0c2a1a", "#16402a"], far: "#04120a", farLit: "#12301e",
    meadow: ["#0e2a1a", "#143622"], stones: ["#3a4a3e", "#46584a", "#324036", "#526656"], hi: "#86a08a", gap: "#1c2a20",
    bank: "#0a1a10", water: ["#0c1e16", "#08140e", "#030906"], glint: "#ffd23a", star: "#c8ffd0",
  },
  apochcalolca: {
    sky: ["#3c3a46", "#5a5866", "#7a7886", "#9a98a4"], far: "#4a4856", farLit: "#6a6876",
    meadow: ["#4e4c5a", "#5a5866"], stones: ["#6e6c7a", "#7a7886", "#64626e", "#86848e"], hi: "#a6a4b0", gap: "#4a4856",
    bank: "#3a3846", water: ["#36344a", "#2a283a", "#1c1a28"], glint: "#e8e6f0", star: "#ffffff",
  },
  chicunamictlan: {
    sky: ["#03020c", "#0a0824", "#18123e", "#2a1e58"], far: "#0c0a22", farLit: "#2a2458",
    meadow: ["#141236", "#1c1a44"], stones: ["#4a4670", "#56527e", "#403c62", "#625e8a"], hi: "#a29ed0", gap: "#22204a",
    bank: "#0e0c26", water: ["#16124a", "#0e0a32", "#06051a"], glint: "#ffe08a", star: "#ffe7a8",
  },
};

// Tepeme Monamictlan: two mountains far behind the road, as big as the ones
// over Itzcuintlan, that slam together along one jagged seam. They sit at
// MOUNT parallax, lined up so the seam is over the pass while the dog is in
// it. The seam leans, so the west mountain overhangs it like a fang and the
// east one slopes away under it; their teeth match, so they shut flush.
const MOUNT = 0.55;
const MOUNT_BASE = 262;
const SEAM_TOP = 26;
const RIGHT_TOP = 44;
const OPEN = 52;
// They pull back before they slam, and meet this far into the danger (the
// trial knocks the dog back from about the same moment).
const WINDUP = 9;
const CONTACT = 0.11;
const SEAM_JAG = [
  [26, 0], [40, -5], [58, 3], [80, -4], [104, 5], [128, -2], [150, 4], [176, -5], [200, 2], [224, -3], [246, 3], [262, 0],
];
const LEFT_W = 384;
const LEFT_FOOT = 340;
const RIGHT_W = 392;
const RIGHT_FOOT = 10;

function seamX(y) {
  let k = 1;
  while (k < SEAM_JAG.length - 1 && SEAM_JAG[k][0] < y) k++;
  const [y0, j0] = SEAM_JAG[k - 1];
  const [y1, j1] = SEAM_JAG[k];
  const u = clamp((y - y0) / (y1 - y0), 0, 1);
  return Math.round((MOUNT_BASE - y) * 0.12 + j0 + (j1 - j0) * u);
}

// One of the two mountains, baked once: obsidian shards like Itzcuintlan's,
// brightest toward the pass, scarred where the two have ground together, and
// rimmed in the light that comes through the pass.
function mountainSprite(side) {
  const width = side < 0 ? LEFT_W : RIGHT_W;
  const foot = side < 0 ? LEFT_FOOT : RIGHT_FOOT;
  return surface(width, MOUNT_BASE, (ctx) => {
    const rand = randomSeed(side < 0 ? 52011 : 52027);
    const seam = [];
    for (let y = side < 0 ? SEAM_TOP : RIGHT_TOP; y <= MOUNT_BASE; y += 2) seam.push([foot + seamX(y), y]);
    const ridge = side < 0
      ? [[0, 206], [28, 194], [60, 176], [92, 162], [122, 142], [154, 124], [186, 102], [214, 86], [240, 68], [266, 54],
        [290, 42], [312, 34], [332, 24], [350, 13], [362, 17]]
      : [[46, 30], [62, 18], [74, 7], [90, 13], [114, 28], [142, 46], [174, 68], [206, 90], [238, 108], [272, 128],
        [306, 146], [340, 164], [RIGHT_W, 182]];
    const outline = side < 0
      ? [[0, MOUNT_BASE], ...ridge, ...seam]
      : [...[...seam].reverse(), ...ridge, [RIGHT_W, MOUNT_BASE]];
    const path = new Path2D();
    outline.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
    ctx.fillStyle = "#24162e";
    ctx.fill(path);
    ctx.save();
    ctx.clip(path);
    // The far slope in shadow.
    const shade = ctx.createLinearGradient(side < 0 ? 0 : width, 0, foot, 0);
    shade.addColorStop(0, "#140c1cc0");
    shade.addColorStop(1, "#140c1c00");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, MOUNT_BASE);
    for (let i = 0; i < 520; i++) {
      const y = rand(6, MOUNT_BASE);
      const x = rand(0, width);
      const toPass = Math.abs(x - (foot + seamX(y)));
      const s = rand(2, 10);
      const color = toPass < 46
        ? (i % 3 ? "#4b2f52" : "#64406a")
        : toPass < 120 ? (i % 3 ? "#3a2444" : "#2e1c38") : (i % 4 ? "#2a1a34" : "#3a2444");
      polygon(ctx, color, [x, y, x - side * s, y - s * 0.8, x - side * s * 0.6, y + s * 0.6]);
      if (i % 9 === 0 && toPass < 140) rect(ctx, i % 2 ? "#a47a9a" : "#d8b0c8", x - side, y - 1, 1, 1);
    }
    // Strata running down from the summit.
    for (let k = 0; k < 9; k++) {
      const y = 60 + k * 22;
      const x = foot + seamX(y) + side * 10;
      line(ctx, "#1c1226", x, y, x + side * rand(40, 110), y + rand(18, 40));
    }
    // Scars where they've ground against each other, just inside the seam.
    for (let i = 0; i < 18; i++) {
      const y = rand(RIGHT_TOP + 4, MOUNT_BASE - 8);
      const x = foot + seamX(y) + side * rand(3, 30);
      line(ctx, i % 3 ? "#563450" : "#7a4a6a", x, y, x + side * rand(3, 9), y + rand(-2, 2));
    }
    ctx.restore();
    // Moonlight along the summit ridge.
    for (let i = 1; i < ridge.length; i++) line(ctx, "#5a3858", ...ridge[i - 1], ...ridge[i]);
    // The rim of the face toward the pass catches its light.
    for (const [x, y] of seam) {
      ctx.globalAlpha = y < 140 ? 1 : 1 - (y - 140) / 160;
      rect(ctx, y < 110 ? "#f0a85a" : "#d08a4a", x + (side < 0 ? -1 : 0), y, 1, 2);
    }
    ctx.globalAlpha = 1;
    // A glint on each summit.
    const [px, py] = side < 0 ? ridge[13] : ridge[2];
    rect(ctx, "#ffd9c0", px, py + 1, 2, 1);
  });
}

function drawSky(ctx, id, p) {
  const rand = randomSeed(7000 + id.length * 31);
  const sky = ctx.createLinearGradient(0, 0, 0, 250);
  p.sky.forEach((color, i) => sky.addColorStop(i / (p.sky.length - 1), color));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  const stars = { itzehecayan: 0, apochcalolca: 0, paniecatacoyan: 60, timiminaloyan: 50 }[id] ?? 220;
  for (let i = 0; i < stars; i++) {
    ctx.globalAlpha = rand(0.3, 1);
    rect(ctx, i % 3 ? p.star : "#9fe9dc", rand(0, W), rand(0, 200), 1, 1);
  }
  ctx.globalAlpha = 1;
  if (id === "itzehecayan") {
    // A small, cold sun behind the wind.
    oval(ctx, "#f4f8fb", 470, 70, 16, 16);
    oval(ctx, "#ffffff", 470, 70, 12, 12);
    for (let i = 0; i < 40; i++) brush(ctx, "#ffffff55", rand(0, W), rand(30, 200), -rand(20, 60), rand(-2, 2), 1.2, 0.5);
  } else if (id === "timiminaloyan") {
    // A huge red sun going down.
    oval(ctx, "#ff8a3a", 420, 196, 44, 44);
    oval(ctx, "#ffb35a", 420, 196, 36, 36);
  } else if (id === "paniecatacoyan") {
    for (let i = 0; i < 26; i++) brush(ctx, "#f4d8a844", rand(0, W), rand(20, 190), -rand(30, 90), rand(-3, 3), rand(2, 4), 1);
  } else if (id === "chicunamictlan") {
    // The nine rivers of the sky come together here, turning slowly.
    for (let k = 0; k < 9; k++) {
      for (let s = 0; s < 260; s++) {
        const u = s / 260;
        const a = k * (tau / 9) + u * 4.2;
        const r = 150 * (1 - u) + 6;
        ctx.globalAlpha = 0.08 + u * 0.3;
        rect(ctx, ["#7ff5e0", "#b9a6ff", "#ffe08a"][k % 3], 340 + Math.cos(a) * r * 1.6, 92 + Math.sin(a) * r * 0.42, 1, 1);
      }
    }
    ctx.globalAlpha = 1;
    oval(ctx, "#fff6d8", 340, 92, 5, 3);
  }
}

// The far shape of each level, at 0.25 parallax.
function drawFar(ctx, id, p) {
  const rand = randomSeed(8100 + id.length * 17);
  const ridge = (base, amp, jag, color) => {
    const path = new Path2D();
    path.moveTo(0, H);
    for (let x = 0; x <= W; x += 6) path.lineTo(x, base - Math.abs(Math.sin(x / 40 + base)) * amp - rand(0, jag));
    path.lineTo(W, H);
    path.closePath();
    ctx.fillStyle = color;
    ctx.fill(path);
  };
  if (id === "tepeme") {
    ridge(214, 60, 14, p.far);
    ridge(234, 30, 6, p.farLit);
  } else if (id === "iztepetl") {
    // Obsidian spires, glassy, catching violet light on their facets.
    for (let i = 0; i < 16; i++) {
      const x = rand(0, W), h = rand(60, 150), w = rand(10, 26);
      polygon(ctx, p.far, [x - w, 240, x, 240 - h, x + w * 0.6, 240]);
      polygon(ctx, p.farLit, [x, 240 - h, x + w * 0.6, 240, x + w * 0.2, 240]);
      line(ctx, "#b9a6ff", x, 240 - h, x + w * 0.2, 240 - h * 0.4);
    }
    ridge(244, 10, 3, "#0b0a16");
  } else if (id === "itzehecayan") {
    ridge(226, 40, 4, p.farLit);
    ridge(240, 18, 2, p.far);
  } else if (id === "paniecatacoyan") {
    ridge(238, 10, 2, p.far);
    // Long lines strung between poles, where the dead hang like flags.
    for (const x of [60, 220, 380, 540, 680]) {
      line(ctx, "#2a2026", x, 238, x, 150, 2);
    }
  } else if (id === "timiminaloyan") {
    // Flat-topped mesas, dark against the sun.
    for (const [x, w, h] of [[40, 120, 70], [250, 90, 50], [520, 160, 90]]) {
      polygon(ctx, p.far, [x, 244, x + 10, 244 - h, x + w - 10, 244 - h, x + w, 244]);
      rect(ctx, p.farLit, x + 10, 244 - h, w - 20, 2);
    }
    ridge(246, 6, 2, p.far);
  } else if (id === "teocoyocualoyan") {
    // The jungle closes over the sky.
    for (let i = 0; i < 90; i++) oval(ctx, i % 3 ? p.far : p.farLit, rand(0, W), rand(0, 120), rand(14, 40), rand(8, 22));
    // Vines hanging down out of the canopy.
    for (let i = 0; i < 34; i++) {
      const x = rand(0, W), top = rand(60, 130), length = rand(30, 110);
      for (let k = 0; k < length; k++) rect(ctx, k % 7 ? "#03100a" : "#0c2a1a", x + Math.sin(k / 9 + i) * 2, top + k, 1, 1);
    }
    ridge(246, 14, 4, p.far);
    // Moonlight falls through gaps in the canopy in long slanted shafts.
    for (const [x, w] of [[90, 22], [250, 14], [410, 26], [590, 16]]) {
      const beam = ctx.createLinearGradient(0, 60, 0, 250);
      beam.addColorStop(0, "#bfe8c826");
      beam.addColorStop(1, "#bfe8c800");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x, 70);
      ctx.lineTo(x + w, 70);
      ctx.lineTo(x + w + 60, 250);
      ctx.lineTo(x + 46, 250);
      ctx.closePath();
      ctx.fill();
    }
  } else if (id === "apochcalolca") {
    for (let i = 0; i < 12; i++) {
      const x = rand(0, W), h = rand(50, 110);
      ctx.globalAlpha = rand(0.25, 0.5);
      line(ctx, p.far, x, 248, x + rand(-6, 6), 248 - h, 2);
      line(ctx, p.far, x, 248 - h * 0.6, x + rand(-24, 24), 248 - h * 0.8);
      ctx.globalAlpha = 1;
    }
  } else if (id === "chicunamictlan") {
    ridge(236, 16, 2, p.far);
    // A still lake under the turning sky.
    rect(ctx, "#0e0a32", 0, 238, W, 14);
    for (let i = 0; i < 60; i++) rect(ctx, i % 2 ? "#ffe08a55" : "#7ff5e044", rand(0, W), rand(239, 251), rand(2, 7), 1);
  }
}

function cobbles(ctx, rand, p) {
  rect(ctx, p.gap, 266, W, 30);
  for (let row = 0; row < 5; row++) {
    const y = 266 + row * 4.6;
    for (let x = -12 + rand(-8, 8); x < W; ) {
      const w = rand(8, 20) + row,
        h = rand(2, 4);
      const sy = y + rand(-1, 1);
      polygon(ctx, p.gap, [x, sy + 2, x + 2, sy, x + w, sy, x + w + 2, sy + 2, x + w - 2, sy + h + 1, x + 2, sy + h]);
      polygon(ctx, p.stones[Math.floor(rand(0, p.stones.length))],
        [x, sy + 1, x + 3, sy - 1, x + w - 2, sy - 1, x + w, sy, x + w - 3, sy + h - 1, x + 1, sy + h - 1]);
      rect(ctx, p.hi, x + 3, sy - 1, rand(2, w * 0.6));
      x += w + rand(0, 3);
    }
  }
}

// The road, the meadow behind it, the bank and the water: each level's own
// things are painted into it.
// The jaguars' perches and the stone jaguar by her memory, painted before
// the meadow so the grass grows over their feet.
function jungleProps(ctx, spec) {
  const rand = randomSeed(77031);
  const [, stone, branch] = spec.jaguars;
  // A fallen temple stone, carved and mossy.
  const sx = stone.x;
  polygon(ctx, "#3e4c44", [sx - 26, 268, sx - 25, stone.y + 2, sx - 22, stone.y, sx + 22, stone.y, sx + 25, stone.y + 3, sx + 26, 268]);
  polygon(ctx, "#62746a", [sx - 22, stone.y + 1, sx + 22, stone.y + 1, sx + 20, stone.y + 5, sx - 20, stone.y + 5]);
  for (const [dx, dy] of [[-14, 12], [0, 10], [12, 13]]) {
    rect(ctx, "#26302a", sx + dx - 4, stone.y + dy, 8, 1);
    rect(ctx, "#26302a", sx + dx - 4, stone.y + dy, 1, 6);
    rect(ctx, "#26302a", sx + dx + 3, stone.y + dy, 1, 6);
    rect(ctx, "#26302a", sx + dx - 1, stone.y + dy + 3, 2, 2);
    rect(ctx, "#7a8c80", sx + dx - 3, stone.y + dy + 1, 6, 1);
  }
  for (let i = 0; i < 40; i++) rect(ctx, i % 3 ? "#2f5a3a" : "#4a7a4a", sx + rand(-24, 24), stone.y + rand(-1, 4), rand(1, 3), 1);
  // A big tree, its low branch reaching out over the road.
  const tx = branch.x + 60;
  polygon(ctx, "#0e1a12", [tx - 9, 268, tx - 7, 150, tx - 10, 90, tx + 8, 90, tx + 6, 150, tx + 9, 268]);
  for (let k = 0; k < 6; k++) line(ctx, "#081008", tx - 6 + k * 2.4, 262, tx - 5 + k * 1.8, 110 + (k % 3) * 20);
  polygon(ctx, "#122218", [tx - 6, branch.y - 4, branch.x - 44, branch.y - 2, branch.x - 50, branch.y + 1, branch.x - 44, branch.y + 4,
    tx - 6, branch.y + 6]);
  line(ctx, "#2a3e2e", branch.x - 44, branch.y - 2, tx - 6, branch.y - 4);
  for (let i = 0; i < 18; i++) {
    const x = rand(branch.x - 46, tx - 8);
    for (let k = 0; k < rand(6, 22); k++) rect(ctx, k % 5 ? "#0c2a1a" : "#1e4a2a", x + Math.sin(k / 4 + i) * 0.8, branch.y + 4 + k, 1, 1);
  }
  // The stone jaguar by her memory: red-painted, spotted with jade, as on
  // the old thrones.
  const jx = 636;
  polygon(ctx, "#3a2a22", [jx - 18, 268, jx - 18, 258, jx + 18, 258, jx + 18, 268]);
  polygon(ctx, "#6a2418", [jx - 14, 258, jx - 14, 246, jx - 10, 240, jx + 9, 240, jx + 13, 246, jx + 13, 258]);
  polygon(ctx, "#9a3a2a", [jx - 13, 250, jx - 12, 242, jx + 8, 241, jx + 12, 246, jx + 11, 250]);
  polygon(ctx, "#9a3a2a", [jx - 22, 243, jx - 20, 233, jx - 11, 232, jx - 9, 240, jx - 13, 246, jx - 20, 247]);
  polygon(ctx, "#c25a3a", [jx - 20, 236, jx - 12, 234, jx - 11, 238, jx - 19, 239]);
  rect(ctx, "#6a2418", jx - 21, 231, 3, 3);
  rect(ctx, "#6a2418", jx - 13, 230, 3, 3);
  rect(ctx, "#3ba39a", jx - 18, 237, 2, 2);
  rect(ctx, "#f2c14e", jx - 22, 243, 3, 1);
  for (const [dx, dy] of [[-8, 245], [-3, 243], [2, 246], [7, 244], [-5, 250], [4, 251]]) oval(ctx, "#3ba39a", jx + dx, dy, 1.4, 1.2);
  rect(ctx, "#6a2418", jx - 12, 256, 3, 2);
  rect(ctx, "#6a2418", jx + 8, 256, 3, 2);
  line(ctx, "#6a2418", jx + 13, 246, jx + 19, 252);
}

function drawLane(ctx, level, p) {
  const id = level.id;
  const rand = randomSeed(9300 + id.length * 13);
  if (id === "teocoyocualoyan") jungleProps(ctx, level.trial);
  for (let x = 0; x < W; x += 2) {
    const top = 250 + Math.sin(x / 19) * 1.5 + rand(-1.5, 1);
    rect(ctx, p.meadow[0], x, top, 2, 270 - top);
  }
  for (let i = 0; i < 700; i++) {
    const x = rand(0, W),
      y = rand(252, 268);
    line(ctx, p.meadow[i % 2], x, y, x + rand(-2, 2), y - rand(2, 6));
  }
  cobbles(ctx, rand, p);
  const spec = level.trial;
  if (id === "iztepetl") {
    // The obsidian field: black glass shards over the road.
    for (let i = 0; i < 160; i++) {
      const x = rand(spec.from, spec.to), y = rand(268, 292), s = rand(2, 5);
      polygon(ctx, "#0c0a18", [x - s, y, x, y - s * 1.4, x + s * 0.7, y]);
      line(ctx, i % 3 ? "#5a5288" : "#b9a6ff", x, y - s * 1.4, x + s * 0.3, y - s * 0.4);
    }
  } else if (id === "itzehecayan") {
    // Standing stones: shelter on their west side.
    for (const x of spec.stones) {
      polygon(ctx, "#4a5a6a", [x - 6, 286, x - 5, 238, x + 1, 232, x + 7, 240, x + 8, 286]);
      polygon(ctx, "#6e8094", [x + 1, 232, x + 7, 240, x + 8, 286, x + 2, 286]);
      for (let k = 0; k < 6; k++) rect(ctx, "#e6eef4", x - 5 + rand(0, 12), 240 + rand(0, 44), 2, 1);
      rect(ctx, "#e6eef4", x - 4, 236, 8, 2);
    }
    for (let i = 0; i < 300; i++) rect(ctx, "#eef4f8", rand(0, W), rand(250, 300), 1, 1);
  } else if (id === "timiminaloyan") {
    // Spent arrows stuck in the ground, a whole field of them.
    for (let i = 0; i < 90; i++) {
      const x = rand(0, W), y = rand(252, 270), lean = rand(-5, 5);
      line(ctx, "#3a2418", x, y, x + lean, y - rand(10, 18));
      rect(ctx, i % 2 ? "#d8c8a8" : "#b23a2e", x + lean - 1, y - 19, 3, 2);
    }
  } else if (id === "teocoyocualoyan") {
    // Big leaves bending over the road.
    for (let i = 0; i < 40; i++) {
      const x = rand(0, W), y = rand(236, 258), r = rand(8, 18);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rand(-0.8, 0.8));
      ctx.fillStyle = i % 2 ? "#0e3a22" : "#145030";
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.35, 0, 0, tau);
      ctx.fill();
      ctx.strokeStyle = "#1e6a40";
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.lineTo(r, 0);
      ctx.stroke();
      ctx.restore();
    }
  } else if (id === "chicunamictlan") {
    // Her throne at the end of the road: an arch of bone and marigolds.
    const x = 470;
    for (let a = Math.PI; a <= tau + 0.01; a += 0.1) {
      const px = x + Math.cos(a) * 30,
        py = 262 + Math.sin(a) * 40;
      oval(ctx, "#efe4cc", px, py, 2, 2);
      if (Math.round(a * 10) % 3 === 0) oval(ctx, "#f49b2a", px, py - 2, 2, 2);
    }
    line(ctx, "#efe4cc", x - 30, 262, x - 30, 284, 3);
    line(ctx, "#efe4cc", x + 30, 262, x + 30, 284, 3);
    // Souls resting in the grass, a meadow of small lights.
    for (let i = 0; i < 160; i++) rect(ctx, i % 3 ? "#d4fff6" : "#ffe08a", rand(0, W), rand(248, 266), 1, 1);
  } else if (id === "tepeme") {
    for (let i = 0; i < 60; i++) oval(ctx, p.stones[i % 4], rand(0, W), rand(252, 268), rand(2, 5), rand(1, 3));
    // The pass is littered with what earlier clashes threw down, and its
    // cobbles are cracked.
    for (let i = 0; i < 26; i++) {
      const x = rand(spec.from - 10, spec.to + 10), y = rand(250, 264), r = rand(2, 6);
      oval(ctx, p.gap, x, y + 1, r + 1, r * 0.6);
      oval(ctx, p.stones[i % 4], x, y, r, r * 0.7);
      rect(ctx, p.hi, x - r * 0.4, y - r * 0.5, Math.max(1, r * 0.6), 1);
    }
    for (let i = 0; i < 18; i++) {
      let x = rand(spec.from, spec.to), y = rand(268, 290);
      for (let k = 0; k < 4; k++) {
        const nx = x + rand(-5, 5), ny = y + rand(-2, 2);
        line(ctx, "#2a1e2a", x, y, nx, ny);
        x = nx;
        y = ny;
      }
    }
  }
  // Marigolds along the road, as everywhere in Mictlan.
  for (const cx of [30, 150, 560, 650]) {
    for (let i = 0; i < 14; i++) {
      const px = cx + rand(-12, 12),
        py = 258 + rand(-4, 4);
      oval(ctx, i % 3 ? "#d9771f" : "#f49b2a", px, py, rand(1, 2.5), rand(1, 2));
      rect(ctx, "#ffcc4d", px, py - 1, 1, 1);
    }
  }
  // The bank down to the water.
  rect(ctx, p.bank, 0, 293, W, 67);
  for (let row = 0; row < 3; row++) {
    for (let x = -10; x < W; ) {
      const w = rand(9, 24),
        y = 291 + row * 5.6 + 1.5 * Math.sin(x / 34) + rand(-1, 1.3);
      polygon(ctx, p.stones[Math.floor(rand(0, 4))], [x - 1, y + 1, x + 3, y - 1, x + w - 3, y - 1, x + w, y + 2, x + w - 2, y + 5.7, x + 3, y + 5.9]);
      brush(ctx, p.hi + "66", x + 1, y + 0.5, w - 5, 0, 0.9, -0.4);
      x += w;
    }
  }
  const water = ctx.createLinearGradient(0, 306, 0, H);
  p.water.forEach((color, i) => water.addColorStop(i / (p.water.length - 1), color));
  ctx.fillStyle = water;
  ctx.fillRect(0, 306, W, 54);
  for (let i = 0; i < 600; i++) rect(ctx, i % 4 ? "#ffffff12" : "#7ff5e022", rand(0, W), rand(306, H), rand(1, 10));
}

function drawReeds(ctx, p) {
  const rand = randomSeed(4417);
  for (const x of [20, 200, 420, 610, 800]) {
    for (let i = 0; i < 16; i++) {
      const px = x + rand(-20, 20),
        py = rand(348, 365),
        h = rand(6, 24);
      polygon(ctx, i % 2 ? p.bank : p.water[2], [px - 2, py, px + rand(-9, 9), py - h, px + 2, py]);
    }
  }
}

function arrow(ctx, x, y, dir) {
  line(ctx, "#5a3a24", x, y, x - dir * 12, y);
  rect(ctx, "#0c0a14", x, y - 1, 2 * dir, 3);
  rect(ctx, "#e8dcc4", x - dir * 13, y - 1, 2, 1);
  rect(ctx, "#b23a2e", x - dir * 13, y + 1, 2, 1);
}

// Icons for the words the wind carries in the fifth level: the crops of the milpa.
function cropIcon(ctx, item, x, y) {
  if (item === "corn") {
    oval(ctx, "#f2c14e", x, y, 2, 4);
    rect(ctx, "#ffe08a", x - 1, y - 3, 1, 1);
    polygon(ctx, "#8f9a5a", [x - 2, y + 4, x - 5, y - 1, x, y + 2]);
  } else if (item === "bean") {
    oval(ctx, "#6a2a3a", x - 2, y, 2, 1.5);
    oval(ctx, "#8a3a4a", x + 2, y + 1, 2, 1.5);
    line(ctx, "#5f8f4a", x - 4, y - 3, x + 4, y - 3);
  } else if (item === "squash") {
    oval(ctx, "#e08a2a", x, y + 1, 4, 3);
    rect(ctx, "#f4b44a", x - 1, y - 1, 2, 3);
    rect(ctx, "#5f8f4a", x, y - 4, 1, 2);
  } else {
    polygon(ctx, "#d02a2a", [x - 1, y - 4, x + 2, y - 3, x + 1, y + 4, x - 1, y + 1]);
    rect(ctx, "#5f8f4a", x - 1, y - 5, 2, 1);
  }
}

// A soul hanging on the line like a flag, rippling.
function flagSoul(ctx, x, y, t, i) {
  const flutter = (k) => Math.sin(t * 3 + i + k * 0.9) * (k * 0.6);
  ctx.globalAlpha = 0.55;
  for (let k = 0; k < 8; k++) rect(ctx, i % 3 ? "#e8f2f0" : "#d9c6ff", x - k * 2, y + flutter(k), 2, 10 - k * 0.6);
  rect(ctx, "#ffffff", x + 1, y + 1, 2, 2);
  ctx.globalAlpha = 1;
}

export function createLevelWorld(level) {
  const id = level.id;
  const p = PALETTES[id];
  const sky = surface(W, H, (ctx) => drawSky(ctx, id, p));
  const far = surface(W, H, (ctx) => drawFar(ctx, id, p));
  const lane = surface(W, H, (ctx) => drawLane(ctx, level, p));
  const reeds = surface(900, H, (ctx) => drawReeds(ctx, p));
  const soul = glowSprite(5, "150,245,225", 0.7);
  const ember = glowSprite(10, "255,200,110", 0.5);
  const fogHole = document.createElement("canvas");
  const fogCtx = fogHole.getContext("2d");
  const prints = [];
  const reflectionStrip = document.createElement("canvas");
  reflectionStrip.height = 54;
  const reflected = reflectionStrip.getContext("2d");
  let view = null;
  // The clash: the two mountains, how far apart they show, and what flies
  // when they meet (sparks on the seam, rocks onto the road, a wall of dust).
  const mountains = id === "tepeme" ? [mountainSprite(-1), mountainSprite(1)] : null;
  const passGlow = id === "tepeme" ? glowSprite(46, "246,170,110", 0.5) : null;
  let shownHalf = OPEN;
  let lastDraw = null;
  let now = 0;
  let impactRound = -1;
  let impactAt = -Infinity;
  let burst = false;
  let sparks = [];
  let rocks = [];
  let puffs = [];
  // The jungle: which way each jaguar faces and how tense it is, and the
  // beat of the dog's heart.
  const stalk = id === "teocoyocualoyan" ? level.trial : null;
  const cats = stalk ? stalk.jaguars.map(() => ({ facing: -1, crouch: 0 })) : [];
  const eyeshine = stalk ? glowSprite(4, "230,255,120", 0.75) : null;
  const firefly = stalk ? glowSprite(4, "200,255,120", 0.55) : null;
  let heartPhase = 0;
  let heartShown = 0;
  let lastBeat = null;
  let lastJungle = null;

  const stamp = (ctx, sprite, x, y, alpha) => {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(sprite, Math.round(x - sprite.width / 2), Math.round(y - sprite.height / 2));
    ctx.globalAlpha = 1;
  };

  function footstep(x, farFoot, now) {
    prints.push({ x, y: farFoot ? -1 : 0, born: now });
    if (prints.length > 36) prints.shift();
  }

  // Where the seam is on screen: the mountains are at MOUNT parallax, lined
  // up with the pass for the camera that has the dog in its middle.
  function seamAnchor(ctx, camera) {
    const spec = level.trial;
    const mid = (spec.from + spec.to) / 2;
    const width = ctx.canvas.width;
    const centered = clamp(mid - width / 2, 0, Math.max(0, W - width));
    return Math.round(mid - centered - (camera - centered) * MOUNT);
  }

  // How far each mountain stands from the seam, and how it trembles. While
  // the trial runs this follows its cycle: apart, a tremor as they pull back,
  // a slam that bounces, grinding, then they part. Once the memory is taken
  // they settle apart.
  function clashPose(clock) {
    const dt = lastDraw === null ? 0 : clamp(clock - lastDraw, 0, 0.1);
    lastDraw = clock;
    const live = view && clock - view.clock < 0.25;
    if (!live) {
      shownHalf += (OPEN - shownHalf) * (1 - Math.exp(-dt * 3));
      return { half: Math.round(shownHalf), tremble: 0 };
    }
    const { state, spec } = view;
    let half = OPEN;
    let tremble = 0;
    if (state.phase === "warn") {
      half = OPEN + WINDUP * (1 - (1 - state.warn) ** 2);
      tremble = Math.round(Math.sin(clock * 38) * state.warn * 1.4);
    } else if (state.phase === "danger") {
      const u = state.u;
      if (u < CONTACT) {
        const k = (u / CONTACT) ** 2;
        half = (OPEN + WINDUP) * (1 - k) - k;
      } else if (u < 0.8) {
        const s = (u - CONTACT) * spec.closed;
        half = -1 + 7 * Math.exp(-s * 8) * Math.abs(Math.sin(s * 26));
        tremble = Math.round(Math.sin(clock * 47) * 0.6);
      } else {
        const k = (u - 0.8) / 0.2;
        half = -1 + (OPEN + 1) * k * k * (3 - 2 * k);
      }
    }
    shownHalf = half;
    return { half: Math.round(half), tremble };
  }

  // The moment they meet: sparks up the seam, rocks thrown onto the road and
  // a wall of dust rolling out along it.
  function burstAt(gx, camera) {
    const born = now;
    sparks = Array.from({ length: many(34) }, () => {
      const y = SEAM_TOP + 18 + Math.random() ** 1.6 * 200;
      return {
        x: seamX(y), y, vx: (Math.random() < 0.5 ? -1 : 1) * (30 + Math.random() * 110), vy: -20 - Math.random() * 90,
        born, life: 0.45 + Math.random() * 0.45, color: ["#fff0c4", "#ffcc4d", "#f49b2a"][Math.floor(Math.random() * 3)],
      };
    });
    rocks = Array.from({ length: many(16) }, () => {
      const y = 70 + Math.random() * 160;
      return {
        x: gx + camera + seamX(y), y, vx: (Math.random() < 0.5 ? -1 : 1) * (12 + Math.random() * 70), vy: -10 - Math.random() * 60,
        land: 271 + Math.random() * 20, size: 3 + Math.random() * 3, born, tone: Math.floor(Math.random() * 4),
      };
    });
    const foot = gx + camera + seamX(250);
    puffs = Array.from({ length: many(22) }, (_, i) => ({
      x: foot + (Math.random() - 0.5) * 16, y: 262 + Math.random() * 28, dir: i % 2 ? 1 : -1,
      speed: 70 + Math.random() * 110, size: 2 + Math.random() * 3, born: born + Math.random() * 0.12,
    }));
  }

  // The mountains themselves, behind the road, and the light of the pass.
  function drawClash(ctx, camera) {
    const gx = seamAnchor(ctx, camera);
    const { half, tremble } = clashPose(now);
    if (burst) {
      burst = false;
      burstAt(gx, camera);
    }
    if (half > 0) {
      // Light through the pass, warmest low down.
      for (let y = SEAM_TOP; y < 252; y += 2) {
        ctx.globalAlpha = ((y - SEAM_TOP) / 226) ** 1.6 * 0.42;
        rect(ctx, "#f6aa6e", gx - half + seamX(y), y, half * 2, 2);
      }
      ctx.globalAlpha = 1;
      stamp(ctx, passGlow, gx + seamX(238), 238, Math.min(1, half / OPEN));
    }
    const [west, east] = mountains;
    ctx.drawImage(west, gx - half - LEFT_FOOT - tremble, 0);
    ctx.drawImage(east, gx + half - RIGHT_FOOT + tremble, 0);
    // Pebbles shaken loose down both faces before the slam.
    if (view && view.state.phase === "warn" && half > 0) {
      for (let i = 0; i < many(10); i++) {
        const y = SEAM_TOP + 30 + frac(now * (1.1 + (i % 3) * 0.3) + i * 0.37) * 200;
        const x = gx + seamX(y) + (i % 2 ? -half + 2 : half - 2);
        rect(ctx, i % 3 ? "#a08a98" : "#d8b0c8", x, y, 1, 2);
      }
    }
    // The seam flares white where they meet, then the sparks fly.
    const age = now - impactAt;
    if (age >= 0 && age < 0.32) {
      ctx.globalAlpha = 1 - age / 0.32;
      for (let y = RIGHT_TOP; y < 250; y += 2) rect(ctx, y % 6 ? "#fff6dc" : "#ffcc4d", gx + seamX(y) - 1, y, 3, 2);
      ctx.globalAlpha = 1;
      for (let y = RIGHT_TOP + 10; y < 250; y += 48) stamp(ctx, ember, gx + seamX(y), y, 1 - age / 0.32);
    }
    for (const spark of sparks) {
      const t = now - spark.born;
      if (t < 0 || t > spark.life) continue;
      ctx.globalAlpha = 1 - t / spark.life;
      rect(ctx, spark.color, gx + spark.x + spark.vx * t, spark.y + spark.vy * t + 170 * t * t, 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  // Rocks thrown from the seam tumble onto the road and lie there a moment.
  function drawRocks(ctx) {
    const gravity = 420;
    for (const rock of rocks) {
      const t = now - rock.born;
      if (t < 0 || t > 2.4) continue;
      const landAt = (-rock.vy + Math.sqrt(rock.vy * rock.vy + 2 * gravity * (rock.land - rock.y))) / gravity;
      const air = Math.min(t, landAt);
      const x = rock.x + rock.vx * air;
      const y = t < landAt ? rock.y + rock.vy * t + 0.5 * gravity * t * t : rock.land;
      // Nearer as they fall, so bigger.
      const size = Math.max(1, rock.size * clamp((y - rock.y) / (rock.land - rock.y), 0.3, 1));
      ctx.globalAlpha = clamp((2.4 - t) / 0.6, 0, 1);
      oval(ctx, p.gap, x, y + 1, size + 0.5, size * 0.6);
      oval(ctx, p.stones[rock.tone], x, y, size, size * 0.7);
      rect(ctx, p.hi, x - size * 0.5, y - size * 0.5, Math.max(1, size * 0.6), 1);
    }
    ctx.globalAlpha = 1;
  }

  // The wall of dust that rolls out along the road, over the dog.
  function drawDust(ctx) {
    for (const puff of puffs) {
      const t = now - puff.born;
      if (t < 0 || t > 1.5) continue;
      const x = puff.x + puff.dir * puff.speed * (1 - Math.exp(-2.4 * t)) / 2.4;
      const size = puff.size + 12 * (1 - Math.exp(-2.2 * t));
      ctx.globalAlpha = 0.6 * (1 - t / 1.5);
      oval(ctx, "#8a7586", x, puff.y - 8 * t, size, size * 0.62);
      oval(ctx, "#a8949e", x - size * 0.2, puff.y - 8 * t - size * 0.25, size * 0.6, size * 0.38);
    }
    ctx.globalAlpha = 1;
  }

  // How fast the dog's heart is racing, while the trial runs.
  const heartNow = () => (view && view.kind === "stalk" && now - view.clock < 0.25 ? view.heart : 0);

  // The three jaguars: on their perches watching him, tensing as his heart
  // races; one springs at a dog whose heart gives him away, lands snarling
  // where he stood, and goes back.
  function drawJaguars(ctx, playerX) {
    const dt = lastJungle === null ? 0 : clamp(now - lastJungle, 0, 0.1);
    lastJungle = now;
    const heart = heartNow();
    const leap = view?.leap;
    stalk.jaguars.forEach((spot, i) => {
      const cat = cats[i];
      const near = 1 - clamp(Math.abs(spot.x - playerX) / 170, 0, 1);
      const target = clamp((heart - 0.3) / 0.5, 0, 1) * (0.45 + 0.55 * near);
      cat.crouch += (target - cat.crouch) * (1 - Math.exp(-dt * 5));
      if (playerX > spot.x + 18) cat.facing = 1;
      else if (playerX < spot.x - 18) cat.facing = -1;
      const look = clamp((playerX - spot.x) / 90, -1, 1) * cat.facing;
      const dangle = spot.perch === "branch" ? 1 : 0;
      if (leap && leap.jaguar === i) {
        const age = now - leap.at;
        const land = [leap.x, GROUND];
        const dir = Math.sign(leap.x - spot.x) || 1;
        if (age < 0.5) {
          const u = age / 0.5;
          const x = spot.x + (land[0] - spot.x) * u;
          const y = spot.y + (land[1] - spot.y) * u - Math.sin(u * Math.PI) * 30;
          ctx.save();
          ctx.translate(Math.round(x), Math.round(y));
          ctx.rotate(dir * (u - 0.5) * 0.7);
          drawJaguar(ctx, 0, 0, dir, now, { leap: 1, snarl: 1, seed: i }, eyeshine);
          ctx.restore();
          return;
        }
        if (age < 1.5) {
          drawJaguar(ctx, land[0], land[1], -1, now, { crouch: 1, snarl: 1, seed: i }, eyeshine);
          return;
        }
        if (age < 2.1) {
          const u = (age - 1.5) / 0.6;
          const x = land[0] + (spot.x - land[0]) * u;
          const y = land[1] + (spot.y - land[1]) * u - Math.sin(u * Math.PI) * 26;
          ctx.save();
          ctx.translate(Math.round(x), Math.round(y));
          drawJaguar(ctx, 0, 0, -dir, now, { leap: 1, seed: i }, eyeshine);
          ctx.restore();
          return;
        }
      }
      drawJaguar(ctx, spot.x, spot.y, cat.facing, now, { crouch: cat.crouch * (1 - dangle * 0.6), dangle, look, seed: i },
        eyeshine);
      if (spot.perch === "grass") {
        // Tall grass hides the one on the ground, all but its back and eyes.
        for (let k = 0; k < 26; k++) {
          const gx = spot.x - 26 + k * 2;
          const h = 7 + ((k * 7) % 6) + Math.sin(k * 1.7) * 2;
          const sway = Math.sin(now * 1.2 + k * 0.5) * 1.2;
          line(ctx, k % 3 ? "#143622" : "#1e4a2e", gx, spot.y + 4, gx + sway, spot.y + 4 - h);
        }
      }
    });
  }

  // Eyes in the dark between the trees, and fireflies.
  function drawJungleLife(ctx, farShift) {
    const heart = heartNow();
    const rand = randomSeed(4471);
    for (let i = 0; i < many(16); i++) {
      const x = rand(0, W) + farShift,
        y = rand(196, 240);
      const open = Math.sin(now * (0.25 + (i % 4) * 0.07) + i * 2.3) + heart * 1.4 - 0.2;
      if (open <= 0) continue;
      ctx.globalAlpha = Math.min(1, open) * 0.85;
      rect(ctx, "#d8ff7a", x, y, 1, 1);
      rect(ctx, "#d8ff7a", x + 3, y, 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  function drawFireflies(ctx) {
    for (let i = 0; i < many(18); i++) {
      const x = frac(i * 0.618 + now * 0.004) * W + Math.sin(now * 0.7 + i * 1.9) * 14;
      const y = 160 + frac(i * 0.37) * 96 + Math.sin(now * 0.9 + i) * 8;
      const pulse = Math.max(0, Math.sin(now * 1.6 + i * 2.1));
      stamp(ctx, firefly, x, y, pulse * 0.9);
      if (pulse > 0.3) rect(ctx, "#f0ffa0", x, y, 1, 1);
    }
  }

  // His heart, over his head: it beats faster and redder as it races.
  const HEART = [
    ".XXX.XXX.", "XXXXXXXXX", "XXXXXXXXX", "XXXXXXXXX", ".XXXXXXX.", "..XXXXX..", "...XXX...", "....X....",
  ];
  function drawHeart(ctx, playerX) {
    const heart = heartNow();
    const among = stalk && playerX > stalk.from - 50 && playerX < stalk.to + 50;
    heartShown += ((among && view && now - view.clock < 0.25 ? 1 : 0) - heartShown) * 0.08;
    if (heartShown < 0.05) return;
    const dt = lastBeat === null ? 0 : clamp(now - lastBeat, 0, 0.1);
    lastBeat = now;
    heartPhase += dt * (1 + heart * 3.2);
    const beat = Math.exp(-frac(heartPhase) * 9);
    const hx = Math.round(playerX - 4),
      hy = Math.round(GROUND - 50 - beat * 1.5);
    const red = Math.round(196 + heart * 59),
      green = Math.round(96 - heart * 70),
      blue = Math.round(122 - heart * 80);
    ctx.globalAlpha = heartShown;
    if (beat > 0.25) {
      ctx.globalAlpha = heartShown * beat * 0.5;
      for (const [r, row] of HEART.entries()) {
        for (let c = 0; c < row.length; c++) if (row[c] === "X") rect(ctx, `rgb(${red},${green},${blue})`, hx - 1 + c * 1.25, hy - 1 + r * 1.25, 1, 1);
      }
      ctx.globalAlpha = heartShown;
    }
    for (const [r, row] of HEART.entries()) {
      for (let c = 0; c < row.length; c++) if (row[c] === "X") rect(ctx, `rgb(${red},${green},${blue})`, hx + c, hy + r, 1, 1);
    }
    rect(ctx, "#ffd6de", hx + 2, hy + 1, 1, 1);
    ctx.globalAlpha = 1;
  }

  const drawBehindDog = (ctx, camera, t, playerX, facing, visit, clock = t) => {
    now = clock;
    ctx.drawImage(sky, -Math.round(camera * 0.1), 0);
    if (id === "chicunamictlan") {
      // The meeting of the rivers glows.
      stamp(ctx, ember, 340 - camera * 0.1, 92, 0.5 + Math.sin(t) * 0.2);
    }
    const farShift = -Math.round(camera * 0.25);
    ctx.drawImage(far, farShift, 0);
    if (stalk) drawJungleLife(ctx, farShift);
    if (id === "paniecatacoyan") {
      // The dead hang on the long lines like flags.
      for (let i = 0; i < many(22); i++) {
        const x = 60 + (i % 4) * 160 + Math.floor(i / 4) * 30 + farShift;
        flagSoul(ctx, x, 156 + Math.floor(i / 4) * 12 + ((i * 7) % 5), t, i);
      }
    }
    if (mountains) drawClash(ctx, camera);
    ctx.save();
    ctx.translate(-camera, 0);
    ctx.drawImage(lane, 0, 0);
    if (mountains) drawRocks(ctx);
    if (stalk) {
      drawFireflies(ctx);
      drawJaguars(ctx, playerX);
    }
    if (view) {
      if (id === "iztepetl" && Math.abs(playerX - 350) < 140) {
        // The glass glints under his feet.
        for (let i = 0; i < 6; i++) {
          const gx = playerX + Math.sin(t * 2 + i * 2.3) * 16;
          if (gx > view.spec.from && gx < view.spec.to && Math.sin(t * 5 + i) > 0.6) rect(ctx, "#ffffff", gx, 282 + (i % 3) * 3, 1, 1);
        }
      }
      if (id === "paniecatacoyan") {
        view.spec.words.forEach((word, i) => {
          if (view.caught.has(i)) return;
          const x = wordX(word, i, t);
          const y = 262 + Math.sin(t * 2 + i) * 3;
          stamp(ctx, ember, x, y, 0.7);
          cropIcon(ctx, word.item, x, y);
        });
      }
    }
    for (const print of prints) {
      const age = clock - print.born;
      if (age > 4.5) continue;
      const fade = 1 - age / 4.5;
      const y = GROUND + print.y;
      stamp(ctx, soul, print.x, y, fade * 0.6);
      ctx.globalAlpha = fade;
      rect(ctx, "#7ff5e0", print.x - 1, y - 1, 1, 1);
      ctx.globalAlpha = 1;
    }
    // Petals fall slowly through every level.
    for (let i = 0; i < many(24); i++) {
      const fall = frac(t * (0.02 + (i % 5) * 0.004) + i * 0.137);
      ctx.globalAlpha = Math.min(1, fall * 8) * Math.min(1, (1 - fall) * 4) * 0.7;
      rect(ctx, i % 2 ? "#f49b2a" : "#ffcc4d", frac(i * 0.618) * W + Math.sin(t + i) * 5, -10 + fall * 300, 2, 1);
    }
    ctx.globalAlpha = 1;
    if (id === "chicunamictlan") {
      for (let i = 0; i < many(30); i++) {
        const pulse = Math.max(0, Math.sin(t * 0.8 + i * 2.1));
        stamp(ctx, soul, frac(i * 0.7548) * W, 250 + frac(i * 0.5698) * 16, pulse * 0.6);
      }
    }
    ctx.restore();
  };

  const drawFront = (ctx, camera, t, playerX) => {
    if (stalk) {
      // Vines hang in front, nearer than the road.
      for (const [i, vx] of [40, 170, 300, 430, 560, 700, 820].entries()) {
        const x = vx - camera * 1.2;
        const length = 40 + (i * 23) % 50;
        for (let k = 0; k < length; k++) {
          const sway = Math.sin(now * 0.6 + i + k / 14) * (k / length) * 3;
          rect(ctx, "#020805", x + Math.sin(k / 8 + i) * 2 + sway, k, 2, 1);
          if (k % 9 === 4) oval(ctx, "#041208", x + sway + (k % 18 ? 3 : -3), k, 3, 1.5);
        }
      }
      ctx.save();
      ctx.translate(-camera, 0);
      drawHeart(ctx, playerX);
      ctx.restore();
      // A racing heart reddens the edges of everything.
      const heart = heartNow();
      if (heart > 0.45) {
        const screen = ctx.canvas;
        const top = -ctx.getTransform().f;
        const edge = ctx.createRadialGradient(screen.width / 2, top + screen.height / 2, screen.height * 0.35,
          screen.width / 2, top + screen.height / 2, screen.width * 0.7);
        edge.addColorStop(0, "rgba(120,0,16,0)");
        edge.addColorStop(1, `rgba(120,0,16,${((heart - 0.45) * 0.75).toFixed(3)})`);
        ctx.fillStyle = edge;
        ctx.fillRect(0, top, screen.width, screen.height);
      }
    }
    if (mountains) {
      ctx.save();
      ctx.translate(-camera, 0);
      drawDust(ctx);
      ctx.restore();
      // A flash as they meet.
      const age = now - impactAt;
      if (age >= 0 && age < 0.14) {
        ctx.globalAlpha = 0.22 * (1 - age / 0.14);
        rect(ctx, "#fff0c4", 0, -H, ctx.canvas.width, H * 3);
        ctx.globalAlpha = 1;
      }
    }
    if (!view) return;
    const { spec, state } = view;
    ctx.save();
    ctx.translate(-camera, 0);
    if (id === "itzehecayan") {
      // Wind full of obsidian: a few streaks, then a gust.
      const strength = state.phase === "danger" ? state.amount : state.phase === "warn" ? 0.15 : 0.05;
      for (let i = 0; i < many(Math.round(10 + strength * 70)); i++) {
        const u = frac(t * (1.6 + (i % 5) * 0.3) + i * 0.137);
        const x = camera + 520 - u * 620;
        const y = 150 + ((i * 53) % 140);
        ctx.globalAlpha = Math.sin(u * Math.PI) * (0.3 + strength * 0.6);
        if (i % 4 === 0) polygon(ctx, "#0c0a14", [x, y, x + 3, y - 2, x + 4, y + 1]);
        else rect(ctx, "#ffffff", x, y, 6 + strength * 14, 1);
      }
      ctx.globalAlpha = 1;
    } else if (id === "timiminaloyan") {
      if (state.phase === "danger") {
        for (let i = 0; i < many(18); i++) {
          const dir = i % 2 ? 1 : -1;
          const u = frac(state.u * 1.7 + i * 0.13);
          const x = dir > 0 ? spec.from - 60 + u * (spec.to - spec.from + 120) : spec.to + 60 - u * (spec.to - spec.from + 120);
          arrow(ctx, x, 252 + ((i * 11) % 30), dir);
        }
      }
    }
    ctx.restore();
    // A warning anyone can see: the mountains' rumble, the drum before
    // arrows, the wind's whistle.
    if ((id === "timiminaloyan" || id === "itzehecayan" || id === "tepeme") && state.phase === "warn") {
      const cx = ctx.canvas.width / 2;
      const r = 6 + state.warn * 10;
      ctx.globalAlpha = 1 - state.warn * 0.5;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * tau;
        rect(ctx, id === "timiminaloyan" ? "#ff5a3a" : "#ffffff", cx + Math.cos(a) * r, 40 + Math.sin(a) * r * 0.6, 1, 1);
      }
      ctx.globalAlpha = 1;
    }
    if (id === "apochcalolca") {
      // Fog with no way out. It thins around the dog, and more the closer he
      // is to her memory.
      const screen = ctx.canvas;
      if (fogHole.width !== screen.width || fogHole.height !== screen.height) {
        fogHole.width = screen.width;
        fogHole.height = screen.height;
      }
      const warmth = clamp(1 - view.distance / 320, 0, 1);
      const cx = playerX - camera;
      const cy = GROUND - 20 - (H - screen.height) * 0.7;
      fogCtx.globalCompositeOperation = "source-over";
      fogCtx.clearRect(0, 0, fogHole.width, fogHole.height);
      fogCtx.fillStyle = "#8a8896";
      fogCtx.globalAlpha = 0.93 - warmth * 0.35;
      fogCtx.fillRect(0, 0, fogHole.width, fogHole.height);
      fogCtx.globalAlpha = 1;
      fogCtx.globalCompositeOperation = "destination-out";
      const radius = 38 + warmth * 70 + Math.sin(t * 1.3) * 3;
      const hole = fogCtx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      hole.addColorStop(0, "rgba(0,0,0,0.95)");
      hole.addColorStop(0.6, "rgba(0,0,0,0.6)");
      hole.addColorStop(1, "rgba(0,0,0,0)");
      fogCtx.fillStyle = hole;
      fogCtx.fillRect(0, 0, fogHole.width, fogHole.height);
      // Wisps drifting through.
      fogCtx.globalCompositeOperation = "source-over";
      for (let i = 0; i < 10; i++) {
        fogCtx.globalAlpha = 0.12;
        fogCtx.fillStyle = "#b8b6c4";
        fogCtx.fillRect(frac(t * 0.01 + i * 0.13) * screen.width * 1.4 - 40, (i * 37) % screen.height, 60, 3);
      }
      fogCtx.globalAlpha = 1;
      ctx.save();
      ctx.translate(0, (H - screen.height) * 0.7);
      ctx.drawImage(fogHole, 0, 0);
      ctx.restore();
    }
  };

  const drawWater = (ctx, camera, t, top, playerX = 0) => {
    const screen = ctx.canvas;
    const depth = reflectionStrip.height;
    if (screen.width !== reflectionStrip.width) reflectionStrip.width = screen.width;
    reflected.setTransform(1, 0, 0, -1, 0, depth);
    reflected.clearRect(0, 0, screen.width, depth);
    reflected.imageSmoothingEnabled = false;
    reflected.drawImage(screen, 0, 306 - top - depth * 5, screen.width, depth * 5, 0, 0, screen.width, depth);
    ctx.globalAlpha = 0.24;
    for (let row = 0; row < depth; row += 2) {
      const ripple = Math.round(Math.sin(t * 1.4 + row * 1.8) * 2 + Math.cos(row * 0.6 + t));
      ctx.drawImage(reflectionStrip, 0, row, screen.width, 2, ripple, 306 + row, screen.width, 2);
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(-camera, 0);
    for (let i = 0; i < 6; i++) {
      const x = W + 30 - frac(t * 0.01 + i * 0.17) * (W + 60);
      oval(ctx, "#d9771f", x, 318 + ((i * 13) % 34), 2, 1);
    }
    drawDeepPortal(ctx, UP_PORTAL.x, UP_PORTAL.y, t, clamp(1 - Math.abs(playerX - UP_PORTAL.x) / 60, 0, 1), 1);
    ctx.restore();
    ctx.drawImage(reeds, -Math.round(camera * 1.15), 0);
  };

  return {
    drawBehindDog, drawFront, drawWater, footstep,
    setTrial(next) {
      view = next;
      // The mountains meet once a cycle; arriving mid-slam doesn't count.
      const state = next?.state;
      if (mountains && state?.phase === "danger" && state.u >= CONTACT && state.u < CONTACT + 0.15) {
        const round = Math.floor(next.clock / next.spec.period);
        if (round !== impactRound) {
          impactRound = round;
          impactAt = next.clock;
          burst = true;
        }
      }
    },
    // How far the whole picture jolts: hard when they meet, a low rumble
    // as they pull back.
    quake(clock) {
      if (!mountains || !view) return null;
      const age = clock - impactAt;
      if (age >= 0 && age < 0.6) {
        const decay = (1 - age / 0.6) ** 2;
        return [Math.round(Math.sin(age * 73) * 3.5 * decay), Math.round(Math.cos(age * 61) * 2.5 * decay)];
      }
      if (view.state.phase === "warn" && clock - view.clock < 0.25) {
        return [0, Math.round(Math.sin(clock * 41) * 0.7 * view.state.warn)];
      }
      return null;
    },
  };
}
