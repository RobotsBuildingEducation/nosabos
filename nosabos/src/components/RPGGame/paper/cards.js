import { INK, P } from "./brush";

// Every cutout in the street. Origin is the middle of the foot, y goes up as
// it gets smaller, 100 units to a tile-sized world unit.
const placed = (b, cx, base, s, draw) => b.at(-cx * s, -base * s, 0, draw, s);

const bricks = (b, spots) => { for (const [x, y] of spots) b.ink(`M${x} ${y}H${x + 27}M${x + 28} ${y + 2}V${y + 12}M${x + 25} ${y + 13}H${x + 3}`, 3.6, { tip: 0.3, again: 0 }); };
// A window as somebody would sketch it: dark hole, two panes, one glint.
function pane({ fill, ink }, x, y, w, h, frame = P.cream) {
  fill(`M${x - 7} ${y - 7}H${x + w + 7}V${y + h + 7}H${x - 7}Z`, frame, { streaks: false });
  fill(`M${x} ${y}H${x + w}V${y + h}H${x}Z`, P.deep, { streaks: false });
  fill(`M${x + w * 0.16} ${y + h}L${x + w * 0.5} ${y}H${x + w * 0.72}L${x + w * 0.4} ${y + h}Z`, P.pale);
  ink(`M${x - 8} ${y - 7}H${x + w + 7}M${x + w + 7} ${y - 8}V${y + h + 6}M${x + w + 9} ${y + h + 7}H${x - 9}M${x - 7} ${y + h + 6}V${y - 6}M${x + w / 2} ${y}V${y + h}M${x} ${y + h * 0.48}H${x + w}`, 4.6, { tip: 0.45 });
}
export function flower({ dot, ink }, x, y, color, r = 10) {
  dot(x - r * 0.5, y + r * 0.2, r * 0.8, r * 0.7, color); dot(x + r * 0.55, y + r * 0.3, r * 0.75, r * 0.75, color); dot(x, y - r * 0.5, r * 0.8, r * 0.75, color);
  dot(x, y, r * 0.34, r * 0.34, P.mustard);
  ink(`M${x - r} ${y - r * 0.1}C${x - r * 1.1} ${y - r} ${x - r * 0.1} ${y - r * 1.6} ${x + r * 0.7} ${y - r * 0.8}`, 3.4, { tip: 0.3, again: 0 });
}
// A clump of leaves: lobes round a middle, inked on some sides only.
export function clump(b, x, y, r, [mid, low], turn = 0) {
  const lobes = Array.from({ length: 6 }, (_, i) => { const a = turn + (i / 6) * Math.PI * 2; return [x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.5, r * (0.52 + ((i * 37) % 10) / 45), a]; });
  for (const [u, w, k] of lobes) b.dot(u, w, k, k * 0.92, w > y + r * 0.12 ? low : mid);
  b.dot(x, y - r * 0.08, r * 0.72, r * 0.6, mid);
  lobes.forEach(([u, w, k, a], i) => { if (i % 3 !== 2) b.ink(`M${u + Math.cos(a - 1) * k} ${w + Math.sin(a - 1) * k * 0.92}C${u + Math.cos(a - 0.4) * k * 1.22} ${w + Math.sin(a - 0.4) * k * 1.12} ${u + Math.cos(a + 0.4) * k * 1.22} ${w + Math.sin(a + 0.4) * k * 1.12} ${u + Math.cos(a + 1) * k} ${w + Math.sin(a + 1) * k * 0.92}`, 5, { tip: 0.35 }); });
}

export function shopFront(b) {
  const { fill, ink, dot, hatch } = b;
  fill("M-350 -640H350V0H-350Z", P.cream);
  fill("M-350 -352H350V-296H-350Z", P.shade);
  fill("M-350 -640H350V-598L120 -604L-350 -592Z", P.stone);
  // Balcony door, with the curtain caught in it
  fill("M-268 -566H-126V-330H-268Z", P.woodDeep);
  fill("M-256 -554H-200V-340H-256Z", P.deep); fill("M-192 -554H-138V-340H-192Z", P.blue);
  fill("M-256 -554H-214C-222 -500 -210 -440 -232 -340H-256Z", "#fbe3e4");
  ink("M-272 -568H-122M-268 -566V-334M-126 -568V-332M-196 -560V-338M-214 -552C-222 -500 -208 -440 -230 -350", 5.6, { tip: 0.4 });
  // A shuttered window, one shutter hanging by its last hinge
  pane(b, 134, -566, 100, 118);
  fill("M78 -572L124 -568V-440L82 -434Z", P.leafDeep); fill("M246 -566L292 -590L306 -462L254 -440Z", P.leafDeep);
  ink("M77 -573L125 -568M124 -568V-438L81 -433M80 -434L77 -572M246 -566L293 -591M293 -590L307 -461L254 -439M252 -440L246 -564", 5, { tip: 0.4 });
  for (let i = 0; i < 5; i++) ink(`M88 ${-548 + i * 23}L117 ${-546 + i * 23}M${257 + i * 2} ${-552 + i * 23}L${287 + i * 2} ${-567 + i * 23}`, 3.6, { tip: 0.3, again: 0 });
  fill("M138 -446C164 -436 206 -440 232 -448L236 -376C206 -362 168 -372 144 -364Z", P.pink); fill("M142 -396C170 -388 206 -396 235 -400L236 -376C206 -362 168 -372 144 -364Z", P.cream);
  ink("M138 -446L145 -364C170 -374 206 -360 237 -376L232 -444M166 -430L168 -404M200 -428V-398", 4.6, { tip: 0.35 });
  bricks(b, [[-20, -560], [12, -540], [-34, -520], [-80, -452], [-48, -432], [316, -420], [-330, -470], [-336, -448], [30, -420]]);
  hatch(-120, -592, 190, 34, { n: 12 }); hatch(306, -590, 40, 90, { n: 5 });
  ink("M-352 -640C-120 -632 140 -646 352 -638M-350 -596L-60 -600M-10 -602L348 -598", 6, { tip: 0.4 });
  // Open front
  fill("M-336 -302H336V0H-336Z", P.night);
  for (const y of [-196, -140]) {
    fill(`M-300 ${y}H92V${y + 8}H-300Z`, P.plumMid);
    for (let i = 0; i < 14; i++) fill(`M${-292 + i * 27} ${y}V${y - 22 - ((i * 7) % 16)}H${-274 + i * 27}V${y}Z`, i % 3 ? "#5a3f66" : P.plumMid);
  }
  // Door standing open, glass above, boards below
  fill("M118 -244H314V0H118Z", "#2c1c36");
  fill("M250 -240L314 -262V6L250 -4Z", P.wood); fill("M260 -224L304 -238V-130L260 -124Z", P.pale);
  ink("M250 -240L315 -263M250 -238V-6M260 -224L304 -238V-130L260 -124ZM262 -96L304 -100M262 -60L304 -62M282 -96V-10", 4.6, { tip: 0.45 });
  dot(260, -108, 5, 5, P.mustard);
  fill("M-350 -300H-332V0H-350ZM332 -300H350V0H332ZM100 -300H116V0H100Z", P.woodDeep);
  dot(-190, -246, 13, 14, P.mustard); dot(-20, -246, 13, 14, P.mustard);
  ink("M-190 -300V-262M-20 -300V-262", 4);
  ink("M-347 -636V-4M347 -636V-4M-330 -300V-4M331 -300V-4M108 -298V-6M-346 -302H346", 6, { tip: 0.5 });
}

