import { rect } from "./pixelArt.js";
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
const frac = (v) => v - Math.floor(v);
const AWAY_STAGES = new Set(["active", "awake", "open"]);

// The stitched bird is away from the shawl while it leads (and while it
// waits beside the dog to be followed).
export function shawlIsEmpty(stage, guide) {
  return AWAY_STAGES.has(stage) || Boolean(guide?.summoned());
}

let aura = null;
let sparkGlow = null;

// A living hummingbird, beak toward `dir`: emerald back with a shifting
// sheen, a ruby throat that flashes when it catches the light, a needle
// beak, a forked tail and wings too fast to see. `speed` levels it out
// from an upright hover.
export function drawLivingHummingbird(ctx, x, y, dir, t, { scale = 1, alpha = 1, speed = 0, glow = 1 } = {}) {
  if (alpha <= 0.01) return;
  aura ||= glowSprite(15, "127,245,224", 0.42);
  ctx.save();
  ctx.globalAlpha = alpha * glow * (0.55 + Math.sin(t * 2.3) * 0.12);
  ctx.drawImage(aura, Math.round(x - 15), Math.round(y - 16));
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(dir * scale * 0.82, scale * 0.82);
  ctx.rotate(-0.5 + clamp(speed / 90, 0, 1) * 0.36);
  // Far wing: a pale blur above the body, and the wing itself somewhere in it.
  const beat = Math.sin(t * 61);
  ctx.fillStyle = "#cff6ee";
  ctx.globalAlpha = alpha * 0.22;
  ctx.beginPath();
  ctx.moveTo(0.4, -1.2);
  ctx.lineTo(-7.5, -9.5);
  ctx.quadraticCurveTo(-1, -12.5, 5.4, -8.6);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = alpha * 0.55;
  ctx.save();
  ctx.translate(0.4, -1.2);
  ctx.rotate(-2.1 + beat * 0.75);
  ctx.beginPath();
  ctx.ellipse(4.6, 0, 4.8, 1.1, 0, 0, tau);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = alpha;
  // Forked tail.
  ctx.fillStyle = "#1c4a45";
  ctx.beginPath();
  ctx.moveTo(-3.6, 0.6);
  ctx.lineTo(-10.8, -0.6);
  ctx.lineTo(-9.2, 1.2);
  ctx.lineTo(-11.2, 3);
  ctx.lineTo(-3.4, 2.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e8f2ea";
  ctx.fillRect(-10.6, -0.6, 1, 0.8);
  ctx.fillRect(-11, 2.4, 1, 0.8);
  // Body: emerald back, pale belly.
  const sheen = ["#2fc28a", "#5fd8a0", "#9be27a", "#3fb7b0"][Math.floor(frac(t * 0.6 + x * 0.01) * 4)];
  ctx.fillStyle = "#17805a";
  ctx.beginPath();
  ctx.ellipse(0, 1, 4.9, 2.6, 0, 0, tau);
  ctx.fill();
  ctx.fillStyle = "#e6eee4";
  ctx.beginPath();
  ctx.ellipse(0.8, 2.3, 3.4, 1.3, 0, 0, tau);
  ctx.fill();
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.ellipse(-0.4, -0.3, 3.4, 1, 0, 0, tau);
  ctx.fill();
  // Head and the ruby gorget.
  ctx.fillStyle = "#17805a";
  ctx.beginPath();
  ctx.arc(4.4, -0.7, 2.5, 0, tau);
  ctx.fill();
  ctx.fillStyle = sheen;
  ctx.fillRect(3.4, -3, 2.4, 0.9);
  const flash = Math.sin(t * 3.1 + x * 0.05) > 0.55;
  ctx.fillStyle = flash ? "#ff4f6e" : "#b8173c";
  ctx.beginPath();
  ctx.ellipse(5.2, 1.3, 2, 1.3, 0.2, 0, tau);
  ctx.fill();
  if (flash) {
    ctx.fillStyle = "#ffd7c4";
    ctx.fillRect(5.6, 0.8, 1, 0.8);
  }
  ctx.fillStyle = "#130b16";
  ctx.fillRect(5, -1.6, 1.1, 1.1);
  ctx.fillStyle = "#f6f4ea";
  ctx.fillRect(3.6, -1.3, 0.8, 0.7);
  // Needle beak.
  ctx.fillStyle = "#1a1220";
  ctx.beginPath();
  ctx.moveTo(6.4, -1.2);
  ctx.lineTo(14.2, -0.1);
  ctx.lineTo(6.4, 0.3);
  ctx.closePath();
  ctx.fill();
  // Near wing, in its blur.
  ctx.fillStyle = "#e6fff8";
  ctx.globalAlpha = alpha * 0.3;
  ctx.beginPath();
  ctx.moveTo(1, -0.4);
  ctx.lineTo(-6, -7.6);
  ctx.quadraticCurveTo(0.6, -10.4, 6.2, -6.4);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = alpha * 0.7;
  ctx.save();
  ctx.translate(1, -0.4);
  ctx.rotate(-1.9 - beat * 0.7);
  ctx.beginPath();
  ctx.ellipse(4.2, 0, 4.4, 1, 0, 0, tau);
  ctx.fill();
  ctx.restore();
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
    ctx.drawImage(sparkGlow, Math.round(x - 34), Math.round(y - 34));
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

  const home = () => ({ x: huitzilin.x, y: ground - 40 });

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
      setMode("hidden");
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
        setMode("hidden");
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
      else if (mode === "lead" || mode === "home" || (mode === "hidden" && !cameUp)) lead(dogX);
      else if (mode === "her" && stage === "learned") setMode("home");
    },
    // Off the shawl and over to the dog. Says "arrived" when it gets there,
    // and again if asked while it's already waiting beside him.
    summon(dogX) {
      if (place !== "village" || stage !== "locked") return false;
      if (mode === "beside") {
        fired.delete("arrived");
        return true;
      }
      if (mode === "summon") return true;
      living = false;
      bird.x = shawlBird.x;
      bird.y = shawlBird.y;
      bird.alpha = 1;
      lastDog = dogX;
      setMode("summon", shawlBird);
      return true;
    },
    summoned: () => mode === "summon" || mode === "beside",
    visible: () => mode !== "hidden" && mode !== "inside",
    // Still on its way somewhere (the scene keeps drawing, even with reduced motion).
    busy: () => mode !== "hidden" && mode !== "beside" && mode !== "home",
    x: () => bird.x,
    update(dt, t, { dogX, descentOpen = 0 }) {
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
    // In map coordinates.
    draw(ctx, t) {
      if (mode === "hidden" || mode === "inside") return;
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
