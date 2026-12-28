import { INK, mix } from "./pen.js";
import { blush, brow, cheer, eye, mouth, sparkle } from "./faces.js";

// Feet at the origin, heads around y -22. Everyone is built from the same
// joints; hair, clothes and temperament make the person.
const CREAM = "#fff6e6";
const yachiru = {
  hair: ["#a8dcff", "#5a9df0", "#3a68cc", "#28449a"],
  streak: "#ff9fd6",
  skin: ["#ffe6d8", "#ffcab4", "#f39a8b"],
  look: { line: "#b0565f", lid: "#ffcab4" },
  iris: ["#221a4a", "#e0559f", "#ffb0dc"],
  blush: "#ff8a7c",
  cloth: ["#ffd3e8", "#ff94c6", "#de5f9e", "#a93c7e"],
  skirt: ["#fffdf6", "#f4e6f4", "#c3a7d6", "#8d6cae"],
  sock: ["#ffffff", "#f7eef8", "#c9b4dc"],
  shoe: ["#c886d8", "#8c4ba6", "#5c2f7c"],
};
const yoruichi = {
  hair: ["#a878dc", "#5d3b8c", "#3c2466", "#291748"],
  streak: "#d79bff",
  skin: ["#e9a273", "#c87b50", "#96503f"],
  look: { line: "#6b2c33", lid: "#c87b50" },
  iris: ["#2a1140", "#a65be0", "#e9b0ff"],
  blush: "#e0573f",
  cloth: ["#b99cff", "#7a50d0", "#4c2f98", "#331e6c"],
  skirt: ["#6a5590", "#3b2b5e", "#251a42", "#1d1433"],
  sock: ["#6b5794", "#43316a", "#2b1e4a"],
  shoe: ["#f0a06a", "#bd6440", "#7e3a37"],
  phone: ["#f3d3ff", "#c98cf0", "#9355c4"],
};

function hand(k, x, y, turn, skin, open) {
  k.at(x, y, turn, () => {
    if (!open) {
      k.cel(k.ellipse(0, 0.6, 1.3, 1.45), skin, { dx: 0.5, dy: 0.4, rim: 0.2, w: 0.5 });
      return;
    }
    const finger = (fx, fy, tip, tipY) => k.tube([fx, fy, (fx + tip) / 2, (fy + tipY) / 2, tip, tipY], 1.25, 1.05);
    const round = k.ball;
    k.together(
      [
        k.ball(0, -1.5, 1.95),
        finger(-1.2, -2.2, -1.75, -4.4), round(-1.75, -4.4, 0.58),
        finger(-0.35, -2.6, -0.5, -5.2), round(-0.5, -5.2, 0.6),
        finger(0.6, -2.5, 0.8, -4.95), round(0.8, -4.95, 0.58),
        finger(1.4, -1.9, 2.05, -4), round(2.05, -4, 0.52),
        finger(-1.3, -1, -2.75, -2.1), round(-2.75, -2.1, 0.6),
      ],
      skin,
      { dx: 0.5, dy: 0.4, rim: 0.2, w: 0.5 },
    );
    k.flick([-0.9, -0.9, 0.2, -0.1, 1.1, -1], 0.34, skin[2], 0.5);
  });
}

// A sleeve with its cuff, then the hand that comes out of it.
function arm(k, bend, look, { waving = false, turn = 0, from = 2.5, to = 3.3, soft = false } = {}) {
  const [, , cx, cy, x, y] = bend;
  const angle = Math.atan2(y - cy, x - cx) - Math.PI / 2;
  if (waving) hand(k, x, y, turn, look.skin, true);
  else hand(k, x + Math.sin(-angle) * 0.4, y + Math.cos(angle) * 0.4, angle, look.skin, false);
  k.cel(k.tube(bend, from, to), look.cloth, { dx: 0.8, dy: 0.5, rim: 0.3, w: 0.56 });
  if (soft) k.dot(bend[0] - Math.sign(bend[0]) * 0.2, bend[1], from * 0.54, from * 0.56, look.cloth[1]);
  k.at(x, y, angle, () => k.cel(k.round(-to / 2 - 0.12, -1, to + 0.24, 1.3, 0.5), look.cuff ?? look.cloth, { dx: 0.7, dy: 0.2, rim: 0.2, w: 0.44 }));
}

