import { picture } from "./engine";
import { GOLD, INK, LILAC, P, PAPER, SKIN, TAN, ball, bar, block, cut, even, fill, item, line, mark, open, page, pencil, shut, star } from "./tools";

// What the lessons on the path are about.
const found = (id, pen = 1.35) => picture(item(id), { pen });
export const Apple = found("apple"), Cake = found("cake"), Lamp = found("lamp"), Phone = found("phone"), Snapshot = found("camera"), Tea = found("tea");
export const Suitcase = picture((b) => { bar(b, "M-15 -36L-15 -53L15 -53L15 -36", 6, P.woodDeep, 13); cut(b, block(-50, -38, 100, 84, 10), P.blue, 9); for (const x of [-30, 20]) { fill(b, `M${x} -34L${x + 11} -34L${x + 11} 42L${x} 42Z`, P.wood); line(b, `M${x} -34L${x} 42M${x + 11} -34L${x + 11} 42`, 5.5); } ball(b, 1, 5, 11, 11, P.mustard, 6.5); });

// ── Numbers, words and thought ──
export const Blocks = picture((b) => { cut(b, block(-24, -52, 48, 47, 6), P.mustard); cut(b, block(-51, 1, 48, 48, 6), P.coral); cut(b, block(3, 1, 48, 48, 6), P.blue); star(b, 0, -28, 0.3, P.cream, 6); });
export const Numbers = picture((b) => {
  const to = { ...mark, tip: 0.92 };
  b.at(-29, -22, -0.1, () => { cut(b, block(-24, -27, 48, 54, 7), P.coral); b.ink("M-8 -9L2 -16L2 16", 9, to); });
  b.at(28, -19, 0.1, () => { cut(b, block(-24, -27, 48, 54, 7), P.mustard); b.ink("M-10 -8C-7 -20 12 -18 9 -4C6 4 -5 8 -11 15L12 14", 9, to); });
  b.at(0, 26, 0, () => { cut(b, block(-24, -27, 48, 54, 7), P.blue); b.ink("M-10 -15L10 -15L-1 -3C13 -3 13 15 0 16C-6 16 -10 13 -12 9", 9, to); });
});
export const Bulb = picture((b) => { cut(b, "M-17 24C-18 8 -39 2 -38 -20C-36 -66 36 -66 38 -20C39 2 18 8 17 24Z", P.mustard, 9); line(b, "M-9 20L-11 -8L0 2L11 -8L9 20", 6); cut(b, block(-18, 23, 36, 17, 5), P.stone, 7.5); line(b, "M-8 49L8 49", 10); fill(b, "M-28 -20C-28 -34 -20 -42 -10 -44L-12 -36C-20 -34 -22 -26 -22 -18Z", P.cream); });
export const Diagram = picture((b) => { line(b, "M0 -26L0 4M-34 22L-34 4L34 4L34 22", 9); cut(b, block(-21, -53, 42, 34, 7), P.coral); cut(b, block(-54, 18, 40, 32, 7), P.mustard); cut(b, block(14, 18, 40, 32, 7), P.blue); });
export const Focus = picture((b) => { line(b, "M-50 -22L-50 -50L-22 -50M22 -50L50 -50L50 -22M50 22L50 50L22 50M-22 50L-50 50L-50 22", 11); ball(b, 0, 0, 23, 23, P.coral, 9); b.dot(0, 0, 7, 7, P.cream); });
export const Contrast = picture((b) => { ball(b, 0, 0, 50, 49, P.cream, 9); fill(b, "M0 -46C-62 -44 -62 44 0 46Z", P.plum); line(b, "M0 -48L0 48", 6); });
export const Crossroads = picture((b) => { bar(b, "M0 52L0 6C0 -14 -16 -20 -36 -22M0 6C0 -14 16 -20 36 -22", 11, P.blue, 16); cut(b, "M-34 -42L-56 -22L-34 -3Z", P.blue, 8); cut(b, "M34 -42L56 -22L34 -3Z", P.blue, 8); });
export const Lines = picture((b) => { cut(b, block(-50, -48, 100, 94, 9), PAPER, 9); b.ink("M-36 26L-15 4L2 14L34 -26", 21, even); b.ink("M-36 26L-15 4L2 14L34 -26", 9, { ...even, color: P.coral }); ball(b, 34, -26, 8, 8, P.mustard, 6); });
export const Pie = picture((b) => { ball(b, -4, 4, 47, 46, P.blue, 9); cut(b, "M4 -5L4 -53C32 -51 51 -32 53 -5Z", P.mustard, 8.5); line(b, "M-4 4L-38 34", 7); });
export const Board = picture((b) => { line(b, "M-14 26L-26 54M14 26L26 54", 10); cut(b, block(-52, -46, 104, 74, 6), PAPER, 9); cut(b, block(-56, -55, 112, 15, 5), P.coral, 7.5); for (const [x, h, c] of [[-28, 18, P.leaf], [-4, 30, P.mustard], [20, 42, P.blue]]) cut(b, `M${x - 7} 16L${x - 7} ${16 - h}L${x + 9} ${16 - h}L${x + 9} 16Z`, c, 5.5); });
export const Gauge = picture((b) => { cut(b, "M-53 30C-56 -58 56 -58 53 30Z", P.cream, 9.5); fill(b, "M-44 22C-44 -4 -34 -22 -20 -30L-11 -12C-20 -6 -25 6 -26 22Z", P.leaf); fill(b, "M44 22C44 -4 34 -22 20 -30L11 -12C20 -6 25 6 26 22Z", P.coral); b.ink("M0 20L20 -20", 10, mark); ball(b, 0, 20, 10, 9, P.mustard, 7); });
export const Clipboard = picture((b) => page(b, PAPER, () => { for (const [y, c] of [[-14, P.coral], [8, P.mustard], [30, P.leaf]]) { b.dot(-20, y, 6, 6, c); line(b, `M-6 ${y}L22 ${y - 1}`, 7); } }, P.blue));

