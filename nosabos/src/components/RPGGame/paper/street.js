import * as THREE from "three";
import { P } from "./brush";
import * as C from "./cards";
import { feet, stir, sway } from "./maps/stage";
import { BODY, SHADE, card, inkLine, paint, paperMaterial, panel, plain, strip, v, withLayer } from "./paper";

// One composed place: a corner shop, a stair to the clock house, a canal and
// its bridge, and neighbours who all learned to build somewhere else.
// x runs right, z runs towards the viewer, y is up.
const smooth = (points) => (z) => {
  let i = 1;
  while (i < points.length - 1 && points[i][0] < z) i++;
  const p = (k) => points[Math.max(0, Math.min(points.length - 1, k))];
  const [z0, x0] = p(i - 1), [z1, x1] = p(i);
  const slope = (a, b) => (b[0] === a[0] ? 0 : (b[1] - a[1]) / (b[0] - a[0]));
  const m0 = slope(p(i - 2), p(i)), m1 = slope(p(i - 1), p(i + 1)), h = z1 - z0;
  const t = Math.max(0, Math.min(1, (z - z0) / h)), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * x0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * x1 + (t3 - t2) * h * m1;
};
const left = smooth([[-12, 15], [-9, 11.6], [-7, 9], [-5, 7.1], [-3, 6], [0, 5.3], [3, 4.6], [6, 3.4], [10, 1]]);
const right = smooth([[-12, 21], [-9, 17], [-7, 13.6], [-5, 11.2], [-3, 9.6], [0, 8.6], [3, 7.9], [6, 6.8], [10, 4.6]]);

const FAR = -11.5, NEAR = 10, WEST = -20, EAST = 26;
const HILL = { foot: -4.3, top: -8.3, wall: 1, high: 2.7, east: 4.7 };
const STAIR = { half: 1.25, steps: 10 };
const BRIDGE = { z: 0.7, half: 0.85, x0: 4.65, x1: 9.15, rise: 0.78 };
const SHOP = { x: -6.7, w: 7, z: -2.7, d: 4, h: 6.4 };
const span = BRIDGE.x1 - BRIDGE.x0;
const arch = (t) => 4 * t * (1 - t) * BRIDGE.rise;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

const hillHeight = (z) => HILL.wall + clamp((HILL.foot - z) / (HILL.foot - HILL.top), 0, 1) * (HILL.high - HILL.wall);
const onBridge = (x, z) => Math.abs(z - BRIDGE.z) < BRIDGE.half && x > BRIDGE.x0 && x < BRIDGE.x1;

// `reach`: how far to either side the feet stand, so that on the slope of the
// bridge neither side sinks in.
const deck = (x, z, reach) => Math.max(...[-reach, 0, reach].map((d) => (onBridge(x + d, z) ? arch((x + d - BRIDGE.x0) / span) : 0)));
function groundY(x, z, reach = 0) {
  if (Math.abs(z - BRIDGE.z) < BRIDGE.half) return deck(x, z, reach);
  if (Math.abs(x) > STAIR.half + 2.4) return 0;
  return clamp(Math.floor(((HILL.foot - z) / (HILL.foot - HILL.top)) * STAIR.steps) + 1, 0, STAIR.steps) * (HILL.high / STAIR.steps);
}

// The same for somebody on the move, who lifts towards the next step before
// reaching it. Never lower than the step underneath.
function strideY(x, z, reach = 0) {
  const y = groundY(x, z, reach);
  if (Math.abs(x) > STAIR.half + 2.4) return y;
  const u = ((HILL.foot - z) / (HILL.foot - HILL.top)) * STAIR.steps;
  if (u < -0.5 || u > STAIR.steps - 1) return y;
  const k = clamp((u - Math.floor(u) - 0.5) * 2, 0, 1);
  return y + k * k * (3 - 2 * k) * (HILL.high / STAIR.steps);
}

// Which way the ground leans here, as an angle.
const lean = (x, z) => (onBridge(x, z) ? Math.atan((4 * BRIDGE.rise * (1 - (2 * (x - BRIDGE.x0)) / span)) / span) : 0);

const RAILS = [[-7.4, -0.75], [2.3, 7.6]];

