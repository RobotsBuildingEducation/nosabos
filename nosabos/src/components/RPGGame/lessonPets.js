import { INK, pen } from "./ink/pen.js";
import { bead, muzzle } from "./ink/animals.js";
import { blush, mouth, sparkle } from "./ink/faces.js";

// The six player companions, in sixteenths of a tile like everything else in
// the lesson world. Feet rest four units above the bottom of the cell.
export const LESSON_PET_CELL = { width: 28, height: 28, footY: 24 };

const turn = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const soft = { dx: 0.7, dy: 0.4, rim: 0.3, w: 0.52 };

function shadow(k, rx, alpha = 1) {
  k.dot(12, 20.1, rx, 1.6, `rgba(29, 20, 51, ${0.25 * alpha})`);
}

// Two joints, a paw and no ink where the leg joins the body.
function leg(k, x, top, p, phase, tones, { width = 2.3, foot = tones, stride = 2.4, hide = true } = {}) {
  const step = Math.sin(p.step + phase) * p.moving;
  const lift = Math.max(0, Math.cos(p.step + phase)) * p.moving * 1.6;
  const fx = x - step * stride;
  k.cel(k.tube([x, top, lerp(x, fx, 0.2) - lift * 0.5, (top + 19) / 2, fx, 18.8 - lift], width, width * 0.92), tones, soft);
  if (hide) k.dot(x, top - 0.2, width * 0.72, 1.1, tones[1]);
  k.cel(`M${fx - 1.9} ${20 - lift} Q${fx - 2.2} ${18 - lift} ${fx - 0.2} ${17.9 - lift} Q${fx + 1.5} ${18 - lift} ${fx + 1.4} ${20 - lift}Z`, foot, soft);
}

