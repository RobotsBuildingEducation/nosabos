import { INK, P } from "./brush";
import { cut, disc, oval, slab } from "./maps/props";

// Everything that can be found, carried and handed over: the same things the
// lessons name in episodes/itemArt.js, cut out of paper. The origin is the
// middle of the foot, y goes up as it gets smaller, a hundred to a unit.
const BOX = "#dfb285", GOLD = "#dfa64a", BUTTER = "#f9d98f", COFFEE = "#6b4038";
const quiet = { streaks: false };
const even = { tip: 1, from: 0, to: 0, again: 0 };
const glint = (b, d, w = 5.5) => b.ink(d, w, { color: P.cream, tip: 0.6, again: 0 });
// A bar of colour with a line down both sides
const bar = (b, d, w, color) => { b.ink(d, w + 10, even); b.ink(d, w, { ...even, color }); };
const steam = (b, x, y) => b.ink(`M${x - 9} ${y}c-7 -9 6 -13 0 -23M${x + 8} ${y - 2}c-6 -8 6 -12 1 -20`, 4.4, { tip: 0.4, again: 0 });
function cup(b, color, drink) {
  b.ink("M27 -36C50 -40 50 -12 24 -15", 15, even); b.ink("M27 -36C50 -40 50 -12 24 -15", 6, { ...even, color });
  cut(b, "M-30 -44C-29 -12 -18 -4 0 -4C18 -4 29 -12 30 -44Z", color);
  disc(b, 0, -44, 30, 9, drink, 5);
}

