import { P } from "../components/RPGGame/paper/brush";
import { oval } from "../components/RPGGame/paper/cuts";
import { picture } from "./engine";

// The languages' flags: round, as the pickers have always had them, and laid
// together from strips of coloured paper. They are mostly seen 24 pixels wide,
// so an emblem is only its few biggest shapes.
const RED = "#d94a45", BLUE = "#3f70b7", GREEN = "#4f9a60", WHITE = "#fffaf2", YELLOW = P.mustard, ORANGE = "#ef8f3f", BLACK = "#2d2530", EAGLE = "#a5673b", GOLD = "#cf982f";
const SHADE = "rgba(70, 25, 50, 0.2)";
const quiet = { streaks: false };
const round = { tip: 0.85, from: 0.01, to: 0.01, again: 0 };

// The brush bends the page a little up and to the left; beside a line of text a
// plain circle shows that, so it is set back to the middle.
const flag = (base, draw) => picture((b) => b.at(4.8, 5.3, 0, () => {
  b.dot(0, 0, 50, 50, base);
  b.ctx.save();
  // Still the dot's own outline: nothing laid on it sticks out.
  b.ctx.clip();
  draw(b);
  b.ctx.restore();
  b.ink(oval(0, 0, 50, 50), 6.8, round);
}));

// A piece of paper on top of the others, with its shadow under it
const lay = (b, d, color, x = 0, y = 3.4) => { b.at(x, y, 0, () => b.fill(d, SHADE, quiet)); b.fill(d, color, quiet); };
const box = (x0, y0, x1, y1) => `M${x0} ${y0}L${x1} ${y0}L${x1} ${y1}L${x0} ${y1}Z`;
const left = (b, color) => lay(b, box(-64, -64, -19, 64), color, 3.4, 0);
const right = (b, color) => lay(b, box(19, -64, 64, 64), color, -3.4, 0);
const top = (b, color) => lay(b, box(-64, -64, 64, -18), color);
const foot = (b, color) => lay(b, box(-64, 18, 64, 64), color, 0, -3.4);

const POINTS = "M0 -50L13 -17L49 -15L21 8L30 42L0 23L-30 42L-21 8L-49 -15L-13 -17Z";
const star = (b, x, y, r, color, turn = 0) => b.at(x, y, turn, () => b.fill(POINTS, color, quiet), r / 50);
const eagle = (b, color, y) => b.at(0, y, 0, () => {
  b.fill("M5 -11C7 -18 4 -24 -2 -23C-5 -23 -7 -21 -8 -18L-13 -15L-7 -13L-5 -10C-10 -9 -16 -11 -20 -16C-22 -6 -15 4 -7 7L-5 15L5 15L7 7C15 4 22 -6 20 -16C16 -11 10 -9 5 -11Z", color, quiet);
});

export const Mexico = flag(WHITE, (b) => {
  left(b, GREEN); right(b, RED);
  b.ink("M-14 10C-9 23 9 23 14 10", 5, { ...round, color: GREEN });
  eagle(b, EAGLE, 0);
});
export const Netherlands = flag(WHITE, (b) => { top(b, RED); foot(b, BLUE); });
export const Usa = flag(WHITE, (b) => {
  for (const y of [-50, -21, 8, 37]) b.fill(box(-64, y, 64, y + 14.5), RED, quiet);
  lay(b, box(-64, -64, 2, 8), BLUE, 2.4, 3);
  for (const [x, y] of [[-14, -35], [-33, -21], [-12, -15], [-32, -3]]) star(b, x, y, 8.5, WHITE, x / 90);
});
export const France = flag(WHITE, (b) => { left(b, BLUE); right(b, RED); });
export const Germany = flag(RED, (b) => { top(b, BLACK); foot(b, YELLOW); });
export const Italy = flag(WHITE, (b) => { left(b, GREEN); right(b, RED); });
export const India = flag(WHITE, (b) => {
  top(b, ORANGE); foot(b, GREEN);
  b.ink("M-8 -8L8 8M8 -8L-8 8M0 -11L0 11M-11 0L11 0", 2, { ...round, color: BLUE });
  b.ink(oval(0, 0, 11.5, 11.5), 4, { ...round, color: BLUE });
});
export const Egypt = flag(WHITE, (b) => { top(b, RED); foot(b, BLACK); eagle(b, GOLD, 2); });
export const Brazil = flag(GREEN, (b) => {
  lay(b, "M0 -34L43 0L0 34L-43 0Z", YELLOW);
  b.dot(0, 0, 18, 18, BLUE);
  b.ink("M-17 -5C-6 -8 8 -4 16 6", 5, { ...round, color: WHITE });
});
export const Greece = flag(WHITE, (b) => {
  for (const y of [-50, -21, 8, 37]) b.fill(box(-64, y, 64, y + 14.5), BLUE, quiet);
  lay(b, box(-64, -64, 4, 8), BLUE, 2.4, 3);
  b.fill(box(-64, -27, 4, -15), WHITE, quiet); b.fill(box(-28, -64, -16, 8), WHITE, quiet);
});
export const Japan = flag(WHITE, (b) => { b.dot(0.6, 3.4, 22, 22, SHADE); b.dot(0, 0, 22, 22, RED); });
export const China = flag(RED, (b) => {
  b.at(1, 3, 0, () => star(b, -17, -8, 21, SHADE)); star(b, -17, -8, 21, YELLOW);
  for (const [x, y, turn] of [[9, -31, 0.4], [21, -16, 0.1], [21, 3, 0.6], [9, 17, 0.2]]) star(b, x, y, 7.5, YELLOW, turn);
});
export const Russia = flag(WHITE, (b) => { lay(b, box(-64, -17, 64, 20), BLUE, 0, -3.4); foot(b, RED); });
export const Poland = flag(WHITE, (b) => lay(b, box(-64, 0, 64, 64), RED, 0, -3.4));
export const Ireland = flag(WHITE, (b) => { left(b, GREEN); right(b, ORANGE); });
