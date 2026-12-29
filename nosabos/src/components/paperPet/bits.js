// The small things that show how a pet feels, each on its own scrap of paper
// in front of it. The middle of each is at (0, 0).
const heart = (color, light) => ({ mass, ink }) => mass(["M0 44C-30 18 -52 -4 -48 -28C-44 -52 -14 -54 0 -28C14 -54 44 -52 48 -28C52 -4 30 18 0 44Z"], color, () => ink("M-32 -18C-32 -32 -24 -38 -14 -36", 9, { color: light, tip: 0.6, again: 0 }), 9);
export const BITS = {
  heart: heart("#ec4f9a", "#ffd0e4"),
  mauveHeart: heart("#d56bab", "#fbd3e8"),
  sweat: ({ mass, ink }) => mass(["M4 -42C14 -20 30 -2 28 16C26 36 -22 36 -24 14C-24 -4 -6 -20 4 -42Z"], "#5fb8ee", () => ink("M-12 12C-12 20 -6 24 0 24", 8, { color: "#d8f0ff", tip: 0.6, again: 0 }), 8),
  cloud: ({ mass, fill }) => mass(["M-70 22C-100 20 -100 -22 -66 -22C-60 -58 -8 -64 6 -34C28 -52 66 -34 60 -8C90 -6 88 24 62 24Z"], "#eef2f8", () => fill("M-110 6C-60 14 20 14 110 0V50H-110Z", "#c3cedd"), 9),
  rain: ({ ink }) => ink("M8 -14L-6 14", 11, { color: "#5fa9e6", tip: 0.7, again: 0 }),
  halo: ({ ink }) => { ink("M-66 0C-66 -24 66 -24 66 0C66 24 -66 24 -66 0Z", 25, { tip: 1, from: 0, to: 0, again: 0 }); ink("M-66 0C-66 -24 66 -24 66 0C66 24 -66 24 -66 0Z", 11, { color: "#f6d264", tip: 1, from: 0, to: 0, again: 0 }); },
  bubble: ({ mass, dot }) => mass([[[0, 0, 15], [1, 0, 15]]], "#bfe6f8", () => dot(-5, -5, 5, 4, "#ffffff"), 7),
};

// How far each reaches from its middle, so none is cut off by the frame.
export const REACH = { heart: 66, mauveHeart: 66, sweat: 50, cloud: 98, rain: 0, halo: 84, bubble: 22 };

// Which of them go with a pet and its mood, and how they move. `at` gives the
// place, size and tilt after `s` seconds.
const loop = (s, every, shift = 0) => (((s / every + shift) % 1) + 1) % 1;
const beating = (x, y) => (s) => ({ x, y: y - Math.sin(s * 2) * 9, k: 1 + Math.max(0, Math.sin(s * 5.2)) * 0.13, r: Math.sin(s * 2) * 0.09 });
const halo = (y) => [{ bit: "halo", at: (s) => ({ x: 0, y: y - Math.sin(s * 1.4) * 5, k: 1, r: 0 }) }];
const drip = (x, y) => [{ bit: "sweat", at: (s) => { const u = loop(s, 1.5); return { x: x + u * 12, y: y + u * u * 70, k: Math.min(1, u * 5, (1 - u) * 5), r: 0.15 }; } }];
const rising = [0, 0.55].map((shift, i) => ({ bit: "bubble", at: (s) => { const u = loop(s, 3.4, shift); return { x: 208 + i * 20 + Math.sin(u * 9 + i) * 8, y: -262 - u * 160, k: Math.min(1, u * 6, (1 - u) * 6) * (i ? 0.75 : 1), r: 0 }; } }));
const shower = (x, y) => [
  { bit: "cloud", at: (s) => ({ x: x + Math.sin(s * 0.9) * 8, y, k: 1, r: 0 }) },
  ...[-36, 0, 38].map((dx, i) => ({ bit: "rain", at: (s) => { const u = loop(s, 0.9, i * 0.37); return { x: x + dx - u * 16, y: y + 44 + u * 62, k: Math.min(1, u * 6, (1 - u) * 6), r: 0 }; } })),
];
const FEELINGS = {
  dog: { happy: [{ bit: "heart", at: beating(222, -368) }], unhappy: shower(196, -404), stressed: drip(158, -392), dead: halo(-318) },
  alien: { happy: [{ bit: "mauveHeart", at: beating(150, -408) }], stressed: drip(150, -330), dead: halo(-386) },
  ghost: { dead: halo(-398) },
  robot: {},
  slime: { dead: [] },
  axolotl: { happy: rising, healthy: rising, dead: halo(-344) },
};
export const feelings = (type, mood) => FEELINGS[type]?.[mood] ?? [];
