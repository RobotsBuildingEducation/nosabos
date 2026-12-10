import { RES } from "./pixelArt.js";
import { createVillageWorld, village } from "./villageWorld.js";
import { drawXochitl, xochitl } from "./xochitl.js";
import { createXolo } from "./xolo.js";

const HEIGHT = 360;
const FRAME_MS = 1000 / 30;
const DOG_X = xochitl.x - 46;
// The middle of the pair, and how far either sprite reaches past it.
const PAIR_X = (DOG_X + xochitl.x) / 2;
const PAIR_REACH = 40;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// The village as a living poster (the links page): the game's own painters,
// a slow drift along the lane past Xochitl and the resting xolo, in the
// visitor's own time of day. It only draws while started, at 30 fps.
// wideFocus: where across a wide view the pair stands (the card is on the
// other side): 0.7 for left-to-right pages, 0.3 for right-to-left.
export function createVillagePoster(canvas, { wideFocus = 0.7 } = {}) {
  const ctx = canvas.getContext("2d");
  const world = createVillageWorld();
  const dog = createXolo();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const born = performance.now();
  let frame = 0;
  let last = 0;
  let running = false;

  function fit() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return false;
    const width = clamp(Math.round((w / h) * HEIGHT), 1, village.width);
    // Drawn in game pixels on a canvas RES times finer, like the game.
    if (canvas.w !== width || canvas.height !== HEIGHT * RES) {
      canvas.w = width;
      canvas.h = HEIGHT;
      canvas.res = RES;
      canvas.width = width * RES;
      canvas.height = HEIGHT * RES;
    }
    ctx.setTransform(RES, 0, 0, RES, 0, 0);
    ctx.imageSmoothingEnabled = false;
    return true;
  }

  function draw(now = performance.now()) {
    if (!fit()) return;
    const still = reduced.matches;
    const t = still ? 0 : (now - born) / 1000;
    const span = Math.max(0, village.width - canvas.w);
    // On wide screens the page's card sits beside Xochitl and the xolo; on
    // tall phones it's above them.
    const focus = canvas.w > 400 ? wideFocus : 0.5;
    const home = clamp(PAIR_X - canvas.w * focus, 0, span);
    // The drift never carries the pair out of a narrow (phone) view.
    const reach = Math.max(0, canvas.w / 2 - PAIR_REACH);
    const drift = still ? 0 : Math.sin(t / 14) * Math.min(150, span / 2, reach);
    const camera = Math.round(clamp(home + drift, 0, span));
    const pose = { phase: 0, stride: 28, gait: 0, trot: 0, time: t, attention: 0, idle: t, carry: false };
    world.drawBehindDog(ctx, camera, t, DOG_X, 1, 0, t);
    drawXochitl(ctx, xochitl.x - camera, village.ground - 3, -1, t, false);
    dog(ctx, DOG_X - camera, village.ground, 1, pose);
    world.drawFront(ctx, camera, t, DOG_X, 1);
    world.drawWater(ctx, camera, t, 0, DOG_X, t);
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < FRAME_MS - 2) return;
    last = now;
    draw(now);
  }

  return {
    start() {
      if (running) return;
      running = true;
      draw();
      if (!reduced.matches) frame = requestAnimationFrame(tick);
    },
    stop() {
      running = false;
      cancelAnimationFrame(frame);
    },
    // A still frame after a resize while paused or with reduced motion.
    redraw() {
      if (!running || reduced.matches) draw();
    },
  };
}
