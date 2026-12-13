import { celFill } from "./smoothArt.js";
import { blit, rect } from "./pixelArt.js";
import { glowSprite } from "./villageMagic.js";
import { descents, portals } from "./villageQuestProps.js";
import { drawStitchedHummingbird, shawlBird } from "./villageVisitors.js";
import { huitzilin } from "./huitzilin.js";

// Part five: the hummingbird stitched on Huitzilin's shawl leaves the cloth,
// tells the dog to follow it, and leads him through the ripple portal. In
// Itzcuintlan it comes alive, a real hummingbird, and leads him east past
// Xolotl, where a new portal arrives on the black river. On the other side,
// at Apanohuayan, it takes him to her.
//
// Quest stages: locked → active (the stitched bird leads to the portal) →
// awake (alive in Itzcuintlan, leading east) → open (the deeper portal has
// arrived) → learned (he has met her).

const HOVER = 33; // flying height above the ground
const LEAD = 74; // how far ahead of the dog it keeps (still on screen on a phone)
// Seconds of the dog's walk it looks ahead by, so the lead holds while he
// moves (about the lag of its easing in fly()).
const ANTICIPATE = 0.35;
const PORTAL_REACH = 40;
const HER_REACH = 64;
const SUMMON_TIME = 1.6;
const RISE_TIME = 0.8;
const CHANGE_TIME = 2.3;
const DIVE_TIME = 0.7;
const EMERGE_TIME = 0.8;
const INSIDE_TIME = 2.4;
const tau = 2 * Math.PI;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const ease = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, t) => a + (b - a) * t;
const AWAY_STAGES = new Set(["active", "awake", "open"]);

// Until it leads (and again once he has met her), the stitched bird keeps to
// the village courtyard and is never still: it darts from flower to flower
// (the marigolds by the rain jar, the vine on the patio house, the marigolds
// past it) and now and then back to its own outline on the shawl.
const GARDEN = [
  { x: 406, y: 247 }, { x: 424, y: 244 }, { x: 438, y: 248 },
  { x: 611, y: 193 }, { x: 632, y: 204 }, { x: 627, y: 230 },
  { x: 672, y: 246 }, { x: 690, y: 247 },
  { x: shawlBird.x, y: shawlBird.y, shawl: true },
];
const BILL = 11; // from the stitched bird's middle to the tip of its bill
const NOSE = 27; // how high over the road it greets the dog, at his nose

// The stitched bird is off the shawl while it leads, while it waits beside
// the dog to be followed, and while it flits about the courtyard flowers.
export function shawlIsEmpty(stage, guide) {
  return AWAY_STAGES.has(stage) || Boolean(guide?.summoned()) || Boolean(guide?.gardening?.());
}

let aura = null;
let sparkGlow = null;

// The shawl bird's colors carry through to its spirit feathers and ruby throat.
const wingFan = new Path2D("M0 0 Q2.4 -2.7 5.4 -2.1 Q10 -2.5 14 -0.9 Q11.8 0.4 7.2 0.7 L11.5 1 Q9 2.4 5.2 1.7 L7.6 2.8 Q3.8 3.1 0 0Z");
const wingBones = new Path2D("M0 0 L3.2 -1.1 L5.4 -0.5 L11.5 -1 M3.2 -1.1 Q4 0.9 5.4 -0.5");
const tail = new Path2D("M-2.6 0 Q-7.8 0 -12.4 -1.9 Q-12 0.4 -8.5 1.7 L-12.8 3.7 Q-8.2 4.5 -2.8 2.2Z");
const birdBack = new Path2D("M-5.5 1.3 Q-4.8 -2.1 -0.5 -2.3 L3.9 -2.7 L3.7 -0.9 Q-0.2 -1.3 -4.1 2.1Z");
const breast = new Path2D("M-4.3 1.1 Q-0.5 3.9 2.7 3.6 Q4.3 2.9 4.5 0.5 L3.3 0.8 Q2 3.5 -3.6 0.7Z");
const skull = new Path2D("M1.5 -1.4 Q1.1 -5.2 4.2 -5.6 Q7.1 -6 8 -3.7 L9.2 -3 L7.8 -1.1 Q6.4 0.7 4.2 0.3 Q2.8 0.1 1.5 -1.4Z");
const bill = new Path2D("M7.4 -3.6 Q12.6 -3.4 18 -2.4 Q15.6 -2.3 7.8 -2.1Z");
const gorget = new Path2D("M3 -0.9 Q5.5 0.7 7.6 -1 L6.1 1.8 L5.1 1.4 L4.1 2.7Z");

