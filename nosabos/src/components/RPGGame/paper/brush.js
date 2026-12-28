// A brush, not an outline tool. Colour goes down first as loose flat shapes;
// ink follows as separate strokes that swell, wobble and stop short.
export const INK = "#0b090c";
export const P = {
  ground: "#f6dfc2", path: "#fcecd4", shade: "#dcaea6", stone: "#d8c3c8", stoneDeep: "#a98fa6", cream: "#fff4e4", plum: "#4b3255",
  plumMid: "#71507a", night: "#3a2745", blue: "#6699cc", deep: "#4a79b4", sky: "#bfe0e4", pale: "#9cc2e2", water: "#a4cfdd", waterDeep: "#7db3cc",
  coral: "#f0826b", red: "#d4574f", pink: "#f593c6", rose: "#d873a6", leaf: "#97b878", leafDeep: "#628f6d", leafDark: "#3f5f5c",
  mustard: "#f3c15f", wood: "#cf9069", woodDeep: "#9c5e50",
};

// Walks one stroke and returns its length and a way to find any point on it.
// The browser can do this too, but takes seconds over a whole street.
const TOKENS = /[a-df-z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi;
const NEEDS = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, Z: 0 };
let ruler;
function trace(d) {
  const tokens = d.match(TOKENS) ?? [];
  if (tokens.some((k) => /[a-z]/i.test(k[0]) && !(k.toUpperCase() in NEEDS))) {
    // Arcs are rare: leave those to the browser.
    ruler ??= document.createElementNS("http://www.w3.org/2000/svg", "path");
    ruler.setAttribute("d", d);
    return { len: ruler.getTotalLength(), at: (s) => ruler.getPointAtLength(s) };
  }
  const xs = [], ys = [], sum = [];
  let x = 0, y = 0, x0 = 0, y0 = 0, total = 0, cmd = "M", near = false, i = 0;
  const go = (u, v) => { total += Math.hypot(u - x, v - y); xs.push(u); ys.push(v); sum.push(total); x = u; y = v; };
  while (i < tokens.length) {
    if (tokens[i].toUpperCase() in NEEDS) { cmd = tokens[i].toUpperCase(); near = cmd !== tokens[i++]; }
    const a = tokens.slice(i, i + NEEDS[cmd]).map(Number);
    // Small letters count from where the stroke already is.
    if (near) a.forEach((n, k) => { a[k] = n + (cmd === "V" || (cmd !== "H" && k % 2) ? y : x); });
    i += NEEDS[cmd];
    if (cmd === "M") { [x, y] = a; x0 = x; y0 = y; go(x, y); cmd = "L"; }
    else if (cmd === "L") go(a[0], a[1]);
    else if (cmd === "H") go(a[0], y);
    else if (cmd === "V") go(x, a[0]);
    else if (cmd === "Z") go(x0, y0);
    else {
      const [p, q] = [x, y];
      const [ax, ay, bx, by, ex, ey] = cmd === "C" ? a : [p + (a[0] - p) * 2 / 3, q + (a[1] - q) * 2 / 3, a[2] + (a[0] - a[2]) * 2 / 3, a[3] + (a[1] - a[3]) * 2 / 3, a[2], a[3]];
      const rough = Math.hypot(ax - p, ay - q) + Math.hypot(bx - ax, by - ay) + Math.hypot(ex - bx, ey - by);
      const steps = Math.min(96, Math.max(8, Math.ceil(rough / 3)));
      for (let k = 1; k <= steps; k++) {
        const t = k / steps, m = 1 - t, c0 = m * m * m, c1 = 3 * m * m * t, c2 = 3 * m * t * t, c3 = t * t * t;
        go(c0 * p + c1 * ax + c2 * bx + c3 * ex, c0 * q + c1 * ay + c2 * by + c3 * ey);
      }
    }
  }
  let k = 1;
  return {
    len: total,
    points: xs.map((u, n) => ({ x: u, y: ys[n] })),
    // Callers move forward along the stroke, so keep the place between calls.
    at(s) {
      if (s < sum[k - 1]) k = 1;
      while (k < sum.length - 1 && sum[k] < s) k++;
      const span = sum[k] - sum[k - 1], f = span ? Math.min(1, (s - sum[k - 1]) / span) : 0;
      return { x: xs[k - 1] + (xs[k] - xs[k - 1]) * f, y: ys[k - 1] + (ys[k] - ys[k - 1]) * f };
    },
  };
}

