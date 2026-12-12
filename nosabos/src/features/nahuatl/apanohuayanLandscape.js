// The crossing is painted in game coordinates. Sky, far bank and foreground
// are baked separately so the camera can pass between them.
import { ditherSky, rimSkyline } from "./levelScenery.js";
import { brush, oval, polygon, randomSeed, rect } from "./pixelArt.js";

const tau = Math.PI * 2;
const horizon = 220;
export const templeX = 419;

function ellipse(ctx, color, x, y, rx, ry, tilt = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, tilt, 0, tau);
  ctx.fill();
}

function glow(ctx, x, y, rx, ry, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  wash.addColorStop(0, color);
  wash.addColorStop(1, color.slice(0, 7) + "00");
  ctx.fillStyle = wash;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

// Three braided channels, each made of three luminous threads.
export const skyStreams = Array.from({ length: 9 }, (_, i) => ({
  group: Math.floor(i / 3), strand: i % 3,
  color: ["#76dac6", "#a4b9e1", "#e2b29e"][Math.floor(i / 3)],
}));

export function streamY({ group, strand }, x) {
  return 24 + group * 35 + Math.sin(x / 105 + group * 1.7) * (21 + group * 4)
    + Math.sin(x / 54 + group) * 9 + (strand - 1) * (3 + Math.sin(x / 65 + group) * 5);
}

export function drawHeavens(ctx, width) {
  const rand = randomSeed(90211);
  ditherSky(ctx, ["#100e23", "#1c1937", "#292646", "#3c3755", "#66475e"], 0, horizon, width, horizon + 2);
  for (let i = 0; i < 235; i++) {
    const x = rand(0, width), y = rand(0, 167);
    ctx.globalAlpha = rand(0.28, 0.78);
    rect(ctx, ["#d9c6ff", "#9fe9dc", "#ffe7a8"][i % 3], x, y, i % 8 ? 0.6 : 1, 0.7);
  }
  ctx.globalAlpha = 1;
  glow(ctx, 405, 72, 34, 34, "#efca9c38");
  oval(ctx, "#b29b9e", 405, 72, 12.5, 12.5);
  oval(ctx, "#eed6af", 404.5, 71.5, 12, 12);
  for (const [x, y, r] of [[402, 66, 2], [411, 72, 2.7], [408, 77, 1.1], [399, 74, 1.5]]) {
    oval(ctx, "#ccb7a5", x, y, r, r * 0.72);
    rect(ctx, "#f9e4bc", x - r, y - 0.8, r, 0.6);
  }

  // Like Mictlan's river of marigold dust, the light gathers in uneven
  // clusters. Leave breaks between the glints so the night shows through.
  for (const stream of skyStreams) {
    const { group, strand, color } = stream;
    if (strand === 1) {
      // Overlapping short washes hold the dust together at wider views.
      for (let x = -12; x < width; x += 9) {
        const widthAtBend = 1.4 + 1.2 * Math.sin(x / 47 + group);
        const y = streamY(stream, x);
        brush(ctx, color + "27", x, y, 24, streamY(stream, x + 24) - y, widthAtBend, -0.3);
      }
    }
    for (let x = 0; x < width; x += rand(1, 2.8)) {
      const y = streamY(stream, x);
      const swell = 0.5 + 0.5 * Math.sin(x / 46 + strand + group * 2);
      const drift = rand(-1, 1) * (2 + 4 * swell);
      ctx.globalAlpha = rand(0.11, 0.37) * (0.6 + swell);
      rect(ctx, color, x, y + drift, rand(0.6, 2.1), 0.6);
      if (swell > 0.45 && rand() < 0.42) {
        ctx.globalAlpha = rand(0.35, 0.66);
        rect(ctx, color, x, y, rand(1, 3), 0.6);
      }
    }
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 48; i++) {
    const x = rand(-30, width), y = rand(118, 184);
    brush(ctx, "#e3bfca13", x, y, rand(16, 65), rand(-2, 1), rand(0.6, 2.3), -1.5);
  }
}

// Each summit has its own shoulder and a shaded face. The ridge profiles
// stay continuous across the whole map as the camera pans.
function ridge(ctx, peaks, face, shade, crest) {
  const bottom = horizon + 2;
  const rand = randomSeed(Math.round(peaks[0][1] * 719));
  const contour = [];
  for (let i = 1; i < peaks.length; i++) {
    const [x0, y0] = peaks[i - 1], [x1, y1] = peaks[i];
    const steps = Math.ceil((x1 - x0) / 2);
    let noise = 0;
    for (let k = 0; k < steps; k++) {
      const u = k / steps;
      noise = noise * 0.75 + rand(-0.9, 0.9);
      const x = x0 + (x1 - x0) * u;
      const fold = Math.sin(Math.PI * u) * (2.3 * Math.sin(x / 4.5) + noise);
      contour.push([x, y0 + (y1 - y0) * u + fold]);
    }
  }
  contour.push(peaks.at(-1));
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(contour[0][0], bottom);
  for (const point of contour) ctx.lineTo(...point);
  ctx.lineTo(contour.at(-1)[0], bottom);
  ctx.closePath();
  ctx.clip();
  const rock = ctx.createLinearGradient(0, Math.min(...peaks.map((p) => p[1])), 0, bottom);
  rock.addColorStop(0, face);
  rock.addColorStop(1, shade);
  ctx.fillStyle = rock;
  ctx.fillRect(0, 0, contour.at(-1)[0], bottom);

  // Broken gullies follow the fall line from the same contour as the rim.
  for (let i = 2; i < contour.length; i += 2) {
    const [x, y] = contour[i];
    const slope = (y - contour[i - 2][1]) / (x - contour[i - 2][0]);
    const length = Math.min(bottom - y, rand(11, 56));
    const drift = (0.25 + Math.sin(x / 22) * 0.42) * length;
    ctx.globalAlpha = slope < 0 ? 0.29 : 0.56;
    brush(ctx, slope < 0 ? face : shade, x, y - 1, drift, length, rand(2, 6), -drift * 0.15);
    if (slope < -0.12) {
      ctx.globalAlpha = rand(0.18, 0.48);
      brush(ctx, crest, x, y + 0.3, drift * 0.55 - 1.5, length * rand(0.18, 0.6), rand(0.5, 2), -0.4);
    }
  }
  ctx.restore();
  rimSkyline(ctx, contour, crest, null, -1);
}

export function drawFarBank(ctx, width) {
  ridge(ctx, [[-5, 158], [38, 143], [70, 150], [121, 102], [138, 112], [151, 109], [196, 146], [232, 159], [287, 126], [306, 135], [326, 127], [370, 155], [436, 134], [470, 150], [533, 95], [546, 100], [557, 98], [617, 146], [655, 133], [width + 4, 155]],
    "#4d4968", "#38344f", "#a195ac99");
  ridge(ctx, [[-6, 153], [21, 135], [59, 151], [94, 161], [129, 176], [185, 135], [199, 129], [232, 150], [253, 156], [280, 178], [329, 155], [368, 169], [393, 160], [455, 180], [493, 154], [525, 169], [580, 142], [595, 133], [641, 159], [width + 4, 145]],
    "#33364f", "#23283f", "#77789599");
  const rand = randomSeed(77031);
  const cliff = [[-4, 184], [43, 177], [72, 183], [102, 189], [152, 177], [185, 174], [216, 183], [244, 179], [257, 181], [266, 189], [287, 192], [321, 184], [348, 190], [372, 197], [425, 192], [466, 202], [511, 185], [553, 180], [578, 185], [615, 175], [660, 180], [width + 4, 169]];
  ridge(ctx, cliff, "#2b3649", "#1d2c3e", "#788a9a66");
  // The lower slopes dissolve into wooded folds and horizontal banks of fog.
  for (let layer = 0; layer < 3; layer++) {
    const y0 = 190 + layer * 9;
    for (let x = -5; x <= width + 5; x += rand(2, 4)) {
      const y = y0 + Math.sin(x / (39 + layer * 9) + layer * 3) * 6 + Math.sin(x / 16) * 2;
      ellipse(ctx, ["#3e495c", "#324353", "#293b46"][layer], x, y, rand(3.5, 6.5), rand(1.4, 3.1));
      ctx.fillRect(x - 3.5, y, 7, horizon - y);
    }
    for (let i = 0; i < 11; i++) {
      glow(ctx, rand(0, width), y0 + rand(1, 5), rand(24, 64), rand(2, 5), "#b7adcb2a");
    }
  }
  // A waterfall fans into spray at the base of a notch in the cliff.
  for (let i = 0; i < 22; i++) {
    const x = 257 + rand(-2.2, 2.8), y = 181 + (x - 255) * 0.8;
    brush(ctx, i % 3 ? "#b6d6d640" : "#d5ebe877", x, y, rand(-1, 3), 217 - y, rand(0.45, 1.1), rand(-1.2, 1));
  }
  glow(ctx, 259, 216, 16, 5, "#c6e5dd8c");
  // The temple is seen from across the water with one face in shadow.
  const tx = templeX;
  for (let i = 0; i < 4; i++) {
    const y = 208 - i * 5, half = 29 - i * 5;
    polygon(ctx, "#4a4458", [tx - half, y, tx + half, y, tx + half + 3, y + 5, tx - half - 4, y + 5]);
    polygon(ctx, "#323b50", [tx + half - 8, y, tx + half, y, tx + half + 3, y + 5, tx + half - 7, y + 5]);
    rect(ctx, "#99818a", tx - half, y, half * 2 - 8, 0.65);
    for (let joint = tx - half + 4 + i % 2 * 3; joint < tx + half - 7; joint += 6) {
      rect(ctx, "#342e43", joint, y + 1.4, 0.6, 2);
    }
  }
  ctx.fillStyle = "#353a50";
  ctx.fillRect(tx - 8, 184, 16, 9);
  ctx.fillStyle = "#8d7b83";
  ctx.fillRect(tx - 9, 183.6, 18, 1.2);
  rect(ctx, "#aa875f", tx - 4, 186.6, 8, 0.8);
  ctx.fillStyle = "#ffd58a";
  ctx.fillRect(tx - 1.8, 187.3, 3.6, 5.7);
  glow(ctx, tx, 190, 7, 7, "#ffc58155");
  polygon(ctx, "#777280", [tx - 2, 193, tx + 2, 193, tx + 5, 213, tx - 6, 213]);
  for (let i = 0; i < 9; i++) brush(ctx, "#31394c99", tx - 2 - i * 0.4, 194 + i * 2.2, 4 + i * 0.7, 0, 0.55);
  // The stairway ends on a low terrace above the water.
  ellipse(ctx, "#425461", tx - 1, 214.2, 37, 1.8);
  brush(ctx, "#a69a923d", tx - 30, 213.1, 57, -0.2, 0.7);
  // A ceiba leans over the opposite bank.
  polygon(ctx, "#2c4450", [547, 217, 551, 210, 550, 193, 551, 190, 553, 207, 557, 217]);
  for (const [dx, dy] of [[-21, -7], [16, -5], [-9, -12], [8, -10]]) {
    brush(ctx, "#243c4b", 550, 197, dx, dy, 2.6, -2);
    for (let i = 0; i < 13; i++) ellipse(ctx, i % 4 ? "#293f4c" : "#314951", 550 + dx + rand(-6, 6), 197 + dy + rand(-3, 1), rand(3, 7), rand(1.3, 2.8));
  }
  for (let i = 0; i < 64; i++) {
    const x = rand(-5, width + 5), y = rand(212, 218);
    ellipse(ctx, "#344a57", x, y, rand(4, 11), rand(1.2, 3));
    if (i % 4 === 0) glow(ctx, x, y - 1, 3, 1.8, "#ffc784ab");
  }
  for (let x = -4; x < width; x += rand(3, 7)) {
    const y = 217.5 + Math.sin(x / 38) * 1.3;
    ellipse(ctx, "#4e636d", x, y, rand(4, 8), rand(1, 2));
  }
  const mist = ctx.createLinearGradient(0, 203, 0, horizon);
  mist.addColorStop(0, "#98a3bd00");
  mist.addColorStop(1, "#aaa0bd51");
  ctx.fillStyle = mist;
  ctx.fillRect(0, 203, width, horizon - 203);
}

export function drawRiver(ctx, width) {
  const rand = randomSeed(51210);
  const water = ctx.createLinearGradient(0, horizon, 0, 266);
  water.addColorStop(0, "#5b586e");
  water.addColorStop(0.18, "#3b455e");
  water.addColorStop(0.65, "#2a394f");
  water.addColorStop(1, "#1a2d41");
  ctx.fillStyle = water;
  ctx.fillRect(0, horizon, width, 266 - horizon);
  for (let i = 0; i < 310; i++) {
    const y = rand(horizon + 0.8, 265), depth = (y - horizon) / 46;
    brush(ctx, i % 3 ? "#adc9d125" : "#2439542c", rand(-5, width), y, rand(3, 8 + depth * 16), rand(-0.45, 0.45), 0.3 + depth * 0.45);
  }
}

// Tapered branches divide into sprays. Needles and hanging moss grow at
// the tips, leaving gaps of sky between the limbs.
export function drawAhuehuete(ctx) {
  const rand = randomSeed(708);
  function bough(x, y, dx, dy, thick, depth) {
    const ex = x + dx, ey = y + dy;
    ctx.fillStyle = depth > 1 ? "#253840" : "#294148";
    ctx.beginPath();
    ctx.moveTo(x - thick, y);
    ctx.quadraticCurveTo(x + dx * 0.4 - thick * 0.5, y + dy * 0.2, ex, ey);
    ctx.quadraticCurveTo(x + dx * 0.4 + thick * 0.7, y + dy * 0.28, x + thick, y);
    ctx.fill();
    if (depth) {
      bough(ex, ey, dx * 0.63 + rand(-7, 7), dy * 0.42 - rand(3, 9), thick * 0.56, depth - 1);
      bough(x + dx * 0.8, y + dy * 0.7, dx * 0.4 + rand(-11, 11), dy * 0.34 - rand(6, 13), thick * 0.45, depth - 1);
      return;
    }
    const width = rand(13, 22);
    for (let i = 0; i < 35; i++) {
      const off = rand(-width, width), cy = ey + Math.abs(off) * 0.17 + rand(-5, 6);
      const leafX = ex + off;
      oval(ctx, ["#162e38", "#203b43", "#29464b", "#34524e"][i % 4], leafX, cy, rand(3.5, 8), rand(1.8, 3.8));
      rect(ctx, "#6b898580", leafX - 2, cy - 1.5, 1.5, 0.6);
      rect(ctx, "#adc2a955", leafX, cy - 2, 0.8, 0.6);
      brush(ctx, "#67928772", ex + off, cy - 1, rand(-2, 2), rand(3, 8), 0.8, 0.7);
      if (i % 5 === 0) brush(ctx, "#83998580", ex + off, cy + 1, rand(-2, 2), rand(9, 20), 0.6, 1.3);
    }
  }
  ctx.save();
  ctx.translate(141, 263);
  ctx.fillStyle = "#29383f";
  ctx.beginPath();
  ctx.moveTo(-31, 0);
  ctx.bezierCurveTo(-6, -6, -16, -29, -8, -59);
  ctx.quadraticCurveTo(1, -80, -7, -108);
  ctx.quadraticCurveTo(14, -87, 8, -61);
  ctx.bezierCurveTo(1, -35, 9, -5, 31, 0);
  ctx.fill();
  for (const [x, y, dx, dy, t] of [[0, -74, -37, -24, 6], [2, -68, 42, -24, 6], [-2, -92, -27, -29, 4], [1, -88, 27, -28, 4], [1, -98, 6, -29, 4]]) {
    bough(x, y, dx, dy, t, 2);
  }
  for (let i = 0; i < 14; i++) {
    const x = rand(-8, 7);
    brush(ctx, i % 3 ? "#71807164" : "#132d388e", x * 2.8, -1, x * -2, rand(-70, -33), rand(0.8, 2.1), -x * 0.8);
  }
  ctx.restore();
}