function shoe(k, x, y, turn, look, side) {
  k.at(x, y, turn, () => {
    const sole = side
      ? "M-1.5 -3 H1.6 Q1.9 -2 2 -.6 Q1.9 0 1.2 0 H-3 Q-4 -.05 -3.8 -1.1 Q-3.4 -2.1 -1.6 -2.3Z"
      : "M-1.65 -3 H1.65 L1.95 -1.8 Q2.5 -.9 2.2 -.3 Q2 0 1.4 0 H-1.4 Q-2 0 -2.2 -.3 Q-2.5 -.9 -1.95 -1.9Z";
    k.cel(sole, look.shoe, {
      dx: 0.8,
      dy: 0.5,
      rim: 0.3,
      w: 0.54,
      draw: () => k.fill("M-5 -.62H5V1H-5Z", look.shoe[2]),
    });
    k.flick(side ? [-1.5, -2.5, 0, -2.1, 1.6, -2.55] : [-1.6, -2.5, 0, -2, 1.6, -2.5], 0.44, look.shoe[0], 0.5);
  });
}

function legs(k, m, look, side) {
  const hipY = -8.4;
  if (side) {
    for (const near of [false, true]) {
      const phase = m.phase + (near ? 0 : Math.PI);
      const go = m.walking ? 1 : 0;
      const x = go ? -Math.sin(phase) * 3.4 : near ? 1.7 : -1.5;
      const lift = go * Math.max(0, Math.cos(phase)) * 2.3;
      const hip = near ? 1.2 : -0.9;
      const knee = hip + (x - hip) * 0.4 - lift * 0.75;
      const tone = near ? look.sock : [look.sock[1], look.sock[2], look.sock[2]];
      k.cel(k.tube([hip, hipY, knee, -4.6 - lift * 0.4, x + 0.1, -2.3 - lift], 2.7, 2.35), tone, { dx: 0.7, dy: 0.2, rim: 0.25, w: 0.54 });
      shoe(k, x, -lift, go * (Math.sin(phase) * 0.3 + lift * 0.07), near ? look : { shoe: [look.shoe[1], look.shoe[2], look.shoe[2]] }, true);
    }
    return;
  }
  for (const s of [-1, 1]) {
    const lift = Math.max(0, m.stride * s) * 2;
    const x = s * 2.35 + (m.walking ? 0 : s * 0.15);
    k.cel(k.tube([s * 2.1, hipY, x, -5, x, -2.4 - lift], 2.8, 2.45), look.sock, { dx: 0.7, dy: 0.2, rim: 0.25, w: 0.54 });
    shoe(k, x, -lift, s * (m.walking ? 0.04 : 0.1), look, false);
  }
}

// ── Heads. `u` turns the face: 0 front, -1 three quarters to the left. ──
function skull(k, u, look, fringe) {
  const c = u * 1.5;
  const face = `M-7.5 -3 C-7.9 1 ${-7.4 + c * 0.35} 3.7 ${-5 + c * 0.7} 5.7 Q${-2.6 + c} 7.35 ${c} 7.35 Q${2.6 + c} 7.35 ${5 + c * 0.7} 5.7 C${7.4 + c * 0.35} 3.7 7.9 1 7.5 -3 Q6 -8.4 0 -8.4 Q-6 -8.4 -7.5 -3Z`;
  k.cel(face, look.skin, {
    dx: 0.7,
    dy: 0.5,
    rim: 0.2,
    // The fringe throws its own shape onto the forehead.
    draw: () => k.moved(0.55 * k.sun, 1.25, () => k.fill(fringe, look.skin[2])),
  });
}