export function shopSide(b) {
  const { fill, ink, hatch } = b;
  fill("M-200 -640H200V0H-200Z", "#c98572");
  fill("M-200 -640H200V-560L40 -500L-200 -560Z", "#dca08a");
  pane(b, -70, -540, 110, 104);
  bricks(b, [[-170, -470], [-140, -448], [-176, -426], [96, -520], [128, -498], [104, -476], [-20, -372], [14, -350], [-30, -328], [-168, -280], [-134, -258], [-60, -180], [-24, -158], [120, -400], [-150, -90], [-116, -68]]);
  // Ivy has been at this wall for years
  for (const [x, y, r, t] of [[150, -30, 46, 0], [120, -92, 42, 1], [160, -140, 38, 2], [128, -196, 34, 0.6], [164, -238, 28, 1.6], [70, -26, 36, 0.4]]) clump(b, x, y, r, [P.leafDeep, P.leafDark], t);
  hatch(-190, -596, 370, 40, { n: 20 });
  ink("M-196 -634V-4M196 -634V-4M-200 -638H200", 6);
}

export function washing(b) {
  const { fill, ink } = b;
  ink("M-206 0L-200 -160M204 0L196 -168M-202 -154C-90 -128 90 -130 198 -162", 5.6, { tip: 0.6 });
  fill("M-168 -146L-104 -138L-108 -48L-172 -56Z", P.pink); fill("M-172 -78L-107 -70L-108 -48L-172 -56Z", P.cream);
  fill("M-76 -136L-52 -142L-28 -132L-14 -112L-28 -100L-34 -106L-32 -40L-78 -44L-76 -104L-86 -98L-98 -112Z", P.blue);
  fill("M12 -134L62 -136L60 -112L66 -36L44 -36L38 -96L28 -36L6 -40Z", P.plumMid); fill("M96 -138L164 -150L170 -84L100 -72Z", P.mustard);
  ink("M-168 -146L-172 -56L-108 -48L-104 -136M-76 -136L-98 -112L-86 -98L-76 -104L-78 -44L-32 -40L-34 -106L-14 -112L-28 -132M12 -134L6 -40L28 -36L38 -96L44 -36L66 -36L62 -134M96 -138L100 -72L170 -84L164 -150M112 -128L116 -90M146 -132L150 -96", 5, { tip: 0.45 });
}
export function chimney(b) {
  const { fill, ink } = b;
  fill("M-30 0L-32 -96H30L34 0Z", "#c98572"); fill("M-40 -112H40V-92H-40Z", P.stone);
  ink("M-30 -2L-32 -92M34 -2L30 -92M-41 -112H40V-92H-40V-110", 5.4, { tip: 0.45 }); bricks(b, [[-20, -70], [0, -46], [-22, -28]]);
  ink("M4 -118C-4 -130 14 -136 6 -152", 5, { tip: 0.2, color: P.stoneDeep });
}

// Hangs out over the awning. Sags in the middle.
export function balcony(b) {
  const { fill, ink } = b;
  fill("M-160 -22L160 -26V0L-160 6Z", P.wood); fill("M-160 -8L160 -12V0L-160 6Z", P.woodDeep);
  ink("M-162 -22L162 -26M-160 -20V6M-162 6L162 0M161 -26V0", 5.4, { tip: 0.45 });
  ink("M-156 -104C-60 -98 60 -100 158 -108M-154 -104V-22M156 -108V-26", 6.4, { tip: 0.6 });
  for (let i = 0; i < 11; i++) ink(`M${-130 + i * 26} -100L${-132 + i * 26 + ((i * 5) % 7)} -24`, 4, { tip: 0.5, again: 0 });
  fill("M-120 -74L86 -78L78 -34L-112 -32Z", P.coral); fill("M-116 -52L82 -56L78 -34L-112 -32Z", P.red);
  ink("M-121 -74L88 -78M86 -76L78 -34L-112 -32L-120 -72", 5, { tip: 0.45 });
  for (const [x, y, r, t] of [[-96, -90, 28, 0], [-46, -98, 32, 1], [8, -92, 28, 2], [58, -96, 30, 0.5]]) clump(b, x, y, r, [P.leaf, P.leafDeep], t);
  for (const [x, y, c] of [[-104, -104, P.pink], [-72, -86, P.cream], [-48, -118, P.pink], [-14, -98, P.mustard], [18, -110, P.pink], [48, -92, P.cream], [74, -112, P.pink]]) flower(b, x, y, c, 11);
}

// What the shop sells, for people who cannot read yet
export function board(b) {
  const { fill, ink, dot } = b;
  fill("M-126 -86L122 -98L130 -12L-120 -2Z", P.mustard); fill("M-122 -28L128 -36L130 -12L-120 -2Z", "#e0a848");
  dot(-74, -46, 22, 21, P.red); dot(0, -48, 22, 21, P.leaf); dot(72, -54, 22, 21, P.coral);
  ink("M-96 -44C-98 -76 -56 -78 -52 -50M-74 -66L-66 -80M-22 -46C-22 -76 20 -78 22 -50M-6 -68C-2 -52 -2 -40 -6 -30M50 -52C52 -82 92 -84 94 -56M72 -76L80 -84", 5, { tip: 0.4 });
  ink("M-128 -86L124 -98M122 -98L131 -12M132 -11L-122 -1M-120 -2L-126 -88M-90 -90V-120M84 -98V-128", 6, { tip: 0.45 });
}

const scallops = (x0, x1, n, y, deep) => {
  const w = (x1 - x0) / n;
  return Array.from({ length: n }, (_, i) => [x0 + i * w, `C${x0 + i * w + w * 0.08} ${y + deep} ${x0 + (i + 1) * w - w * 0.08} ${y + deep} ${x0 + (i + 1) * w} ${y}`]);
};