function drawDog(k, dir, p) {
  const { cel, flick, fill, dot, at, ellipse } = k;
  const fur = ["#ffd48f", "#f7a64a", "#d4742f"];
  const far = ["#f7a64a", "#d4742f", "#b55a2b"];
  const cream = ["#ffffff", "#fff2da", "#f0c9a0"];
  const ears = ["#c97643", "#99492f", "#6c2c2c"];
  const cloth = ["#8fd0ff", "#2f86ea", "#2257b4"];
  const gold = ["#fff3a8", "#ffcb3d", "#d98a2b"];
  const wag = Math.sin(p.clock * (p.moving > 0.3 ? 1.5 : 0.75));
  shadow(k, 7);
  const ear = (x, y, s, flap) =>
    at(x, y, s * (0.05 + flap), () => {
      cel("M-1 -.8 Q2.4 -2 3.9 1.2 Q5 5.4 3 7.2 Q.6 7.6 -.3 4 Q-1.2 1.2 -1 -.8Z", ears, { dx: 0.9 * s, dy: 0.4 });
      flick([0.6, -0.2, 2.4, 0.4, 2.9, 3], 0.5, ears[0], 0.4);
    }, s, 1);
  const tail = (x, y, angle) =>
    at(x, y, angle, () => {
      cel("M-1.4 1 C-2.2 -2.6 -.6 -5.6 2.6 -5.4 C4.6 -5 4.4 -2.6 2.8 -2.7 C1.4 -2.6 1.6 -.6 1.4 1Z", fur, { dx: 0.7, dy: 0.3 });
      flick([0.4, -4.6, 2.4, -5.6, 3.6, -3.9], 1.1, cream[1], 0.5);
      dot(0, 1.1, 1.3, 0.9, fur[1]);
    });
  if (dir === "left") {
    leg(k, 9.6, 14.8, p, Math.PI, far);
    leg(k, 16.4, 14.8, p, 0, far);
    at(0, p.bob, 0, () => {
      tail(18.6, 11.8, 0.3 + wag * 0.28);
      cel("M8.4 9.8 H15.6 C19.4 10 20.2 12.6 19.6 15 C19 17.2 17 17.4 15.4 17 Q12 16.2 9.4 17.2 C6.8 17.4 5.8 15 6.2 12.6 Q6.6 10.2 8.4 9.8Z", fur, {
        dx: 1.2,
        dy: 1,
        draw: () => fill("M5 14.6 Q12 17 17 15.4 V19 H5Z", cream[1]),
      });
    });
    leg(k, 8.4, 15, p, 0, fur, { foot: cream });
    leg(k, 17.2, 15, p, Math.PI, fur, { foot: cream });
    at(0, p.bob, 0, () => {
      cel("M4.6 9.6 Q8 12 12.4 10 L12.8 12.2 Q8.4 14.4 4.8 11.8Z", cloth, soft);
      cel(ellipse(5.8, 12.6, 1.25, 1.25), gold, { dx: 0.4, dy: 0.4, rim: 0.2, w: 0.42 });
    });
    at(8, 5.6 + p.bob * 1.2, p.nod, () => {
      cel("M.6 -6.4 C5 -6.4 7 -3.6 6.8 -.2 C6.6 3.4 4 5.2 .4 5.4 C-2 5.5 -4 5.4 -5.4 5 C-8.4 4.4 -8.8 1.4 -6.8 .5 C-5.6 -.1 -5.2 -.8 -4.9 -2 C-4.2 -5 -2.4 -6.4 .6 -6.4Z", fur, {
        dx: 1.2,
        dy: 0.8,
        draw: () => {
          fill("M-9 .4 Q-5.4 -.4 -3.6 1.6 Q-1.8 3.6 1.4 3.4 V7 H-9Z", cream[1]);
          flick([-3.8, -3, -2.6, -5.8, 0.6, -5.7], 0.9, fur[0], 0.45);
        },
      });
      cel(ellipse(-7.3, 0.9, 1.25, 1), [INK, INK, INK], { w: 0.3 });
      dot(-7.6, 0.5, 0.4, 0.26, "#ffffff");
      flick([-7.2, 1.9, -6.2, 3.8, -3.6, 2.9], 0.5, INK, 0.5);
      if (p.moving < 0.4) cel("M-5.8 3.3 Q-6 5.7 -4.8 5.8 Q-3.6 5.7 -4 3.2Z", ["#ff9da5", "#f4697d", "#c53c5e"], { dx: 0.4, dy: 0.3, rim: 0.2, w: 0.4 });
      dot(0, 1.6, 1.5, 0.85, "#ff9b7a");
      bead(k, -2.5, -0.9, 1.35, 1.8, p, { glint: "#8a4a34" });
      ear(2.2, -4.2, 1, -0.1 + wag * 0.05 + p.moving * (0.2 + Math.sin(p.step * 2 - 0.8) * 0.16));
    });
    return;
  }
  const back = dir === "up";
  if (!back) tail(16.2, 14, 0.55 + wag * 0.24);
  for (const s of [-1, 1]) {
    const lift = Math.max(0, Math.sin(p.step) * s) * p.moving * 1.9;
    cel(`M${12 + s * 3 - 2.3} 20 Q${12 + s * 3 - 2.6} ${16.6 - lift} ${12 + s * 3} ${16.4 - lift} Q${12 + s * 3 + 2.6} ${16.6 - lift} ${12 + s * 3 + 2.3} ${20 - lift}Z`, back ? fur : cream, soft);
  }
  at(0, p.bob, 0, () => {
    cel("M7.8 10 H16.2 C18.6 12.4 18.6 16 16.4 17.4 Q12 18.8 7.6 17.4 C5.4 16 5.4 12.4 7.8 10Z", fur, {
      draw: () => {
        if (!back) dot(12, 15.4, 3.4, 3.4, cream[1]);
        fill("M4 9H20V12.6Q12 14.8 4 12.6Z", fur[2]);
      },
    });
    cel("M6.8 10.4 Q12 13 17.2 10.4 L17.4 12.4 Q12 15 6.6 12.4Z", cloth, soft);
    if (back) tail(12, 16.4, wag * 0.42);
    else cel(ellipse(12, 14.2, 1.35, 1.35), gold, { dx: 0.4, dy: 0.4, rim: 0.2, w: 0.44 });
  });
  at(12, 5.6 + p.bob * 1.3, p.nod, () => {
    cel("M0 -6.6 C5 -6.6 7.4 -3.8 7.4 0 C7.6 4.2 4.6 6 0 6 C-4.6 6 -7.6 4.2 -7.4 0 C-7.4 -3.8 -5 -6.6 0 -6.6Z", fur, {
      dx: 1.3,
      draw: () => {
        if (!back) {
          fill("M0 -7 Q-1.3 -3 -2.2 -.4 Q-5.4 1.4 -4.4 7 H4.4 Q5.4 1.4 2.2 -.4 Q1.3 -3 0 -7Z", cream[1]);
          fill("M4.4 7 Q5.4 1.4 3 0 Q4.4 4 0 6.4Z", cream[2]);
        }
        flick([-6, -2, -4.8, -5.6, -1.6, -5.9], 0.95, fur[0], 0.45);
      },
    });
    if (!back) {
      for (const s of [-1, 1]) {
        dot(s * 5, 2.2, 1.45, 0.85, "#ff9b7a");
        bead(k, s * 3.5, -0.4, 1.35, 1.8, p, { glint: "#8a4a34" });
        flick([s * 2.6, -3.4, s * 3.6, -4.2, s * 4.6, -3.5], 0.5, ears[1], 0.5);
      }
      cel(ellipse(0, 1.6, 1.35, 0.95), [INK, INK, INK], { w: 0.3 });
      dot(-0.4, 1.25, 0.42, 0.26, "#ffffff");
      if (p.moving < 0.4) cel("M-1 3.6 Q-1.1 5.9 0 6 Q1.1 5.9 1 3.6Z", ["#ff9da5", "#f4697d", "#c53c5e"], { dx: 0.4, dy: 0.3, rim: 0.2, w: 0.42 });
      muzzle(k, 0, 2.6, p.moving < 0.4 ? 0 : 0.35, 0.9);
    }
    const flap = p.moving * Math.abs(Math.sin(p.step - 0.6)) * 0.34 + wag * 0.03;
    ear(-5.4, -4.4, -1, -flap);
    ear(5.4, -4.4, 1, -flap);
  });
}

