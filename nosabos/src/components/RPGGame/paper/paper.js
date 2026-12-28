import * as THREE from "three";
import { INK, brush, noise } from "./brush";

// Drawings become paper: flat colour, no shading model, one hard shadow tone.
// One world unit is 100 units of drawing. Colours stay exactly as painted, so
// nothing here converts between colour spaces.
const vertexShader = `
#include <common>
#include <shadowmap_pars_vertex>
attribute float layer;
varying vec2 vUv;
varying float vLayer;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vLayer = layer;
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  vWorld = (modelMatrix * vec4(transformed, 1.)).xyz;
}`;
const fragmentShader = `
#include <common>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
#endif
uniform sampler2D art;
uniform vec3 tone;
uniform vec3 dusk;
uniform vec2 slide;
uniform float sway;
uniform float veil;
varying vec2 vUv;
varying float vLayer;
varying vec3 vWorld;
float pick(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
// Shade goes down in slanted strokes, side by side, each ending where the
// hand happened to stop.
float sunlit() {
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    if (!receiveShadow) return 1.;
    vec3 along = normalize(vec3(1., 0., .42));
    float across = dot(vWorld, vec3(-.42, 0., 1.) * .922) + .05 * sin(dot(vWorld, along) * 2.1);
    float lane = across / .17;
    float n = floor(lane), f = fract(lane);
    float mine = pick(n), next = pick(n + 1.);
    float reach = mix(mine, next, smoothstep(.72, 1., f)) - .5;
    float bow = (f - .5) * (f - .5) * .3;
    vec3 p = vWorld + along * (reach * .42 + bow) + vec3(0., .025, 0.);
    DirectionalLightShadow d = directionalLightShadows[0];
    return getShadow(directionalShadowMap[0], d.shadowMapSize, d.shadowIntensity, d.shadowBias, d.shadowRadius, directionalShadowMatrix[0] * vec4(p, 1.));
  #else
    return 1.;
  #endif
}
void main() {
  vec2 at = vUv + slide;
  // Leaves are redrawn a few times a second, so they never sit quite still.
  at += step(.5, sway) * .0035 * vec2(sin(vUv.y * 17. + sway * 2.4), cos(vUv.x * 15. + sway * 1.7));
  vec4 t = texture2D(art, at);
  float a = t.a;
  #ifdef CUTOUT
    a = clamp((a - .5) / max(fwidth(a), .0001) + .5, 0., 1.);
    if (a < .03) discard;
  #endif
  vec3 c = t.rgb / max(t.a, .01);
  // The sheets behind the drawing are its cut edge.
  c = mix(c, vec3(.86, .75, .67), step(.5, vLayer));
  float sun = smoothstep(.35, .65, sunlit());
  gl_FragColor = vec4(c * tone * mix(dusk, vec3(1.), sun), a * veil);
}`;

// What shadow does to a colour: warm on paper and stone, cool on green and water.
export const SHADE = { warm: [0.875, 0.725, 0.745], leaf: [0.7, 0.78, 0.8], water: [0.7, 0.79, 0.9] };

export function paperMaterial(map, { cutout = true, side = THREE.DoubleSide, dusk = SHADE.warm } = {}) {
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    lights: true,
    side,
    defines: cutout ? { CUTOUT: 1 } : {},
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.lights,
      { tone: { value: new THREE.Color(1, 1, 1) }, dusk: { value: new THREE.Vector3(...dusk) }, slide: { value: new THREE.Vector2() }, sway: { value: 0 }, veil: { value: 1 } },
    ]),
  });
  material.uniforms.art = { value: map };
  material.alphaToCoverage = cutout;
  if (cutout) {
    // Lets the shadow pass cut the same silhouette.
    material.map = map;
    material.alphaTest = 0.5;
  }
  return material;
}

// How much of a sheet can be seen, 1 being all of it.
export function veil(material, amount) {
  const thin = amount < 0.99;
  material.uniforms.veil.value = thin ? amount : 1;
  material.transparent = thin;
  material.alphaToCoverage = !thin && Boolean(material.defines.CUTOUT);
}

export function sheet(canvas) {
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.NoColorSpace;
  map.premultiplyAlpha = true;
  map.anisotropy = 8;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  return map;
}

// Most of a figure's sheet is empty, and dozens of them add up to more picture
// memory than a phone has. This keeps only the painted part; `crop` says which
// part of the full sheet that is, from the bottom left, 0 to 1.
let small;
export function trimmed(canvas, cell = 8) {
  const { width: W, height: H } = canvas, cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
  small ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  small.canvas.width = cols; small.canvas.height = rows;
  small.drawImage(canvas, 0, 0, W / cell, H / cell);
  const { data } = small.getImageData(0, 0, cols, rows);
  let l = cols, r = 0, t = rows, b = 0;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (data[(j * cols + i) * 4 + 3]) { l = Math.min(l, i); r = Math.max(r, i + 1); t = Math.min(t, j); b = Math.max(b, j + 1); }
  if (r <= l) { l = t = 0; r = b = 1; }
  // A cell to spare all round
  const x = Math.max(0, l - 1) * cell, y = Math.max(0, t - 1) * cell, w = Math.min(W, (r + 1) * cell) - x, h = Math.min(H, (b + 1) * cell) - y;
  const kept = document.createElement("canvas");
  kept.width = w; kept.height = h;
  kept.getContext("2d").drawImage(canvas, -x, -y);
  canvas.width = canvas.height = 0;
  const map = sheet(kept);
  // Once the graphics card has it, the drawing itself need not be kept
  map.onUpdate = () => { map.onUpdate = null; kept.width = kept.height = 0; };
  map.userData.crop = { u: x / W, v: 1 - (y + h) / H, w: w / W, h: h / H };
  return map;
}

