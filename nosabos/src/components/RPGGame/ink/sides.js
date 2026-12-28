import { brass, gold, ink, paper } from "./studio";
import { books, candle, slab } from "./walls";
import { planter } from "./garden";

// Side walls run away from the viewer, so they carry tall and short pieces in
// turn. Tall ones use 100×237 units, short ones 100×142.
const tall = {
  mugs(b, p) {
    slab(b, 14, 14, 72, 208, p.wood, { r: 6 });
    for (const [y, a, c] of [[76, 0, 1], [140, 1, 2], [204, 2, 0]]) {
      b.box(22, y - 50, 56, 50, 3, p.wood[0], ink, 1.8);
      for (const [x, t] of [[27, a], [54, c]]) {
        b.oval(x + 20, y - 15, 5, 6, null, ink, 5.4);
        b.oval(x + 20, y - 15, 5, 6, null, p.cloth[t][1], 2.6);
        slab(b, x, y - 27, 19, 25, p.cloth[t], { r: 4, stroke: 2 });
      }
      slab(b, 16, y, 68, 8, p.wood, { r: 1, stroke: 2 });
    }
  },
  scrollPanel(b, p) {
    slab(b, 10, 12, 80, 214, p.wood, { r: 2, stroke: 2 });
    b.rect(18, 20, 64, 170, "#fff3cf");
    b.fill("M18 150Q60 100 66 20h16v170H18Z", "#ffe4ae");
    for (const x of [38, 59]) b.rect(x, 20, 4, 170, p.wood[1]);
    for (const y of [60, 102, 144]) b.rect(18, y, 64, 4, p.wood[1]);
    b.paint(b.round(18, 20, 64, 170, 0), null, ink, 2);
    slab(b, 18, 194, 64, 25, p.wood, { r: 2, stroke: 1.8 });
  },
  goldPillar(b) {
    const g = ["#a3602c", "#f0a83e", "#ffe49a"];
    slab(b, 24, 30, 52, 176, ["#c9a08c", "#f6e4cc", "#ffffff"], { r: 0, stroke: 2.2 });
    for (const x of [36, 48, 60]) b.rect(x, 42, 5, 152, "#dcbba4");
    for (const y of [10, 200]) {
      slab(b, 10, y, 80, 14, g, { r: 3, stroke: 2.2 });
      slab(b, 18, y + (y < 100 ? 14 : -10), 64, 11, g, { r: 2, stroke: 2 });
    }
    b.glow(50, 96, 74, "#ffb85c", 0.6);
    b.paint("M42 128v-26h16v26l-8 14Z", g[1], ink, 2);
    b.paint("M32 102l-7 -42h50l-7 42Z", "#ffe9b0", ink, 2.4);
    b.fill("M54 102l4 -42h17l-7 42Z", "#ffb85c");
  },
  stationPillar(b, p) {
    slab(b, 18, 8, 64, 220, ["#a9c4d4", "#f4fbff", "#ffffff"], { r: 4, stroke: 2.2 });
    for (let y = 30; y < 220; y += 22) b.line(`M20 ${y}h60`, "#b4d0dc", 2);
    b.rect(19, 170, 62, 16, p.cloth[0][1]);
    b.rect(19, 170, 62, 4, p.cloth[0][2]);
    slab(b, 8, 46, 84, 62, p.wall.low, { r: 5, stroke: 2.4 });
    b.oval(34, 77, 16, 16, paper, ink, 2);
    b.oval(34, 77, 9, 9, null, "#f45b5b", 6);
    b.fill("M58 72h13v-8l15 13l-15 13v-8H58Z", paper);
  },
  bedCurtain(b, p) {
    b.line("M4 16H96", ink, 9);
    b.line("M4 16H96", "#dcecf4", 5);
    const c = p.cloth[1];
    b.paint("M12 18H88Q82 120 90 222H10Q18 120 12 18Z", c[1], ink, 2.4);
    for (const x of [22, 44, 66]) {
      b.fill(`M${x} 20q6 100 -2 200h11q6 -100 1 -200Z`, c[0]);
      b.fill(`M${x - 6} 20q5 100 -2 200h5q5 -100 1 -200Z`, c[2]);
    }
    for (const x of [18, 40, 62, 82]) b.oval(x, 19, 4, 6, null, ink, 2);
    b.rect(12, 196, 76, 7, p.cloth[0][1]);
  },
  swag(b, p) {
    const c = p.cloth[0];
    b.paint("M6 6H94V60Q88 118 74 132L86 230H22L34 132Q12 118 6 60Z", c[1], ink, 2.6);
    b.fill("M70 6H94V60Q88 118 74 132L86 230H66Q58 150 70 6Z", c[0]);
    for (const x of [22, 46]) b.fill(`M${x} 8q2 80 22 120l-6 100h-9l8 -98Q${x - 10} 90 ${x} 8Z`, c[2]);
    slab(b, 28, 124, 50, 14, ["#a3602c", gold, "#fff3a8"], { r: 5, stroke: 2.2 });
    b.paint("M50 138l10 34h-20Z", gold, ink, 2);
    slab(b, 0, 0, 100, 14, ["#a3602c", gold, "#fff3a8"], { r: 5, stroke: 2.2 });
  },
  notes(b, p) {
    slab(b, 12, 18, 76, 196, p.wood, { r: 3, stroke: 2.2 });
    b.box(20, 26, 60, 180, 1, "#d9995c", ink, 1.8);
    [[24, 36, "#fff6e0", -0.06], [48, 52, "#ffe07a", 0.08], [26, 92, "#a2e0f0", 0.06], [46, 118, "#fff6e0", -0.05], [25, 156, "#ff9f80", 0.04]].forEach(([x, y, c, r]) =>
      b.at(x, y, r, () => {
        b.box(0, 0, 30, 36, 0, c, ink, 1.8);
        for (const v of [10, 17, 24]) b.rect(5, v, 20, 3, "#22305e");
        b.dot(15, 3, 4, 4, "#e8344a");
      }),
    );
  },
  bookColumn(b, p) {
    slab(b, 8, 6, 84, 222, p.wood, { r: 2, stroke: 2.2 });
    b.rect(17, 14, 66, 208, "#2a1626");
    for (const y of [66, 118, 170, 218]) {
      b.at(18, y, 0, () => books(b, 0, 0, 31, 23, p.cloth, false), 2);
      slab(b, 13, y, 74, 8, p.wood, { r: 0, stroke: 1.8 });
    }
  },
};

