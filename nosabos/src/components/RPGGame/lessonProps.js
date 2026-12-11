import { brush, surface } from "./celArt.js";
import { mulberry32 } from "./pixelArtCanvas.js";

// Keep the original footprints in sixteenths of a tile, independently of
// texture resolution. Buildings with custom placement use the scene's sizing.
const dimensions = {
  tree: [32, 32],
  house: [48, 48],
  fountain: [32, 32],
  column: [16, 28],
  rock: [16, 12],
  chest: [16, 14],
  bed: [16, 22],
  fireplace: [16, 20],
  counter: [28, 22],
  register: [14, 16],
  shelf: [18, 26],
  bookshelf: [18, 28],
  fridge: [16, 30],
  stove: [16, 22],
  freezer: [24, 16],
  bench: [26, 14],
  tv: [20, 20],
  sofa: [28, 18],
  plant: [14, 22],
  table: [22, 16],
  lamp: [12, 26],
  sign: [16, 22],
  gate: [20, 22],
  speaker: [14, 22],
  balloons: [18, 30],
  desk: [24, 18],
  suitcaseStack: [16, 20],
};
export function propSize(type) {
  const size = dimensions[type];
  return size ? { width: size[0] / 16, height: size[1] / 16 } : null;
}

const wood = "#b76945",
  honey = "#eda663",
  cocoa = "#814238",
  cream = "#fff2cd";
const navy = "#39415a",
  jade = "#53ae9e",
  red = "#e66756",
  gold = "#ffcb60";
const colors = [jade, red, gold, "#6895bf", "#b581b2"];
const glass = "#82d6e3";

function tree(b, rng) {
  const { paint, line, oval, cel } = b;
  oval(49, 85, 31, 8, "#29403144", null);
  paint(
    "M33 85 Q44 75 38 48 L57 44 Q50 76 63 85 Q53 83 49 88 Q44 83 33 85Z",
    wood,
  );
  paint("M48 53 L56 51 Q51 76 59 82 L49 79Z", cocoa, null);
  line("M44 61 Q46 76 41 80", honey, 2);
  const foliage =
    rng() > 0.5
      ? ["#285e56", "#40895b", "#73b858", "#b4d967"]
      : ["#2c6260", "#388b70", "#5db173", "#9cdb79"];
  for (const [x, y, r, level] of [
    [48, 53, 22, 1],
    [68, 49, 23, 1],
    [26, 46, 23, 1],
    [55, 34, 26, 2],
    [30, 30, 19, 2],
    [46, 21, 18, 3],
  ]) {
    cel(x, y, r, r * 0.88, foliage[level], foliage[level - 1], "#294e47");
    for (let i = 0; i < 8; i++) {
      const u = x + (rng() - 0.5) * r * 1.5,
        v = y + (rng() - 0.7) * r;
      oval(u, v, 2.9, 2, level === 3 ? "#e6ec91" : foliage[level + 1], null);
    }
  }
  if (rng() > 0.45)
    for (const [x, y] of [
      [18, 42],
      [52, 27],
      [64, 52],
      [37, 60],
    ]) {
      cel(x, y, 4.7, 4.8, "#ff855c", "#d44643", "#753a40");
      oval(x - 1, y - 2, 1.3, 1, cream, null);
    }
}

