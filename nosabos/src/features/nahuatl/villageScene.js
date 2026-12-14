import { RES } from "./pixelArt.js";
import { createXolo, footfalls } from "./xolo.js";
import { drawXochitl, xochitl } from "./xochitl.js";
import { drawXolotl, xolotl } from "./xolotl.js";
import { drawHotspot } from "./villageMagic.js";
import { createVillageWorld, village } from "./villageWorld.js";
import { createMictlanWorld, mictlan } from "./mictlanWorld.js";
import { createFarmWorld, farm } from "./farmWorld.js";
import { abuelo, drawAbuelo } from "./abuelo.js";
import { createDialogueMotion } from "./villageDialogueMotion.js";
import { apanohuayan, createApanohuayanWorld } from "./apanohuayanWorld.js";
import { createHuitzilin, drawHuitzilin, drawStone, huitzilin } from "./huitzilin.js";
import { createHummingbirdGuide, drawLivingHummingbird, shawlIsEmpty } from "./hummingbird.js";
import {
  descents, doors, drawGroundBone, drawGroundCorn, drawGroundNote, drawPageTurn, farmEars, portals,
  villageBone,
} from "./villageQuestProps.js";
import {
  DOWN_PORTAL, LEVELS, UP_PORTAL, currentLevel, isLevel, levelById, levelLayout, noteXOf, noteYOf, notesHome,
  restoredSet,
} from "./mictlanLevels.js";
import { createLevelWorld } from "./levelWorld.js";
import { createTrial, wordX } from "./levelTrials.js";
import { drawMictecacihuatl, mictecacihuatl } from "./mictecacihuatl.js";
import { drawBundle, drawRestored } from "./villageRestored.js";
import { sceneDetail, setSceneDetail } from "./villageDetail.js";

// Every place shares a frame height; each has its own width, people and ways
// out. Someone who `talks: false` can't be tapped.
const PLACES = {
  village: { layout: village, createWorld: createVillageWorld, npc: { ...xochitl, draw: drawXochitl, lift: -3 } },
  mictlan: { layout: mictlan, createWorld: createMictlanWorld, npc: { ...xolotl, draw: drawXolotl, lift: 0 } },
  farm: { layout: farm, createWorld: createFarmWorld, npc: { ...abuelo, draw: drawAbuelo } },
  apanohuayan: { layout: apanohuayan, createWorld: createApanohuayanWorld, npc: { ...huitzilin, draw: drawHuitzilin } },
};
// The levels of Mictlan below Apanohuayan. Only the ninth has someone in it.
const NOBODY = { x: -100, width: 0, height: 0, lift: 0, talks: false, draw: () => {} };
for (const level of LEVELS) {
  PLACES[level.id] = {
    layout: levelLayout(level),
    createWorld: () => createLevelWorld(level),
    npc: level.id === "chicunamictlan" ? { ...mictecacihuatl, draw: drawMictecacihuatl } : NOBODY,
  };
}
const HEIGHT = 360;
// A smooth place (`layout.smooth`) is drawn at the screen's own resolution,
// up to this many screen pixels per game pixel.
const MAX_RES = 4;
const WALK = 52; // relaxed walk (Shift, or a short drag)
const RUN = 118; // full trot
const EDGE = 29;
const TURN_TIME = 1.1;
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
const DOOR_TARGET = { w: 30, h: 44, below: 4 };
const ITEM_TARGET = { w: 28, h: 24, below: 4 };
// Walking within this of something picks it up.
const PICKUP_REACH = 9;
// In the fog her memory can only be tapped once he's close to it.
const FOG_REACH = 120;
// The milpa's words fly at this height (levelWorld.js draws them there).
const WORD_Y = 260;
const WORDS_LEVEL = LEVELS.find((level) => level.trial.kind === "words");
// Everything the dog can pick up, by the name of its tap target. Every one
// works both ways: walking over it picks it up, and a tap sends him trotting
// over to it, so he picks it up as he gets there.
export const PICKUPS = [
  { name: "bone", kind: "bone" },
  ...farmEars.map((_, i) => ({ name: `ear${i}`, kind: "corn" })),
  { name: "memory", kind: "memory" },
  ...(WORDS_LEVEL?.trial.words ?? []).map(({ word }, i) => ({ name: `word${i}`, kind: "word", word })),
];
const EXITS = ["portal", "door", "descent", "up", "down"];
// Going down arrives at the level's way up, and back.
const TWIN = { up: "down", down: "up" };
const KNOCK_TIME = 0.45;
const FINALE_TIME = 11;
// The end, in seconds: she comes to his side and lays a hand on his
// shoulders, they walk the landing together, wade down into the river and
// swim out. Walking pace in px/s, and the length of the dog's walking stride.
const FINALE_MEET = 1.6;
const FINALE_WALK = [2, 5.4];
const FINALE_WADE = [5.4, 6.8];
const FINALE_SWIM = [6.8, 10.5];
const FINALE_PACE = 26;
const FINALE_STRIDE = 24.5;
// Where she walks beside him: by his flank, her hand on his back.
const FINALE_BESIDE = -12;
// How long the deeper portal takes to arrive once the hummingbird calls it.
const DESCENT_TIME = 2.4;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const ease = (u) => u * u * (3 - 2 * u);

const keys = new Map([
  ["ArrowLeft", -1],
  ["KeyA", -1],
  ["ArrowRight", 1],
  ["KeyD", 1],
]);

