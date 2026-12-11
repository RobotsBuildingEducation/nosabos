import { inkScenery } from "./celScenery.js";
import { randomSeed, surface } from "./pixelArt.js";
import { clamp, glow, marigoldBloom, mix, rgba, verticalCel } from "./smoothArt.js";

// Tepeme Monamictiyan's two mountains, one behind the road and one in front
// of it, that slam together on the road over the pass (levelWorld moves
// them). Apart, the back one stands off behind the meadow and the front one
// rises on the near right with its foot below the frame;
// at contact its leading face meets the road while its spurs continue
// toward the viewer. The sunset lights both mountains from the west.

// A broad massif: a long west shoulder, two summits, a steep east face.
export const BACK = {
  w: 340,
  h: 270,
  outline: [
    [-170, 0], [-162, -24], [-150, -46], [-140, -70], [-126, -84], [-116, -104], [-100, -118], [-90, -140], [-76, -150],
    [-66, -172], [-52, -182], [-44, -204], [-30, -212], [-22, -236], [-12, -246], [-2, -264], [10, -252], [18, -258],
    [26, -240], [36, -232], [44, -212], [58, -200], [66, -178], [80, -170], [90, -150], [104, -140], [112, -118],
    [126, -104], [136, -80], [148, -62], [156, -38], [164, -16], [170, 0],
  ],
};

// The near ridge has a short, steep west face and a longer east shoulder.
// Its high point leans into the pass, with a saddle behind the leading tooth.
export const FRONT = {
  w: 326,
  h: 256,
  outline: [
    [-157, 0], [-149, -38], [-142, -61], [-130, -89], [-119, -108], [-111, -131], [-96, -143], [-87, -172],
    [-72, -188], [-57, -183], [-48, -214], [-40, -209], [-27, -252], [-18, -236], [-10, -228],
    [2, -234], [15, -211], [28, -205], [38, -216], [53, -198], [65, -178], [84, -172], [92, -153],
    [106, -145], [118, -119], [133, -107], [143, -79], [151, -62], [154, -33], [158, 0],
  ],
};

// The highlighted seam follows the raised crown between the two shoulders.
export const FRONT_CROWN = FRONT.outline.filter(([, y]) => y < -165);

const LOOKS = {
  back: {
    top: "#40284c", mid: "#26172f", foot: "#150c1d", warm: "#f0a070", hot: "#ffc890", rim: "#ffd8b0", cool: "#8a6a9a",
    crease: "#0e0814", sun: [-190, -30, 300], seed: 52011, summits: 4,
  },
  front: {
    top: "#2e1c38", mid: "#1c1026", foot: "#0e0816", warm: "#c87060", hot: "#f0a070", rim: "#f6c0a0", cool: "#6a5a8a",
    crease: "#08040c", sun: [-150, -150, 240], seed: 52027, summits: 2,
  },
};

function outlinePath(outline) {
  const path = new Path2D();
  outline.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}

// Where the outline's top is at `x` (its highest crossing).
function crestAt(outline, x) {
  let best = 0;
  for (let i = 0; i < outline.length - 1; i++) {
    const [x0, y0] = outline[i], [x1, y1] = outline[i + 1];
    if ((x0 - x) * (x1 - x) > 0 || x0 === x1) continue;
    const y = y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
    best = Math.min(best, y);
  }
  return best;
}

function line(ctx, color, width, pts) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