function features(k, m, u, look, { lid = 0, wink = false, fang = false, tilt = 0 }) {
  const x = u * 2.7;
  const far = 1 - Math.abs(u) * 0.2;
  const gap = 3.65 - Math.abs(u) * 0.35;
  for (const s of [-1, 1]) {
    const away = s === Math.sign(u);
    const ex = x + s * gap * (away ? 0.92 : 1);
    blush(k, x + s * (away ? 4.5 : 5.2), 4.45, look.blush, true, away ? 0.75 : 0.95);
    eye(k, ex, 1.45, s, look.look, {
      iris: look.iris,
      blink: m.blink,
      happy: m.happy && (!wink || s > 0),
      wide: (away ? far : 1) * 0.98,
      lid,
      glance: m.look,
    });
  }
  k.flick([u * 3.9 - 0.25, 3.15, u * 3.9, 3.45, u * 3.9 + 0.3, 3.2], 0.32, look.look.line, 0.5);
  mouth(k, u * 3.15, 5.1, m.mouth, { fang, wide: 1 - Math.abs(u) * 0.1 });
  return () => {
    for (const s of [-1, 1]) brow(k, x + s * (gap + 0.1), -2.7 - m.mouth * 0.5, s, tilt);
  };
}

function yachiruHair(k, m, u, back) {
  const { cel, flick, at, ellipse, fill, dot } = k;
  const h = yachiru.hair;
  const s = m.sway;
  const bun = (x, y, side) =>
    at(x, y + m.bounce * 0.5, side * (0.3 + s * 0.03), () => {
      cel(ellipse(0, 0, 3.35, 3.1), h, { dx: 1.2, dy: 1 });
      flick([-2.4 * k.sun, -0.6, -1.2 * k.sun, -2.4, 0.8 * k.sun, -2.1], 0.6, h[0], 0.4);
      flick([2.6, 0.9, 0.6, 2.2, -1.4, 0.7], 0.5, h[3], 0.5);
    });
  const ribbon = (x, y, side) =>
    at(x, y, side * 0.35, () => {
      cel("M0 0 L-2.5 -1.5 Q-3.2 .1 -2.4 1.5Z M0 0 L2.5 -1.5 Q3.2 .1 2.4 1.5Z", yachiru.cloth, { dx: 0.4, dy: 0.4, rim: 0.2, w: 0.44 });
      cel(ellipse(0, 0, 0.8, 0.85), yachiru.cloth, { dx: 0.3, dy: 0.3, rim: 0.15, w: 0.4 });
    });
  const lock = (side, near) => {
    const t = s * 0.55 * side + m.drag * 0.5;
    const d = `M${7 + near} -2.6 C9.6 .6 9.9 4.4 ${9 + t * 0.4} 7.4 Q${8.7 + t} 9.8 ${11.2 + t} 11 Q${7.6 + t} 12 ${6.7 + t * 0.6} 8.6 C6.2 5.6 7.6 1.4 ${7 + near} -2.6Z`;
    at(0, 0, 0, () => {
      cel(d, h, { dx: 0.9 * side, dy: 0.3, rim: 0.35 });
      flick([8.3, 0.8, 8.8, 4.4, 7.9 + t * 0.4, 8.4], 0.42, h[2], 0.5);
    }, side, 1);
  };
  return {
    behind() {
      if (!back) {
        cel(`M-8.2 -4 C-9.9 2.6 -9 6.4 ${-7 - s * 0.2} 8.6 L-4.6 7.7 L-2.8 9 L0 8 L2.8 9 L4.6 7.7 L${7 - s * 0.2} 8.6 C9 6.4 9.9 2.6 8.2 -4Z`, [h[2], h[3], h[3]], { rim: 0 });
        bun(-6.5 + u * 1.4, -8.3, -1);
        bun(6.6 + u * 1.4, -8.3, 1);
      }
    },
    fringe: `M${-8.8 + u * 0.2} .6 C-9.9 -5.8 -6.1 -10.4 0 -10.4 C6.1 -10.4 9.9 -5.8 ${8.8 + u * 0.2} .6 L7.3 -.9 L${7 + u} -3 L6.4 -1.4 Q${4.6 + u} -1.6 ${3.4 + u * 2.4} -2.5 C${2.5 + u * 2.4} -3.6 ${3.7 + u * 2.4} -6.6 ${1.8 + u * 2.4} -7 Q${0.4 + u * 2.4} -7.1 ${u * 2.4} -5.7 Q${-0.4 + u * 2.4} -7.1 ${-1.8 + u * 2.4} -7 C${-3.7 + u * 2.4} -6.6 ${-2.5 + u * 2.4} -3.6 ${-3.4 + u * 2.4} -2.4 Q${-4.6 + u} -1.4 ${-6.4 + u * 0.5} -1.2 L${-7.1 + u * 0.4} -2.9 L-7.3 -.8Z`,
    front() {
      if (back) {
        bun(-6.4, -8.4, -1);
        bun(6.4, -8.4, 1);
        cel(`M-8.7 -2 C-9.4 -7 -6 -10.5 0 -10.5 C6 -10.5 9.4 -7 8.7 -2 C9.4 2.6 9.2 6 ${8.2 + s * 0.3} 9.6 L6 8.2 L4.6 10.3 L2.2 8.6 L0 10.5 L-2.4 8.6 L-4.6 10.3 L-6 8.2 L${-8.2 + s * 0.3} 9.6 C-9.2 6 -9.4 2.6 -8.7 -2Z`, h, {
          dx: 1.6,
          draw: () => {
            fill("M-9 3.5 Q0 7.4 9 3.5 V12 H-9Z", h[2]);
            for (const x of [-5.4, -2, 2.2, 5.6]) flick([x * 0.35, -6.5, x * 1.05, -1, x, 7.6], 0.5, h[3], 0.55);
            flick([-7.4, -3.3, 0, -5.4, 7.4, -3.3], 0.95, h[0], 0.4);
            flick([-6.4, -1.7, -3, -2.9, -0.4, -2.9], 0.5, yachiru.streak, 0.4);
          },
        });
        ribbon(-5.6, -6.6, -1);
        ribbon(5.6, -6.6, 1);
        return;
      }
      lock(-1, u * 0.3);
      lock(1, -u * 0.3);
      cel(this.fringe, h, {
        dx: 1.3,
        dy: 0.3,
        rim: 0.5,
        draw: () => {
          const c = u * 2.4;
          fill(`M${3.4 + c} -2.5 C${2.5 + c} -3.6 ${3.7 + c} -6.6 ${1.8 + c} -7 L${2.6 + c} -8 Q${5 + c * 0.6} -6.4 ${4.4 + c * 0.6} -1Z M-9 2 L-7 -4.4 L-6 .4Z`, h[2]);
          flick([c * 0.4, -10.4, -4.4, -8.4, -4.9 + c * 0.4, -1.6], 0.62, h[3], 0.6);
          flick([c * 0.4 + 0.8, -10.4, 5, -8.2, 5.4 + c * 0.4, -1.8], 0.62, h[3], 0.6);
          flick([-8, -4.6, -6.6, -8.4, -3, -9.4], 0.85, h[0], 0.45);
          flick([-7.9, -3.2, -5.6, -5, -3.2, -4.8], 0.62, yachiru.streak, 0.5);
          flick([4, -4.7, 6.2, -5, 8, -3.5], 0.62, yachiru.streak, 0.5);
          dot(2.7 + c * 0.4, -5.6, 0.42, 0.34, yachiru.streak);
        },
      });
      ribbon(-7.3 + u, -5.4, -1);
      ribbon(7.3 + u * 0.4, -5.4, 1);
    },
  };
}