function drawAlien(k, dir, p) {
  const { cel, flick, dot, at, tube } = k;
  const body = ["#d9c0ff", "#a77cf0", "#7247c8"];
  const deep = ["#a77cf0", "#7247c8", "#50309c"];
  const left = dir === "left";
  shadow(k, 7);
  const bob = p.bob + p.breath * 0.3;
  [6.6, 10.2, 13.8, 17.4].forEach((x, i) => {
    const phase = p.step + (i % 2 ? Math.PI : 0);
    const lift = Math.max(0, Math.sin(phase)) * p.moving * 1.7;
    const drift = left ? -Math.cos(phase) * p.moving * 1.5 : (x - 12) * 0.12;
    const curl = Math.sin(p.clock * 0.35 + i) * 0.5;
    cel(tube([x, 14 + bob, x + curl, 17.2, x + drift + curl * 0.6, 19 - lift], 2.5, 2.1), deep, soft);
    cel(k.ellipse(x + drift + curl * 0.6 - (left ? 0.4 : 0), 19.1 - lift, 1.5, 1.05), deep, soft);
  });
  at(0, bob, left ? -0.02 * p.moving : 0, () => {
    cel("M12 2.6 C18 2.6 21 6.4 20.8 11.2 C20.8 15.2 19 17.6 16.2 17 Q14 16.2 12 17 Q10 16.2 7.8 17 C5 17.6 3.2 15.2 3.2 11.2 C3 6.4 6 2.6 12 2.6Z", body, {
      dx: 1.7,
      dy: 1.1,
      rim: 0.5,
      draw: () => {
        k.fill("M2 14.4 Q12 17.4 22 14.4 V19 H2Z", body[2]);
        flick([4.8, 9, 5.4, 4.8, 10.4, 3.8], 1.3, body[0], 0.45);
        for (const [x, y, r] of [[15.4, 5.2, 1.2], [18, 7.4, 0.8], [17.6, 4.6, 0.5]]) dot(x, y, r, r * 0.8, body[2]);
        dot(11.8, 4, 0.7, 0.4, "#ffffff");
      },
    });
    if (dir === "up") {
      flick([8, 7.6, 12, 6, 16, 7.6], 0.6, body[2], 0.5);
      return;
    }
    const c = left ? -2.8 : 0;
    for (const s of [-1, 1]) {
      const near = left && s < 0;
      blush(k, 12 + c * 1.05 + s * (near ? 4.7 : 6), 13.2, "#ff86c4", true, near ? 0.7 : 0.9);
      bead(k, 12 + c + s * (near ? 3 : 3.6), 10, near ? 1.5 : 1.75, 2.45, p, { glint: "#8c5cf0" });
    }
    mouth(k, 12 + c * 1.15, 13, p.moving > 0.4 ? 0.3 : 0.1, { wide: 0.85, fang: true });
  });
}

