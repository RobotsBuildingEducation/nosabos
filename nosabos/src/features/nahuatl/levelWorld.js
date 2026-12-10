import { bakeSmooth, band, blit, line, oval, polygon, randomSeed, rect, surface, viewH, viewW } from "./pixelArt.js";
import { createSmoothTufts, flame as smoothFlame, glow, leaf, mix, reflectSmooth, rgba, snap, vgrad } from "./smoothArt.js";
import { glowSprite } from "./villageMagic.js";
import { drawDeepPortal } from "./villageQuestProps.js";
import { many } from "./villageDetail.js";
import { UP_PORTAL } from "./mictlanLevels.js";
import { wordX } from "./levelTrials.js";
import { drawJaguar } from "./jaguar.js";
import {
  ARCH, CANDLES, CENSER, CRADLE, DRUM_X, FLAG_POLES, FRONT_W, MESAS, PALETTES as LEVEL_PALETTES, RESTING, TEMPLE, flagLineY,
  paintFar, paintFront, paintLane, paintReeds, paintSky, shade,
} from "./levelScenery.js";
import { lay, poolSprite } from "./sceneLight.js";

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
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// The finest the levels' layers are baked (screen pixels per game pixel).
const LEVEL_RES = 3;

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

// One of the two mountains, baked once. Big knapped facets of dark stone;
// ledges lit by the moon on top, with marigolds that the crossing dead have
// dropped; fissures; and the faces toward the pass washed in the warm light
// that pours through it, in dithered bands, strongest low down where the
// sun is. Scarred along the seam where the two have ground together.
const PASS_WARM = ["#4a2a4a", "#6e3a50", "#9a5058", "#c87060", "#f0a070"];
const STONE = ["#140b1c", "#1a0f24", "#21142c", "#291934", "#321f3e", "#3c2648"];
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
    ctx.fillStyle = STONE[1];
    ctx.fill(path);
    ctx.save();
    ctx.clip(path);
    // How near the pass a point is, 0 far out to 1 at the seam.
    const toPass = (x, y) => clamp(1 - Math.abs(x - (foot + seamX(clamp(y, SEAM_TOP, MOUNT_BASE)))) / 150, 0, 1);
    const top = side < 0 ? SEAM_TOP : RIGHT_TOP;
    const dither = (x, y, f) => f * 16 > BAYER[(y & 3) * 4 + (Math.round(x) & 3)] + 0.5;
    if (ctx.canvas.smooth) {
      // Smooth: the stone lightens toward the pass, and the pass's light
      // lies on the faces toward it, strongest low down, as gradients.
      const warmAt = (u) => {
        const v = clamp(u, 0, 1) * PASS_WARM.length;
        if (v < 1) return rgba(PASS_WARM[0], v);
        const k = Math.min(PASS_WARM.length - 2, Math.floor(v - 1));
        return mix(PASS_WARM[k], PASS_WARM[k + 1], clamp(v - 1 - k, 0, 1));
      };
      for (let y = 0; y < MOUNT_BASE; y += 2) {
        const seamAt = foot + seamX(clamp(y, top, MOUNT_BASE));
        const span = width + 20, far = seamAt + side * span;
        const tone = ctx.createLinearGradient(seamAt, 0, far, 0);
        tone.addColorStop(0, STONE[3]);
        tone.addColorStop(90 / span, STONE[2]);
        tone.addColorStop(200 / span, STONE[1]);
        tone.addColorStop(1, STONE[1]);
        ctx.fillStyle = tone;
        ctx.fillRect(Math.min(seamAt, far), y, span, 2.1);
        const low = 0.12 + 0.88 * (y / MOUNT_BASE) ** 1.5;
        const end = seamAt + side * 84;
        const warm = ctx.createLinearGradient(seamAt, 0, end, 0);
        for (let k = 0; k <= 8; k++) warm.addColorStop(k / 8, warmAt((1 - k / 8) ** 1.6 * low));
        ctx.fillStyle = warm;
        ctx.fillRect(Math.min(seamAt, end), y, 84, 2.1);
      }
    }
    // Broad tone: lighter toward the pass, darker out on the far slope,
    // stepping in dithered bands.
    const BANDS = [[0, 3], [90, 2], [200, 1]];
    for (let y = 0; y < MOUNT_BASE && !ctx.canvas.smooth; y++) {
      const seamAt = foot + seamX(clamp(y, top, MOUNT_BASE));
      for (let d = 0; d < width + 20; d += 1) {
        const x = seamAt + side * (d + 1);
        if (x < -1 || x > width) break;
        let tone = BANDS[0][1];
        for (let k = 1; k < BANDS.length; k++) {
          const edge = BANDS[k][0];
          if (d >= edge + 10) tone = BANDS[k][1];
          else if (d >= edge - 10 && dither(x, y, (d - edge + 10) / 20)) tone = BANDS[k][1];
        }
        if (tone !== 1) rect(ctx, STONE[tone], x, y, 1, 1);
      }
    }
    // The light through the pass, in dithered bands on the faces toward it,
    // strongest low down where the sun is, fading up the mountain.
    for (let y = 0; y < MOUNT_BASE && !ctx.canvas.smooth; y++) {
      const seamAt = foot + seamX(clamp(y, top, MOUNT_BASE));
      const low = 0.12 + 0.88 * (y / MOUNT_BASE) ** 1.5;
      for (let d = 0; d < 84; d++) {
        const x = seamAt + side * (d + 1);
        if (x < 0 || x >= width) break;
        const band = (1 - d / 84) ** 1.6 * low * PASS_WARM.length;
        const k = Math.floor(band);
        const level = dither(x, y, band - k) ? k : k - 1;
        if (level >= 0) rect(ctx, PASS_WARM[Math.min(level, PASS_WARM.length - 1)], x, y, 1, 1);
      }
    }
    // Spurs running down from the crest: each fold has a face toward the
    // pass catching light and a face turned away in shadow, with a gully
    // between, so the mountain has folds instead of a flat side.
    const ridgeAt = (u) => {
      const i = Math.min(ridge.length - 2, Math.floor(u * (ridge.length - 1)));
      const f = u * (ridge.length - 1) - i;
      return [ridge[i][0] + (ridge[i + 1][0] - ridge[i][0]) * f, ridge[i][1] + (ridge[i + 1][1] - ridge[i][1]) * f];
    };
    for (let k = 0; k < 11; k++) {
      let [x, y] = ridgeAt((k + rand(0.15, 0.85)) / 11);
      const pts = [[x, y]];
      const drift = rand(0.25, 0.7);
      while (y < MOUNT_BASE + 4) {
        y += rand(3, 6);
        x += side * drift * rand(0.2, 1.8) + rand(-1.2, 1.2);
        pts.push([x, y]);
      }
      const w = rand(6, 16);
      const near = toPass(pts[0][0], pts[0][1]);
      const shadow = near > 0.55 ? "#2e1a34" : STONE[near > 0.3 ? 1 : 0];
      polygon(ctx, shadow, [...pts.flat(), ...[...pts].reverse().flatMap(([px, py], i) => [px + side * w * (0.4 + (i / pts.length) * 0.8), py])]);
      for (let i = 1; i < pts.length; i++) {
        const lit = toPass(pts[i][0], pts[i][1]) * (0.3 + 0.7 * pts[i][1] / MOUNT_BASE);
        if (lit > 0.2 || i % 2) {
          line(ctx, lit > 0.5 ? "#c87060" : lit > 0.3 ? "#7a4256" : STONE[3], pts[i - 1][0] - side, pts[i - 1][1], pts[i][0] - side, pts[i][1]);
        }
        if (i % 3 === 0) line(ctx, STONE[0], pts[i][0] + side * 2, pts[i][1], pts[i][0] + side * (2 + rand(2, 6)), pts[i][1] + 0.3, 0.6);
      }
    }
    // Scree streaks running down the slopes.
    for (let i = 0; i < 160; i++) {
      const x = rand(0, width);
      const y = rand(20, MOUNT_BASE);
      const length = rand(3, 8);
      line(ctx, i % 3 ? STONE[0] : STONE[4], x, y, x + side * length * 0.5, y + length);
    }
    // Scars where they've ground against each other, just inside the seam.
    for (let i = 0; i < 30; i++) {
      const y = rand(RIGHT_TOP + 4, MOUNT_BASE - 8);
      const x = foot + seamX(y) + side * rand(3, 30);
      line(ctx, i % 3 ? "#8a4a5a" : "#f0a070", x, y, x + side * rand(3, 9), y + rand(-2, 2));
    }
    // Scree piled at the foot.
    for (let i = 0; i < 60; i++) {
      const x = rand(0, width);
      const y = MOUNT_BASE - rand(0, 14);
      const r = rand(1.5, 4);
      oval(ctx, STONE[0], x, y + 1, r + 1, r * 0.6);
      oval(ctx, STONE[3], x, y, r, r * 0.6);
      oval(ctx, toPass(x, y) > 0.6 ? "#c87060" : "#5a3a66", x - r * 0.3, y - r * 0.45, r * 0.4, r * 0.18);
    }
    ctx.restore();
    // Moonlight along the summit ridge, two pixels deep.
    for (let i = 1; i < ridge.length; i++) {
      line(ctx, "#8a6a9a", ...ridge[i - 1], ...ridge[i]);
      line(ctx, "#4a3058", ridge[i - 1][0], ridge[i - 1][1] + 1, ridge[i][0], ridge[i][1] + 1);
    }
    // The rim of the face toward the pass burns in its light, fading down.
    const rim = ctx.createLinearGradient(0, seam[0][1], 0, MOUNT_BASE);
    rim.addColorStop(0, "#ffd8b0");
    rim.addColorStop(0.4, "#f0a070");
    rim.addColorStop(1, "rgba(240,160,112,0)");
    for (const [width, alpha] of [[4, 0.25], [0.9, 1]]) {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = rim;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.beginPath();
      seam.forEach(([x, y], k) => (k ? ctx.lineTo(x + (side < 0 ? -0.5 : 0.5), y) : ctx.moveTo(x + (side < 0 ? -0.5 : 0.5), y)));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const [sx, sy] = side < 0 ? ridge[13] : ridge[2];
    glow(ctx, sx + 1, sy + 1.4, 3, "#ffe8d0", 0.8);
  });
}