// ── Reading and writing ──
export const BlueBook = picture((b) => shut(b, P.blue, () => star(b, 3, -24, 0.42, P.mustard, 7)));
export const Booklet = picture((b) => shut(b, LILAC, () => line(b, "M-16 -34L20 -35M-16 -20L20 -21M-16 -6L6 -7", 7)));
export const Reading = picture((b) => open(b, P.coral, () => { b.at(-22, -8, 0, () => fill(b, "M0 13C-16 2 -14 -10 -6 -11C-3 -11 0 -8 0 -5C0 -8 3 -11 6 -11C14 -10 16 2 0 13Z", P.red)); line(b, "M32 -24C25 -25 18 -22 12 -17M32 -5C25 -6 18 -3 12 2", 6); }));
export const Quill = picture((b) => { line(b, "M-46 52L-20 20", 8); cut(b, "M-26 26C-34 -10 -4 -46 52 -54C54 -28 44 -8 28 -4L38 2C22 24 2 32 -26 26Z", P.sky, 9); line(b, "M-24 24C-6 2 14 -18 38 -38", 6); });
export const InkPot = picture((b) => { cut(b, "M-34 -14L34 -15C46 2 48 34 38 50L-38 51C-48 34 -46 2 -34 -14Z", P.sky, 9); fill(b, "M-39 18C-20 12 16 26 40 17C40 30 38 38 33 45L-33 46C-38 38 -40 30 -39 18Z", P.deep); cut(b, block(-20, -34, 40, 20, 4), P.plumMid, 8); cut(b, block(-26, -50, 52, 18, 5), P.coral, 8); });
export const Nib = picture((b) => b.at(0, 0, 0.6, () => { cut(b, "M-14 -56L14 -56L18 -24L-18 -24Z", P.coral); cut(b, "M-18 -24L18 -24C32 0 20 26 0 56C-20 26 -32 0 -18 -24Z", P.mustard, 9); line(b, "M0 2L0 48", 6); ball(b, 0, -2, 7, 7, PAPER, 6); }));
export const Marker = picture((b) => { b.ink("M-44 48L34 47", 13, { color: P.mustard, tip: 0.95, again: 0 }); b.at(6, -8, 0.72, () => { cut(b, "M-10 28L10 28L10 42L-10 50Z", P.mustard, 7); cut(b, "M-17 -10L17 -10L12 30L-12 30Z", PAPER); cut(b, block(-17, -56, 34, 47, 7), P.coral); }); });
export const PencilRuler = picture((b) => { b.at(0, 0, -0.78, () => { cut(b, block(-17, -57, 34, 114, 5), P.mustard); b.ink("M-14 -38L0 -38M-14 -19L-5 -19M-14 0L0 0M-14 19L-5 19M-14 38L0 38", 6, { ...mark, tip: 0.95 }); }); b.at(0, 0, 0, () => pencil(b, P.coral), 0.98); });
export const Redraft = picture((b) => { b.at(-8, 2, 0, () => cut(b, block(-42, -42, 84, 88, 9), PAPER), 1); line(b, "M-34 -18L-8 -19M-34 4L-16 3M-34 25L10 24", 7); b.at(20, -16, 0, () => pencil(b, P.blue), 0.68); });
export const Easel = picture((b) => { line(b, "M-24 24L-36 56M24 24L36 56M0 -40L0 -56", 10); cut(b, block(-48, -42, 96, 68, 5), PAPER, 9); fill(b, "M-40 20L-18 -8L-2 10L12 -4L40 20Z", P.leaf); b.dot(20, -22, 9, 9, P.mustard); line(b, "M-40 20L-18 -8L-2 10L12 -4L40 19", 5.5); });
export const Picture = picture((b) => { cut(b, block(-54, -44, 108, 88, 8), P.wood, 9); cut(b, block(-41, -31, 82, 62, 3), P.sky, 6.5); fill(b, "M-37 27L-16 -4L0 14L14 0L37 27Z", P.leafDeep); b.dot(18, -14, 9, 9, P.mustard); });
export const Palette = picture((b) => { cut(b, "M4 -48C40 -50 58 -20 52 2C48 18 32 10 20 14C8 20 22 36 8 46C-22 56 -54 28 -53 -4C-52 -30 -26 -48 4 -48Z", TAN, 9); for (const [x, y, c] of [[-28, 6, P.coral], [-20, -20, P.mustard], [6, -30, P.leaf], [30, -14, P.blue]]) ball(b, x, y, 8.5, 8, c, 5); });
export const Brush = picture((b) => b.at(0, 0, 0.72, () => { cut(b, "M-8 -58L8 -58L12 4L-12 4Z", P.blue); cut(b, block(-15, 2, 30, 18, 4), P.stone, 7.5); cut(b, "M-15 20C-24 36 -10 44 -4 60C12 50 24 38 15 20Z", P.coral); }));
export const Clapper = picture((b) => { cut(b, block(-50, -14, 100, 62, 6), P.plumMid, 9); b.at(-48, -16, -0.2, () => { cut(b, "M0 -20L100 -20L100 0L0 0Z", P.cream, 8); for (const x of [14, 44, 74]) fill(b, `M${x} -17L${x + 15} -17L${x + 5} -3L${x - 10} -3Z`, INK); }); cut(b, "M-9 2L-9 34L18 18Z", P.mustard, 6.5); });
export const Theatre = picture((b) => { b.at(20, -10, 0.14, () => { cut(b, "M-28 -30C-10 -24 10 -24 28 -30C32 8 22 30 0 38C-22 30 -32 8 -28 -30Z", P.pale); line(b, "M-13 14C-6 5 6 5 13 14M-15 -7L-7 -8M7 -8L15 -7", 6.5); }); b.at(-18, 8, -0.12, () => { cut(b, "M-30 -32C-10 -26 10 -26 30 -32C34 10 24 32 0 42C-24 32 -34 10 -30 -32Z", P.mustard); line(b, "M-15 7C-8 20 8 20 15 7M-17 -10L-7 -11M7 -11L17 -10", 7); }); });
export const Notes = picture((b) => { line(b, "M-24 32L-22 -40C0 -38 18 -44 36 -50L36 20", 9.5); line(b, "M-22 -22C0 -20 18 -26 36 -32", 9); ball(b, -36, 34, 17, 13, P.coral); ball(b, 24, 22, 17, 13, P.blue); });

