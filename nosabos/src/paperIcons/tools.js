import { INK, P } from "../components/RPGGame/paper/brush";
import { oval } from "../components/RPGGame/paper/cuts";
import { drawItem, itemSize } from "../components/RPGGame/paper/items";

// What the icon drawings share. Few big shapes and a heavy line: they are seen
// between 14 and 40 pixels wide.
export { INK, P, oval };
export const SKIN = "#f2c39b", PAPER = "#fffaf2", TAN = "#dfb285", LILAC = "#a88be0", GRAPE = "#8a6cc4", GOLD = "#dfa64a";
export const quiet = { streaks: false };
const edge = { tip: 0.85, from: 0.01, to: 0.01, again: 0 };
export const mark = { tip: 0.75, again: 0 };
export const even = { tip: 1, from: 0, to: 0, again: 0 };
export const fill = (b, d, color) => b.fill(d, color, quiet);
export const cut = (b, d, color, w = 8.5) => { b.fill(d, color, quiet); b.ink(d, w, edge); };
export const line = (b, d, w = 7, color = INK) => b.ink(d, w, { ...mark, color });
export const ball = (b, x, y, rx, ry, color, w = 8) => { b.dot(x, y, rx, ry, color); if (w) b.ink(oval(x, y, rx, ry), w, edge); };
// A bar of colour with a line down both sides
export const bar = (b, d, w, color, more = 15) => { b.ink(d, w + more, even); b.ink(d, w, { ...even, color }); };
export const block = (x, y, w, h, r = 7) => `M${x + r} ${y}L${x + w - r} ${y}Q${x + w} ${y} ${x + w} ${y + r}L${x + w} ${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}L${x + r} ${y + h}Q${x} ${y + h} ${x} ${y + h - r}L${x} ${y + r}Q${x} ${y} ${x + r} ${y}Z`;

export const HEART = "M0 44C-32 20 -54 -4 -49 -28C-44 -52 -14 -54 0 -28C14 -54 44 -52 49 -28C54 -4 32 20 0 44Z";
export const STAR = "M1 -50C7 -35 11 -24 17 -16C30 -16 41 -14 51 -10C42 -1 33 8 26 16C28 28 32 40 33 49C22 43 10 38 1 32C-10 38 -22 43 -32 48C-31 36 -28 25 -25 15C-34 7 -43 -2 -51 -11C-39 -15 -27 -16 -16 -17C-10 -27 -5 -39 1 -50Z";
export const heart = (b, x = 0, y = 0, k = 1, color = P.coral, w = 8.5) => b.at(x, y, 0, () => { cut(b, HEART, color, w / k); line(b, "M-33 -20C-33 -31 -27 -36 -19 -36", 7 / k, "#ffd9cd"); }, k);
export const star = (b, x = 0, y = 0, k = 1, color = P.mustard, w = 8.5) => b.at(x, y, 0, () => { cut(b, STAR, color, w / k); fill(b, "M-4 -30C-9 -19 -13 -12 -18 -8L-34 -5C-20 -2 -8 -8 -4 -30Z", P.cream); }, k);
export const tick = (b, x, y, k = 1, color = P.cream) => b.at(x, y, 0, () => { const d = "M-24 1C-17 8 -11 15 -7 23C2 4 13 -11 27 -23"; b.ink(d, 24, even); b.ink(d, 12, { ...even, color }); }, k);
export const plus = (b, x, y, k = 1, color = P.cream) => b.at(x, y, 0, () => { const d = "M0 -20L0 20M-20 0L20 0"; b.ink(d, 24, even); b.ink(d, 12, { ...even, color }); }, k);

