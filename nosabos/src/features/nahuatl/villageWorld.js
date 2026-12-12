import { inkScenery } from "./celScenery.js";
import { bakeSmooth, band, blit, randomSeed, viewW } from "./pixelArt.js";
import { agave, corn, jacaranda } from "./villagePlanting.js";
import { home, jar, kitchenOven } from "./villageHomes.js";
import { drawCornLights, drawHummingbird, drawShawl } from "./villageVisitors.js";
import { GROUND_GRADES, createDaylightClock, gradedLayer, lookTint } from "./villageDaylight.js";
import { createCanalMarvels, createVillageMarvels, paintVillageMarvels } from "./villageMagic.js";
import { drawRipplePortal, portals } from "./villageQuestProps.js";
import { many } from "./villageDetail.js";
import { lay, poolSprite, shadowLayer } from "./sceneLight.js";
import { createHeavens } from "./villageHeavens.js";
import {
  bankStone, blade, blob, celBands, celFill, clamp, createSmoothTufts, curveThrough, disc, glow, glowSprite, horizontalCel,
  leaf, marigoldBloom, mix, paintCelWater, papelPicado, reflectSmooth, rgba, roundQuad, snap, stamp, swayWater, tau,
  verticalCel,
} from "./smoothArt.js";

// The village, painted smooth at the screen's own resolution. The houses,
// jacarandas, maize and oven keep their painters (villageHomes.js,
// villagePlanting.js), baked fine with `bakeSmooth`; the ground, gardens,
// walls, canal and the plants nearest the viewer are painted here.
export const village = {
  width: 1080,
  height: 360,
  ground: 284,
  start: 484,
  homes: [
    { kind: "kitchen", x: 74, y: 254, w: 98, h: 44, roofRise: 23 },
    { kind: "patio", x: 521, y: 254, w: 107, h: 58, roofRise: 42 },
    { kind: "storehouse", x: 706, y: 248, w: 57, h: 43, roofRise: 34 },
  ],
  gardens: [52, 226, 367, 481, 662, 845, 992],
  // Places the dog can interact with; reach is how close counts as arriving.
  hotspots: [
    { id: "horno", x: 211, y: 222, reach: 34 },
    { id: "jarro", x: 467, y: 212, reach: 34 },
  ],
  zones: [
    { end: 322, name: "La cocina" },
    { end: 790, name: "El patio" },
    { end: 1080, name: "La milpa" },
  ],
  smooth: true,
};

const W = village.width;
const H = village.height;
// The finest the lane and the near plants are baked: a little under the
// screen at most, which keeps the day's layers (and their graded copies)
// within memory on a phone.
const LANE_RES = 3;
const MARIGOLD = ["#f6a343", "#e5793b", "#ffc04d"];
const PICADO = ["#e4a05f", "#62a7a1", "#d37d88", "#b097b6"];

// ---------------------------------------------------------------------------
// The lane

function marigoldRow(ctx, x, y, width, count, rand) {
  for (let i = 0; i < count; i++) {
    const bx = x + rand(0, width), h = rand(4, 14), sway = rand(-4, 4);
    ctx.strokeStyle = "#405e50";
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(bx, y);
    ctx.quadraticCurveTo(bx + sway * 0.2, y - h * 0.6, bx + sway, y - h);
    ctx.stroke();
    leaf(ctx, "#5f8a6a", bx + sway / 2, y - h / 2, 3.2, 0.9, Math.PI + rand(-0.5, 0.5));
    marigoldBloom(ctx, bx + sway, y - h, rand(1.4, 2.2), MARIGOLD[i % 3]);
  }
}