// The little courier floats. Scarf ends and hem trail the motion at different
// phases, so it reads even from behind.
function drawGhost(k, dir, p) {
  const { cel, flick, fill, at, dot } = k;
  const side = dir === "left";
  const back = dir === "up";
  const lift = 1.3 + Math.sin((p.clock * turn) / 12) * 0.94;
  const wind = Math.sin(p.clock * 0.57) * 0.7;
  const red = ["#ff8a58", "#f03a3e", "#a81c4a"];
  shadow(k, 6.4 - lift * 0.56, 1 - lift * 0.1);
  at(12, 12 - lift, side ? -0.1 * p.moving : p.nod * 0.6, () => {
    k.ctx.translate(-12, -12);
    const knotX = side ? 18.4 : 17.4;
    at(knotX, 13.6, wind * 0.13 - p.moving * 0.38, () => {
      cel(`M0 .4 Q3 1.6 5.4 ${5.2 + wind} Q4.4 5 3.6 ${6.4 + wind} Q1 4.6 -1.2 1.2Z`, [red[1], red[2], red[2]], soft);
      cel(`M0 -.6 Q2.6 -3 5 -1.6 L8 ${-2.2 + wind} Q7 ${-0.2 + wind} 7.8 ${1.6 + wind} Q4 ${3 + wind} 0 1.6Z`, red, soft);
    });
    const wave = (i) => Math.sin(p.clock * 0.58 + i * 1.75) * 0.65;
    cel(
      `M3.4 9.6 C3.4 4 7 1 12 1 C17.4 1 20.6 4 20.6 9.6 L21 ${17 + wave(0)} Q21.2 ${21 + wave(0)} 17.7 ${19.4 + wave(1)} Q15.9 ${17.9 + wave(1)} 14.5 ${19.7 + wave(2)} Q12 ${22.1 + wave(2)} 9.4 ${19.7 + wave(3)} Q8.1 ${18.1 + wave(3)} 6.7 ${19.6 + wave(3)} Q2.6 ${21.8 + wave(4)} 3 ${17.6 + wave(4)}Z`,
      ["#ffffff", "#fdfbff", "#b9b6f2"],
      {
        dx: 2.2,
        dy: 1.1,
        w: 0.7,
        draw: () => {
          fill("M2 14.6 Q12 19.4 22 14.4 V17.6 Q12 21.4 2 17.4Z", "#b9b6f2");
          for (const x of [8, 14.6]) flick([x, 17, x + 0.4, 19, x - 0.2, 21], 0.8, "#8783d8", 0.5);
        },
      },
    );
    cel("M3.2 12.6 Q11.6 16 20.6 12.2 Q21.8 13.8 20.6 15.4 Q11 19.4 3.3 15.4 Q2.3 14.2 3.2 12.6Z", red, { dx: 1.6, dy: 0.9, w: 0.6 });
    cel("M16.4 13.4 Q18 11.6 19.9 13 Q20.6 15 18.8 16 Q16.4 15.8 16.4 13.4Z", red, soft);
    if (back) return;
    sparkle(k, side ? 8.4 : 11.6, 15.6, 2);
    const c = side ? -2.8 : 0;
    for (const s of [-1, 1]) {
      const near = side && s < 0;
      blush(k, 12 + c * 1.05 + s * (near ? 4.6 : 5.6), 10.6, "#ff8f9c", true, near ? 0.7 : 0.95);
      bead(k, 12 + c + s * (near ? 3 : 3.6), 7.5, near ? 1.3 : 1.55, 2.15, p, { glint: "#6a66e0" });
    }
    mouth(k, 12 + c * 1.1, 10, 0.5 + p.breath * 0.12, { wide: 0.8 });
    dot(9.4, 2.6, 1.6, 0.4, "#ffffff");
  });
}

