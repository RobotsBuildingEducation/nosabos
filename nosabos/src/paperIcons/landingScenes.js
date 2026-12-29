import { INK, P } from "../components/RPGGame/paper/brush";
import { cut, disc, oval, rect } from "../components/RPGGame/paper/cuts";

// The landing page's four pictures, in the paper of the Game Review.
const quiet = { streaks: false }, soft = { again: 0, tip: 0.6 };
const PAGE = "#fffaf0", EDGE = "#ecd3ad", SHINE = "#dcebc0", GOLD = "#dfa64a", BRONZE = "#b37a3c";
// Small things lie close to what they are on
const low = { shade: 0.32 };
const write = (b, d, color, w = 3.4) => b.ink(d, w, { ...soft, color });

const HEART = "M158 237C142 225 62 170 50 130C38 91 58 56 94 53C121 50 142 67 158 86C175 66 196 50 223 54C258 58 277 90 267 127C256 167 175 227 158 237Z";
const INNER = "M158 212C140 200 80 157 70 125C60 97 73 77 97 75C121 73 139 90 158 112C177 90 196 74 219 78C243 82 257 102 249 128C238 158 176 202 158 212Z";
export const heart = {
  w: 320, h: 280,
  draw(b, piece) {
    piece(() => b.at(13, 13, 0, () => cut(b, HEART, P.leafDark, 6)));
    piece(() => cut(b, HEART, P.leafDeep, 6.5));
    piece(() => {
      cut(b, INNER, P.leaf, 5.4);
      write(b, "M82 122C78 104 86 91 101 88", SHINE, 7);
      write(b, "M112 88C117 89 121 91 125 94", SHINE, 6);
      write(b, "M218 91C229 93 236 100 238 110", SHINE, 6);
      write(b, "M70 128L83 129M249 128L236 129M110 176L118 167M206 176L198 167", INK, 4);
    });
    for (const [x, y, r] of [[98, 108, 0.3], [217, 108, -0.5], [113, 150, 1], [203, 141, 0.1], [158, 186, -0.2]]) {
      piece(() => { b.at(x, y, r, () => { disc(b, 0, 0, 8, 8, P.mustard, 4); b.ink("M-4.4 -0.4L4 -0.4", 3, { tip: 1, from: 0, to: 0, again: 0 }); }); }, low);
    }
  },
};

function school(b, piece, x, y, roof, flag) {
  const at = (paint, options) => piece(() => b.at(x, y, 0, paint, 1.03), options);
  at(() => {
    b.fill(rect(-49, -31, 98, 31), PAGE, quiet);
    b.ink("M-49 -31L-49 0L49 0L49 -31", 3.6, soft);
    cut(b, "M-55 -29L-48 -43L48 -43L55 -29Z", roof, 3.8);
    for (const u of [-43, -31, 24, 36]) { b.fill(rect(u, -23, 8, 13), P.blue, quiet); b.ink(`M${u} -23L${u + 8} -23L${u + 8} -10L${u} -10L${u} -23`, 2.4, soft); }
  });
  at(() => {
    b.ink("M0 -62L0 -88", 3.6, soft);
    cut(b, "M1 -88C8 -92 13 -84 23 -88L22 -75C13 -72 8 -79 1 -75Z", flag, 3);
    b.fill("M-19 0L-19 -44L0 -60L19 -44L19 0Z", P.cream, quiet);
    b.ink("M-19 -42L-19 0L19 0L19 -42", 3.6, soft);
    b.fill(rect(-9, -25, 18, 25), P.mustard, quiet); b.ink("M-9 0L-9 -25L9 -25L9 0M0 -25L0 0", 2.8, soft);
  });
  at(() => cut(b, "M-28 -40L0 -67L28 -40L21 -34L0 -54L-21 -34Z", roof, 3.8), low);
  at(() => { disc(b, 0, -38, 7, 7, PAGE, 3); b.ink("M0 -42L0 -38L3.4 -37", 2.2, soft); }, { shade: 0 });
}
export const schools = {
  w: 320, h: 280,
  draw(b, piece) {
    // Five equals: every one is tied to its neighbours, and two across.
    const thread = (d) => piece(() => b.limb(d, 3.6, P.mustard, 2.5), { shade: 0 });
    thread("M160 100C108 84 78 98 64 162C56 206 70 238 99 264");
    thread("M160 100C212 84 242 98 256 162C264 206 250 238 221 264");
    thread("M99 263C136 273 184 273 221 263M160 100C156 150 130 210 99 264M64 162C116 152 176 190 221 264");
    school(b, piece, 160, 97, P.coral, P.mustard);
    school(b, piece, 62, 160, P.leafDeep, P.coral);
    school(b, piece, 258, 160, P.mustard, P.blue);
    school(b, piece, 99, 260, P.blue, P.pink);
    school(b, piece, 221, 260, P.coral, P.leaf);
    for (const [x, y] of [[160, 101], [62, 164], [258, 164], [99, 264], [221, 264]]) piece(() => disc(b, x, y, 6.4, 6.4, P.pink, 3.4), low);
  },
};