const STRIPES = 13;
export function awning({ fill, ink }) {
  const w = 720 / STRIPES;
  for (let i = 0; i < STRIPES; i++) {
    const x = -360 + i * w;
    fill(`M${x} -170H${x + w + 0.5}V0H${x}Z`, i % 2 ? P.cream : P.coral);
    if (i % 4 === 2) ink(`M${x} -160L${x + 2} -40`, 4.4, { tip: 0.2 });
  }
  ink("M-360 -166H360M-357 -166V0M357 -166V0", 7, { tip: 0.6 });
}
export function awningLip({ fill, ink }) {
  const w = 720 / STRIPES;
  scallops(-360, 360, STRIPES, -22, 28).forEach(([x, c], i) => {
    fill(`M${x} -44H${x + w}V-22L${x} -22Z M${x} -22${c}Z`, i % 2 ? P.shade : P.red);
    ink(`M${x} -22${c}`, 6.4, { from: 0.05, to: 0.05, tip: 0.6 });
  });
  ink("M-358 -44V-24M358 -44V-24", 6);
}

export const FRUIT = { yuzu: P.mustard, apple: P.red, melon: P.leaf, orange: P.coral, cabbage: P.leafDeep, peach: P.pink };
export function fruits({ fill, ink, dot }, kind, r, w, shift) {
  void fill;
  const color = FRUIT[kind];
  let i = shift ? 1 : 0;
  for (let x = -w / 2 + r + (shift ? r * 0.8 : 0); x < w / 2 - r * 0.3; x += r * 1.76, i++) {
    const y = -r * 0.9 - ((i * 5) % 3) * 2;
    dot(x, y, r, r * 0.95, color);
    ink(`M${x - r * 0.95} ${y + r * 0.3}C${x - r * 1.05} ${y - r} ${x + r * 0.7} ${y - r * 1.35} ${x + r * 0.98} ${y - r * 0.1}`, 5, { tip: 0.4 });
    if (i % 2 === 0) ink(`M${x} ${y - r * 0.9}l${r * 0.34} ${-r * 0.4}`, 4.4);
    if (i % 3 === 0) ink(`M${x - r * 0.45} ${y - r * 0.4}l${r * 0.24} ${-r * 0.18}`, 5, { color: P.cream, tip: 0.8 });
  }
}
export function crateFront({ fill, ink }, w, tag) {
  const a = w / 2;
  fill(`M${-a} -44H${a}V0H${-a}Z`, P.wood);
  fill(`M${-a} -20H${a}V0H${-a}Z`, P.woodDeep);
  ink(`M${-a + 2} -42H${a - 2}V-3H${-a + 14}M${-a + 3} -40V-3M${-a + 14} -20H${a * 0.6}`, 5.6, { from: 0.04, to: 0.05 });
  if (tag) { fill("M6 -36L44 -39L46 -10L8 -8Z", P.cream); ink("M6 -36L44 -39L46 -10L8 -8ZM15 -28H34M16 -18H28", 3.6, { tip: 0.5 }); }
}

// Over the foot of the stairs: two leaning posts, long since lost in flowers.
export function flowerArch(b) {
  const { fill, ink } = b;
  fill("M-202 0L-194 -254L-166 -256L-162 0Z", P.wood); fill("M-178 0L-176 -255L-166 -256L-162 0Z", P.woodDeep);
  fill("M160 0L170 -266L198 -262L202 0Z", P.wood); fill("M184 0L190 -263L198 -262L202 0Z", P.woodDeep);
  fill("M-222 -246C-120 -334 110 -346 226 -258L216 -230C110 -308 -110 -300 -212 -220Z", P.wood);
  ink("M-202 -4L-195 -250M-162 -2L-166 -240M160 -2L170 -252M202 -4L198 -250M-184 -120L-182 -86M182 -150L184 -110M-222 -246C-120 -334 110 -346 227 -258M216 -230C110 -308 -110 -300 -212 -220", 6, { tip: 0.45 });
  const low = [P.leafDeep, P.leafDark], top = [P.leaf, P.leafDeep];
  for (const [x, y, r, t, k] of [[196, -252, 40, 0, low], [150, -286, 38, 1.2, top], [92, -308, 44, 0.4, low], [30, -326, 42, 2, top], [-34, -322, 46, 0.8, low], [-96, -304, 48, 1.7, top], [-154, -276, 52, 0.2, low], [-200, -232, 50, 1, top], [-212, -178, 40, 2.2, low], [-190, -134, 34, 0.6, top], [-206, -92, 26, 1.4, low]]) clump(b, x, y, r, k, t);
  // A few runners have let go and hang
  ink("M-70 -282C-78 -252 -62 -236 -72 -206M52 -300C60 -274 46 -262 54 -240M120 -276C114 -258 124 -246 118 -232", 4.6, { tip: 0.3 });
  for (const [x, y] of [[-76, -240], [-66, -216], [56, -262], [50, -246], [120, -244]]) b.dot(x, y, 7, 5, P.leaf, 0.6);
  for (const [x, y, c, r] of [[-216, -254, P.pink, 14], [-176, -298, P.pink, 15], [-140, -262, P.cream, 11], [-110, -330, P.pink, 14], [-60, -304, P.pink, 12], [-22, -348, P.pink, 14], [24, -312, P.cream, 11], [62, -338, P.pink, 13], [110, -320, P.pink, 12], [160, -300, P.cream, 11], [204, -270, P.pink, 14], [-226, -190, P.pink, 13], [-188, -156, P.cream, 10], [-212, -112, P.pink, 11], [178, -238, P.pink, 11]]) flower(b, x, y, c, r);
}