// ── Home, food and clothes ──
export const ForkKnife = picture((b) => { bar(b, "M-26 -6L-26 48", 8, P.pale, 14); cut(b, "M-44 -52L-36 -52L-36 -28L-30 -28L-30 -52L-22 -52L-22 -28L-16 -28L-16 -52L-8 -52L-8 -22C-8 -8 -18 -2 -26 -2C-34 -2 -44 -8 -44 -22Z", P.pale, 7); bar(b, "M22 4L22 48", 8, P.wood, 14); cut(b, "M14 8L14 -54C36 -48 40 -14 34 8Z", P.pale); });
export const Plate = picture((b) => { ball(b, 0, 4, 40, 39, PAPER, 9); ball(b, 0, 4, 23, 22, P.pale, 6); b.dot(-6, 2, 9, 8, P.coral); b.dot(8, 8, 8, 7, P.leaf); line(b, "M-55 -34L-55 46M55 -34L55 46", 9); });
export const Knife = picture((b) => b.at(0, 0, 0.7, () => { cut(b, "M-12 10L-12 -58C18 -48 22 -10 16 10Z", P.pale, 9); cut(b, block(-13, 10, 28, 50, 8), P.wood); b.dot(1, 26, 4, 4, INK); b.dot(1, 44, 4, 4, INK); }));
export const Fridge = picture((b) => { line(b, "M-22 52L-22 57M22 52L22 57", 12); cut(b, block(-35, -56, 70, 108, 10), P.sky, 9); line(b, "M-34 -14L34 -15", 7); b.ink("M-20 -40L-20 -28M-20 0L-20 22", 9, { ...mark, tip: 0.95 }); });
export const Cart = picture((b) => { line(b, "M-55 -44L-38 -43L-24 22L38 21", 10); cut(b, "M-37 -30L50 -31L38 8L-28 9Z", P.coral); line(b, "M-10 -28L-6 6M18 -29L16 6", 6); ball(b, -16, 41, 10, 10, P.mustard); ball(b, 28, 41, 10, 10, P.mustard); });
export const Basket = picture((b) => { line(b, "M-22 -10L-4 -50M22 -10L4 -50", 10); cut(b, "M-46 -4L46 -5L36 48L-36 49Z", TAN, 9); line(b, "M-16 10L-13 36M0 10L0 36M16 10L13 36", 7); cut(b, block(-54, -15, 108, 17, 6), P.wood, 8); });
export const Bag = picture((b) => { cut(b, "M-40 -24L40 -25L46 50L-46 51Z", P.pink, 9); b.ink("M-19 -8C-22 -62 22 -63 19 -8", 9.5, { ...mark, tip: 0.95 }); });
export const Shirt = picture((b) => { cut(b, "M-20 -46L-54 -26L-46 6L-30 0L-30 50L30 49L30 0L46 6L54 -26L20 -46C10 -30 -10 -30 -20 -46Z", P.blue, 9); line(b, "M0 -32L0 46", 6); for (const y of [-14, 6, 26]) b.dot(8, y, 3.6, 3.6, INK); });
export const Tee = picture((b) => { const d = "M-20 -44L-55 -22L-44 6L-30 0L-30 50L30 49L30 0L44 6L55 -22L20 -44C10 -28 -10 -28 -20 -44Z"; fill(b, d, P.coral); for (const y of [2, 22]) fill(b, `M-28 ${y}L28 ${y}L28 ${y + 10}L-28 ${y + 10}Z`, P.cream); b.ink(d, 9, { tip: 0.85, from: 0.01, to: 0.01, again: 0 }); });
export const Doorway = picture((b) => { cut(b, block(-34, -54, 68, 106, 5), P.wood, 9); cut(b, block(-20, -40, 17, 32, 3), TAN, 6); cut(b, block(4, -40, 17, 32, 3), TAN, 6); cut(b, block(-20, 6, 17, 32, 3), TAN, 6); cut(b, block(4, 6, 17, 32, 3), TAN, 6); ball(b, 25, -1, 5.5, 5.5, P.mustard, 5); });