function arrow(ctx, x, y, dir) {
  // A reed shaft, an obsidian head, fletching of white and red feathers.
  ctx.strokeStyle = "#6a4428";
  ctx.lineWidth = 0.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y + 0.5);
  ctx.lineTo(x - dir * 12, y + 0.5);
  ctx.stroke();
  ctx.fillStyle = "#0c0a14";
  ctx.beginPath();
  ctx.moveTo(x + dir * 2.8, y + 0.5);
  ctx.lineTo(x - dir * 0.4, y - 0.9);
  ctx.lineTo(x - dir * 0.4, y + 1.9);
  ctx.closePath();
  ctx.fill();
  for (const [dy, color] of [[-1, "#e8dcc4"], [2, "#b23a2e"]]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - dir * 9.5, y + 0.5);
    ctx.quadraticCurveTo(x - dir * 11.5, y + 0.5 + dy * 0.5, x - dir * 13.6, y + 0.5 + dy * 0.9);
    ctx.lineTo(x - dir * 12.4, y + 0.5);
    ctx.closePath();
    ctx.fill();
  }
}

// Icons for the words the wind carries in the fifth level: the crops of the milpa.
function cropIcon(ctx, item, x, y) {
  if (item === "corn") {
    leaf(ctx, "#8f9a5a", x - 1, y + 4, 6, 1.4, -Math.PI * 0.62);
    ctx.fillStyle = vgrad(ctx, y - 4, y + 4, [[0, "#ffe08a"], [1, "#e0a030"]]);
    ctx.beginPath();
    ctx.ellipse(x, y, 2, 4, 0, 0, tau);
    ctx.fill();
    ctx.fillStyle = "rgba(160,110,30,0.45)";
    for (let k = -2; k <= 2; k++) for (const dx of [-0.7, 0.7]) {
      ctx.beginPath();
      ctx.arc(x + dx, y + k * 1.3, 0.35, 0, tau);
      ctx.fill();
    }
  } else if (item === "bean") {
    ctx.strokeStyle = "#5f8f4a";
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 3);
    ctx.quadraticCurveTo(x, y - 4.4, x + 4, y - 3);
    ctx.stroke();
    for (const [bx, by] of [[x - 2, y], [x + 2, y + 1]]) {
      ctx.fillStyle = "#7a2e40";
      ctx.beginPath();
      ctx.ellipse(bx, by, 2, 1.5, 0.3, 0, tau);
      ctx.fill();
      ctx.fillStyle = "rgba(255,200,210,0.45)";
      ctx.beginPath();
      ctx.ellipse(bx - 0.6, by - 0.5, 0.7, 0.35, 0.3, 0, tau);
      ctx.fill();
    }
  } else if (item === "squash") {
    ctx.fillStyle = vgrad(ctx, y - 2, y + 4, [[0, "#f6b44a"], [1, "#c86a1a"]]);
    ctx.beginPath();
    ctx.ellipse(x, y + 1, 4, 3, 0, 0, tau);
    ctx.fill();
    ctx.strokeStyle = "rgba(140,70,20,0.5)";
    ctx.lineWidth = 0.35;
    for (const dx of [-1.6, 0, 1.6]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * 0.4, y + 1, Math.abs(dx) + 0.6, 2.8, 0, -Math.PI / 2, Math.PI / 2, dx < 0);
      ctx.stroke();
    }
    ctx.strokeStyle = "#5f8f4a";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y - 1.6);
    ctx.quadraticCurveTo(x + 0.4, y - 3, x + 1.2, y - 3.8);
    ctx.stroke();
  } else {
    ctx.fillStyle = vgrad(ctx, y - 4, y + 4, [[0, "#ff4a3a"], [1, "#b01818"]]);
    ctx.beginPath();
    ctx.moveTo(x - 1.2, y - 3.6);
    ctx.quadraticCurveTo(x + 2.4, y - 3.2, x + 1.2, y + 1);
    ctx.quadraticCurveTo(x + 0.4, y + 3.6, x - 1, y + 4.4);
    ctx.quadraticCurveTo(x - 0.2, y + 1.4, x - 1.4, y - 1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#5f8f4a";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x - 1, y - 3.6);
    ctx.quadraticCurveTo(x - 0.6, y - 5, x + 0.6, y - 5.4);
    ctx.stroke();
  }
}

