import { createHuitzilin } from "./huitzilin.js";
import { createXolo } from "./xolo.js";
import { candleStick, cempasuchil, florero, ofrendaStep } from "./levelScenery.js";
import { bakeSmooth, polygon, randomSeed, rect, surface } from "./pixelArt.js";
import {
  celCloud, disc, flame, glow, horizontalCel, leaf, paintCelSky, papelPicado, tau, vgrad,
} from "./smoothArt.js";
import { paintSky } from "./villageHeavens.js";
import { SKY_LOOKS } from "./villageSky.js";
import { jacaranda } from "./villagePlanting.js";
import { home } from "./villageHomes.js";

// The same 46 × 32 frame sits on the village altar after the close-up.
// Give the photo its own figures so posing them never moves the live ones.
export function paintFamilyPhoto(ctx) {
  ctx.save();
  // Bevelled cedar, a narrow gilt line and the cream edge of the print.
  for (const [inset, color] of [
    [0, "#321927"], [0.3, "#dc8d4e"], [0.55, "#713425"], [0.9, "#91472d"],
    [1.55, "#492031"], [1.84, "#f3bb62"], [2.1, "#60332c"], [2.4, "#fff0c9"],
  ]) rect(ctx, color, inset, inset, 46 - inset * 2, 32 - inset * 2);
  for (const x of [1.1, 44.9]) {
    for (const y of [1.1, 30.9]) {
      polygon(ctx, "#f3bb62", [x - 0.63, y, x, y - 0.63, x + 0.63, y, x, y + 0.63]);
    }
  }
  ctx.translate(3, 3);
  ctx.beginPath();
  ctx.rect(0, 0, 40, 26);
  ctx.clip();

  // A sunny afternoon under the jacaranda, before the crossing.
  const rand = randomSeed(924);
  paintCelSky(ctx, 40, 21.5, ["#76bdca", "#b9e2d7", "#ffebac", "#f8c576"]);
  ctx.save();
  ctx.scale(0.1, 0.1);
  celCloud(ctx, 186, 61, 16, { lobes: ["#f2be8c", "#ffdfaa", "#fff6d6"] }, rand);
  polygon(ctx, "#92aaa0", [0, 185, 104, 105, 190, 171, 273, 126, 400, 158, 400, 260, 0, 260]);
  polygon(ctx, "#648980", [0, 210, 133, 160, 218, 195, 400, 152, 400, 260, 0, 260]);
  home(ctx, { x: 214, y: 293, w: 107, h: 58, roofRise: 42, kind: "patio" }, rand);
  jacaranda(ctx, -18, 228, 1.84, rand);
  jacaranda(ctx, 432, 225, 1.68, rand);
  rect(ctx, "#ffdd966e", 0, 0, 400, 260);
  ctx.restore();

  // He looks up into her hand. Their noses just touch.
  ctx.save();
  ctx.translate(39.47, 41.47);
  ctx.scale(0.84, 0.84);
  createXolo()(ctx, 0, 0, -1, { time: 0.45, idle: 4, attention: 0.5 });
  ctx.restore();
  ctx.save();
  ctx.translate(10, 18.5);
  ctx.rotate(0.22);
  ctx.translate(0, 35);
  createHuitzilin()(ctx, 0, 0, 1, 0.5, false, { standing: true, still: true, seat: false, photo: true });
  ctx.restore();
  // Candlelight catching the glass.
  glow(ctx, 1, 23, 13, "#ffab40", 0.32);
  glow(ctx, 39, 22, 13, "#ffab40", 0.32);
  polygon(ctx, "#fffbed1a", [0, 0, 11, 0, 0, 14]);
  ctx.restore();
}

const candles = [[-180, 269, 12], [180, 267, 11], [-210, 276, 7], [211, 278, 8]];
const gold = ["#ae4217", "#e67c20", "#ffbf4a"];
const orange = ["#942c19", "#cb501b", "#ff8f2c"];

function courtyard(ctx, rand, half, top) {
  // In portrait there is room above the paper flags for the village moon.
  const zoom = Math.max(1, half / 480, (240 - top) / 270);
  ctx.save();
  ctx.translate(0, top);
  ctx.scale(zoom, zoom);
  ctx.translate(top < -110 ? -320 : -600, 0);
  paintSky(ctx, SKY_LOOKS.night);
  ctx.restore();
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    polygon(ctx, "#29204b", [0, 165, 132, 131, 232, 77, 323, 143, 461, 59, half + 300, 250, 0, 250]);
    home(ctx, { x: 216, y: 249, w: 107, h: 58, roofRise: 42, kind: "patio" }, rand);
    jacaranda(ctx, 389, 242, 1.63, rand);
    ctx.restore();
  }
  rect(ctx, vgrad(ctx, top, 238, [[0, "#16113033"], [1, "#110925ba"]]), -half, top, half * 2, 250 - top);
  ctx.save();
  ctx.scale(5, 5);
  papelPicado(ctx, -104, -13, 95, -13, 0.5, ["#d75682", "#efa241", "#47b2a5", "#8462ad"], { spacing: 11, sag: 10 });
  ctx.restore();
}

