import assert from "node:assert/strict";
import test from "node:test";
import { DEAD_ZONE, DRAG_THRESHOLD, STICK_RADIUS, createTouchStickController, stickVector } from "./touchStick.js";

test("stickVector applies dead zone and clamps analog steering to STICK_RADIUS", () => {
  const still = stickVector(STICK_RADIUS * (DEAD_ZONE - 0.02), 0);
  assert.equal(still.steer, 0);

  const slow = stickVector(12, 0);
  assert.ok(slow.steer > 0 && slow.steer < 0.3, `expected gentle walk, got ${slow.steer}`);

  const fullLeft = stickVector(-STICK_RADIUS * 2, 0);
  assert.equal(fullLeft.knobX, -STICK_RADIUS);
  assert.equal(fullLeft.knobY, 0);
  assert.equal(fullLeft.steer, -1);

  const diagonal = stickVector(100, 100);
  assert.ok(Math.abs(Math.hypot(diagonal.knobX, diagonal.knobY) - STICK_RADIUS) < 1e-9);
});

test("touching empty canvas spawns the floating stick immediately and never suppresses the next tap", () => {
  const stick = createTouchStickController();
  const down = stick.down({ id: 1, x: 180, y: 500, onTarget: false });
  assert.equal(down.dragging, true);
  assert.equal(down.show, true);
  assert.equal(down.capture, true);

  const move = stick.move({ id: 1, x: 226, y: 500 });
  assert.equal(move.steer, 1);
  assert.equal(move.originX, 180);
  assert.equal(move.originY, 500);

  const up = stick.up({ id: 1 });
  assert.equal(up.wasDragging, true);
  assert.equal(up.suppressClick, false);
  assert.equal(stick.consumeSuppressedClick(), false);
});

test("short tap on a whirlpool target passes through without spawning the stick", () => {
  const stick = createTouchStickController();
  const down = stick.down({ id: 2, x: 320, y: 740, onTarget: true });
  assert.equal(down.dragging, false);
  assert.equal(down.show, false);
  assert.equal(down.capture, false);

  // Tiny thumb jitter below DRAG_THRESHOLD stays a tap.
  assert.equal(stick.move({ id: 2, x: 320 + DRAG_THRESHOLD - 2, y: 741 }), null);

  const up = stick.up({ id: 2 });
  assert.equal(up.wasDragging, false);
  assert.equal(up.suppressClick, false);
  assert.equal(stick.consumeSuppressedClick(), false);
});

test("dragging starting on top of a whirlpool promotes to steering and swallows the stray click", () => {
  const stick = createTouchStickController();
  stick.down({ id: 3, x: 320, y: 740, onTarget: true });

  const started = stick.move({ id: 3, x: 320 - DRAG_THRESHOLD - 4, y: 740 });
  assert.equal(started.startedDrag, true);
  assert.equal(started.capture, true);
  assert.equal(started.originX, 320);
  assert.equal(started.originY, 740);
  assert.ok(started.steer < 0);

  const up = stick.up({ id: 3 });
  assert.equal(up.wasDragging, true);
  assert.equal(up.suppressClick, true);
  // First synthetic click after drag is swallowed; subsequent clicks are not.
  assert.equal(stick.consumeSuppressedClick(), true);
  assert.equal(stick.consumeSuppressedClick(), false);
});

test("a new tap right after a portal drag clears any leftover click suppression", () => {
  const stick = createTouchStickController();
  stick.down({ id: 4, x: 320, y: 740, onTarget: true });
  stick.move({ id: 4, x: 260, y: 740 });
  stick.up({ id: 4 });

  // Browser did not fire a synthetic click; player now immediately taps the portal.
  stick.down({ id: 5, x: 320, y: 740, onTarget: true });
  assert.equal(stick.consumeSuppressedClick(), false);
});

test("second pointer is ignored while a drag is active, and cancel stops steering cleanly", () => {
  const stick = createTouchStickController();
  stick.down({ id: 10, x: 100, y: 400, onTarget: false });
  assert.equal(stick.down({ id: 11, x: 200, y: 400, onTarget: false }), null);
  assert.equal(stick.move({ id: 11, x: 260, y: 400 }), null);

  assert.deepEqual(stick.cancel(), { wasDragging: true });
  assert.equal(stick.move({ id: 10, x: 160, y: 400 }), null);
});
