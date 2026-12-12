import test from "node:test";
import assert from "node:assert/strict";
import {
  NEBULA_LAYER_COUNT,
  NEBULA_RING_COUNT,
  NEBULA_VIEWBOX_SIZE,
  STATIC_LISTENING_NEBULA_FRAME,
  computeListeningNebulaFrame,
} from "./listeningNebulaGeometry.js";

function coords(d) {
  const nums = d.match(/-?\d+(?:\.\d+)?/g) || [];
  const out = [];
  for (let i = 0; i + 1 < nums.length; i += 2) out.push([Number(nums[i]), Number(nums[i + 1])]);
  return out;
}

test("the nebula is layered translucent clouds, a solid core, and faint inward rings", () => {
  const frame = STATIC_LISTENING_NEBULA_FRAME;
  assert.equal(frame.layers.length, NEBULA_LAYER_COUNT);
  assert.equal(frame.rings.length, NEBULA_RING_COUNT);
  for (const layer of frame.layers) {
    assert.ok(layer.d.startsWith("M ") && layer.d.endsWith(" Z"), "smooth closed cloud");
    assert.ok(layer.d.includes(" C "), "curved, not polygonal");
  }
  // Hazy at the edge, dense at the heart.
  const opacities = frame.layers.map((l) => l.opacity);
  assert.ok(opacities[0] < opacities[1] && opacities[1] < opacities[2]);
  assert.ok(frame.core.opacity > opacities[2]);
  for (const ring of frame.rings) assert.ok(ring.opacity >= 0 && ring.opacity < 0.5);
});

test("every shape stays inside the 24x24 viewBox through time and mic levels", () => {
  for (const mic of [0, 0.5, 1]) {
    for (let step = 0; step < 40; step += 1) {
      const frame = computeListeningNebulaFrame({ time: step * 0.37, mic });
      const shapes = [
        ...frame.layers.map((l) => ({ d: l.d, pad: 0 })),
        ...frame.rings.map((r) => ({ d: r.d, pad: r.strokeWidth / 2 })),
      ];
      for (const { d, pad } of shapes) {
        for (const [x, y] of coords(d)) {
          assert.ok(
            x - pad >= 0 && x + pad <= NEBULA_VIEWBOX_SIZE && y - pad >= 0 && y + pad <= NEBULA_VIEWBOX_SIZE,
            `(${x}, ${y}) overflows at t=${step * 0.37} mic=${mic}`,
          );
        }
      }
      assert.ok(frame.core.r >= 1.2 && frame.core.r <= 2.7);
    }
  }
});

test("it moves over time, and speaking swells the cloud and brightens the ripples", () => {
  const a = computeListeningNebulaFrame({ time: 1, mic: 0 });
  const b = computeListeningNebulaFrame({ time: 1.4, mic: 0 });
  assert.notEqual(a.layers[0].d, b.layers[0].d);
  const quiet = computeListeningNebulaFrame({ time: 1.3, mic: 0 });
  const loud = computeListeningNebulaFrame({ time: 1.3, mic: 1 });
  assert.ok(loud.core.r > quiet.core.r);
  assert.ok(loud.layers[0].opacity > quiet.layers[0].opacity);
  const brightest = (f) => Math.max(...f.rings.map((r) => r.opacity));
  assert.ok(brightest(loud) > brightest(quiet));
  const safe = computeListeningNebulaFrame({ time: Number.NaN, mic: Infinity });
  assert.equal(safe.layers.length, NEBULA_LAYER_COUNT);
  assert.ok(Number.isFinite(safe.core.r));
});
