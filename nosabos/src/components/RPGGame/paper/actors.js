import * as THREE from "three";
import { PETS, ghost } from "./pets";
import { cardGeometry, paint, paperMaterial, trimmed } from "./paper";
import { paintParts, quality } from "./sheets";

// Paper figures that move, and the pets built from them.
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// A flat figure. Each pose is redrawn three times by hand, and cycling them
// gives the line the slight boil of drawn animation. Poses that already
// alternate, like steps, need only the one drawing.
// Only the first pose is painted straight away; the rest go on `jobs`, to be
// painted between frames, or at once if somebody needs them sooner.
export function figure(w, h, scale, poses, once = /^$/, jobs = []) {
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
export const DEPTH = { behind: 0, far: 0.035, body: 0.1, near: 0.16, crown: 0.185, face: 0.2, fringe: 0.255, extra: 0.28, raised: 0.165, tail: 0.101 };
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
export function puppet({ scale, pen, neck, body, head, jobs }) {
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

const beats = (name, n, draw) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${name}${i}`, (b) => draw(b, i)]));
// The ghost's hem ripples over four drawings, whichever way it looks.
const haunt = (jobs) => figure(2.1, 1.6, 0.38, {
  ...beats("front", 4, (b, beat) => ghost(b, { beat })),
  ...beats("rest", 4, (b, beat) => ghost(b, { beat, turn: 0.5 })),
  ...beats("start", 4, (b, beat) => ghost(b, { beat, turn: 0.5, trail: 28 })),
  ...beats("side", 4, (b, beat) => ghost(b, { beat, turn: 0.5, trail: 62 })),
  ...beats("back", 4, (b, beat) => ghost(b, { beat, turn: Math.PI })),
}, /./, jobs);
// Any pet as a figure: the ghost floats, the rest walk, roll or hop. All but
// its first drawing go on `jobs`.
export const petFigure = (id, jobs) => (PETS[id] ? puppet({ ...PETS[id], jobs }) : haunt(jobs));

// Which drawing of a pet to show, whoever is steering it. Answers how far it
// is off the ground.
export function walkPet(p, view, { gone, dt, gliding, quick, time, still }) {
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
