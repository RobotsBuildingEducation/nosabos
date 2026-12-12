import { brush, line, oval, polygon, rect } from "./pixelArt.js";
import { celFill, mix } from "./smoothArt.js";

export function jar(ctx, x, y, s, color = "#b56249") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  oval(ctx, "#65505a", 0, 0, 7, 2);
  const clay = celFill(ctx, -5, -11, 6, -6, mix(color, "#ffe7a6", 0.36), color, mix(color, "#421e36", 0.42));
  oval(ctx, clay, 0, -7, 6, 7);
  rect(ctx, clay, -3, -15, 6, 5);
  rect(ctx, "#e69d6f", -4, -16, 8, 2);
  rect(ctx, "#604453", -2, -16, 5);
  oval(ctx, "#ffedbe", -3.7, -9.3, 0.5, 1.2);
  rect(ctx, "#854d50", -3, -2, 7);
  ctx.restore();
}

// Bougainvillea trained up the wall and over the eaves.
function floweringVine(ctx, x, y, rand) {
  for (let branch = 0; branch < 8; branch++) {
    let px = x,
      py = y;
    const reach = rand(12, 39);
    for (let n = 0; n < reach; n++) {
      const acrossRoof = branch < 5;
      const nx = px + (acrossRoof ? rand(-1.9, 0.3) : rand(-1.4, 1.2));
      const ny = py + (acrossRoof ? rand(-1.2, 0.9) : rand(0.4, 1.5));
      line(ctx, "#655652", px, py, nx, ny);
      oval(ctx, n % 3 ? "#3e6660" : "#62816a", nx, ny, rand(2, 4), rand(1, 3));
      if (rand() < 0.55) {
        rect(ctx, "#ae5377", nx - 2, ny - 2, 4, 3);
        rect(ctx, n % 3 ? "#d76f91" : "#f2929d", nx - 2, ny - 2, 2, 2);
      }
      px = nx;
      py = ny;
    }
  }
}

function thatch(ctx, w, eave, rise, rand) {
  const top = eave - rise;
  // The gable is set back from the long eave. Ties and individual cut ends
  // interrupt both the ridge and the shadow underneath the grass.
  polygon(ctx, "#735e50", [w + 4, eave + 2, w + 12, top, w + 31, eave - 8, w + 20, eave - 3]);
  polygon(ctx, "#4e4b46", [w + 8, eave - 1, w + 13, top + 8, w + 25, eave - 9]);
  for (let x = w + 10; x < w + 24; x += 3) line(ctx, "#8f7759", w + 13, top + 9, x, eave - 7);
  line(ctx, "#775e4d", w + 5, eave + 3, w + 28, eave - 7, 3);
  const drift = (x) => 2.4 * Math.sin((x / w) * Math.PI) + 0.65 * Math.sin(x / 11);
  // A dark underlayer shows in the creases between the bundles.
  polygon(ctx,"#91734f",[-11,eave+1,10,top+1,w*.5,top+3,w+13,top+1,w+9,eave+2,w*.5,eave+4]);
  // Lay overlapping courses from the eave up, so the upper bundles cover
  // the bindings of the course below.
  for (let course = 3; course >= 0; course--) {
    const upper = course / 4,
      lower = (course + 1) / 4;
    const left = 10 - 22 * upper,
      width = w + 3 + upper * 18;
    for (let sx = left - 2; sx < left + width; ) {
      const spread = rand(4, 9),
        lean = -4 + rand(-2, 2);
      const high = top + rise * upper + drift(sx) - 1;
      const low = top + rise * lower + drift(sx) + rand(1, 4);
      const base = ["#aa895b", "#ba965f", "#ac8555", "#c09b67", "#a0845a"][Math.floor(rand(0, 5))];
      // Above each tie the straw turns into the sun. The lower course
      // catches a broken line of shade under the overlapping cut ends.
      const straw = celFill(ctx, sx, low, sx + spread * 0.33, high,
        mix(base, "#ffda69", 0.83), base, mix(base, "#531332", 0.64));
      polygon(ctx, straw, [
        sx,
        high,
        sx + spread + 1,
        high - 1,
        sx + spread + lean + 1,
        low - 2,
        sx + spread * 0.4 + lean,
        low + 1,
        sx + lean - 1,
        low,
      ]);
      for (let i = 0; i < 5; i++) {
        const offset = rand(0, spread),
          end = low + rand(-2, 2);
        brush(
          ctx,
          i % 2 ? "#ffefa344" : "#50213924",
          sx + offset,
          high + rand(0, 3),
          lean + rand(-1.5, 1),
          end - high,
          rand(0.5, 1.5),
          rand(-1, 1),
        );
      }
      sx += spread;
    }
  }
  for (let x = 10; x < w + 13; x += 3.5) {
    const y = top + drift(x) - 2;
    line(ctx, "#c7a36b", x - 2, y + 2, x + 3, y - 1, 2);
    if (Math.round(x) % 3 === 0) line(ctx, "#85694c", x, y - 1, x + 2, y + 2);
  }
}

