import { createXolo, footfalls } from "./xolo.js";
import { drawXochitl, xochitl } from "./xochitl.js";
import { drawXolotl, xolotl } from "./xolotl.js";
import { drawHotspot } from "./villageMagic.js";
import { createVillageWorld, village } from "./villageWorld.js";
import { createMictlanWorld, mictlan } from "./mictlanWorld.js";
import { drawCrossing, drawGroundBone, portals, villageBone } from "./villageQuestProps.js";
import { sceneDetail, setSceneDetail } from "./villageDetail.js";

// Both places share a frame height; each has its own width, people and portal.
const PLACES = {
  village: { layout: village, createWorld: createVillageWorld, npc: { ...xochitl, draw: drawXochitl, lift: -3 } },
  mictlan: { layout: mictlan, createWorld: createMictlanWorld, npc: { ...xolotl, draw: drawXolotl, lift: 0 } },
};
const HEIGHT = 360;
const WALK = 52; // relaxed walk (Shift, or a short drag)
const RUN = 118; // full trot
const EDGE = 29;
const CLOSE_TIME = 0.75;
const OPEN_TIME = 0.85;
const SAVE_KEY = "nahuatl-village:v1";
// Frame pacing: up to 60 a second while anything moves, 30 while the dog
// rests (the ambient magic still reads fine), never faster on 120 Hz screens.
// The slack lets a 60 Hz display keep every frame despite timer jitter.
const MOVING_FRAME_MS = 1000 / 60 - 3;
const RESTING_FRAME_MS = 1000 / 30 - 3;
// When drawing a frame keeps costing more than this, the device is
// struggling, and the scenes thin out their particles.
const SLOW_PAINT_MS = 8;
const WARMUP_FRAMES = 45;
// Tap targets, in game pixels: width and height above their anchor.
const PORTAL_TARGET = { w: 48, h: 32, below: 7 };
const BONE_TARGET = { w: 28, h: 20, below: 4 };
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const ease = (u) => u * u * (3 - 2 * u);

const keys = new Map([
  ["ArrowLeft", -1],
  ["KeyA", -1],
  ["ArrowRight", 1],
  ["KeyD", 1],
]);

// Where the dog was, so a reload, a hot update or a phone dropping the tab
// picks the walk back up instead of starting over.
function restore() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SAVE_KEY) || "null");
    if (!saved || !Number.isFinite(saved.x)) return null;
    const place = PLACES[saved.place] ? saved.place : "village";
    return {
      place,
      x: clamp(saved.x, EDGE, PLACES[place].layout.width - EDGE),
      facing: saved.facing === -1 ? -1 : 1,
      elapsed: Number.isFinite(saved.elapsed) ? Math.max(0, saved.elapsed) : 0,
    };
  } catch {
    return null;
  }
}

