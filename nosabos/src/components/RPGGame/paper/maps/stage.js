import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { P } from "../brush";
import { cloud } from "../cards";
import { BODY, SHADE, card, cardGeometry, inkLine, paint, paperMaterial, panel, plain, v } from "../paper";

// What every place is put together from: floors, walls with real holes for
// windows, cartons, steps, cutouts, and the rules for where feet can go.
// x runs right, z runs towards the viewer, y is up. Drawings are in hundredths
// of that, with y going up as it gets smaller.
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const inside = ([x0, x1, z0, z1], x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;

export function stage({ small = false, sun = [-5, 12, -6] } = {}) {
  const world = new THREE.Group();
  const solids = []; // [x, z, radiusX, radiusZ]
  const things = [], leaves = [], screens = [], moves = [], areas = [], ledges = [], shelves = [], flights = [], walls = [], roofs = [];
  // Whatever moves or thins out keeps its own sheets; the rest is glued down
  const loose = new Set();

  const add = (mesh, x = 0, y = 0, z = 0, turn = 0, to = world) => {
    mesh.position.set(x, y, z);
    if (turn) mesh.rotation.y = turn;
    to.add(mesh);
    return mesh;
  };
  const line = (points, w = 0.055, o) => { const m = inkLine(points.map((p) => (p.isVector3 ? p : v(...p))), w, o); world.add(m); return m; };
  // A bar with ink down both sides of it
  const rail = (points, w, color, o) => {
    line(points, w + 0.075, { from: 0, to: 0, tip: 1, ...o }).material.side = THREE.BackSide;
    return line(points, w, { from: 0, to: 0, tip: 1, color, ...o });
  };
  // Plain country running on under everything, as far back as `end`
  const ground = (color, y = -0.03, end = -13.6) => { const m = panel(96, 60, plain(color)); m.rotation.x = -Math.PI / 2; m.castShadow = false; m.receiveShadow = true; return add(m, 0, y, end + 30); };
  // Water that drifts, on a sheet that repeats
  const water = ([x0, x1, z0, z1], y, draw, { base = P.water, size = 12, pace = 0.006 } = {}) => {
    const [w, d] = [x1 - x0, z1 - z0], m = panel(w, d, paperMaterial(paint(size, size, draw, { below: 0, res: small ? 0.6 : 0.9, base }), { cutout: false, dusk: SHADE.water })), uv = m.geometry.attributes.uv, { art, slide } = m.material.uniforms;
    art.value.wrapS = art.value.wrapT = THREE.RepeatWrapping;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / size, (uv.getY(i) * d) / size);
    m.rotation.x = -Math.PI / 2; m.castShadow = false; m.receiveShadow = true;
    moves.push((t) => slide.value.set(Math.sin(t * 0.35) * 0.012, t * pace));
    return add(m, x0 + w / 2, y, z0 + d / 2);
  };
  // A cutout on its feet
  const put = (w, h, draw, x, y, z, { turn = 0, tilt = 0, scale = 1, to = world, ...options } = {}) => {
    const m = add(card(w, h, draw, options), x, y, z, turn, to);
    m.rotation.z = tilt;
    m.scale.setScalar(scale);
    return m;
  };
  // A painted sheet a long way off, or behind a window
  const far = (w, h, draw, x, y, z, options) => { const m = put(w, h, draw, x, y, z, { res: small ? 0.4 : 0.6, below: 0, sheets: 1, ...options }); m.castShadow = false; return m; };
  // A floor, drawn from above in world hundredths
  const floor = ([x0, x1, z0, z1], draw, { y = 0, base = P.ground, res = small ? 0.55 : 0.85, dusk } = {}) => {
    const w = x1 - x0, d = z1 - z0;
    const m = panel(w, d, paperMaterial(paint(w, d, (b) => { b.ctx.translate(-(x0 + w / 2) * 100, -z1 * 100); draw(b); }, { below: 0, res, base }), { cutout: false, dusk }));
    m.rotation.x = -Math.PI / 2;
    m.castShadow = false; m.receiveShadow = true;
    return add(m, x0 + w / 2, y, z0 + d / 2);
  };
  // A sheet lying on a floor: a rug, a chalk mark, a pool of lamplight
  const lay = (w, d, draw, x, y, z, { turn = 0, lit = false, ...options } = {}) => {
    const g = new THREE.Group(), m = new THREE.Mesh(cardGeometry(w, d, d / 2, 0, 1), paperMaterial(paint(w, d, draw, { below: d / 2, ...options }), { lit }));
    m.rotation.x = -Math.PI / 2;
    m.receiveShadow = !lit;
    g.add(m);
    return add(g, x, y + 0.012, z, turn);
  };
  // A wall from `a` to `b`, seen with `a` on the left. The drawing starts at
  // its bottom left corner. Holes are [from, to, low, high] along it, and
  // `over` paints what crosses them: frames, bars, a glint.
  const wall = (a, b, h, draw, { y = 0, base = P.cream, holes = [], over, thick = 0.22, cap = P.stone, arch = 0, res = small ? 0.7 : 1.1, shade = true } = {}) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), g = new THREE.Group();
    const map = paint(len, h, (k) => {
      k.ctx.translate(-len * 50, 0);
      draw(k, len * 100);
      k.ctx.globalCompositeOperation = "destination-out";
      for (const [u0, u1, y0, y1] of holes) {
        const r = arch && arch !== "round" ? (u1 - u0) * 50 * arch : 0, [l, q, lo, hi] = [u0, u1, y0, y1].map((n) => n * 100);
        if (arch === "round") { k.dot(((l + q) / 2), -(lo + hi) / 2, (q - l) / 2, (hi - lo) / 2, "#000000"); continue; }
        k.fill(r ? `M${l} ${-lo}V${-hi + r}C${l} ${-hi + r * 0.42} ${l + (q - l) * 0.22} ${-hi} ${(l + q) / 2} ${-hi}C${q - (q - l) * 0.22} ${-hi} ${q} ${-hi + r * 0.42} ${q} ${-hi + r}V${-lo}Z` : `M${l} ${-lo}V${-hi}H${q}V${-lo}Z`, "#000000", { streaks: false });
      }
      k.ctx.globalCompositeOperation = "source-over";
      over?.(k, len * 100);
    }, { below: 0, base, res });
    const m = new THREE.Mesh(cardGeometry(len, h, 0, 0, 1), paperMaterial(map, { cutout: holes.length > 0 }));
    m.castShadow = true;
    // A side wall is turned from the light, the back wall is not
    if (Math.abs(a[0] - b[0]) < 0.5) m.material.uniforms.tone.value.setRGB(0.93, 0.87, 0.88);
    g.add(m);
    if (thick) {
      const lid = panel(len, thick, plain(cap));
      lid.rotation.x = -Math.PI / 2; lid.position.set(0, h, -thick / 2);
      g.add(lid, inkLine([v(-len / 2, h, 0.01), v(len / 2, h, 0.01)], 0.07, { from: 0.02, to: 0.03 }), inkLine([v(-len / 2, h, -thick), v(len / 2, h, -thick)], 0.05));
    }
    if (shade) walls.push({ a, b, y, h, holes, len });
    return add(g, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, turn);
  };
  // A carton standing on its middle: a painted or plain front, sides and a lid
  const box = (x, y, z, w, h, d, { front, side = P.woodDeep, top = P.wood, turn = 0, base = P.wood, edge = 0.05, to = world, res, bright = false } = {}) => {
    const g = new THREE.Group(), [a, c] = [w / 2, d / 2];
    const sheet = (pw, ph, paper, under) => (typeof paper === "function" ? panel(pw, ph, paperMaterial(paint(pw, ph, paper, { below: under, base, res }), { cutout: false })) : panel(pw, ph, plain(paper)));
    const face = sheet(w, h, front ?? side, 0);
    face.position.set(0, h / 2, c);
    g.add(face);
    for (const s of [-1, 1]) { const m = sheet(d, h, side, 0); m.rotation.y = (s * Math.PI) / 2; m.position.set(s * a, h / 2, 0); g.add(m); }
    const lid = sheet(w, d, top, d / 2);
    lid.rotation.x = -Math.PI / 2; lid.position.set(0, h, 0);
    for (const m of g.children) m.receiveShadow = !(bright && m === face);
    g.add(lid);
    if (edge) {
      const ring = [v(-a, h, c), v(-a, h, -c), v(a, h, -c), v(a, h, c)], o = { from: 0.03, to: 0.04 };
      g.add(inkLine(ring, edge * 0.9, o), inkLine([v(-a, h, c), v(a, h, c)], edge, o));
      for (const s of [-1, 1]) g.add(inkLine([v(s * a, h, c), v(s * a, 0, c)], edge, o), inkLine([v(s * a, h, -c), v(s * a, 0, -c)], edge * 0.8, o));
      if (typeof front !== "function") g.add(inkLine([v(-a, 0.01, c), v(a, 0.01, c)], edge * 0.9, o));
    }
    return add(g, x, y, z, turn, to);
  };
  // Whatever is worth a closer look: solid, marked with a magnifying glass at
  // `sign`, and its `parts` stir when somebody looks.
  const thing = (id, [x, z, rx, rz], sign, parts, { y = 0, high = sign, solid = true } = {}) => {
    if (solid) solids.push([x, z, rx, rz]);
    parts.forEach((p) => loose.add(p));
    things.push({ id, x, z, rx, rz, y, sign: y + sign, high: y + high, parts: parts.map((part) => ({ part, at: part.rotation.z })) });
  };
  const block = (x, z, rx, rz) => solids.push([x, z, rx, rz]);
  // Sheets that stir in the wind
  const leafy = (mesh) => { leaves.push(mesh.material); return mesh; };
  // Something that can stand between the camera and the player
  const screen = (object, x, z, half, low, high, gap = 0) => {
    const materials = [];
    loose.add(object);
    object.traverse((o) => { if (o.material?.uniforms?.veil) materials.push(o.material); });
    screens.push({ materials, x, z, half, low, high, gap, now: 1 });
    return object;
  };
  // Hung on a thread `up` long from its top, and never quite still
  const hang = (mesh, x, y, z, { up = 6, top = 0.5, swing = 0.03 } = {}) => {
    const g = new THREE.Group(), n = moves.length;
    mesh.position.set(0, -up, 0);
    g.add(mesh, inkLine([v(0, top - up, -0.03), v(0, 0, -0.03)], 0.03, { tip: 1 }));
    loose.add(g);
    if (swing) moves.push((t) => { g.rotation.z = (Math.sin(t * 0.9 + n * 1.7) * swing) / Math.max(1, up * 0.6); });
    return add(g, x, y + up, z);
  };
  const clouds = (list, tone) => list.forEach(([x, y, z, s], i) => {
    const c = hang(card(3.8, 1.2, tone ?? cloud, { below: 0.02, sheets: 1 }), x, y, z, { up: 8, swing: 0.1 + i * 0.02 });
    c.traverse((o) => { o.castShadow = false; });
    c.children[0].scale.setScalar(s);
  });
  // A floor higher than the rest, `sides` naming the edges nobody can step off:
  // l, r, f (front) and b, each with an optional gap [from, to] for steps.
  const raise = (area, y, sides = {}) => {
    const [x0, x1, z0, z1] = area;
    shelves.push([area, y]);
    const edge = (from, to, gaps, make) => { let at = from; for (const [a, b] of [...gaps, [to, to]]) { if (a > at) make(at, a); at = b; } };
    for (const [k, gap] of Object.entries(sides)) {
      const gaps = Array.isArray(gap) ? [gap] : [];
      if (k === "f" || k === "b") edge(x0, x1, gaps, (a, b) => ledges.push([(a + b) / 2, k === "f" ? z1 : z0, (b - a) / 2, 0]));
      else edge(z0, z1, gaps, (a, b) => ledges.push([k === "l" ? x0 : x1, (a + b) / 2, 0, (b - a) / 2]));
    }
  };
  // Steps going up towards the back, or to the left or the right
  const steps = ([x0, x1, z0, z1], y0, y1, n, way = "back", { front = P.stoneDeep, side = P.stoneDeep, tread = "#f3e4dc", second = "#ead6d2", walk = true } = {}) => {
    const rise = (y1 - y0) / n, across = way !== "back", run = (across ? x1 - x0 : z1 - z0) / n;
    for (let i = 0; i < n; i++) {
      const high = (i + 1) * rise, color = { front, side, top: i % 3 === 1 ? second : tread, edge: 0.045 };
      if (across) box(way === "right" ? x0 + (i + 0.5) * run : x1 - (i + 0.5) * run, y0, (z0 + z1) / 2, run, high, z1 - z0, color);
      else box((x0 + x1) / 2, y0, z1 - (i + 0.5) * run, x1 - x0, high, run, color);
    }
    if (walk) flights.push({ area: [x0, x1, z0, z1], y0, y1, n, at: (x, z) => (way === "back" ? z1 - z : way === "right" ? x - x0 : x1 - x) / (across ? x1 - x0 : z1 - z0) });
  };

  // ── Where feet can go ──
  const height = (x, z) => {
    let y = 0;
    for (const [area, h] of shelves) if (inside(area, x, z)) y = Math.max(y, h);
    for (const f of flights) if (inside(f.area, x, z)) y = Math.max(y, f.y0 + clamp(Math.floor(f.at(x, z) * f.n) + 1, 0, f.n) * ((f.y1 - f.y0) / f.n));
    return y;
  };
  const groundY = (x, z, reach = 0) => (reach && flights.some((f) => inside(f.area, x, z)) ? Math.max(height(x - reach, z), height(x, z), height(x + reach, z)) : height(x, z));
  // The same for somebody on the move, who lifts towards the next step early
  const strideY = (x, z, reach = 0) => {
    const y = groundY(x, z, reach), f = flights.find((q) => inside(q.area, x, z));
    if (!f) return y;
    const rise = (f.y1 - f.y0) / f.n;
    return clamp(f.y0 + f.at(x, z) * (f.y1 - f.y0) + rise * 0.6, y, Math.max(y, Math.min(f.y1, y + rise * 0.6)));
  };
  const close = (list, x, z, a, b) => list.some(([sx, sz, rx, rz]) => Math.abs(x - sx) < rx + a && Math.abs(z - sz) < rz + b);
  const blocked = (x, z) => !areas.some((a) => inside(a, x, z)) || close(solids, x, z, BODY - 0.06, 0.16) || close(ledges, x, z, 0.3, 0.16);

  const ray = v(...sun).normalize();
  // Does a wall or a roof stand between this spot and the sun?
  function shaded(x, z) {
    const y = groundY(x, z) + 0.7;
    if (roofs.some(([x0, x1, z0, z1, h]) => { const k = (h - y) / ray.y; return k > 0 && inside([x0, x1, z0, z1], x + ray.x * k, z + ray.z * k); })) return true;
    return walls.some(({ a, b, y: foot, h, holes, len }) => {
      const dx = b[0] - a[0], dz = b[1] - a[1], det = dx * ray.z - ray.x * dz;
      if (Math.abs(det) < 1e-4) return false;
      const k = (dx * (a[1] - z) - dz * (a[0] - x)) / det, u = (ray.x * (a[1] - z) - ray.z * (a[0] - x)) / det;
      if (k <= 0 || u < 0 || u > 1) return false;
      const high = y + k * ray.y - foot, along = u * len;
      return high < h && !holes.some(([u0, u1, y0, y1]) => along > u0 && along < u1 && high > y0 && high < y1);
    });
  }

  // Everything that never moves and is one flat colour becomes a few big
  // sheets, or a phone would be handed hundreds of small ones every frame.
  function glue() {
    const piles = new Map();
    world.updateMatrixWorld(true);
    const visit = (o) => {
      if (loose.has(o)) return;
      if (o.isMesh && o.material.userData.flat) {
        const key = `${o.material.userData.flat} ${o.material.side} ${o.castShadow} ${o.receiveShadow}`;
        if (!piles.has(key)) piles.set(key, []);
        piles.get(key).push(o);
      }
      o.children.forEach(visit);
    };
    visit(world);
    for (const list of piles.values()) {
      if (list.length < 2) continue;
      const whole = new THREE.Mesh(mergeGeometries(list.map((m) => m.geometry.clone().applyMatrix4(m.matrixWorld))), list[0].material);
      whole.castShadow = list[0].castShadow; whole.receiveShadow = list[0].receiveShadow;
      for (const m of list) { m.removeFromParent(); m.geometry.dispose(); if (m !== list[0]) m.material.dispose(); }
      world.add(whole);
    }
  }

  function finish({ start = [0, 2], view = {}, sky = P.sky, light = [1, 1, 1], places = {} }) {
    glue();
    const edge = (i, pick) => pick(...areas.map((a) => a[i]));
    return {
      world, sun: ray, solids, things, screens, blocked, shaded, groundY, strideY, lean: () => 0, sky, light, view,
      ...feet({ blocked, groundY, things }),
      start: { x: start[0], z: start[1] },
      bounds: [[edge(0, Math.min), edge(1, Math.max)], [edge(2, Math.min), edge(3, Math.max)]],
      places: Object.fromEntries(Object.entries(places).map(([id, list]) => [id, list.map(([x, z, stay = 5, look]) => ({ x, z, stay, look }))])),
      tick(t) {
        sway(leaves, t);
        stir(things, t);
        for (const move of moves) move(t);
      },
    };
  }
  return { small, world, add, line, rail, ground, water, put, far, floor, lay, wall, box, thing, block, leafy, screen, hang, clouds, raise, steps, areas, ledges, roofs, loose, finish, move: (f) => moves.push(f) };
}

