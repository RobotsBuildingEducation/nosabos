import { brush, line, oval, polygon, rect } from "./pixelArt.js";
import { celFill, paintCrown } from "./smoothArt.js";

// Plants for Abuelo's farm. Dawn light comes from the upper left, so the lit
// side of every leaf and pad is that one. Coordinates are native game pixels.
const tau = 2 * Math.PI;

// A leaning ellipse as a polygon, for pads and leaves that tilt.
function tilted(cx, cy, rx, ry, angle, steps = 20) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const points = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * tau;
    const ex = Math.cos(a) * rx,
      ey = Math.sin(a) * ry;
    points.push(cx + ex * c - ey * s, cy + ex * s + ey * c);
  }
  return points;
}

// Nopal: pads grow out of the rims of other pads; tunas ripen on the outer
// ones, and now and then a yellow flower opens.
export function nopal(ctx, x, y, size, rand) {
  const pads = [];
  const grow = (bx, by, angle, length, depth) => {
    const pad = {
      cx: bx + Math.sin(angle) * length * 0.46,
      cy: by - Math.cos(angle) * length * 0.46,
      length,
      angle,
      depth,
      outer: true,
    };
    pads.push(pad);
    if (depth === 2) return;
    const count = depth === 0 ? 2 : Math.floor(rand(0, 2.6));
    for (let k = 0; k < count; k++) {
      pad.outer = false;
      const side = count === 1 ? rand(-0.6, 0.6) : (k ? 1 : -1) * rand(0.35, 0.75);
      const rim = angle + side;
      grow(
        pad.cx + Math.sin(rim) * length * 0.42,
        pad.cy - Math.cos(rim) * length * 0.42,
        angle + side * 1.3 + rand(-0.2, 0.2),
        length * rand(0.74, 0.9),
        depth + 1,
      );
    }
  };
  grow(x, y, rand(-0.12, 0.12), size, 0);
  for (const pad of pads) {
    const rx = pad.length * 0.33,
      ry = pad.length * 0.5;
    const c = Math.cos(pad.angle),
      s = Math.sin(pad.angle);
    polygon(ctx, "#2f5444", tilted(pad.cx, pad.cy, rx + 1, ry + 1, pad.angle));
    const flesh = celFill(ctx, pad.cx - rx, pad.cy - ry * 0.44, pad.cx + rx, pad.cy + ry * 0.36,
      "#9ac66c", pad.depth % 2 ? "#609957" : "#548557", "#376146");
    polygon(ctx, flesh, tilted(pad.cx, pad.cy, rx, ry, pad.angle));
    // Areoles in loose rows, each with a pale tuft of spines.
    for (let i = 0; i < Math.round(pad.length / 2.2); i++) {
      const u = rand(-0.7, 0.7) * rx,
        v = rand(-0.78, 0.78) * ry;
      rect(ctx, "#d8e2b0", pad.cx + u * c - v * s, pad.cy + u * s + v * c, 1, 1);
    }
  }
  for (const pad of pads) {
    if (!pad.outer) continue;
    const count = Math.floor(rand(1, 4));
    for (let k = 0; k < count; k++) {
      const rim = pad.angle + rand(-0.9, 0.9);
      const tx = pad.cx + Math.sin(rim) * pad.length * 0.5,
        ty = pad.cy - Math.cos(rim) * pad.length * 0.5;
      const ripe = rand();
      const [body, lit] = ripe < 0.5 ? ["#a3304f", "#d65f7c"] : ripe < 0.8 ? ["#d9762f", "#f4a24a"] : ["#8fa84e", "#b9cc72"];
      oval(ctx, celFill(ctx, tx - 1, ty - 3, tx + 2, ty, lit, body, "#73384a"), tx, ty - 1, 1.6, 2.2);
      rect(ctx, lit, tx - 1, ty - 3, 1, 2);
      if (rand() < 0.25) {
        rect(ctx, "#f2cf4a", tx - 1, ty - 5, 3, 2);
        rect(ctx, "#fff0a0", tx, ty - 5, 1, 1);
      }
    }
  }
}