const BARE = "#f0dcc4", EDGE = [[-1.2, 0.3], [-0.6, -0.5], [0.5, -0.4], [0.5, 0.5], [0, 1.1], [-0.8, 1]];
let spare;
function cutOut(canvas, ctx, r) {
  spare ??= document.createElement("canvas");
  spare.width = canvas.width; spare.height = canvas.height;
  const s = spare.getContext("2d");
  s.drawImage(canvas, 0, 0);
  s.globalCompositeOperation = "source-in";
  s.fillStyle = BARE;
  s.fillRect(0, 0, spare.width, spare.height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "destination-over";
  // Uneven on purpose: more paper on one side than the other
  for (const [x, y] of EDGE) ctx.drawImage(spare, x * r, y * r);
  ctx.globalCompositeOperation = "source-over";
}

export const quality = { res: 1.6 };

// Paints a w×h card whose origin is the middle of its foot.
// `base` fills an opaque sheet edge to edge first. A cutout instead gets a
// sliver of bare paper round its paint, as scissors leave it.
export function paint(w, h, draw, { below = 0.08, seed = 1, res = quality.res, loose = 1, again = 0.3, dabs = true, base = null, bare = 1.5 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(w * 100 * res);
  canvas.height = Math.ceil(h * 100 * res);
  const ctx = canvas.getContext("2d");
  if (base) { ctx.fillStyle = base; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.scale(res, res);
  ctx.translate(w * 50, (h - below) * 100);
  draw(brush(ctx, seed, { loose, again, dabs }));
  if (!base && bare) cutOut(canvas, ctx, bare * res);
  return sheet(canvas);
}

// Paints one pose as several sheets, back to front. `draw` calls
// `h.part(sheet, draw)` for each piece of the body; every piece is cut out on
// its own and shades whatever already lies under it, on any sheet.
const LIGHT = [9, 13];
const under = "#deb4bc";
let desk, mask, rimmed, covered;
export function paintParts(w, h, draw, { below = 0.08, seed = 1, res = quality.res, loose = 0.9, again = 0.12, bare = 1.1, scale = 1, pen = 1 } = {}) {
  const width = Math.ceil(w * 100 * res), height = Math.ceil(h * 100 * res);
  const blank = () => { const c = document.createElement("canvas"); c.width = width; c.height = height; return c; };
  desk ??= document.createElement("canvas"); mask ??= document.createElement("canvas"); rimmed ??= document.createElement("canvas"); covered ??= document.createElement("canvas");
  for (const c of [desk, mask, rimmed, covered]) { c.width = width; c.height = height; }
  const e = rimmed.getContext("2d"), under0 = covered.getContext("2d");
  const ctx = desk.getContext("2d"), m = mask.getContext("2d"), sheets = {};
  ctx.scale(res, res);
  ctx.translate(w * 50, (h - below) * 100);
  ctx.scale(scale, scale);
  const b = brush(ctx, seed, { pen, loose, again, dabs: false });
  // Says where the rest of the body will be, when it is painted elsewhere.
  b.cover = (d) => { under0.setTransform(ctx.getTransform()); under0.fill(new Path2D(d)); under0.setTransform(1, 0, 0, 1, 0, 0); };
  b.part = (name, piece, { shade = 1 } = {}) => {
    ctx.save(); piece(); ctx.restore();
    // Bare paper shows round the outside of the figure, never across it.
    const r = bare * res;
    e.globalCompositeOperation = "source-over"; e.clearRect(0, 0, width, height);
    for (const [x, y] of EDGE) e.drawImage(desk, x * r, y * r);
    e.globalCompositeOperation = "source-in"; e.fillStyle = BARE; e.fillRect(0, 0, width, height);
    e.globalCompositeOperation = "destination-out"; e.drawImage(covered, 0, 0);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "destination-over"; ctx.drawImage(rimmed, 0, 0); ctx.restore();
    under0.drawImage(desk, 0, 0);
    if (shade) for (const c of Object.values(sheets)) {
      m.globalCompositeOperation = "copy";
      m.drawImage(desk, LIGHT[0] * scale * res * shade, LIGHT[1] * scale * res * shade);
      m.globalCompositeOperation = "source-in"; m.fillStyle = under; m.fillRect(0, 0, width, height);
      m.globalCompositeOperation = "destination-in"; m.drawImage(c, 0, 0);
      const g = c.getContext("2d");
      g.globalCompositeOperation = "multiply"; g.drawImage(mask, 0, 0); g.globalCompositeOperation = "source-over";
    }
    (sheets[name] ??= blank()).getContext("2d").drawImage(desk, 0, 0);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, width, height); ctx.restore();
  };
  // Cuts a piece out of a sheet already painted and lays it on another, nearer
  // one, so both show the very same strokes and no seam.
  b.lift = (name, from, paths) => {
    const g = (sheets[name] ??= blank()).getContext("2d");
    g.save(); g.setTransform(ctx.getTransform());
    for (const p of paths) g.clip(p);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sheets[from], 0, 0); g.restore();
  };
  draw(b);
  return sheets;
}

function withLayer(geometry, value = 0) {
  geometry.setAttribute("layer", new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(value), 1));
  return geometry;
}

