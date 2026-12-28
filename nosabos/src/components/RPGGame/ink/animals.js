import { INK, mix } from "./pen.js";
import { blush, brow, cheer, mouth, sparkle } from "./faces.js";

// Sheilfer, Jiraiya and Neko: real animals, soft bodies, big reactions.
const fur = {
  hamster: {
    top: ["#d3d0ee", "#aaa6d0", "#7f7ab0", "#4d4675"],
    belly: ["#ffffff", "#fff3f4", "#e2cbe2"],
    pink: ["#ffd9d6", "#ffa9a4", "#dd7684"],
    blush: "#ff8465",
  },
  frog: {
    skin: ["#a6e65f", "#5cc04a", "#2f8f4d", "#1b6a48"],
    belly: ["#ffffff", "#fbfff0", "#b4dfb4"],
    blush: "#f53a5e",
  },
  cat: {
    coat: ["#ffffff", "#fffaf4", "#f5cfd3"],
    patch: ["#ffd09a", "#f6a35c", "#d6713f"],
    pink: "#ff6f74",
    red: ["#ff8a78", "#e8344a", "#a81f4a"],
    gold: ["#fff3a8", "#ffcb3d", "#d98a2b"],
  },
};

// Round, wet, nearly black: the animals' eyes from the stickers.
export function bead(k, x, y, rx, ry, m, { glint = "#6f6aa6", wide = 1 } = {}) {
  const { dot, flick, clip, ellipse, fill } = k;
  if (m.happy) {
    flick([x - rx * 1.35, y + 0.75, x, y - ry * 1.55, x + rx * 1.35, y + 0.75], 1, INK, 0.5);
    return;
  }
  if (m.blink > 0.55) {
    flick([x - rx * 1.25, y + 0.1, x, y + 1.5, x + rx * 1.25, y + 0.1], 0.85, INK, 0.5);
    return;
  }
  const h = ry * (1 - m.blink * 0.7);
  const px = x + m.look * 0.45;
  dot(px, y, rx * wide, h, INK);
  clip(ellipse(px, y, rx * wide, h), () => {
    dot(px, y + h * 0.95, rx * 0.95, h * 0.62, glint);
    fill(`M${px - rx} ${y + h * 0.62} Q${px} ${y + h * 0.2} ${px + rx} ${y + h * 0.62} L${px + rx} ${y + h * 0.4} Q${px} ${y - h * 0.05} ${px - rx} ${y + h * 0.4}Z`, INK);
  });
  dot(px - rx * 0.32 * k.sun, y - h * 0.4, rx * 0.4 * wide, h * 0.34, "#ffffff");
  dot(px + rx * 0.4 * k.sun, y + h * 0.36, rx * 0.17, h * 0.13, "#ffffff");
}

// The little "w" of a muzzle, opening into a laugh below it.
export function muzzle(k, x, y, open, size = 1) {
  const { flick } = k;
  if (open > 0.14) mouth(k, x, y + 0.55, open * 0.9, { wide: size, tongue: "#ff7f7c" });
  for (const s of [-1, 1]) flick([x, y, x + s * 0.75 * size, y + 1.1, x + s * 1.75 * size, y + 0.1], 0.5, INK, 0.35);
}

// A raised arm with the pads showing.
function paw(k, bend, tones, pads, width = 3.4, skin = tones[1]) {
  const [sx, sy, cx, cy, x, y] = bend;
  const turn = Math.atan2(x - cx, cy - y);
  k.cel(k.tube(bend, width * 0.95, width), tones, { dx: 0.9, dy: 0.2, rim: 0.3, w: 0.56 });
  // The limb grows out of the body: no ink across the shoulder.
  k.dot(sx - 0.5, sy + 0.1, width * 0.62, width * 0.62, skin);
  k.at(x, y, turn, () => {
    k.together([k.ball(0, -0.2, 2.25, 2.1), k.ball(-1.35, -1.8, 0.95, 1), k.ball(0, -2.35, 0.95, 1.05), k.ball(1.35, -1.8, 0.95, 1)], tones, { dx: 0.8, dy: 0.4, rim: 0.3, w: 0.56 });
    k.fill("M0 1.2 C-1.9 .1 -1.3 -1.3 -.45 -.95 Q-.1 -.85 0 -.5 Q.1 -.85 .45 -.95 C1.3 -1.3 1.9 .1 0 1.2Z", pads);
    for (const [px, py] of [[-1.3, -1.95], [0, -2.5], [1.3, -1.95]]) k.dot(px, py, 0.42, 0.5, pads);
  });
}

