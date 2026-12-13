import assert from "node:assert/strict";
import test from "node:test";
import { inkScenery } from "./celScenery.js";

function canvasFixture() {
  const width = 99, height = 19;
  const data = new Uint8ClampedArray(width * height * 4);
  const offset = (x, y) => (y * width + x) * 4;
  return {
    layer: {
      width, height, res: 2,
      getContext: () => ({
        getImageData: () => ({ data: data.slice() }),
        putImageData: image => data.set(image.data),
      }),
    },
    set: (x, y, rgba) => data.set(rgba, offset(x, y)),
    get: (x, y) => Array.from(data.slice(offset(x, y), offset(x, y) + 4)),
  };
}

test("thin stems get a continuous, depth-dependent outline across tile boundaries", () => {
  for (const [depth, radius] of [["far", 2], ["front", 3]]) {
    const { layer, set, get } = canvasFixture();
    set(31, 8, [110, 180, 75, 255]);
    inkScenery(layer, depth);
    for (let d = 1; d <= radius; d++) {
      assert.ok(get(31 + d, 8)[3] > 0);
      assert.deepEqual(get(31 - d, 8), get(31 + d, 8));
    }
    assert.equal(get(31 + radius + 1, 8)[3], 0);
  }
});

test("faint lights keep their color and cast no ink", () => {
  const { layer, set, get } = canvasFixture();
  const light = [255, 228, 170, 60];
  set(15, 8, light);
  inkScenery(layer, "front");
  assert.deepEqual(get(15, 8), light);
  assert.equal(get(16, 8)[3], 0);
});

test("a sharp lighting boundary draws ink on the shadow side only", () => {
  const { layer, set, get } = canvasFixture();
  for (let x = 10; x < 20; x++) {
    const gray = x < 15 ? 80 : 230;
    set(x, 8, [gray, gray, gray, 255]);
  }
  inkScenery(layer, "lane");
  assert.ok(get(14, 8)[0] < get(13, 8)[0]);
  assert.deepEqual(get(15, 8), get(16, 8));
});