export function noise(seed) {
  let n = (seed * 9301 + 49297) % 2147483647;
  const table = Array.from({ length: 64 }, () => ((n = (n * 16807) % 2147483647) / 2147483647) * 2 - 1);
  return (t) => {
    const i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f);
    return table[((i % 64) + 64) % 64] * (1 - s) + table[(((i + 1) % 64) + 64) % 64] * s;
  };
}

const TAU = Math.PI * 2;
// A smooth run of circles through a few [x, y, radius] points.
function sweep(list) {
  const out = [], at = (i) => list[Math.max(0, Math.min(list.length - 1, i))];
  for (let i = 0; i < list.length - 1; i++) {
    const [a, p, q, z] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const n = Math.max(3, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 5));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map((c) => 0.5 * (2 * p[c] + (q[c] - a[c]) * t + (2 * a[c] - 5 * p[c] + 4 * q[c] - z[c]) * t2 + (3 * p[c] - a[c] - 3 * q[c] + z[c]) * t3)));
    }
  }
  return out;
}
const tints = new Map();
// The same paint, laid on a little heavier or thinner.
function tint(color, k) {
  const key = color + k;
  if (!tints.has(key)) {
    const n = parseInt(color.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((u) => Math.round(k < 0 ? u * (1 + k) : u + (255 - u) * k));
    tints.set(key, `rgb(${c})`);
  }
  return tints.get(key);
}

// `loose` is how far the hand strays: 0 is ruled, 1 is a quick sketch.
// `again` is how often it goes over a long line a second time.
// `dabs` lets big flat areas show where the brush overlapped.
// `pen` is a thicker pen, for somebody drawn small: their black lines then
// weigh the same on the street as everybody else's.
export function brush(ctx, seed = 1, { loose = 1, again: twice = 0.3, dabs: dabbed = true, pen = 1 } = {}) {
  let count = seed, laid = 0;
  const bendX = noise(seed + 501), bendY = noise(seed + 733), chance = noise(seed + 907), skip = noise(seed + 211);
  const roll = () => (chance((laid += 1.37)) + 1) / 2;
  // No line is ruled: the page bends slowly, and every mark bends with it, so
  // a wall, its colour and its window all lean the same way.
  const bent = (x, y) => [
    x + loose * (3.4 * bendX(y / 58 + x / 410) + 6 * bendX(y / 270 + 40)),
    y + loose * (3.2 * bendY(x / 62 - y / 390) + 5.5 * bendY(x / 300 + 20)),
  ];
  // A closed colour shape as points on the bent page.
  const shapeOf = (d, dx = 0, dy = 0) => {
    const path = new Path2D(), box = [1e9, 1e9, -1e9, -1e9];
    for (const part of d.match(/M[^M]+/g) ?? []) {
      const { len, at, points } = trace(part);
      const n = Math.max(4, Math.min(260, Math.ceil(len / 9)));
      const run = points ?? Array.from({ length: n + 1 }, (_, i) => at((i / n) * len));
      run.forEach((p, i) => {
        // Long straight edges need points along them to bend at all.
        const q = run[i - 1], m = q ? Math.max(1, Math.min(200, Math.ceil(Math.hypot(p.x - q.x, p.y - q.y) / 14))) : 1;
        for (let k = 1; k <= m; k++) {
          const t = k / m, [x, y] = bent(q ? q.x + (p.x - q.x) * t : p.x, q ? q.y + (p.y - q.y) * t : p.y);
          path[i ? "lineTo" : "moveTo"](x + dx, y + dy);
          box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y);
        }
      });
      path.closePath();
    }
    return { path, box };
  };
  const b = {
    ctx,
    roll,
    // Flat colour, never outlined, and never quite where the line will go.
    fill(d, color, { streaks = dabbed } = {}) {
      const slip = loose * 2.6;
      const { path, box } = shapeOf(d, (roll() - 0.62) * slip * 2, (roll() - 0.42) * slip * 2);
      ctx.fillStyle = color;
      ctx.fill(path);
      const w = box[2] - box[0], h = box[3] - box[1];
      if (!streaks || !loose || color.length !== 7 || w < 90 || h < 70) return;
      // Here and there the brush went over its own edge: two or three short
      // dabs together, only ever a shade heavier.
      ctx.save();
      ctx.clip(path);
      ctx.beginPath();
      const lean = -0.24 - roll() * 0.2, dabs = Math.min(9, Math.round((w * h) / 30000 + roll()));
      for (let i = 0; i < dabs; i++) {
        const x0 = box[0] + roll() * w * 0.9, y0 = box[1] + roll() * h;
        for (let k = 0; k < 2 + roll() * 2; k++) {
          const l = 22 + roll() * 46, x = x0 + (roll() - 0.5) * 18, y = y0 + k * 12, t = 2.6 + roll() * 2.6;
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x + l * 0.4, y + l * 0.4 * lean - t, x + l, y + l * lean);
          ctx.quadraticCurveTo(x + l * 0.55, y + l * 0.55 * lean + t, x, y);
        }
      }
      ctx.fillStyle = tint(color, -0.07);
      ctx.fill();
      ctx.restore();
    },
    dot(x, y, rx, ry, color, r = 0) {
      const n = Math.max(10, Math.ceil(Math.max(rx, ry) * 0.7)), cos = Math.cos(r), sin = Math.sin(r), lump = noise(++count + 13);
      const big = Math.min(1, Math.max(rx, ry) / 18) * loose;
      const [ox, oy] = [(roll() - 0.55) * 2 * big, (roll() - 0.45) * 2 * big];
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU, k = 1 + 0.055 * loose * lump(3 + 2.4 * Math.sin(a) + Math.cos(a));
        const u = Math.cos(a) * rx * k, w = Math.sin(a) * ry * k, [px, py] = bent(x + u * cos - w * sin, y + u * sin + w * cos);
        ctx[i ? "lineTo" : "moveTo"](px + ox, py + oy);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    },
    // Every M starts a new stroke. `from`/`to`: how much of the stroke the
    // pressure takes to build and lift. `tip`: how thin the ends get.
    // `again`: how likely the hand is to go over a long line twice.
    ink(d, w = 5, { from = 0.12, to = 0.16, tip = 0.5, color = INK, wobble = 1, again = twice, rough = 1 } = {}) {
      if (color === INK) w *= pen;
      const shape = new Path2D();
      const stroke = (at, len, s0, s1, w, side) => {
        const wave = noise(++count), drift = noise(count + 77), grit = noise(count + 171);
        const run = s1 - s0;
        const n = Math.max(2, Math.ceil(run / Math.max(1.6, w * 0.45)));
        const points = Array.from({ length: n + 1 }, (_, i) => {
          // Past either end, carry on the way the stroke was heading.
          const s = s0 + (i / n) * run, on = Math.max(0, Math.min(len, s)), p = at(on);
          let { x, y } = p;
          if (s !== on) { const q = at(s < 0 ? Math.min(len, 4) : Math.max(0, len - 4)), l = Math.hypot(q.x - x, q.y - y) || 1; x += ((x - q.x) / l) * Math.abs(s - on); y += ((y - q.y) / l) * Math.abs(s - on); }
          [x, y] = bent(x, y);
          return { x: x + side, y: y + side * 0.7 };
        });
        const sub = Math.max(1, Math.ceil(run / n / Math.max(0.5, w * 0.15)));
        for (let i = 0; i < n * sub + 1; i++) {
          const t = i / (n * sub), k = Math.min(n - 1, Math.floor(i / sub)), f = i / sub - k, s = t * run;
          const x = points[k].x + (points[k + 1].x - points[k].x) * f;
          const y = points[k].y + (points[k + 1].y - points[k].y) * f;
          const build = Math.min(1, from ? t / from : 1, to ? (1 - t) / to : 1);
          const press = tip + (1 - tip) * Math.sin((Math.max(0, build) * Math.PI) / 2);
          // Now and then the brush runs dry and nearly leaves the page.
          const dry = 1 - 0.62 * loose * Math.max(0, Math.min(1, (skip(count * 3.1 + s / (w * 13)) - 0.62) * 5)) * (tip < 1 ? 1 : 0);
          const r = (w / 2) * press * dry * (1 + rough * ((0.13 + 0.13 * loose) * wave(s / (w * 8)) + 0.07 * loose * grit(i * 0.83)));
          const j = wobble * w * (0.09 + 0.1 * loose);
          const px = x + j * drift(s / (w * 8)), py = y + j * drift(s / (w * 8) + 31);
          shape.moveTo(px + r, py);
          shape.arc(px, py, r, 0, 6.2832);
        }
      };
      for (const part of d.match(/M[^M]+/g) ?? []) {
        const { len, at } = trace(part);
        if (!len) continue;
        // Corners are crossed or missed, hardly ever met.
        const free = len > w * 9 && tip < 1 && !/Z/.test(part) ? loose * w : 0;
        stroke(at, len, -free * (roll() * 1.7 - 0.7), len + free * (roll() * 1.7 - 0.7), w, 0);
        if (loose && tip < 1 && len > w * 16 && roll() < again * loose) {
          const s0 = len * roll() * 0.4;
          stroke(at, len, s0, s0 + len * (0.25 + roll() * 0.35), w * 0.42, (roll() > 0.5 ? 1 : -1) * w * (0.62 + roll() * 0.3));
        }
      }
      ctx.fillStyle = color;
      ctx.fill(shape);
    },
    // An arm, a leg, a tube: one line inside another, so both sides are inked.
    limb(d, w, color, edge = 10) {
      const even = { from: 0, to: 0, tip: 1, wobble: 0, again: 0, rough: 0.12 };
      b.ink(d, w + edge * 2, even);
      b.ink(d, w, { ...even, color });
    },
    // The same with a round side to it: the edge away from the light is darker.
    tube(d, w, color, dark, edge = 10) {
      b.limb(d, w, dark, edge);
      ctx.save();
      ctx.translate(-w * 0.13, -w * 0.05);
      b.ink(d, w * 0.74, { from: 0, to: 0, tip: 1, wobble: 0, again: 0, rough: 0.2, color });
      ctx.restore();
    },
    // One body, however many shapes it takes: all of them are painted as a
    // single colour, `inside` is painted only where the body is, and the ink
    // goes round the outside of the whole. Start it on a clean sheet.
    // A shape is a path, or a list of [x, y, radius] to sweep along.
    mass(shapes, color, inside, edge = 11) {
      const grit = noise(++count + 5);
      const swept = (list, more) => {
        const path = new Path2D();
        const spots = sweep(list);
        spots.forEach(([x, y, r], i) => {
          const [u, w] = bent(x, y), k = more ? r + more * (0.94 + 0.2 * grit(i * 0.11 + list[0][0])) : r;
          path.moveTo(u + k, w); path.arc(u, w, Math.max(0.5, k), 0, TAU);
        });
        return path;
      };
      ctx.fillStyle = color;
      for (const s of shapes) ctx.fill(typeof s === "string" ? shapeOf(s).path : swept(s, 0));
      if (inside) { ctx.save(); ctx.globalCompositeOperation = "source-atop"; inside(); ctx.restore(); }
      ctx.save();
      ctx.globalCompositeOperation = "destination-over";
      for (const s of shapes) {
        if (typeof s === "string") b.ink(s, edge * 2, { from: 0, to: 0, tip: 1, wobble: 0.15, again: 0, rough: 0.45 });
        else { ctx.fillStyle = INK; ctx.fill(swept(s, edge * pen)); }
      }
      ctx.restore();
    },
    // A limb that lies across its own body: the same skin again, with no line
    // round it. `flank` then inks only as much of its edge as a hand would.
    coat(list, color, grow = 0) {
      ctx.fillStyle = color;
      ctx.fill(b.swath(list, grow));
    },
    // The ground such a limb covers, as a path on the page.
    swath(list, grow = 0) {
      const path = new Path2D();
      for (const [x, y, r] of sweep(list)) { const [u, w] = bent(x, y); path.moveTo(u + r + grow, w); path.arc(u, w, Math.max(0.5, r + grow), 0, TAU); }
      return path;
    },
    // One edge of a swept limb, from `a` to `z` of the way along it. Side 1 is
    // on its right as you go.
    flank(list, side, w, [a, z] = [0, 1], options = {}) {
      const spots = sweep(list), from = Math.floor(a * (spots.length - 1)), to = Math.ceil(z * (spots.length - 1));
      let d = "";
      for (let i = from; i <= to; i += 1) {
        const [x0, y0] = spots[Math.max(0, i - 2)], [x1, y1] = spots[Math.min(spots.length - 1, i + 2)], [x, y, r] = spots[i], l = Math.hypot(x1 - x0, y1 - y0) || 1, k = ((r + w * 0.55) * side) / l;
        d += `${d ? "L" : "M"}${(x - (y1 - y0) * k).toFixed(1)} ${(y + (x1 - x0) * k).toFixed(1)}`;
      }
      b.ink(d, w, { tip: 0.12, again: 0, ...options });
    },
    // Something growing out of the body it lies on: its ink starts from nothing
    // at the root and is full by the next point. `twigs` branch off it.
    grown(list, color, { dark = null, twigs = [], edge = 11 } = {}) {
      const w = edge * pen;
      b.coat(list.map(([x, y, r], i) => [x, y, i ? r + w : r * 0.6]), INK);
      for (const s of twigs) b.coat(s.map(([x, y, r], i) => [x, y, i ? r + w : r]), INK);
      if (dark) b.skin(list, color, dark);
      else for (const s of [list, ...twigs]) b.coat(s, color);
    },
    // The skin of such a limb: a darker edge underneath that builds towards its
    // end, and nothing at all where it grows out of the body.
    skin(list, color, dark) {
      const n = list.length - 1;
      b.coat(list.map(([x, y, r], i) => [x, y, r * (i ? 1 : 0.7) + (i / n) * 4]), dark);
      b.coat(list.map(([x, y, r], i) => { const k = i / n; return [x + r * 0.03 * k, y - r * 0.2 * k, r * (1.12 - 0.27 * k)]; }), color);
    },
    // A limb folded across its own body: down one side, round its end and back
    // up the other, fading where it grows out of the rest. `crook`: it bends so
    // sharply that the line on the inside would cross itself.
    hem(list, w, [a, z] = [0.2, 0.2], { crook = false, ...options } = {}) {
      const spots = sweep(list), n = spots.length - 1, d = [];
      const way = (i) => { const [x0, y0] = spots[Math.max(0, i - 2)], [x1, y1] = spots[Math.min(n, i + 2)]; return Math.atan2(y1 - y0, x1 - x0); };
      const put = (i, turn) => { const [x, y, r] = spots[i], k = r + w * 0.55, c = way(i) + turn, px = x + Math.cos(c) * k, py = y + Math.sin(c) * k; if (!crook || spots.every(([u, v, q]) => Math.hypot(px - u, py - v) > q + w * 0.55 - 1)) d.push(`${px.toFixed(1)} ${py.toFixed(1)}`); };
      for (let i = Math.floor(a * n); i < n; i += 1) put(i, -Math.PI / 2);
      for (let i = 0; i <= 10; i += 1) put(n, (i / 10 - 0.5) * Math.PI);
      for (let i = n - 1; i >= Math.floor(z * n); i -= 1) put(i, Math.PI / 2);
      b.ink(`M${d.join("L")}`, w, { from: 0.3, to: 0.3, tip: 0.08, again: 0, ...options });
    },
    // Shade falling across something already painted.
    shade(on, d, color = "#deb4bc") {
      b.within(on, () => { ctx.globalCompositeOperation = "multiply"; b.fill(d, color); });
    },
    // Quick shading: a handful of slanted strokes, no two alike.
    hatch(x, y, w, h, { n = Math.round(w / 13), lean = 0.45, width = 3.2, color = INK } = {}) {
      let d = "";
      for (let i = 0; i < n; i++) {
        const u = x + ((i + roll() * 0.7) / n) * w, l = h * (0.5 + roll() * 0.55), top = y + roll() * h * 0.16;
        d += `M${u} ${top}L${u - l * lean} ${top + l}`;
      }
      b.ink(d, width, { from: 0.05, to: 0.5, tip: 0.25, color, again: 0 });
    },
    at(x, y, r, draw, sx = 1, sy = sx) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r);
      ctx.scale(sx, sy);
      draw();
      ctx.restore();
    },
    within(d, draw) {
      ctx.save();
      ctx.clip(shapeOf(d).path);
      draw();
      ctx.restore();
    },
  };
  return b;
}