function hamster(k, dir, m) {
  const { cel, flick, fill, dot, at, ellipse, tube } = k;
  const { top, belly, pink, blush: rosy } = fur.hamster;
  const back = dir === "up";
  const side = dir === "left";
  const u = side ? -1 : back ? 0 : m.turn * 0.4;
  const c = u * 2.7;
  dot(0, 0.1, 9.4, 1.9, "#1d143340");
  const step = (s) => Math.max(0, m.stride * s) * 1.7;
  for (const s of [-1, 1])
    at(s * 4.9 + u * 1.2, 0.9 - step(s), 0, () => {
      cel("M-2.9 0 Q-3.2 -2.6 0 -2.6 Q3.2 -2.6 2.9 0 Q0 .7 -2.9 0Z", pink, { dx: 0.6, dy: 0.4, w: 0.54 });
      if (!back) for (const x of [-1, 0.9]) flick([x, -0.9, x, -0.2, x, 0.2], 0.4, INK, 0.2);
    });
  at(0, 0, m.stride * 0.07 + m.lean * 0.02, () => {
    k.ctx.scale(1 + m.squash * 0.5, 1 - m.squash * 0.5);
    if (side) cel(ellipse(10.2, -4.2, 1.6, 1.6), belly, { dx: 0.4, dy: 0.4, w: 0.5 });
    for (const s of [-1, 1])
      at(s * 7.5 + u * 0.9, -23.6 - (s > 0 ? m.twitch * 0.5 : 0), s * 0.42, () => {
        cel(ellipse(0, 0, 3.35, 3.45), [top[0], top[1], top[2]], { dx: 0.9, dy: 0.7 });
        if (!back) cel(ellipse(0.1 * s, 0.6, 2, 2.35), [top[3], top[3], "#372f5e"], { w: 0, rim: 0, dx: 0.6 });
      });
    const body = side
      ? "M-1 -25.2 C5 -25.2 8.4 -22.6 9.5 -18.4 C10.6 -14.6 10.4 -12.2 10 -10.6 C11.4 -8 11.7 -4.2 10.2 -1.9 C8.6 .3 4 .4 0 .4 C-4 .4 -8.2 .2 -9.6 -2.2 C-10.9 -4.8 -10.2 -8 -9 -10.2 C-10.9 -11.2 -11.6 -13.2 -10.8 -15.4 C-10.2 -17 -9.5 -17.6 -9.2 -19.4 C-8.2 -23 -6 -25.2 -1 -25.2Z"
      : "M0 -25.2 C6 -25.2 8.7 -22.6 9.7 -18.5 C11.2 -15 10.9 -12.2 9.8 -10.5 C11.4 -8 11.6 -4.4 10.2 -2 C8.6 .3 4 .4 0 .4 C-4 .4 -8.6 .3 -10.2 -2 C-11.6 -4.4 -11.4 -8 -9.8 -10.5 C-10.9 -12.2 -11.2 -15 -9.7 -18.5 C-8.7 -22.6 -6 -25.2 0 -25.2Z";
    cel(body, back ? top : belly, {
      dx: 1.7,
      dy: 0.9,
      draw: () => {
        if (back) {
          fill("M-13 -9 Q0 -5.5 13 -9 V-6.4 Q0 -3 -13 -6.4Z", top[2]);
          for (const x of [-3.6, 0, 3.6]) flick([x * 0.9, -25.4, x * 1.15, -20, x * 1.1, x ? -13.4 : -9.6], 1.6, top[3], 0.35);
          return;
        }
        const mask = `M-14 -28 H14 V-13.4 Q${10 + c * 0.3} -11.6 ${7 + c} -13.6 Q${4.6 + c} -15.6 ${3.1 + c} -18 Q${1.6 + c} -20.2 ${c} -20.2 Q${-1.6 + c} -20.2 ${-3.1 + c} -18 Q${-4.6 + c} -15.6 ${-7 + c} -13.6 Q${-10 + c * 0.3} -11.6 -14 -13.4Z`;
        fill(mask, top[1]);
        k.clip(new Path2D(mask), () => {
          fill("M6.2 -28 Q9.4 -20 7.4 -10 H14 V-28Z", top[2]);
          flick([-7.9, -17, -7.2, -22.6, -2.8, -24.3], 1.3, top[0], 0.45);
          for (const [x, len] of [[-3.4, 3.2], [0, 4.4], [3.4, 3.2]]) flick([x + c * 0.4, -25.6, x + c * 0.7, -23, x * 0.86 + c * 0.8, -25.2 + len], 1.7, top[3], 0.25);
        });
        // Chin shadow settles the head on the body.
        fill(`M-13 -10.6 Q${c} -5.6 13 -10.6 Q${c} -7.6 -13 -10.6Z`, belly[2]);
      },
    });
    if (back) {
      cel(ellipse(0, -3.4, 1.9, 1.8), belly, { dx: 0.5, dy: 0.5, w: 0.54 });
      return;
    }
    for (const s of [-1, 1]) {
      const away = s === Math.sign(u);
      k.dot(c * 1.05 + s * (away ? 5.9 : 7.3), -12.2, away ? 1.5 : 1.85, 1.1, rosy);
      bead(k, c + s * (away ? 3.9 : 4.5), -15.5, 1.55, 1.95, m, { wide: away ? 0.85 : 1 });
      brow(k, c + s * 4.4, -18.9 - m.mouth * 0.5, s, -0.35, top[3]);
    }
    fill(`M${c * 1.25 - 0.85} -13.9 Q${c * 1.25} -14.5 ${c * 1.25 + 0.85} -13.9 Q${c * 1.25 + 0.5} -12.9 ${c * 1.25} -12.8 Q${c * 1.25 - 0.5} -12.9 ${c * 1.25 - 0.85} -13.9Z`, INK);
    muzzle(k, c * 1.25, -12.5, m.mouth, 0.85);
    const w = m.wave;
    const reach = Math.sin(m.beat * 0.4) * 0.3;
    const folded = (s, y) => {
      k.cel(tube([s * 6.2 + u, -9.7, s * 5.4 + u, -7.7, s * 3.4 + c * 0.5, y], 2.7, 2.2), belly, { dx: 0.6, dy: 0.5, w: 0.54 });
      dot(s * 6.5 + u, -10, 1.75, 1.35, belly[1]);
      k.cel(ellipse(s * 3 + c * 0.5, y, 1.35, 1.2), pink, { dx: 0.4, dy: 0.4, rim: 0.2, w: 0.5 });
    };
    folded(-1, -7.7 + reach);
    if (w > 0.3) paw(k, mix([6.4, -8, 9, -8.6, 7, -8], [6.8, -8.4, 11.6, -9.2, 11.6 + m.swing * 0.6, -14.6], w), belly, pink[1], 3.2);
    else folded(1, -7.7 - reach);
  });
  if (!back) cheer(k, -9.8, -27.6, -1, m.wave, m.beat);
}