function yoruichiHair(k, m, u, back) {
  const { cel, flick, at, ellipse, fill, line } = k;
  const h = yoruichi.hair;
  const p = yoruichi.phone;
  const s = m.sway;
  const d = m.drag;
  const c = u * 2.2;
  const antenna = () =>
    at(0.4 + u, -9.4, s * 0.06 + m.bounce * 0.05, () => {
      cel("M-1.9 1 C-1.9 -2.2 -.2 -4.8 3.9 -5.6 C2.3 -3.9 2.9 -1.8 1.9 1Z", h, { dx: 0.8, dy: 0.2 });
      flick([-0.7, 0, -0.4, -2.6, 1.7, -4.2], 0.5, h[0], 0.5);
    });
  const phones = () => {
    const band = `M${-8.9 + u * 0.4} .4 C-9.6 -7.6 -5.4 -11.5 ${u * 0.6} -11.5 C5.4 -11.5 9.6 -7.6 ${8.9 + u * 0.4} .4`;
    line(band, INK, 2.75);
    line(band, p[1], 1.6);
    k.moved(-0.25 * k.sun, -0.3, () => line(band, p[0], 0.5));
    for (const side of [-1, 1]) {
      at(5.3 * side + u * 0.8, -9.9, side * 0.42, () => {
        cel("M-2.3 1.4 Q-1.7 -2.6 0 -4.7 Q1.8 -2.6 2.3 1.4Z", [p[1], p[1], p[2]], { dx: 0.7, dy: 0 });
        fill("M-1 .9 Q-.7 -1.4 0 -2.7 Q.8 -1.4 1 .9Z", "#5a2a86");
      });
      const near = side !== Math.sign(u) || !u;
      if (!near && Math.abs(u) > 0.6) continue;
      at(side * 9 + u * (side > 0 ? 1.6 : 0.4), 1.1, 0, () => {
        cel(ellipse(0, 0, 2.15 + Math.abs(u) * 0.7, 3.35), p, { dx: 0.9, dy: 0.7 });
        cel(ellipse(0.1 * side, 0.1, 1.05 + Math.abs(u) * 0.5, 1.9), [p[2], p[2], "#6c3a9c"], { dx: 0.4, dy: 0.3, rim: 0.25, w: 0.34 });
      });
    }
  };
  return {
    behind() {
      if (back) return;
      cel(
        `M-8.4 -4 C-10.6 3 -10 8.6 ${-11.6 + s * 0.7 + d} 13.4 Q${-8.8 + d} 13 ${-7.7 + d} 11.6 Q${-7.4 + s * 0.4 + d} 14.4 ${-5.2 + s * 0.5 + d} 15.6 Q-4.4 12.8 -3 11.6 H3.4 Q4.4 13.6 ${5.4 + s * 0.5 + d} 15.9 Q${7.6 + d} 14 ${7.8 + d} 11.8 Q${9 + d} 13.4 ${11.9 + s * 0.7 + d} 13.6 C10.2 8.8 10.7 3 8.4 -4Z`,
        [h[1], h[2], h[3]],
        {
          dx: 1.5,
          draw: () => {
            flick([8.6, 0, 9.4, 6, 8.2 + d, 12], 0.6, h[1], 0.5);
            flick([-8.4, 1, -9.2, 7, -9.6 + d, 12], 0.6, h[1], 0.5);
          },
        },
      );
      antenna();
    },
    fringe: `M-8.7 2.4 C-9.8 -5.3 -6.3 -10.2 0 -10.2 C6.3 -10.2 9.8 -5.3 8.7 2.4 L7.5 -.7 L6.6 1.2 C5.4 -.6 ${4.9 + c * 0.5} -2 ${4.7 + c * 0.5} -3.7 L${4.2 + c * 0.7} -.2 C${2.4 + c} -1.4 ${1.7 + c} -3 ${1.6 + c} -5 L${0.9 + c} 1.5 C${-1 + c} -.6 ${-1.6 + c} -2.4 ${-1.7 + c} -4.4 L${-2.7 + c} -.5 C${-4.2 + c * 0.6} -1.8 -4.7 -2.7 -4.9 -3.9 L-6.4 1 L-7.3 -.8Z`,
    front() {
      if (back) {
        antenna();
        cel(
          `M-8.8 -2 C-9.6 -7 -6.2 -10.4 0 -10.4 C6.2 -10.4 9.6 -7 8.8 -2 C10.4 4 9.8 9 ${11.8 + s * 0.7} 13.6 Q9.4 13.8 8.2 12.4 Q8 15 ${6 + s * 0.6} 16.6 Q4 15.2 3.4 13.2 Q2 16 ${0.2 + s * 0.6} 17.4 Q-2 15.4 -2.8 13 Q-4 15.4 ${-6 + s * 0.6} 16.4 Q-8 14.6 -8 12.4 Q-9.6 13.8 ${-11.8 + s * 0.7} 13.4 C-9.8 9 -10.4 4 -8.8 -2Z`,
          h,
          {
            dx: 1.8,
            draw: () => {
              fill("M-12 7 Q0 11.4 12 7 V20 H-12Z", h[2]);
              for (const x of [-7.4, -3.6, 0.4, 4, 7.6]) flick([x * 0.35, -7, x * 1.1, 0, x * 1.05, 13], 0.55, h[3], 0.55);
              flick([-7.8, -1.8, 0, -4, 7.8, -1.8], 1.05, h[0], 0.4);
              flick([-6.8, 0.2, -3.6, -1, -1, -1], 0.5, yoruichi.streak, 0.4);
            },
          },
        );
        phones();
        return;
      }
      cel(this.fringe, h, {
        dx: 1.2,
        dy: 0.2,
        rim: 0.5,
        draw: () => {
          fill(`M${0.9 + c} 1.5 L${1.6 + c} -5 L${0.2 + c} -5.4 Q${0.5 + c} -1.6 ${0.9 + c} 1.5Z M6.6 1.2 L4.7 -3.7 L7 -5 L9 2Z M${4.2 + c * 0.7} -.2 L${4.7 + c * 0.5} -3.7 L${3.5 + c * 0.6} -4.6Z`, h[2]);
          flick([0.6 + u, -10.2, -3.2, -7.6, -4.4, -3], 0.6, h[3], 0.6);
          flick([1.2 + u, -10.2, 3.6, -7.2, 4.6 + c * 0.5, -3], 0.6, h[3], 0.6);
          flick([-8.3, -3.6, -6.9, -8, -3.2, -8.9], 0.9, h[0], 0.45);
          flick([-7.9, -2.4, -5.4, -4.6, -2.6 + c * 0.4, -4.3], 0.6, yoruichi.streak, 0.5);
          flick([2.6 + c * 0.4, -5.2, 5, -5.2, 7.6, -3], 0.6, yoruichi.streak, 0.5);
        },
      });
      // Temple locks fall in front of the shoulder.
      for (const side of [-1, 1]) {
        const t = s * 0.4 * side;
        at(0, 0, 0, () => cel(`M7.5 -.8 C9 2 8.9 5.4 ${8.3 + t} 8.8 Q${7 + t} 7.8 ${6.8 + t * 0.6} 5.8 C6.6 3.6 7.5 1.8 7.5 -.8Z`, h, { dx: 0.7 * side, dy: 0.2, rim: 0.3 }), side, 1);
      }
      phones();
    },
  };
}