function drawRobot(k, dir, p) {
  const { cel, flick, fill, dot, at, round, clip, line, ellipse } = k;
  const shell = ["#ffffff", "#c9dcf0", "#7f97c4"];
  const dark = ["#6c78a8", "#454d80", "#2a2d57"];
  const trim = ["#ffd28a", "#ff9440", "#cf5a34"];
  const left = dir === "left";
  const back = dir === "up";
  shadow(k, 8);
  const roll = (p.step * 0.8 + p.clock * 0.02) % 2.4;
  cel(round(3.8, 15, 16.4, 5.2, 2.6), dark, {
    dx: 0.5,
    dy: 1.2,
    draw: () => {
      for (let x = 2.4 - roll; x < 22; x += 2.4) line(`M${x} 18.9 v2`, INK, 0.8);
    },
  });
  for (const x of [6.8, 12, 17.2]) {
    cel(ellipse(x, 17.6, 1.4, 1.4), trim, { dx: 0.4, dy: 0.4, rim: 0.2, w: 0.46 });
    line(`M${x} 17.6 l${Math.cos(p.step) * 0.8} ${Math.sin(p.step) * 0.8}`, INK, 0.4);
  }
  const bob = Math.sin(p.clock * 0.52) * 0.28 + p.bob * 0.4;
  at(0, bob, 0, () => {
    const arm = (x, s) =>
      at(x, 11.4, s * (0.2 + Math.sin(p.clock * 0.4) * 0.06) - (left ? Math.sin(p.step) * p.moving * 0.5 : 0), () => {
        cel(round(-1.1, -0.5, 2.2, 4.2, 1.1), dark, soft);
        cel("M-1.5 3 Q-1.7 5.6 -.5 5.6 L0 4.6 L.5 5.6 Q1.7 5.6 1.5 3Z", trim, soft);
      });
    if (!left) {
      arm(4.9, 1);
      arm(19.1, -1);
    }
    cel("M7.4 9.8 H16.6 Q18.6 10.2 18.6 12.4 L18.2 15.4 Q12 17 5.8 15.4 L5.4 12.4 Q5.4 10.2 7.4 9.8Z", shell, {
      draw: () => fill("M4 9H20V11Q12 12.8 4 11Z", shell[2]),
    });
    if (back) {
      cel(round(8.6, 11.6, 6.8, 3, 0.9), dark, soft);
      for (const x of [10.4, 12, 13.6]) line(`M${x} 12.4 v1.4`, shell[2], 0.5);
    } else if (!left) {
      fill("M12 15.2 C8.8 13.2 9.9 11.4 11.2 11.9 Q11.8 12.1 12 12.7 Q12.2 12.1 12.8 11.9 C14.1 11.4 15.2 13.2 12 15.2Z", Math.sin(p.clock * 0.6) > -0.2 ? "#ff5f7a" : "#c43a62");
    } else arm(12.6, 0);
  });
  at(0, bob * 1.6, p.nod * 0.4, () => {
    const ax = left ? 14 : 12;
    const whip = Math.sin(p.clock * 0.5 - 0.8) * 0.4 + p.moving * Math.sin(p.step * 2 - 0.9) * 0.7;
    line(`M${ax} 1.4 Q${ax} -.6 ${ax + whip} -1.6`, INK, 1.1);
    cel(ellipse(ax + whip, -2.1, 1.55, 1.55), trim, soft);
    dot(ax + whip - 0.5 * k.sun, -2.7, 0.45, 0.36, "#ffffff");
    if (!left) for (const s of [-1, 1]) cel(round(12 + s * 8.1 - 1.2, 3.8, 2.4, 3.8, 1), trim, soft);
    cel("M8 1 H16 Q20 1.2 20.2 4.6 V6.6 Q20 10 16 10.2 H8 Q4 10 3.8 6.6 V4.6 Q4 1.2 8 1Z", shell, {
      dx: 1.3,
      dy: 0.8,
      draw: () => flick([5.2, 4.4, 5.4, 2, 9, 1.8], 0.8, "#ffffff", 0.4),
    });
    if (back) {
      for (const y of [4.4, 6.8]) flick([7.6, y, 12, y + 0.8, 16.4, y], 0.6, shell[2], 0.5);
      return;
    }
    const screen = round(left ? 4.4 : 5.8, 2.6, left ? 10.6 : 12.4, 6.2, 2.4);
    cel(screen, ["#4a4f96", "#272a5c", "#171841"], { dx: 0.6, dy: 0.4, w: 0.46 });
    clip(screen, () => fill("M5 1 H11 L7.4 10 H2Z", "#3c4186"));
    const mid = left ? 9.2 : 12;
    for (const s of [-1, 1]) {
      const x = mid + s * (left ? 2.5 : 3.1);
      if (p.blink > 0.55) flick([x - 1.3, 5.4, x, 6.4, x + 1.3, 5.4], 0.8, "#7dfff0", 0.5);
      else {
        dot(x, 5.4, 1.25, 1.65, "#7dfff0");
        dot(x - 0.35 * k.sun, 4.8, 0.45, 0.5, "#ffffff");
      }
      dot(x + s * 1.5, 7.4, 0.75, 0.42, "#ff7fb0");
    }
    flick([mid - 0.9, 7.1, mid, 8.1, mid + 0.9, 7.1], 0.55, "#7dfff0", 0.5);
  });
}