const CANOPY = "M-150 40C-196 30 -206 -30 -164 -50C-176 -104 -112 -134 -76 -108C-54 -160 34 -164 56 -112C104 -136 164 -92 144 -44C190 -26 184 38 136 42C112 78 58 76 40 54C6 88 -54 82 -70 52C-98 72 -138 66 -150 40Z";
export function canopy(b, [mid, low], flip = 1) {
  const { fill, ink } = b;
  b.at(0, -92, 0, () => {
    fill(CANOPY, mid);
    b.within(CANOPY, () => fill("M-220 24C-160 44 -140 6 -100 20C-60 44 -20 8 30 22C70 40 110 2 200 -10V120H-220Z", low));
    ink("M-150 40C-196 30 -206 -30 -164 -50C-176 -104 -112 -134 -76 -108C-54 -160 30 -164 54 -116", 7, { tip: 0.4 });
    ink("M66 -112C108 -132 164 -92 144 -44C188 -26 184 34 140 42C112 78 66 76 44 58M34 60C2 88 -54 82 -70 52C-96 70 -132 66 -146 46", 7, { tip: 0.35 });
    ink("M-96 -40C-84 -58 -60 -58 -50 -44M20 -70C32 -86 56 -84 64 -70M70 -8C82 -22 102 -20 108 -6", 5.4, { tip: 0.3 });
    // Leaves only where the eye would stop
    for (let i = 0; i < 9; i++) { const x = -128 + b.roll() * 250, y = -92 + b.roll() * 120; ink(`M${x} ${y}l9 -8l8 9`, 3.8, { tip: 0.3, again: 0 }); }
    b.hatch(-120, 34, 90, 34, { n: 6 }); b.hatch(50, 28, 80, 32, { n: 5 });
  }, flip, 1);
}
// A long run of treetops, for closing off the distance.
export function grove(b, width, [mid, low]) {
  const { fill, ink } = b;
  let top = "", x = -width / 2, i = 0;
  const lobes = [];
  while (x < width / 2) {
    const w = 120 + ((i * 53) % 90), y = -170 - ((i * 37) % 70), next = -170 - (((i + 1) * 37) % 70);
    lobes.push(`M${x} ${y + 34}C${x - 6} ${y - w * 0.62} ${x + w + 6} ${next - w * 0.62} ${x + w} ${next + 34}`);
    top += `${i ? "L" : "M"}${x} ${y + 34}${lobes[i].slice(lobes[i].indexOf("C"))}`;
    x += w; i++;
  }
  const d = `${top}L${x} 0L${-width / 2} 0Z`;
  fill(d, mid);
  b.within(d, () => { for (let u = -width / 2; u < width / 2; u += 260) fill(`M${u} -90C${u + 60} -130 ${u + 110} -96 ${u + 150} -112C${u + 200} -132 ${u + 230} -100 ${u + 262} -90V0H${u}Z`, low); });
  lobes.forEach((l, k) => k % 5 === 3 || ink(l, 8, { tip: 0.4 }));
}
export function trunk({ fill, ink }) {
  fill("M-20 -230L-26 -40L-44 0H44L26 -40L22 -230Z", P.woodDeep);
  fill("M-20 -230L-26 -40L-44 0H-8L-4 -230Z", "#b9766a");
  ink("M-21 -226L-26 -42L-42 -4M22 -226L26 -42L42 -4M6 -150L4 -112M-8 -80L-10 -58", 6, { tip: 0.4 });
}

export function pole(b) {
  const { fill, ink } = b;
  placed(b, 957, 404, 2.2, () => {
    fill("M944 -20H966L970 404H942Z", P.stoneDeep); fill("M944 -20H954L954 404H942Z", P.stone);
    fill("M936 268H974V332H936Z", P.blue); fill("M936 316H974V332H936Z", P.cream);
    fill("M966 28H1002V92H966Z", P.plumMid); fill("M990 28H1002V92H990Z", P.plum);
    ink("M943 -20L941 402M967 -20L971 402M910 6H1004M936 268H975V332H935V272M946 284H964M946 296H958M966 28H1003V92H967M974 42H992", 3.2, { tip: 0.6 });
    ink("M916 4V-6M934 4V-6M998 4V-6", 5, { tip: 0.8 });
  });
}

const ring = (x, y, r) => { const k = r * 0.552; return `M${x} ${y - r}C${x + k} ${y - r} ${x + r} ${y - k} ${x + r} ${y}C${x + r} ${y + k} ${x + k} ${y + r} ${x} ${y + r}C${x - k} ${y + r} ${x - r} ${y + k} ${x - r} ${y}C${x - r} ${y - k} ${x - k} ${y - r} ${x} ${y - r}`; };
// Wheels on the ground at y 0, leaning on its stand.
export function bicycle({ ink, fill, dot, limb }) {
  const thin = { tip: 0.7, again: 0, from: 0.03, to: 0.03 };
  for (const x of [-64, 64]) {
    for (let i = 0; i < 5; i++) { const a = i * 0.63 + (x > 0 ? 0.2 : 0); ink(`M${x + Math.cos(a) * 37} ${-46 + Math.sin(a) * 37}L${x - Math.cos(a) * 37} ${-46 - Math.sin(a) * 37}`, 2, { ...thin, color: P.stoneDeep }); }
    ink(ring(x, -46, 41), 9, { ...thin, tip: 1 }); ink(ring(x, -46, 35), 3, { ...thin, tip: 1, color: P.stone });
  }
  // Stand, chain and the far pedal go behind the frame
  ink("M-10 -44L-26 -2M-4 -42L10 -24M4 -22H18", 6, thin);
  ink("M-64 -52L-4 -50M-64 -39L-4 -34", 3, thin);
  const tube = (d) => limb(d, 7, P.blue, 4);
  tube("M-64 -46L-4 -42L-20 -98"); tube("M-64 -46L-18 -92"); tube("M-18 -92L42 -96"); tube("M-4 -42L44 -86"); tube("M39 -110L48 -80C52 -66 58 -56 64 -46");
  dot(-4, -42, 11, 11, P.plum); dot(-4, -42, 5, 5, P.mustard);
  ink("M-4 -42L-16 -22M-24 -20H-9", 6, thin);
  dot(-64, -46, 6, 6, INK); dot(64, -46, 6, 6, INK);
  // Mudguards
  ink("M-108 -58C-104 -88 -78 -100 -50 -92M36 -88C62 -102 94 -90 106 -62", 6, { color: P.deep, tip: 0.8, again: 0 });
  // Saddle on its post
  ink("M-20 -98L-23 -110", 7, thin);
  fill("M-48 -120C-44 -128 -20 -124 -2 -118C2 -112 -8 -110 -18 -109C-30 -104 -46 -106 -48 -120Z", P.woodDeep);
  ink("M-48 -120C-44 -129 -20 -125 -2 -118C2 -112 -8 -110 -18 -109C-30 -104 -46 -106 -48 -118", 5, thin);
  // Handlebar, bell, and a basket hung in front
  ink("M39 -110L36 -124C40 -134 56 -134 60 -122C60 -116 54 -114 48 -116", 7, thin); dot(30, -124, 6, 6, P.mustard);
  fill("M62 -122L108 -118L100 -82L68 -84Z", P.wood); fill("M66 -100L104 -98L100 -82L68 -84Z", P.woodDeep);
  ink("M60 -122L110 -118M108 -117L100 -82L68 -84L62 -121M65 -103L105 -101M78 -120L80 -84M93 -118L90 -83", 4.4, thin);
}

