import * as THREE from "three";
import { yoruichiBody, yoruichiHead } from "./yoruichi";
import { CAT_BEATS, WAVE, burst, ghost, nekoBody, nekoHead, nekoNeck, personNeck, yachiruBody, yachiruHead } from "./cast";
import { HAM_BEATS, HOP, frog, hamsterBody, hamsterHead, hamsterNeck } from "./animals";
import { PETS, dogHead, robotHead } from "./pets";
import { fruits } from "./cards";
import { card, cardGeometry, paint, paintParts, paperMaterial, quality, trimmed, veil } from "./paper";
import { buildStreet, groundY, lean, strideY } from "./street";
import { pathfinder, stroller } from "./wander";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// A flat figure. Each pose is redrawn three times by hand, and cycling them
// gives the line the slight boil of drawn animation. Poses that already
// alternate, like steps, need only the one drawing.
// Only the first pose is painted straight away; the rest go on `jobs`, to be
// painted between frames, or at once if somebody needs them sooner.
function figure(w, h, scale, poses, once = /^$/, jobs = []) {
  const maps = {};
  const make = (name) => (maps[name] ??= Array.from({ length: calm() || once.test(name) ? 1 : 3 }, (_, i) => paint(w, h, (b) => b.at(0, 0, 0, () => poses[name](b), scale), { seed: 11 + i * 40, res: quality.res * 1.25, loose: 0.9, again: 0.12, dabs: false, bare: 1.2 })));
  const first = Object.keys(poses)[0];
  for (const name of Object.keys(poses)) if (name !== first) jobs.push(() => (maps[name] ? [] : make(name)));
  const material = paperMaterial(make(first)[0]);
  const mesh = new THREE.Mesh(cardGeometry(w, h, 0.08, 0.05, 8, true), material);
  mesh.castShadow = true;
  const root = new THREE.Group();
  root.add(mesh);
  let pose = first, turn = 0, facing = 0, light = 1;
  return {
    root, mesh, maps,
    pose: (name) => { pose = name; },
    face: (side) => { facing = side < 0 ? Math.PI : 0; },
    update(dt, t, dark) {
      const drawn = make(pose), map = drawn[Math.floor(t * 5) % drawn.length];
      material.uniforms.art.value = material.map = map;
      // Turning round is a sheet of paper being flipped. It narrows and widens
      // in place, so it never swings through a wall.
      turn += (facing - turn) * Math.min(1, dt * 13);
      const c = Math.cos(turn);
      mesh.scale.x = Math.sign(c || 1) * Math.max(0.05, Math.abs(c));
      light += ((dark ? 0 : 1) - light) * Math.min(1, dt * 8);
      material.uniforms.tone.value.setRGB(0.875 + 0.125 * light, 0.725 + 0.275 * light, 0.745 + 0.255 * light);
    },
  };
}

