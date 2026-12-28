import {
  blackwood,
  block,
  blossom,
  brass,
  ink,
  jade,
  rouge,
  paper,
  gold,
} from "./studio";
import { lantern } from "./shops";
import { cup, layTable } from "./tables";
const porcelain = ["#6a739e", "#b7dede", "#fff7df"];
const plum = ["#4c2449", "#913054", "#ff6b6b"];

function windowBay(b, frame) {
  const { style: s, rect, fill, grad, box, dot, line, glow } = b;
  block(b, 5, 6, 90, 84, 4, s.wood);
  box(9, 12, 82, 73, 1, grad(0, 12, 0, 72, ...s.sky));
  dot(58, 44, 14, 14, paper);
  fill("M10 69L24 46L30 47L37 38L53 60L76 36L90 49V84H10Z", s.far[1]);
  fill("M10 75L24 56L34 62L48 50L64 68L86 54L90 65V84H10Z", s.far[2]);
  for (let i = 0; i < 14; i++) {
    const x = 10 + i * 5.6,
      h = b.rand(9, 22);
    rect(x, 84 - h, 6, h, s.far[3]);
    rect(x + 2, 87 - h, 1.8, 3, gold);
  }
  if (frame) return;
  for (const x of [25, 49, 73]) rect(x, 12, 3, 73, s.wood[0]);
  for (const y of [28, 65]) rect(9, y, 82, 3, s.wood[0]);
  fill("M34 12H45L17 82H9V72Z M49 12H53L25 82H21Z", "#ffffff5c");
  for (const flip of [-1, 1])
    b.at(
      50,
      0,
      0,
      () => {
        const c = s.night ? plum : s.theme === "market" ? rouge : jade;
        b.paint("M48 8H18Q20 32 33 57L25 86H48Z", c[1]);
        fill("M48 8H39L38 48L30 18L32 44L25 22L34 59L31 85H48Z", c[0]);
        line("M23 13L34 49 M35 64L32 80", c[2], 1.8);
        block(b, 32, 53, 16, 4, 2, brass, 0.9);
      },
      flip,
      1,
    );
  block(b, 0, 4, 100, 4, 3, s.wood);
  block(b, 0, 85, 100, 7, 4, s.wood);
  glow(54, 45, 51, s.glow, 0.67);
}
function bookcase(b, books) {
  const { style: s, rect, pick, rand, box, fill } = b;
  block(b, 5, 4, 90, 84, 9, s.wood);
  rect(12, 17, 76, 73, ink);
  for (let j = 0; j < 3; j++) {
    const y = 38 + 24 * j;
    for (let x = 14; x < 82; ) {
      const h = rand(11, 20),
        w = books ? rand(4, 9) : 10;
      const c = pick(s.place?.cloth ?? [rouge, jade, brass, plum, porcelain, s.wood]);
      if (books) {
        rect(x, y - h, w - 1, h, c[1]);
        rect(x + 1, y - h + 1, w - 3, 1.2, c[2]);
        rect(x + 1, y - 5, w - 3, 1, paper);
        rect(x, y - h, 1, h, c[0]);
      } else {
        box(x, y - h + 3, w - 1, h - 3, 2, c[1], c[0], 0.7);
        rect(x + 1, y - h + 1, w - 3, 3, c[2]);
        rect(x, y - 8, w - 1, 5, paper);
        rect(x + 3, y - 7, 3, 3, c[1]);
        rect(x + 1, y - h + 5, 1.5, h * 0.45, c[2]);
      }
      x += w;
    }
    fill(`M12 ${y - 20}h76v17l-16 -12h-60Z`, ink + "55");
    block(b, 9, y, 82, 3, 2, s.wood, 0.7);
  }
  block(b, 3, 4, 94, 6, 6, s.wood);
  block(b, 4, 91, 92, 5, 2, s.wood);
}

