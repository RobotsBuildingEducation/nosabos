import { createTufts, fineGrain } from "./sceneGround.js";
import { band, brush, line, oval, polygon, randomSeed, rect, reflect, surface } from "./pixelArt.js";
import { agave, corn, jacaranda, marigolds } from "./villagePlanting.js";
import { home, jar, kitchenOven } from "./villageHomes.js";
import { drawCornLights, drawHummingbird, drawShawl } from "./villageVisitors.js";
import { VILLAGE_RIMS, createSky } from "./villageSky.js";
import { GROUND_GRADES, createDaylightClock, daylightLayers, drawDaylit, graded, lookTint } from "./villageDaylight.js";
import { createCanalMarvels, createVillageMarvels, paintVillageMarvels } from "./villageMagic.js";
import { drawRipplePortal, portals } from "./villageQuestProps.js";
import { many } from "./villageDetail.js";
import { edgeLight, lay, poolSprite, shadowLayer } from "./sceneLight.js";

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
};

function retainingWall(ctx, start, end, y, rand) {
  rect(ctx, "#775f66", start, y, end - start, 10);
  for (let row = 0; row < 2; row++) {
    for (let x = start; x < end; ) {
      const w = Math.min(Math.floor(rand(6, 14)), end - x);
      const c = ["#ac8f82", "#9b8081", "#b89a87"][Math.floor(rand(0, 3))];
      rect(ctx, c, x, y + row * 5, w - 1, 4);
      rect(ctx, "#ceb095", x + 1, y + row * 5, w - 3);
      x += w;
    }
  }
}

function drawGround(ctx, rand) {
  const { width } = village;
  rect(ctx, "#779175", 0, 248, width, 22);
  rect(ctx, "#c59878", 0, 265, width, 30);
  // Loose, flat cobbles in perspective. Bare ochre earth shows between them.
  for (let row = 0; row < 5; row++) {
    const y = 265 + row * 4.5;
    for (let x = -14 + rand(-10, 10); x < width; ) {
      const w = rand(7, 20) + row,
        h = rand(2, 4);
      const sy = y + rand(-1, 1);
      polygon(ctx, "#a48072", [
        x,
        sy + 2,
        x + 2,
        sy,
        x + w,
        sy,
        x + w + 2,
        sy + 2,
        x + w - 2,
        sy + h + 1,
        x + 2,
        sy + h,
      ]);
      const tone = ["#d5ae86", "#e5bc8d", "#d8a981", "#d5a584"][Math.floor(rand(0, 4))];
      polygon(ctx, tone, [
        x,
        sy + 1,
        x + 3,
        sy - 1,
        x + w - 2,
        sy - 1,
        x + w,
        sy,
        x + w - 3,
        sy + h - 1,
        x + 1,
        sy + h - 1,
      ]);
      rect(ctx, "#eed09c", x + 3, sy - 1, rand(2, w * 0.65));
      x += w + rand(0, 3);
    }
  }
  // Dry earth interrupts the paving where feet have worn a crooked track.
  for (let i = 0; i < 150; i++) {
    const x = rand(0, width),
      y = 275 + 3 * Math.sin(x / 52) + rand(-5, 5);
    brush(ctx, i % 3 ? "#d6a9838c" : "#f1c9988c", x, y, rand(6, 23), rand(-1.8, 1.6), rand(1, 3), 1);
  }
  fineGrain(ctx, 10241, { x1: width, y0: 265, y1: 295, light: "#f4d8a8", dark: "#a48072", count: 3600 });
  rect(ctx, "#534954", 0, 292, width, 68);
  for (let row = 0; row < 3; row++) {
    for (let x = -10; x < width; ) {
      const w = rand(9, 25),
        y = 290 + row * 5.7 + 1.5 * Math.sin(x / 34) + rand(-1, 1.3);
      const skew = rand(-2, 2);
      const color = ["#786571", "#887476", "#716470", "#927974"][Math.floor(rand(0, 4))];
      polygon(ctx, color, [
        x - 1,
        y + 1,
        x + 3,
        y - 1,
        x + w - 3,
        y + skew - 1,
        x + w,
        y + skew + 2,
        x + w - 2,
        y + 5.7,
        x + 3,
        y + 5.9,
      ]);
      brush(ctx, row ? "#a28a86" : "#c6a48b", x + 1, y + 0.5, w - 5, skew, 0.95, -0.4);
      if (rand() < 0.3) brush(ctx, "#727d66", x, y + 1, w * 0.6, 1, 2, -0.5);
      x += w;
    }
  }
  const water = ctx.createLinearGradient(0, 306, 0, 360);
  water.addColorStop(0, "#45596d");
  water.addColorStop(0.45, "#426779");
  water.addColorStop(1, "#28495e");
  ctx.fillStyle = water;
  ctx.fillRect(0, 306, width, 54);
  for (let i = 0; i < 1600; i++) {
    rect(ctx, i % 4 ? "#a9b8ac36" : "#98afac5b", rand(0, width), rand(306, 360), rand(1, 13));
  }
  for (let i = 0; i < 190; i++) {
    const x = rand(0, width),
      y = rand(286, 294);
    line(ctx, "#6f795e", x, y, x + rand(-2, 2), y - rand(1, 4));
  }
}

