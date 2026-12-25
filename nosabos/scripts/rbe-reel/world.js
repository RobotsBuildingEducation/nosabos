// The reel's 3D shots, directed on embedded-sunset's real school. Runs inside
// a page on that project's dev server (record.mjs serves it there), so every
// robot, tool and part is the game's own. Each shot poses a build at a moment
// of its real choreography and moves its own camera.
import { SchoolWorld } from "/src/school/three/scene.js";
import { steps } from "/src/utility/content.jsx";
import { buildPlan } from "/src/school/plan.js";
import { sample } from "/src/school/three/motion.js";

const options = JSON.parse(document.getElementById("options").textContent);
const { width, height, scale, language, shot: name, outWidth, outHeight } = options;
const FPS = 30;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { const x = clamp(t); return x * x * (3 - 2 * x); };
const span = (t, a, b) => clamp((t - a) / (b - a));

const host = document.getElementById("host");
const plan = buildPlan(steps[language], steps.en);
const world = new SchoolWorld(host, {
  plan, language, dark: false, narrow: false, painted: true, exteriorOnly: name !== "safe",
});
const { engine, site, paint } = world;
const V3 = engine.camera.position.constructor;
const aspect = width / height;
const tall = aspect < 0.62;
engine.renderer.setPixelRatio(scale);
engine.renderer.setSize(width, height, false);

/* ------------------------------------------------------------- camera */

// A view of `at` from azimuth `az` (0 is the street, + is the east side)
// and elevation `el`, far enough to fit `w` by `h` metres in any shape.
let view = null;
function look({ at, eye, az = 0, el = 0.2, w = 6, h = 6, fov = 38, roll = 0 }) {
  view = { at, eye, az, el, w, h, fov, roll };
}
// Runs a camera through timed keys on one smooth curve. It eases in and out
// at the ends and keeps moving through the keys between them.
const DEFAULTS = { az: 0, el: 0.2, w: 6, h: 6, fov: 38, roll: 0 };
function path(keys, t) {
  const curve = (get) => {
    const slope = (i) => i === 0 || i === keys.length - 1
      ? 0 : (get(keys[i + 1]) - get(keys[i - 1])) / (keys[i + 1].t - keys[i - 1].t);
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1].t) i++;
    const [a, b] = [keys[i], keys[i + 1]];
    const d = b.t - a.t, x = clamp((t - a.t) / d), xx = x * x, xxx = xx * x;
    return (2 * xxx - 3 * xx + 1) * get(a) + (xxx - 2 * xx + x) * d * slope(i)
      + (3 * xx - 2 * xxx) * get(b) + (xxx - xx) * d * slope(i + 1);
  };
  const next = { at: [0, 1, 2].map((n) => curve((key) => key.at[n])) };
  if (keys[0].eye) next.eye = [0, 1, 2].map((n) => curve((key) => key.eye[n]));
  for (const name of Object.keys(DEFAULTS)) next[name] = curve((key) => key[name] ?? DEFAULTS[name]);
  look(next);
}
function aimCamera() {
  if (!view) return;
  const { at, eye, az, el, w, h, fov, roll } = view;
  const { camera } = engine;
  if (camera.fov !== fov) {
    camera.fov = fov;
    engine.outlineUniforms.uScale.value = (2 * Math.tan((fov * Math.PI) / 360)) / height;
  }
  const distance = Math.max(h, w / aspect) / (2 * Math.tan((fov * Math.PI) / 360));
  engine.look.set(...at);
  if (eye) camera.position.set(...eye);
  else camera.position.set(
    at[0] + distance * Math.sin(az) * Math.cos(el),
    Math.max(0.28, at[1] + distance * Math.sin(el)),
    at[2] + distance * Math.cos(az) * Math.cos(el),
  );
  camera.up.set(Math.sin(roll), Math.cos(roll), 0);
  camera.lookAt(engine.look);
  camera.updateProjectionMatrix();
}

// Where a fixed eye stands to fit a view.
function eyeFor({ at, az, el, w, h, fov }) {
  const distance = Math.max(h, w / aspect) / (2 * Math.tan((fov * Math.PI) / 360));
  return [
    at[0] + distance * Math.sin(az) * Math.cos(el),
    at[1] + distance * Math.sin(el),
    at[2] + distance * Math.cos(az) * Math.cos(el),
  ];
}

/* -------------------------------------------------------------- light */

