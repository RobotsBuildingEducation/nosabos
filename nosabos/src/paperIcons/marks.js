import { INK, block, oval, quiet } from "./tools";

// The same things as in ./things, brushed in one color for the inside of a
// colored button. They are seen about 18 pixels wide, so: few parts, wide gaps.
const hand = { tip: 0.85, from: 0.04, to: 0.04, again: 0 }, round = { ...hand, from: 0, to: 0 };
const ink = (b, d, w = 11) => b.ink(d, w, hand);
const ring = (b, d, w = 10.5) => b.ink(d, w, round);
const solid = (b, d) => { b.fill(d, INK, quiet); b.ink(d, 6, round); };
const dot = (b, x, y, r) => b.dot(x, y, r, r, INK);

export const mic = (b) => {
  solid(b, "M-15 -32C-15 -55 15 -55 15 -32L15 -6C15 16 -15 16 -15 -6Z");
  ink(b, "M-37 -9C-35 38 35 38 37 -9"); ink(b, "M0 28L0 50M-20 51L20 50");
};
export const speaker = (b) => {
  solid(b, "M-50 -14L-30 -15L-6 -36C-3 -13 -3 13 -5 36L-30 16L-50 14Z");
  ink(b, "M15 -17C24 -8 24 8 15 18"); ink(b, "M33 -35C53 -14 53 14 33 36");
};
export const keyboard = (b) => {
  ring(b, block(-52, -34, 104, 70, 12));
  for (const x of [-28, -9, 10, 29]) dot(b, x, -10, 6);
  ink(b, "M-23 15L23 14", 11);
};
export const headphones = (b) => {
  ink(b, "M-41 12C-46 -58 46 -58 41 12", 12);
  for (const s of [-1, 1]) solid(b, `M${s * 26} 6L${s * 43} 7C${s * 54} 11 ${s * 54} 40 ${s * 43} 44L${s * 26} 46Z`);
};
export const share = (b) => { ink(b, "M-32 1L33 -33M-32 1L33 35", 10); dot(b, -33, 1, 17); dot(b, 34, -34, 16); dot(b, 34, 35, 16); };
export const link = (b) => b.at(0, 0, -0.78, () => {
  ink(b, "M-13 -19L-31 -19C-57 -19 -57 19 -31 19L-13 19", 12); ink(b, "M13 -19L31 -19C57 -19 57 19 31 19L13 19", 12); ink(b, "M-19 0L19 0", 12);
});
export const key = (b) => b.at(0, 2, -0.78, () => { ring(b, oval(-29, 0, 21, 20), 12); ink(b, "M-8 0L55 0", 12); ink(b, "M31 2L31 20M52 2L52 23", 12); });
export const copy = (b) => { ring(b, block(-15, -19, 62, 69, 11)); ink(b, "M-33 20C-43 21 -47 17 -47 8L-46 -38C-46 -47 -42 -50 -33 -50L2 -50C11 -50 15 -46 15 -37"); };
export const bookmark = (b) => ring(b, "M-29 -50L29 -51L30 48L1 25L-29 49Z", 12);
export const help = (b) => { ring(b, oval(0, 0, 49, 48)); ink(b, "M-16 -11C-18 -32 18 -34 17 -11C17 2 1 2 1 13", 11); dot(b, 1, 29, 7.5); };
export const calendarDone = (b) => {
  ring(b, block(-45, -37, 90, 85, 11)); ink(b, "M-21 -51L-21 -33M21 -51L21 -33", 12); ink(b, "M-43 -14L43 -15", 9);
  ink(b, "M-20 15C-14 19 -9 24 -5 30C2 19 10 10 21 2", 11);
};
export const clock = (b) => { ring(b, oval(0, 0, 49, 48)); ink(b, "M0 -28L0 2L20 13", 11); };
export const callOff = (b) => solid(b, "M-55 14C-58 -6 -38 -22 0 -22C38 -22 58 -6 55 14C54 23 46 24 38 22L24 18C17 16 17 10 18 2C8 -2 -8 -2 -18 2C-17 10 -17 16 -24 18L-38 22C-46 24 -54 23 -55 14Z");
export const send = (b) => { ring(b, "M-50 -6L50 -47L20 46L-7 17Z"); ink(b, "M48 -45L-5 16", 9); };
export const trash = (b) => {
  ink(b, "M-44 -31L44 -32", 12); ink(b, "M-16 -34C-17 -54 17 -55 16 -34", 10);
  ink(b, "M-33 -28C-32 0 -30 25 -28 50L28 49C30 25 32 0 33 -29"); ink(b, "M-10 -9L-9 28M10 -9L9 28", 9);
};
export const gear = (b) => {
  let d = ""; for (let i = 0; i < 8; i++) for (const [t, r] of [[-0.3, 34], [-0.19, 50], [0.19, 51], [0.3, 35]]) { const a = ((i + t) / 8) * Math.PI * 2 + 0.12; d += `${d ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }
  solid(b, `${d}Z`);
  b.ctx.save(); b.ctx.globalCompositeOperation = "destination-out"; b.dot(0, 0, 17, 17, INK); b.ctx.restore();
};