function yachiruBody(k, m, side, back) {
  const { cel, flick, fill, line, dot } = k;
  const { cloth, skirt } = yachiru;
  const flare = m.stride * 0.5 + m.sway * 0.25;
  cel(
    side
      ? `M-4.3 -9 Q-6 -6.4 ${-7 + flare} -4.3 Q-.4 -2.7 ${6.6 + flare} -4.5 Q5.4 -6.6 4.2 -9Z`
      : `M-4.8 -9 Q-6 -6.6 ${-7.3 + flare} -4.4 Q0 -2.7 ${7.3 + flare} -4.4 Q6 -6.6 4.8 -9Z`,
    skirt,
    {
      dx: 1.2,
      dy: 0.2,
      draw: () => {
        fill("M-8 -10H8V-7.2Q0 -5.6 -8 -7.2Z", skirt[2]);
        for (const x of [-4.3, -1.5, 1.5, 4.3]) fill(`M${x} -8 L${x * 1.35 + flare - 0.5} -2 h1.5Z`, skirt[2]);
        line(`M${-7.6 + flare} -5.3 Q0 -3.5 ${7.6 + flare} -5.3`, cloth[1], 0.7);
      },
    },
  );
  cel(
    side
      ? "M-2.6 -16.6 Q-4.9 -15.2 -4.8 -12 L-5.3 -7.6 Q0 -5.9 5 -7.4 Q5.5 -11.4 4.2 -15 Q3.2 -16.6 1.4 -16.9Z"
      : "M-3.4 -16.6 Q-5.4 -15.8 -5.2 -12 L-5.8 -7.5 Q0 -5.9 5.8 -7.5 L5.2 -12 Q5.4 -15.8 3.4 -16.6Z",
    cloth,
    {
      dx: 1.3,
      draw: () => {
        fill("M-8 -18H8V-14.4Q0 -11.6 -8 -14.4Z", cloth[2]);
        fill("M-8 -8.7Q0 -7.1 8 -8.7V-4H-8Z", cloth[2]);
        flick([-5.8, -8.9, 0, -7.2, 5.8, -8.9], 0.42, cloth[3], 0.5);
        if (back) return;
        const x = side ? -1.6 : 0;
        k.paint(`M${x - 3} -8.4 L${x - 2.1} -10.9 H${x + 2.1} L${x + 3} -8.4`, null, cloth[3], 0.4);
        // A little star, the way she'd pick a hoodie.
        fill(`M${x} -13.6l.5 1 1.1 .2 -.8 .8 .2 1.1 -1 -.5 -1 .5 .2 -1.1 -.8 -.8 1.1 -.2Z`, "#ffe27a");
      },
    },
  );
  // Hood resting on the shoulders, with its cords.
  if (back) {
    cel("M-5 -16.4 Q-5.6 -12.2 0 -10.6 Q5.6 -12.2 5 -16.4Z", cloth, { dx: 1, draw: () => fill("M-3.4 -17 Q-3 -13.6 0 -12.6 Q3 -13.6 3.4 -17Z", cloth[3]) });
    return;
  }
  const x = side ? -1.2 : 0;
  cel(`M${x - 5.2} -15.4 Q${x - 3.6} -17.6 ${x} -17.4 Q${x + 3.6} -17.6 ${x + 5.4} -15.4 Q${x + 3.4} -13.5 ${x} -14.4 Q${x - 3.4} -13.5 ${x - 5.2} -15.4Z`, cloth, { dx: 0.8, w: 0.54 });
  for (const s of [-1, 1]) {
    line(`M${x + s * 1.3} -14.5 q${s * 0.3} 1.2 ${s * 0.1 + m.sway * 0.15} 2.4`, INK, 0.85);
    line(`M${x + s * 1.3} -14.5 q${s * 0.3} 1.2 ${s * 0.1 + m.sway * 0.15} 2.4`, CREAM, 0.42);
    dot(x + s * 1.45 + m.sway * 0.15, -12, 0.4, 0.4, CREAM);
  }
}