// The ways out of a place: the ripple portal on the water, the lone door in
// the fields, and the deeper portal below Itzcuintlan (once it has arrived:
// `deepOpen`). `mark` is where the lit diamond floats; `center` is where the
// crossing closes over the screen.
function exitsOf(id, deepOpen = true, downTo = null) {
  const exits = {};
  const portal = portals[id];
  const door = doors[id];
  const descent = deepOpen ? descents[id] : null;
  const passage = (spot, to) => ({
    ...spot, to, mark: spot.y - 18, center: spot.y, anchor: spot.y + PORTAL_TARGET.below, box: PORTAL_TARGET,
  });
  if (isLevel(id)) exits.up = passage(UP_PORTAL, "apanohuayan");
  if (id === "apanohuayan" && downTo) exits.down = passage(DOWN_PORTAL, downTo);
  if (portal) {
    exits.portal = { ...portal, mark: portal.y - 18, center: portal.y, anchor: portal.y + PORTAL_TARGET.below, box: PORTAL_TARGET };
  }
  if (descent) {
    exits.descent = {
      ...descent, mark: descent.y - 18, center: descent.y, anchor: descent.y + PORTAL_TARGET.below, box: PORTAL_TARGET,
    };
  }
  if (door) {
    exits.door = { ...door, mark: door.base - 46, center: door.base - 16, anchor: door.base + DOOR_TARGET.below, box: DOOR_TARGET };
  }
  return exits;
}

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