function drawVillage(ctx) {
  const rand = randomSeed(890412);
  drawGround(ctx, rand);
  // Rear edge of the garden: a fence disappears behind houses and plantings.
  let postX = -3,
    postY = 237;
  while (postX < village.width) {
    const next = postX + rand(16, 29),
      nextY = 237 + rand(-2, 3);
    for (const height of [5, 12]) {
      const mid = (postX + next) / 2,
        midY = (postY + nextY) / 2 + height + rand(-1, 1.7);
      line(ctx, "#8b7667", postX, postY + height, mid, midY, 2);
      line(ctx, "#7d6a63", mid, midY, next, nextY + height, 2);
    }
    const lean = rand(-1.8, 2.2);
    polygon(ctx, "#987e70", [
      postX - 1 + lean,
      postY,
      postX + 2 + lean,
      postY - 1,
      postX + 2,
      257,
      postX - 1,
      257,
    ]);
    brush(ctx, "#c7a78a", postX + lean, postY, -lean, 17, 1, -0.4);
    postX = next;
    postY = nextY;
  }
  for (let row = 0; row < 2; row++) {
    for (let x = 807 + row * 4; x < 1080; x += rand(6, 13)) {
      corn(ctx, x, 247 + row * 9, rand(29, 49), rand);
    }
  }
  // Broken bands of grasses and shrubs soften the garden boundary.
  for (let i = 0; i < 870; i++) {
    const x = rand(0, village.width),
      y = rand(250, 265);
    const shade = ["#627957", "#729369", "#93a16c", "#afb378"][i % 4];
    line(ctx, shade, x, y, x + rand(-2, 2), y - rand(2, 5));
  }
  for (const x of [40, 185, 267, 311, 404, 638, 692, 782, 939, 1040]) {
    for (let i = 0; i < 45; i++) {
      const px = x + rand(-14, 16),
        y = 247 + Math.abs(px - x) * 0.28 + rand(-6, 4);
      oval(ctx, i % 3 ? "#4e785e" : "#628668", px, y, rand(2, 5), rand(2, 4));
      rect(ctx, "#97a77b", px - 2, y - 2, 2);
    }
  }
  // Broken cast shadows pick up the silhouettes across the lane.
  for (let i = 0; i < 100; i++) {
    const x = rand(315, 412),
      y = rand(261, 280);
    rect(ctx, "#775d782f", x - (y - 260) * 0.9, y, rand(4, 16), rand(1, 3));
  }
  jacaranda(ctx, 26, 255, 0.72, rand);
  jacaranda(ctx, 351, 256, 1.12, rand);
  for (const house of village.homes) home(ctx, house, rand);
  kitchenOven(ctx, 211, 254);
  // Lanterns caught in the flowering tree, lit long before nightfall.
  for (const [x, y, drop] of [
    [296, 135, 12],
    [329, 122, 16],
    [383, 121, 15],
    [403, 137, 18],
  ]) {
    line(ctx, "#6c535a", x, y, x, y + drop);
    const glow = ctx.createRadialGradient(x, y + drop + 3, 0, x, y + drop + 3, 12);
    glow.addColorStop(0, "#ffcf7ba8");
    glow.addColorStop(1, "#ffb76a00");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 12, y + drop - 9, 24, 24);
    rect(ctx, "#7b575c", x - 2, y + drop, 5, 7);
    rect(ctx, "#ffc46f", x - 2, y + drop + 1, 5, 4);
    rect(ctx, "#fff1b3", x - 1, y + drop + 1, 2, 4);
    rect(ctx, "#b78268", x, y + drop + 7, 1, 3);
  }
  // Wide-mouthed rain jar in the courtyard. Its water rises in the live pass.
  jar(ctx, 467, 259, 1.25, "#53918e");
  oval(ctx, "#715461", 467, 239, 6, 2);
  rect(ctx, "#a7e2d8", 463, 238, 7);
  for (const [x, end] of [
    [0, 64],
    [243, 313],
    [380, 445],
    [648, 699],
    [804, 904],
    [956, 1080],
  ]) {
    retainingWall(ctx, x, end, 256, rand);
    agave(ctx, x + 12, 257, rand(13, 22));
    marigolds(ctx, x + 18, 257, end - x - 20, Math.floor((end - x) * 0.58), rand);
  }
  for (let i = 0; i < 370; i++) {
    const x = rand(0, 1080),
      y = rand(259, 267);
    rect(ctx, i % 3 ? "#b1a27a" : "#858b69", x, y, rand(1, 4));
  }
  for (let i = 0; i < 100; i++) {
    const x = rand(259, 426),
      y = rand(251, 286);
    rect(ctx, i % 2 ? "#de99a7" : "#ae7a90", x, y, 2);
  }
  paintVillageMarvels(ctx);
}