const leaf = ({ fill, ink, at }, r, l, w, tone, y = 0, stroke = 5) => at(0, y, r, () => {
  fill(`M0 0C${-w} ${-l * 0.35} ${-w * 0.74} ${-l * 0.8} 4 ${-l}C${w * 0.87} ${-l * 0.75} ${w * 0.96} ${-l * 0.3} 0 0Z`, tone);
  ink(`M-3 -8C${-w} ${-l * 0.35} ${-w * 0.74} ${-l * 0.8} 4 ${-l}C${w * 0.83} ${-l * 0.76} ${w * 0.91} ${-l * 0.36} ${w * 0.3} ${-l * 0.12}`, stroke, { tip: 0.4 });
  if (l > 90) ink(`M2 ${-l * 0.16}C0 ${-l * 0.4} -2 ${-l * 0.6} 4 ${-l * 0.82}`, stroke * 0.7, { tip: 0.2 });
});
export function bigLeaves(b, tones) {
  for (const [r, l, k] of [[-1.1, 180, 1], [-0.68, 236, 0], [-0.26, 270, 1], [0.16, 262, 0], [0.6, 234, 1], [1.02, 178, 0]]) leaf(b, r, l, 46, tones[k], 0, 7);
}
export function pot(b, tone) {
  for (const [r, l] of [[-0.9, 66], [-0.4, 88], [0.1, 96], [0.6, 82], [1.05, 62]]) leaf(b, r, l, 17, r > 0.3 ? P.leafDeep : P.leaf, -40, 5);
  b.fill("M-34 -46H34L26 0H-25Z", tone); b.fill("M8 -46H34L26 0H5Z", P.woodDeep);
  b.ink("M-37 -46H37M-33 -40L-25 -2H24L32 -36", 6, { tip: 0.5 });
}
export function tuft(b, i) {
  for (const [r, l] of [[-0.55, 24 + (i % 3) * 4], [-0.05, 32], [0.5, 26]]) b.ink(`M0 0L${Math.sin(r) * l} ${-Math.cos(r) * l}`, 5.5, { tip: 0.3 });
}

export function vendingFront({ fill, ink }) {
  fill("M-62 -206H62V0H-62Z", P.blue);
  fill("M-50 -192H50V-92H-50Z", P.cream); fill("M-50 -100H50V-92H-50Z", P.shade);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) fill(`M${-43 + i * 23} ${-184 + j * 46}h16v32h-16Z`, [P.coral, P.mustard, P.leafDeep, P.pink, P.plumMid][(i * 2 + j) % 5]);
  ink("M-47 -150H47M-47 -104H47", 4, { tip: 0.6 });
  fill("M-50 -78H-6V-60H-50Z", P.coral); fill("M-44 -44H32V-12H-44Z", P.plum); fill("M16 -80H44V-54H16Z", P.cream);
  ink("M-60 -204V-2H60V-204H-60M-50 -192H50V-92H-50V-188M-44 -44H32V-12H-44ZM24 -67H37", 5.4, { tip: 0.5, from: 0.04, to: 0.05 });
}

export function lamp({ fill, ink, dot }) {
  fill("M-7 -186L-9 -20L-24 0H24L10 -20L8 -186Z", P.plum); fill("M1 -186L2 -20L4 0H24L10 -20L8 -186Z", P.night);
  fill("M-22 -238L22 -240L15 -190H-14Z", P.mustard); dot(0, -212, 7, 10, P.cream);
  fill("M-32 -236L-4 -268L30 -240Z", P.plumMid);
  ink("M-8 -186L-10 -22L-25 -1H25M9 -186L11 -22L22 -4M-22 -236L-14 -190H15L22 -238M-34 -235L-4 -269L32 -240M-33 -236L32 -241M0 -240V-192M-4 -270V-280M-20 -150H22", 4.8, { tip: 0.45 });
}

// The top of the stairs: a small clock house that has never told the right time.
export function clockHouse(b) {
  const { fill, ink, dot, hatch } = b;
  const wall = "#f6d79d";
  fill("M-168 -16L172 -20L176 2H-172Z", P.stone); fill("M-172 -8L174 -10L176 2H-172Z", P.stoneDeep);
  fill("M-134 -186L128 -196L136 -16H-130Z", wall); fill("M60 -194L128 -196L136 -16H70Z", "#e9bd80");
  // Bell turret, leaning the other way
  fill("M-30 -376L28 -372L24 -300H-34Z", P.cream); fill("M-18 -362L16 -360L14 -318H-20Z", P.night); dot(-2, -334, 11, 12, P.mustard);
  fill("M-48 -368L-6 -430L46 -366Z", P.coral); fill("M4 -414L46 -366L14 -368Z", P.red);
  ink("M-50 -367L-6 -431M-6 -430L48 -365M-50 -368L47 -366M-31 -366L-34 -304M28 -364L25 -304M-18 -362L16 -360L14 -318M-19 -360L-20 -320M-6 -430V-462M-6 -460C10 -470 20 -450 36 -458L34 -440C20 -434 8 -450 -6 -442", 5, { tip: 0.45 });
  // Roof
  fill("M-178 -170L-16 -324L12 -322L180 -186L158 -166L4 -292L-160 -150Z", P.deep);
  fill("M-124 -182L-4 -288L122 -190Z", wall);
  fill("M-178 -170L-16 -324L12 -322L62 -282L40 -262L4 -292L-160 -150Z", P.blue);
  ink("M-179 -170L-16 -325M-18 -324L13 -323M12 -323L182 -186M181 -187L157 -165M158 -166L4 -293L-161 -149M-160 -150L-179 -171", 6, { tip: 0.45 });
  ink("M-130 -204L-116 -190M-98 -234L-84 -220M-64 -266L-50 -252M48 -284L36 -270M84 -254L72 -240M120 -226L108 -212", 4.4, { tip: 0.35, again: 0 });
  // Clock
  dot(-2, -216, 40, 39, P.plum); dot(-3, -217, 33, 32, P.cream);
  ink("M-40 -214C-42 -262 34 -266 37 -218M37 -212C34 -170 -36 -168 -40 -206", 5.4, { tip: 0.4 });
  ink("M-3 -216L-3 -238M-3 -216L14 -207M-3 -246V-243M24 -217H27M-3 -189V-192M-33 -217H-30", 4.6, { tip: 0.6, again: 0 });
  // Door and two unequal windows
  fill("M-38 -16V-88C-36 -132 34 -134 38 -90L40 -16Z", P.coral); fill("M4 -16L2 -120C24 -118 36 -110 38 -90L40 -16Z", P.red);
  ink("M-39 -18V-88C-36 -133 34 -135 38 -90L41 -18M2 -118L4 -20M-12 -62V-54", 5.4, { tip: 0.45 });
  pane(b, -108, -118, 38, 50); pane(b, 72, -124, 36, 44);
  ink("M-134 -180L-130 -20M128 -186L136 -22M-170 -16L174 -20M-172 2H176", 5.6, { tip: 0.45 });
  bricks(b, [[-124, -52], [-100, -36], [58, -64], [92, -48], [54, -160]]);
  hatch(-120, -182, 90, 28, { n: 7 }); hatch(48, -184, 74, 28, { n: 6 });
}

