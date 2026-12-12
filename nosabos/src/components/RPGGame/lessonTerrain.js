import { brush, surface } from "./celArt.js";
import { isPropFootprint, mulberry32 } from "./pixelArtCanvas.js";

const unit = 48;
const fabric = new Set(["rug", "mat", "produce", "runway"]);

function tint(def, light = 0) {
  const color = def.colors?.[0]?.[0] ?? 0xcab691;
  return (
    "#" +
    [16, 8, 0]
      .map((shift) => {
        const channel = (color >> shift) & 255;
        const value =
          channel + ((light > 0 ? 255 : 0) - channel) * Math.abs(light);
        return Math.round(value).toString(16).padStart(2, "0");
      })
      .join("")
  );
}

function wash(ctx, x, y, radius, color) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, color);
  light.addColorStop(1, color.slice(0, 7) + "00");
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function flowers(b, rng, x, y) {
  for (let i = 0; i < 5; i++) {
    const dx = x + rng() * 28 - 14;
    const dy = y + rng() * 20 - 10;
    const color = ["#ff909b", "#ffdf81", "#fffbea"][i % 3];
    b.oval(dx, dy + 3, 5, 2.5, "#447b4c", null);
    for (const side of [-1, 1]) {
      b.oval(dx + side * 2, dy, 2, 2, color, null);
      b.oval(dx, dy + side * 2, 2, 2, color, null);
    }
    b.oval(dx, dy, 1.5, 1.5, "#ee9339", null);
  }
}

function floorPattern(b, def, rng, w, h) {
  const { ctx, box, oval, line } = b;
  const { detail } = def;
  if (detail === "grass") {
    for (let i = 0; i < (w * h) / 1400; i++) {
      const x = rng() * w,
        y = rng() * h;
      wash(ctx, x, y, 38 + rng() * 63, i % 2 ? "#dcef6826" : "#12694c1c");
      line(
        `M${x} ${y} l-2 -3 m5 3 l2 -5`,
        i % 3 ? "#edf19477" : "#27694266",
        1.6,
      );
      oval(x + 9, y + 3, 1.4, 1, "#fbf6b780", null);
    }
    return;
  }
  if (detail === "water" || def.liquid) {
    for (let i = 0; i < (w * h) / 650; i++) {
      const x = rng() * w,
        y = rng() * h;
      line(
        `M${x} ${y} q5 -2 11 0 t7 0`,
        i % 2 ? "#d8ffff88" : "#006c962b",
        1.6,
      );
    }
    return;
  }
  if (fabric.has(detail)) {
    for (let y = 12; y < h; y += 24)
      for (let x = 12; x < w; x += 24) {
        line(`M${x} ${y - 3} l3 3 -3 3 -3 -3 Z`, "#ffebbf38", 1.45);
      }
    return;
  }
  if (detail === "dirt" || detail === "gravel") {
    for (let i = 0; i < (w * h) / 220; i++) {
      oval(
        rng() * w,
        rng() * h,
        1 + rng() * 3,
        1.4,
        i % 3 ? "#fff4b94a" : "#99553e33",
        null,
      );
    }
    return;
  }
  const wood = detail === "wood_floor";
  const stone = detail === "stone_path" || detail === "sunny_plaza";
  const length = wood ? 124 : stone ? 36 : 48;
  const height = wood ? 19 : stone ? 22 : 48;
  for (let y = 0; y < h; y += height) {
    const offset = wood
      ? rng() * length
      : stone && y % (2 * height)
        ? length / 2
        : 0;
    for (let x = -offset; x < w; x += length) {
      const fill = rng() > 0.5 ? "#fffed815" : "#51263f0c";
      box(
        x + 0.5,
        y + 0.5,
        length - 1,
        height - 1,
        stone ? 5 : 1,
        fill,
        "#51213426",
        1,
      );
      line(`M${x + 4} ${y + 2} h${length - 8}`, "#ffffe849", 1);
      if (wood) {
        line(`M${x + 5} ${y + 10} q15 -3 37 0 t26 0`, "#aa563427", 1.2);
        if (rng() < 0.35) oval(x + 90, y + 10, 6, 2, null, "#a4533429", 1);
      }
    }
  }
}