function foreground(ctx) {
  const rand = randomSeed(20983);
  // Reeds and lilies occupy a closer plane than the walking lane.
  // A few high, near branches frame different stretches as the camera passes.
  for (const root of [150, 861]) {
    polygon(ctx, "#303e51", [
      root - 6,
      0,
      root + 125,
      0,
      root + 91,
      8,
      root + 56,
      11,
      root + 31,
      22,
      root,
      44,
    ]);
    line(ctx, "#655766", root + 12, 27, root + 68, 5, 2);
    for (let i = 0; i < 100; i++) {
      const px = root + rand(-28, 141);
      const py = 10 - Math.max(0, px - root) * 0.12 + rand(-13, 9);
      const tipX = px + rand(-8, 7),
        tipY = py + rand(4, 13);
      polygon(ctx, i % 3 ? "#344b55" : "#48615f", [px - 3, py, px + 3, py + 2, tipX, tipY, px - 2, py + 5]);
      if (i % 5 === 0) line(ctx, "#7a8273", px, py, tipX, tipY - 2);
    }
  }
  for (const x of [16, 132, 312, 575, 804, 1021, 1212]) {
    for (let i = 0; i < 21; i++) {
      const px = x + rand(-23, 24),
        py = rand(348, 365),
        h = rand(6, 25);
      const tip = px + rand(-9, 9);
      polygon(ctx, i % 2 ? "#284d50" : "#315c58", [px - 2, py, tip, py - h, px + 2, py]);
      if (i % 4 === 0) line(ctx, "#a08976", tip, py - h, tip + 1, py - h - 4, 2);
    }
  }
  for (let i = 0; i < 50; i++) {
    const x = rand(0, 1250),
      y = rand(329, 359),
      w = rand(3, 10);
    oval(ctx, "#365962", x, y + 1, w, 2);
    oval(ctx, "#61857b", x, y, w, 2);
    rect(ctx, "#9ba894", x - w + 2, y - 1, w * 0.7);
    if (i % 6 === 0) {
      rect(ctx, "#ce8f9d", x, y - 2, 5, 2);
      rect(ctx, "#efb6af", x + 1, y - 4, 2, 2);
    }
  }
}

const PICADO = [
  "#########",
  "#########",
  "#.#####.#",
  "####.####",
  "###...###",
  "####.####",
  "#.#####.#",
  "#########",
  "#.#.#.#.#",
];

function paperFlags(ctx, x1, y1, x2, y2, t) {
  const count = Math.floor((x2 - x1) / 14),
    sag = 12;
  const height = (f) => y1 + (y2 - y1) * f + Math.sin(f * Math.PI) * sag;
  for (let i = 0; i < count; i++) {
    const f = i / count,
      next = (i + 1) / count;
    const x = x1 + (x2 - x1) * f,
      y = height(f);
    line(ctx, "#725860", x, y, x1 + (x2 - x1) * next, height(next));
    if (i === 0) continue;
    const flutter = Math.round(Math.sin(t * 2.6 + i) * 1.6);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    const color = ["#e4a05f", "#62a7a1", "#d37d88", "#b097b6"][i % 4];
    // Cut paper: a folded top over the string, a diamond and four small
    // cuts left open for the sky or roof behind, a scalloped hem. The lower
    // half flutters.
    for (const [row, cuts] of PICADO.entries()) {
      const dx = row > 4 ? flutter : 0;
      for (let col = 0; col < 9; col++) if (cuts[col] === "#") rect(ctx, color, col + dx, row, 1, 1);
    }
    rect(ctx, "#ffffff55", 0, 0, 9, 1);
    ctx.restore();
  }
}