function retainingWall(ctx, start, end, y, rand) {
  ctx.beginPath();
  roundQuad(ctx, [[start, y], [end, y], [end, y + 10], [start, y + 10]], 1);
  ctx.fillStyle = "#6f5862";
  ctx.fill();
  for (let row = 0; row < 2; row++) {
    for (let x = start + 0.4; x < end - 1; ) {
      const w = Math.min(rand(6, 14), end - x - 0.4);
      const tone = ["#ac8f82", "#9b8081", "#b89a87"][Math.floor(rand(0, 3))];
      const sy = y + row * 5 + 0.4;
      ctx.beginPath();
      roundQuad(ctx, [[x, sy], [x + w - 0.8, sy], [x + w - 0.8, sy + 4.2], [x, sy + 4.2]], 1.2);
      ctx.fillStyle = verticalCel(ctx, sy, sy + 4.2, [[0, mix(tone, "#f2d6b0", 0.4)], [0.45, tone], [1, mix(tone, "#5c4652", 0.3)]]);
      ctx.fill();
      x += w;
    }
  }
}

function shrub(ctx, x, rand) {
  const puffs = Array.from({ length: 30 }, () => {
    const px = x + rand(-14, 16);
    return [px, 247 + Math.abs(px - x) * 0.28 + rand(-6, 4), rand(2, 5), rand(2, 4)];
  });
  for (const [px, py, rx, ry] of puffs) disc(ctx, "#40684f", px, py + 0.8, rx, ry);
  for (const [px, py, rx, ry] of puffs) disc(ctx, "#557d61", px - 0.3, py - 0.3, rx * 0.8, ry * 0.75);
  for (const [px, py, rx, ry] of puffs.slice(0, 18)) disc(ctx, rgba("#9cae80", 0.8), px - rx * 0.35, py - ry * 0.45, rx * 0.35, ry * 0.25);
}

// Loose flat cobbles in perspective, warm earth showing between them, a
// crooked track worn through, then the stones down to the canal.
function paintGround(ctx) {
  const rand = randomSeed(10233);
  ctx.fillStyle = verticalCel(ctx, 246, 270, [[0, "#6a8768"], [1, "#809975"]]);
  ctx.fillRect(0, 247, W, 23);
  ctx.fillStyle = verticalCel(ctx, 264, 296, [[0, "#c99d7b"], [1, "#b78a6b"]]);
  ctx.fillRect(0, 264.5, W, 32);
  for (let i = 0; i < 80; i++) {
    const x = rand(0, W);
    disc(ctx, rgba(i % 2 ? "#e6bd94" : "#a57e66", 0.32), x, 276 + 3 * Math.sin(x / 52) + rand(-5, 5), rand(14, 40), rand(1, 3));
  }
  // Cobbles: rounded, irregular stones of every size, set loosely so the
  // earth shows between them, each with a shadow on its near side.
  const tones = ["#d5ae86", "#e5bc8d", "#d8a981", "#d5a584", "#dcb38c", "#cfa47f"];
  const stones = [];
  for (let i = 0; i < 1020; i++) {
    const y = 266 + 27 * rand() ** 1.15;
    const depth = (y - 266) / 27;
    const x = rand(-8, W + 8);
    if (rand() < 0.22 && Math.abs(y - (276 + 3 * Math.sin(x / 52))) < 4) continue;
    stones.push([x, y, (3.8 + depth * 5.6) * rand(0.6, 1.5), (1.1 + depth * 1.6) * rand(0.75, 1.25), rand(-0.25, 0.25), tones[Math.floor(rand(0, tones.length))]]);
  }
  stones.sort((a, b) => a[1] - b[1]);
  for (const [x, y, rx, ry, tilt, tone] of stones) {
    const pts = [];
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * tau, r = rand(0.82, 1.08);
      pts.push([x + Math.cos(a) * rx * r, y + Math.sin(a + tilt) * ry * r]);
    }
    disc(ctx, rgba("#8f6a5c", 0.6), x + 0.3, y + ry * 0.45, rx * 1.02, ry * 0.85);
    blob(ctx, verticalCel(ctx, y - ry, y + ry, [[0, mix(tone, "#fff5b8", 0.65)], [0.5, tone], [1, mix(tone, "#78354c", 0.54)]]), pts);
  }
  // The canal, and the bank of stones down to it.
  paintCelWater(ctx, W, 303, H, ["#15334e", "#08899d", "#124e76", "#111d46"], "#a3fff0");
  for (let i = 0; i < 900; i++) {
    const x = rand(0, W), y = rand(307, H);
    ctx.strokeStyle = rgba(i % 4 ? "#b9c8bc" : "#a8c2bf", rand(0.06, 0.2));
    ctx.lineWidth = rand(0.3, 0.6);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + rand(2, 13), y);
    ctx.stroke();
  }
  for (let row = 0; row < 2; row++) {
    for (let x = -10 + rand(-5, 5); x < W + 10; ) {
      const w = rand(9, 22) + row * 4, h = rand(4, 6.5) + row * 1.5;
      const cy = 296 + row * 5 + Math.sin(x / 34) * 1.2 + rand(-1, 1);
      const pts = [
        [x, cy + h * 0.25], [x + w * 0.12, cy - h * 0.35], [x + w * 0.45, cy - h * 0.55 + rand(-1, 1)], [x + w * 0.82, cy - h * 0.4],
        [x + w, cy + h * 0.2], [x + w * 0.7, cy + h * 0.6], [x + w * 0.25, cy + h * 0.6],
      ];
      const tone = (row ? ["#6f5f6c", "#7a6874", "#665866"] : ["#8a7680", "#968088", "#7f6f7c"])[Math.floor(rand(0, 3))];
      bankStone(ctx, pts, mix(tone, "#e9c9ab", 0.4), tone, mix(tone, "#2f2836", 0.45));
      ctx.strokeStyle = rgba("#f3d6b8", 0.35);
      ctx.lineWidth = 0.45;
      ctx.beginPath();
      curveThrough(ctx, pts.slice(1, 4));
      ctx.stroke();
      if (rand() < 0.35) {
        for (let k = 0; k < 5; k++) {
          const mx = x + w * rand(0.15, 0.8), my = cy - h * 0.45;
          blade(ctx, rgba(k % 2 ? "#6f7f5e" : "#87966a", 0.9), mx, my + 0.8, mx + rand(-1, 1), my - rand(1, 3), rand(0.8, 1.3), rand(-0.6, 0.6));
        }
      }
      x += w * rand(0.7, 0.95);
    }
  }
  for (let i = 0; i < 50; i++) glow(ctx, rand(0, W), 304.5 + rand(-1, 1), rand(4, 10), "#d8e6dc", 0.12, 0.8);
  for (let i = 0; i < 220; i++) {
    const x = rand(0, W), y = rand(286, 294);
    blade(ctx, i % 2 ? "#6f795e" : "#82905f", x, y, x + rand(-2, 2), y - rand(1.5, 4.5), rand(0.6, 1), rand(-0.6, 0.6));
  }
}

