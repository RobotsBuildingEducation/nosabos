import { INK, P } from "./brush";
import { clump, flower } from "./cards";

// Everything that stands up out of the pop-up book. Origin is the middle of
// the foot, 100 units to a world unit, like every other cutout.
const NIGHT = { page: "#5b4169", slab: "#6c4f7b", lit: "#8d6b93", wall: "#a184ab", wallDeep: "#7f6189" };

// ── The table the book lies on ──
export const DESK = { light: ["#d79a72", "#c4835f", "#a9684d"], dark: ["#47304f", "#3a2745", "#2b1b34"] };
export function desk({ fill, ink, at }, [base, deep, line]) {
  fill("M-2400 -2400H2400V0H-2400Z", base, { streaks: false });
  for (const [y, h] of [[-2150, 300], [-1480, 330], [-760, 290]]) fill(`M-2400 ${y}C-900 ${y - 14} 700 ${y + 16} 2400 ${y - 6}V${y + h}C900 ${y + h - 14} -800 ${y + h + 12} -2400 ${y + h}Z`, deep, { streaks: false });
  for (const y of [-2150, -1850, -1480, -1150, -760, -470]) ink(`M-2400 ${y}C-900 ${y - 14} 700 ${y + 16} 2400 ${y - 6}`, 7, { color: line, tip: 0.7, again: 0 });
  // Grain, and the ring of a cup that is always put down in the same place
  for (const [x, y, w] of [[-1900, -1980, 420], [-1150, -1680, 520], [260, -2010, 380], [900, -1640, 460], [-700, -1300, 380], [1300, -980, 420], [-1700, -920, 520], [-300, -620, 460], [700, -300, 520], [-1400, -260, 420]]) ink(`M${x} ${y}c${w * 0.3} -18 ${w * 0.6} 14 ${w} -4M${x + 60} ${y + 34}c${w * 0.2} -10 ${w * 0.4} 8 ${w * 0.6} 0`, 6, { color: line, tip: 0.2, again: 0 });
  at(760, -1290, 0, () => ink("M-74 0C-76 -64 72 -66 74 -2C74 58 -70 60 -74 8M-58 14C-52 44 40 46 56 8", 9, { color: line, tip: 0.3 }));
}
export function pencil({ fill, ink }) {
  fill("M-236 -40H150V0H-236Z", P.mustard); fill("M-236 -14H150V0H-236Z", "#dd9a4c"); fill("M150 -40L214 -20L150 0Z", "#f3dcc6"); fill("M194 -28L216 -20L194 -13Z", P.plum);
  fill("M-262 -40H-232V0H-262Z", P.stone); fill("M-300 -39C-306 -30 -306 -10 -300 -1H-262V-39Z", P.pink);
  ink("M-300 -40H150L215 -20L150 0H-298C-308 -8 -308 -32 -298 -40M150 -40C142 -28 142 -12 150 0M-232 -40V0M-262 -40V0M-228 -26H140M-247 -38V-2", 6, { tip: 0.5 });
}
export function scissors({ fill, ink, dot }) {
  fill("M-10 -70L196 -128L206 -114L10 -46Z", P.stone); fill("M-10 -52L200 -8L208 -24L8 -76Z", "#eadfe3");
  ink("M-10 -70L196 -128L207 -114L10 -46M-8 -50L200 -8L209 -24L20 -72", 6, { tip: 0.4 });
  for (const [x, y, r] of [[-74, -100, -0.3], [-78, -22, 0.35]]) { ink(`M${x - 40} ${y}C${x - 44} ${y - 34} ${x + 38} ${y - 36} ${x + 42} ${y - 2 + r * 10}C${x + 40} ${y + 30} ${x - 36} ${y + 32} ${x - 40} ${y + 4}`, 23, { tip: 1, from: 0, to: 0 }); ink(`M${x - 40} ${y}C${x - 44} ${y - 34} ${x + 38} ${y - 36} ${x + 42} ${y - 2 + r * 10}C${x + 40} ${y + 30} ${x - 36} ${y + 32} ${x - 40} ${y + 4}`, 12, { color: P.coral, tip: 1, from: 0, to: 0 }); }
  ink("M-34 -84L4 -62M-38 -34L4 -58", 15, { tip: 0.9 }); dot(6, -60, 8, 8, P.mustard);
}
export function snips({ fill, ink }) {
  for (const [d, c] of [["M-120 -30L-70 -66L-52 -22Z", P.coral], ["M-30 -80L22 -92L30 -50L-14 -44Z", P.leaf], ["M50 -30C62 -60 104 -60 110 -26L84 -6Z", P.blue], ["M-20 -18L16 -28L24 -4L-14 0Z", P.mustard], ["M128 -84L160 -76L142 -48Z", P.pink]]) { fill(d, c, { streaks: false }); ink(d, 4.6, { tip: 0.4 }); }
}
// A jam jar of brushes, standing behind the book
export function brushes(b) {
  const { fill, ink, dot } = b;
  for (const [x, l, r, tip, c] of [[-46, 330, -0.2, P.coral, P.wood], [-14, 392, -0.05, P.plumMid, P.blue], [22, 356, 0.1, P.leafDeep, P.woodDeep], [50, 300, 0.27, P.mustard, P.wood]]) b.at(x, -60, r, () => {
    fill(`M-8 0L-7 ${-l + 90}H8L9 0Z`, c); fill(`M-10 ${-l + 92}H11V${-l + 58}H-10Z`, P.stone); fill(`M-12 ${-l + 58}C-24 ${-l + 30} -8 ${-l + 14} 2 ${-l - 6}C10 ${-l + 16} 24 ${-l + 34} 13 ${-l + 58}Z`, tip);
    ink(`M-9 0L-8 ${-l + 92}M10 0L9 ${-l + 92}M-11 ${-l + 92}V${-l + 58}H13V${-l + 92}H-11M-12 ${-l + 58}C-24 ${-l + 30} -8 ${-l + 14} 2 ${-l - 6}C10 ${-l + 16} 24 ${-l + 34} 13 ${-l + 58}M0 ${-l + 46}V${-l + 24}`, 5.4, { tip: 0.45 });
  });
  fill("M-92 -176C-100 -176 -104 -150 -104 -120L-98 0H98L104 -120C104 -150 100 -176 92 -176Z", P.pale); fill("M-103 -96C-50 -84 40 -106 103 -94L98 0H-98Z", P.waterDeep); fill("M-80 -160C-88 -150 -88 -110 -84 -40H-66C-70 -100 -70 -140 -64 -162Z", P.cream, { streaks: false });
  fill("M-98 -196H98V-172H-98Z", P.stone);
  ink("M-92 -174C-102 -172 -104 -150 -104 -120L-98 0H98L104 -120C104 -150 102 -172 92 -174M-99 -196H99V-172H-99V-194M-102 -96C-50 -84 40 -106 102 -94", 7, { tip: 0.5 }); dot(-20, -60, 7, 5, P.plumMid); dot(16, -40, 5, 5, P.plumMid);
}
export function inkPot(b) {
  const { fill, ink } = b;
  fill("M-108 0C-120 -60 -112 -110 -64 -130H64C112 -110 120 -60 108 0Z", P.plum); fill("M-88 -14C-98 -60 -90 -92 -58 -110L-40 -108C-66 -90 -72 -60 -64 -14Z", P.plumMid, { streaks: false });
  fill("M-52 -168H52V-128H-52Z", P.night); fill("M-62 -200H62V-164H-62Z", P.coral); fill("M10 -200H62V-164H14Z", P.red);
  fill("M-62 -84H66V-26H-62Z", P.cream); ink("M-62 -84H67V-26H-63V-82M-40 -58C-20 -76 -8 -36 10 -56C22 -68 32 -46 46 -56", 5.4, { tip: 0.4 });
  ink("M-106 -2C-120 -60 -112 -110 -64 -130M64 -130C112 -110 120 -60 107 -2M-108 0H108M-52 -164V-130M52 -164V-130M-63 -200H63V-164H-63V-198M-24 -196V-170M8 -196V-170", 7, { tip: 0.45 });
}

