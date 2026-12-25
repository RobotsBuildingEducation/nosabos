// The Earth behind Piyali's orb on the links page, drawn like the landing
// page's atlas globe (LandingLanguageAtlas.jsx): mint sea, land and a light
// grid in green, a green rim, orbit rings, the dashed swoosh and sparkles.
// Unlike that one it turns: it puts a place just under the orb, deepens its
// green, and pings it.

// Land on a 1° grid: 180 rows from 90°N, each a list of base-36 runs from
// 180°W that alternate sea and land (sea first); an empty row is all sea.
const LAND =
  ";;;;;;3y,7,5v;2m,1,2,l,b,1,2,p,5n;2h,s,1,13,1,9,5d;2c,28,1t,1,5,3,1,2,2,2,r,5,2b;2c,o,6,1c,t,g,1t,8," +
  "28;1w,2,5,5,2,3,1,j,3,1h,u,b,23,8,23;1p,3,3,3,d,3,3,1,2,b,5,1i,w,5,2,3,26,4,22;1m,8,4,2,3,2,1,4,2,i," +
  "7,1h,y,1,1c,4,q,2,3,d,1v;1p,e,1,7,1,2,1,e,k,14,24,8,o,p,n,8,2,2,v;1l,2,7,4,e,3,1,c,m,13,22,6,p,r,p,3" +
  ",7,2,u;1j,a,7,3,4,4,1,5,2,c,k,11,22,4,c,1,a,12,4,5,d,2,11;1j,k,2,b,2,f,j,y,22,4,d,4,2,1,1,3,1,1d,a,6" +
  ",y;0,2,1i,4,1,f,4,7,3,j,f,y,22,4,b,1r,2,k,r,1;j,d,k,1,9,g,5,5,3,l,d,x,18,9,n,3,a,6,1,2e,k;h,o,4,f,3," +
  "g,2,9,4,j,c,w,14,g,g,1,9,6,2,6,1,2n,1,9,1;0,2,c,1r,4,3,2,6,2,5,4,a,d,s,14,p,5,2,3,1,1,m,1,2y;0,5,a,2" +
  "c,4,2,2,9,a,m,1a,r,3,2,2,p,1,2y;0,9,5,2,1,29,8,d,7,k,b,1,6,1,r,t,1,1,1,3s;0,a,2,2d,8,8,1,4,9,h,c,a,q" +
  ",n,5,3w;5,3,6,2c,4,d,d,c,h,9,o,c,2,c,1,3y,1;9,1,8,20,3,6,8,9,c,c,i,5,p,d,1,4d,1;f,22,7,2,4,5,2,6,e,9" +
  ",1c,c,3,4f;e,21,f,7,l,8,1b,d,3,3y,1,b,5;f,1z,g,9,l,5,1c,d,2,3s,4,1,1,a,8;g,1,1,9,1,3,8,1b,g,9,3,3,1w" +
  ",e,4,3o,5,4,g;i,a,e,19,f,f,1m,2,8,5,1,7,4,3c,h,4,h;m,6,g,18,f,g,1i,5,c,1,1,5,1,1,3,1,1,38,h,6,h;k,3," +
  "m,1b,8,1,2,g,1j,4,a,3,1,5,4,3a,h,7,h;h,4,p,1d,7,j,1h,5,9,7,6,38,j,6,i;f,2,u,1,1,1d,2,n,1c,9,8,6,2,3e" +
  ",i,6,i;d,1,x,1,1,1d,3,n,1a,4,2,4,6,3r,1,1,d,4,k;1c,1,2,1c,2,o,19,4,2,6,2,3w,c,3,l;1g,20,1a,2,3,7,1,3" +
  "x,c,2,m;1g,1x,1,2,1f,5,1,3w,1,2,10;1h,1o,3,2,4,4,1g,1,1,3x,1,2,10;1j,1p,5,6,1c,41,2,1,11;1j,1o,6,6,1" +
  "d,40,2,1,11;1k,1p,2,1,1m,13,1,2t,3,1,11;1k,1s,1n,v,3,3,1,2t,16;1k,1l,1,3,1q,e,1,f,5,1,3,2q,6,2,10;1k" +
  ",1j,3,1,1k,h,2,4,1,e,a,2o,6,5,y;1j,1j,1p,c,6,1,1,3,3,b,d,2j,1,1,6,4,10;1k,1i,1p,c,6,1,2,4,3,a,3,5,4," +
  "2h,a,1,13;1k,1f,1s,a,7,2,4,4,1,33,a,2,12;1k,1e,1t,9,8,2,6,1,3,3,3,2m,1,7,c,2,12;1k,1d,1u,9,g,1,4,3,2" +
  ",2k,7,4,a,3,12;1l,1c,1u,8,e,3,5,3,3,2n,4,3,9,3,13;1m,1a,1y,4,3,a,b,1,4,2n,4,4,6,5,13;1n,19,1y,1,3,d," +
  "m,1,2,2c,6,4,3,8,13;1n,19,1x,i,m,1,2,2c,6,3,2,8,15;1p,15,1y,j,o,2e,9,6,18;1r,11,1z,o,5,3,c,2e,9,2,1c" +
  ";1r,10,1z,q,4,7,3,2,2,2g,8,2,1c;1s,2,1,w,1z,3o,1m;1s,2,1,o,5,3,1z,1n,1,20,1m;1u,1,1,g,d,3,1w,1p,2,1z" +
  ",1m;1t,3,1,e,e,3,1v,1b,1,e,3,1x,1n;1v,2,1,d,f,2,1u,1c,2,e,4,2,1,1r,1o;1w,1,2,c,f,2,1t,1e,2,f,3,2,1,1" +
  "q,1o;1w,2,2,b,2a,1e,2,f,2,3,a,1g,2,1,1m;1x,2,2,a,29,1g,2,l,9,1e,2,2,1m;22,9,d,6,1p,1h,3,l,9,1b,4,1,1" +
  "n;22,9,8,2,7,4,1n,1i,2,l,9,l,2,l,1v;22,9,6,4,9,4,1l,1j,1,k,e,e,5,f,3,1,1x;o,1,1e,9,5,4,e,4,1g,1j,3,h" +
  ",f,d,7,d,3,2,1x;24,9,2,6,9,1,3,6,1,1,1e,1i,3,g,g,c,9,c,3,2,a,1,1m;26,e,20,1j,3,e,h,a,b,d,d,3,1l;28,c" +
  ",1z,1k,3,c,j,9,c,e,c,3,1l;2b,1,2,a,1v,1l,3,9,m,7,e,1,1,c,b,2,1m;2g,9,1u,1m,2,7,o,6,i,b,b,2,1m;2h,8,1" +
  "u,1t,r,6,h,c,a,4,1k;2l,4,1u,1q,u,5,i,2,1,9,b,1,1,2,1j;2l,4,a,2,1,1,1h,1o,6,1,o,5,i,2,3,6,d,1,1,2,1i;" +
  "2m,3,7,a,1,4,1a,1u,p,4,i,2,4,4,b,1,2,4,1i;2n,3,2,2,2,f,1b,1t,p,3,1,1,h,2,5,2,b,1,3,2,1,1,1i;2o,4,1,j" +
  ",1b,1s,q,1,2,2,g,2,n,4,1h;2q,2,2,k,19,1r,u,2,h,2,l,5,1h;2u,k,1b,1p,u,2,i,2,e,2,6,2,1i;2u,p,17,b,4,18" +
  ",1a,1,4,3,c,4,1p;2u,q,17,3,b,17,1b,3,2,4,a,5,1p;2u,r,1o,13,1d,3,1,3,9,5,1q;2u,r,1p,11,1e,7,7,7,1q;2t" +
  ",t,1n,10,1i,5,5,a,8,2,1f;2s,u,1n,z,1j,5,5,9,2,5,2,2,1f;2g,1,a,y,1k,y,1l,4,5,9,9,1,2,4,1a;2r,10,1i,x," +
  "1m,5,5,7,2,5,7,3,1a;2r,12,1g,w,1o,6,3,7,2,3,a,3,1,5,13;2r,16,1d,u,1q,4,6,5,2,4,3,1,1,3,1,c,10;2r,17," +
  "1d,t,1r,3,d,4,c,b,6,1,r;2r,1a,1b,r,1t,2,d,1,2,1,f,9,2,3,s;2r,1a,1b,r,1v,3,p,1,3,a,1,2,4,1,o;2s,19,1c" +
  ",r,1v,7,h,1,6,a,w;2t,18,1c,r,1z,8,1,2,3,2,b,1,1,4,2,3,8,1,m;2t,18,1c,r,27,2,3,2,l,3,a,1,j;2u,16,1d,s" +
  ",30,2,t;2u,15,1f,r,2h,1,1,1,9,1,11;2v,13,1f,s,8,1,29,6,5,2,10;2w,12,1f,s,7,2,28,7,4,3,10;2w,11,1f,t," +
  "7,2,23,3,1,7,5,4,z;2x,10,1f,t,5,5,21,d,4,5,y;2y,z,1f,s,4,6,21,f,3,5,x,1;30,x,1f,r,5,6,20,o,w,1,1;31," +
  "w,1f,p,7,6,20,p,x;32,u,1h,n,8,5,20,r,w;32,u,1h,m,9,5,1x,v,f,1,f;32,t,1j,l,8,6,1u,z,f,1,e;32,t,1j,m,7" +
  ",5,1u,11,f,1,d;31,r,1m,m,7,5,1t,12,t;31,o,1p,m,8,4,1t,13,s;31,n,1r,j,b,1,1w,13,r;31,n,1r,i,28,14,r;3" +
  "1,n,1r,i,29,14,q;31,m,1t,h,29,14,q;30,n,1u,f,2b,13,q;30,m,1v,e,2c,12,r;30,l,1x,c,2d,12,r;30,k,1y,b,2" +
  "e,c,6,k,r;30,j,1z,a,2f,9,a,i,s;30,i,21,3,2l,5,f,1,1,e,t;2z,g,5e,e,m,2,5;2z,g,5h,a,o,2,4;2y,h,5h,a,p," +
  "1,4;2y,g,5j,7,q,4,2;2y,c,6k,3,3;2y,c,6l,2,3;2y,9,5u,4,n,4,4;2y,a,5t,3,n,3,6;2y,9,5v,2,l,4,7;2x,a,6h," +
  "4,8;2x,8,6i,4,9;2x,8,6i,3,a;2x,9,6u;2w,a,6u;2w,9,3s,1,32;2x,7,6w;2x,6,9,2,6m;2x,7,6w;2y,6,6w;2z,7,t," +
  "1,60;32,3,6v;;;;;;;;;;;;;;;;0,a0;0,a0;0,a0;0,a0;0,a0;0,a0;0,a0;0,a0;0,a0;0,a0;0,a0;0,a0;0,a0;0,a0;0," +
  "a0;0,a0;0,a0;0,a0;0,a0";