// Where each of them likes to be. `look` is which way they stand there.
const places = {
  yachiru: [
    { x: 1.3, z: 1.2, stay: 4 }, { x: -3.6, z: -0.4, stay: 5, look: "away" }, { x: 2.6, z: 3.2, stay: 4 },
    { x: 10.2, z: 1.7, stay: 4 }, { x: 0.2, z: -3.1, stay: 3 }, { x: -1.4, z: 4.3, stay: 3 }, { x: -0.6, z: -9, stay: 5, look: "away" },
  ],
  neko: [
    { x: -2.5, z: 1.9, stay: 6 }, { x: 3.4, z: 0.2, stay: 4 }, { x: -9, z: 1.8, stay: 6 }, { x: 2.1, z: 4.4, stay: 5 },
    { x: 11.4, z: 2.8, stay: 6 }, { x: -0.6, z: -3.2, stay: 4 }, { x: -5.6, z: 3.6, stay: 6 }, { x: -0.5, z: -8.9, stay: 6 },
  ],
  yoruichi: [
    { x: -5, z: 2.6, stay: 5 }, { x: 11.2, z: 0.7, stay: 5, look: "away" }, { x: 0.6, z: 3.9, stay: 4 }, { x: -7.6, z: 0.4, stay: 4 },
    { x: 3.6, z: 1.6, stay: 5 }, { x: 0.3, z: -7.6, stay: 5 }, { x: -2.2, z: 0.2, stay: 3 },
  ],
  sheilfer: [
    { x: 1.9, z: 4, stay: 5 }, { x: -7, z: 0.9, stay: 6 }, { x: -3.4, z: 4.2, stay: 4 }, { x: 0.4, z: -2.9, stay: 4 },
    { x: 9.8, z: 2.4, stay: 5 }, { x: -1.6, z: 0.4, stay: 4 }, { x: -9.4, z: 3, stay: 5 },
  ],
  jiraiya: [
    { x: 3.7, z: 0.9, stay: 6 }, { x: 3.9, z: 2.6, stay: 6 }, { x: 0.3, z: 0.4, stay: 4 }, { x: 1.4, z: 4.5, stay: 5 },
    { x: 10.6, z: 3, stay: 6 }, { x: -4.4, z: 1.2, stay: 4 },
  ],
  dog: [
    { x: -3.6, z: 3.9, stay: 4 }, { x: 2.4, z: 2, stay: 4 }, { x: -8.6, z: 1.2, stay: 5 }, { x: 0.8, z: -2.6, stay: 3 }, { x: 9.9, z: 3.4, stay: 4 }, { x: -6, z: 4.6, stay: 4 },
  ],
  alien: [
    { x: -7.2, z: 3.8, stay: 6 }, { x: -1.6, z: 0.2, stay: 5 }, { x: 2.2, z: 4.6, stay: 5 }, { x: -9.9, z: 2.2, stay: 6 }, { x: 11.6, z: 1.6, stay: 5 },
  ],
  ghost: [
    { x: -9.4, z: 4.2, stay: 5 }, { x: 0, z: -7.4, stay: 5 }, { x: -4.6, z: 1, stay: 5 }, { x: 2.6, z: 1.2, stay: 4 }, { x: -1.8, z: 4.8, stay: 5 },
  ],
  robot: [
    { x: -8.4, z: 0.4, stay: 6 }, { x: -2.8, z: 2.9, stay: 5 }, { x: 1.2, z: 0, stay: 5 }, { x: -5.6, z: 4.8, stay: 6 }, { x: 2.9, z: 3.6, stay: 5 },
  ],
  slime: [
    { x: 2.4, z: -0.4, stay: 5 }, { x: -6.4, z: 1.8, stay: 5 }, { x: 0.2, z: 4.8, stay: 4 }, { x: 10.4, z: 0.6, stay: 5 }, { x: -10.2, z: 0.8, stay: 6 },
  ],
  axolotl: [
    { x: 0.4, z: 1.9, stay: 5 }, { x: 12.2, z: 2.6, stay: 6 }, { x: -8, z: 4.8, stay: 5 }, { x: -3.2, z: 0.6, stay: 5 }, { x: 1.6, z: -2.2, stay: 4 },
  ],
};

