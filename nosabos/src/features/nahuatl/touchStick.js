// Floating touch-stick gesture controller for /nahuatl.
// Separates short taps on world targets (portals, NPCs, doors, pickups) from
// drags that spawn the analog stick right under the player's thumb.

export const STICK_RADIUS = 46;
export const DEAD_ZONE = 0.14;
export const DRAG_THRESHOLD = 8;

export function stickVector(dx, dy, radius = STICK_RADIUS, deadZone = DEAD_ZONE) {
  const length = Math.hypot(dx, dy);
  let knobX = dx;
  let knobY = dy;
  if (length > radius && length > 0) {
    const scale = radius / length;
    knobX *= scale;
    knobY *= scale;
  }
  const amount = Math.abs(knobX) / radius;
  const walk = amount < deadZone ? 0 : (amount - deadZone) / (1 - deadZone);
  return {
    knobX,
    knobY,
    steer: walk ? Math.sign(knobX) * walk : 0,
  };
}

export function createTouchStickController({
  radius = STICK_RADIUS,
  deadZone = DEAD_ZONE,
  dragThreshold = DRAG_THRESHOLD,
} = {}) {
  let active = null;
  let suppressClick = false;

  return {
    down({ id, x, y, onTarget = false }) {
      // A fresh touch starts cleanly; never let an earlier drag eat a new tap.
      suppressClick = false;
      if (active) return null;
      const dragging = !onTarget;
      active = { id, x, y, onTarget, dragging };
      return {
        dragging,
        show: dragging,
        capture: dragging,
        originX: x,
        originY: y,
      };
    },

    move({ id, x, y }) {
      if (!active || active.id !== id) return null;
      const dx = x - active.x;
      const dy = y - active.y;
      let startedDrag = false;
      if (!active.dragging) {
        if (Math.hypot(dx, dy) < dragThreshold) return null;
        active.dragging = true;
        startedDrag = true;
        if (active.onTarget) suppressClick = true;
      }
      const { knobX, knobY, steer } = stickVector(dx, dy, radius, deadZone);
      return {
        startedDrag,
        capture: startedDrag,
        originX: active.x,
        originY: active.y,
        knobX,
        knobY,
        steer,
      };
    },

    up({ id }) {
      if (!active || active.id !== id) return null;
      const wasDragging = active.dragging;
      const shouldSuppressClick = wasDragging && active.onTarget;
      active = null;
      suppressClick = shouldSuppressClick;
      return { wasDragging, suppressClick: shouldSuppressClick };
    },

    cancel() {
      if (!active) return { wasDragging: false };
      const wasDragging = active.dragging;
      active = null;
      suppressClick = false;
      return { wasDragging };
    },

    consumeSuppressedClick() {
      if (!suppressClick) return false;
      suppressClick = false;
      return true;
    },

    clearSuppressedClick() {
      suppressClick = false;
    },
  };
}
