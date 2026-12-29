import { figure } from "./celArt.js";

// Buttons and map markers drawn like the things in the world, on the same
// sixteen-unit square as the pickup items.
const ink = "#33203c";

const painters = {
  backpack({ form, dot, line, box, round }) {
    line("M5.6 3.6 Q5.6 1.5 8 1.5 Q10.4 1.5 10.4 3.6", ink, 2);
    line("M5.6 3.6 Q5.6 1.5 8 1.5 Q10.4 1.5 10.4 3.6", "#8b5a36", 0.9);
    for (const x of [0.9, 12.6]) form(round(x, 7.4, 2.5, 5.2, 1.1), "#a9683a", null, ink, 0.6);
    form(round(2.3, 2.6, 11.4, 12.2, 3.6), "#c98247", () => {
      dot(13.6, 9, 1.9, 7, "#a3602f");
      dot(8, 15, 6.4, 1.5, "#a3602f");
    });
    form(round(4.2, 8.4, 7.6, 5, 1.3), "#b56f3a", () => {
      dot(8, 13.4, 4.4, 0.9, "#93532a");
      line("M4.6 9.3 H11.4", "#d99a5e", 0.5);
    }, ink, 0.6);
    form("M2.4 6.6 Q2.2 2.6 5.8 2.6 H10.2 Q13.8 2.6 13.6 6.6 Q10.8 8.2 8 8.2 Q5.2 8.2 2.4 6.6Z", "#e3a05c", () => dot(6.4, 3.7, 3, 0.7, "#ffcf94"), ink, 0.65);
    box(6.8, 6.7, 2.4, 2.6, 0.6, "#ffd24d", ink, 0.55);
    line("M8 7.6 V8.5", ink, 0.6);
  },
  questLog({ form, dot, line }) {
    form("M1.4 5 L5 3.4 V13 L1.4 14.4Z", "#fff0c6", null, ink, 0.65);
    form("M5 3.4 L9 5 V14.4 L5 13Z", "#e9cf95", null, ink, 0.65);
    form("M9 5 L12.8 3.4 V13 L9 14.4Z", "#fff0c6", null, ink, 0.65);
    dot(3, 11.4, 1, 1.2, "#7fc075");
    dot(11, 11.6, 1.1, 1, "#7fc075");
    line("M3 8.4 Q5 6.6 6.8 9 Q8.4 11 10.6 8.8", "#5e8fd0", 0.7);
    form("M10.9 .8 H13.4 Q15 .8 15 2.4 V5.4 Q15 7 13.4 7 H13.2 L12.1 8.8 L11 7 H10.9 Q9.3 7 9.3 5.4 V2.4 Q9.3 .8 10.9 .8Z", "#ef5f5a", () => dot(14.8, 4, 0.9, 4, "#c93c4c"), ink, 0.65);
    line("M12.1 2.3 V4 M12.1 5.45 V5.5", "#ffe58a", 1.1);
  },
  music({ paint, ellipse }) {
    const heads = [ellipse(5, 12, 2.5, 1.85, -0.32), ellipse(11, 10.4, 2.5, 1.85, -0.32)];
    const beam = "M6.1 3.6 Q6.1 3 6.7 2.8 L12.6 1.4 Q13.4 1.3 13.4 2 V10.4 H12.1 V4.7 L7.4 5.8 V12 H6.1Z";
    for (const shape of [beam, ...heads]) paint(shape, "#fff8ea", "#fff8ea", 1.9);
    for (const shape of [beam, ...heads]) paint(shape, ink, null);
  },
  musicOff(k) {
    painters.music(k);
    k.line("M2.4 2.8 L13.8 13.8", "#fff8ea", 2.9);
    k.line("M2.4 2.8 L13.8 13.8", "#e5484f", 1.6);
  },
  blocked({ line, form, round }) {
    form(round(1.6, 1.6, 12.8, 12.8, 3.4), "#ff5d5d38", null, "#ef4b55", 1.1);
    line("M5.2 5.2 L10.8 10.8 M10.8 5.2 L5.2 10.8", "#ffffff", 2.7);
    line("M5.2 5.2 L10.8 10.8 M10.8 5.2 L5.2 10.8", "#ef4b55", 1.5);
  },
};

export function drawLessonIcon(ctx, icon, size) {
  ctx.save();
  ctx.scale(size / 16, size / 16);
  painters[icon](figure(ctx, ink, 0.72));
  ctx.restore();
}