// Somebody, from the shoulders up
export function person(b, { x = 0, y = 0, k = 1, shirt = P.coral, skin = SKIN, hair = "#5a3a4e", long = false } = {}) {
  b.at(x, y, 0, () => {
    if (long) cut(b, "M-27 6C-34 -14 -33 -54 0 -55C33 -54 34 -14 27 6Z", hair, 8 / k);
    cut(b, "M-44 52C-46 18 -26 6 0 6C26 6 46 18 44 52Z", shirt, 8.5 / k);
    ball(b, 0, -21, 23, 25, skin, 8 / k);
    fill(b, "M-23 -20C-27 -50 27 -50 23 -20C14 -24 6 -32 2 -36C-4 -28 -14 -23 -23 -20Z", hair);
    line(b, "M-23 -19C-14 -23 -4 -28 2 -36C6 -32 14 -24 23 -19", 5.5 / k);
  }, k);
}
export function face(b, mouth, color = P.mustard) {
  ball(b, 0, 0, 49, 48, color, 9);
  b.dot(-17, -13, 6.5, 8, INK); b.dot(17, -13, 6.5, 8, INK);
  line(b, mouth, 8);
}
export function bubble(b, color, inside, k = 1.16) {
  b.at(0, 0, 0, () => { cut(b, "M-45 -9C-46 -40 43 -43 45 -9C46 21 8 25 -8 22L-28 42L-26 16C-38 11 -45 4 -45 -9Z", color, 8.5 / k); inside?.(); }, k);
}
export function page(b, color, inside, fold = P.cream) {
  b.at(0, 0, 0.05, () => { cut(b, "M-37 -52L15 -53L38 -29L37 51L-37 50Z", color); cut(b, "M15 -53L16 -29L38 -29Z", fold, 7); inside?.(); });
}
export function calendar(b, color, inside) {
  cut(b, block(-46, -38, 92, 86, 8), PAPER);
  fill(b, "M-42 -34L42 -34L42 -14L-42 -13Z", color);
  line(b, "M-45 -13L45 -14", 7);
  for (const x of [-22, 22]) { b.ink(`M${x} -50L${x} -30`, 12, { ...mark, tip: 0.95 }); }
  inside?.();
}
export function shut(b, color, inside) {
  b.at(0, 0, -0.09, () => {
    cut(b, "M6 24L28 24L28 59L17 50L6 59Z", P.coral, 6.5);
    cut(b, "M-39 24C-41 2 -40 -26 -39 -42C-38 -51 -32 -54 -25 -54L39 -53L40 37L-28 38C-36 38 -39 32 -39 24Z", color);
    fill(b, "M-29 19L39 18L39 34L-28 35C-36 34 -36 20 -29 19Z", P.cream);
    b.ink("M39 18L-28 19C-37 20 -37 35 -28 36", 7, mark);
    inside?.();
  });
}
export function open(b, color, inside) {
  cut(b, "M0 -14C-16 -26 -38 -26 -54 -20L-54 43C-38 38 -14 40 0 51C14 40 38 38 54 43L54 -20C38 -26 16 -26 0 -14Z", color);
  cut(b, "M0 -30C-13 -46 -30 -47 -43 -42L-43 18C-30 13 -13 15 0 28C13 15 30 13 43 18L43 -42C30 -47 13 -46 0 -30Z", P.cream, 7.5);
  line(b, "M0 -29L0 27", 7);
  if (inside) inside(); else line(b, "M-32 -24C-25 -25 -18 -22 -12 -17M-32 -5C-25 -6 -18 -3 -12 2M32 -24C25 -25 18 -22 12 -17M32 -5C25 -6 18 -3 12 2", 6);
}
export function pencil(b, color = P.blue) {
  b.at(0, 0, 0.72, () => {
    cut(b, "M-18 26L18 26L1 62Z", "#f0c795");
    fill(b, "M-7 47L9 47L1 63Z", INK);
    cut(b, "M-18 -36L18 -36L18 27L-18 27Z", color);
    fill(b, "M-13 -31L-3 -31L-3 22L-13 22Z", P.pale);
    cut(b, "M-18 -36C-19 -61 19 -61 18 -36Z", P.pink);
  });
}
// Something the player can pick up in the game, stood in the middle
export const item = (id) => (b) => {
  const { w, h } = itemSize(id), k = 1.16 / Math.max(w, h);
  b.at(0, (h * 50 - 8) * k, 0, () => drawItem(b, id), k);
};