// The garden fence: posts leaning a little, two sagging rails between them.
function paintFence(ctx, rand) {
  let x = -3, y = 237;
  ctx.lineCap = "round";
  while (x < W) {
    const nx = x + rand(16, 29), ny = 237 + rand(-2, 3);
    for (const h of [5, 12]) {
      const mx = (x + nx) / 2, my = (y + ny) / 2 + h + rand(-1, 1.7);
      ctx.strokeStyle = "#86705f";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.quadraticCurveTo(mx, my + 0.6, nx, ny + h);
      ctx.stroke();
      ctx.strokeStyle = rgba("#e2c3a2", 0.4);
      ctx.lineWidth = 0.4;
      ctx.beginPath();
      ctx.moveTo(x, y + h - 0.5);
      ctx.quadraticCurveTo(mx, my, nx, ny + h - 0.5);
      ctx.stroke();
    }
    const lean = rand(-1.8, 2.2);
    ctx.beginPath();
    ctx.moveTo(x - 1.2 + lean, y);
    ctx.quadraticCurveTo(x + 0.2 + lean, y - 1.2, x + 1.6 + lean, y - 0.6);
    ctx.lineTo(x + 1.8, 257);
    ctx.lineTo(x - 1.4, 257);
    ctx.closePath();
    ctx.fillStyle = horizontalCel(ctx, x - 1.4, x + 1.8, [[0, "#c9a88c"], [0.4, "#987e70"], [1, "#6c5850"]]);
    ctx.fill();
    x = nx;
    y = ny;
  }
}

