import { createTufts, fineGrain } from "./sceneGround.js";
import { band, blit, brush, line, oval, polygon, randomSeed, rect, reflect, surface } from "./pixelArt.js";
import { glowSprite } from "./villageMagic.js";
import { descents, drawDeepPortal } from "./villageQuestProps.js";
import { DOWN_PORTAL } from "./mictlanLevels.js";
import { many } from "./villageDetail.js";
import { ditherSky, fillSkyline, rimSkyline, skyline } from "./levelScenery.js";

// Apanohuayan, the river crossing, below Itzcuintlan. The wide river of the
// dead runs behind the landing, and the dead are carried over it by their
// own dogs: they swim out from the near bank with a soul on their backs and
// are lost in the mist by the far shore. The sky above is the river again,
// nine rivers of light (Chiconahuapan, "nine waters") flowing the same way.
// Huitzilin sits on a stone at the water's edge, waiting for her dog.
export const apanohuayan = {
  width: 700,
  height: 360,
  ground: 284,
  start: 80,
  hotspots: [],
  zones: [{ end: 300 }, { end: 700 }],
};

const W = apanohuayan.width;
const H = apanohuayan.height;
const SKY = 0.1;
const SHORE = 0.3;
const RIVER = 0.55;
const RIVER_W = 760;
const tau = 2 * Math.PI;
const frac = (v) => v - Math.floor(v);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
// The nine rivers of the sky: base height, wave, and color.
const RIBBONS = Array.from({ length: 9 }, (_, k) => ({
  base: 34 + k * 13 + (k % 3) * 3,
  amp: 6 + (k % 4) * 2.5,
  period: 70 + k * 9,
  shift: k * 1.7,
  color: ["#7ff5e0", "#3fe0b0", "#b9a6ff", "#ffe08a", "#9fe9dc", "#d9c6ff", "#5fd8c0", "#ffcc4d", "#8fd3f0"][k],
}));
const ribbonY = (r, x) => r.base + Math.sin(x / r.period + r.shift) * r.amp + Math.sin(x / 23 + r.shift * 2) * 1.5;
// The copal brazier by her stone, and the lantern posts at the water's edge.
const BRAZIER = { x: 486, y: 268 };
const POSTS = [236, 372, 560, 662];

function drawHeavens(ctx) {
  const rand = randomSeed(90211);
  ditherSky(ctx, ["#050b18", "#0b1a2e", "#13304a", "#1f4a5e", "#2e6070"], 0, 232, W, H);
  for (let i = 0; i < 200; i++) {
    ctx.globalAlpha = rand(0.3, 1);
    rect(ctx, ["#e8fff8", "#d9c6ff", "#9fe9dc", "#ffffff"][i % 4], rand(0, W), rand(0, 190), 1, 1);
  }
  // Chiconahuapan: nine rivers of light, flowing west to east. Each is a
  // faint band with a brighter thread down its middle that swells and thins.
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (const [k, r] of RIBBONS.entries()) {
    for (let x = 0; x < W; x++) {
      const y = Math.round(ribbonY(r, x));
      const swell = 0.5 + 0.5 * Math.sin(x / (38 + k * 5) + k * 2.1);
      // A dithered halo around each river of light, wider where it swells.
      const reach = 2 + Math.round(swell * 4);
      for (let d = -reach; d <= reach; d++) {
        const f = (1 - Math.abs(d) / (reach + 1)) * 0.45;
        if (f * 16 > BAYER[((y + d) & 3) * 4 + (x & 3)] + 0.5) {
          ctx.globalAlpha = 0.18 + swell * 0.14;
          rect(ctx, r.color, x, y + d, 1, 1);
        }
      }
      ctx.globalAlpha = 0.35 + swell * 0.45;
      rect(ctx, r.color, x, y, 1, swell > 0.6 ? 2 : 1);
      if (swell > 0.82 && (x + k * 7) % 5 === 0) {
        ctx.globalAlpha = 0.9;
        rect(ctx, "#ffffff", x, y, 1, 1);
      }
    }
    for (let i = 0; i < 40; i++) {
      const x = rand(0, W);
      ctx.globalAlpha = rand(0.4, 0.9);
      rect(ctx, i % 3 ? r.color : "#ffffff", x, ribbonY(r, x) + rand(-1, 1), 1, 1);
    }
  }
  ctx.globalAlpha = 1;
}