const RAD = Math.PI / 180;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// The land as a soft 0–1 field, each cell blended with its neighbours, so
// coasts read as smooth curves instead of 1° steps.
let field = null;
function landField() {
  if (field) return field;
  const grid = new Uint8Array(360 * 180);
  LAND.split(";").forEach((row, r) => {
    if (!row) return;
    let c = 0;
    let isLand = false;
    for (const run of row.split(",")) {
      const n = parseInt(run, 36);
      if (isLand) grid.fill(1, r * 360 + c, r * 360 + c + n);
      c += n;
      isLand = !isLand;
    }
  });
  field = new Float32Array(360 * 180);
  for (let r = 0; r < 180; r++) {
    for (let c = 0; c < 360; c++) {
      let sum = 0;
      for (let dr = -1; dr <= 1; dr++) {
        const rr = clamp(r + dr, 0, 179);
        for (let dc = -1; dc <= 1; dc++) {
          const weight = (dr ? 1 : 2) * (dc ? 1 : 2);
          sum += weight * grid[rr * 360 + ((c + dc + 360) % 360)];
        }
      }
      field[r * 360 + c] = sum / 16;
    }
  }
  return field;
}

// How much land is at (lat, lon), between cell centres.
function landAt(f, lat, lon) {
  const fr = clamp(89.5 - lat, 0, 179);
  const fc = lon + 179.5;
  const r0 = Math.floor(fr);
  const r1 = Math.min(179, r0 + 1);
  const c0 = ((Math.floor(fc) % 360) + 360) % 360;
  const c1 = (c0 + 1) % 360;
  const tr = fr - r0;
  const tc = fc - Math.floor(fc);
  const top = f[r0 * 360 + c0] * (1 - tc) + f[r0 * 360 + c1] * tc;
  const bottom = f[r1 * 360 + c0] * (1 - tc) + f[r1 * 360 + c1] * tc;
  return top * (1 - tr) + bottom * tr;
}