const short = {
  ivy: (b) => b.at(0, 34, 0, () => planter(b, "ivy")),
  flowers: (b) => b.at(0, 34, 0, () => planter(b, "trough")),
  bonsai(b, p) {
    slab(b, 10, 112, 80, 14, p.wood, { r: 2, stroke: 2 });
    slab(b, 24, 92, 52, 20, p.cloth[0], { r: 4, stroke: 2.2 });
    b.paint("M44 94Q36 76 52 64T44 40l8 -4Q66 52 60 68T58 94Z", "#6e4236", ink, 2.2);
    for (const [x, y, r] of [[30, 60, 15], [66, 48, 17], [44, 30, 18]]) {
      b.dot(x, y, r * 1.36, r * 0.86, ink);
      b.dot(x, y, r * 1.24, r * 0.74, "#2f6a4c");
      b.dot(x - 2, y - 3, r * 1.06, r * 0.54, "#5a9c58");
      b.dot(x - 6, y - 6, r * 0.6, r * 0.26, "#b4d878");
    }
  },
  palm(b, p) {
    slab(b, 30, 96, 40, 40, p.cloth[1], { r: 5, stroke: 2.2 });
    b.rect(31, 104, 38, 5, gold);
    b.paint("M45 98Q44 70 48 54h6Q55 76 56 98Z", "#8a5a44", ink, 2);
    for (const r of [-1.9, -1.25, -0.6, 0, 0.6, 1.25, 1.9])
      b.at(51, 56, r, () => {
        b.paint("M0 2Q-13 -20 0 -48Q13 -20 0 2Z", "#2f9a68", ink, 2);
        b.fill("M0 0Q-9 -20 0 -44Z", "#8ee08c");
      });
  },
  vending(b, p) {
    slab(b, 14, 6, 72, 130, p.cloth[1], { r: 6, stroke: 2.4 });
    b.box(22, 16, 56, 66, 3, "#d8f6fc", ink, 2);
    for (const y of [46, 76]) {
      b.rect(22, y, 56, 4, "#5a7894");
      for (let i = 0; i < 4; i++) slab(b, 25 + i * 13, y - 21, 10, 21, p.cloth[(i + y) % 3], { r: 3, stroke: 1.6 });
    }
    b.box(24, 92, 34, 26, 3, "#23304e", ink, 2);
    b.box(64, 90, 12, 18, 2, paper, ink, 1.8);
    b.dot(70, 116, 4, 4, gold);
  },
  candleStack(b, p) {
    slab(b, 16, 108, 68, 24, p.wood, { r: 4, stroke: 2.2 });
    b.at(0, 0, 0, () => {
      candle(b, 32, 108, 44, 14);
      candle(b, 52, 108, 70, 15);
      candle(b, 71, 108, 30, 13);
    });
  },
  papers(b, p) {
    for (let i = 0; i < 9; i++) slab(b, 22 + ((i * 7) % 9), 116 - i * 9, 54, 11, i % 3 === 1 ? p.cloth[1] : ["#b8bcd4", "#f4f2ea", "#ffffff"], { r: 1, stroke: 1.8 });
    b.at(50, 45, 0, () => {
      b.paint("M-9 0v-20q0 -3 3 -3h13q3 0 3 3v20Z", p.cloth[0][1], ink, 2);
      b.oval(13, -11, 5, 5, null, ink, 3);
    });
  },
  propTrunk(b, p) {
    slab(b, 10, 66, 80, 66, p.cloth[1], { r: 6, stroke: 2.4 });
    for (const x of [22, 68]) b.rect(x, 67, 9, 64, gold);
    slab(b, 40, 84, 20, 18, brass, { r: 3, stroke: 2 });
    b.paint("M20 66l8 -30l12 16l10 -24l10 24l12 -16l8 30Z", gold, ink, 2.2);
    b.fill("M56 66l6 -14l10 -12l6 26Z", "#d98a2b");
    for (const [x, y] of [[28, 36], [50, 28], [72, 36]]) b.dot(x, y, 4, 4, p.cloth[0][1]);
  },
};

export function sidePiece(b, name, place) {
  const isTall = Boolean(tall[name]);
  const draw = tall[name] ?? short[name];
  if (!draw) return false;
  b.at(0, 0, 0, () => draw(b, place), 1, 100 / (isTall ? 237 : 142));
  return true;
}