// `demo`: the scene plays for show (the links page's reel): no saved walk,
// no keys, at most 30 frames a second. `onFrame(dt)` runs at the start of
// every frame, before the dog moves, so a director can steer him.
export function createVillageScene(canvas, {
  onLocation, onInteract, onPlace, targets = {}, demo = false, onFrame,
} = {}) {
  const ctx = canvas.getContext("2d");
  // Until the first resize, the view is the canvas as it is.
  canvas.w ??= canvas.width;
  canvas.h ??= canvas.height;
  canvas.res ??= 1;
  const dog = createXolo();
  // In the dark places the dog wears a thin rim of the place's own light
  // (`world.rimLight`), so he never melts into the road.
  const RIM_W = 140;
  const RIM_H = 100;
  const rimLayer = document.createElement("canvas");
  const rimCtx = rimLayer.getContext("2d");
  const rimTint = document.createElement("canvas");
  const tintCtx = rimTint.getContext("2d");
  // On a slope he leans with it, turning about his feet (`tilt` radians).
  function drawDog(sx, ground, pose, tilt = 0) {
    const rim = world?.rimLight;
    if (tilt) {
      ctx.save();
      ctx.translate(sx, ground);
      ctx.rotate(tilt);
      ctx.translate(-sx, -ground);
    }
    if (!rim) {
      dog(ctx, sx, ground, facing, pose);
      if (tilt) ctx.restore();
      return;
    }
    // The rim layers follow the canvas's resolution.
    const res = canvas.res;
    if (rimLayer.width !== RIM_W * res) {
      rimLayer.width = rimTint.width = RIM_W * res;
      rimLayer.height = rimTint.height = RIM_H * res;
      rimCtx.imageSmoothingEnabled = canvas.smooth;
    }
    rimLayer.res = res;
    rimLayer.smooth = canvas.smooth;
    const ox = Math.round(sx) - RIM_W / 2;
    const oy = Math.round(ground) - (RIM_H - 12);
    rimCtx.setTransform(1, 0, 0, 1, 0, 0);
    rimCtx.clearRect(0, 0, rimLayer.width, rimLayer.height);
    rimCtx.setTransform(res, 0, 0, res, 0, 0);
    dog(rimCtx, RIM_W / 2 + (sx - Math.round(sx)), RIM_H - 12 + (ground - Math.round(ground)), facing, pose);
    tintCtx.globalCompositeOperation = "copy";
    tintCtx.drawImage(rimLayer, 0, 0);
    tintCtx.globalCompositeOperation = "source-in";
    tintCtx.fillStyle = rim;
    tintCtx.fillRect(0, 0, rimTint.width, rimTint.height);
    tintCtx.globalCompositeOperation = "source-over";
    // The rim is one fine pixel wide (a little wider on a smooth canvas).
    const edge = canvas.smooth ? 0.35 : 1 / RES;
    ctx.globalAlpha = 0.5;
    ctx.drawImage(rimTint, ox - edge, oy, RIM_W, RIM_H);
    ctx.drawImage(rimTint, ox + edge, oy, RIM_W, RIM_H);
    ctx.globalAlpha = 0.75;
    ctx.drawImage(rimTint, ox, oy - edge, RIM_W, RIM_H);
    ctx.globalAlpha = 1;
    ctx.drawImage(rimLayer, ox, oy, RIM_W, RIM_H);
    if (tilt) ctx.restore();
  }
  const worlds = new Map();
  const held = new Map();
  const shownTargets = new Map();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarsePointer = window.matchMedia("(pointer: coarse)");
  const saved = demo ? null : restore();
  let placeId;
  let layout;
  let world;
  let npc;
  let exits = {};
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
  let enteredAt = elapsed;
  let lastSave = elapsed;
  let lastTime = 0;
  let idleTime = 0;
  let birdVisit = 0;
  // The dog has sat still near the courtyard hummingbird: it comes to him.
  let birdGreets = false;
  let request = 0;
  let lastLocation;
  let greeting = false;
  let autopilot = null;
  let crossing = null;
  let boneOnLane = false;
  let carrying = false;
  // Ears of corn still lying in Abuelo's milpa, and whether one is in the
  // dog's mouth.
  let earsLeft = new Set();
  let cornCarried = false;
  // The hummingbird that leads the dog down to Huitzilin, its quest stage
  // (from the page), and the deeper portal's arrival at the east end of the
  // black river (0 to 1).
  const guide = createHummingbirdGuide();
  let birdStage = "locked";
  let birdKnown = false;
  let descentAmount = 0;
  let descentOpening = false;
  // Who a dialogue is with ("npc", or the hummingbird) and their reaction.
  let greetingNpc = false;
  let npcExpression = null;
  let npcMotion;
  // Act 2: each level's stage, the ending's, and what they bring back up top.
  let levelStages = {};
  let endingStage = "locked";
  let levelAnswered = false;
  let restored = new Set();
  let trial = null;
  let pickedUp = false;
  let knock = null;
  let finale = null;
  // Which way her stone faces once she has left it (as she stood up from it).
  let stoneFacing = -1;
  const finaleHer = createHuitzilin();
  const finaleDog = createXolo();
  let frozen = false;
  let moving = true;
  let paintCost = 0;
  let paintedFrames = 0;
  // Very small devices start light; everything else earns it by measurement.
  if ((navigator.deviceMemory && navigator.deviceMemory <= 2) ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)) setSceneDetail(0.5);

  const top = () => Math.round((HEIGHT - canvas.h) * 0.7);
  // Where his feet go here, how the road tips under him (averaged over his
  // length, so he leans into a pitch rather than snapping at each edge),
  // and how much of his stride carries him across rather than up.
  const groundAt = (px) => (layout.groundAt ? layout.groundAt(px) : layout.ground);
  const tiltAt = (px) => (layout.groundAt ? clamp(Math.atan2(groundAt(px + 10) - groundAt(px - 10), 20), -0.5, 0.5) : 0);
  const paceAt = (px) => Math.cos(tiltAt(px));
  const lookAhead = () => facing * Math.min(64, canvas.w * 0.14) * (0.55 + 0.45 * Math.min(1, Math.abs(velocity) / RUN));
  const cameraTarget = () => clamp(x - canvas.w / 2 + lookAhead(), 0, Math.max(0, layout.width - canvas.w));
  const boneVisible = () => boneOnLane && placeId === "village";

  // The deeper portal only counts as a way out of Itzcuintlan once it's here.
  const deepOpen = (id) => id !== "mictlan" || descentAmount >= 1;
  // The deep portal at the east end of Apanohuayan opens once he has met her,
  // onto the first level whose memory isn't home yet.
  const downTo = () => (birdStage === "learned" ? currentLevel(levelStages).id : null);
  const levelHere = () => levelById[placeId];
  // The level's trial runs until the note is delivered: on the way back with
  // it too. The memory lies on the ground only until he has it.
  const stageHere = () => levelStages[levelHere()?.id] || "locked";
  const trialLive = () => Boolean(levelHere() && trial && ["locked", "active", "carrying"].includes(stageHere()));
  const homeward = () => stageHere() === "carrying";
  const noteLive = () => trialLive() && !homeward();

  // What lies here for him to pick up, by name, and where it is at `clock`
  // (the milpa's words drift in the wind).
  function pickupsHere(clock = elapsed) {
    const items = new Map();
    if (boneVisible()) items.set("bone", villageBone);
    if (placeId === "farm") for (const i of earsLeft) items.set(`ear${i}`, farmEars[i]);
    const level = levelHere();
    if (level && noteLive() && !pickedUp && trial.ready()) {
      const noteX = noteXOf(level);
      if (level.trial.kind !== "fog" || Math.abs(x - noteX) < FOG_REACH) {
        items.set("memory", { x: noteX, y: noteYOf(level) });
      }
    }
    if (level && level === WORDS_LEVEL && trialLive() && !trial.ready()) {
      const { caught } = trial.view();
      level.trial.words.forEach((word, i) => {
        if (!caught.has(i)) items.set(`word${i}`, { x: wordX(word, i, clock), y: WORD_Y });
      });
    }
    return items;
  }

  function enter(id, arrival, via = null) {
    const place = PLACES[id];
    const leaving = placeId;
    placeId = id;
    enteredAt = elapsed;
    layout = place.layout;
    npc = place.npc;
    npcMotion = id === "village" || id === "farm" ? createDialogueMotion() : null;
    exits = exitsOf(id, deepOpen(id), downTo());
    // Keep only the place being entered and the one being left: each world
    // holds several large painted layers.
    for (const key of [...worlds.keys()]) if (key !== id && key !== leaving) worlds.delete(key);
    if (!worlds.has(id)) worlds.set(id, place.createWorld());
    world = worlds.get(id);
    world.setDescent?.(descentAmount);
    world.setDown?.(Boolean(downTo()));
    const level = levelById[id];
    trial = level ? createTrial(level) : null;
    if (trial && levelStages[level.id] === "learned") trial = null;
    if (trial && levelAnswered && level.trial.kind === "answer") trial.setAnswered();
    if (trial && levelStages[level.id] === "carrying") trial.setCarried();
    pickedUp = false;
    knock = null;
    world.setTrial?.(trial ? trial.view() : null);
    if (level) onInteract?.({ type: "level", id: "enter", level: level.id });
    if (arrival) {
      x = arrival.x;
      facing = arrival.facing;
    }
    x = clamp(x, EDGE, layout.width - EDGE);
    velocity = 0;
    birdVisit = 0;
    birdGreets = false;
    // Starting beside something isn't arriving at it, so no cue on arrival.
    near = new Map(
      [...layout.hotspots, ...Object.entries(exits).map(([name, exit]) => ({ id: name, x: exit.x, reach: 30 }))].map((spot) => {
        const inside = Math.abs(x - spot.x) < spot.reach;
        return [spot.id, { spot, glow: inside ? 1 : 0, inside, last: -Infinity }];
      }),
    );
    camera = cameraTarget();
    lastLocation = undefined;
    shownTargets.clear();
    // Between a pixel place and a smooth one, the canvas changes resolution.
    if (Boolean(layout.smooth) !== Boolean(canvas.smooth)) fit();
    guide.enter(id, birdStage, via, x, layout.ground);
    onPlace?.(id);
  }

  // The deeper portal arriving (or a reset taking it away) changes the ways out.
  function refreshExits() {
    exits = exitsOf(placeId, deepOpen(placeId), downTo());
    world?.setDown?.(Boolean(downTo()));
    for (const [name, exit] of Object.entries(exits)) {
      if (!near.has(name)) near.set(name, { spot: { id: name, x: exit.x, reach: 30 }, glow: 0, inside: false, last: -Infinity });
    }
    for (const name of EXITS) if (!exits[name]) near.delete(name);
    shownTargets.delete("descent");
  }

  function save() {
    if (demo) return;
    try {
      sessionStorage.setItem(SAVE_KEY, JSON.stringify({ place: placeId, x: Math.round(x * 10) / 10, facing, elapsed }));
    } catch {
      // Private mode or storage full: the walk simply starts fresh next time.
    }
    lastSave = elapsed;
  }

  // The end. She doesn't ride him: she comes to his side and rests a hand on
  // his shoulders, they walk the landing together and wade down into the
  // river, and out in the water she holds on beside him as he swims, behind
  // the hummingbird, into the mist by the far shore. Where the dog is (map
  // coordinates), how big, and how deep in the water they are.
  function finaleSpot() {
    const t = finale.t;
    const span = ([a, b]) => clamp((t - a) / (b - a), 0, 1);
    const walked = span(FINALE_WALK) * (FINALE_WALK[1] - FINALE_WALK[0]) * FINALE_PACE;
    const wade = ease(span(FINALE_WADE));
    const swim = span(FINALE_SWIM);
    return {
      t, walked, wade, swim,
      x: finale.dogX + walked + wade * 14 + swim * 44,
      y: layout.ground - wade * 26 - swim * 16,
      s: 1 - wade * 0.12 - swim * 0.33,
      depth: wade * 10 + swim * 5,
    };
  }

  function drawFinale(ctx, left, time) {
    const { t, walked, wade, x: mapX, y: fy, s, depth } = finaleSpot();
    const fx = mapX - left;
    // She walks from where she stood to his side, a little nearer to us.
    const meet = ease(clamp(t / FINALE_MEET, 0, 1));
    const fromX = finale.herX - finale.dogX;
    const herX = fromX + (FINALE_BESIDE - fromX) * meet;
    const herY = huitzilin.lift + (2 - huitzilin.lift) * meet;
    const toward = Math.abs(fromX - FINALE_BESIDE) > 3 && t < FINALE_MEET * 0.85 ? Math.sign(FINALE_BESIDE - fromX) : 1;
    const herSteps = Math.abs(herX - fromX) + walked;
    const onLand = wade < 0.35 && (t < FINALE_MEET || (t > FINALE_WALK[0] && t < FINALE_WADE[0] + 0.5));
    const sunk = clamp(depth / 15, 0, 1);
    ctx.save();
    ctx.globalAlpha = clamp((10.4 - t) / 2, 0, 1);
    ctx.translate(fx, fy);
    ctx.scale(s, s);
    // Below the water they aren't drawn: the river shows instead.
    if (depth > 0.5) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-90, -140, 180, 140 - depth);
      ctx.clip();
    }
    const travelled = mapX - finale.dogX;
    finaleDog(ctx, 0, sunk * 3, 1, {
      phase: travelled / FINALE_STRIDE, stride: FINALE_STRIDE, gait: t > FINALE_WALK[0] ? 1 : 0, trot: 0, time,
    });
    finaleHer(ctx, herX, herY + sunk * 7, toward, time, false, {
      met: true, seat: false, rest: t > FINALE_MEET * 0.75, walk: onLand ? herSteps / 16 : undefined,
    });
    if (depth > 0.5) {
      ctx.restore();
      // The waterline around them, and a wake trailing behind.
      const wl = -depth;
      ctx.globalAlpha *= clamp(depth / 4, 0, 1);
      ctx.fillStyle = "#9fe9dc";
      for (let k = 0; k < 7; k++) {
        const wx = -26 + k * 8 + Math.sin(time * 3 + k) * 1.5;
        ctx.fillRect(Math.round(wx), Math.round(wl + (k % 2)), 4, 1);
      }
      ctx.fillStyle = "#d4fff6";
      for (let k = 0; k < 4; k++) {
        const age = (time * 0.8 + k / 4) % 1;
        ctx.globalAlpha = clamp((10.4 - t) / 2, 0, 1) * (1 - age) * 0.8;
        ctx.fillRect(Math.round(-30 - age * 34), Math.round(wl + 1 + (k % 2)), Math.round(6 + age * 8), 1);
      }
    }
    ctx.restore();
    ctx.globalAlpha = clamp((10.4 - t) / 2, 0, 1);
    drawLivingHummingbird(ctx, fx + 40 * s + 20, fy - 34 * s - depth * s, 1, time, { scale: s });
    ctx.globalAlpha = 1;
  }

  // The buttons over the canvas follow what they stand for as the camera moves.
  function placeTarget(name, screenX, anchorY, w, h, show) {
    const element = targets[name];
    if (!element) return;
    const visible = show && screenX >= 0 && screenX < canvas.w;
    const key = visible ? `${screenX}|${anchorY}|${canvas.w}|${canvas.h}` : "hidden";
    if (shownTargets.get(name) === key) return;
    shownTargets.set(name, key);
    element.hidden = !visible;
    if (!visible) return;
    element.style.left = `${(screenX / canvas.w) * 100}%`;
    element.style.top = `${((anchorY - top()) / canvas.h) * 100}%`;
    element.style.setProperty("--npc-width", `${(w / canvas.w) * 100}%`);
    element.style.setProperty("--npc-height", `${(h / canvas.h) * 100}%`);
  }

  function paint() {
    const lift = top();
    // A smooth canvas scrolls by its own fine pixels, not whole game pixels.
    const left = canvas.smooth ? Math.round(camera * canvas.res) / canvas.res : Math.round(camera);
    const time = reducedMotion.matches ? 0 : elapsed;
    const noteCarried = LEVELS.some((level) => levelStages[level.id] === "carrying");
    const carry = noteCarried ? "note"
      : placeId === "farm" && cornCarried ? "corn" : carrying ? "bone" : cornCarried ? "corn" : false;
    const pose = { phase, stride, gait, trot, time, attention: birdVisit, idle: idleTime, carry };
    // With reduced motion it stays stitched on the shawl instead of flitting.
    const birdStill = reducedMotion.matches && guide.gardening();
    world.setBirdAway?.(shawlIsEmpty(birdStage, guide) && !birdStill);
    // A world can jolt the whole picture (the clashing mountains do).
    const [quakeX, quakeY] = (!reducedMotion.matches && world.quake?.(elapsed)) || [0, 0];
    // Everything is drawn in game pixels onto a canvas `res` times finer.
    ctx.setTransform(canvas.res, 0, 0, canvas.res, 0, 0);
    ctx.save();
    if (quakeX || quakeY) {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, canvas.w, canvas.h);
    }
    ctx.translate(quakeX, quakeY - lift);
    world.drawBehindDog(ctx, left, time, x, facing, birdVisit, elapsed);
    ctx.save();
    ctx.translate(-left, 0);
    if (!birdStill) guide.drawGarden(ctx, time);
    for (const { spot, glow } of near.values()) {
      if (spot.y && glow > 0.01) drawHotspot(ctx, spot.x, spot.y, time, glow);
    }
    if (boneVisible()) drawGroundBone(ctx, villageBone.x, villageBone.y, time);
    if (placeId === "farm") for (const i of earsLeft) drawGroundCorn(ctx, farmEars[i].x, farmEars[i].y, time, i);
    drawRestored(ctx, placeId, restored, time, xochitl.x);
    if (noteLive() && trial.ready()) drawGroundNote(ctx, noteXOf(levelHere()), noteYOf(levelHere()), time);
    if (placeId === "apanohuayan" && !finale) {
      const left = endingStage !== "locked" ? 0 : 1 - notesHome(levelStages) / LEVELS.length;
      drawBundle(ctx, huitzilin.x - 22, layout.ground - 4, birdStage === "learned" ? left : 1);
    }
    ctx.restore();
    // Huitzilin looks out over the water until she sees him.
    const waiting = placeId === "apanohuayan" && birdStage !== "learned" && !greeting;
    // After the end she has crossed, and the hummingbird with her.
    const gone = placeId === "apanohuayan" && endingStage === "learned";
    // Her stone stays where she left it.
    if (placeId === "apanohuayan" && (finale || gone)) {
      drawStone(ctx, huitzilin.x - left, layout.ground + huitzilin.lift, stoneFacing);
    }
    if (!finale && !gone) {
      const talking = greeting && greetingNpc;
      npc.draw(ctx, npc.x - left, layout.ground + npc.lift, waiting ? 1 : x <= npc.x ? -1 : 1, time,
        talking, {
          timeHere: Math.max(0, time - enteredAt),
          met: birdStage === "learned", expression: npcExpression,
          pose: npcMotion?.(talking ? npcExpression || "listen" : null, elapsed, reducedMotion.matches),
          trail: npcMotion?.trail,
        });
    }
    world.drawNear?.(ctx, left, time, x);
    if (finale) drawFinale(ctx, left, time);
    else drawDog(x - left, groundAt(x), pose, tiltAt(x));
    ctx.save();
    ctx.translate(-left, 0);
    if (!finale && !gone) guide.draw(ctx, time);
    if (noteLive() && trial.ready()) drawHotspot(ctx, noteXOf(levelHere()), noteYOf(levelHere()) - 22, time, 0.9);
    ctx.restore();
    world.drawFront(ctx, left, time, x, facing);
    world.drawWater(ctx, left, time, lift, x, idleTime);
    // What can be tapped keeps a small lit diamond over it.
    ctx.save();
    ctx.translate(-left, 0);
    for (const [name, exit] of Object.entries(exits)) {
      drawHotspot(ctx, exit.x, exit.mark, time, 0.7 + 0.3 * near.get(name).glow);
    }
    if (boneVisible()) drawHotspot(ctx, villageBone.x, villageBone.y - 15, time, 0.9);
    if (placeId === "farm") for (const i of earsLeft) drawHotspot(ctx, farmEars[i].x, farmEars[i].y - 15, time, 0.9);
    const items = pickupsHere(time);
    for (const [name, item] of items) {
      if (name.startsWith("word")) drawHotspot(ctx, item.x, item.y - 18, time, 0.9);
    }
    ctx.restore();
    ctx.restore();
    if (crossing) {
      drawPageTurn(ctx, crossing.page, clamp(crossing.t / TURN_TIME, 0, 1), crossing.heading, reducedMotion.matches);
    }
    const open = !crossing;
    const herGone = placeId === "apanohuayan" && endingStage === "learned";
    placeTarget("npc", npc.x - left, layout.ground + npc.lift, npc.width, npc.height,
      open && npc.talks !== false && !herGone && !finale);
    placeTarget("dogHint", x + facing * 6 - left, groundAt(x) - 46, 0, 0, open && !finale);
    for (const name of EXITS) {
      const exit = exits[name];
      placeTarget(name, exit ? exit.x - left : 0, exit?.anchor ?? 0, exit?.box.w ?? 0, exit?.box.h ?? 0, open && Boolean(exit));
    }
    for (const { name } of PICKUPS) {
      const item = items.get(name);
      placeTarget(name, item ? item.x - left : 0, item ? item.y + ITEM_TARGET.below : 0, ITEM_TARGET.w, ITEM_TARGET.h,
        open && Boolean(item));
    }
    const location = layout.zones.findIndex((zone) => x < zone.end);
    if (location !== lastLocation) {
      lastLocation = location;
      onLocation?.(location);
    }
  }

  // Sizes the canvas for the place: the view in game pixels, the canvas
  // itself RES times finer on the pixel grid, or as fine as the screen in a
  // smooth place.
  function fit() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return false;
    const scale = Math.max(height / HEIGHT, width / 700);
    const smooth = Boolean(layout?.smooth);
    // Phones cap at 3x (still Retina-sharp in portrait & landscape while
    // saving 44% fill-rate and 4x baked layer memory). A device that struggles
    // (see measuredPaint) steps down further.
    const cap = coarsePointer.matches
      ? (sceneDetail() >= 1 ? 3 : sceneDetail() > 0.4 ? 2.5 : 2)
      : (sceneDetail() >= 1 ? MAX_RES : sceneDetail() > 0.4 ? 3 : 2.5);
    const res = smooth ? clamp(Math.ceil(scale * (window.devicePixelRatio || 1) * 2) / 2, RES, cap) : RES;
    canvas.w = Math.max(1, Math.round(width / scale));
    canvas.h = Math.max(1, Math.round(height / scale));
    canvas.res = res;
    canvas.smooth = smooth;
    canvas.width = Math.round(canvas.w * res);
    canvas.height = Math.round(canvas.h * res);
    canvas.classList.toggle("is-smooth", smooth);
    ctx.imageSmoothingEnabled = smooth;
    ctx.imageSmoothingQuality = "medium";
    return true;
  }

  function resize() {
    if (!fit()) return;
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

  // The page of the place left behind turns away over the new one.
  function advanceCrossing(dt) {
    crossing.t += dt;
    if (crossing.t < TURN_TIME) return;
    const { onArrive } = crossing;
    crossing = null;
    onArrive?.();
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
      if (canvas.smooth) fit();
    }
  }

  function frame(time) {
    request = 0;
    if (lastTime && time - lastTime < (moving && !demo ? MOVING_FRAME_MS : RESTING_FRAME_MS)) {
      request = requestAnimationFrame(frame);
      return;
    }
    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    elapsed += dt;
    if (crossing) advanceCrossing(dt);
    if (onFrame) {
      onFrame(dt);
      // The director's calls wake the scene, which would restart the clock
      // for a frame that's already running.
      lastTime = time;
    }

    // Keys trot unless Shift is held; the touch stick is analog all the way
    // from a slow walk to a full trot. A tap on something sends the dog
    // trotting over, until a key or the stick takes over again. A `free`
    // page turn (the reel's cuts) lets him keep walking under it.
    const locked = paused || (crossing && !crossing.free) || knock || finale;
    const key = locked ? 0 : Array.from(held.values()).at(-1) || 0;
    if (key || stick) autopilot = null;
    // Trotting to something to pick up, he follows it if it drifts, and stops
    // once it's in his mouth.
    if (autopilot?.item) {
      const item = pickupsHere().get(autopilot.item);
      if (item) autopilot.x = clamp(item.x, EDGE, layout.width - EDGE);
      else autopilot = null;
    }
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
    // Up or down a pitch, the same stride carries him less far across.
    const pace = paceAt(x);
    x = clamp(x + velocity * pace * dt, EDGE, layout.width - EDGE);
    // Pushed back by a trial: he slides to where it starts.
    if (knock) {
      knock.t += dt;
      const k = Math.min(1, knock.t / KNOCK_TIME);
      x = knock.from + (knock.to - knock.from) * (1 - (1 - k) * (1 - k));
      velocity = 0;
      // He lands facing the trial again: east on the way in, west on the way back.
      facing = knock.to < knock.from ? 1 : -1;
      if (k >= 1) knock = null;
    }
    const moved = x - previous;
    if (dt && Math.abs(moved) + 1e-6 < Math.abs(velocity * pace * dt)) velocity = moved / (dt * pace);

    // Gait follows speed: an amble with short steps, a walk, then a trot
    // whose stride lengthens as it picks up pace.
    const speed = Math.abs(velocity);
    trot = ease(clamp((speed - 50) / 30, 0, 1));
    const walkStride = 21 + 7 * Math.min(1, speed / WALK);
    const trotStride = 30 + 14 * clamp((speed - 60) / (RUN - 60), 0, 1);
    stride = walkStride + (trotStride - walkStride) * trot;
    const before = phase;
    phase += (moved * facing) / pace / stride;
    gait = clamp(speed / 12, 0, 1);
    for (const step of footfalls(before, phase, stride, gait, trot)) {
      if (gait > 0.6) world.footstep(x + facing * step.x, step.far, elapsed);
    }
    idleTime = gait > 0.05 ? 0 : idleTime + dt;

    birdGreets = false;
    if (placeId === "village") {
      const home = guide.gardening();
      birdGreets = home && !reducedMotion.matches && Math.abs(x - guide.x()) < 110 && idleTime % 12 > 1 && idleTime % 12 < 7;
      const visit = birdVisit;
      birdVisit = clamp(birdVisit + (birdGreets ? 0.48 : -0.74) * dt, 0, 1);
      if (visit < 0.97 && birdVisit >= 0.97) onInteract?.({ type: "visit", id: "huitzilin" });
    }
    checkHotspots(dt);
    // The level's trial: a knock back, the wind, words caught, the memory.
    if (trialLive() && !finale) {
      // It pushes him back against the way he's going (the way he faces).
      const result = trial.update(dt, elapsed, { x, velocity: knock ? 0 : velocity, heading: facing, homeward: homeward() });
      if (result.knock !== undefined && !knock) {
        knock = { from: x, to: result.knock, t: 0 };
        autopilot = null;
        onInteract?.({ type: "trial", id: "knock", level: placeId });
      }
      if (result.drift && !knock) {
        // The wind can't blow him out past either end of the trial.
        const { from, to } = levelHere().trial;
        x = result.drift < 0
          ? clamp(x + result.drift * dt, from - 12, layout.width - EDGE)
          : clamp(x + result.drift * dt, EDGE, to + 12);
        if (velocity * result.drift < 0) velocity *= 1 - Math.min(1, dt * 6);
      }
      for (const event of result.events) {
        if (event === "hint") onInteract?.({ type: "trial", id: "hint", level: placeId });
        else if (event === "ready") moving = true;
        else if (event?.type === "word") onInteract?.({ ...event, type: "trial", id: "word", level: placeId });
      }
      world.setTrial?.(trial.view());
      if (noteLive() && !pickedUp && trial.ready() && Math.abs(x - noteXOf(levelHere())) < PICKUP_REACH) {
        pickedUp = true;
        onInteract?.({ type: "pickup", id: "memory", level: placeId });
      }
    }
    if (finale) {
      finale.t += dt;
      // The camera follows the swim.
      x = clamp(finaleSpot().x, EDGE, layout.width - EDGE);
      facing = 1;
      if (finale.t >= FINALE_TIME && !finale.over) {
        finale.over = true;
        finale.done?.();
      }
    }
    // The deeper portal arriving, and the hummingbird leading the way.
    if (descentOpening) {
      descentAmount = Math.min(1, descentAmount + dt / DESCENT_TIME);
      if (descentAmount >= 1) {
        descentOpening = false;
        refreshExits();
      }
    }
    if (placeId === "mictlan") world.setDescent?.(descentAmount);
    for (const event of guide.update(dt, elapsed, {
      dogX: x, facing, greet: birdGreets, still: reducedMotion.matches, descentOpen: descentAmount,
    })) {
      if (event === "arrive") {
        descentOpening = true;
        onInteract?.({ type: "guide", id: "open" });
      } else if (event.startsWith("through:")) {
        followThrough(event.slice("through:".length));
      } else {
        onInteract?.({ type: "guide", id: event });
      }
    }
    // He picks up the bone or an ear of corn by walking over it, as he does
    // her memory and the milpa's words in the levels (above).
    if (boneVisible() && !locked && Math.abs(x - villageBone.x) < PICKUP_REACH) {
      boneOnLane = false;
      carrying = true;
      onInteract?.({ type: "pickup", id: "omitl" });
    }
    if (placeId === "farm" && !locked) {
      for (const i of [...earsLeft]) {
        if (Math.abs(x - farmEars[i].x) >= PICKUP_REACH) continue;
        earsLeft.delete(i);
        onInteract?.({ type: "pickup", id: "centli", index: i });
      }
    }

    const goal = cameraTarget();
    camera += (goal - camera) * (1 - Math.exp(-4 * dt));
    measuredPaint();
    if (elapsed - lastSave > 1) save();
    const settling = gait > 0 || velocity || Math.abs(goal - camera) > 0.5;
    moving = Boolean(held.size || stick || settling || autopilot || crossing || descentOpening || guide.busy() || knock
      || finale || trialLive());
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

  // A picture of the frame on screen now: the page that turns away.
  function pictureOfScreen() {
    if (!canvas.width || !canvas.height) return null;
    const page = document.createElement("canvas");
    page.width = canvas.width;
    page.height = canvas.height;
    page.getContext("2d").drawImage(canvas, 0, 0);
    return page;
  }

  // Go through the portal (or the door) here to the place on its other side.
  // Every way out turns the scene like a page: keep a picture of the place
  // being left, arrive at once (at the twin exit), and turn the picture away
  // over it from the side he was heading.
  function crossExit(name = "portal") {
    const exit = exits[name];
    if (crossing || !exit) return;
    autopilot = null;
    clearInput();
    const page = pictureOfScreen();
    const heading = exit.x < layout.width / 2 ? -1 : 1;
    const arrivalName = TWIN[name] || name;
    const arrival = exitsOf(exit.to, true, downTo() || "tepeme")[arrivalName];
    enter(exit.to, { x: arrival.arrive, facing: arrival.face }, arrivalName);
    if (page) crossing = { via: name, page, heading, t: 0 };
    moving = true;
    wake();
  }

  // The hummingbird has gone through an exit: if the dog is close, he trots
  // after it and goes through too.
  function followThrough(name) {
    const exit = exits[name];
    if (!exit || paused || crossing || Math.abs(x - exit.x) > 80) return;
    autopilot = {
      x: clamp(exit.x, EDGE, layout.width - EDGE),
      done: () => {
        onInteract?.({ type: "guide", id: "through" });
        crossExit(name);
      },
    };
    moving = true;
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
  if (!demo) {
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", clearInput);
    window.addEventListener("pagehide", save);
  }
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
    // Where the dog is now (the quest helper points from here).
    where() {
      return { place: placeId, x };
    },
    // Trot to a way out, then let the page know; or to something to pick up
    // (one of PICKUPS), which he picks up as he reaches it, as if walked over.
    approach(name, done) {
      if (paused || crossing) return;
      const item = exits[name] ? null : pickupsHere().get(name);
      const goal = exits[name] ? exits[name].x : item ? item.x : null;
      if (goal === null) return;
      autopilot = { x: clamp(goal, EDGE, layout.width - EDGE), done, item: item ? name : null };
      moving = true;
      wake();
    },
    // Go through the portal (or the door) here to the place on its other side.
    cross: crossExit,
    // Bring this place's set piece (the clashing mountains) round so it
    // happens `after` seconds from now.
    cue(after) {
      world.cue?.(elapsed, after);
      wake();
    },
    setBone({ onLane, carried }) {
      boneOnLane = Boolean(onLane);
      carrying = Boolean(carried);
      shownTargets.delete("bone");
      wake();
    },
    // `left` lists the ears still lying in the milpa.
    setCorn({ left = [], carried }) {
      earsLeft = new Set(left.filter((i) => farmEars[i]));
      cornCarried = Boolean(carried);
      wake();
    },
    // A dialogue with the person here, or (target "bird") with the hummingbird.
    beginGreeting(target) {
      greeting = true;
      greetingNpc = target !== "bird";
      const toward = target === "bird" ? guide.x() : npc.x;
      facing = x < toward ? 1 : -1;
      setPaused(true);
    },
    endGreeting() {
      greeting = false;
      greetingNpc = false;
      npcExpression = null;
      wake();
    },
    // The person on the path can be speaking or listening.
    setNpcMood(expression) {
      npcExpression = expression || null;
      wake();
    },
    // Where the hummingbird quest is (locked, active, awake, open, learned).
    setHummingbird(stage) {
      const first = !birdKnown;
      const previous = birdStage;
      birdKnown = true;
      birdStage = stage;
      if (stage === "open" || stage === "learned") {
        if (!descentOpening) descentAmount = 1;
      } else {
        descentAmount = 0;
        descentOpening = false;
      }
      refreshExits();
      world.setDescent?.(descentAmount);
      if (first) guide.enter(placeId, stage, null, x, layout.ground);
      else if (previous !== stage) guide.setStage(stage, x);
      moving = true;
      wake();
    },
    // Act 2's progress: each level's stage, the ending's, and (on the ninth)
    // whether he has answered Mictecacihuatl.
    setStory({ stages = {}, ending = "locked", answered = false }) {
      const was = levelStages;
      levelStages = { ...stages };
      endingStage = ending;
      levelAnswered = Boolean(answered);
      restored = restoredSet(levelStages, endingStage);
      const level = levelHere();
      if (level) {
        if (levelStages[level.id] === "learned") trial = null;
        else if (!trial) trial = createTrial(level);
        if (answered && trial) trial.setAnswered();
        if (trial && levelStages[level.id] === "carrying") trial.setCarried();
        // A note given back (a reset) can be picked up again.
        if (was[level.id] !== levelStages[level.id] && ["locked", "active"].includes(levelStages[level.id])) pickedUp = false;
        world.setTrial?.(trial ? trial.view() : null);
      }
      refreshExits();
      moving = true;
      wake();
    },
    // The end: he swims out with Huitzilin. `done` runs once they fade into the mist.
    playFinale(done) {
      if (placeId !== "apanohuayan" || finale) return;
      setPaused(false);
      autopilot = null;
      clearInput();
      stoneFacing = x <= npc.x ? -1 : 1;
      finale = { t: 0, done, dogX: clamp(x, EDGE, layout.width - 170), herX: npc.x };
      moving = true;
      wake();
    },
    // Straight to a place (the return home, reel, or testing teleport). The
    // place being left turns away over it like a page, unless `turn` is
    // false; in the reel the dog can already walk underneath it.
    goTo(id, at, { facing: face = 1, turn = true, onArrive } = {}) {
      if (!PLACES[id]) return;
      const page = turn ? pictureOfScreen() : null;
      finale = null;
      crossing = null;
      autopilot = null;
      greeting = false;
      greetingNpc = false;
      npcExpression = null;
      clearInput();
      enter(id, { x: at ?? PLACES[id].layout.start, facing: face === -1 ? -1 : 1 });
      if (page) crossing = { via: "goTo", page, heading: 1, t: 0, free: demo, onArrive };
      save();
      paint();
      moving = true;
      wake();
      if (!page) onArrive?.();
    },
    // Calls the stitched hummingbird off the shawl to the dog. The page hears
    // { type: "guide", id: "arrived" } when it's there.
    summonHummingbird() {
      const called = guide.summon(x);
      if (called) {
        moving = true;
        wake();
      }
      return called;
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
