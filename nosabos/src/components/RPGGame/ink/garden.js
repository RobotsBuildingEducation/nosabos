import { blossom, block, ink, paper, gold, rouge } from "./studio";

// Break a canopy into light masses, then cut the boundaries with clusters
// of spiky leaves. No per-frame work; only the branches move in the wind.
function spray(b, x, y, r, colors, level) {
  const { rand, fill, at, pick } = b;
  at(x, y, rand(-0.24, 0.24), () => {
    for (let band = 0; band < 3; band++) {
      const top = band === 2;
      const shade = colors[Math.min(4, level + band)];
      const rx = r * (1 - band * 0.15);
      const ry = rx * (top ? 0.39 : 0.58);
      const cy = -r * band * 0.17;
      const cx = cy * 0.58;
      let path = "";
      for (let i = 0; i < 44; i++) {
        const a = (i * Math.PI) / 22;
        const distance = rand(0.87, 1.1) * (i % 2 ? 0.91 : 1.08);
        const u = cx + rx * Math.cos(a) * distance,
          v = cy + ry * Math.sin(a) * distance;
        path += (i ? " L" : "M") + u + " " + v;
      }
      fill(path + "Z", shade);
      for (let i = 0; i < 23; i++) {
        const a = rand(-3.3, 3.3);
        at(
          cx + Math.cos(a) * rx * rand(0.72, 1.09),
          cy + Math.sin(a) * ry * rand(0.86, 1.08),
          a,
          () =>
            fill("M-1 -.2 Q.08 -1 .99 -.34 L.48 -.08 L1.1 .31L.1 .6Z", shade),
          rand(0.065, 0.2) * r,
        );
      }
    }
    const shape = "M-1 0Q-.19 -.78 1 -.29 Q.18 .58 -1 0";
    for (let j = 0; j < 28; j++) {
      const u = rand(-0.87, 0.87);
      const v = rand(-0.9, 0.5) * (1 - u * u);
      at(
        u * r,
        v * r,
        rand(-1, 0.32),
        () =>
          fill(shape, pick(v < -0.32 ? colors.slice(-2) : colors.slice(1, 4))),
        rand(0.05, 0.145) * r,
      );
    }
  });
}
export function canopy(b, pink) {
  const { style: s, fill, line, paint, rand } = b;
  const c = pink ? s.blossom : s.leaves;
  paint(
    "M32 99 Q45 97 46 79 L36 65 14 54 36 59 23 36 40 55 48 60 47 31 55 57 68 44 64 58 85 43 78 56 55 74 56 89 68 98 55 96 51 99 44 97Z",
    s.wood[0],
    ink,
    1.3,
  );
  fill(
    "M35 98L44 92 47 78 38 63 51 77 49 89 43 96Z M52 91L53 78 56 91 61 96Z",
    s.wood[1],
  );
  line("M41 96 L45 92 48 82 M56 69 L69 58", s.wood[2], 0.9);
  const clusters = [
    [21, 55, 18, 0],
    [77, 55, 19, 0],
    [49, 54, 25, 0],
    [39, 40, 32, 0],
    [66, 35, 27, 0],
    [80, 39, 16, 1],
    [17, 40, 14, 1],
    [30, 28, 19, 1],
    [52, 33, 18, 1],
    [63, 24, 23, 1],
    [44, 20, 19, 2],
    [29, 49, 19, 1],
    [56, 47, 18, 1],
  ];
  for (const [x, y, r, l] of clusters) {
    spray(b, x + rand(-2, 2), y + rand(-3, 3), r, c, l);
    if (pink)
      for (let j = 0; j < 5; j++)
        blossom(
          b,
          x + rand(-r * 0.7, r * 0.7),
          y + rand(-4, 6),
          rand(0.75, 1.75),
          b.pick([paper, c[3], c[4]]),
        );
  }
  for (let j = 0; j < 3; j++) spray(b, 36 + j * 13, 93, 9, s.leaves, j % 2);
}
export function bush(b, name) {
  const c = name === "azalea" ? b.style.blossom : b.style.leaves;
  for (const [x, y, r, l] of [
    [29, 60, 27, 0],
    [63, 54, 31, 0],
    [79, 66, 17, 1],
    [46, 73, 17, 1],
    [40, 42, 24, 1],
    [22, 54, 15, 2],
    [67, 48, 19, 1],
  ])
    spray(b, x, y, r, c, l);
  for (let j = 0; j < 19; j++)
    blossom(
      b,
      b.rand(11, 89),
      b.rand(40, 78),
      b.rand(1.8, 3.6),
      b.pick([paper, c[4], "#ff826b"]),
    );
}
export function planter(b, type) {
  const { fill, paint, at, rand, line, style: s } = b;
  const hanging = type === "basket" || type === "ivy";
  if (hanging) line("M29 54 L50 0 71 54", ink, 1.55);
  if (type !== "daisies") {
    const clay = type === "plant" ? rouge : s.wood;
    block(b, 28, 56, 44, 31, 10, clay);
    block(b, 23, 50, 54, 9, 8, clay);
    b.rect(29, 70, 41, 2, gold);
    b.rect(29, 86, 41, 1, gold);
    blossom(b, 50, 78, 6, paper);
  }
  for (let j = 0; j < 23; j++) {
    const height = rand(18, 47);
    at(
      50 + rand(-12, 12),
      type === "daisies" ? 85 : 55,
      rand(-1.38, 1.38) + (hanging && j % 3 === 0 ? Math.PI : 0),
      () => {
        paint(
          "M0 0Q-15 -25 -3 -42L1 -47Q1 -42 6 -31 Q10 -15 0 0",
          s.leaves[(j % 2) + 1],
          "#193457",
          1,
        );
        fill("M0 -1L1 -47Q0 -38 6 -30 Q10 -13 0 -1", s.leaves[(j % 2) + 2]);
        line("M0 -10L1 -38", s.leaves[4], 0.68);
      },
      height / 48,
    );
  }
  if (type !== "plant")
    for (let i = 0; i < 28; i++) {
      const x = rand(12, 88),
        y = rand(20, 50) + (type === "daisies" ? 23 : 0);
      blossom(b, x, y, rand(3, 8), b.pick(["#ff5741", gold, paper, paper]));
    }
}