// One mountain: dark knapped stone, big facets running down from the crest,
// the faces turned west catching the sunset and the others in shadow,
// cracks, ledges where the crossing dead dropped marigolds, scree at the
// foot, and the crest rimmed with light.
function paintMountain(ctx, spec, look) {
  const { outline, w, h } = spec;
  const rand = randomSeed(look.seed);
  const half = w / 2;
  const path = outlinePath(outline);
  ctx.fillStyle = verticalCel(ctx, -h, 0, [[0, look.top], [0.45, look.mid], [1, look.foot]]);
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  // The sunset, low in the west, warms that side of it.
  const [sx, sy, sr] = look.sun;
  const sun = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
  sun.addColorStop(0, rgba(look.warm, 0.5));
  sun.addColorStop(0.45, rgba(look.warm, 0.16));
  sun.addColorStop(1, rgba(look.warm, 0));
  ctx.fillStyle = sun;
  ctx.fillRect(-half, -h, w, h);
  // Arêtes run down from each summit, out and down to either side and one
  // straight down the middle; the faces between them are planes of rock,
  // the ones turned west lit by the sunset, the others in shadow.
  const summits = outline.filter(([, y], i) => i > 0 && i < outline.length - 1 && y < -h * 0.35
    && y < outline[i - 1][1] && y < outline[i + 1][1]).sort((a, b) => a[1] - b[1]).slice(0, look.summits);
  const aretes = [];
  for (const [n, [x0, y0]] of summits.entries()) {
    // The highest summit sends one straight down the middle too.
    const fan = n === 0
      ? [-rand(0.75, 1.1), -rand(0.25, 0.45), rand(-0.08, 0.08), rand(0.25, 0.45), rand(0.75, 1.1)]
      : [-rand(0.75, 1.1), -rand(0.2, 0.4), rand(0.2, 0.4), rand(0.75, 1.1)];
    const lines = fan.map((slope) => {
      const pts = [[x0, y0]];
      let x = x0, y = y0;
      while (y < 0 && Math.abs(x) < half) {
        const step = rand(8, 15);
        y = Math.min(0, y + step);
        x += slope * step + rand(-2.2, 2.2);
        pts.push([x, y]);
      }
      return pts;
    });
    // The faces between neighbouring arêtes: lit if they face west.
    const middle = (lines.length - 1) / 2;
    for (let k = 0; k < lines.length - 1; k++) {
      const a = lines[k], b = lines[k + 1];
      const side = (k + 0.5 - middle) / middle;
      const west = clamp(-side, 0, 1);
      const east = clamp(side, 0, 1);
      const tone = west > 0 ? mix(look.mid, look.warm, 0.21 + west * 0.62) : mix(look.mid, look.crease, 0.3 + east * 0.5);
      ctx.fillStyle = verticalCel(ctx, y0, 0, [[0, tone], [0.55, rgba(tone, 0.82)], [1, rgba(tone, 0.46)]]);
      ctx.beginPath();
      [...a, ...[...b].reverse()].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
    }
    aretes.push(...lines);
  }
  // Bands of rock across the faces, dipping a little west, broken off where
  // they weather out.
  for (let i = 0; i < 26; i++) {
    const y = -rand(8, h * 0.85), x = rand(-half * 0.9, half * 0.6), length = rand(18, 54);
    if (y < crestAt(outline, x) + 6) continue;
    const pts = [[x, y]];
    for (let d = 6; d <= length; d += 6) pts.push([x + d, y - d * 0.08 + rand(-0.8, 0.8)]);
    line(ctx, rgba(look.crease, 0.7), 1, pts.map(([px, py]) => [px, py + 0.7]));
    line(ctx, rgba(x < 0 ? look.hot : look.cool, 0.4), 0.4, pts);
  }
  // The arêtes themselves: a lit edge on the west side, a crease on the east.
  for (const pts of aretes) {
    const lit = pts.at(-1)[0] < pts[0][0] + 4;
    line(ctx, look.crease, 1.2, pts.map(([x, y]) => [x + 0.8, y]));
    line(ctx, rgba(lit ? look.rim : look.cool, lit ? 0.7 : 0.35), 0.5, pts.slice(0, Math.ceil(pts.length * 0.75)).map(([x, y]) => [x - 0.3, y]));
  }
  // Cracks.
  for (let i = 0; i < 14; i++) {
    let x = rand(-half * 0.8, half * 0.8), y = crestAt(outline, x) + rand(10, 60);
    const pts = [[x, y]];
    for (let k = 0; k < 7; k++) {
      x += rand(-3, 3);
      y += rand(5, 11);
      pts.push([x, y]);
    }
    line(ctx, look.crease, 0.8, pts);
    line(ctx, rgba(look.cool, 0.35), 0.3, pts.map(([px, py]) => [px - 0.6, py]));
  }
  // Ledges, lit along their tops, some with marigolds left on them.
  for (let i = 0; i < 22; i++) {
    const x = rand(-half * 0.85, half * 0.85);
    const y = crestAt(outline, x) + rand(14, h * 0.8);
    if (y > -6) continue;
    const length = rand(6, 16);
    line(ctx, look.crease, 1.2, [[x, y + 0.8], [x + length, y + 0.4 + rand(-1, 1)]]);
    line(ctx, rgba(x < 0 ? look.hot : look.cool, 0.6), 0.45, [[x, y], [x + length, y - 0.3]]);
    if (i % 5 === 0) marigoldBloom(ctx, x + rand(2, length - 2), y - 0.9, 1.2, "#e07a24");
  }
  // Scree piled at the foot.
  for (let i = 0; i < 70; i++) {
    const x = rand(-half, half), y = -(rand(0, 16) ** 1.1);
    const r = rand(1.5, 4.5);
    ctx.fillStyle = look.crease;
    ctx.beginPath();
    ctx.ellipse(x, y + 1, r + 0.8, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = mix(look.mid, x < 0 ? look.warm : look.cool, 0.35);
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // The crest rimmed by the sunset behind: brightest on the west slopes.
  for (let i = 0; i < outline.length - 1; i++) {
    const [x0, y0] = outline[i], [x1, y1] = outline[i + 1];
    if (y0 > -10 && y1 > -10) continue;
    const west = x1 < x0 ? 0 : y1 < y0 ? 1 : 0.45;
    const strength = clamp(0.35 + west * 0.65, 0, 1);
    line(ctx, rgba(look.hot, 0.22 * strength), 3.4, [[x0, y0 + 0.6], [x1, y1 + 0.6]]);
    line(ctx, rgba(look.rim, 0.95 * strength), 0.85, [[x0, y0 + 0.3], [x1, y1 + 0.3]]);
  }
  const [px, py] = outline.reduce((a, b) => (b[1] < a[1] ? b : a));
  glow(ctx, px, py + 1.4, 4, look.rim, 0.7);
}

// Cross sections measured from the rock that meets the road, toward the
// viewer. Each has its own summit, saddle and width. The final section's
// entire skyline is below the frame, even when the leading crest hits.
const SPURS = [
  // depth, eastward bend, width, fraction of crest height
  [0, 0, 1, 1], [30, 15, 1.06, 0.91], [69, 37, 1.19, 1.08],
  [112, 57, 1.28, 0.81], [156, 106, 1.52, 1.12], [214, 124, 1.68, 0.73],
  [281, 166, 1.92, 0.76], [365, 177, 2.08, 0.52], [455, 212, 2.28, 0.34],
];

// The mesh carries a continuous stone material in mountain coordinates.
// Bake it once: during a clash the renderer only projects the vertices and
// maps each patch of the atlas onto its moving face.
const PATCH = 56;
function bakeRock(points, faces, rand) {
  const side = Math.ceil(Math.sqrt(faces.length));
  const atlas = document.createElement("canvas");
  atlas.width = atlas.height = side * PATCH;
  const ctx = atlas.getContext("2d");
  const pixels = ctx.createImageData(atlas.width, atlas.height);
  const noise = Float32Array.from({ length: 128 * 128 }, () => rand(-1, 1));
  function grain(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const left = ix & 127, right = (ix + 1) & 127;
    const top = (iy & 127) * 128, bottom = ((iy + 1) & 127) * 128;
    return (noise[top + left] * (1 - fx) + noise[top + right] * fx) * (1 - fy)
      + (noise[bottom + left] * (1 - fx) + noise[bottom + right] * fx) * fy;
  }
  for (const f of faces) {
    const a = points[f.a], b = points[f.b], c = points[f.c];
    const dx = b.x - a.x, dh = b.h - a.h, dz = b.z - a.z;
    const ex = c.x - a.x, eh = c.h - a.h, ez = c.z - a.z;
    const nx = dh * ez - dz * eh, ny = dz * ex - dx * ez, nz = dx * eh - dh * ex;
    const strength = Math.sign(ny) * (-0.78 * nx + 0.48 * ny - 0.4 * nz) / Math.hypot(nx, ny, nz);
    f.light = clamp(strength, 0, 1);
    for (const p of [a, b, c]) {
      p.light += f.light;
      p.count++;
    }
  }
  for (const p of points) p.light /= p.count;
  for (const [i, f] of faces.entries()) {
    const a = points[f.a], b = points[f.b], c = points[f.c];
    f.tx = (i % side) * PATCH;
    f.ty = Math.floor(i / side) * PATCH;
    for (let row = 0; row < PATCH; row++) {
      const v = (row + 0.5) / PATCH;
      for (let col = 0; col < PATCH; col++) {
        // Extend the edge texels for bilinear filtering along the diagonal.
        const u = Math.min((col + 0.5) / PATCH, 1 - v), w = 1 - u - v;
        const x = a.x * w + b.x * u + c.x * v, h = a.h * w + b.h * u + c.h * v, z = a.z * w + b.z * u + c.z * v;
        const gx = x + z * 0.37, gy = h + z * 0.22;
        const fold = grain(gx / 32, gy / 26);
        const fracture = grain(gx / 6, gy / 5);
        const bed = h + x * 0.18 - z * 0.13 + fold * 5 + fracture * 0.9;
        const beds = bed / 21 + 0.3 * grain(gx / 80, bed / 48);
        const phase = beds - Math.floor(beds);
        const ledge = Math.max(0, 1 - phase * 9) - Math.max(0, phase * 12 - 11) * 1.6;
        const grainLight = fold * 0.075 + fracture * 0.037 + grain(gx * 0.7, gy * 0.8) * 0.022;
        const diffuse = f.light * 0.36 + (a.light * w + b.light * u + c.light * v) * 0.64;
        // The upper lip of each convex ridge catches a broken rim of sun.
        const crest = a.crest * w + b.crest * u + c.crest * v;
        const lip = Math.max(0, (crest - 0.83) / 0.17) * (0.63 + fold * 0.37);
        const light = clamp(diffuse * (0.68 + h / 720) + grainLight + ledge * (0.03 + diffuse * 0.05) + lip * 0.24, 0, 1);
        const k = ((f.ty + row) * atlas.width + f.tx + col) * 4;
        pixels.data[k] = 25 + 117 * light;
        pixels.data[k + 1] = 17 + 75 * light;
        pixels.data[k + 2] = 36 + 54 * light;
        pixels.data[k + 3] = 255;
      }
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return atlas;
}

function foregroundTerrain() {
  const points = [], faces = [], rand = randomSeed(52059);
  const columns = FRONT.outline.length;
  for (const [row, [depth, bend, width, height]] of SPURS.entries()) {
    for (const [i, [crestX, crestY]] of FRONT.outline.entries()) {
      const edge = i === 0 || i === columns - 1;
      const x = crestX * width + bend + (row ? rand(-4, 4) : 0);
      const relief = row && !edge ? 14 * Math.sin(i * 0.74 + row * 1.28) + rand(-7, 7) : 0;
      const z = depth + (row ? rand(-6, 6) : 0);
      const crest = !edge && crestY < FRONT.outline[i - 1][1] && crestY < FRONT.outline[i + 1][1] ? 1 : 0;
      points.push({ x, z, h: Math.max(0, -crestY * height + relief), perspective: 1 + z / 720, crest, light: 0, count: 0 });
    }
    if (!row) continue;
    for (let i = 0; i < columns - 1; i++) {
      const a = (row - 1) * columns + i, b = a + 1, c = a + columns, d = c + 1;
      const diagonal = Math.abs(points[a].h - points[d].h) < Math.abs(points[b].h - points[c].h);
      const triangles = diagonal ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]];
      for (const [p, q, r] of triangles) faces.push({ a: p, b: q, c: r });
    }
  }
  const triangle = new Path2D();
  triangle.moveTo(0, 0);
  triangle.lineTo(1, 0);
  triangle.lineTo(0, 1);
  triangle.closePath();
  return { points, faces, atlas: bakeRock(points, faces, rand), triangle };
}

// Each section approaches the camera at its own depth. The west face
// catches the sunset, the east gullies fall into shadow, and the spurs
// slide across one another as the dog walks past.
// `flat` squashes its heights (it stands lower than it is wide).
export function drawForegroundTerrain(ctx, terrain, front, center, shake) {
  const { x, base, s, flat = 1 } = front;
  const origin = x - shake;
  const projected = terrain.points.map(p => [
    center + (origin - center + p.x * s) * p.perspective,
    base + (p.z * 0.81 - p.h * p.perspective * flat) * s,
  ]);
  const width = ctx.canvas.w ?? ctx.canvas.width;
  for (const f of terrain.faces) {
    const [ax, ay] = projected[f.a], [bx, by] = projected[f.b], [cx, cy] = projected[f.c];
    if (Math.max(ax, bx, cx) < 0 || Math.min(ax, bx, cx) > width || Math.min(ay, by, cy) > 362) continue;
    // Expand the clip by a fraction of a screen pixel so the antialiased
    // edges of adjoining triangles meet without a hairline of sky.
    const cxFace = (ax + bx + cx) / 3, cyFace = (ay + by + cy) / 3;
    const bleed = 0.65 / (ctx.canvas.res || 1);
    const corner = (x, y) => {
      const amount = bleed / (Math.hypot(x - cxFace, y - cyFace) || 1);
      return [x + (x - cxFace) * amount, y + (y - cyFace) * amount];
    };
    const [x0, y0] = corner(ax, ay), [x1, y1] = corner(bx, by), [x2, y2] = corner(cx, cy);
    ctx.save();
    ctx.transform(x1 - x0, y1 - y0, x2 - x0, y2 - y0, x0, y0);
    ctx.clip(terrain.triangle);
    ctx.drawImage(terrain.atlas, f.tx, f.ty, PATCH, PATCH, 0, 0, 1, 1);
    ctx.restore();
  }
}

// The contact face and far mountain are resolution-dependent. The terrain
// atlas can be shared when those sprites are rebaked for a larger display.
let terrain;

export function tepemeSprites() {
  const make = (spec, draw) => surface(spec.w, spec.h + 2, (ctx) => {
    ctx.translate(spec.w / 2, spec.h);
    draw(ctx);
  });
  const shade = (spec, color) => make(spec, (ctx) => {
    ctx.fillStyle = color;
    ctx.fill(outlinePath(spec.outline));
  });
  return {
    back: inkScenery(make(BACK, (ctx) => paintMountain(ctx, BACK, LOOKS.back)), "lane"),
    haze: shade(BACK, "#6a3a5a"),
    front: inkScenery(make(FRONT, (ctx) => paintMountain(ctx, FRONT, LOOKS.front)), "lane"),
    terrain: terrain ??= foregroundTerrain(),
  };
}