const toVector = (lat, lon) => {
  const c = Math.cos(lat * RAD);
  return [c * Math.cos(lon * RAD), c * Math.sin(lon * RAD), Math.sin(lat * RAD)];
};

// Rows of the view matrix: the place at (lat, lon) faces the viewer, north
// up, then the globe tips forward by `tilt` so that place sits below the
// middle of the disk.
function viewMatrix(lat, lon, tilt) {
  const sl = Math.sin(lon * RAD), cl = Math.cos(lon * RAD);
  const sp = Math.sin(lat * RAD), cp = Math.cos(lat * RAD);
  const st = Math.sin(tilt), ct = Math.cos(tilt);
  const ex = [-sl, cl, 0];
  const ey = [-sp * cl, -sp * sl, cp];
  const ez = [cp * cl, cp * sl, sp];
  return [
    ex,
    ey.map((v, i) => v * ct - ez[i] * st),
    ey.map((v, i) => v * st + ez[i] * ct),
  ];
}

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

// The landing page's atlas colors (landingLanguageAtlas.css): a mint sea,
// land and grid as the green at low strength, a green rim.
const PALETTES = {
  light: { sea: [217, 233, 220], green: [8, 125, 107] },
  dark: { sea: [36, 59, 55], green: [120, 217, 191] },
};
const GRID = 15;