// Lay connected regions onto a single surface. Collision-only footprints
// inherit the surrounding rug/path without cutting holes under furniture.
export function createGroundLayerCanvas({
  mapData,
  tiles,
  mapWidth,
  mapHeight,
  seed,
}) {
  const w = mapWidth * unit,
    h = mapHeight * unit;
  const ctx = surface(w, h, Math.min(1.5, 3072 / Math.max(w, h)));
  const b = brush(ctx);
  const rng = mulberry32(seed);
  const index = (x, y) =>
    x < 0 || y < 0 || x >= mapWidth || y >= mapHeight ? -1 : y * mapWidth + x;
  const at = (x, y) => tiles[mapData[index(x, y)]];
  const terrain = Array.from(mapData, (id, i) => {
    const def = tiles[id];
    if (!def || def.void) return -1;
    if (isPropFootprint(def)) {
      const x = i % mapWidth,
        y = Math.floor(i / mapWidth);
      const nearby = [
        index(x - 1, y),
        index(x + 1, y),
        index(x, y - 1),
        index(x, y + 1),
      ]
        .map((j) => mapData[j])
        .filter((k) => tiles[k] && !tiles[k].solid);
      return (
        nearby.find(
          (k, j) =>
            k && tiles[k].detail !== "flower" && nearby.indexOf(k) !== j,
        ) ?? 0
      );
    }
    if (def.detail === "flower" || (!def.liquid && (def.sprite || def.solid)))
      return 0;
    return id;
  });
  const floor = new Path2D();
  const regions = new Map();
  terrain.forEach((id, i) => {
    if (id < 0) return;
    const x = i % mapWidth,
      y = Math.floor(i / mapWidth);
    const u = x * unit,
      v = y * unit;
    floor.rect(u, v, unit, unit);
    if (!id) return;
    if (!regions.has(id))
      regions.set(id, { path: new Path2D(), edge: new Path2D() });
    const { path, edge } = regions.get(id);
    const same = (dx, dy) => terrain[index(x + dx, y + dy)] === id;
    const neighbors = [same(0, -1), same(1, 0), same(0, 1), same(-1, 0)];
    const r = tiles[id].liquid ? 22 : fabric.has(tiles[id].detail) ? 7 : 14;
    const corners = neighbors.map((linked, j) =>
      linked || neighbors[(j + 3) % 4] ? 0 : r,
    );
    path.roundRect(u, v, unit, unit, corners);
    const points = [
      [u, v],
      [u + unit, v],
      [u + unit, v + unit],
      [u, v + unit],
    ];
    neighbors.forEach((linked, j) => {
      if (linked) return;
      const [ax, ay] = points[j],
        [bx, by] = points[(j + 1) % 4],
        [cx, cy] = points[(j + 2) % 4];
      edge.moveTo((ax + bx) / 2, (ay + by) / 2);
      if (corners[(j + 1) % 4]) edge.arcTo(bx, by, cx, cy, r);
      else edge.lineTo(bx, by);
      const [px, py] = points[(j + 3) % 4];
      edge.moveTo((ax + bx) / 2, (ay + by) / 2);
      if (corners[j]) edge.arcTo(ax, ay, px, py, r);
      else edge.lineTo(ax, ay);
    });
  });
  b.clip(floor, () => {
    ctx.fillStyle = tint(tiles[0], tiles[0].detail === "grass" ? 0.17 : 0.13);
    ctx.fillRect(0, 0, w, h);
    floorPattern(b, tiles[0], rng, w, h);
    regions.forEach(({ path, edge }, id) => {
      const def = tiles[id];
      const rug = fabric.has(def.detail);
      b.line(edge, "#482b392e", rug ? 5 : 8);
      b.paint(path, def.liquid ? "#58bdcc" : tint(def, 0.1), null);
      b.clip(path, () => {
        floorPattern(b, def, rng, w, h);
        if (rug) {
          b.line(edge, "#ffe8ac", 10);
          b.line(edge, tint(def, -0.2), 6);
          b.line(edge, "#ffe8ac", 2);
        } else if (def.liquid) {
          b.line(edge, "#abecd9", 16);
          b.line(edge, "#fff1bd", 6);
        } else b.line(edge, "#fff0ce58", 4);
      });
    });
    terrain.forEach((id, i) => {
      if (id < 0) return;
      const x = i % mapWidth,
        y = Math.floor(i / mapWidth);
      const def = at(x, y);
      if (def.detail === "flower")
        flowers(b, rng, x * unit + 24, y * unit + 24);
      if (def.solid && !isPropFootprint(def) && !def.liquid) {
        if (def.sprite)
          b.oval(x * unit + 26, y * unit + 43, 25, 9, "#35233831", null);
        else {
          ctx.fillStyle = "#38233929";
          ctx.fillRect(x * unit + 3, y * unit + 6, unit, unit + 2);
        }
      }
    });
    const sun = ctx.createLinearGradient(0, 0, w * 0.6, h);
    sun.addColorStop(0, "#fff4bb38");
    sun.addColorStop(0.55, "#fff8c905");
    sun.addColorStop(1, "#3b437429");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);
  });
  return ctx.canvas;
}