export function createVillageScene(canvas, { onLocation, onInteract, onPlace, targets = {} } = {}) {
  const ctx = canvas.getContext("2d");
  const dog = createXolo();
  const worlds = new Map();
  const held = new Map();
  const shownTargets = new Map();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const saved = restore();
  let placeId;
  let layout;
  let world;
  let npc;
  let portal;
  let near = new Map();
  let stick = 0;
  let strolling = false;
  let paused = false;
  let x = 0;
  let velocity = 0;
  let camera = 0;
  let facing = saved?.facing ?? 1;
  let phase = 0;
  let stride = 28;
  let gait = 0;
  let trot = 0;
  let elapsed = saved?.elapsed ?? 0;
  let lastSave = elapsed;
  let lastTime = 0;
  let idleTime = 0;
  let birdVisit = 0;
  let request = 0;
  let lastLocation;
  let greeting = false;
  let autopilot = null;
  let crossing = null;
  let boneOnLane = false;
  let carrying = false;
  let frozen = false;
  let moving = true;
  let paintCost = 0;
  let paintedFrames = 0;
  // Very small devices start light; everything else earns it by measurement.
  if ((navigator.deviceMemory && navigator.deviceMemory <= 2) ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)) setSceneDetail(0.5);

  const top = () => Math.round((HEIGHT - canvas.height) * 0.7);
  const lookAhead = () => facing * Math.min(64, canvas.width * 0.14) * (0.55 + 0.45 * Math.min(1, Math.abs(velocity) / RUN));
  const cameraTarget = () => clamp(x - canvas.width / 2 + lookAhead(), 0, Math.max(0, layout.width - canvas.width));
  const boneVisible = () => boneOnLane && placeId === "village";

  function enter(id, arrival) {
    const place = PLACES[id];
    placeId = id;
    layout = place.layout;
    npc = place.npc;
    portal = portals[id];
    if (!worlds.has(id)) worlds.set(id, place.createWorld());
    world = worlds.get(id);
    if (arrival) {
      x = arrival.x;
      facing = arrival.facing;
    }
    x = clamp(x, EDGE, layout.width - EDGE);
    velocity = 0;
    birdVisit = 0;
    // Starting beside something isn't arriving at it, so no cue on arrival.
    near = new Map(
      [...layout.hotspots, { id: "portal", x: portal.x, reach: 30 }].map((spot) => {
        const inside = Math.abs(x - spot.x) < spot.reach;
        return [spot.id, { spot, glow: inside ? 1 : 0, inside, last: -Infinity }];
      }),
    );
    camera = cameraTarget();
    lastLocation = undefined;
    shownTargets.clear();
    onPlace?.(id);
  }

  function save() {
    try {
      sessionStorage.setItem(SAVE_KEY, JSON.stringify({ place: placeId, x: Math.round(x * 10) / 10, facing, elapsed }));
    } catch {
      // Private mode or storage full: the walk simply starts fresh next time.
    }
    lastSave = elapsed;
  }

  // The buttons over the canvas follow what they stand for as the camera moves.
  function placeTarget(name, screenX, anchorY, w, h, show) {
    const element = targets[name];
    if (!element) return;
    const visible = show && screenX >= 0 && screenX < canvas.width;
    const key = visible ? `${screenX}|${anchorY}|${canvas.width}|${canvas.height}` : "hidden";
    if (shownTargets.get(name) === key) return;
    shownTargets.set(name, key);
    element.hidden = !visible;
    if (!visible) return;
    element.style.left = `${(screenX / canvas.width) * 100}%`;
    element.style.top = `${((anchorY - top()) / canvas.height) * 100}%`;
    element.style.setProperty("--npc-width", `${(w / canvas.width) * 100}%`);
    element.style.setProperty("--npc-height", `${(h / canvas.height) * 100}%`);
  }

  function paint() {
    const lift = top();
    const left = Math.round(camera);
    const time = reducedMotion.matches ? 0 : elapsed;
    const pose = { phase, stride, gait, trot, time, attention: birdVisit, idle: idleTime, carry: carrying };
    ctx.save();
    ctx.translate(0, -lift);
    world.drawBehindDog(ctx, left, time, x, facing, birdVisit, elapsed);
    ctx.save();
    ctx.translate(-left, 0);
    for (const { spot, glow } of near.values()) {
      if (spot.y && glow > 0.01) drawHotspot(ctx, spot.x, spot.y, time, glow);
    }
    if (boneVisible()) drawGroundBone(ctx, villageBone.x, villageBone.y, time);
    ctx.restore();
    npc.draw(ctx, npc.x - left, layout.ground + npc.lift, x <= npc.x ? -1 : 1, time, greeting);
    dog(ctx, x - left, layout.ground, facing, pose);
    world.drawFront(ctx, left, time, x, facing);
    world.drawWater(ctx, left, time, lift, x, idleTime);
    // What can be tapped keeps a small lit diamond over it.
    ctx.save();
    ctx.translate(-left, 0);
    drawHotspot(ctx, portal.x, portal.y - 18, time, 0.7 + 0.3 * near.get("portal").glow);
    if (boneVisible()) drawHotspot(ctx, villageBone.x, villageBone.y - 15, time, 0.9);
    ctx.restore();
    ctx.restore();
    if (crossing) {
      const amount = clamp(crossing.t / (crossing.closing ? CLOSE_TIME : OPEN_TIME), 0, 1);
      drawCrossing(ctx, crossing.cx, crossing.cy, amount, crossing.closing, elapsed, reducedMotion.matches);
    }
    const open = !crossing;
    placeTarget("npc", npc.x - left, layout.ground + npc.lift, npc.width, npc.height, open);
    placeTarget("portal", portal.x - left, portal.y + PORTAL_TARGET.below, PORTAL_TARGET.w, PORTAL_TARGET.h, open);
    placeTarget("bone", villageBone.x - left, villageBone.y + BONE_TARGET.below, BONE_TARGET.w, BONE_TARGET.h,
      open && boneVisible());
    const location = layout.zones.findIndex((zone) => x < zone.end);
    if (location !== lastLocation) {
      lastLocation = location;
      onLocation?.(location);
    }
  }

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const scale = Math.max(height / HEIGHT, width / 700);
    canvas.width = Math.max(1, Math.round(width / scale));
    canvas.height = Math.max(1, Math.round(height / scale));
    ctx.imageSmoothingEnabled = false;
    shownTargets.clear();
    camera = cameraTarget();
    paint();
  }

  // Arriving somewhere that can be interacted with: the spot lights up and
  // the page hears about it (it plays the cue). Leaving and coming straight
  // back doesn't repeat the cue.
  function checkHotspots(dt) {
    for (const state of near.values()) {
      const { spot } = state;
      const distance = Math.abs(x - spot.x);
      const inside = state.inside ? distance < spot.reach + 12 : distance < spot.reach;
      if (inside && !state.inside && elapsed - state.last > 4) {
        state.last = elapsed;
        onInteract?.({ type: "approach", id: spot.id });
      }
      state.inside = inside;
      state.glow = clamp(state.glow + (inside ? 3 : -2) * dt, 0, 1);
    }
  }

  // The crossing closes over the screen from one portal and opens from the other.
  function advanceCrossing(dt) {
    crossing.t += dt;
    if (crossing.closing && crossing.t >= CLOSE_TIME) {
      const arrival = portals[crossing.to];
      enter(crossing.to, { x: arrival.arrive, facing: arrival.face });
      crossing = { ...crossing, closing: false, t: 0, cx: portal.x - camera, cy: portal.y - top() };
    } else if (!crossing.closing && crossing.t >= OPEN_TIME) {
      crossing = null;
    }
  }

  // A rolling average of the paint cost; past warmup, a slow device steps
  // down to fewer particles (and once more if that still isn't enough).
  function measuredPaint() {
    const start = performance.now();
    paint();
    const cost = performance.now() - start;
    paintedFrames++;
    paintCost += (cost - paintCost) * 0.05;
    if (paintedFrames > WARMUP_FRAMES && paintCost > SLOW_PAINT_MS && sceneDetail() > 0.3) {
      setSceneDetail(sceneDetail() > 0.5 ? 0.5 : 0.3);
      paintedFrames = 0;
      paintCost = 0;
    }
  }

  function frame(time) {
    request = 0;
    if (lastTime && time - lastTime < (moving ? MOVING_FRAME_MS : RESTING_FRAME_MS)) {
      request = requestAnimationFrame(frame);
      return;
    }
    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    elapsed += dt;
    if (crossing) advanceCrossing(dt);

    // Keys trot unless Shift is held; the touch stick is analog all the way
    // from a slow walk to a full trot. A tap on something sends the dog
    // trotting over, until a key or the stick takes over again.
    const locked = paused || crossing;
    const key = locked ? 0 : Array.from(held.values()).at(-1) || 0;
    if (key || stick) autopilot = null;
    let target = key ? key * (strolling ? WALK : RUN) : locked ? 0 : stick * RUN;
    if (autopilot && !locked) {
      const dx = autopilot.x - x;
      if (Math.abs(dx) < 3) {
        const { done } = autopilot;
        autopilot = null;
        velocity = 0;
        target = 0;
        done?.();
      } else {
        target = Math.sign(dx) * clamp(Math.abs(dx) * 2.4, WALK * 0.6, RUN);
      }
    }
    if (target) facing = Math.sign(target);
    const reversing = velocity && target && Math.sign(target) !== Math.sign(velocity);
    const rate = reversing ? 12 : Math.abs(target) > Math.abs(velocity) ? 4.5 : 7;
    velocity += (target - velocity) * (1 - Math.exp(-rate * dt));
    if (!target && Math.abs(velocity) < 0.4) velocity = 0;
    const previous = x;
    x = clamp(x + velocity * dt, EDGE, layout.width - EDGE);
    const moved = x - previous;
    if (dt && Math.abs(moved) + 1e-6 < Math.abs(velocity * dt)) velocity = moved / dt;

    // Gait follows speed: an amble with short steps, a walk, then a trot
    // whose stride lengthens as it picks up pace.
    const speed = Math.abs(velocity);
    trot = ease(clamp((speed - 50) / 30, 0, 1));
    const walkStride = 21 + 7 * Math.min(1, speed / WALK);
    const trotStride = 30 + 14 * clamp((speed - 60) / (RUN - 60), 0, 1);
    stride = walkStride + (trotStride - walkStride) * trot;
    const before = phase;
    phase += (moved * facing) / stride;
    gait = clamp(speed / 12, 0, 1);
    for (const step of footfalls(before, phase, stride, gait, trot)) {
      if (gait > 0.6) world.footstep(x + facing * step.x, step.far, elapsed);
    }
    idleTime = gait > 0.05 ? 0 : idleTime + dt;

    if (placeId === "village") {
      const greet = !reducedMotion.matches && Math.abs(x - 497) < 85 && idleTime % 12 > 1 && idleTime % 12 < 7;
      const visit = birdVisit;
      birdVisit = clamp(birdVisit + (greet ? 0.48 : -0.74) * dt, 0, 1);
      if (visit < 0.97 && birdVisit >= 0.97) onInteract?.({ type: "visit", id: "huitzilin" });
    }
    checkHotspots(dt);

    const goal = cameraTarget();
    camera += (goal - camera) * (1 - Math.exp(-4 * dt));
    measuredPaint();
    if (elapsed - lastSave > 1) save();
    const settling = gait > 0 || velocity || Math.abs(goal - camera) > 0.5;
    moving = Boolean(held.size || stick || settling || autopilot || crossing);
    if (!request && !frozen && (!reducedMotion.matches || moving)) {
      request = requestAnimationFrame(frame);
    }
  }

  function wake() {
    if (!request && !document.hidden && !frozen) {
      lastTime = 0;
      request = requestAnimationFrame(frame);
    }
  }
  function keyDown(event) {
    if (event.key === "Shift") strolling = true;
    if (paused || !keys.has(event.code) || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    if (!event.repeat) {
      held.set(event.code, keys.get(event.code));
      moving = true;
      wake();
    }
  }
  function keyUp(event) {
    if (event.key === "Shift") strolling = false;
    held.delete(event.code);
  }
  function clearInput() {
    held.clear();
    stick = 0;
    strolling = false;
  }
  function visibility() {
    clearInput();
    save();
    cancelAnimationFrame(request);
    request = 0;
    wake();
  }

  function setPaused(value) {
    paused = Boolean(value);
    if (paused) {
      clearInput();
      autopilot = null;
      velocity = 0;
    }
    wake();
  }

  enter(saved?.place ?? "village", { x: saved?.x ?? village.start, facing });
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);
  window.addEventListener("blur", clearInput);
  window.addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", visibility);
  reducedMotion.addEventListener("change", wake);
  resize();
  wake();

  return {
    // Analog walk from the touch stick: -1 (left) to 1 (right).
    steer(value) {
      stick = paused ? 0 : clamp(value, -1, 1);
      if (stick) moving = true;
      wake();
    },
    // Behind a panel that covers the scene, stop drawing altogether: the
    // last frame stays on screen and the blur over it is computed once.
    setFrozen(value) {
      frozen = Boolean(value);
      if (frozen) {
        cancelAnimationFrame(request);
        request = 0;
      } else {
        moving = true;
        wake();
      }
    },
    // While a panel is open the dog stays put and keys belong to the panel.
    setPaused,
    // Trot to the portal or the bone, then let the page know.
    approach(name, done) {
      if (paused || crossing) return;
      const goal = name === "portal" ? portal.x : name === "bone" && boneVisible() ? villageBone.x : null;
      if (goal === null) return;
      autopilot = { x: clamp(goal, EDGE, layout.width - EDGE), done };
      moving = true;
      wake();
    },
    // Go through the portal here to the place on its other side.
    cross() {
      if (crossing) return;
      autopilot = null;
      clearInput();
      crossing = { to: portal.to, closing: true, t: 0, cx: portal.x - camera, cy: portal.y - top() };
      moving = true;
      wake();
    },
    setBone({ onLane, carried }) {
      boneOnLane = Boolean(onLane);
      carrying = Boolean(carried);
      shownTargets.delete("bone");
      wake();
    },
    beginGreeting() {
      greeting = true;
      facing = x < npc.x ? 1 : -1;
      setPaused(true);
    },
    endGreeting() {
      greeting = false;
      wake();
    },
    destroy() {
      save();
      cancelAnimationFrame(request);
      observer.disconnect();
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", clearInput);
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", visibility);
      reducedMotion.removeEventListener("change", wake);
    },
  };
}