function wheel(b, piece, x, y, k = 1) {
  piece(() => b.at(x, y, 0, () => {
    cut(b, "M-9 -27C-22 -26 -27 -12 -27 2C-27 17 -20 29 -8 30L6 28L6 -26Z", P.night, 4.6);
    disc(b, 4, 1, 21, 28, P.plum, 4.6);
    disc(b, 5, 1, 12, 17, P.stone, 3.8);
    b.fill(oval(5, 1, 4, 5.4), INK, quiet);
    write(b, "M-20 -12L-15 -10M-23 0L-17 1M-20 13L-15 12", P.stoneDeep, 3);
  }, k));
}
export const robot = {
  w: 320, h: 280,
  draw(b, piece) {
    // Drawn on a page a little too big for it
    b.ctx.translate(8, 1); b.ctx.scale(1.02, 1.02);
    const wire = (d, color) => piece(() => b.limb(d, 3.6, color, 2.4), { shade: 0.5 });
    // Its plan, on a pad beside it
    piece(() => cut(b, "M25 187L92 172L123 243L53 262Z", P.leafDeep, 5));
    piece(() => {
      cut(b, "M20 180L87 166L118 236L48 254Z", PAGE, 4.8);
      write(b, "M45 200L77 193L87 214L56 221L45 200M53 198L50 189L68 185L72 194", P.deep, 3.2);
      b.ink("M61 224C56 222 58 214 64 215C70 217 69 226 61 224M88 218C83 216 85 208 91 209C97 211 96 220 88 218", 3.2, { ...soft, color: P.deep });
      write(b, "M59 238L96 229M31 192L35 203M27 196L31 190L38 193", P.coral, 3.2);
      for (let i = 0; i < 6; i++) b.ink(`M${29 + i * 10.5} ${184 - i * 2.3}L${26 + i * 10.5} ${173 - i * 2.3}`, 3, soft);
    });
    wheel(b, piece, 141, 192, 0.84);
    wheel(b, piece, 180, 226);
    wheel(b, piece, 266, 208);
    // The deck
    piece(() => {
      cut(b, "M126 172L162 205L286 178L286 191L162 219L126 184Z", GOLD, 4.8);
      cut(b, "M126 172L244 150L286 178L162 206Z", P.mustard, 4.8);
      write(b, "M142 174L166 194M186 193L268 176", "#fbe0a6", 3.4);
    });
    piece(() => { for (const [x, y] of [[156, 176], [179, 187], [246, 170]]) cut(b, `M${x} ${y - 16}L${x + 8} ${y - 18}L${x + 8} ${y + 3}L${x} ${y + 5}Z`, P.stone, 3); });
    piece(() => {
      cut(b, "M142 147L228 130L264 156L178 176Z", P.leafDeep, 4.8);
      write(b, "M154 148L166 156M238 152L247 158M196 166L222 160", P.leaf, 3.2);
      cut(b, "M182 150L208 144L222 154L195 161Z", P.night, 3.6);
      cut(b, "M158 145L167 143L173 148L164 150Z", P.mustard, 2.8); cut(b, "M226 141L235 139L242 144L233 147Z", P.coral, 2.8);
      b.ink("M185 147L182 142M194 145L191 140M203 143L200 138M202 162L206 167M211 160L215 165", 3, soft);
    });
    wire("M226 128C262 112 284 124 276 139C269 150 248 146 246 141", P.coral);
    piece(() => cut(b, "M192 136L192 112L206 109L208 134Z", P.stone, 3.8));
    wire("M168 108C130 112 122 78 138 56C146 45 150 40 151 28", P.mustard);
    wire("M168 112C142 118 134 84 147 64C156 50 158 40 157 28", P.coral);
    piece(() => cut(b, "M147 30L161 30L160 18L148 18Z", P.cream, 3.8));
    // Its head: top, side and face
    piece(() => {
      cut(b, "M158 78L234 65L256 80L180 95Z", P.pale, 4.8);
      cut(b, "M158 78L180 95L180 135L158 117Z", P.deep, 4.8);
      cut(b, "M180 95L256 80L256 119L180 135Z", P.blue, 4.8);
    });
    for (const [x, y] of [[199, 112], [236, 104]]) piece(() => {
      disc(b, x, y, 14, 15, PAGE, 4.4); b.fill(oval(x + 1, y + 1, 7.6, 8.8), INK, quiet); b.fill(oval(x + 3.6, y - 2.6, 2.6, 2.9), PAGE, quiet);
    }, low);
  },
};