// A stack of sheets in one mesh: the drawing, then a few blanks behind it.
// `printed` puts the drawing on the back too, for figures that turn round.
export function cardGeometry(w, h, below = 0.08, depth = 0.05, sheets = 8, printed = false) {
  const position = [], uv = [], layer = [], normal = [], index = [];
  for (let i = 0; i < sheets; i++) {
    const z = sheets > 1 ? (-depth * i) / (sheets - 1) : 0;
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      position.push((x - 0.5) * w, y * h - below, z);
      uv.push(x, y);
      layer.push(printed && i === sheets - 1 ? 0 : i);
      normal.push(0, 0, 1);
    }
    index.push(...[0, 1, 2, 0, 2, 3].map((v) => v + i * 4));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("layer", new THREE.Float32BufferAttribute(layer, 1));
  g.setIndex(index);
  return g;
}

export function card(w, h, draw, { below = 0.08, depth = 0.05, sheets = 8, ...options } = {}) {
  const mesh = new THREE.Mesh(cardGeometry(w, h, below, depth, sheets), paperMaterial(paint(w, h, draw, { below, ...options })));
  mesh.castShadow = true;
  return mesh;
}

const blanks = new Map();
export function plain(color, options) {
  if (!blanks.has(color)) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 2;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 2, 2);
    blanks.set(color, sheet(canvas));
  }
  return paperMaterial(blanks.get(color), { cutout: false, ...options });
}

// Folded paper: a strip between two rows of points. `u` runs along it in
// world units / `span`, `v` from the second row up to the first.
export function strip(top, bottom, material, span = 1) {
  const position = [], uv = [], index = [];
  let u = 0;
  top.forEach((p, i) => {
    if (i) u += p.distanceTo(top[i - 1]) / span;
    position.push(...p.toArray(), ...bottom[i].toArray());
    uv.push(u, 1, u, 0);
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(withLayer(g), material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function panel(w, h, material) {
  const mesh = new THREE.Mesh(withLayer(new THREE.PlaneGeometry(w, h)), material);
  mesh.castShadow = true;
  return mesh;
}

export const v = (x, y, z) => new THREE.Vector3(x, y, z);

// The same tapering brush stroke, laid along an edge in space.
let strokes = 0;
export function inkLine(points, width = 0.045, { from = 0.1, to = 0.12, tip = 0.35, color = INK, sides = 5, curve = false, loose = 1 } = {}) {
  const path = curve ? new THREE.CatmullRomCurve3(points) : new THREE.CurvePath();
  if (!curve) for (let i = 1; i < points.length; i++) path.add(new THREE.LineCurve3(points[i - 1], points[i]));
  const len = path.getLength();
  const n = Math.max(6, Math.min(120, Math.ceil(len / 0.14)));
  const wave = noise(++strokes), stray = noise(4242);
  const position = [], index = [];
  const up = v(0, 1, 0), side = v(0, 0, 0), lift = v(0, 0, 0);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = path.getPointAt(t), d = path.getTangentAt(t);
    // Placed by position, so a line and the colour inside it wander together
    const where = p.x * 0.9 + p.z * 0.75 + p.y * 1.2;
    p.y += loose * 0.035 * stray(where); p.x += loose * 0.03 * stray(where + 17); p.z += loose * 0.03 * stray(where + 33);
    side.crossVectors(d, Math.abs(d.y) > 0.9 ? v(0, 0, 1) : up).normalize();
    lift.crossVectors(side, d).normalize();
    const build = Math.min(1, from ? t / from : 1, to ? (1 - t) / to : 1);
    const r = (width / 2) * (tip + (1 - tip) * Math.sin((build * Math.PI) / 2)) * (1 + 0.34 * loose * wave(t * len * 2.2));
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      position.push(p.x + r * (side.x * Math.cos(a) + lift.x * Math.sin(a)), p.y + r * (side.y * Math.cos(a) + lift.y * Math.sin(a)), p.z + r * (side.z * Math.cos(a) + lift.z * Math.sin(a)));
      if (i < n) {
        const a0 = i * sides + k, a1 = i * sides + ((k + 1) % sides);
        index.push(a0, a0 + sides, a1, a1, a0 + sides, a1 + sides);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((position.length / 3) * 2).fill(0.5), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return new THREE.Mesh(withLayer(g), plain(color));
}

export { withLayer };