// Maguey: a broad rosette. The back leaves fan up and out, the front ones
// splay toward the viewer, and every tip ends in a dark spine.
export function maguey(ctx, x, y, size, rand) {
  const leaf = (angle, length, width, body) => {
    const dx = Math.sin(angle),
      dy = -Math.cos(angle);
    const nx = -dy,
      ny = dx;
    const tipX = x + dx * length,
      tipY = y + dy * length + Math.abs(dx) ** 2 * length * 0.22;
    const mx = x + dx * length * 0.42,
      my = y + dy * length * 0.42 + Math.abs(dx) * length * 0.05;
    const w = width;
    polygon(ctx, "#284a4b", [x - nx * w, y - ny * w, mx - nx * w * 0.9, my - ny * w * 0.9, tipX, tipY, mx + nx * w * 0.9, my + ny * w * 0.9, x + nx * w, y + ny * w]);
    polygon(ctx, celFill(ctx, tipX, tipY, x, y, "#a8cb97", body, "#42726b"), [x - nx * (w - 1), y - ny * (w - 1), mx - nx * (w * 0.9 - 1), my - ny * (w * 0.9 - 1), tipX, tipY, mx, my]);
    line(ctx, angle < 0.2 ? "#b4d1b2" : "#8fb39c", mx - nx * (w * 0.9 - 1), my - ny * (w * 0.9 - 1), tipX, tipY);
    // A few teeth along the margin.
    for (let k = 1; k < 4; k++) {
      const f = 0.3 + k * 0.15;
      rect(ctx, "#5b4a3e", x + (tipX - x) * f - nx * w * (1 - f), y + (tipY - y) * f - ny * w * (1 - f), 1, 1);
    }
    rect(ctx, "#3a2a2c", tipX, tipY - 1, 1, 2);
  };
  const width = Math.max(2, size * 0.15);
  for (let i = -5; i <= 5; i++) {
    const angle = i * 0.27 + rand(-0.06, 0.06);
    leaf(angle, size * rand(0.78, 1), width, i % 2 ? "#5f8f88" : "#6c9a90");
  }
  for (const side of [-1, 1]) {
    leaf(side * rand(1.55, 1.75), size * rand(0.6, 0.72), width * 1.1, "#4f8079");
    leaf(side * rand(1.15, 1.3), size * rand(0.55, 0.66), width * 1.15, "#6a988e");
  }
  leaf(rand(-0.1, 0.1), size * 0.42, width * 1.2, "#7aa69a");
  oval(ctx, "#2d4a45", x, y + 1, size * 0.28, 1.5);
}

// The quiote: the maguey's one flowering stalk, with yellow flowers held up
// on short arms. Returns where the flower clusters are.
export function quiote(ctx, x, y, height, rand) {
  const stem = [];
  for (let i = 0; i <= 30; i++) {
    const f = i / 30;
    stem.push([x + Math.sin(f * 2.4) * 3.5 * f, y - height * f]);
  }
  for (let i = 0; i < stem.length - 1; i++) {
    const [ax, ay] = stem[i],
      [bx, by] = stem[i + 1];
    const w = i < 20 ? 2 : 1;
    line(ctx, "#6b6644", ax, ay, bx, by, w);
    line(ctx, "#aaa167", ax - 1, ay, bx - 1, by);
  }
  const blossoms = [];
  for (let k = 0; k < 10; k++) {
    const f = 0.46 + k * 0.052;
    const [bx, by] = stem[Math.round(f * 30)];
    const side = k % 2 ? 1 : -1;
    const reach = (1 - f) * 26 + 4;
    const ex = bx + side * reach,
      ey = by - 3 - rand(0, 3);
    line(ctx, "#7a7448", bx, by, (bx + ex) / 2, by - 1);
    line(ctx, "#7a7448", (bx + ex) / 2, by - 1, ex, ey);
    oval(ctx, "#a37d36", ex, ey + 1, 3, 1.5);
    for (let j = 0; j < 11; j++) {
      rect(ctx, j % 3 ? "#e3bd45" : "#fbe58c", ex + rand(-4, 4), ey - rand(0, 5), 1, rand(1, 3));
    }
    blossoms.push([ex, ey - 3]);
  }
  const [tx, ty] = stem[30];
  for (let j = 0; j < 8; j++) rect(ctx, j % 2 ? "#e3bd45" : "#fbe58c", tx + rand(-2, 2), ty - rand(0, 4), 1, 2);
  blossoms.push([tx, ty - 3]);
  return blossoms;
}