export function createGroundDecalCanvas(kind, seed) {
  const ctx = surface(48, 48, 1.5);
  const b = brush(ctx);
  const rng = mulberry32(seed);
  if (kind === "flower_patch") flowers(b, rng, 24, 24);
  else
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(10 + rng() * 28, 12 + rng() * 24);
      ctx.rotate(rng() - 0.5);
      if (kind === "grass_tuft" || kind === "leaf_litter") {
        b.paint(
          "M0 0 Q-4 -2 -3 -7 Q1 -6 0 0",
          i % 2 ? "#4a854e" : "#c5db74",
          null,
        );
      } else if (kind === "stones")
        b.cel(0, 0, 3, 2, "#c9b793", "#96887a", null);
      else if (kind === "confetti")
        b.box(
          0,
          0,
          3,
          5,
          1,
          ["#eb7676", "#f8d679", "#68bdbf", "#e597c8"][i],
          null,
        );
      else b.line("M-4 0 h8", i % 2 ? "#fff9cf55" : "#8d564422", 1.5);
      ctx.restore();
    }
  return ctx.canvas;
}

export function createTileCanvas(def, x, y, seed, edges) {
  const ctx = surface(48, 48, 2);
  const { box, cel, oval, line } = brush(ctx, "#54363f", 1.5);
  if (def.detail === "grass" || def.detail === "flower") {
    const rng = mulberry32(seed + x * 113 + y * 51);
    box(-2, 3, 52, 44, 10, "#285d4a", "#244943");
    box(-2, 1, 52, 34, 9, "#559a54", null);
    for (let i = 0; i < 26; i++) {
      const u = rng() * 48,
        v = rng() * 31 + 4;
      cel(u, v, 5, 4, v < 19 ? "#92c660" : "#5da75d", "#41824d", null);
      if (i % 7 === 0) oval(u - 2, v - 1, 2, 1, "#dfed86", null);
    }
  } else if (def.detail === "wall") {
    const trim = tint(def, -0.44);
    box(-1, -1, 50, 50, 0, trim, null);
    if (edges.faceDown) {
      box(-1, 0, 50, 44, 0, tint(def, -0.12), null);
      box(2, 7, 44, 32, 2, tint(def), trim);
      box(5, 10, 38, 26, 1, null, "#fffee767");
      box(-1, 0, 50, 5, 0, tint(def, 0.28), trim);
      line("M0 43 H48", "#fff1cf", 1.5);
    } else {
      const l = edges.linkedLeft ? -5 : 4,
        r = edges.linkedRight ? 53 : 44;
      box(
        l,
        edges.linkedUp ? -5 : 4,
        r - l,
        edges.linkedDown ? 56 : 45,
        3,
        tint(def, -0.27),
        null,
      );
      if (!edges.linkedLeft) line("M5 0 V48", "#ffecca77", 2);
    }
  } else {
    box(1, 3, 46, 44, 5, tint(def, -0.38));
    box(1, 1, 46, 34, 5, tint(def, 0.1));
    line("M6 4 H41", "#fffac492", 2);
  }
  return ctx.canvas;
}