// The far shore across the river: low hills, a stepped temple with its door
// lit, a ceiba, and the windows of the dead who have crossed.
function drawShore(ctx) {
  const rand = randomSeed(77031);
  // Mountains far beyond the river, pale with distance, snow on the highest,
  // and a waterfall of light where one of the sky's rivers comes down.
  const peaks = skyline(rand, { base: 216, amp: 70, period: 96, rough: 12, detail: 10, to: W });
  fillSkyline(ctx, peaks, "#1d3c54", 236);
  for (const [x, y] of peaks) {
    if (y < 168) rect(ctx, "#3a6276", x, y, 2, Math.min(6, 168 - y));
    for (let k = y + 6; k < 236; k += 9) if ((x * 7 + k) % 23 === 0) rect(ctx, "#25475e", x, k, 2, 4);
  }
  rimSkyline(ctx, peaks, "#6a9aa8", "#3a6276", -1);
  for (let y = 150; y < 230; y++) {
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(y / 3);
    rect(ctx, y % 4 ? "#7ff5e0" : "#e8fff8", 238 + Math.sin(y / 9) * 1.5, y, 2, 1);
  }
  ctx.globalAlpha = 1;
  // Haze between the mountains and the near hills.
  ctx.globalAlpha = 0.35;
  rect(ctx, "#1f4a5e", 0, 196, W, 40);
  ctx.globalAlpha = 1;
  const near = skyline(rand, { base: 222, amp: 16, period: 70, rough: 5, to: W });
  fillSkyline(ctx, near, "#132438", 236);
  rimSkyline(ctx, near, "#2a4a62", null, -1);
  // The temple, steps going up into the dark.
  const tx = 318;
  for (let i = 0; i < 5; i++) {
    const w = 74 - i * 13,
      y = 214 - i * 7;
    rect(ctx, "#0e1c2e", tx - w / 2, y, w, 7);
    rect(ctx, "#203a52", tx - w / 2, y, w, 1);
  }
  rect(ctx, "#0e1c2e", tx - 9, 172, 18, 9);
  rect(ctx, "#2a4a62", tx - 9, 172, 18, 1);
  rect(ctx, "#7ff5e0", tx - 2, 175, 4, 6);
  rect(ctx, "#e8fff8", tx - 1, 177, 2, 3);
  for (let i = 0; i < 6; i++) rect(ctx, "#1a3046", tx - 3, 208 - i * 6, 6, 1);
  // A ceiba, its trunk swollen at the foot, its branches spread level and
  // its crown wide and flat.
  const cx = 540;
  polygon(ctx, "#0c1828", [cx - 7, 226, cx - 3, 206, cx - 2, 186, cx + 2, 186, cx + 3, 206, cx + 8, 226]);
  for (const [dx, dy] of [[-30, -6], [30, -4], [-18, -12], [20, -12], [0, -14]]) {
    line(ctx, "#0c1828", cx, 190, cx + dx, 186 + dy, 2);
  }
  for (let i = 0; i < 46; i++) {
    const dx = rand(-36, 36);
    oval(ctx, i % 3 ? "#0c1828" : "#12243a", cx + dx, 176 + Math.abs(dx) * 0.12 + rand(-4, 3), rand(5, 11), rand(2, 3.5));
  }
  for (let i = 0; i < 14; i++) rect(ctx, "#2a4a62", cx + rand(-34, 34), 172 + rand(0, 4), rand(2, 5), 1);
  for (let i = 0; i < 26; i++) {
    const x = rand(8, W - 8),
      y = rand(208, 226);
    rect(ctx, i % 4 ? "#ffcf7a" : "#9fe9dc", x, y, 1, 1);
    rect(ctx, "#ffcf7a44", x - 1, y + 1, 3, 1);
  }
  // The far water's edge, and mist lying along it.
  rect(ctx, "#1a3848", 0, 230, W, 2);
  const mist = ctx.createLinearGradient(0, 212, 0, 238);
  mist.addColorStop(0, "#6fa8b000");
  mist.addColorStop(0.6, "#6fa8b04a");
  mist.addColorStop(1, "#6fa8b018");
  ctx.fillStyle = mist;
  ctx.fillRect(0, 212, W, 26);
}

