import * as THREE from "three";
import { P } from "./brush";
import { calm, petFigure, walkPet } from "./actors";
import * as A from "./bookArt";
import { bridgeRail, lamp, pot } from "./cards";
import { PETS } from "./pets";
import { card, inkLine, paint, paperMaterial, panel, plain, strip, v, withLayer } from "./paper";
import { quality } from "./sheets";
import { pathfinder } from "./wander";

// A pop-up book to walk about in while the game gets ready. Each page is one
// place; its pieces stand up out of the paper as soon as they are painted, and
// walking off either edge turns the page, with the pet riding on it.
const { w: W, back: BACK, front: FRONT } = A.PAGE, DEEP = FRONT - BACK;
const EDGE = 5.62, RIM = 0.62, TURN = 1.25, FOLD = 0.3, BODY = 0.42;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n)), ease = (t) => t * t * (3 - 2 * t);

const BRIDGE = { z: 0.42, half: 0.6, x0: 0.78, x1: 3.86, rise: 0.52 };
const arch = (t) => 4 * t * (1 - t) * BRIDGE.rise, span = BRIDGE.x1 - BRIDGE.x0;
const over = (x, z) => Math.abs(z - BRIDGE.z) < BRIDGE.half && x > BRIDGE.x0 && x < BRIDGE.x1;
const group = (...parts) => { const g = new THREE.Group(); g.add(...parts); return g; };
const lying = (m) => { m.rotation.x = -Math.PI / 2; m.castShadow = false; return m; };
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
function bridge() {
  const plank = paperMaterial(paint(1, 1.2, ({ fill, ink }) => { fill("M0 -140H70V20H4Z", "#dba77a"); ink("M-46 -112L-44 -6M3 -114L-1 -4M-24 -84L-22 -50M26 -46L25 -20", 5, { tip: 0.4 }); }, { below: 0, base: P.wood }), { cutout: false });
  plank.uniforms.art.value.wrapS = THREE.RepeatWrapping;
  const deck = (z, dy = 0) => Array.from({ length: 21 }, (_, i) => v(-span / 2 + (i / 20) * span, arch(i / 20) + 0.03 + dy, z));
  const near = BRIDGE.half, back = -BRIDGE.half;
  const rail = (z) => { const m = at(card(span + 0.4, 1.7, (b) => bridgeRail(b, arch, span), { below: 0.06 }), 0, 0.03, z); m.scale.y = 0.72; return m; };
  return group(strip(deck(back), deck(near), plank), strip(deck(near), deck(near, -0.2), plain(P.woodDeep)), inkLine(deck(near, 0.01), 0.055, { from: 0.03, to: 0.03 }), inkLine(deck(near, -0.2), 0.055, { from: 0.03, to: 0.03 }), rail(back), rail(near + 0.02));
}
// Lanterns on a line between two masts, each swinging in its own time
function lanterns() {
  const g = group(at(card(0.9, 3.8, A.mast), -4.6, 0, 0), at(card(0.9, 3.8, A.mast), 4.7, 0, 0));
  const hang = [v(-4.6, 3.3, 0), v(-3.2, 2.62, -0.3), v(-1.6, 2.6, -0.8), v(0.2, 3.35, -1.1), v(2, 2.6, -0.8), v(3.4, 2.64, -0.3), v(4.7, 3.3, 0)], line = new THREE.CatmullRomCurve3(hang);
  g.add(inkLine(hang, 0.04, { curve: true, from: 0, to: 0, tip: 1 }));
  g.userData.swing = [["round", "coral", 0.1], ["star", "cream", 0.21], ["long", "mustard", 0.32], ["round", "pink", 0.42], ["star", "mustard", 0.61], ["round", "cream", 0.73], ["long", "coral", 0.86]].map(([shape, tone, t], i) => {
    const p = line.getPointAt(t), hook = at(new THREE.Group(), p.x, p.y, p.z + 0.02), m = card(1, 1.3, (b) => A.lantern(b, shape, tone), { seed: i + 2 });
    hook.add(at(m, 0, -1.16, 0));
    g.add(hook);
    return hook;
  });
  return g;
}
function mill() {
  const g = group(card(2.5, 3.2, A.mill)), sails = at(new THREE.Group(), 0, 2.34, 0.14);
  sails.add(at(card(3.4, 3.3, A.sails, { below: 0.05 }), 0, -1.6, 0));
  g.add(sails);
  g.userData.spin = sails;
  return g;
}
const flown = (w, h, draw, y) => () => group(at(card(w, h, draw, { below: 0.1 }), 0, y, 0));
const flowerCard = { poppy: [2.2, 3.5], daisy: [2, 3.1], foxglove: [2.1, 3.2], sunflower: [2.5, 4] };