// The landing globe's dashed swoosh and sparkles, in its 500-unit drawing
// where the globe is a 177-unit circle at the middle.
const SWOOSH = "M31 298C-8 388 80 470 233 451C375 432 480 330 466 272";
const SPARKLES = "M95 60V80M85 70H105M408 418V436M399 427H417";

// `onArrive` runs each time a turn lands.
export function createPiyaliEarth(canvas, { reducedMotion = false, onArrive, dark = false } = {}) {
  const ctx = canvas.getContext("2d");
  const globe = document.createElement("canvas");
  const gctx = globe.getContext("2d");
  const swoosh = typeof Path2D === "undefined" ? null : new Path2D(SWOOSH);
  const sparkles = typeof Path2D === "undefined" ? null : new Path2D(SPARKLES);
  let palette = dark ? PALETTES.dark : PALETTES.light;
  let layout = null;
  let view = { lat: 20, lon: -40 };
  let from = view;
  let to = view;
  let turnStart = -1;
  let turnMs = 1;
  let pingStart = -1;
  let raf = 0;
  let running = false;
  let drawn = null; // the view and scale the globe was last painted at

  // Paints the visible face of the globe pixel by pixel: sea, land, the
  // place being greeted a deeper green, and a light grid.
  function paintGlobe(scale) {
    const f = landField();
    const { r, tilt } = layout;
    const size = Math.max(2, Math.ceil(2 * r * scale));
    if (globe.width !== size) globe.width = globe.height = size;
    const image = gctx.createImageData(size, size);
    const px = image.data;
    const half = size / 2;
    const [ex, ey, ez] = viewMatrix(view.lat, view.lon, tilt);
    const target = toVector(to.lat, to.lon);
    const spotFar = Math.cos(9 * RAD);
    const spotNear = Math.cos(5 * RAD);
    const [sr, sg, sb] = palette.sea;
    const [gr, gg, gb] = palette.green;
    const lineHalf = Math.max(0.35, 0.35 * scale);
    for (let j = 0; j < size; j++) {
      const y = (half - j - 0.5) / half;
      for (let i = 0; i < size; i++) {
        const x = (i + 0.5 - half) / half;
        const rr = x * x + y * y;
        if (rr > 1.02) continue;
        const z = Math.sqrt(Math.max(0, 1 - rr));
        const wx = x * ex[0] + y * ey[0] + z * ez[0];
        const wy = x * ex[1] + y * ey[1] + z * ez[1];
        const wz = x * ex[2] + y * ey[2] + z * ez[2];
        const lat = Math.asin(clamp(wz, -1, 1)) / RAD;
        const lon = Math.atan2(wy, wx) / RAD;
        const land = smoothstep(0.36, 0.6, landAt(f, lat, lon));
        const spot = smoothstep(spotFar, spotNear, wx * target[0] + wy * target[1] + wz * target[2]);
        let k = land * (0.2 + 0.3 * spot);
        // Grid lines, a set width on screen.
        if (Math.abs(lat) < 80) {
          const dLat = Math.abs(lat - Math.round(lat / GRID) * GRID) * RAD * half;
          const dLon = Math.abs(lon - Math.round(lon / GRID) * GRID) * RAD * half * Math.cos(lat * RAD);
          const line = clamp(lineHalf + 0.5 - Math.min(dLat, dLon), 0, 1);
          k += (1 - k) * 0.14 * line;
        }
        const o = (j * size + i) * 4;
        px[o] = sr + (gr - sr) * k;
        px[o + 1] = sg + (gg - sg) * k;
        px[o + 2] = sb + (gb - sb) * k;
        px[o + 3] = 255 * clamp((1 - Math.sqrt(rr)) * half + 0.5, 0, 1);
      }
    }
    gctx.putImageData(image, 0, 0);
    drawn = { lat: view.lat, lon: view.lon, scale, toLat: to.lat, toLon: to.lon, r };
  }

  function strokeGreen(alpha, width, dash = []) {
    const [r, g, b] = palette.green;
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
  }

  function draw(now) {
    const { r, cx, cy, tilt, targetY, dpr } = layout;
    const k = r / 177;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = "round";

    // Orbit rings.
    strokeGreen(0.18, k, [2 * k, 9 * k]);
    ctx.beginPath();
    ctx.arc(cx, cy, 225 * k, 0, Math.PI * 2);
    ctx.stroke();
    strokeGreen(0.12, k);
    ctx.beginPath();
    ctx.arc(cx, cy, 203 * k, 0, Math.PI * 2);
    ctx.stroke();

    ctx.drawImage(globe, cx - r, cy - r, 2 * r, 2 * r);
    strokeGreen(0.9, Math.max(1.2, 1.3 * k));
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Swoosh and sparkles, in the landing drawing's own units.
    if (swoosh) {
      ctx.save();
      ctx.translate(cx - 250 * k, cy - 250 * k);
      ctx.scale(k, k);
      strokeGreen(0.4, 1.5, [5, 7]);
      ctx.stroke(swoosh);
      strokeGreen(0.6, 1.5);
      ctx.stroke(sparkles);
      const [gr, gg, gb] = palette.green;
      ctx.fillStyle = `rgba(${gr}, ${gg}, ${gb}, 0.5)`;
      ctx.beginPath();
      ctx.arc(389, 78, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Rings spreading from the place, flattened by the globe's tip.
    if (pingStart >= 0 && !reducedMotion) {
      const flat = Math.cos(tilt);
      for (let n = 0; n < 2; n++) {
        const t = ((now - pingStart) / 1700 + n * 0.5) % 1;
        const radius = r * (0.05 + 0.2 * t);
        strokeGreen(0.75 * (1 - t), Math.max(1.2, r * 0.011) * (1 - 0.4 * t));
        ctx.beginPath();
        ctx.ellipse(cx, targetY, radius, radius * flat, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
  }

  function frame(now) {
    raf = 0;
    if (!running || !layout) return;
    let turning = false;
    if (turnStart >= 0) {
      const t = Math.min(1, (now - turnStart) / turnMs);
      const e = easeInOut(t);
      let dLon = to.lon - from.lon;
      dLon -= 360 * Math.round(dLon / 360);
      view = { lat: from.lat + (to.lat - from.lat) * e, lon: from.lon + dLon * e };
      turning = t < 1;
      if (!turning) {
        turnStart = -1;
        view = to;
        pingStart = now;
        onArrive?.();
      }
    }
    // Cheap while turning, sharp once it lands.
    const scale = turning ? Math.min(1, layout.dpr) : layout.dpr;
    if (
      !drawn || drawn.lat !== view.lat || drawn.lon !== view.lon || drawn.scale !== scale
      || drawn.toLat !== to.lat || drawn.toLon !== to.lon || drawn.r !== layout.r
    ) {
      paintGlobe(scale);
    }
    draw(now);
    if (turning || (pingStart >= 0 && !reducedMotion)) raf = requestAnimationFrame(frame);
  }

  function kick() {
    if (running && !raf) raf = requestAnimationFrame(frame);
  }

  return {
    // `width`, `height`, `r`, `cx`, `cy`, `targetY` in css px; `tilt` in radians.
    setLayout(next) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      layout = { ...next, dpr };
      canvas.width = Math.max(1, Math.round(next.width * dpr));
      canvas.height = Math.max(1, Math.round(next.height * dpr));
      drawn = null;
      kick();
    },
    setDark(next) {
      palette = next ? PALETTES.dark : PALETTES.light;
      drawn = null;
      kick();
    },
    // Turn to put (lat, lon) under the orb.
    turnTo(lat, lon) {
      from = view;
      to = { lat, lon };
      pingStart = -1;
      if (reducedMotion) {
        view = to;
        turnStart = -1;
        onArrive?.();
      } else {
        let dLon = to.lon - from.lon;
        dLon -= 360 * Math.round(dLon / 360);
        const arc = Math.hypot(dLon * Math.cos(((from.lat + to.lat) / 2) * RAD), to.lat - from.lat);
        turnMs = 800 + Math.min(900, arc * 6);
        turnStart = performance.now();
      }
      kick();
    },
    start() {
      running = true;
      // A turn that slept through a pause starts over from where it stopped.
      if (turnStart >= 0) {
        from = view;
        turnStart = performance.now();
      }
      kick();
    },
    stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    },
    destroy() {
      this.stop();
      layout = null;
    },
  };
}