export function cloud(b) {
  const d = "M-170 -8C-190 -40 -150 -66 -118 -54C-108 -100 -40 -112 -18 -76C14 -104 70 -90 76 -52C116 -70 168 -44 158 -8Z";
  b.fill(d, P.cream);
  b.within(d, () => b.fill("M-200 -24C-120 -40 -60 -10 20 -26C80 -38 130 -20 200 -30V0H-200Z", "#dfe6ea"));
  b.ink("M-168 -10C-190 -40 -150 -66 -118 -54C-108 -100 -40 -112 -18 -76C-8 -84 4 -88 18 -90M34 -88C56 -84 72 -72 76 -52C116 -70 166 -46 158 -12M-150 -7H90", 7, { tip: 0.35 });
}

const far = { streaks: false };
export function hills({ fill, ink }) {
  fill("M-3000 0V-420C-2700 -560 -2300 -520 -2050 -400C-1800 -600 -1300 -640 -1000 -440C-760 -640 -200 -720 180 -480C420 -640 900 -680 1240 -470C1560 -620 2050 -600 2300 -430C2560 -540 2800 -520 3000 -440V0Z", "#a9c6d6", far);
  fill("M-3000 0V-300C-2600 -420 -2200 -380 -1900 -270C-1500 -420 -1000 -430 -600 -280C-250 -430 300 -440 700 -270C1100 -420 1700 -430 2100 -280C2500 -390 2800 -360 3000 -300V0Z", "#a8c7a6", far);
  ink("M-2040 -404C-1800 -600 -1300 -640 -1010 -446M-940 -486C-700 -640 -220 -716 160 -492M230 -512C460 -640 880 -676 1200 -496M1290 -494C1560 -620 2030 -600 2280 -440", 10, { tip: 0.3 });
  ink("M-1880 -276C-1500 -420 -1040 -430 -640 -296M-560 -300C-250 -430 260 -440 660 -284M760 -294C1100 -420 1660 -430 2060 -294", 9, { tip: 0.3 });
  // Fields, ruled by nobody
  for (const [x, y] of [[-1500, -330], [-1360, -350], [-1220, -340], [-120, -350], [20, -370], [160, -352], [1240, -340], [1390, -360], [1540, -344]]) ink(`M${x} ${y}C${x + 30} ${y + 50} ${x + 20} ${y + 120} ${x + 60} ${y + 190}`, 6, { tip: 0.2 });
  // One windmill, a long way off
  fill("M-452 -380L-438 -500H-398L-380 -380Z", P.cream, far); fill("M-446 -494L-418 -536L-390 -496Z", P.coral, far);
  ink("M-452 -380L-438 -498M-380 -380L-398 -498M-448 -494L-418 -538L-388 -494M-418 -500L-506 -560M-418 -500L-360 -590M-418 -500L-332 -444M-418 -500L-478 -412", 8, { tip: 0.4 });
}
// Roofs from everywhere, jostling
export function town({ fill, ink, dot }) {
  let x = -2900;
  const walls = [P.cream, "#e9a893", "#cfdcd6", P.stone, "#f3cf8f", "#d9c4d8"], roofs = [P.coral, P.plumMid, P.deep, P.woodDeep, P.leafDeep];
  for (let i = 0; x < 2900; i++) {
    const w = 120 + ((i * 47) % 110), h = 130 + ((i * 71) % 150), a = (i * 7) % 6, roof = roofs[(i * 3) % 5], r = x + w;
    fill(`M${x} 0V${-h}H${r}V0Z`, walls[(i * 5) % 6], far);
    ink(`M${x} ${-h + 6}V-20M${r} ${-h + 10}V-30`, 6, { tip: 0.4 });
    if (a === 0) { fill(`M${x - 14} ${-h}L${x + w * 0.46} ${-h - 90}L${r + 14} ${-h}Z`, roof, far); ink(`M${x - 16} ${-h}L${x + w * 0.46} ${-h - 92}L${r + 16} ${-h}M${x - 12} ${-h}H${r + 12}`, 7, { tip: 0.4 }); }
    else if (a === 1) { ink(`M${x - 6} ${-h}H${r + 8}M${x + w * 0.6} ${-h}V${-h - 46}H${x + w * 0.8}V${-h}`, 7, { tip: 0.4 }); }
    else if (a === 2) { fill(`M${x + 6} ${-h}C${x + 8} ${-h - 96} ${r - 8} ${-h - 96} ${r - 6} ${-h}Z`, roof, far); ink(`M${x + 6} ${-h}C${x + 8} ${-h - 98} ${r - 8} ${-h - 98} ${r - 6} ${-h}M${x + w / 2} ${-h - 74}V${-h - 112}M${x - 4} ${-h}H${r + 4}`, 7, { tip: 0.4 }); }
    else if (a === 3) { const s = w / 5; fill(`M${x} ${-h}V${-h - 26}H${x + s}V${-h - 54}H${x + s * 2}V${-h - 84}H${x + s * 3}V${-h - 54}H${x + s * 4}V${-h - 26}H${r}V${-h}Z`, walls[(i * 5) % 6], far); ink(`M${x} ${-h}V${-h - 26}H${x + s}V${-h - 54}H${x + s * 2}V${-h - 84}H${x + s * 3}V${-h - 54}H${x + s * 4}V${-h - 26}H${r}V${-h}`, 6.5, { tip: 0.5 }); }
    else if (a === 4) { fill(`M${x - 10} ${-h}L${x + 18} ${-h - 64}H${r - 14}L${r + 12} ${-h}Z`, roof, far); ink(`M${x - 12} ${-h}L${x + 18} ${-h - 65}H${r - 14}L${r + 14} ${-h}H${x - 8}M${x + w * 0.7} ${-h - 64}V${-h - 104}H${x + w * 0.84}V${-h - 64}`, 7, { tip: 0.4 }); }
    else { fill(`M${x + w * 0.24} ${-h}V${-h - 90}H${x + w * 0.76}V${-h}Z`, walls[(i * 5) % 6], far); fill(`M${x + w * 0.16} ${-h - 88}L${x + w * 0.5} ${-h - 190}L${x + w * 0.84} ${-h - 88}Z`, roof, far); ink(`M${x + w * 0.24} ${-h}V${-h - 88}M${x + w * 0.76} ${-h}V${-h - 88}M${x + w * 0.14} ${-h - 88}L${x + w * 0.5} ${-h - 192}L${x + w * 0.86} ${-h - 88}ZM${x - 4} ${-h}H${r + 4}`, 7, { tip: 0.4 }); }
    for (let k = 0; k < 2 + (i % 2); k++) fill(`M${x + 20 + k * 38} ${-h + 30}h20v${26 + (k % 2) * 8}h-20Z`, (i + k) % 3 ? P.deep : P.mustard, far);
    if (i % 4 === 1) dot(r + 6, -40, 46, 52, P.leafDeep);
    x = r + 4 + ((i * 13) % 14);
  }
}