function paintLane(ctx) {
  const rand = randomSeed(890412);
  paintGround(ctx);
  paintFence(ctx, rand);
  for (let row = 0; row < 2; row++) {
    for (let x = 807 + row * 4; x < W; x += rand(6, 13)) corn(ctx, x, 247 + row * 9, rand(29, 49), rand);
  }
  // Broken bands of grasses and shrubs soften the garden's back edge.
  const grasses = ["#627957", "#729369", "#93a16c", "#afb378"];
  for (let i = 0; i < 900; i++) {
    const x = rand(0, W), y = rand(250, 265);
    blade(ctx, grasses[i % 4], x, y, x + rand(-2, 2), y - rand(2, 5.5), rand(0.6, 1.1), rand(-0.6, 0.6));
  }
  for (const x of [40, 185, 267, 311, 404, 638, 692, 782, 939, 1040]) shrub(ctx, x, rand);
  // Broken cast shadows across the lane under the big jacaranda.
  for (let i = 0; i < 26; i++) {
    const x = rand(315, 412), y = rand(262, 280);
    disc(ctx, "#44203e68", x - (y - 260) * 0.9, y, rand(6, 16), rand(1.4, 3.5), -0.09);
  }
  jacaranda(ctx, 26, 255, 0.72, rand);
  jacaranda(ctx, 351, 256, 1.12, rand);
  for (const house of village.homes) home(ctx, house, rand);
  kitchenOven(ctx, 211, 254);
  // Lanterns caught in the flowering tree, lit long before nightfall.
  for (const [x, y, drop] of [[296, 135, 12], [329, 122, 16], [383, 121, 15], [403, 137, 18]]) {
    ctx.strokeStyle = "#6c535a";
    ctx.lineWidth = 0.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.5, y + drop);
    ctx.stroke();
    glow(ctx, x + 0.5, y + drop + 3.5, 13, "#ffcf7b", 0.6);
    ctx.beginPath();
    roundQuad(ctx, [[x - 2, y + drop + 0.6], [x + 3, y + drop + 0.6], [x + 3.4, y + drop + 6.4], [x - 2.4, y + drop + 6.4]], 1.6);
    ctx.fillStyle = celBands(ctx.createRadialGradient(x + 0.5, y + drop + 3.4, 0.3, x + 0.5, y + drop + 3.4, 3.6), [
      [0, "#fff4c4"], [0.6, "#ffc46f"], [1, "#c46b4a"]
    ]);
    ctx.fill();
    ctx.fillStyle = "#7b575c";
    ctx.fillRect(x - 1.4, y + drop, 3.8, 0.9);
    ctx.fillRect(x - 0.9, y + drop + 6.2, 2.8, 0.8);
    ctx.strokeStyle = "#b78268";
    ctx.lineWidth = 0.35;
    ctx.beginPath();
    ctx.moveTo(x + 0.5, y + drop + 7);
    ctx.lineTo(x + 0.5, y + drop + 9.5);
    ctx.stroke();
  }
  // The wide-mouthed rain jar in the courtyard (its water rises live).
  jar(ctx, 467, 259, 1.25, "#53918e");
  disc(ctx, "#715461", 467, 239.2, 6, 1.9);
  disc(ctx, "#a7e2d8", 467, 238.9, 4.6, 1.2);
  for (const [x, end] of [[0, 64], [243, 313], [380, 445], [648, 699], [804, 904], [956, 1080]]) {
    retainingWall(ctx, x, end, 256, rand);
    agave(ctx, x + 12, 257, rand(13, 22));
    marigoldRow(ctx, x + 18, 257, end - x - 20, Math.floor((end - x) * 0.45), rand);
  }
  for (let i = 0; i < 300; i++) {
    leaf(ctx, i % 3 ? "#b1a27a" : "#858b69", rand(0, W), rand(259, 267), rand(1.2, 2.6), rand(0.35, 0.6), rand(-0.4, 0.4) + (i % 2) * Math.PI);
  }
  for (let i = 0; i < 100; i++) {
    leaf(ctx, i % 2 ? "#de99a7" : "#ae7a90", rand(259, 426), rand(251, 286), rand(1.2, 2), rand(0.45, 0.7), rand(0, tau));
  }
  paintVillageMarvels(ctx);
}