function yoruichiBody(k, m, side, back) {
  const { cel, fill, line } = k;
  const { cloth, skirt, phone } = yoruichi;
  const flare = m.stride * 0.6 + m.sway * 0.35;
  // Shorts, then a dark top under an open bomber jacket.
  cel(side ? "M-3.7 -9 L-4 -5.4 Q0 -4.5 3.9 -5.4 L3.6 -9Z" : "M-4.2 -9 L-4.7 -5.4 L-.4 -4.9 L0 -6 L.4 -4.9 L4.7 -5.4 L4.2 -9Z", skirt, { dx: 0.9 });
  if (!back) {
    const x = side ? -1.5 : 0;
    cel(`M${x - 3} -16.4 H${x + 3} L${x + 3.3} -8 H${x - 3.3}Z`, skirt, { dx: 1, draw: () => fill("M-8 -18H8V-14.2Q0 -12 -8 -14.2Z", skirt[2]) });
    k.box(x - 3.4, -9.3, 6.8, 1.3, 0.3, "#c98cf0", INK, 0.44);
    k.box(x - 0.9, -9.6, 1.8, 1.8, 0.4, "#ffd34f", INK, 0.4);
    // Crescent pendant.
    line(`M${x - 1.5} -15 L${x} -12.6 L${x + 1.5} -15`, "#ffd34f", 0.3);
    fill(`M${x + 0.6} -12.9 a.95 .95 0 1 0 0 1.7 a.7 .8 0 1 1 0 -1.7Z`, "#ffd34f");
  }
  const jacket = back
    ? `M-3.6 -16.6 Q-5.7 -15.6 -5.5 -12 L${-6.3 + flare * 0.4} -7.8 Q0 -6.4 ${6.3 + flare * 0.4} -7.8 L5.5 -12 Q5.7 -15.6 3.6 -16.6Z`
    : side
      ? `M-3 -16.6 L-3.9 -13 L-3.7 -7.9 L${-5.7 + flare} -7.6 Q-6 -12 -4.7 -15 Q-4 -16.4 -3 -16.6Z M.4 -16.8 Q3.6 -16.6 4.6 -14.6 Q5.8 -11.4 ${5.7 + flare} -7.4 Q3.4 -6.6 1.3 -7.4 L1.7 -12Z`
      : `M-3 -16.7 L-2.4 -12 L-2.9 -7.5 Q-4.6 -7 ${-6.5 + flare} -7.7 L-5.5 -12 Q-5.7 -15.8 -3 -16.7Z M3 -16.7 L2.4 -12 L2.9 -7.5 Q4.6 -7 ${6.5 + flare} -7.7 L5.5 -12 Q5.7 -15.8 3 -16.7Z`;
  cel(jacket, cloth, {
    dx: 1,
    draw: () => {
      fill("M-9 -18H9V-14.6Q0 -12 -9 -14.6Z", cloth[2]);
      fill("M-9 -9.1Q0 -7.8 9 -9.1V-5H-9Z", cloth[3]);
      if (!back) return;
      // Moon patch on the back.
      k.dot(0, -11, 2, 2, phone[1]);
      k.dot(0.8, -11.4, 1.7, 1.7, cloth[1]);
    },
  });
  if (!back) {
    const x = side ? -1.4 : 0;
    for (const s of [-1, 1]) k.cel(`M${x + s * 0.7} -16.9 L${x + s * 3.9} -16.6 L${x + s * 3.1} -13.4Z`, phone, { dx: 0.4, dy: 0.3, rim: 0.2, w: 0.44 });
  }
}