// Órgano: a ribbed column of organ-pipe cactus, the kind planted close
// together as a living fence.
export function organPipe(ctx, x, y, height, rand) {
  const w = 6;
  rect(ctx, "#2b4d3f", x - 3, y - height, w + 1, height);
  rect(ctx, "#4b7b5b", x - 2, y - height, w - 1, height);
  rect(ctx, "#7aa978", x - 2, y - height + 1, 1, height - 2);
  rect(ctx, "#5f9168", x, y - height + 1, 1, height - 2);
  rect(ctx, "#355f48", x + 2, y - height + 1, 1, height - 2);
  oval(ctx, "#4b7b5b", x, y - height, 3, 1.5);
  rect(ctx, "#8fbb84", x - 2, y - height - 1, 2, 1);
  for (let py = y - height + 3; py < y - 2; py += 3) {
    rect(ctx, "#e3dcb0", x - 3, py, 1, 1);
    rect(ctx, "#cfc79d", x + 3, py + 1, 1, 1);
  }
  if (rand() < 0.35) {
    rect(ctx, "#f2d6dc", x - 1, y - height - 3, 2, 2);
    rect(ctx, "#ffeef0", x - 1, y - height - 3, 1, 1);
  }
}

// An avocado tree: a short trunk under a dense, glossy, rounded crown, and
// dark fruit hanging on short stems.
export function avocadoTree(ctx, x, ground, scale, rand) {
  ctx.save();
  ctx.translate(x, ground);
  ctx.scale(scale, scale);
  polygon(ctx, "#463530", [-7, 0, -4, -20, -10, -36, -6, -38, -1, -27, 2, -42, 6, -41, 3, -23, 9, -31, 11, -28, 5, -16, 8, 0]);
  polygon(ctx, "#7a5d4f", [-5, -1, -2, -20, -7, -35, -5, -36, 0, -25, -1, -9]);
  line(ctx, "#5b4640", -9, 0, 11, 0, 2);
  const lobes = [
    [-24, -55, 19, 14],
    [-2, -68, 24, 18],
    [22, -57, 20, 15],
    [-14, -43, 16, 10],
    [15, -42, 16, 10],
    [1, -50, 22, 14],
    [-30, -44, 10, 7],
    [32, -45, 10, 7],
  ];
  for (const [cx, cy, rx, ry] of lobes) oval(ctx, "#1d3a2a", cx, cy + 3, rx, ry);
  for (const [cx, cy, rx, ry] of lobes) {
    paintCrown(ctx, cx, cy, rx, ry, "#76af52", "#347248", "#143d30");
    for (let i = 0; i < 70; i++) {
      const a = rand(0, tau),
        r = Math.sqrt(rand());
      const dx = Math.cos(a) * r,
        dy = Math.sin(a) * r;
      const lit = -dx * 0.55 - dy * 0.9 - (cy + 70) / 90;
      const palette = lit > 0.35
        ? ["#6aa262", "#82b56f", "#5a9759"]
        : lit > -0.3
          ? ["#3d7350", "#4a8156", "#356849"]
          : ["#28503a", "#224530", "#2d583d"];
      const color = palette[Math.floor(rand(0, 3))];
      const bx = cx + dx * rx,
        by = cy + dy * ry;
      const out = dx === 0 ? 1 : Math.sign(dx);
      const reach = out * rand(3, 7), drop = rand(1, 5), width = rand(1.1, 2), bend = rand(-1, 1);
      if (r > 0.78 || i % 4 === 0) brush(ctx, color, bx, by, reach, drop, width, bend);
      if (lit > 0.55 && i % 4 === 0) rect(ctx, "#b4d996", bx, by, 1, 1);
    }
  }
  for (let i = 0; i < 11; i++) {
    const [cx, cy, rx, ry] = lobes[Math.floor(rand(0, 6))];
    const fx = cx + rand(-rx * 0.7, rx * 0.7),
      fy = cy + rand(ry * 0.2, ry * 0.95);
    line(ctx, "#5a4a32", fx, fy - 4, fx, fy - 1);
    oval(ctx, "#17241a", fx, fy + 1.5, 2, 3);
    oval(ctx, rand() < 0.4 ? "#2e2430" : "#33502a", fx, fy + 1, 1.6, 2.4);
    rect(ctx, "#6d8d48", fx - 1, fy, 1, 1);
  }
  ctx.restore();
}