// Day and night are two looks in the game. Read both once, then any moment
// between them can be mixed for a dusk.
const glass = [...engine.materials.values()].find((m) => m.transparent && m.color.getHex() === 0x4f8db4);
const read = () => ({
  sun: engine.sun.color.clone(), power: engine.sun.intensity,
  hemi: engine.hemi.color.clone(), ground: engine.hemi.groundColor.clone(), fill: engine.hemi.intensity,
  ink: engine.outlineUniforms.uInk.value.clone(), sky: engine.scene.background.clone(), fog: engine.scene.fog.color.clone(),
  max: paint.sunMax.value,
  glass: glass && { color: glass.color.clone(), emissive: glass.emissive.clone(), power: glass.emissiveIntensity },
});
const day = read();
world.setDark(true);
const night = read();
world.setDark(false);
function light(dusk) {
  paint.dusk.value = dusk;
  paint.sunMax.value = mix(day.max, night.max, dusk);
  engine.sun.color.copy(day.sun).lerp(night.sun, dusk);
  engine.sun.intensity = mix(day.power, night.power, dusk);
  engine.hemi.color.copy(day.hemi).lerp(night.hemi, dusk);
  engine.hemi.groundColor.copy(day.ground).lerp(night.ground, dusk);
  engine.hemi.intensity = mix(day.fill, night.fill, dusk);
  engine.outlineUniforms.uInk.value.copy(day.ink).lerp(night.ink, dusk);
  engine.scene.background.copy(day.sky).lerp(night.sky, dusk);
  engine.scene.fog.color.copy(day.fog).lerp(night.fog, dusk);
  if (!glass) return;
  // The panes go dark first and then the lamps come on behind them.
  glass.color.copy(day.glass.color).lerp(night.glass.color, clamp(dusk * 2));
  glass.emissive.copy(night.glass.emissive);
  glass.emissiveIntensity = 1.15 * clamp(dusk * 2 - 1);
}
// Shadows cover `reach` metres around a point, at a sharp resolution.
function shadows(reach) {
  const { shadow } = engine.sun;
  shadow.mapSize.setScalar(4096);
  shadow.map?.dispose();
  shadow.map = null;
  Object.assign(shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: 120 });
  shadow.camera.updateProjectionMatrix();
}
let sunAt = null;
const sun = (target, offset) => { sunAt = { target, offset }; };
function aimSun() {
  if (!sunAt) return;
  engine.sun.target.position.set(...sunAt.target);
  engine.sun.position.set(...sunAt.target.map((v, i) => v + sunAt.offset[i]));
  engine.sun.target.updateMatrixWorld();
}

/* ------------------------------------------------------------- builds */

// Puts the crew of a job to work, then holds the build at any moment.
function start(index) {
  world.progress(index, false);
  const task = world.prepareTask(plan.jobs[index]);
  engine.finish("trip");
  task.transit = 0;
  task.state = "building";
  for (const bot of task.crew) bot.heading = bot.look = bot.walk = 0;
  for (const track of task.schedule.tracks) if (track.proxy) track.proxy.visible = false;
  task.model.visible = true;
  site.ghost.visible = false;
  site.effects.visible = true;
  hold(task, 0);
  return task;
}
const PATHS = [141, 142, 143];
function hold(task, t) {
  if (t >= 1) {
    if (task.state !== "complete") task.showComplete();
    return;
  }
  task.progress = t;
  const k = clamp((t - 0.1) / 0.76);
  const section = PATHS.indexOf(task.id);
  if (section !== -1) site.pavedTo.value = mix(site.pavingEdges[section], site.pavingEdges[section + 1], k);
  for (const track of task.schedule.tracks) {
    sample(track, k);
    track.hook?.update(track, k);
  }
}

/* -------------------------------------------------------------- shots */

const HALL = -4.8;