// Four houses, four builders.
export function brickGable(b) {
  const { fill, ink, hatch, dot } = b;
  const body = "M-126 0L-130 -362H-102V-406H-72V-450H-38V-490H34V-452H68V-408H98V-366L126 -362L122 0Z";
  fill(body, "#df8d7c"); fill("M60 -408H98V-366L126 -362L122 0H66Z", "#c5705f");
  ink("M-126 -4L-130 -360M-131 -362H-102V-406H-72V-450H-38V-490H35M34 -492V-452H68V-408H98V-366L127 -362M126 -360L122 -4", 6, { tip: 0.5 });
  fill("M-130 -492H-104V-488H-130Z", P.cream);
  dot(-2, -428, 20, 21, P.cream); dot(-2, -428, 14, 15, P.deep); ink("M-22 -428C-22 -454 18 -454 18 -430M18 -424C16 -404 -20 -402 -22 -422M-2 -442V-414M-16 -428H13", 4.4, { tip: 0.4 });
  pane(b, -92, -340, 58, 74); pane(b, 24, -346, 60, 74); pane(b, -94, -226, 60, 78); pane(b, 22, -224, 62, 72);
  fill("M-98 -140L-28 -142L-32 -120L-94 -118Z", P.leafDeep); for (const [x, c] of [[-84, P.pink], [-62, P.cream], [-42, P.pink]]) flower(b, x, -146, c, 9);
  fill("M18 0V-84C20 -122 84 -124 88 -86L90 0Z", P.leafDark); ink("M17 -2V-84C20 -123 84 -125 88 -86L91 -2M54 -112V-4M44 -50V-42", 5, { tip: 0.45 });
  bricks(b, [[-20, -390], [10, -374], [-60, -386], [-112, -250], [-16, -300], [-12, -190], [-112, -100], [-76, -84], [-40, -66], [-106, -48], [94, -260], [96, -140], [-14, -30]]);
  hatch(92, -350, 30, 60, { n: 4 }); hatch(-120, -30, 90, 28, { n: 7 });
}
export function clayHouse(b) {
  const { fill, ink, hatch, dot } = b;
  fill("M-192 0C-198 -110 -190 -210 -178 -236C-140 -250 -60 -240 18 -246L22 -318C70 -334 140 -330 174 -316C188 -210 192 -100 194 0Z", "#eebb93");
  fill("M96 -326C130 -330 150 -326 174 -316C188 -210 192 -100 194 0H116C120 -120 116 -230 96 -326Z", "#dc9c78");
  ink("M-192 -4C-198 -110 -190 -210 -178 -236M-180 -236C-140 -250 -60 -240 20 -246M18 -244L22 -318C70 -334 140 -330 175 -316M174 -316C188 -210 192 -100 194 -4", 6, { tip: 0.45 });
  for (let i = 0; i < 6; i++) { const x = -154 + i * 29; dot(x, -212 - (i % 2) * 4, 7, 7, P.woodDeep); ink(`M${x - 7} -208C${x - 9} -222 ${x + 7} -224 ${x + 7} -210`, 3.6, { tip: 0.4, again: 0 }); }
  fill("M-60 0V-96C-58 -142 14 -144 18 -98L20 0Z", P.deep); fill("M-20 0L-22 -128C6 -128 16 -116 18 -98L20 0Z", P.blue);
  ink("M-61 -2V-96C-58 -143 14 -145 18 -98L21 -2M-21 -124L-20 -6M-34 -56V-48", 5.4, { tip: 0.45 });
  fill("M-150 -146L-104 -150L-102 -100L-148 -98Z", P.plum); fill("M66 -250L112 -254L110 -206L68 -204Z", P.plum);
  ink("M-152 -146L-103 -151M-104 -150L-101 -99M-100 -100L-150 -97M-148 -98L-151 -144M-126 -148V-100M64 -250L113 -255M112 -254L110 -205M111 -206L67 -203M68 -204L65 -250M88 -250V-206", 4.8, { tip: 0.45 });
  // Ladder to the roof
  ink("M66 -2L104 -238M108 4L144 -232M72 -40L112 -34M79 -84L119 -78M86 -128L126 -122M93 -172L132 -166M100 -212L138 -206", 7, { color: P.woodDeep, tip: 0.6 });
  ink("M62 -2L101 -240M112 4L148 -232", 4, { tip: 0.4 });
  fill("M-126 -26H-88L-94 0H-120Z", P.coral); clump(b, -108, -40, 20, [P.leaf, P.leafDeep]); flower(b, -112, -54, P.mustard, 9);
  hatch(-176, -230, 150, 26, { n: 10 }); ink("M-150 -60L-134 -64M-172 -30L-150 -34M40 -170L54 -174M30 -60L44 -62", 4, { tip: 0.3 });
}
export function thatchCottage(b) {
  const { fill, ink, hatch, dot } = b;
  fill("M70 -330L112 -334L116 -210L74 -206Z", "#c98572"); ink("M69 -330L113 -335M112 -334L116 -214M70 -328L74 -216M64 -331H118", 5, { tip: 0.45 });
  ink("M92 -346C84 -364 106 -372 96 -392C90 -406 104 -414 102 -424", 5, { tip: 0.2, color: P.stoneDeep });
  fill("M-166 0L-162 -150L160 -154L168 0Z", P.cream); fill("M-162 -150L160 -154L162 -122L-162 -112Z", P.shade);
  const thatch = "M-222 -118C-196 -216 -128 -322 -24 -338C86 -340 184 -234 224 -128C178 -100 134 -134 92 -112C44 -94 -18 -132 -68 -110C-118 -90 -174 -94 -222 -118Z";
  fill(thatch, P.mustard);
  b.within(thatch, () => fill("M-240 -90C-190 -160 -120 -130 -60 -160C0 -186 60 -140 120 -170C170 -188 210 -150 240 -120V0H-240Z", "#dfa64a"));
  ink("M-222 -118C-196 -216 -128 -322 -24 -338M-10 -340C92 -336 186 -232 225 -128M224 -128C178 -99 134 -134 92 -112C44 -94 -10 -130 -62 -112M-76 -108C-118 -90 -174 -94 -222 -118", 6, { tip: 0.45 });
  for (let i = 0; i < 17; i++) { const t = i / 16, x = -176 + t * 350, y = -170 - Math.sin(t * Math.PI) * 126 + ((i * 29) % 44); ink(`M${x} ${y}L${x + (t - 0.5) * 34} ${y + 34 + ((i * 17) % 22)}`, 4.2, { tip: 0.2, again: 0 }); }
  dot(-94, -62, 32, 31, P.wood); dot(-95, -63, 24, 23, P.deep); ink("M-126 -60C-126 -104 -62 -104 -62 -64M-62 -58C-64 -22 -122 -20 -126 -52M-95 -86V-40M-118 -63H-71", 4.8, { tip: 0.4 });
  fill("M14 0V-72C16 -106 70 -108 74 -74L76 0Z", P.leafDeep); ink("M13 -2V-72C16 -107 70 -109 74 -74L77 -2M30 -92V-6M58 -92V-6M62 -44V-38", 5, { tip: 0.45 });
  clump(b, 130, -24, 32, [P.leaf, P.leafDeep], 1); flower(b, 118, -40, P.pink, 10); flower(b, 144, -30, P.cream, 9); clump(b, -150, -16, 24, [P.leafDeep, P.leafDark]);
  ink("M-165 -4L-162 -110M168 -4L161 -118", 5.6, { tip: 0.45 }); hatch(-150, -112, 130, 26, { n: 9 });
}
export function townHouse(b) {
  const { fill, ink, hatch } = b;
  fill("M-140 0L-134 -340L132 -346L142 0Z", "#c3dad3"); fill("M80 -344L132 -346L142 0H92Z", "#9fc0ba");
  fill("M-152 -336C-140 -400 -128 -450 -112 -470L104 -478C126 -450 140 -400 150 -344Z", P.plum); fill("M-152 -336C-140 -400 -128 -450 -112 -470L30 -474C10 -430 -10 -380 -14 -340Z", P.plumMid);
  ink("M-153 -335C-140 -400 -128 -450 -112 -470M-114 -470L106 -478M104 -478C126 -450 140 -400 151 -343M-156 -334L154 -343", 6, { tip: 0.45 });
  for (const x of [-62, 52]) { fill(`M${x - 34} -350V-404C${x - 32} -438 ${x + 32} -440 ${x + 34} -406V-352Z`, P.cream); fill(`M${x - 20} -352V-400C${x - 18} -420 ${x + 18} -422 ${x + 20} -402V-354Z`, P.deep); ink(`M${x - 35} -352V-404C${x - 32} -439 ${x + 32} -441 ${x + 35} -406V-354M${x - 20} -354V-400C${x - 18} -421 ${x + 18} -423 ${x + 20} -402V-356M${x} -414V-356`, 4.8, { tip: 0.45 }); }
  for (const [x, y, k] of [[-66, -300, 0], [50, -304, 1], [-68, -176, 1], [50, -180, 0]]) {
    pane(b, x - 24, y, 48, 78);
    fill(`M${x - 62} ${y - 4}L${x - 34} ${y - 6}L${x - 33} ${y + 84}L${x - 60} ${y + 86}Z`, P.coral); fill(`M${x + 34} ${y - 6}L${x + 62} ${y - 6 - k * 8}L${x + 60 + k * 6} ${y + 84 - k * 6}L${x + 34} ${y + 84}Z`, P.coral);
    ink(`M${x - 62} ${y - 4}L${x - 34} ${y - 6}L${x - 33} ${y + 84}L${x - 60} ${y + 86}ZM${x + 34} ${y - 6}L${x + 62} ${y - 6 - k * 8}L${x + 60 + k * 6} ${y + 84 - k * 6}L${x + 34} ${y + 84}`, 4.4, { tip: 0.45 });
    for (let i = 0; i < 3; i++) ink(`M${x - 56} ${y + 16 + i * 22}h16M${x + 40} ${y + 16 + i * 22}h16`, 3.2, { tip: 0.3, again: 0 });
  }
  fill("M-28 0V-78H28V0Z", P.woodDeep); fill("M-50 -84L50 -88L62 -62L-60 -58Z", P.mustard); ink("M-28 -58V-2M28 -60V-2M-50 -84L51 -88L63 -62L-61 -57L-50 -86M14 -36V-30", 5, { tip: 0.45 });
  ink("M-140 -4L-134 -334M142 -4L132 -338", 5.6, { tip: 0.45 }); hatch(-128, -330, 84, 24, { n: 6 }); hatch(96, -60, 38, 50, { n: 4 });
}