// ── What every map answers, the street included ──
export function feet({ blocked, groundY, things }) {
  return {
    // How far somebody is from the nearest side of a thing
    gap: (t, x, z) => Math.hypot(Math.max(0, Math.abs(x - t.x) - t.rx), Math.max(0, Math.abs(z - t.z) - t.rz) * 0.95),
    // The thing that is in the way here, if that is what it is
    thingAt: (x, z) => things.find((t) => Math.abs(x - t.x) < t.rx + BODY && Math.abs(z - t.z) < t.rz + 0.22) ?? null,
    // Is there space for two to stand side by side and talk?
    room: (x, z, first = -1) => [first, -first].find((s) => [0.5, 1, 1.42].every((d) => !blocked(x + s * d, z + 0.12)) && Math.abs(groundY(x + s * 1.42, z + 0.12) - groundY(x, z)) < 0.05) ?? 0,
  };
}
// Three drawings a second, each sheet on its own beat
export function sway(leaves, t) {
  if (t) leaves.forEach((m, i) => { m.uniforms.sway.value = 1 + (Math.floor(t * 3 + i * 0.37) % 4); });
}
// Somebody looked at it: it gives a small shake
export function stir(things, t) {
  for (const s of things) if (s.stirred) {
    if (s.stirred === true) s.stirred = t;
    const u = t - s.stirred, on = t > 0 && u < 1.1;
    for (const { part, at } of s.parts) part.rotation.z = at + (on ? (Math.sin(u * 19) * Math.exp(-u * 4) * 0.08) / Math.max(1, s.high - s.y) : 0);
    if (!on) s.stirred = 0;
  }
}