// The river itself, between the shores, with the sky's light lying on it.
function drawRiver(ctx) {
  const rand = randomSeed(51210);
  const water = ctx.createLinearGradient(0, 230, 0, 266);
  water.addColorStop(0, "#1b3d50");
  water.addColorStop(0.4, "#11293c");
  water.addColorStop(1, "#0b1c2c");
  ctx.fillStyle = water;
  ctx.fillRect(0, 230, RIVER_W, 36);
  for (let i = 0; i < 520; i++) {
    const y = rand(232, 264);
    const w = rand(2, 4 + (y - 230) * 0.35);
    ctx.globalAlpha = rand(0.08, 0.32);
    rect(ctx, ["#7ff5e0", "#9fe9dc", "#d9c6ff", "#ffe08a"][i % 4], rand(0, RIVER_W), y, w, 1);
  }
  // The nine rivers of the sky lie on the water upside down, broken into
  // long streaks by the current.
  for (const r of RIBBONS) {
    for (let x = 0; x < RIVER_W; x += 1) {
      const y = 262 - (ribbonY(r, x * 0.6) - 30) * 0.24;
      if (Math.sin(x / 7 + r.shift * 3) + Math.sin(x / 3.1 + r.base) * 0.6 < 0.3) continue;
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(x / 40 + r.shift);
      rect(ctx, r.color, x, Math.round(y), 1, 1);
    }
  }
  ctx.globalAlpha = 1;
}