// Rail and arch share one curve with the bridge deck.
export function bridgeRail({ fill, ink }, arch, span) {
  const a = span * 50;
  const line = (dy) => Array.from({ length: 25 }, (_, i) => { const t = 0.03 + (i / 24) * 0.94; return `${i ? "L" : "M"}${-a + t * a * 2} ${-arch(t) * 100 - dy}`; }).join("");
  // Two boards from different trees
  for (const [dy, w, c] of [[34, 20, P.wood], [68, 23, "#dba77a"]]) { ink(line(dy), w, { tip: 1, from: 0, to: 0 }); ink(line(dy), w - 9, { color: c, tip: 1, from: 0, to: 0 }); }
  for (const t of [0.035, 0.345, 0.655, 0.965]) {
    const x = -a + t * a * 2, y = -arch(t) * 100, tall = 92 + ((t * 100) % 7) * 3, lean = ((t * 73) % 9) - 4;
    fill(`M${x - 12} ${y + 4}L${x - 11 + lean} ${y - tall}L${x + 11 + lean} ${y - tall + 5}L${x + 12} ${y + 4}Z`, P.wood); fill(`M${x + 2} ${y + 4}L${x + 3 + lean} ${y - tall + 3}L${x + 11 + lean} ${y - tall + 5}L${x + 12} ${y + 4}Z`, P.woodDeep);
    ink(`M${x - 12} ${y + 3}L${x - 11 + lean} ${y - tall}M${x - 13 + lean} ${y - tall - 1}L${x + 13 + lean} ${y - tall + 5}M${x + 11 + lean} ${y - tall + 4}L${x + 12} ${y + 3}M${x - 5} ${y - 60}l2 18`, 6, { tip: 0.5, again: 0 });
  }
}

export function sign({ fill, ink, dot }) {
  fill("M-34 -76L34 -80L38 -8L-38 -4Z", P.woodDeep); fill("M-27 -70L27 -73L30 -16L-30 -13Z", P.cream);
  dot(0, -42, 15, 14, P.red); ink("M-15 -40C-16 -62 12 -62 15 -44M0 -56L6 -66", 4.4);
  ink("M-34 -76L34 -80L38 -8L-38 -4ZM-30 -6L-36 0M32 -8L38 0", 5.6, { tip: 0.6 });
}
