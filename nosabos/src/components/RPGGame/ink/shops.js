import {
  block,
  blossom,
  blackwood,
  brass,
  gold,
  ink,
  jade,
  paper,
  rouge,
} from "./studio";

function roof(b, x, y, w, d) {
  const { style: s, fill, paint, rect, line } = b;
  const a = w * 0.12;
  const shape = `M${x} ${y + d - 3}q${a * 0.55} 1 ${a} -${d - 3}h${w - 2 * a}q${a * 0.45} ${d - 2} ${a} ${d - 3}v4 q-${w / 2} 8 -${w} 0Z`;
  b.form(shape, s.roof[1], () => {
    fill(`M${x} ${y}h${w}v${d + 8}H${x + w * 0.49}Z`, s.roof[0]);
    for (let j = 1; j < 22; j++) {
      const u = x + a + ((w - 2 * a) * j) / 22;
      const path = `M${u} ${y} Q${u} ${y + d * 0.8} ${x + (w * j) / 22} ${y + d + 3}`;
      line(path, ink, 1.45);
      b.ctx.save();
      b.ctx.translate(-0.8, 0);
      line(path, s.roof[2], 0.72);
      b.ctx.restore();
    }
    for (let j = 1; j < 4; j++)
      line(
        `M${x} ${y + (j * d) / 4 - 1}q${w / 2} ${j * 1.8} ${w} 0`,
        s.roof[0],
        1.1,
      );
    rect(x, y, w, 3, s.roof[2]);
  });
  line(`M${x} ${y + d - 2}q${w / 2} 9 ${w} 0`, ink, 2.6);
  line(`M${x} ${y + d - 3}q${w / 2} 9 ${w} 0`, s.roof[2], 0.95);
  paint(`M${x + a - 3} ${y + 1}v-3h${w - 2 * a + 6}v3Z`, s.roof[2], ink, 0.9);
}

export function lantern(b, x, y, r) {
  b.at(
    x,
    y,
    0,
    () => {
      b.glow(0, 1, 22, "#ff8425", b.style.night ? 0.98 : 0.3);
      b.box(-6, -9, 12, 18, 5, "#ff4435", ink, 1.1);
      b.box(-5, -8, 8, 16, 4, "#ff9d3c", null);
      b.box(-4, -7, 4, 12, 2, "#ffeb89", null);
      for (let i = -6; i <= 6; i += 3)
        b.line(`M-5 ${i}q5 1.6 10 0`, "#a81c416e", 0.7);
      for (let i of [-9, 8]) b.rect(-3.5, i, 7, 2, ink);
      b.rect(-0.55, 10, 1.1, 3, gold);
      b.fill("M-1 13h2l1.3 6h-4.6Z", "#ff5942");
    },
    r / 6,
  );
}

export function facade(b, variant) {
  const { rect, style: s, fill, line } = b;
  const banner = [rouge, jade, ["#351e4e", "#504087", "#b997de"]][variant % 3];
  block(b, 8, 25, 84, 66, 7, s.wall);
  rect(8, 28, 84, 8, s.wood[0]);
  rect(8, 86, 84, 9, s.wood[0]);
  block(b, 4, 92, 92, 4, 3, s.stone);
  for (const x of [11, 37, 61]) {
    const w = x === 37 ? 24 : 26;
    block(b, x, 29, w, 22, 1, s.wood, 0.75);
    rect(x + 2, 32, w - 4, 17, s.night ? "#ff9954" : "#774660");
    rect(x + 2, 34, w - 4, 11, s.night ? "#ffdd6c" : "#ed9e63");
    for (let i = 4; i < w - 2; i += 4) rect(x + i, 31, 1, 18, s.wood[0]);
    rect(x, 39, w, 1, s.wood[0]);
  }
  fill("M9 31 L91 27 V51 H73 L55 40 H9Z", ink + "78");
  for (let j = 0; j < 18; j++) rect(11 + j * 4.5, 45, 1, 10, s.wood[0]);
  block(b, 7, 44, 86, 2, 1, s.wood, 0.65);
  for (const x of [9, 32, 66, 86]) block(b, x, 52, 4, 39, 1, s.wood, 0.55);
  for (const x of [14, 69]) {
    rect(x, 65, 16, 22, s.night ? "#ffa342" : "#6a4756");
    for (let j = 0; j < 6; j++) rect(x + j * 3, 65, 1, 23, ink);
    rect(x, 76, 16, 1.3, ink);
  }
  rect(37, 64, 28, 30, ink);
  for (let j = 0; j < 9; j++) rect(38 + j * 3, 64, 1.6, 30, s.wood[1]);
  for (let j = 0; j < 4; j++) {
    const x = 30 + j * 10;
    b.paint(`M${x} 57h10v17l-9 1Z`, banner[1], ink, 0.75);
    rect(x + 1, 59, 9, 7, banner[0]);
    rect(x + 2, 72, 7, 0.8, banner[2]);
  }
  blossom(b, 50, 68, 5, paper);
  roof(b, 3, 5 + (variant % 3) * 2, 94, 23 - (variant % 3) * 2);
  roof(b, 1, 50, 98, 10);
  for (const x of [17, 80]) lantern(b, x, 69, 4.5);
  if (s.night) b.glow(48, 69, 44, "#ff9634", 0.33);
  line("M6 96H94", paper, 1.2);
}