function facade(b, type, rng) {
  const { box, line, paint, oval } = b;
  const roof = [red, "#598fa5", "#cc7253", "#8e769e"][Math.floor(rng() * 4)];
  const greenhouse = type === "greenhouse";
  box(15, 39, 114, 100, 5, greenhouse ? glass : cream);
  box(15, 122, 114, 16, 2, "#c5815d");
  box(15, 53, 114, 23, 0, "#84415b33", null);
  box(100, 7, 15, 39, 2, "#b35c42");
  box(97, 6, 21, 7, 2, honey);
  for (const x of [23, 95]) {
    box(x, 86, 26, 29, 5, glass, cocoa, 3);
    line(`M${x} 101 h26 M${x + 13} 86 v28`, cream, 2.8);
    box(x - 2, 115, 30, 6, 2, wood);
    for (let i = 0; i < 5; i++)
      oval(x + 2 + i * 5, 114, 4, 3, i % 2 ? red : "#65a64d", null);
  }
  box(55, 80, 34, 58, 15, cocoa);
  box(59, 84, 26, 54, 12, wood);
  oval(72, 98, 8, 8, glass, cream, 2.5);
  oval(79, 117, 3, 3, gold);
  box(50, 134, 44, 7, 2, "#efc594");
  paint("M4 63 L27 12 H115 L140 63 V70 H4Z", greenhouse ? glass : roof);
  for (let i = 0; i < 4; i++) {
    const inset = 23 - i * 5;
    line(`M${inset} ${23 + i * 12} H${144 - inset}`, "#54303d55", 3);
    line(`M${inset} ${25 + i * 12} H${144 - inset}`, "#fff1b66b", 2);
  }
  box(4, 62, 136, 8, 3, cocoa);
  paint("M43 52 L72 23 L101 52 V68 H43Z", cream);
  line("M39 52 L72 20 L105 52", cocoa, 7);
  oval(72, 49, 10, 10, glass, cocoa, 3);
  line("M72 39 V59 M62 49 H82", cream, 2);
}

function fountain(b) {
  const { cel, oval, box, line } = b;
  cel(48, 68, 45, 24, "#dbc4af", "#ab908e");
  oval(48, 62, 43, 20, cream);
  oval(48, 62, 37, 15, glass);
  box(41, 36, 14, 31, 5, "#efd8ae");
  cel(48, 38, 24, 12, cream, "#bfa091");
  oval(48, 34, 23, 8, glass);
  for (const s of [-1, 1]) {
    line(
      `M48 31 q${s * 5} -42 ${s * 16} -6 M${48 + s * 21} 36 q${s * 8} 9 ${s * 7} 26`,
      "#49bcd7",
      5,
    );
    oval(48 + s * 28, 62, 6, 2, "#ddfcff", null);
  }
  line("M48 31 V8", "#defdff", 3);
}