// A jointed figure: a body and a head, each cut into sheets that really do
// stand one in front of the other, so near and far limbs pass each other and
// shift apart as you walk by. Depths are in world units, back to front. Round
// little bodies that are all head have no `head` of their own.
const DEPTH = { behind: 0, far: 0.035, body: 0.1, near: 0.16, crown: 0.185, face: 0.2, fringe: 0.255, extra: 0.28, raised: 0.165, tail: 0.101 };
// A raised arm hangs level with her shoulder, or it would slide off it as the
// view moves, yet it has to pass in front of her hair. So its sheet stays put
// and only counts as being this much nearer.
const REACH = 0.14, eye = new THREE.Vector3();
function overHair(mesh, reach = REACH) {
  mesh.material.polygonOffset = true;
  mesh.onBeforeRender = (_, __, camera) => {
    if (camera.isPerspectiveCamera) mesh.material.polygonOffsetUnits = (-camera.near * reach * 2 ** 24) / camera.position.distanceToSquared(mesh.getWorldPosition(eye));
  };
}
function puppet({ scale, pen, neck, body, head, jobs }) {
  const root = new THREE.Group(), turned = new THREE.Group(), skull = new THREE.Group();
  root.add(turned); turned.add(skull);
  // Clear of the ground by the thickness of the ink under their feet
  turned.position.y = 0.032;
  const pieces = [body, head].filter(Boolean).map((spec, i) => {
    const maps = {}, sheets = {}, geometry = cardGeometry(spec.w, spec.h, spec.below, 0.02, 3, true);
    const make = (name) => (maps[name] ??= Array.from({ length: calm() || spec.once?.test(name) ? 1 : 3 }, (_, k) =>
      Object.fromEntries(Object.entries(paintParts(spec.w, spec.h, (b) => spec.draw(b, name), { below: spec.below, scale, pen, seed: 11 + k * 40, res: quality.res * 1.5 })).map(([n, c]) => [n, trimmed(c)]))));
    for (const name of spec.names.slice(1)) jobs.push(() => (maps[name] ? [] : make(name).flatMap((m) => Object.values(m))));
    const show = (drawn) => {
      for (const [n, map] of Object.entries(drawn)) {
        if (!sheets[n]) {
          // A lifted piece has no paper behind it, or its cut edge would show
          sheets[n] = new THREE.Mesh(n === "tail" ? cardGeometry(spec.w, spec.h, spec.below, 0, 1, true) : geometry, paperMaterial(map));
          if (n === "raised") overHair(sheets[n]);
          // A tail held up in front of his own head
          if (n === "tail") {
            overHair(sheets[n], 0.24);
            // Its cut edge is plain fur: keep the page from shining through it
            Object.assign(sheets[n].material, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
          }
          sheets[n].castShadow = true;
          (i ? skull : turned).add(sheets[n]);
        }
        const { material } = sheets[n];
        material.uniforms.art.value = material.map = map;
        const { u, v, w, h } = map.userData.crop, m = sheets[n];
        m.scale.set(w, h, 1);
        m.position.set((u + w / 2 - 0.5) * spec.w, v * spec.h - spec.below * (1 - h), DEPTH[n]);
      }
      for (const [n, m] of Object.entries(sheets)) m.visible = n in drawn;
    };
    show(make(spec.names[0])[0]);
    return { maps, sheets, make, show, names: spec.names, name: spec.names[0] };
  });
  let turn = 0, facing = 0, gaze = 1, light = 1;
  return {
    root, pieces,
    // Drops every drawing, to be made again as they are needed
    forget() { for (const p of pieces) for (const name of Object.keys(p.maps)) delete p.maps[name]; },
    get side() { return facing ? -1 : 1; },
    // `gaze` -1 looks back over the shoulder.
    pose: (b, h, look = 1) => { pieces[0].name = b; if (pieces[1]) pieces[1].name = h; gaze = look; },
    face: (side, now) => { facing = side < 0 ? Math.PI : 0; if (now) turn = facing; },
    update(dt, t, dark) {
      const redraw = Math.floor(t * 5);
      pieces.forEach((p, i) => { const drawn = p.make(p.name); p.show(drawn[(redraw + i) % drawn.length]); });
      if (neck) {
        const n = neck(pieces[0].name);
        skull.position.set((n.x * scale) / 100, (-n.y * scale) / 100, 0);
        skull.rotation.z = -n.r;
        skull.scale.x = gaze;
      }
      // Turning round narrows and widens the figure in place.
      turn += (facing - turn) * Math.min(1, dt * 13);
      const c = Math.cos(turn);
      turned.scale.x = Math.sign(c || 1) * Math.max(0.05, Math.abs(c));
      light += ((dark ? 0 : 1) - light) * Math.min(1, dt * 8);
      for (const p of pieces) for (const m of Object.values(p.sheets)) m.material.uniforms.tone.value.setRGB(0.875 + 0.125 * light, 0.725 + 0.275 * light, 0.745 + 0.255 * light);
    },
  };
}

// `everyone` also lets the pets that are not being played loose on the street.
export function createPaperWorld(host, { companion = "ghost", everyone = false, onNear, onFrame } = {}) {
  const small = Math.min(innerWidth, innerHeight) < 600;
  quality.res = small ? 1.3 : 1.7;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor(new THREE.Color().setStyle("#bfe0e4", THREE.LinearSRGBColorSpace));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const street = buildStreet({ small });
  scene.add(street.world);

  const sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  sun.position.copy(street.sun).multiplyScalar(26);
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 15, bottom: -15, near: 1, far: 60 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  const jobs = [];
  // The player's pet: the ghost floats, the rest walk, roll or hop.
  const beats = (name, n, draw) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${name}${i}`, (b) => draw(b, i)]));
  // The ghost's hem ripples over four drawings, whichever way it looks.
  const haunt = (mine) => figure(2.1, 1.6, 0.38, {
    ...beats("front", 4, (b, beat) => ghost(b, { beat })),
    ...beats("rest", 4, (b, beat) => ghost(b, { beat, turn: 0.5 })),
    ...beats("start", 4, (b, beat) => ghost(b, { beat, turn: 0.5, trail: 28 })),
    ...beats("side", 4, (b, beat) => ghost(b, { beat, turn: 0.5, trail: 62 })),
    ...beats("back", 4, (b, beat) => ghost(b, { beat, turn: Math.PI })),
  }, /./, mine);
  const run = (name, n) => Array.from({ length: n }, (_, i) => `${name}${i}`), eight = (name) => run(name, 8);
  const person = (body, head, spark) => puppet({
    scale: 0.245, neck: personNeck, jobs,
    body: { w: 1.9, h: 1.72, below: 0.08, draw: body, names: ["stand", ...eight("side"), "turned", ...run("lift", 2), ...run("wave", WAVE), ...eight("front"), ...eight("back"), "away"], once: /\d$/ },
    head: {
      w: 1.9, h: 1.75, below: 0.3, names: ["front-open", "side-open", "front-blink", "side-blink", "side-joy", "back-open"],
      draw: (b, name) => { head(b, ...name.split("-")); if (name === "side-joy") spark?.(b); },
    },
  });
  const cat = puppet({
    scale: 0.26, neck: nekoNeck, jobs,
    body: { w: 1.6, h: 1.25, below: 0.08, draw: nekoBody, names: [...run("sit", 6), ...run("walk", CAT_BEATS), ...run("down", 3), ...eight("creep"), ...eight("front"), ...eight("back"), "frontStill", "backStill"], once: /\d$/ },
    head: { w: 1.3, h: 1.2, below: 0.15, draw: (b, name) => nekoHead(b, ...name.split("-")), names: ["front-smile", "side-open", "front-open", "side-blink", "front-blink", "back-open"], once: /blink|back/ },
  });
  const hamster = puppet({
    scale: 0.2, pen: 1.25, neck: hamsterNeck, jobs,
    body: { w: 1.1, h: 0.82, below: 0.08, draw: hamsterBody, names: [...run("rest", 4), ...run("walk", HAM_BEATS), "lift", ...run("wave", 6), ...run("laugh", 2), ...eight("front"), ...eight("back"), "frontStill", "backStill"], once: /\d$/ },
    head: { w: 0.66, h: 0.5, below: 0.04, draw: (b, name) => hamsterHead(b, ...name.split("-")), names: ["side-open", "front-open", "side-blink", "front-blink", "side-joy", "back-open"], once: /blink|back/ },
  });
  const jumper = puppet({
    scale: 0.32, jobs,
    body: { w: 1.8, h: 1.45, below: 0.14, draw: frog, names: [...run("sit", 4), "blink", ...run("hop", HOP * 2), "lift", ...run("wave", 6), ...run("joy", 2), "frontSit", "frontBlink", "backSit", ...run("frontHop", HOP), ...run("backHop", HOP)], once: /\d$|[bB]link/ },
  });
  const people = [
    { id: "yachiru", who: person(yachiruBody, yachiruHead, (b) => b.part("extra", () => burst(b, 330, -380, 0.25, 1.3), { shade: 0 })), act: stroll, tall: 2.65, x: 1.3, z: 1.2, cheer: 0 },
    { id: "neko", who: cat, act: prowl, tall: 1.75, x: -2.5, z: 1.9, cheer: 0 },
    { id: "yoruichi", who: person(yoruichiBody, yoruichiHead), act: stroll, tall: 2.65, x: -5, z: 2.6, cheer: 0 },
    { id: "sheilfer", who: hamster, act: scurry, tall: 0.9, x: 1.9, z: 4, cheer: 0 },
    { id: "jiraiya", who: jumper, act: leap, tall: 1.12, x: 3.7, z: 0.9, cheer: 0 },
  ];
  // `stride` is the ground covered in one drawing of the walk. It has to match
  // how far a planted foot moves in the drawing, or the feet skate.
  // Where each of them likes to be. `look` is which way they stand there.
  const find = pathfinder(street.blocked, [-11.4, 14], [-10.2, 5]);
  const habits = {
    yachiru: { speed: 1.35, stride: 0.1225, seed: 3, places: [
      { x: 1.3, z: 1.2, stay: 4 }, { x: -3.6, z: -0.4, stay: 5, look: "away" }, { x: 2.6, z: 3.2, stay: 4 },
      { x: 10.2, z: 1.7, stay: 4 }, { x: 0.2, z: -3.1, stay: 3 }, { x: -1.4, z: 4.3, stay: 3 }, { x: -0.6, z: -9, stay: 5, look: "away" },
    ] },
    neko: { speed: 1, stride: 0.0377, settle: 0.3, creep: true, seed: 8, places: [
      { x: -2.5, z: 1.9, stay: 6 }, { x: 3.4, z: 0.2, stay: 4 }, { x: -9, z: 1.8, stay: 6 }, { x: 2.1, z: 4.4, stay: 5 },
      { x: 11.4, z: 2.8, stay: 6 }, { x: -0.6, z: -3.2, stay: 4 }, { x: -5.6, z: 3.6, stay: 6 }, { x: -0.5, z: -8.9, stay: 6 },
    ] },
    yoruichi: { speed: 1.5, stride: 0.1225, seed: 5, places: [
      { x: -5, z: 2.6, stay: 5 }, { x: 11.2, z: 0.7, stay: 5, look: "away" }, { x: 0.6, z: 3.9, stay: 4 }, { x: -7.6, z: 0.4, stay: 4 },
      { x: 3.6, z: 1.6, stay: 5 }, { x: 0.3, z: -7.6, stay: 5 }, { x: -2.2, z: 0.2, stay: 3 },
    ] },
    sheilfer: { speed: 0.72, stride: 0.025, seed: 13, places: [
      { x: 1.9, z: 4, stay: 5 }, { x: -7, z: 0.9, stay: 6 }, { x: -3.4, z: 4.2, stay: 4 }, { x: 0.4, z: -2.9, stay: 4 },
      { x: 9.8, z: 2.4, stay: 5 }, { x: -1.6, z: 0.4, stay: 4 }, { x: -9.4, z: 3, stay: 5 },
    ] },
    jiraiya: { speed: 1.15, stride: 1, hops: 0.78, seed: 21, places: [
      { x: 3.7, z: 0.9, stay: 6 }, { x: 3.9, z: 2.6, stay: 6 }, { x: 0.3, z: 0.4, stay: 4 }, { x: 1.4, z: 4.5, stay: 5 },
      { x: 10.6, z: 3, stay: 6 }, { x: -4.4, z: 1.2, stay: 4 },
    ] },
    dog: { speed: 1.7, seed: 34, places: [
      { x: -3.6, z: 3.9, stay: 4 }, { x: 2.4, z: 2, stay: 4 }, { x: -8.6, z: 1.2, stay: 5 }, { x: 0.8, z: -2.6, stay: 3 }, { x: 9.9, z: 3.4, stay: 4 }, { x: -6, z: 4.6, stay: 4 },
    ] },
    alien: { speed: 1.3, seed: 55, places: [
      { x: -7.2, z: 3.8, stay: 6 }, { x: -1.6, z: 0.2, stay: 5 }, { x: 2.2, z: 4.6, stay: 5 }, { x: -9.9, z: 2.2, stay: 6 }, { x: 11.6, z: 1.6, stay: 5 },
    ] },
    ghost: { speed: 1.3, seed: 89, places: [
      { x: -9.4, z: 4.2, stay: 5 }, { x: 0, z: -7.4, stay: 5 }, { x: -4.6, z: 1, stay: 5 }, { x: 2.6, z: 1.2, stay: 4 }, { x: -1.8, z: 4.8, stay: 5 },
    ] },
    robot: { speed: 1.15, seed: 144, places: [
      { x: -8.4, z: 0.4, stay: 6 }, { x: -2.8, z: 2.9, stay: 5 }, { x: 1.2, z: 0, stay: 5 }, { x: -5.6, z: 4.8, stay: 6 }, { x: 2.9, z: 3.6, stay: 5 },
    ] },
    slime: { speed: 1.35, seed: 233, places: [
      { x: 2.4, z: -0.4, stay: 5 }, { x: -6.4, z: 1.8, stay: 5 }, { x: 0.2, z: 4.8, stay: 4 }, { x: 10.4, z: 0.6, stay: 5 }, { x: -10.2, z: 0.8, stay: 6 },
    ] },
    axolotl: { speed: 0.85, seed: 377, places: [
      { x: 0.4, z: 1.9, stay: 5 }, { x: 12.2, z: 2.6, stay: 6 }, { x: -8, z: 4.8, stay: 5 }, { x: -3.2, z: 0.6, stay: 5 }, { x: 1.6, z: -2.2, stay: 4 },
    ] },
  };
  const enrol = (p) => {
    // Nobody blinks or sways in step with anybody else
    Object.assign(p, { hello: { up: 0, beat: 0 }, x0: Math.abs(p.x) });
    p.life = stroller(p, { ...habits[p.id], find, height: (x, z) => strideY(x, z, 0.17), stand: (x, z) => groundY(x, z, 0.17), room: street.room });
    p.who.root.position.set(p.x, 0, p.z);
    scene.add(p.who.root);
    return p;
  };
  people.forEach(enrol);
  // The pets. `self` is the one being played.
  const pets = {};
  let self = null, player = null;
  const pal = (id) => {
    if (pets[id]) return pets[id];
    const mine = [], [{ x, z }] = habits[id].places, look = PETS[id];
    return (pets[id] = enrol({ id, act: amble, top: 1.42, tall: (look?.top ?? 1.42) + 0.3, ...look, jobs: mine, who: look ? puppet({ ...look, jobs: mine }) : haunt(mine), x, z, cheer: 0, view: "front", steps: 0, glide: 0 }));
  };
  const wear = (id) => {
    if (self?.id === id) return;
    const next = pal(id), was = self;
    if (was && everyone) {
      // They change places, so nobody turns up on top of anybody else
      Object.assign(was, { x: next.x, y: next.y, z: next.z });
      was.life.march(null);
      people[people.indexOf(next)] = was;
    } else if (was) scene.remove(was.who.root);
    next.life.march(null);
    self = next;
    player = next.who;
    player.face(me.side, true);
    for (const m of Object.values(carried)) { m.position.y = self.top; player.root.add(m); }
    scene.add(player.root);
  };
  // Whatever the player is carrying rides above their head.
  const carried = {};
  const carry = (kind) => {
    if (kind) { carried[kind] ??= card(0.5, 0.56, (b) => fruits(b, kind, 20, 44, 0), { below: 0.04 }); player.root.add(carried[kind]); carried[kind].position.set(0, self.top, 0.02); }
    for (const [k, m] of Object.entries(carried)) m.visible = k === kind;
  };

  const me = { x: -0.7, z: 3.3, dx: 0, dz: 0, view: "front", side: 1, hold: false, y: 0, lean: 0 };
  wear(PETS[companion] ? companion : "ghost");
  if (everyone) for (const id of ["ghost", ...Object.keys(PETS)]) if (id !== self.id) people.push(pal(id));
  const turn = (side) => { me.side = side < 0 ? -1 : 1; player.face(side); };
  const keys = new Set();
  const stick = { x: 0, z: 0 };
  const names = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
  const down = (e) => { if (names[e.code]) { keys.add(names[e.code]); e.preventDefault(); } };
  const up = (e) => keys.delete(names[e.code]);
  const drop = () => { keys.clear(); stick.x = stick.z = 0; };
  // Drag anywhere to walk.
  let grab = null;
  const press = (e) => { grab = { id: e.pointerId, x: e.clientX, y: e.clientY }; renderer.domElement.setPointerCapture(e.pointerId); };
  const drag = (e) => {
    if (e.pointerId !== grab?.id) return;
    const x = (e.clientX - grab.x) / 46, z = (e.clientY - grab.y) / 46, l = Math.hypot(x, z);
    stick.x = l < 0.2 ? 0 : x / Math.max(1, l);
    stick.z = l < 0.2 ? 0 : z / Math.max(1, l);
  };
  const release = (e) => { if (e.pointerId === grab?.id) { grab = null; stick.x = stick.z = 0; } };
  addEventListener("keydown", down); addEventListener("keyup", up); addEventListener("blur", drop);
  const el = renderer.domElement;
  el.style.touchAction = "none";
  // A phone may take the graphics card away and hand it back empty
  el.addEventListener("webglcontextrestored", () => { for (const p of [self, ...people]) p.who.forget?.(); });
  el.addEventListener("pointerdown", press); el.addEventListener("pointermove", drag); el.addEventListener("pointerup", release); el.addEventListener("pointercancel", release);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 90);
  const eye = { x: me.x, y: 0, z: me.z };
  let reach = 15, pitch = 0.37, talkDrop = 1.1;
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h);
    camera.aspect = w / h;
    const tall = w < h;
    camera.fov = tall ? 40 : 30;
    reach = tall ? 14.8 : 16.8;
    pitch = tall ? 0.44 : 0.35;
    talkDrop = tall ? 2.45 : 1.85;
    camera.updateProjectionMatrix();
  };
  const watch = new ResizeObserver(resize);
  watch.observe(host);
  resize();

  let focus = null, zoom = 0, favour = null;
  let near = null, last = performance.now(), time = 0, frames = 0;
  const still = calm();
  function step(dt) {
    let x = stick.x + (keys.has("right") - keys.has("left")), z = stick.z + (keys.has("down") - keys.has("up"));
    const l = Math.hypot(x, z);
    if (l > 1) { x /= l; z /= l; }
    if (me.hold) x = z = 0;
    const was = [me.x, me.z];
    me.dx += (x - me.dx) * Math.min(1, dt * 14);
    me.dz += (z - me.dz) * Math.min(1, dt * 14);
    // Short legs: the smallest pet does not keep up with the others
    const go = 4.3 * (self.run ?? 1) * dt, vx = me.dx * go, vz = me.dz * go;
    // Only the street itself is solid. People are not, or a narrow place would
    // be a trap.
    if (!street.blocked(me.x + vx, me.z)) me.x += vx;
    if (!street.blocked(me.x, me.z + vz)) me.z += vz;
    const speed = Math.hypot(me.dx, me.dz);
    if (speed > 0.15) {
      // Keep the view it has until the other one is clearly right
      const across = Math.abs(me.dx) > Math.abs(me.dz) * (me.view === "side" ? 0.55 : 0.85);
      me.view = across ? "side" : me.dz < 0 ? "back" : "front";
      turn(across ? me.dx : 1);
    }
    let gliding = speed;
    // In conversation, stand beside the other person, never in front of them.
    if (me.spot) {
      const gx = me.spot.x - me.x, gz = me.spot.z - me.z, gap = Math.hypot(gx, gz);
      me.view = "side";
      gliding = 0;
      if (gap > 0.04) {
        const go = Math.min(gap, dt * 3.6);
        me.x += (gx / gap) * go; me.z += (gz / gap) * go;
        gliding = Math.min(1, gap * 2);
        if (Math.abs(gx) > 0.05) turn(gx);
      } else turn(me.spot.look);
    }
    const width = self.id === "ghost" ? 0.3 : 0.2, floor = groundY(me.x, me.z, width);
    me.y = Math.max(floor, me.y + (strideY(me.x, me.z, width) - me.y) * Math.min(1, dt * 14));
    me.lean += (lean(me.x, me.z) * 0.45 - me.lean) * Math.min(1, dt * 8);
    player.root.rotation.z = me.lean;
    const rise = trot(self, me.view, Math.hypot(me.x - was[0], me.z - was[1]), dt, gliding, speed > 0.15);
    player.root.position.set(me.x, me.y + rise, me.z);

    let closest = null, best = Infinity;
    for (const p of people) {
      p.life.update(dt, me, people.filter((o) => o !== p), focus === p.id || p.cheer > 0, Boolean(focus) && focus !== p.id && Math.hypot(p.x - me.x, p.z - me.z) < 3.4, Boolean(near) && near !== "stall" && near !== p.id);
      const d = Math.hypot(p.x - me.x, (p.z - me.z) * 0.9);
      // Whoever you walk towards, and then whoever you are already with, comes
      // before somebody passing by
      const ahead = ((p.x - me.x) * me.dx + (p.z - me.z) * me.dz) / (Math.hypot(p.x - me.x, p.z - me.z) || 1);
      const rank = p.id === favour ? 0 : d * (p.id !== near ? 1 : p.meeting ? 0.45 : 0.75) * (1 - ahead * 0.35);
      // Standing still, you stay with whoever you are with
      const kept = p.id === near && p.meeting && Math.hypot(me.dx, me.dz) < 0.15 && !favour;
      if (d < 1.95 && (kept || rank < best)) { best = kept ? -1 : rank; closest = p.id; }
      const greeting = p.meeting && !me.hold;
      if (p.meeting !== p.met) { p.met = p.meeting; p.since = time; }
      show(p, dt, greeting, p.z);
    }
    layer(dt);
    if (Math.hypot(me.x - street.stall.x, me.z - street.stall.z) < 2.6 && (!closest || favour === "stall")) closest = "stall";
    if (closest !== near) { near = closest; onNear?.(near); }
  }
  function show(p, dt, greeting, z) {
    // Anybody you are with turns to you
    p.act(p, dt, greeting, p.meeting || p.cheer > 0);
    p.cheer = Math.max(0, p.cheer - dt);
    const bounce = p.cheer > 0 && !still ? Math.abs(Math.sin(time * 9)) * 0.16 : 0;
    p.who.root.position.set(p.x, p.y + bounce + (p.air ?? 0), z);
    p.who.root.rotation.z = still || p.moving || p.act !== stroll ? 0 : Math.sin(time * 1.7 + p.x0 - 1.3) * 0.012;
  }
  // Somebody walking through somebody else would cut them into slices, as they
  // are both stacks of paper. Whoever is nearer is drawn a little nearer still,
  // so that one always passes in front of the other whole.
  const THICK = 0.36, order = new Map();
  function layer(dt) {
    const all = [self, ...people];
    for (const p of all) p.push = 0;
    all.forEach((a, i) => all.slice(i + 1).forEach((b) => {
      const key = a.id < b.id ? `${a.id} ${b.id}` : `${b.id} ${a.id}`, [p, q] = a.id < b.id ? [a, b] : [b, a], P = p === self ? me : p, Q = q === self ? me : q;
      const deep = P.z - Q.z, wide = Math.abs(P.x - Q.x);
      if (wide > 1.5 || Math.abs(deep) >= THICK) { order.delete(key); return; }
      // Once one is in front it stays there until the other is clearly past
      const was = order.get(key) ?? (deep >= 0 ? 1 : -1), front = deep * was < -0.1 ? -was : was;
      order.set(key, front);
      const need = ((THICK - deep * front) / 2) * Math.min(1, (1.5 - wide) / 0.4);
      p.push += front * need; q.push -= front * need;
    }));
    for (const p of all) {
      p.nudge = (p.nudge ?? 0) + (Math.max(-0.4, Math.min(0.4, p.push)) - (p.nudge ?? 0)) * Math.min(1, dt * 14);
      p.who.root.position.z += p.nudge;
    }
  }
  // Everybody in rows, to look them over. They walk, wave and laugh exactly as
  // they do on the street; only where they go is decided for them.
  let line = null;
  function parade(dt) {
    for (const p of line.all) {
      p.life.update(dt, me, [], false, false);
      const there = !p.moving && Math.hypot(p.x - p.home.x, p.z - p.home.z) < 0.08;
      p.meeting = there && line.move === "wave";
      p.cheer = there && line.move === "laugh" ? 0.3 : 0;
      if (p.meeting !== p.met || time - p.since > 4) { p.met = p.meeting; p.since = time; }
      show(p, dt, p.meeting, p.z);
    }
  }
  const post = (p, { x, z }) => Object.assign(p, { x, z, px: x, pz: z, home: { x, z } });
  function drill(move) {
    line.move = move;
    for (const p of line.all) {
      const { x, z } = p.home, far = Math.min(1.25, habits[p.id].speed * 0.8), deep = far * 0.5;
      p.life.march(move === "walk" ? [{ x: x + far, z }, { x: x - far, z }] : move === "pace" ? [{ x, z: z + deep }, { x, z: z - deep }] : [{ x, z }]);
    }
  }
  // Which way the player is from somebody
  const toMe = (p) => (line ? 1 : me.x - p.x);
  // Which drawing of a pet to show, whoever is steering it. Answers how far it
  // is off the ground.
  function trot(p, view, gone, dt, gliding, quick) {
    const { id, who } = p;
    if (id === "ghost") {
      // A ghost does not step: it hangs over the ground, dips and leans on.
      const ripple = still ? 0 : Math.floor(time * (quick ? 9 : 4)) % 4;
      who.pose(`${view === "side" ? (gliding > 0.75 ? "side" : gliding > 0.2 ? "start" : "rest") : view}${ripple}`);
      return still ? 0.1 : 0.11 + Math.sin(time * 2.6) * 0.035;
    }
    // Feet go by the ground they really cover, so they stop at a wall
    const rate = dt ? gone / dt / 4.3 : 0;
    p.going = rate > 0.06 ? 0.08 : Math.max(0, (p.going ?? 0) - dt);
    const on = p.going > 0 || (p.leap && p.steps % 8 > 0.5);
    if (on) p.steps += p.stride ? gone / p.stride : p.beat * Math.max(0.55, Math.min(1, rate)) * dt;
    else p.steps = 0;
    const beat = p.steps % 8, eyes = (time + p.x0) % 3.7 < 0.13 ? "blink" : "open";
    who.pose(on ? `${view}${Math.floor(beat)}` : `${view}Still${still ? 0 : Math.floor(time * p.pace) % 4}`, view === "back" ? "back-open" : `${view}-${eyes}`);
    return p.leap && on && beat > 0.7 && beat < 7.2 ? p.leap * Math.sin(((beat - 0.7) / 6.5) * Math.PI) : 0;
  }
  // A pet out on its own. It looks round at you a moment after it stops.
  function amble(p, dt, greeting, together) {
    if (p.moving) {
      p.view = Math.abs(p.dx) > Math.abs(p.dz) * (p.view === "side" ? 0.55 : 0.85) ? "side" : p.dz < 0 ? "back" : "front";
      p.who.face(p.view === "side" ? p.dx : 1);
      p.idle = 0;
    } else if (together) { p.view = "side"; towards(p); }
    else if ((p.idle += dt) > 0.6) { p.view = "front"; p.who.face(1); }
    p.glide += ((p.moving ? 1 : 0) - p.glide) * Math.min(1, dt * 8);
    p.air = trot(p, p.view, p.moving ? Math.hypot(p.x - p.px, p.z - p.pz) : 0, dt, p.glide, p.moving);
    p.px = p.x; p.pz = p.z;
  }
  // Which drawing of a person to show.
  function stroll(p, dt, greeting, together) {
    const { who } = p, eyes = (time + p.x0) % 3.4 < 0.14 ? "blink" : "open";
    if (together) towards(p);
    greet(p.hello, dt, p.cheer > 0 || (greeting && time - p.since > 0.2 && time - p.since < 2.6), p.moving && !p.cheer);
    const { up, beat } = p.hello;
    if (up > 0) who.pose(up < 1 ? `lift${up < 0.5 ? 0 : 1}` : `wave${Math.floor(beat) % WAVE}`, p.cheer > 0 ? "side-joy" : `side-${eyes}`);
    else if (p.moving) {
      // Side on unless they are really heading in or out of the picture
      if (Math.abs(p.dx) > Math.abs(p.dz) * 0.55) { who.pose(`side${p.gait % 8}`, `side-${eyes}`); who.face(p.dx); }
      else if (p.dz < 0) who.pose(`back${p.gait % 8}`, "back-open");
      else who.pose(`front${p.gait % 8}`, `front-${eyes}`);
    } else if (p.meeting) who.pose("turned", `side-${eyes}`);
    else if (p.life.place?.look) who.pose("away", "back-open");
    else who.pose("stand", `front-${eyes}`);
  }
  const towards = (p) => { if (Math.abs(toMe(p)) > 0.2) p.who.face(toMe(p)); };
  const hail = (p, dt, greeting) => { greet(p.hello, dt, greeting && time - p.since > 0.4 && time - p.since < 2.6, p.moving); return p.hello.up; };
  // Sheilfer trots about on four paws, and lifts one to say hello.
  function scurry(p, dt, greeting, together) {
    const { who } = p, eyes = (time + p.x0) % 3.8 < 0.14 ? "blink" : "open", up = hail(p, dt, greeting);
    if (p.moving) {
      p.heading = Math.abs(p.dx) > Math.abs(p.dz) * (p.heading === "side" ? 0.5 : 0.8) ? "side" : p.dz < 0 ? "back" : "front";
      who.face(p.heading === "side" ? p.dx : 1);
      const end = Math.floor((p.gait * 8) / HAM_BEATS) % 8;
      if (p.heading === "side") who.pose(`walk${p.gait % HAM_BEATS}`, `side-${eyes}`);
      else who.pose(`${p.heading}${end}`, p.heading === "back" ? "back-open" : `front-${eyes}`);
      return;
    }
    if (together) { p.heading = "side"; towards(p); }
    if (p.cheer > 0) who.pose(`laugh${still ? 0 : Math.floor(time * 7) % 2}`, "side-joy");
    else if (up > 0) who.pose(up < 1 ? "lift" : `wave${Math.floor(p.hello.beat * 0.75) % 6}`, `side-${eyes}`);
    else if (p.heading === "back" || p.heading === "front") who.pose(`${p.heading}Still`, p.heading === "back" ? "back-open" : `front-${eyes}`);
    // Her nose goes now and then
    else who.pose(`rest${!still && (time + p.x0) % 4 < 1.6 ? Math.floor(time * 7) % 4 : 0}`, `side-${eyes}`);
  }
  // Jiraiya hops, and sits with his throat going in between.
  function leap(p, dt, greeting, together) {
    const { who } = p, blink = (time + p.x0) % 4.4 < 0.15, end = Math.abs(p.dx) <= Math.abs(p.dz) * 0.55 ? (p.dz < 0 ? "back" : "front") : "";
    const up = hail(p, dt, greeting && !p.hop);
    p.air = 0;
    if (p.hop) {
      const beat = Math.min(HOP - 1, Math.floor(p.hop * HOP));
      if (beat < 2 || !p.heading) { p.heading = end || "side"; if (!end) who.face(p.dx); }
      who.pose(p.heading === "side" ? `hop${Math.min(HOP * 2 - 1, Math.floor(p.hop * HOP * 2))}` : `${p.heading}Hop${beat}`);
      if (p.hop > 0.2 && p.hop < 0.7) p.air = Math.sin(((p.hop - 0.2) / 0.5) * Math.PI) * 0.4;
      return;
    }
    if (together) { p.heading = "side"; towards(p); }
    if (p.cheer > 0) who.pose(`joy${still ? 0 : Math.floor(time * 6) % 2}`);
    else if (up > 0) who.pose(up < 1 ? "lift" : `wave${Math.floor(p.hello.beat * 0.75) % 6}`);
    else if (p.heading === "back" && !together) who.pose("backSit");
    else if (p.heading === "front" && !together) who.pose(blink ? "frontBlink" : "frontSit");
    else who.pose(blink ? "blink" : `sit${still ? 0 : Math.floor(time * 5) % 4}`);
  }
  // An arm goes up, rocks a few times, and comes down again from the middle of
  // a wave rather than from one end of it.
  function greet(hello, dt, on, off) {
    if (off) hello.up = 0;
    else if (on) { hello.up = Math.min(1, hello.up + dt / 0.17); if (hello.up >= 1 && !still) hello.beat += dt * 10.5; }
    else if (hello.up >= 1 && !still && Math.floor(hello.beat) % (WAVE / 2)) hello.beat += dt * 10.5;
    else hello.up = Math.max(0, hello.up - dt / 0.2);
    if (!hello.up) hello.beat = 0;
  }
  // Which drawing of Neko to show. He turns by way of a front view, sits down
  // and gets up in stages, and only moves his head once he is sitting.
  const lie = { view: "side", turning: 0, gaze: 1, glance: 0, held: 0 };
  function prowl(p, dt, greeting, together) {
    const eyes = time % 4.1 < 0.14 ? "blink" : "open", to = toMe(p);
    lie.turning -= dt; lie.glance -= dt; lie.held += dt;
    const turnTo = (side) => { if (Math.sign(side) !== cat.side) { cat.face(side, true); lie.turning = 0.16; } };
    if (p.moving) {
      const across = Math.abs(p.dx) > Math.abs(p.dz) * (lie.view === "side" ? 0.5 : 0.8), view = across ? "side" : p.dz < 0 ? "back" : "front";
      if (view !== lie.view && lie.held > 0.2) { lie.view = view; lie.held = 0; }
      if (lie.view === "side" && Math.abs(p.dx) > 0.12) turnTo(p.dx);
      const round = lie.view === "side" && lie.turning > 0 ? (p.dz < -0.3 ? "back" : "front") : lie.view;
      if (round !== "side") cat.pose(`${round}${(p.gait >> 1) % 8}`, round === "back" ? "back-open" : `front-${eyes}`);
      else cat.pose(p.slow ? `creep${(p.gait >> 1) % 8}` : `walk${p.gait % CAT_BEATS}`, `side-${eyes}`);
      lie.gaze = 1;
      return;
    }
    if (!p.sat && lie.view !== "side") { cat.pose(`${lie.view}Still`, lie.view === "back" ? "back-open" : `front-${eyes}`); return; }
    lie.view = "side";
    if (together && p.sat < 0.3 && Math.abs(to) > 0.2) turnTo(to);
    if (lie.turning > 0) { cat.pose("frontStill", `front-${eyes}`); return; }
    const gaze = together && Math.abs(to) > 0.2 ? Math.sign(to) * cat.side : together ? lie.gaze : 1;
    if (gaze !== lie.gaze) { lie.gaze = gaze; lie.glance = 0.14; }
    const body = p.sat >= 1 ? `sit${still ? 0 : Math.floor(time * 4.5) % 6}` : `down${Math.min(2, Math.floor(p.sat * 3))}`;
    if (lie.glance > 0) cat.pose(body, "front-open");
    else if (together || p.sat < 1) cat.pose(body, `side-${eyes}`, lie.gaze);
    else cat.pose(body, "front-smile");
  }
  const at = new THREE.Vector3(), from = new THREE.Vector3(), wide = [0, 0, 0, 1, 0];
  let over = 0;
  function look(dt) {
    const k = dt ? 1 - Math.exp(-dt * 4) : 1;
    const other = focus === "stall" ? { x: street.stall.x + 0.6, z: street.stall.z } : people.find((p) => p.id === focus);
    zoom += ((other ? 1 : 0) - zoom) * k;
    const tx = other ? (me.x + other.x) / 2 : me.x, deep = other ? (me.z + other.z) / 2 : me.z;
    eye.x += (THREE.MathUtils.clamp(tx, -7, 9.5) - eye.x) * k;
    eye.z += (THREE.MathUtils.clamp(deep, -8, 3.4) - eye.z) * k;
    eye.y += (me.y - eye.y) * k;
    const yaw = -eye.x * 0.018;
    // A lower aim lifts both faces clear of the words.
    const ty = eye.y + 2.2 - zoom * talkDrop, tz = eye.z - 0.9;
    const r = reach * (1 - zoom * 0.2), lean = pitch - zoom * 0.05;
    at.set(eye.x, ty, tz);
    camera.position.set(eye.x + Math.sin(yaw) * r * Math.cos(lean), ty + Math.sin(lean) * r, tz + Math.cos(yaw) * r * Math.cos(lean));
    // Over to the line-up and back
    over += ((line ? 1 : 0) - over) * (dt ? k : 1);
    if (line) {
      const one = line.all.find((p) => p.id === line.one), tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 2;
      const to = one ? [one.x, one.tall * 0.42 - 0.3, one.z, camera.aspect < 1 ? 7.4 + one.tall : 5 + one.tall * 1.4, 0.2] : [line.x, line.low, line.z, Math.max(line.wide / tan / camera.aspect, line.high / tan), line.up];
      if (!line.shot || !dt) line.shot = to; else line.shot = line.shot.map((v, i) => v + (to[i] - v) * k);
      wide.splice(0, 5, ...line.shot);
    }
    if (over > 0.001) {
      const [x, y, z, far, up] = wide;
      camera.position.lerp(from.set(x, y + Math.sin(up) * far, z + Math.cos(up) * far), over);
      at.lerp(from.set(x, y, z), over);
    }
    camera.lookAt(at);
  }
  // Whatever stands between the camera and the player turns see-through.
  function clear(dt) {
    for (const s of street.screens) {
      let hidden = Boolean(line) && s.z > 4.5;
      if (!line && s.z > me.z + 0.1) for (const h of [0.35, 1.05]) {
        const k = (camera.position.z - s.z) / (camera.position.z - me.z);
        const x = camera.position.x + (me.x - camera.position.x) * k - s.x, y = camera.position.y + (me.y + h - camera.position.y) * k;
        // An arch only hides what is not in its opening
        if (Math.abs(x) < s.half + 0.4 && y > s.low - 0.2 && y < s.high + 0.2 && !(Math.abs(x) < s.gap && y < s.high - 1.7)) hidden = true;
      }
      const to = hidden ? (line ? 0 : 0.24) : 1;
      if (Math.abs(to - s.now) < 0.004) { if (s.now === to) continue; s.now = to; } else s.now += (to - s.now) * Math.min(1, dt * 7);
      for (const m of s.materials) veil(m, s.now);
    }
  }
  const spot = new THREE.Vector3();
  const api = {
    me, street, renderer, camera,
    get near() { return near; },
    get frames() { return frames; },
    carry,
    people,
    get pet() { return self.id; },
    wear,
    // Stands everybody in rows (`rows` of ids, back to front), or lets them go
    lineup(rows) {
      if (rows) {
        drop();
        Object.assign(self, { x: me.x, y: me.y, z: me.z });
        const all = [self, ...people], tall = camera.aspect < 1, gap = tall ? 1.85 : 2.15, x = -3.9, z = tall ? 4.1 : 2.9;
        const most = Math.max(...rows.map((row) => row.length)), step = (tall ? 6.6 : 3.4) / (rows.length - 1 || 1);
        rows.forEach((row, j) => row.forEach((id, i) => {
          const p = all.find((q) => q.id === id);
          Object.assign(p, { was: [p.x, p.y, p.z], y: 0, hello: { up: 0, beat: 0 }, since: time, row: { x: x + (i - (row.length - 1) / 2) * gap, z: z + (j - (rows.length - 1) / 2) * step } });
          post(p, p.row);
        }));
        line = { all, x, z, one: null, wide: (most - 1) * gap + (tall ? 2.6 : 4.4), high: 8.2, up: tall ? 0.7 : 0.5, low: tall ? 0.7 : 0.1, move: "stand" };
        focus = null; me.spot = null; me.hold = false;
        drill("stand");
        if (near) { near = null; onNear?.(null); }
      } else if (line) {
        for (const p of line.all) { [p.x, p.y, p.z] = p.was; p.life.march(null); p.cheer = 0; p.who.root.visible = true; }
        Object.assign(me, { x: self.x, y: self.y, z: self.z, dx: 0, dz: 0, view: "front" });
        eye.x = me.x; eye.z = me.z;
        line = null;
      }
    },
    // What they all do there: stand, walk, pace, wave or laugh
    drill: (move) => { if (line) drill(move); },
    // Brings one of them out alone into the sun, or goes back to all of them
    inspect: (id) => {
      if (!line) return;
      line.one = id;
      for (const p of line.all) { p.who.root.visible = !id || p.id === id; post(p, p.id === id ? { x: -3.2, z: 3.5 } : p.row); }
      drill(line.move);
    },
    // Which prompt wins when two are in reach
    favour: (id) => { favour = id; },
    // Asks somebody to come over, or lets them go back to their day
    invite: (id, on = true) => { people.find((p) => p.id === id).invited = on; },
    // Stops the player and brings the camera in on whoever is talking.
    hold: (on, id = null) => {
      me.hold = on;
      focus = on ? id : null;
      if (!on) { me.spot = null; return; }
      drop();
      // At the stall, step aside so the fruit stays in view.
      if (id === "stall") me.spot = { id, x: street.stall.x + 2.85, z: street.stall.z + 0.05, look: -1 };
      const p = people.find((q) => q.id === id);
      if (!p || me.spot?.id === id) return;
      const side = me.x < p.x ? -1 : 1;
      const s = !street.blocked(p.x + side * 1.42, p.z + 0.12) ? side : street.room(p.x, p.z);
      if (!s) { me.spot = { id, x: me.x, z: me.z, look: p.x - me.x }; return; }
      me.spot = { id, x: p.x + s * 1.42, z: p.z + 0.12, look: -s };
    },
    cheer: (id, seconds = 2.6) => { people.find((p) => p.id === id).cheer = seconds; },
    // Where on screen a point above somebody's head is, or just below their feet
    above: (id, feet = false) => {
      const p = (line?.all ?? people).find((q) => q.id === id) ?? { x: street.stall.x, y: 0, z: street.stall.z - 1 };
      spot.set(p.x, p.y + (feet ? -0.12 : p.tall ?? 1.75), p.z).project(camera);
      return { x: ((spot.x + 1) / 2) * host.clientWidth, y: ((1 - spot.y) / 2) * host.clientHeight };
    },
    dispose() {
      renderer.setAnimationLoop(null);
      watch.disconnect();
      removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", drop);
      scene.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.uniforms?.art?.value?.dispose(); o.material.dispose(); } });
      renderer.dispose();
      el.remove();
    },
  };
  look(0);
  renderer.setAnimationLoop((now) => {
    const dt = THREE.MathUtils.clamp((now - last) / 1000, 0, 0.05);
    last = now;
    time += dt;
    frames++;
    const next = [self.jobs, jobs, ...Object.values(pets).map((p) => p.jobs)].find((list) => list.length);
    // Painting ahead waits its turn whenever a frame has come late
    if (frames > 2 && next && (dt < 0.02 || frames % 4 === 0)) for (const map of next.shift()()) renderer.initTexture(map);
    if (line) parade(dt);
    else step(dt);
    look(dt);
    clear(dt);
    street.tick(still ? 0 : time);
    player.update(dt, time, line ? street.shaded(self.x, self.z) : street.shaded(me.x, me.z));
    for (const p of people) p.who.update(dt, time, street.shaded(p.x, p.z));
    renderer.render(scene, camera);
    onFrame?.(api);
  });
  return api;
}

// A small portrait, from the same sheets laid flat.
const FACES = {
  yachiru: { body: yachiruBody, head: yachiruHead, neck: personNeck, pose: "turned", k: 0.15, foot: 146, at: 52 },
  yoruichi: { body: yoruichiBody, head: yoruichiHead, neck: personNeck, pose: "turned", k: 0.15, foot: 150, at: 50 },
  neko: { body: nekoBody, head: nekoHead, neck: nekoNeck, pose: "sit", k: 0.2, foot: 116, at: 50 },
  sheilfer: { body: hamsterBody, head: hamsterHead, neck: hamsterNeck, pose: "rest0", k: 0.22, foot: 96, at: 46 },
  jiraiya: { body: frog, pose: "sit0", k: 0.24, foot: 92, at: 50 },
  ghost: { body: (b) => b.part("body", () => ghost(b)), pose: "front0", k: 0.25, foot: 94, at: 50 },
  dog: { body: PETS.dog.body.draw, head: dogHead, view: "front", neck: PETS.dog.neck, pose: "frontStill0", k: 0.2, foot: 95, at: 50 },
  alien: { body: PETS.alien.body.draw, pose: "frontStill0", k: 0.24, foot: 92, at: 50 },
  robot: { body: PETS.robot.body.draw, head: robotHead, view: "front", neck: PETS.robot.neck, pose: "frontStill0", k: 0.2, foot: 94, at: 50 },
  slime: { body: PETS.slime.body.draw, pose: "frontStill0", k: 0.22, foot: 90, at: 50 },
  axolotl: { body: PETS.axolotl.body.draw, pose: "frontStill0", k: 0.215, foot: 88, at: 49 },
};
export function paintFace(canvas, id) {
  const ctx = canvas.getContext("2d"), s = canvas.width / 100, { body, head, neck, view = "side", pose, k, foot, at } = FACES[id], n = neck?.(pose);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const sheets = paintParts(1, 1.6, (b) => { body(b, pose); if (head) b.at(n.x, n.y, n.r, () => head(b, view, "open")); }, { below: 0, res: s, seed: 5, scale: k });
  for (const name of Object.keys(DEPTH)) if (sheets[name]) ctx.drawImage(sheets[name], (at - 50) * s, (foot - 160) * s);
}
