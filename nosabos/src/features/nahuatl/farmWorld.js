import { brush, line, oval, polygon, randomSeed, rect, surface } from "./pixelArt.js";
import { corn } from "./villagePlanting.js";
import { home } from "./villageHomes.js";
import { glowSprite } from "./villageMagic.js";
import { many } from "./villageDetail.js";
import { createDaylightClock, daylightLayers, drawDaylit, graded } from "./villageDaylight.js";
import { doors } from "./villageQuestProps.js";
import { abuelo } from "./abuelo.js";
import { createQuetzalcoatl } from "./quetzalcoatl.js";
import {
  avocadoTree, beanVine, cosmos, maguey, nopal, organPipe, quiote, squash, stoneWall,
} from "./farmPlanting.js";

// Abuelo's farm, west of the village through the lone door. It keeps the
// player's time of day the way the village does; it was painted at dawn (the
// morning star still up, green hills rolling away, mist in the furrows) and
// the other looks are tinted from that. Quetzalcoatl crosses the sky. From the door going west: a maguey path,
// his milpa, then the avocado trees around his house at the far end.
export const farm = {
  width: 1000,
  height: 360,
  ground: 284,
  start: 96,
  hotspots: [],
  zones: [{ end: 300 }, { end: 700 }, { end: 1000 }],
};

const W = farm.width;
const H = farm.height;
const SKY = 0.12;
const PEAKS = 0.2;
const HILLS = 0.45;
const NEAR = 1.15;
const NEAR_WIDTH = 1320;
const STAR = { x: 152, y: 62 };
const SUN = { x: 112, y: 206 };
const QUIOTE_X = 797;
const TREES = [44, 266];
const frac = (v) => v - Math.floor(v);
// A value for the look on screen, eased between the two looks it fades across.
const mixOf = (look, values) => values[look.from] + (values[look.to] - values[look.from]) * look.mix;

// Each look's sky. Stars and clouds come from the same seed in every look,
// so they stay put; only their colors change. Clouds: [cool under, cool top,
// warm under, warm top, highlight].
const SKIES = {
  night: {
    air: ["#10163a", "#1d2754", "#2d3b6a", "#45507f", "#5a5e8a"],
    stars: 1,
    moon: "full",
    clouds: ["#353c6a", "#4f5785", "#3f4574", "#59608e", "#8a90b8"],
  },
  dawn: {
    air: ["#56769f", "#8dbfc3", "#f4e2b5", "#ffcf93", "#ffb46b"],
    stars: 0.85,
    sun: { y: 206, r: 12, glow: "255,214,150", core: "#fff1c9", hot: "#fffbe8" },
    moon: "crescent",
    clouds: ["#d6a6bc", "#f3c6c2", "#f6a98e", "#ffd2ae", "#fff0d4"],
  },
  day: {
    air: ["#4c8ecf", "#77b2e0", "#a8d2ec", "#d2e8f0", "#edf3e8"],
    stars: 0,
    sun: { y: 64, r: 9, glow: "255,250,222", core: "#fffbe6", hot: "#ffffff" },
    clouds: ["#c4d2e3", "#ffffff", "#d6e2ee", "#ffffff", "#ffffff"],
  },
  dusk: {
    air: ["#433a74", "#8a6496", "#e08f8c", "#ffb27e", "#ffc98a"],
    stars: 0.45,
    sun: { y: 210, r: 13, glow: "255,170,120", core: "#ffd29a", hot: "#fff0c8" },
    clouds: ["#9c6f9c", "#d895a6", "#f08a78", "#ffc09a", "#ffe0b8"],
  },
};
// Tints for the layers painted at dawn.
const PEAK_GRADES = {
  night: [["multiply", "#6c76ad"]],
  dawn: null,
  day: [["multiply", "#dbe5f3"], ["screen", "#b5d3ec", 0.22]],
  dusk: [["multiply", "#f1c0c6"]],
};
const LAND_GRADES = {
  night: [["multiply", "#7f89c0"]],
  dawn: null,
  day: [["multiply", "#f6f1e8"], ["screen", "#fffaf0", 0.16]],
  dusk: [["multiply", "#f4c9c1"]],
};
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const ease = (u) => u * u * (3 - 2 * u);

/* ----------------------------------------------------------------- sky -- */