// Squash runners across the foot of the milpa: broad leaves, star flowers,
// and a ripening calabaza.
export function squash(ctx, x, y, spread, rand) {
  line(ctx, "#4d7a45", x - spread, y, x + spread, y - 1);
  for (let i = 0; i < Math.round(spread / 4); i++) {
    const lx = x + rand(-spread, spread),
      ly = y - rand(1, 5);
    oval(ctx, "#2f5a3a", lx, ly + 1, 4, 3);
    oval(ctx, celFill(ctx, lx - 3, ly - 2, lx + 3, ly + 1, "#88b45c", "#518848", "#35653c"), lx, ly, 3.5, 2.6);
    line(ctx, "#8fbf78", lx - 2, ly - 1, lx + 1, ly);
  }
  for (let i = 0; i < 2; i++) {
    const fx = x + rand(-spread * 0.7, spread * 0.7);
    if (ctx.canvas.smooth) {
      // A five-pointed squash blossom.
      ctx.fillStyle = "#f2b632";
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI / 2 + (k * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.ellipse(fx + 0.5 + Math.cos(a) * 1.1, y - 5 + Math.sin(a) * 0.9, 1.1, 0.6, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#ffe58a";
      ctx.beginPath();
      ctx.arc(fx + 0.5, y - 5, 0.55, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    rect(ctx, "#f2b632", fx - 1, y - 5, 3, 2);
    rect(ctx, "#ffd968", fx, y - 6, 1, 1);
  }
  if (rand() < 0.7) {
    const gx = x + rand(-spread * 0.5, spread * 0.5);
    oval(ctx, "#b4612b", gx, y - 1, 3.5, 2.5);
    oval(ctx, celFill(ctx, gx - 2, y - 3, gx + 2, y, "#ffca64", "#e08a3e", "#b4612b"), gx, y - 1.4, 3.4, 2.4);
    rect(ctx, "#f4b46a", gx - 2, y - 3, 1, 1);
    rect(ctx, "#5a4a2a", gx, y - 4, 1, 1);
  }
}

// A bean vine climbing a corn stalk, with small flowers on the way up.
export function beanVine(ctx, x, y, height, rand) {
  for (let i = 0; i < height; i++) {
    const vx = x + Math.sin(i * 0.55) * 1.6,
      vy = y - i;
    rect(ctx, "#4a6d3c", vx, vy, 1, 1);
    if (i % 6 === 3) {
      const side = Math.floor(i / 6) % 2 ? 1 : -1;
      polygon(ctx, "#5f8f4e", [vx, vy, vx + side * 4, vy - 2, vx + side * 3, vy + 2]);
      rect(ctx, "#86b56c", vx + side * 2, vy - 1, 1, 1);
    }
    if (i % 11 === 7) rect(ctx, rand() < 0.5 ? "#c0466a" : "#ece6f4", vx + 1, vy, 2, 1);
  }
}

// Cosmos, the field flower of the season: a wiry stem and one open head.
export function cosmos(ctx, x, y, height, rand) {
  const sway = rand(-3, 3);
  line(ctx, "#5b7f4a", x, y, x + sway, y - height);
  for (let k = 0; k < 2; k++) {
    const ly = y - height * (0.3 + k * 0.3);
    const lx = x + sway * (0.3 + k * 0.3);
    line(ctx, "#6f9a58", lx, ly, lx + (k ? 3 : -3), ly - 2);
  }
  const color = ["#f2a2c0", "#e86b9a", "#fbeef3", "#c9467a"][Math.floor(rand(0, 4))];
  const fx = x + sway,
    fy = y - height;
  rect(ctx, color, fx - 2, fy, 5, 1);
  rect(ctx, color, fx - 1, fy - 1, 3, 3);
  rect(ctx, color, fx, fy - 2, 1, 5);
  rect(ctx, "#f2c33a", fx, fy, 1, 1);
}

// A dry-stone wall of dark volcanic rock, the kind that edges every terrace.
export function stoneWall(ctx, start, end, top, height, rand) {
  rect(ctx, "#3a3340", start, top, end - start, height);
  for (let row = 0; row < Math.ceil(height / 5); row++) {
    for (let x = start - rand(0, 6); x < end; ) {
      const w = rand(6, 12),
        h = rand(4, 6);
      const y = top + row * 5 + rand(-0.6, 0.6);
      const color = ["#5d5463", "#675d6b", "#544b59", "#6f6470"][Math.floor(rand(0, 4))];
      polygon(ctx, color, [x, y + 1, x + 1, y, x + w - 1, y, x + w, y + 2, x + w - 1, y + h - 1, x + 1, y + h - 1]);
      line(ctx, row ? "#857a89" : "#a2949b", x + 1, y, x + w - 2, y);
      if (rand() < 0.15) rect(ctx, "#7d8a5c", x + 2, y, rand(2, 5), 1);
      x += w + rand(0.5, 1.5);
    }
  }
}