function frog(k, dir, m) {
  const { cel, flick, fill, dot, at, ellipse, tube, together } = k;
  const { skin, belly, blush: rosy } = fur.frog;
  const back = dir === "up";
  const side = dir === "left";
  const u = side ? -1 : back ? 0 : m.turn * 0.4;
  const c = u * 2.6;
  const hop = m.walking ? Math.abs(m.stride) : 0;
  const air = hop * 4.6;
  dot(0, 0.1, 10.6 - air * 0.5, 2 - air * 0.1, "#1d143340");
  at(0, -air, side ? -hop * 0.1 : 0, () => {
    const stretch = hop * 0.09 - m.squash * 0.5;
    k.ctx.scale(1 - stretch * 0.7, 1 + stretch);
    // Folded back legs.
    for (const s of [-1, 1]) {
      if (side && s < 0) continue;
      at(s * (8.6 - hop) + (side ? 0.4 : 0), 0, s * hop * 0.3, () => {
        cel("M-4 .2 C-5.6 -4.4 -3 -8.2 .4 -8 C4 -7.8 5 -3.6 3.8 0Z", skin, { dx: 1, dy: 0.6 });
        cel("M-3.4 .4 Q-3 -1.7 .4 -1.7 Q4.8 -1.6 5.4 .3 Q1 1 -3.4 .4Z", skin, { dx: 0.7, dy: 0.4, w: 0.54 });
      }, s, 1);
    }
    const eyes = [-1, 1].map((s) => [s * 6.2 + c * 0.62, -20.2]);
    together(
      [
        side
          ? "M-10 -14.4 C-11 -11.6 -9.4 -10.6 -9.4 -7 C-9.6 -3 -8.4 0 -5.6 0 H7 Q9.6 0 10.6 -1.8 C12 -5.4 11.4 -11.4 8.8 -16 C6.6 -20.4 -8 -20.6 -10 -14.4Z"
          : "M-9.6 -15.6 C-12 -10.6 -12.2 -5 -10.6 -1.8 Q-9.6 0 -7 0 H7 Q9.6 0 10.6 -1.8 C12.2 -5 12 -10.6 9.6 -15.6 C7.4 -20 -7.4 -20 -9.6 -15.6Z",
        ...eyes.map(([x, y]) => k.ball(x, y, 4.15, 4.2)),
      ],
      skin,
      {
        dx: 1.6,
        dy: 0.9,
        rim: 0.5,
        draw: () => {
          if (back) {
            fill("M-13 -4.6 Q0 -.6 13 -4.6 V2 H-13Z", skin[2]);
            for (const [x, y, r] of [[-4, -12.6, 1.7], [3.4, -14.4, 1.3], [1, -9.2, 2], [6.2, -8.6, 1.2], [-6.6, -7.4, 1.2]]) dot(x, y, r, r * 0.72, skin[2]);
            flick([-7.4, -13, -5.6, -17, -1, -17.3], 1, skin[0], 0.5);
            return;
          }
          dot(c, -4.2, 6.9, 7, belly[2]);
          k.clip(ellipse(c, -4.2, 6.9, 7), () => dot(c - 1 * k.sun, -5.6, 6.9, 7, belly[1]));
          flick([-5.6 + c, -17.6, 0 + c, -19, 4.6 + c, -17.7], 0.7, skin[0], 0.5);
          for (const [x, y, r] of [[8.2, -9.6, 0.9], [9.2, -7, 0.6], [-9, -8.6, 0.8]]) dot(x, y, r, r * 0.75, skin[2]);
        },
      },
    );
    if (back) return;
    eyes.forEach(([x, y], i) => {
      const s = i ? 1 : -1;
      const ex = x + c * 0.36;
      if (m.happy || m.blink > 0.55) {
        bead(k, ex, y, 2, 2.5, m);
        return;
      }
      const gx = ex + m.look * 0.5;
      dot(gx, y + 0.1, 2.85, 3 * (1 - m.blink * 0.7), "#08261f");
      k.clip(ellipse(gx, y + 0.1, 2.85, 3 * (1 - m.blink * 0.7)), () => dot(gx, y + 3.1, 2.4, 1.7, "#1f7a58"));
      at(gx - 0.9 * k.sun, y - 1.25, -0.5 * k.sun, () => dot(0, 0, 1.15, 0.62, "#ffffff"));
      dot(gx + 1.1 * k.sun, y + 1.1, 0.4, 0.4, "#ffffff");
      // The two floating brows from the stickers.
      flick([x - s * 0.9, y - 5.9, x + s * 0.9, y - 7.3, x + s * 2.4, y - 5.5], 0.95, skin[3], 0.55);
    });
    for (const s of [-1, 1]) dot(c * 1.1 + s * (s === Math.sign(u) ? 6.2 : 7.7), -13.9, 1.75, 1.05, rosy);
    muzzle(k, c * 1.2, -14.6, m.mouth, 0.95);
    const w = m.wave;
    const front = (s) => {
      const x = s * 5.3 + c * 0.9;
      cel(tube([s * 6.4 + c * 0.6, -8.4, s * 6.6 + c * 0.7, -4, x, -1], 2.9, 2.6), skin, { dx: 0.8, dy: 0.2, rim: 0.3, w: 0.56 });
      dot(s * 6.4 + c * 0.6, -8.7, 1.95, 1.3, skin[1]);
      at(x, 0, 0, () => cel("M-2.8 .3 Q-3 -1.8 0 -1.9 Q3 -1.8 2.8 .3 L1.6 -.2 L.9 .6 L0 -.1 L-.9 .6 L-1.6 -.2Z", skin, { dx: 0.5, dy: 0.4, rim: 0.3, w: 0.52 }));
    };
    front(-1);
    if (w < 0.3) front(1);
    else {
      const up = mix([6.6, -8, 8, -4, 6, -2], [7.6, -8, 12, -9.4, 11.4 + m.swing * 0.6, -14.4], w);
      cel(tube(up, 3, 2.7), skin, { dx: 0.8, dy: 0.2, rim: 0.3, w: 0.56 });
      dot(up[0] - 0.6, up[1], 1.9, 1.9, skin[1]);
      at(up[4], up[5], m.swing * 0.12, () => together([k.ball(0, -0.6, 1.8), k.ball(-1.9, -2.3, 0.95, 1), k.ball(0, -3.1, 0.95, 1.05), k.ball(1.9, -2.3, 0.95, 1)], skin, { dx: 0.6, dy: 0.4, rim: 0.3, w: 0.52 }));
    }
  });
  if (!back) cheer(k, 10, -27.4 - air, 1, m.wave, m.beat);
}

