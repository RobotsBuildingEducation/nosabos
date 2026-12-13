import { brush, line, oval, polygon, rect } from "./pixelArt.js";
import { celFill, paintCrown } from "./smoothArt.js";

export function agave(ctx, x, y, size) {
  for (let i = -4; i <= 4; i++) {
    const tipX = x + Math.sin(i * 0.37) * size;
    const tipY = y - (Math.cos(i * 0.28) * 0.73 + 0.15) * size;
    polygon(ctx, "#285453", [x - 3, y, tipX, tipY, x + i * 0.18 * size + 3, y - 3, x + 3, y]);
    polygon(ctx, i % 2 ? "#649587" : "#82a78a", [x, y - 1, tipX, tipY, (tipX + x) / 2 + 2, (tipY + y) / 2]);
    rect(ctx, "#ccc295", tipX, tipY);
  }
}

export function marigolds(ctx, x, y, width, count, rand) {
  for (let i = 0; i < count; i++) {
    const bx = x + rand(0, width),
      h = rand(4, 14),
      sway = rand(-4, 4);
    line(ctx, "#405e50", bx, y, bx + sway, y - h);
    line(ctx, "#679071", bx + sway / 2, y - h / 2, bx + sway / 2 - 3, y - h / 2 - 2);
    rect(ctx, "#b8583c", bx + sway - 2, y - h, 5, 3);
    rect(ctx, i % 3 ? "#f6a343" : "#e5793b", bx + sway - 2, y - h - 1, 4, 3);
    rect(ctx, "#ffce66", bx + sway - 1, y - h - 2, 2, 2);
  }
}

export function corn(ctx, x, y, h, rand) {
  const tilt = rand(-3, 3);
  line(ctx, "#355448", x, y, x + tilt, y - h, 2);
  line(ctx, "#aec063", x, y, x + tilt, y - h, 0.7);
  for (let i = 0; i < 5; i++) {
    const side = i % 2 ? 1 : -1;
    const cy = y - h * (0.13 + i * 0.145);
    const reach = rand(7, 13) * side;
    const green = celFill(ctx, x + reach, cy - 11, x, cy + 3,
      side > 0 ? "#a7c56c" : "#86b76b", side > 0 ? "#69924e" : "#42795a", "#2c5844");
    polygon(ctx, green, [
      x,
      cy + 2,
      x + reach * 0.55,
      cy - 8,
      x + reach,
      cy - 11,
      x + reach * 1.16,
      cy - 8,
      x + reach * 0.65,
      cy - 7,
      x,
      cy + 5,
    ]);
    if (i === 2) {
      oval(ctx, celFill(ctx, x + 1, cy - 6, x + 5, cy - 3, "#ffdf75", "#e7aa43", "#9e632e"), x + 3, cy - 3, 2, 4);
      line(ctx, "#f2c56e", x + 3, cy - 5, x + 3, cy - 2);
    }
  }
  for (let i = -2; i <= 2; i++)
    line(ctx, "#d3b575", x + tilt, y - h + 3, x + tilt + i * 2, y - h - 3 + Math.abs(i));
}

export function jacaranda(ctx, x, ground, scale, rand) {
  ctx.save();
  ctx.translate(x, ground);
  ctx.scale(scale, scale);
  const bark = "#584052",
    lit = "#a47774";
  const limb = (points, ridge) => {
    polygon(ctx, celFill(ctx, -8, -35, 11, -28, "#89576a", bark, "#382a46"), points);
    polygon(ctx, lit, ridge);
  };
  limb(
    [
      -18, 0, -9, -15, -11, -38, -6, -60, -14, -83, -10, -104, -3, -89, 3, -67, 12, -91, 20, -112, 26, -120,
      22, -99, 16, -77, 6, -55, 3, -30, 5, -10, 18, 1, 2, -2, -6, -4,
    ],
    [-13, -1, -6, -14, -7, -39, -2, -64, -7, -80, 1, -67, 1, -50, -2, -36, -1, -13],
  );
  limb(
    [
      -4, -64, -25, -88, -45, -99, -58, -115, -48, -110, -39, -102, -26, -100, -39, -117, -32, -115, -18, -98,
      -6, -94, 2, -75,
    ],
    [-4, -75, -22, -96, -41, -101, -29, -98, -18, -94],
  );
  limb(
    [5, -55, 19, -65, 36, -88, 53, -95, 65, -110, 60, -96, 44, -87, 37, -76, 22, -59, 4, -48],
    [11, -57, 30, -73, 40, -88, 52, -91, 37, -83, 34, -74],
  );
  for (let i = 0; i < 22; i++) {
    const by = rand(-53, -4),
      bx = rand(-6, 1);
    line(ctx, "#725260", bx, by, bx - 2, by + rand(3, 10));
  }
  // Irregular, overlapping blossom sprays leave openings between the boughs.
  const crowns = [
    [-55, -119, 27, 14],
    [-39, -131, 26, 16],
    [-20, -123, 26, 13],
    [-13, -146, 30, 17],
    [12, -148, 31, 20],
    [34, -139, 26, 15],
    [53, -125, 25, 15],
    [68, -115, 22, 13],
    [41, -109, 17, 11],
    [-60, -105, 17, 9],
    [-22, -110, 20, 11],
    [8, -128, 22, 14],
  ];
  for (const [cx, cy, rx, ry] of crowns) {
    // A shared light plane across a spray keeps the small blossoms
    // together as one volume, even where they break the silhouette.
    paintCrown(ctx, cx, cy + 2, rx * 1.07, ry * 1.17, "#ff9ec0", "#d84c96", "#582058");
    for (let i = 0; i < 72; i++) {
      const a = rand(0, Math.PI * 2),
        r = Math.sqrt(rand());
      const dx = Math.cos(a) * r,
        dy = Math.sin(a) * r;
      const light = dy + dx * 0.35;
      const accent = rand() < 0.24;
      const c = light < -0.4 ? (accent ? "#ffe5cd" : "#ff9ec0")
        : light < 0.38 ? (accent ? "#ff7b97" : "#d84c96") : (accent ? "#9f3576" : "#582058");
      const bx = cx + dx * rx,
        by = cy + dy * ry;
      const length = rand(4, 12), lift = rand(-5, 2), breadth = rand(3, 7), bend = rand(-3, 2);
      if (r > 0.89 || accent) brush(ctx, c, bx - 4, by + 1, length, lift, breadth, bend);
      if (i % 4 === 0 && light < 0) brush(ctx, "#efabbb", bx - 3, by - 1, 4, -2, 1.5, -0.7);
      if (i % 5 === 0 && light < 0.25) rect(ctx, "#ffd0bd", bx - 2, by - 2, 2);
    }
    for (let i = 0; i < 5; i++) {
      const bx = cx + rand(-rx * 0.65, rx * 0.65),
        by = cy + rand(ry * 0.6, ry);
      line(ctx, "#9d688f", bx, by, bx - 2, by + rand(4, 11));
      rect(ctx, "#dd94ab", bx - 2, by + 5, 2, 2);
    }
  }
  ctx.restore();
}