function paintSky(ctx, sky) {
  const rand = randomSeed(30117);
  const air = ctx.createLinearGradient(0, 0, 0, 236);
  sky.air.forEach((color, i) => air.addColorStop(i / 4, color));
  ctx.fillStyle = air;
  ctx.fillRect(0, 0, W, H);
  // Stars, thinning toward the horizon (fewer, fainter, or none by day).
  for (let i = 0; i < 70; i++) {
    const x = rand(0, W),
      y = rand(0, 86),
      bright = rand(0.3, 1);
    if (!sky.stars) continue;
    ctx.globalAlpha = 0.85 * sky.stars * (1 - y / 90) * bright;
    rect(ctx, i % 5 ? "#f3f0ff" : "#dff6ff", x, y, 1, 1);
  }
  ctx.globalAlpha = 1;
  if (sky.sun) {
    const { y, r, glow, core, hot } = sky.sun;
    const light = ctx.createRadialGradient(SUN.x, y, 0, SUN.x, y, 150);
    light.addColorStop(0, `rgba(${glow},0.95)`);
    light.addColorStop(0.18, `rgba(${glow},0.6)`);
    light.addColorStop(1, `rgba(${glow},0)`);
    ctx.fillStyle = light;
    ctx.fillRect(0, y - 156, 320, 312);
    oval(ctx, core, SUN.x, y, r, r);
    oval(ctx, hot, SUN.x, y, r - 4, r - 4);
  }
  if (sky.moon === "crescent") {
    // An old moon, a thin crescent, ahead of the sun.
    const moon = surface(17, 17, (m) => {
      oval(m, "#fbf0dc", 8, 8, 6, 6);
      m.globalCompositeOperation = "destination-out";
      oval(m, "#000", 11, 6, 6, 6);
    });
    ctx.drawImage(moon, 548, 36);
  } else if (sky.moon === "full") {
    const halo = ctx.createRadialGradient(556, 44, 0, 556, 44, 40);
    halo.addColorStop(0, "rgba(220,230,255,0.45)");
    halo.addColorStop(1, "rgba(220,230,255,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(516, 4, 80, 80);
    oval(ctx, "#f4f1e4", 556, 44, 8, 8);
    oval(ctx, "#dcd8cc", 553, 42, 2, 2);
    oval(ctx, "#dcd8cc", 559, 47, 3, 2);
  }
  // Long streaks of cloud, lit on top and shaded underneath.
  const [coolUnder, coolTop, warmUnder, warmTop, glint] = sky.clouds;
  for (let i = 0; i < 16; i++) {
    const x = rand(-40, W),
      y = rand(118, 196),
      length = rand(40, 130);
    const warm = y > 160;
    for (let k = 0; k < length; k += rand(6, 12)) {
      const thick = Math.sin((k / length) * Math.PI) * rand(1.4, 2.6) + 0.6;
      brush(ctx, warm ? warmUnder : coolUnder, x + k, y + 1.5, rand(8, 16), rand(-0.4, 0.4), thick, 0.3);
      brush(ctx, warm ? warmTop : coolTop, x + k, y, rand(8, 15), rand(-0.4, 0.4), thick * 0.8, -0.3);
      if (rand() < 0.35) rect(ctx, glint, x + k + 2, y - 1, rand(2, 6), 1);
    }
  }
  // A clear night shows stars all the way down to the hills.
  if (sky.stars === 1) {
    const low = randomSeed(30119);
    for (let i = 0; i < 60; i++) {
      ctx.globalAlpha = low(0.25, 0.8);
      rect(ctx, "#e8ecff", low(0, W), low(80, 200), 1, 1);
    }
    ctx.globalAlpha = 1;
  }
}

/* ------------------------------------------------------- rolling hills -- */

// Far hills: big, soft, rounded and green, one band behind another, lit
// from the sunrise side, with trees in clumps and hedges along the contours.
const FAR_BANDS = [
  { base: 182, amp: 34, period: 96, seed: 0.6, body: "#a9c4a2", lit: "#c7ddb9", shade: "#94b28f", tree: "#7f9f7c", trees: 70 },
  { base: 200, amp: 24, period: 68, seed: 2.4, body: "#8db884", lit: "#add19d", shade: "#77a170", tree: "#5f8a5c", trees: 110 },
];

function paintFarHills(ctx) {
  const rand = randomSeed(30121);
  for (const band of FAR_BANDS) {
    const { base, amp, period, seed } = band;
    const top = (x) =>
      base - amp * (0.55 + 0.45 * Math.sin(x / period + seed)) - amp * 0.3 * Math.sin(x / (period * 0.43) + seed * 1.7) ** 2;
    const points = [0, H];
    for (let x = 0; x <= W; x += 4) points.push(x, top(x));
    points.push(W, H);
    polygon(ctx, band.body, points);
    // Slopes that face the sunrise (to the left) catch the light.
    for (let x = 0; x <= W; x += 2) {
      const y = top(x),
        slope = top(x + 3) - top(x - 3);
      if (slope < -0.4) rect(ctx, band.lit, x, y, 2, 3 + Math.min(6, -slope * 2));
      else if (slope > 0.4) rect(ctx, band.shade, x, y + 1, 2, 2 + Math.min(8, slope * 3));
    }
    for (let k = 0; k < 3; k++) {
      const drop = 7 + k * 8;
      for (let x = rand(0, 40); x < W; x += rand(2, 4)) {
        if (Math.sin(x / 37 + k * 2 + seed) < 0.1) continue;
        rect(ctx, band.tree, x, top(x) + drop + Math.sin(x / 23 + k) * 2, 1, 1);
      }
    }
    for (let i = 0; i < band.trees; i++) {
      const x = rand(0, W),
        y = top(x) + rand(3, 26);
      oval(ctx, band.tree, x, y, rand(1.5, 3), rand(1.2, 2.2));
      rect(ctx, band.lit, x - 1, y - 1, 1, 1);
    }
  }
  // Morning haze lies in the hollows.
  ctx.globalCompositeOperation = "source-atop";
  const haze = ctx.createLinearGradient(0, 150, 0, 236);
  haze.addColorStop(0, "rgba(255,236,214,0)");
  haze.addColorStop(1, "rgba(255,236,214,0.55)");
  ctx.fillStyle = haze;
  ctx.fillRect(0, 140, W, 100);
  ctx.globalCompositeOperation = "source-over";
}

/* ---------------------------------------------------------------- hills -- */

function ridgeLine(ctx, color, base, amp, period, seed, bottom = H) {
  const points = [0, bottom];
  for (let x = 0; x <= W; x += 8) {
    points.push(x, base + Math.sin(x / period + seed) * amp + Math.sin(x / (period * 0.37) + seed * 2) * amp * 0.35);
  }
  points.push(W, bottom);
  polygon(ctx, color, points);
}

function paintHills(ctx) {
  const rand = randomSeed(30133);
  ridgeLine(ctx, "#86b07a", 204, 8, 62, 1.3);
  ridgeLine(ctx, "#79a56e", 210, 7, 48, 4.1);
  ridgeLine(ctx, "#6f9c66", 215, 6, 84, 2.2);
  // A patchwork of fields, lit from the east, with hedges between them.
  const fields = ["#bca66b", "#a2b273", "#c8a47c", "#8ea56b", "#adba80", "#d1b27f"];
  for (let row = 0; row < 5; row++) {
    const y = 218 + row * 5.2;
    for (let x = rand(-20, 0); x < W; ) {
      const w = rand(18, 44);
      const color = fields[Math.floor(rand(0, fields.length))];
      polygon(ctx, color, [x, y + 5, x + 2, y, x + w + 2, y, x + w, y + 5]);
      line(ctx, "#6f7d5e", x + w, y, x + w - 1, y + 5);
      if (rand() < 0.3) {
        for (let k = 3; k < w - 3; k += 3) rect(ctx, "#6f9a95", x + k, y + 2, 1, 1);
      }
      if (rand() < 0.35) oval(ctx, "#4f6650", x + w, y, 2, 1.5);
      x += w;
    }
    line(ctx, "#7c8a64", 0, y, W, y);
  }
  // A village far off: white walls, red roofs, a church with a dome.
  for (let i = 0; i < 14; i++) {
    const hx = 600 + rand(-34, 34),
      hy = 220 + rand(-2, 3);
    rect(ctx, "#f3e6d4", hx, hy, 4, 3);
    rect(ctx, "#b85c45", hx, hy - 1, 4, 1);
  }
  rect(ctx, "#f6eadb", 598, 213, 7, 7);
  oval(ctx, "#f6eadb", 601, 213, 3, 2);
  rect(ctx, "#f6eadb", 606, 208, 3, 12);
  rect(ctx, "#d9c2a8", 606, 207, 3, 1);
  rect(ctx, "#8a6a58", 607, 211, 1, 2);
  // Mist settles in the low ground.
  const mist = ctx.createLinearGradient(0, 214, 0, 252);
  mist.addColorStop(0, "rgba(255,246,236,0)");
  mist.addColorStop(0.55, "rgba(255,246,236,0.55)");
  mist.addColorStop(1, "rgba(255,246,236,0.15)");
  ctx.fillStyle = mist;
  ctx.fillRect(0, 214, W, 40);
}

/* ----------------------------------------------------------------- lane -- */

// The lone door from this side: through it, the village at dusk.
function paintDoor(ctx, rand) {
  const { x: dx, base } = doors.farm;
  const top = base - 32;
  const dusk = ctx.createLinearGradient(0, top, 0, base);
  dusk.addColorStop(0, "#6b5f93");
  dusk.addColorStop(0.55, "#e29a95");
  dusk.addColorStop(1, "#f7bb84");
  ctx.fillStyle = dusk;
  ctx.fillRect(dx - 7, top, 14, 32);
  for (let i = 0; i < 22; i++) rect(ctx, i % 3 ? "#9a6896" : "#db8fae", dx - 7 + rand(0, 8), top + rand(0, 10), 2, 1);
  rect(ctx, "#7b575c", dx + 2, top + 9, 3, 5);
  rect(ctx, "#ffc46f", dx + 2, top + 10, 3, 3);
  polygon(ctx, "#8a6f7a", [dx - 7, base - 8, dx + 7, base - 10, dx + 7, base, dx - 7, base]);
  polygon(ctx, "#c59878", [dx - 3, base, dx + 3, base, dx + 1, base - 9, dx, base - 9]);
  rect(ctx, "#4e3238", dx - 9, top - 1, 3, 33);
  rect(ctx, "#4e3238", dx + 7, top - 1, 3, 33);
  rect(ctx, "#7d5552", dx - 8, top - 1, 1, 33);
  rect(ctx, "#4e3238", dx - 11, top - 5, 23, 4);
  rect(ctx, "#a7735f", dx - 11, top - 5, 23, 1);
  for (let i = 0; i < 10; i++) {
    rect(ctx, ["#e4a05f", "#d37d88", "#62a7a1", "#b097b6"][i % 4], dx - 10 + i * 2.2, top - 1, 2, 3);
  }
  // From this side the open leaf stands to the left.
  polygon(ctx, "#24555d", [dx - 10, top, dx - 19, top - 4, dx - 19, base + 3, dx - 10, base]);
  polygon(ctx, "#2f7077", [dx - 12, top + 2, dx - 17, top, dx - 17, top + 13, dx - 12, top + 14]);
  polygon(ctx, "#2f7077", [dx - 12, top + 17, dx - 17, top + 16, dx - 17, base, dx - 12, base - 1]);
  line(ctx, "#62aaa3", dx - 19, top - 4, dx - 19, base + 2);
  rect(ctx, "#e7bc62", dx - 18, top + 15, 2, 2);
  // Marigold petals came through with whoever walked it last.
  for (let i = 0; i < 34; i++) {
    rect(ctx, i % 2 ? "#f6a343" : "#ffce66", dx + rand(-20, 24), base + rand(-1, 7), rand(1, 3), 1);
  }
}

function paintGround(ctx, rand) {
  // Plowed earth behind the path, in long furrows.
  rect(ctx, "#6e5246", 0, 236, W, 30);
  for (let y = 238; y < 264; y += 3) {
    for (let x = 0; x < W; x += 6) {
      const wave = Math.round(Math.sin(x / 40 + y) * 0.6);
      rect(ctx, "#7f5f4f", x, y + wave, 6, 1);
      if (rand() < 0.2) rect(ctx, "#9a7360", x + rand(0, 5), y + wave - 1, rand(1, 3), 1);
      rect(ctx, "#5c443b", x, y + 2 + wave, 6, 1);
    }
  }
  // The path: soft dawn-lit earth, two ruts, a grassy hump between them.
  rect(ctx, "#c99a72", 0, 263, W, 36);
  const glow = ctx.createLinearGradient(0, 263, 0, 299);
  glow.addColorStop(0, "#d9ad84");
  glow.addColorStop(1, "#b98a66");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 263, W, 36);
  for (const y of [276, 291]) {
    for (let x = 0; x < W; x += 2) {
      const wobble = Math.round(Math.sin(x / 31 + y) * 0.8);
      rect(ctx, "#a47b5c", x, y + wobble, 2, 2);
      rect(ctx, "#e8c59b", x, y + wobble - 1, 2, 1);
    }
  }
  for (let i = 0; i < 900; i++) {
    const x = rand(0, W),
      y = rand(264, 298);
    rect(ctx, ["#a9805f", "#e2bd92", "#b88e6a", "#ecc9a0"][i % 4], x, y, rand() < 0.2 ? 2 : 1, 1);
  }
  for (let i = 0; i < 260; i++) {
    const x = rand(0, W),
      y = rand(281, 287);
    line(ctx, i % 2 ? "#8fa86a" : "#a6b878", x, y, x + rand(-2, 2), y - rand(1, 4));
  }
  for (let i = 0; i < 90; i++) {
    brush(ctx, "#f3d3a48c", rand(0, W), rand(266, 296), rand(6, 18), rand(-1, 1), rand(1, 2.5), 0.5);
  }
  // Grass along both edges of the path.
  for (let i = 0; i < 1100; i++) {
    const x = rand(0, W);
    const y = i % 2 ? rand(260, 266) : rand(295, 301);
    const shade = ["#627957", "#7d9a62", "#94ad6c", "#b3b97a"][i % 4];
    line(ctx, shade, x, y, x + rand(-2, 2), y - rand(2, 5));
  }
  // A dry-stone wall drops to a lower field still in shadow.
  stoneWall(ctx, 0, W, 300, 17, rand);
  rect(ctx, "#57403a", 0, 317, W, H - 317);
  for (let y = 319; y < H; y += 3) {
    for (let x = 0; x < W; x += 7) {
      rect(ctx, (y / 3) % 2 ? "#64493f" : "#4c3832", x, y + Math.round(Math.sin(x / 30 + y) * 0.7), 7, 1);
    }
  }
  for (let i = 0; i < 120; i++) {
    const x = rand(0, W),
      y = rand(320, 358);
    line(ctx, "#5f7550", x, y, x + rand(-1, 1), y - rand(1, 3));
  }
}