function furniture(b, type, w, h, rng) {
  const { ctx, box, paint, line, oval, cel } = b;
  const accent = colors[Math.floor(rng() * colors.length)];
  const mid = w / 2;
  function panel(x, y, width, height, fill = wood, r = 2) {
    const shape = box(x, y, width, height, r, fill);
    b.clip(shape, () => {
      box(x, y + height - 4, width, 4, 0, "#49234342", null);
      line(`M${x + 3} ${y + 2} h${width - 6}`, "#fff6cb80", 1.5);
    });
  }
  function legs() {
    for (const x of [6, w - 13]) panel(x, h * 0.4, 7, h * 0.6 - 2, cocoa);
  }
  function screen(x, y, width, height) {
    panel(x, y, width, height, navy);
    box(x + 3, y + 3, width - 6, height - 7, 2, "#5b94ad", null);
    paint(
      `M${x + 4} ${y + 4} h${width * 0.5} l${-width * 0.23} ${height - 9} H${x + 4}Z`,
      "#a7e2ee88",
      null,
    );
  }
  switch (type) {
    case "tree":
      tree(b, rng);
      break;
    case "house":
    case "greenhouse":
    case "building":
    case "pavilion":
      facade(b, type, rng);
      break;
    case "fountain":
      fountain(b);
      break;
    case "column":
      panel(8, 6, w - 16, h - 10, "#dfc9b9");
      for (const x of [14, 22, 30]) box(x, 13, 4, h - 26, 2, "#bc9f98", null);
      for (const y of [2, h - 13]) panel(2, y, w - 4, 11, cream);
      break;
    case "rock":
      paint("M3 28 L8 13 L22 5 L36 8 L45 23 L38 32 H12Z", "#87889a");
      paint("M8 13 L22 6 L35 9 L23 18 L10 20Z", "#c1c3c5", null);
      paint("M23 30 L36 10 L44 23 L37 31Z", "#63647a", null);
      break;
    case "bed":
      panel(2, 2, w - 4, h - 4, wood, 6);
      panel(6, 9, w - 12, 28, cream, 6);
      panel(3, 26, w - 6, 32, accent, 4);
      box(3, 25, w - 6, 8, 3, "#ffdfbc");
      break;
    case "fireplace":
      panel(4, 9, w - 8, h - 11, "#bc7863");
      panel(1, 3, w - 2, 10, honey);
      box(10, 19, w - 20, 35, 10, navy);
      paint("M24 51 Q9 48 18 33 L21 38 L25 24 Q45 46 24 51Z", red, null);
      oval(24, 44, 5, 7, gold, null);
      break;
    case "shelf":
    case "bookshelf":
      panel(2, 2, w - 4, h - 4, cocoa);
      for (let j = 0; j < 3; j++) {
        const y = 7 + ((j + 1) * (h - 10)) / 3 - 6;
        for (let x = 7; x < w - 8; x += 7) {
          const fill = colors[Math.floor(rng() * 5)];
          const height = 10 + rng() * 7;
          if (type === "bookshelf") {
            box(x, y - height, 6, height, 1, fill, "#55343d", 1);
            box(x + 1, y - height + 3, 4, 2, 0, cream, null);
          } else {
            box(x, y - height + 5, 7, height - 5, 2, fill, "#58343f", 1);
            box(x + 1, y - height + 3, 5, 3, 1, cream, null);
          }
        }
        panel(3, y, w - 6, 6, honey);
      }
      panel(1, 1, w - 2, 6, honey);
      break;
    case "counter":
    case "table":
    case "desk":
      legs();
      if (type === "counter") {
        panel(4, 18, w - 8, h - 20, wood);
        for (const x of [9, mid + 3]) panel(x, 33, mid - 12, 24, honey);
      }
      if (type === "desk") {
        panel(5, 27, 25, h - 29, wood);
        for (const y of [35, 44]) box(13, y, 9, 3, 1, gold);
      }
      panel(2, 11, w - 4, 19, honey, 4);
      box(3, 11, w - 6, 14, 3, "#fac980");
      if (type === "desk") screen(w - 35, 1, 27, 19);
      else {
        oval(19, 18, 11, 5, cream);
        oval(17, 17, 5, 3, red, null);
        oval(22, 16, 4, 2, jade, null);
        panel(w - 21, 7, 10, 13, accent);
        oval(w - 16, 8, 5, 2, cocoa);
      }
      break;
    case "fence":
    case "bench":
      legs();
      for (const y of [3, 13, 23]) panel(2, y, w - 4, 9, honey);
      if (type === "fence") for (const x of [4, w - 11]) panel(x, 1, 7, h - 3);
      else panel(1, 22, w - 2, 10, wood);
      break;
    case "sofa":
      legs();
      panel(5, 2, w - 10, h - 9, accent, 10);
      for (const x of [10, mid + 1]) panel(x, 24, mid - 11, 19, accent, 5);
      box(15, 12, 17, 14, 4, cream);
      line("M18 14 l10 9 M28 14 l-10 9", honey, 2);
      for (const x of [2, w - 14]) panel(x, 19, 12, 28, accent, 5);
      break;
    case "speaker":
      panel(2, 2, w - 4, h - 4, navy);
      for (const [y, r] of [
        [17, 9],
        [43, 14],
      ]) {
        oval(mid, y, r, r, "#21253e", "#8287a0", 2);
        oval(mid, y, r / 2, r / 2, "#66687f");
      }
      break;
    case "tv":
      panel(23, 28, 14, 25, navy);
      panel(10, 49, 40, 7, navy);
      screen(2, 3, w - 4, 37);
      break;
    case "plant":
      for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.translate(mid, 43);
        ctx.rotate(i * 0.53);
        ctx.scale(1, 1 - Math.abs(i) * 0.25);
        paint(
          "M0 0 Q-18 -22 0 -40 Q18 -21 0 0Z",
          i % 2 ? "#40916f" : "#80bd58",
          "#285547",
        );
        line("M0 -3 V-30", "#cde479", 1.6);
        ctx.restore();
      }
      panel(9, 42, w - 18, 21, "#e47c58", 5);
      panel(5, 39, w - 10, 8, "#ffb073");
      break;
    case "lamp":
      box(mid - 2, 18, 4, h - 26, 2, navy);
      cel(mid, h - 7, 13, 5, honey, cocoa);
      paint("M8 3 H28 L34 27 Q18 32 2 27Z", "#ffc967");
      line("M11 7 L8 25", cream, 4);
      break;
    case "gate":
    case "sign":
      if (type === "gate") {
        for (const x of [3, w - 13]) panel(x, 4, 10, h - 6, navy);
        panel(4, 33, w - 8, 8, red);
        panel(2, 2, w - 4, 17, jade);
      } else {
        panel(mid - 4, 20, 8, h - 22, cocoa);
        panel(2, 5, w - 4, 31, honey);
        line("M11 20 H36 M29 13 L36 20 L29 27", cocoa, 4);
      }
      break;
    case "balloons":
      for (let i = 0; i < 3; i++) {
        const x = mid + (i - 1) * 12,
          y = i === 1 ? 19 : 32;
        line(`M${x} ${y} L27 80`, navy, 1);
        cel(x, y, 13, 17, [red, jade, gold][i], "#b04a68");
        oval(x - 5, y - 6, 3, 4, "#ffffffa6", null);
      }
      panel(18, 76, 18, 12, navy);
      break;
    case "chest":
    case "suitcaseStack":
      for (let j = 0; j < (type === "chest" ? 1 : 3); j++) {
        const y = h - 21 - j * 17;
        box(mid - 6, y - 5, 12, 7, 2, navy);
        panel(2 + j * 3, y, w - 4 - j * 6, 19, j ? colors[j] : wood, 5);
        for (const x of [11 + j * 3, w - 15 - j * 3])
          box(x, y, 4, 18, 1, gold, null);
        box(mid - 3, y + 7, 6, 6, 1, cream);
      }
      break;
    case "register":
      panel(2, 23, w - 4, 23, "#8293ad");
      screen(9, 2, 27, 23);
      line("M10 35 H32", navy, 4);
      break;
    case "stove":
    case "fridge":
    case "freezer":
      panel(2, 3, w - 4, h - 5, "#bfd4da", 5);
      panel(3, 3, w - 6, h * 0.33, "#e7f3ed", 4);
      if (type === "stove") {
        for (const x of [14, 34]) oval(x, 14, 7, 5, navy);
        screen(7, 31, w - 14, 26);
      } else {
        box(8, h * 0.42, 5, 13, 2, navy);
        if (type === "freezer") box(19, 24, w - 27, 15, 2, glass);
        else box(28, 11, 10, 10, 2, accent);
      }
      break;
    case "doorway":
      box(3, 3, w - 6, h - 5, 18, wood);
      box(10, 11, w - 20, h - 13, 15, navy);
      panel(2, h - 8, w - 4, 7, honey);
      break;
    default:
      return null;
  }
  return ctx.canvas;
}

export function createSpriteCanvas(type, seed) {
  const building =
    type === "building" || type === "greenhouse" || type === "pavilion";
  const [w, h] = building
    ? [144, 144]
    : (dimensions[type] || [16, 16]).map((n) => n * 3);
  return furniture(
    brush(surface(w, h, 2), "#4a303a", 2.1),
    type,
    w,
    h,
    mulberry32(seed),
  );
}