// `solid`: half its width and depth, where nobody can walk. `look`: something
// to stop at, and how high its marker hangs. `soft`: leans when brushed past.
const flowers = (list) => list.map(([kind, x, z, s, flip = 1]) => ({ x, z, soft: 1, s, make: () => { const [w, h] = flowerCard[kind], m = card(w, h, A[kind], { seed: Math.round(x * 9 + z * 5 + 70) }); m.scale.x = flip; return group(m); } }));
const PLACES = [
  {
    name: "river", art: A.riverPage, start: [-1.3, 0.55],
    blocked: (x, z) => !over(x, z) && x > A.bank.left(z) - BODY && x < A.bank.right(z) + BODY && !(Math.abs(z - BRIDGE.z) < BRIDGE.half - 0.16 && x > BRIDGE.x0 - 0.8 && x < BRIDGE.x1 + 0.8),
    ground: (x, z) => (over(x, z) ? arch((x - BRIDGE.x0) / span) : 0),
    pieces: [
      { x: -4.5, z: -2.5, solid: [0.5, 0.2], soft: 0.25, make: () => card(5, 4.1, A.willow) },
      { x: 5.1, z: -3.1, solid: [1.3, 0.3], soft: 0.2, make: () => card(2.9, 3.7, A.poplars) },
      { x: -0.75, z: -3.15, solid: [1.4, 0.35], make: () => card(3.5, 2.6, A.boathouse) },
      { x: -2.6, z: -1.1, solid: [1.15, 0.24], look: ["table", 1.75], make: () => card(2.8, 1.6, A.picnic) },
      { x: 0.42, z: -0.62, solid: [0.3, 0.14], look: ["sign", 1.95], make: () => card(1.6, 1.9, A.signpost) },
      { x: 5, z: -0.72, solid: [0.4, 0.16], look: ["plant", 1.95], soft: 0.5, make: () => card(1.8, 2.2, A.sprout) },
      { x: (BRIDGE.x0 + BRIDGE.x1) / 2, z: BRIDGE.z, make: bridge, whole: true },
      { x: 1.62, z: 2.3, float: 1, make: () => card(2.2, 0.75, A.boat) },
      { x: 2.7, z: -2.2, float: 2, make: () => card(1.3, 0.95, A.duck) },
      { x: 0.72, z: 2.86, soft: 0.8, make: () => card(1.5, 1.6, A.reeds) },
      { x: 4.05, z: -1.55, soft: 0.8, make: () => card(1.5, 1.6, A.reeds, { seed: 4 }) },
      { x: 1.9, z: -3.5, drift: 0.05, make: flown(2.8, 2.1, A.cloudOn, 3.1) },
    ],
  },
  {
    name: "court", art: A.courtPage, start: [0.9, 1.35],
    pieces: [
      { x: -3.75, z: -3.2, solid: [2.4, 0.25], make: () => card(5, 2.6, (b) => A.courtWall(b)) },
      { x: 4.05, z: -3.3, solid: [2.3, 0.25], make: () => card(5, 2.6, (b) => A.courtWall(b, -1), { seed: 3 }) },
      { x: 0.2, z: -3.05, solid: [1.5, 0.25], make: () => card(3.6, 4.3, A.gate) },
      { x: 0, z: -1.75, posts: [[-4.6, 0.2], [4.7, 0.2]], make: lanterns },
      { x: -1.5, z: 0.05, solid: [1.25, 0.5], make: () => group(at(card(1.6, 2, A.fountain), 0, 0.1, 0), at(card(2.9, 0.8, A.basin), 0, 0, 0.42), lying(at(card(2.9, 1, A.pool, { below: 0.05, sheets: 1 }), 0, 0.53, 0.46))) },
      { x: -4.55, z: 0.35, solid: [0.24, 0.16], look: ["lamp", 3.05], make: () => card(1, 3, lamp) },
      { x: 2.7, z: -0.75, solid: [0.74, 0.24], look: ["chest", 1.5], make: () => card(1.8, 1.5, A.chest) },
      { x: 4.75, z: 1.5, solid: [0.42, 0.18], look: ["plant", 2.55], soft: 0.3, make: () => card(2, 2.5, A.lemonTree) },
      { x: -5.05, z: -2.2, solid: [0.4, 0.15], soft: 0.4, make: () => card(1.6, 1.6, (b) => pot(b, P.coral)) },
      { x: 1.7, z: 2.35, solid: [0.72, 0.16], make: () => card(2.1, 1.15, A.tea) },
      { x: 2.75, z: -3.6, drift: 0.05, make: flown(1.6, 2.7, A.moon, 2.95) },
      { x: 3.9, z: -3.65, drift: 0.07, make: () => group(at(card(0.8, 1.9, A.star), 0, 3.2, 0), at(card(0.8, 1.9, A.star, { seed: 4 }), 1.3, 2.85, 0), at(card(0.8, 1.9, A.star, { seed: 7 }), -7.5, 2.9, -0.1)) },
    ],
  },
  {
    name: "field", art: A.fieldPage, start: [-0.9, 1.1],
    pieces: [
      { x: 3.45, z: -3, solid: [1.05, 0.3], make: mill },
      { x: -4.4, z: -2.75, solid: [1.5, 0.14], make: () => card(3.5, 1.2, A.fence) },
      { x: -2.5, z: -0.35, solid: [0.3, 0.14], look: ["sign", 1.95], make: () => card(1.6, 1.9, A.signpost, { seed: 6 }) },
      { x: 0.75, z: -2.1, solid: [0.74, 0.24], look: ["chest", 1.5], make: () => card(1.8, 1.5, A.chest, { seed: 5 }) },
      ...flowers([["sunflower", -1.4, -2.9, 0.98], ["foxglove", -0.35, -3.2, 0.95], ["poppy", 1.75, -2.75, 0.9, -1], ["daisy", 5.45, -2.4, 0.95], ["foxglove", -5.65, -3.1, 0.86, -1], ["daisy", -3.3, -1.9, 0.8, -1], ["poppy", 4.6, -1.5, 0.74]]),
      { x: 2.1, z: 1.75, solid: [0.4, 0.16], look: ["plant", 1.95], soft: 0.5, make: () => card(1.8, 2.2, A.sprout, { seed: 8 }) },
      ...[[-4.2, 3.02, 0], [-0.9, 3.1, 3], [4.3, 3.04, 5]].map(([x, z, n]) => ({ x, z, soft: 0.6, make: () => card(3.2, 0.85, (b) => A.grasses(b, n), { seed: n + 1 }) })),
      { x: -3.4, z: -3.5, drift: 0.12, make: () => group(at(card(1.5, 1.8, A.kite), 0, 3, 0), inkLine([v(0, 2.95, 0), v(0.5, 2.1, 0.1), v(0.2, 1.2, 0.2), v(0.9, 0.2, 0.4)], 0.03, { curve: true, from: 0, to: 0, tip: 1 })) },
      ...[[-0.4, 0.2, P.coral, 0], [3.4, 0.6, P.blue, 2.6]].map(([x, z, tone, seed]) => ({ x, z, flutter: seed + 1, make: () => { const [l, r] = [-1, 1].map((s) => { const m = card(1.2, 0.9, (b) => A.wing(b, tone), { below: 0.3, sheets: 3 }); m.scale.setScalar(0.75); const h = new THREE.Group(); h.add(m); h.userData.s = s; return h; }); const g = group(l, r); g.userData.wings = [l, r]; return g; } })),
    ],
  },
];