export function createWallUpperCanvas(def, x, seed, feature) {
  const ctx = surface(48, 48, 2);
  const { box, oval, paint, line } = brush(ctx, "#62404a", 1.6);
  box(0, 0, 48, 48, 0, tint(def, 0.15), null);
  for (let i = 4; i < 48; i += 8) box(i, 0, 2, 48, 0, "#ffffff30", null);
  box(-1, 0, 50, 7, 0, tint(def, -0.42), null);
  line("M0 7 H48", "#ffebbd", 2);
  if (feature?.kind === "window") {
    if (feature.part === "right") {
      ctx.translate(48, 0);
      ctx.scale(-1, 1);
    }
    box(6, 10, 44, 34, 2, "#a5dff5");
    paint("M7 31 Q20 20 33 34 Q36 28 48 25 V42 H6Z", "#82be92", null);
    paint("M12 35 L30 11 H36 L18 35Z", "#ffffff77", null);
    line("M6 27 H48 M47 11 V42", "#fffbeb", 2.6);
    paint(
      "M2 9 H21 Q21 20 13 30 L19 43 H3Z",
      ["#569fa1", "#db7764", "#7181ae"][Math.abs(seed) % 3],
    );
    line("M6 30 H13", "#f8cd71", 3);
    box(1, 42, 49, 5, 1, "#fff1ce");
  } else if (feature?.kind === "clock") {
    oval(24, 27, 15, 15, "#92514a");
    oval(24, 27, 12, 12, "#fff4d7");
    line("M24 18 V27 L31 30");
  } else if (feature) {
    box(6, 14, 36, 27, 2, "#975a43");
    box(9, 17, 30, 21, 1, "#a9d9d7", "#ffe7b7", 2);
    oval(30, 23, 3, 3, "#ffe899", null);
    paint("M10 33 L19 24 L27 32 L32 29 L38 36 H10Z", "#68895c", null);
  }
  return ctx.canvas;
}

export function createWindowLightCanvas() {
  const ctx = surface(120, 132, 1.5);
  ctx.transform(1, 0, 0.26, 1, 0, 0);
  const light = ctx.createLinearGradient(0, 0, 0, 132);
  light.addColorStop(0, "#fffaab65");
  light.addColorStop(1, "#fffab900");
  ctx.fillStyle = light;
  for (const x of [0, 45]) for (const y of [0, 61]) ctx.fillRect(x, y, 41, 56);
  return ctx.canvas;
}

export function createNPCIndicatorCanvas() {
  const ctx = surface(48, 48, 2);
  const { paint, box, oval } = brush(ctx);
  paint(
    "M22 39 L14 45 L14 38 Q4 35 4 21 C4 -4 44 -4 44 21 Q44 39 22 39Z",
    "#fffdf5",
  );
  box(21, 9, 6, 15, 3, "#e07a25", null);
  oval(24, 29, 3.2, 3.2, "#e07a25", null);
  return ctx.canvas;
}

// The camera follows the player all the way to the border. Continue the
// scenery behind the village without adding cells to the playable map.
export function createHorizonCanvas(widthTiles, seed) {
  const w = widthTiles * unit;
  const h = 6 * unit;
  const b = brush(surface(w, h, Math.min(1, 3072 / w)));
  const { ctx, oval, paint } = b;
  const rng = mulberry32(seed);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#72b8dc");
  sky.addColorStop(0.58, "#ffedb9");
  sky.addColorStop(1, "#bad197");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 135 + rng() * 135) {
    const y = 85 + rng() * 38;
    for (const [dx, dy, r] of [
      [-32, 0, 20],
      [-10, -6, 25],
      [10, -3, 19],
      [27, 1, 22],
    ]) {
      oval(x + dx, y + dy, r, r * 0.55, "#fff9db", null);
    }
  }
  for (const [top, color] of [
    [135, "#90bbba"],
    [166, "#6da59a"],
    [202, "#478478"],
  ]) {
    let ridge = `M-20 ${h} V${top}`;
    for (let x = -20; x < w; x += 175) ridge += ` q87 -${rng() * 89} 175 0`;
    paint(ridge + ` V${h} Z`, color, null);
  }
  for (let x = 0; x < w; x += 9 + rng() * 17) {
    const y = 144 + rng() * 54;
    paint(`M${x} ${y} l-12 32 h6 l-12 30 h36 l-12 -30 h6Z`, "#478478", null);
  }
  const trees = ctx.createLinearGradient(0, 206, 0, h);
  trees.addColorStop(0, "#478478");
  trees.addColorStop(1, "#315752");
  ctx.fillStyle = trees;
  ctx.fillRect(0, 206, w, h - 206);
  return ctx.canvas;
}
