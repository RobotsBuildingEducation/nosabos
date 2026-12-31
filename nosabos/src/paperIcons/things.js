import { picture } from "./engine";
import * as marks from "./marks";
import { GOLD, GRAPE, HEART, INK, LILAC, P, PAPER, SKIN, STAR, TAN, ball, bar, block, bubble, calendar, cut, even, fill, heart, item, line, mark, open, page, pencil, person, plus, shut, star, tick } from "./tools";

// ── The six kinds of lesson ──
export const Book = picture((b) => shut(b, P.leaf, () => { cut(b, "M-19 -37L23 -38L23 -11L-19 -10Z", P.cream, 6); b.ink("M-8 -24L12 -24", 6.5, mark); }));
export const Writing = picture((b) => { b.ink("M-4 49C4 41 9 55 18 48C26 42 31 53 47 47", 7.5, mark); b.at(4, -10, 0, () => pencil(b), 0.98); });
export const OpenBook = picture((b) => open(b, P.mustard));
export const StoryPage = picture((b) => page(b, P.pink, () => {
  const scene = "M-24 -17L25 -18L25 14L-24 15Z";
  fill(b, scene, P.sky); b.dot(12, -8, 6, 6, P.mustard);
  fill(b, "M-24 15L-24 6C-16 -8 -6 -6 2 6C10 0 18 2 25 9L25 14Z", P.leafDeep);
  b.ink(scene, 6, { tip: 0.85, from: 0.01, to: 0.01, again: 0 }); line(b, "M-23 32L22 31", 7);
}));
const micHead = "M-21 -32C-21 -60 21 -60 21 -32L21 -4C21 22 -21 22 -21 -4Z";
const mic = (b, color = LILAC) => {
  b.ink("M0 28L0 50M-23 52L23 51", 10, mark); b.ink("M-38 -8C-36 40 36 40 38 -8", 10, mark);
  cut(b, micHead, color, 9); b.ink("M-19 -23L-3 -23M-19 -8L-3 -8", 6.5, mark);
};
export const Mic = picture((b) => mic(b), { mark: marks.mic });
const slash = (b) => { const d = "M-44 -46C-16 -16 16 14 44 46"; b.ink(d, 25, even); b.ink(d, 12, { ...even, color: P.red }); };
export const MicOff = picture((b) => { mic(b, P.stone); slash(b); });
export const Gamepad = picture((b) => {
  cut(b, "M-29 -31C-10 -35 10 -35 29 -31C48 -28 60 12 55 32C50 47 36 42 24 22C10 18 -10 18 -24 22C-36 42 -50 47 -55 32C-60 12 -48 -28 -29 -31Z", P.coral, 9);
  b.ink("M-27 -19L-27 7M-40 -6L-14 -6", 12, { color: P.cream, tip: 0.95, from: 0, to: 0, again: 0 });
  b.dot(33, -14, 7.5, 7.5, P.mustard); b.dot(19, 1, 7.5, 7.5, P.sky);
});

// ── Listening, speaking, reading ──
export const Speaker = picture((b) => {
  cut(b, "M-50 -17L-27 -18L0 -42C4 -15 4 15 1 42L-27 19L-50 17Z", P.mustard);
  line(b, "M17 -17C26 -8 26 8 17 18", 9.5); line(b, "M33 -34C52 -14 52 14 33 35", 9.5);
}, { mark: marks.speaker });
export const Headphones = picture((b) => {
  bar(b, "M-40 12C-46 -58 46 -58 40 12", 9, P.coral);
  for (const s of [-1, 1]) cut(b, `M${s * 26} 2L${s * 44} 4C${s * 57} 8 ${s * 57} 42 ${s * 44} 46L${s * 26} 48Z`, P.blue);
}, { mark: marks.headphones });
export const Talking = picture((b) => {
  b.at(-13, 4, 0, () => person(b, { shirt: P.blue }), 0.92);
  line(b, "M27 -30C34 -23 34 -13 27 -6", 9); line(b, "M42 -43C56 -28 56 -8 42 7", 9);
});
export const Translate = picture((b) => {
  b.at(-19, -17, -0.07, () => { cut(b, block(-34, -34, 66, 66, 9), P.blue); b.ink("M-19 19L-1 -21L17 19M-12 5L10 5", 10, { color: P.cream, tip: 0.9, from: 0, to: 0, again: 0 }); });
  b.at(21, 20, 0.05, () => { cut(b, block(-33, -33, 66, 66, 9), P.cream); b.ink("M0 -23L0 -14M-20 -11L20 -11M12 -10C6 6 -6 16 -20 21M-12 -9C-5 6 7 16 21 21", 7.5, { ...mark, tip: 0.85 }); });
});
export const Helper = picture((b) => {
  cut(b, "M-44 54C-45 26 -26 14 0 14C26 14 45 26 44 54Z", P.blue);
  ball(b, 0, -14, 30, 32, SKIN);
  fill(b, "M-30 -13C-36 -56 36 -56 30 -13C20 -18 12 -26 6 -32C-4 -22 -18 -15 -30 -13Z", "#5a3a4e");
  line(b, "M-29 -12C-18 -15 -4 -22 6 -32C12 -26 20 -18 29 -14", 6);
  b.ink("M-34 -14C-38 -64 38 -64 34 -14", 8, { ...mark, tip: 0.95 });
  for (const s of [-1, 1]) cut(b, `M${s * 26} -20L${s * 40} -19C${s * 46} -14 ${s * 46} 4 ${s * 40} 8L${s * 26} 9Z`, P.coral, 7);
  line(b, "M35 8C34 20 24 24 11 24", 7); b.dot(9, 24, 6.5, 5.5, INK);
  b.dot(-10, -4, 4, 5, INK); b.dot(11, -4, 4, 5, INK);
});
export const Keyboard = picture((b) => {
  cut(b, block(-55, -32, 110, 66, 10), P.pale);
  for (const [y, xs] of [[-15, [-37, -18, 1, 20, 38]], [2, [-37, -18, 1, 20, 38]]]) for (const x of xs) fill(b, block(x - 7, y - 6, 14, 12, 3), INK);
  fill(b, block(-28, 13, 56, 12, 4), INK);
}, { mark: marks.keyboard });
export const Waves = picture((b) => { for (const [x, h, c] of [[-44, 12, P.coral], [-22, 30, P.mustard], [0, 46, P.leaf], [22, 26, P.blue], [44, 14, LILAC]]) bar(b, `M${x} ${-h}L${x} ${h}`, 9, c, 13); });