// ── Things to look at ──
export function signpost({ fill, ink, dot }) {
  fill("M-11 0L-9 -168H9L12 0Z", P.wood); fill("M3 0L3 -168H9L12 0Z", P.woodDeep);
  ink("M-12 -2L-10 -168M12 -2L10 -166M-10 -169L10 -168", 5.6, { tip: 0.5 });
  fill("M-60 -158L46 -164L68 -142L48 -118L-58 -114Z", P.cream); ink("M-60 -158L46 -164L69 -142L48 -118L-58 -113L-61 -156M-40 -142C-24 -150 -14 -134 2 -142S28 -136 38 -144M-38 -128L10 -131", 5.6, { tip: 0.45 });
  fill("M50 -104L-46 -106L-66 -86L-44 -64L52 -66Z", P.mustard); ink("M50 -104L-46 -106L-67 -86L-44 -64L52 -66L51 -102M-34 -90C-20 -96 -8 -82 8 -88S26 -84 36 -90M-28 -76H14", 5.6, { tip: 0.45 });
  dot(0, -140, 4, 4, INK); dot(0, -85, 4, 4, INK);
  for (const [r, l] of [[-0.7, 26], [-0.2, 34], [0.4, 28], [0.9, 22]]) ink(`M${r * 20} 0l${Math.sin(r) * l} ${-Math.cos(r) * l}`, 5, { color: P.leafDark, tip: 0.3 });
}
export function chest(b) {
  const { fill, ink, dot } = b;
  // The lid never did close over all of it
  fill("M-68 -92C-66 -128 60 -132 70 -96L66 -78H-64Z", P.woodDeep); fill("M-56 -84C-40 -104 -20 -90 -6 -102C10 -112 26 -92 56 -96L58 -66H-58Z", P.mustard, { streaks: false });
  for (const [x, y] of [[-36, -86], [-8, -94], [24, -90], [44, -84]]) { dot(x, y, 12, 9, P.mustard); ink(`M${x - 12} ${y}C${x - 12} ${y - 12} ${x + 12} ${y - 12} ${x + 12} ${y}`, 4, { tip: 0.4, again: 0 }); }
  fill("M-70 -70H72L68 0H-66Z", P.wood); fill("M30 -70H72L68 0H32Z", P.woodDeep); fill("M-70 -70H72V-54H-70Z", P.coral); fill("M-16 -76H18V-38H-14Z", P.mustard);
  ink("M-72 -71H73L68 0M-71 -70L-66 -1H68M-70 -53H-16M18 -53H70M-68 -92C-66 -129 60 -133 71 -96M-68 -94L-64 -74M71 -96L66 -74M-16 -76H19V-37H-15ZM1 -62V-52M-46 -50L-44 -4M46 -50L44 -4", 5.8, { tip: 0.45 });
}
// Somebody's homework, and the lunch that got in its way
export function picnic(b) {
  const { fill, ink, dot } = b;
  ink("M-84 -72L-104 0M-66 -72L-50 0M66 -72L50 0M84 -72L106 0", 17, { tip: 0.9, from: 0, to: 0 }); ink("M-84 -72L-104 -2M-66 -72L-50 -2M66 -72L50 -2M84 -72L106 -2", 7.5, { color: P.wood, tip: 1, from: 0, to: 0 });
  fill("M-124 -92L122 -96L126 -74L-122 -70Z", P.wood); fill("M-122 -80L126 -84L126 -74L-122 -70Z", P.woodDeep);
  ink("M-125 -92L123 -96L127 -74M127 -74L-123 -69L-126 -90", 6, { tip: 0.45 });
  fill("M-20 -95L38 -97L46 -58L22 -48L-2 -56L-14 -50Z", P.coral); fill("M2 -96L18 -96L24 -48L10 -52Z", P.cream); ink("M-20 -94L-14 -50L-2 -56L22 -48L46 -58L38 -96", 5, { tip: 0.4 });
  // Books, one of them face down
  fill("M-108 -112L-46 -114V-93L-108 -91Z", P.blue); fill("M-102 -130L-52 -132L-50 -113L-101 -111Z", P.pink); ink("M-109 -112L-45 -114V-94M-108 -110V-92M-102 -130L-51 -133L-49 -114M-102 -129L-101 -112M-104 -102H-50", 5, { tip: 0.45 });
  fill("M-22 -98L10 -124L44 -98L40 -92L10 -114L-18 -92Z", P.leafDeep); ink("M-22 -98L10 -125L45 -98M-18 -94L10 -114L40 -94", 5, { tip: 0.4 });
  // Teapot
  fill("M66 -98C56 -124 72 -140 88 -140C106 -140 116 -122 108 -98Z", P.cream); dot(88, -146, 5, 5, P.coral); ink("M66 -98C55 -124 72 -141 88 -141C107 -141 117 -122 108 -98M110 -124C126 -132 124 -104 108 -108M66 -118C56 -120 54 -130 48 -132M76 -138H100", 5.2, { tip: 0.4 });
}
export function sprout(b) {
  const { fill, ink, at, dot } = b;
  const blade = (r, l, w, tone) => at(0, -2, r, () => { fill(`M0 0C${-w} ${-l * 0.3} ${-w * 0.8} ${-l * 0.8} 2 ${-l}C${w * 0.8} ${-l * 0.75} ${w} ${-l * 0.3} 0 0Z`, tone); ink(`M-4 -6C${-w} ${-l * 0.35} ${-w * 0.8} ${-l * 0.8} 2 ${-l}C${w * 0.8} ${-l * 0.75} ${w} ${-l * 0.36} 6 -8M1 ${-l * 0.2}L2 ${-l * 0.74}`, 5.6, { tip: 0.4 }); });
  blade(-1.0, 78, 20, P.leafDeep); blade(1.05, 74, 20, P.leafDeep);
  ink("M0 0C-6 -50 8 -90 2 -126", 13, { tip: 0.9 }); ink("M0 0C-6 -50 8 -90 2 -124", 5, { color: P.leaf, tip: 1 });
  blade(-0.55, 88, 21, P.leaf); blade(0.6, 92, 21, P.leaf);
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; at(2 + Math.cos(a) * 24, -140 + Math.sin(a) * 23, a + 1.57, () => { fill("M0 18C-20 8 -18 -20 0 -24C18 -20 20 8 0 18Z", P.pink); ink("M-12 6C-18 -14 -8 -24 0 -24C10 -24 18 -12 13 6", 5, { tip: 0.4 }); }); }
  dot(2, -140, 15, 14, P.mustard); ink("M-12 -140C-14 -158 18 -158 17 -140C16 -124 -10 -124 -12 -136", 4.6, { tip: 0.4 });
}