// What the pass looks out on, baked once: the sun going down between far
// ridges rimmed in its light, mist in the hollows, and a few of the dead
// walking toward it. Drawn behind the mountains, so only the gap shows it.
const VISTA_W = 220;
function vistaSprite() {
  return surface(VISTA_W, MOUNT_BASE, (ctx) => {
    const rand = randomSeed(52061);
    const cx = VISTA_W / 2;
    // The glow around the sun, in soft steps (one soft glow, smooth).
    if (ctx.canvas.smooth) {
      glow(ctx, cx, 222, 96, "#f0a070", 0.55, 77);
    } else {
      for (const [r, alpha] of [[90, 0.1], [64, 0.12], [44, 0.16]]) {
        ctx.globalAlpha = alpha;
        oval(ctx, "#f0a070", cx, 222, r, r * 0.8);
      }
      ctx.globalAlpha = 1;
    }
    for (const [r, color] of [[17, "#e8865a"], [14, "#f6aa6e"], [11, "#ffc890"], [7, "#ffe2b8"]]) oval(ctx, color, cx, 220, r, r);
    const layers = [
      { base: 230, amp: 12, body: "#7a3e56", rim: "#ffc890" },
      { base: 238, amp: 8, body: "#55304c", rim: "#f0a070" },
      { base: 246, amp: 6, body: "#341c38", rim: "#b8606a" },
    ];
    for (const layer of layers) {
      let y = layer.base - rand(0, layer.amp);
      let prev = y;
      for (let x = 0; x < VISTA_W; x++) {
        y = clamp(y + rand(-1.4, 1.4), layer.base - layer.amp, layer.base);
        const ry = Math.round(y);
        rect(ctx, layer.body, x, ry, 1, MOUNT_BASE - ry);
        if (ry <= prev) rect(ctx, layer.rim, x, ry, 1, 1);
        prev = ry;
      }
      ctx.globalAlpha = 0.25;
      rect(ctx, "#f6aa6e", 0, layer.base + 2, VISTA_W, 2);
      ctx.globalAlpha = 1;
    }
    // The dead walking out toward the light, small and pale.
    for (const [x, y] of [[cx - 30, 246], [cx - 22, 247], [cx - 9, 245], [cx + 14, 246], [cx + 26, 248]]) {
      rect(ctx, "#ffe2b8", x, y - 4, 1, 1);
      rect(ctx, "#e8b8a0", x - 1, y - 3, 3, 3);
    }
  });
}

// The light that spills from the pass onto the meadow and road, dithered,
// widening toward the viewer.
function shaftSprite() {
  const w = OPEN * 2 + 120;
  return surface(w, 60, (ctx) => {
    for (let y = 0; y < 60; y++) {
      const u = y / 60;
      const half = OPEN * 0.8 + u * 60;
      const light = ctx.createLinearGradient(w / 2 - half, 0, w / 2 + half, 0);
      light.addColorStop(0, "rgba(246,170,110,0)");
      light.addColorStop(0.5, `rgba(255,200,144,${(0.32 * (1 - u) ** 0.9).toFixed(3)})`);
      light.addColorStop(1, "rgba(246,170,110,0)");
      ctx.fillStyle = light;
      ctx.fillRect(w / 2 - half, y, half * 2, 1);
    }
  });
}

