import { bakeSmooth, band, blit, line, oval, polygon, randomSeed, rect, surface, viewH, viewW } from "./pixelArt.js";
import {
  createSmoothTufts, disc, flame as smoothFlame, glow, leaf, mix, reflectSmooth, rgba, snap, vgrad,
} from "./smoothArt.js";
import { glowSprite } from "./villageMagic.js";
import { drawDeepPortal } from "./villageQuestProps.js";
import { many } from "./villageDetail.js";
import { UP_PORTAL, groundLine } from "./mictlanLevels.js";
import { CLIMB_FRONT_TOP, ITZ_FOOT, ITZ_KNIVES, knifePoint } from "./itztepetlClimb.js";
import { WIND_SUN, createWindWalls, drawWindFar, windStrength } from "./windValley.js";
import { wordX } from "./levelTrials.js";
import { drawJaguar } from "./jaguar.js";
import {
  ARCH, CANDLES, CENSER, CRADLE, DRUM_X, FLAG_POLES, FRONT_W, LAKE, MESAS, PALETTES as LEVEL_PALETTES, SPIRAL,
  flagLineY, paintFar, paintFront, paintLane, paintReeds, paintSky, paintSpiral, shade,
} from "./levelScenery.js";
import { RESTING, bowHeight, drawArcher, drawDrummer, drawRestingSoul, drawRisingSoul, drawWindSoul, makeRestingSouls } from "./spiritFigures.js";
import { drawWindCrop } from "./windCrops.js";
import { lay, poolSprite } from "./sceneLight.js";
import { BACK, FRONT, FRONT_CROWN, drawForegroundTerrain, tepemeSprites } from "./tepemeClash.js";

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

// Tepeme Monamictiyan: one mountain behind the road and one in front of it
// (tepemeClash.js paints them) that slam together on the road over the
// pass, so the dog has to cross between them. `half` (from clashPose) is how
// far they are from meeting: OPEN apart, below 0 shut. They pull back a
// little first, and meet this far into the danger (the trial knocks the dog
// back from about the same moment). The front one stands on the road at
// FRONT_FOOT when they meet.
const OPEN = 52;
const WINDUP = 9;
const CONTACT = 0.11;
const FRONT_FOOT = 306;
// When it meets the back one the front mountain stands square over the
// pass, as wide and as tall as the back one. (FRONT_FLAT can squash it
// lower than it is wide.)
const FRONT_SHUT = 1.12;
const FRONT_FLAT = 1;

function arrow(ctx) {
  line(ctx, "#59342e", -14, 0, -2, 0, 0.95);
  line(ctx, "#f3c58c", -13.8, -0.24, -2.1, -0.24, 0.34);
  polygon(ctx, "#241b2a", [0, 0, -3.8, -1.5, -3, 0, -3.8, 1.5]);
  line(ctx, "#b9c9cf", -3.5, -1.2, -0.3, 0, 0.36);
  for (const [side, color] of [[-1, "#fff1ce"], [1, "#d3513c"]]) {
    polygon(ctx, color, [-10.2, 0, -13.8, side * 1.7, -15.5, side * 1.8, -14, 0]);
  }
}

// All shot times are relative to the danger phase, from 0 to 1. The first
// arrows climb during the drumroll and reach the road as the danger begins.
const SHOT_INTERVAL = 0.295;
const ARCHERS = [
  [30, 56, 82, 108], [210, 250], [344, 376, 408, 440, 472],
].flatMap((xs, mesa) => xs.map((x, k) => ({ x, y: 246 - MESAS[mesa].h, kneel: k % 2 === 1 })));
const VOLLEYS = ARCHERS.map((archer, i) => {
  const shots = Array.from({ length: 4 }, (_, wave) => {
    const release = -0.27 + frac(i * 0.618) * 0.09 + wave * SHOT_INTERVAL;
    return {
      release, duration: 0.28 + frac(i * 0.41) * 0.018,
      // Each rank covers its part of the road, changing aim between shots.
      target: (i + 0.12 + 0.76 * frac(i * 0.713 + wave * 0.618)) / ARCHERS.length,
      ground: 275 + frac(i * 0.382 + wave * 0.27) * 20,
      arc: 36 + frac(i * 0.313 + wave * 0.16) * 19,
    };
  });
  return { ...archer, size: 1.2, shots };
});

function volleyTime(view, clock) {
  if (!view || clock - view.clock >= 0.25) return null;
  const { state, spec } = view;
  if (state.phase === "warn") return (state.warn - 1) * spec.warn / spec.volley;
  return state.phase === "danger" ? state.u : null;
}

function archerPose(time, shots, warn) {
  if (time === null) return {};
  const elapsed = time - shots[0].release;
  if (elapsed < 0) return { lift: clamp(warn * 4, 0, 1), draw: clamp(warn * 3.5 - 0.6, 0, 1) };
  const wave = Math.min(shots.length - 1, Math.floor(elapsed / SHOT_INTERVAL));
  const since = time - shots[wave].release;
  const final = wave === shots.length - 1;
  return {
    lift: final ? 1 - clamp((since - 0.08) / 0.19, 0, 1) : 1,
    draw: final ? 0 : clamp((since - 0.065) / (SHOT_INTERVAL - 0.09), 0, 1),
    recoil: clamp(1 - since / 0.065, 0, 1),
  };
}