function smoke(ctx, x, y, t) {
  for (let i = 0; i < 9; i++) {
    const age = (t * 0.16 + i / 9) % 1;
    const px = x + Math.sin(age * 6) * 3 + age * 8;
    ctx.globalAlpha = 0.36 * (1 - age);
    oval(ctx, "#ffcfb3", px, y - age * 34, 1 + age * 5, 1 + age * 3);
  }
  ctx.globalAlpha = 1;
}

function butterfly(ctx, x, y, phase) {
  const wing = Math.cos(phase * 10) > 0.1 ? 3 : 1;
  rect(ctx, "#ac643c", x - 1, y, 2, 2);
  rect(ctx, "#ffd25a", x - wing, y - 2, wing, 3);
  rect(ctx, "#fff29a", x + 1, y - 3, wing, 3);
  rect(ctx, "#ed9c41", x + 2, y, 1, 2);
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

// The nearest layer, at 1.35× the camera: plants of the canal's edge in
// front of everything, arrowhead leaves, cattails and water hyacinth in
// flower, dark against the water.
const FRONT_W = 1500;
function paintFrontFrame(ctx) {
  const rand = randomSeed(10211);
  for (const x of [40, 330, 640, 980, 1280, 1460]) {
    for (let i = 0; i < 9; i++) {
      const px = x + rand(-30, 30);
      const h = rand(18, 40);
      const lean = rand(-6, 6);
      line(ctx, "#18282e", px, village.height, px + lean, village.height - h);
      // Arrowhead leaf on top.
      polygon(ctx, i % 2 ? "#1c3034" : "#243c40", [px + lean, village.height - h - 9, px + lean - 5, village.height - h + 2,
        px + lean, village.height - h - 1, px + lean + 5, village.height - h + 2]);
      line(ctx, "#3e6064", px + lean, village.height - h - 8, px + lean, village.height - h);
    }
    for (let i = 0; i < 4; i++) {
      const px = x + rand(-24, 24);
      const h = rand(36, 58);
      line(ctx, "#1a2a2e", px, village.height, px + 2, village.height - h);
      rect(ctx, "#3a2418", px + 1, village.height - h - 8, 3, 8);
      rect(ctx, "#5a3a24", px + 1, village.height - h - 8, 1, 8);
    }
    for (let i = 0; i < 5; i++) {
      const px = x + rand(-26, 26);
      const py = village.height - rand(4, 14);
      oval(ctx, "#1e3a3a", px, py + 2, 6, 3);
      oval(ctx, "#8a7aa8", px, py - 2, 2, 2);
      rect(ctx, "#c8b8e0", px - 1, py - 3, 1, 1);
      rect(ctx, "#f2d060", px, py - 2, 1, 1);
    }
  }
}

export function createVillageWorld() {
  const sky = createSky();
  const marvels = createVillageMarvels();
  const canal = createCanalMarvels();
  // The village keeps the player's time of day; Mictlan doesn't.
  const timeOfDay = createDaylightClock();
  let look = timeOfDay();
  // Layers are kept only for the rows that can ever show.
  const plainLane = band(village.width, 60, village.height, drawVillage);
  const plainReeds = surface(1250, village.height, foreground);
  const lane = daylightLayers((phase) => graded(plainLane, GROUND_GRADES[phase]));
  const reeds = daylightLayers((phase) => graded(plainReeds, GROUND_GRADES[phase]));
  const reflectionStrip = document.createElement("canvas");
  reflectionStrip.height = 54;
  const pool = poolSprite(40, 7, "255,196,120", 0.55);
  // A soft glow around the sun, laid over the sky and mountains (no hard
  // beams: their straight edges read as triangles on a narrow screen).
  const sunGlow = { dawn: poolSprite(150, 60, "255,214,170", 0.45), day: poolSprite(150, 60, "255,250,225", 0.28) };
  const front = daylightLayers((phase) => graded(band(FRONT_W, 290, village.height, paintFrontFrame), GROUND_GRADES[phase]));
  // Grass at the road's front edge, in front of the dog, parting as he goes.
  const tufts = createTufts(village.width, 10251, {
    colors: ["#4f6e4a", "#5f8a56", "#7aa264", "#9cc07a"], flowers: ["#f49b2a", "#e88ab0", "#f6cd3f"], y: 294, spread: 2,
  });
  // Rims on everything against the sky, from each look's own colors, and
  // the shadows a low sun throws across the road.
  const laneRim = daylightLayers((phase) => edgeLight(graded(plainLane, GROUND_GRADES[phase]), { ...VILLAGE_RIMS[phase], from: 40, to: 262 }));
  const shadows = {
    dawn: shadowLayer(village.width, village.height, CASTERS, { lean: 0.62, drop: 0.15, color: "rgba(70,40,70,0.4)" }),
    day: shadowLayer(village.width, village.height, CASTERS, { lean: 0.14, drop: 0.09, color: "rgba(40,40,70,0.2)" }),
  };
  // The stitched hummingbird is off leading the dog: the shawl is empty.
  let birdAway = false;
  const drawBehindDog = (ctx, camera, t, playerX, facing, visit, clock = t) => {
    look = timeOfDay();
    sky(ctx, camera, t, look);
    for (const phase of ["dawn", "day"]) {
      const weight = (look.from === phase ? 1 - look.mix : 0) + (look.to === phase ? look.mix : 0);
      if (weight < 0.02) continue;
      const [sx, sy] = SUNS[phase];
      const [w, h] = phase === "dawn" ? [760, 260] : [520, 220];
      lay(ctx, sunGlow[phase], sx - camera * 0.16 - w / 2, sy - h / 2, weight, w, h);
    }
    ctx.save();
    ctx.translate(-camera, 0);
    drawDaylit(ctx, lane, look, 0, 0);
    drawDaylit(ctx, laneRim, look, 0, 0);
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
    paperFlags(ctx, 357, 159, 532, 197, t);
    paperFlags(ctx, 636, 198, 708, 205, t);
    drawShawl(ctx, birdAway);
    if (!birdAway) drawHummingbird(ctx, playerX, facing, t, visit);
    drawCornLights(ctx, t, playerX);
    smoke(ctx, 140, 240, t);
    smoke(ctx, 211, 228, t + 2);
    // Everyday gravity is reversed only above the water jar.
    for (let i = 0; i < many(16); i++) {
      const age = (i / 16 + t * 0.19) % 1;
      const px = 467 + Math.sin(age * 9 + i) * age * 10;
      const py = 236 - age * 46;
      ctx.globalAlpha = Math.sin(age * Math.PI) * 0.9;
      rect(ctx, "#d1f4da", px, py, 1, age < 0.6 ? 3 : 2);
      rect(ctx, "#91c9c9", px + 1, py + 1);
    }
    ctx.globalAlpha = 1;
    for (const garden of village.gardens) {
      // The swarm lifts off the flowers when the xolo approaches.
      const lift = Math.max(0, 1 - Math.abs(playerX - garden) / 68);
      for (let i = 0; i < many(6); i++) {
        const phase = t * 0.8 + i * 1.81 + garden;
        const px = garden + Math.sin(phase * 0.67) * 12 + i * 2;
        const py = 239 + Math.cos(phase) * 5 - lift * (10 + i * 4) - i * 1.3;
        butterfly(ctx, px, py, phase);
      }
    }
    for (let i = 0; i < many(24); i++) {
      const a = (t * 0.08 + i * 0.371) % 1;
      const px = 292 + ((i * 29) % 129) + Math.sin(a * 9 + i) * 6 + a * 12;
      rect(ctx, "#eeb1bd", px, 117 + (i % 3) * 9 + a * 135, 2);
    }
    marvels.behind(ctx, t, playerX, village.ground, clock);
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
    // Reflect the actual buildings, fish and passing dog in moving strips.
    reflect(ctx, reflectionStrip, t, top, { speed: 1.9, alpha: 0.28 });
    // Moonlight on the canal follows the distant sky, passing behind near reeds.
    const reflection = 369 - camera * 0.16;
    for (let i = 0; i < many(37); i++) {
      const age = (t * 0.16 + i * 0.173) % 1;
      const y = 308 + age * 52;
      const x = reflection + Math.sin(i * 27.2 + age * 2) * (7 + age * 38);
      ctx.globalAlpha = 0.18 + Math.sin(age * Math.PI) * 0.44;
      rect(ctx, "#f4cfad", x, y, 2 + age * 8);
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(-camera, 0);
    canal(ctx, t, playerX, idle);
    // At the east end of the canal the water has opened onto Mictlan.
    const portal = portals.village;
    drawRipplePortal(ctx, portal.x, portal.y, t, Math.max(0, 1 - Math.abs(playerX - portal.x) / 60));
    ctx.restore();
    drawDaylit(ctx, reeds, look, -Math.round(camera * 1.15), 0);
    drawDaylit(ctx, front, look, -Math.round(camera * 1.35), 0);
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