function table(b, kind, v) {
  const { style: s, rect, fill, box, line, oval } = b;
  const counter = kind === "counter",
    desk = kind === "desk";
  for (const x of [12, 76]) block(b, x, 40, 11, 50, 6, s.wood);
  if (counter || desk) {
    block(b, 8, 39, 84, 45, 6, s.wood);
    for (const x of [14, 52]) {
      block(b, x, 56, 33, 21, 3, s.wood, 0.8);
      rect(x + 3, 60, 27, 15, s.wood[0]);
      rect(x + 5, 63, 23, 11, s.wood[1]);
      rect(x + 11, 62, 11, 3, gold);
    }
    block(b, 7, 81, 86, 4, 3, s.wood);
  }
  block(b, 2, 26, 96, 8, 25, s.wood, 1.65);
  if (!desk) {
    const cloth = (s.place?.cloth ?? [jade, rouge, plum])[v % 3];
    b.paint("M22 26H50L46 51V77L31 87L16 77V51Z", cloth[1], ink, 1.1);
    fill("M22 26H50L46 51H16Z", cloth[2]);
    fill("M16 51H46V73L29 61H16Z", cloth[0]);
    line("M18 73L31 82L44 73", gold, 1.65);
    blossom(b, 31, 67, 7, paper);
  }
  if (desk) {
    block(b, 34, 29, 26, 7, 6, blackwood);
    screen(b, 24, 4, 53, 29);
    block(b, 26, 38, 42, 2, 9, porcelain, 0.8);
    for (let j = 0; j < 3; j++) line(`M31 ${41 + j * 2}h33`, ink, 0.7);
    cup(b, 80, 44, 8);
  } else if (s.place) {
    layTable(b, s.place, counter);
  } else {
    oval(34, 40, 17, 7, paper, ink, 1.3);
    for (let j = 0; j < 3; j++) {
      b.cel(26 + 8 * j, 37 - (j % 2) * 6, 6, 5.6, gold, "#c65432", ink);
      line(`M${23 + j * 8} ${36 - (j % 2) * 6}l4 -3`, paper, 1.35);
    }
    cup(b, 66, 41, 11);
    if (counter) {
      box(75, 9, 16, 22, 3, jade[1]);
      block(b, 74, 7, 18, 4, 2, brass, 0.8);
      rect(77, 16, 11, 8, paper);
      blossom(b, 82, 20, 3, rouge[1]);
    }
  }
}

function screen(b, x, y, w, h) {
  b.box(x, y, w, h, 3, blackwood[1]);
  b.box(
    x + 3,
    y + 3,
    w - 6,
    h - 7,
    2,
    b.grad(0, y, 0, y + h, "#202050", "#2a9cbb"),
    null,
  );
  b.fill(
    `M${x + 4} ${y + 3}h${w * 0.56}l-${w * 0.25} ${h - 7}h-${w * 0.31}Z`,
    "#91efffb0",
  );
  b.rect(x + w - 9, y + h - 3, 4, 1.6, "#71ffc4");
}
function appliance(b, type) {
  const { style: s, rect, box, oval, line } = b;
  const fridge = type === "fridge",
    stove = type === "stove";
  const c = s.theme === "market" && !stove ? (s.place?.cloth[1] ?? jade) : porcelain;
  block(b, 9, 83, 82, 9, 6, blackwood);
  block(b, 6, 4, 88, 78, 12, c, 1.8);
  block(b, 8, 6, 84, 25, 8, c);
  line("M7 41H93", ink, 2);
  if (stove) {
    for (const x of [30, 70]) {
      oval(x, 15, 15, 6, ink, c[1], 1);
      oval(x, 15, 9, 3, "#f5672d", c[1], 1);
      oval(x, 15, 5, 2, ink, null);
    }
    for (let j = 0; j < 5; j++)
      b.cel(19 + j * 15, 30, 5, 4, j ? porcelain[2] : rouge[2], ink);
    screen(b, 16, 49, 68, 35);
    rect(20, 47, 60, 4, porcelain[2]);
    line("M19 51H81", ink, 1.5);
  } else {
    if (fridge) {
      for (const y of [21, 46]) block(b, 16, y, 7, 12, 2, porcelain);
      b.at(63, 28, 0.16, () => {
        box(-11, -5, 21, 12, 1, paper, ink, 0.65);
        rect(-7, -1, 11, 0.7, ink);
        rect(-7, 2, 8, 0.7, ink);
        b.dot(0, -5, 2.5, 2, rouge[1]);
      });
      blossom(b, 73, 54, 7, gold);
    } else {
      screen(b, 12, 14, 76, 22);
      rect(27, 44, 46, 5, ink);
      for (let j = 0; j < 3; j++)
        b.cel(30 + 19 * j, 67, 10, 13, [rouge[2], plum[2], paper][j], c[0]);
    }
    line("M10 42V87H56", paper, 1.5);
  }
}