// ── Talk ──
export const Chat = picture((b) => bubble(b, P.sky, () => { for (const x of [-21, 0, 21]) b.dot(x, -8, 6, 6, INK); }));
export const Message = picture((b) => bubble(b, P.leaf, () => line(b, "M-24 -17L25 -18M-24 -1L10 -1", 8)));
export const ChatHappy = picture((b) => bubble(b, P.mustard, () => { b.dot(-14, -19, 5, 6, INK); b.dot(14, -19, 5, 6, INK); line(b, "M-20 -5C-10 9 10 9 20 -5", 7.5); }));
export const ChatDone = picture((b) => bubble(b, P.leaf, () => tick(b, 0, -9, 0.82)));
export const ChatQuote = picture((b) => bubble(b, P.pink, () => { for (const x of [-15, 14]) { b.dot(x, -5, 9, 9, INK); line(b, `M${x - 6} -5C${x - 7} -17 ${x - 1} -23 ${x + 7} -25`, 7); } }));
export const Feedback = picture((b) => bubble(b, P.coral, () => star(b, 0, -9, 0.42, P.mustard, 7)));
export const TwoBubbles = picture((b) => {
  b.at(-14, -16, 0, () => cut(b, "M-41 -8C-42 -36 40 -38 41 -8C42 18 8 22 -8 20L-27 37L-24 14C-34 10 -41 3 -41 -8Z", P.sky));
  b.at(20, 20, 0, () => { cut(b, "M36 -6C37 -30 -35 -32 -36 -6C-37 18 -8 20 6 19L24 33L21 13C30 9 36 4 36 -6Z", P.mustard); for (const x of [-15, 1, 17]) b.dot(x, -5, 4.6, 4.6, INK); });
});
export const Megaphone = picture((b) => b.at(0, 2, -0.2, () => {
  cut(b, "M-22 14L-4 14L4 46L-14 47Z", P.mustard); cut(b, "M-50 -15L-22 -18L36 -44L37 40L-22 16L-49 13Z", P.coral); line(b, "M-21 -17L-21 15", 7); cut(b, "M36 -45C46 -44 47 40 37 41C30 38 29 -42 36 -45Z", P.cream, 7);
}));
export const CallOff = picture((b) => { const d = "M-55 14C-58 -6 -38 -22 0 -22C38 -22 58 -6 55 14C54 23 46 24 38 22L24 18C17 16 17 10 18 2C8 -2 -8 -2 -18 2C-17 10 -17 16 -24 18L-38 22C-46 24 -54 23 -55 14Z"; b.at(0, 2, 0, () => cut(b, d, P.cream, 9)); }, { mark: marks.callOff });
export const Letter = picture(item("letter"), { pen: 1.35 });