function cat(k, dir, m) {
  const { cel, flick, fill, dot, at, ellipse, tube, clip } = k;
  const { coat, patch, pink, red, gold } = fur.cat;
  const back = dir === "up";
  const side = dir === "left";
  const u = side ? -1 : back ? 0 : m.turn * 0.4;
  const c = u * 2.8;
  dot(0, 0.1, 8.8, 1.8, "#1d143340");
  const wag = Math.sin(m.beat * 0.55) * 0.9 + m.sway;
  const tailX = side ? 7 : 5.4;
  const tail = () => {
    cel(tube([tailX, -2.6, tailX + 7.4, -2.4, tailX + 5 + wag * 0.6, -9.6], 3, 2.7), patch, { dx: 0.8, dy: 0.4 });
    const tip = [tailX + 5 + wag * 0.6, -9.6];
    at(tip[0], tip[1], -0.3 + wag * 0.1, () => cel("M-1.45 .6 Q-1.6 -3 .3 -3.6 Q1.9 -2.4 1.45 .6 L.5 -.2 L-.3 .7Z", coat, { dx: 0.5, dy: 0.2, w: 0.54 }));
  };
  if (!back) tail();
  const stepping = m.walking;
  const foot = (x, s, tones) => {
    const lift = stepping ? Math.max(0, m.stride * s) * 1.8 : 0;
    const slide = side && stepping ? -m.stride * s * 1.6 : 0;
    at(x + slide, -lift, 0, () => {
      cel("M-2.3 .2 Q-2.7 -3.4 -1.7 -5.2 H1.7 Q2.7 -3.4 2.3 .2Z", tones, { dx: 0.6, dy: 0.3, w: 0.54 });
      if (!back) dot(0, -5.4, 2.3, 1, tones[1]);
      if (!back) for (const t of [-0.75, 0.75]) flick([t, -1.2, t, -0.4, t, 0.1], 0.42, INK, 0.2);
    });
  };
  if (side) {
    foot(5.6, 1, coat);
    foot(-1.8, 1, coat);
  }
  at(0, m.bob * 0.5, 0, () =>
    cel(
      side
        ? "M-4.6 -11.4 C-6.4 -8 -6.4 -3 -5 -1 Q-3.6 .2 0 .2 H5 C9.4 .2 9.6 -5.6 6.8 -8.8 Q5.4 -10.6 4 -11.6Z"
        : "M-4.8 -11.6 C-7.6 -8 -8.4 -3.4 -7.2 -1.2 Q-6.2 .2 -4 .2 H4 Q6.2 .2 7.2 -1.2 C8.4 -3.4 7.6 -8 4.8 -11.6Z",
      coat,
      {
        dx: 1.3,
        draw: () => {
          fill(side ? "M1.4 -12 Q2 -7.4 6 -5.8 Q9 -5 10 -7 V-13Z" : "M2.4 -12 Q2.6 -7.8 5.6 -6.4 Q8 -5.6 9 -7 V-13Z", patch[1]);
          fill("M-9 -12.4H9V-9.4Q0 -7 -9 -9.4Z", coat[2]);
        },
      },
    ),
  );
  if (side) {
    foot(3.2, -1, coat);
    foot(-4, -1, coat);
  } else {
    foot(-2.7, 1, coat);
    if (m.wave < 0.3 || back) foot(2.7, -1, back ? coat : patch);
  }
  if (back) tail();
  at(u * 1.2, -18 + m.bob + m.nod, m.tilt * 1.3 + (side ? -0.03 : 0), () => {
    // Collar sits between head and body.
    if (!back) {
      cel("M-5.8 6.6 Q0 10.2 5.8 6.6 L6 8.6 Q0 12.2 -6 8.6Z", red, { dx: 0.8, dy: 0.4, rim: 0.3, w: 0.54 });
      cel(ellipse(c * 0.6, 10.6, 1.6, 1.6), gold, { dx: 0.5, dy: 0.5, rim: 0.3, w: 0.5 });
      flick([c * 0.6 - 1.2, 10.7, c * 0.6, 11, c * 0.6 + 1.2, 10.7], 0.4, INK, 0.5);
    }
    const ear = (s) => {
      const tones = s < 0 ? patch : coat;
      at(s * 6.8 + u * 0.6, -6.6, s * (0.16 + (s > 0 ? m.twitch * 0.12 : 0)), () => {
        cel("M-3.6 2.4 L-3 -4.6 Q-2.6 -6.2 -1.2 -5.2 L4 .6Z", tones, { dx: 0.7 * s, dy: 0.2 });
        if (!back) {
          fill("M-1.9 .8 L-1.7 -3 L1.6 1Z", s < 0 ? patch[2] : "#ffb3b4");
          flick([-1.5, -3.6, -1.7, -1.4, -0.6, 1], 0.75, INK, 0.35);
        }
      }, -s, 1);
    };
    ear(-1);
    ear(1);
    cel(
      side
        ? "M-.4 -8.8 C6.4 -8.8 10 -5 10 .2 C10 5.8 5.8 8.8 -.4 8.8 C-6 8.8 -11 7 -11.4 3 C-11.5 1.4 -10.3 .6 -10.4 -1.4 C-10 -5.8 -6.6 -8.8 -.4 -8.8Z"
        : "M0 -8.8 C6.4 -8.8 10.2 -5.4 10.6 -.4 C11.8 5 6.6 8.8 0 8.8 C-6.6 8.8 -11.8 5 -10.6 -.4 C-10.2 -5.4 -6.4 -8.8 0 -8.8Z",
      coat,
      {
        dx: 1.6,
        dy: 1.1,
        draw: () => {
          const spot = back
            ? "M-13 -12 H1.6 Q3 -5 .4 -.6 Q-3 4 -13 3.4Z"
            : `M-13 -12 H${1 + c * 0.6} Q${2.4 + c * 0.6} -6 ${-0.4 + c * 0.7} -2.8 Q${-2 + c * 0.7} 2 ${-6.4 + c * 0.5} 2.6 Q-10 2.8 -13 1Z`;
          fill(spot, patch[1]);
          clip(new Path2D(spot), () => {
            flick([-9, -2, -8, -6.6, -3.4, -8], 1.2, patch[0], 0.45);
            for (const x of [-1.6, -4.2]) flick([x + c * 0.4, -9.4, x + c * 0.5 - 0.3, -7, x + c * 0.5 - 1, -5], 1, patch[2], 0.25);
          });
        },
      },
    );
    if (back) return;
    for (const s of [-1, 1]) {
      const away = s === Math.sign(u);
      blush(k, c * 1.1 + s * (away ? 5.9 : 7.1), 3.6, "#ff9f98", true, away ? 0.75 : 0.95);
      bead(k, c + s * (away ? 3.8 : 4.5), 0.4, 1.7, 2.15, m, { glint: s < 0 ? "#8a4a34" : "#7b5a86", wide: away ? 0.85 : 1 });
      const wx = c * 0.7 + s * (away ? 8.3 : 9);
      for (const dy of [2.6, 4.4]) flick([wx, dy, wx + s * 1.8, dy - 0.5, wx + s * 3.4, dy - 0.2 + (dy - 3.4) * 0.4], 0.4, INK, 0.3);
    }
    fill(`M${c * 1.25 - 0.75} 2.2 Q${c * 1.25} 1.7 ${c * 1.25 + 0.75} 2.2 Q${c * 1.25 + 0.4} 3 ${c * 1.25} 3.1 Q${c * 1.25 - 0.4} 3 ${c * 1.25 - 0.75} 2.2Z`, pink);
    muzzle(k, c * 1.25, 3.4, m.mouth, 0.9);
  });
  if (back) return;
  if (m.wave > 0.3) paw(k, mix([4, -7, 6, -4, 5, -3], [5, -7.4, 10.4, -8, 11.2 + m.swing * 0.5, -14], m.wave), patch, pink, 3.6);
  if (m.happy) sparkle(k, -12.6, -27, 2.4 * m.wave);
  cheer(k, 9.6, -29, 1, m.wave, m.beat);
}

const painters = { hamster, frog, cat };
export function drawAnimal(k, name, dir, m) {
  (painters[name] ?? hamster)(k, dir, m);
}