function drawSpiritWing(ctx, x, y, angle, far) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (far) ctx.scale(0.87, 0.78);
  ctx.fillStyle = far ? "#65aeaf99" : celFill(ctx, 4, -2, 5, 1.5, "#99e7d6cc", "#56cab8bf", "#388e93bf");
  ctx.fill(wingFan);
  ctx.strokeStyle = far ? "#8cbabb" : "#d5fff1";
  ctx.lineWidth = far ? 0.6 : 0.8;
  ctx.stroke(wingBones);
  ctx.restore();
}

export function drawLivingHummingbird(ctx, x, y, dir, t, { scale = 1, alpha = 1, speed = 0, glow = 1 } = {}) {
  if (alpha <= 0.01) return;
  aura ||= glowSprite(15, "127,245,224", 0.42);
  ctx.save();
  ctx.globalAlpha = alpha * glow * (0.55 + Math.sin(t * 2.3) * 0.12);
  blit(ctx, aura, Math.round(x - 15), Math.round(y - 16));
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(dir * scale * 0.85, scale * 0.85);
  const tilt = -0.49 + clamp(speed / 90, 0, 1) * 0.38;
  ctx.rotate(tilt);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const phase = t * 61;
  drawSpiritWing(ctx, 1.5, -1.8, -1.55 + Math.sin(phase - 0.55) * 0.8, true);

  ctx.fillStyle = "#256970";
  ctx.fill(tail);
  ctx.fillStyle = "#57a697";
  ctx.beginPath();
  ctx.moveTo(-2.6, 0.4);
  ctx.quadraticCurveTo(-7.9, 1.7, -11.2, 1.2);
  ctx.quadraticCurveTo(-8.5, 3.5, -2.9, 1.8);
  ctx.fill();
  ctx.strokeStyle = "#92dcca";
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(-11.8, -1.1);
  ctx.lineTo(-4.2, 1.1);
  ctx.lineTo(-11.8, 3.5);
  ctx.stroke();
  ctx.fillStyle = "#284c50";
  ctx.beginPath();
  ctx.ellipse(-0.3, 0.5, 4.6, 2.6, -0.06, 0, tau);
  ctx.fill();
  ctx.fillStyle = "#5cbaa3";
  ctx.fill(birdBack);
  ctx.fillStyle = "#c7bba3";
  ctx.fill(breast);
  // Tucked toes break the smooth underside of the keel.
  ctx.strokeStyle = "#c7bba3";
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(-1.4, 2.35);
  ctx.lineTo(-2.5, 3.9);
  ctx.quadraticCurveTo(-3.7, 4.35, -3.9, 3.4);
  ctx.moveTo(-2.5, 3.9);
  ctx.quadraticCurveTo(-2.6, 4.8, -3.3, 4.65);
  ctx.stroke();
  ctx.strokeStyle = "#f0e7cc";
  ctx.lineWidth = 0.85;
  for (const rib of [-3, -0.9, 1.3]) {
    ctx.beginPath();
    ctx.moveTo(rib, -1.45);
    ctx.quadraticCurveTo(rib - 0.7, 0.5, rib + 0.9, 2.1 + (rib + 3) * 0.18);
    ctx.stroke();
  }

  // The head stays level while the chest pitches forward into a dart.
  ctx.save();
  ctx.translate(2.5, -1.3);
  ctx.rotate(-tilt * 0.55);
  ctx.translate(-2.5, 1.3);
  ctx.fillStyle = "#d36870";
  ctx.fill(gorget);
  ctx.fillStyle = celFill(ctx, 5, -5.5, 4, 0, "#fff9e7", "#f5ead2", "#b5ac9b");
  ctx.fill(skull);
  ctx.fillStyle = "#b5ac9b";
  ctx.beginPath();
  ctx.moveTo(1.8, -3.6);
  ctx.quadraticCurveTo(2.8, -2.6, 2.8, -1.5);
  ctx.quadraticCurveTo(4.4, -0.2, 6.6, -1.1);
  ctx.quadraticCurveTo(3.2, 2, 1.8, -1.7);
  ctx.fill();
  ctx.strokeStyle = "#fff9e7";
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(2.7, -4.4);
  ctx.quadraticCurveTo(4.6, -6.4, 6.6, -4.8);
  ctx.stroke();
  ctx.fillStyle = "#c8c2ad";
  ctx.fill(bill);
  ctx.strokeStyle = "#fff6df";
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(8, -3.55);
  ctx.quadraticCurveTo(12, -3.3, 17.6, -2.45);
  ctx.stroke();
  ctx.fillStyle = "#293c42";
  ctx.beginPath();
  ctx.ellipse(5.2, -3.05, 1.65, 1.5, -0.32, 0, tau);
  ctx.fill();
  ctx.fillRect(7.55, -3.2, 0.85, 0.65);
  ctx.fillStyle = "#8bf4dc";
  ctx.beginPath();
  ctx.arc(5.6, -3.35, 0.62, 0, tau);
  ctx.fill();
  ctx.restore();
  drawSpiritWing(ctx, 0.8, -1.7, -2.4 + Math.sin(phase) * 0.69, false);
  ctx.restore();
}