export function produce(b, x, y, scale, kind) {
  b.at(
    x,
    y,
    0,
    () => {
      block(b, -16, -6, 32, 8, 7, b.style.wood, 0.8);
      for (let k = 0; k < 3; k++) {
        for (let j = 0; j < 4; j++) {
          const u = -12 + j * 7.8 + b.rand(-0.7, 0.7),
            v = -9 + k * 4.3;
          const [dark, light] = [
            ["#b82638", "#ff5031"],
            ["#e97714", "#ffcd37"],
            ["#2c7b52", "#acd935"],
            ["#533171", "#c278dc"],
          ][kind % 4];
          b.cel(u, v, 4.1, 4.3, light, dark, "#522343");
          b.dot(u - 1.4, v - 1.45, 1.2, 1.1, paper);
          b.fill(`M${u} ${v - 3} q0 -3 4 -3 q-1 3 -4 3`, "#296441");
        }
      }
      block(b, -17, 2, 34, 4, 1, b.style.wood, 0.75);
      b.rect(-4, 1, 9, 5, paper);
      b.rect(-2, 3, 5, 0.84, ink);
    },
    scale,
  );
}

export function stall(b, variant) {
  const { style: s, rect, fill, form, line, paint } = b;
  const fabric = variant % 2 ? jade : rouge;
  for (const x of [8, 87]) block(b, x, 12, 5, 82, 3, s.wood);
  rect(13, 25, 74, 29, ink);
  rect(15, 29, 70, 16, "#6e2937");
  for (let i = 0; i < 6; i++) {
    rect(18 + i * 11, 34, 9, 13, [s.wood[1], "#b35c39", "#694246"][i % 3]);
    rect(18 + i * 11, 34, 9, 2, "#ebac57");
  }
  block(b, 6, 57, 88, 31, 8, s.wood);
  for (let j = 0; j < 14; j++) rect(8 + j * 6, 68, 1, 25, s.wood[0]);
  block(b, 4, 55, 92, 5, 11, s.wood);
  block(b, 7, 88, 86, 4, 2, s.wood);
  paint("M17 69 L83 69 81 89 Q44 95 18 89 Z", fabric[1]);
  fill("M18 70 H82 L81 88 65 89 54 80 19 78Z", fabric[0]);
  line("M19 86Q49 92 79 86", gold, 1);
  blossom(b, 50, 80, 8, paper);
  for (let j = 0; j < 3; j++) produce(b, 21 + j * 29, 58, 0.86, j + variant);
  for (let j = 0; j < 7; j++) {
    const x = 2 + (j * 96) / 7,
      top = 13 + (j * 74) / 7;
    const shade = j % 2 ? ["#c9795e", "#fff2c5", "#fffde1"] : fabric;
    form(
      `M${top} 6 h10.7 L${x + 13.85} 27v8 q-6.7 5 -13.85 0v-8Z`,
      shade[1],
      () => {
        fill(`M${x} 25 l16 1v13h-16Z`, shade[0]);
        fill(`M${top + 1} 7h9L${x + 7} 14 ${x + 1} 21Z`, shade[2]);
        rect(x, 29, 14, 0.7, shade[2]);
      },
      ink,
      0.7,
    );
  }
  block(b, 10, 3, 80, 2, 2, s.wood, 0.8);
  block(b, 35, 10, 30, 12, 2, blackwood, 1);
  line("M37 13H62M37 22H62", gold, 0.75);
  blossom(b, 50, 17.5, 5, gold);
  for (const x of [40, 56]) rect(x, 17, 4, 1, paper);
  for (const x of [10, 90]) lantern(b, x, 40, 4.9);
  if (s.night) b.glow(50, 49, 43, "#ffbc4e", 0.48);
}

