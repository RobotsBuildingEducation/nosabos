import { figure, surface } from "./celArt.js";

// Things the learner picks up and hands over. Each fills one tile (sixteen
// units) and has to be recognizable at a glance: its word is the lesson.
const ink = "#33203c";
const white = "#fffaf0";

const painters = {
  apple({ form, dot, line }) {
    line("M8.2 4.4 Q8 2.6 9.4 1.6", "#7a4a32", 1);
    form("M8.8 3.4 Q10.4 1.2 13 2 Q12 4.4 8.8 3.4Z", "#6cbf4b", () => dot(11, 3.6, 2, 0.7, "#3f9447"), ink, 0.6);
    form("M8 5 Q10 3.4 12 4.3 Q14.6 5.6 13.8 9.2 Q12.8 13.4 10.2 13.8 Q9 13.9 8 13.3 Q7 13.9 5.8 13.8 Q3.2 13.4 2.2 9.2 Q1.4 5.6 4 4.3 Q6 3.4 8 5Z", "#ee4b45", () => {
      dot(13.2, 10, 2.4, 5, "#c02f43");
      dot(8, 14, 4, 1.4, "#c02f43");
      dot(5, 6.8, 1.3, 1.8, "#ff9a86");
      dot(4.7, 6.2, 0.5, 0.7, white);
    });
  },
  tomato({ form, dot }) {
    form("M8 4.2 C12 3.4 14.4 5.8 14.2 9 C14 12.2 11.6 13.8 8 13.8 C4.4 13.8 2 12.2 1.8 9 C1.6 5.8 4 3.4 8 4.2Z", "#f2583c", () => {
      dot(13.8, 10, 2, 4.6, "#cb3838");
      dot(8, 14.2, 5.4, 1.4, "#cb3838");
      dot(4.8, 7, 1.4, 1.2, "#ffab88");
    });
    form("M8 5.6 L5 6.4 L6 4.6 L3.6 3.4 L6.6 3.2 L8 1.4 L9.4 3.2 L12.4 3.4 L10 4.6 L11 6.4Z", "#59ad4a", () => dot(9.6, 5.4, 2, 1, "#378843"), ink, 0.6);
  },
  bread({ form, dot, line }) {
    form("M2.4 7.4 Q1.4 3.8 4.8 3.6 H11.4 Q14.8 3.8 13.8 7.2 Q13.4 7.8 13.4 8.4 V12.4 Q13.4 13.6 12.2 13.6 H4 Q2.8 13.6 2.8 12.4 V8.4 Q2.8 7.8 2.4 7.4Z", "#dd9447", () => {
      dot(13.4, 10, 1.4, 5, "#b56a35");
      dot(6.4, 4.6, 3.4, 0.8, "#ffd08a");
    });
    form("M4 7.2 Q3.4 5.2 5.2 5.2 H10.4 Q12 5.4 11.6 7.2 Q11.2 7.8 11.2 8.4 V11.4 Q11.2 12 10.6 12 H5 Q4.4 12 4.4 11.4 V8.4 Q4.4 7.8 4 7.2Z", "#ffe2ae", null, "#b56a35", 0.4);
    for (const [x, y] of [[6.2, 7.6], [9, 6.9], [8, 9.6], [5.9, 10.4], [9.9, 10]]) dot(x, y, 0.5, 0.35, "#eab873");
    line("M4.9 6.4 H7", "#fff5d9", 0.5);
  },
  cheese({ form, dot }) {
    form("M1.8 8.8 L12 3.4 Q14 4.8 14.2 8.8Z", "#ffe28a", () => dot(6, 7.6, 2, 0.6, "#fff4c4"));
    form("M1.8 8.8 H14.2 V12.6 Q14.2 13.2 13.6 13.2 H2.4 Q1.8 13.2 1.8 12.6Z", "#ffc947", () => {
      dot(8, 13.4, 7, 1, "#e69f33");
      dot(4.8, 11, 1.1, 1, "#e08f2d");
      dot(9.4, 10.3, 0.9, 0.8, "#e08f2d");
      dot(12.4, 12, 0.8, 0.8, "#e08f2d");
    });
    dot(10.8, 6.6, 0.9, 0.55, "#eab548");
  },
  fish({ form, dot, line }) {
    form("M11 8 L14.8 4.8 Q14.2 8 14.8 11.4Z", "#4f86cf", () => line("M12 8 L14.6 6.6 M12 8.4 L14.6 9.8", "#356aae", 0.4));
    form("M6 4.6 Q7.6 2.6 9.8 3.4 L9.4 5.4Z", "#4f86cf", null, ink, 0.6);
    form("M1.4 8.4 Q4 4.4 7.6 4.6 Q10.6 5 12 8 Q10.4 11.6 7 11.8 Q3.6 11.8 1.4 8.4Z", "#78b7ea", () => {
      dot(7, 11.6, 5, 1.6, "#dff2ff");
      dot(7.6, 5.2, 3, 0.8, "#a9dbff");
      for (const [x, y] of [[7, 7.4], [8.8, 7.2], [7.8, 9], [9.6, 8.8]]) line(`M${x} ${y - 0.7} q.8 .7 0 1.4`, "#4f86cf", 0.4);
    });
    line("M5.4 6.2 Q6.2 8 5.4 9.9", "#4f86cf", 0.5);
    dot(3.6, 7.6, 0.75, 0.8, ink);
    dot(3.4, 7.3, 0.26, 0.28, white);
  },
  milk({ form, dot, box, line }) {
    form("M5.4 1.8 H10.6 V4 Q12.4 5.6 12.4 7.4 V13 Q12.4 14 11.4 14 H4.6 Q3.6 14 3.6 13 V7.4 Q3.6 5.6 5.4 4Z", "#fdfdff", () => {
      dot(12.2, 10, 1.7, 5.6, "#c6d5ee");
      box(3, 8, 10, 3.2, 0, "#5fa3e6", null);
      dot(12.4, 9.6, 1.3, 2, "#4480c4");
    });
    box(4.9, 1.2, 6.2, 1.9, 0.6, "#ef6a5f", ink, 0.6);
    line("M5.2 6.4 V7.2 M5.2 11.8 V12.6", "#ffffff", 0.6);
    dot(8, 9.6, 1.4, 1, white);
  },
  egg({ form, dot }) {
    form("M8 2 C11 2 12.8 6.4 12.8 9.4 C12.8 12.4 10.8 14 8 14 C5.2 14 3.2 12.4 3.2 9.4 C3.2 6.4 5 2 8 2Z", "#fff1dc", () => {
      dot(12.4, 10, 2.2, 5, "#ecc9a8");
      dot(8, 14.4, 4.6, 1.6, "#ecc9a8");
      dot(6.2, 5.8, 1, 1.6, "#ffffff");
    });
  },
  flower({ form, dot, line, ellipse, at }) {
    line("M8 8 Q7.6 11.4 8.2 14.4", ink, 1.8);
    line("M8 8 Q7.6 11.4 8.2 14.4", "#58aa4b", 0.9);
    form("M8 12.8 Q9.4 9.8 12.4 10.4 Q11.4 13 8 12.8Z", "#7ccb57", null, ink, 0.55);
    for (let i = 0; i < 6; i++) at(8, 5.8, (i * Math.PI) / 3, () => form(ellipse(0, -2.6, 1.45, 1.9), i > 2 ? "#e65aa0" : "#ff86bd", () => dot(-0.4, -3.4, 0.6, 0.8, "#ffc0dd"), ink, 0.6));
    form(ellipse(8, 5.8, 1.55, 1.55), "#ffd04f", () => dot(8.6, 6.5, 1.1, 0.9, "#eb9d38"), ink, 0.55);
  },
  coffee(k) {
    cup(k, "#fdf6ea", "#d8c6cf", "#6f3f2c", "#93593a");
  },
  tea(k) {
    cup(k, "#d9f0e4", "#94c7b8", "#c98433", "#eab35c");
    k.line("M9.6 6.4 Q10.6 8.6 10.2 9.6", white, 0.4);
    k.box(9.3, 9.4, 2, 2, 0.3, "#ffe7a0", ink, 0.45);
  },
  cake({ form, dot, line, box }) {
    line("M8 1.8 V4.6", ink, 1.7);
    line("M8 2.6 V4.6", "#7cc4f0", 0.9);
    form("M8 0 Q9.2 1.3 8 2.2 Q6.8 1.3 8 0Z", "#ffb33d", null, ink, 0.4);
    form("M2.6 6.6 Q2.6 4.6 8 4.6 Q13.4 4.6 13.4 6.6 V12.6 Q8 14.4 2.6 12.6Z", "#ffc9a3", () => {
      dot(13.4, 10, 1.6, 5, "#e29a7c");
      line("M2 10 Q8 11.8 14 10", "#ff7da6", 1);
    });
    form("M2.6 6.6 Q2.6 4.4 8 4.4 Q13.4 4.4 13.4 6.6 V8 Q12.6 9.4 11.6 8.2 Q10.6 10 9.4 8.6 Q8 10.4 6.6 8.6 Q5.4 10 4.4 8.2 Q3.2 9.4 2.6 8Z", "#ffa9cb", () => dot(6, 5.6, 2.6, 0.7, "#ffd9e8"), ink, 0.6);
    box(1.2, 12.6, 13.6, 1.5, 0.7, "#dbe5f2", ink, 0.6);
    for (const [x, y] of [[5, 6.6], [10.6, 6.4], [8.2, 7.2]]) dot(x, y, 0.32, 0.32, "#fff36f");
  },
  sandwich({ form, dot, line }) {
    // Cut corner to corner, so it can never be read as a hamburger.
    form("M1.6 12.2 L13.2 2.6 Q14.4 2.2 14.4 3.6 V12.2Z", "#c98845", null, ink, 0.72);
    form("M1.4 12.9 L14.4 12.9 V13.6 Q14.4 14.2 13.6 14.2 H2.4 Q1.2 14.2 1.4 12.9Z", "#e9ae68", null, ink, 0.6);
    form("M1 11.6 Q2.6 13.4 4.2 12 Q6 13.6 7.8 12 Q9.6 13.6 11.4 12 Q13 13.4 15 11.6 L14.6 10.6 H1.6Z", "#7ecb54", null, ink, 0.5);
    form("M1.8 10.2 H14.4 V11.5 H11.6 L10.2 12.5 L8.8 11.5 H1.8Z", "#ffd257", null, ink, 0.5);
    form("M2.2 9.2 H14.4 V10.5 H2.2Z", "#f0776a", null, ink, 0.5);
    form("M2 9.4 Q1 9.3 1.9 8.4 L11.2 1.5 Q14.4 0 14.4 3.2 V8.4 Q14.4 9.4 13.4 9.4Z", "#dd9a50", null);
    form("M4.2 8.3 L11.8 2.6 Q13.2 1.9 13.2 3.4 V7.6 Q13.2 8.3 12.5 8.3Z", "#ffe6b8", () => {
      for (const [x, y] of [[11.4, 4.4], [9.4, 6.2], [11.8, 6.8], [7.2, 7.4]]) dot(x, y, 0.42, 0.32, "#efc484");
      line("M6.6 7 L10.4 4.2", "#fff6dd", 0.5);
    }, null);
  },
  juice({ form, dot, line, ellipse }) {
    line("M8.8 7 L11 .9 L13 1.4", ink, 1.7);
    line("M8.8 7 L11 .9 L13 1.4", "#ff7f8f", 0.85);
    form("M3.6 4.4 H12.4 L11.6 13 Q11.5 14 10.4 14 H5.6 Q4.5 14 4.4 13Z", "#e4f6ff", () => {
      form("M3 6.6 H13 V15 H3Z", "#ffa53d", null, null);
      dot(11.8, 11, 1.4, 4.4, "#ec7a2f");
      dot(8, 6.6, 4.6, 0.7, "#ffcf7a");
      line("M5.4 8 L5.8 12", "#ffe0a6", 0.7);
    });
    form(ellipse(4, 4.4, 2.3, 2.3), "#ffbb4f", () => {
      dot(4, 4.4, 1.6, 1.6, "#ffe3a0");
      line("M4 2.9 V5.9 M2.6 3.7 L5.4 5.1 M5.4 3.7 L2.6 5.1", "#ff9f35", 0.35);
    }, ink, 0.55);
  },
  box({ form, dot, line, box, round }) {
    form("M2 5.4 L4 3 H12 L14 5.4Z", "#e8b479", () => line("M8 3 V5.4", "#fff0c9", 1.8));
    form(round(2, 5.4, 12, 8.4, 0.8), "#cf8f54", () => {
      dot(14, 10, 1.6, 6, "#a96a3e");
      box(6.9, 5, 2.2, 9, 0, "#f7dba6", null);
      line("M3.6 11.6 H5.4 M3.6 12.6 H4.8", "#8f5533", 0.5);
    });
  },
  lamp({ form, dot, line, box }) {
    dot(8, 6.4, 7, 5.6, "#ffe88a40");
    line("M8 8 V12.6", ink, 1.9);
    line("M8 8 V12.6", "#7f8bab", 0.9);
    box(4.6, 12.2, 6.8, 1.9, 0.9, "#6f7b9b", ink, 0.6);
    form("M5.6 2 H10.4 L13 8 Q8 9.4 3 8Z", "#ffcf55", () => {
      dot(12.2, 6.4, 1.8, 4, "#eda13e");
      line("M6.4 3 L5.2 7", "#fff1b0", 0.9);
    });
  },
  pillow({ form, dot, line }) {
    form("M2 4.4 Q3 3.4 4.6 4.2 Q8 5 11.4 4.2 Q13 3.4 14 4.4 Q14.8 5.4 13.9 6.8 Q13.3 8.2 13.9 9.8 Q14.8 11.4 14 12.2 Q13 13 11.4 12.4 Q8 11.6 4.6 12.4 Q3 13 2 12.2 Q1.2 11.4 2.1 9.8 Q2.7 8.2 2.1 6.8 Q1.2 5.4 2 4.4Z", "#a9c4f7", () => {
      dot(8, 12.8, 7, 1.8, "#7f9ddd");
      dot(13.6, 9, 1.2, 4, "#7f9ddd");
      dot(6, 6, 2.6, 0.9, "#dbe8ff");
    });
    line("M3.2 5.6 L4.6 6.6 M12.8 5.6 L11.4 6.6 M3.2 11 L4.6 10.2 M12.8 11 L11.4 10.2", "#6d8ad0", 0.5);
  },
  mirror({ form, dot, ellipse, box, clip, paint }) {
    box(6.9, 11, 2.2, 3.4, 1, "#b87745", ink, 0.6);
    form(ellipse(8, 6.8, 5, 5.8), "#d99a55", () => dot(12.6, 8, 1.6, 5, "#a9693c"));
    const glass = form(ellipse(8, 6.8, 3.7, 4.5), "#bdebf6", null, ink, 0.5);
    clip(glass, () => {
      paint("M4 10 L9.4 1.6 H11 L5.4 11Z", "#f2feff", null);
      dot(10.8, 9.8, 1.8, 2.6, "#8fcfe2");
    });
  },
  key({ line, form, dot, ellipse, at }) {
    at(8, 8, Math.PI / 4, () => {
      const blade = "M0 -1 V6.6 M0 3.9 H2.2 M0 6.2 H2.6";
      line(blade, ink, 2.8);
      line(blade, "#f3b83a", 1.5);
      line("M-.4 0 V6.4", "#ffe28c", 0.4);
      form(ellipse(0, -3.8, 3, 2.9), "#ffcb4d", () => {
        dot(1.6, -2.8, 2, 2.4, "#dd9432");
        dot(-1.2, -5.2, 1, 0.6, "#fff0ad");
      });
      form(ellipse(0, -4, 1.1, 1.1), "#8a5530", null, ink, 0.5);
    });
  },
  phone({ box, clip, dot, paint }) {
    box(4.2, 1.2, 7.6, 13.4, 1.7, "#3b4460");
    const screen = box(5.2, 2.8, 5.6, 9.2, 0.6, "#79d6f5", ink, 0.4);
    clip(screen, () => {
      paint("M5 9 Q7 6.8 8.6 9 Q9.6 7.6 11 9 V13 H5Z", "#5cba79", null);
      dot(9.2, 5, 1, 1, "#fff0a0");
      paint("M5 7 L8.4 2.6 H9.6 L5 9Z", "#ffffff55", null);
    });
    dot(8, 13.3, 0.6, 0.6, "#a9b4d2");
  },
  umbrella({ form, line, dot }) {
    const handle = "M8 6 V12.6 Q8 14.2 6.6 14.2 Q5.4 14.2 5.4 12.9";
    line(handle, ink, 1.8);
    line(handle, "#b87745", 0.9);
    line("M8 1 V2.4", ink, 0.9);
    form("M1.4 8.4 Q1.6 2 8 2 Q14.4 2 14.6 8.4 Q13.4 7.2 12.3 8.4 Q11.2 7.2 10.1 8.4 Q9 7.2 8 8.4 Q7 7.2 5.9 8.4 Q4.8 7.2 3.7 8.4 Q2.6 7.2 1.4 8.4Z", "#ee5566", () => {
      form("M8 2 Q12.6 3 12.3 8.6 H8Z", "#c93c58", null, null);
      form("M8 2 Q3.6 3 3.7 8.6 H5.9 Q5.6 4 8 2Z", "#ff8d92", null, null);
      dot(14.4, 6, 1.4, 4, "#a92d50");
    });
  },
  wallet({ form, dot, line, box, round }) {
    form("M3 4.2 L12 2.8 Q12.8 2.8 12.8 3.8 V5Z", "#7fc08b", null, ink, 0.55);
    form(round(1.8, 4.4, 12.4, 9, 1.4), "#a8683f", () => {
      box(1.8, 4.2, 12.4, 2, 0, "#c5865a", null);
      dot(8, 13.8, 7.4, 1.2, "#7c4730");
      line("M3 7.2 H10.4 M3 11.8 H12", "#e6b98a", 0.35);
    });
    form(round(9.8, 7.2, 5, 3.4, 1.2), "#c5865a", null, ink, 0.6);
    dot(11.6, 8.9, 0.7, 0.7, "#ffd35c");
  },
  glasses({ line, form, dot, ellipse }) {
    line("M1.6 7.4 L2.6 4.8 M14.4 7.4 L13.4 4.8", ink, 1);
    line("M6.8 8.2 Q8 7 9.2 8.2", ink, 1.1);
    for (const x of [4.4, 11.6]) form(ellipse(x, 8.8, 2.7, 2.6), "#bfeaf6", () => {
      dot(x + 1, 10.4, 2, 1.4, "#8cc9de");
      line(`M${x - 1.6} 9 L${x - 0.2} 7.4`, "#ffffff", 0.7);
    }, "#4a3560", 1.1);
  },
  suitcase({ form, line, box, dot, round }) {
    line("M6 4.4 V2.6 Q6 1.8 6.8 1.8 H9.2 Q10 1.8 10 2.6 V4.4", ink, 1.1);
    form(round(1.6, 4.2, 12.8, 9.2, 1.6), "#d9704d", () => {
      dot(14.6, 10, 1.7, 6, "#a94a3f");
      dot(8, 13.7, 7.4, 1.2, "#a94a3f");
      dot(5, 5.1, 2.4, 0.4, "#ffab83");
      for (const x of [3.6, 10.8]) box(x, 4, 1.6, 9.6, 0, "#f8c767", ink, 0.45);
    });
    box(6.8, 7.4, 2.4, 1.7, 0.4, "#ffe3a1", ink, 0.45);
  },
  camera({ box, form, dot, ellipse, round }) {
    box(5.4, 2.4, 5.2, 3, 0.9, "#5a6587", ink, 0.6);
    form(round(1.4, 4.4, 13.2, 9, 1.6), "#4a5473", () => {
      box(1, 6.8, 14, 3.9, 0, "#e98a5b", null);
      dot(14.6, 9, 1, 5, "#33203c40");
      dot(5, 5.3, 2.4, 0.4, "#8a96b8");
    });
    form(ellipse(8, 8.8, 3.3, 3.3), "#e8eef7", null);
    form(ellipse(8, 8.8, 2.2, 2.2), "#3f8fc4", () => {
      dot(8.6, 9.6, 1.6, 1.6, "#2a5f98");
      dot(7.2, 8, 0.7, 0.6, "#d6f5ff");
    }, ink, 0.5);
    dot(12.6, 5.7, 0.7, 0.55, "#ffe06a");
  },
  ticket({ form, line, dot, at }) {
    at(8, 8, -0.18, () => {
      form("M-6.6 -3.4 H6.6 V-1.2 Q5.4 -1 5.4 0 Q5.4 1 6.6 1.2 V3.4 H-6.6 V1.2 Q-5.4 1 -5.4 0 Q-5.4 -1 -6.6 -1.2Z", "#ffe19a", () => {
        dot(0, 3.8, 7, 0.9, "#eebb62");
        line("M2.2 -3.4 V3.4", "#c98a48", 0.4);
      });
      line("M-4 -1.4 H1 M-4 .2 H.2 M-4 1.7 H-1.4", "#b0683f", 0.6);
      form("M4 -1.2 L4.5 -.2 L5.4 0 L4.6 .6 L4.8 1.6 L4 1.1 L3.2 1.6 L3.4 .6 L2.8 0 L3.6 -.2Z", "#ee5d56", null, null);
    });
  },
  map({ form, line, dot }) {
    form("M1.6 4 L5.6 2.6 V12.4 L1.6 13.8Z", "#ffeec0", null, ink, 0.6);
    form("M5.6 2.6 L10.4 4 V13.8 L5.6 12.4Z", "#ecd090", null, ink, 0.6);
    form("M10.4 4 L14.4 2.6 V12.4 L10.4 13.8Z", "#ffeec0", null, ink, 0.6);
    dot(3.4, 10.8, 1.2, 1.4, "#8fce7d");
    dot(12.4, 5.8, 1.2, 1.2, "#7cc6e8");
    line("M3.4 7.6 Q6 5.4 7.6 8 Q9 10.4 11 9.4", "#e0685a", 0.6);
    line("M11.2 8.6 L13 10.6 M13 8.6 L11.2 10.6", "#cf3d47", 0.85);
  },
  medicine({ form, box, dot, line, round }) {
    form(round(4.2, 5, 7.6, 9.2, 1.5), "#ef8a4c", () => {
      box(4, 7.2, 8, 4.8, 0, white, null);
      dot(11.8, 10, 1.1, 5.4, "#c4602f66");
    });
    box(3.8, 1.8, 8.4, 3.2, 0.8, "#f4f7fd", ink);
    line("M5.6 2.8 V4.2 M7.2 2.8 V4.2 M8.8 2.8 V4.2 M10.4 2.8 V4.2", "#aebad3", 0.45);
    line("M7.8 8.2 V11 M6.4 9.6 H9.2", "#e5484f", 1.1);
  },
  bandage({ form, dot, at, box, round }) {
    at(8, 8, -0.6, () => {
      form(round(-6.8, -2.5, 13.6, 5, 2.5), "#f3b98c", () => {
        dot(0, 2.8, 7, 1.2, "#d6885f");
        dot(-3.6, -1.7, 2, 0.4, "#ffe0c2");
      });
      box(-2.3, -2.1, 4.6, 4.2, 0.5, "#ffe9d2", "#d6885f", 0.45);
      for (const [x, y] of [[-1, -0.9], [1, -0.9], [0, 0.1], [-1, 1.1], [1, 1.1], [-4.4, 0], [4.4, 0]]) dot(x, y, 0.32, 0.32, "#d6885f");
    });
  },
  thermometer({ line, dot, form, ellipse, at }) {
    at(8, 8, 0.6, () => {
      line("M0 -6 V3", ink, 4.3);
      line("M0 -6 V3", "#f3f8ff", 2.9);
      form(ellipse(0, 4.4, 2.5, 2.5), "#ee4d55", () => {
        dot(0.9, 5.4, 1.9, 1.7, "#bd3049");
        dot(-0.8, 3.6, 0.6, 0.6, "#ffb1ad");
      });
      line("M0 -2.6 V4", "#ee4d55", 1.2);
      line("M.7 -5.4 h.8 M.7 -3.9 h.8 M.7 -2.4 h.8 M.7 -.9 h.8", "#7d8bab", 0.35);
    });
  },
  gift({ form, dot, box, round }) {
    form(round(2.4, 7, 11.2, 7, 0.8), "#5a9ce6", () => {
      dot(13.8, 11, 1.5, 5, "#3c74bf");
      box(6.8, 6, 2.4, 9, 0, "#ffd355", null);
      box(2, 7, 12, 1.4, 0, "#2b4f8c40", null);
    });
    form(round(1.6, 4.8, 12.8, 2.9, 0.7), "#79b7f5", () => box(6.8, 4, 2.4, 5, 0, "#ffe388", null));
    form("M8 4.6 Q3.4 5 3.6 2.8 Q4.2 .8 6.4 2.2 Q7.6 3.2 8 4.6Z M8 4.6 Q12.6 5 12.4 2.8 Q11.8 .8 9.6 2.2 Q8.4 3.2 8 4.6Z", "#ffd355", null, ink, 0.6);
    form("M7 3.6 H9 V5.4 H7Z", "#eda13e", null, ink, 0.5);
  },
  candle({ form, dot, line, round }) {
    dot(8, 3.6, 4.4, 3.8, "#ffdf7a45");
    form(round(5.6, 5.6, 4.8, 7.2, 0.7), "#fff3dc", () => {
      dot(10.6, 9, 1.4, 5, "#e6c8b4");
      form("M5 5 H8.6 V7 Q8.2 8 7.6 7 Q7.2 9 6.4 8 L5 7.6Z", "#ffffff", null, null);
    });
    line("M8 5.6 V4.2", ink, 0.6);
    form("M8 .8 Q10.4 3 8 4.8 Q5.6 3 8 .8Z", "#ffae35", () => dot(8, 4, 0.8, 1.2, "#fff2a4"), ink, 0.5);
    form("M2.6 12 H13.4 Q13.2 14.2 11.4 14.2 H4.6 Q2.8 14.2 2.6 12Z", "#c98a4c", () => dot(12.4, 13.4, 2, 1.4, "#99613a"), ink, 0.65);
  },
  guitar({ form, dot, line, at, box, ellipse }) {
    at(8, 8, 0.62, () => {
      box(-0.8, -8, 1.6, 9, 0.3, "#8a5233", ink, 0.6);
      box(-1.25, -8.8, 2.5, 2.3, 0.5, "#6a3c2a", ink, 0.55);
      form("M0 -1.4 Q3.2 -1.8 2.9 .6 Q2.6 1.8 3.4 2.8 Q4.4 6.8 0 6.8 Q-4.4 6.8 -3.4 2.8 Q-2.6 1.8 -2.9 .6 Q-3.2 -1.8 0 -1.4Z", "#eda34f", () => {
        dot(3.4, 4.4, 1.5, 4, "#c0713a");
        dot(-1.6, 0, 1, 0.6, "#ffd596");
      });
      form(ellipse(0, 1.9, 1.1, 1.1), "#5c3327", null, ink, 0.4);
      box(-1.4, 4.4, 2.8, 0.9, 0.3, "#6a3c2a", null);
      line("M-.35 -7 V4.8 M.35 -7 V4.8", "#fff1cf", 0.22);
    });
  },
  letter({ form, dot, line, round }) {
    form(round(1.6, 3.6, 12.8, 9.4, 0.9), "#fff6e2", () => {
      dot(8, 13.4, 7.4, 1.2, "#e2c9ae");
      line("M2.2 12.4 L6.4 8.2 M13.8 12.4 L9.6 8.2", "#d8b99b", 0.5);
    });
    form("M1.9 4.2 L8 9 L14.1 4.2 Q13.8 3.6 13.2 3.6 H2.8 Q2.2 3.6 1.9 4.2Z", "#ffe7c2", null, ink, 0.6);
    form("M8 10.9 Q5.6 9.2 6.4 7.8 Q7.4 6.8 8 8 Q8.6 6.8 9.6 7.8 Q10.4 9.2 8 10.9Z", "#ef5566", null, ink, 0.45);
  },
  coin({ form, dot, ellipse, paint, line }) {
    form(ellipse(8.4, 8.2, 5.8, 5.8), "#d98d2f", null);
    form(ellipse(7.6, 7.8, 5.6, 5.7), "#ffca45", () => dot(10.4, 10.6, 4, 3.6, "#f1ab38"));
    line("M3.9 6.8 Q4.6 4.4 6.8 3.7", "#fff3b4", 0.8);
    paint("M7.6 4.6 L8.6 6.8 L11 7 L9.2 8.6 L9.8 11 L7.6 9.7 L5.4 11 L6 8.6 L4.2 7 L6.6 6.8Z", "#ffe894", "#d18a2c", 0.5);
  },
  watch({ box, form, line, dot, ellipse, round }) {
    form(round(5.6, 0.8, 4.8, 14.4, 1.3), "#7a5bc0", () => dot(10.4, 8, 1.2, 8, "#54398f"));
    line("M7.4 12.9 h1.2 M7.4 2.9 h1.2", ink, 0.45);
    box(12.1, 7.2, 1.2, 1.6, 0.4, "#e59d3c", ink, 0.45);
    form(ellipse(8, 8, 4.4, 4.4), "#ffcf5c", () => dot(9.6, 9.8, 3.6, 3, "#e59d3c"));
    form(ellipse(8, 8, 3.1, 3.1), "#fffaf0", null, ink, 0.45);
    line("M8 8 V5.9 M8 8 L9.6 8.9", ink, 0.6);
    for (const [x, y] of [[8, 5.4], [10.6, 8], [8, 10.6], [5.4, 8]]) dot(x, y, 0.24, 0.24, "#b98452");
  },
  notebook({ form, box, dot, line, round }) {
    box(4, 2, 9.8, 12.2, 1, "#f6f0e2", ink, 0.6);
    form(round(2.8, 1.4, 10.2, 12.4, 1.2), "#4db076", () => {
      dot(13.2, 8, 1.3, 8, "#2f8560");
      box(2, 1, 2.7, 13, 0, "#2f8560", null);
    });
    box(6, 4, 5.2, 3.6, 0.5, "#fff6dc", ink, 0.45);
    line("M7 5.2 H10.2 M7 6.4 H9.2", "#7c97a0", 0.45);
    for (const y of [3.4, 6.2, 9, 11.8]) line(`M1.9 ${y} H3.7`, ink, 0.75);
  },
};