// Plants are laid in from the back rows forward. Returns the quiote's
// flower clusters, where the hummingbirds feed.
function paintPlantings(ctx, rand) {
  // The far end: avocado trees, a fence of organ cactus, Abuelo's house.
  for (let x = 74; x < 232; x += 7) organPipe(ctx, x + rand(-1, 1), 246, rand(44, 66), rand);
  avocadoTree(ctx, TREES[0], 260, 1.22, rand);
  home(ctx, { kind: "patio", x: 104, y: 260, w: 90, h: 50, roofRise: 38 }, rand);
  avocadoTree(ctx, TREES[1], 258, 1.05, rand);
  nopal(ctx, 236, 264, 15, rand);
  // Abuelo's milpa: corn in three rows, beans up the stalks, squash below.
  // The back rows stand in a little of the morning haze.
  for (const [y, low, high, haze] of [
    [240, 46, 60, 0.2],
    [250, 50, 64, 0.1],
    [262, 44, 58, 0],
  ]) {
    const rowLayer = surface(W, H, (layer) => {
      for (let x = 304 + rand(0, 6); x < 700; x += rand(7, 11)) {
        const h = rand(low, high);
        corn(layer, x, y, h, rand);
        if (rand() < 0.3) beanVine(layer, x + 1, y, h * rand(0.5, 0.8), rand);
      }
      if (!haze) return;
      layer.globalCompositeOperation = "source-atop";
      layer.globalAlpha = haze;
      layer.fillStyle = "#ffe6c4";
      layer.fillRect(0, 0, W, H);
    });
    ctx.drawImage(rowLayer, 0, 0);
  }
  for (let x = 310; x < 700; x += rand(22, 40)) squash(ctx, x, 264, rand(8, 14), rand);
  // The maguey path to the door: rows of maguey, a few organ cactus,
  // nopales, and one maguey in flower.
  for (let x = 814; x < 880; x += rand(6, 12)) {
    if (rand() > 0.2) organPipe(ctx, x, 240, rand(28, 58), rand);
  }
  for (const x of [882, 834, 762, 718]) maguey(ctx, x, 244, rand(15, 21), rand);
  const blossoms = quiote(ctx, QUIOTE_X, 246, 128, rand);
  maguey(ctx, QUIOTE_X, 248, 25, rand);
  nopal(ctx, 986, 262, 16, rand);
  for (const x of [902, 860, 818, 774, 730]) maguey(ctx, x + rand(-4, 4), 258, rand(17, 25), rand);
  nopal(ctx, 748, 262, 18, rand);
  nopal(ctx, 708, 250, 13, rand);
  // Cosmos along the edge of the path, thickest by the door and the house.
  for (let i = 0; i < 110; i++) {
    const x = i < 40 ? rand(700, W) : i < 70 ? rand(300, 700) : rand(0, 300);
    if (Math.abs(x - abuelo.x) < 40) continue;
    cosmos(ctx, x, rand(262, 266), rand(5, 12), rand);
  }
  return blossoms;
}

