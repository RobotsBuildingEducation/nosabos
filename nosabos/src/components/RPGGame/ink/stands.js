import { blackwood, blossom, brass, gold, ink, paper } from "./studio";
import { books, candle, slab } from "./walls";

// Furniture that only makes sense in one kind of place, 100×100 units each,
// feet at y 96. `STANDS` gives the size on the map in tiles.
const steel = ["#7a8fb0", "#d4e2ee", "#ffffff"];
const card = ["#b0693c", "#e0a060", "#ffcf90"];

const painters = {
  easel(b, p) {
    b.line("M30 94L46 8M70 94L54 8", ink, 8);
    b.line("M30 94L46 8M70 94L54 8", p.wood[1], 4.6);
    slab(b, 18, 14, 64, 66, p.wood, { r: 4, stroke: 2 });
    b.box(25, 21, 50, 52, 2, "#2c3a4a", ink, 1.6);
    b.line("M34 32h32", "#ffc64f", 4);
    for (const [y, w] of [[43, 25], [52, 19], [61, 28]]) b.line(`M32 ${y}h${w}`, "#e8f4ec", 3);
    b.paint("M62 50q8 -2 8 6q0 8 -8 8t-8 -8q0 -8 8 -6Z", "#ff7f78", null);
  },
  boxes(b, p, v) {
    const box = (x, y, w, h, open) => {
      slab(b, x, y, w, h, card, { r: 1, stroke: 1.8 });
      b.rect(x + w * 0.42, y, w * 0.16, h, "#ffe0ac");
      if (open) {
        b.paint(`M${x} ${y}l-7 -11h${w * 0.5}l5 11Z`, card[2], ink, 1.6);
        b.paint(`M${x + w} ${y}l8 -10h${-w * 0.46}l-7 10Z`, card[1], ink, 1.6);
      }
      b.line(`M${x + w * 0.68} ${y + h * 0.66}h${w * 0.22}M${x + w * 0.68} ${y + h * 0.8}h${w * 0.14}`, card[0], 1.8);
    };
    box(8, 52, 50, 43);
    box(54, 60, 40, 35);
    if (v) {
      box(20, 20, 40, 33, true);
      b.at(34, 20, 0, () => {
        b.paint("M-5 0Q-8 -14 0 -18Q8 -14 5 0Z", p.cloth[0][1], ink, 1.5);
        b.paint("M9 0v-13h12V0Z", p.cloth[1][1], ink, 1.5);
      });
    } else {
      box(26, 24, 42, 29);
      b.at(47, 24, 0, () => {
        slab(b, -10, -12, 20, 12, p.cloth[0], { r: 3, stroke: 1.6 });
        for (const r of [-0.9, -0.3, 0.3, 0.9]) b.at(0, -11, r, () => b.paint("M0 0Q-6 -7 0 -15Q6 -7 0 0Z", "#6fb060", ink, 1.4));
      });
    }
  },
  andon(b, p) {
    b.glow(50, 48, 47, "#ffd98a", 0.7);
    slab(b, 24, 14, 52, 74, ["#ffd08a", "#fff0c4", "#fffbe6"], { r: 1, stroke: 2.2 });
    for (const x of [24, 47, 70]) b.rect(x, 14, 6, 74, p.wood[0]);
    for (const y of [12, 48, 84]) b.rect(20, y, 60, 5, p.wood[0]);
    b.rect(24, 14, 1.8, 74, p.wood[2]);
    b.line("M26 88v7M74 88v7", ink, 6);
  },
  palm(b, p) {
    slab(b, 32, 66, 36, 29, p.cloth[1], { r: 5, stroke: 2 });
    b.rect(33, 72, 34, 4, gold);
    b.paint("M46 68Q45 52 48 42h5Q54 54 55 68Z", "#8a5a44", ink, 1.8);
    for (const r of [-2, -1.3, -0.65, 0, 0.65, 1.3, 2])
      b.at(50.5, 43, r, () => {
        b.paint("M0 2Q-10 -18 0 -40Q10 -18 0 2Z", "#2f9a68", ink, 1.7);
        b.fill("M0 0Q-7 -18 0 -36Z", "#8ee08c");
      });
  },
  cart(b, p) {
    b.line("M12 82V22Q12 6 50 6T88 22V82", ink, 8.5);
    b.line("M12 82V22Q12 6 50 6T88 22V82", brass[1], 5);
    b.line("M12 60V22Q12 8 40 6.6", brass[2], 1.6);
    slab(b, 20, 48, 48, 30, p.cloth[0], { r: 5, stroke: 1.8 });
    b.box(38, 42, 13, 7, 3, null, ink, 2.6);
    for (const x of [28, 56]) b.rect(x, 49, 5, 28, gold);
    slab(b, 34, 24, 42, 21, p.cloth[1], { r: 5, stroke: 1.8 });
    b.rect(34, 33, 41, 3.4, gold);
    slab(b, 5, 78, 90, 8, p.cloth[0], { r: 2, stroke: 2 });
    for (const x of [17, 83]) {
      b.dot(x, 91, 6, 6, ink);
      b.dot(x, 91, 2.6, 2.6, gold);
    }
  },
  settee(b, p) {
    const c = p.cloth[0];
    b.line("M14 84v10M86 84v10", ink, 8);
    b.line("M14 84v9M86 84v9", gold, 4);
    b.paint("M8 62V34Q8 12 30 14Q50 4 70 14Q92 12 92 34V62Z", gold, ink, 2);
    b.paint("M14 62V36Q15 19 32 20Q50 11 68 20Q85 19 86 36V62Z", c[1], ink, 1.4);
    b.fill("M58 14Q85 16 86 36V62H64Q70 40 58 14Z", c[0]);
    for (const [x, y] of [[34, 34], [50, 28], [66, 34], [42, 46], [58, 46]]) b.dot(x, y, 2.4, 2.4, gold);
    slab(b, 8, 56, 84, 22, c, { r: 8, stroke: 2 });
    for (const x of [2, 84]) slab(b, x, 44, 14, 38, c, { r: 7, stroke: 2 });
    slab(b, 8, 78, 84, 7, ["#a3602c", gold, "#fff3a8"], { r: 2, stroke: 1.8 });
  },
  ticketMachine(b, p) {
    slab(b, 18, 4, 64, 91, p.wall.low, { r: 6, stroke: 2.2 });
    b.rect(20, 8, 60, 11, p.cloth[0][1]);
    b.fill("M34 10h18v-3l8 6.5l-8 6.5v-3H34Z", ink);
    b.box(26, 24, 34, 27, 3, "#1a2c50", ink, 1.8);
    b.fill("M28 26h16L32 49h-4Z", "#4a8ad0");
    for (const [y, c] of [[29, "#ffd23f"], [35, "#8ef0c4"], [41, "#ff8a6a"]]) b.rect(33, y, 22, 3.4, c);
    for (let i = 0; i < 6; i++) b.box(65 + (i % 2) * 6.6, 25 + Math.floor(i / 2) * 8, 5, 6, 1, paper, ink, 1);
    b.box(26, 58, 22, 7, 2, ink, null);
    b.paint("M29 61h16v12H29Z", paper, ink, 1.3);
    b.rect(32, 66, 9, 2.4, "#f45b5b");
    b.box(56, 57, 18, 12, 2, "#1a2c50", ink, 1.4);
    b.dot(65, 63, 3, 3, gold);
    b.rect(21, 82, 58, 5, p.wall.low[0]);
  },
  clinicBed(b, p) {
    b.line("M12 60v32M88 60v32", ink, 7);
    b.line("M12 60v31M88 60v31", steel[1], 3.6);
    slab(b, 3, 30, 10, 48, steel, { r: 4, stroke: 1.8 });
    slab(b, 87, 42, 10, 36, steel, { r: 4, stroke: 1.8 });
    slab(b, 10, 50, 80, 24, ["#c4dce4", "#ffffff", "#ffffff"], { r: 5, stroke: 2 });
    slab(b, 12, 36, 27, 20, ["#c4dce4", "#ffffff", "#ffffff"], { r: 8, stroke: 1.8 });
    b.paint("M40 48H90V72H40Q34 60 40 48Z", p.cloth[1][1], ink, 1.8);
    b.fill("M82 49h8v23H42l-2 -5h42Z", p.cloth[1][0]);
    b.paint("M40 48H56V72H40Q34 60 40 48Z", p.cloth[1][2], ink, 1.4);
    b.fill("M68 54h6v5h5v6h-5v5h-6v-5h-5v-6h5Z", paper);
  },
  privacy(b, p) {
    for (const [i, x] of [4, 35, 66].entries()) {
      b.line(`M${x + 2} 92V8H${x + 28}V92`, ink, 6);
      const c = p.cloth[i === 1 ? 0 : 1];
      slab(b, x + 2, 12, 26, 68, c, { r: 1, stroke: 1.6 });
      b.fill(`M${x + 8} 13q3 32 0 66h5q3 -34 0 -66Z`, c[2]);
      b.fill(`M${x + 18} 13q3 32 0 66h4q3 -34 0 -66Z`, c[0]);
      b.line(`M${x + 2} 92V8H${x + 28}V92`, steel[1], 3);
      b.dot(x + 2, 94, 3.6, 3, ink);
      b.dot(x + 28, 94, 3.6, 3, ink);
    }
  },
  drip(b, p) {
    b.line("M50 90V8M34 14Q34 6 50 7T66 14", ink, 6.5);
    b.line("M50 90V8M34 14Q34 6 50 7T66 14", steel[1], 3.2);
    b.line("M50 84L28 94M50 84L72 94", ink, 7);
    b.line("M50 84L28 93M50 84L72 93", steel[1], 3.4);
    b.paint("M24 16h20v26q0 8 -10 9q-10 -1 -10 -9Z", "#eefcff", ink, 2);
    b.fill("M26 30h16v12q0 6 -8 7q-8 -1 -8 -7Z", p.cloth[0][1]);
    b.fill("M26 30h5v18q-5 -2 -5 -6Z", p.cloth[0][2]);
    b.line("M34 51Q34 74 50 66T62 44", "#9ab4c8", 2);
    slab(b, 55, 34, 19, 15, p.cloth[1], { r: 3, stroke: 1.6 });
  },
  scale(b, p) {
    slab(b, 20, 82, 60, 13, p.frame, { r: 4, stroke: 2 });
    slab(b, 44, 22, 12, 62, steel, { r: 2, stroke: 1.8 });
    slab(b, 22, 6, 56, 28, ["#c4dce4", "#ffffff", "#ffffff"], { r: 14, stroke: 2.2 });
    for (let i = 0; i < 7; i++) b.at(50, 32, -1.05 + i * 0.35, () => b.rect(-0.9, -22, 1.8, 5, ink));
    b.line("M50 31L60 14", "#ff7f94", 3);
    b.dot(50, 31, 3.4, 3.4, ink);
    b.fill("M42 86h16v5H42Z", p.cloth[0][1]);
  },
  candles(b, p) {
    slab(b, 12, 80, 76, 15, p.wood, { r: 5, stroke: 2 });
    for (const [x, h, w] of [[24, 34, 13], [42, 52, 14], [61, 26, 13], [78, 42, 12]]) candle(b, x, 81, h, w, 14);
    b.paint("M20 82q30 10 60 0v4q-30 10 -60 0Z", gold, ink, 1.4);
  },
  globe(b) {
    b.paint("M28 94Q50 84 72 94Z", brass[1], ink, 2);
    b.line("M50 88V74", ink, 8);
    b.line("M50 88V74", brass[1], 4.4);
    b.line("M50 74A35 35 0 0 1 22 18", ink, 8);
    b.line("M50 74A35 35 0 0 1 22 18", brass[1], 4.4);
    b.glow(52, 40, 38, "#8a6cf8", 0.5);
    b.form(b.ellipse(53, 39, 28, 28), "#2c2470", () => {
      b.dot(47, 33, 26, 26, "#4a3cb0");
      b.line("M34 26L48 34L58 24L70 38M48 34L46 52L62 56", "#ffe88c", 1.5);
      for (const [x, y, r] of [[34, 26, 2.6], [48, 34, 3.2], [58, 24, 2.4], [70, 38, 3], [46, 52, 2.4], [62, 56, 2.8]]) b.dot(x, y, r, r, "#fff6c4");
      b.dot(40, 20, 6, 3.4, "#9c8cf8");
    }, ink, 2);
  },
  cushions(b, p) {
    for (const [y, c, w] of [[72, 0, 78], [54, 1, 70], [37, 2, 60]]) {
      slab(b, 50 - w / 2, y, w, 23, p.cloth[c], { r: 11, stroke: 2 });
      b.line(`M${50 - w / 2 + 6} ${y + 12}h${w - 12}`, p.cloth[c][2], 1.8);
      for (const s of [-1, 1]) b.dot(50 + (s * w) / 2, y + 12, 3.4, 4, gold);
    }
    b.at(50, 30, 0, () => {
      b.dot(0, 0, 13, 8, ink);
      b.dot(0, -1, 11, 6, "#8a6cf8");
    });
  },
  printer(b, p) {
    slab(b, 8, 66, 84, 29, p.frame, { r: 2, stroke: 2 });
    for (const x of [14, 52]) slab(b, x, 72, 34, 18, p.wood, { r: 2, stroke: 1.4 });
    slab(b, 12, 32, 76, 34, ["#a9b4cc", "#e4eaf4", "#ffffff"], { r: 5, stroke: 2 });
    b.paint("M26 33V8h46v25Z", paper, ink, 1.8);
    b.rect(32, 13, 32, 5, ink);
    b.rect(32, 21, 14, 9, p.cloth[0][1]);
    for (const y of [21, 25]) b.rect(50, y, 14, 1.8, "#7c7a94");
    b.box(20, 48, 50, 10, 2, ink, null);
    b.paint("M26 52h38l4 14H22Z", paper, ink, 1.4);
    for (const [y, c] of [[40, "#6fcf86"], [47, "#ff7f3c"]]) b.dot(80, y, 2.6, 2.6, c);
  },
  papers(b, p) {
    for (const [x, n, w] of [[8, 5, 40], [50, 8, 42]])
      for (let i = 0; i < n; i++) slab(b, x + ((i * 5) % 6), 86 - i * 8, w, 10, i % 4 === 2 ? p.cloth[0] : i % 3 === 1 ? p.cloth[1] : ["#b8bcd4", "#f4f2ea", "#ffffff"], { r: 1, stroke: 1.6 });
    b.at(28, 53, 0, () => {
      b.paint("M-8 0v-16q0 -3 3 -3h11q3 0 3 3v16Z", p.cloth[0][1], ink, 1.8);
      b.oval(12, -9, 4, 4.6, null, ink, 2.4);
      b.line("M-2 -23q-4 -4 0 -8M4 -23q-4 -4 0 -8", paper, 1.8);
    });
  },
  armchair(b, p) {
    const c = p.cloth[1];
    b.line("M22 86v9M78 86v9", ink, 7);
    b.paint("M18 72V30Q18 6 50 6T82 30V72Z", c[1], ink, 2.2);
    b.fill("M58 7Q82 9 81 30V72H64Q74 36 58 7Z", c[0]);
    b.line("M26 34Q28 16 44 13", c[2], 3);
    for (const [x, y] of [[38, 28], [60, 28], [49, 42]]) b.dot(x, y, 2.6, 2.6, c[0]);
    b.at(50, 56, 0.1, () => {
      slab(b, -16, -14, 32, 28, p.cloth[2], { r: 7, stroke: 1.8 });
      blossom(b, 0, 0, 7, paper);
    });
    slab(b, 22, 66, 56, 20, c, { r: 7, stroke: 2 });
    for (const x of [6, 76]) slab(b, x, 46, 18, 42, c, { r: 9, stroke: 2 });
    b.at(84, 46, 0, () => books(b, -6, 0, 14, 13, p.cloth, false));
  },
  flats(b, p) {
    // Painted plywood, propped from behind.
    b.line("M22 94L36 54M80 94L68 54", ink, 6);
    b.line("M22 94L36 54M80 94L68 54", p.wood[2], 3);
    b.paint("M42 94V60h13v34Z", "#a8603c", ink, 2);
    b.paint("M48 6L68 32H60L76 52H64L80 72H16L32 52H20L36 32H28Z", "#4fae78", ink, 2.4);
    b.fill("M48 6L68 32H60L76 52H64L80 72H58Q60 34 48 6Z", "#2f8a68");
    b.line("M40 30h8M34 50h9M30 68h10", "#b4ec9c", 2.4);
    b.paint("M76 10l3.4 7.6l8 1l-6 5.6l1.6 8l-7 -4l-7 4l1.6 -8l-6 -5.6l8 -1Z", gold, ink, 1.8);
    b.line("M76 32V88", ink, 3);
    slab(b, 34, 88, 32, 7, p.wood, { r: 1, stroke: 1.8 });
  },
  rack(b, p) {
    b.line("M12 92V12H88V92", ink, 7.5);
    b.line("M12 92V12H88V92", steel[1], 3.8);
    [[25, 0, 58], [42, 1, 50], [59, 2, 62], [75, 0, 46]].forEach(([x, c, h], i) => {
      const t = p.cloth[c];
      b.line(`M${x} 12v7`, ink, 2);
      b.paint(`M${x - 6} 22Q${x} 16 ${x + 6} 22L${x + 11} ${22 + h}Q${x} ${27 + h} ${x - 11} ${22 + h}Z`, t[1], ink, 1.9);
      b.fill(`M${x + 1} 20l5 2l5 ${h}q-4 2 -7 2Z`, t[0]);
      if (i % 2) for (let v = 32; v < h + 14; v += 10) b.dot(x - 3, v, 2, 2, t[2]);
      else b.rect(x - 7, 40, 13, 4, gold);
    });
    for (const x of [12, 88]) {
      b.dot(x, 93, 5, 4, ink);
      b.dot(x, 93, 2, 1.6, gold);
    }
  },
  spotlight(b) {
    b.glow(26, 34, 25, "#ffe08a", 0.8);
    b.line("M50 44V84M50 80L24 94M50 80L76 94", ink, 8);
    b.line("M50 44V84M50 80L24 93M50 80L76 93", "#6a5a84", 4.2);
    b.at(50, 32, -0.34, () => {
      slab(b, -24, -18, 48, 36, blackwood, { r: 7, stroke: 2.2 });
      for (const x of [2, 9, 16]) b.rect(x, -12, 3, 24, blackwood[0]);
      b.paint("M-24 -19L-36 -26V26L-24 19Z", brass[1], ink, 2);
      b.dot(-33, 0, 6, 23, ink);
      b.dot(-34, 0, 4.6, 20.6, "#fff6c4");
      b.dot(-35, -4, 2.6, 11, "#ffffff");
    });
    b.dot(50, 44, 4.6, 4.6, gold);
  },
};

export const STANDS = {
  easel: [1.1, 1.36],
  boxes: [1.5, 1.6],
  andon: [0.86, 1.5],
  palm: [1.42, 1.86],
  cart: [1.56, 1.66],
  settee: [1.9, 1.34],
  ticketMachine: [1.24, 1.62],
  clinicBed: [1.94, 1.36],
  privacy: [1.62, 1.72],
  drip: [1.02, 1.82],
  scale: [1, 1.5],
  candles: [1.34, 1.42],
  globe: [1.2, 1.5],
  cushions: [1.3, 1.24],
  printer: [1.5, 1.6],
  papers: [1.5, 1.24],
  armchair: [1.56, 1.56],
  flats: [1.6, 1.92],
  rack: [1.6, 1.62],
  spotlight: [1.36, 1.72],
};

export function stand(b, name, place, variant = 0) {
  if (!painters[name]) return false;
  painters[name](b, place, variant);
  return true;
}