export function drawPerson(k, name, dir, m) {
  const { ctx, dot } = k;
  const girl = name === "yachiru";
  const look = girl ? yachiru : yoruichi;
  const side = dir === "left";
  const back = dir === "up";
  const u = side ? -1 : back ? 0 : m.turn * 0.42;
  dot(0, 0.1, 7, 1.7, "#1d143340");
  legs(k, m, look, side);

  ctx.save();
  ctx.translate(m.lean * 0.4, m.bob - 1.5);
  const dress = girl ? yachiruBody : yoruichiBody;
  const swing = m.stride * 1.5;
  const w = m.wave;
  const dressed = { ...look, cuff: girl ? look.cloth : look.phone };
  const rest = side ? [3, -14.6, 4.6 + swing * 0.5, -11.6, 3.6 + swing * 1.5, -8.6] : [4.4, -14.8, 7.6, -12.2, 7.1, -8.7 - swing * 0.7];
  // In profile the near hand greets ahead of her: short, and clear of the face.
  const from = side ? [-3, -14.6, -5 - swing * 0.4, -11.8, -4.4 - swing * 1.5, -8.8] : rest;
  const up = side ? [-3.4, -12.7, -8.4, -10.6, -9.8 + m.swing * 0.4, -13.8] : [4.6, -12.7, 9.4, -10.4, 10.8 + m.swing * 0.5, -14.4];
  const raised = mix(from, up, w);
  const waving = w > 0.35;
  const greet = () => arm(k, raised, dressed, { waving, soft: waving, turn: (side ? -0.16 : 0.12) + m.swing * 0.24 });
  const hair = (girl ? yachiruHair : yoruichiHair)(k, m, u, back);
  const headAt = (draw) => k.at(side ? -0.7 : 0, -22.6 + m.nod, (side ? -0.03 : 0) + m.tilt, draw);
  if (!back) headAt(() => hair.behind());
  dress(k, m, side, back);
  if (side) arm(k, rest, dressed);
  else arm(k, [-4.4, -14.8, -7.6, -12.2, -7.1, -8.7 + swing * 0.7], dressed);
  if (!waving) greet();
  headAt(() => {
    if (!back) {
      skull(k, u, look, hair.fringe);
      const brows = features(k, m, u, look, girl ? { tilt: -0.3 } : { lid: 0.42, wink: true, fang: true, tilt: 0.7 });
      hair.front();
      brows();
    } else hair.front();
    if (!girl && m.happy && !back) sparkle(k, -7.4 + u * 1.5, -1.6, 2.1 * w);
  });
  if (waving) greet();
  if (!back) {
    cheer(k, -11 + u, -30, -1, girl ? w : 0, m.beat);
    cheer(k, 10.6 + u, -31, 1, w, m.beat);
  }
  ctx.restore();
}