// The threads of the stitched bird come loose, a flash, and a living bird
// hangs in the light. p runs 0 to 1.
function drawChange(ctx, x, y, dir, t, p, threads) {
  sparkGlow ||= glowSprite(34, "255,236,170", 0.75);
  const flash = Math.max(0, 1 - Math.abs(p - 0.45) / 0.2);
  if (p < 0.5) {
    const shake = p > 0.12 ? Math.sin(t * 70) * (p - 0.12) * 3 : 0;
    ctx.globalAlpha = 1 - ease(clamp((p - 0.3) / 0.2, 0, 1));
    drawStitchedHummingbird(ctx, x + shake, y, dir, t, 1);
    ctx.globalAlpha = 1;
  }
  // Loose threads drift out, uncurling.
  for (const thread of threads) {
    const age = clamp((p - thread.start) / 0.55, 0, 1);
    if (age <= 0 || age >= 1) continue;
    const r = ease(age) * thread.reach;
    const a = thread.angle + age * thread.spin;
    const tx = x + Math.cos(thread.angle) * r,
      ty = y + Math.sin(thread.angle) * r * 0.8 - age * 6;
    ctx.globalAlpha = 1 - age;
    rect(ctx, thread.color, tx, ty, 1, 1);
    rect(ctx, thread.color, tx + Math.cos(a) * 1.5, ty + Math.sin(a) * 1.5, 1, 1);
    rect(ctx, thread.color, tx + Math.cos(a) * 3, ty + Math.sin(a) * 3, 1, 1);
  }
  ctx.globalAlpha = 1;
  if (flash > 0) {
    ctx.globalAlpha = flash;
    blit(ctx, sparkGlow, Math.round(x - 34), Math.round(y - 34));
    const ring = 4 + clamp((p - 0.35) / 0.4, 0, 1) * 30;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * tau;
      rect(ctx, i % 2 ? "#bff7ee" : "#ffe08a", x + Math.cos(a) * ring, y + Math.sin(a) * ring * 0.75, 1, 1);
    }
    ctx.globalAlpha = 1;
  }
  // Marigold petals thrown out by the change.
  if (p > 0.4) {
    const q = clamp((p - 0.4) / 0.6, 0, 1);
    for (let i = 0; i < 12; i++) {
      const a = i * 0.52 + 0.3;
      const r = ease(q) * (16 + (i % 4) * 6);
      ctx.globalAlpha = 1 - q;
      rect(ctx, i % 2 ? "#f49b2a" : "#ffcc4d", x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7 + q * q * 10, 2, 1);
    }
    ctx.globalAlpha = 1;
  }
  if (p > 0.42) {
    const grow = ease(clamp((p - 0.42) / 0.4, 0, 1));
    const pop = 1 + Math.sin(grow * Math.PI) * 0.25;
    drawLivingHummingbird(ctx, x, y, dir, t, { scale: (0.5 + grow * 0.5) * pop, alpha: grow, glow: 1 + flash });
  }
}

function makeThreads() {
  const colors = ["#315f72", "#598e93", "#85bcaa", "#efad8c", "#c6d9b6", "#463844"];
  return Array.from({ length: 30 }, (_, i) => ({
    angle: (i / 30) * tau + Math.sin(i * 7.3) * 0.3,
    reach: 10 + ((i * 37) % 17),
    spin: (i % 2 ? 1 : -1) * (2 + (i % 3)),
    start: 0.1 + ((i * 13) % 20) / 100,
    color: colors[i % colors.length],
  }));
}