// ---------------------------------------------------------------------------
// Near the viewer

// High boughs that frame stretches of the lane from above, and the reeds,
// lilies and cattails of the canal's edge below.
function paintForeground(ctx) {
  const rand = randomSeed(20983);
  for (const root of [150, 861]) {
    blob(ctx, "#2c3a4c", [[root - 8, -6], [root + 128, -6], [root + 92, 7], [root + 56, 10], [root + 30, 21], [root + 2, 43], [root - 4, 20]]);
    ctx.strokeStyle = rgba("#7a6c78", 0.6);
    ctx.lineWidth = 0.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(root + 6, 30);
    ctx.quadraticCurveTo(root + 30, 12, root + 70, 4);
    ctx.stroke();
    for (let i = 0; i < 140; i++) {
      const px = root + rand(-28, 141);
      const py = 10 - Math.max(0, px - root) * 0.12 + rand(-13, 9);
      const color = ["#30464f", "#3b5559", "#4b6662"][i % 3];
      leaf(ctx, color, px, py, rand(6, 11), rand(1.5, 2.6), Math.PI / 2 + rand(-0.7, 0.7));
      if (i % 4 === 0) leaf(ctx, rgba("#8a9a86", 0.45), px, py, rand(4, 7), 0.5, Math.PI / 2 + rand(-0.5, 0.5));
    }
  }
  for (let i = 0; i < 50; i++) {
    const x = rand(0, 1250), y = rand(329, 359), w = rand(3, 10);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.ellipse(x, y, w, w * 0.3, 0, 0.35, tau - 0.1);
    ctx.closePath();
    ctx.fillStyle = verticalCel(ctx, y - w * 0.3, y + w * 0.3, [[0, "#6a8f84"], [1, "#355862"]]);
    ctx.fill();
    if (i % 6 === 0) {
      for (let k = 0; k < 5; k++) leaf(ctx, k % 2 ? "#e9a9b4" : "#ce8f9d", x, y - 1.6, 2.6, 0.9, -Math.PI / 2 + (k - 2) * 0.55);
      disc(ctx, "#f6d36a", x, y - 1.8, 0.5);
    }
  }
  for (const x of [16, 132, 312, 575, 804, 1021, 1212]) {
    for (let i = 0; i < 21; i++) {
      const px = x + rand(-23, 24), py = rand(348, 365), h = rand(6, 25);
      const tip = px + rand(-9, 9), bow = rand(-2, 2);
      blade(ctx, i % 2 ? "#284d50" : "#315c58", px, py, tip, py - h, rand(1.4, 2.4), bow);
      if (i % 3 === 0) blade(ctx, rgba("#9bbf9c", 0.3), px - 0.3, py, tip - 0.2, py - h, 0.4, bow);
      if (i % 4 === 0) disc(ctx, "#8a6a54", tip, py - h - 2.4, 0.9, 2.6);
    }
  }
}

// The nearest layer, at 1.35× the camera with crisp silhouettes: arrowhead leaves, cattails and water hyacinth in flower.
const FRONT_W = 1500;
function paintFrontFrame(ctx) {
  const rand = randomSeed(10211);
  for (const x of [40, 330, 640, 980, 1280, 1460]) {
    for (let i = 0; i < 9; i++) {
      const px = x + rand(-30, 30), h = rand(18, 40), lean = rand(-6, 6);
      ctx.strokeStyle = "#18282e";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, H + 2);
      ctx.quadraticCurveTo(px + lean * 0.2, H - h * 0.5, px + lean, H - h);
      ctx.stroke();
      ctx.fillStyle = celFill(ctx, px + lean - 5, H - h - 6, px + lean + 5, H - h - 3,
        "#42605a", i % 2 ? "#1c3034" : "#243c40", "#12242c");
      ctx.beginPath();
      ctx.moveTo(px + lean, H - h - 10);
      ctx.quadraticCurveTo(px + lean - 5, H - h - 3, px + lean - 5.5, H - h + 3);
      ctx.quadraticCurveTo(px + lean, H - h - 1, px + lean + 5.5, H - h + 3);
      ctx.quadraticCurveTo(px + lean + 5, H - h - 3, px + lean, H - h - 10);
      ctx.fill();
    }
    for (let i = 0; i < 4; i++) {
      const px = x + rand(-24, 24), h = rand(36, 58);
      ctx.strokeStyle = "#1a2a2e";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, H + 2);
      ctx.lineTo(px + 2, H - h);
      ctx.stroke();
      disc(ctx, celFill(ctx, px + 1, 0, px + 4, 0, "#875c43", "#543528", "#2b1b20"), px + 2.4, H - h - 4.5, 1.6, 4.5);
    }
    for (let i = 0; i < 5; i++) {
      const px = x + rand(-26, 26), py = H - rand(4, 14);
      disc(ctx, "#1e3a3a", px, py + 2, 6, 3);
      for (let k = 0; k < 5; k++) leaf(ctx, k % 2 ? "#8a7aa8" : "#a492c4", px, py - 1, 3, 1.1, -Math.PI / 2 + (k - 2) * 0.6);
      disc(ctx, "#f2d060", px, py - 1.4, 0.6);
    }
  }
}