export const coinBook = {
  w: 480, h: 360,
  draw(b, piece) {
    const thread = (d) => piece(() => b.limb(d, 4, P.sky, 2.8), { shade: 0 });
    thread("M50 166C28 104 98 50 196 52C304 52 392 66 430 180C452 256 384 320 270 326C160 328 78 276 50 166");
    thread("M50 166C132 162 134 78 196 52M196 52C216 118 372 120 430 180");
    // Cover, a block of leaves, and the two open pages
    piece(() => { cut(b, "M76 188L234 230L386 184L397 286L238 341L72 296Z", P.red, 6.4); write(b, "M88 298L236 336L382 286", P.coral, 5); });
    piece(() => { cut(b, "M88 184L234 228L376 180L384 272L236 324L84 280Z", EDGE, 5.4); write(b, "M92 270L236 313L376 264M92 277L236 319", GOLD, 3); });
    piece(() => {
      cut(b, "M92 172C142 166 192 184 235 212L237 306C190 280 142 264 88 264Z", PAGE, 5.6);
      write(b, "M108 190C126 190 142 194 156 199M106 201C132 201 152 206 170 213", P.coral, 5);
      write(b, "M116 218L104 224L114 234M160 228L171 239L160 244M143 222L130 240", P.deep, 5);
      write(b, "M104 250C132 252 160 260 186 271M198 238L203 244L213 236M199 258L204 264L214 257", P.leafDeep, 4.4);
    });
    piece(() => {
      cut(b, "M235 212C276 184 330 164 372 170L377 258C330 258 284 280 237 306Z", PAGE, 5.6);
      write(b, "M254 222C272 211 288 203 304 197M255 234C280 219 304 208 326 201", P.coral, 5);
      write(b, "M256 254C272 245 284 239 296 234M257 270C274 260 288 254 302 249M258 286C270 279 280 274 290 270", P.stoneDeep, 4);
      b.ink("M236 212L237 306", 5, soft);
    });
    piece(() => { cut(b, "M344 166C338 194 338 222 341 252L329 245L320 257C314 224 314 194 322 168Z", P.leafDeep, 4.6); write(b, "M331 176C327 196 326 216 328 234", P.leaf, 4); });
    piece(() => {
      const n = 11, spots = Array.from({ length: n * 2 }, (_, i) => { const a = (i * Math.PI) / n, r = i % 2 ? 17.5 : 23; return `${(302 + Math.cos(a) * r).toFixed(1)} ${(272 + Math.sin(a) * r).toFixed(1)}`; });
      cut(b, `M${spots.join("L")}Z`, P.mustard, 4.2); b.fill(oval(302, 272, 12, 12), PAGE, quiet); b.ink("M296 272L301 278L310 266", 4, soft);
    }, low);
    // The coin: its edge, its face and the sign on it. It leans to the right, as
    // the sign itself does.
    const tilt = (paint, options) => piece(() => b.at(304, 104, 0.2, paint), options);
    tilt(() => { disc(b, 12, 8, 66, 72, BRONZE, 6.4); for (let i = -3; i < 8; i++) { const a = i * 0.24 + 0.1; b.ink(`M${(Math.cos(a) * 67).toFixed(1)} ${(Math.sin(a) * 73).toFixed(1)}l9 6`, 3.4, soft); } });
    tilt(() => disc(b, 0, 0, 66, 72, P.mustard, 6.4));
    tilt(() => { b.fill(oval(0, 0, 50, 56), "#ee9f45", quiet); b.ink("M0 -56C28 -56 50 -31 50 0C50 31 28 56 0 56C-28 56 -50 31 -50 0C-50 -31 -28 -56 0 -56", 4, soft); }, { shade: 0 });
    // Cut out rather than drawn in one thick line, so that its curves stay round
    tilt(() => {
      const sign = "M-23 -33L5 -33C19 -33 26 -26 26 -16C26 -9 23 -4 17 -1C25 2 30 8 30 16C30 27 21 33 7 33L-23 33C-30 33 -30 22 -23 22L-18 22L-18 -22L-23 -22C-30 -22 -30 -33 -23 -33Z";
      const bars = "M-7 -42L-7 -29M8 -42L8 -29M-7 29L-7 42M8 29L8 42";
      const plain = { tip: 1, from: 0, to: 0, again: 0, wobble: 0, rough: 0.12 }, white = { ...plain, color: "#ffffff" };
      b.ink(bars, 17.5, plain); b.ink(sign, 8.4, plain);
      b.ink(bars, 9.5, white); b.fill(sign, "#ffffff", quiet);
      b.fill("M-7 -22L4 -22C11 -22 15 -19 15 -14C15 -9 11 -6 4 -6L-7 -6ZM-7 6L5 6C14 6 19 9 19 14C19 19 14 22 5 22L-7 22Z", INK, quiet);
      b.fill("M-3 -18L4 -18C8 -18 11 -17 11 -14C11 -11 8 -10 4 -10L-3 -10ZM-3 10L5 10C11 10 15 11 15 14C15 17 11 18 5 18L-3 18Z", "#ee9f45", quiet);
    }, { shade: 0 });
    for (const [x, y] of [[50, 166], [196, 52], [430, 180]]) piece(() => { disc(b, x, y, 11, 11, P.cream, 4.6); b.fill(oval(x, y, 4.6), P.coral, quiet); }, low);
  },
};