// The near bank: a meadow of spirit lilies and marigolds sloping to the
// water behind, the stone landing the dog walks, and the bank down to the
// shallows in front.
function drawLanding(ctx) {
  const rand = randomSeed(30917);
  // The meadow, with a ragged top edge against the river.
  for (let x = 0; x < W; x += 2) {
    const top = 257 + Math.sin(x / 19) * 1.5 + rand(-1.5, 1);
    rect(ctx, "#1d3a40", x, top, 2, 270 - top);
  }
  rect(ctx, "#18323a", 0, 261, W, 9);
  for (let i = 0; i < 900; i++) {
    const x = rand(0, W),
      y = rand(255, 268);
    line(ctx, ["#28504f", "#1f4446", "#35605c", "#2c5652"][i % 4], x, y, x + rand(-2, 2), y - rand(2, 6));
  }
  // An old ahuehuete over the landing, moss hanging from it.
  const tx = 150;
  polygon(ctx, "#152430", [tx - 14, 262, tx - 8, 200, tx - 12, 150, tx - 2, 120, tx + 6, 150, tx + 4, 200, tx + 12, 262]);
  polygon(ctx, "#1d3240", [tx - 6, 260, tx - 3, 200, tx - 6, 152, tx - 1, 126, tx + 1, 160, tx + 1, 260]);
  for (let i = 0; i < 9; i++) line(ctx, "#0f1a24", tx - 10 + i * 2.4, 258, tx - 8 + i * 1.6, 190 - (i % 3) * 14);
  for (const [bx, by, reach] of [[tx - 2, 132, -56], [tx + 2, 140, 62], [tx, 160, -40], [tx + 3, 168, 44]]) {
    line(ctx, "#152430", bx, by, bx + reach, by - 18, 2);
    line(ctx, "#152430", bx + reach * 0.6, by - 11, bx + reach * 0.9, by - 30);
  }
  for (let i = 0; i < 90; i++) {
    const x = tx + rand(-80, 80),
      y = 110 + rand(0, 40) + Math.abs(x - tx) * 0.12;
    oval(ctx, i % 3 ? "#173030" : "#1f3d3c", x, y, rand(4, 9), rand(2, 4));
  }
  // Feathery sprays along the top of the crown, lit by the sky's rivers.
  for (let i = 0; i < 140; i++) {
    const x = tx + rand(-82, 82);
    const y = 108 + rand(-4, 14) + Math.abs(x - tx) * 0.12;
    const lean = rand(-1, 1);
    line(ctx, i % 4 ? "#2a5250" : "#3a6e68", x, y, x + lean * 3, y + rand(2, 5));
    if (i % 3 === 0) rect(ctx, i % 2 ? "#7ff5e0" : "#9fe9dc", x, y - 1, 1, 1);
  }
  for (let i = 0; i < 46; i++) {
    const x = tx + rand(-74, 74),
      y = 122 + rand(0, 30) + Math.abs(x - tx) * 0.12;
    const length = rand(10, 34);
    for (let k = 0; k < length; k++) rect(ctx, k % 5 ? "#5b7a6a" : "#7f9c86", x + Math.sin(k / 4 + i) * 0.8, y + k, 1, 1);
  }
  // The stone landing.
  rect(ctx, "#3d5260", 0, 266, W, 30);
  for (let row = 0; row < 5; row++) {
    const y = 266 + row * 4.6;
    for (let x = -12 + rand(-8, 8); x < W; ) {
      const w = rand(8, 20) + row,
        h = rand(2, 4);
      const sy = y + rand(-1, 1);
      polygon(ctx, "#2f404e", [x, sy + 2, x + 2, sy, x + w, sy, x + w + 2, sy + 2, x + w - 2, sy + h + 1, x + 2, sy + h]);
      polygon(ctx, ["#5d7180", "#6b8090", "#566a78", "#788d9c"][Math.floor(rand(0, 4))],
        [x, sy + 1, x + 3, sy - 1, x + w - 2, sy - 1, x + w, sy, x + w - 3, sy + h - 1, x + 1, sy + h - 1]);
      rect(ctx, "#9fb4c2", x + 3, sy - 1, rand(2, w * 0.6));
      x += w + rand(0, 3);
    }
  }
  for (let i = 0; i < 90; i++) brush(ctx, "#a9c2cc66", rand(0, W), 274 + rand(-6, 8), rand(6, 16), rand(-1.5, 1.5), rand(1, 2), 1);
  fineGrain(ctx, 30931, { x1: W, y0: 266, y1: 296, light: "#b8ccd8", dark: "#2f404e", count: 2700 });
  // Petals left along the landing, thickest by her stone.
  for (let i = 0; i < 360; i++) {
    const x = i < 160 ? 452 + rand(-50, 40) : rand(20, W - 20);
    rect(ctx, ["#f49b2a", "#ffcc4d", "#e0662a"][i % 3], x, 278 + rand(-3, 4), rand() < 0.3 ? 2 : 1, 1);
  }
  // Spirit lilies and marigold clumps in the meadow.
  for (let i = 0; i < 80; i++) {
    const x = rand(0, W),
      y = rand(259, 267);
    line(ctx, "#2f5a5a", x, y, x, y - 5);
    rect(ctx, "#8fe6ff", x - 1, y - 7, 3, 2);
    rect(ctx, "#e2fbff", x, y - 7, 1, 1);
  }
  for (const cx of [40, 260, 404, 600, 676]) {
    for (let i = 0; i < 22; i++) {
      const px = cx + rand(-14, 14),
        py = 260 + Math.abs(px - cx) * 0.2 + rand(-4, 3);
      oval(ctx, i % 3 ? "#d9771f" : "#f49b2a", px, py, rand(1, 3), rand(1, 2));
      rect(ctx, "#ffcc4d", px, py - 1, 1, 1);
    }
  }
  // The stele that names the place: a carved stone with the sign for water.
  const sx = 304;
  rect(ctx, "#2b3a46", sx - 9, 222, 20, 44);
  rect(ctx, "#4a5e6c", sx - 10, 220, 20, 44);
  rect(ctx, "#62788a", sx - 10, 220, 20, 2);
  rect(ctx, "#3a4c5a", sx - 10, 220, 2, 44);
  rect(ctx, "#2b3a46", sx - 7, 225, 14, 34);
  // Atl: a stream with jade disks and shells along it.
  for (let y = 0; y < 30; y++) rect(ctx, "#5fd8c0", sx - 1 + Math.round(Math.sin(y / 3.2) * 3), 227 + y, 3, 1);
  for (const [dx, dy] of [[-4, 229], [4, 236], [-4, 243], [4, 250]]) {
    oval(ctx, "#3fe0b0", sx + dx, dy, 1.6, 1.6);
    rect(ctx, "#c8fff0", sx + dx, dy - 1, 1, 1);
  }
  rect(ctx, "#e8ddc4", sx - 2, 257, 4, 2);
  // Pools of the lanterns' light on the landing.
  for (const x of POSTS) {
    for (const [rx, ry, alpha] of [[34, 6, 0.08], [22, 4, 0.12], [12, 2.5, 0.16]]) {
      ctx.globalAlpha = alpha;
      oval(ctx, "#9ff0e0", x + 2, 276, rx, ry);
    }
  }
  ctx.globalAlpha = 1;
  // Lantern posts at the water's edge.
  for (const x of POSTS) {
    polygon(ctx, "#223444", [x, 226, x + 3, 226, x + 4, 268, x, 268]);
    line(ctx, "#3d5466", x + 1, 228, x + 1, 266);
    rect(ctx, "#223444", x - 3, 226, 10, 2);
  }
  // The brazier by her stone.
  rect(ctx, "#5a3a2e", BRAZIER.x - 5, BRAZIER.y - 4, 10, 6);
  rect(ctx, "#7a5040", BRAZIER.x - 6, BRAZIER.y - 5, 12, 2);
  rect(ctx, "#3a2620", BRAZIER.x - 3, BRAZIER.y + 2, 2, 4);
  rect(ctx, "#3a2620", BRAZIER.x + 1, BRAZIER.y + 2, 2, 4);
  // The bank, down to the shallows.
  rect(ctx, "#18283a", 0, 293, W, 67);
  for (let row = 0; row < 3; row++) {
    for (let x = -10; x < W; ) {
      const w = rand(9, 24),
        y = 291 + row * 5.6 + 1.5 * Math.sin(x / 34) + rand(-1, 1.3);
      const skew = rand(-2, 2);
      polygon(ctx, ["#2d3e52", "#36485e", "#273648", "#3d5066"][Math.floor(rand(0, 4))], [
        x - 1, y + 1, x + 3, y - 1, x + w - 3, y + skew - 1, x + w, y + skew + 2, x + w - 2, y + 5.7, x + 3, y + 5.9,
      ]);
      brush(ctx, row ? "#4d6680" : "#5f7c96", x + 1, y + 0.5, w - 5, skew, 0.95, -0.4);
      x += w;
    }
  }
  const shallows = ctx.createLinearGradient(0, 306, 0, H);
  shallows.addColorStop(0, "#14304a");
  shallows.addColorStop(0.5, "#0d2238");
  shallows.addColorStop(1, "#06111f");
  ctx.fillStyle = shallows;
  ctx.fillRect(0, 306, W, 54);
  for (let i = 0; i < 700; i++) rect(ctx, i % 4 ? "#8fd3f01a" : "#7ff5e02a", rand(0, W), rand(306, H), rand(1, 11));
}

