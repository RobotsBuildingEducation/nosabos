import test from "node:test";
import assert from "node:assert/strict";
import {
  STATIC_LISTENING_SWIRL_FRAME,
  SWIRL_CENTER,
  SWIRL_RIBBON_COUNT,
  SWIRL_VIEWBOX_SIZE,
  computeListeningSwirlFrame,
} from "./listeningSwirlGeometry.js";

function parsePathCoords(d) {
  const nums = d.match(/-?\d+(?:\.\d+)?/g);
  if (!nums) return [];
  const points = [];
  for (let i = 0; i + 1 < nums.length; i += 2) {
    points.push([Number(nums[i]), Number(nums[i + 1])]);
  }
  return points;
}

test("STATIC_LISTENING_SWIRL_FRAME produces 4 valid tapered ribbons and a centered core", () => {
  assert.equal(STATIC_LISTENING_SWIRL_FRAME.ribbons.length, SWIRL_RIBBON_COUNT);
  for (const ribbon of STATIC_LISTENING_SWIRL_FRAME.ribbons) {
    assert.ok(ribbon.d.startsWith("M "), "ribbon path starts with M");
    assert.ok(ribbon.d.endsWith(" Z"), "ribbon path closes cleanly with Z");
    assert.ok(ribbon.opacity > 0 && ribbon.opacity <= 1);
  }
  assert.ok(STATIC_LISTENING_SWIRL_FRAME.core.r > 1);
  assert.ok(STATIC_LISTENING_SWIRL_FRAME.core.opacity > 0.5);
});

test("all ribbon geometry remains inside the 24x24 viewBox across full cycle and mic levels", () => {
  for (const mic of [0, 0.5, 1]) {
    for (let step = 0; step < 24; step += 1) {
      const flow = step / 24;
      const drift = -0.35 + flow * Math.PI * 2;
      const frame = computeListeningSwirlFrame({ flow, drift, mic });

      assert.equal(frame.ribbons.length, SWIRL_RIBBON_COUNT);
      assert.ok(
        frame.core.r >= 1 && frame.core.r <= 2.2,
        `core radius ${frame.core.r} out of range`,
      );

      let visibleCount = 0;
      for (const ribbon of frame.ribbons) {
        assert.ok(Number.isFinite(ribbon.opacity));
        assert.ok(ribbon.opacity >= 0 && ribbon.opacity <= 1);
        if (!ribbon.d) continue;
        visibleCount += 1;
        const pts = parsePathCoords(ribbon.d);
        assert.ok(pts.length >= 10, "ribbon path has tapered outline points");
        for (const [x, y] of pts) {
          assert.ok(
            x >= 0 && x <= SWIRL_VIEWBOX_SIZE && y >= 0 && y <= SWIRL_VIEWBOX_SIZE,
            `point (${x}, ${y}) exceeded 24x24 viewBox at flow=${flow}, mic=${mic}`,
          );
        }
      }
      assert.ok(
        visibleCount >= 2,
        `expected at least 2 visible ribbons at every instant, got ${visibleCount}`,
      );
    }
  }
});

test("opposing ribbon pairs maintain 180-degree symmetry around the vortex center", () => {
  const frame = computeListeningSwirlFrame({ flow: 0.24, drift: 0.3, mic: 0.4 });
  for (let pair = 0; pair < 2; pair += 1) {
    const a = frame.ribbons[pair * 2];
    const b = frame.ribbons[pair * 2 + 1];
    assert.equal(a.opacity, b.opacity);
    const ptsA = parsePathCoords(a.d);
    const ptsB = parsePathCoords(b.d);
    assert.equal(ptsA.length, ptsB.length);
    for (let i = 0; i < ptsA.length; i += 1) {
      const [ax, ay] = ptsA[i];
      const [bx, by] = ptsB[i];
      assert.ok(
        Math.abs(ax + bx - SWIRL_CENTER * 2) < 0.05 &&
          Math.abs(ay + by - SWIRL_CENTER * 2) < 0.05,
        `expected 180-degree symmetry for (${ax},${ay}) vs (${bx},${by})`,
      );
    }
  }
});

test("mic input swells the core and handles out-of-range inputs safely", () => {
  const quiet = computeListeningSwirlFrame({ flow: 0.3, drift: 0, mic: 0 });
  const loud = computeListeningSwirlFrame({ flow: 0.3, drift: 0, mic: 0.9 });
  assert.ok(loud.core.r > quiet.core.r);

  const clamped = computeListeningSwirlFrame({
    flow: -1.75,
    drift: 0.5,
    mic: Number.NaN,
  });
  assert.equal(clamped.ribbons.length, SWIRL_RIBBON_COUNT);
  assert.ok(Number.isFinite(clamped.core.r));
});