export function createLevelWorld(level) {
  const id = level.id;
  const p = LEVEL_PALETTES[id];
  // Where the dog's feet go (Itztepetl's road climbs; `climb`).
  const groundAt = groundLine(level);
  const climb = Boolean(level.climb);
  // Itzehecayan's walls across the valley, drawn in perspective each frame.
  const windWalls = id === "itzehecayan" ? createWindWalls(level.trial) : null;
  // The level's layers are painted smooth at the screen's detail the first
  // time they are drawn (the old pixel painters, baked fine with
  // `bakeSmooth`), and again only if the screen gets finer.
  let sky, far, lane, reeds, front, spiral, restingSouls;
  let baked = 0;
  function ensure(ctx) {
    const res = clamp(Math.min(ctx.canvas.res || 2, LEVEL_RES), 2, LEVEL_RES);
    if (sky && res <= baked + 0.25) return;
    baked = res;
    bakeSmooth(res, () => {
      sky = band(W, 0, 262, (c) => paintSky(c, id, p), Math.min(res, 2.5));
      far = surface(W, H, (c) => paintFar(c, id, p));
      lane = surface(W, H, (c) => paintLane(c, level, p));
      // No reeds under the cliff of the climb; its front knives stand tall.
      reeds = climb ? null : band(900, 312, H, (c) => paintReeds(c, p));
      front = band(FRONT_W, climb ? CLIMB_FRONT_TOP : 280, H, (c) => paintFront(c, id), Math.max(1, res * 0.5));
      if (id === "chicunamictlan") {
        spiral = surface(SPIRAL.radius * 2, SPIRAL.radius * 2, paintSpiral, Math.min(res, 2));
        restingSouls = makeRestingSouls(res);
      }
      if (id === "tepeme") mountains = tepemeSprites();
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
  const archGlow = id === "chicunamictlan" ? glowSprite(104, "255,190,110", 0.32) : null;
  // The ninth level's sky turns: its rivers flow in toward their meeting,
  // carrying lights, and its stars breathe. Radians a second.
  const SPIN = 0.016;
  const mote = id === "chicunamictlan" ? glowSprite(3, "255,246,216", 0.9) : null;
  const fogBank = id === "chicunamictlan" ? poolSprite(80, 9, "176,166,232", 0.3) : null;
  const twinkles = [];
  if (id === "chicunamictlan") {
    const rand = randomSeed(9191);
    for (let i = 0; i < 40; i++) twinkles.push([rand(0, W), 200 * rand() ** 1.2, rand(0, tau), rand(0.8, 2.2)]);
  }
  // A soft glow of the sun spread over the sky and far shapes (no hard
  // beams: their straight edges read as triangles on a narrow screen):
  // [sprite, sky x, y, width, height].
  const sunGlow = {
    itzehecayan: [poolSprite(150, 60, "255,255,255", 0.32), WIND_SUN.x, WIND_SUN.y, 700, 260],
    timiminaloyan: [poolSprite(150, 44, "255,150,90", 0.45), 176, 206, 900, 170],
    paniecatacoyan: [poolSprite(150, 44, "255,214,160", 0.42), 210, 244, 900, 190],
  }[id] ?? null;

  // Light laid on the road, in world coordinates.
  function drawLaneLight(ctx, t) {
    if (id === "teocoyocualoyan") {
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
      stamp(ctx, archGlow, ARCH.x, ARCH.cy - 26, 0.8 + Math.sin(t * 0.9) * 0.1);
      for (const side of [-1, 1]) {
        lay(ctx, candlePool, ARCH.x + side * (ARCH.rx + 21) - 30, 263, 1);
      }
      lay(ctx, candlePool, ARCH.x - 48, 279, 1, 96, 14);
    }
  }

  const smokeTint = id === "iztepetl" ? ["#1c1836", "#3a3466"] : ["#b8b6d0", "#e8e6f4"];
  const soul = glowSprite(5, "150,245,225", 0.7);
  // The resting dead's own light, and the motes of them that rise.
  const restGlow = id === "chicunamictlan" ? glowSprite(9, "205,222,255", 0.5) : null;
  const restMote = id === "chicunamictlan" ? glowSprite(2, "226,238,255", 0.95) : null;
  const ember = glowSprite(10, "255,200,110", 0.5);
  const fogHole = document.createElement("canvas");
  const fogCtx = fogHole.getContext("2d");
  const fogWisp = id === "apochcalolca" ? surface(68, 10, (c) => {
    c.save();
    c.translate(34, 5);
    c.scale(1, 0.12);
    const wisp = c.createRadialGradient(0, 0, 0, 0, 0, 34);
    wisp.addColorStop(0, "rgba(200,198,212,0.22)");
    wisp.addColorStop(1, "rgba(200,198,212,0)");
    c.fillStyle = wisp;
    c.fillRect(-34, -34, 68, 68);
    c.restore();
  }, 1.5) : null;
  const prints = [];
  const reflectionStrip = document.createElement("canvas");
  reflectionStrip.height = 54;
  let view = null;
  // The clash: the two mountains, how far apart they show, and what flies
  // when they meet (sparks on the seam, rocks onto the road, a wall of dust).
  let mountains = null;
  const passGlow = id === "tepeme" ? glowSprite(46, "246,170,110", 0.5) : null;
  const roadLight = id === "tepeme" ? poolSprite(70, 12, "246,170,110", 0.42) : null;
  // How near the road the two mountains are (0 apart, 1 shut on it), and
  // how they tremble.
  let closeness = 0;
  let shaking = 0;
  let shownHalf = OPEN;
  let lastDraw = null;
  let now = 0;
  let impactRound = -1;
  let impactAt = -Infinity;
  let burst = false;
  let sparks = [];
  let rocks = [];
  let puffs = [];
  // Also from the clash: chunks of rock blown out toward the viewer, cracks
  // run up the back mountain from where the front one's crest strikes it,
  // and dust boiling up off the crest.
  let chunks = [];
  let cracks = [];
  let crestDust = [];
  const dustPuff = id === "tepeme" ? glowSprite(14, "150,126,146", 0.7) : null;
  // The jungle: which way each jaguar faces and how tense it is, and the
  // beat of the dog's heart.
  const stalk = id === "teocoyocualoyan" ? level.trial : null;
  const cats = stalk ? stalk.jaguars.map(() => ({ facing: -1, crouch: 0 })) : [];
  // No two alike: an old scarred male lying low in the grass, a slighter
  // pale female sitting up on the temple stone like its guardian, and a
  // black jaguar, Tezcatlipoca's own, draped along the ceiba's branch.
  const JAGUAR_LOOKS = {
    grass: { coat: "gold", build: 0.9, size: 1.08, scar: true, seed: 11 },
    stone: { coat: "pale", build: -0.7, size: 0.93, seed: 23 },
    branch: { coat: "black", build: 0.25, size: 1.02, seed: 37 },
  };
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

  // A baked light at (x, y), not rounded to whole pixels, so slow things
  // glide.
  function soft(ctx, sprite, x, y, alpha, scale = 1) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(sprite, x - (sprite.w * scale) / 2, y - (sprite.h * scale) / 2, sprite.w * scale, sprite.h * scale);
    ctx.globalAlpha = 1;
  }

  // The ninth level's sky: the nine rivers turning about their meeting so
  // they flow in toward it, lights riding them in, the meeting pulsing, and
  // the stars breathing.
  function drawTurningSky(ctx, camera, t) {
    const cx = SPIRAL.x - camera * 0.1;
    const spin = t * SPIN;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const [x, y, phase, speed] of twinkles.slice(0, many(40))) {
      soft(ctx, mote, x - camera * 0.1, y, 0.5 * Math.max(0, Math.sin(t * speed + phase)) ** 3, 0.8);
    }
    if (spiral) {
      ctx.save();
      ctx.translate(cx, SPIRAL.y);
      ctx.scale(1, SPIRAL.tilt);
      ctx.rotate(spin);
      ctx.drawImage(spiral, -SPIRAL.radius, -SPIRAL.radius, SPIRAL.radius * 2, SPIRAL.radius * 2);
      ctx.restore();
    }
    for (let m = 0; m < many(27); m++) {
      const u = frac(t * 0.018 + m * 0.37);
      const a = (m % 9) * (tau / 9) + u * 4.2 + spin;
      const r = (160 * (1 - u) + 6) * 1.6;
      soft(ctx, mote, cx + Math.cos(a) * r, SPIRAL.y + Math.sin(a) * r * SPIRAL.tilt, Math.sin(u * Math.PI) * 0.75, 0.6 + u * 0.5);
    }
    ctx.restore();
    stamp(ctx, ember, cx, SPIRAL.y, 0.5 + Math.sin(t) * 0.2);
  }

  // One of the dead rising from the lake, drawn about the small light it
  // carried down through the levels and holds in its cupped hands at (x, y),
  // `s` times its size; `body` thins it away to nothing but that light as it
  // nears the sky. The figure itself is in spiritFigures.js.
  const carried = id === "chicunamictlan" ? [glowSprite(4, "255,204,110", 0.85), glowSprite(4, "160,250,230", 0.85)] : null;
  function risingDead(ctx, x, y, s, t, i, alpha, body) {
    drawRisingSoul(ctx, x, y, s, t, i, alpha, body);
    soft(ctx, carried[i % 3 === 0 ? 0 : 1], x, y - 0.2 * s, alpha, s * 0.85);
    disc(ctx, rgba("#ffffff", alpha * 0.9), x, y - 0.2 * s, 0.32 * s);
  }

  const lakeSpeed = depth => (W + 120) * (0.014 + depth * 0.04);

  function drawDriftingFamilies(ctx, camera, t) {
    const span = W + 100;
    const shift = snap(ctx, camera * 0.78);
    for (const [i, spot] of RESTING.entries()) {
      const phase = t * (1.65 + (i % 3) * 0.12) + i * 2.4;
      const x = frac((i + 0.63) / RESTING.length + t * lakeSpeed(0.68) * 0.36 / span) * span - 50 - shift;
      if (x < -26 || x > viewW(ctx) + 26) continue;
      const water = spot.y - 9;
      const chest = drawRestingSoul(ctx, spot, restingSouls[i], x, water, phase);
      soft(ctx, restGlow, x, chest, 0.1 + 0.05 * Math.sin(phase), 1.2);
      for (let k = 0; k < many(2); k++) {
        const u = frac(t / 8 + k * 0.5 + i * 0.37);
        soft(ctx, restMote, x - 5 * u + Math.sin(phase + k) * 2, chest + 2 - u * 30, Math.sin(u * Math.PI) * 0.65, 1 - u * 0.4);
      }
    }
  }

  // The dead come up out of the lake one at a time, the hood first, and
  // rise swaying toward the sky where the rivers meet, the water dripping
  // off them; rings spread where each one broke the surface, and the lake
  // holds each one upside down while it is low. As they climb they thin
  // away until only the light each carried is left, going on up. Nearer
  // ones start lower on the lake and are larger.
  function risingSouls(ctx, farShift, t) {
    for (let i = 0; i < many(14); i++) {
      const period = 18 + (i % 5) * 2.5;
      const u = frac(t / period + i * 0.618);
      const near = (i % 3) / 2;
      const s = 0.95 + near * 0.5;
      const x0 = 24 + frac(i * 0.618 + 0.21) * (W - 48);
      const water = LAKE.foot + 3 + near * 14;
      const climb = Math.max(0, (u - 0.1) / 0.9) ** 1.25;
      const surfacing = Math.min(1, u / 0.1);
      const current = Math.min(u, 0.19) * period * lakeSpeed(near) * 0.4;
      const x = x0 + current * (1 - climb) + (LAKE.bowl - x0) * climb * 0.4 + Math.sin(t * 0.6 + i * 2.3) * 4 * climb + farShift;
      const y = water + 8 * s - surfacing * 11 * s - climb * (140 + near * 30);
      const alpha = Math.min(1, u * 30) * (1 - Math.max(0, (climb - 0.82) / 0.18));
      const body = 1 - clamp((climb - 0.42) / 0.4, 0, 1);
      // Rings on the water where it came up.
      if (u < 0.22) {
        const r = u / 0.22;
        ctx.globalAlpha = (1 - r) * 0.55;
        ctx.strokeStyle = "#c8fff0";
        ctx.lineWidth = 0.4;
        ctx.beginPath();
        for (const k of [1, 0.55]) {
          ctx.moveTo(x + (1 + r * 9 * k) * s * 1.2, water + 0.5);
          ctx.ellipse(x, water + 0.5, (1 + r * 9 * k) * s * 1.2, (0.3 + r * 2 * k) * s, 0, 0, tau);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // Drips falling back off its hem.
      if (u > 0.06 && u < 0.3) {
        for (let d = 0; d < 2; d++) {
          const f = frac(u * 9 + d * 0.5);
          const dy = y + (9 + f * 10) * s;
          if (dy < water) disc(ctx, rgba("#c8fff0", (1 - f) * 0.7), x + (d ? 0.9 : -0.6) * s, dy, 0.22 * s, 0.32 * s);
        }
      }
      // Its reflection, while it is low enough for the lake to hold it.
      if (y + 12 * s > water - 30) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - 20, water, 40, 30);
        ctx.clip();
        ctx.translate(0, water * 2);
        ctx.scale(1, -1);
        risingDead(ctx, x, y, s, t, i, alpha * 0.3 * clamp((y - (water - 40)) / 30, 0, 1), body);
        ctx.restore();
      }
      // Above the water only, while it is still coming up through it.
      const under = y + 12 * s > water;
      if (under) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - 20, water - 60, 40, 60);
        ctx.clip();
      }
      soft(ctx, soul, x, y - 2 * s, alpha * (0.25 + body * 0.35), s * 1.9);
      risingDead(ctx, x, y, s, t, i, alpha, body);
      if (under) ctx.restore();
    }
  }

  // Things that move in the far layer, at its parallax.
  function drawFarLife(ctx, farShift, t) {
    if (id === "iztepetl") {
      // The mountain smokes like the mirror of the old god.
      smoke(ctx, 206 + farShift, 48, t, many(9), 60, 40, 4);
    } else if (id === "itzehecayan") {
      drawWindFar(ctx, farShift, t, windStrength(view));
    } else if (id === "paniecatacoyan") {
      for (let i = 0; i < many(soulSpots.length); i++) {
        const x = soulSpots[i];
        drawWindSoul(ctx, x + farShift, flagLineY(x) + 0.5, t, i);
      }
    } else if (id === "timiminaloyan") {
      const time = volleyTime(view, now);
      VOLLEYS.forEach(({ x, y, kneel, size, shots }, i) => {
        drawArcher(ctx, x + farShift, y, { ...archerPose(time, shots, view?.state.warn), kneel, size, i });
      });
    } else if (id === "chicunamictlan") {
      // The spiral's light lies on the lake in a broken path.
      for (let y = LAKE.foot + 2; y < LAKE.foot + 24; y += 2) {
        const w = 2 + ((y - LAKE.foot) / 22) * 8 + Math.sin(t * 2 + y) * 2;
        ctx.globalAlpha = 0.5 - (y - LAKE.foot) / 60;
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
      // The lake flows: long glints of the rivers' light and dark currents
      // drift east along it, slower far out and faster near the shore.
      ctx.lineCap = "round";
      const span = W + 120;
      for (let i = 0; i < many(120); i++) {
        const depth = frac(i * 0.381);
        const y = LAKE.foot + 1.5 + depth * 26;
        const length = 5 + depth * 18 + (i % 5) * 2;
        const x = frac(i * 0.618 + t * lakeSpeed(depth) / span) * span - 60 + farShift;
        const flicker = 0.6 + 0.4 * Math.sin(t * 1.9 + i * 2.3);
        if (i % 4 === 0) {
          ctx.strokeStyle = rgba("#060418", 0.6);
          ctx.lineWidth = 0.7 + depth * 0.8;
        } else {
          ctx.strokeStyle = rgba(i % 7 === 1 ? "#ffe08a" : i % 3 === 0 ? "#7ff5e0" : "#c8bff8", (0.3 + depth * 0.4) * flicker);
          ctx.lineWidth = 0.45 + depth * 0.6;
        }
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + length / 2, y - 0.25 * Math.sin(t * 2 + i), x + length, y);
        ctx.stroke();
      }
      // Fog banks drift along the foot of the levels, across the lake.
      for (let i = 0; i < many(5); i++) {
        const u = frac(t * (0.006 + i * 0.0015) + i * 0.29);
        const x = -170 + u * (W + 340) + farShift;
        lay(ctx, fogBank, x - 85, LAKE.foot - 22 + (i % 3) * 7, Math.sin(u * Math.PI) * 0.9, 170, 18);
      }
      risingSouls(ctx, farShift, t);
    }
  }

  // Things that move on the road, in world coordinates.
  function drawLaneLife(ctx, t) {
    if (id === "timiminaloyan") {
      const live = view && now - view.clock < 0.25;
      drawDrummer(ctx, DRUM_X, 253, t, live && view.state.phase === "warn" ? view.state.warn : null);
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
      // The candles they keep (two old friends share one).
      for (const [i, { candle, y, h }] of RESTING.entries()) {
        if (RESTING.findIndex((spot) => spot.candle === candle) !== i) continue;
        const flicker = 0.6 + 0.4 * Math.sin(t * 9 + candle * 1.7);
        const top = y + 1.2 - h;
        stamp(ctx, flame, candle, top - 2, flicker * 0.55);
        smoothFlame(ctx, candle, top - 0.7, 1.8 + flicker * 1.1, 0.65);
      }
      smoke(ctx, CENSER.x, CENSER.y, t, many(7), 46, 14, 2.5);
      // Her arch breathes a little light.
      stamp(ctx, flame, ARCH.x, ARCH.cy - ARCH.ry - 6, 0.35 + Math.sin(t * 1.3) * 0.1);
    } else if (id === "iztepetl" && crackX !== null && crackPounce > 0.02) {
      // The glass cracks under a dog who ran: a star of fractures.
      const grow = Math.min(1, (1 - crackPounce) * 5);
      ctx.globalAlpha = crackPounce;
      // It spreads along the slope he was on.
      const cy = groundAt(crackX) + 3;
      for (let k = 0; k < 7; k++) {
        const a = Math.PI + (k / 6) * Math.PI + Math.sin(k * 3.1) * 0.2;
        const length = (5 + (k % 3) * 4) * grow;
        const ex = crackX + Math.cos(a) * length * 1.6;
        const ey = groundAt(ex) + 3 + Math.sin(a) * length * 0.5;
        line(ctx, k % 2 ? "#b9a6ff" : "#e6dcff", crackX, cy, ex, ey, 0.6);
        glow(ctx, ex, ey, 2, "#ffffff", 0.7);
      }
      ctx.globalAlpha = 1;
    }
  }

  // Itztepetl's knives: now and then the moon runs down a razor edge from
  // the tip, and rags the knives tore off the dead flutter on them.
  const mistBank = climb ? poolSprite(90, 10, "120,110,190", 0.3) : null;
  function drawKnifeLife(ctx, t) {
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    for (const k of ITZ_KNIVES) {
      if (k.dim > 0.3) continue;
      const period = 4.5 + (k.seed % 5) * 1.3;
      const u = (frac(t / period + k.seed * 0.37) * period) / 0.9;
      if (u >= 1) continue;
      const at = 1 - u * 0.72;
      const [x, y] = knifePoint(k, at, 1);
      const [tx, ty] = knifePoint(k, Math.min(1, at + 0.14), 1);
      const alpha = Math.sin(u * Math.PI);
      const trail = ctx.createLinearGradient(x, y, tx, ty);
      trail.addColorStop(0, rgba("#ffffff", 0.9 * alpha));
      trail.addColorStop(1, rgba("#b9a6ff", 0));
      ctx.strokeStyle = trail;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      glow(ctx, x, y, 4.5, "#d9c6ff", 0.55 * alpha);
      disc(ctx, rgba("#ffffff", alpha), x, y, 0.5);
    }
    ctx.globalCompositeOperation = "source-over";
    for (const k of ITZ_KNIVES) {
      if (!k.rag) continue;
      // Streaming east in the wind off the summit, torn at the end.
      const [ax, ay] = knifePoint(k, k.rag.u, 1);
      const length = 11 + (k.seed % 3) * 3;
      const top = [], bottom = [];
      for (let i = 0; i <= 7; i++) {
        const s = i / 7;
        const wave = Math.sin(t * 4.2 - s * 4 + k.seed) * s * 2.4 + Math.sin(t * 7.3 - s * 6 + k.seed * 2) * s * 0.7;
        const x = ax + s * length * 0.92 + Math.sin(t * 1.7 + k.seed) * s * 1.5;
        const y = ay + s * length * 0.42 + wave;
        const half = (1 - s * 0.5) * 1.4;
        top.push([x, y - half]);
        bottom.push([x - (i === 7 ? 1.6 : 0), y + half]);
      }
      const cloth = mix(k.rag.color, "#14122a", 0.4);
      const fill = ctx.createLinearGradient(ax, ay, top[7][0], top[7][1]);
      fill.addColorStop(0, mix(cloth, "#d9c6ff", 0.15));
      fill.addColorStop(1, mix(cloth, "#07060e", 0.35));
      ctx.fillStyle = fill;
      ctx.beginPath();
      top.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      for (let i = 7; i >= 0; i--) ctx.lineTo(bottom[i][0], bottom[i][1]);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(mix(k.rag.color, "#ffffff", 0.35), 0.5);
      ctx.lineWidth = 0.3;
      ctx.beginPath();
      top.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      // Threads hanging off the torn end, and the knot it's caught by.
      const [ex, ey] = top[7];
      ctx.strokeStyle = rgba(cloth, 0.9);
      for (const d of [0.8, 2]) {
        ctx.beginPath();
        ctx.moveTo(ex - d, ey + d);
        ctx.lineTo(ex - d + 2.5 + Math.sin(t * 6 + d) * 0.8, ey + d + 2.5);
        ctx.stroke();
      }
      disc(ctx, mix(cloth, "#07060e", 0.3), ax, ay, 1.1, 0.9);
    }
    // Mist drifting along the foot of the cliff.
    for (let i = 0; i < many(5); i++) {
      const u = frac(t * (0.008 + i * 0.002) + i * 0.29);
      lay(ctx, mistBank, -180 + u * (W + 360) - 90, 306 + (i % 3) * 15, Math.sin(u * Math.PI), 180, 20);
    }
  }

  function footstep(x, farFoot, now) {
    prints.push({ x, y: farFoot ? -1 : 0, born: now });
    if (prints.length > 36) prints.shift();
  }

  // Where something at parallax `par` stands on screen so that it is over
  // the pass when the camera has the dog in its middle (at parallax 1,
  // exactly over it, wherever the camera is).
  function passAnchor(ctx, camera, par) {
    const spec = level.trial;
    const mid = (spec.from + spec.to) / 2;
    const width = viewW(ctx);
    const centered = clamp(mid - width / 2, 0, Math.max(0, W - width));
    return mid - centered - (camera - centered) * par;
  }
  const toward = (a, b, k) => a + (b - a) * k;
  // Where each mountain stands for a closeness `k`. The back one comes
  // forward from behind the meadow: it grows, its foot comes down to the
  // road, and it moves more and more with the road. The front one goes back
  // from beside the viewer: it shrinks, its crest rises up over the road,
  // and it moves less and less fast past. At 1 both stand on the road.
  function backPlace(ctx, camera, k) {
    return { x: passAnchor(ctx, camera, toward(0.5, 1, clamp(k, 0, 1))), s: toward(0.74, 1.06, k), base: toward(262, 300, k) };
  }
  function frontPlace(ctx, camera, k) {
    const shut = clamp(k, 0, 1), windup = Math.max(0, -k);
    const s = toward(2.15, FRONT_SHUT, shut) + windup * 0.22;
    // Apart, it lies low in the foreground to the right, only its crown
    // showing below the road, so the dog can be seen all the way across
    // the pass; it erupts up from there, its crest tracking up and left, and
    // stands square over the pass when it meets the back one.
    const aside = 93 + Math.min(72, viewW(ctx) * 0.24);
    const x = passAnchor(ctx, camera, toward(1.26, 1, shut)) + aside * (1 - shut) + aside * windup * 0.2;
    const top = toward(292, FRONT_FOOT - FRONT.h * FRONT_SHUT * FRONT_FLAT, shut) + windup * 30;
    return { x, s, flat: FRONT_FLAT, base: top + FRONT.h * s * FRONT_FLAT };
  }
  function placed(ctx, sprite, spec, { x, s, base, flat = 1 }, dx = 0) {
    ctx.drawImage(sprite, x + dx - (spec.w / 2) * s, base - spec.h * s * flat, spec.w * s, (spec.h + 2) * s * flat);
  }
  // The front mountain's crest where it stands now, on screen.
  const crestOf = (front, dx = 0) => FRONT_CROWN.map(([cx, cy]) => [front.x + dx + cx * front.s, front.base + cy * front.s * front.flat]);
  // The back mountain's outline where it stands now, on screen.
  function backOutline(back, dx = 0) {
    const path = new Path2D();
    BACK.outline.forEach(([ox, oy], i) => (i ? path.lineTo : path.moveTo).call(path, back.x + dx + ox * back.s, back.base + oy * back.s));
    path.closePath();
    return path;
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
      return { half: shownHalf, tremble: 0 };
    }
    const { state, spec } = view;
    let half = OPEN;
    let tremble = 0;
    if (state.phase === "warn") {
      half = OPEN + WINDUP * (1 - (1 - state.warn) ** 2);
      tremble = Math.sin(clock * 38) * state.warn ** 1.4 * 2.6;
    } else if (state.phase === "danger") {
      const u = state.u;
      if (u < CONTACT) {
        const k = (u / CONTACT) ** 2;
        half = (OPEN + WINDUP) * (1 - k) - k;
      } else if (u < 0.8) {
        const s = (u - CONTACT) * spec.closed;
        // They rebound off each other hard, then grind.
        half = -1 + 12 * Math.exp(-s * 7) * Math.abs(Math.sin(s * 22));
        tremble = Math.sin(clock * 47) * 1.1;
      } else {
        const k = (u - 0.8) / 0.2;
        half = -1 + (OPEN + 1) * k * k * (3 - 2 * k);
      }
    }
    shownHalf = half;
    return { half, tremble };
  }

  // The moment they meet, in world coordinates: sparks off the front
  // mountain's crest where it strikes the back one, chunks of rock blown out
  // toward the viewer, cracks up the back one's face, dust boiling off the
  // crest, rocks thrown out onto the road either side and dust squeezed out
  // along it both ways.
  function burstAt(ctx, camera) {
    const born = now;
    const shutFront = frontPlace(ctx, camera, 1);
    const crest = crestOf(shutFront, camera);
    const mid = shutFront.x + camera;
    const pick = () => crest[Math.floor(Math.random() * crest.length)];
    const side = (x) => (Math.abs(x - mid) < 4 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(x - mid));
    sparks = Array.from({ length: many(80) }, () => {
      const [x, y] = pick();
      return {
        x: x + (Math.random() - 0.5) * 8, y, vx: side(x) * (30 + Math.random() * 170) * (Math.random() < 0.25 ? -0.5 : 1), vy: -40 - Math.random() * 170,
        born, life: 0.5 + Math.random() * 0.8, color: ["#fff0c4", "#ffcc4d", "#f49b2a"][Math.floor(Math.random() * 3)],
      };
    });
    chunks = Array.from({ length: many(16) }, () => {
      const [x, y] = pick();
      return {
        x, y, vx: side(x) * (20 + Math.random() * 80), vy: -30 - Math.random() * 110, born: born + Math.random() * 0.08,
        life: 0.7 + Math.random() * 0.5, size: 2.6 + Math.random() * 2.8, spin: (Math.random() - 0.5) * 9, turn: Math.random() * tau,
      };
    });
    cracks = crest.filter((_, i) => i % 2 === 0).map(([x, y]) => {
      const pts = [[x, y + 2]];
      let cx = x, cy = y + 2;
      for (let k = 0; k < 6; k++) {
        cx += (Math.random() - 0.5) * 9;
        cy -= 5 + Math.random() * 9;
        pts.push([cx, cy]);
      }
      const fork = pts[2 + Math.floor(Math.random() * 2)];
      const branch = [fork, [fork[0] + (Math.random() - 0.5) * 18, fork[1] - 8 - Math.random() * 10]];
      return [pts, branch];
    });
    crestDust = Array.from({ length: many(30) }, () => {
      const [x, y] = pick();
      return { x: x + (Math.random() - 0.5) * 10, y, vx: (Math.random() - 0.5) * 30, vy: -14 - Math.random() * 26, size: 5 + Math.random() * 6, born: born + Math.random() * 0.2 };
    });
    rocks = Array.from({ length: many(22) }, () => {
      const dir = Math.random() < 0.5 ? -1 : 1;
      return {
        x: mid + dir * (FRONT.w * 0.42 + Math.random() * 20), y: FRONT_FOOT - 40 - Math.random() * 120, vx: dir * (20 + Math.random() * 90),
        vy: -20 - Math.random() * 80, land: 271 + Math.random() * 20, size: 3 + Math.random() * 3.5, born, tone: Math.floor(Math.random() * 4),
      };
    });
    puffs = Array.from({ length: many(40) }, (_, i) => {
      const dir = i % 2 ? 1 : -1;
      return {
        x: mid + dir * (FRONT.w * 0.45 + Math.random() * 14), y: 258 + Math.random() * 34, dir,
        speed: 110 + Math.random() * 170, size: 3 + Math.random() * 4, born: born + Math.random() * 0.15,
      };
    });
  }

  // The sun going down low in the west behind the back mountain, and its
  // glow: the mountain puts it out as it comes forward.
  function drawSunset(ctx, camera) {
    const open = clamp(1 - closeness, 0, 1);
    if (open < 0.01) return;
    const x = passAnchor(ctx, camera, 0.35) - 118, y = 228;
    ctx.globalAlpha = open * 0.9;
    ctx.drawImage(passGlow, x - passGlow.w * 1.2, y - passGlow.h * 1.2, passGlow.w * 2.4, passGlow.h * 2.4);
    ctx.globalAlpha = open;
    for (const [r, color] of [[15, "#e8865a"], [12, "#f6aa6e"], [9, "#ffc890"], [5.5, "#ffe2b8"]]) disc(ctx, color, x, y, r);
    ctx.globalAlpha = 1;
  }

  // The back mountain, behind the road (the front one is drawn last of all,
  // in drawClashFront).
  function drawClash(ctx, camera) {
    const pose = clashPose(now);
    closeness = clamp(1 - pose.half / OPEN, -0.35, 1.05);
    shaking = pose.tremble;
    if (burst) {
      burst = false;
      burstAt(ctx, camera);
    }
    const open = clamp(1 - closeness, 0, 1);
    const back = backPlace(ctx, camera, closeness);
    placed(ctx, mountains.back, BACK, back, shaking);
    if (open > 0.02) {
      // Hazed by distance while it stands back.
      ctx.globalAlpha = open * 0.42;
      placed(ctx, mountains.haze, BACK, back, shaking);
      ctx.globalAlpha = 1;
    }
    // Cracks run up its face from where the front one's crest strikes it:
    // white-hot at first, then dark; they close as the two part.
    const age = now - impactAt;
    if (cracks.length && closeness > 0.5 && age >= 0) {
      const shown = clamp((closeness - 0.5) / 0.4, 0, 1);
      ctx.save();
      ctx.clip(backOutline(back, shaking));
      ctx.translate(-camera, 0);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const heat = clamp(1 - age / 0.9, 0, 1);
      for (const [width, color] of [[2.4, "#0e0814"], [0.9, heat > 0 ? mix("#7a3a3a", "#fff0c4", heat) : "#5a3040"]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.globalAlpha = shown * (width > 2 ? 0.85 : 0.9);
        for (const branches of cracks) {
          for (const pts of branches) {
            ctx.beginPath();
            pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
      if (heat > 0) for (const [[[x, y]]] of cracks) glow(ctx, x, y - 6, 9, "#ffc86e", heat * 0.7 * shown);
      ctx.restore();
    }
    // Pebbles shaken loose down its face before the slam.
    if (view && view.state.phase === "warn") {
      for (let i = 0; i < many(12); i++) {
        const u = frac(now * (1.1 + (i % 3) * 0.3) + i * 0.37);
        const x = back.x + (frac(i * 0.618) - 0.5) * 150 * back.s;
        ctx.globalAlpha = Math.sin(u * Math.PI);
        disc(ctx, i % 3 ? "#a08a98" : "#d8b0c8", x, back.base - 200 * back.s + u * 190 * back.s, 0.6, 0.9);
      }
      ctx.globalAlpha = 1;
    }
  }

  // The front mountain: nearer than everything while it stands apart, then
  // on the road in front of the dog. As they meet its crest burns where it
  // strikes the back one and cools while they grind; chunks of rock blow
  // out toward the viewer, dust boils up off the crest, a ring of the blow
  // goes out across the sky, and sparks fly.
  function drawClashFront(ctx, camera) {
    const front = frontPlace(ctx, camera, closeness);
    placed(ctx, mountains.front, FRONT, front, -shaking);
    drawForegroundTerrain(ctx, mountains.terrain, front, viewW(ctx) / 2, shaking);
    const age = now - impactAt;
    const crest = crestOf(front, -shaking);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (age >= 0 && age < 1.6 && closeness > 0.6) {
      const heat = (1 - age / 1.6) ** 1.4;
      const color = age < 0.3 ? "#fff6dc" : age < 0.8 ? "#ffcc4d" : "#f0703a";
      ctx.globalCompositeOperation = "lighter";
      for (const [width, alpha] of [[9, 0.25], [2.6, 0.95]]) {
        ctx.strokeStyle = rgba(color, alpha * heat);
        ctx.lineWidth = width;
        ctx.beginPath();
        crest.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      }
      for (const [x, y] of crest.filter((_, k) => k % 2 === 0)) glow(ctx, x, y, 12, "#ffc86e", heat * 0.8);
      ctx.globalCompositeOperation = "source-over";
    }
    // Grinding: sparks keep spitting off the crest while they are jammed.
    if (view && view.state.phase === "danger" && closeness > 0.9 && age > 0.25) {
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < many(12); i++) {
        const u = frac(now * 2.6 + i * 0.37);
        const [x, y] = crest[(i * 5) % crest.length];
        const dir = i % 2 ? 1 : -1;
        ctx.globalAlpha = 1 - u;
        ctx.strokeStyle = i % 3 ? "#ffcc4d" : "#fff0c4";
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(x + dir * u * 14, y - u * 10 + u * u * 14);
        ctx.lineTo(x + dir * (u * 14 - 2.4), y - u * 10 + u * u * 14 + 1.6);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.save();
    ctx.translate(-camera, 0);
    // Dust boiling up off the crest.
    for (const d of crestDust) {
      const t = now - d.born;
      if (t < 0 || t > 2.6) continue;
      const grow = 1 - Math.exp(-1.8 * t);
      const r = d.size + 18 * grow;
      ctx.globalAlpha = 0.85 * (1 - t / 2.6) ** 1.3;
      ctx.drawImage(dustPuff, d.x + d.vx * grow - r, d.y + d.vy * grow * 1.6 - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
    // Chunks of rock blown out toward the viewer: growing as they come,
    // spreading out from where they broke, and gone past.
    const [cx0, cy0] = crest[Math.floor(crest.length / 2)];
    for (const chunk of chunks) {
      const t = now - chunk.born;
      if (t < 0 || t > chunk.life) continue;
      const near = 1 / Math.max(0.14, 1 - t / chunk.life);
      const px = chunk.x + chunk.vx * t, py = chunk.y + chunk.vy * t + 140 * t * t;
      const x = cx0 + camera + (px - cx0 - camera) * near, y = cy0 + (py - cy0) * near;
      const r = chunk.size * near;
      ctx.globalAlpha = clamp((chunk.life - t) / 0.15, 0, 1);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(chunk.turn + chunk.spin * t);
      ctx.fillStyle = near > 3 ? "#0e0814" : "#1e1226";
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * tau, rr = r * (0.7 + ((k * 7) % 5) * 0.09);
        (k ? ctx.lineTo : ctx.moveTo).call(ctx, Math.cos(a) * rr, Math.sin(a) * rr * 0.8);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba("#f0a070", 0.8);
      ctx.lineWidth = Math.max(0.4, r * 0.12);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.75, Math.PI * 1.05, Math.PI * 1.6);
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    // The ring of the blow going out across the sky.
    for (const [delay, strength] of [[0, 1], [0.12, 0.55]]) {
      const u = (age - delay) / 0.75;
      if (u < 0 || u > 1) continue;
      const r = 14 + u * 360;
      ctx.strokeStyle = rgba("#ffe2c0", 0.6 * strength * (1 - u) ** 2);
      ctx.lineWidth = 5 * (1 - u) + 0.6;
      ctx.beginPath();
      ctx.ellipse(cx0 + camera, cy0, r, r * 0.5, 0, 0, tau);
      ctx.stroke();
    }
    // Sparks.
    ctx.globalCompositeOperation = "lighter";
    for (const spark of sparks) {
      const t = now - spark.born;
      if (t < 0 || t > spark.life) continue;
      ctx.globalAlpha = 1 - t / spark.life;
      const sx = spark.x + spark.vx * t, sy = spark.y + spark.vy * t + 170 * t * t;
      ctx.strokeStyle = spark.color;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - spark.vx * 0.035, sy - (spark.vy + 340 * t) * 0.035);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.restore();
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
      const size = puff.size + 20 * (1 - Math.exp(-2.2 * t));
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
      const who = JAGUAR_LOOKS[spot.perch] || JAGUAR_LOOKS.grass;
      const near = 1 - clamp(Math.abs(spot.x - playerX) / 170, 0, 1);
      const target = clamp((heart - 0.3) / 0.5, 0, 1) * (0.45 + 0.55 * near);
      cat.crouch += (target - cat.crouch) * (1 - Math.exp(-dt * 5));
      const dangle = spot.perch === "branch" ? 1 : 0;
      // Lying along the branch it can't turn round; it only follows him
      // with its eyes.
      if (!dangle && playerX > spot.x + 18) cat.facing = 1;
      else if (!dangle && playerX < spot.x - 18) cat.facing = -1;
      const look = clamp((playerX - spot.x) / 90, -1, 1) * cat.facing;
      const calm = clamp(1 - cat.crouch * 3, 0, 1);
      if (leap && leap.jaguar === i) {
        const age = now - leap.at;
        const land = [leap.x, GROUND];
        const dir = Math.sign(leap.x - spot.x) || 1;
        const flight = (u) => [spot.x + (land[0] - spot.x) * u, spot.y + (land[1] - spot.y) * u - Math.sin(u * Math.PI) * 30];
        if (age < 0.5) {
          const u = age / 0.5;
          // A streak of itself trails behind it through the air.
          for (const [k, back] of [[2, 0.16], [1, 0.08]].entries()) {
            const [gx, gy] = flight(Math.max(0, u - back));
            ctx.save();
            ctx.globalAlpha = 0.18 - k * 0.07;
            ctx.translate(gx, gy);
            ctx.rotate(dir * (u - back - 0.5) * 0.7);
            drawJaguar(ctx, 0, 0, dir, now, { ...who, leap: 1, snarl: 1 }, null);
            ctx.restore();
          }
          const [x, y] = flight(u);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(dir * (u - 0.5) * 0.7);
          drawJaguar(ctx, 0, 0, dir, now, { ...who, leap: 1, snarl: 1 }, eyeshine);
          ctx.restore();
          return;
        }
        if (age < 1.5) {
          drawJaguar(ctx, land[0], land[1], -1, now, { ...who, crouch: 1, snarl: 1 }, eyeshine);
          // Leaves and dust thrown up where it landed.
          const burst = age - 0.5;
          if (burst < 0.7) {
            for (let k = 0; k < 9; k++) {
              const a = -Math.PI * (0.1 + (k / 8) * 0.8);
              const d = burst * (26 + (k % 3) * 8);
              const lx = land[0] + Math.cos(a) * d, ly = land[1] - 2 + Math.sin(a) * d * 0.6 + burst * burst * 30;
              ctx.globalAlpha = 1 - burst / 0.7;
              leaf(ctx, k % 2 ? "#1e5a36" : "#2f6a3e", lx, ly, 2.6, 0.9, burst * 9 + k);
            }
            glow(ctx, land[0], land[1] - 1, 18 + burst * 20, "#8a9a7a", 0.35 * (1 - burst / 0.7), 4);
            ctx.globalAlpha = 1;
          }
          return;
        }
        if (age < 2.1) {
          const u = (age - 1.5) / 0.6;
          const x = land[0] + (spot.x - land[0]) * u;
          const y = land[1] + (spot.y - land[1]) * u - Math.sin(u * Math.PI) * 26;
          ctx.save();
          ctx.translate(x, y);
          drawJaguar(ctx, 0, 0, -dir, now, { ...who, leap: 1 }, eyeshine);
          ctx.restore();
          return;
        }
      }
      // Each at ease in its own way: the old male yawns now and then, the
      // female sits up tall, the black one dozes with its chin on the
      // branch. A racing heart brings them all down into a crouch.
      const pose = { ...who, crouch: cat.crouch * (1 - dangle * 0.6), look };
      if (spot.perch === "grass") {
        const u = ((now + 7) % 13) / 2.4;
        pose.yawn = u < 1 ? calm * clamp(u / 0.3, 0, 1) * clamp((1 - u) / 0.3, 0, 1) : 0;
      } else if (spot.perch === "stone") {
        pose.sit = 1;
      } else if (dangle) {
        pose.dangle = 1;
        pose.rest = clamp(1 - cat.crouch * 2.5, 0, 1);
      }
      drawJaguar(ctx, spot.x, spot.y, cat.facing, now, pose, eyeshine);
      if (spot.perch === "grass") {
        // Tall grass hides the one on the ground, all but its back and eyes.
        for (let k = 0; k < 40; k++) {
          const gx = spot.x - 36 + k * 1.8 + Math.sin(k * 2.3) * 0.8;
          const h = 8 + ((k * 7) % 7) + Math.sin(k * 1.7) * 2.4;
          const sway = Math.sin(now * 1.2 + k * 0.5) * 1.4;
          ctx.fillStyle = k % 3 ? "#143622" : "#1e4a2e";
          ctx.beginPath();
          ctx.moveTo(gx - 0.7, spot.y + 4);
          ctx.quadraticCurveTo(gx + sway * 0.3, spot.y + 4 - h * 0.6, gx + sway, spot.y + 4 - h);
          ctx.quadraticCurveTo(gx + sway * 0.3 + 0.3, spot.y + 4 - h * 0.6, gx + 0.7, spot.y + 4);
          ctx.fill();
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
      // A pair of eyes catching the moon: soft glows, almond-shaped.
      const alpha = Math.min(1, open) * 0.85;
      glow(ctx, x + 1.5, y + 0.3, 5, "#c8ff6a", alpha * 0.35, 2.4);
      for (const dx of [0, 3]) {
        ctx.fillStyle = rgba("#e4ff8a", alpha);
        ctx.beginPath();
        ctx.ellipse(x + dx + 0.4, y + 0.4, 0.75, 0.42 * Math.min(1, open), -0.15, 0, tau);
        ctx.fill();
      }
    }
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

  function drawVolley(ctx, camera, foreground) {
    const time = volleyTime(view, now);
    if (time === null) return;
    const { from, to } = view.spec;
    const farShift = -snap(ctx, camera * 0.25);
    for (const { x, y, size, kneel, shots } of VOLLEYS) {
      const startX = x + farShift, startY = y + size * bowHeight(kneel);
      for (const shot of shots) {
        const age = (time - shot.release) / shot.duration;
        if (age < 0 || age > 1.2) continue;
        const u = Math.min(1, age), depth = u * (0.55 + 0.45 * u);
        const dx = from + (to - from) * shot.target - camera - startX;
        const dy = shot.ground - startY;
        const px = startX + dx * depth;
        const py = startY + dy * depth - 4 * shot.arc * u * (1 - u);
        if ((py >= GROUND) !== foreground) continue;
        const speed = 0.55 + 0.9 * u;
        const vx = dx * speed, vy = dy * speed - 4 * shot.arc * (1 - 2 * u);
        ctx.save();
        ctx.translate(px, py);
        if (age > 1) {
          const impact = (age - 1) * 5;
          ctx.globalAlpha *= 1 - impact;
          for (const side of [-1, 1]) disc(ctx, "#ffcb84", side * (1 + 4 * impact), -Math.sin(impact * Math.PI) * 2.2, 0.85, 0.44);
        }
        ctx.rotate(Math.atan2(vy, vx));
        const scale = 0.27 + 0.96 * depth;
        // Seen nearly point-on at the crest, the shaft lengthens on descent.
        ctx.scale(scale * Math.min(1, 0.25 + Math.hypot(vx, vy) / 160), scale);
        if (age < 1) {
          const length = 15 + 12 * depth;
          line(ctx, "rgba(255,205,148,0.34)", -length, 0, -12, 0, 0.65);
        }
        arrow(ctx);
        ctx.restore();
      }
    }
  }

  const drawBehindDog = (ctx, camera, t, playerX, facing, visit, clock = t) => {
    ensure(ctx);
    now = clock;
    blit(ctx, sky, -snap(ctx, camera * 0.1), 0);
    if (sunGlow) {
      // The sun's light spread through the air, behind the far shapes.
      const [sprite, sx, sy, w, h] = sunGlow;
      // (Itzehecayan's sun is in its far layer, framed by the arch.)
      const drift = id === "itzehecayan" ? 0.25 : 0.1;
      lay(ctx, sprite, sx - camera * drift - w / 2, sy - h / 2, 1, w, h);
    }
    if (id === "chicunamictlan") drawTurningSky(ctx, camera, t);
    if (mountains) drawSunset(ctx, camera);
    const farShift = -snap(ctx, camera * 0.25);
    blit(ctx, far, farShift, 0);
    if (stalk) drawJungleLife(ctx, farShift);
    drawFarLife(ctx, farShift, t);
    if (restingSouls) drawDriftingFamilies(ctx, camera, t);
    if (mountains) drawClash(ctx, camera);
    ctx.save();
    ctx.translate(-camera, 0);
    blit(ctx, lane, 0, 0);
    drawLaneLight(ctx, t);
    if (mountains && closeness < 0.98) {
      // While the mountains stand apart the sunset lies along the road
      // between them, with dust turning in it; it goes as they close.
      const open = clamp(1 - closeness, 0, 1);
      const mid = (level.trial.from + level.trial.to) / 2;
      lay(ctx, roadLight, mid - 110, 254, open, 220, 44);
      for (let i = 0; i < many(14); i++) {
        const u = frac(t * 0.03 + i * 0.618);
        ctx.globalAlpha = Math.sin(u * Math.PI) * 0.8 * open;
        disc(ctx, i % 3 ? "#ffe2b8" : "#ffffff", mid + Math.sin(t * 0.5 + i * 2.3) * (50 + u * 30), 300 - u * 80, 0.45);
      }
      ctx.globalAlpha = 1;
    }
    drawLaneLife(ctx, t);
    if (climb) drawKnifeLife(ctx, t);
    if (windWalls) windWalls.drawBehind(ctx, camera, t, view, playerX);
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
          if (gx > view.spec.from && gx < view.spec.to && Math.sin(t * 5 + i) > 0.6) rect(ctx, "#ffffff", gx, groundAt(gx) - 2 + (i % 3) * 3, 1, 1);
        }
      }
      if (id === "paniecatacoyan") {
        view.spec.words.forEach((word, i) => {
          if (view.caught.has(i)) return;
          const x = wordX(word, i, t);
          const y = 260 + Math.sin(t * 2 + i) * 3;
          // The wind has the milpa's last crops: each spins in its own
          // whirl of torn leaves and petals for him to catch.
          drawWindCrop(ctx, word.item, x, y, t, i);
        });
      }
    }
    for (const print of prints) {
      const age = clock - print.born;
      if (age > 4.5) continue;
      const fade = 1 - age / 4.5;
      const y = groundAt(print.x) + print.y;
      stamp(ctx, soul, print.x, y, fade * 0.6);
      ctx.globalAlpha = fade;
      rect(ctx, "#7ff5e0", print.x - 1, y - 1, 1, 1);
      ctx.globalAlpha = 1;
    }
    // Petals fall slowly through every level (but not through the snow of
    // the wind's level).
    for (let i = 0; i < (windWalls ? 0 : many(24)); i++) {
      const fall = frac(t * (0.02 + (i % 5) * 0.004) + i * 0.137);
      ctx.globalAlpha = Math.min(1, fall * 8) * Math.min(1, (1 - fall) * 4) * 0.7;
      rect(ctx, i % 2 ? "#f49b2a" : "#ffcc4d", frac(i * 0.618) * W + Math.sin(t + i) * 5, -10 + fall * 300, 2, 1);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    if (id === "timiminaloyan") drawVolley(ctx, camera, false);
  };

  const drawFront = (ctx, camera, t, playerX) => {
    // (The climb's edge is glass, not grass.)
    if (!climb) tufts(ctx, camera, t, playerX);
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
      if (age >= 0 && age < 0.28) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.5 * (1 - age / 0.28) ** 2;
        rect(ctx, "#fff0c4", 0, -H, viewW(ctx), H * 3);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
    }
    if (!view) return;
    const { state } = view;
    if (id === "timiminaloyan") drawVolley(ctx, camera, true);
    // (Itzehecayan's wind is drawn over everything, in drawWater.)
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
      // is to her memory. Painted at <=1.5x because soft fog scales smoothly
      // with far less fill-rate than a 4x screen-sized backing canvas.
      const screen = ctx.canvas;
      const res = screen.res || 1;
      const vw = viewW(ctx);
      const vh = viewH(ctx);
      const fogRes = screen.smooth ? Math.max(1, Math.min(res * 0.5, 1.5)) : res;
      const fogW = Math.max(1, Math.round(vw * fogRes));
      const fogH = Math.max(1, Math.round(vh * fogRes));
      if (fogHole.width !== fogW || fogHole.height !== fogH) {
        fogHole.width = fogW;
        fogHole.height = fogH;
      }
      fogCtx.setTransform(fogRes, 0, 0, fogRes, 0, 0);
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
          fogCtx.drawImage(fogWisp, wx - 4, wy - 3.5, 68, 10);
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
    if (climb) {
      // On the climb the water is only at the mountain's foot.
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-camera - 40, 290);
      for (const [x, y] of ITZ_FOOT) ctx.lineTo(x - camera, y);
      ctx.lineTo(-camera - 40, H + 10);
      ctx.closePath();
      ctx.clip();
    }
    reflectSmooth(ctx, reflectionStrip, t, top, { speed: 1.4, alpha: 0.28 });
    ctx.save();
    ctx.translate(-camera, 0);
    for (let i = 0; i < 6; i++) {
      const x = W + 30 - frac(t * 0.01 + i * 0.17) * (W + 60);
      oval(ctx, "#d9771f", x, 318 + ((i * 13) % 34), 2, 1);
    }
    ctx.restore();
    if (climb) ctx.restore();
    ctx.save();
    ctx.translate(-camera, 0);
    drawDeepPortal(ctx, UP_PORTAL.x, UP_PORTAL.y, t, clamp(1 - Math.abs(playerX - UP_PORTAL.x) / 60, 0, 1), 1);
    // The walls' low stretches in front of the road, out into the water.
    if (windWalls) windWalls.drawFront(ctx, camera);
    ctx.restore();
    if (reeds) blit(ctx, reeds, -snap(ctx, camera * 1.15), 0);
    blit(ctx, front, -snap(ctx, camera * 1.35), 0);
    if (mountains) drawClashFront(ctx, camera);
    if (windWalls) windWalls.drawGale(ctx, camera, t, view);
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
      if (age >= 0 && age < 0.85) {
        const decay = (1 - age / 0.85) ** 2;
        return [Math.round(Math.sin(age * 73) * 6 * decay), Math.round(Math.cos(age * 61) * 4.5 * decay)];
      }
      if (view.state.phase === "warn" && clock - view.clock < 0.25) {
        const w = view.state.warn;
        return [Math.round(Math.sin(clock * 53) * 1.3 * w * w), Math.round(Math.sin(clock * 41) * 1.4 * w)];
      }
      if (view.state.phase === "danger" && clock - view.clock < 0.25 && view.state.u < 0.8) {
        return [Math.round(Math.sin(clock * 37) * 0.8), 0];
      }
      return null;
    },
  };
}