function register(b) {
  const { rect, line, box } = b;
  block(b, 5, 65, 90, 23, 8, blackwood, 2);
  block(b, 9, 68, 82, 12, 4, rouge, 1.5);
  rect(24, 76, 52, 4, ink);
  rect(36, 75, 28, 2, gold);
  block(b, 12, 34, 76, 27, 6, rouge);
  block(b, 20, 14, 60, 22, 4, brass, 1.5);
  screen(b, 24, 19, 52, 17);
  b.ctx.setLineDash([3, 2]);
  line("M49 27H68", paper, 3);
  b.ctx.setLineDash([]);
  box(21, 44, 58, 22, 3, blackwood[1], ink, 1.5);
  for (let row = 0; row < 3; row++)
    for (let j = 0; j < 7; j++)
      rect(24 + 7.6 * j, 47 + 6 * row, 5, 4, j > 4 ? gold : paper);
  rect(31, 2, 31, 14, paper);
  rect(33, 9, 26, 1, ink);
  rect(33, 6, 17, 1, ink);
  line("M30 16H63", ink, 2);
}

function party(b, type) {
  const { dot, oval, line, rect, box } = b;
  if (type === "speaker") {
    block(b, 10, 4, 80, 84, 8, blackwood, 2);
    for (const [y, r] of [
      [30, 13],
      [67, 20],
    ]) {
      oval(50, y, r + 3, r + 3, ink, brass[1], 1.6);
      oval(50, y, r, r, "#433762", "#8a6492", 1.65);
      oval(50, y, r * 0.6, r * 0.6, ink, "#191634");
      b.fill(
        `M${50 - r * 0.48} ${y}q1 -${r * 0.6} ${r * 0.7} -${r * 0.45}Z`,
        "#9982b5",
      );
    }
    for (const x of [17, 83])
      for (const y of [18, 89]) dot(x, y, 1.8, 1.6, brass[1]);
  } else {
    for (const [x, y, c] of [
      [24, 33, rouge],
      [76, 31, jade],
      [51, 20, brass],
      [40, 48, plum],
      [65, 45, rouge],
    ]) {
      line(`M${x} ${y}Q${x} 68 52 80`, ink, 1);
      b.form(
        `M${x} ${y + 18}c-28 -11 -20 -35 0 -35c20 0 28 24 0 35Z`,
        c[1],
        () => {
          dot(x - 4, y - 5, 15, 17, c[2]);
          dot(x - 8, y - 8, 4, 3, paper);
          oval(x + 2, y + 1, 8, 7, null, c[1], 0.95);
        },
      );
      b.fill(`M${x} ${y + 16}l-3 5h6Z`, ink);
    }
    box(38, 79, 28, 18, 1, rouge[1]);
    block(b, 36, 76, 32, 5, 2, rouge);
    rect(49, 77, 6, 19, gold);
    b.paint("M52 76 Q29 75 40 69 Q47 68 52 76Q65 61 66 73Q63 76 52 76", gold);
  }
}
function fountain(b) {
  const { dot, oval, line, style: s, fill } = b;
  const ring = (x, y, w, h) => {
    oval(x, y + 5, w, h, s.stone[0], ink, 1.6);
    oval(x, y, w, h, s.stone[2], ink, 1.45);
    oval(x, y, w * 0.87, h * 0.79, "#2098ba", s.stone[0], 1.1);
    oval(x, y + 1, w * 0.8, h * 0.62, "#56e0db", null);
  };
  ring(50, 72, 47, 20);
  block(b, 39, 43, 22, 24, 6, s.stone);
  ring(50, 41, 27, 10);
  block(b, 44, 22, 12, 14, 4, s.stone);
  b.cel(50, 21, 7, 8, gold, rouge[1]);
  for (const d of [-1, 1]) {
    const x = 50 + d * 24;
    const arch = `M50 15q${d * 17} -23 ${d * 18} 25M${x} 43 q${12 * d} 4 ${8 * d} 30`;
    line(arch, "#3babab", 5.6);
    line(arch, "#89fff3", 4);
    line(arch, paper, 1.45);
    const dx = x + d * 8;
    oval(dx, 74, 9, 3, null, paper, 1.24);
    for (let i = 0; i < 6; i++)
      dot(dx + b.rand(-6, 6), b.rand(55, 74), 1, 1.45, paper);
  }
  fill("M46 21L50 9 53 20 50 23Z", paper);
}