export function buildStreet({ small = false } = {}) {
  const world = new THREE.Group();
  const add = (mesh, x = 0, y = 0, z = 0, turn = 0) => {
    mesh.position.set(x, y, z);
    if (turn) mesh.rotation.y = turn;
    world.add(mesh);
    return mesh;
  };
  const line = (points, w, o) => { const m = inkLine(points, w, o); world.add(m); return m; };
  const solids = []; // [x, z, radiusX, radiusZ]
  // Whatever is worth a closer look. It is as solid as the rest; `sign` is how
  // high its magnifying glass hangs, and `parts` stir when somebody looks.
  const things = [];
  const thing = (id, box, sign, parts, { y = 0, high = sign } = {}) => {
    const [x, z, rx, rz] = box;
    solids.push(box);
    things.push({ id, x, z, rx, rz, y, sign: y + sign, high: y + high, parts: parts.map((part) => ({ part, at: part.rotation.z })) });
  };
  const leaves = []; // sheets that stir in the wind
  const leafy = (mesh) => { leaves.push(mesh.material); return mesh; };
  // Sheets that can stand between the camera and the player, and thin out then
  const screens = [];
  const screen = (object, x, z, half, low, high, gap = 0) => {
    const materials = [];
    object.traverse((o) => { if (o.material?.uniforms?.veil) materials.push(o.material); });
    screens.push({ materials, x, z, half, low, high, gap, now: 1 });
    return object;
  };
  const row = (z0, z1, n, f) => Array.from({ length: n + 1 }, (_, i) => f(z0 + ((z1 - z0) * i) / n));

  // ── Ground: two sheets with the canal cut out between them ──
  const res = small ? 0.5 : 0.85;
  const W = EAST - WEST, D = NEAR - FAR;
  const groundMap = paint(W, D, (b) => {
    // Paint in world units: x and z times 100.
    b.ctx.translate(-(WEST + W / 2) * 100, -NEAR * 100);
    paintGround(b);
  }, { below: 0, res, base: P.ground });
  const groundMaterial = paperMaterial(groundMap, { cutout: false });
  const land = (outline) => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z))));
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - WEST) / W, (NEAR - p.getZ(i)) / D);
    const m = new THREE.Mesh(withLayer(g), groundMaterial);
    m.receiveShadow = true;
    world.add(m);
  };
  land([[WEST, NEAR], ...row(NEAR, FAR, 60, (z) => [Math.min(EAST, left(z)), z]), [WEST, FAR]]);
  land([[EAST, FAR], [EAST, NEAR], ...row(NEAR, FAR, 60, (z) => [Math.min(EAST, right(z)), z])]);

  // ── Canal ──
  const stoneMap = paint(4, 1, ({ fill, ink }) => {
    fill("M-200 -100H200V0H-200Z", P.stoneDeep);
    fill("M-230 -130H230V-66H-230Z", P.stone);
    ink("M-150 -62V-38M-60 -40V-14M30 -64V-40M118 -42V-16M170 -90V-72M-20 -92V-74", 5, { tip: 0.4 });
  }, { below: 0, base: P.stoneDeep });
  stoneMap.wrapS = THREE.RepeatWrapping;
  const stone = paperMaterial(stoneMap, { cutout: false });
  const DEEP = -0.85;
  for (const [edge, flip] of [[left, 1], [right, -1]]) {
    const top = row(FAR, NEAR, 70, (z) => v(edge(z), 0, z));
    const wall = strip(top, top.map((p) => v(p.x, DEEP, p.z)), stone, 4 * flip);
    wall.castShadow = false;
    world.add(wall);
    const lip = row(FAR + 1, NEAR, 40, (z) => v(edge(z), 0.012, z));
    line(lip, 0.075, { curve: true, from: 0.02, to: 0.02 });
    line(row(-6, NEAR - 1, 30, (z) => v(edge(z) + 0.02 * flip, DEEP + 0.28, z)), 0.045, { curve: true });
  }
  const water = paperMaterial(paint(12, 20, paintWater, { below: 0, res: small ? 0.6 : 0.9, base: P.water }), { cutout: false, dusk: SHADE.water });
  water.uniforms.art.value.wrapS = water.uniforms.art.value.wrapT = THREE.RepeatWrapping;
  const pool = panel(12, 20, water);
  pool.rotation.x = -Math.PI / 2;
  pool.castShadow = false;
  pool.receiveShadow = true;
  pool.scale.set(1.22, 1.12, 1);
  add(pool, 8.6, DEEP + 0.27, -0.5);

  // ── Bridge ──
  const plank = paperMaterial(paint(1, 1.7, ({ fill, ink }) => {
    fill("M0 -190H70V20H4Z", "#dba77a");
    ink("M-46 -166L-44 -6M3 -168L-1 -4M-24 -130L-22 -84M26 -70L25 -34", 5, { tip: 0.4 });
  }, { below: 0, base: P.wood }), { cutout: false });
  plank.uniforms.art.value.wrapS = THREE.RepeatWrapping;
  const deck = (z, dy = 0) => Array.from({ length: 25 }, (_, i) => v(BRIDGE.x0 + (i / 24) * span, arch(i / 24) + 0.03 + dy, z));
  const near = BRIDGE.z + BRIDGE.half, back = BRIDGE.z - BRIDGE.half;
  world.add(strip(deck(back), deck(near), plank));
  world.add(strip(deck(near), deck(near, -0.26), plain(P.woodDeep)));
  line(deck(near, 0.01), 0.06, { from: 0.03, to: 0.03 });
  line(deck(near, -0.26), 0.06, { from: 0.03, to: 0.03 });
  for (const z of [back, near]) add(card(span + 0.4, 2, (b) => C.bridgeRail(b, arch, span), { below: 0.06 }), BRIDGE.x0 + span / 2, 0.03, z + 0.04);

  // ── Corner shop ──
  const front = SHOP.z, east = SHOP.x + SHOP.w / 2;
  add(panelCard(SHOP.w, SHOP.h, C.shopFront), SHOP.x, 0, front);
  add(panelCard(SHOP.d, SHOP.h, C.shopSide), east, 0, front - SHOP.d / 2, Math.PI / 2);
  // Paper folded over the front: tiled eave, then the awning with its lip
  const tilt = (mesh, y, z, angle) => { mesh.rotation.x = angle; return add(mesh, SHOP.x, y, z); };
  // The roof is where the washing dries
  const top = panel(SHOP.w, SHOP.d, paperMaterial(paint(SHOP.w, SHOP.d, ({ fill, ink, hatch }) => {
    fill("M-380 -330C-200 -300 -60 -350 60 -320C200 -290 300 -330 380 -310V20H-380Z", "#c08a78");
    for (let y = -300; y < 0; y += 58) ink(`M-340 ${y}C-120 ${y - 12} 120 ${y + 12} 340 ${y - 4}`, 5, { tip: 0.3 });
    for (let i = 0; i < 16; i++) ink(`M${-320 + ((i * 173) % 640)} ${-300 + ((i * 58) % 290)}l4 48`, 4.4, { tip: 0.3, again: 0 });
    hatch(-330, -390, 640, 40, { n: 30 });
  }, { below: 0, base: P.woodDeep }), { cutout: false }));
  top.rotation.x = -Math.PI / 2;
  add(top, SHOP.x, SHOP.h - 0.12, front - SHOP.d / 2);
  add(card(4.6, 1.9, C.washing), SHOP.x - 0.4, SHOP.h - 0.14, front - 2.3);
  add(card(1.1, 1.7, C.chimney), SHOP.x + 2.6, SHOP.h - 0.14, front - 2.9);
  // Balcony: a floor to stand on, then the rail and its flowers
  const ledge = panel(3.2, 0.8, plain(P.wood));
  ledge.rotation.x = -Math.PI / 2;
  add(ledge, SHOP.x - 1.95, 3.2, front + 0.4);
  leafy(add(card(3.7, 1.6, C.balcony, { below: 0.1 }), SHOP.x - 1.95, 3.18, front + 0.8));
  add(card(2.8, 1.4, C.board, { below: 0.1 }), SHOP.x + 1.62, 3.12, front + 0.3).rotation.z = 0.02;
  tilt(card(7.24, 1.7, C.awning, { below: 0, sheets: 1 }), 2.32, front + 1.5, -1.06);
  const lip = add(card(7.24, 0.44, C.awningLip, { below: 0, depth: 0.04 }), SHOP.x, 1.9, front + 1.5);
  const aBoard = add(card(0.76, 0.86, C.sign), east + 0.85, 0, front + 1.5);
  const crates = [["orange", 1.5, -9.35, 0], ["cabbage", 1.5, -7.72, 0], ["peach", 1.3, -6.2, 0], ["yuzu", 1.4, -9.2, 1], ["apple", 1.4, -7.66, 1], ["melon", 1.2, -6.24, 1]];
  for (const [kind, w, x, step] of crates) {
    const y = step * 0.36, z = front + 1.42 - step * 0.62, r = kind === "peach" ? 13 : kind === "melon" || kind === "cabbage" ? 19 : 16;
    crate(add, w, x, y, z, !step);
    for (let k = 0; k < 2; k++) add(card(w, 0.6, (b) => C.fruits(b, kind, r, w * 100 - 14, k), { depth: 0.05, seed: 3 + k }), x, y + 0.4 + k * 0.1, z - 0.14 - k * 0.22);
  }
  const pots = [add(card(1.6, 1.6, (b) => C.pot(b, P.coral)), east - 0.95, 0, front + 0.75), add(card(1.6, 1.6, (b) => C.pot(b, P.blue)), east - 0.35, 0, front + 0.95)];
  pots[1].scale.setScalar(0.74);
  const bike = add(card(2.4, 1.6, C.bicycle), 3.15, 0, HILL.foot + 0.42, -0.06);
  bike.scale.setScalar(0.92);
  thing("stall", [-7.7, front + 0.7, 2.6, 1.05], 1.5, [lip]);
  thing("bike", [3.15, HILL.foot + 0.42, 1, 0.35], 1.4, [bike]);
  thing("pots", [east - 0.7, front + 0.8, 0.8, 0.4], 1.5, pots);
  thing("sign", [east + 0.85, front + 1.5, 0.35, 0.25], 1, [aBoard]);

  // ── Hill and stair ──
  const turf = (x0, x1) => paperMaterial(paint((x1 - x0) * 0.8, 6, (b) => {
    const w = (x1 - x0) * 40;
    for (let i = 0; i < w / 26; i++) {
      const x = -w + b.roll() * w * 2, y = -b.roll() * 580, l = 60 + b.roll() * 170;
      b.fill(`M${x} ${y}C${x + l * 0.3} ${y - 24} ${x + l * 0.7} ${y - 20} ${x + l} ${y - 4}C${x + l * 0.6} ${y + 10} ${x + l * 0.3} ${y + 12} ${x} ${y}Z`, i % 3 ? "#8aad6d" : "#a9c88a", { streaks: false });
    }
    for (let i = 0; i < w / 34; i++) { const x = -w + b.roll() * w * 2, y = -20 - b.roll() * 560; b.ink(`M${x} ${y}l-6 -13M${x + 7} ${y}l1 -16M${x + 14} ${y}l8 -11`, 4, { tip: 0.3, again: 0 }); }
  }, { below: 0, base: P.leaf, res: small ? 0.6 : 1 }), { cutout: false, dusk: SHADE.leaf });
  const grass = (x0, x1) => {
    const g = new THREE.PlaneGeometry(x1 - x0, 1, 1, 3);
    const p = g.attributes.position, zs = [FAR - 1, HILL.top, (HILL.top + HILL.foot) / 2, HILL.foot];
    for (let i = 0; i < p.count; i++) { const z = zs[Math.floor(i / 2)]; p.setXYZ(i, i % 2 ? x1 : x0, hillHeight(z), z); }
    const m = new THREE.Mesh(withLayer(g), turf(x0, x1));
    m.receiveShadow = true;
    m.castShadow = true;
    world.add(m);
  };
  grass(WEST, -STAIR.half); grass(STAIR.half, HILL.east);
  const plateau = panel(STAIR.half * 2, HILL.top - FAR + 1, plain(P.path));
  plateau.rotation.x = -Math.PI / 2;
  plateau.receiveShadow = true;
  add(plateau, 0, HILL.high + 0.004, (HILL.top + FAR - 1) / 2);
  // Field stones, stacked by whoever had an afternoon free
  const block = paperMaterial(paint(4, 1, (b) => {
    for (const [x, y, rx, ry, c] of [[-160, -72, 36, 22, 0], [-84, -76, 34, 18, 1], [-14, -70, 32, 24, 0], [58, -78, 36, 17, 2], [134, -72, 34, 23, 0], [-124, -30, 42, 21, 2], [-40, -26, 38, 18, 0], [34, -32, 34, 22, 1], [106, -28, 36, 19, 0], [172, -30, 26, 20, 2]]) {
      // Knocked into shape, not rolled: flat tops and blunt corners
      const p = [[-1, -0.1], [-0.8, -0.95], [0.35, -1.05], [0.95, -0.75], [1.05, 0.35], [0.6, 1], [-0.7, 0.95]].map(([u, w]) => `${x + u * rx * (0.9 + b.roll() * 0.2)} ${y + w * ry * (0.88 + b.roll() * 0.24)}`);
      b.fill(`M${p.join("L")}Z`, [P.stone, "#c5b0ba", "#e4d3d3"][c]);
      b.ink(`M${p.slice(0, 5).join("L")}`, 5, { tip: 0.4, again: 0 });
      if (c) b.ink(`M${p.slice(4).join("L")}`, 4.2, { tip: 0.3, again: 0 });
    }
  }, { below: 0, base: P.stoneDeep }), { cutout: false });
  block.uniforms.art.value.wrapS = THREE.RepeatWrapping;
  const wall = (points) => {
    const top = points.map(([x, y, z]) => v(x, y, z));
    world.add(strip(top, top.map((p) => v(p.x, 0, p.z)), block, 4));
    line(top, 0.075, { from: 0.04, to: 0.05 });
  };
  wall([[WEST, HILL.wall, HILL.foot], [SHOP.x - SHOP.w / 2, HILL.wall, HILL.foot]]);
  wall([[east, HILL.wall, HILL.foot], [-STAIR.half, HILL.wall, HILL.foot]]);
  wall([[STAIR.half, HILL.wall, HILL.foot], [HILL.east, HILL.wall, HILL.foot]]);
  wall([[HILL.east, HILL.wall, HILL.foot], [HILL.east, HILL.high, HILL.top], [HILL.east, HILL.high, FAR - 1]]);
  for (const s of [-1, 1]) wall([[s * STAIR.half, HILL.wall, HILL.foot], [s * STAIR.half, HILL.high, HILL.top]]);
  const depth = (HILL.foot - HILL.top) / STAIR.steps, rise = HILL.high / STAIR.steps;
  for (let i = 0; i < STAIR.steps; i++) {
    const z = HILL.foot - i * depth, y = (i + 1) * rise;
    const riser = panel(STAIR.half * 2, rise, plain(P.stoneDeep));
    add(riser, 0, y - rise / 2, z);
    const tread = panel(STAIR.half * 2, depth, plain(i % 3 === 1 ? "#ead6d2" : "#f3e4dc"));
    tread.rotation.x = -Math.PI / 2;
    tread.receiveShadow = true;
    add(tread, 0, y, z - depth / 2);
    const cut = [0.1, 0, 0.3, 0, 0.14, 0.36, 0, 0.2, 0, 0.1][i] * STAIR.half * 2;
    line([v(-STAIR.half + cut, y, z + 0.01), v(STAIR.half - ((i * 3) % 4) * 0.12, y, z + 0.01)], 0.055);
  }
  screen(leafy(add(card(5.6, 4.1, C.flowerArch), 0, 0, HILL.foot + 0.45)), 0, HILL.foot + 0.45, 2.4, 0, 4.1, 1.2);
  solids.push([-1.82, HILL.foot + 0.45, 0.34, 0.3], [1.82, HILL.foot + 0.45, 0.34, 0.3]);
  // The posts at either end of the bridge
  for (const x of [BRIDGE.x0 + 0.2, BRIDGE.x1 - 0.2]) for (const s of [-1, 1]) solids.push([x, BRIDGE.z + s * BRIDGE.half, 0.25, 0.1]);
  const clock = add(card(4, 5, C.clockHouse), 0.1, HILL.high, HILL.top - 2);
  clock.scale.setScalar(0.88);
  thing("clock", [0.1, HILL.top - 2.1, 1.4, 0.4], 2.5, [clock], { y: HILL.high, high: 3.4 });
  add(card(1, 3, C.lamp), -1.75, HILL.high, HILL.top - 0.3).rotation.z = 0.03;
  const lamp = add(card(1, 3, C.lamp), 4.05, 0, 2.05);
  lamp.rotation.z = -0.035;
  thing("lamp", [4.05, 2.05, 0.2, 0.2], 2.9, [lamp]);

  // Trees are several cut shapes standing one behind the other.
  let planted = 0;
  const canopyCard = (tones, flip) => card(4, 2.6, (b) => C.canopy(b, tones, flip), { below: 0.02, seed: ++planted * 7 });
  const tree = (x, z, s, tones, flip = 1, y = groundTop(x, z)) => {
    const t = new THREE.Group();
    const put = (m, a, b, c, k = 1) => { m.position.set(a, b, c); m.scale.setScalar(k); t.add(m); };
    put(card(1.2, 2.4, C.trunk), 0, 0, 0);
    put(leafy(canopyCard(tones, flip)), 0, 1.5, 0.14);
    put(leafy(canopyCard([tones[1], tones[2] ?? tones[1]], -flip)), 0.35 * flip, 2.15, -0.25, 0.92);
    t.position.set(x, y, z);
    t.scale.setScalar(s);
    world.add(t);
    return t;
  };
  const green = [P.leaf, P.leafDeep, P.leafDark], blossom = [P.pink, P.rose, "#b95a8e"], amber = [P.mustard, "#dd9a4c", "#b9743f"];
  const deepGreen = [P.leafDeep, P.leafDark, "#33504f"];
  tree(-2.7, -7.2, 1.05, deepGreen, 1); tree(3, -7.6, 1.1, deepGreen, -1); tree(-4.6, -9.6, 1.35, green, -1);
  tree(4, -10.4, 1.3, green, 1); tree(3.5, -5.3, 0.8, amber, 1);
  tree(6.3, -9.2, 1.05, green, 1); tree(17.6, -0.6, 1.2, green, 1);
  tree(-11.6, -5.4, 1.2, green, 1); tree(-14.6, -6.6, 1.25, deepGreen, -1); tree(-18, -5.2, 1.3, green, 1); tree(22, -2.4, 1.3, deepGreen, -1);
  const pink = screen(tree(12.3, -2.2, 1.15, blossom, -1), 12.3, -2.2, 2, 1.8, 5);
  thing("tree", [12.3, -2.2, 0.5, 0.4], 1.5, [pink], { high: 4.6 });
  screen(tree(14.4, 3, 1.1, green, 1), 14.4, 3, 1.9, 1.7, 4.8);
  for (let i = 0; i < 9; i++) {
    const x = [-2.9, -2.1, -1.8, 1.9, 2.5, 3.1, 4.1, 4.2, 2.1][i], z = [-5, -5.9, -4.8, -4.9, -6.4, -4.7, -4.9, -7, -7.4][i];
    add(card(0.6, 0.42, (b) => C.tuft(b, i), { sheets: 1 }), x, hillHeight(z), z);
  }

  // ── Riverside ──
  const POLE = 4.5;
  add(card(2.2, 9.5, C.pole), POLE, 0, -2.9).scale.x = 0.74;
  solids.push([POLE, -2.9, 0.3, 0.3]);
  const wire = (a, b, sag) => line([0, 0.25, 0.5, 0.75, 1].map((t) => a.clone().lerp(b, t).add(v(0, -4 * t * (1 - t) * sag, 0))), 0.032, { curve: true, from: 0, to: 0, tip: 1 });
  for (const [dx, dy] of [[-0.52, 0], [0.55, 0], [-0.22, 0.02]]) { wire(v(POLE + dx, 8.86 + dy, -2.9), v(-14, 10 + dx * 0.3, -7), 0.9); wire(v(POLE + dx, 8.86 + dy, -2.9), v(20, 10 + dx * 0.3, -6), 1); }
  RAILS.forEach(([a, b], i) => guard(world, line, row(a, b, 5 - i, (z) => [left(z) - 0.22, z])));
  const vend = new THREE.Group();
  const face = card(1.34, 2.1, C.vendingFront, { below: 0, sheets: 1 });
  const flank = panel(0.7, 2.06, plain(P.deep)); flank.rotation.y = -Math.PI / 2; flank.position.set(-0.62, 1.03, -0.35);
  const lid = panel(1.24, 0.7, plain(P.pale)); lid.rotation.x = -Math.PI / 2; lid.position.set(0, 2.06, -0.35);
  vend.add(face, flank, lid, inkLine([v(-0.62, 2.06, 0), v(-0.62, 2.06, -0.7), v(0.62, 2.06, -0.7), v(0.62, 2.06, 0)], 0.055), inkLine([v(-0.62, 0, -0.7), v(-0.62, 2.06, -0.7)], 0.055));
  add(vend, 10.7, 0, -1.5);
  thing("drinks", [10.7, -1.85, 0.75, 0.5], 2.2, [vend]);
  add(card(3.4, 5.4, C.brickGable), 8.5, 0, -10.2).rotation.z = 0.02;
  add(card(4.6, 3.9, C.clayHouse), -13.3, 0, -3.3);
  add(card(5.2, 4.6, C.thatchCottage), 14.9, 0, -5.4);
  add(card(3.6, 5.2, C.townHouse), 18.9, 0, -4.2).rotation.z = -0.025;
  screen(leafy(add(card(3.6, 3.1, (b) => C.bigLeaves(b, [P.leafDark, "#527a6a"]), { below: 0.05 }), -8.6, -0.05, 5.7)), -8.6, 5.7, 1.3, 0, 2.6);
  screen(leafy(add(card(3.6, 3.1, (b) => C.bigLeaves(b, [P.plum, P.plumMid]), { below: 0.05 }), 10.6, -0.05, 5.6)), 10.6, 5.6, 1.3, 0, 2.6);
  const last = add(card(3.6, 3.1, (b) => C.bigLeaves(b, [P.leafDark, "#527a6a"]), { below: 0.05 }), 12.6, -0.05, 6.1);
  last.scale.setScalar(0.8);
  screen(last, 12.6, 6.1, 1.05, 0, 2.1);

  // ── Backdrop: painted sheets and clouds on threads ──
  const farOptions = { res: small ? 0.35 : 0.5, below: 0, sheets: 1 };
  const still = (m) => { m.castShadow = false; return m; };
  add(still(card(60, 7.8, C.hills, farOptions)), 1, 1.2, -25);
  add(still(card(60, 3.6, C.town, farOptions)), 2, 0.8, -18);
  add(still(card(60, 3, (b) => C.grove(b, 6000, [P.leafDeep, P.leafDark]), farOptions)), 1, 0, -14.6);
  add(still(card(30, 2.8, (b) => C.grove(b, 3000, [P.leaf, P.leafDeep]), farOptions)), 20, -0.2, -12.4);
  const clouds = [[-9, 9.4, -20, 1.3], [1.5, 11, -22, 1.5], [10, 8.8, -19, 1.1]].map(([x, y, z, s]) => {
    const g = new THREE.Group();
    g.add(still(card(3.8, 1.2, C.cloud, { below: 0.02 })), inkLine([v(-0.8, 0.8, -0.05), v(-0.8, 9, -0.05)], 0.02, { tip: 1 }), inkLine([v(0.9, 0.6, -0.05), v(0.9, 9, -0.05)], 0.02, { tip: 1 }));
    g.scale.setScalar(s);
    return add(g, x, y, z);
  });

  // ── Where feet can go ──
  function blocked(x, z) {
    if (x < -11.4 || x > 14 || z > 5 || z < -10.2) return true;
    // Over the bridge, and the few steps on and off it
    if (Math.abs(z - BRIDGE.z) < BRIDGE.half - 0.3 && x > BRIDGE.x0 - 1.2 && x < BRIDGE.x1 + 1) return false;
    if (x > left(z) - BODY && x < right(z) + BODY) return true;
    // The rail bends towards the viewer, so it is checked a little way ahead too
    if (x < 8 && [0, 0.4, 0.8].some((d) => RAILS.some(([a, b]) => z + d > a - 0.1 && z + d < b + 0.1) && x > left(z + d) - 0.32 - BODY)) return true;
    if (x < east + BODY + 0.1 && z < front + 0.35) return true;
    if (z < HILL.foot + 0.15 && x < HILL.east + 0.3) {
      if (z > HILL.top) return Math.abs(x) > STAIR.half - BODY - 0.04;
      return x < -0.85 || x > 1.2 || z < HILL.top - 1.5;
    }
    if (z < -7 || (x > right(z) && z < -4.6)) return true;
    return solids.some(([sx, sz, rx, rz]) => Math.abs(x - sx) < rx + BODY - 0.06 && Math.abs(z - sz) < rz + 0.16);
  }
  // Does the shop stand between this spot and the sun?
  const sun = v(-7, 12, -6).normalize();
  function shaded(x, z) {
    const y = groundY(x, z) + 0.7;
    for (let k = 0.2; k < 9; k += 0.3) {
      const px = x + sun.x * k, py = y + sun.y * k, pz = z + sun.z * k;
      if (py < SHOP.h && px < east && px > SHOP.x - SHOP.w / 2 && pz < front + (py < 3.4 ? 1.4 : 0) && pz > front - SHOP.d) return true;
    }
    return false;
  }
  function tick(t) {
    water.uniforms.slide.value.set(Math.sin(t * 0.35) * 0.012, t * 0.006);
    sway(leaves, t);
    stir(things, t);
    clouds.forEach((c, i) => { c.rotation.z = Math.sin(t * 0.5 + i * 2) * 0.025; });
  }
  return {
    world, sun, solids, things, screens, blocked, shaded, tick, groundY, strideY, lean, ...feet({ blocked, groundY, things }),
    bounds: [[-11.4, 14], [-10.2, 5]], start: { x: -0.7, z: 3.3 }, places, stall: { x: -6.7, z: front + 2.15 },
    sky: P.sky, light: [1, 1, 1], view: { x: [-7, 9.5], z: [-8, 3.4] },
  };

  function groundTop(x, z) { return z < HILL.foot && x < HILL.east ? hillHeight(z) : 0; }
}