function cup({ form, dot, line, ellipse }, china, shade, drink, crema) {
  line("M6 3.8 Q5 2.8 6 1.6 M9 3.8 Q8 2.6 9 1.2", "#ffffffb8", 0.7);
  form(ellipse(7.4, 13, 6.2, 1.3), china, () => dot(8, 13.8, 6, 0.8, shade), ink, 0.6);
  line("M11.4 7 Q14.6 6.8 14 9 Q13.4 10.8 10.8 10.4", ink, 2.1);
  line("M11.4 7 Q14.6 6.8 14 9 Q13.4 10.8 10.8 10.4", china, 0.8);
  form("M2.4 5.8 H12.2 Q12.4 12.6 7.3 12.6 Q2.2 12.6 2.4 5.8Z", china, () => {
    dot(11.8, 9.4, 1.7, 4, shade);
    dot(4, 8.6, 0.6, 1.8, "#ffffff");
  });
  form(ellipse(7.3, 5.8, 4.9, 1.45), drink, () => dot(6.4, 5.7, 2.4, 0.6, crema), ink, 0.6);
}

export const LESSON_ITEM_IDS = Object.keys(painters);

/** Draw an item into a square `size` units wide. False when it has no art. */
export function drawLessonItem(ctx, itemId, size = 16) {
  const painter = painters[itemId];
  if (!painter) return false;
  ctx.save();
  ctx.scale(size / 16, size / 16);
  painter(figure(ctx, ink, 0.72));
  ctx.restore();
  return true;
}

/** One pickup for the floor, standing on a small shadow. */
export function createLessonItemCanvas(itemId, scale = 8) {
  const ctx = surface(16, 16, scale);
  const k = figure(ctx, ink, 0.72);
  k.dot(8, 14.6, 5.2, 1.2, "#26183238");
  ctx.save();
  ctx.translate(1, 0.4);
  drawLessonItem(ctx, itemId, 14);
  ctx.restore();
  return ctx.canvas;
}
