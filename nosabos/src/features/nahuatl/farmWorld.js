import { inkScenery } from "./celScenery.js";
import { bakeSmooth, band, blit, brush, oval, randomSeed, rect, surface, viewW } from "./pixelArt.js";
import { corn } from "./villagePlanting.js";
import { home } from "./villageHomes.js";
import { glowSprite } from "./villageMagic.js";
import { many } from "./villageDetail.js";
import { createDaylightClock, gradedLayer, lookTint } from "./villageDaylight.js";
import { doors } from "./villageQuestProps.js";
import { abuelo } from "./abuelo.js";
import { createQuetzalcoatl } from "./quetzalcoatl.js";
import { lay, poolSprite, shadowLayer } from "./sceneLight.js";
import { avocadoTree, beanVine, maguey, nopal, organPipe, quiote, squash } from "./farmPlanting.js";
import {
  blade, blob, celCloud, celFill, clamp, cosmosFlower, createSmoothTufts, curveThrough, disc, glow, horizontalCel, leaf, makeNoise,
  mix, paintCelSky, rgba, roundQuad, snap, tau, verticalCel, vgrad,
} from "./smoothArt.js";

// Abuelo's farm, west of the village through the lone door. It keeps the
// player's time of day the way the village does; it was painted at dawn (the
// morning star still up, green hills rolling away, mist in the furrows) and
// the other looks are tinted from that. Quetzalcoatl crosses the sky. From the
// door going west: a maguey path, his milpa, then the avocado trees around his
// house at the far end. Painted smooth at the screen's resolution; the plants
// keep their painters (farmPlanting.js), baked fine with `bakeSmooth`.
export const farm = {
  width: 1000,
  height: 360,
  ground: 284,
  start: 96,
  hotspots: [],
  zones: [{ end: 300 }, { end: 700 }, { end: 1000 }],
  smooth: true,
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
// The finest the sky (soft) and the land are baked.
const SKY_RES = 2.5;
const LAND_RES = 3;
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
    air: ["#44318d", "#b26aa3", "#ffab76", "#ffcb58", "#ffe1a1"],
    stars: 0.85,
    sun: { y: 206, r: 12, glow: "255,214,150", core: "#fff1c9", hot: "#fffbe8" },
    moon: "crescent",
    clouds: ["#d6a6bc", "#f3c6c2", "#f6a98e", "#ffd2ae", "#fff0d4"],
  },
  day: {
    air: ["#1159bd", "#139bec", "#67d8f9", "#b0eee7", "#fff4c5"],
    stars: 0,
    sun: { y: 64, r: 9, glow: "255,250,222", core: "#fffbe6", hot: "#ffffff" },
    clouds: ["#c4d2e3", "#ffffff", "#d6e2ee", "#ffffff", "#ffffff"],
  },
  dusk: {
    air: ["#352273", "#9b41a5", "#ff647a", "#ff8948", "#ffd973"],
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
  day: [["multiply", "#f6f1e8"], ["screen", "#fffaf0", 0.025]],
  dusk: [["multiply", "#f4c9c1"]],
};

/* ----------------------------------------------------------------- sky -- */

function paintSky(ctx, sky) {
  const rand = randomSeed(30117);
  paintCelSky(ctx, W, 236, sky.air, 1.2);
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
    blit(ctx, moon, 548, 36);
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
  // Sunlit cloud banks cresting above the far fields.
  const cloudRand = randomSeed(7473);
  for (const [x, y, size] of [[80, 133, 12], [256, 86, 16], [500, 123, 11], [643, 83, 8]]) {
    celCloud(ctx, x, y, size, { lobes: [coolUnder, warmTop, glint] }, cloudRand);
  }
  // High, thin mares' tails catch the light long before the land does.
  const high = randomSeed(30127);
  for (let i = 0; i < 12; i++) {
    const x = high(-60, W);
    const y = high(18, 96);
    const length = high(60, 150);
    ctx.globalAlpha = high(0.25, 0.5);
    for (let k = 0; k < length; k += high(5, 9)) {
      const lift = Math.sin((k / length) * Math.PI) * 3;
      brush(ctx, i % 3 ? coolTop : glint, x + k, y - lift, high(6, 12), high(-0.6, 0.2), 0.7, 0.2);
      if (high() < 0.3) brush(ctx, coolTop, x + k + 2, y - lift + 2, high(3, 7), high(1, 3), 0.5, 0);
    }
  }
  ctx.globalAlpha = 1;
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
// from the sunrise side, with hedgerows along the contours and trees in
// clumps.
const FAR_BANDS = [
  { base: 182, amp: 34, period: 96, seed: 0.6, body: "#65a390", lit: "#cfe795", shade: "#386572", tree: "#7f9f7c", trees: 70 },
  { base: 200, amp: 24, period: 68, seed: 2.4, body: "#6aa151", lit: "#d5f676", shade: "#29613e", tree: "#5f8a5c", trees: 110 },
];

function paintFarHills(ctx) {
  const rand = randomSeed(30121);
  for (const hill of FAR_BANDS) {
    const { base, amp, period, seed } = hill;
    const top = (x) =>
      base - amp * (0.55 + 0.45 * Math.sin(x / period + seed)) - amp * 0.3 * Math.sin(x / (period * 0.43) + seed * 1.7) ** 2;
    const outline = new Path2D();
    outline.moveTo(-2, H);
    for (let x = -2; x <= W + 2; x += 2) outline.lineTo(x, top(x));
    outline.lineTo(W + 2, H);
    outline.closePath();
    ctx.fillStyle = verticalCel(ctx, base - amp * 1.3, 250, [[0, hill.body], [1, mix(hill.body, "#6f9a68", 0.35)]]);
    ctx.fill(outline);
    ctx.save();
    ctx.clip(outline);
    // Trace the sunlit and shaded slopes back along their contours.
    for (const side of [-1, 1]) {
      ctx.fillStyle = side < 0 ? hill.lit : hill.shade;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 2) ctx.lineTo(x, top(x) - 1);
      for (let x = W; x >= 0; x -= 2) {
        const slope = (top(x + 3) - top(x - 3)) * side;
        const drop = clamp(slope * 9, 0, 26);
        ctx.lineTo(x + drop * 0.36, top(x) + drop);
      }
      ctx.fill();
    }
    ctx.lineCap = "round";
    // Hedgerows following the contours, broken here and there: soft lines
    // of shrubs with a little lumpiness along their tops.
    for (let k = 0; k < 3; k++) {
      const drop = 7 + k * 8;
      const at = (x) => top(x) + drop + Math.sin(x / 23 + k) * 2;
      let run = null;
      for (let x = 0; x <= W + 3; x += 3) {
        const on = Math.sin(x / 37 + k * 2 + seed) >= 0.1 && x <= W;
        if (on && !run) run = [x];
        if (on) run.push(x);
        if ((!on || x > W) && run && run.length > 2) {
          ctx.strokeStyle = rgba(hill.tree, 0.75);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          run.slice(1).forEach((rx, n) => (n ? ctx.lineTo(rx, at(rx)) : ctx.moveTo(rx, at(rx))));
          ctx.stroke();
          for (const rx of run.slice(1)) if (rand() < 0.45) disc(ctx, rgba(hill.tree, 0.8), rx + rand(-1, 1), at(rx) - 0.5, rand(0.8, 1.4), rand(0.6, 1));
        }
        if (!on) run = null;
      }
    }
    // Trees in small clumps, darker than the grass, lit faintly on the east.
    for (let i = 0; i < hill.trees; i++) {
      const x = rand(0, W), y = top(x) + rand(3, 26), r = rand(1.4, 2.6);
      disc(ctx, mix(hill.tree, "#3f5f3e", 0.25), x, y, r, r * 0.8);
      disc(ctx, mix(hill.tree, "#3f5f3e", 0.25), x + r * 0.9, y + 0.3, r * 0.7, r * 0.6);
      disc(ctx, rgba(hill.lit, 0.3), x - r * 0.35, y - r * 0.3, r * 0.4, r * 0.28);
    }
    ctx.restore();
  }
  // Morning haze lies in the hollows.
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = vgrad(ctx, 150, 236, [[0, "rgba(255,236,214,0)"], [1, "rgba(255,236,214,0.25)"]]);
  ctx.fillRect(0, 140, W, 100);
  ctx.globalCompositeOperation = "source-over";
}