// ── Books, cards and paper ──
export const Cards = picture((b) => {
  b.at(-12, 0, -0.24, () => cut(b, block(-28, -42, 56, 82, 8), P.blue));
  b.at(13, 3, 0.12, () => { cut(b, block(-29, -43, 58, 84, 8), P.cream); star(b, 0, -2, 0.44, P.coral, 7); });
});
export const Quiz = picture((b) => {
  let d = ""; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, r = i % 2 ? 43 : 54; d += `${d ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }
  cut(b, `${d}Z`, LILAC); const q = "M-15 -14C-17 -33 17 -35 16 -13C16 0 1 0 1 12"; b.ink(q, 21, even); b.ink(q, 11, { ...even, color: P.cream }); ball(b, 1, 28, 7, 7, P.cream, 6);
});
export const Help = picture((b) => { ball(b, 0, 0, 50, 49, P.sky, 9); b.ink("M-18 -13C-20 -36 20 -38 19 -13C19 2 1 2 1 14", 12, { ...mark, tip: 0.9 }); b.dot(1, 30, 7.5, 7.5, INK); }, { mark: marks.help });
const tag = "M-30 -52L30 -53L31 50L1 26L-30 51Z";
export const Bookmark = picture((b) => cut(b, tag, PAPER, 10), { mark: marks.bookmark });
const fullTag = (color, shine) => picture((b) => { cut(b, tag, color, 9.5); line(b, "M-18 -38L-18 8", 6, shine); });
export const BookmarkFull = fullTag(P.coral, "#ffd9cd");
// What the menu button turns into while a note is being saved.
export const BookmarkSaved = fullTag("#ecc94b", "#fff6c9");
export const BookmarkPlus = picture((b) => { cut(b, tag, PAPER, 9.5); line(b, "M0 -32L0 2M-17 -15L17 -15", 10); });
export const Copy = picture((b) => { cut(b, block(-46, -50, 62, 70, 9), P.pale); cut(b, block(-16, -22, 62, 72, 9), PAPER); line(b, "M-1 2L31 1M-1 19L31 18M-1 34L16 34", 6.5); }, { mark: marks.copy });
export const Notes = picture((b) => page(b, PAPER, () => line(b, "M-22 -28L2 -29M-22 -8L22 -9M-22 11L22 10M-22 30L8 30", 7), P.sky));
export const FullPage = picture((b) => page(b, P.sky, () => line(b, "M-22 -28L2 -29M-22 -8L22 -9M-22 11L22 10M-22 30L22 29", 7)));
export const Draft = picture((b) => { b.at(-6, 0, 0, () => page(b, P.cream, () => line(b, "M-22 -26L0 -27M-22 -6L10 -7M-22 14L-4 14", 7))); b.at(22, 18, 0, () => pencil(b, P.coral), 0.62); });
export const List = picture((b) => { cut(b, block(-42, -52, 84, 104, 8), P.cream); [[-28, P.coral], [2, P.mustard], [32, P.leaf]].forEach(([y, c]) => { ball(b, -23, y, 8.5, 8.5, c, 6); line(b, `M-4 ${y}L27 ${y - 1}`, 7); }); });
export const Todo = picture((b) => { cut(b, block(-42, -48, 84, 100, 8), P.cream); cut(b, block(-18, -56, 36, 17, 5), P.mustard, 7); line(b, "M-29 -21L-22 -13L-10 -28M-29 8L-22 16L-10 1", 8, P.leafDeep); line(b, "M3 -20L28 -21M3 9L28 8M-28 34L28 33", 7); });
export const Newspaper = picture((b) => { cut(b, block(-51, -40, 102, 82, 6), PAPER); fill(b, "M-41 -30L41 -31L41 -17L-41 -16Z", INK); cut(b, "M-40 -4L-4 -5L-4 29L-40 30Z", P.sky, 6); line(b, "M10 -3L40 -3M10 12L40 12M10 28L30 28", 7); });

// ── The app's own tools ──
export const Gear = picture((b) => {
  let d = ""; for (let i = 0; i < 8; i++) for (const [t, r] of [[-0.3, 36], [-0.2, 53], [0.2, 54], [0.3, 37]]) { const a = ((i + t) / 8) * Math.PI * 2 + 0.12; d += `${d ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }
  cut(b, `${d}Z`, P.pale); ball(b, 0, 0, 15, 14.5, P.cream, 8);
}, { mark: marks.gear });
export const Lock = picture((b) => { bar(b, "M-19 -6C-24 -56 24 -57 19 -6", 7, P.pale, 14); cut(b, block(-36, -10, 72, 60, 8), P.mustard); b.dot(0, 13, 8, 8, INK); line(b, "M0 16L0 32", 9); });
export const Key = picture(item("key"), { pen: 1.3, mark: marks.key });
export const Trash = picture((b) => { cut(b, "M-35 -26L35 -27L29 51L-28 52Z", P.pale); cut(b, "M-14 -38C-15 -55 15 -56 14 -38", P.pale, 8); cut(b, block(-45, -40, 90, 16, 5), P.coral); line(b, "M-13 -10L-10 36M13 -10L10 36", 7); }, { mark: marks.trash });
export const Disk = picture((b) => { cut(b, "M-47 -48L30 -49L48 -31L48 48L-47 49Z", P.blue); cut(b, "M-25 -47L20 -48L20 -20L-25 -19Z", P.cream, 7); fill(b, "M4 -42L13 -42L13 -26L4 -26Z", INK); cut(b, "M-30 6L30 5L30 47L-30 48Z", PAPER, 7); });
export const Bolt = picture((b) => cut(b, "M12 -55L-36 8L-7 9L-14 54L37 -12L7 -13Z", P.mustard, 9.5));
export const Wand = picture((b) => { bar(b, "M-42 46L10 -8", 11, P.plumMid); bar(b, "M2 0L11 -9", 11, P.cream); star(b, 19, -20, 0.62, P.mustard, 8); b.dot(-28, -30, 5.5, 5.5, P.coral); b.ink("M-42 -8L-33 -8M44 25L44 36", 8, { color: P.coral, tip: 0.9, again: 0 }); });
const spark = (x, y, r) => `M${x} ${y - r}C${x + r * 0.16} ${y - r * 0.3} ${x + r * 0.3} ${y - r * 0.16} ${x + r} ${y}C${x + r * 0.3} ${y + r * 0.16} ${x + r * 0.16} ${y + r * 0.3} ${x} ${y + r}C${x - r * 0.16} ${y + r * 0.3} ${x - r * 0.3} ${y + r * 0.16} ${x - r} ${y}C${x - r * 0.3} ${y - r * 0.16} ${x - r * 0.16} ${y - r * 0.3} ${x} ${y - r}Z`;
export const Sparkles = picture((b) => { cut(b, spark(-8, 6, 47), P.mustard); cut(b, spark(35, -34, 22), P.coral, 7); cut(b, spark(36, 38, 16), P.sky, 6.5); });
export const Shuffle = picture((b) => {
  const go = (d, tip, c) => { b.ink(d, 25, even); cut(b, tip, c); b.ink(d, 11, { ...even, color: c }); };
  go("M-49 27C-14 28 -8 -26 28 -27", "M24 -47L52 -27L25 -7Z", P.coral); go("M-49 -27C-14 -28 -8 26 28 27", "M24 7L52 27L25 47Z", P.blue);
});
export const Link = picture((b) => b.at(0, 0, -0.78, () => { const r = (x) => `M${x - 14} -15L${x + 14} -15C${x + 34} -15 ${x + 34} 15 ${x + 14} 15L${x - 14} 15C${x - 34} 15 ${x - 34} -15 ${x - 14} -15`; for (const [x, c] of [[-22, P.blue], [22, P.mustard]]) { b.ink(r(x), 23, even); b.ink(r(x), 9, { ...even, color: c }); } b.ink("M-22 -15L-6 -15", 23, even); b.ink("M-26 -15L-4 -15", 9, { ...even, color: P.blue }); }), { mark: marks.link });
export const Share = picture((b) => { line(b, "M-32 1L33 -33M-32 1L33 35", 10); ball(b, -32, 1, 18, 18, P.coral); ball(b, 33, -33, 17, 17, P.mustard); ball(b, 33, 35, 17, 17, P.blue); }, { mark: marks.share });
export const Send = picture((b) => { cut(b, "M-53 -4L52 -48L22 46L-9 18Z", PAPER, 9); cut(b, "M52 -48L-9 18L-14 47L4 30Z", P.blue, 7); line(b, "M52 -48L-9 18", 6); }, { mark: marks.send });
export const Download = picture((b) => { cut(b, "M-50 14L-32 14L-24 28L24 28L32 14L50 14L50 50L-50 50Z", P.pale); cut(b, "M-13 -53L13 -53L13 -20L33 -20L0 16L-33 -20L-13 -20Z", P.coral); });
export const Eye = picture((b) => { cut(b, "M-55 0C-34 -38 34 -38 55 0C34 38 -34 38 -55 0Z", PAPER, 9); ball(b, 0, 0, 19, 20, P.blue, 7); b.dot(0, 0, 9, 9.5, INK); b.dot(6, -7, 4.5, 4.5, PAPER); });
export const Tiles = picture((b) => { [[-48, -48, P.coral], [5, -48, P.mustard], [-48, 5, P.leaf], [5, 5, P.blue]].forEach(([x, y, c]) => cut(b, block(x, y, 43, 43, 8), c)); });
export const Devices = picture((b) => { cut(b, block(-55, -44, 86, 62, 7), P.pale); line(b, "M-12 20L-12 40M-32 42L6 41", 9); cut(b, block(10, -14, 40, 66, 8), P.coral); fill(b, block(18, -5, 24, 40, 3), P.cream); });
export const QrCode = picture((b) => { cut(b, block(-52, -52, 104, 104, 10), PAPER); for (const [x, y] of [[-25, -25], [25, -25], [-25, 25]]) { fill(b, block(x - 16, y - 16, 32, 32, 4), INK); fill(b, block(x - 9, y - 9, 18, 18, 2), PAPER); b.dot(x, y, 5, 5, INK); } for (const [x, y] of [[14, 14], [36, 16], [25, 27], [14, 38], [37, 37]]) fill(b, block(x - 5.5, y - 5.5, 11, 11, 2), INK); });
export const Door = picture((b) => { cut(b, "M-36 -52L20 -53L20 50L-36 51Z", P.cream); cut(b, "M-36 -52L-2 -38L-2 56L-36 51Z", P.wood); b.dot(-11, 6, 5, 5, INK); const d = "M12 2L42 2"; b.ink(d, 23, even); cut(b, "M36 -20L56 2L36 24Z", P.coral, 8); b.ink(d, 10, { ...even, color: P.coral }); });
export const Camera = picture((b) => { cut(b, block(-49, -49, 98, 98, 25), P.pink, 10); ball(b, 0, 1, 24, 24, P.mustard, 9); b.dot(0, 1, 11, 11, PAPER); b.dot(30, -30, 6.5, 6.5, INK); });