function timber(ctx, x, base, height, lean) {
  polygon(ctx, celFill(ctx, x - 1, base, x + 3, base, "#bc935e", "#82604a", "#523947"), [
    x - 2,
    base,
    x + lean - 2,
    base - height,
    x + lean + 1,
    base - height - 2,
    x + 2,
    base,
  ]);
  brush(ctx, "#ae8b62", x - 1, base - 1, lean, -height + 3, 1.7, -1);
  line(ctx, "#958266", x + lean - 1, base - height + 6, x + lean + 2, base - height + 5);
}

function caneWall(ctx, x, y, w, h, rand) {
  rect(ctx, "#62594b", x, y, w, h);
  for (let px = x + 1; px < x + w; px += rand(2, 3.7)) {
    const lean = rand(-1.7, 1.7);
    line(ctx, "#a48b60", px, y, px + lean, y + h, 2);
    brush(ctx, "#d1b184", px, y + 2, lean, h - 4, 0.95, -0.5);
  }
  for (let py = y + h * 0.24; py < y + h; py += h * 0.43) {
    line(ctx, "#796752", x, py, x + w, py + 1, 2);
    for (let px = x + 3; px < x + w; px += 8) line(ctx, "#c4a578", px, py - 1, px + 2, py + 3);
  }
}

function patioHouse(ctx, w, h, rand) {
  polygon(ctx, "#8e5146", [w, -h, w + 20, -h - 8, w + 19, -6, w, 0]);
  polygon(ctx, "#ffc565", [0, -h, w, -h, w, 0, w * 0.43, 1, 0, -1, -1, -h * 0.38]);
  for (let i = 0; i < 180; i++) {
    const px = rand(1, w - 13),
      py = rand(-h + 2, -2);
    brush(
      ctx,
      i % 3 ? "#fff1c721" : "#a9806d24",
      px,
      py,
      rand(3, 12),
      rand(-3, 1),
      rand(0.8, 4),
      rand(-2, 2),
    );
  }
  // Deep eave and the angled shadow cast across the plaster by the gable.
  polygon(ctx, "#81404a", [0, -h, w, -h, w, -h + 16, 0.72 * w, -h + 10, 0.47 * w, -h + 13, 0, -h + 9]);
  polygon(ctx, "#d47d46", [w * 0.72, -h + 10, w, -h + 16, w, 0, w * 0.88, 0]);
  polygon(ctx, "#fff1ae", [0, -h + 9, 0.43 * w, -h + 13, 0.24 * w, -h + 22, 0, -h + 20]);
  // Eroded mud render reveals the cane behind it at the shaded end.
  caneWall(ctx, w - 16, -12, 12, 10, rand);
  polygon(ctx, "#d6b590", [
    w - 17,
    -13,
    w - 3,
    -13,
    w - 3,
    -9,
    w - 8,
    -10,
    w - 10,
    -6,
    w - 14,
    -7,
    w - 16,
    -3,
  ]);
  for (let x = -1; x < w; x += 10) {
    const y = -4 + rand(-1, 1);
    polygon(ctx, "#917d70", [x, y + 1, x + 3, y - 2, x + 9, y - 1, x + 11, y + 2, x + 8, y + 5, x, y + 4]);
  }
  // Project the shutter and lintel onto the sunlit plaster.
  polygon(ctx, "#995039", [6, -19, 29, -39, 36, -27, 35, -15, 19, -12]);
  const door = w * 0.45;
  polygon(ctx, "#a64d35", [door - 4, -44, door + 26, -43, door + 35, -33, door + 33, 0, door + 19, 0]);
  polygon(ctx, "#664f48", [door, -42, door + 24, -41, door + 23, 0, door, 0]);
  rect(ctx, "#39383c", door + 2, -39, 18, 38);
  polygon(ctx, celFill(ctx, door + 3, -33, door + 12, -31, "#d5995d", "#976846", "#693f38"), [door + 3, -38, door + 12, -34, door + 12, -2, door + 3, -1]);
  for (let i = 0; i < 3; i++) brush(ctx, "#c19766", door + 4 + i * 2.6, -34, 0.3, 30, 1, 1);
  line(ctx, "#745e4d", door - 3, -43, door + 26, -42, 3);
  brush(ctx, "#a48969", door - 2, -43, 26, 1, 1.3);
  oval(ctx, "#ac9680", door + 12, 0, 17, 2);
  brush(ctx, "#dfbe95", door - 4, -1, 28, 0.4, 1.4);
  polygon(ctx, "#806952", [12, -38, 29, -39, 28, -22, 12, -21]);
  polygon(ctx, "#484644", [14, -36, 27, -36, 26, -23, 14, -23]);
  rect(ctx, "#d89a61", 15, -26, 5, 3);
  rect(ctx, "#ffe6a4", 17, -29, 1, 3);
  polygon(ctx, "#ad8962", [10, -38, 12, -37, 12, -21, 5, -18, 4, -35]);
  brush(ctx, "#765a4a", 5, -30, 6, -3, 1);
  jar(ctx, 7, 0, 0.85);
  jar(ctx, w - 5, 0, 1.05);
  timber(ctx, -4, 1, h + 2, 1);
  timber(ctx, w + 3, 0, h + 2, 2);
}