// ── By the river ──
export function willow(b) {
  const { fill, ink } = b;
  fill("M-34 0C-20 -60 -30 -120 -8 -190L30 -196C14 -130 26 -60 46 0Z", P.woodDeep); fill("M-34 0C-20 -60 -30 -120 -8 -190L6 -192C-10 -120 -2 -50 2 0Z", "#b9766a");
  ink("M-34 -2C-20 -60 -30 -120 -10 -180M45 -2C26 -60 14 -130 28 -184M8 -60C4 -84 10 -100 6 -118M-14 -40L-10 -56", 7, { tip: 0.4 });
  const crown = "M-206 -170C-226 -260 -150 -344 -60 -346C-10 -396 110 -384 140 -326C206 -306 226 -230 204 -170C150 -200 90 -214 0 -212C-90 -214 -150 -200 -206 -170Z";
  // Curtains of leaves, the far ones first
  const hang = (list, tone, line) => { for (const [x, y, l, w, s] of list) { fill(`M${x - w} ${y}C${x - w + s} ${y + l * 0.5} ${x - w * 0.5 + s} ${y + l * 0.86} ${x + s} ${y + l}C${x + w * 0.8 + s} ${y + l * 0.8} ${x + w + s} ${y + l * 0.4} ${x + w} ${y}Z`, tone, { streaks: false }); if (line) ink(`M${x - w} ${y + 24}C${x - w + s} ${y + l * 0.5} ${x - w * 0.5 + s} ${y + l * 0.86} ${x + s} ${y + l}C${x + w * 0.8 + s} ${y + l * 0.8} ${x + w + s} ${y + l * 0.46} ${x + w} ${y + 30}M${x} ${y + 30}C${x + s * 0.4} ${y + l * 0.4} ${x + s * 0.6} ${y + l * 0.6} ${x + s * 0.8} ${y + l * 0.78}`, 5.4, { tip: 0.35, again: 0 }); } };
  hang([[-150, -230, 128, 32, 4], [-60, -230, 96, 34, -4], [70, -230, 92, 34, 4], [160, -230, 120, 30, -4]], P.leafDark);
  fill(crown, P.leafDeep);
  b.within(crown, () => fill("M-200 -250C-190 -330 -90 -350 -40 -330C20 -390 130 -370 140 -310C180 -300 200 -270 190 -240C120 -270 60 -256 0 -262C-80 -256 -140 -270 -200 -250Z", P.leaf));
  hang([[-184, -206, 160, 25, -6], [-126, -224, 118, 28, 5], [-10, -226, 74, 27, 3], [112, -226, 104, 29, -5], [178, -210, 156, 25, 7]], P.leafDeep, true);
  ink("M-207 -180C-226 -260 -150 -344 -62 -346M-60 -348C-10 -396 110 -384 140 -328M140 -326C200 -308 224 -240 207 -182M-120 -290C-104 -308 -84 -308 -72 -296M14 -330C30 -346 56 -344 66 -330M92 -270C104 -284 124 -282 132 -268M-40 -270C-28 -280 -12 -280 -4 -268", 7.4, { tip: 0.4 });
}
export function poplars(b) {
  const { fill, ink, within } = b;
  for (const [x, h, w, a, c] of [[-74, 270, 42, P.leafDeep, P.leafDark], [72, 296, 46, P.leafDeep, P.leafDark], [-4, 344, 50, P.leaf, P.leafDeep]]) {
    fill(`M${x - 9} 0L${x - 6} -60H${x + 8}L${x + 11} 0Z`, P.woodDeep); ink(`M${x - 10} -2L${x - 7} -50M${x + 12} -2L${x + 9} -50`, 5.4, { tip: 0.4 });
    const d = `M${x} ${-h}C${x + w * 0.7} ${-h * 0.86} ${x + w * 1.15} ${-h * 0.5} ${x + w * 0.8} ${-h * 0.2}C${x + w * 0.4} ${-h * 0.09} ${x - w * 0.5} ${-h * 0.09} ${x - w * 0.86} ${-h * 0.2}C${x - w * 1.15} ${-h * 0.5} ${x - w * 0.6} ${-h * 0.84} ${x} ${-h}Z`;
    fill(d, a); within(d, () => fill(`M${x + 6} ${-h}C${x + 10} ${-h * 0.7} ${x - 14} ${-h * 0.4} ${x + 4} 0H${x + 90}V${-h}Z`, c));
    ink(`M${x} ${-h - 2}C${x + w * 0.7} ${-h * 0.86} ${x + w * 1.15} ${-h * 0.5} ${x + w * 0.8} ${-h * 0.2}M${x + w * 0.66} ${-h * 0.15}C${x + w * 0.3} ${-h * 0.09} ${x - w * 0.5} ${-h * 0.09} ${x - w * 0.86} ${-h * 0.2}C${x - w * 1.15} ${-h * 0.5} ${x - w * 0.6} ${-h * 0.84} ${x - 4} ${-h + 6}M${x - w * 0.4} ${-h * 0.5}l12 -26M${x - w * 0.1} ${-h * 0.66}l10 -24M${x - w * 0.5} ${-h * 0.3}l12 -20`, 6.4, { tip: 0.4 });
  }
}
// Where the boats sleep. One of them is too long for it.
export function boathouse(b) {
  const { fill, ink, hatch } = b;
  fill("M-132 0L-128 -150L124 -154L132 0Z", P.coral); fill("M88 -152L124 -154L132 0H94Z", P.red);
  for (const x of [-98, -66, 70, 98]) ink(`M${x} -146L${x - 1} -6`, 3.8, { tip: 0.4, again: 0 });
  fill("M-46 0V-104C-40 -130 48 -132 54 -106V0Z", P.night);
  fill("M-30 -62C0 -74 20 -74 40 -60C46 -30 30 -10 8 -4C-14 -10 -32 -34 -30 -62Z", P.blue); fill("M-30 -62C0 -74 20 -74 40 -60L38 -48C14 -58 -10 -58 -28 -48Z", P.cream); ink("M-30 -62C0 -75 20 -75 41 -60C46 -30 30 -10 8 -4C-14 -10 -34 -34 -31 -60M-28 -47C-10 -58 14 -58 38 -48M6 -52L8 -8", 5.4, { tip: 0.45 });
  ink("M-47 -2V-104C-40 -131 48 -133 55 -106V-2", 6, { tip: 0.45 });
  fill("M-160 -138L-12 -236L10 -238L158 -146L146 -122L0 -206L-148 -116Z", P.plumMid); fill("M-112 -150L0 -222L108 -154Z", P.cream); fill("M-160 -138L-12 -236L10 -238L0 -206L-148 -116Z", P.plum);
  ink("M-161 -138L-12 -237M-14 -236L11 -239M10 -238L160 -146L146 -121L0 -206L-148 -115L-160 -136M-132 -2L-128 -124M132 -2L126 -128", 6.4, { tip: 0.45 });
  fill("M-14 -186H18V-158H-14Z", P.deep); ink("M-15 -187H19V-157H-15ZM2 -186V-158", 4.6, { tip: 0.4 });
  // An oar left leaning
  ink("M-112 0L-86 -128", 12, { tip: 1, from: 0, to: 0 }); ink("M-112 0L-86 -128", 5, { color: P.wood, tip: 1, from: 0, to: 0 }); fill("M-92 -120C-100 -150 -84 -168 -74 -168C-64 -160 -66 -134 -80 -118Z", P.mustard); ink("M-92 -120C-100 -150 -84 -169 -74 -169C-63 -160 -66 -134 -80 -118Z", 5, { tip: 0.4 });
  hatch(-122, -110, 40, 60, { n: 5 });
}
export function boat({ fill, ink }) {
  fill("M-92 -44C-50 -36 50 -36 96 -50C88 -20 66 -2 40 0H-44C-70 -4 -86 -22 -92 -44Z", P.mustard); fill("M-88 -26C-40 -14 50 -16 90 -32C82 -12 62 -2 40 0H-44C-68 -4 -80 -14 -88 -26Z", "#dd9a4c");
  fill("M-82 -44C-50 -54 50 -56 86 -50C50 -38 -50 -38 -82 -44Z", P.plum);
  ink("M-93 -44C-50 -36 50 -36 97 -50C88 -20 66 -2 40 0H-44C-70 -4 -86 -22 -93 -42M-82 -46C-50 -55 50 -57 88 -51M-88 -26C-40 -14 50 -16 88 -32", 6, { tip: 0.45 });
  ink("M-20 -48L-74 -10M26 -50L82 -4", 11, { tip: 1, from: 0, to: 0 }); ink("M-20 -48L-74 -10M26 -50L82 -4", 4.4, { color: P.wood, tip: 1, from: 0, to: 0 });
}
export function duck({ fill, ink, dot }) {
  fill("M-44 -8C-50 -26 -40 -38 -30 -30C-14 -38 4 -36 8 -36C4 -62 18 -72 32 -70C48 -66 50 -46 38 -34C42 -14 24 0 0 0C-24 2 -40 0 -44 -8Z", P.cream); fill("M-24 -22C-10 -30 8 -26 12 -18C4 -8 -14 -8 -24 -22Z", P.stone);
  fill("M44 -58L64 -52L44 -46Z", P.coral); dot(32, -56, 3.6, 4, INK);
  ink("M-44 -8C-50 -26 -40 -39 -30 -31C-14 -38 0 -37 9 -36C4 -62 18 -73 32 -71C48 -66 50 -46 38 -34C42 -14 24 0 0 0C-24 2 -38 0 -43 -6M-24 -22C-14 -8 4 -8 12 -18M45 -58L65 -52L45 -46", 5, { tip: 0.45 });
}
export function reeds({ fill, ink, at }) {
  for (const [x, r, l, c] of [[-34, -0.24, 84, 0], [-18, -0.08, 104, 1], [0, 0.03, 78, 0], [14, 0.12, 112, 1], [32, 0.28, 82, 0]]) at(x, 0, r, () => {
    ink(`M0 0C-4 ${-l * 0.4} 4 ${-l * 0.7} 0 ${-l}`, 6, { color: P.leafDark, tip: 0.5 });
    if (c) { fill(`M-8 ${-l}C-9 ${-l - 26} 8 ${-l - 26} 8 ${-l}C8 ${-l + 14} -7 ${-l + 14} -8 ${-l}Z`, P.woodDeep); ink(`M-8 ${-l}C-9 ${-l - 27} 9 ${-l - 27} 8 ${-l}C8 ${-l + 14} -7 ${-l + 14} -8 ${-l + 2}M0 ${-l - 20}V${-l - 34}`, 4.4, { tip: 0.4 }); }
  });
  for (const [x, r, l] of [[-46, -0.6, 60], [-8, -0.34, 70], [22, 0.4, 66], [46, 0.7, 54]]) at(x, 0, r, () => { fill(`M-8 0C-10 ${-l * 0.6} -2 ${-l * 0.8} 2 ${-l}C6 ${-l * 0.7} 10 ${-l * 0.4} 8 0Z`, P.leafDeep, { streaks: false }); ink(`M-8 -2C-10 ${-l * 0.6} -2 ${-l * 0.8} 2 ${-l}C6 ${-l * 0.7} 10 ${-l * 0.4} 8 -2`, 4.6, { tip: 0.4 }); });
}
export function cloudOn(b) {
  b.ink("M-60 -190V-90M52 -190V-86", 3, { tip: 1 });
  b.at(0, -10, 0, () => { b.fill("M-128 -8C-142 -34 -112 -56 -88 -44C-78 -80 -28 -88 -12 -60C12 -82 54 -72 58 -42C90 -56 128 -36 120 -8Z", P.cream); b.ink("M-126 -10C-142 -34 -112 -57 -88 -44C-78 -80 -28 -88 -12 -62M-12 -60C12 -82 54 -72 58 -42C90 -56 126 -38 120 -10M-112 -7H70", 6, { tip: 0.4 }); });
}