// Half of a page lying flat, or the page being turned
function leaf(material, side) {
  const N = side ? 1 : 44, position = new Float32Array((N + 1) * 6), uv = new Float32Array((N + 1) * 4), index = [];
  for (let i = 0; i < N; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(position, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(index);
  const m = new THREE.Mesh(withLayer(g), material);
  // `where` places a point `s` along the page, `half` says whose half it shows
  m.shape = (where, half) => {
    for (let i = 0; i <= N; i++) {
      const s = (i / N) * W, [x, y] = where(s), u = 0.5 + (half * s) / (2 * W);
      position.set([x, y, BACK, x, y, FRONT], i * 6);
      uv.set([u, 1, u, 0], i * 4);
    }
    g.attributes.position.needsUpdate = g.attributes.uv.needsUpdate = true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
  };
  if (side) m.shape((s) => [s * side, 0], side);
  m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
}

export function openBook(host, { pet = "ghost", dark = false, first = 0, onPlace, onNear, onStep, onTurn, onFrame, onLost } = {}) {
  const small = Math.min(innerWidth, innerHeight) < 600, still = calm();
  quality.res = small ? 1.1 : 1.5;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const el = renderer.domElement;
  el.style.cssText = "display:block;touch-action:none;outline:none";
  host.append(el);
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  sun.position.set(-7, 12, -6).normalize().multiplyScalar(26);
  sun.shadow.mapSize.setScalar(small ? 1536 : 2048);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 1, far: 60 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  // ── The table, and what was left on it ──
  const flat = (mesh, x, z, turn = 0, y = -0.2) => { const g = new THREE.Group(); mesh.rotation.x = -Math.PI / 2; mesh.receiveShadow = true; g.add(mesh); g.rotation.y = turn; g.position.set(x, y, z); scene.add(g); return mesh; };
  const table = {};
  const wood = (tone) => (table[tone] ??= paint(48, 24, (b) => A.desk(b, A.DESK[tone]), { below: 0, res: 0.4, base: A.DESK[tone][0] }));
  const top = new THREE.Mesh(withLayer(new THREE.PlaneGeometry(48, 24)), paperMaterial(wood(dark ? "dark" : "light"), { cutout: false }));
  flat(top, 0, -3, 0, -0.24);
  const shade = (on) => { dark = on; top.material.uniforms.art.value = wood(on ? "dark" : "light"); renderer.setClearColor(new THREE.Color().setStyle(A.DESK[on ? "dark" : "light"][0], THREE.LinearSRGBColorSpace)); };
  shade(dark);
  // The cover, then the pages underneath, none of them quite straight
  const boards = (grow, y, color, turn) => { const w = W * 2 + grow, d = DEEP + grow; const m = panel(w, d, plain(color)); m.castShadow = true; flat(m, 0, (BACK + FRONT) / 2, turn, y); const e = [v(-w / 2, 0.01, -d / 2), v(-w / 2, 0.01, d / 2), v(w / 2, 0.01, d / 2), v(w / 2, 0.01, -d / 2), v(-w / 2, 0.01, -d / 2)], l = inkLine(e, 0.05, { from: 0, to: 0 }); l.position.set(0, y, (BACK + FRONT) / 2); l.rotation.y = turn; scene.add(l); };
  boards(0.62, -0.16, P.coral, 0.004); boards(0.24, -0.11, P.stone, -0.012); boards(0.14, -0.06, P.cream, 0.01);

  // ── Pages ──
  const art = {}, order = PLACES.map((_, i) => (first + i) % PLACES.length);
  let place = 0;
  const pageArt = (i) => (art[i] ??= paint(W * 2, DEEP, (b) => { b.ctx.translate(0, -FRONT * 100); PLACES[i].art(b); }, { below: 0, res: small ? 0.9 : 1.25, bare: 0 }));
  const now = () => PLACES[order[place]];
  const mat = () => { const m = paperMaterial(pageArt(order[place])); m.side = THREE.DoubleSide; return m; };
  const wear = (mesh, map) => { mesh.material.uniforms.art.value = mesh.material.map = map; };
  const halves = { [-1]: leaf(mat(), -1), 1: leaf(mat(), 1) }, flap = [leaf(mat(), 0), leaf(mat(), 0)];
  for (const m of flap) { m.visible = false; m.castShadow = true; }
  scene.add(halves[-1], halves[1], ...flap);

  // Every piece hangs on a hinge at its foot. `up` runs from folded away to
  // standing, a little past it and back.
  const stands = PLACES.map((p) => {
    const root = new THREE.Group();
    root.visible = false;
    scene.add(root);
    return { root, pieces: p.pieces.map((piece, i) => ({ ...piece, i, up: 0, speed: 0, wait: 0, lean: 0, swing: 0, hinge: null })) };
  });
  const build = (stand, p) => {
    if (p.hinge) return;
    p.hinge = new THREE.Group();
    p.body = p.make();
    p.body.scale.multiplyScalar(p.s ?? 1);
    p.hinge.add(p.body);
    p.hinge.position.set(p.x, 0.012, p.z);
    p.hinge.visible = false;
    stand.root.add(p.hinge);
  };
  const jobs = [];
  const queue = (i, near) => { const stand = stands[i]; for (const p of [...stand.pieces].sort((a, b) => Math.abs(a.x - near) - Math.abs(b.x - near))) if (!p.hinge) jobs.push(() => build(stand, p)); };
  queue(order[0], 0);
  order.slice(1).forEach((i) => { jobs.push(() => pageArt(i)); queue(i, -EDGE); });

  // ── Where feet can go ──
  const solids = PLACES.map((p) => p.pieces.flatMap((q) => [...(q.solid ? [[q.x, q.z, ...q.solid]] : []), ...(q.posts ?? []).map(([x, w]) => [q.x + x, q.z, w, 0.1])]));
  const blocked = (x, z) => {
    if (Math.abs(x) > EDGE + 0.02 || z < BACK + 0.75 || z > FRONT - 0.42) return true;
    if (now().blocked?.(x, z)) return true;
    return solids[order[place]].some(([sx, sz, rx, rz]) => Math.abs(x - sx) < rx + BODY - 0.1 && Math.abs(z - sz) < rz + 0.2);
  };
  const height = (x, z) => now().ground?.(x, z) ?? 0;
  let find = null;

  // ── The pet ──
  const [x0, z0] = PLACES[order[0]].start;
  const me = { x: x0, z: z0, y: 0, dx: 0, dz: 0, view: "front", path: [], goal: null, walked: 0 };
  let self = null, mine = [];
  const setPet = (id) => {
    if (self?.id === id) return;
    if (self) { scene.remove(self.who.root); toss(self.who.root); }
    mine = [];
    self = { id, steps: 0, x0: 0, run: 1, pace: 3, ...PETS[id], who: petFigure(id, mine) };
    scene.add(self.who.root);
  };
  const toss = (root) => root.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.uniforms?.art?.value?.dispose(); o.material.dispose(); } });

  // ── Steering ──
  const keys = new Set(), stick = { x: 0, z: 0 };
  const names = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
  const down = (e) => { if (names[e.code] && !e.target?.closest?.("input, textarea, [contenteditable]") && !e.metaKey && !e.ctrlKey && !e.altKey) { keys.add(names[e.code]); e.preventDefault(); } };
  const up = (e) => keys.delete(names[e.code]);
  const drop = () => { keys.clear(); stick.x = stick.z = 0; };
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 90), ray = new THREE.Raycaster(), floor = new THREE.Plane(v(0, 1, 0), 0), spot = v(0, 0, 0);
  // Drag anywhere to walk, or tap a place to go there.
  let grab = null;
  const press = (e) => { grab = { id: e.pointerId, x: e.clientX, y: e.clientY, far: false }; try { el.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ } };
  const drag = (e) => {
    if (e.pointerId !== grab?.id) return;
    const x = (e.clientX - grab.x) / 46, z = (e.clientY - grab.y) / 46, l = Math.hypot(x, z);
    if (l > 0.24) { grab.far = true; me.path = []; me.goal = null; }
    stick.x = grab.far ? x / Math.max(1, l) : 0;
    stick.z = grab.far ? z / Math.max(1, l) : 0;
  };
  const release = (e) => {
    if (e.pointerId !== grab?.id) return;
    if (!grab.far && e.type === "pointerup") tap(e);
    grab = null; stick.x = stick.z = 0;
  };
  function tap(e) {
    if (turning) return;
    const box = el.getBoundingClientRect(), at = new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
    ray.setFromCamera(at, camera);
    // Something worth a look, wherever on it the finger lands
    const things = stands[order[place]].pieces.filter((p) => p.look && p.hinge?.visible);
    const hit = things.map((p) => { const t = (p.z - ray.ray.origin.z) / ray.ray.direction.z, x = ray.ray.origin.x + ray.ray.direction.x * t, y = ray.ray.origin.y + ray.ray.direction.y * t; return [p, Math.abs(x - p.x), y]; }).filter(([p, dx, y]) => dx < Math.max(0.75, p.solid[0] + 0.3) && y > -0.3 && y < p.look[1] + 0.5).sort((a, b) => b[0].z - a[0].z)[0]?.[0];
    if (hit) return go({ x: hit.x + (hit.x > EDGE - 1 ? -1 : me.x < hit.x ? -0.35 : 0.35), z: hit.z + hit.solid[1] + 0.5 }, hit);
    if (ray.ray.intersectPlane(floor, spot)) go({ x: clamp(spot.x, -EDGE - 0.4, EDGE + 0.4), z: spot.z }, null);
  }
  function go(to, goal) {
    find ??= pathfinder(blocked, [-EDGE, EDGE], [BACK + 0.7, FRONT - 0.4]);
    if (goal && near === goal) return onNear?.(goal.look[0], true);
    me.path = find(me, to) ?? [];
    // On past the edge, if that is where the tap was
    if (!goal && Math.abs(to.x) > EDGE && me.path.length) me.path.push({ x: Math.sign(to.x) * (EDGE + 0.5), z: me.path.at(-1).z });
    me.goal = goal;
  }
  addEventListener("keydown", down); addEventListener("keyup", up); addEventListener("blur", drop);
  el.addEventListener("pointerdown", press); el.addEventListener("pointermove", drag); el.addEventListener("pointerup", release); el.addEventListener("pointercancel", release);
  el.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (!closed) onLost?.(); });

  let reach = 15, swing = 0, closed = false;
  const eye = { x: me.x, z: 0 };
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.9 ? 40 : 30;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 2;
    // Close enough to see the pet, far enough to see where it is going
    reach = clamp(Math.max(8.4 / tan, 5.6 / tan / camera.aspect), 12, 19);
    swing = Math.max(0, W + 0.7 - (reach * tan * camera.aspect) / 2);
    camera.updateProjectionMatrix();
  };
  const watch = new ResizeObserver(resize);
  watch.observe(host);
  resize();

  // ── Turning over ──
  let turning = null, near = null, time = 0, frames = 0, last = performance.now(), told = false;
  function turn(way) {
    const to = (place + way + order.length) % order.length;
    me.path = []; me.goal = null; me.dx = me.dz = 0;
    turning = { way, to, from: place, t: 0, laid: false, x0: me.x, y0: me.y };
    if (near) { near = null; onNear?.(null); }
    onTurn?.();
  }
  // Paper rolling over a line that crosses the page: `c` is where the line is
  const roll = (c, r, way) => (lift) => (s) => {
    if (s <= c) return [way * s, lift];
    const a = (s - c) / r;
    if (a < Math.PI) return [way * (c + (r - lift) * Math.sin(a)), r - (r - lift) * Math.cos(a)];
    return [way * (c - (s - c - Math.PI * r)), 2 * r - lift];
  };
  function flip(dt) {
    const f = turning, { way } = f;
    f.t += dt;
    if (f.t < FOLD) return;
    if (!f.laid) {
      f.laid = true;
      const was = pageArt(order[f.from]), next = pageArt(order[f.to]);
      stands[order[f.from]].root.visible = false;
      for (const p of stands[order[f.from]].pieces) { p.up = p.speed = 0; if (p.hinge) p.hinge.visible = false; }
      place = f.to;
      find = null;
      wear(halves[way], next); wear(halves[-way], was);
      wear(flap[0], was); wear(flap[1], next);
      f.z = settle(me.z, -way);
      for (const p of stands[order[place]].pieces) p.wait = Infinity;
      stands[order[place]].root.visible = true;
      onPlace?.(now().name);
    }
    const k = clamp((f.t - FOLD) / (still ? 0.35 : TURN), 0, 1), c = W * (1 - ease(k)), r = RIM * Math.min(1, (1 - k) / 0.16) + 0.001;
    const lay = roll(c, r, way);
    flap[0].shape(lay(0.016), way); flap[1].shape(lay(0.004), -way);
    for (const m of flap) m.visible = k < 1;
    // The pet hops on as the paper comes up under it, and is carried across
    const s0 = EDGE - 0.12, on = s0 - Math.PI * r, h = clamp((W - c) / (W - on), 0, 1), carried = 2 * c + Math.PI * r - s0;
    me.x = way * (h < 1 ? f.x0 * way + (on - f.x0 * way) * h : carried);
    me.y = (h < 1 ? 2 * RIM * h : 2 * r) + Math.sin(h * Math.PI) * 0.75;
    me.z += (f.z - me.z) * Math.min(1, dt * 5);
    // Each piece may stand up once the paper has gone past it
    for (const p of stands[order[place]].pieces) if (p.wait === Infinity && (k >= 1 || (!p.whole && p.x * way > c + r + 0.6 + (p.solid?.[0] ?? 0.5)))) p.wait = p.i * 0.05 * (k >= 1 ? 1 : 0.4);
    if (k < 1) return;
    wear(halves[-way], pageArt(order[place]));
    turning = null;
    me.y = 0;
  }
  // The closest free spot beside the edge the pet arrives at
  function settle(z, side) {
    const x = side * (EDGE - 0.12);
    for (let d = 0; d < 6; d += 0.1) for (const s of [1, -1]) if (!blocked(x, z + d * s) && !blocked(x - side * 0.6, z + d * s)) return z + d * s;
    return z;
  }

  // Which side the nearest way past is on, if there is one close by
  const around = (free) => { for (let d = 0.05; d < 1; d += 0.07) for (const s of [1, -1]) if (free(d * s)) return s; return 0; };
  function walk(dt) {
    let x = stick.x + keys.has("right") - keys.has("left"), z = stick.z + keys.has("down") - keys.has("up");
    if (x || z) { me.path = []; me.goal = null; }
    else if (me.path.length) {
      const to = me.path[0], gx = to.x - me.x, gz = to.z - me.z, d = Math.hypot(gx, gz);
      if (d < 0.09) { me.path.shift(); if (!me.path.length && me.goal) { const g = me.goal; me.goal = null; me.view = "back"; if (near === g) onNear?.(g.look[0], true); } }
      else { const k = me.path.length > 1 ? 1 : Math.min(1, 0.4 + d); x = (gx / d) * k; z = (gz / d) * k; }
    }
    const l = Math.hypot(x, z);
    if (l > 1) { x /= l; z /= l; }
    me.dx += (x - me.dx) * Math.min(1, dt * 14);
    me.dz += (z - me.dz) * Math.min(1, dt * 14);
    const pace = 3.9 * (self.run ?? 1) * dt, vx = me.dx * pace, vz = me.dz * pace, ox = me.x, oz = me.z;
    if (Math.abs(me.x + vx) > EDGE && Math.abs(x) > 0.3 && Math.sign(x) === Math.sign(me.x)) return turn(Math.sign(x));
    const [bx, bz] = [blocked(me.x + vx, me.z), blocked(me.x, me.z + vz)];
    if (!bx) me.x += vx;
    if (!bz) me.z += vz;
    // Walking straight into something slips round it, or onto the bridge
    if (bx && Math.abs(me.dx) > 0.4 && Math.abs(me.dz) < 0.3) { const s = around((d) => !blocked(me.x + Math.sign(vx) * 0.12, me.z + d) && !blocked(me.x, me.z + d)); if (s && !blocked(me.x, me.z + s * pace * 0.7)) me.z += s * pace * 0.7; }
    else if (bz && Math.abs(me.dz) > 0.4 && Math.abs(me.dx) < 0.3) { const s = around((d) => !blocked(me.x + d, me.z + Math.sign(vz) * 0.12) && !blocked(me.x + d, me.z)); if (s && !blocked(me.x + s * pace * 0.7, me.z)) me.x += s * pace * 0.7; }
    me.y += (height(me.x, me.z) - me.y) * Math.min(1, dt * 18);
    const speed = Math.hypot(me.dx, me.dz), gone = Math.hypot(me.x - ox, me.z - oz);
    if (speed > 0.15) {
      const across = Math.abs(me.dx) > Math.abs(me.dz) * (me.view === "side" ? 0.55 : 0.85);
      me.view = across ? "side" : me.dz < 0 ? "back" : "front";
      self.who.face(across ? me.dx : 1);
    }
    const was = Math.floor(me.walked / 0.95);
    me.walked += gone;
    if (Math.floor(me.walked / 0.95) > was) onStep?.();
    // Whatever is within reach, and nearest to where the pet is looking
    let best = null, least = 1.55;
    for (const p of stands[order[place]].pieces) if (p.look && p.up > 0.8) {
      const gap = Math.hypot(Math.max(0, Math.abs(p.x - me.x) - p.solid[0] * 0.7), (p.z - me.z) * 0.95);
      if (gap < least * (p === near ? 1.1 : 1)) { least = gap; best = p; }
    }
    if (best !== near) { near = best; onNear?.(near ? near.look[0] : null, false); }
    return gone;
  }
  // Up they come, each with a small bounce
  function rise(dt) {
    const { root, pieces } = stands[order[place]], folding = turning && !turning.laid;
    root.visible = true;
    for (const p of pieces) {
      if (!p.hinge) continue;
      p.wait -= dt;
      const to = folding || p.wait > 0 ? 0 : 1;
      if (still) p.up = to;
      else if (folding) p.up = Math.max(0, p.up - dt / FOLD);
      else { p.speed += ((to - p.up) * 130 - p.speed * 13) * dt; p.up = Math.max(0, p.up + p.speed * dt); }
      p.hinge.visible = p.up > 0.01;
      p.hinge.scale.y = Math.max(0.001, Math.min(1, p.up * 1.6));
      p.hinge.rotation.x = (p.up - 1) * 1.45;
      if (still) continue;
      if (p.soft) {
        // Leaves lean away from whoever walks by, and come back
        const near = Math.abs(p.z - me.z) < 0.7 ? Math.max(0, 1 - Math.abs(p.x - me.x) / 0.9) : 0;
        p.swing += ((near * me.dx * -0.34 * p.soft - p.lean) * 60 - p.swing * 6) * dt;
        p.lean += p.swing * dt;
        p.hinge.rotation.z = p.lean + Math.sin(time * 1.1 + p.x * 2) * 0.014 * p.soft;
      }
      if (p.drift) p.hinge.rotation.z = Math.sin(time * 0.8 + p.x) * p.drift * 0.4;
      if (p.float) { p.hinge.position.y = 0.02 + Math.sin(time * 1.7 + p.float) * 0.03; p.hinge.rotation.z = Math.sin(time * 1.2 + p.float) * 0.035; if (p.float === 2) { const a = time * 0.35; p.hinge.position.z = p.z + Math.sin(a) * 0.7; p.hinge.position.x = (A.bank.left(p.hinge.position.z) + A.bank.right(p.hinge.position.z)) / 2; p.body.scale.x = Math.sin(a * 2) > 0 ? 1 : -1; } }
      if (p.flutter) { const a = time * 0.6 + p.flutter; p.hinge.position.set(p.x + Math.sin(a) * 1.7, 1.35 + Math.sin(a * 2.3) * 0.35, p.z + Math.cos(a * 1.3) * 0.8); for (const w of p.body.userData.wings) w.scale.x = w.userData.s * (0.25 + 0.75 * Math.abs(Math.sin(time * 9 + p.flutter))); }
      p.body.userData.swing?.forEach((h, i) => { h.rotation.z = Math.sin(time * 1.3 + i * 1.9) * 0.09; });
      if (p.body.userData.spin) p.body.userData.spin.rotation.z = -time * 0.5;
    }
  }
  const aim = v(0, 0, 0);
  function look(dt) {
    const k = dt ? 1 - Math.exp(-dt * 4) : 1;
    eye.x += (clamp(me.x, -swing, swing) - eye.x) * k;
    eye.z += (clamp(me.z, -1, 1.4) * 0.35 - eye.z) * k;
    const pitch = 0.5, tilt = eye.x * 0.012;
    aim.set(eye.x, 0.95, eye.z - 0.55);
    camera.position.set(aim.x + Math.sin(tilt) * reach, aim.y + Math.sin(pitch) * reach, aim.z + Math.cos(pitch) * reach);
    camera.lookAt(aim);
  }

  setPet(PETS[pet] ? pet : "ghost");
  // What stands on the table comes last: nobody misses it for half a second
  jobs.splice(6, 0, () => scene.add(at(card(3.3, 5, A.brushes), -7.7, -0.2, -5.5)), () => scene.add(at(card(2.7, 2.3, A.inkPot), 7.5, -0.2, -5.2)), () => flat(card(6, 0.7, A.pencil, { below: 0.15, sheets: 3 }), 2.2, 4.9, 0.06), () => flat(card(4, 1.9, A.scissors, { below: 0.2, sheets: 3 }), -4.4, 5.6, 0.32), () => flat(card(3.4, 1.2, A.snips, { below: 0.15, sheets: 3 }), 8.6, -1.4, -0.5));
  const api = {
    me, renderer, setPet, setDark: shade,
    get near() { return near?.look[0] ?? null; },
    get frames() { return frames; },
    get turning() { return Boolean(turning); },
    get ready() { return stands[order[place]].pieces.every((p) => p.up > 0.9); },
    // Where on screen the marker over the thing in reach belongs
    above() {
      if (!near) return null;
      spot.set(near.x, near.look[1] * (near.s ?? 1), near.z).project(camera);
      return { x: ((spot.x + 1) / 2) * host.clientWidth, y: ((1 - spot.y) / 2) * host.clientHeight };
    },
    close() {
      closed = true;
      renderer.setAnimationLoop(null);
      watch.disconnect();
      removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", drop);
      toss(scene);
      for (const map of [...Object.values(art), ...Object.values(table)]) map.dispose();
      renderer.dispose();
      // The game is about to want the graphics card for itself
      renderer.forceContextLoss();
      el.remove();
    },
  };
  onPlace?.(now().name);
  look(0);
  renderer.setAnimationLoop((t) => {
    const dt = clamp((t - last) / 1000, 0, 0.05);
    last = t;
    time += dt;
    frames++;
    // One drawing at a time between frames: first a pose or two of the pet, so
    // it can walk at once, then the page, then everything else
    const next = mine.length > 0 && (frames % 2 || !jobs.length) ? mine : jobs;
    if (frames > 1 && next.length && (dt < 0.024 || frames % 3 === 0)) { const maps = next.shift()(); if (Array.isArray(maps)) for (const map of maps) renderer.initTexture(map); }
    let gone = 0;
    if (turning) flip(dt); else gone = walk(dt) ?? 0;
    rise(dt);
    const speed = Math.hypot(me.dx, me.dz), lift = walkPet(self, me.view, { gone, dt, gliding: speed, quick: speed > 0.15, time, still });
    self.who.root.position.set(me.x, me.y + 0.012 + lift, me.z);
    self.who.update(dt, time, false);
    look(dt);
    renderer.render(scene, camera);
    if (!told) { told = true; host.dataset.open = "true"; }
    onFrame?.(api);
  });
  return api;
}