// ── Out and about ──
export const Bus = picture((b) => { for (const x of [-26, 26]) b.ink(`M${x} 38L${x} 50`, 16, even); cut(b, block(-44, -52, 88, 92, 13), P.mustard, 9); cut(b, block(-33, -34, 66, 34, 5), P.sky, 7); line(b, "M0 -33L0 -1", 6); b.dot(-26, 20, 7, 7, PAPER); b.dot(26, 20, 7, 7, PAPER); line(b, "M-10 21L10 20", 7); });
export const Car = picture((b) => { cut(b, "M-54 8C-54 -4 -44 -8 -34 -10L-20 -34C-16 -40 16 -41 22 -34L36 -10C48 -8 54 -2 54 10L52 28L-52 29Z", P.coral, 9); cut(b, "M-22 -11L-12 -28L-2 -29L-2 -11Z", P.sky, 6); cut(b, "M8 -11L8 -29L14 -28L25 -11Z", P.sky, 6); for (const x of [-28, 29]) ball(b, x, 28, 14, 14, P.stone, 9); });
export const Plane = picture((b) => { b.at(0, -6, -0.3, () => { cut(b, "M-4 -4L-22 -40L-6 -40L22 -5Z", P.blue); cut(b, "M-54 -26L-40 -26L-28 -8L36 -8C58 -6 58 14 36 15L-34 14C-46 12 -52 -8 -54 -26Z", PAPER, 9); cut(b, "M-8 6L-28 40L-10 40L22 7Z", P.blue); for (const x of [-10, 6, 22]) b.dot(x, 0, 3.4, 3.4, INK); }); line(b, "M-48 52L46 51", 9); });
export const Boat = picture((b) => { line(b, "M0 -54L0 20", 8); cut(b, "M6 -52C34 -30 42 -8 42 12L6 12Z", P.coral); cut(b, "M-6 -38C-24 -24 -34 -6 -36 12L-6 12Z", PAPER); cut(b, "M-52 22L52 21C48 40 38 50 28 50L-28 51C-38 50 -48 40 -52 22Z", P.wood, 9); });
export const Store = picture((b) => { cut(b, block(-42, -10, 84, 60, 3), P.cream, 9); cut(b, "M-10 12L20 12L20 50L-10 50Z", P.wood, 7); cut(b, "M-44 -50L44 -51L54 -14C54 4 32 6 27 -8C22 6 5 6 0 -8C-5 6 -22 6 -27 -8C-32 6 -54 4 -54 -14Z", P.coral, 9); fill(b, "M-14 -46L-24 -12C-20 -2 -8 -2 -4 -10L-2 -46Z", PAPER); fill(b, "M22 -47L30 -12C34 -2 46 -2 48 -12L38 -47Z", PAPER); });
const windows = (b, xs, ys) => { for (const x of xs) for (const y of ys) fill(b, block(x - 5.5, y - 6, 11, 12, 2), INK); };
export const Buildings = picture((b) => { cut(b, "M4 -22L50 -23L50 50L4 50Z", P.mustard, 9); cut(b, "M-50 -52L6 -53L6 50L-50 50Z", P.blue, 9); windows(b, [-34, -12], [-34, -10, 14]); windows(b, [20, 36], [-4, 18]); });
export const Tower = picture((b) => { cut(b, block(-32, -54, 64, 105, 4), LILAC, 9); windows(b, [-14, 14], [-36, -12, 12]); cut(b, "M-10 30L10 30L10 50L-10 50Z", P.wood, 6.5); });
export const Hospital = picture((b) => { cut(b, block(-46, -40, 92, 90, 6), PAPER, 9); const d = "M0 -30L0 4M-17 -13L17 -13"; b.ink(d, 21, even); b.ink(d, 11, { ...even, color: P.red }); cut(b, "M-12 24L12 24L12 50L-12 50Z", P.sky, 7); fill(b, block(-36, 24, 12, 12, 2), INK); fill(b, block(24, 24, 12, 12, 2), INK); });
export const Columns = picture((b) => { for (const x of [-32, 0, 32]) bar(b, `M${x} -8L${x} 30`, 9, PAPER, 13); cut(b, "M0 -54L54 -20L54 -9L-54 -8L-54 -20Z", P.cream, 9); cut(b, block(-54, 32, 108, 18, 4), P.stone, 8); ball(b, 0, -26, 7, 6, P.mustard, 5); });
export const Gate = picture((b) => { cut(b, "M-52 -36C-20 -28 20 -28 52 -37L48 -18L-48 -17Z", P.red, 9); bar(b, "M-30 -16L-33 52", 10, P.coral); bar(b, "M30 -16L33 52", 10, P.coral); bar(b, "M-40 4L40 3", 9, P.coral, 14); });
export const Flag = picture((b) => { bar(b, "M-36 -50L-36 54", 7, P.wood, 13); cut(b, "M-30 -50C-10 -60 10 -36 48 -48L46 2C14 14 -8 -10 -30 0Z", P.coral, 9); });