// ── The courtyard at night ──
const tiles = ({ fill, ink }, x0, x1, y, tone) => { for (let x = x0, i = 0; x < x1; x += 34, i++) { fill(`M${x} ${y}C${x + 4} ${y - 26} ${x + 32} ${y - 26} ${x + 36} ${y}Z`, tone, { streaks: false }); ink(`M${x} ${y}C${x + 4} ${y - 27} ${x + 32} ${y - 27} ${x + 36} ${y}`, 5, { tip: 0.45, again: 0 }); } };
export function gate(b) {
  const { fill, ink, dot } = b;
  fill("M-146 0L-140 -290L138 -296L146 0Z", NIGHT.wall); fill("M92 -294L138 -296L146 0H98Z", NIGHT.wallDeep);
  // A door the shape of a keyhole
  const hole = "M-64 0V-120C-92 -150 -72 -226 0 -236C72 -226 92 -150 64 -120V0Z";
  fill("M-84 0V-116C-112 -160 -84 -252 0 -260C84 -252 112 -160 84 -116V0Z", P.coral); fill(hole, P.night);
  b.within(hole, () => { fill("M-90 0H90V-40C40 -56 -40 -30 -90 -48Z", NIGHT.slab, { streaks: false }); fill("M-52 -40C-56 -92 -20 -108 -8 -84C6 -112 52 -96 44 -40Z", P.leafDark, { streaks: false }); dot(18, -170, 13, 13, P.cream); });
  for (let i = 0; i < 9; i++) { const a = Math.PI * (1.12 - i * 0.155); ink(`M${Math.cos(a) * 76} ${-164 - Math.sin(a) * 74}L${Math.cos(a) * 94} ${-164 - Math.sin(a) * 94}`, 4.6, { tip: 0.5, again: 0 }); }
  ink("M-64 -2V-120C-92 -150 -72 -227 0 -237C72 -227 92 -150 64 -120V-2M-85 -2V-116C-112 -160 -84 -253 0 -261C84 -253 112 -160 85 -116V-2", 6, { tip: 0.5 });
  ink("M-146 -2L-140 -286M146 -2L139 -290", 6.4, { tip: 0.45 });
  fill("M-164 -286H162V-316H-164Z", P.deep); tiles(b, -166, 150, -310, P.blue); ink("M-166 -286H164M-165 -310V-288M163 -310V-288", 6.4, { tip: 0.5 });
  fill("M-18 -336H20V-372C12 -392 -10 -392 -18 -372Z", NIGHT.wall); dot(1, -354, 9, 12, P.mustard); ink("M-19 -334V-372C-10 -393 12 -393 21 -372V-334M1 -388V-412", 5.4, { tip: 0.45 });
}
export function courtWall(b, flip = 1) {
  const { fill, ink } = b;
  b.at(0, 0, 0, () => {
    fill("M-226 0L-222 -168L222 -176L226 0Z", NIGHT.wall); fill("M-226 0L-224 -44L224 -48L226 0Z", P.deep);
    ink("M-224 -44L224 -48", 5, { tip: 0.6 }); for (let i = 0; i < 12; i++) ink(`M${-200 + i * 36} -44l17 -18l17 17`, 4.2, { tip: 0.5, again: 0, color: P.pale });
    fill("M-236 -164H236V-188H-236Z", P.deep); tiles(b, -238, 214, -184, P.blue); ink("M-238 -163L238 -168M-226 -2L-223 -160M226 -2L223 -164", 6, { tip: 0.5 });
    for (const [x, y] of [[-150, -120], [-110, -96], [20, -128], [60, -104], [160, -92]]) ink(`M${x} ${y}h26M${x + 28} ${y + 1}v11`, 3.8, { tip: 0.3, again: 0 });
    for (const [x, y, r, t] of [[132, -172, 34, 0], [164, -140, 36, 1], [146, -98, 30, 2], [178, -72, 26, 0.6], [96, -186, 26, 1.4]]) clump(b, x, y, r, [P.leafDeep, P.leafDark], t);
    for (const [x, y] of [[120, -186], [160, -160], [140, -112], [184, -82], [94, -198]]) flower(b, x, y, P.pink, 11);
  }, flip, 1);
}
const PAPER = { coral: [P.coral, P.red], mustard: [P.mustard, "#dd9a4c"], pink: [P.pink, P.rose], cream: [P.cream, "#f0cf9a"] };
export function lantern({ fill, ink, dot }, shape, tone) {
  const [a, c] = PAPER[tone];
  if (shape === "long") { fill("M-24 -92C-32 -70 -32 -34 -24 -14H24C32 -34 32 -70 24 -92Z", a); fill("M6 -92H24C32 -70 32 -34 24 -14H8C14 -40 14 -66 6 -92Z", c, { streaks: false }); ink("M-24 -92C-33 -70 -33 -34 -24 -14M24 -92C33 -70 33 -34 24 -14M-29 -70H29M-30 -52H30M-29 -34H29", 4.8, { tip: 0.45 }); }
  else if (shape === "star") { const d = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 19 : 44, t = -Math.PI / 2 + (i * Math.PI) / 5; return `${Math.cos(t) * r} ${-52 + Math.sin(t) * r}`; }); fill(`M${d.join("L")}Z`, a); fill(`M${d.slice(0, 5).join("L")}L0 -52Z`, c, { streaks: false }); ink(`M${d.join("L")}L${d[0]}`, 5, { tip: 0.6 }); }
  else { dot(0, -52, 40, 34, a); fill("M8 -86C46 -84 52 -26 8 -18C26 -40 26 -66 8 -86Z", c, { streaks: false }); ink("M-10 -86C-50 -80 -50 -24 -10 -18M10 -86C50 -80 50 -24 10 -18M-2 -86C-22 -66 -22 -38 -2 -18M4 -86C22 -66 22 -38 4 -18", 4.8, { tip: 0.45 }); }
  if (shape !== "star") { fill("M-15 -98H15V-86H-15ZM-13 -20H13V-9H-13Z", P.plum, { streaks: false }); ink("M0 -9V4M-5 -8L-7 2M5 -8L7 2", 3.6, { tip: 0.4 }); }
  ink("M0 -116V-96", 4, { tip: 0.9 });
}
export function mast({ fill, ink, dot }) {
  fill("M-8 0L-6 -332H7L9 0Z", P.wood); fill("M2 0V-332H7L9 0Z", P.woodDeep); ink("M-9 -2L-7 -330M10 -2L8 -330M-26 0H28", 5.4, { tip: 0.5 });
  dot(0, -342, 13, 13, P.mustard); ink("M-13 -342C-13 -360 14 -360 13 -342C13 -326 -12 -326 -13 -338M-7 -120C2 -112 4 -112 8 -118M-7 -210C0 -204 4 -204 8 -208", 5, { tip: 0.45 });
}
export function fountain(b) {
  const { fill, ink, dot } = b;
  // The water goes up behind the rim and comes down in front of the bowl
  fill("M-16 -40L-11 -112H12L18 -40Z", P.stone); fill("M4 -40L3 -112H12L18 -40Z", P.stoneDeep); ink("M-17 -40L-11 -110M18 -40L12 -110", 5.6, { tip: 0.5 });
  fill("M-58 -128C-50 -104 -20 -100 0 -100C22 -100 52 -104 60 -128Z", P.stone); ink("M-59 -128C-50 -103 -20 -99 0 -99C22 -99 52 -103 61 -128M-62 -129H63", 6, { tip: 0.5 });
  ink("M-3 -130C-8 -178 -46 -176 -50 -122M4 -130C10 -180 48 -178 52 -122M0 -130V-166", 9, { color: P.pale, tip: 0.5, again: 0 }); ink("M-8 -138C-14 -168 -36 -168 -42 -140M10 -138C16 -170 38 -170 44 -140", 3.6, { tip: 0.3, again: 0 });
  dot(0, -172, 6, 7, P.cream); dot(-30, -180, 4, 5, P.pale); dot(34, -182, 4, 5, P.pale);
}
export function basin(b) {
  const { fill, ink } = b;
  fill("M-122 -52C-126 -30 -118 -8 -108 0H108C118 -8 126 -30 122 -52Z", P.stone); fill("M40 -48L122 -52C126 -30 118 -8 108 0H52Z", P.stoneDeep);
  for (let i = 0; i < 7; i++) { const x = -90 + i * 30; fill(`M${x} -34L${x + 11} -23L${x} -12L${x - 11} -23Z`, i % 2 ? P.coral : P.mustard, { streaks: false }); ink(`M${x} -34L${x + 11} -23L${x} -12L${x - 11} -23Z`, 3.6, { tip: 0.5, again: 0 }); }
  fill("M-130 -62H130V-46H-130Z", P.cream); ink("M-132 -62H132V-46H-131V-61M-121 -46C-126 -26 -116 -6 -108 0H108C118 -8 125 -28 122 -46", 6.2, { tip: 0.45 });
}
// The water, seen from above
export function pool({ dot, ink }) {
  dot(0, -46, 132, 44, P.stone); dot(0, -45, 114, 33, P.water); dot(16, -36, 60, 9, P.waterDeep);
  ink("M-130 -40C-140 -100 136 -104 131 -44M-112 -44C-112 -88 112 -90 113 -46C108 -4 -108 -2 -112 -40", 5.4, { tip: 0.5 });
  ink("M-70 -56c20 -8 34 6 54 -2M20 -62c16 -7 28 5 44 -2M-40 -26c14 -6 26 4 40 -2", 5, { color: P.cream, tip: 0.3 });
}
export function lemonTree(b) {
  const { fill, ink, dot } = b;
  ink("M0 -56C-4 -90 6 -110 2 -140", 15, { tip: 0.9 }); ink("M0 -56C-4 -90 6 -110 2 -140", 6, { color: P.wood, tip: 1 });
  for (const [x, y, r, t] of [[-34, -146, 36, 0], [36, -150, 38, 1], [0, -186, 44, 2]]) clump(b, x, y, r, [P.leafDeep, P.leafDark], t);
  for (const [x, y] of [[-40, -128], [24, -132], [52, -164], [-14, -176], [22, -206], [-52, -166]]) { dot(x, y, 12, 10, P.mustard, 0.5); ink(`M${x - 11} ${y - 3}C${x - 6} ${y - 14} ${x + 10} ${y - 12} ${x + 13} ${y + 3}`, 4.2, { tip: 0.4, again: 0 }); }
  fill("M-40 -60H40L30 0H-30Z", P.coral); fill("M10 -60H40L30 0H8Z", P.red); fill("M-46 -70H46V-54H-46Z", P.coral); ink("M-47 -70H47V-54H-46V-69M-39 -52L-30 -1H30L39 -52M-30 -30L-14 -42L2 -30L18 -42L32 -32", 6, { tip: 0.45 });
}
export function moon(b) {
  b.ink("M4 -250V-134", 3, { tip: 1 });
  b.fill("M14 -134C-50 -134 -76 -72 -48 -30C-24 4 32 6 56 -26C20 -22 -10 -44 -10 -80C-10 -104 0 -124 14 -134Z", P.mustard); b.ink("M14 -135C-50 -134 -77 -72 -48 -30C-24 4 32 6 57 -27M56 -26C20 -22 -10 -44 -10 -80C-10 -104 0 -122 12 -132M-40 -76C-44 -60 -40 -46 -34 -38", 6, { tip: 0.4 });
}
export function star({ fill, ink }) {
  const d = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 11 : 26, t = -Math.PI / 2 + (i * Math.PI) / 5; return `${Math.cos(t) * r} ${-26 + Math.sin(t) * r}`; });
  ink("M0 -170V-50", 3, { tip: 1 }); fill(`M${d.join("L")}Z`, P.cream); ink(`M${d.join("L")}L${d[0]}`, 4.6, { tip: 0.6 });
}
// Tea for whoever comes by
export function tea(b) {
  const { fill, ink, dot } = b;
  ink("M-62 -26L-70 0M62 -26L70 0M0 -22V0", 14, { tip: 1, from: 0, to: 0 }); ink("M-62 -26L-70 -2M62 -26L70 -2M0 -22V-2", 5.4, { color: P.wood, tip: 1, from: 0, to: 0 });
  dot(0, -34, 88, 15, P.woodDeep); dot(0, -39, 88, 14, P.wood); ink("M-88 -40C-88 -60 88 -60 88 -39C88 -14 -88 -12 -88 -36M-86 -30C-70 -14 66 -12 86 -30", 5.4, { tip: 0.5 });
  fill("M-26 -42C-40 -66 -20 -86 0 -86C22 -86 38 -66 26 -42Z", P.blue); fill("M-32 -58C-10 -52 12 -52 33 -58L30 -48C10 -44 -10 -44 -30 -48Z", P.mustard, { streaks: false }); dot(0, -92, 5, 5, P.coral);
  ink("M-26 -42C-41 -66 -20 -87 0 -87C22 -87 39 -66 26 -42M-22 -42H24M28 -68C46 -76 46 -48 28 -50M-30 -60C-42 -62 -42 -76 -50 -78M-14 -84H15", 5.4, { tip: 0.45 });
  for (const x of [-60, 60]) { fill(`M${x - 12} -58H${x + 12}L${x + 9} -40H${x - 9}Z`, P.cream); ink(`M${x - 13} -58H${x + 13}L${x + 9} -40H${x - 9}L${x - 12} -56`, 4.8, { tip: 0.45 }); }
}

