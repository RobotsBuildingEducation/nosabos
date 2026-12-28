import { figure, surface } from "../celArt";
import { mulberry32 } from "../content/terms";
import { placeFor } from "./places";

// Three values per material: local colour in skylight, in direct light and
// on the thin plane facing the sun. Ink is dark violet even at midday.
export const ink = "#24203d",
  paper = "#fff7dc",
  gold = "#ffd35d";
const palettes = {
  sunrise: {
    sky: ["#5251a4", "#fe837e", "#ffcc75", "#fff3ae"],
    cloud: ["#ffbd83", "#fff5bf", "#ec6474"],
    far: ["#ed7a72", "#b55470", "#644273", "#49376a"],
    leaves: ["#253452", "#1c6662", "#51985a", "#a5ca56", "#ffe274"],
    wood: ["#53243d", "#b44935", "#ff9150"],
    stone: ["#9e6878", "#edaa77", "#ffdf98"],
    grass: ["#438474", "#9fca61", "#e5e976"],
    roof: ["#2d2444", "#495083", "#9279a2"],
    wall: ["#c57368", "#ffd192", "#fff1b1"],
    shade: "#523268",
    glow: "#ffaf49",
  },
  noon: {
    sky: ["#1653b1", "#32a0ef", "#7ce0f0", "#ffefbc"],
    cloud: ["#c9ebff", "#fffff3", "#84beef"],
    far: ["#9bcbd1", "#6199bc", "#477398", "#2c4f79"],
    leaves: ["#183659", "#176463", "#31a574", "#8ed856", "#e7fb8c"],
    wood: ["#4b2841", "#994537", "#ee9258"],
    stone: ["#817f9d", "#e2b997", "#ffe2b2"],
    grass: ["#2d8877", "#83d372", "#cdee79"],
    roof: ["#232444", "#35558a", "#61a9cc"],
    wall: ["#af7d80", "#ffedc1", "#ffffe1"],
    shade: "#273677",
    glow: "#fff897",
  },
  dusk: {
    sky: ["#131244", "#3a2992", "#a23eae", "#ff877c"],
    cloud: ["#a250bd", "#ff999c", "#663b9b"],
    far: ["#a759ac", "#714898", "#3f377a", "#262653"],
    leaves: ["#18163f", "#1a3963", "#146470", "#45ae99", "#ffe090"],
    wood: ["#291b40", "#80304b", "#ff8250"],
    stone: ["#46396e", "#8772a3", "#f9aa97"],
    grass: ["#193864", "#387d85", "#a5c576"],
    roof: ["#17112e", "#35316a", "#715db0"],
    wall: ["#67355b", "#d06360", "#ffca7e"],
    shade: "#130f52",
    glow: "#ff6c2e",
  },
};
export function artDirection(environment = {}, outside = true) {
  const theme = environment.id || environment.blueprintId;
  // Interiors take their colours and parts from the catalogue of places.
  const place = outside ? null : placeFor(environment);
  const time =
    environment.lighting ||
    place?.time ||
    (theme === "festival"
      ? "dusk"
      : ["civic", "lab", "transit", "nature"].includes(theme)
        ? "noon"
        : "sunrise");
  const swatch = palettes[time] || palettes.sunrise;
  return {
    ...swatch,
    ...(place && { place, wood: place.wood, glow: place.glow, shade: place.shade }),
    theme,
    time,
    outside,
    night: time === "dusk",
    blossom:
      time === "dusk"
        ? ["#381442", "#7f2861", "#cf3074", "#ff658a", "#ffc48f"]
        : ["#732351", "#c23a68", "#fc6983", "#ffa393", "#fff1be"],
  };
}
export function board(width, height, seed, style, scale = 2) {
  const ctx = surface(
    width,
    height,
    Math.min(scale, 3072 / Math.max(width, height)),
  );
  return { ...kit(ctx, seed), style, width, height };
}

// The same tools on a canvas somebody else owns.
export function kit(ctx, seed = 1) {
  const pen = figure(ctx, ink, 1.3);
  const random = mulberry32(seed);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const rand = (a, b) => a + (b - a) * random();
  const fill = (path, color) => pen.paint(path, color, null);
  const rect = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  const grad = (x1, y1, x2, y2, ...colors) => {
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
    return g;
  };
  const glow = (x, y, r, c, alpha = 0.45) => {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.globalCompositeOperation = "screen";
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c);
    g.addColorStop(0.36, c + "7a");
    g.addColorStop(1, c + "00");
    rect(x - r, y - r, 2 * r, 2 * r, g);
    ctx.restore();
  };
  return {
    ...pen,
    fill,
    rect,
    grad,
    glow,
    random,
    rand,
    pick,
  };
}

// A bevelled solid seen from above. Woodwork, appliances, eaves, tables and
// masonry all share one projection and a light from the upper left.
export function block(b, x, y, w, h, d, colors, stroke = 1.25) {
  const [dark, mid, hi] = colors;
  const s = Math.min(w * 0.16, d * 0.42);
  b.paint(
    `M${x} ${y + d}l${s} -${d} h${w - 2 * s}l${s} ${d}v${h}h-${w}Z`,
    mid,
    ink,
    stroke,
  );
  b.fill(`M${x} ${y + d}l${s} -${d} h${w - 2 * s}l${s} ${d}Z`, hi);
  b.rect(x + w * 0.78, y + d, w * 0.22, h, dark);
  b.rect(x, y + d + h * 0.78, w, h * 0.22, dark);
  b.rect(x, y + d, w, Math.min(0.9, h * 0.2), paper + "96");
}
export function blossom(b, x, y, r, face, core = gold) {
  b.at(
    x,
    y,
    x * y,
    () => {
      for (let i = 0; i < 5; i++) {
        b.ctx.rotate(1.25664);
        b.fill("M0 .06 Q-.62 -.47 -.19 -1L0 -.84L.21 -1 Q.58 -.46 0 .06", face);
      }
      b.dot(0, 0, 0.22, 0.22, core);
    },
    r,
  );
}
export const brass = ["#9e4330", "#f59934", "#ffea89"];
export const blackwood = ["#18132f", "#352540", "#875064"];
export const jade = ["#194361", "#157d82", "#69e5bc"];
export const rouge = ["#842040", "#e53237", "#ff8950"];