function cookingShelter(ctx, w, h, rand) {
  caneWall(ctx, 7, -h + 10, w - 18, h - 11, rand);
  polygon(ctx, "#513f3e66", [6, -h + 9, w - 10, -h + 9, w - 10, -h + 22, 8, -h + 32]);
  for (let x = 23; x < 50; x += 6) {
    const y = -h + rand(13, 19);
    line(ctx, "#b8a581", x, -h + 5, x - 1, y);
    oval(ctx, "#c39754", x - 1, y + 3, 2, 5);
    brush(ctx, "#f3ce83", x - 2, y, 1, 6, 1);
  }
  oval(ctx, "#73584d", w * 0.67, -4, 13, 5);
  oval(ctx, "#c77f50", w * 0.67, -6, 7, 3);
  rect(ctx, "#ffd084", w * 0.67 - 2, -8, 4, 3);
  oval(ctx, "#4a4642", w * 0.67, -10, 11, 2);
  jar(ctx, 22, 0, 0.9);
  jar(ctx, 33, 0, 0.65);
  timber(ctx, 0, 1, h, 1);
  timber(ctx, w - 1, 1, h + 1, -1);
  line(ctx, "#927759", -1, -h + 12, 11, -h + 1, 2);
}

function storehouse(ctx, w, h, rand) {
  for (const x of [4, w - 3, w + 10]) timber(ctx, x, 0, 15, 1);
  polygon(ctx, "#7e6b56", [w, -h, w + 14, -h - 7, w + 14, -14, w, -8]);
  caneWall(ctx, 1, -h, w - 1, h - 8, rand);
  line(ctx, "#685648", -2, -8, w + 2, -8, 3);
  rect(ctx, "#524945", w * 0.32, -h + 13, w * 0.3, 19);
  for (let j = 0; j < 6; j++) {
    const x = w * 0.34 + j * 3;
    line(ctx, "#b09167", x, -h + 16, x - 2, -h + 5, 2);
  }
  const ladder = w * 0.48;
  line(ctx, "#a48a65", ladder, -11, ladder - 4, 1, 2);
  line(ctx, "#8e765d", ladder + 8, -11, ladder + 4, 1, 2);
  for (let j = 0; j < 3; j++) line(ctx, "#c5a67a", ladder - j, -9 + j * 4, ladder + 7 - j, -8 + j * 4);
}

export function home(ctx, house, rand) {
  const { x, y, w, h, kind } = house;
  ctx.save();
  ctx.translate(x, y);
  if (kind === "patio") patioHouse(ctx, w, h, rand);
  if (kind === "kitchen") cookingShelter(ctx, w, h, rand);
  if (kind === "storehouse") storehouse(ctx, w, h, rand);
  thatch(ctx, w, -h, house.roofRise, rand);
  if (kind === "patio") floweringVine(ctx, w + 5, -h + 4, rand);
  ctx.restore();
}

export function kitchenOven(ctx, x, y) {
  rect(ctx, "#95736a", x - 20, y - 7, 40, 9);
  const dome = celFill(ctx, x - 12, y - 21, x + 13, y - 6, "#ffc28b", "#d2855f", "#955553");
  oval(ctx, dome, x, y - 7, 19, 18);
  brush(ctx, "#ffdda0", x - 14, y - 17, 12, -6, 1.8, -2.5);
  rect(ctx, "#d39a78", x - 15, y - 10, 30, 8);
  oval(ctx, "#7a5050", x, y - 5, 9, 9);
  oval(ctx, "#413344", x, y - 4, 6, 7);
  rect(ctx, "#674855", x - 18, y + 1, 38, 3);
  rect(ctx, "#ffb353", x - 4, y - 4, 8, 3);
  rect(ctx, "#ffdc7a", x - 2, y - 6, 2, 4);
}