function paintLane(ctx) {
  const rand = randomSeed(30143);
  paintGround(ctx, rand);
  paintDoor(ctx, rand);
  return paintPlantings(ctx, rand);
}

// Squash leaves and young plants in front of where Abuelo stands, so he
// stands in his milpa rather than on the path.
function paintAbueloRow(ctx) {
  const rand = randomSeed(30161);
  for (let i = 0; i < 9; i++) {
    const lx = 6 + i * 5 + rand(-2, 2),
      ly = 22 + rand(-2, 2);
    oval(ctx, "#2f5a3a", lx, ly + 1, 4, 3);
    oval(ctx, i % 2 ? "#5a9150" : "#4f8649", lx, ly, 3.5, 2.6);
    line(ctx, "#8fbf78", lx - 2, ly - 1, lx + 1, ly);
  }
  rect(ctx, "#f2b632", 15, 17, 3, 2);
  rect(ctx, "#ffd968", 16, 16, 1, 1);
  for (let i = 0; i < 16; i++) {
    const x = rand(2, 50),
      y = rand(22, 27);
    line(ctx, i % 2 ? "#6f9a58" : "#8fb06a", x, y, x + rand(-2, 2), y - rand(3, 7));
  }
}

/* ----------------------------------------------------------- foreground -- */

