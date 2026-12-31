// A stroke of an ink brush, as one flat shape. The brush is a row of bristles
// dragged along a path: they land together, press down, and then run dry one by
// one, so the end of the stroke breaks up into streaks the way real ink does.
// The longest bristle always stops exactly at the end of the path.

function dice(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const n1 = (value) => Math.round(value * 100) / 100;

// Through the middles of the points, so few points still give a smooth edge.
function smooth(points, first) {
  let d = `${first ? "M" : "L"}${n1(points[0][0])} ${n1(points[0][1])}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const [x, y] = points[i], [nx, ny] = points[i + 1];
    d += `Q${n1(x)} ${n1(y)} ${n1((x + nx) / 2)} ${n1((y + ny) / 2)}`;
  }
  const end = points[points.length - 1];
  return `${d}L${n1(end[0])} ${n1(end[1])}`;
}

// `along(distance)` gives [x, y, nx, ny]: a point on the path and the way across it.
export function inkStroke({ along, length, width, seed = 1, dry = 0.4, steps = 14 }) {
  if (!(length > 0)) return "";
  const roll = dice(seed);
  const count = Math.max(4, Math.round(width * 1.7));
  const gap = width / count;
  const dryLength = Math.min(length * 0.75, length * dry);
  const lean = roll() * 2 - 1; // which side of the brush dries first
  const sway = roll() * 6.28;
  // How hard the brush is pressed: light as it lands, full, easing toward the end.
  const press = (t) => (0.8 + 0.2 * Math.min(1, t * 5)) * (1 - 0.22 * t * t) * (1 + 0.05 * Math.sin(t * 7 + sway));
  const longest = Math.floor(count * (0.35 + roll() * 0.3));
  let d = "";
  for (let i = 0; i < count; i += 1) {
    const side = ((i + 0.5) / count) * 2 - 1;
    // Round where the brush lands, with only a little raggedness.
    const from = Math.min(length * 0.4, ((1 - Math.sqrt(1 - side * side)) * 0.5 + roll() * 0.045) * width);
    const tired = Math.min(1, Math.max(0, 0.55 * roll() + 0.3 * side * side + 0.2 * side * lean));
    const to = i === longest ? length : length - dryLength * tired;
    if (to - from < 0.4) continue;
    const thick = gap * (1.5 + roll() * 0.35);
    const fade = dryLength * (0.55 + roll() * 0.5);
    const upper = [], lower = [];
    for (let k = 0; k <= steps; k += 1) {
      const at = from + ((to - from) * k) / steps;
      const [x, y, nx, ny] = along(at);
      const left = Math.max(0, to - at);
      const body = left < fade ? Math.pow(left / fade, 0.7) : 1;
      const land = Math.min(1, 0.7 + ((at - from) / (width * 0.2)) * 0.3);
      const offset = side * (width / 2) * press(at / length) + Math.sin(at * 0.21 + i * 1.7) * gap * 0.14;
      const half = (thick / 2) * body * land;
      upper.push([x + nx * (offset - half), y + ny * (offset - half)]);
      lower.push([x + nx * (offset + half), y + ny * (offset + half)]);
    }
    d += `${smooth(upper, true)}${smooth(lower.reverse(), false)}Z`;
  }
  return d;
}

export const straight = (y) => (at) => [at, y, 0, 1];

// Around a circle from `start`, in radians, the way a clock turns.
export const around = (cx, cy, radius, start, drift = 0) => (at) => {
  const angle = start + at / radius;
  const r = radius + drift * Math.sin(at / radius / 2);
  return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, Math.cos(angle), Math.sin(angle)];
};

// Along any curve given as a list of points close together.
export function throughPoints(points) {
  const ends = [0];
  for (let i = 1; i < points.length; i += 1) {
    ends.push(ends[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  const length = ends[ends.length - 1];
  const spot = (at) => {
    let i = 1;
    while (i < ends.length - 1 && ends[i] < at) i += 1;
    const t = Math.max(0, Math.min(1, (at - ends[i - 1]) / (ends[i] - ends[i - 1] || 1)));
    return [0, 1].map((axis) => points[i - 1][axis] + (points[i][axis] - points[i - 1][axis]) * t);
  };
  const along = (at) => {
    const [x, y] = spot(at);
    const [ax, ay] = spot(Math.max(0, at - 0.6)), [bx, by] = spot(Math.min(length, at + 0.6));
    const run = Math.hypot(bx - ax, by - ay) || 1;
    return [x, y, -(by - ay) / run, (bx - ax) / run];
  };
  return { length, along };
}