// ---------------------------------------------------------------------------
// Live

function smoke(ctx, x, y, t, puff) {
  for (let i = 0; i < 9; i++) {
    const age = (t * 0.16 + i / 9) % 1;
    stamp(ctx, puff, x + Math.sin(age * 6) * 3 + age * 8, y - age * 34, 1 - age, (2 + age * 7) / 12);
  }
}

function butterfly(ctx, x, y, phase) {
  const open = 0.25 + 0.75 * Math.abs(Math.cos(phase * 10));
  ctx.save();
  ctx.translate(x, y);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side * open, 1);
    disc(ctx, "#ed9c41", 1.6, -1.2, 1.9, 1.5, -0.4);
    disc(ctx, celFill(ctx, 2, -2.5, 1, -0.3, "#fff29a", "#ffd25a", "#e7a239"), 1.4, -1.3, 1.5, 1.15, -0.4);
    disc(ctx, "#fff29a", 1, 0.6, 1.1, 0.8, 0.3);
    ctx.restore();
  }
  disc(ctx, "#6a4026", 0, 0, 0.35, 1.3);
  ctx.restore();
}

// Where lamplight pools on the road as night comes: the kitchen's fire and
// oven, the lanterns in the big jacaranda, the patio house's door and
// window, the storehouse, and the lights over the milpa.
const POOLS = [[118, 268, 40], [211, 264, 30], [404, 272, 64], [574, 270, 46], [734, 268, 30], [884, 271, 56]];
// The sun's place in each look's sky (sky layer coordinates; it moves at
// 0.16 of the camera).
const SUNS = { dawn: [296, 92], day: [232, 34] };
// What stands in the village and throws a shadow: [x, base, height, width].
const CASTERS = [
  [26, 258, 80, 34], [351, 259, 124, 56], [123, 258, 67, 98], [211, 258, 24, 26], [467, 261, 18, 12],
  [574, 258, 100, 107], [734, 252, 77, 57],
  ...Array.from({ length: 15 }, (_, i) => [812 + i * 18, 266, 44, 18]),
];
const mixLook = (look, values) => (values[look.from] ?? 0) + ((values[look.to] ?? 0) - (values[look.from] ?? 0)) * look.mix;