function paintNear(ctx) {
  const rand = randomSeed(30173);
  // Maguey tips and nopal pads rise out of the lower field.
  for (const x of [40, 270, 520, 760, 1010, 1250]) {
    for (let i = -3; i <= 3; i++) {
      const tipX = x + i * 9 + rand(-3, 3),
        tipY = 318 + Math.abs(i) * 6 + rand(-4, 4);
      polygon(ctx, "#233d3c", [x + i * 3 - 4, H + 4, tipX, tipY, x + i * 3 + 4, H + 4]);
      line(ctx, "#5f8a84", tipX, tipY, x + i * 3 - 2, H);
      rect(ctx, "#1a2526", tipX, tipY - 1, 1, 2);
    }
  }
  for (const x of [150, 640, 900, 1160]) {
    oval(ctx, "#203a31", x, 346, 9, 13);
    oval(ctx, "#2f5444", x - 1, 345, 7, 11);
    oval(ctx, "#203a31", x + 11, 333, 6, 9);
    oval(ctx, "#3b6650", x + 10, 332, 4, 7);
    rect(ctx, "#8c3048", x + 13, 323, 2, 3);
  }
  for (let i = 0; i < 420; i++) {
    const x = rand(0, NEAR_WIDTH),
      y = rand(338, 364),
      h = rand(4, 16);
    line(ctx, i % 3 ? "#2c4632" : "#3d5c3c", x, y, x + rand(-4, 4), y - h);
  }
  for (let i = 0; i < 46; i++) {
    const x = rand(0, NEAR_WIDTH),
      y = rand(342, 360);
    cosmos(ctx, x, y, rand(10, 22), rand);
  }
}

