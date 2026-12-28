import * as THREE from "three";
import { drawItem, itemSize } from "./items";
import { bang, query, ring } from "./marks";
import { card, cardGeometry, paint, paperMaterial } from "./paper";

// Things that can be picked up, and where each of them is just now: lying at
// its place, riding over the player's head, on its way between two of those, or
// put down for good. They are cut with a good edge of bare paper round them, so
// they are told from the scenery at a glance.
const FLY = 0.42, SPACE = 0.32;
export function createFinds(scene, { floor, still }) {
  const all = new Map(), rings = new Map(), pile = [];
  const to = new THREE.Vector3(), eye = new THREE.Vector3();
  let seeds = 0, who = null;
  const make = (item) => {
    const { w, h } = itemSize(item), mesh = card(w, h, (b) => drawItem(b, item), { bare: 6, loose: 0.7, sheets: 6, seed: 3 + (++seeds % 40) * 5 });
    mesh.visible = false;
    scene.add(mesh);
    return { item, mesh, w, h, tall: h - 0.14, size: 0, speed: 0, from: new THREE.Vector3(), t: 1, state: "lying", shift: 0, beat: (seeds * 0.77) % 3 };
  };
  const drop = (f) => { f.mesh.removeFromParent(); f.mesh.geometry.dispose(); f.mesh.material.uniforms.art.value.dispose(); f.mesh.material.dispose(); all.delete(f.item); };
  const leave = (f) => { const i = pile.indexOf(f); if (i >= 0) pile.splice(i, 1); };
  const perch = (f) => (f.place ?? 0) * 0.7 - (f.to.tall > 1.5 ? 0.58 : 0.2);
  const send = (f, state, more) => { leave(f); f.from.copy(f.mesh.position); f.t = still ? 1 : 0; Object.assign(f, { state, gone: 0, ...more }); };
  // Where it belongs, wherever it is at this moment
  function aim(f, bearer) {
    if (f.state === "held") {
      let y = bearer.top;
      for (const p of pile) { if (p === f) break; y += p.tall * 0.86; }
      return to.set(bearer.x, bearer.y + y, bearer.z + 0.05 + pile.indexOf(f) * 0.03);
    }
    if (f.state === "given") return to.set(f.to.x, f.to.y + f.to.tall + perch(f), f.to.z + 0.1);
    const { x, y, z } = f.spot;
    return to.set(x, y, z + f.shift);
  }
  // Grows a little past its size and settles
  const grow = (s, goal, dt) => { if (still) s.size = goal; else { s.speed += ((goal - s.size) * 300 - s.speed * 21) * dt; s.size = Math.max(0, s.size + s.speed * dt); } };
  // A "!" for an errand, a "?" for a question
  const calls = [bang, query].map((drawing) => {
    const mesh = card(1.05, 1.15, drawing, { below: 0.09, bare: 6, sheets: 1, seed: 8, loose: 0.6 });
    mesh.castShadow = false; mesh.renderOrder = 899; mesh.visible = false;
    Object.assign(mesh.material, { depthTest: false, depthWrite: false, transparent: true, alphaToCoverage: false });
    scene.add(mesh);
    return mesh;
  });
  let asks = calls[0];
  const sign = { size: 0, speed: 0, p: null };

  const api = {
    get lying() { return [...all.values()].filter((f) => f.state === "lying"); },
    get rings() { return [...rings.values()]; },
    get held() { return pile.map((f) => f.item); },
    state: (item) => all.get(item)?.state ?? null,
    // How far what somebody was just given reaches above them
    over: (id) => Math.max(0, ...[...all.values()].filter((f) => f.state === "given" && f.to.id === id).map((f) => perch(f) + f.h)),
    // `list` of { item, x, y, z }: they pop up one after the other
    scatter(list) {
      list.forEach(({ item, x, y, z }, i) => {
        if (all.has(item)) drop(all.get(item));
        const f = make(item);
        Object.assign(f, { spot: { x, y, z }, floor: floor(x, z), wait: still ? 0 : i * 0.12 });
        f.mesh.position.set(x, y, z);
        all.set(item, f);
      });
    },
    // Onto the pile over the player's head, from where it lies or from `at`
    take(item, at) {
      let f = all.get(item);
      if (!f) { f = make(item); all.set(item, f); f.size = 0.6; f.mesh.position.set(at.x, at.y, at.z); }
      f.wait = 0;
      send(f, "held");
      pile.push(f);
    },
    // Back to where it was found, or, if it never lay anywhere, away
    back(item) { const f = all.get(item); if (!f) return; if (f.spot && !f.rests) send(f, "lying"); else api.away(item); },
    // Over somebody else's head, for as long as they are pleased about it
    give(item, person, place = 0) { const f = all.get(item); if (f) send(f, "given", { to: person, place, gone: 3.2 }); },
    // Down in its place, where it stays
    rest(item, spot) { const f = all.get(item); if (f) send(f, "rests", { spot, rests: true }); },
    away(item) { const f = all.get(item); if (f) { leave(f); f.state = "away"; } },
    clear(keep = false) { for (const f of [...all.values()]) if (!keep || f.state === "lying") api.away(f.item); },
    // Marks on the floor where something can be put down
    mark(list) {
      for (const [id, m] of rings) if (!list.some((r) => r.id === id)) { m.mesh.removeFromParent(); m.mesh.geometry.dispose(); m.mesh.material.uniforms.art.value.dispose(); m.mesh.material.dispose(); rings.delete(id); }
      for (const { id, x, y, z } of list) if (!rings.has(id)) {
        const mesh = new THREE.Mesh(cardGeometry(1.8, 1.1, 0.55, 0, 1), paperMaterial(paint(1.8, 1.1, ring, { below: 0.55, bare: 0, seed: 12 }), { lit: true }));
        mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, y + 0.025, z);
        scene.add(mesh);
        rings.set(id, { id, x, y, z, mesh });
      }
    },
    // Whoever has something to say: a sign over their head, or at the edge of
    // the picture on the side where they are
    beckon(person, question = false) {
      const mesh = calls[question ? 1 : 0];
      if (person && (person !== sign.p || mesh !== asks)) { sign.size = sign.speed = 0; asks.visible = false; asks = mesh; }
      who = person;
      sign.p = person ?? sign.p;
    },
    update(dt, time, { bearer, people, camera, quiet, hidden }) {
      for (const f of [...all.values()]) {
        if (f.wait > 0) { f.wait -= dt; continue; }
        const { mesh } = f;
        if (f.gone && (f.gone -= dt) <= 0) f.state = "away";
        grow(f, f.state === "away" ? 0 : 1, dt);
        if (f.state === "away" && f.size < 0.04) { drop(f); continue; }
        // Anybody passing goes behind it whole, not through it
        let shift = 0;
        if (f.state === "lying" || f.rests) for (const p of people) if (Math.abs(p.x - f.spot.x) < 1.15 && Math.abs(p.z - f.spot.z) < SPACE + 0.1 && Math.abs(p.y - f.spot.y) < 1.4) shift = Math.max(shift, p.z + SPACE - f.spot.z);
        f.shift += (shift - f.shift) * Math.min(1, dt * 12);
        if (f.state !== "away") {
          f.t = Math.min(1, f.t + dt / FLY);
          const k = f.t * f.t * (3 - 2 * f.t), up = Math.sin(f.t * Math.PI);
          aim(f, bearer);
          mesh.position.lerpVectors(f.from, to, f.t < 1 ? k : 1);
          mesh.position.y += up * (f.t < 1 ? 0.7 : 0);
          mesh.position.z += up * (f.t < 1 ? 0.4 : 0);
        }
        // Lying about, it gives a small hop now and then, to be noticed
        const hop = still || f.state !== "lying" || f.t < 1 ? 1 : ((time + f.beat) % 2.6) / 0.42;
        if (hop < 1) mesh.position.y += Math.sin(hop * Math.PI) * 0.15;
        const sway = still ? 0 : f.state === "held" ? Math.sin(time * 8 + pile.indexOf(f)) * 0.05 * bearer.pace : hop < 1 ? Math.sin(hop * Math.PI * 2) * 0.09 : 0;
        mesh.rotation.z = sway + (f.state === "held" ? (pile.indexOf(f) % 2 ? -0.05 : 0.04) : 0);
        mesh.scale.setScalar(Math.max(0.001, f.size));
        mesh.visible = f.size > 0.02 && !hidden;
      }
      for (const m of rings.values()) { m.mesh.visible = !hidden; m.mesh.scale.setScalar(still ? 1 : 1 + Math.sin(time * 3) * 0.03); }
      grow(sign, who && !quiet && !hidden ? 1 : 0, dt);
      asks.visible = sign.size > 0.02 && Boolean(sign.p);
      if (!asks.visible) return;
      const { p } = sign, bob = still ? 0 : Math.abs(Math.sin(time * 3.4)) * 0.1;
      to.set(p.x, p.y + p.tall + 0.06, p.z).project(camera);
      const over = Math.abs(to.x) > 1 || to.y < -1 || to.y > 0.98;
      if (over) {
        const wide = Math.min(0.86, 1 - 44 / (camera.userData.width / 2));
        to.set(THREE.MathUtils.clamp(to.x, -wide, wide), THREE.MathUtils.clamp(to.y, -0.45, 0.35), 0.5).unproject(camera).sub(camera.position).normalize();
        asks.position.copy(camera.position).addScaledVector(to, camera.position.distanceTo(eye.set(bearer.x, bearer.y + 1, bearer.z)));
      } else asks.position.set(p.x, p.y + p.tall + 0.06, p.z);
      asks.position.y += bob;
      asks.quaternion.copy(camera.quaternion);
      asks.scale.setScalar(Math.max(0.001, sign.size));
    },
  };
  return api;
}
