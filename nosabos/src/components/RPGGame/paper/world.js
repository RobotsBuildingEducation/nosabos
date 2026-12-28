import * as THREE from "three";
import { yoruichiBody, yoruichiHead } from "./yoruichi";
import { CAT_BEATS, WAVE, burst, nekoBody, nekoHead, nekoNeck, personNeck, yachiruBody, yachiruHead } from "./cast";
import { HAM_BEATS, HOP, frog, hamsterBody, hamsterHead, hamsterNeck } from "./animals";
import { DEPTH, calm, petFigure, puppet, walkPet } from "./actors";
import { PETS, dogHead, ghost, robotHead } from "./pets";
import { createFinds } from "./finds";
import { LIGHT, veil } from "./paper";
import { SEEN, createSigns } from "./signs";
import { paintParts, quality } from "./sheets";
import { buildStreet } from "./street";
import { pathfinder, stroller } from "./wander";

// `build` makes the place itself: the street, or one of maps/. `cast` is who
// lives there, and `everyone` also lets out the pets that are not being played.
// `onNear` says who or what is in reach, `onUse` that the player wants it.
export function createPaperWorld(host, { build = buildStreet, companion = "ghost", everyone = false, onNear, onUse, onFrame } = {}) {
  const small = Math.min(innerWidth, innerHeight) < 600;
  quality.res = small ? 1.3 : 1.7;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const street = build({ small }), { groundY, strideY, lean } = street;
  renderer.setClearColor(new THREE.Color().setStyle(street.sky, THREE.LinearSRGBColorSpace));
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
  const run = (name, n) => Array.from({ length: n }, (_, i) => `${name}${i}`), eight = (name) => run(name, 8);
  const person = (body, head, spark) => puppet({
    scale: 0.245, neck: personNeck, jobs,
    body: { w: 1.9, h: 1.72, below: 0.08, draw: body, names: ["stand", ...eight("side"), "turned", ...run("lift", 2), ...run("wave", WAVE), ...eight("front"), ...eight("back"), "away"], once: /\d$/ },
    head: {
      w: 1.9, h: 1.75, below: 0.3, names: ["front-open", "side-open", "front-blink", "side-blink", "side-joy", "back-open"],
      draw: (b, name) => { head(b, ...name.split("-")); if (name === "side-joy") spark?.(b); },
    },
  });
  const cat = () => puppet({
    scale: 0.26, neck: nekoNeck, jobs,
    body: { w: 1.6, h: 1.25, below: 0.08, draw: nekoBody, names: [...run("sit", 6), ...run("walk", CAT_BEATS), ...run("down", 3), ...eight("creep"), ...eight("front"), ...eight("back"), "frontStill", "backStill"], once: /\d$/ },
    head: { w: 1.3, h: 1.2, below: 0.15, draw: (b, name) => nekoHead(b, ...name.split("-")), names: ["front-smile", "side-open", "front-open", "side-blink", "front-blink", "back-open"], once: /blink|back/ },
  });
  const hamster = () => puppet({
    scale: 0.2, pen: 1.25, neck: hamsterNeck, jobs,
    body: { w: 1.1, h: 0.82, below: 0.08, draw: hamsterBody, names: [...run("rest", 4), ...run("walk", HAM_BEATS), "lift", ...run("wave", 6), ...run("laugh", 2), ...eight("front"), ...eight("back"), "frontStill", "backStill"], once: /\d$/ },
    head: { w: 0.66, h: 0.5, below: 0.04, draw: (b, name) => hamsterHead(b, ...name.split("-")), names: ["side-open", "front-open", "side-blink", "front-blink", "side-joy", "back-open"], once: /blink|back/ },
  });
  const jumper = () => puppet({
    scale: 0.32, jobs,
    body: { w: 1.8, h: 1.45, below: 0.14, draw: frog, names: [...run("sit", 4), "blink", ...run("hop", HOP * 2), "lift", ...run("wave", 6), ...run("joy", 2), "frontSit", "frontBlink", "backSit", ...run("frontHop", HOP), ...run("backHop", HOP)], once: /\d$|[bB]link/ },
  });
  const people = Object.entries({
    yachiru: () => ({ who: person(yachiruBody, yachiruHead, (b) => b.part("extra", () => burst(b, 330, -380, 0.25, 1.3), { shade: 0 })), act: stroll, tall: 2.65 }),
    neko: () => ({ who: cat(), act: prowl, tall: 1.75 }),
    yoruichi: () => ({ who: person(yoruichiBody, yoruichiHead), act: stroll, tall: 2.65 }),
    sheilfer: () => ({ who: hamster(), act: scurry, tall: 0.9 }),
    jiraiya: () => ({ who: jumper(), act: leap, tall: 1.12 }),
  }).filter(([id]) => street.places[id]).map(([id, make]) => ({ id, ...make(), x: street.places[id][0].x, z: street.places[id][0].z, cheer: 0 }));
  // `stride` is the ground covered in one drawing of the walk. It has to match
  // how far a planted foot moves in the drawing, or the feet skate.
  const find = pathfinder(street.blocked, ...street.bounds);
  const habits = {
    yachiru: { speed: 1.35, stride: 0.1225, seed: 3 },
    neko: { speed: 1, stride: 0.0377, settle: 0.3, creep: true, seed: 8 },
    yoruichi: { speed: 1.5, stride: 0.1225, seed: 5 },
    sheilfer: { speed: 0.72, stride: 0.025, seed: 13 },
    jiraiya: { speed: 1.15, stride: 1, hops: 0.78, seed: 21 },
    dog: { speed: 1.7, seed: 34 },
    alien: { speed: 1.3, seed: 55 },
    ghost: { speed: 1.3, seed: 89 },
    robot: { speed: 1.15, seed: 144 },
    slime: { speed: 1.35, seed: 233 },
    axolotl: { speed: 0.85, seed: 377 },
  };
  const enrol = (p) => {
    // Nobody blinks or sways in step with anybody else
    Object.assign(p, { hello: { up: 0, beat: 0 }, x0: Math.abs(p.x) });
    p.life = stroller(p, { ...habits[p.id], places: street.places[p.id] ?? [street.start, street.start], find, height: (x, z) => strideY(x, z, 0.17), stand: (x, z) => groundY(x, z, 0.17), room: street.room });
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
    const mine = [], { x, z } = street.places[id]?.[0] ?? street.start, look = PETS[id];
    return (pets[id] = enrol({ id, act: amble, top: 1.42, tall: (look?.top ?? 1.42) + 0.3, ...look, jobs: mine, who: petFigure(id, mine), x, z, cheer: 0, view: "front", steps: 0, glide: 0 }));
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
    scene.add(player.root);
  };
  // `path` and `goal`: on the way to where somebody tapped
  const me = { ...street.start, dx: 0, dz: 0, view: "front", side: 1, hold: false, y: 0, lean: 0, path: [], goal: null, shut: 0 };
  wear(PETS[companion] ? companion : "ghost");
  if (everyone) for (const id of ["ghost", ...Object.keys(PETS)]) if (id !== self.id && street.places[id]) people.push(pal(id));
  const turn = (side) => { me.side = side < 0 ? -1 : 1; player.face(side); };
  const keys = new Set();
  const stick = { x: 0, z: 0 };
  const names = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
  const typing = (e) => Boolean(e.target?.closest?.("input, textarea, select, [contenteditable]"));
  const down = (e) => { if (names[e.code] && !me.hold && !typing(e)) { keys.add(names[e.code]); e.preventDefault(); } };
  const up = (e) => keys.delete(names[e.code]);
  const drop = () => { keys.clear(); stick.x = stick.z = 0; };
  // Drag anywhere to walk, or tap a place to go there.
  let grab = null;
  const press = (e) => { grab = { id: e.pointerId, x: e.clientX, y: e.clientY, far: false }; try { renderer.domElement.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ } };
  const drag = (e) => {
    if (e.pointerId !== grab?.id) return;
    const x = (e.clientX - grab.x) / 46, z = (e.clientY - grab.y) / 46, l = Math.hypot(x, z);
    if (l >= 0.24) grab.far = true;
    stick.x = grab.far && l >= 0.2 ? x / Math.max(1, l) : 0;
    stick.z = grab.far && l >= 0.2 ? z / Math.max(1, l) : 0;
  };
  const release = (e) => {
    if (e.pointerId !== grab?.id) return;
    if (!grab.far && e.type === "pointerup") tap(e);
    grab = null; stick.x = stick.z = 0;
  };
  addEventListener("keydown", down); addEventListener("keyup", up); addEventListener("blur", drop);
  const el = renderer.domElement;
  el.style.touchAction = "none";
  // A phone may take the graphics card away and hand it back empty
  el.addEventListener("webglcontextrestored", () => { for (const p of [self, ...people]) p.who.forget?.(); });
  el.addEventListener("pointerdown", press); el.addEventListener("pointermove", drag); el.addEventListener("pointerup", release); el.addEventListener("pointercancel", release);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 90);
  const eye = { x: me.x, y: 0, z: me.z }, { view } = street;
  let ends = [0, 0], room = 6, reach = 15, pitch = 0.37, talkDrop = 1.1;
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.userData.width = w;
    const tall = w < h;
    camera.fov = tall ? 40 : 30;
    reach = (tall ? 14.8 : 16.8) * (view.reach ?? 1);
    pitch = (tall ? 0.44 : 0.35) + (view.pitch ?? 0);
    talkDrop = tall ? 2.45 : 1.85;
    // A narrow window has to go further along to show the same walls
    const over = tall ? view.wide ?? 0 : 0;
    ends = [view.x[0] - over, view.x[1] + over];
    // However narrow it is, nobody walks out of the picture
    room = Math.max(0.4, Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect * reach - 1.75);
    camera.updateProjectionMatrix();
  };
  const watch = new ResizeObserver(resize);
  watch.observe(host);
  resize();

  let focus = null, zoom = 0, favour = null, heed = [], caller = null;
  let near = null, last = performance.now(), time = 0, frames = 0;
  const still = calm(), signs = createSigns(scene, street, still);
  // Things to pick up, and marks to put them on. In reach they are called
  // "item:apple" and "mark:left", as somebody or something else may be an apple.
  const finds = createFinds(scene, { floor: (x, z) => groundY(x, z), still });
  const loot = (id) => (id?.startsWith("item:") ? finds.lying.find((f) => `item:${f.item}` === id) : null);
  const sure = () => { if (/^(item|mark):/.test(near ?? "") && !spots().some((s) => s.id === near)) { near = null; onNear?.(null); } };
  const spots = () => [...finds.lying.map((f) => ({ id: `item:${f.item}`, x: f.spot.x, y: f.floor, z: f.spot.z, rx: 0.12, rz: 0.08, pick: f })), ...finds.rings.map((m) => ({ id: `mark:${m.id}`, x: m.x, y: m.y, z: m.z, rx: 0.4, rz: 0.2, flat: true }))];
  // Where a tap landed: on somebody, on a thing, or on the ground behind it
  const ray = new THREE.Raycaster(), REACH = 1.15;
  function tap(e) {
    if (line || me.hold) return;
    me.tries = 0;
    const box = el.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera);
    const { origin: o, direction: d } = ray.ray;
    const on = (z, x, half, low, high) => { const t = (z - o.z) / d.z, y = o.y + d.y * t; return Math.abs(o.x + d.x * t - x) < half && y > low - 0.15 && y < high; };
    // A magnifying glass comes first, whoever is standing in front of the thing
    const shown = street.things.filter((t) => street.gap(t, me.x, me.z) < 9), off = (x, y, z) => { spot.set(x, y, z).project(camera); return Math.hypot(((spot.x + 1) / 2) * box.width - e.clientX + box.left, ((1 - spot.y) / 2) * box.height - e.clientY + box.top); }, glass = (t) => off(t.x, t.sign + 0.26, t.z + t.rz);
    // unless it hangs in front of somebody who matters just now
    const under = people.filter((p) => on(p.z, p.x, 0.6, p.y, p.y + p.tall)).sort((a, b) => b.z - a.z);
    const found = spots().filter((s) => (s.flat ? on(s.z, s.x, 0.8, s.y - 0.1, s.y + 0.45) : on(s.pick.spot.z, s.x, s.pick.w / 2 + 0.08, s.pick.spot.y, s.pick.spot.y + s.pick.h))).sort((a, b) => b.z - a.z)[0];
    // Whoever matters may stand in front of what one is looking for: then it is
    // the one that was tapped closest to its middle
    const matters = under.filter((p) => heed.includes(p.id)).map((p) => [p, off(p.x, p.y + p.tall / 2, p.z)]);
    if (found?.pick && heed.includes(found.id)) matters.push([found, off(found.x, found.pick.spot.y + found.pick.h / 2, found.pick.spot.z)]);
    const hit = matters.sort((a, b) => a[1] - b[1])[0]?.[0]
      ?? shown.filter((t) => street.gap(t, me.x, me.z) < SEEN && glass(t) < (found ? 12 : 26)).sort((a, b) => glass(a) - glass(b))[0]
      ?? found
      ?? under[0]
      ?? shown.filter((t) => on(t.z + t.rz, t.x, Math.max(0.5, t.rx + 0.15), t.y, t.high)).sort((a, b) => b.z - a.z)[0];
    if (hit) return near === hit.id ? attend() : go(beside(hit), hit.id);
    let t = 4;
    while (t < 60 && o.y + d.y * t > groundY(o.x + d.x * t, o.z + d.z * t)) t += 0.05;
    const to = { x: o.x + d.x * t, z: o.z + d.z * t };
    // Close enough is fine. Anywhere else, a cross says no under the finger.
    const way = find(me, to), end = way?.at(-1);
    me.goal = null;
    if (end && Math.hypot(end.x - to.x, end.z - to.z) < 0.8) me.path = way;
    else { me.path = []; t = Math.min(t, reach + 2); signs.shut(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t); }
  }
  // Where to stand to look at something, or to talk to somebody
  const open = (to) => { if (street.blocked(to.x, to.z)) return false; const end = find(me, to)?.at(-1); return end && Math.hypot(end.x - to.x, end.z - to.z) < 0.35; };
  function beside(hit) {
    // Something to pick up may lie on a counter, or tucked in beside a chair
    if (hit.pick || hit.flat) {
      const side = me.x < hit.x ? -1 : 1, near = [[0, 0.3], [side * 0.5, 0.2], [0, 0.65], [-side * 0.5, 0.2], [side * 0.95, 0], [-side * 0.95, 0], [0, 0.95], [side * 0.5, 0.8], [-side * 0.5, 0.8], [0, -0.6], [0, -0.95]].map(([x, z]) => ({ x: hit.x + x, z: hit.z + z }));
      // or failing that anywhere at arm's length, in front of it first
      for (const far of [0.75, 0.95, 1.1]) for (const turn of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6, 2.2, -2.2, 3.1]) near.push({ x: hit.x + Math.sin(turn) * far, z: hit.z + Math.cos(turn) * far });
      return near.find((to) => Math.abs(groundY(to.x, to.z) - hit.y) < 0.6 && open(to)) ?? near[0];
    }
    if (!hit.rx) {
      // At their side if there is room, or across the counter from them
      const side = me.x < hit.x ? -1 : 1, spots = [[side * 1.2, 0.1], [-side * 1.2, 0.1], [0, 1.4], [0, 1.75], [side * 0.6, 1.75]].map(([x, z]) => ({ x: hit.x + x, z: hit.z + z }));
      return spots.find(open) ?? spots[0];
    }
    return { x: THREE.MathUtils.clamp(me.x, hit.x - hit.rx * 0.6, hit.x + hit.rx * 0.6), z: hit.z + hit.rz + 0.45 };
  }
  function go(to, goal) { me.path = find(me, to) ?? []; me.goal = me.path.length ? goal : null; }
  // Turns to whatever is in reach and says so. Things give a small shake.
  function attend() {
    if (!near || line || me.hold) return;
    const t = street.things.find((q) => q.id === near) ?? spots().find((q) => q.id === near);
    if (t) {
      const x = THREE.MathUtils.clamp(me.x, t.x - t.rx, t.x + t.rx) - me.x;
      me.dx = me.dz = 0;
      me.view = Math.abs(x) > 0.3 ? "side" : t.z < me.z ? "back" : "front";
      turn(me.view === "side" ? x : 1);
      if (t.parts) t.stirred = true;
    }
    onUse?.(near);
  }
  function step(dt) {
    let x = stick.x + (keys.has("right") - keys.has("left")), z = stick.z + (keys.has("down") - keys.has("up")), there = false;
    if (x || z || me.hold) { me.path = []; me.goal = null; }
    else if (me.path.length) {
      const gx = me.path[0].x - me.x, gz = me.path[0].z - me.z, d = Math.hypot(gx, gz), k = me.path.length > 1 ? 1 : Math.min(1, 0.35 + d);
      if (d < 0.1) { me.path.shift(); there = !me.path.length; }
      else { x = (gx / d) * k; z = (gz / d) * k; }
    }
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
    // Pushing on and getting nowhere: a cross goes up where the way is shut,
    // for a moment. Not on something worth a look, which has its own sign.
    const wanted = Math.min(1, l) * go;
    if (l > 0.3 && !me.hold && speed > 0.3 && Math.hypot(me.x - was[0], me.z - was[1]) < wanted * 0.35) {
      me.shut += dt;
      const ax = x / Math.hypot(x, z), az = z / Math.hypot(x, z);
      if (me.path.length) {
        // Caught on a corner: look for the way again from here, and then give up
        if (me.shut > 0.4) { me.path = (me.tries += 1) < 3 ? find(me, me.path.at(-1)) ?? [] : []; me.shut = 0; if (!me.path.length) me.goal = null; }
      }
      else if (me.shut > 0.05 && me.shut < 0.8 && !street.thingAt(me.x + ax * 0.2, me.z + az * 0.2)) signs.shut(me.x + ax * 0.95, me.y + 0.8 - az * (az > 0 ? 1.2 : 0.7), me.z + az * 0.4);
    } else me.shut = 0;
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
      // Somebody you are on your way to waits for you
      p.life.update(dt, me, people.filter((o) => o !== p), focus === p.id || me.goal === p.id || p.cheer > 0 || (heed.includes(p.id) && Math.hypot(p.x - me.x, p.z - me.z) < 3.6), Boolean(focus) && focus !== p.id && Math.hypot(p.x - me.x, p.z - me.z) < 3.4, near !== p.id && people.some((o) => o.id === near));
      const d = Math.hypot(p.x - me.x, (p.z - me.z) * 0.9);
      // Whoever you walk towards, and then whoever you are already with, comes
      // before somebody passing by
      const ahead = ((p.x - me.x) * me.dx + (p.z - me.z) * me.dz) / (Math.hypot(p.x - me.x, p.z - me.z) || 1);
      const rank = p.id === me.goal ? -2 : p.id === favour ? 0 : d * (p.id !== near ? 1 : p.meeting ? 0.45 : 0.75) * (1 - ahead * 0.35) * (heed.includes(p.id) ? 0.4 : 1);
      // Standing still, you stay with whoever you are with
      const kept = p.id === near && p.meeting && Math.hypot(me.dx, me.dz) < 0.15 && !favour && !me.goal;
      if (d < 1.95 && (kept || rank < best)) { best = kept ? -1 : rank; closest = p.id; }
      const greeting = p.meeting && !me.hold;
      if (p.meeting !== p.met) { p.met = p.meeting; p.since = time; }
      show(p, dt, greeting, p.z);
    }
    layer(dt);
    for (const t of street.things) {
      const d = street.gap(t, me.x, me.z), ahead = ((t.x - me.x) * me.dx + (t.z - me.z) * me.dz) / (Math.hypot(t.x - me.x, t.z - me.z) || 1), kept = t.id === near && Math.hypot(me.dx, me.dz) < 0.15 && !favour && !me.goal;
      const rank = kept ? -1 : t.id === me.goal ? -2 : t.id === favour ? 0 : (0.5 + d) * (t.id === near ? 0.75 : 1) * (1 - ahead * 0.35) * (heed.includes(t.id) ? 0.4 : 1);
      if (d < (t.id === favour ? 2 : REACH) && Math.abs(me.y - t.y) < 0.7 && rank < best) { best = rank; closest = t.id; }
    }
    // Something to pick up comes before the furniture it is lying by
    for (const s of spots()) {
      const d = street.gap(s, me.x, me.z), ahead = ((s.x - me.x) * me.dx + (s.z - me.z) * me.dz) / (Math.hypot(s.x - me.x, s.z - me.z) || 1), kept = s.id === near && Math.hypot(me.dx, me.dz) < 0.15 && !favour && !me.goal;
      const rank = s.id === me.goal ? -2 : kept ? -1 : (0.2 + d * 0.8) * (s.id === near ? 0.75 : 1) * (1 - ahead * 0.35);
      if (d < REACH && Math.abs(me.y - s.y) < 0.7 && rank < best) { best = rank; closest = s.id; }
    }
    if (closest !== near) { near = closest; onNear?.(near); }
    if (there) { const goal = me.goal; me.goal = null; if (goal && goal === near) attend(); }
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
  const trot = (p, view, gone, dt, gliding, quick) => walkPet(p, view, { gone, dt, gliding, quick, time, still });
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
    const turnTo = (side) => { if (Math.sign(side) !== p.who.side) { p.who.face(side, true); lie.turning = 0.16; } };
    if (p.moving) {
      const across = Math.abs(p.dx) > Math.abs(p.dz) * (lie.view === "side" ? 0.5 : 0.8), view = across ? "side" : p.dz < 0 ? "back" : "front";
      if (view !== lie.view && lie.held > 0.2) { lie.view = view; lie.held = 0; }
      if (lie.view === "side" && Math.abs(p.dx) > 0.12) turnTo(p.dx);
      const round = lie.view === "side" && lie.turning > 0 ? (p.dz < -0.3 ? "back" : "front") : lie.view;
      if (round !== "side") p.who.pose(`${round}${(p.gait >> 1) % 8}`, round === "back" ? "back-open" : `front-${eyes}`);
      else p.who.pose(p.slow ? `creep${(p.gait >> 1) % 8}` : `walk${p.gait % CAT_BEATS}`, `side-${eyes}`);
      lie.gaze = 1;
      return;
    }
    if (!p.sat && lie.view !== "side") { p.who.pose(`${lie.view}Still`, lie.view === "back" ? "back-open" : `front-${eyes}`); return; }
    lie.view = "side";
    if (together && p.sat < 0.3 && Math.abs(to) > 0.2) turnTo(to);
    if (lie.turning > 0) { p.who.pose("frontStill", `front-${eyes}`); return; }
    const gaze = together && Math.abs(to) > 0.2 ? Math.sign(to) * p.who.side : together ? lie.gaze : 1;
    if (gaze !== lie.gaze) { lie.gaze = gaze; lie.glance = 0.14; }
    const body = p.sat >= 1 ? `sit${still ? 0 : Math.floor(time * 4.5) % 6}` : `down${Math.min(2, Math.floor(p.sat * 3))}`;
    if (lie.glance > 0) p.who.pose(body, "front-open");
    else if (together || p.sat < 1) p.who.pose(body, `side-${eyes}`, lie.gaze);
    else p.who.pose(body, "front-smile");
  }
  const at = new THREE.Vector3(), from = new THREE.Vector3(), wide = [0, 0, 0, 1, 0];
  let over = 0;
  function look(dt) {
    const k = dt ? 1 - Math.exp(-dt * 4) : 1;
    const other = focus === "stall" ? { x: street.stall.x + 0.6, z: street.stall.z } : people.find((p) => p.id === focus) ?? street.things.find((t) => t.id === focus);
    zoom += ((other ? 1 : 0) - zoom) * k;
    const tx = other ? (me.x + other.x) / 2 : me.x, deep = other ? (me.z + other.z) / 2 : me.z;
    eye.x += (THREE.MathUtils.clamp(THREE.MathUtils.clamp(tx, ...ends), tx - room, tx + room) - eye.x) * k;
    eye.z += (THREE.MathUtils.clamp(deep, ...view.z) - eye.z) * k;
    eye.y += (me.y * (view.lift ?? 1) - eye.y) * k;
    const yaw = -(eye.x - (view.x[0] + view.x[1]) / 2 + 1.25) * 0.018;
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
    aside(other, k);
  }
  // A card over the picture takes up some of it, so the whole picture moves
  // over until whoever is talking stands clear of it.
  const shift = [0, 0];
  let covered = null;
  function aside(other, k) {
    const W = host.clientWidth, H = host.clientHeight, { bottom = 0, right = 0 } = (other && covered?.()) || {}, to = [0, 0];
    if (bottom || right) {
      camera.updateMatrixWorld();
      const where = [me, other].map((p) => spot.set(p.x, p === me ? me.y : p.y ?? 0, p.z).project(camera).clone());
      if (right) to[0] = Math.max(0, ((where[0].x + where[1].x) / 4 + 0.5) * W + shift[0] - (W - right) / 2);
      // Down to their feet if it can be, but never so far that a head is lost
      const head = Math.min(...[me, other].map((p) => ((1 - spot.set(p.x, (p === me ? me.y + self.tall - 0.3 : p.sign ?? (p.y ?? 0) + (p.tall ?? 1.75)), p.z).project(camera).y) / 2) * H)) + shift[1] - 10;
      if (bottom) to[1] = Math.max(0, Math.min(head, Math.max(...where.map((v) => ((1 - v.y) / 2) * H)) + shift[1] + 16 - (H - bottom)));
    }
    to.forEach((v, i) => { shift[i] = still || Math.abs(v - shift[i]) < 0.5 ? v : shift[i] + (v - shift[i]) * k; });
    if (shift[0] || shift[1]) camera.setViewOffset(W, H, shift[0], shift[1], W, H); else if (camera.view?.enabled) camera.clearViewOffset();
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
  function render(from) {
    LIGHT.value.set(...street.light);
    renderer.render(scene, from);
    LIGHT.value.set(1, 1, 1);
  }
  // A picture of everybody together, painted into a canvas. For that one frame
  // they all stand round the player, somewhere near with room for it, and then
  // they are back where they were.
  const POSES = [["yachiru", -1.32, -0.42], ["yoruichi", 1.36, -0.42], ["neko", 2.35, 0.12], ["sheilfer", 0.98, 0.5], ["jiraiya", -1.02, 0.5]];
  function photo(canvas, { who = POSES.map(([id]) => id) } = {}) {
    const there = POSES.filter(([id]) => who.includes(id) && people.some((p) => p.id === id));
    // With only one friend there, nobody stands off to one side
    const half = Math.max(1.5, ...there.map(([, x]) => Math.abs(x)));
    let best = null;
    for (let r = 0; r <= 7; r += 0.5) for (let i = 0; i < (r ? 14 : 1); i++) {
      const x = me.x + Math.cos(i * 0.449) * r, z = me.z + Math.sin(i * 0.449) * r * 0.7;
      if (street.blocked(x, z)) continue;
      const y = groundY(x, z), free = (dx, dz) => !street.blocked(x + dx, z + dz) && Math.abs(groundY(x + dx, z + dz) - y) < 0.12;
      let score = there.filter(([, dx, dz]) => free(dx, dz)).length * 5 - r * 1.2;
      // Nothing in front of them either, the nearer the worse
      for (let dx = -half; dx <= half + 0.01; dx += half / 4) for (const dz of [0.3, 0.7, 1.1, 1.6, 2.2]) if (!free(dx, dz)) score -= (1.6 - dz * 0.4) * (Math.abs(dx) < 1.3 ? 3 : 1);
      if (!best || score > best.score) best = { x, y, z, score };
    }
    best ??= { x: me.x, y: me.y, z: me.z };
    const cast = there.map(([id, dx, dz]) => ({ p: people.find((p) => p.id === id), dx, dz })), was = cast.map(({ p }) => ({ x: p.x, y: p.y, z: p.z, hello: p.hello, cheer: p.cheer, moving: p.moving, hop: p.hop, sat: p.sat, heading: p.heading, since: p.since }));
    const roots = new Map([self, ...people].map((p) => [p, p.who.root.position.clone()])), kept = scene.children.filter((o) => o.renderOrder >= 899 && o.visible), mine = [me.x, me.z];
    // Signs, and whoever is not in the picture, are out of it
    for (const o of kept) o.visible = false;
    const out = people.filter((p) => !cast.some((c) => c.p === p));
    for (const p of out) p.who.root.visible = false;
    me.x = best.x; me.z = best.z;
    cast.forEach(({ p, dx, dz }, i) => {
      Object.assign(p, { x: best.x + dx, z: best.z + dz, y: groundY(best.x + dx, best.z + dz), hello: { up: 1, beat: i * 2 + 1 }, cheer: 1, moving: false, hop: 0, sat: 1, heading: "side" });
      p.act(p, 0, true, true);
      p.who.face(-dx, true);
      p.who.root.position.set(p.x, p.y, p.z);
      p.who.update(0, time, street.shaded(p.x, p.z));
    });
    player.face(1, true);
    walkPet(self, "front", { gone: 0, dt: 0, gliding: 0, quick: false, time, still: true });
    player.root.position.set(best.x, best.y, best.z);
    player.root.rotation.z = 0;
    player.update(0, time, street.shaded(best.x, best.z));
    const screens = street.screens.filter((s) => s.z > best.z + 0.1);
    for (const s of screens) for (const m of s.materials) veil(m, 0);
    const lens = new THREE.PerspectiveCamera(24, canvas.width / canvas.height, 0.5, 90), high = Math.max(1.9, ...cast.map(({ p }) => p.tall)), wide = half + 0.85;
    const far = Math.max((high * 0.5 + 0.6) / Math.tan(THREE.MathUtils.degToRad(12)), wide / Math.tan(THREE.MathUtils.degToRad(12)) / lens.aspect);
    lens.position.set(best.x + 0.5, best.y + 1.35 + Math.sin(0.2) * far, best.z + Math.cos(0.2) * far);
    lens.lookAt(best.x, best.y + high * 0.5 + 0.1, best.z);
    lens.updateMatrixWorld();
    // The page itself is drawn over straight after, so nobody sees it happen
    const ratio = renderer.getPixelRatio(), k = Math.min(1, el.width / canvas.width, el.height / canvas.height), w = Math.floor(canvas.width * k), h = Math.floor(canvas.height * k);
    renderer.setViewport(0, 0, w / ratio, h / ratio);
    render(lens);
    canvas.getContext("2d").drawImage(el, 0, el.height - h, w, h, 0, 0, canvas.width, canvas.height);
    renderer.setViewport(0, 0, el.width / ratio, el.height / ratio);
    cast.forEach(({ p }, i) => Object.assign(p, was[i]));
    for (const [p, at] of roots) p.who.root.position.copy(at);
    for (const p of out) p.who.root.visible = true;
    for (const o of kept) o.visible = true;
    for (const s of screens) for (const m of s.materials) veil(m, s.now);
    [me.x, me.z] = mine;
    render(camera);
  }
  const api = {
    me, street, renderer, camera,
    get near() { return near; },
    get crossed() { return signs.crossed; },
    use: attend,
    get frames() { return frames; },
    // Things to find: `scatter` lays them out, `take` puts one on the pile over
    // the player's head, `sendBack` returns it, `hand` gives it to somebody,
    // `place` puts it down for good, `marks` chalks where that can be
    scatter: (list) => finds.scatter(list.map(({ x, z, up = 0, item }) => ({ item, x, z, y: groundY(x, z) + up }))),
    take: (item, at) => { finds.take(item, at); sure(); },
    sendBack: finds.back,
    hand: (item, id, place) => finds.give(item, people.find((p) => p.id === id), place),
    place: (item, { x, z, up = 0 }) => finds.rest(item, { x, y: groundY(x, z) + up, z }),
    marks: (list) => { finds.mark(list.map(({ id, x, z }) => ({ id, x, z, y: groundY(x, z) }))); sure(); },
    tidy: (keep) => { finds.clear(keep); sure(); },
    finds,
    // Puts a sign over somebody who has something to say, or over nobody. It
    // can be a thing as well: a phone may ring.
    beckon: (id, question = false) => { caller = street.things.find((t) => t.id === id) ?? null; finds.beckon(people.find((p) => p.id === id) ?? (caller && (caller.call ??= { x: caller.x, y: 0, z: caller.z + caller.rz, tall: caller.sign - 0.2 })), question); },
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
        focus = null; me.spot = null; me.hold = false; me.path = []; me.goal = null;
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
    // Who and what matters to an errand just now: they come before the rest
    heed: (ids) => { heed = ids; },
    // Asks somebody to come over, or lets them go back to their day
    invite: (id, on = true) => { people.find((p) => p.id === id).invited = on; },
    // Stops the player and brings the camera in on whoever is talking. `over`
    // tells how much of the picture a card is lying on: { bottom, right }.
    hold: (on, id = null, over = null) => {
      me.hold = on;
      covered = on ? over : null;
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
      // Called over from the other end of the place, one is simply there
      if (Math.hypot(me.spot.x - me.x, me.spot.z - me.z) > 4) { me.x = me.spot.x; me.z = me.spot.z; me.y = groundY(me.x, me.z, 0.2); }
    },
    // Which way somebody or something is from the player, as seen on the page
    // (0 is up, then clockwise), and how far
    toward(id) {
      const t = people.find((p) => p.id === id) ?? street.things.find((q) => q.id === id);
      if (!t) return null;
      const x = t.x - me.x, z = t.z + (t.rz ?? 0) - me.z;
      return { turn: Math.atan2(x, -z * 0.62), far: Math.hypot(x, z) };
    },
    photo,
    cheer: (id, seconds = 2.6) => { people.find((p) => p.id === id).cheer = seconds; },
    // Where on screen a point above somebody's head is, or just below their feet
    above: (id, feet = false) => {
      const t = street.things.find((q) => q.id === id), p = (line?.all ?? people).find((q) => q.id === id), f = loot(id), m = id.startsWith("mark:") && finds.rings.find((r) => `mark:${r.id}` === id);
      if (f) spot.set(f.spot.x, f.spot.y + f.tall + 0.12, f.spot.z).project(camera);
      else if (m) spot.set(m.x, m.y + 0.5, m.z).project(camera);
      else if (t) spot.set(t.x, t.sign, t.z + t.rz).project(camera);
      else if (p) spot.set(p.x, p.y + (feet ? -0.12 : (p.tall ?? 1.75) + finds.over(id)), p.z).project(camera);
      return { x: ((spot.x + 1) / 2) * host.clientWidth, y: ((1 - spot.y) / 2) * host.clientHeight };
    },
    dispose() {
      renderer.setAnimationLoop(null);
      watch.disconnect();
      removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", drop);
      scene.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.uniforms?.art?.value?.dispose(); o.material.dispose(); } });
      renderer.dispose();
      renderer.forceContextLoss();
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
    signs.update(dt, time, camera, me, near, !line && !me.hold, caller?.id);
    finds.update(dt, time, { bearer: { x: me.x, y: player.root.position.y, z: player.root.position.z, top: self.top, pace: Math.min(1, Math.hypot(me.dx, me.dz)) }, people: [me, ...people], camera, quiet: me.hold, hidden: Boolean(line) });
    player.update(dt, time, line ? street.shaded(self.x, self.z) : street.shaded(me.x, me.z));
    for (const p of people) p.who.update(dt, time, street.shaded(p.x, p.z));
    render(camera);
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