const panelCard = (w, h, draw) => card(w, h, draw, { below: 0, sheets: 1 });

function crate(add, w, x, y, z, tag) {
  add(card(w, 0.46, (b) => C.crateFront(b, w * 100, tag), { below: 0, sheets: 1 }), x, y, z);
  const bed = panel(w, 0.6, plain(P.plum));
  bed.rotation.x = -Math.PI / 2;
  add(bed, x, y + 0.36, z - 0.3);
  for (const s of [-1, 1]) {
    const end = panel(0.6, 0.44, plain(P.woodDeep));
    end.rotation.y = Math.PI / 2;
    add(end, x + (s * w) / 2, y + 0.22, z - 0.3);
  }
}

function guard(world, line, posts) {
  for (const y of [0.42, 0.78]) {
    const points = posts.map(([x, z]) => v(x, y, z));
    line(points, 0.17, { curve: true, from: 0, to: 0, tip: 1 }).material.side = THREE.BackSide;
    line(points, 0.105, { curve: true, from: 0, to: 0, tip: 1, color: P.cream }).castShadow = true;
  }
  for (const [x, z] of posts) {
    const post = card(0.24, 0.9, ({ fill, ink }) => {
      fill("M-7 -86H7V0H-7Z", P.cream); fill("M1 -86H7V0H1Z", P.stone);
      ink("M-8 -84V-1H8V-84Z", 4.4, { tip: 0.7 });
    }, { below: 0.02, sheets: 1 });
    post.position.set(x, 0, z + 0.02);
    post.rotation.z = Math.sin(x * 9 + z * 5) * 0.07;
    world.add(post);
  }
}

