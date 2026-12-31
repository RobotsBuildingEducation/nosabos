import { INK, P } from "../components/RPGGame/paper/brush";
import { cut, disc, oval, rect } from "../components/RPGGame/paper/cuts";

// The notebook of "Our Recommendation". The pencil is a sheet of its own, so it
// can write the last line; both are drawn on the same 480 × 248 page.
const quiet = { streaks: false }, soft = { again: 0, tip: 0.6 };
const PAGE = "#fffaf0", EDGE = "#ecd3ad", TEAL = "#4ba7a0", TEAL_DEEP = "#3a8f8a", LINE = "#d8c3b0";
const write = (b, d, color, w = 4.4) => b.ink(d, w, { ...soft, color });
const round = (x, y, w, h, r) => `M${x + r} ${y}L${x + w - r} ${y}Q${x + w} ${y} ${x + w} ${y + r}L${x + w} ${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}L${x + r} ${y + h}Q${x} ${y + h} ${x} ${y + h - r}L${x} ${y + r}Q${x} ${y} ${x + r} ${y}Z`;
const lean = (b, paint) => b.at(240, 128, -0.052, () => { b.ctx.translate(-240, -128); paint(); });

export const notebook = {
  w: 480, h: 248,
  draw(b, all) {
    const piece = (paint, options) => all(() => lean(b, paint), options);
    piece(() => cut(b, "M206 200L222 200L222 243L214 235L206 243Z", P.coral, 4.4));
    // Tabs, then the cover with its thick lower edge
    for (const [y, color] of [[56, P.pink], [84, P.mustard], [112, P.blue]]) piece(() => cut(b, round(370, y, 46, 21, 6), color, 4.2));
    piece(() => cut(b, round(82, 40, 314, 180, 15), TEAL_DEEP, 5.6), { shade: 0.35 });
    piece(() => cut(b, round(82, 30, 314, 180, 15), TEAL, 5.6), { shade: 0.35 });
    for (const x of [94, 244]) piece(() => cut(b, round(x, 44, 140, 158, 7), EDGE, 4.6), { shade: 0.4 });
    piece(() => {
      cut(b, round(94, 38, 140, 157, 7), PAGE, 4.8);
      write(b, "M111 44L111 190", P.pink, 2.6);
      write(b, "M121 62L182 62", TEAL, 8);
      b.fill(rect(140, 94, 58, 16), "#fbe08c", quiet);
      write(b, "M121 84L212 84M121 102L202 102M121 120L208 120M144 146L206 146M144 171L192 171", LINE, 5);
      for (const y of [138, 163]) { b.fill(rect(119, y, 16, 16), "#ffffff", quiet); b.ink(`M119 ${y}L135 ${y}L135 ${y + 16}L119 ${y + 16}L119 ${y - 1}`, 3.4, soft); }
      b.ink("M122 145L127 151L138 136", 4.4, { ...soft, color: P.leafDeep });
    });
    piece(() => {
      cut(b, round(244, 38, 140, 157, 7), PAGE, 4.8);
      write(b, "M260 116L364 116M260 134L340 134M262 154L354 154", LINE, 5);
      b.ink(oval(286, 153, 25, 10), 3.6, { ...soft, color: P.pink });
    });
    piece(() => {
      cut(b, "M264 60C264 52 268 49 276 49L316 49C324 49 328 53 328 60L328 81C328 89 324 92 316 92L290 92L275 104L277 92C268 92 264 88 264 81Z", P.sky, 4.4);
      // Written by hand: strokes that overshoot, thin out and never quite match
      const pen = { tip: 0.4, from: 0.18, to: 0.3, again: 0, rough: 1.4 };
      b.ink("M273 84C278 76 282 66 286 55", 4.8, pen);
      b.ink("M285 57C288 65 291 74 295 85", 5.2, pen);
      b.ink("M274 77C281 74 288 73 297 72", 4, pen);
      b.ink("M314 68C308 64 301 69 302 76C303 83 310 82 313 75C314 72 315 69 315 66C314 73 315 82 321 79", 4.6, pen);
    }, { shade: 0.4 });
    for (let i = 0; i < 8; i++) piece(() => {
      const y = 52 + i * 18.6;
      b.fill(oval(228, y + 1, 3.4), INK, quiet); b.fill(oval(250, y + 1, 3.4), INK, quiet);
      b.limb(`M228 ${y}C230 ${y - 7} 248 ${y - 7} 250 ${y}`, 3.6, P.stone, 2.2);
    }, { shade: 0.3 });
  },
};

// Its tip rests where the line ends
export const pencil = {
  w: 480, h: 248,
  draw(b, piece) {
    piece(() => lean(b, () => b.at(332, 177, -0.63, () => {
      cut(b, "M0 0L22 -10L22 10Z", "#f3cfa0", 4.2);
      b.fill("M0 0L10 -4.6L10 4.6Z", INK, quiet);
      cut(b, "M22 -10L98 -10L98 10L22 10Z", P.mustard, 4.4);
      b.fill("M24 3L96 3L96 8L24 8Z", "#e3af52", quiet);
      cut(b, "M98 -10L110 -10L110 10L98 10Z", P.stone, 4);
      cut(b, "M110 -10C126 -11 127 11 110 10Z", P.pink, 4.2);
      disc(b, 104, 0, 1.6, 1.6, INK, 0);
    })));
  },
};