// A soul hanging from the long line by two pins, a cut-paper hem, its face
// turned to the road, rippling in the wind that blows the crops along.
function hangingSoul(ctx, x, top, t, i) {
  const color = i % 3 === 0 ? "#d9c6ff" : "#e8f2f0";
  const sway = (r) => Math.sin(t * 2.6 + i * 1.3 - r * 0.35) * r * 0.22 + r * 0.12;
  const narrow = (r) => (r > 8 ? (r - 8) * 0.5 : 0);
  const cloth = new Path2D();
  cloth.moveTo(x - 3.4 + sway(0), top);
  for (let r = 1; r <= 10; r++) cloth.lineTo(x - 3.4 + sway(r) + narrow(r), top + r);
  for (let k = 0; k < 4; k++) {
    const hx = x - 3.4 + sway(10) + narrow(10) + k * 1.7;
    cloth.quadraticCurveTo(hx + 0.85, top + 12, hx + 1.7, top + 10);
  }
  for (let r = 10; r >= 0; r--) cloth.lineTo(x + 3.4 + sway(r) - narrow(r), top + r);
  cloth.closePath();
  const fill = ctx.createLinearGradient(0, top, 0, top + 12);
  fill.addColorStop(0, `${color}d0`);
  fill.addColorStop(1, `${color}80`);
  ctx.fillStyle = fill;
  ctx.fill(cloth);
  // Its face, turned to the road.
  const face = Math.sin(t * 2.6 + i * 1.3 - 1.4) * 0.9 + 0.5 + sway(5);
  ctx.fillStyle = "rgba(58,42,58,0.85)";
  for (const dx of [-1.4, 1.4]) {
    ctx.beginPath();
    ctx.ellipse(x + dx + face, top + 4.8, 0.55, 0.95, 0, 0, tau);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(x + face, top + 7.4, 0.5, 0.6, 0, 0, tau);
  ctx.fill();
  // The two pins.
  ctx.fillStyle = "#6a5040";
  for (const dx of [-3, 3]) {
    ctx.beginPath();
    ctx.ellipse(x + dx, top - 0.2, 0.5, 1, 0, 0, tau);
    ctx.fill();
  }
}

// A far archer of the dead on a mesa top: a skull, a dark body and a bow
// that comes up at the drum and looses with the volley.
function archer(ctx, x, y, dir, phase, amount, warn, t, i) {
  const pull = phase === "danger" ? 1 : phase === "warn" ? Math.min(1, warn * 1.6) : 0;
  ctx.fillStyle = "#1a0605";
  ctx.beginPath();
  ctx.moveTo(x - 1.1, y - 6);
  ctx.quadraticCurveTo(x, y - 6.8, x + 1.1, y - 6);
  ctx.lineTo(x + 0.9, y - 1.6);
  ctx.lineTo(x - 0.9, y - 1.6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#1a0605";
  ctx.lineWidth = 0.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 0.5, y - 1.8);
  ctx.lineTo(x - 0.9, y);
  ctx.moveTo(x + 0.5, y - 1.8);
  ctx.lineTo(x + 0.9, y);
  ctx.stroke();
  ctx.fillStyle = "#d8c8a8";
  ctx.beginPath();
  ctx.arc(x, y - 7.6, 1.1, 0, tau);
  ctx.fill();
  const bx = x + dir * 2.2, by = y - 5 - pull * 2;
  ctx.strokeStyle = "#3a1a10";
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  if (pull > 0.2) {
    ctx.moveTo(x, y - 5);
    ctx.lineTo(bx, by);
    ctx.moveTo(bx, by - 3);
    ctx.quadraticCurveTo(bx + dir * 1.6, by, bx, by + 3);
  } else {
    ctx.moveTo(x + dir * 0.8, y - 5.4);
    ctx.quadraticCurveTo(x + dir * 2.2, y - 3.4, x + dir * 1.6, y - 1.2);
  }
  ctx.stroke();
  if (phase === "danger" && amount > 0.5 && (Math.floor(t * 6) + i) % 4 === 0) {
    ctx.fillStyle = "rgba(255,213,138,0.9)";
    ctx.beginPath();
    ctx.arc(bx + dir * 2, by, 0.6, 0, tau);
    ctx.fill();
  }
}

// The drummer of the dead behind his teponaztli, beating the warning.
function drummer(ctx, x, t, beating) {
  const base = 252;
  const sway = Math.sin(t * 1.2) * 0.8;
  // Body: a dark torso with its ribs and spine showing, a red loincloth.
  ctx.fillStyle = "#2a120c";
  ctx.beginPath();
  ctx.moveTo(x - 1.6, base - 16);
  ctx.quadraticCurveTo(x + 0.5, base - 17, x + 2.4, base - 16);
  ctx.lineTo(x + 1.8, base - 6.5);
  ctx.lineTo(x - 1.2, base - 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#e8dcc4";
  ctx.lineCap = "round";
  ctx.lineWidth = 0.55;
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    ctx.moveTo(x - 1.6, base - 14.6 + k * 2);
    ctx.quadraticCurveTo(x + 0.5, base - 13.6 + k * 2, x + 2.6, base - 14.6 + k * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x + 0.5, base - 16);
  ctx.lineTo(x + 0.5, base - 7.4);
  ctx.stroke();
  ctx.fillStyle = "#b23a2e";
  ctx.beginPath();
  ctx.moveTo(x - 2, base - 7);
  ctx.lineTo(x + 3, base - 7);
  ctx.lineTo(x + 1.8, base - 3.6);
  ctx.lineTo(x - 0.8, base - 3.6);
  ctx.closePath();
  ctx.fill();
  // Skull with a red band and a single feather.
  ctx.fillStyle = "#f1e8d6";
  ctx.beginPath();
  ctx.ellipse(x + 0.5 + sway, base - 19.6, 2.6, 2.5, 0, 0, tau);
  ctx.fill();
  ctx.fillStyle = "#1a0805";
  for (const dx of [-0.6, 1.6]) {
    ctx.beginPath();
    ctx.ellipse(x + dx + sway, base - 19.4, 0.55, 0.7, 0, 0, tau);
    ctx.fill();
  }
  ctx.strokeStyle = "#b23a2e";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(x + 0.5 + sway, base - 19.6, 2.5, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  leaf(ctx, "#3ba39a", x + 2.6 + sway, base - 21.6, 5, 0.9, -Math.PI / 2 + 0.5);
  // Arms with mallets: up and down in turn while he beats.
  for (const side of [-1, 1]) {
    const hit = beating ? Math.max(0, Math.sin(t * 18 + (side > 0 ? Math.PI : 0))) : 0.2;
    const hx = x + 0.5 + side * 5, hy = base - 6 - hit * 6;
    ctx.strokeStyle = "#e8dcc4";
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(x + 0.5 + side, base - 14);
    ctx.quadraticCurveTo(x + 0.5 + side * 4, base - 12, hx, hy);
    ctx.stroke();
    ctx.strokeStyle = "#5a2a18";
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + side, hy - 3);
    ctx.stroke();
    ctx.fillStyle = "#e8dcc4";
    ctx.beginPath();
    ctx.arc(hx + side, hy - 3.4, 1, 0, tau);
    ctx.fill();
    if (beating && hit < 0.15) glow(ctx, hx, base - 0.6, 3, "#ffd58a", 0.8, 1.2);
  }
}

export function createLevelWorld(level) {
  const id = level.id;
  const p = LEVEL_PALETTES[id];
  // The level's layers are painted smooth at the screen's detail the first
  // time they are drawn (the old pixel painters, baked fine with
  // `bakeSmooth`), and again only if the screen gets finer.
  let sky, far, lane, reeds, front;
  let baked = 0;
  function ensure(ctx) {
    const res = clamp(Math.min(ctx.canvas.res || 2, LEVEL_RES), 2, LEVEL_RES);
    if (sky && res <= baked + 0.25) return;
    baked = res;
    bakeSmooth(res, () => {
      sky = band(W, 0, 262, (c) => paintSky(c, id, p), Math.min(res, 2.5));
      far = surface(W, H, (c) => paintFar(c, id, p));
      lane = surface(W, H, (c) => paintLane(c, level, p));
      reeds = band(900, 312, H, (c) => paintReeds(c, p));
      front = band(FRONT_W, 280, H, (c) => paintFront(c, id), Math.max(1, res * 0.5));
      if (id === "tepeme") {
        mountains = [mountainSprite(-1), mountainSprite(1)];
        vista = vistaSprite();
        shaft = shaftSprite();
      }
    });
  }
  const flame = glowSprite(6, "255,190,90", 0.6);
  // Grass at the road's front edge, in front of the dog, parting as he goes.
  const tufts = createSmoothTufts(W, 5150 + id.length, {
    colors: [p.meadow[1], shade(p.meadow[1], p.hi, 0.3), shade(p.meadow[1], p.hi, 0.5), shade(p.meadow[1], p.hi, 0.7)],
    flowers: { itzehecayan: ["#ffffff", "#c8d4de"], iztepetl: ["#b9a6ff", "#ffffff"], teocoyocualoyan: ["#e8559a", "#f2c14e"] }[id]
      ?? ["#f49b2a", "#ffcc4d"],
    y: 297, spread: 1.5, count: 120, low: 3, high: 7,
  });
  // Each level's key light: sun rays, a beam, pools on the road, a beacon.
  const candlePool = poolSprite(30, 5, "255,196,120", 0.5);
  const moonPool = poolSprite(36, 6, id === "teocoyocualoyan" ? "190,240,200" : "205,195,255", 0.45);
  const fogLamp = id === "apochcalolca" ? glowSprite(46, "255,200,130", 0.4) : null;
  const archGlow = id === "chicunamictlan" ? glowSprite(64, "255,190,110", 0.35) : null;
  // A soft glow of the sun spread over the sky and far shapes (no hard
  // beams: their straight edges read as triangles on a narrow screen):
  // [sprite, sky x, y, width, height].
  const sunGlow = {
    itzehecayan: [poolSprite(150, 60, "255,255,255", 0.32), 168, 70, 700, 260],
    timiminaloyan: [poolSprite(150, 44, "255,150,90", 0.45), 176, 206, 900, 170],
    paniecatacoyan: [poolSprite(150, 44, "255,214,160", 0.42), 210, 244, 900, 190],
  }[id] ?? null;

  // Light laid on the road, in world coordinates.
  function drawLaneLight(ctx, t, camera, farShift) {
    if (id === "iztepetl") {
      // The mountain's mirror throws the moon down onto the glass field.
      const top = 212 + farShift + camera;
      const foot = 350;
      const beam = ctx.createLinearGradient(0, 96, 0, 292);
      beam.addColorStop(0, "rgba(220,210,255,0.05)");
      beam.addColorStop(0.6, "rgba(205,195,255,0.16)");
      beam.addColorStop(1, "rgba(205,195,255,0.26)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(top - 5, 96);
      ctx.lineTo(top + 7, 96);
      ctx.lineTo(foot + 30, 292);
      ctx.lineTo(foot - 30, 292);
      ctx.closePath();
      ctx.fill();
      lay(ctx, moonPool, foot - 36, 280, 0.9);
      for (let i = 0; i < many(12); i++) {
        const gx = foot + Math.sin(i * 2.7) * 26;
        const gy = 272 + (i * 7) % 20;
        if (Math.sin(t * 3 + i * 1.9) > 0.55) rect(ctx, "#ffffff", gx, gy, 1, 1);
      }
    } else if (id === "teocoyocualoyan") {
      // Moonlight comes down through the canopy onto the path.
      for (const [i, x] of [140, 330, 520].entries()) {
        const sway = Math.sin(t * 0.3 + i) * 3;
        const beam = ctx.createLinearGradient(0, 40, 0, 292);
        beam.addColorStop(0, "rgba(190,240,200,0)");
        beam.addColorStop(0.5, "rgba(190,240,200,0.08)");
        beam.addColorStop(1, "rgba(190,240,200,0.18)");
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(x - 46 + sway, 40);
        ctx.lineTo(x - 30 + sway, 40);
        ctx.lineTo(x + 16, 292);
        ctx.lineTo(x - 16, 292);
        ctx.closePath();
        ctx.fill();
        lay(ctx, moonPool, x - 36, 282, 0.75 + Math.sin(t * 0.5 + i) * 0.1);
        for (let k = 0; k < many(5); k++) {
          const u = frac(t * 0.02 + k * 0.31 + i * 0.17);
          ctx.globalAlpha = Math.sin(u * Math.PI) * 0.7;
          rect(ctx, "#d8ffe0", x - 38 + u * 46 + Math.sin(t + k) * 3, 50 + u * 230, 1, 1);
        }
        ctx.globalAlpha = 1;
      }
    } else if (id === "chicunamictlan") {
      // Her arch of marigolds glows like a hearth, and candlelight pools on
      // the road at its foot.
      stamp(ctx, archGlow, ARCH.x, ARCH.cy - 14, 0.8 + Math.sin(t * 0.9) * 0.1);
      for (const side of [-1, 1]) {
        lay(ctx, candlePool, ARCH.x + side * 54 - 30, 263, 1);
      }
      lay(ctx, candlePool, ARCH.x - 30, 279, 1, 60, 12);
    }
  }

  const smokeTint = id === "iztepetl" ? ["#1c1836", "#3a3466"] : ["#b8b6d0", "#e8e6f4"];
  const soul = glowSprite(5, "150,245,225", 0.7);
  const ember = glowSprite(10, "255,200,110", 0.5);
  const fogHole = document.createElement("canvas");
  const fogCtx = fogHole.getContext("2d");
  const prints = [];
  const reflectionStrip = document.createElement("canvas");
  reflectionStrip.height = 54;
  let view = null;
  // The clash: the two mountains, how far apart they show, and what flies
  // when they meet (sparks on the seam, rocks onto the road, a wall of dust).
  let mountains = null;
  const passGlow = id === "tepeme" ? glowSprite(46, "246,170,110", 0.5) : null;
  let vista = null;
  let shaft = null;
  let passShown = { gx: 0, half: 0 };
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
    blit(ctx, sprite, Math.round(x - sprite.w / 2), Math.round(y - sprite.h / 2));
    ctx.globalAlpha = 1;
  };
  // Where the dead hang along the line, clear of the trees that hold it.
  const soulSpots = [];
  for (let x = FLAG_POLES[0] + 12; x < W - 4; x += 26) {
    if (FLAG_POLES.every((pole) => Math.abs(pole - x) > 8)) soulSpots.push(x);
  }
  // Where the obsidian cracked under a running dog.
  let crackX = null;
  let crackPounce = 0;

  // Smoke curling up and drifting east: from the obsidian summit, from
  // the copal censer.
  function smoke(ctx, x, y, t, count, rise, drift, size) {
    for (let i = 0; i < count; i++) {
      const u = frac(t * 0.1 + i / count);
      const px = x + Math.sin(t * 0.7 + i * 2.1) * 2 * u + u * drift;
      const py = y - u * rise;
      const alpha = Math.sin(u * Math.PI) * 0.45;
      glow(ctx, px, py, size * (1 + u * 1.6), smokeTint[0], alpha, size * (0.8 + u));
      glow(ctx, px - 1, py - size * 0.3, size * (0.6 + u), smokeTint[1], alpha * 0.8, size * (0.5 + u * 0.6));
    }
  }

  // Things that move in the far layer, at its parallax.
  function drawFarLife(ctx, farShift, t) {
    if (id === "iztepetl") {
      // The mountain smokes like the mirror of the old god, and its own
      // mirror catches a passing glint.
      smoke(ctx, 206 + farShift, 48, t, many(9), 60, 40, 4);
      const glint = frac(t * 0.08);
      if (glint < 0.25) {
        const u = glint / 0.25;
        glow(ctx, 202 + farShift + u * 22 - 1.5, 86 + u * 18 + 2, 4, "#ffffff", Math.sin(u * Math.PI) * 0.8, 2);
      }
    } else if (id === "paniecatacoyan") {
      for (let i = 0; i < many(soulSpots.length); i++) {
        const x = soulSpots[i];
        hangingSoul(ctx, x + farShift, flagLineY(x) + 1, t, i);
      }
    } else if (id === "timiminaloyan") {
      const live = view && now - view.clock < 0.25;
      const phase = live ? view.state.phase : "calm";
      const amount = live ? view.state.amount : 0;
      const warn = live ? view.state.warn : 0;
      const squads = [[MESAS[0], [30, 56, 82, 108], 1], [MESAS[1], [210, 250], 1], [MESAS[2], [344, 376, 408, 440, 472], -1]];
      let i = 0;
      for (const [mesa, xs, dir] of squads) {
        for (const ax of xs) archer(ctx, ax + farShift, 246 - mesa.h, dir, phase, amount, warn, t, i++);
      }
    } else if (id === "chicunamictlan") {
      for (const [bx, by] of TEMPLE.braziers) {
        stamp(ctx, flame, bx + farShift, by - 2, 0.55 + Math.sin(t * 7 + bx) * 0.2);
        smoothFlame(ctx, bx + farShift, by - 1, 2.6 + Math.sin(t * 11 + bx) * 0.5, 0.9);
      }
      // The spiral's light lies on the lake in a broken path.
      for (let y = TEMPLE.foot + 2; y < TEMPLE.foot + 24; y += 2) {
        const w = 2 + ((y - TEMPLE.foot) / 22) * 8 + Math.sin(t * 2 + y) * 2;
        ctx.globalAlpha = 0.5 - (y - TEMPLE.foot) / 60;
        const lx = 210 + farShift - w / 2 + Math.sin(t * 1.3 + y * 0.7) * 2;
        ctx.strokeStyle = y % 4 ? "#fff6d8" : "#7ff5e0";
        ctx.lineWidth = 0.7;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(lx, y + 0.5);
        ctx.lineTo(lx + w, y + 0.5);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // The dead walking the causeway out to the temple.
      for (let i = 0; i < 5; i++) {
        const u = frac(t * 0.015 + i / 5);
        ctx.globalAlpha = Math.sin(u * Math.PI) * 0.9;
        glow(ctx, 122.5 + u * 66 + farShift, TEMPLE.foot + 10.5, 2.4, "#d4fff6", 0.5);
        oval(ctx, "#e8fffa", 122.2 + u * 66 + farShift, TEMPLE.foot + 10.6, 0.5, 1);
      }
      ctx.globalAlpha = 1;
    }
  }

  // Things that move on the road, in world coordinates.
  function drawLaneLife(ctx, t) {
    if (id === "timiminaloyan") {
      const live = view && now - view.clock < 0.25;
      drummer(ctx, DRUM_X, t, live && view.state.phase === "warn");
    } else if (id === "apochcalolca") {
      // Her rebozo, tied into a cradle, still swinging from the tree.
      const ax = CRADLE.x - 4;
      const ay = CRADLE.y - 6;
      const swing = Math.sin(t * 0.9) * 0.1;
      const cx = ax + Math.sin(swing) * 30;
      const cy = ay + Math.cos(swing) * 30;
      ctx.strokeStyle = "#5a5866";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(cx - 7, cy - 2);
      ctx.moveTo(ax, ay);
      ctx.lineTo(cx + 7, cy - 2);
      ctx.stroke();
      const sling = new Path2D();
      sling.moveTo(cx - 9, cy - 2);
      sling.quadraticCurveTo(cx, cy + 9, cx + 9, cy - 2);
      sling.quadraticCurveTo(cx, cy, cx - 9, cy - 2);
      ctx.fillStyle = vgrad(ctx, cy - 2, cy + 4, [[0, "#8a9ab0"], [1, "#4a5a7a"]]);
      ctx.fill(sling);
      ctx.save();
      ctx.clip(sling);
      ctx.strokeStyle = "rgba(200,210,226,0.45)";
      ctx.lineWidth = 0.4;
      for (let k = -6; k <= 6; k += 3) {
        ctx.beginPath();
        ctx.moveTo(cx + k, cy - 2);
        ctx.lineTo(cx + k * 0.8, cy + 5);
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = "#a8b4c8";
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy - 2);
      ctx.quadraticCurveTo(cx, cy, cx + 9, cy - 2);
      ctx.stroke();
      for (const end of [-1, 1]) leaf(ctx, "#5a6a8a", cx + end * 9, cy - 1.6, 3.4, 0.8, Math.PI / 2 - end * 0.5);
      // A candle someone left burning beneath it.
      const kx = CRADLE.x + 12;
      oval(ctx, "#8a6a4a", kx + 0.5, 267, 2.6, 0.9);
      ctx.fillStyle = vgrad(ctx, 259, 266, [[0, "#f4ead8"], [1, "#c9bca2"]]);
      ctx.fillRect(kx - 1, 259, 3, 7);
      smoothFlame(ctx, kx + 0.5, 259.2, 3 + Math.sin(t * 9) * 0.4, 0.9);
    } else if (id === "chicunamictlan") {
      for (const [cx, base, h] of CANDLES) {
        const flicker = 0.6 + 0.4 * Math.sin(t * 9 + cx * 1.7);
        stamp(ctx, flame, cx, base - h - 2, flicker * 0.55);
        smoothFlame(ctx, cx, base - h - 0.6, 2 + flicker * 1.2, 0.7);
      }
      for (const [i, [x, y]] of RESTING.entries()) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 0.8 + i * 2.1);
        stamp(ctx, soul, x, y - 4, pulse * 0.5);
        stamp(ctx, flame, x + 4, y - 5, 0.3 + 0.15 * Math.sin(t * 8 + i));
      }
      smoke(ctx, CENSER.x, CENSER.y, t, many(7), 46, 14, 2.5);
      // Her arch breathes a little light.
      stamp(ctx, flame, ARCH.x, ARCH.cy - ARCH.ry - 4, 0.35 + Math.sin(t * 1.3) * 0.1);
    } else if (id === "iztepetl" && crackX !== null && crackPounce > 0.02) {
      // The glass cracks under a dog who ran: a star of fractures.
      const grow = Math.min(1, (1 - crackPounce) * 5);
      ctx.globalAlpha = crackPounce;
      for (let k = 0; k < 7; k++) {
        const a = Math.PI + (k / 6) * Math.PI + Math.sin(k * 3.1) * 0.2;
        const length = (5 + (k % 3) * 4) * grow;
        line(ctx, k % 2 ? "#b9a6ff" : "#e6dcff", crackX, 287, crackX + Math.cos(a) * length * 1.6, 287 + Math.sin(a) * length * 0.5, 0.6);
        glow(ctx, crackX + Math.cos(a) * length * 1.6, 287 + Math.sin(a) * length * 0.5, 2, "#ffffff", 0.7);
      }
      ctx.globalAlpha = 1;
    }
  }

  function footstep(x, farFoot, now) {
    prints.push({ x, y: farFoot ? -1 : 0, born: now });
    if (prints.length > 36) prints.shift();
  }

  // Where the seam is on screen: the mountains are at MOUNT parallax, lined
  // up with the pass for the camera that has the dog in its middle.
  function seamAnchor(ctx, camera) {
    const spec = level.trial;
    const mid = (spec.from + spec.to) / 2;
    const width = viewW(ctx);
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
    passShown = { gx, half };
    if (half > 0) {
      // The sun going down beyond the pass, and its glow.
      blit(ctx, vista, Math.round(gx + seamX(230) - VISTA_W / 2), 0);
      stamp(ctx, passGlow, gx + seamX(238), 232, Math.min(1, half / OPEN) * 0.8);
    }
    const [west, east] = mountains;
    blit(ctx, west, gx - half - LEFT_FOOT - tremble, 0);
    blit(ctx, east, gx + half - RIGHT_FOOT + tremble, 0);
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
      const seam = [];
      for (let y = RIGHT_TOP; y < 250; y += 2) seam.push([gx + seamX(y), y]);
      for (const [width, color] of [[7, "rgba(255,204,77,0.35)"], [2.2, "#fff6dc"]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.beginPath();
        seam.forEach(([sx, sy], k) => (k ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy)));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (let y = RIGHT_TOP + 10; y < 250; y += 48) stamp(ctx, ember, gx + seamX(y), y, 1 - age / 0.32);
    }
    for (const spark of sparks) {
      const t = now - spark.born;
      if (t < 0 || t > spark.life) continue;
      ctx.globalAlpha = 1 - t / spark.life;
      const sx = gx + spark.x + spark.vx * t, sy = spark.y + spark.vy * t + 170 * t * t;
      ctx.strokeStyle = spark.color;
      ctx.lineWidth = 0.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - spark.vx * 0.02, sy - (spark.vy + 340 * t) * 0.02);
      ctx.stroke();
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
      oval(ctx, p.hi, x - size * 0.35, y - size * 0.4, size * 0.35, size * 0.18);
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
    const red = Math.round(196 + heart * 59),
      green = Math.round(96 - heart * 70),
      blue = Math.round(122 - heart * 80);
    const x = playerX, y = GROUND - 46 - beat * 1.5;
    const heartPath = (s) => {
      const path = new Path2D();
      path.moveTo(x, y + 3.6 * s);
      path.bezierCurveTo(x - 1.6 * s, y + 2.2 * s, x - 4.6 * s, y + 0.4 * s, x - 4.6 * s, y - 1.6 * s);
      path.bezierCurveTo(x - 4.6 * s, y - 3.8 * s, x - 1.4 * s, y - 4.4 * s, x, y - 2.2 * s);
      path.bezierCurveTo(x + 1.4 * s, y - 4.4 * s, x + 4.6 * s, y - 3.8 * s, x + 4.6 * s, y - 1.6 * s);
      path.bezierCurveTo(x + 4.6 * s, y + 0.4 * s, x + 1.6 * s, y + 2.2 * s, x, y + 3.6 * s);
      return path;
    };
    const color = `rgb(${red},${green},${blue})`;
    if (beat > 0.25) {
      ctx.globalAlpha = heartShown * beat * 0.5;
      ctx.fillStyle = color;
      ctx.fill(heartPath(1.25));
    }
    ctx.globalAlpha = heartShown;
    const fill = ctx.createRadialGradient(x - 1.6, y - 2.2, 0.3, x, y, 5);
    fill.addColorStop(0, `rgb(${Math.min(255, red + 40)},${green + 60},${blue + 60})`);
    fill.addColorStop(1, color);
    ctx.fillStyle = fill;
    ctx.fill(heartPath(1));
    ctx.fillStyle = "rgba(255,214,222,0.9)";
    ctx.beginPath();
    ctx.ellipse(x - 2.4, y - 2, 0.8, 0.5, -0.6, 0, tau);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const drawBehindDog = (ctx, camera, t, playerX, facing, visit, clock = t) => {
    ensure(ctx);
    now = clock;
    blit(ctx, sky, -snap(ctx, camera * 0.1), 0);
    if (sunGlow) {
      // The sun's light spread through the air, behind the far shapes.
      const [sprite, sx, sy, w, h] = sunGlow;
      lay(ctx, sprite, sx - camera * 0.1 - w / 2, sy - h / 2, 1, w, h);
    }
    if (id === "chicunamictlan") {
      // The meeting of the rivers glows.
      stamp(ctx, ember, 210 - camera * 0.1, 96, 0.5 + Math.sin(t) * 0.2);
    }
    const farShift = -snap(ctx, camera * 0.25);
    blit(ctx, far, farShift, 0);
    if (stalk) drawJungleLife(ctx, farShift);
    drawFarLife(ctx, farShift, t);
    if (mountains) drawClash(ctx, camera);
    ctx.save();
    ctx.translate(-camera, 0);
    blit(ctx, lane, 0, 0);
    drawLaneLight(ctx, t, camera, farShift);
    if (shaft && passShown.half > 0) {
      // The pass's light falls across the meadow and the road.
      ctx.globalAlpha = Math.min(1, passShown.half / OPEN);
      blit(ctx, shaft, Math.round(passShown.gx + camera + seamX(250) - shaft.w / 2), 250);
      ctx.globalAlpha = 1;
      // Dust turning in the light.
      for (let i = 0; i < many(14); i++) {
        const u = frac(t * 0.03 + i * 0.618);
        const px = passShown.gx + camera + Math.sin(t * 0.5 + i * 2.3) * (passShown.half + u * 30);
        ctx.globalAlpha = Math.sin(u * Math.PI) * 0.8;
        rect(ctx, i % 3 ? "#ffe2b8" : "#ffffff", px, 300 - u * 80, 1, 1);
      }
      ctx.globalAlpha = 1;
    }
    drawLaneLife(ctx, t);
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
          // Each word rides in a small amate disc, so it reads at a glance.
          oval(ctx, "#5a3a22", x, y + 1, 6, 5);
          oval(ctx, "#f4ead8", x, y, 6, 5);
          oval(ctx, "#e6d6b8", x + 1, y + 2, 4, 2);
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
    ctx.restore();
  };

  const drawFront = (ctx, camera, t, playerX) => {
    tufts(ctx, camera, t, playerX);
    if (stalk) {
      // Vines hang in front, nearer than the road.
      for (const [i, vx] of [40, 170, 300, 430, 560, 700, 820].entries()) {
        const x = vx - camera * 1.2;
        const length = 40 + (i * 23) % 50;
        const at = (k) => x + Math.sin(k / 8 + i) * 2 + Math.sin(now * 0.6 + i + k / 14) * (k / length) * 3;
        ctx.strokeStyle = "#020805";
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        for (let k = 0; k <= length; k += 2) (k ? ctx.lineTo(at(k), k) : ctx.moveTo(at(k), k));
        ctx.stroke();
        for (let k = 4; k < length; k += 9) leaf(ctx, "#041208", at(k), k, 4.5, 1.6, k % 18 ? 0.5 : Math.PI - 0.5);
      }
      ctx.save();
      ctx.translate(-camera, 0);
      drawHeart(ctx, playerX);
      ctx.restore();
      // A racing heart reddens the edges of everything.
      const heart = heartNow();
      if (heart > 0.45) {
        const vw = viewW(ctx);
        const vh = viewH(ctx);
        const top = -ctx.getTransform().f / (ctx.canvas.res || 1);
        const edge = ctx.createRadialGradient(vw / 2, top + vh / 2, vh * 0.35, vw / 2, top + vh / 2, vw * 0.7);
        edge.addColorStop(0, "rgba(120,0,16,0)");
        edge.addColorStop(1, `rgba(120,0,16,${((heart - 0.45) * 0.75).toFixed(3)})`);
        ctx.fillStyle = edge;
        ctx.fillRect(0, top, vw, vh);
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
        rect(ctx, "#fff0c4", 0, -H, viewW(ctx), H * 3);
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
        else line(ctx, "#ffffff", x, y, x + 6 + strength * 14, y + 0.4, 0.6);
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
      const cx = viewW(ctx) / 2;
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
      const res = screen.res || 1;
      const vw = viewW(ctx);
      const vh = viewH(ctx);
      if (fogHole.width !== screen.width || fogHole.height !== screen.height) {
        fogHole.width = screen.width;
        fogHole.height = screen.height;
      }
      fogCtx.setTransform(res, 0, 0, res, 0, 0);
      const warmth = clamp(1 - view.distance / 320, 0, 1);
      const cx = playerX - camera;
      const cy = GROUND - 20 - (H - vh) * 0.7;
      fogCtx.globalCompositeOperation = "source-over";
      fogCtx.clearRect(0, 0, vw, vh);
      fogCtx.fillStyle = "#8a8896";
      fogCtx.globalAlpha = 0.93 - warmth * 0.35;
      fogCtx.fillRect(0, 0, vw, vh);
      fogCtx.globalAlpha = 1;
      fogCtx.globalCompositeOperation = "destination-out";
      const radius = 38 + warmth * 70 + Math.sin(t * 1.3) * 3;
      if (screen.smooth) {
        // A soft, wide clearing that thins gradually into the fog.
        fogCtx.save();
        fogCtx.translate(cx, cy);
        fogCtx.scale(1.35, 1);
        const hole = fogCtx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.15);
        hole.addColorStop(0, "rgba(0,0,0,0.95)");
        hole.addColorStop(0.35, "rgba(0,0,0,0.82)");
        hole.addColorStop(0.7, "rgba(0,0,0,0.35)");
        hole.addColorStop(1, "rgba(0,0,0,0)");
        fogCtx.fillStyle = hole;
        fogCtx.fillRect(-radius * 1.2, -radius * 1.2, radius * 2.4, radius * 2.4);
        fogCtx.restore();
      } else {
        const hole = fogCtx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        hole.addColorStop(0, "rgba(0,0,0,0.95)");
        hole.addColorStop(0.6, "rgba(0,0,0,0.6)");
        hole.addColorStop(1, "rgba(0,0,0,0)");
        fogCtx.fillStyle = hole;
        fogCtx.fillRect(0, 0, vw, vh);
      }
      // Wisps drifting through.
      fogCtx.globalCompositeOperation = "source-over";
      for (let i = 0; i < 10; i++) {
        const wx = frac(t * 0.01 + i * 0.13) * vw * 1.4 - 40, wy = (i * 37) % vh;
        if (screen.smooth) {
          fogCtx.save();
          fogCtx.translate(wx + 30, wy + 1.5);
          fogCtx.scale(1, 0.12);
          const wisp = fogCtx.createRadialGradient(0, 0, 0, 0, 0, 34);
          wisp.addColorStop(0, "rgba(200,198,212,0.22)");
          wisp.addColorStop(1, "rgba(200,198,212,0)");
          fogCtx.fillStyle = wisp;
          fogCtx.fillRect(-34, -34, 68, 68);
          fogCtx.restore();
          continue;
        }
        fogCtx.globalAlpha = 0.12;
        fogCtx.fillStyle = "#b8b6c4";
        fogCtx.fillRect(wx, wy, 60, 3);
      }
      fogCtx.globalAlpha = 1;
      ctx.save();
      ctx.translate(0, (H - vh) * 0.7);
      ctx.drawImage(fogHole, 0, 0, vw, vh);
      ctx.restore();
      // The candle under her cradle shines through the fog like a beacon.
      const flicker = 0.85 + Math.sin(t * 6.1) * 0.08 + Math.sin(t * 10.3) * 0.05;
      stamp(ctx, fogLamp, CRADLE.x + 12 - camera, 262, 0.75 * flicker);
      stamp(ctx, flame, CRADLE.x + 12 - camera, 262, flicker);
    }
  };

  const drawWater = (ctx, camera, t, top, playerX = 0) => {
    reflectSmooth(ctx, reflectionStrip, t, top, { speed: 1.4, alpha: 0.28 });
    ctx.save();
    ctx.translate(-camera, 0);
    for (let i = 0; i < 6; i++) {
      const x = W + 30 - frac(t * 0.01 + i * 0.17) * (W + 60);
      oval(ctx, "#d9771f", x, 318 + ((i * 13) % 34), 2, 1);
    }
    drawDeepPortal(ctx, UP_PORTAL.x, UP_PORTAL.y, t, clamp(1 - Math.abs(playerX - UP_PORTAL.x) / 60, 0, 1), 1);
    ctx.restore();
    blit(ctx, reeds, -snap(ctx, camera * 1.15), 0);
    blit(ctx, front, -snap(ctx, camera * 1.35), 0);
  };

  return {
    drawBehindDog, drawFront, drawWater, footstep,
    // The light that rims the dog here (none where he already reads).
    rimLight: {
      tepeme: "#f0a070", iztepetl: "#a89ae8", paniecatacoyan: "#f4c890", timiminaloyan: "#ffb347",
      teocoyocualoyan: "#9ad8a8", chicunamictlan: "#c0b0ff",
    }[id] ?? null,
    setTrial(next) {
      view = next;
      if (next?.kind === "slow") {
        if (next.pounce > crackPounce + 0.5) crackX = next.watchX;
        crackPounce = next.pounce;
      }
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