function drawSlime(k, dir, p) {
  const { cel, flick, dot, at, line, fill } = k;
  const jelly = ["#c6f56a", "#6fd63c", "#2f9a46"];
  const left = dir === "left";
  // Gather, spring, float, splat: one hop every twelve ticks.
  const t = ((p.clock % 12) + 12) % 12;
  const air = t > 2.6 && t < 8.4 ? Math.sin(((t - 2.6) / 5.8) * Math.PI) : 0;
  const press = Math.max(0, 1 - Math.abs(t - 1.9) / 1.3) + Math.max(0, 1 - Math.abs(t - 9.2) / 1.2);
  const stretch = air * 0.08 - press * 0.14;
  shadow(k, 7.6 - air * 1.6, 1 - air * 0.35);
  at(12, 20 - air * 3.4, 0, () => {
    k.ctx.scale(1 - stretch * 0.95, 1 + stretch);
    const lag = Math.sin((t / 12) * turn * 2 + 1.1) * 1.1;
    line(`M0 -13 Q0 -15.6 ${lag * 0.7} -17`, INK, 1.9);
    line(`M0 -13 Q0 -15.6 ${lag * 0.7} -17`, jelly[2], 0.8);
    // A leaf bud nods on its stalk.
    at(lag * 0.8, -17, lag * 0.12, () => {
      cel("M0 .4 C-1.2 -2.6 -4 -2.8 -4.8 -2 C-4.4 .2 -2 1.2 0 .4Z", jelly, soft);
      cel("M0 .4 C.8 -3.2 3.6 -4 4.9 -3.2 C4.9 -.6 2.4 1.2 0 .4Z", jelly, soft);
    });
    cel("M0 -14 C6 -14 9.4 -9.8 9.2 -5 C9.2 -1.2 6.4 .1 0 .1 C-6.4 .1 -9.2 -1.2 -9.2 -5 C-9.4 -9.8 -6 -14 0 -14Z", jelly, {
      dx: 1.9,
      dy: 1.3,
      rim: 0.6,
      draw: () => {
        fill("M-10 -2.6 Q0 .6 10 -2.6 V2 H-10Z", jelly[2]);
        flick([-7.4, -5.6, -7, -11, -1.8, -12.4], 1.4, "#f2ffd0", 0.45);
        dot(-0.2, -12.4, 0.7, 0.45, "#ffffff");
        for (const [x, y, r] of [[6.6, -8.4, 0.8], [5.4, -10.4, 0.5]]) dot(x, y, r, r, jelly[0]);
      },
    });
    if (dir === "up") return;
    const c = left ? -2.7 : 0;
    for (const s of [-1, 1]) {
      const near = left && s < 0;
      dot(c * 1.05 + s * (near ? 4.5 : 5.8), -4, near ? 1.2 : 1.6, 0.95, "#ff8f7a");
      bead(k, c + s * (near ? 2.9 : 3.5), -7, near ? 1.35 : 1.6, 2.2, p, { glint: "#2f8a52" });
    }
    mouth(k, c * 1.15, -4.4, press > 0.3 ? 0.05 : 0.25 + air * 0.4, { wide: 0.8 });
  });
}