// ── The field, where the flowers are taller than the houses ──
const stem = ({ fill, ink, at }, h, lean, leaves) => {
  const d = `M0 0C${lean * 0.2} ${-h * 0.4} ${lean * 1.2} ${-h * 0.6} ${lean} ${-h}`;
  ink(d, 17, { tip: 0.95, from: 0, to: 0 }); ink(d, 7, { color: P.leaf, tip: 1, from: 0, to: 0 });
  for (const [y, r, l, w, tone] of leaves) at(lean * 0.3 * (y / h), -y, r, () => { fill(`M0 0C${-w} ${-l * 0.3} ${-w * 0.8} ${-l * 0.7} 4 ${-l}C${w * 0.8} ${-l * 0.7} ${w} ${-l * 0.3} 0 0Z`, tone ?? P.leafDeep); ink(`M-2 -6C${-w} ${-l * 0.32} ${-w * 0.8} ${-l * 0.7} 4 ${-l}C${w * 0.8} ${-l * 0.7} ${w} ${-l * 0.36} 4 -8M1 ${-l * 0.2}L3 ${-l * 0.72}`, 5.8, { tip: 0.4 }); });
};
export function poppy(b) {
  const { fill, ink, dot } = b;
  stem(b, 210, 14, [[30, -0.9, 96, 20], [54, 0.95, 84, 18, P.leaf]]);
  // Four loose petals, the two at the back standing up
  fill("M14 -214C-30 -226 -52 -276 -24 -306C-8 -322 18 -314 22 -296C40 -318 70 -310 72 -284C74 -250 44 -220 14 -214Z", P.red);
  fill("M14 -206C-34 -196 -74 -222 -72 -262C-62 -284 -26 -280 -6 -256C2 -246 10 -240 16 -240C28 -262 62 -286 92 -270C112 -238 76 -194 14 -206Z", P.coral);
  ink("M-28 -282C-40 -306 -10 -324 20 -298M22 -296C40 -320 72 -310 73 -280M10 -206C-34 -196 -76 -222 -72 -262C-62 -285 -26 -280 -6 -256M18 -206C76 -194 114 -238 92 -270C72 -288 34 -268 20 -246M-48 -244C-36 -240 -26 -232 -20 -222M72 -250C60 -244 50 -236 44 -226", 6.6, { tip: 0.45 });
  dot(15, -248, 19, 15, P.night); ink("M0 -262L-6 -276M14 -266V-282M29 -262L36 -275", 5, { tip: 0.5 });
}
export function daisy(b) {
  const { fill, ink, at, dot } = b;
  stem(b, 180, -16, [[24, 0.8, 80, 19], [40, -1.0, 74, 17, P.leaf]]);
  for (let i = 0; i < 11; i++) at(-16, -204, (i / 11) * Math.PI * 2 + 0.2, () => { const l = 60 + ((i * 7) % 5) * 3; fill(`M-6 -14C-20 ${-l * 0.6} -16 ${-l} 0 ${-l - 2}C16 ${-l} 20 ${-l * 0.6} 6 -14Z`, i % 3 ? P.cream : "#eadfe3", { streaks: false }); ink(`M-6 -16C-20 ${-l * 0.6} -16 ${-l} 0 ${-l - 2}C16 ${-l} 20 ${-l * 0.6} 6 -18`, 5, { tip: 0.45, again: 0 }); });
  dot(-16, -204, 24, 22, P.mustard); ink("M-40 -204C-42 -232 8 -232 8 -204C8 -178 -36 -178 -40 -200M-26 -206h4M-12 -212h4M-10 -196h4", 5.4, { tip: 0.45 });
}
export function foxglove(b) {
  const { fill, ink } = b;
  stem(b, 262, 10, [[18, -1.05, 96, 24], [22, 1.05, 90, 23], [44, -0.5, 80, 20, P.leaf]]);
  for (let i = 0; i < 9; i++) { const y = -108 - i * 21, s = 1 - i * 0.075, side = i % 2 ? 1 : -1, x = 4 + side * 15 * s; b.at(x, y, side * -0.5, () => { fill(`M-12 0C-16 14 -22 34 -24 42H24C22 30 16 12 12 0C6 -8 -6 -8 -12 0Z`, i % 3 === 1 ? P.rose : P.pink, { streaks: false }); ink("M-12 0C-16 14 -22 34 -26 42M12 0C16 12 22 30 26 42M-26 42C-14 48 14 48 26 42M-11 -1C-6 -9 6 -9 11 -1", 4.8, { tip: 0.45, again: 0 }); }, s * 0.98, s * 0.98); }
}
export function sunflower(b) {
  const { fill, ink, at, dot } = b;
  stem(b, 250, -8, [[60, 0.95, 104, 32], [96, -1.0, 96, 30], [150, 0.8, 70, 22, P.leaf]]);
  for (let i = 0; i < 14; i++) at(-8, -276, (i / 14) * Math.PI * 2, () => { fill("M-13 -34C-20 -66 -8 -86 0 -92C8 -86 20 -66 13 -34Z", i % 2 ? P.mustard : "#e8a94e", { streaks: false }); ink("M-13 -40C-20 -66 -8 -86 0 -92C8 -86 20 -66 13 -40", 5.2, { tip: 0.45, again: 0 }); });
  dot(-8, -276, 45, 43, P.woodDeep); dot(-12, -280, 28, 26, P.plum); ink("M-53 -276C-54 -330 38 -330 37 -276C36 -224 -52 -224 -53 -270M-32 -296l5 5M-14 -304l4 5M6 -298l5 4M-36 -266l5 4M14 -272l5 4M-6 -252l5 4M-24 -248l5 4", 6, { tip: 0.45 });
}
export function mill(b) {
  const { fill, ink, dot } = b;
  fill("M-96 0L-62 -236H64L100 0Z", P.cream); fill("M26 -236H64L100 0H44Z", P.shade); fill("M-76 -232C-66 -292 60 -296 78 -232Z", P.deep); fill("M14 -276C44 -274 70 -260 78 -232H26Z", P.plumMid);
  ink("M-97 -2L-63 -230M101 -2L65 -230M-78 -231H80M-77 -232C-66 -293 60 -297 79 -232M-88 -56C-40 -48 40 -48 92 -58", 6.8, { tip: 0.45 });
  fill("M-30 0V-62C-28 -90 28 -92 30 -64V0Z", P.leafDeep); ink("M-31 -2V-62C-28 -91 28 -93 31 -64V-2M0 -84V-4M8 -36V-30", 5.6, { tip: 0.45 });
  dot(-14, -140, 15, 16, P.night); ink("M-30 -140C-30 -162 2 -162 2 -140C2 -120 -28 -120 -30 -138M-14 -156V-124M-28 -140H0", 4.8, { tip: 0.45 }); fill("M40 -110H62V-84H42Z", P.night); ink("M39 -111H63V-83H41V-109", 4.6, { tip: 0.45 });
}
// The sails, about their own middle, which sits 160 above the foot of the card
export function sails(b) {
  const { fill, ink, dot } = b;
  for (let i = 0; i < 4; i++) b.at(0, -160, i * Math.PI / 2 + 0.3, () => {
    fill("M6 -34L42 -40L36 -146L6 -142Z", i % 2 ? P.coral : P.mustard); ink("M6 -34L43 -40L37 -147L6 -143M10 -62L42 -66M9 -90L40 -94M8 -118L38 -122M24 -40L22 -142", 4.8, { tip: 0.45 });
    ink("M0 0L4 -152", 13, { tip: 0.9, from: 0, to: 0 }); ink("M0 0L4 -150", 5, { color: P.wood, tip: 1, from: 0, to: 0 });
  });
  dot(0, -160, 14, 14, P.plum); dot(-2, -162, 5, 5, P.mustard);
}
export function fence({ fill, ink }) {
  ink("M-150 -58L146 -66M-150 -30L60 -36", 16, { tip: 0.9, from: 0, to: 0 }); ink("M-150 -58L146 -66M-150 -30L60 -36", 7.4, { color: P.wood, tip: 1, from: 0, to: 0 });
  // One board has given up
  ink("M66 -38L148 -6", 16, { tip: 0.9, from: 0, to: 0 }); ink("M66 -38L148 -6", 7.4, { color: P.woodDeep, tip: 1, from: 0, to: 0 });
  for (const [x, h, r] of [[-126, 92, -3], [-36, 86, 4], [54, 96, -4], [136, 88, 7]]) { fill(`M${x - 11} 0L${x - 10 + r} ${-h + 10}L${x + r} ${-h}L${x + 11 + r} ${-h + 10}L${x + 12} 0Z`, P.cream); fill(`M${x + 2} 0L${x + 2 + r} ${-h + 4}L${x + 11 + r} ${-h + 10}L${x + 12} 0Z`, P.stone); ink(`M${x - 12} -2L${x - 11 + r} ${-h + 10}L${x + r} ${-h - 1}L${x + 12 + r} ${-h + 10}L${x + 13} -2`, 5.4, { tip: 0.5 }); }
}
export function kite({ fill, ink }) {
  fill("M0 -150L56 -92L6 -10L-50 -84Z", P.blue); fill("M0 -150L56 -92L4 -84Z", P.cream); fill("M4 -84L6 -10L-50 -84Z", P.coral);
  ink("M0 -151L57 -92L6 -9L-51 -84L-2 -148M0 -150L6 -12M-50 -84L56 -92", 5.6, { tip: 0.5 });
}
export function wing({ fill, ink }, tone) {
  fill("M0 -14C10 -46 46 -46 44 -20C42 -8 20 -8 0 -12Z", tone, { streaks: false }); fill("M0 -12C16 -10 34 -2 28 10C18 20 4 4 0 -8Z", P.cream, { streaks: false });
  ink("M0 -14C10 -47 47 -47 44 -20C42 -8 20 -8 0 -12C16 -10 36 -2 28 10C18 20 4 4 0 -8M24 -30L30 -24", 4.2, { tip: 0.5 });
}
export function grasses(b, seed = 0) {
  for (let i = 0; i < 13; i++) { const x = -132 + i * 22, l = 34 + ((i * 17 + seed * 11) % 32), r = -0.3 + ((i * 7 + seed) % 7) / 10; b.at(x, 0, r, () => { b.fill(`M-9 0C-10 ${-l * 0.6} -2 ${-l * 0.8} 2 ${-l}C6 ${-l * 0.7} 11 ${-l * 0.4} 9 0Z`, i % 3 ? P.leafDeep : P.leaf, { streaks: false }); b.ink(`M-9 -2C-10 ${-l * 0.6} -2 ${-l * 0.8} 2 ${-l}C6 ${-l * 0.7} 11 ${-l * 0.4} 9 -2`, 4.8, { tip: 0.4, again: 0 }); }); }
}