export function createVillageWorld() {
  const heavens = createHeavens();
  const timeOfDay = createDaylightClock();
  let look = timeOfDay();
  let res = 0;
  let layers = null;
  function ensure(ctx) {
    const want = clamp(Math.min(ctx.canvas.res || 2, LANE_RES), 2, LANE_RES);
    if (layers && want <= res + 0.25) return;
    res = want;
    const plainLane = bakeSmooth(res, () => inkScenery(band(W, 60, H, paintLane), "lane"));
    layers = {
      lane: gradedLayer(plainLane, GROUND_GRADES),
      boughs: gradedLayer(inkScenery(band(1250, 0, 56, paintForeground, Math.max(1.5, res * 0.7)), "front"), GROUND_GRADES),
      reeds: gradedLayer(inkScenery(band(1250, 318, H, paintForeground, res), "front"), GROUND_GRADES),
      front: gradedLayer(inkScenery(band(FRONT_W, 288, H, paintFrontFrame, Math.min(res, 2)), "front"), GROUND_GRADES),
    };
  }
  const { marvels, canal } = bakeSmooth(3, () => ({ marvels: createVillageMarvels(), canal: createCanalMarvels() }));
  const reflectionStrip = document.createElement("canvas");
  const swayStrip = document.createElement("canvas");
  const smokePuff = glowSprite(12, "#ffd9c2", 0.32, 2);
  const pool = poolSprite(40, 7, "255,196,120", 0.55);
  // A soft glow around the sun, laid over the sky and mountains.
  const sunGlow = { dawn: poolSprite(150, 60, "255,214,170", 0.45), day: poolSprite(150, 60, "255,250,225", 0.28) };
  const shadows = {
    dawn: shadowLayer(W, H, CASTERS, { lean: 0.62, drop: 0.15, color: "rgba(70,40,70,0.4)" }),
    day: shadowLayer(W, H, CASTERS, { lean: 0.32, drop: 0.14, color: "rgba(39,20,59,0.39)" }),
  };
  // Grass at the road's front edge, in front of the dog, parting as he goes.
  const tufts = createSmoothTufts(W, 10251, {
    colors: ["#4f6e4a", "#5f8a56", "#7aa264", "#9cc07a"], flowers: ["#f49b2a", "#e88ab0", "#f6cd3f"], y: 294, count: 190,
  });
  // The stitched hummingbird is off leading the dog: the shawl is empty.
  let birdAway = false;

  const drawBehindDog = (ctx, camera, t, playerX, facing, visit, clock = t) => {
    look = timeOfDay();
    ensure(ctx);
    heavens(ctx, camera, t, look);
    for (const phase of ["dawn", "day"]) {
      const weight = (look.from === phase ? 1 - look.mix : 0) + (look.to === phase ? look.mix : 0);
      if (weight < 0.02) continue;
      const [sx, sy] = SUNS[phase];
      const [w, h] = phase === "dawn" ? [760, 260] : [520, 220];
      lay(ctx, sunGlow[phase], sx - camera * 0.16 - w / 2, sy - h / 2, weight, w, h);
    }
    ctx.save();
    ctx.translate(-camera, 0);
    blit(ctx, layers.lane(look), 0, 0);
    // The canal moves, below its bank of stones.
    swayWater(ctx, swayStrip, t);
    for (const phase of ["dawn", "day"]) {
      const weight = (look.from === phase ? 1 - look.mix : 0) + (look.to === phase ? look.mix : 0);
      lay(ctx, shadows[phase], 0, 0, weight);
    }
    // Lamplight pools on the road as night comes on.
    const lamps = mixLook(look, { night: 1, dusk: 0.75, dawn: 0.25, day: 0 });
    for (const [i, [px, py, r]] of POOLS.entries()) {
      const flicker = 0.88 + Math.sin(t * 5.3 + i * 1.7) * 0.07 + Math.sin(t * 9.1 + i) * 0.05;
      lay(ctx, pool, px - r, py - r * 0.18, lamps * flicker, r * 2, r * 0.36);
    }
    const visLeft = camera - 32;
    const visRight = camera + viewW(ctx) + 32;
    if (532 >= visLeft && 357 <= visRight) papelPicado(ctx, 357, 159, 532, 197, t, PICADO);
    if (708 >= visLeft && 636 <= visRight) papelPicado(ctx, 636, 198, 708, 205, t, PICADO);
    drawShawl(ctx, birdAway);
    if (!birdAway) drawHummingbird(ctx, playerX, facing, t, visit);
    drawCornLights(ctx, t, playerX);
    if (165 >= visLeft && 125 <= visRight) smoke(ctx, 140, 240, t, smokePuff);
    if (236 >= visLeft && 196 <= visRight) smoke(ctx, 211, 228, t + 2, smokePuff);
    // Everyday gravity is reversed only above the water jar.
    if (482 >= visLeft && 452 <= visRight) {
      for (let i = 0; i < many(16); i++) {
        const age = (i / 16 + t * 0.19) % 1;
        const px = 467 + Math.sin(age * 9 + i) * age * 10, py = 236 - age * 46;
        const alpha = Math.sin(age * Math.PI) * 0.9;
        disc(ctx, rgba("#91c9c9", alpha), px + 0.3, py + 0.4, 0.55, age < 0.6 ? 1.3 : 0.9);
        disc(ctx, rgba("#e2fbe8", alpha), px, py, 0.4, age < 0.6 ? 1 : 0.7);
      }
    }
    for (const garden of village.gardens) {
      if (garden + 28 < visLeft || garden - 18 > visRight) continue;
      // The swarm lifts off the flowers when the xolo comes near.
      const lift = Math.max(0, 1 - Math.abs(playerX - garden) / 68);
      for (let i = 0; i < many(6); i++) {
        const phase = t * 0.8 + i * 1.81 + garden;
        butterfly(ctx, garden + Math.sin(phase * 0.67) * 12 + i * 2, 239 + Math.cos(phase) * 5 - lift * (10 + i * 4) - i * 1.3, phase);
      }
    }
    if (442 >= visLeft && 284 <= visRight) {
      for (let i = 0; i < many(24); i++) {
        const a = (t * 0.08 + i * 0.371) % 1;
        const px = 292 + ((i * 29) % 129) + Math.sin(a * 9 + i) * 6 + a * 12;
        if (px < visLeft || px > visRight) continue;
        leaf(ctx, i % 2 ? "#eeb1bd" : "#d98fae", px, 117 + (i % 3) * 9 + a * 135, 1.8, 0.7 * Math.abs(Math.sin(t * 1.6 + i)) + 0.2, t * (0.7 + (i % 3) * 0.3) + i);
      }
    }
    marvels.behind(ctx, t, playerX, village.ground, clock, camera);
    ctx.restore();
  };

  const drawFront = (ctx, camera, t, playerX, facing) => {
    tufts(ctx, camera, t, playerX, lookTint(look, GROUND_GRADES));
    ctx.save();
    ctx.translate(-camera, 0);
    marvels.front(ctx, t, playerX, facing, village.ground);
    ctx.restore();
  };

  const drawWater = (ctx, camera, t, top, playerX = 0, idle = 0) => {
    // The canal mirrors the buildings, the fish and the passing dog.
    reflectSmooth(ctx, reflectionStrip, t, top, { speed: 1.9, alpha: 0.3 });
    // Moonlight on the canal follows the distant sky, behind the near reeds.
    const reflection = 369 - camera * 0.16;
    ctx.lineCap = "round";
    for (let i = 0; i < many(37); i++) {
      const age = (t * 0.16 + i * 0.173) % 1;
      const y = 308 + age * 52;
      const x = reflection + Math.sin(i * 27.2 + age * 2) * (7 + age * 38);
      ctx.strokeStyle = rgba("#f4cfad", 0.18 + Math.sin(age * Math.PI) * 0.44);
      ctx.lineWidth = 0.5 + age * 0.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 2 + age * 8, y);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(-camera, 0);
    canal(ctx, t, playerX, idle);
    // At the east end of the canal the water has opened onto Mictlan.
    const portal = portals.village;
    drawRipplePortal(ctx, portal.x, portal.y, t, Math.max(0, 1 - Math.abs(playerX - portal.x) / 60));
    ctx.restore();
    const reedsX = -snap(ctx, camera * 1.15);
    blit(ctx, layers.boughs(look), reedsX, 0);
    blit(ctx, layers.reeds(look), reedsX, 0);
    blit(ctx, layers.front(look), -snap(ctx, camera * 1.35), 0);
  };

  const setBirdAway = (away) => {
    birdAway = Boolean(away);
  };
  return {
    drawBehindDog, drawFront, drawWater, footstep: marvels.footstep, setBirdAway,
    // By night the moon rims the dog too, so he doesn't vanish on the road.
    get rimLight() {
      return mixLook(look, { night: 1, dawn: 0, day: 0, dusk: 0.3 }) > 0.5 ? "#c4ccff" : null;
    },
  };
}