// ── Weather and what grows ──
export const Cloud = picture((b) => { cut(b, "M-30 34C-62 32 -60 -8 -32 -8C-30 -44 22 -48 28 -14C60 -16 62 34 30 34Z", PAPER, 9.5); fill(b, "M-42 22C-20 28 24 28 44 18C40 28 34 30 28 30L-30 30C-36 30 -40 26 -42 22Z", P.pale); });
export const Drop = picture((b) => { cut(b, "M2 -54C16 -28 40 -8 39 16C37 62 -37 62 -39 16C-40 -8 -14 -28 2 -54Z", P.blue, 9.5); line(b, "M-23 16C-22 28 -15 35 -5 37", 8, P.cream); });
export const Fire = picture((b) => { cut(b, "M2 -56C10 -34 42 -18 41 16C40 62 -40 62 -41 16C-41 0 -30 -10 -26 -22C-20 -14 -14 -12 -10 -10C-14 -28 -8 -44 2 -56Z", P.coral, 9.5); fill(b, "M2 -8C8 6 22 12 20 28C18 50 -18 50 -20 28C-20 14 -4 8 2 -8Z", P.mustard); });
export const Leaf = picture((b) => { cut(b, "M-38 38C-60 -20 -14 -54 50 -50C56 10 22 56 -38 38Z", P.leaf, 9.5); line(b, "M-54 54C-30 26 -6 2 26 -26", 7.5); line(b, "M-16 14L-18 -10M4 -6L24 -2", 5.5); });
export const Tree = picture((b) => { bar(b, "M0 8L0 52", 12, P.wood); cut(b, "M-24 20C-56 20 -58 -14 -36 -20C-36 -58 34 -60 36 -21C58 -14 56 20 24 20Z", P.leaf, 9.5); line(b, "M-14 -24C-10 -30 -4 -32 4 -31", 7, P.cream); });
export const Potted = picture((b) => { bar(b, "M0 14L0 -14", 7, P.leafDeep, 12); cut(b, "M0 -4C-6 -30 -28 -36 -46 -32C-44 -10 -22 4 0 -4Z", P.leaf); cut(b, "M0 -12C2 -40 22 -54 44 -50C44 -26 24 -8 0 -12Z", P.leaf); cut(b, "M-28 22L28 21L20 54L-20 54Z", P.coral); cut(b, block(-34, 9, 68, 16, 4), P.coral, 8); });
export const Recycle = picture((b) => { for (const [a, c] of [[0, P.leaf], [2.094, P.leafDeep], [4.189, "#b9d39c"]]) b.at(0, 5, a, () => { const d = "M-27 -20L-9 -47C-5 -52 5 -52 9 -47L15 -37"; b.ink(d, 25, even); cut(b, "M2 -26L31 -43L31 -10Z", c, 7.5); b.ink(d, 11, { ...even, color: c }); }); });