const ITEMS = {
  apple: [0.98, 0.98, (b) => {
    cut(b, "M0 -50C-12 -60 -38 -56 -37 -30C-36 -8 -20 2 -9 0C-4 -2 4 -2 9 0C20 2 36 -8 37 -30C38 -56 12 -60 0 -50Z", P.red, 6);
    b.ink("M0 -49C-1 -60 3 -66 7 -71", 6.4, { tip: 0.7 });
    cut(b, "M6 -62C14 -78 30 -77 37 -70C30 -57 16 -55 6 -62Z", P.leaf, 4.6);
    glint(b, "M-24 -38C-23 -44 -19 -47 -15 -48");
  }],
  bread: [1.25, 0.8, (b) => {
    cut(b, "M-49 -10C-60 -32 -44 -50 -22 -50C10 -55 48 -50 52 -30C56 -8 44 0 30 0H-34C-42 0 -46 -4 -49 -10Z", P.wood, 6);
    for (const x of [-24, 2, 28]) { b.ink(`M${x - 9} -20L${x + 7} -42`, 11, { color: "#f6dfc2", tip: 0.4, again: 0 }); b.ink(`M${x - 11} -18L${x + 9} -43`, 4, { tip: 0.4, again: 0 }); }
  }],
  cheese: [1.25, 0.82, (b) => {
    b.fill("M-48 -26L28 -57C42 -50 48 -38 47 -26Z", BUTTER, quiet); b.fill("M-48 -26H47V0H-48Z", P.mustard, quiet);
    for (const [x, y, r] of [[-20, -12, 7], [14, -9, 5], [32, -17, 6]]) b.dot(x, y, r, r * 0.9, GOLD);
    b.dot(14, -38, 8, 5, P.mustard);
    b.ink("M-48 -26L28 -57C42 -50 48 -38 47 -26M-49 -26H48M47 -27V1M48 0H-48M-48 1V-27", 5.6);
  }],
  fish: [1.4, 0.82, (b) => {
    cut(b, "M-50 -26C-34 -52 8 -52 30 -30C36 -38 44 -46 55 -49C49 -32 50 -18 57 -4C46 -7 36 -14 30 -22C8 0 -34 0 -50 -26Z", P.blue, 6);
    b.fill("M-46 -22C-30 -2 6 -2 26 -20C4 -14 -26 -13 -46 -22Z", P.pale, quiet);
    b.ink("M-22 -42C-13 -33 -13 -18 -21 -10M-6 -34c6 4 6 10 1 14M10 -33c5 3 5 9 1 12", 4.4, { again: 0 });
    b.dot(-35, -30, 5, 5.4, INK);
    cut(b, "M-8 -48C0 -60 14 -60 18 -50C10 -47 0 -46 -8 -48Z", P.deep, 4.6);
  }],
  milk: [0.75, 1.12, (b) => {
    cut(b, "M-23 0C-25 -14 -24 -34 -23 -44C-22 -57 -12 -58 -12 -70V-80H12V-70C12 -58 22 -57 23 -44C24 -34 25 -14 23 0Z", "#fffaf2", 6);
    b.fill("M-22 -36H22V-14H-22Z", P.blue, quiet); b.ink("M-24 -37H24M-24 -13H24", 4.4, { again: 0 });
    b.dot(-7, -25, 6, 5.4, "#fffaf2"); b.dot(9, -24, 4.4, 4, "#fffaf2");
    slab(b, -15, -90, 30, 12, P.red, 5);
  }],
  egg: [0.8, 0.9, (b) => {
    cut(b, "M0 -78C18 -78 27 -56 27 -44C27 -28 16 -22 0 -22C-16 -22 -27 -28 -27 -44C-27 -56 -18 -78 0 -78Z", "#ffe9cf", 6);
    for (const [x, y] of [[-10, -60], [7, -66], [13, -50], [-4, -47]]) b.dot(x, y, 2.6, 2.4, P.wood);
    cut(b, "M-31 -40H31C29 -22 16 -16 8 -14L16 0H-16L-8 -14C-16 -16 -29 -22 -31 -40Z", P.blue, 5.6);
    glint(b, "M-20 -31C-18 -26 -15 -24 -11 -22", 4.6);
  }],
  tomato: [1.05, 0.9, (b) => {
    cut(b, "M0 -48C-22 -60 -44 -46 -42 -24C-40 -4 -20 0 0 0C20 0 40 -4 42 -24C44 -46 22 -60 0 -48Z", P.coral, 6);
    b.ink("M-18 -45C-28 -34 -28 -18 -20 -9M18 -45C28 -34 28 -20 22 -11", 4, { tip: 0.3, again: 0 });
    cut(b, "M0 -52L-9 -61L-12 -51L-27 -50L-14 -43L-15 -33L-2 -41L10 -32L12 -43L27 -47L13 -52L10 -62Z", P.leafDeep, 4.2);
    b.ink("M0 -50C0 -58 2 -62 5 -66", 6, { tip: 0.8 });
  }],
  flower: [0.9, 1.15, (b) => {
    bar(b, "M2 -2C-3 -24 4 -40 0 -62", 6, P.leafDeep);
    cut(b, "M0 -20C-12 -40 -32 -38 -38 -30C-30 -16 -14 -12 0 -20Z", P.leaf, 4.8); cut(b, "M2 -14C12 -32 28 -30 33 -24C27 -10 14 -8 2 -14Z", P.leaf, 4.8);
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3, x = Math.cos(a) * 18, y = -72 + Math.sin(a) * 17; b.dot(x, y, 14, 12, P.pink, a); b.ink(oval(x, y, 14, 12.5), 4.6, { tip: 0.5, again: 0 }); }
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; b.dot(Math.cos(a) * 11, -72 + Math.sin(a) * 10, 11, 9, P.pink, a); }
    disc(b, 0, -72, 9.5, 9, P.mustard, 4.6);
  }],
  coffee: [1.2, 1.0, (b) => { cut(b, "M-44 -8C-30 2 30 2 44 -8C30 -14 -30 -14 -44 -8Z", P.cream, 5); cup(b, P.cream, COFFEE); steam(b, 0, -58); b.ink("M-28 -26C-20 -22 14 -22 27 -27", 6, { color: P.coral, tip: 0.8, again: 0 }); }],
  tea: [1.1, 0.95, (b) => {
    cup(b, "#8fbfa4", GOLD); steam(b, -2, -58);
    // The bag is in it, with its string over the side
    b.ink("M-12 -42C-16 -34 -16 -30 -15 -27", 3.6, { tip: 0.8, again: 0 }); cut(b, "M-24 -28H-6V-10H-24Z", P.cream, 4.2);
    b.fill("M-15 -14C-21 -20 -16 -25 -15 -25C-14 -25 -9 -20 -15 -14Z", P.leafDeep, quiet);
  }],
  cake: [1.2, 1.05, (b) => {
    b.fill("M-46 -36L20 -62C36 -58 44 -48 43 -36Z", P.pink, quiet); b.fill("M-46 -36H43V0H-46Z", P.cream, quiet); b.fill("M-46 -24H43V-15H-46Z", P.pink, quiet); b.fill("M-46 -8H43V0H-46Z", P.wood, quiet); b.fill("M-46 -36H43V-31H-46Z", P.wood, quiet);
    b.ink("M-46 -36L20 -62C36 -58 44 -48 43 -36M-47 -36H44M43 -37V1M44 0H-46M-46 1V-37", 5.6); b.ink("M-44 -24H42M-44 -14H42", 3.4, { tip: 0.5, again: 0 });
    cut(b, "M10 -56C0 -66 4 -78 14 -78C26 -78 30 -66 20 -56C16 -52 13 -52 10 -56Z", P.red, 4.8); b.ink("M8 -78L14 -84L18 -77L25 -80", 6, { color: P.leafDeep, tip: 0.8, again: 0 });
    b.dot(12, -68, 1.8, 2.2, P.cream); b.dot(19, -64, 1.8, 2.2, P.cream);
  }],
  sandwich: [1.2, 0.85, (b) => {
    slab(b, -44, -14, 88, 14, "#f0c795", 5.4);
    cut(b, "M-48 -16H48C44 -6 36 -8 30 -14C24 -6 14 -6 8 -14C0 -6 -10 -6 -16 -14C-24 -6 -36 -6 -48 -16Z", P.leaf, 4.4);
    slab(b, -43, -25, 86, 10, P.red, 4.4); cut(b, "M-46 -33H46L38 -25H18L10 -18L2 -25H-46Z", P.mustard, 4.4);
    cut(b, "M-45 -33C-52 -60 -26 -62 0 -62C26 -62 52 -60 45 -33Z", P.wood, 6);
    for (const [x, y] of [[-24, -51], [-6, -47], [10, -54], [26, -47]]) b.dot(x, y, 4, 2.6, P.cream, 0.4);
  }],
  juice: [1.05, 1.22, (b) => {
    bar(b, "M4 -14L16 -94L30 -99", 5, P.red);
    b.fill("M-25 -70H25L19 0H-19Z", P.sky, quiet); b.fill("M-23 -56H23L18 -3H-18Z", P.mustard, quiet);
    b.ink("M-26 -71L-19 0M26 -71L19 0M-20 0H20M-26 -71H26M-23 -56H22", 5.4);
    disc(b, -25, -73, 16, 16, P.coral, 5); b.dot(-25, -73, 11, 11, "#f7b28d"); b.ink("M-25 -84V-62M-35 -78L-15 -68M-35 -68L-15 -78", 3, { tip: 0.6, again: 0 });
    glint(b, "M-13 -46L-10 -16", 6);
  }],
  box: [1.35, 1.0, (b) => {
    cut(b, "M-40 -54L-56 -72L-10 -76L0 -54Z", "#c99a6c", 5); cut(b, "M40 -54L56 -70L12 -78L0 -54Z", "#c99a6c", 5);
    slab(b, -42, -54, 84, 54, BOX, 6); b.fill("M-9 -54H9V-26H-9Z", P.cream, quiet); b.ink("M-9 -53V-26H9V-53", 3.6, { tip: 0.6, again: 0 });
    b.ink("M20 -8V-24M14 -18L20 -25L26 -18M32 -8V-24M27 -18L32 -25L37 -18", 4, { tip: 0.7, again: 0 });
  }],
  lamp: [1.0, 1.28, (b) => {
    bar(b, "M0 -8V-60", 7, GOLD); cut(b, "M-26 0C-26 -12 -12 -14 0 -14C12 -14 26 -12 26 0Z", P.woodDeep, 5.4);
    cut(b, "M-42 -56L-24 -104H24L42 -56C20 -49 -20 -49 -42 -56Z", P.mustard, 6); b.ink("M-34 -62L-19 -98M34 -62L19 -98", 3.4, { tip: 0.3, again: 0 });
    b.ink("M24 -50V-34", 3.4, { tip: 1, again: 0 }); b.dot(24, -31, 4.4, 4.4, INK); glint(b, "M-14 -92L-23 -66", 6);
  }],
  pillow: [1.4, 0.86, (b) => {
    cut(b, "M-56 -4C-46 -20 -48 -40 -58 -58C-34 -52 -20 -62 0 -62C22 -62 36 -52 59 -60C48 -40 48 -22 56 -5C36 -10 22 -1 0 0C-22 0 -36 -10 -56 -4Z", P.pale, 6);
    for (const x of [-28, 0, 28]) b.ink(`M${x} -53C${x * 1.12} -38 ${x * 1.12} -24 ${x} -9`, 9, { color: P.cream, tip: 0.7, again: 0 });
    b.ink("M-47 -14C-42 -17 -38 -20 -34 -24M46 -47C41 -45 38 -42 35 -38M-47 -48C-42 -46 -40 -44 -37 -40", 4, { tip: 0.3, again: 0 });
  }],
  mirror: [0.9, 1.25, (b) => {
    bar(b, "M0 -2V-34", 11, P.rose); cut(b, "M0 -106C24 -106 34 -86 34 -70C34 -50 20 -36 0 -36C-20 -36 -34 -50 -34 -70C-34 -86 -24 -106 0 -106Z", P.rose, 6);
    disc(b, 0, -71, 24, 27, P.sky, 4.8); glint(b, "M-13 -66L4 -88M-9 -54L13 -82", 6);
    b.dot(0, -2, 8, 5, P.rose);
  }],
  key: [1.2, 0.8, (b) => {
    const shaft = "M-6 -30L44 -26M28 -27V-10M42 -26V-8", ring = oval(-28, -33, 18, 18);
    b.ink(ring, 21, even); b.ink(shaft, 19, even); b.ink(ring, 11, { ...even, color: P.mustard }); b.ink(shaft, 9.5, { ...even, color: P.mustard });
    glint(b, "M-42 -38C-40 -44 -36 -48 -31 -50", 4.4);
  }],
  phone: [1.2, 0.9, (b) => {
    cut(b, "M-40 0C-42 -12 -28 -34 -20 -40H20C28 -34 42 -12 40 0Z", P.deep, 6); disc(b, 0, -20, 16, 14, P.cream, 4.8);
    for (let i = 0; i < 7; i++) { const a = -2.6 + i * 0.75; b.dot(Math.cos(a) * 10, -20 + Math.sin(a) * 8.6, 2, 2, INK); }
    bar(b, "M-34 -50C-24 -64 24 -64 34 -50", 13, P.deep); disc(b, -36, -46, 12, 9, P.deep, 5); disc(b, 36, -46, 12, 9, P.deep, 5);
  }],
  umbrella: [1.4, 1.36, (b) => {
    const hook = "M0 -100V-14C0 2 -20 2 -19 -13"; b.ink(hook, 15, even); b.ink(hook, 6, { ...even, color: P.wood });
    cut(b, "M-56 -52C-54 -92 -26 -108 0 -108C26 -108 54 -92 56 -52C48 -61 32 -61 25 -52C16 -62 -16 -62 -25 -52C-32 -61 -48 -61 -56 -52Z", P.red, 6);
    b.fill("M-22 -57C-18 -84 -8 -100 0 -106C8 -100 18 -84 22 -57C12 -62 -12 -62 -22 -57Z", P.cream, quiet); b.ink("M-25 -53C-22 -84 -10 -100 0 -107C10 -100 22 -84 25 -53", 4.6, { again: 0 }); b.ink("M0 -106V-116", 6, { tip: 0.8 });
  }],
  wallet: [1.1, 0.8, (b) => {
    slab(b, -32, -60, 62, 30, "#a9c98f", 4.6); disc(b, 0, -52, 8, 6, P.cream, 3.4);
    cut(b, "M-43 -2C-46 -18 -45 -34 -42 -46H40C45 -34 45 -16 42 0Z", P.woodDeep, 6); b.ink("M-35 -9H33M-35 -38H33", 3, { color: BOX, tip: 0.8, again: 0 });
    cut(b, "M44 -32H20C12 -30 12 -16 20 -14H44Z", P.wood, 5); b.dot(25, -23, 4.4, 4.4, P.mustard);
  }],
  glasses: [1.4, 0.7, (b) => {
    b.ink("M-46 -26L-56 -40M46 -26L56 -40", 8, { tip: 0.9, again: 0 });
    for (const x of [-25, 25]) { b.dot(x, -22, 21, 20, P.sky); b.ink(oval(x, -22, 21, 20), 11, { ...even }); b.ink(oval(x, -22, 21, 20), 4, { ...even, color: P.coral }); glint(b, `M${x - 9} -18L${x + 2} -32`, 5); }
    b.ink("M-6 -27C-3 -32 3 -32 6 -27", 9, { tip: 0.9, again: 0 });
  }],
  suitcase: [1.3, 1.05, (b) => {
    bar(b, "M-14 -64V-76H14V-64", 6, P.woodDeep); slab(b, -48, -64, 96, 62, P.blue, 6);
    for (const x of [-31, 21]) { b.fill(`M${x} -64H${x + 10}V-2H${x}Z`, P.wood, quiet); b.ink(`M${x} -63V-3M${x + 10} -63V-3`, 3.8, { tip: 0.6, again: 0 }); b.fill(`M${x - 2} -38H${x + 12}V-28H${x - 2}Z`, P.mustard, quiet); b.ink(`M${x - 2} -38H${x + 12}V-28H${x - 2}V-39`, 3.6, { again: 0 }); }
    disc(b, 0, -44, 10, 9, P.cream, 3.8); b.fill("M-14 -24L12 -27L13 -12L-13 -9Z", P.coral, quiet); b.ink("M-14 -24L12 -27L13 -12L-13 -9Z", 3.4, { again: 0 });
  }],
  camera: [1.25, 0.95, (b) => {
    b.ink("M-44 -44C-62 -70 -30 -76 -18 -62", 6, { tip: 0.7, again: 0 });
    cut(b, "M-20 -52L-13 -66H13L20 -52Z", P.plumMid, 5); slab(b, -46, -52, 92, 50, P.plum, 6); b.fill("M-45 -51H45V-38H-45Z", P.cream, quiet); b.ink("M-46 -38H46", 4.4, { again: 0 });
    disc(b, 0, -24, 22, 21, P.stone, 5.4); disc(b, 0, -24, 14, 13.4, P.blue, 4.4); glint(b, "M-7 -26C-6 -31 -3 -33 1 -34", 4.4);
    b.dot(33, -45, 5, 4, P.red); b.fill("M-39 -49H-25V-42H-39Z", P.sky, quiet);
  }],
  ticket: [1.3, 0.9, (b) => b.at(0, -30, -0.12, () => {
    cut(b, "M-50 -24H50V-9C40 -7 40 7 50 9V24H-50V9C-40 7 -40 -7 -50 -9Z", P.mustard, 6);
    b.ink("M24 -20v6M24 -8v6M24 4v6M24 15v5", 4.4, { tip: 1, again: 0 }); b.ink("M-31 -11H10M-31 1H4M-31 12H12", 5, { tip: 0.6, again: 0 }); b.dot(36, 0, 5, 5, P.red);
  })],
  map: [1.35, 0.95, (b) => {
    const zig = [[-52, -62], [-18, -56], [18, -64], [52, -57]];
    zig.slice(1).forEach(([x1, y1], i) => { const [x0, y0] = zig[i]; b.fill(`M${x0} ${y0}L${x1} ${y1}V${y1 + 56}L${x0} ${y0 + 56}Z`, i % 2 ? "#f0dcc0" : P.cream, quiet); });
    b.fill("M-50 -30C-36 -40 -26 -24 -18 -28L-17 -2L-50 -8Z", P.leaf, quiet); b.fill("M20 -62L50 -56V-34C38 -30 28 -44 20 -42Z", P.water, quiet);
    b.ink("M-52 -62L-18 -56L18 -64L52 -57V-1L18 -8L-18 0L-52 -6ZM-18 -56V0M18 -64V-8", 5.4, { again: 0 });
    b.ink("M-38 -46l6 3M-26 -40l6 4M-12 -34l6 4M0 -26l6 1", 4.6, { color: P.red, tip: 1, again: 0 }); b.ink("M22 -30L34 -18M34 -31L22 -17", 6, { color: P.red, tip: 0.9, again: 0 });
  }],
  medicine: [0.85, 1.05, (b) => {
    cut(b, "M-26 0C-28 -20 -28 -38 -25 -50C-22 -60 -12 -60 -12 -70H12C12 -60 22 -60 25 -50C28 -38 28 -20 26 0Z", P.coral, 6);
    slab(b, -16, -86, 32, 16, P.plum, 5); b.fill("M-25 -44H25V-12H-25Z", P.cream, quiet); b.ink("M-26 -45H26M-26 -11H26", 4.2, { again: 0 });
    b.ink("M0 -39V-17M-11 -28H11", 9, { color: P.red, tip: 1, again: 0, from: 0, to: 0 });
  }],
  bandage: [1.2, 0.85, (b) => {
    cut(b, "M-8 0H46C56 -2 54 -14 46 -14H4Z", "#fffaf2", 5); b.ink("M24 -12V-2M34 -12V-2", 3, { tip: 0.6, again: 0 });
    cut(b, "M-34 -52H12C24 -50 28 -4 12 0H-34Z", "#fffaf2", 5.6); disc(b, -34, -26, 15, 26, P.stone, 5.6); disc(b, -34, -26, 7, 13, "#fffaf2", 4); b.dot(-34, -26, 3, 5, INK);
    b.ink("M-2 -38V-18M-11 -28H8", 8.4, { color: P.red, tip: 1, again: 0, from: 0, to: 0 });
  }],
  thermometer: [1.05, 1.3, (b) => b.at(0, -50, 0.42, () => {
    const tube = "M0 -44V26"; b.ink(tube, 27, even); b.ink("M0 32V33", 37, even); b.ink(tube, 17, { ...even, color: "#fffaf2" }); b.ink("M0 32V33", 27, { ...even, color: "#fffaf2" });
    b.ink("M0 -14V30", 7, { ...even, color: P.red }); b.dot(0, 32, 9.4, 9.4, P.red); b.ink("M3 -36h6M3 -26h6M3 -16h6M3 -6h6M3 4h6", 3.2, { tip: 1, again: 0 });
  })],
  gift: [1.15, 1.1, (b) => {
    slab(b, -36, -46, 72, 46, P.pink, 6); slab(b, -42, -60, 84, 16, P.rose, 5.6);
    b.fill("M-8 -60H8V0H-8Z", P.mustard, quiet); b.ink("M-8 -59V-1M8 -59V-1", 4, { again: 0 });
    cut(b, "M0 -60C-14 -86 -40 -88 -40 -74C-40 -62 -18 -60 0 -60Z", P.mustard, 5.2); cut(b, "M0 -60C14 -86 40 -88 40 -74C40 -62 18 -60 0 -60Z", P.mustard, 5.2); disc(b, 0, -61, 7, 6, P.mustard, 4.6);
  }],
  candle: [1.15, 1.32, (b) => {
    b.ink("M30 -12C50 -20 50 4 30 -4", 13, even); b.ink("M30 -12C50 -20 50 4 30 -4", 5, { ...even, color: P.blue });
    cut(b, "M-34 -14C-28 2 28 2 34 -14C20 -20 -20 -20 -34 -14Z", P.blue, 5.4); cut(b, "M-13 -12V-66C-8 -71 8 -71 13 -66V-12C6 -8 -6 -8 -13 -12Z", P.cream, 5.6);
    b.ink("M7 -66C5 -52 10 -50 8 -40", 4, { tip: 0.4, again: 0 }); b.ink("M0 -69V-76", 5, { tip: 1, again: 0 });
    cut(b, "M0 -76C-14 -84 -8 -96 1 -110C10 -96 14 -84 0 -76Z", P.mustard, 5); b.dot(0, -83, 4.6, 6, P.coral);
  }],
  guitar: [1.2, 1.95, (b) => b.at(0, -40, 0.13, () => {
    bar(b, "M0 -30V-108", 11, P.woodDeep); slab(b, -12, -128, 24, 24, P.woodDeep, 5); for (const y of [-122, -112]) { b.dot(-16, y, 4, 3.4, P.mustard); b.dot(16, y, 4, 3.4, P.mustard); }
    cut(b, "M0 -44C-24 -46 -30 -26 -22 -12C-42 0 -42 38 0 40C42 38 42 0 22 -12C30 -26 24 -46 0 -44Z", P.wood, 6);
    disc(b, 0, -10, 11, 10.6, P.plum, 4.6); slab(b, -15, 17, 30, 7, P.woodDeep, 3.8); b.ink("M-3.6 -100V18M3.6 -100V18", 2.2, { color: P.cream, tip: 1, again: 0 }); b.ink("M-5 -90h10M-5 -76h10M-5 -62h10", 2.8, { tip: 1, again: 0 });
  })],
  letter: [1.25, 0.85, (b) => b.at(0, -32, 0.05, () => {
    slab(b, -48, -32, 96, 62, P.cream, 6); b.ink("M-48 30L-10 -2M48 30L10 -2", 3.8, { tip: 0.4, again: 0 }); b.ink("M-48 -32L0 6L48 -32", 5.4, { again: 0 });
    b.fill("M0 14C-18 2 -15 -11 -7 -11C-3 -11 0 -7 0 -5C0 -7 3 -11 7 -11C15 -11 18 2 0 14Z", P.red, quiet); b.ink("M0 14C-18 2 -15 -11 -7 -11C-3 -11 0 -7 0 -5C0 -7 3 -11 7 -11C15 -11 18 2 0 14", 4, { again: 0 });
  })],
  coin: [0.85, 0.82, (b) => {
    b.dot(4, -30, 30, 30, GOLD); b.ink(oval(4, -30, 30, 30), 6, { tip: 0.6, again: 0 }); disc(b, -1, -30, 29, 30, P.mustard, 5.6); b.ink(oval(-1, -30, 21, 22), 3.4, { tip: 0.6, again: 0 });
    cut(b, "M-1 -46L4 -35L15 -34L7 -26L9 -15L-1 -21L-11 -15L-9 -26L-17 -34L-6 -35Z", BUTTER, 3.8);
  }],
  watch: [0.9, 1.2, (b) => {
    cut(b, "M-15 -98C-8 -103 8 -103 15 -98L13 -70H-13Z", P.plumMid, 5.4); cut(b, "M-13 -30H13L15 -2C8 2 -8 2 -15 -2Z", P.plumMid, 5.4); for (const y of [-20, -11]) b.dot(0, y, 2.6, 2.4, INK);
    b.dot(31, -50, 5, 6, INK); disc(b, 0, -50, 28, 28, P.mustard, 6); disc(b, 0, -50, 20, 20, "#fffaf2", 4); b.ink("M0 -50V-64M0 -50L9 -45", 5, { tip: 0.9, again: 0 });
  }],
  notebook: [1.15, 1.05, (b) => {
    b.fill("M-28 -80H38V-2H-28Z", P.cream, quiet); b.ink("M38 -78V-3H-26", 5, { again: 0 }); slab(b, -34, -84, 66, 78, P.leafDeep, 6);
    b.fill("M-14 -68H24V-46H-14Z", P.cream, quiet); b.ink("M-14 -68H24V-46H-14V-68M-6 -60H15M-6 -53H8", 3.6, { tip: 0.6, again: 0 });
    for (let y = -76; y < -10; y += 13) b.ink(`M-40 ${y}C-46 ${y - 6} -30 ${y - 8} -27 ${y}`, 4.8, { tip: 0.9, again: 0 });
    bar(b, "M8 -10L38 -40", 6, P.coral);
  }],
};

export const ITEM_IDS = Object.keys(ITEMS);
export const itemSize = (id) => ({ w: ITEMS[id][0], h: ITEMS[id][1] });
export const drawItem = (b, id) => ITEMS[id][2](b);