export function rail(b, festive) {
  const { style: s, rect, line } = b;
  for (const x of [4, 28, 52, 76]) block(b, x, 53, 4, 40, 2, s.wood, 0.6);
  for (const y of [48, 73, 92]) {
    rect(0, y, 100, 6, s.wood[0]);
    rect(0, y, 100, 3, s.wood[1]);
    rect(0, y, 100, 0.85, s.wood[2]);
  }
  block(b, 47, 33, 9, 61, 2, s.wood, 0.7);
  block(b, 45, 31, 13, 6, 3, blackwood, 0.7);
  block(b, 46, 29, 11, 3, 1, brass, 0.6);
  if (!festive) return;
  line("M0 24 Q25 29 51 6Q79 28 100 24", ink, 1);
  line("M51 6 V38", ink, 1.8);
  for (const [x, y] of [
    [9, 30],
    [34, 25],
    [67, 25],
    [92, 30],
  ])
    lantern(b, x, y, 4.9);
}

export function festivalGate(b) {
  const { rect, line } = b;
  for (const x of [19, 72]) {
    block(b, x, 18, 9, 75, 2, rouge);
    block(b, x - 1, 79, 11, 15, 1, blackwood);
    block(b, x - 4, 91, 17, 5, 3, b.style.stone);
    rect(x + 1, 78, 8, 1.5, gold);
    block(b, x - 3, 17, 15, 8, 3, rouge);
  }
  block(b, 9, 32, 82, 5, 2, rouge);
  b.paint("M3 8 Q50 21 97 8 L91 20 Q52 27 9 20Z", rouge[1]);
  b.paint("M1 4Q50 16 99 4L97 10Q50 22 3 10Z", blackwood[1]);
  line("M5 10Q50 21 95 10", gold, 1);
  block(b, 43, 18, 14, 18, 1, brass);
  rect(45, 20, 10, 15, ink);
  blossom(b, 50, 27, 4, gold);
  line("M24 39Q48 62 76 39", gold, 1);
  for (let j = 0; j < 5; j++) {
    const x = 30 + j * 10;
    lantern(b, x, 52 + 6 * Math.sin(j * 0.78), 4.3);
  }
}

export function station(b) {
  const { style: s, rect, line, fill, box } = b;
  block(b, 6, 16, 88, 72, 11, s.wall);
  block(b, 4, 90, 92, 6, 3, s.stone);
  rect(6, 34, 88, 15, s.wood[1]);
  for (let j = 0; j < 5; j++) {
    const x = 10 + j * 16;
    rect(x, 36, 14, 11, ink);
    rect(x + 1, 37, 11, 8, "#6fdcf7");
    fill(`M${x + 1} 37h8l-7 8Z`, paper);
    block(b, x, 59, 15, 30, 2, blackwood, 0.75);
    rect(x + 1, 64, 12, 20, s.roof[1]);
    rect(x + 1, 65, 5, 17, s.roof[2]);
    rect(x + 1, 67, 11, 1.2, ink);
    rect(x + 1, 79, 11, 1.2, ink);
  }
  block(b, 1, 48, 98, 5, 9, jade);
  block(b, 1, 21, 98, 6, 8, s.roof);
  box(35, 7, 30, 30, 14, s.wood[1]);
  b.oval(50, 22, 12, 12, paper, ink, 1.45);
  line("M49 13V22L57 24", ink, 1.8);
  for (let j = 0; j < 4; j++)
    b.at(50, 22, j * 1.571, () => rect(-0.7, 9, 1.4, 2, ink));
  for (const x of [4, 86]) block(b, x, 31, 8, 58, 2, s.stone, 0.86);
}