/* -------------------------------------------------------------- animals -- */

function hummingbird(ctx, x, y, dir, t, i) {
  const beat = Math.sin(t * 70 + i * 3) > 0;
  rect(ctx, "#cfeee6", x - 1, y - (beat ? 2 : 1), 3, 1);
  rect(ctx, "#2f8f6f", x - 1, y, 3, 2);
  rect(ctx, "#79e2b4", x - 1, y, 2, 1);
  rect(ctx, "#c8325a", x + dir, y + 1, 1, 1);
  rect(ctx, "#1f5a48", x - dir * 2, y + 1, 1, 2);
  line(ctx, "#2a2020", x + dir * 2, y, x + dir * 4, y + 1);
}

function monarch(ctx, x, y, t, i) {
  const open = Math.cos(t * 9 + i * 1.7) > 0;
  rect(ctx, "#2b1d1a", x, y - 1, 1, 3);
  if (open) {
    rect(ctx, "#2b1d1a", x - 4, y - 3, 4, 3);
    rect(ctx, "#2b1d1a", x + 1, y - 3, 4, 3);
    rect(ctx, "#ec8a2b", x - 3, y - 2, 3, 2);
    rect(ctx, "#f6a83c", x + 1, y - 2, 3, 2);
    rect(ctx, "#c9601c", x - 2, y, 2, 1);
    rect(ctx, "#c9601c", x + 1, y, 2, 1);
    rect(ctx, "#fff3e0", x - 4, y - 3, 1, 1);
    rect(ctx, "#fff3e0", x + 4, y - 3, 1, 1);
  } else {
    rect(ctx, "#ec8a2b", x - 1, y - 3, 1, 3);
    rect(ctx, "#f6a83c", x + 1, y - 3, 1, 3);
  }
}

/* ---------------------------------------------------------------- world -- */