const shots = {
  // Three roof sheets come down on their lines, seen from under the eaves.
  roof: {
    seconds: 3.4,
    setup() { this.task = start(6); shadows(13); },
    frame(t) {
      hold(this.task, mix(0.12, 0.87, t));
      path([
        { t: 0, at: [-20.8, 4.1, -1.6], az: 0.82, el: -0.09, w: 6.8, h: 6.8, fov: 52, roll: -0.05 },
        { t: 0.62, at: [-20.8, 3.9, -1.6], az: 0.36, el: 0.12, w: 7.2, h: 7.4, fov: 46, roll: 0 },
        { t: 1, at: [-21.4, 3.6, -1.6], az: 0.04, el: 0.34, w: 8.4, h: 8, fov: 42, roll: 0 },
      ], t);
    },
  },

  // Wick climbs the ladder as the rungs go in, and the camera climbs too.
  ladder: {
    seconds: 3.4,
    setup() { this.task = start(16); shadows(13); },
    frame(t) {
      hold(this.task, mix(0.2, 0.88, t));
      path([
        { t: 0, at: [-19.9, 2.0, 1.0], az: 0.46, el: 0.02, w: 6.9, h: 5.6, fov: 44 },
        { t: 0.55, at: [-20.2, 2.7, 0.9], az: 0.3, el: 0.06, w: 7.2, h: 5.6, fov: 44 },
        { t: 1, at: [-20.5, 3.2, 0.2], az: 0.1, el: 0.2, w: 8, h: 6.4, fov: 44 },
      ], t);
    },
  },

  // The whole hall goes up while days and nights pass over the site. Every
  // frame is several exposures, so the crews streak as in a real time-lapse.
  timelapse: {
    seconds: 5.8,
    blur: 3,
    jobs: [18, 19, 20, 21, 23, 24, 26, 28, 30, 31, 32, 33, 34, 35, 36, 37, 39, 42, 45, 48, 51, 54, 57, 58, 59, 60, 61, 63, 64, 66, 69, 71, 73, 76, 78, 80, 82, 86, 88, 89, 94, 97, 101, 104, 105],
    setup() { shadows(24); this.at = -1; },
    frame(t) {
      const x = Math.min(0.9999, t) * this.jobs.length;
      const at = Math.floor(x);
      if (at !== this.at) { this.at = at; this.task = start(this.jobs[at]); site.outline.visible = false; }
      hold(this.task, mix(0.2, 0.97, x - at));
      // Two days: the sun crosses from the west side to the east, then night.
      const days = t * 2.12 + 0.12;
      const hour = days % 1;
      const angle = mix(-1.15, 1.15, span(hour, 0, 0.72));
      sun([0, 3, HALL - 4], [26 * Math.sin(angle), 8 + 17 * Math.cos(angle), 15]);
      light(smooth(span(hour, 0.64, 0.74)) * (1 - smooth(span(hour, 0.92, 1))));
      path(tall
        ? [
          { t: 0, at: [-5.4, 5.2, HALL - 4], az: 0.98, el: 0.09, w: 9.5, h: 14, fov: 42 },
          { t: 1, at: [-1.2, 6.4, HALL - 4], az: 0.4, el: 0.05, w: 13, h: 14, fov: 42 },
        ]
        : [
          { t: 0, at: [-4.8, 4.3, HALL - 4], az: 0.95, el: 0.1, w: 13.5, h: 13, fov: 42 },
          { t: 1, at: [-0.6, 5.6, HALL - 4], az: 0.32, el: 0.05, w: 17.5, h: 13, fov: 42 },
        ], t);
    },
  },

  // Three jobs at once, one per manga panel.
  paving: {
    seconds: 3.9,
    setup() { this.task = start(1); shadows(13); },
    frame(t) {
      hold(this.task, mix(0.385, 0.6, t));
      // Ride alongside Paver, a little behind so its turns don't jolt.
      const paver = this.task.bots[0].root.position;
      this.x = this.x === undefined ? paver.x : mix(this.x, paver.x, 0.07);
      look({ at: [this.x + 0.7, 0.95, -1.2], az: mix(-0.16, 0.12, t), el: 0.2, w: 7.6, h: 3.7, fov: 34 });
    },
  },
  garden: {
    seconds: 3.9,
    setup() { this.task = start(100); shadows(13); },
    frame(t) {
      hold(this.task, mix(0.34, 0.95, t));
      look({ at: [4.2, 6.05, -8.2], az: mix(0.46, 0.12, t), el: 0.04, w: 5, h: 3.3, fov: 34 });
    },
  },
  solar: {
    seconds: 3.9,
    setup() { this.task = start(129); shadows(13); },
    frame(t) {
      hold(this.task, mix(0.16, 0.9, t));
      look({ at: [-8.1, 9.3, -9.4], az: mix(-0.66, -0.26, t), el: 0.42, w: 8, h: 5, fov: 34 });
    },
  },

  // Indoors: the records safe checks three sign-ins and opens for its owner.
  safe: {
    seconds: 2.8,
    async setup() {
      world.progress(138, false);
      const job = plan.jobs[138];
      this.task = world.prepareTask(job);
      world.fly(this.task.shot("action"), 0);
      this.task.perform(() => {});
    },
    // The checks take a while; skip to the last two.
    preroll: 2.2,
    rate: 1.4,
    frame(t) {
      // The whole board stays in the picture. Wider ones start with the
      // robot at its desk and end on the open safe.
      path(tall ? [
        { t: 0, at: [0, 2.5, 0], az: -0.2, el: 0.1, w: 6.1, h: 6, fov: 60 },
        { t: 1, at: [0.3, 2.5, 0], az: 0.2, el: 0.08, w: 6.2, h: 6, fov: 60 },
      ] : [
        { t: 0, at: [-1, 2.7, 0], az: -0.3, el: 0.08, w: 8.4, h: 5, fov: 44 },
        { t: 1, at: [1, 2.6, 0], az: 0.26, el: 0.08, w: 8.4, h: 5, fov: 44 },
      ], t);
    },
  },

  // Night shift: the sign goes up over the lit doorway.
  sign: {
    seconds: 3.2,
    setup() { this.task = start(106); shadows(13); light(1); paint.setDark(true); light(1); },
    frame(t) {
      hold(this.task, mix(0.2, 1, t));
      light(1);
      path([
        { t: 0, at: [-0.7, 3.7, -7.6], az: -0.72, el: -0.04, w: 5.6, h: 6, fov: 46 },
        { t: 1, at: [0.3, 4.5, -7.6], az: 0.34, el: -0.02, w: 7.6, h: 9, fov: 46 },
      ], t);
    },
  },

  // The ribbon is cut and the first class runs in. The camera runs through the
  // gate with them, then climbs out over the campus.
  opening: {
    seconds: 6,
    setup() {
      this.task = start(149);
      shadows(20);
      this.ran = false;
      this.center = [0, tall ? 6.8 : 5.4, -3.2];
      this.last = eyeFor({ at: this.center, az: -0.165, el: 0.27, w: tall ? 15 : aspect < 0.85 ? 20.5 : 25, h: 24, fov: 38 });
    },
    frame(t, s) {
      if (!this.ran) hold(this.task, Math.min(0.99, 0.5 + s * 0.6));
      if (s > 0.8 && !this.ran) {
        this.ran = true;
        hold(this.task, 1);
        this.task.leave();
        world.parade(plan.jobs[149].room);
      }
      sun([0, 0, 0], [-12, 20, 14]);
      path([
        { t: 0, eye: [-3.4, 1.2, 12.4], at: [0.2, 2.2, 3.4], fov: 48 },
        { t: 0.3, eye: [-0.6, 2.5, 10.2], at: [0.1, 1.7, 1.4], fov: 50 },
        { t: 0.55, eye: [0.5, 2.7, 5.6], at: [0, 2.2, -4], fov: 54 },
        { t: 1, eye: this.last, at: this.center, fov: 38 },
      ], t);
    },
  },
};