/* ---------------------------------------------------------------- hills -- */

function ridge(ctx, color, base, amp, period, seed) {
  const pts = [];
  for (let x = -8; x <= W + 8; x += 8) {
    pts.push([x, base + Math.sin(x / period + seed) * amp + Math.sin(x / (period * 0.37) + seed * 2) * amp * 0.35]);
  }
  ctx.beginPath();
  ctx.moveTo(-8, H);
  ctx.lineTo(...pts[0]);
  curveThrough(ctx, pts, { move: false });
  ctx.lineTo(W + 8, H);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = rgba("#d6eabc", 0.35);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  curveThrough(ctx, pts);
  ctx.stroke();
}

function paintHills(ctx) {
  const rand = randomSeed(30133);
  ridge(ctx, "#86b07a", 204, 8, 62, 1.3);
  ridge(ctx, "#79a56e", 210, 7, 48, 4.1);
  ridge(ctx, "#6f9c66", 215, 6, 84, 2.2);
  // A patchwork of fields, lit from the east, with hedges between them.
  const fields = ["#bca66b", "#a2b273", "#c8a47c", "#8ea56b", "#adba80", "#d1b27f"];
  for (let row = 0; row < 5; row++) {
    const y = 218 + row * 5.2;
    for (let x = rand(-20, 0); x < W; ) {
      const w = rand(18, 44);
      const color = fields[Math.floor(rand(0, fields.length))];
      ctx.beginPath();
      roundQuad(ctx, [[x + 2, y], [x + w + 2, y], [x + w, y + 5.2], [x, y + 5.2]], 1);
      ctx.fillStyle = verticalCel(ctx, y, y + 5.2, [[0, mix(color, "#fff2d0", 0.2)], [1, color]]);
      ctx.fill();
      // Crop rows run along some fields.
      if (rand() < 0.5) {
        ctx.strokeStyle = rgba(mix(color, "#4f6650", 0.5), 0.35);
        ctx.lineWidth = 0.3;
        for (let k = 1; k < 4; k++) {
          ctx.beginPath();
          ctx.moveTo(x + 1 + k * 0.3, y + k * 1.3);
          ctx.lineTo(x + w + 1, y + k * 1.3);
          ctx.stroke();
        }
      }
      for (let k = 0; k < 5; k++) disc(ctx, "#5c7552", x + w + rand(-0.6, 0.6), y + k * 1.1, 0.8, 0.7);
      if (rand() < 0.35) disc(ctx, "#4f6650", x + w, y, 2, 1.5);
      x += w;
    }
    for (let x = 0; x < W; x += 1.8) disc(ctx, rgba("#6c7f58", 0.8), x, y + Math.sin(x / 9 + row) * 0.25, 0.9, 0.6);
  }
  // A village far off: white walls, red roofs, a church with a dome.
  for (let i = 0; i < 14; i++) {
    const hx = 600 + rand(-34, 34), hy = 220 + rand(-2, 3);
    ctx.fillStyle = "#f3e6d4";
    ctx.fillRect(hx, hy, 4, 3);
    ctx.fillStyle = "#b85c45";
    ctx.beginPath();
    ctx.moveTo(hx - 0.4, hy + 0.2);
    ctx.lineTo(hx + 2, hy - 1.2);
    ctx.lineTo(hx + 4.4, hy + 0.2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#f6eadb";
  ctx.fillRect(598, 213, 7, 7);
  ctx.beginPath();
  ctx.arc(601.5, 213, 3, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(606, 208, 3, 12);
  ctx.beginPath();
  ctx.moveTo(605.6, 208);
  ctx.lineTo(607.5, 205.6);
  ctx.lineTo(609.4, 208);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#8a6a58";
  ctx.fillRect(607, 210.6, 1, 2);
  // Mist settles in the low ground.
  ctx.fillStyle = vgrad(ctx, 214, 252, [[0, "rgba(255,246,236,0)"], [0.55, "rgba(255,246,236,0.27)"], [1, "rgba(255,246,236,0.15)"]]);
  ctx.fillRect(0, 214, W, 40);
}

/* ----------------------------------------------------------------- lane -- */

// The lone door from this side: through it, the village at dusk.
function paintDoor(ctx, rand) {
  const { x: dx, base } = doors.farm;
  const top = base - 32;
  ctx.fillStyle = verticalCel(ctx, top, base, [[0, "#6b5f93"], [0.55, "#e29a95"], [1, "#f7bb84"]]);
  ctx.fillRect(dx - 7, top, 14, 32);
  for (let i = 0; i < 22; i++) leaf(ctx, i % 3 ? "#9a6896" : "#db8fae", dx - 7 + rand(0, 8), top + rand(0, 10), 1.8, 0.7, rand(0, tau));
  ctx.beginPath();
  roundQuad(ctx, [[dx + 1.8, top + 9], [dx + 5.2, top + 9], [dx + 5.2, top + 14], [dx + 1.8, top + 14]], 1);
  ctx.fillStyle = "#ffc46f";
  ctx.fill();
  glow(ctx, dx + 3.5, top + 11.5, 4, "#ffd890", 0.6);
  ctx.fillStyle = "#8a6f7a";
  ctx.beginPath();
  ctx.moveTo(dx - 7, base - 8);
  ctx.quadraticCurveTo(dx, base - 10.5, dx + 7, base - 10);
  ctx.lineTo(dx + 7, base);
  ctx.lineTo(dx - 7, base);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#c59878";
  ctx.beginPath();
  ctx.moveTo(dx - 3, base);
  ctx.quadraticCurveTo(dx, base - 4, dx + 0.4, base - 9);
  ctx.quadraticCurveTo(dx + 1, base - 4, dx + 3, base);
  ctx.closePath();
  ctx.fill();
  // The painted frame, a fringe of paper flags on the lintel.
  ctx.fillStyle = horizontalCel(ctx, dx - 9, dx - 6, [[0, "#4e3238"], [0.5, "#7d5552"], [1, "#4e3238"]]);
  ctx.fillRect(dx - 9, top - 1, 3, 33);
  ctx.fillStyle = horizontalCel(ctx, dx + 7, dx + 10, [[0, "#4e3238"], [0.5, "#6a4648"], [1, "#3e262c"]]);
  ctx.fillRect(dx + 7, top - 1, 3, 33);
  ctx.beginPath();
  roundQuad(ctx, [[dx - 11, top - 5], [dx + 12, top - 5], [dx + 12, top - 1], [dx - 11, top - 1]], 0.8);
  ctx.fillStyle = verticalCel(ctx, top - 5, top - 1, [[0, "#a7735f"], [0.3, "#5e3c42"], [1, "#4e3238"]]);
  ctx.fill();
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = ["#e4a05f", "#d37d88", "#62a7a1", "#b097b6"][i % 4];
    ctx.beginPath();
    ctx.moveTo(dx - 10 + i * 2.2, top - 1);
    ctx.lineTo(dx - 8 + i * 2.2, top - 1);
    ctx.lineTo(dx - 8 + i * 2.2, top + 1.6);
    ctx.lineTo(dx - 9 + i * 2.2, top + 2.2);
    ctx.lineTo(dx - 10 + i * 2.2, top + 1.6);
    ctx.closePath();
    ctx.fill();
  }
  // From this side the open leaf stands to the left.
  ctx.fillStyle = "#24555d";
  ctx.beginPath();
  ctx.moveTo(dx - 10, top);
  ctx.lineTo(dx - 19, top - 4);
  ctx.lineTo(dx - 19, base + 3);
  ctx.lineTo(dx - 10, base);
  ctx.closePath();
  ctx.fill();
  for (const [y0, y1] of [[top + 1.6, top + 13.6], [top + 16.6, base - 1]]) {
    ctx.beginPath();
    roundQuad(ctx, [[dx - 12, y0 + 0.4], [dx - 17, y0 - 1.4], [dx - 17, y1 - 0.6], [dx - 12, y1]], 0.6);
    ctx.fillStyle = "#2f7077";
    ctx.fill();
  }
  ctx.strokeStyle = "#62aaa3";
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(dx - 18.6, top - 3.6);
  ctx.lineTo(dx - 18.6, base + 2.6);
  ctx.stroke();
  disc(ctx, "#e7bc62", dx - 17, top + 16, 0.9);
  // Marigold petals came through with whoever walked it last.
  for (let i = 0; i < 34; i++) leaf(ctx, i % 2 ? "#f6a343" : "#ffce66", dx + rand(-20, 24), base + rand(-1, 7), rand(1.2, 2), 0.6, rand(0, tau));
}

// A dry-stone wall of dark volcanic rock, the kind that edges every terrace.
function stoneWall(ctx, start, end, top, height, rand) {
  ctx.fillStyle = "#3a3340";
  ctx.fillRect(start, top, end - start, height);
  for (let row = 0; row < Math.ceil(height / 5); row++) {
    for (let x = start - rand(0, 6); x < end; ) {
      const w = rand(6, 12), h = rand(4, 6), y = top + row * 5 + rand(-0.6, 0.6);
      const tone = ["#5d5463", "#675d6b", "#544b59", "#6f6470"][Math.floor(rand(0, 4))];
      ctx.beginPath();
      roundQuad(ctx, [[x, y + 0.3], [x + w, y], [x + w - 0.4, y + h - 0.6], [x + 0.4, y + h - 0.6]], 1.6);
      ctx.fillStyle = verticalCel(ctx, y, y + h, [[0, mix(tone, "#c8bcc4", 0.35)], [0.4, tone], [1, mix(tone, "#2a242e", 0.35)]]);
      ctx.fill();
      for (let k = 0; k < 3; k++) disc(ctx, rgba("#2a242e", 0.4), x + rand(1, w - 1), y + rand(1, h - 1.5), rand(0.2, 0.45));
      if (rand() < 0.15) blob(ctx, rgba("#7d8a5c", 0.85), [[x + 2, y + 0.4], [x + 4.5, y - 0.2], [x + 6, y + 0.6], [x + 3, y + 1.2]]);
      x += w + rand(0.5, 1.5);
    }
  }
}

function paintGround(ctx, rand) {
  const noise = makeNoise(30149);
  // Plowed earth behind the path, in long soft furrows.
  ctx.fillStyle = verticalCel(ctx, 236, 266, [[0, "#6a4f44"], [1, "#765749"]]);
  ctx.fillRect(0, 236, W, 30);
  ctx.lineCap = "round";
  for (let y = 238; y < 264; y += 3) {
    const wave = (x) => y + Math.sin(x / 40 + y) * 0.6 + noise(x / 30 + y) * 0.3;
    for (const [dy, color, width] of [[0, "#86655343", 1.4], [0, "#8a6a56", 0.9], [2, "#55403688", 1]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 10) {
        if (x === 0) ctx.moveTo(x, wave(x) + dy);
        else ctx.lineTo(x, wave(x) + dy);
      }
      ctx.stroke();
    }
  }
  for (let i = 0; i < 260; i++) disc(ctx, rgba("#a07a64", 0.6), rand(0, W), rand(237, 264), rand(0.3, 0.8), rand(0.2, 0.4));
  // The path: dawn-lit earth, two ruts, a grassy hump between them.
  ctx.fillStyle = verticalCel(ctx, 263, 299, [[0, "#d9ad84"], [1, "#b98a66"]]);
  ctx.fillRect(0, 263, W, 36);
  for (let i = 0; i < 70; i++) {
    const x = rand(0, W);
    disc(ctx, rgba(i % 2 ? "#f0cfa4" : "#a98262", 0.3), x, rand(266, 296), rand(10, 30), rand(1, 2));
  }
  for (const y of [276, 291]) {
    for (const [dy, color, width] of [[-0.6, rgba("#ecc9a0", 0.8), 1.1], [0.4, rgba("#a47b5c", 0.85), 1.6]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 6) {
        const py = y + dy + Math.sin(x / 31 + y) * 0.8;
        if (x === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.stroke();
    }
  }
  for (let i = 0; i < 700; i++) {
    disc(ctx, rgba(["#a9805f", "#e2bd92", "#b88e6a", "#ecc9a0"][i % 4], 0.7), rand(0, W), rand(264, 298), rand(0.25, 0.6), rand(0.2, 0.4));
  }
  for (let i = 0; i < 260; i++) {
    const x = rand(0, W), y = rand(281, 287);
    blade(ctx, i % 2 ? "#8fa86a" : "#a6b878", x, y, x + rand(-2, 2), y - rand(1.5, 4.5), rand(0.6, 1), rand(-0.6, 0.6));
  }
  // Grass along both edges of the path.
  const greens = ["#627957", "#7d9a62", "#94ad6c", "#b3b97a"];
  for (let i = 0; i < 1100; i++) {
    const x = rand(0, W), y = i % 2 ? rand(260, 266) : rand(295, 301);
    blade(ctx, greens[i % 4], x, y, x + rand(-2, 2), y - rand(2, 5.5), rand(0.6, 1.1), rand(-0.6, 0.6));
  }
  // Pebbles on the path, each with its lit top and its shadow.
  const detail = randomSeed(30151);
  for (let i = 0; i < 70; i++) {
    const x = detail(0, W), y = detail(266, 297), r = detail(0.8, 2);
    disc(ctx, rgba("#9a7458", 0.8), x + 0.6, y + 0.6, r, r * 0.6);
    disc(ctx, i % 3 ? "#c4a48a" : "#b0a296", x, y, r, r * 0.6);
    disc(ctx, rgba("#f2dcc0", 0.8), x - r * 0.3, y - r * 0.25, r * 0.4, r * 0.22);
  }
  // Weyitatah's huarache prints, from his door out to the milpa.
  for (let x = 150, k = 0; x < 566; x += detail(9, 12), k++) {
    const y = 272 + (k % 2 ? 2 : 0) + Math.sin(x / 70) * 1.5;
    disc(ctx, rgba("#a47b5c", 0.55), x, y, 2, 0.9);
    disc(ctx, rgba("#8a6448", 0.5), x + 1, y, 0.7, 0.45);
  }
  // Husks and leaves blown out of the milpa onto the path.
  for (let i = 0; i < 40; i++) {
    leaf(ctx, i % 2 ? "#e3cf9a" : "#c9b07a", detail(300, 700), detail(266, 292), detail(2.5, 5), detail(0.5, 0.9), detail(-0.4, 0.4));
  }
  // A dry-stone wall drops to a lower field still in shadow.
  stoneWall(ctx, 0, W, 300, 17, rand);
  ctx.fillStyle = verticalCel(ctx, 317, H, [[0, "#4f3a34"], [1, "#5c4339"]]);
  ctx.fillRect(0, 317, W, H - 317);
  for (let y = 319; y < H; y += 3) {
    ctx.strokeStyle = (y / 3) % 2 ? rgba("#6a4e43", 0.8) : rgba("#45332e", 0.8);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 10) {
      const py = y + Math.sin(x / 30 + y) * 0.7;
      if (x === 0) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 120; i++) {
    const x = rand(0, W), y = rand(320, 358);
    blade(ctx, "#5f7550", x, y, x + rand(-1, 1), y - rand(1, 3), 0.7, rand(-0.4, 0.4));
  }
  paintLowerField(ctx, randomSeed(30157));
}

// The lower field below the wall: the wall's shadow, an acequia carrying
// water along the field with the dawn sky in it, rows of young beans and
// chiles coming up, and stones the plow turned out.
function paintLowerField(ctx, rand) {
  ctx.fillStyle = verticalCel(ctx, 317, 324, [[0, "rgba(30,22,20,0.5)"], [1, "rgba(30,22,20,0)"]]);
  ctx.fillRect(0, 317, W, 7);
  const ditch = (x) => 331 + Math.sin(x / 90) * 2 + Math.sin(x / 23) * 0.6;
  const strip = (dy, h, fill) => {
    ctx.beginPath();
    for (let x = -2; x <= W + 2; x += 4) {
      if (x === -2) ctx.moveTo(x, ditch(x) + dy);
      else ctx.lineTo(x, ditch(x) + dy);
    }
    for (let x = W + 2; x >= -2; x -= 4) ctx.lineTo(x, ditch(x) + dy + h);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  strip(-3.2, 1.4, "#80604f");
  strip(-2, 1.4, "#3e2c27");
  strip(-0.8, 4.4, verticalCel(ctx, 329, 335, [[0, "#e6b28a"], [0.35, "#d9c0a8"], [0.7, "#a8c2c0"], [1, "#6f9097"]]));
  strip(3.6, 1.6, "#2e211e");
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 90; i++) {
    const x = rand(0, W);
    ctx.strokeStyle = rgba(i % 3 ? "#fff4de" : "#ffffff", 0.35);
    ctx.lineWidth = 0.4;
    ctx.beginPath();
    ctx.moveTo(x, ditch(x) + (i % 3));
    ctx.lineTo(x + rand(2, 6), ditch(x) + (i % 3));
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";
  // Tufts along the far bank, and a wooden sluice gate or two.
  for (let x = 0; x < W; x += rand(3, 9)) {
    blade(ctx, x % 2 ? "#6f8a58" : "#8fa86a", x, ditch(x) - 3, x + rand(-1, 1), ditch(x) - 3 - rand(2, 5), 0.8, rand(-0.5, 0.5));
  }
  for (const gx of [212, 488, 770]) {
    const y = ditch(gx);
    for (const px of [gx - 4, gx + 3]) {
      ctx.beginPath();
      roundQuad(ctx, [[px, y - 6], [px + 2, y - 6], [px + 2, y + 5], [px, y + 5]], 0.5);
      ctx.fillStyle = horizontalCel(ctx, px, px + 2, [[0, "#6a4c3a"], [1, "#3e2c22"]]);
      ctx.fill();
    }
    ctx.beginPath();
    roundQuad(ctx, [[gx - 3, y - 4], [gx + 4, y - 4], [gx + 4, y], [gx - 3, y]], 0.5);
    ctx.fillStyle = verticalCel(ctx, y - 4, y, [[0, "#b08460"], [0.3, "#8a6448"], [1, "#6a4c38"]]);
    ctx.fill();
    ctx.strokeStyle = rgba("#fff4de", 0.7);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(gx + 6, y + 1.2);
    ctx.lineTo(gx + 9, y + 1.2);
    ctx.stroke();
  }
  for (let x = rand(0, 12); x < W; x += rand(10, 22)) {
    const side = rand() < 0.5 ? -3 : 4, r = rand(1.5, 3);
    disc(ctx, "#7a6a62", x, ditch(x) + side, r, 1.2);
    disc(ctx, rgba("#b8a89a", 0.8), x - r * 0.3, ditch(x) + side - 0.4, r * 0.4, 0.4);
  }
  // Seedlings in rows, each a stem and a pair of leaves.
  for (const [y, gap] of [[341, 7], [349, 8], [357, 9]]) {
    for (let x = rand(0, gap); x < W; x += gap + rand(-1, 2)) {
      if (rand() < 0.12) continue;
      const kind = rand();
      ctx.strokeStyle = "#4a5e3c";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 2.4);
      ctx.stroke();
      leaf(ctx, kind < 0.6 ? "#7fa45c" : "#6e9a52", x, y - 2.2, 2.4, 0.8, Math.PI + 0.5);
      leaf(ctx, kind < 0.6 ? "#9cc06e" : "#86b060", x, y - 2.6, 2.6, 0.8, -0.5);
      if (kind > 0.85) disc(ctx, "#d0402e", x + 1.2, y - 1.4, 0.45, 0.8);
    }
  }
  for (let i = 0; i < 30; i++) {
    const x = rand(0, W), y = rand(324, 360);
    disc(ctx, rgba("#4a3832", 0.8), x + 0.6, y + 0.6, 2, 1);
    disc(ctx, "#8a7a70", x, y, 2, 1);
    disc(ctx, rgba("#b8a89a", 0.8), x - 0.6, y - 0.4, 0.8, 0.4);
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
  for (const [y, low, high, haze] of [[240, 46, 60, 0.2], [250, 50, 64, 0.1], [262, 44, 58, 0]]) {
    const rowLayer = band(W, 150, 272, (layer) => {
      for (let x = 304 + rand(0, 6); x < 700; x += rand(7, 11)) {
        // Open the rows around Weyitatah so his face reads against the hills.
        const clearing = clamp((44 - Math.abs(x - abuelo.x)) / 27, 0, 1);
        const h = rand(low, high) * (1 - clearing * 0.62);
        corn(layer, x, y, h, rand);
        if (rand() < 0.3) beanVine(layer, x + 1, y, h * rand(0.5, 0.8), rand);
      }
      if (!haze) return;
      layer.globalCompositeOperation = "source-atop";
      layer.globalAlpha = haze;
      layer.fillStyle = "#ffe6c4";
      layer.fillRect(0, 0, W, H);
    });
    blit(ctx, rowLayer, 0, 0);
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
  const petals = ["#e88ab0", "#f4b8cc", "#c8508a", "#ffffff"];
  for (let i = 0; i < 110; i++) {
    const x = i < 40 ? rand(700, W) : i < 70 ? rand(300, 700) : rand(0, 300);
    if (Math.abs(x - abuelo.x) < 40) continue;
    cosmosFlower(ctx, x, rand(262, 266), rand(5, 12), petals[i % 4], rand(-2, 2));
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
  for (let i = 0; i < 16; i++) {
    const x = rand(2, 50), y = rand(22, 27);
    blade(ctx, i % 2 ? "#6f9a58" : "#8fb06a", x, y, x + rand(-2, 2), y - rand(3, 7), 0.9, rand(-0.6, 0.6));
  }
  for (let i = 0; i < 9; i++) {
    const lx = 6 + i * 5 + rand(-2, 2), ly = 22 + rand(-2, 2);
    disc(ctx, "#2f5a3a", lx, ly + 1, 4, 3);
    disc(ctx, i % 2 ? "#5a9150" : "#4f8649", lx, ly, 3.5, 2.6);
    ctx.strokeStyle = rgba("#a9d48c", 0.7);
    ctx.lineWidth = 0.35;
    ctx.beginPath();
    ctx.moveTo(lx - 2, ly - 0.6);
    ctx.quadraticCurveTo(lx - 0.4, ly - 1, lx + 1.2, ly - 0.2);
    ctx.stroke();
  }
  for (let k = 0; k < 5; k++) leaf(ctx, k % 2 ? "#f2b632" : "#ffcf4a", 16.5, 17.5, 2.4, 1, -Math.PI / 2 + (k - 2) * 0.6);
  disc(ctx, "#ffe58a", 16.5, 17.4, 0.6);
}

/* ----------------------------------------------------------- foreground -- */

function paintNear(ctx) {
  const rand = randomSeed(30173);
  // Maguey tips and nopal pads rise out of the lower field.
  for (const x of [40, 270, 520, 760, 1010, 1250]) {
    for (let i = -3; i <= 3; i++) {
      const tipX = x + i * 9 + rand(-3, 3), tipY = 318 + Math.abs(i) * 6 + rand(-4, 4);
      const pad = celFill(ctx, tipX, tipY, x + i * 3, H, "#568877", "#315850", "#182f32");
      blade(ctx, pad, x + i * 3, H + 4, tipX, tipY, 8, rand(-2, 2));
      blade(ctx, rgba("#6f9a92", 0.55), x + i * 3 - 1, H + 4, tipX, tipY + 1, 1.4, rand(-1, 1));
      disc(ctx, "#1a2526", tipX, tipY - 0.4, 0.5, 1);
    }
  }
  for (const x of [150, 640, 900, 1160]) {
    for (const [px, py, rx, ry, tone] of [[x, 346, 9, 13, "#2f5444"], [x + 11, 333, 6, 9, "#3b6650"]]) {
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, tau);
      ctx.fillStyle = horizontalCel(ctx, px - rx, px + rx, [[0, mix(tone, "#9cc49a", 0.3)], [0.5, tone], [1, "#203a31"]]);
      ctx.fill();
      for (let k = 0; k < 7; k++) disc(ctx, rgba("#e6e0bc", 0.7), px + rand(-rx * 0.6, rx * 0.6), py + rand(-ry * 0.6, ry * 0.6), 0.3);
    }
    disc(ctx, "#8c3048", x + 14, 324.5, 1.4, 1.8);
    disc(ctx, rgba("#d86888", 0.7), x + 13.6, 324, 0.5, 0.7);
  }
  // A handful of distinct tufts instead of outlining individual stalks
  // over the rows of tiny seedlings.
  for (let x = 0; x < NEAR_WIDTH; x += rand(24, 52)) {
    const y = rand(359, 364);
    for (let i = -3; i <= 3; i++) {
      const tip = x + i * rand(2, 4), top = y - rand(8, 18) + Math.abs(i) * 1.5;
      const green = celFill(ctx, tip, top, x, y, "#75974d", "#305b41", "#172d29");
      blade(ctx, green, x + i, y, tip, top, rand(2.4, 4), rand(-1, 1));
    }
  }
  const petals = ["#e88ab0", "#f4b8cc", "#c8508a", "#ffffff"];
  for (let i = 0; i < 46; i++) cosmosFlower(ctx, rand(0, NEAR_WIDTH), rand(356, 363), rand(13, 24), petals[i % 4], rand(-3, 3));
}

// What stands on the ground and throws a shadow: [x, base, height, width].
const CASTERS = [
  [44, 262, 70, 30], [266, 262, 60, 26], [149, 262, 88, 90], [100, 248, 60, 18], [220, 248, 56, 18],
  ...Array.from({ length: 20 }, (_, i) => [312 + i * 20, 264, 56, 22]),
  [718, 246, 22, 30], [762, 246, 24, 30], [834, 246, 24, 30], [882, 246, 22, 30],
  [730, 260, 24, 30], [774, 260, 22, 30], [818, 260, 24, 30], [860, 260, 22, 30], [902, 260, 24, 30],
  [QUIOTE_X, 250, 128, 5], [708, 252, 18, 14], [748, 264, 22, 16], [986, 264, 22, 16], [236, 266, 20, 16],
];


// The nearest layer, at 1.35× the camera with crisp silhouettes:
// long corn leaves arching up from the bottom edge and cosmos on tall stems,
// framing the picture.
const FRONT_W = 1500;
function paintFrontFrame(ctx) {
  const rand = randomSeed(30181);
  for (const x of [20, 360, 700, 1060, 1400]) {
    // Corn leaves: long blades that arch over and droop, a pale midrib.
    for (let i = 0; i < 5; i++) {
      const bx = x + rand(-30, 30), dir = i % 2 ? 1 : -1;
      const reach = rand(30, 60), rise = rand(30, 56);
      const at = (u) => [bx + dir * reach * u, H + 2 - rise * Math.sin(u * Math.PI * 0.8) + u * u * 14];
      const top = [], bottom = [];
      for (let k = 0; k <= 24; k++) {
        const u = k / 24, [px, py] = at(u), w = 3.2 * (1 - u) + 0.4;
        top.push([px, py - w]);
        bottom.push([px, py + w]);
      }
      ctx.beginPath();
      ctx.moveTo(...top[0]);
      for (const p of top) ctx.lineTo(...p);
      for (const p of bottom.reverse()) ctx.lineTo(...p);
      ctx.closePath();
      ctx.fillStyle = celFill(ctx, bx, H - rise, bx + dir * reach * 0.15, H,
        "#51845a", i % 2 ? "#1e472f" : "#315634", "#122b25");
      ctx.fill();
      ctx.strokeStyle = "#4a7a4e";
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      for (let k = 0; k <= 24; k++) {
        const [px, py] = at(k / 24);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    const petals = ["#e88ab0", "#f4b8cc", "#c8508a", "#ffffff"];
    for (let i = 0; i < 4; i++) {
      const fx = x + rand(-40, 40);
      ctx.save();
      ctx.translate(fx, H);
      ctx.scale(1.8, 1.8);
      cosmosFlower(ctx, 0, 0, rand(19, 33), petals[i % 4], rand(-2, 2));
      ctx.restore();
    }
  }
}

/* -------------------------------------------------------------- animals -- */

function hummingbird(ctx, x, y, dir, t, i) {
  const beat = Math.sin(t * 70 + i * 3);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.fillStyle = rgba("#dff4ee", 0.55);
  ctx.beginPath();
  ctx.ellipse(-0.6, -1.2, 2.6, 0.9 + beat * 0.6, -0.5 - beat * 0.4, 0, tau);
  ctx.fill();
  disc(ctx, "#1f5a48", -2.8, 1.2, 1.4, 0.5, 0.4);
  disc(ctx, celFill(ctx, 1, -0.5, 0, 1.6, "#79e2b4", "#2f8f6f", "#205b52"), 0, 0.6, 2, 1.2, -0.15);
  disc(ctx, "#79e2b4", 0.2, 0.1, 1.2, 0.6, -0.15);
  disc(ctx, "#c8325a", 1.3, 1.1, 0.7, 0.5);
  disc(ctx, "#2f8f6f", 1.6, -0.2, 0.9);
  disc(ctx, "#111", 1.9, -0.4, 0.22);
  ctx.strokeStyle = "#2a2020";
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  ctx.moveTo(2.4, -0.1);
  ctx.lineTo(4.6, 0.6);
  ctx.stroke();
  ctx.restore();
}

function monarch(ctx, x, y, t, i) {
  const open = 0.2 + 0.8 * Math.abs(Math.cos(t * 9 + i * 1.7));
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(side * open, 1);
    for (const [cx, cy, rx, ry, a] of [[2.2, -1.6, 2.4, 1.8, -0.4], [1.6, 0.6, 1.6, 1.2, 0.4]]) {
      disc(ctx, "#2b1d1a", cx, cy, rx, ry, a);
      disc(ctx, celFill(ctx, cx, cy - ry, cx, cy + ry, "#ffc168", cy < 0 ? "#f08c2c" : "#d9701e", "#b65b24"), cx - 0.1, cy, rx * 0.72, ry * 0.66, a);
    }
    disc(ctx, "#fff3e0", 3.8, -2.2, 0.3);
    disc(ctx, "#fff3e0", 2.6, 1.3, 0.25);
    ctx.restore();
  }
  disc(ctx, "#2b1d1a", x, y, 0.4, 1.5);
}

/* ---------------------------------------------------------------- world -- */

export function createFarmWorld() {
  // The farm keeps the player's time of day, like the village: the sky is
  // painted for each look, and the land is regraded as the look changes.
  const timeOfDay = createDaylightClock();
  let look = timeOfDay();
  let blossoms = [];
  let res = 0;
  let layers = null;
  const skies = new Map();
  // The layers are painted at the screen's detail the first time they are
  // drawn, and again only if the screen gets finer.
  function ensure(ctx) {
    const want = Math.max(2, Math.min(ctx.canvas.res || 2, LAND_RES));
    if (layers && want <= res + 0.25) return;
    res = want;
    skies.clear();
    bakeSmooth(res, () => {
      layers = {
        lane: gradedLayer(inkScenery(band(W, 96, H, (c) => {
          blossoms = paintLane(c);
        }), "lane"), LAND_GRADES),
        peaks: gradedLayer(inkScenery(band(W, 100, 245, paintFarHills), "far"), PEAK_GRADES),
        hills: gradedLayer(inkScenery(band(W, 120, 256, paintHills), "far"), LAND_GRADES),
        row: gradedLayer(inkScenery(surface(52, 30, paintAbueloRow), "lane"), LAND_GRADES),
        near: gradedLayer(inkScenery(band(NEAR_WIDTH, 300, H, paintNear), "front"), LAND_GRADES),
        front: gradedLayer(inkScenery(band(FRONT_W, 288, H, paintFrontFrame, Math.min(res, 2)), "front"), LAND_GRADES),
      };
    });
  }
  const skyFor = (phase) => {
    if (!skies.has(phase)) {
      skies.set(phase, bakeSmooth(Math.min(res, SKY_RES), () => band(W, 0, 240, (c) => paintSky(c, SKIES[phase]))));
    }
    return skies.get(phase);
  };
  // Grass at the path's front edge, in front of the dog, parting as he goes.
  const tufts = createSmoothTufts(W, 30191, {
    colors: ["#627957", "#7d9a62", "#94ad6c", "#b3b97a"], flowers: ["#e88ab0", "#f4b8cc", "#ffffff"], y: 299, count: 170,
  });
  // Long shadows when the sun is low, short ones by day, none at night.
  const shadows = {
    dawn: shadowLayer(W, H, CASTERS, { lean: 0.95, drop: 0.17, color: "rgba(70,40,60,0.32)" }),
    dusk: shadowLayer(W, H, CASTERS, { lean: 1.05, drop: 0.18, color: "rgba(60,30,50,0.34)" }),
    day: shadowLayer(W, H, CASTERS, { lean: 0.28, drop: 0.16, color: "rgba(39,20,59,0.42)" }),
  };
  // A soft glow of the low sun lying across the hills.
  const sunGlow = {
    dawn: poolSprite(150, 44, "255,224,176", 0.5),
    dusk: poolSprite(150, 44, "255,186,140", 0.5),
    day: poolSprite(150, 44, "255,252,232", 0.3),
  };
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
    ctx.drawImage(sprite, x - sprite.w / 2, y - sprite.h / 2, sprite.w, sprite.h);
    ctx.globalAlpha = 1;
  }

  // Mist lies in the furrows and opens around the dog as he goes by.
  function drawMist(ctx, t, playerX, top, bottom, count, strength, visLeft, visRight) {
    const alpha = strength * mixOf(look, { night: 0.45, dawn: 1, day: 0.35, dusk: 0.7 });
    for (let i = 0; i < many(count); i++) {
      const x = frac(i * 0.618) * (W + 120) - 60 + Math.sin(t * 0.07 + i) * 18;
      if (x + 34 < visLeft || x - 34 > visRight) continue;
      const y = top + (i % 4) * ((bottom - top) / 4);
      const part = Math.min(1, Math.max(0, (Math.abs(x - playerX) - 14) / 60));
      ctx.globalAlpha = alpha * part * (0.65 + 0.35 * Math.sin(t * 0.3 + i));
      ctx.drawImage(mist, x - 32, y - 6, 64, 12);
    }
    ctx.globalAlpha = 1;
  }

  // Two hummingbirds work the quiote, darting from cluster to cluster.
  function drawHummingbirds(ctx, t) {
    if (!blossoms.length) return;
    const ease = (u) => u * u * (3 - 2 * u);
    for (let i = 0; i < 2; i++) {
      const clock = t / 2.3 + i * 0.5;
      const step = Math.floor(clock);
      const pick = (n) => blossoms[Math.floor(frac(Math.sin(n * 12.9898 + i * 78.233) * 43758.5453) * blossoms.length)];
      const [fx, fy] = pick(step - 1);
      const [tx, ty] = pick(step);
      const u = ease(Math.min(1, Math.max(0, frac(clock) / 0.3)));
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
    ensure(ctx);
    for (const phase of skies.keys()) if (phase !== look.from && phase !== look.to) skies.delete(phase);
    const skyShift = -snap(ctx, camera * SKY);
    blit(ctx, skyFor(look.from), skyShift, 0);
    if (look.mix > 0) {
      ctx.globalAlpha = look.mix;
      blit(ctx, skyFor(look.to), skyShift, 0);
      ctx.globalAlpha = 1;
    }
    // The morning star (the evening star at dusk) is bright, and close.
    const star = mixOf(look, { night: 0.5, dawn: 1, day: 0, dusk: 1 });
    if (star > 0.02) {
      const sx = STAR.x + skyShift;
      stamp(ctx, starGlow, sx, STAR.y, star * (0.75 + Math.sin(t * 1.3) * 0.2));
      ctx.strokeStyle = rgba("#e8fbff", Math.min(1, star * 1.2));
      ctx.lineWidth = 0.35;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sx - 3, STAR.y);
      ctx.lineTo(sx + 3, STAR.y);
      ctx.moveTo(sx, STAR.y - 3);
      ctx.lineTo(sx, STAR.y + 3);
      ctx.stroke();
      disc(ctx, rgba("#ffffff", Math.min(1, star * 1.4)), sx, STAR.y, 0.7);
    }
    const peakShift = -snap(ctx, camera * PEAKS);
    blit(ctx, layers.peaks(look), peakShift, 0);
    serpent(ctx, camera, t, mixOf(look, { night: 1, dawn: 0.7, day: 0.45, dusk: 0.85 }));
    blit(ctx, layers.hills(look), -snap(ctx, camera * HILLS), 0);
    // The low sun's glow spreads along the hills, behind the corn.
    for (const phase of ["dawn", "day", "dusk"]) {
      const weight = (look.from === phase ? 1 - look.mix : 0) + (look.to === phase ? look.mix : 0);
      if (weight < 0.02) continue;
      const sunX = SUN.x - camera * SKY;
      const sunY = phase === "day" ? SKIES.day.sun.y + 40 : 196;
      lay(ctx, sunGlow[phase], sunX - 480, sunY - 70, weight, 960, 140);
    }
    ctx.save();
    ctx.translate(-camera, 0);
    blit(ctx, layers.lane(look), 0, 0);
    for (const phase of ["dawn", "day", "dusk"]) {
      const weight = (look.from === phase ? 1 - look.mix : 0) + (look.to === phase ? look.mix : 0);
      lay(ctx, shadows[phase], 0, 0, weight);
    }
    const visLeft = camera - 36;
    const visRight = camera + viewW(ctx) + 36;
    // The door breathes the village's evening light.
    const { x: dx, base } = doors.farm;
    if (dx + 36 >= visLeft && dx - 36 <= visRight) {
      stamp(ctx, doorGlow, dx, base - 14, 0.6 + Math.sin(t * 1.1) * 0.15);
      for (let i = 0; i < 6; i++) {
        const p = frac(t * 0.12 + i / 6);
        disc(ctx, rgba(i % 2 ? "#ffcf9a" : "#f3a7c0", Math.sin(p * Math.PI) * 0.8), dx + (i - 2.5) * 3 + p * 14 + Math.sin(t + i) * 2, base - 6 - p * 24, 0.5);
      }
    }
    drawMist(ctx, t, playerX, 244, 262, 22, 0.55, visLeft, visRight);
    // Dew lifts off the corn leaves and keeps going up.
    if (705 >= visLeft && 300 <= visRight) {
      for (let i = 0; i < many(34); i++) {
        const p = frac(t * 0.045 + i * 0.137);
        const x = 306 + frac(i * 0.7548) * 390 + Math.sin(t * 0.8 + i) * 2;
        if (x < visLeft || x > visRight) continue;
        const y = 246 - (i % 3) * 7 - p * 150;
        const fade = Math.sin(p * Math.PI);
        if (i % 4 === 0) stamp(ctx, dew, x, y, fade * 0.7);
        disc(ctx, rgba(i % 3 ? "#effcff" : "#fff2c9", fade * 0.9), x, y, 0.45);
      }
    }
    // Pollen drifts off the tassels while it's light.
    const pollen = mixOf(look, { night: 0, dawn: 1, day: 1, dusk: 0.5 });
    if (pollen > 0.02 && 745 >= visLeft && 300 <= visRight) {
      for (let i = 0; i < many(18); i++) {
        const p = frac(t * 0.04 + i * 0.29);
        const x = 304 + frac(i * 0.381) * 396 + p * 40;
        if (x < visLeft || x > visRight) continue;
        disc(ctx, rgba("#ffd76a", Math.sin(p * Math.PI) * 0.8 * pollen), x, 190 + Math.sin(p * 6 + i) * 4 + p * 30, 0.4);
      }
    }
    if (QUIOTE_X + 60 >= visLeft && QUIOTE_X - 60 <= visRight) drawHummingbirds(ctx, t);
    // Monarchs sleep in the avocado trees and wake one at a time.
    for (let i = 0; i < many(7); i++) {
      const tree = TREES[i % 2];
      if (tree + 46 < visLeft || tree - 46 > visRight) continue;
      const a = t * (0.35 + i * 0.05) + i * 2.1;
      monarch(ctx, tree + Math.cos(a) * (24 + i * 3), 210 + Math.sin(a * 1.6) * 14 + (i % 3) * 6, t, i);
    }
    // Soft earth keeps the paw prints a while.
    for (const print of prints) {
      const age = clock - print.born;
      if (age > 6) continue;
      disc(ctx, rgba("#97704f", 1 - age / 6), print.x, farm.ground + print.y + 0.5, 1.1, 0.5);
    }
    ctx.restore();
  };

  // Drawn after Abuelo and before the dog.
  const drawNear = (ctx, camera) => {
    blit(ctx, layers.row(look), snap(ctx, abuelo.x - 26 - camera), farm.ground + abuelo.lift - 24);
  };

  // A few monarchs take up with the dog and stay with him.
  const drawFront = (ctx, camera, t, playerX, facing) => {
    tufts(ctx, camera, t, playerX, lookTint(look, LAND_GRADES));
    const dt = Math.min(0.05, Math.max(0, t - last));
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
    drawMist(ctx, t, playerX, 322, 350, 18, 0.45, camera - 36, camera + viewW(ctx) + 36);
    ctx.restore();
    blit(ctx, layers.near(look), -snap(ctx, camera * NEAR), 0);
    blit(ctx, layers.front(look), -snap(ctx, camera * 1.35), 0);
  };

  return {
    drawBehindDog, drawNear, drawFront, drawWater, footstep,
    // By night the moon rims the dog too, so he doesn't vanish on the path.
    get rimLight() {
      return mixOf(look, { night: 1, dawn: 0, day: 0, dusk: 0.3 }) > 0.5 ? "#b8c4ff" : null;
    },
  };
}