// ── The pages themselves, painted in world units: x and z times 100 ──
export const PAGE = { w: 6.4, back: -3.8, front: 3.3 };
const sheet = "M-630 -370H630V318H-630Z";
const page = (b, color, draw) => {
  b.fill(sheet, color);
  b.within(sheet, () => draw(b));
  // The fold, and the hand-drawn frame a picture book has
  b.fill("M-9 -372H9V320H-9Z", "#4b325522", { streaks: false });
  b.ink("M-629 -369C-300 -374 300 -366 629 -370M630 -369V317M628 318C300 314 -300 322 -629 317M-630 316V-368", 6.4, { tip: 0.6, from: 0.02, to: 0.02 });
};
const smooth = (points) => (z) => { let i = 1; while (i < points.length - 1 && points[i][0] < z) i++; const [z0, x0] = points[i - 1], [z1, x1] = points[i], t = Math.max(0, Math.min(1, (z - z0) / (z1 - z0))), s = t * t * (3 - 2 * t); return x0 + (x1 - x0) * s; };
export const bank = { left: smooth([[-3.8, 2.5], [-1.4, 1.5], [0.4, 1.35], [2, 0.75], [3.4, 0.3]]), right: smooth([[-3.8, 4.1], [-1.4, 3.3], [0.4, 3.25], [2, 2.9], [3.4, 2.5]]) };
const marks = (b, list, color) => { for (const [x, y] of list) b.ink(`M${x} ${y}l-7 -14M${x + 9} ${y}l1 -18M${x + 18} ${y}l9 -13`, 5, { tip: 0.3, again: 0, color }); };
const edge = (f, d = 0) => { const p = []; for (let z = -3.8; z <= 3.4; z += 0.3) p.push(`${(f(z) + d) * 100} ${z * 100}`); return p; };