function offerings(ctx, rand) {
  // A painted clay bowl with water and a single tortilla on a blue plate.
  disc(ctx, "#66302d88", -58, 286, 44, 9);
  ctx.fillStyle = horizontalCel(ctx, -96, -20, [[0, "#ec9951"], [0.48, "#b8552d"], [1, "#76312a"]]);
  ctx.beginPath();
  ctx.ellipse(-58, 262, 39, 28, 0, 0, Math.PI);
  ctx.fill();
  for (let i = -3; i <= 3; i++) disc(ctx, "#ffe2a9", -58 + 9 * i, 282 - 0.65 * i * i, 2.1);
  disc(ctx, "#f9b663", -58, 262, 39, 12);
  disc(ctx, "#682c2b", -58, 262, 36, 10);
  disc(ctx, "#427889", -58, 264, 34, 8);
  disc(ctx, "#9bd0c5", -56, 266, 25, 4);
  disc(ctx, "#74382888", 50, 285, 58, 11);
  disc(ctx, "#243252", 50, 276, 54, 18);
  disc(ctx, "#516895", 50, 273, 54, 17);
  disc(ctx, "#fff0cd", 50, 273, 50, 15);
  disc(ctx, "#ab5c28", 50, 273, 43, 13);
  disc(ctx, "#f6c571", 50, 270, 43, 13);
  for (let i = 0; i < 62; i++) {
    const a = rand(0, tau), r = rand(0, 1) ** 0.5;
    disc(ctx, i % 3 ? "#d2823a" : "#ffe59a", 50 + Math.cos(a) * r * 39, 270 + Math.sin(a) * r * 11, rand(0.6, 2.8), rand(0.4, 1.2));
  }
}

function altar(ctx, half, top, bottom) {
  const rand = randomSeed(931);
  courtyard(ctx, rand, half, top);
  rect(ctx, "#28162a", -half, 238, half * 2, bottom - 238);
  rect(ctx, vgrad(ctx, 238, 306, [[0, "#964b3d"], [0.4, "#e8b175"], [1, "#ffe1ad"]]), -half, 238, half * 2, 70);
  ctx.save();
  ctx.scale(8, 8);
  ofrendaStep(ctx, -half / 8 - 2, half / 8 + 2, 38, "#992f55", 1);
  ctx.restore();
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(246 * side, 249);
    ctx.scale(16, 16);
    florero(ctx, 0, 0);
    ctx.restore();
  }

  disc(ctx, "#703331aa", 0, 253, 175, 9);
  ctx.save();
  ctx.translate(-161, 32);
  ctx.scale(7, 7);
  paintFamilyPhoto(ctx);
  ctx.restore();
  for (let i = 0; i < 55; i++) {
    const x = rand(-half, half), y = rand(258, 297);
    leaf(ctx, i % 2 ? "#d0561e" : "#f2931e", x, y, rand(6, 13), rand(2, 6), rand(-0.4, 0.4));
  }
  offerings(ctx, rand);
  for (const [x, base, h] of candles) {
    ctx.save();
    ctx.translate(x, base);
    ctx.scale(9, 9);
    candleStick(ctx, 0, 0, h);
    ctx.restore();
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 32; i++) {
      const x = side * rand(112, Math.max(298, half)), y = rand(280, 304);
      leaf(ctx, "#3c603b", x, y, rand(21, 43), 12, rand(0, tau));
    }
    for (let i = 0; i < 22; i++) {
      const x = side * rand(120, Math.max(300, half)), y = rand(274, 298);
      cempasuchil(ctx, x, y, rand(10, 18), i % 3 ? gold : orange, rand(-1, 1));
    }
  }
}

function light(ctx, t) {
  for (const [x, base, h] of candles) {
    const y = base - h * 9 - 7;
    const flicker = Math.sin(t * 7 + x) + 0.5 * Math.sin(t * 13 - x);
    glow(ctx, x, y - 5, 82, "#ff8b28", 0.53 + flicker * 0.08);
    glow(ctx, x, y - 6, 34, "#ffda47", 0.88);
    flame(ctx, x, y, 23 + flicker * 3, 6);
    disc(ctx, "#fffce0", x, y - 3, 3, 7);
  }
  for (let i = 0; i < 4; i++) {
    disc(ctx, "#ffeaa0", -73 + Math.sin(t * 4 + i) * 2, 261 + i * 2, 2 + i, 0.7);
  }
}

// Paint the still life once at display resolution. The only moving parts
// are the flames, their pools of light and the glint on the water.
export function playOfrenda(canvas) {
  const ctx = canvas.getContext("2d");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const start = performance.now();
  let frame, still, scale, y;
  function draw(now) {
    ctx.resetTransform();
    ctx.drawImage(still, 0, 0);
    ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, y);
    light(ctx, reduced.matches ? 0 : (now - start) / 1000);
    if (!reduced.matches) frame = requestAnimationFrame(draw);
  }
  function resize() {
    cancelAnimationFrame(frame);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const res = Math.min(window.devicePixelRatio, 2400 / w, 2000 / h);
    canvas.width = Math.round(w * res);
    canvas.height = Math.round(h * res);
    scale = Math.min(canvas.width / 408, canvas.height / 340);
    y = (canvas.height - scale * 340) * 0.74;
    still = bakeSmooth(1, () => surface(canvas.width, canvas.height, (c) => {
      c.setTransform(scale, 0, 0, scale, canvas.width / 2, y);
      altar(c, canvas.width / (2 * scale), -y / scale, (canvas.height - y) / scale);
    }));
    draw(performance.now());
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  reduced.addEventListener("change", resize);
  return () => {
    observer.disconnect();
    reduced.removeEventListener("change", resize);
    cancelAnimationFrame(frame);
  };
}