// ── Time ──
const clock = (b, color = P.cream, y = 0, r = 48) => { ball(b, 0, y, r, r - 1, color, 9.5); line(b, `M0 ${y - r * 0.6}L0 ${y + 1}L${r * 0.42} ${y + r * 0.22}`, 9); };
export const Clock = picture((b) => clock(b), { mark: marks.clock });
export const ClockOff = picture((b) => { clock(b, P.stone); slash(b); });
export const Alarm = picture((b) => { line(b, "M-28 34L-40 51M28 34L40 51", 11); ball(b, -31, -36, 16, 15, P.coral); ball(b, 31, -36, 16, 15, P.coral); clock(b, P.cream, 4, 41); });
export const Stopwatch = picture((b) => { cut(b, block(-12, -56, 24, 18, 5), P.coral); line(b, "M32 -34L41 -43", 12); clock(b, P.mustard, 8, 43); });
export const ClockBack = picture((b) => { clock(b, P.sky, 2, 42); b.ink("M-52 -8C-52 -40 -22 -56 6 -52", 9, mark); cut(b, "M-58 -22L-37 -20L-51 0Z", P.coral, 7); });
export const Hourglass = picture((b) => { cut(b, "M-30 -42C-30 -14 -8 -10 -8 0C-8 10 -30 14 -30 42L30 42C30 14 8 10 8 0C8 -10 30 -14 30 -42Z", P.sky); fill(b, "M-19 -20L19 -21C16 -12 6 -8 0 -2C-6 -8 -16 -12 -19 -20Z", P.mustard); fill(b, "M-24 38C-20 22 -8 20 0 14C8 20 20 22 24 38Z", P.mustard); for (const y of [-54, 40]) cut(b, block(-40, y, 80, 14, 5), P.wood, 7.5); });
export const Calendar = picture((b) => calendar(b, P.coral, () => { for (const [x, y] of [[-24, 5], [0, 5], [24, 5], [-24, 27], [0, 27]]) b.dot(x, y, 6.5, 6, INK); b.dot(24, 27, 7.5, 7, P.coral); }));
export const CalendarDone = picture((b) => calendar(b, P.leaf, () => tick(b, 0, 17, 0.92, P.leaf)), { mark: marks.calendarDone });
export const CalendarStar = picture((b) => calendar(b, P.blue, () => star(b, 0, 16, 0.44, P.mustard, 6.5)));