function drawAxolotl(k, dir, p) {
  const { cel, flick, fill, dot, at, tube } = k;
  const body = ["#ffe4f0", "#ffaed0", "#e872a8"];
  const far = ["#ffaed0", "#e872a8", "#bd4a88"];
  const frill = ["#ff9aa8", "#f5426c", "#b01e5a"];
  const bob = p.breath * 0.3 + p.bob;
  shadow(k, 7);
  // Feathery gill: three soft barbs that ripple one after another.
  const gill = (x, y, angle, i, s = 1) =>
    at(x, y, s * (angle + Math.sin(p.clock * 0.55 + i * 1.3) * 0.14 + p.moving * 0.12), () => {
      cel("M0 -1.1 Q1.6 -2.8 2.8 -2 Q3.6 -3 4.6 -1.8 Q6.4 -2 6.6 0 Q6 1.6 4.6 1.3 Q3.8 2.6 2.6 1.6 Q1.2 2.2 0 1.1Z", frill, { ...soft, dx: 0.7 * s });
      flick([0.4, 0, 2.6, -0.7, 5.2, -0.2], 0.6, frill[2], 0.3);
    }, s, 1);
  if (dir === "left") {
    const s = Math.sin(p.clock * 0.5) * 0.9 + p.moving * Math.sin(p.step) * 0.8;
    leg(k, 10, 15, p, Math.PI, far, { width: 2, stride: 2 });
    leg(k, 15.6, 15, p, 0, far, { width: 2, stride: 2 });
    at(0, bob, 0, () => {
      cel(`M14 10.8 C18 11.6 20 9.4 ${22.6} ${7 + s} C${24.4} ${10 + s} 23.6 ${14 + s * 0.6} 20 ${16} Q17 17.4 13.6 16.4Z`, body, { dy: 0.9 });
      flick([16, 14, 20, 13.6, 22, 9.4 + s], 0.7, body[2], 0.4);
      cel("M8.4 10 H14.6 C18.2 10.4 18.8 13 18 15 C17.2 17 15 17.2 12.4 17 Q9.4 17.4 7.4 16.6 C5.6 15.2 5.8 10.6 8.4 10Z", body, { draw: () => fill("M5 14.8 Q12 17 17 15.6 V19 H5Z", "#fff6fa") });
    });
    leg(k, 9, 15.2, p, 0, body, { width: 2.1, stride: 2 });
    leg(k, 16.4, 15.2, p, Math.PI, body, { width: 2.1, stride: 2 });
    at(0, bob * 1.3, p.nod * 0.4, () => {
      gill(13.2, 2.6, -0.72, 0);
      gill(14.4, 5.8, -0.1, 1);
      gill(13.4, 9, 0.5, 2);
      cel("M8.2 -.6 C12.8 -.6 15.6 2 15.6 5.6 C15.6 9.6 12.6 11.4 8 11.4 C3.2 11.4 .6 9.8 .8 6.6 C1 2.4 4 -.6 8.2 -.6Z", body, {
        dx: 1.4,
        dy: 1,
        draw: () => flick([2.8, 4, 3.8, 0.8, 7.6, 0.4], 0.9, "#ffffff", 0.45),
      });
      blush(k, 7.9, 8.3, "#ff7ba6", true, 0.9);
      blush(k, 1.9, 8, "#ff7ba6", false, 0.5);
      bead(k, 6.4, 5.4, 1.45, 1.95, p, { glint: "#b04a8a" });
      bead(k, 1.95, 5.3, 0.85, 1.8, p, { glint: "#b04a8a" });
      mouth(k, 3.9, 8.1, p.moving > 0.4 ? 0.3 : 0.08, { wide: 0.85 });
    });
    return;
  }
  const back = dir === "up";
  const sway = Math.sin(p.clock * 0.5) * 1.3;
  for (const s of [-1, 1]) {
    const lift = Math.max(0, Math.sin(p.step) * s) * p.moving * 1.7;
    cel(tube([12 + s * 2.5, 15.6, 12 + s * 3, 17.4, 12 + s * 3.2, 19 - lift], 2.6, 2.4), body, soft);
    cel(k.ellipse(12 + s * 3.4, 19.2 - lift, 1.8, 0.95), body, soft);
  }
  at(0, bob, 0, () => {
    for (const s of [-1, 1]) cel(tube([12 + s * 3.8, 12.4, 12 + s * 6.2, 13, 12 + s * 6.6, 15.4 - p.moving * Math.sin(p.step) * s], 2.1, 1.9), body, soft);
    cel("M8.4 10 H15.6 C18 12.8 17.6 16 15.4 17.4 Q12 18.4 8.6 17.4 C6.4 16 6 12.8 8.4 10Z", body, {
      draw: () => {
        if (!back) dot(12, 15.2, 3.2, 3, "#fff6fa");
        fill("M5 9H19V11.8Q12 14 5 11.8Z", body[2]);
      },
    });
    if (back) {
      cel(tube([12, 13.6, 12 + sway * 0.3, 17, 12 + sway, 19.6], 3.4, 1.6), body, soft);
      dot(12, 13.4, 1.9, 0.9, body[1]);
    }
  });
  at(0, bob * 1.3, 0, () => {
    for (const s of [-1, 1]) {
      gill(12 + s * 6.4, 1.8, -0.66, 0, s);
      gill(12 + s * 7.6, 5.2, -0.04, 1, s);
      gill(12 + s * 6.6, 8.6, 0.52, 2, s);
    }
    cel("M12 -.8 C17.4 -.8 20.8 1.6 20.8 5.6 C20.8 9.8 17.4 11.4 12 11.4 C6.6 11.4 3.2 9.8 3.2 5.6 C3.2 1.6 6.6 -.8 12 -.8Z", body, {
      dx: 1.5,
      dy: 1,
      draw: () => {
        flick([5, 4, 5.8, 0.8, 10, 0.2], 0.95, "#ffffff", 0.45);
        if (back) flick([12, 0.6, 12.2, 4, 12, 8.4], 0.8, body[2], 0.4);
      },
    });
    if (back) return;
    for (const s of [-1, 1]) {
      blush(k, 12 + s * 5.9, 8.2, "#ff7ba6", true, 0.95);
      bead(k, 12 + s * 4.3, 5.3, 1.45, 1.95, p, { glint: "#b04a8a" });
    }
    mouth(k, 12, 7.9, p.moving > 0.4 ? 0.3 : 0.08, { wide: 1.1 });
  });
}