export function createFarmWorld() {
  // The farm keeps the player's time of day, like the village: each layer
  // has a tinted copy per look, and only the looks on screen stay cached.
  const timeOfDay = createDaylightClock();
  let look = timeOfDay();
  let blossoms = [];
  const plainLane = surface(W, H, (ctx) => {
    blossoms = paintLane(ctx);
  });
  const sky = daylightLayers((phase) => surface(W, H, (ctx) => paintSky(ctx, SKIES[phase])));
  const plainPeaks = surface(W, H, paintFarHills);
  const peaks = daylightLayers((phase) => graded(plainPeaks, PEAK_GRADES[phase]));
  const tinted = (plain) => daylightLayers((phase) => graded(plain, LAND_GRADES[phase]));
  const hills = tinted(surface(W, H, paintHills));
  const lane = tinted(plainLane);
  const row = tinted(surface(52, 30, paintAbueloRow));
  const near = tinted(surface(NEAR_WIDTH, H, paintNear));
  const serpent = createQuetzalcoatl();
  const starGlow = glowSprite(14, "220,250,255", 0.9);
  const doorGlow = glowSprite(24, "255,196,170", 0.5);
  const dew = glowSprite(3, "230,250,255", 0.8);
  const mist = glowSprite(16, "255,247,236", 0.85);
  const prints = [];
  const followers = [0, 1, 2].map((i) => ({ x: 0, y: 0, ready: false, seed: i * 2.4 }));
  let last = 0;

  function stamp(ctx, sprite, x, y, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(sprite, Math.round(x - sprite.width / 2), Math.round(y - sprite.height / 2));
    ctx.globalAlpha = 1;
  }

  // Mist lies in the furrows and opens around the dog as he goes by.
  function drawMist(ctx, t, playerX, top, bottom, count, strength) {
    const alpha = strength * mixOf(look, { night: 0.45, dawn: 1, day: 0.35, dusk: 0.7 });
    for (let i = 0; i < many(count); i++) {
      const x = frac(i * 0.618) * (W + 120) - 60 + Math.sin(t * 0.07 + i) * 18;
      const y = top + (i % 4) * ((bottom - top) / 4);
      const part = clamp((Math.abs(x - playerX) - 14) / 60, 0, 1);
      ctx.globalAlpha = alpha * part * (0.65 + 0.35 * Math.sin(t * 0.3 + i));
      ctx.drawImage(mist, Math.round(x - 32), Math.round(y - 6), 64, 12);
    }
    ctx.globalAlpha = 1;
  }

  // Two hummingbirds work the quiote, darting from cluster to cluster.
  function drawHummingbirds(ctx, t) {
    if (!blossoms.length) return;
    for (let i = 0; i < 2; i++) {
      const clock = t / 2.3 + i * 0.5;
      const step = Math.floor(clock);
      const pick = (n) => blossoms[Math.floor(frac(Math.sin(n * 12.9898 + i * 78.233) * 43758.5453) * blossoms.length)];
      const [fx, fy] = pick(step - 1);
      const [tx, ty] = pick(step);
      const u = ease(clamp(frac(clock) / 0.3, 0, 1));
      const side = tx > QUIOTE_X ? 1 : -1;
      const x = fx + (tx - fx) * u + side * 4 + Math.sin(t * 7 + i) * 0.8;
      const y = fy + (ty - fy) * u - Math.sin(u * Math.PI) * 6 + Math.sin(t * 5 + i * 2) * 1;
      hummingbird(ctx, x, y, -side, t, i);
    }
  }

  function footstep(x, far, now) {
    prints.push({ x, y: far ? -1 : 0, born: now });
    if (prints.length > 36) prints.shift();
  }

  const drawBehindDog = (ctx, camera, t, playerX, facing, visit, clock = t) => {
    look = timeOfDay();
    const skyShift = -Math.round(camera * SKY);
    drawDaylit(ctx, sky, look, skyShift, 0);
    // The morning star (the evening star at dusk) is bright, and close.
    const star = mixOf(look, { night: 0.5, dawn: 1, day: 0, dusk: 1 });
    if (star > 0.02) {
      stamp(ctx, starGlow, STAR.x + skyShift, STAR.y, star * (0.75 + Math.sin(t * 1.3) * 0.2));
      ctx.globalAlpha = Math.min(1, star * 1.4);
      rect(ctx, "#e8fbff", STAR.x + skyShift - 2, STAR.y, 5, 1);
      rect(ctx, "#e8fbff", STAR.x + skyShift, STAR.y - 2, 1, 5);
      rect(ctx, "#ffffff", STAR.x + skyShift, STAR.y, 1, 1);
      ctx.globalAlpha = 1;
    }
    const peakShift = -Math.round(camera * PEAKS);
    drawDaylit(ctx, peaks, look, peakShift, 0);
    serpent(ctx, camera, t, mixOf(look, { night: 1, dawn: 0.7, day: 0.45, dusk: 0.85 }));
    drawDaylit(ctx, hills, look, -Math.round(camera * HILLS), 0);
    ctx.save();
    ctx.translate(-camera, 0);
    drawDaylit(ctx, lane, look, 0, 0);
    // The door breathes the village's evening light.
    const { x: dx, base } = doors.farm;
    stamp(ctx, doorGlow, dx, base - 14, 0.6 + Math.sin(t * 1.1) * 0.15);
    for (let i = 0; i < 6; i++) {
      const p = frac(t * 0.12 + i / 6);
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.8;
      rect(ctx, i % 2 ? "#ffcf9a" : "#f3a7c0", dx + (i - 2.5) * 3 + p * 14 + Math.sin(t + i) * 2, base - 6 - p * 24, 1, 1);
    }
    ctx.globalAlpha = 1;
    drawMist(ctx, t, playerX, 244, 262, 22, 0.55);
    // Dew lifts off the corn leaves and keeps going up.
    for (let i = 0; i < many(34); i++) {
      const p = frac(t * 0.045 + i * 0.137);
      const x = 306 + frac(i * 0.7548) * 390 + Math.sin(t * 0.8 + i) * 2;
      const y = 246 - (i % 3) * 7 - p * 150;
      const fade = Math.sin(p * Math.PI);
      if (i % 4 === 0) stamp(ctx, dew, x, y, fade * 0.7);
      ctx.globalAlpha = fade * 0.9;
      rect(ctx, i % 3 ? "#effcff" : "#fff2c9", x, y, 1, 1);
    }
    // Pollen drifts off the tassels while it's light.
    const pollen = mixOf(look, { night: 0, dawn: 1, day: 1, dusk: 0.5 });
    for (let i = 0; i < many(18) && pollen > 0.02; i++) {
      const p = frac(t * 0.04 + i * 0.29);
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.8 * pollen;
      rect(ctx, "#ffd76a", 304 + frac(i * 0.381) * 396 + p * 40, 190 + Math.sin(p * 6 + i) * 4 + p * 30, 1, 1);
    }
    ctx.globalAlpha = 1;
    drawHummingbirds(ctx, t);
    // Monarchs sleep in the avocado trees and wake one at a time.
    for (let i = 0; i < many(7); i++) {
      const tree = TREES[i % 2];
      const a = t * (0.35 + i * 0.05) + i * 2.1;
      monarch(ctx, tree + Math.cos(a) * (24 + i * 3), 210 + Math.sin(a * 1.6) * 14 + (i % 3) * 6, t, i);
    }
    // Soft earth keeps the paw prints a while.
    for (const print of prints) {
      const age = clock - print.born;
      if (age > 6) continue;
      ctx.globalAlpha = 1 - age / 6;
      rect(ctx, "#97704f", print.x - 1, farm.ground + print.y, 2, 1);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  };

  // Drawn after Abuelo and before the dog.
  const drawNear = (ctx, camera) => {
    drawDaylit(ctx, row, look, Math.round(abuelo.x - 26 - camera), farm.ground + abuelo.lift - 24);
  };

  // A few monarchs take up with the dog and stay with him.
  const drawFront = (ctx, camera, t, playerX, facing) => {
    const dt = clamp(t - last, 0, 0.05);
    last = t;
    ctx.save();
    ctx.translate(-camera, 0);
    for (const [i, fly] of followers.entries()) {
      const orbit = t * (0.8 + i * 0.21) + fly.seed;
      const tx = playerX + facing * (4 + i * 5) + Math.cos(orbit) * (10 + i * 3);
      const ty = farm.ground - 36 - i * 4 + Math.sin(orbit * 1.5) * 6;
      if (!fly.ready) Object.assign(fly, { x: tx, y: ty, ready: true });
      const k = dt ? 1 - Math.exp(-(1.5 + i * 0.4) * dt) : 1;
      fly.x += (tx - fly.x) * k;
      fly.y += (ty - fly.y) * k;
      monarch(ctx, fly.x, fly.y, t, i);
    }
    ctx.restore();
  };

  // The lower field keeps its mist longer; the near plants pass in front.
  const drawWater = (ctx, camera, t, top, playerX = 0) => {
    ctx.save();
    ctx.translate(-camera, 0);
    drawMist(ctx, t, playerX, 322, 350, 18, 0.45);
    ctx.restore();
    drawDaylit(ctx, near, look, -Math.round(camera * NEAR), 0);
  };

  return { drawBehindDog, drawNear, drawFront, drawWater, footstep };
}