export const riverPage = (b) => page(b, "#c6d79c", () => {
  const { fill, ink, dot } = b;
  fill("M-700 60C-560 20 -480 90 -330 70C-160 50 -60 -10 140 6V84C-20 80 -120 150 -300 160C-460 170 -560 120 -700 150Z", P.path); fill("M320 8C440 0 520 60 700 40V130C540 150 420 90 320 84Z", P.path);
  fill("M-70 60C-40 -80 -110 -200 -90 -300H10C0 -200 40 -80 40 30Z", P.path);
  const l = edge(bank.left), r = edge(bank.right);
  fill(`M${edge(bank.left, -0.16).join("L")}L${edge(bank.right, 0.16).reverse().join("L")}Z`, P.stone); fill(`M${l.join("L")}L${[...r].reverse().join("L")}Z`, P.water);
  for (const [x, z, w] of [[280, -320, 90], [220, -190, 110], [180, -70, 100], [170, 130, 110], [90, 240, 120]]) fill(`M${x} ${z}c${w * 0.3} -18 ${w * 0.7} -16 ${w} 0c${-w * 0.3} 16 ${-w * 0.7} 16 ${-w} 0Z`, P.waterDeep, { streaks: false });
  for (const [x, z] of [[330, -290], [200, -230], [260, -120], [210, 60], [130, 180], [220, 260]]) ink(`M${x} ${z}c18 -9 32 7 52 -3`, 6, { tip: 0.3, color: P.cream });
  ink(`M${l.join("L")}M${r.join("L")}`, 6.4, { tip: 0.5, from: 0.02, to: 0.02 });
  for (let z = -3.5; z < 3.3; z += 0.62) ink(`M${(bank.left(z) - 0.02) * 100} ${z * 100}l-13 3M${(bank.right(z) + 0.02) * 100} ${z * 100 + 20}l13 2`, 4.4, { tip: 0.4, again: 0 });
  marks(b, [[-560, -80], [-380, 250], [-200, 230], [-520, 210], [-150, -60], [440, 210], [560, -60], [420, -110], [-420, -30], [-60, 180], [520, 250]]);
  for (const [x, z, c] of [[-590, 240, P.cream], [-440, 200, P.pink], [-260, 270, P.mustard], [-110, 250, P.cream], [430, 270, P.pink], [580, 200, P.cream], [-330, -20, P.pink], [480, -140, P.mustard]]) flower(b, x, z, c, 12);
  for (const [x, z] of [[-430, 110], [-240, 104], [-100, 60], [420, 60], [560, 90], [-40, -120], [-50, -210]]) { dot(x, z, 17, 10, "#ecd3bd"); ink(`M${x - 17} ${z}c2 -13 30 -14 34 -1`, 4.4, { tip: 0.3, again: 0 }); }
});

