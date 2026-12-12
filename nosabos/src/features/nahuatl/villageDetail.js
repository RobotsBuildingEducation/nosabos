// How much ambient life the scenes draw each frame: 1 is everything. A device
// that can't keep up drops to a lighter mix (fewer falling flowers, fireflies,
// drifting souls and petals); the scenery itself never changes.
let detail = 1;

export function sceneDetail() {
  return detail;
}

export function setSceneDetail(value) {
  detail = Math.max(0.25, Math.min(1, value));
}

// Particles are spread with low-discrepancy offsets (i × the golden ratio),
// so drawing only the first part of a set still covers the whole scene.
export function many(count) {
  return Math.max(1, Math.round(count * detail));
}
