import { block, blossom, brass, gold, ink, paper, rouge } from "./studio";
import { books, candle, slab } from "./walls";

// What is laid out on a table or counter. The top runs from y 26 at the back
// to y 51 at the front edge, x 2 to 98; the runner covers x 18 to 48.
export function cup(b, x, y, r, tone = [ "#b9a5b8", paper, "#ffffff"]) {
  b.at(x, y, 0, () => {
    b.oval(0, 3, 11, 5, tone[2], ink, 1);
    b.oval(6, -4, 4, 4, null, ink, 3);
    b.oval(6, -4, 4, 4, null, tone[1], 1.5);
    b.paint("M-7 -8H7Q7 5 0 4Q-7 4 -7 -8", tone[1], ink, 1);
    b.fill("M6 -7H3Q3 3 -3 3Q6 6 6 -7", tone[0]);
    b.oval(0, -8, 7, 3.5, "#7d3132", tone[1], 1.4);
    b.line("M-4 -8Q0 -10 3 -8", "#eaa066", 1);
    b.line("M-3 -16Q-6 -20 -2 -24 M2 -17Q6 -22 3 -26", paper + "c6", 1.3);
  }, r / 10);
}

const settings = {
  coffee(b, p, counter) {
    if (counter) {
      // Espresso machine beside a cake under glass.
      slab(b, 54, 4, 38, 32, ["#7a8fb0", "#e4eef4", "#ffffff"], { r: 4, stroke: 1.6 });
      b.rect(56, 11, 34, 6, p.cloth[0][1]);
      b.dot(62, 14, 1.8, 1.8, gold);
      b.dot(84, 14, 1.8, 1.8, paper);
      b.box(59, 20, 28, 14, 1, "#2c3a4a", ink, 1.2);
      b.line("M68 20v4M78 20v4", "#e4eef4", 3);
      b.paint("M64 34v-7h8v7ZM74 34v-7h8v7Z", paper, ink, 1);
      slab(b, 54, 35, 38, 6, p.wood, { r: 1, stroke: 1.3 });
      b.oval(30, 40, 18, 5.6, paper, ink, 1.4);
      b.paint("M18 38v-9q12 -6 24 0v9Q30 43 18 38Z", "#ff9fb0", ink, 1.3);
      b.fill("M18 38v-4q12 5 24 0v4Q30 43 18 38Z", "#ffe8c4");
      for (const x of [23, 30, 37]) b.dot(x, 26.6, 2.4, 2.4, "#e8344a");
      b.paint("M12 39V26Q14 8 30 8T48 26V39", "#d8f6fc55", ink, 1.4);
      b.line("M17 34V26Q19 15 27 13", "#ffffff", 2);
      b.dot(30, 6.6, 3, 2.6, p.cloth[0][1]);
      return;
    }
    b.oval(32, 40, 16, 6.4, paper, ink, 1.3);
    b.paint("M18 38Q20 24 33 24T47 37Q41 41 38 35Q33 31 28 36Q24 42 18 38Z", "#f0a04c", ink, 1.4);
    b.line("M24 30l4 5M31 26l1 6M39 28l-2 5", "#b85c34", 1.6);
    cup(b, 68, 42, 12, p.cloth[1]);
    b.paint("M82 36v-9h8v9Z", "#d8f6fc", ink, 1.1);
    b.line("M86 27v-9", "#3a9a74", 1.8);
    blossom(b, 86, 16, 6, "#ff7f9c");
  },
  tea(b, p) {
    b.oval(66, 41, 24, 8, p.wood[0], ink, 1.4);
    b.oval(66, 39.4, 22, 6.6, p.wood[2], null);
    b.at(64, 38, 0, () => {
      b.line("M-10 -9Q-12 -24 0 -24T10 -9", ink, 4);
      b.line("M-10 -9Q-12 -24 0 -24T10 -9", brass[1], 2);
      b.paint("M11 -6Q18 -8 19 -14l3 1Q21 -1 11 0Z", p.cloth[0][1], ink, 1.3);
      b.paint("M-12 -4Q-12 -14 0 -14T12 -4T0 4T-12 -4Z", p.cloth[0][1], ink, 1.5);
      b.fill("M3 -13.6Q12 -12 12 -4Q11 4 0 4Q8 -3 3 -13.6Z", p.cloth[0][0]);
      b.line("M-8 -7Q-7 -11 -3 -12", p.cloth[0][2], 1.8);
      b.dot(0, -15, 2.4, 2, ink);
    });
    for (const [x, y] of [[24, 40], [37, 44]]) {
      b.paint(`M${x - 5.4} ${y - 8}h10.8l-1.4 8q-4 2 -8 0Z`, p.cloth[2][1], ink, 1.2);
      b.oval(x, y - 8, 5.4, 2.2, "#b8d870", ink, 1);
    }
  },
  bell(b, p) {
    b.at(32, 42, 0, () => {
      b.oval(0, 0, 14, 4.6, "#a3602c", ink, 1.4);
      b.paint("M-11 -2Q-11 -16 0 -16T11 -2Q0 3 -11 -2Z", gold, ink, 1.5);
      b.fill("M3 -15.6Q11 -14 11 -2Q7 0 2 0.6Q8 -7 3 -15.6Z", "#d98a2b");
      b.line("M-7 -5Q-7 -11 -3 -13", "#fff8c4", 2);
      b.dot(0, -18, 2.6, 2.2, ink);
    });
    b.paint("M54 45l3 -14q10 -4 18 0q8 -4 18 0l3 14q-11 -4 -21 0q-10 -4 -21 0Z", paper, ink, 1.4);
    b.line("M75 31v14M61 35h9M60 39h10M81 35h9M81 39h7", "#8a7a94", 1.3);
    b.line("M88 40L96 18", ink, 3.4);
    b.line("M88 40L96 18", p.cloth[0][1], 1.8);
  },
  tickets(b, p) {
    slab(b, 54, 14, 36, 27, p.cloth[2], { r: 4, stroke: 1.6 });
    b.box(59, 18, 26, 12, 2, "#1a2c50", ink, 1.2);
    for (const [y, c] of [[21, gold], [25, "#8ef0c4"]]) b.rect(62, y, 17, 2, c);
    for (let i = 0; i < 5; i++) b.dot(61 + i * 5.6, 35, 1.7, 1.7, i === 4 ? "#ff7a5c" : paper);
    for (const [x, y, r, c] of [[24, 34, -0.2, p.cloth[1][1]], [34, 40, 0.14, p.cloth[0][1]]])
      b.at(x, y, r, () => {
        b.paint("M-11 -5h22v3.4q-2.6 1.6 0 3.2V5h-22V1.6q2.6 -1.6 0 -3.2Z", paper, ink, 1.2);
        b.rect(-7, -3, 6, 6, c);
        b.rect(1, -2, 7, 1.4, ink);
        b.rect(1, 1, 5, 1.4, ink);
      });
  },
  firstAid(b, p) {
    b.box(61, 9, 14, 8, 3, null, ink, 3);
    slab(b, 50, 14, 38, 27, p.cloth[0], { r: 4, stroke: 1.6 });
    b.oval(69, 28, 9.4, 9.4, paper, ink, 1.1);
    b.fill("M66.6 22h4.8v3.6H75v4.8h-3.6V34h-4.8v-3.6H63v-4.8h3.6Z", "#f45b6e");
    b.at(32, 37, -0.1, () => {
      b.box(-9, -12, 18, 22, 1.4, p.wood[0], ink, 1.3);
      b.rect(-6.6, -9, 13.2, 17, paper);
      b.line("M-4 -4h8M-4 0h8M-4 4h5", "#6a86c8", 1.4);
      b.box(-4, -14, 8, 4, 1, "#7a8fb0", ink, 1);
    });
  },
  crystal(b) {
    block(b, 39, 31, 31, 9, 6, brass);
    b.glow(54, 23, 22, "#cc89fb", 0.65);
    b.form(b.ellipse(54, 21, 18, 18.6), "#4a34b8", () => {
      b.dot(50, 16, 17, 17, "#7c5cf0");
      b.dot(47, 12, 11, 11, "#a894ff");
      b.fill("M36 27Q48 18 58 25T74 22V42H36Z", "#e070c8");
      b.fill("M36 32Q50 24 60 30T74 28V42H36Z", "#ffb0d8");
      b.dot(46, 10, 4.4, 5.4, "#ffffff");
      b.dot(44, 18, 1.8, 2, paper);
      b.fill("M61 9L63 15L69 17L63 19L61 25L59 19L53 17L59 15Z", "#fff6c4");
    }, ink, 1.9);
    for (const x of [24, 85]) candle(b, x, 41, x < 50 ? 15 : 11, 7, 14);
    for (const [x, y, r] of [[88, 46, 0.3], [30, 45, -0.24]])
      b.at(x, y, r, () => {
        b.box(-4.6, -5.6, 9.2, 11, 1, "#5444b8", ink, 1.1);
        b.fill("M0 -3l3 3l-3 3l-3 -3Z", gold);
      });
  },
  books(b, p) {
    for (let i = 0; i < 3; i++) slab(b, 48 + i * 3, 33 - i * 8, 36 - i * 4, 9, p.cloth[i], { r: 1, stroke: 1.4 });
    for (let i = 0; i < 3; i++) b.rect(51 + i * 3, 36 - i * 8, 27 - i * 4, 1.8, paper);
    b.paint("M8 45l3 -13q9 -4 14 0q6 -4 15 0l3 13q-10 -4 -18 0q-8 -4 -17 0Z", paper, ink, 1.4);
    b.line("M25 32v13M14 36h7M13 40h8M30 36h7M30 40h8", "#8a7a94", 1.2);
    cup(b, 90, 44, 8, p.cloth[1]);
  },
  masks(b, p) {
    b.paint("M52 42l4 -20l9 9l8 -15l8 15l9 -9l4 20Q74 47 52 42Z", gold, ink, 1.6);
    b.fill("M78 43l3 -12l9 -9l4 20q-6 2 -16 1Z", "#d98a2b");
    for (const [x, y] of [[56, 21], [73, 15], [90, 21]]) b.dot(x, y, 2.6, 2.6, rouge[1]);
    b.at(32, 31, -0.12, () => {
      b.paint("M-13 -12Q0 -7 13 -12Q15 7 0 15Q-15 7 -13 -12Z", paper, ink, 1.6);
      b.fill("M4 -9Q9 -10 12 -11Q14 6 1 14Q8 3 4 -9Z", "#d8c4d8");
      b.line("M-8 -3q3 -3 6 0M3 -3q3 -3 6 0", ink, 1.8);
      b.paint("M-6 3H6Q4 10 0 10Q-4 10 -6 3Z", p.cloth[0][0], ink, 1);
    });
  },
  papers(b, p) {
    b.at(66, 38, 0.1, () => {
      b.box(-19, -12, 38, 20, 1, paper, ink, 1.4);
      b.rect(-15, -9, 30, 4, ink);
      b.rect(-15, -2, 11, 7, p.cloth[0][1]);
      for (const y of [-2, 1, 4]) b.rect(0, y, 14, 1.4, "#8a8fae");
    });
    b.at(30, 40, 0, () => books(b, -10, 0, 22, 18, p.cloth, false));
  },
};

export function layTable(b, place, counter) {
  (settings[place.table] ?? settings.coffee)(b, place, counter);
}