function drawReeds(ctx) {
  const rand = randomSeed(8812);
  for (const x of [24, 190, 380, 520, 690, 830]) {
    for (let i = 0; i < 20; i++) {
      const px = x + rand(-22, 22),
        py = rand(348, 365),
        h = rand(6, 26);
      const tip = px + rand(-9, 9);
      polygon(ctx, i % 2 ? "#0e1c2c" : "#132638", [px - 2, py, tip, py - h, px + 2, py]);
      if (i % 4 === 0) rect(ctx, "#7ff5e0", tip, py - h - 2, 1, 2);
    }
  }
  for (let i = 0; i < 22; i++) {
    const x = rand(0, 860),
      y = rand(330, 358),
      w = rand(3, 9);
    oval(ctx, "#163040", x, y + 1, w, 2);
    oval(ctx, "#24485a", x, y, w, 2);
    if (i % 3 === 0) {
      rect(ctx, "#f49b2a", x, y - 2, 3, 2);
      rect(ctx, "#ffcc4d", x + 1, y - 3, 1, 1);
    }
  }
}

// The nearest layer, at 1.35× the camera: tall dark reeds and a drowned
// log along the bottom edge, spirit lilies glowing on it, framing the
// picture.
function drawFrontFrame(ctx) {
  const rand = randomSeed(8833);
  for (const x of [30, 300, 610, 900]) {
    for (let i = 0; i < 16; i++) {
      const px = x + rand(-26, 26);
      const h = rand(24, 54);
      const tip = px + rand(-12, 12);
      polygon(ctx, i % 2 ? "#06101a" : "#0a1622", [px - 2, H + 2, tip, H - h, px + 2, H + 2]);
      if (i % 5 === 0) {
        rect(ctx, "#2a1a14", tip - 1, H - h - 7, 3, 6);
        rect(ctx, "#4a7a8a", tip, H - h - 7, 1, 6);
      }
    }
  }
  // The log, mossy, with lilies.
  polygon(ctx, "#08121c", [430, H + 2, 436, H - 14, 520, H - 18, 560, H - 12, 566, H + 2]);
  line(ctx, "#2a4a5a", 436, H - 14, 520, H - 18);
  line(ctx, "#2a4a5a", 520, H - 18, 560, H - 12);
  for (let k = 0; k < 18; k++) rect(ctx, "#1f4446", 440 + rand(0, 116), H - 16 + rand(-1, 3), rand(2, 5), 1);
  for (const lx of [452, 488, 534]) {
    line(ctx, "#2f5a5a", lx, H - 16, lx, H - 22);
    rect(ctx, "#8fe6ff", lx - 1, H - 25, 3, 2);
    rect(ctx, "#e2fbff", lx, H - 25, 1, 1);
  }
}

