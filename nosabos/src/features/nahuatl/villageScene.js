import { createXolo, footfalls } from "./xolo.js";
import { drawXochitl, xochitl } from "./xochitl.js";
import { drawHotspot } from "./villageMagic.js";
import { createVillageWorld, village } from "./villageWorld.js";

const { width: WIDTH, height: HEIGHT, ground: PATH_Y, start: START } = village;
const WALK = 52; // relaxed walk (Shift, or a short drag)
const RUN = 118; // full trot
const EDGE = 29;
const SAVE_KEY = "nahuatl-village:v1";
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
    return {
      x: clamp(saved.x, EDGE, WIDTH - EDGE),
      facing: saved.facing === -1 ? -1 : 1,
      elapsed: Number.isFinite(saved.elapsed) ? Math.max(0, saved.elapsed) : 0,
    };
  } catch {
    return null;
  }
}

export function createVillageScene(canvas, { onLocation, onInteract, xochitlTarget } = {}) {
  const ctx = canvas.getContext("2d");
  const dog = createXolo();
  const world = createVillageWorld();
  const held = new Map();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const saved = restore();
  let stick = 0;
  let strolling = false;
  let paused = false;
  let x = saved?.x ?? START;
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
  let lastXochitlScreenX;
  // Starting beside something isn't arriving at it, so no cue on load.
  const near = new Map(
    village.hotspots.map((spot) => {
      const inside = Math.abs(x - spot.x) < spot.reach;
      return [spot.id, { glow: inside ? 1 : 0, inside, last: -Infinity }];
    }),
  );

  const lookAhead = () => facing * Math.min(64, canvas.width * 0.14) * (0.55 + 0.45 * Math.min(1, Math.abs(velocity) / RUN));
  const cameraTarget = () => clamp(x - canvas.width / 2 + lookAhead(), 0, WIDTH - canvas.width);

  function save() {
    try {
      sessionStorage.setItem(SAVE_KEY, JSON.stringify({ x: Math.round(x * 10) / 10, facing, elapsed }));
    } catch {
      // Private mode or storage full: the walk simply starts fresh next time.
    }
    lastSave = elapsed;
  }

  function paint() {
    const top = Math.round((HEIGHT - canvas.height) * 0.7);
    const left = Math.round(camera);
    const time = reducedMotion.matches ? 0 : elapsed;
    const pose = { phase, stride, gait, trot, time, attention: birdVisit, idle: idleTime };
    ctx.save();
    ctx.translate(0, -top);
    world.drawBehindDog(ctx, left, time, x, facing, birdVisit, elapsed);
    ctx.save();
    ctx.translate(-left, 0);
    for (const spot of village.hotspots) {
      const glow = near.get(spot.id).glow;
      if (glow > 0.01) drawHotspot(ctx, spot.x, spot.y, time, glow);
    }
    ctx.restore();
    const xochitlScreenX = xochitl.x - left;
    drawXochitl(ctx, xochitlScreenX, PATH_Y - 3, x <= xochitl.x ? -1 : 1, time, greeting);
    if (xochitlTarget && xochitlScreenX !== lastXochitlScreenX) {
      xochitlTarget.hidden = xochitlScreenX < 0 || xochitlScreenX >= canvas.width;
      xochitlTarget.style.left = `${xochitlScreenX / canvas.width * 100}%`;
      lastXochitlScreenX = xochitlScreenX;
    }
    dog(ctx, x - left, PATH_Y, facing, pose);
    world.drawFront(ctx, left, time, x, facing);
    world.drawWater(ctx, left, time, top, x, idleTime);
    ctx.restore();
    const location = village.zones.findIndex((zone) => x < zone.end);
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
    if (xochitlTarget) {
      const top = Math.round((HEIGHT - canvas.height) * 0.7);
      xochitlTarget.style.top = `${(PATH_Y - 3 - top) / canvas.height * 100}%`;
      xochitlTarget.style.setProperty("--npc-width", `${xochitl.width / canvas.width * 100}%`);
      xochitlTarget.style.setProperty("--npc-height", `${xochitl.height / canvas.height * 100}%`);
      lastXochitlScreenX = undefined;
    }
    camera = cameraTarget();
    paint();
  }

  // Arriving somewhere that can be interacted with: the spot lights up and
  // the page hears about it (it plays the cue). Leaving and coming straight
  // back doesn't repeat the cue.
  function checkHotspots(dt) {
    for (const spot of village.hotspots) {
      const state = near.get(spot.id);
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

  function frame(time) {
    request = 0;
    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    elapsed += dt;

    // Keys trot unless Shift is held; the touch stick is analog all the way
    // from a slow walk to a full trot. Turning around brakes harder.
    const key = paused ? 0 : Array.from(held.values()).at(-1) || 0;
    const target = key ? key * (strolling ? WALK : RUN) : paused ? 0 : stick * RUN;
    if (target) facing = Math.sign(target);
    const reversing = velocity && target && Math.sign(target) !== Math.sign(velocity);
    const rate = reversing ? 12 : Math.abs(target) > Math.abs(velocity) ? 4.5 : 7;
    velocity += (target - velocity) * (1 - Math.exp(-rate * dt));
    if (!target && Math.abs(velocity) < 0.4) velocity = 0;
    const previous = x;
    x = clamp(x + velocity * dt, EDGE, WIDTH - EDGE);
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

    const greet = !reducedMotion.matches && Math.abs(x - 497) < 85 && idleTime % 12 > 1 && idleTime % 12 < 7;
    const visit = birdVisit;
    birdVisit = clamp(birdVisit + (greet ? 0.48 : -0.74) * dt, 0, 1);
    if (visit < 0.97 && birdVisit >= 0.97) onInteract?.({ type: "visit", id: "huitzilin" });
    checkHotspots(dt);

    const goal = cameraTarget();
    camera += (goal - camera) * (1 - Math.exp(-4 * dt));
    paint();
    if (elapsed - lastSave > 1) save();
    const settling = gait > 0 || velocity || Math.abs(goal - camera) > 0.5;
    if (!request && (!reducedMotion.matches || held.size || stick || settling)) {
      request = requestAnimationFrame(frame);
    }
  }

  function wake() {
    if (!request && !document.hidden) {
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
      velocity = 0;
    }
    wake();
  }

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
      wake();
    },
    // While a panel is open the dog stays put and keys belong to the panel.
    setPaused,
    beginGreeting() {
      greeting = true;
      facing = x < xochitl.x ? 1 : -1;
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