export function furniture(b, type, v) {
  const { style: s, rect, fill, line, oval, box } = b;
  switch (type) {
    case "window":
    case "frame":
      return windowBay(b, type === "frame");
    case "table":
    case "counter":
    case "desk":
      return table(b, type, v);
    case "stove":
    case "fridge":
    case "freezer":
      return appliance(b, type);
    case "shelf":
    case "bookshelf":
      return bookcase(b, type === "bookshelf" && !b.style.place?.jars);
    case "register":
      return register(b);
    case "speaker":
    case "balloons":
      return party(b, type);
    case "fountain":
      return fountain(b);
    case "column":
    case "timber": {
      const c = type === "timber" ? s.wood : s.stone;
      block(b, 20, 5, 60, 81, 8, c);
      for (let j = 0; j < 3; j++) rect(30 + j * 14, 19, 4, 64, c[0]);
      for (const y of [1, 84]) {
        block(b, 5, y, 90, 10, 4, c);
        rect(9, y + 6, 82, 2, gold);
      }
      if (type === "timber") lantern(b, 50, 43, 19);
      return;
    }
    case "clock":
      oval(50, 50, 45, 42, blackwood[1], ink, 2);
      oval(50, 48, 40, 38, brass[1], gold, 2);
      oval(50, 48, 34, 32, paper, ink, 1.5);
      for (let i = 0; i < 12; i++)
        b.at(50, 48, (i * Math.PI) / 6, () => rect(-1.5, 25, 3, 5, ink));
      line("M32 39L50 48L65 31", ink, 3.7);
      b.dot(50, 48, 4, 4, rouge[1]);
      return;
    case "sign":
      if (s.theme === "transit" || s.place?.table === "masks") {
        const stage = s.theme !== "transit";
        for (const x of [18, 73]) block(b, x, 47, 9, 44, 4, s.wood);
        block(b, 2, 14, 96, 50, 6, stage ? plum : blackwood);
        b.rect(10, 24, 80, 35, ink);
        if (stage) {
          for (let x = 12; x < 97; x += 11)
            for (const y of [20, 63]) b.dot(x, y, 2.3, 1.8, gold);
          for (const x of [26, 50, 74]) blossom(b, x, 42, 10, gold);
        } else {
          for (let i = 0; i < 4; i++) {
            rect(15, 29 + i * 7, 16, 3, i % 2 ? gold : jade[2]);
            rect(35, 29 + i * 7, 28, 3, paper);
            rect(68, 29 + i * 7, 14, 3, gold);
          }
        }
        return;
      }
      block(b, 40, 17, 20, 76, 4, s.wood);
      block(b, 26, 88, 48, 6, 2, blackwood);
      block(b, 7, 14, 82, 36, 4, s.wood);
      b.paint("M6 12H75L97 32 75 51H6Z", s.wood[1], ink, 2);
      line("M8 16H73L89 31M8 47H71", s.wood[2], 1.9);
      fill("M18 27H55L49 20L63 20L78 32L63 44H49L55 36H18Z", paper);
      return;
    case "lamp":
      block(b, 44, 19, 12, 71, 2, blackwood);
      block(b, 28, 86, 44, 9, 3, blackwood);
      if (s.outside) {
        block(b, 20, 15, 60, 5, 2, blackwood);
        line("M27 19V30 M74 19V30", ink, 2);
        block(b, 43, 7, 14, 6, 2, brass);
        lantern(b, 26, 39, 12);
        lantern(b, 73, 39, 12);
      } else {
        oval(50, 90, 35, 7, brass[1], ink, 1.9);
        b.paint("M21 5H79L94 38Q50 46 6 38Z", gold, ink, 2);
        fill("M21 5H43L38 39H9Z", paper);
        fill("M70 5H79L93 38L77 41Z", rouge[2]);
      }
      b.glow(50, 40, 50, s.glow, 0.5);
      return;
    case "bench":
      for (const x of [13, 77]) {
        block(b, x, 14, 10, 76, 4, blackwood);
        rect(x, 73, 10, 3, brass[2]);
      }
      for (let j = 0; j < 2; j++) {
        block(b, 5, 11 + 18 * j, 90, 13, 5, s.wood);
        for (const x of [16, 81]) b.dot(x, 22 + 18 * j, 1.6, 2, brass[2]);
      }
      block(b, 3, 47, 94, 8, 20, s.wood);
      line("M8 55H92 M5 61H95", s.wood[1], 1.4);
      for (const x of [9, 85])
        b.box(x - 4, 39, 10, 31, 4, blackwood[1], ink, 1.25);
      return;
    case "sofa": {
      const fabric = s.place?.cloth[0] ?? plum;
      for (const x of [14, 77]) block(b, x, 62, 10, 26, 6, s.wood);
      box(7, 9, 86, 68, 9, fabric[0]);
      for (const x of [14, 51]) {
        box(x, 13, 35, 41, 5, fabric[1]);
        line(`M${x + 3} 17h27`, fabric[2], 2);
        box(x, 51, 35, 27, 5, fabric[1]);
        rect(x + 3, 53, 29, 9, fabric[2]);
        b.dot(x + 17, 30, 2, 2, gold);
      }
      for (const x of [4, 83]) {
        box(x, 40, 13, 43, 5, fabric[1]);
        box(x, 40, 13, 14, 5, fabric[2]);
      }
      b.at(30, 46, 0.24, () => {
        box(-11, -14, 22, 25, 3, paper);
        blossom(b, 0, 0, 7, rouge[1]);
      });
      return;
    }
    case "tv":
      block(b, 42, 57, 16, 29, 6, blackwood);
      block(b, 22, 82, 56, 9, 5, blackwood);
      screen(b, 4, 6, 92, 63);
      return;
    case "gate":
      for (const x of [8, 72]) block(b, x, 19, 20, 71, 6, blackwood);
      block(b, 4, 6, 92, 21, 7, jade);
      block(b, 20, 46, 65, 12, 5, rouge);
      for (let i = 0; i < 4; i++) fill(`M${25 + i * 13} 51h7l-4 11h-7Z`, paper);
      fill("M45 28V20H35L50 10L65 20H55V28Z", paper);
      return;
    case "suitcaseStack":
      for (let i = 0; i < 3; i++) {
        b.at(50, 77 - i * 28, (i - 1) * 0.08, () => {
          box(-10, -23, 20, 12, 4, blackwood[1]);
          block(b, -37, -16, 74, 24, 5, [s.wood, rouge, jade][i]);
          for (let j of [-25, 20]) rect(j, -15, 6, 27, brass[1]);
          box(-5, -5, 10, 8, 1, gold);
        });
      }
      return;
    default:
      return false;
  }
}