const painters = { dog: drawDog, alien: drawAlien, ghost: drawGhost, robot: drawRobot, slime: drawSlime, axolotl: drawAxolotl };

/**
 * Draw one companion pose into a 28×28 cell; the caller clears and scales.
 * `clock` is a steady clock (one unit per 130 ms), `step` the walk phase in
 * radians and `moving` how much of a walk to show, 0 standing to 1 walking.
 */
export function drawLessonPet(ctx, petType, dir = "down", { clock = 0, step = 0, moving = 0 } = {}) {
  const mirrored = dir === "right";
  const blinkAt = Math.abs((clock % 31) - 24);
  const pose = {
    clock,
    step,
    moving,
    breath: Math.sin((clock * turn) / 18),
    nod: Math.sin((clock * turn) / 26) * 0.04,
    bob: -Math.abs(Math.sin(step)) * moving * 0.8 + Math.sin((clock * turn) / 18) * 0.14,
    blink: Math.max(0, 1 - blinkAt * 1.1),
    look: 0,
    happy: false,
  };
  ctx.save();
  ctx.translate(2, 4);
  if (mirrored) {
    ctx.translate(24, 0);
    ctx.scale(-1, 1);
  }
  const k = pen(ctx, { sun: mirrored ? -1 : 1, weight: 0.58 });
  const facing = mirrored ? "left" : dir === "idle" ? "down" : dir;
  (painters[petType] ?? drawDog)(k, facing, pose);
  ctx.restore();
}
