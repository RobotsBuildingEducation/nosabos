import { brush } from "./celArt.js";

export const PET_CELL = 144;
const ink = "#30233d";
const sides = [-1, 1];

// One 1.5-tile cell for both the picker and the moving companion.
export function drawLessonPet(ctx, type, dir, frame) {
  ctx.clearRect(0, 0, PET_CELL, PET_CELL);
  ctx.save();
  ctx.translate(72, 74);
  if (dir === "right") ctx.scale(-1, 1);
  const b = brush(ctx, ink, 4);
  const { box, oval, paint, clip, line, cel } = b;
  const profile = dir === "left" || dir === "right";
  const back = dir === "up";
  const pulse = Math.sin((frame * Math.PI) / 6);
  const stride = Math.sin((frame * Math.PI) / 3);
  const walking = type === "dog" || type === "alien";
  oval(1, 44, 34, 7, "#2617373a", null);
  if (walking) {
    for (const s of sides) {
      cel(
        s * (profile ? 11 + stride * 6 : 16),
        36 + stride * s * 4,
        11,
        8,
        type === "dog" ? "#aa5d37" : "#9869da",
        "#744576",
      );
    }
    ctx.translate(0, -Math.abs(stride) * 4);
  } else ctx.translate(0, pulse * 3);

  if (type === "ghost") {
    const ghost = paint(
      "M-43 -5 C-43 -67 43 -67 43 -5 Q42 13 48 28 Q37 40 24 29 Q12 44 0 31 Q-13 43 -24 30 Q-38 41 -48 28 Q-43 14 -43 -5Z",
      "#f7f9ff",
    );
    clip(ghost, () =>
      paint("M-49 19 Q-20 36 7 21 Q48 2 28 -38 H55 V49 H-55Z", "#c3d1f4", null),
    );
    line("M-30 -22 Q-24 -34 -9 -36", "#dbe7ff", 5);
  } else if (type === "robot") {
    box(-25, 7, 50, 30, 9, "#bbcfe2");
    for (const s of sides) box(17 * s - 10, 31, 20, 12, 5, "#566079");
    box(-10, 22, 20, 8, 3, "#ffd066");
    line("M0 -38 V-52");
    cel(0, -55, 7, 7, "#ffae47", "#e66747");
    box(-46, -39, 92, 60, 18, "#bccfe0");
    box(-41, -36, 80, 48, 15, "#edf5f6", null);
    if (!back)
      box(profile ? -46 : -38, -30, profile ? 53 : 76, 42, 14, "#24304e");
    ctx.translate(0, -9);
  } else if (type === "slime") {
    ctx.translate(0, 5);
    ctx.scale(1 - pulse * 0.05, 1 + pulse * 0.05);
    const body = paint(
      "M-49 11 C-42 -50 42 -50 49 11 Q53 38 0 36 Q-54 38 -49 11Z",
      "#91dc55",
    );
    clip(body, () =>
      paint("M-55 12 Q12 45 34 -23 H56 V45 H-55Z", "#43b04e", null),
    );
    oval(-19, -20, 10, 5, "#e5ffb9", null);
    oval(-31, -12, 4, 3, "#f7ffd1", null);
    ctx.translate(0, 6);
  } else if (type === "dog") {
    if (profile || back) cel(34, 14 + stride * 7, 13, 9, "#d98a3a", "#a55031");
    cel(0, 15, 31, 25, "#ed9c43", "#b45532");
    box(-29, 12, 58, 12, 6, "#4686d7");
    cel(0, -13, 40, 35, "#f6ad50", "#d87d34");
    for (const s of sides) {
      if (profile && s < 0) continue;
      cel(
        s * (profile ? 18 : 37),
        -13 + s * stride * 2,
        14,
        25,
        "#b66236",
        "#843e35",
      );
    }
    ctx.translate(0, -13);
    if (!back) {
      oval(profile ? -31 : 0, 15, 18, 12, "#fff2c9", null);
      oval(profile ? -34 : 0, 10, 7, 5, ink, null);
    }
  } else if (type === "alien") {
    cel(0, 15, 24, 24, "#9265dd", "#6744a5");
    cel(0, -12, 45, 36, "#b28bea", "#8359c7");
    for (const s of sides) oval(s * 16, -34, 6, 4, "#d9bcff", null);
    ctx.translate(0, -10);
  } else {
    for (const s of sides) {
      ctx.save();
      ctx.scale(s, 1);
      ctx.translate(34, 0);
      for (let i = -1; i <= 1; i++) {
        ctx.save();
        ctx.rotate(i * 0.85 + pulse * 0.1);
        cel(13, 0, 16, 7, "#ff7796", "#e74675");
        ctx.restore();
      }
      ctx.restore();
    }
    cel(0, 17, 28, 24, "#ffc7d9", "#e67bad");
    cel(0, -7, 44, 33, "#ffb8d6", "#f087b8");
    ctx.translate(0, -7);
  }
  if (!back) {
    const robot = type === "robot";
    for (const s of sides) {
      if (profile && s < 0) continue;
      const x = profile ? -22 : s * (type === "dog" ? 15 : 18);
      const blink = !walking && frame % 29 === 20;
      oval(x, 0, 6, blink ? 1.8 : 9, robot ? "#66fff0" : ink, null);
      if (!blink) oval(x - 1, -4, 2.4, 2.4, "white", null);
      if (!robot && type !== "dog")
        oval(profile ? -14 : s * 29, 10, 6, 3, "#ff8f9e", null);
    }
    if (!robot && type !== "dog") {
      const x = profile ? -36 : 0;
      line(`M${x - 4} 7 q4 6 9 0`, ink, 3);
    }
  }
  ctx.restore();
}
