import { stroke } from "./engine";
import { INK } from "./tools";

// One mark of the brush each, in the colour of the text round them.
const w = 15, hand = { tip: 0.8, from: 0.04, to: 0.04, again: 0 };
const draw = (d, width = w, more) => stroke(({ ink }) => { for (const one of [d].flat()) ink(one, width, hand); }, more);
const solid = (d) => stroke((b) => { b.fill(d, INK, { streaks: false }); b.ink(d, 9, { ...hand, from: 0, to: 0 }); });

export const Cross = draw(["M-36 -37C-14 -14 14 12 37 37", "M37 -38C14 -14 -14 14 -37 37"], 17);
export const Check = draw("M-43 4C-32 12 -23 23 -14 36C2 4 20 -17 45 -36", 18);
export const Plus = draw(["M0 -42C2 -14 -1 14 1 43", "M-43 1C-14 -1 14 2 43 0"], 17);
export const Bang = stroke((b) => { b.ink("M1 -48C2 -30 0 -14 0 11", 21, { ...hand, tip: 0.7 }); b.dot(0, 41, 11, 11, INK); });
export const ArrowLeft = draw(["M47 1C18 -2 -16 2 -45 0", "M-12 -34C-22 -21 -33 -10 -47 0C-33 11 -22 21 -11 35"]);
export const ArrowRight = draw(["M-47 1C-18 -2 16 2 45 0", "M12 -34C22 -21 33 -10 47 0C33 11 22 21 11 35"]);
export const ArrowDown = draw(["M1 -47C-2 -18 2 16 0 45", "M-34 12C-21 22 -10 33 0 47C11 33 21 22 35 11"]);
export const LeftRight = draw(["M-40 -19C-14 -21 14 -18 40 -20M20 -40C27 -32 35 -26 44 -20C35 -13 27 -7 20 1", "M40 21C14 19 -14 22 -40 20M-20 0C-27 8 -35 14 -44 20C-35 27 -27 33 -20 41"], 12);
export const ChevronDown = draw("M-39 -18C-26 -4 -12 9 0 21C12 9 26 -4 39 -18", 17);
export const ChevronLeft = draw("M17 -39C4 -26 -9 -12 -20 0C-9 12 4 26 17 39", 17);
export const ChevronRight = draw("M-17 -39C-4 -26 9 -12 20 0C9 12 -4 26 -17 39", 17);
export const Play = solid("M-26 -40C-26 -45 -21 -46 -17 -43L38 -6C42 -3 42 3 38 6L-17 43C-21 46 -26 45 -26 40Z");
export const Pause = draw(["M-20 -38C-18 -14 -21 14 -19 38", "M20 -38C18 -14 21 14 19 38"], 24);
export const Stop = solid("M-33 -34C-12 -36 12 -33 34 -35C35 -12 33 12 34 34C12 33 -12 36 -34 34C-33 12 -35 -12 -33 -34Z");
export const Dots = stroke((b) => { for (const x of [-38, 0, 38]) b.dot(x, 0, 11, 11, INK); });
// The menu button: nine cut dots, grey in light mode and white in dark mode
export const NineDots = stroke((b) => { for (const y of [-40, 0, 40]) for (const x of [-40, 0, 40]) b.dot(x, y, 13.5, 13.5, INK); });
export const menuDotsColor = (isLight) => (isLight ? "#6b6864" : "#ffffff");
export const Lines = draw(["M-44 -31C-14 -34 14 -29 44 -32", "M-44 0C-14 2 14 -2 44 0", "M-44 32C-14 29 14 33 44 31"]);
const ring = "M3 -48C32 -46 49 -24 48 1C46 30 25 48 -1 48C-30 47 -48 26 -48 0C-47 -28 -27 -47 3 -48Z";
export const Info = stroke((b) => { b.ink(ring, 11, hand); b.dot(1, -21, 8, 8, INK); b.ink("M1 -1C2 8 0 16 0 25", 14, { ...hand, tip: 0.9 }); });
export const Again = draw(["M-37 -20C-24 -46 12 -51 32 -31C54 -8 46 30 17 42C-10 52 -37 36 -43 12", "M-42 -47C-39 -37 -39 -27 -40 -16C-29 -17 -19 -16 -9 -14"], 14);
export const Undo = draw(["M-40 -14C-12 -17 14 -18 29 -7C50 10 42 40 12 42C0 43 -11 42 -22 42", "M-17 -43C-24 -31 -33 -22 -45 -14C-33 -6 -24 3 -16 15"], 14);
export const Outside = draw(["M-6 -36C-18 -35 -29 -36 -40 -34C-42 -10 -39 14 -41 39C-16 41 10 38 35 40C37 28 35 17 36 6", "M-8 9C8 -9 24 -25 43 -43", "M12 -45C23 -43 34 -45 45 -45C44 -34 45 -23 44 -12"], 13);
export const Up = draw(["M-17 -10C-26 -9 -33 -11 -40 -9C-42 11 -39 30 -40 49C-13 51 14 48 41 50C39 30 41 11 40 -9C32 -11 25 -9 17 -10", "M0 24C2 0 -1 -24 0 -50", "M-22 -29C-14 -36 -7 -43 0 -52C7 -43 14 -36 22 -29"], 12);
export const BoxPlus = draw(["M-34 -45C-12 -47 12 -44 34 -46C44 -45 46 -40 46 -34C44 -12 47 12 45 34C45 43 41 46 34 46C12 44 -12 47 -34 45C-43 45 -46 41 -46 34C-44 12 -47 -12 -45 -34C-45 -42 -41 -45 -34 -45Z", "M0 -23C1 -8 -1 8 0 24", "M-23 0C-8 1 8 -1 24 0"], 11);
export const PhoneIn = draw(["M8 -51C-5 -52 -16 -50 -28 -51C-36 -50 -38 -46 -38 -40C-37 -13 -39 14 -38 41C-37 48 -34 51 -28 51C-10 50 8 52 24 51C31 50 34 47 34 41C35 33 33 25 34 18", "M24 -52C25 -37 23 -22 24 -7", "M4 -22C11 -16 18 -9 24 -2C31 -9 38 -16 45 -23"], 12);
export const Rise = draw(["M-47 30C-37 17 -26 4 -14 -8C-6 0 2 8 10 15C21 0 32 -14 44 -28", "M16 -33C26 -31 36 -33 46 -33C45 -23 47 -13 45 -3"], 14);
export const Fall = draw(["M-47 -30C-37 -17 -26 -4 -14 8C-6 0 2 -8 10 -15C21 0 32 14 44 28", "M16 33C26 31 36 33 46 33C45 23 47 13 45 3"], 14);
export const Backspace = draw(["M-20 -34C4 -36 24 -33 48 -34C50 -12 47 12 49 34C24 36 4 33 -20 34C-31 23 -41 12 -51 0C-41 -12 -31 -23 -20 -34Z", "M-4 -14C5 -4 14 5 24 15", "M24 -15C14 -5 5 4 -5 14"], 11);
export const SpaceBar = draw("M-46 -10C-45 2 -47 9 -45 19C-14 21 14 18 45 20C47 9 45 2 46 -10", 14);
export const Dollar = draw(["M27 -28C17 -42 -24 -43 -25 -20C-25 4 27 -6 26 21C24 45 -20 43 -29 26", "M1 -54C2 -47 0 -42 1 -37", "M-1 36C1 43 -1 48 0 55"], 14);
// The big faint lock behind a card: one colour, so it shows on light and dark
export const LockMark = stroke((b) => { b.ink("M-22 -8C-28 -58 28 -58 22 -8", 11, { ...hand, from: 0, to: 0 }); b.ink("M-36 -9C-12 -11 12 -8 36 -10C38 10 36 30 37 50C12 52 -12 49 -36 51C-37 30 -35 10 -36 -9Z", 11, { ...hand, from: 0, to: 0 }); b.dot(0, 14, 7, 7, INK); b.ink("M0 16L0 32", 9, hand); });