// ── Health ──
export const Stethoscope = picture((b) => { const d = "M-40 -48L-42 -18C-40 10 -4 10 -2 -18L-4 -48M-22 4L-22 24C-20 56 32 58 34 18"; b.ink(d, 22, even); b.ink(d, 9, { ...even, color: P.blue }); ball(b, 34, 2, 15, 15, P.mustard, 8); b.dot(34, 2, 5, 5, INK); });
export const FirstAid = picture((b) => { bar(b, "M-16 -30L-16 -45L16 -45L16 -30", 6, P.stone, 13); cut(b, block(-52, -32, 104, 80, 10), P.coral, 9); const d = "M0 -14L0 30M-22 8L22 8"; b.ink(d, 23, even); b.ink(d, 12, { ...even, color: PAPER }); });

// ── Work, money and the law ──
export const Scales = picture((b) => { line(b, "M0 -50L0 46M-42 -32L42 -34", 10); cut(b, block(-26, 42, 52, 13, 5), P.wood, 7.5); for (const x of [-38, 38]) { line(b, `M${x} -31L${x - 17} 6M${x} -31L${x + 17} 6`, 5.5); cut(b, `M${x - 21} 6L${x + 21} 5C${x + 16} 24 ${x - 16} 24 ${x - 21} 6Z`, P.mustard, 7.5); } });
export const Gavel = picture((b) => { b.at(6, -8, 0.72, () => { bar(b, "M0 4L0 62", 9, P.wood); cut(b, block(-32, -34, 64, 38, 5), P.wood, 9); line(b, "M-18 -32L-18 2M18 -32L18 2", 6.5); }); cut(b, block(-4, 40, 56, 15, 5), P.woodDeep, 8); });
export const Flask = picture((b) => { cut(b, "M-13 -46L-13 -14L-44 38C-48 48 -42 53 -34 53L34 53C42 53 48 48 44 38L13 -14L13 -46Z", PAPER, 9.5); fill(b, "M-24 14C-8 8 8 22 25 14L38 40C40 46 38 48 34 48L-34 48C-38 48 -40 46 -38 40Z", P.leaf); b.dot(-8, 32, 5.5, 5.5, PAPER); b.dot(12, 26, 4, 4, PAPER); cut(b, block(-21, -56, 42, 13, 5), P.coral, 7); });
export const Smartphone = picture((b) => { cut(b, block(-31, -55, 62, 110, 12), P.plumMid, 9); fill(b, block(-22, -40, 44, 74, 3), P.sky); b.dot(0, 44, 5, 5, PAPER); fill(b, "M-14 -10C-14 -26 14 -26 14 -10C14 2 0 4 -8 8L-8 1C-12 -1 -14 -5 -14 -10Z", P.coral); });
export const Loudspeaker = picture((b) => { cut(b, block(-34, -55, 68, 110, 9), P.plumMid, 9); ball(b, 0, -28, 12, 12, P.mustard, 7.5); ball(b, 0, 17, 23, 23, P.coral, 8.5); b.dot(0, 17, 8, 8, INK); });

// ── Play ──
export const Football = picture((b) => { ball(b, 0, 0, 51, 50, PAPER, 9.5); fill(b, "M0 -19L18 -6L11 15L-11 15L-18 -6Z", INK); line(b, "M0 -18L0 -44M17 -6L43 -15M11 15L26 39M-11 15L-26 39M-17 -6L-43 -15", 7); });
export const Basketball = picture((b) => { ball(b, 0, 0, 51, 50, "#f09a55", 9.5); line(b, "M0 -48L0 48M-48 0L48 -1M-35 -34C-10 -14 -10 14 -35 34M35 -34C10 -14 10 14 35 34", 6.5); });