// ── Good news, bad news ──
export const Star = picture((b) => star(b));
export const StarBlue = picture((b) => cut(b, STAR, P.sky));
export const Heart = picture((b) => heart(b, 0, 4, 1.06));
export const HeartPlus = picture((b) => { heart(b, 0, 4, 1.06); plus(b, 0, -3, 0.72); });
export const HeartBeat = picture((b) => { heart(b, 0, 4, 1.06); const d = "M-60 2L-22 2L-11 -18L5 23L15 2L60 2"; b.ink(d, 19, { ...even, wobble: 0.3 }); b.ink(d, 8, { ...even, color: P.cream }); });
export const HeartBroken = picture((b) => { heart(b, 0, 4, 1.06, P.stone); line(b, "M2 -24L-11 -6L9 6L-3 27L1 46", 8.5); });
// Two hands clasped into a heart, the lighter one lying over the other
export const Hands = picture((b) => b.at(0, 4, 0, () => {
  fill(b, HEART, "#b9784f");
  fill(b, "M0 -29C14 -54 44 -52 49 -28C51 -17 47 -6 40 4L27 -8C20 -15 10 -16 3 -9L-3 -3C-8 2 -15 0 -18 -5C-20 -9 -19 -13 -16 -16Z", SKIN);
  b.ink("M0 -29L-16 -15C-20 -10 -18 -3 -13 -1C-9 1 -5 -1 -2 -4L4 -9C10 -15 20 -14 26 -8L40 5", 8, { tip: 0.9, again: 0 });
  line(b, "M16 7L27 18M1 18L13 30", 7.5);
  b.ink(HEART, 9, { tip: 0.9, from: 0.01, to: 0.01, again: 0 });
}, 1.1));
export const Trophy = picture((b) => {
  b.ink("M-28 -36C-58 -40 -54 2 -20 2M28 -36C58 -40 54 2 20 2", 9.5, mark); line(b, "M0 14L0 36", 14);
  cut(b, "M-32 -50L32 -51C32 -12 22 16 0 17C-22 16 -32 -12 -32 -50Z", P.mustard); cut(b, block(-27, 34, 54, 18, 5), P.wood); fill(b, "M-20 -40L-11 -40C-11 -20 -8 -8 -3 2C-14 -4 -20 -20 -20 -40Z", P.cream);
});
const scallop = (n, a0, r0, r1) => { let d = ""; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + a0, r = i % 2 ? r0 : r1; d += `${d ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; } return `${d}Z`; };
export const Badge = picture((b) => { cut(b, scallop(9, 0.1, 44, 54), P.leaf); tick(b, 0, 1, 1); });
export const Medal = picture((b) => { cut(b, "M-30 -54L-8 -54L6 -18L-14 -12Z", P.coral); cut(b, "M30 -54L8 -54L-6 -18L14 -12Z", P.blue); ball(b, 0, 19, 32, 32, P.mustard, 9); star(b, 0, 19, 0.36, P.cream, 6); });
export const Rosette = picture((b) => { cut(b, "M-24 14L-34 56L-14 47L0 58L4 20Z", P.blue); cut(b, "M24 14L34 56L14 47L0 58L-4 20Z", P.blue); b.at(0, -14, 0, () => cut(b, scallop(9, 0.1, 35, 43), P.coral)); ball(b, 0, -14, 19, 19, P.cream, 7); });
export const Crown = picture((b) => { cut(b, "M-46 38L-54 -28L-26 -4L0 -46L26 -4L54 -28L46 38Z", P.mustard, 9); line(b, "M-44 22L44 21", 7); for (const [x, y, c] of [[-54, -30, P.coral], [0, -47, P.coral], [54, -30, P.coral]]) ball(b, x * 0.97, y, 8, 8, c, 6); });
export const Done = picture((b) => { ball(b, 0, 0, 50, 49, P.leaf, 9); tick(b, 0, 1, 1.06); });
export const Ticked = picture((b) => { cut(b, block(-46, -46, 92, 92, 14), P.leaf, 9); tick(b, 0, 1, 1.1); });
export const Alert = picture((b) => { cut(b, "M-8 -48C-4 -56 4 -56 8 -48L53 38C57 46 52 50 44 50L-44 50C-52 50 -57 46 -53 38Z", P.mustard, 9.5); b.ink("M0 -22L0 14", 13, { ...mark, tip: 0.85 }); b.dot(0, 32, 7.5, 7.5, INK); });
export const AlertRound = picture((b) => { ball(b, 0, 0, 50, 49, P.coral, 9); const d = "M0 -26L0 6"; b.ink(d, 23, even); b.ink(d, 12, { ...even, color: P.cream }); ball(b, 0, 27, 8, 8, P.cream, 6); });
export const Gift = picture((b) => {
  cut(b, block(-41, -8, 82, 60, 5), P.pink); cut(b, block(-49, -26, 98, 24, 5), P.rose); fill(b, "M-10 -22L10 -22L10 48L-10 48Z", P.mustard); line(b, "M-10 -22L-10 48M10 -22L10 48", 6);
  cut(b, "M0 -27C-14 -56 -42 -60 -42 -43C-42 -29 -20 -27 0 -27Z", P.mustard, 7.5); cut(b, "M0 -27C14 -56 42 -60 42 -43C42 -29 20 -27 0 -27Z", P.mustard, 7.5);
});
export const Ticket = picture((b) => b.at(0, 0, -0.14, () => { cut(b, "M-55 -32L55 -32L55 -13C42 -10 42 10 55 13L55 32L-55 32L-55 13C-42 10 -42 -10 -55 -13Z", P.mustard, 9); b.ink("M22 -24L22 -14M22 -5L22 5M22 14L22 24", 7, { ...even }); star(b, -14, 0, 0.36, P.coral, 6.5); }));
export const Target = picture((b) => { ball(b, -3, 4, 47, 46, P.coral, 9); b.dot(-3, 4, 31, 30, P.cream); ball(b, -3, 4, 17, 16, P.coral, 6.5); line(b, "M-3 4L38 -36", 9); cut(b, "M30 -44L44 -57L45 -44L58 -43L45 -29L32 -30Z", P.blue, 7); });
export const Smile = picture((b) => face2(b, "M-24 12C-12 29 12 29 24 12"));
export const Meh = picture((b) => face2(b, "M-21 18L21 17", P.stone));
export const Sad = picture((b) => face2(b, "M-22 27C-11 11 11 11 22 27", P.pale));
function face2(b, mouth, color = P.mustard) { ball(b, 0, 0, 50, 49, color, 9); b.dot(-17, -12, 7, 8.5, INK); b.dot(17, -12, 7, 8.5, INK); line(b, mouth, 9); }
export const ThumbUp = picture((b) => { cut(b, "M-16 -6C-2 -16 0 -32 2 -48C6 -60 24 -54 21 -36L16 -12L42 -12C54 -10 54 4 47 9C52 18 49 28 41 30C42 40 34 46 26 46L-16 44Z", SKIN); cut(b, block(-52, -10, 34, 58, 6), P.blue); });
export const ThumbDown = picture((b) => b.at(0, 0, 0, () => { cut(b, "M-16 6C-2 16 0 32 2 48C6 60 24 54 21 36L16 12L42 12C54 10 54 -4 47 -9C52 -18 49 -28 41 -30C42 -40 34 -46 26 -46L-16 -44Z", SKIN); cut(b, block(-52, -48, 34, 58, 6), P.coral); }));

// ── People ──
export const Person = picture((b) => person(b));
export const PersonGlad = picture((b) => { person(b, { shirt: P.leaf }); b.dot(-8, -17, 3.6, 4.4, INK); b.dot(9, -17, 3.6, 4.4, INK); line(b, "M-9 -7C-4 -1 5 -1 10 -7", 5); });
export const PersonDone = picture((b) => { b.at(-10, 0, 0, () => person(b, { shirt: P.blue })); tick(b, 33, 30, 0.72, P.leaf); });
export const PersonPlus = picture((b) => { b.at(-10, 0, 0, () => person(b, { shirt: P.coral })); plus(b, 36, 30, 0.72, P.leaf); });
export const PersonHeart = picture((b) => { b.at(-9, 0, 0, () => person(b, { shirt: LILAC, long: true })); heart(b, 32, 30, 0.5, P.coral, 7); });
export const People = picture((b) => { person(b, { x: -28, y: -4, k: 0.66, shirt: P.leaf, skin: "#c98d62", long: true }); person(b, { x: 28, y: -4, k: 0.66, shirt: P.mustard }); person(b, { y: 8, k: 0.84, shirt: P.coral, skin: "#e2ab7d", hair: "#33203c" }); });
export const Family = picture((b) => { person(b, { x: -15, y: 3, k: 0.9, shirt: P.blue, long: true }); person(b, { x: 29, y: 25, k: 0.56, shirt: P.mustard, skin: "#e2ab7d" }); });
export const Woman = picture((b) => person(b, { shirt: P.pink, long: true }));
export const Man = picture((b) => person(b, { shirt: P.blue, skin: "#d9a074", hair: "#33203c" }));
export const Student = picture((b) => { b.at(0, 9, 0, () => person(b, { shirt: P.leaf, skin: "#d9a074" }), 0.92); cut(b, "M0 -57L44 -40L0 -23L-44 -40Z", P.plumMid, 8); line(b, "M40 -39L41 -14", 7); b.dot(41, -10, 6, 7, P.mustard); });
export const Calm = picture((b) => { cut(b, "M-28 52L-26 30C-52 14 -50 -52 2 -52C38 -52 44 -22 42 -8L52 10L41 15C42 32 34 36 14 34L14 52Z", LILAC, 9); heart(b, -2, -10, 0.46, P.coral, 7); });
export const Body = picture((b) => { ball(b, 0, -38, 15, 16, SKIN); cut(b, "M-20 -18L20 -18C42 -14 44 10 46 24L32 26L22 4L22 54L4 54L0 28L-4 54L-22 54L-22 4L-32 26L-46 24C-44 10 -42 -14 -20 -18Z", P.leaf); });
export const Walker = picture((b) => { ball(b, 6, -42, 13, 13, SKIN); bar(b, "M0 14L-20 50M2 14L16 30L18 52", 9, P.deep, 14); bar(b, "M-2 -10L-22 10M6 -10L24 4", 8, SKIN, 13); cut(b, "M-10 -24C2 -30 14 -26 16 -14L12 18L-12 18Z", P.coral, 8); });
export const Runner = picture((b) => { ball(b, 18, -42, 13, 13, SKIN); bar(b, "M-4 14L-22 28L-46 24M4 12L24 24L18 52", 9, P.deep, 14); bar(b, "M2 -14L-22 -20L-32 -4M12 -10L28 4L44 -8", 8, SKIN, 13); cut(b, "M2 -26C14 -32 26 -26 24 -14L10 18L-14 14Z", P.mustard, 8); });

// ── Places and ways to get there ──
export const Pin = picture((b) => { cut(b, "M0 55C-16 32 -39 12 -39 -14C-39 -66 39 -66 39 -14C39 12 16 32 0 55Z", P.coral, 9.5); ball(b, 0, -15, 14.5, 14.5, P.cream, 7.5); });
export const TalkingBook = picture((b) => { b.at(-12, 2, 0, () => shut(b, P.leaf, () => { cut(b, "M-19 -37L23 -38L23 -11L-19 -10Z", P.cream, 6); }), 0.86); line(b, "M33 -22C40 -12 40 4 33 14", 9); line(b, "M47 -35C60 -18 60 12 47 28", 9); });
export const Paw = picture((b) => { cut(b, "M0 -2C17 -2 24 12 34 22C44 34 36 51 19 48C8 46 -8 46 -19 48C-36 51 -44 34 -34 22C-24 12 -17 -2 0 -2Z", TAN); for (const [x, y, r, turn] of [[-41, -3, 10, -0.35], [-17, -31, 11, -0.12], [17, -32, 11, 0.12], [41, -4, 10, 0.35]]) b.at(x, y, turn, () => ball(b, 0, 0, r, r * 1.35, TAN, 8)); });
export const Wallet = picture((b) => { cut(b, "M-34 -26L30 -46L38 -20L-30 -14Z", P.leaf, 7.5); cut(b, block(-50, -24, 96, 70, 9), P.wood, 9); cut(b, "M20 0L52 -1C55 -1 55 25 52 25L20 25C8 24 8 1 20 0Z", P.mustard, 7.5); b.dot(25, 12, 5.5, 5.5, INK); });
export const Path = picture((b) => { const d = "M-16 37L20 37C48 37 48 0 18 0L-18 0C-48 0 -48 -37 -20 -37L16 -37"; b.ink(d, 23, even); b.ink(d, 9, { ...even, color: PAPER }); ball(b, -35, 37, 17, 17, PAPER, 8); ball(b, 35, -37, 17, 17, PAPER, 8); });
export const Party = picture((b) => { cut(b, "M-50 50L-24 -18L20 26Z", P.mustard); line(b, "M-37 17L-16 38M-29 -4L4 30", 6.5); line(b, "M-4 -14C-10 -30 4 -36 -2 -52M12 4C22 -12 34 -2 46 -14M24 22C36 14 42 24 53 18", 7.5); ball(b, 22, -34, 8, 8, P.coral, 6); ball(b, 46, -40, 7, 7, P.sky, 6); ball(b, 48, 42, 7, 7, P.leaf, 6); });
export const Map = picture(item("map"), { pen: 1.45 });
export const Compass = picture((b) => { ball(b, 0, 0, 51, 50, P.cream, 10); cut(b, "M26 -29L10 11L-10 -8Z", P.coral, 7); cut(b, "M-26 29L10 11L-10 -8Z", P.blue, 7); });
export const Navigate = picture((b) => cut(b, "M40 -50L10 52L-8 8L-52 -8Z", P.coral, 9.5));
export const Signpost = picture((b) => { bar(b, "M0 -46L0 52", 9, P.wood); cut(b, "M-36 -46L34 -47L52 -31L34 -15L-36 -14Z", P.mustard); cut(b, "M36 -4L-32 -5L-50 11L-32 27L36 26Z", P.blue); });
export const Globe = picture((b) => { ball(b, 0, 0, 51, 50, P.water, 9.5); fill(b, "M-40 -26C-26 -46 -4 -48 4 -40C10 -30 -8 -26 -8 -14C-10 0 -26 4 -34 -4C-40 -10 -44 -18 -40 -26Z", P.leaf); fill(b, "M8 -4C22 -14 42 -8 44 4C42 24 24 42 14 38C6 30 16 20 8 12C2 6 2 0 8 -4Z", P.leaf); fill(b, "M-26 20C-16 16 -6 22 -8 32C-12 40 -24 36 -26 20Z", P.leaf); line(b, "M-40 -26C-26 -46 -4 -48 4 -40C10 -30 -8 -26 -8 -14C-10 0 -26 4 -34 -4M44 4C42 -8 22 -14 8 -4C2 0 2 6 8 12C16 20 6 30 14 38", 5.5); });
export const House = picture((b) => { cut(b, "M-38 -8L38 -9L38 50L-38 51Z", P.cream); cut(b, "M0 -52L56 -4L40 6L0 -28L-40 6L-56 -4Z", P.coral); cut(b, "M-12 14L12 13L12 50L-12 50Z", P.wood, 7.5); });
export const School = picture((b) => { b.ink("M0 -32L0 -58", 7, mark); cut(b, "M1 -58L24 -51L1 -43Z", P.coral, 6); cut(b, "M-54 -2L54 -3L54 50L-54 51Z", P.mustard); cut(b, "M-26 50L-26 -12L0 -36L26 -12L26 50Z", P.cream); cut(b, "M-10 24L10 24L10 50L-10 50Z", P.wood, 7); ball(b, 0, 0, 8.5, 8.5, P.sky, 6); for (const x of [-40, 40]) fill(b, block(x - 6, 14, 12, 15, 2), INK); });
export const Cap = picture((b) => { cut(b, "M-29 -2L-28 26C-14 40 14 40 28 26L29 -2Z", P.plumMid); cut(b, "M0 -38L56 -13L0 13L-56 -13Z", P.plumMid); line(b, "M45 -10L46 22", 8); cut(b, "M46 18L53 38L39 38Z", P.mustard, 6.5); });
export const Briefcase = picture((b) => { bar(b, "M-17 -28L-17 -44L17 -44L17 -28", 6, P.wood, 13); cut(b, block(-52, -30, 104, 76, 9), P.wood, 9); line(b, "M-50 2C-24 12 24 12 50 1", 7); cut(b, block(-10, -2, 20, 17, 4), P.mustard, 7); });
export const Coffee = picture(item("coffee"), { pen: 1.35 });

// ── Money ──
export const Bitcoin = picture((b) => { ball(b, 0, 0, 51, 50, "#f7a13b", 9.5); b.at(1, 0, 0.16, () => { const d = "M-13 -25L-13 25M-15 -25L5 -25C21 -24 20 -2 4 -1L-12 -1M4 -1C25 0 23 25 5 25L-15 25M-6 -36L-6 -26M6 -36L6 -26M-6 26L-6 36M6 26L6 36"; b.ink(d, 9, { tip: 1, from: 0, to: 0, again: 0, color: PAPER }); }); });
export const Coin = picture((b) => { ball(b, 0, 0, 51, 50, P.mustard, 9.5); b.ink("M18 -17C12 -28 -17 -28 -17 -12C-17 3 18 -3 18 14C17 29 -14 28 -20 16M0 -36L0 36", 9, { ...mark, tip: 0.9 }); });
export const Chart = picture((b) => { cut(b, block(-50, 6, 28, 44, 4), P.coral); cut(b, block(-14, -20, 28, 70, 4), P.mustard); cut(b, block(22, -50, 28, 100, 4), P.leaf); });
export const Sun = picture((b) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; bar(b, `M${Math.cos(a) * 40} ${Math.sin(a) * 40}L${Math.cos(a) * 51} ${Math.sin(a) * 51}`, 6, P.mustard, 11); } ball(b, 0, 0, 28, 27, P.mustard, 9); });
export const Moon = picture((b) => { cut(b, "M14 -51C-22 -50 -46 -24 -45 6C-43 36 -16 54 12 51C28 49 40 40 47 26C20 32 -6 16 -8 -10C-9 -28 0 -42 14 -51Z", P.mustard, 9.5); cut(b, spark(31, -24, 17), P.cream, 6.5); });
export const Sprout = picture((b) => { bar(b, "M0 52C-2 30 2 14 0 -6", 7, P.leafDeep, 13); cut(b, "M0 2C-6 -30 -34 -40 -53 -36C-52 -10 -30 8 0 2Z", P.leaf); cut(b, "M0 -12C2 -42 28 -54 50 -50C50 -24 30 -6 0 -12Z", P.leaf); });
export const Dice = picture((b) => b.at(0, 0, 0.14, () => { cut(b, block(-44, -44, 88, 88, 16), PAPER, 9.5); for (const [x, y] of [[-20, -20], [20, -20], [0, 0], [-20, 20], [20, 20]]) b.dot(x, y, 7.5, 7.5, x || y ? INK : P.red); }));