export const courtPage = (b) => page(b, NIGHT.page, () => {
  const { fill, ink, dot } = b;
  // Paving, laid by eye
  for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) {
    const x = -640 + i * 150 + (j % 2) * 70 + ((i * 31 + j * 17) % 24), z = -366 + j * 102 + ((i * 13) % 14), w = 128 + ((i * 7 + j * 5) % 5) * 5, h = 80 + ((i + j * 3) % 4) * 4;
    if ((i * 5 + j * 3) % 7 !== 4) fill(`M${x + 8} ${z}H${x + w - 6}L${x + w} ${z + h - 8}L${x + w - 10} ${z + h}H${x + 4}L${x} ${z + 10}Z`, NIGHT.slab, { streaks: false });
    if ((i + j) % 3 === 0) ink(`M${x + 10} ${z + h + 3}H${x + w - 14}`, 4.4, { tip: 0.3, again: 0, color: "#3a2745" });
  }
  // What the lanterns light up, as flat as everything else
  for (const [x, z, w, h] of [[-420, 4, 130, 72], [330, -20, 150, 70], [40, -240, 120, 50]]) dot(x, z, w, h, NIGHT.lit);
  // Eight points somebody measured, and somebody else painted
  b.at(-150, 40, 0, () => {
    dot(0, 0, 196, 112, NIGHT.lit); dot(0, 0, 176, 99, P.deep);
    const s = (r, o) => `M${Array.from({ length: 16 }, (_, i) => { const t = (i * Math.PI) / 8 + o, k = i % 2 ? r * 0.7 : r; return `${Math.cos(t) * k} ${Math.sin(t) * k * 0.56}`; }).join("L")}Z`;
    fill(s(160, 0), P.mustard, { streaks: false }); ink(s(160, 0), 4.6, { tip: 0.6 }); ink("M-176 0C-176 -132 176 -132 176 0C176 132 -176 132 -176 6", 5.6, { tip: 0.6 });
  });
  for (const [x, z] of [[-560, 200], [-330, 240], [120, 250], [440, 210], [560, -120], [240, 120], [-560, -160]]) ink(`M${x} ${z}l30 -8M${x + 8} ${z + 12}l18 -5`, 5, { tip: 0.4, color: NIGHT.lit });
  // Petals off the wall
  for (const [x, z] of [[-470, -200], [-430, -170], [-500, -140], [460, -190], [510, -160], [420, -150], [-380, 150], [180, 200]]) dot(x, z, 9, 6, P.pink, 0.5);
});

export const fieldPage = (b) => page(b, "#f2d588", () => {
  const { fill, ink, dot } = b;
  fill("M-700 -380H700V-250C480 -210 380 -270 200 -230C-20 -190 -160 -270 -360 -220C-500 -190 -600 -230 -700 -200Z", P.leaf); fill("M-700 330V210C-520 180 -420 250 -240 226C-60 200 60 262 260 232C440 206 560 250 700 214V330Z", P.leaf);
  fill("M-700 40C-540 0 -440 110 -260 90C-80 70 40 -40 220 -10C420 20 500 90 700 50V140C520 170 420 110 230 90C60 70 -60 170 -250 180C-440 190 -560 100 -700 140Z", P.path);
  fill("M260 0C290 -90 320 -170 330 -260H410C400 -170 370 -80 380 34Z", P.path);
  // Rows somebody ploughed before the flowers moved in
  for (const [x, z, w] of [[-560, -130, 260], [-240, -120, 300], [90, -120, 160], [440, -90, 180], [-520, -80, 200], [-150, -70, 180], [480, -40, 130]]) ink(`M${x} ${z}c${w * 0.3} -12 ${w * 0.7} 10 ${w} -4`, 7, { color: "#dfb562", tip: 0.3, again: 0 });
  marks(b, [[-600, -230], [-420, -270], [-190, -250], [60, -260], [540, -250], [-560, 270], [-300, 280], [120, 290], [420, 270], [-60, 262], [590, 262]]);
  for (const [x, z, c] of [[-500, -270, P.cream], [-300, -262, P.pink], [-40, -274, P.cream], [170, -270, P.coral], [600, -290, P.pink], [-450, 280, P.coral], [-180, 262, P.cream], [230, 280, P.pink], [520, 286, P.cream]]) flower(b, x, z, c, 13);
  for (const [x, z] of [[-400, 118], [-160, 134], [120, 34], [420, 78], [560, 100], [350, -140]]) { dot(x, z, 17, 10, "#ecd3bd"); ink(`M${x - 17} ${z}c2 -13 30 -14 34 -1`, 4.4, { tip: 0.3, again: 0 }); }
});