// What the bird is making for in each place at each stage: an exit to lead
// the dog through, or her.
function goalFor(place, stage) {
  if (place === "village" && stage === "active") {
    return { kind: "exit", exit: "portal", x: portals.village.x, y: portals.village.y };
  }
  if (place === "mictlan" && (stage === "awake" || stage === "open")) {
    const { x, y } = descents.mictlan;
    return { kind: stage === "awake" ? "arrive" : "exit", exit: "descent", x, y };
  }
  if (place === "apanohuayan" && stage === "open") return { kind: "her", x: huitzilin.x - 24 };
  if (place === "apanohuayan" && stage === "learned") return { kind: "home", x: huitzilin.x };
  return null;
}

// Where it comes out on arriving through an exit.
function exitPoint(place, via) {
  if (via === "portal" && portals[place]) return portals[place];
  if (via === "descent" && descents[place]) return descents[place];
  return null;
}

// The bird that leads the dog. The scene tells it where the dog is and
// draws it in map coordinates; it answers with events:
//   "arrived"  it has flown off the shawl to the dog (time to say "follow me")
//   "awake"    it has come alive in Itzcuintlan
//   "arrive"   it has reached the east end of the black river: bring the portal
//   "through:<exit>"  it has gone through an exit: the dog follows
//   "her"      it has brought him to her
export function createHummingbirdGuide() {
  const bird = { x: 0, y: 0, vx: 0, vy: 0, dir: 1, alpha: 0, scale: 1 };
  const trail = [];
  let threads = makeThreads();
  let mode = "hidden";
  let living = false;
  let clock = 0;
  let place = null;
  let stage = "locked";
  let ground = 284;
  let goal = null;
  let start = { x: 0, y: 0 };
  let exitAt = null;
  let jitter = { x: 0, y: 0, next: 0 };
  let fired = new Set();
  let lastDog = 0;
  let cameUp = false;
  // In the courtyard: the flower it's making for or feeding at, which side
  // it comes at it from, and how long it has fed and will.
  let flower = null;
  let side = 1;
  let fed = 0;
  let feedFor = 0;

  const home = () => ({ x: huitzilin.x, y: ground - 40 });
  const gardenHere = () => place === "village" && !AWAY_STAGES.has(stage);

  // The next flower, most likely a near one, never the one it's leaving.
  function nextFlower() {
    const weights = GARDEN.map((spot) => (spot === flower ? 0 : (spot.shawl ? 0.4 : 1) / (1 + Math.abs(spot.x - bird.x) / 70)));
    let pick = Math.random() * weights.reduce((sum, w) => sum + w, 0);
    flower = GARDEN.find((_, i) => (pick -= weights[i]) < 0) || GARDEN[0];
    side = flower.shawl ? 1 : Math.sign(flower.x - bird.x) || 1;
    fed = 0;
    feedFor = (flower.shawl ? 0.9 : 1.3) + Math.random() * 1.8;
  }

  // Out among the courtyard flowers. `keep`: it's already in sight, so it
  // carries on from where it is.
  function garden(keep) {
    living = false;
    bird.scale = 1;
    flower = null;
    if (!keep || bird.alpha < 0.5) {
      const spot = GARDEN[Math.floor(Math.random() * (GARDEN.length - 1))];
      bird.x = spot.x - BILL;
      bird.y = spot.y + 3;
      bird.vx = 0;
      bird.vy = 0;
    }
    bird.alpha = 1;
    setMode("garden");
  }

  function setMode(next, from) {
    mode = next;
    clock = 0;
    if (from) start = { x: from.x, y: from.y };
  }

  function emerge(point) {
    exitAt = point;
    bird.x = point.x;
    bird.y = point.y;
    bird.vx = 0;
    bird.vy = 0;
    setMode("emerge", point);
  }

  function lead(dogX) {
    goal = goalFor(place, stage);
    if (!goal) {
      if (gardenHere()) garden(mode !== "hidden");
      else setMode("hidden");
      return;
    }
    if (mode === "hidden" || bird.alpha < 0.05) {
      const toward = Math.sign(goal.x - dogX) || 1;
      const spot = goal.kind === "home" ? home() : { x: dogX + toward * LEAD, y: ground - HOVER - 26 };
      bird.x = spot.x;
      bird.y = spot.y;
      bird.alpha = 0;
    }
    setMode(goal.kind === "home" ? "home" : "lead");
  }

  // Springs toward (tx, ty): darting, like a hummingbird, then holding still.
  function fly(tx, ty, dt, stiffness = 26) {
    const damping = 2 * Math.sqrt(stiffness) * 0.9;
    bird.vx += ((tx - bird.x) * stiffness - bird.vx * damping) * dt;
    bird.vy += ((ty - bird.y) * stiffness - bird.vy * damping) * dt;
    bird.x += bird.vx * dt;
    bird.y += bird.vy * dt;
  }

  function hoverNear(tx, ty, dt, t, spread = 1) {
    if (t > jitter.next) {
      jitter = {
        x: (Math.random() - 0.5) * 12 * spread,
        y: (Math.random() - 0.5) * 8 * spread,
        next: t + 0.5 + Math.random() * 0.9,
      };
    }
    fly(tx + jitter.x, ty + jitter.y + Math.sin(t * 4.2) * 1.2, dt);
  }

  function face(toward) {
    if (Math.abs(bird.vx) > 18) bird.dir = Math.sign(bird.vx);
    else if (toward) bird.dir = Math.sign(toward - bird.x) || bird.dir;
  }

  return {
    // On entering a place (via: "portal", "descent", "door" or null).
    enter(id, nextStage, via, dogX, groundY) {
      place = id;
      stage = nextStage;
      ground = groundY;
      trail.length = 0;
      fired = new Set();
      bird.alpha = 0;
      bird.scale = 1;
      lastDog = dogX;
      living = place !== "village";
      if (place === "mictlan" && stage === "active") {
        // It comes up out of the ripple still made of thread, and changes.
        living = false;
        threads = makeThreads();
        emerge(portals.mictlan);
        setMode("rise", portals.mictlan);
        return;
      }
      // Coming back up from Apanohuayan, it stays below with her.
      cameUp = place === "mictlan" && via === "descent";
      if (!goalFor(place, stage) || cameUp) {
        if (gardenHere()) garden(false);
        else setMode("hidden");
        return;
      }
      const point = exitPoint(place, via);
      if (point && stage !== "learned") emerge(point);
      else {
        setMode("hidden");
        lead(dogX);
      }
    },
    setStage(next, dogX) {
      if (next === stage) return;
      stage = next;
      if (mode === "beside" && stage === "active") lead(dogX);
      else if (mode === "lead" || mode === "home" || mode === "garden" || (mode === "hidden" && !cameUp)) lead(dogX);
      else if (mode === "her" && stage === "learned") setMode("home");
    },
    // Over to the dog, from the flowers (or the shawl). Says "arrived" when
    // it gets there, and again if asked while it's already waiting beside him.
    summon(dogX) {
      if (place !== "village" || stage !== "locked") return false;
      if (mode === "beside") {
        fired.delete("arrived");
        return true;
      }
      if (mode === "summon") return true;
      const from = mode === "garden" ? { x: bird.x, y: bird.y } : shawlBird;
      living = false;
      bird.x = from.x;
      bird.y = from.y;
      bird.alpha = 1;
      lastDog = dogX;
      setMode("summon", from);
      return true;
    },
    summoned: () => mode === "summon" || mode === "beside",
    gardening: () => mode === "garden",
    visible: () => mode !== "hidden" && mode !== "inside",
    // Still on its way somewhere (the scene keeps drawing, even with reduced motion).
    busy: () => mode !== "hidden" && mode !== "beside" && mode !== "home" && mode !== "garden",
    x: () => bird.x,
    // `greet`: the dog has sat still near it, so it comes to his nose.
    // `still`: reduced motion, so it stays stitched on the shawl.
    update(dt, t, { dogX, facing = 1, greet = false, still = false, descentOpen = 0 }) {
      const events = [];
      const once = (name) => {
        if (fired.has(name)) return;
        fired.add(name);
        events.push(name);
      };
      clock += dt;
      const moved = dt ? (dogX - lastDog) / dt : 0;
      lastDog = dogX;
      switch (mode) {
        case "garden": {
          bird.alpha = 1;
          if (still) {
            bird.x = shawlBird.x;
            bird.y = shawlBird.y;
            bird.vx = 0;
            bird.vy = 0;
            bird.dir = 1;
            break;
          }
          if (greet) {
            hoverNear(dogX + facing * 28, ground - NOSE, dt, t, 0.35);
            face(dogX);
            flower = null;
            break;
          }
          if (!flower) nextFlower();
          // Bill to the flower; at the shawl, back over its own outline.
          const tx = flower.shawl ? flower.x : flower.x - side * BILL;
          const ty = flower.shawl ? flower.y : flower.y + 3;
          if (fed > 0 || Math.hypot(bird.x - tx, bird.y - ty) < 4) fed += dt;
          if (fed > 0) {
            // Sipping, then backing off before it darts away.
            const back = fed > feedFor - 0.3 ? side * 7 : 0;
            hoverNear(tx - back, ty, dt, t, 0.2);
            bird.dir = side;
            if (fed > feedFor) nextFlower();
          } else {
            fly(tx, ty, dt, 22);
            face(flower.x);
          }
          break;
        }
        case "summon": {
          // An arc over the courtyard to the dog's right.
          const u = clamp(clock / SUMMON_TIME, 0, 1);
          const e = ease(u);
          const tx = dogX + 30,
            ty = ground - HOVER + 3;
          const px = bird.x;
          bird.x = lerp(start.x, tx, e);
          bird.y = lerp(start.y, ty, e) - Math.sin(u * Math.PI) * 26;
          bird.vx = dt ? (bird.x - px) / dt : 0;
          bird.dir = u > 0.75 ? -1 : Math.sign(tx - start.x) || 1;
          if (u >= 1) setMode("beside");
          break;
        }
        case "beside":
          hoverNear(dogX + 30, ground - HOVER + 3, dt, t, 0.35);
          bird.dir = -1;
          if (clock > 0.25) once("arrived");
          break;
        case "rise": {
          // Up out of the water, still stitched, to the dog's side.
          const u = clamp(clock / RISE_TIME, 0, 1);
          bird.alpha = Math.min(1, u * 3);
          bird.x = lerp(start.x, dogX + 30, ease(u));
          bird.y = lerp(start.y, ground - HOVER - 4, ease(u));
          bird.dir = 1;
          if (u >= 1) setMode("change");
          break;
        }
        case "change": {
          hoverNear(dogX + 30, ground - HOVER - 4, dt, t, 0.2);
          bird.dir = 1;
          const p = clock / CHANGE_TIME;
          if (p >= 0.45 && !living) {
            living = true;
            once("awake");
          }
          if (p >= 1) {
            stage = stage === "active" ? "awake" : stage;
            lead(dogX);
          }
          break;
        }
        case "emerge": {
          const u = clamp(clock / EMERGE_TIME, 0, 1);
          const out = Math.sign(dogX - start.x) || 1;
          bird.alpha = ease(u);
          bird.scale = 0.3 + ease(u) * 0.7;
          bird.x = lerp(start.x, start.x + out * 22, ease(u));
          bird.y = lerp(start.y, ground - HOVER, ease(u)) - Math.sin(u * Math.PI) * 10;
          bird.dir = out;
          if (u >= 1) {
            bird.scale = 1;
            lead(dogX);
          }
          break;
        }
        case "lead": {
          bird.alpha = Math.min(1, bird.alpha + dt * 2);
          const toward = Math.sign(goal.x - dogX) || 1;
          // It aims where the dog is heading, not where he is: its easing
          // would otherwise let it fall back onto him while he trots.
          const ahead = toward * clamp(moved * toward, 0, 140) * ANTICIPATE;
          let tx = dogX + toward * LEAD + ahead;
          tx = toward > 0 ? Math.min(tx, goal.x) : Math.max(tx, goal.x);
          // Lagging behind, or going the wrong way: it flits back and forth.
          const astray = moved * toward < -20;
          if (astray) tx += Math.sin(t * 9) * 10;
          hoverNear(tx, ground - HOVER, dt, t, astray ? 1.6 : 1);
          face(Math.abs(bird.vx) > 18 ? null : goal.x + toward * 40);
          const atGoal = Math.abs(bird.x - goal.x) < 16;
          const dogNear = Math.abs(dogX - goal.x) < (goal.kind === "her" ? HER_REACH : PORTAL_REACH);
          if (atGoal && dogNear) {
            if (goal.kind === "exit") setMode("dive", bird);
            else if (goal.kind === "arrive") {
              once("arrive");
              setMode("await");
            } else if (goal.kind === "her") {
              setMode("her");
            }
          }
          break;
        }
        case "await":
          // Circling over the black river while the new portal arrives.
          bird.alpha = 1;
          fly(goal.x + Math.cos(t * 2.4) * 12, ground - HOVER - 8 + Math.sin(t * 4.8) * 5, dt, 30);
          face();
          if (descentOpen >= 1) {
            stage = "open";
            lead(dogX);
          }
          break;
        case "dive": {
          // Down into the water, getting smaller, gone.
          const u = clamp(clock / DIVE_TIME, 0, 1);
          const e = u * u;
          bird.x = lerp(start.x, goal.x, e);
          bird.y = lerp(start.y, goal.y - 1, e) - Math.sin(u * Math.PI) * 8;
          bird.scale = 1 - e * 0.7;
          bird.alpha = 1 - Math.max(0, u - 0.7) / 0.3;
          bird.dir = Math.sign(goal.x - start.x) || bird.dir;
          if (u >= 1) {
            exitAt = goal;
            setMode("inside");
            events.push(`through:${goal.exit}`);
          }
          break;
        }
        case "inside":
          // The dog didn't follow: it comes back out for him.
          if (clock > INSIDE_TIME && exitAt) emerge(exitAt);
          break;
        case "her": {
          // Over to her, and it stays between them, by her face.
          const spot = { x: huitzilin.x - 12, y: ground - 52 };
          hoverNear(spot.x, spot.y, dt, t, 0.4);
          bird.dir = -1;
          if (Math.hypot(bird.x - spot.x, bird.y - spot.y) < 10 || clock > 1.4) once("her");
          break;
        }
        case "home": {
          // Once they've met, it keeps her company, circling.
          bird.alpha = Math.min(1, bird.alpha + dt * 2);
          const { x, y } = home();
          const a = t * 0.9;
          fly(x + Math.cos(a) * 18, y - 4 + Math.sin(a * 2) * 6, dt, 18);
          face();
          break;
        }
        default:
          break;
      }
      // A trail of sparks follows the living bird.
      if (living && mode !== "hidden" && mode !== "inside" && bird.alpha > 0.3) {
        trail.push({ x: bird.x - bird.dir * 4, y: bird.y + 2, born: t });
        while (trail.length && t - trail[0].born > 0.7) trail.shift();
      } else {
        trail.length = 0;
      }
      return events;
    },
    // Out among the courtyard flowers, it's drawn behind the dog (in map
    // coordinates).
    drawGarden(ctx, t) {
      if (mode !== "garden") return;
      ctx.save();
      ctx.translate(bird.x, bird.y);
      drawStitchedHummingbird(ctx, 0, 0, bird.dir, t, 1);
      ctx.restore();
    },
    // In map coordinates.
    draw(ctx, t) {
      if (mode === "hidden" || mode === "inside" || mode === "garden") return;
      for (const spark of trail) {
        const age = (t - spark.born) / 0.7;
        if (age < 0 || age > 1) continue;
        ctx.globalAlpha = (1 - age) * 0.8 * bird.alpha;
        rect(ctx, (spark.born * 30) % 2 < 1 ? "#bff7ee" : "#ffe08a", spark.x, spark.y + age * 4, 1, 1);
      }
      ctx.globalAlpha = 1;
      if (mode === "change") {
        drawChange(ctx, bird.x, bird.y, bird.dir, t, clamp(clock / CHANGE_TIME, 0, 1), threads);
        return;
      }
      const speed = Math.hypot(bird.vx, bird.vy);
      if (living) {
        drawLivingHummingbird(ctx, bird.x, bird.y, bird.dir, t, { scale: bird.scale, alpha: bird.alpha, speed });
      } else {
        ctx.globalAlpha = bird.alpha;
        ctx.save();
        ctx.translate(bird.x, bird.y);
        ctx.scale(bird.scale, bird.scale);
        drawStitchedHummingbird(ctx, 0, Math.sin(t * 5), bird.dir, t, 1);
        ctx.restore();
        ctx.globalAlpha = 1;
      }
    },
  };
}
