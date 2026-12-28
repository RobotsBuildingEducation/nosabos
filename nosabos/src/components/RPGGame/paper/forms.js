import { P } from "./brush";

// The papers a question can be written on: what colour each of them is, and
// what is already on it. They are given to paperFrame. Every place has its own,
// so an order pad does not look like a train ticket.
const rules = ({ ink }, w, h, from, gap, color = "#6699cc55", x = 14) => { for (let y = from; y < h - 10; y += gap) ink(`M${x} ${y}C${w * 0.4} ${y - 1.5} ${w * 0.7} ${y + 1.5} ${w - 14} ${y}`, 1.6, { color, tip: 0.8, again: 0 }); };
export const PAPERS = {
  // Torn off a waiter's pad: rings along the top
  pad: { fill: "#fffaf0", trim(b, w, h) {
    rules(b, w, h, 58, 26);
    b.fill(`M-4 -4L${w + 4} -4L${w + 4} 17L-4 18Z`, P.coral);
    const n = Math.round(w / 34);
    for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n) * w; b.dot(x, 11, 4.6, 4.6, "#0b090c"); b.ink(`M${x} -4C${x + 7} -2 ${x + 6} 8 ${x} 11`, 3, { tip: 0.8, again: 0 }); }
  } },
  // One end to tear off
  ticket: { fill: P.mustard, trim(b, w, h) {
    const x = w - 46;
    b.fill(`M${x} -4L${w + 4} -4L${w + 4} ${h + 4}L${x} ${h + 4}Z`, "#e9a94e", { streaks: false });
    for (let y = 9; y < h; y += 17) b.ink(`M${x} ${y}L${x} ${y + 8}`, 3, { tip: 0.9, again: 0, from: 0, to: 0 });
    for (let i = 0; i < 9; i++) b.ink(`M${w - 32} ${h * 0.22 + i * h * 0.066}L${w - 15} ${h * 0.22 + i * h * 0.066}`, i % 3 ? 2.4 : 5, { tip: 1, again: 0, from: 0, to: 0 });
  } },
  // An invitation, with flags along the top
  card: { fill: "#fbd3e4", trim(b, w) {
    const n = Math.max(6, Math.round(w / 46)), colors = [P.mustard, P.blue, P.coral, P.leaf];
    for (let i = 0; i < n; i++) { const x = (i / n) * w, s = w / n, y = 5 + Math.sin(((i + 0.5) / n) * Math.PI) * 9, d = `M${x + s * 0.14} ${y}L${x + s * 0.86} ${y}L${x + s * 0.5} ${y + 21}Z`; b.fill(d, colors[i % 4], { streaks: false }); b.ink(d, 2.6, { tip: 0.7, again: 0 }); }
    b.ink(`M0 4C${w * 0.3} 17 ${w * 0.7} 17 ${w} 4`, 3, { tip: 0.8, again: 0 });
  } },
  // A detective's notebook, bound down the left
  notes: { fill: "#fffaf0", trim(b, w, h) {
    rules(b, w, h, 46, 24, "#9c5e5044", 40);
    b.fill(`M-4 -4L25 -4L24 ${h + 4}L-4 ${h + 4}Z`, P.leafDark);
    b.ink(`M25 -4L24 ${h + 4}`, 3.4, { tip: 0.9, again: 0 });
    for (let y = 18; y < h - 10; y += 30) b.ink(`M7 ${y}L16 ${y + 1}`, 3.6, { color: P.mustard, tip: 0.8, again: 0 });
  } },
  // The book on the hotel's front desk
  ledger: { fill: "#f7ecd2", trim(b, w, h) {
    rules(b, w, h, 44, 25, "#4a79b44d");
    b.ink(`M31 -4L30 ${h + 4}`, 2.2, { color: P.red, tip: 0.9, again: 0 });
    b.ink(`M36 -4L35 ${h + 4}`, 1.6, { color: P.red, tip: 0.9, again: 0 });
  } },
  // The front page
  news: { fill: "#f3efe6", trim(b, w, h) {
    b.ink(`M14 41C${w * 0.4} 40 ${w * 0.7} 42 ${w - 14} 41`, 4, { tip: 0.8, again: 0 });
    b.ink(`M14 47C${w * 0.4} 46 ${w * 0.7} 48 ${w - 14} 47`, 1.6, { tip: 0.8, again: 0 });
    b.ink(`M14 ${h - 9}C${w * 0.4} ${h - 10} ${w * 0.7} ${h - 8} ${w - 14} ${h - 9}`, 1.6, { tip: 0.8, again: 0 });
  } },
  // A clapperboard's stripes over a page of the script
  script: { fill: "#fffaf0", trim(b, w) {
    b.fill(`M-4 -4L${w + 4} -4L${w + 4} 19L-4 20Z`, "#0b090c", { streaks: false });
    for (let x = -10; x < w; x += 46) b.fill(`M${x + 12} -5L${x + 34} -5L${x + 22} 20L${x} 20Z`, P.cream, { streaks: false });
  } },
};
// Slips an answer can be on
const tape = (b, w) => b.at(w / 2, 2, -0.05, () => { b.fill("M-34 -10L34 -11L35 9L-35 8Z", "#f3c15fe0", { streaks: false }); b.ink("M-34 -10L-35 8M34 -11L35 9", 2, { color: "#9c5e50", tip: 0.7, again: 0 }); });
export const SLIPS = {
  plain: { fill: "#ffffff" },
  // What somebody said, taped up next to the others
  taped: { fill: "#ffffff", over: tape },
  // The side of a cardboard box
  carton: { fill: "#deb083", trim(b, w, h) { b.fill(`M${w * 0.42} -4L${w * 0.58} -4L${w * 0.58} ${h + 4}L${w * 0.42} ${h + 4}Z`, "#9c5e5038", { streaks: false }); } },
  // Fortune cards, each with its own picture at the top
  fate: { fill: "#fff4e4", trim(b, w, h, i) {
    b.ink(`M8 9L${w - 8} 8L${w - 9} ${h - 8}L9 ${h - 9}Z`, 2.4, { color: P.plumMid, tip: 0.9, again: 0 });
    b.at(w / 2, 42, 0, () => [moon, star, sun][i % 3](b));
  } },
};
function moon({ fill, ink }) { const d = "M6 -24C-20 -22 -26 10 -4 20C7 25 18 19 23 10C6 12 -7 -6 6 -24Z"; fill(d, P.blue, { streaks: false }); ink(d, 4, { tip: 0.7, again: 0 }); }
function star({ fill, ink }) { const d = "M0 -25L7 -8L25 -7L11 4L16 22L0 12L-16 22L-11 4L-25 -7L-7 -8Z"; fill(d, P.mustard, { streaks: false }); ink(d, 4, { tip: 0.7, again: 0 }); }
function sun({ ink, dot }) { dot(0, 0, 15, 15, "#0b090c"); dot(0, 0, 11.5, 11.5, P.coral); let d = ""; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; d += `M${Math.cos(a) * 19} ${Math.sin(a) * 19}L${Math.cos(a) * 26} ${Math.sin(a) * 26}`; } ink(d, 4.4, { tip: 0.7, again: 0 }); }