// A soft bank of mist, drawn once and slid along.
function mistSprite() {
  return surface(140, 24, (ctx) => {
    ctx.save();
    ctx.scale(1, 24 / 140);
    const g = ctx.createRadialGradient(70, 70, 0, 70, 70, 70);
    g.addColorStop(0, "rgba(170,225,225,0.55)");
    g.addColorStop(0.5, "rgba(150,210,215,0.22)");
    g.addColorStop(1, "rgba(150,210,215,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 140, 140);
    ctx.restore();
  });
}

// A dog swimming out to the far shore with a soul on its back. p runs from
// the near bank (0) to the far mist (1).
function swimmer(ctx, x, y, s, t, i, soul) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(s, s);
  // The wake behind it.
  ctx.globalAlpha *= 0.7;
  for (let k = 1; k < 5; k++) {
    rect(ctx, "#9fe9dc", -4 - k * 3, 1 + k * 0.6, 2, 1);
    rect(ctx, "#9fe9dc", -4 - k * 3, -1 - k * 0.2, 2, 1);
  }
  ctx.globalAlpha /= 0.7;
  // Back and head above the water, the sky's light along their tops.
  ctx.fillStyle = "#3f7a84";
  ctx.beginPath();
  ctx.ellipse(-2, -0.5, 6, 1.6, 0, Math.PI, tau);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(5, -2.5, 2.4, 2, 0, 0, tau);
  ctx.fill();
  ctx.fillStyle = "#1a1622";
  ctx.beginPath();
  ctx.ellipse(-2, 0, 6, 1.6, 0, Math.PI, tau);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(5, -2, 2.4, 2, 0, 0, tau);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, -3.4);
  ctx.lineTo(4.6, -6.6);
  ctx.lineTo(6, -3.8);
  ctx.fill();
  ctx.fillRect(6, -2.2, 2.6, 1.4);
  ctx.fillStyle = "#7ff5e0";
  ctx.fillRect(5.6, -2.8, 0.8, 0.8);
  // The soul it carries, sitting up, holding on.
  const bob = Math.sin(t * 2 + i) * 0.4;
  blit(ctx, soul, -9, -17 + bob);
  ctx.fillStyle = "#d4fff6";
  ctx.beginPath();
  ctx.ellipse(-1, -7 + bob, 1.6, 3, 0, 0, tau);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-0.6, -11.4 + bob, 1.5, 0, tau);
  ctx.fill();
  ctx.fillStyle = "#9fe9dc";
  ctx.fillRect(-1.4, -5 + bob, 3.2, 1.6);
  ctx.restore();
}