function paintGround({ fill, ink, dot, at, hatch }) {
  fill("M-2000 -1150H2600V800H-2000Z", P.ground);
  // A worn way from the shop to the stair and over the bridge
  fill("M-2000 -40H-1300C-900 -70 -560 -60 -330 -96C-200 -120 -140 -220 -120 -430H120C130 -260 220 -90 520 -20L520 160C300 170 160 250 -80 290C-420 350 -900 330 -1300 340H-2000Z", P.path);
  fill("M860 -20C1000 10 1180 60 2600 40V210C1240 230 1020 200 860 160Z", P.path);
  // Gutter along the shop, turning up its side
  fill("M-2000 -88H-330C-300 -90 -296 -120 -296 -150V-430H-262V-140C-262 -80 -290 -52 -330 -52H-2000Z", P.stone);
  ink("M-1990 -90H-332C-302 -92 -297 -120 -297 -150V-424M-1990 -51H-330C-288 -52 -261 -82 -261 -140V-424", 6, { from: 0.02, to: 0.04 });
  for (let x = -1912; x < -340; x += 96) ink(`M${x} -84L${x + 3} -58`, 5, { tip: 0.5 });
  for (const z of [-380, -290, -200]) ink(`M-292 ${z}H-266`, 5, { tip: 0.5 });
  // Kerb stones beside the water
  for (const [edge, s] of [[left, -1], [right, 1]]) {
    let a = "", b = "";
    for (let z = -11; z <= 8; z += 0.5) { a += `${a ? "L" : "M"}${edge(z) * 100} ${z * 100}`; b = `L${(edge(z) + s * 0.34) * 100} ${z * 100}${b}`; }
    fill(`${a}${b}Z`, P.stone);
    ink(`M${b.slice(1).split("L").reverse().join("L")}`, 5, { from: 0.02, to: 0.02 });
    for (let z = -10; z < 8; z += 1.25) ink(`M${(edge(z) + s * 0.05) * 100} ${z * 100}L${(edge(z) + s * 0.31) * 100} ${z * 100 + 3}`, 5, { tip: 0.4 });
  }
  // Very little else: a drain, and a few marks where the brush touched down
  at(-60, 380, 0, () => {
    dot(0, 0, 46, 46, P.stoneDeep); dot(0, -4, 41, 41, P.stone);
    ink("M-46 0A46 46 0 0 1 46 -3M46 6A46 46 0 0 1 -45 8M-28 -14H28M-30 12H30M0 -30V32", 5.5, { tip: 0.4 });
  });
  // Paving that somebody started, twice
  for (const [cx, cy, n] of [[0, -330, 15], [470, 60, 9], [-300, 20, 10], [900, 70, 8]]) for (let i = 0; i < n; i++) {
    const x = cx + ((i * 61) % 190) - 95, y = cy + ((i * 37) % 120) - 50, w = 15 + ((i * 13) % 9);
    if (i % 3) dot(x, y, w, w * 0.72, i % 2 ? "#ecd3bd" : "#f3dcc6");
    ink(`M${x - w} ${y + 2}C${x - w} ${y - w} ${x + w * 0.8} ${y - w} ${x + w} ${y - 1}`, 5, { tip: 0.3, again: 0 });
  }
  for (const [x, y] of [[-420, 380], [180, 200], [-700, 60], [1120, 40], [240, 460], [-160, 120]]) hatch(x, y, 70, 26, { n: 5, width: 4, color: "#d9b592" });
  for (const [x, y] of [[-520, 260], [-474, 254], [-860, 150], [310, 330], [352, 322], [-250, 470], [60, -150], [196, -290], [1010, 300], [1060, 292], [1190, -120], [-980, 400], [420, -420], [560, -600]]) ink(`M${x} ${y}l28 -9`, 7, { tip: 0.4 });
}