/* --------------------------------------------------------------- film */

const out = document.createElement("canvas");
out.width = outWidth;
out.height = outHeight;
const ctx = out.getContext("2d", { alpha: false });
let exposure = 0;
engine.onFrame = () => {
  ctx.globalAlpha = 1 / (exposure + 1);
  ctx.drawImage(engine.renderer.domElement, 0, 0, out.width, out.height);
};
engine.addTicker(() => { aimSun(); aimCamera(); });

const shot = shots[name];
const seconds = options.seconds || shot.seconds;
window.film = {
  frames: Math.round(seconds * FPS),
  async setup() {
    await shot.setup();
    if (shot.preroll) for (let t = 0; t < shot.preroll; t += 1 / FPS) await window.__clock.step(1000 / FPS);
  },
  async frame(i) {
    const n = shot.blur ?? 1;
    for (let k = 0; k < n; k++) {
      const at = (i + k / n) / (window.film.frames - 1);
      await shot.frame(clamp(at), at * seconds);
      exposure = k;
      engine.dirty = true;
      await window.__clock.step(((shot.rate ?? 1) * 1000) / FPS / n);
    }
    return out.toDataURL("image/jpeg", 0.94);
  },
};
// The signs are lettered in Rubik. Without it this never gets ready, and the
// recorder tries the shot again.
document.fonts.load('700 40px "Rubik"').then((faces) => { window.ready = faces.length > 0; });