export function createApanohuayanWorld() {
  const heavens = surface(W, H, drawHeavens);
  const shore = surface(W, H, drawShore);
  const river = surface(RIVER_W, H, drawRiver);
  const landing = surface(W, H, drawLanding);
  const reeds = band(900, 312, H, drawReeds);
  const frontFrame = band(1100, 296, H, drawFrontFrame);
  // Grass at the landing's front edge, in front of the dog, parting as he goes.
  const tufts = createTufts(W, 30941, { colors: ["#1f4446", "#28504f", "#35605c", "#4a7a74"], flowers: ["#8fe6ff", "#f49b2a"], y: 295, spread: 2 });
  const mist = mistSprite();
  const flame = glowSprite(5, "255,190,100", 0.8);
  const ember = glowSprite(14, "255,170,90", 0.35);
  const soul = glowSprite(5, "150,245,225", 0.7);
  const soulRider = glowSprite(9, "190,255,240", 0.75);
  const lantern = glowSprite(10, "127,245,224", 0.45);
  const prints = [];
  const flies = Array.from({ length: 7 }, (_, i) => ({ seed: i * 1.37 }));
  const reflectionStrip = document.createElement("canvas");
  reflectionStrip.height = 54;
  // The deep portal at the east end, down to the levels below (open once
  // he has met her).
  let downOpen = false;

  function footstep(x, far, now) {
    prints.push({ x, y: far ? -1 : 0, born: now });
    if (prints.length > 36) prints.shift();
  }

  function stamp(ctx, sprite, x, y, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = Math.min(1, alpha);
    blit(ctx, sprite, Math.round(x - sprite.w / 2), Math.round(y - sprite.h / 2));
    ctx.globalAlpha = 1;
  }

  const drawBehindDog = (ctx, camera, t, playerX, facing, visit, clock = t) => {
    const skyShift = -Math.round(camera * SKY);
    blit(ctx, heavens, skyShift, 0);
    // Lights flow along the nine rivers of the sky.
    for (let i = 0; i < many(36); i++) {
      const r = RIBBONS[i % 9];
      const u = frac(t * (0.018 + (i % 4) * 0.004) + i * 0.137);
      const x = u * W;
      ctx.globalAlpha = Math.sin(u * Math.PI) * 0.85;
      rect(ctx, r.color, x + skyShift, ribbonY(r, x), 2, 1);
    }
    ctx.globalAlpha = 1;
    const shoreShift = -Math.round(camera * SHORE);
    blit(ctx, shore, shoreShift, 0);
    // The temple door and the far windows breathe.
    stamp(ctx, lantern, 318 + shoreShift, 178, 0.5 + Math.sin(t * 0.8) * 0.2);
    const riverShift = -Math.round(camera * RIVER);
    blit(ctx, river, riverShift, 0);
    // The dogs carry their dead across, out into the mist.
    for (let i = 0; i < many(7); i++) {
      const p = frac(t / 42 + i * 0.381);
      const fade = Math.min(1, p * 6) * Math.min(1, (1 - p) * 3);
      ctx.globalAlpha = fade;
      swimmer(ctx, 30 + i * 104 + p * 60 + riverShift, 260 - p * 28, 1.6 - p * 0.85, t, i, soulRider);
    }
    ctx.globalAlpha = 1;
    // Candles on leaves drift downriver.
    for (let i = 0; i < 6; i++) {
      const x = frac(t * 0.008 + i * 0.17) * (RIVER_W + 40) - 20 + riverShift;
      const y = 240 + ((i * 11) % 20);
      stamp(ctx, flame, x, y - 3, 0.55);
      rect(ctx, "#24485a", x - 2, y + 1, 5, 1);
      rect(ctx, Math.sin(t * 8 + i) > 0 ? "#ffb347" : "#ffd27a", x, y - 2, 1, 2);
    }
    // Mist rolls along the far water.
    for (let i = 0; i < 4; i++) {
      const x = frac(t * 0.006 * (1 + i * 0.3) + i * 0.29) * (W + 280) - 140 + riverShift * 0.6;
      ctx.globalAlpha = 0.55;
      blit(ctx, mist, Math.round(x - 70), 222 + (i % 2) * 8);
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(-camera, 0);
    blit(ctx, landing, 0, 0);
    // Lanterns on the posts, and copal smoke from the brazier.
    for (const [i, x] of POSTS.entries()) {
      const swing = Math.sin(t * 1.3 + i) * 1.2;
      stamp(ctx, lantern, x + 2 + swing, 233, 0.75 + Math.sin(t * 2 + i) * 0.15);
      line(ctx, "#3d5466", x + 2, 228, x + 2 + swing, 230);
      rect(ctx, "#2f8f86", x + swing, 230, 5, 6);
      rect(ctx, "#7ff5e0", x + 1 + swing, 231, 3, 4);
      rect(ctx, "#e8fff8", x + 2 + swing, 232, 1, 2);
    }
    stamp(ctx, ember, BRAZIER.x, BRAZIER.y - 6, 0.7 + Math.sin(t * 7) * 0.1);
    for (let i = 0; i < 3; i++) {
      const flicker = Math.sin(t * 9 + i * 2) > 0.2 ? 1 : 0;
      rect(ctx, i === 1 ? "#ffd27a" : "#ff9a3c", BRAZIER.x - 3 + i * 2, BRAZIER.y - 7 - flicker, 2, 2 + flicker);
    }
    for (let i = 0; i < 9; i++) {
      const age = (t * 0.12 + i / 9) % 1;
      ctx.globalAlpha = 0.3 * (1 - age);
      oval(ctx, "#cfe8e8", BRAZIER.x + Math.sin(age * 6 + i) * 4 + age * 8, BRAZIER.y - 10 - age * 56, 1 + age * 5, 1 + age * 3);
    }
    ctx.globalAlpha = 1;
    // Footprints glow turquoise, as above.
    for (const print of prints) {
      const age = clock - print.born;
      if (age > 4.5) continue;
      const fade = 1 - age / 4.5;
      const y = apanohuayan.ground + print.y;
      stamp(ctx, soul, print.x, y, fade * 0.6);
      ctx.globalAlpha = fade;
      rect(ctx, "#7ff5e0", print.x - 1, y - 1, 1, 1);
      rect(ctx, "#d4fff6", print.x, y - 1, 1, 1);
      ctx.globalAlpha = 1;
    }
    // Petals drift down slowly here, as if the water pulled at them.
    for (let i = 0; i < many(30); i++) {
      const p = frac(t * (0.025 + (i % 5) * 0.005) + i * 0.137);
      const x = frac(i * 0.618) * W + Math.sin(t * 0.9 + i * 2) * 6;
      const y = -10 + p * 300;
      ctx.globalAlpha = Math.min(1, p * 8) * Math.min(1, (1 - p) * 4) * 0.8;
      rect(ctx, i % 2 ? "#f49b2a" : "#ffcc4d", x, y, i % 3 ? 2 : 1, i % 3 ? 1 : 2);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  };

  // Fireflies the color of souls drift around the dog.
  const drawFront = (ctx, camera, t, playerX) => {
    tufts(ctx, camera, t, playerX);
    ctx.save();
    ctx.translate(-camera, 0);
    for (const [i, fly] of flies.entries()) {
      const a = t * (0.35 + i * 0.06) + fly.seed;
      const x = playerX + Math.cos(a) * (40 + i * 9) + Math.sin(a * 2.3) * 8;
      const y = apanohuayan.ground - 18 - i * 5 + Math.sin(a * 1.7) * 10;
      const pulse = Math.max(0, Math.sin(t * 1.6 + i * 2.1));
      stamp(ctx, soul, x, y, pulse * 0.8);
      ctx.globalAlpha = 0.3 + pulse * 0.7;
      rect(ctx, i % 3 ? "#d4fff6" : "#ffe08a", x, y, 1, 1);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  };

  const drawWater = (ctx, camera, t, top, playerX = 0) => {
    reflect(ctx, reflectionStrip, t, top, { speed: 1.3, alpha: 0.26 });
    ctx.save();
    ctx.translate(-camera, 0);
    // Marigolds float by in the shallows.
    for (let i = 0; i < 8; i++) {
      const x = W + 30 - frac(t * 0.01 + i * 0.127) * (W + 60);
      const y = 318 + ((i * 13) % 34) + Math.sin(t + i) * 1;
      oval(ctx, "#d9771f", x, y, 2, 1);
      rect(ctx, "#ffcc4d", x, y - 1, 1, 1);
    }
    const back = descents.apanohuayan;
    drawDeepPortal(ctx, back.x, back.y, t, clamp(1 - Math.abs(playerX - back.x) / 60, 0, 1), 1);
    if (downOpen) drawDeepPortal(ctx, DOWN_PORTAL.x, DOWN_PORTAL.y, t, clamp(1 - Math.abs(playerX - DOWN_PORTAL.x) / 60, 0, 1), 1);
    ctx.restore();
    blit(ctx, reeds, -Math.round(camera * 1.15), 0);
    blit(ctx, frontFrame, -Math.round(camera * 1.35), 0);
  };

  const setDown = (open) => {
    downOpen = Boolean(open);
  };

  return { drawBehindDog, drawFront, drawWater, footstep, setDown, rimLight: "#9ff0e0" };
}
