import * as THREE from "three";
import { cross, magnifier } from "./marks";
import { card } from "./paper";

const GLASS = 0.5, CROSS = 0.62;
// How far off a magnifying glass can be seen
export const SEEN = 5;

// The painted signs that float over a map: a small magnifying glass above
// everything worth a look that is not far off, and a cross where the way is
// shut. They always face the viewer and nothing ever stands in front of them.
export function createSigns(scene, street, still) {
  const float = (mesh) => {
    mesh.castShadow = false;
    mesh.renderOrder = 900;
    mesh.visible = false;
    Object.assign(mesh.material, { depthTest: false, depthWrite: false, transparent: true, alphaToCoverage: false });
    scene.add(mesh);
    return { mesh, size: 0, speed: 0 };
  };
  const first = card(1.2, 1.2, magnifier, { below: 0.6, sheets: 1, seed: 4, loose: 0.6 });
  const glasses = street.things.map((thing, i) => ({ thing, ...float(i ? new THREE.Mesh(first.geometry, first.material) : first) }));
  const shut = { ...float(card(1, 1, cross, { below: 0.5, sheets: 1, seed: 6, loose: 0.8 })), left: 0 };
  shut.mesh.renderOrder = 901;
  // Pops up a little past its size and settles, or simply appears
  const grow = (s, to, dt, camera) => {
    if (still) s.size = to;
    else { s.speed += ((to - s.size) * 420 - s.speed * 26) * dt; s.size = Math.max(0, s.size + s.speed * dt); }
    s.mesh.visible = s.size > 0.02;
    s.mesh.scale.setScalar(Math.max(0.001, s.size));
    s.mesh.quaternion.copy(camera.quaternion);
  };
  return {
    get crossed() { return shut.left > 0; },
    // The way is shut here. Said again within the same moment, it stays up.
    shut(x, y, z) {
      const at = shut.mesh.position;
      if (Math.hypot(at.x - x, at.y - y, at.z - z) > 0.7) shut.size = shut.speed = 0;
      at.set(x, y, z);
      shut.left = 0.32;
    },
    // `near` has a sign of its own on the page and `caller` one over it, so
    // their glasses make room for that
    update(dt, time, camera, me, near, on, caller) {
      for (const g of glasses) {
        const { thing } = g, seen = on && thing.id !== near && thing.id !== caller && street.gap(thing, me.x, me.z) < SEEN;
        grow(g, seen ? GLASS : 0, dt, camera);
        g.mesh.position.set(thing.x, thing.sign + 0.26 + (still ? 0 : Math.sin(time * 2.2 + thing.x) * 0.035), thing.z + thing.rz);
      }
      shut.left -= dt;
      grow(shut, on && shut.left > 0 ? CROSS : 0, dt, camera);
    },
  };
}