function paintWater({ fill, ink }) {
  fill("M-600 -2000H600V0H-600Z", P.water);
  for (const [x, y, w] of [[-300, -1700, 200], [120, -1450, 260], [-240, -1130, 230], [60, -820, 250], [-330, -520, 220], [150, -260, 230]])
    fill(`M${x} ${y}C${x + w * 0.3} ${y - 24} ${x + w * 0.7} ${y - 26} ${x + w} ${y - 6}C${x + w * 0.7} ${y + 16} ${x + w * 0.3} ${y + 20} ${x} ${y}Z`, P.cream);
  for (const [x, y, w] of [[60, -1640, 240], [-340, -1320, 200], [170, -980, 220], [-260, -700, 260], [90, -430, 220], [-280, -170, 210]])
    fill(`M${x} ${y}C${x + w * 0.3} ${y - 20} ${x + w * 0.7} ${y - 20} ${x + w} ${y}C${x + w * 0.7} ${y + 22} ${x + w * 0.3} ${y + 22} ${x} ${y}Z`, P.waterDeep);
  for (const [x, y] of [[-150, -1560], [240, -1240], [-90, -930], [-380, -900], [220, -620], [-60, -340], [330, -90], [-400, -1520]]) ink(`M${x} ${y}c22 -10 40 8 64 -4`, 7, { tip: 0.3 });
}
