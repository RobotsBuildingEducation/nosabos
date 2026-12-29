// Episode maps are config, not art: a layout recipe + a world-blueprint tile
// theme + station placements. Optional map.lighting ("sunrise", "noon",
// "dusk") and map.place (an entry of ink/places.js, the look of an interior)
// change the rendering without consuming the layout RNG.

import { WORLD_BLUEPRINTS, buildDynamicTileLibrary } from "../worldGen";
import { mulberry32, seededShuffle } from "../content/terms";

const TILE = {
  GROUND: 0,
  PATH: 1,
  WALL: 2,
  BARRIER: 3,
  OBSTACLE: 4,
  DECOR: 5,
  FURNITURE: 6,
  FOOTPRINT: 7,
};

export function getBlueprint(blueprintId) {
  return (
    WORLD_BLUEPRINTS.find((entry) => entry.id === blueprintId) ||
    WORLD_BLUEPRINTS[0]
  );
}

function makeGrid(width, height, fill = TILE.GROUND) {
  return new Array(width * height).fill(fill);
}

function setTile(map, width, x, y, value) {
  if (x < 0 || y < 0 || x >= width) return;
  const idx = y * width + x;
  if (idx >= 0 && idx < map.length) map[idx] = value;
}

const cellKey = (x, y) => `${x},${y}`;
const getCell = (map, width, x, y) => map[y * width + x];

function fillRect(map, width, x, y, rectWidth, rectHeight, value) {
  for (let dy = 0; dy < rectHeight; dy++) {
    for (let dx = 0; dx < rectWidth; dx++) {
      setTile(map, width, x + dx, y + dy, value);
    }
  }
}

function protectRect(set, x, y, rectWidth, rectHeight) {
  for (let dy = 0; dy < rectHeight; dy++) {
    for (let dx = 0; dx < rectWidth; dx++) {
      set.add(cellKey(x + dx, y + dy));
    }
  }
}

function borderTiles(map, width, height, value) {
  for (let x = 0; x < width; x++) {
    setTile(map, width, x, 0, value);
    setTile(map, width, x, height - 1, value);
  }
  for (let y = 0; y < height; y++) {
    setTile(map, width, 0, y, value);
    setTile(map, width, width - 1, y, value);
  }
}

// ─── Layouts ─────────────────────────────────────────────────────────────────
function layoutRoom(width, height, rng) {
  const map = makeGrid(width, height);
  const protectedCells = new Set();
  borderTiles(map, width, height, TILE.WALL);
  const doorX = Math.floor(width / 2);
  setTile(map, width, doorX, height - 1, TILE.PATH);
  const midY = Math.floor(height / 2);
  // Built-in-looking floor insets behind the left and right furniture groups.
  fillRect(map, width, 2, 2, 4, 2, TILE.GROUND);
  fillRect(map, width, width - 6, 2, 4, 2, TILE.GROUND);
  // Seeded furnishing plan so the same episode doesn't always share a floor:
  // one big central rug, twin side rugs with a runner, or a runner leading
  // up to a rug at the back of the room.
  const variant = Math.floor(rng() * 3);
  let laneTop;
  if (variant === 0) {
    const rugWidth = Math.min(11, width - 6);
    const rugHeight = Math.min(5, height - 7);
    const rugX = Math.floor((width - rugWidth) / 2);
    const rugY = Math.max(3, midY - Math.floor(rugHeight / 2));
    fillRect(map, width, rugX, rugY, rugWidth, rugHeight, TILE.PATH);
    protectRect(protectedCells, rugX + 1, midY, rugWidth - 2, 1);
    laneTop = rugY + rugHeight - 1;
  } else if (variant === 1) {
    const rugWidth = Math.max(4, Math.floor(width / 2) - 5);
    const rugHeight = Math.min(4, height - 8);
    const rugY = Math.max(3, midY - Math.floor(rugHeight / 2));
    fillRect(map, width, 3, rugY, rugWidth, rugHeight, TILE.PATH);
    fillRect(map, width, width - 3 - rugWidth, rugY, rugWidth, rugHeight, TILE.PATH);
    laneTop = 3;
  } else {
    const rugWidth = Math.min(9, width - 8);
    const rugX = Math.floor((width - rugWidth) / 2);
    fillRect(map, width, rugX, 3, rugWidth, 3, TILE.PATH);
    laneTop = 5;
  }

  // Two-tile entrance lane remains open even with dense furniture placement.
  for (let y = laneTop; y < height - 1; y++) {
    setTile(map, width, doorX, y, TILE.PATH);
    setTile(map, width, doorX - 1, y, TILE.PATH);
  }
  protectRect(protectedCells, doorX - 1, laneTop, 2, height - laneTop - 1);

  // A few balanced floor marks break repetition without procedural noise.
  const detailY = 2 + Math.floor(rng() * 2);
  setTile(map, width, 7, detailY, TILE.DECOR);
  setTile(map, width, width - 8, detailY, TILE.DECOR);
  return {
    map,
    playerStart: { x: doorX, y: height - 2 },
    protectedCells,
  };
}

function layoutPlaza(width, height, rng, blueprint) {
  const map = makeGrid(width, height);
  const protectedCells = new Set();
  borderTiles(map, width, height, TILE.BARRIER);
  const midX = Math.floor(width / 2);
  const midY = Math.floor(height / 2);

  // Seeded promenade shape: a cross, a T from the entrance, or a loop with a
  // spoke to the entrance. Neutral ground around it is breathing room for
  // stalls, NPCs, and small prop stories.
  const pathVariant = Math.floor(rng() * 3);
  if (pathVariant === 2) {
    const x0 = 3;
    const x1 = width - 4;
    const y0 = 3;
    const y1 = height - 4;
    for (let x = x0; x <= x1; x++) {
      setTile(map, width, x, y0, TILE.PATH);
      setTile(map, width, x, y1, TILE.PATH);
    }
    for (let y = y0; y <= y1; y++) {
      setTile(map, width, x0, y, TILE.PATH);
      setTile(map, width, x1, y, TILE.PATH);
    }
    for (let y = y1; y < height - 1; y++) setTile(map, width, midX, y, TILE.PATH);
    protectRect(protectedCells, x0, y0, x1 - x0 + 1, 1);
    protectRect(protectedCells, x0, y1, x1 - x0 + 1, 1);
    protectRect(protectedCells, x0, y0, 1, y1 - y0 + 1);
    protectRect(protectedCells, x1, y0, 1, y1 - y0 + 1);
    protectRect(protectedCells, midX, y1, 1, height - y1 - 1);
  } else {
    for (let x = 1; x < width - 1; x++) {
      setTile(map, width, x, midY, TILE.PATH);
    }
    const top = pathVariant === 1 ? midY : 1;
    for (let y = top; y < height - 1; y++) {
      setTile(map, width, midX, y, TILE.PATH);
    }
    fillRect(map, width, midX - 1, midY - 1, 3, 3, TILE.PATH);
    setTile(map, width, midX - 1, midY - 1, TILE.DECOR);
    setTile(map, width, midX + 1, midY + 1, TILE.DECOR);
    protectRect(protectedCells, 1, midY, width - 2, 1);
    protectRect(protectedCells, midX, top, 1, height - 1 - top);
  }

  // Two irregular, theme-sensitive pockets replace the repeated four-corner
  // stamp. Market produce, park flowers, and festival confetti become small
  // focal areas instead of a motif repeated under every prop.
  const upperPocket =
    pathVariant === 2
      ? { x: 6, y: 5 }
      : { x: 3, y: blueprint?.id === "nature" ? 3 : 4 };
  const lowerPocket =
    pathVariant === 2
      ? { x: width - 8, y: height - 6 }
      : { x: width - 5, y: height - 4 };
  const pockets = [
    { origin: upperPocket, offsets: [[0, 0], [1, 0], [0, 1]] },
    { origin: lowerPocket, offsets: [[0, 0], [1, 0], [1, -1]] },
  ];
  pockets.forEach(({ origin, offsets }, pocketIndex) => {
    offsets.forEach(([dx, dy]) => {
      setTile(map, width, origin.x + dx, origin.y + dy, TILE.DECOR);
    });
    if (blueprint?.id === "nature") {
      setTile(
        map,
        width,
        origin.x + (pocketIndex === 0 ? 1 : 0),
        origin.y,
        TILE.OBSTACLE,
      );
    }
  });

  // One seeded accent keeps repeat visits from being perfectly mirrored.
  const accentX = rng() < 0.5 ? 6 : width - 7;
  if (getCell(map, width, accentX, midY - 2) === TILE.GROUND) {
    setTile(map, width, accentX, midY - 2, TILE.DECOR);
  }
  return {
    map,
    playerStart: { x: midX, y: height - 2 },
    protectedCells,
  };
}

function layoutHall(width, height, rng) {
  const map = makeGrid(width, height);
  const protectedCells = new Set();
  borderTiles(map, width, height, TILE.WALL);
  const midX = Math.floor(width / 2);
  // A three-tile concourse, paired columns, and alternating side alcoves make
  // the long map read as architecture rather than an empty rectangle.
  fillRect(map, width, midX - 1, 1, 3, height - 2, TILE.PATH);
  for (let y = 3; y < height - 3; y += 4) {
    fillRect(map, width, 2, y - 1, 5, 3, TILE.GROUND);
    fillRect(map, width, width - 7, y - 1, 5, 3, TILE.GROUND);
    fillRect(map, width, 3, y, width - 6, 1, TILE.PATH);
    setTile(map, width, 6, y - 1, TILE.OBSTACLE);
    setTile(map, width, width - 7, y - 1, TILE.OBSTACLE);
    protectRect(protectedCells, 3, y, width - 6, 1);
  }
  fillRect(map, width, midX - 3, 1, 7, 3, TILE.PATH);
  fillRect(map, width, midX - 2, 2, 5, 1, TILE.PATH);
  setTile(map, width, midX, height - 1, TILE.PATH);
  protectRect(protectedCells, midX - 1, 1, 3, height - 1);

  const accentY = rng() < 0.5 ? 2 : height - 3;
  setTile(map, width, 2, accentY, TILE.DECOR);
  setTile(map, width, width - 3, accentY, TILE.DECOR);
  return {
    map,
    playerStart: { x: midX, y: height - 2 },
    protectedCells,
  };
}

const LAYOUTS = { room: layoutRoom, plaza: layoutPlaza, hall: layoutHall };

// Curated per-blueprint alternatives (muted, classic-era tones) picked
// independently per surface, so an episode's floor, rug/path and wall colors
// change between plays instead of every visit looking identical.
const THEME_VARIANTS = {
  home: {
    groundColors: [[[0xd69a58, 0xc2854a, 0xe2aa68]], [[0xb8875c, 0xa67850, 0xc8976a]], [[0xcfae84, 0xbf9e74, 0xdcbc92]]],
    pathColors: [[[0xc75b45, 0xb04a3a]], [[0x4f8a82, 0x437a72]], [[0xc9973e, 0xb88634]], [[0x6a6aa0, 0x5a5a90]]],
    wallColors: [[[0xe8d4b0, 0xd9bf94]], [[0xc8d4b4, 0xb8c4a2]], [[0xd6c6dc, 0xc6b4cc]], [[0xe2c4ac, 0xd4b298]]],
  },
  market: {
    groundColors: [[[0xefdcb2, 0xe4cd9c]], [[0xdcdccb, 0xcfcfbe]], [[0xe6cbbb, 0xdbbcaa]]],
    pathColors: [[[0xc98d4f, 0xb87e43]], [[0x8aa468, 0x7a945a]], [[0xb47a5e, 0xa36c52]]],
    wallColors: [[[0xf6e6c8, 0xead5ae]], [[0xd4e2dc, 0xc4d4cc]], [[0xf0d6c6, 0xe4c4b0]]],
  },
  library: {
    groundColors: [[[0xc78e52, 0xb37a42, 0xd49f63]], [[0xa8774e, 0x966a44, 0xb8865a]], [[0xc6a07a, 0xb6906c, 0xd4ae88]]],
    pathColors: [[[0x9e4040, 0x832f39]], [[0x3f6e62, 0x355e54]], [[0x5a4a86, 0x4c3e74]]],
    wallColors: [[[0xe4d5b8, 0xd4c29e]], [[0xc4cfb4, 0xb4c0a2]], [[0xd8c0a8, 0xc8ae94]]],
  },
  transit: {
    groundColors: [[[0xe2e8ee, 0xd4dde6]], [[0xe6e2d6, 0xd8d4c8]], [[0xd8e2e0, 0xcad6d4]]],
    pathColors: [[[0x50688e, 0x44597c]], [[0x6a5a8e, 0x5c4e7c]], [[0x4e7a72, 0x426a62]]],
    wallColors: [[[0xb9c5d1, 0xa7b6c4]], [[0xc8c0b0, 0xb8b0a0]], [[0xb8ccc4, 0xa8bcb4]]],
  },
  civic: {
    groundColors: [[[0xe3dac4, 0xd6cab0]], [[0xd8d8d0, 0xcacac2]], [[0xe0d0c0, 0xd2c2b2]]],
    pathColors: [[[0xb3a68a, 0xa29477]], [[0x9aa0a6, 0x8a9096]], [[0xb8a090, 0xa89080]]],
    wallColors: [[[0xc4bba8, 0xb1a691]], [[0xb4bcc4, 0xa4acb4]], [[0xc8b4a4, 0xb8a494]]],
  },
  lab: {
    groundColors: [[[0xecf3f4, 0xdfe9ec]], [[0xeef0e6, 0xe0e2d8]], [[0xf0e8ee, 0xe2dae0]]],
    pathColors: [[[0xaac6d8, 0x98b7cb]], [[0xa8d0c0, 0x98c0b0]], [[0xc4b8dc, 0xb4a8cc]]],
    wallColors: [[[0xc6d5de, 0xb5c6d1]], [[0xc8d8c8, 0xb8c8b8]], [[0xd4cce0, 0xc4bcd0]]],
  },
  festival: {
    groundColors: [[[0xe6cc8f, 0xdbbf7e]], [[0xd6c8a8, 0xc8ba9a]], [[0xe2c2a0, 0xd4b490]]],
    pathColors: [[[0xda574a, 0xeb8f5e]], [[0xc0704a, 0xd0805a]], [[0x8a5aa8, 0x9a6ab8]]],
    wallColors: [[[0xba97ae, 0xa7839b]], [[0x97aeba, 0x839ba7]], [[0xaeba97, 0x9ba783]]],
  },
};

function variedTileTheme(blueprint, rng) {
  const variants = THEME_VARIANTS[blueprint.id];
  const theme = { ...blueprint.tileTheme };
  if (!variants) return theme;
  Object.entries(variants).forEach(([key, options]) => {
    theme[key] = options[Math.floor(rng() * options.length)];
  });
  return theme;
}

// Plaza episodes play outdoors, like the loader's village: a lawn with a
// cobbled promenade, a row of house façades along the top edge, tree lines
// down the sides and low hedges along the bottom. Collision is unchanged —
// every border cell stays solid.
const OUTDOOR_PLAZA_PATHS = {
  market: { colors: [[0xc4ad8a, 0xb5a07e]], detail: "stone_path" },
  civic: { colors: [[0xa8a399, 0x969187]], detail: "stone_path" },
  festival: { colors: [[0xd2bc8f, 0xc4ae82]], detail: "sunny_plaza" },
};
const OUTDOOR_PROP_SWAPS = {
  fridge: "plant",
  stove: "shelf",
  freezer: "bench",
  bookshelf: "shelf",
  tv: "sign",
  sofa: "bench",
  desk: "table",
};
const LAWN_VARIANTS = [
  [[0x5e8a42, 0x6b9849, 0x78a454]],
  [[0x587f44, 0x64894b, 0x719656]],
  [[0x6a8a40, 0x779748, 0x84a352]],
];
const PAVING_VARIANTS = [
  [[0xd2bc8f, 0xc4ae82]],
  [[0xc8bca6, 0xbaae98]],
  [[0xd4b49a, 0xc6a68c]],
];
const FACADE = 8;
const TREELINE = 9;
const FACADE_GAP = 10;

const POND = 11;
const OUTDOOR_STYLE_WEIGHTS = {
  market: { village: 2, square: 2, park: 1 },
  festival: { park: 3, village: 2, square: 1 },
  civic: { square: 3, village: 2, park: 1 },
};

function pickOutdoorStyle(blueprintId, rng) {
  const weights = OUTDOOR_STYLE_WEIGHTS[blueprintId] || { village: 1, park: 1, square: 1 };
  const total = Object.values(weights).reduce((sum, w) => sum + w, 0);
  let roll = rng() * total;
  for (const [style, weight] of Object.entries(weights)) {
    roll -= weight;
    if (roll < 0) return style;
  }
  return "village";
}

// Free lawn cells for features: plain ground, not protected, not by a path.
function lawnCellFree(map, width, height, protectedCells, x, y) {
  if (x < 2 || y < 2 || x > width - 3 || y > height - 3) return false;
  if (protectedCells.has(cellKey(x, y))) return false;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (getCell(map, width, x + dx, y + dy) !== TILE.GROUND) return false;
    }
  }
  return true;
}

function dressOutdoorPlaza(map, width, height, tileLibrary, blueprint, rng, protectedCells) {
  const style = pickOutdoorStyle(blueprint.id, rng);
  const lawn = LAWN_VARIANTS[Math.floor(rng() * LAWN_VARIANTS.length)];
  const hedge = [[0x3b6531, 0x46733a]];
  const path = OUTDOOR_PLAZA_PATHS[blueprint.id] || OUTDOOR_PLAZA_PATHS.civic;
  if (style === "square") {
    // Paved town square: warm pavers with cobbled lanes and flower planters.
    const paving = PAVING_VARIANTS[Math.floor(rng() * PAVING_VARIANTS.length)];
    tileLibrary[TILE.GROUND] = { name: "ground", solid: false, colors: paving, detail: "sunny_plaza" };
    tileLibrary[TILE.PATH] = { name: "path", solid: false, colors: [[0xa8a399, 0x969187]], detail: "stone_path" };
    tileLibrary[TILE.DECOR] = {
      name: "decor",
      solid: false,
      colors: [[0xffd166, 0xff8fab, 0xf8fafc]],
      detail: "flower",
    };
  } else {
    tileLibrary[TILE.GROUND] = { name: "ground", solid: false, colors: lawn, detail: "grass" };
    tileLibrary[TILE.PATH] =
      style === "park"
        ? { name: "path", solid: false, colors: [[0xc9a576, 0xbb986b]], detail: "dirt" }
        : { name: "path", solid: false, ...path };
    // Wildflowers growing in the lawn itself (same palette as the grass).
    tileLibrary[TILE.DECOR] = { name: "decor", solid: false, colors: lawn, detail: "flower" };
  }
  tileLibrary[TILE.BARRIER] = { name: "hedge", solid: true, colors: hedge, detail: "grass" };
  tileLibrary[TILE.FOOTPRINT] = { ...tileLibrary[TILE.GROUND], name: "prop footprint", solid: true };
  tileLibrary[FACADE] = { name: "facade", solid: true, colors: lawn, detail: "grass", sprite: "house" };
  tileLibrary[TREELINE] = { name: "treeline", solid: true, colors: lawn, detail: "grass", sprite: "tree" };
  tileLibrary[FACADE_GAP] = { name: "facade gap", solid: true, colors: hedge, detail: "grass" };
  tileLibrary[POND] = {
    name: "pond",
    solid: true,
    liquid: true,
    colors: [[0x4f8fb8, 0x5a9cc4, 0x4884ad]],
    detail: "water",
  };
  // borders: houses along the top (village/square) or a full tree line (park)
  for (let x = 0; x < width; x++) {
    const edgeColumn = x === 0 || x === width - 1;
    let top;
    if (edgeColumn || style === "park") top = TREELINE;
    else top = x % 3 === 1 && x <= width - 4 ? FACADE : FACADE_GAP;
    setTile(map, width, x, 0, top);
    if (!edgeColumn) setTile(map, width, x, height - 1, TILE.BARRIER);
  }
  const sideTile = style === "square" ? TILE.BARRIER : TREELINE;
  for (let y = 1; y < height; y++) {
    setTile(map, width, 0, y, sideTile);
    setTile(map, width, width - 1, y, sideTile);
  }
  if (style !== "park") return style;
  // Park extras: a small pond and a few shade trees on open lawn.
  const pondSpots = [
    [3, 2],
    [width - 6, 2],
    [3, height - 5],
    [width - 6, height - 5],
  ].sort(() => rng() - 0.5);
  for (const [px, py] of pondSpots) {
    const cells = [];
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 3; dx++) cells.push([px + dx, py + dy]);
    if (cells.every(([x, y]) => lawnCellFree(map, width, height, protectedCells, x, y))) {
      cells.forEach(([x, y]) => setTile(map, width, x, y, POND));
      break;
    }
  }
  let trees = 2 + Math.floor(rng() * 3);
  for (let attempt = 0; attempt < 60 && trees > 0; attempt++) {
    const x = 2 + Math.floor(rng() * (width - 4));
    const y = 2 + Math.floor(rng() * (height - 4));
    if (!lawnCellFree(map, width, height, protectedCells, x, y)) continue;
    setTile(map, width, x, y, TREELINE);
    trees--;
  }
  return style;
}

// ─── Placement ───────────────────────────────────────────────────────────────
function zoneCell(zone, width, height, slot, slotCount, rng) {
  const spread = (span, idx, count) =>
    Math.round(((idx + 1) / (count + 1)) * (span - 4)) + 2;
  if (zone === "top") return { x: spread(width, slot, slotCount), y: 2 };
  if (zone === "bottom") return { x: spread(width, slot, slotCount), y: height - 3 };
  if (zone === "left") return { x: 2, y: spread(height, slot, slotCount) };
  if (zone === "right") return { x: width - 3, y: spread(height, slot, slotCount) };
  return {
    x: Math.floor(width / 2) + Math.floor(rng() * 3) - 1,
    y: Math.floor(height / 2) + Math.floor(rng() * 3) - 1,
  };
}

function isWalkable(map, width, tileLibrary, x, y) {
  const value = map[y * width + x];
  const def = tileLibrary[value];
  return def ? !def.solid : false;
}

function collectWalkableCells(map, width, height, tileLibrary, exclude) {
  const cells = [];
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      if (!isWalkable(map, width, tileLibrary, x, y)) continue;
      if (exclude.has(`${x},${y}`)) continue;
      cells.push({ x, y });
    }
  }
  return cells;
}

function collectReachableCells(
  map,
  width,
  height,
  tileLibrary,
  start,
  exclude,
) {
  const cells = [];
  const queue = [start];
  const visited = new Set([cellKey(start.x, start.y)]);
  while (queue.length) {
    const cell = queue.shift();
    if (
      isWalkable(map, width, tileLibrary, cell.x, cell.y) &&
      !exclude.has(cellKey(cell.x, cell.y))
    ) {
      cells.push(cell);
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cell.x + dx;
      const y = cell.y + dy;
      const key = cellKey(x, y);
      if (x < 1 || y < 1 || x >= width - 1 || y >= height - 1) continue;
      if (visited.has(key) || !isWalkable(map, width, tileLibrary, x, y)) continue;
      visited.add(key);
      queue.push({ x, y });
    }
  }
  return cells;
}

function distanceToZone(cell, zone, width, height) {
  if (zone === "top" || zone === "edge") return cell.y;
  if (zone === "bottom" || zone === "entrance") return height - 1 - cell.y;
  if (zone === "left") return cell.x;
  if (zone === "right") return width - 1 - cell.x;
  if (zone === "corner") {
    return Math.min(
      cell.x + cell.y,
      width - 1 - cell.x + cell.y,
      cell.x + height - 1 - cell.y,
      width - 1 - cell.x + height - 1 - cell.y,
    );
  }
  const cx = width / 2;
  const cy = height / 2;
  return Math.abs(cell.x - cx) + Math.abs(cell.y - cy);
}

const THEME_VIGNETTES = {
  home: [
    { anchor: "northWest", objects: [["bookshelf", 0, 0], ["lamp", 2, 1], ["plant", 3, 0]] },
    { anchor: "northEast", objects: [["tv", 0, 0], ["plant", -2, 0], ["lamp", -1, 2]] },
    { anchor: "southWest", objects: [["sofa", 0, 0], ["table", 2, 0], ["plant", 0, -2]] },
  ],
  market: [
    { anchor: "northWest", objects: [["fridge", 0, 0], ["shelf", 2, 0], ["stove", 3, 0]] },
    { anchor: "northEast", objects: [["freezer", 0, 0], ["plant", -2, 0]] },
    { anchor: "southWest", objects: [["table", 0, 0], ["plant", 2, 0]] },
    { anchor: "southEast", objects: [["table", 0, 0], ["plant", -2, 0], ["sign", 0, -2]] },
  ],
  library: [
    { anchor: "northWest", objects: [["bookshelf", 0, 0], ["bookshelf", 2, 0], ["plant", 4, 0]] },
    { anchor: "northEast", objects: [["bookshelf", 0, 0], ["lamp", -2, 1], ["desk", 0, 2]] },
    { anchor: "southWest", objects: [["table", 0, 0], ["lamp", 2, 0], ["plant", 0, -2]] },
  ],
  transit: [
    { anchor: "northWest", objects: [["counter", 0, 0], ["register", 2, 0], ["sign", 4, 0]] },
    { anchor: "west", objects: [["bench", 0, 0], ["bench", 0, 2], ["suitcaseStack", 2, 1]] },
    { anchor: "east", objects: [["bench", 0, 0], ["gate", 0, -2], ["sign", -2, 1]] },
  ],
  nature: [
    { anchor: "northWest", objects: [["tree", 0, 0], ["tree", 2, 1], ["plant", 0, 2]] },
    { anchor: "northEast", objects: [["tree", 0, 0], ["tree", -2, 1], ["plant", 0, 2]] },
    { anchor: "southWest", objects: [["bench", 0, 0], ["plant", 2, 0], ["sign", 0, -2]] },
  ],
  civic: [
    { anchor: "northWest", objects: [["bookshelf", 0, 0], ["desk", 2, 1], ["plant", 4, 0]] },
    { anchor: "northEast", objects: [["sign", 0, 0], ["lamp", -2, 1], ["desk", 0, 2]] },
    { anchor: "southWest", objects: [["bench", 0, 0], ["plant", 2, 0], ["lamp", 0, -2]] },
  ],
  lab: [
    { anchor: "northWest", objects: [["freezer", 0, 0], ["shelf", 2, 0], ["fridge", 4, 0]] },
    { anchor: "northEast", objects: [["desk", 0, 0], ["lamp", -2, 1], ["shelf", 0, 2]] },
    { anchor: "southWest", objects: [["table", 0, 0], ["plant", 2, 0], ["sign", 0, -2]] },
  ],
  festival: [
    { anchor: "northWest", objects: [["speaker", 0, 0], ["balloons", 2, 0], ["plant", 0, 2]] },
    { anchor: "northEast", objects: [["speaker", 0, 0], ["balloons", -2, 0], ["sign", 0, 2]] },
    { anchor: "southWest", objects: [["table", 0, 0], ["balloons", 2, 0], ["bench", 0, -2]] },
  ],
};

function getVignetteAnchor(anchor, width, height) {
  const midY = Math.floor(height / 2);
  const positions = {
    northWest: { x: 2, y: 2 },
    northEast: { x: width - 3, y: 2 },
    southWest: { x: 2, y: height - 3 },
    southEast: { x: width - 3, y: height - 3 },
    west: { x: 2, y: midY - 1 },
    east: { x: width - 3, y: midY - 1 },
  };
  return positions[anchor] || { x: Math.floor(width / 2), y: midY };
}

function nearestOpenCell({
  map,
  width,
  height,
  tileLibrary,
  occupied,
  protectedCells,
  target,
  maxRadius = 3,
  alignment = "any",
  decor = false,
}) {
  let best = null;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const distance = Math.abs(x - target.x) + Math.abs(y - target.y);
      if (distance > maxRadius) continue;
      if (!isWalkable(map, width, tileLibrary, x, y)) continue;
      if (occupied.has(cellKey(x, y)) || protectedCells.has(cellKey(x, y))) continue;
      const alignmentPenalty =
        alignment === "horizontal"
          ? Math.abs(y - target.y) * 4
          : alignment === "vertical"
            ? Math.abs(x - target.x) * 4
            : 0;
      // Leave room above tall scenery and between the silhouettes of
      // adjacent furnishings. Never move a station or block a reserved lane.
      let crowding = 0;
      if (decor) {
        if (occupied.has(cellKey(x, y - 1)) || occupied.has(cellKey(x, y + 1))) continue;
        if (occupied.has(cellKey(x - 1, y)) || occupied.has(cellKey(x + 1, y))) crowding = 3;
        if (y === 1 || y === height - 2) crowding += 2;
      }
      const score = distance + alignmentPenalty + crowding;
      if (!best || score < best.score) best = { x, y, distance, score };
    }
  }
  return best;
}

function placeBlueprintObjects({
  map,
  width,
  height,
  tileLibrary,
  blueprint,
  occupied,
  protectedCells,
  rng,
}) {
  const objects = [];
  const placeObject = (type, target, maxRadius = 3, alignment = "any") => {
    const cell = nearestOpenCell({
      map,
      width,
      height,
      tileLibrary,
      occupied,
      protectedCells,
      target,
      maxRadius,
      alignment,
      decor: true,
    });
    if (!cell) return false;
    occupied.add(cellKey(cell.x, cell.y));
    setTile(map, width, cell.x, cell.y, TILE.FOOTPRINT);
    objects.push({
      id: `decor-${objects.length}-${type}`,
      type,
      tx: cell.x,
      ty: cell.y,
      decorative: true,
    });
    return true;
  };

  // Hand-composed object groups give each blueprint recognizable little
  // stories: a reading nook, a kitchen run, paired waiting benches, a grove.
  for (const vignette of THEME_VIGNETTES[blueprint.id] || []) {
    const anchor = getVignetteAnchor(vignette.anchor, width, height);
    const alignment =
      vignette.anchor.startsWith("north") || vignette.anchor.startsWith("south")
        ? "horizontal"
        : "vertical";
    for (const [type, dx, dy] of vignette.objects) {
      placeObject(type, { x: anchor.x + dx, y: anchor.y + dy }, 2, alignment);
    }
  }

  // Fill remaining breathing-room pockets from the blueprint palette. The
  // Target density is deliberately capped: detail reads best when authored
  // clusters are separated by a few calm, walkable floor tiles.
  const targetCount =
    blueprint.id === "market"
      ? 10
      : Math.max(9, Math.min(11, Math.floor((width * height) / 23)));
  const specs = seededShuffle(blueprint.suggestedObjects || [], rng);
  for (const spec of specs) {
    if (objects.length >= targetCount) break;
    const candidates = collectWalkableCells(
      map,
      width,
      height,
      tileLibrary,
      occupied,
    )
      .filter((cell) => {
        return !protectedCells.has(cellKey(cell.x, cell.y)) &&
          !occupied.has(cellKey(cell.x, cell.y - 1)) && !occupied.has(cellKey(cell.x, cell.y + 1)) &&
          !occupied.has(cellKey(cell.x - 1, cell.y)) && !occupied.has(cellKey(cell.x + 1, cell.y));
      })
      .sort((a, b) => {
        const zoneDelta =
          distanceToZone(a, spec.zone, width, height) -
          distanceToZone(b, spec.zone, width, height);
        return zoneDelta;
      });
    const cell = candidates[0];
    if (!cell) continue;
    placeObject(spec.type, cell, 0);
  }
  return objects;
}

/**
 * Build a playable world from an episode manifest.
 * Returns { mapWidth, mapHeight, map, tileLibrary, stations, npcSpots,
 *           itemSpawnCells, playerStart, blueprint }.
 */
export function buildEpisodeWorld(manifest, seed = 1) {
  const rng = mulberry32(seed);
  const width = manifest.map?.width || 20;
  const height = manifest.map?.height || 14;
  const blueprint = { ...getBlueprint(manifest.map?.blueprint) };
  if (manifest.map?.lighting) blueprint.lighting = manifest.map.lighting;
  if (manifest.map?.place) blueprint.place = manifest.map.place;
  // A separate stream for looks so layout randomness stays independent.
  const lookRng = mulberry32((seed ^ 0x5bd1e995) >>> 0);
  const tileLibrary = buildDynamicTileLibrary({
    tileTheme: variedTileTheme(blueprint, lookRng),
  });
  // Solid prop footprint that visually reuses the room's ground material.
  // This prevents every object from sitting on the same loud furniture/accent
  // tile while retaining collision and pathfinding behavior.
  tileLibrary[TILE.FOOTPRINT] = {
    ...tileLibrary[TILE.GROUND],
    name: "prop footprint",
    solid: true,
  };
  // Built-in interior obstacles (hall alcove corners) render as stone
  // columns rather than flat colored blocks; nature maps keep their bushes.
  if (blueprint.id !== "nature") {
    tileLibrary[TILE.OBSTACLE] = {
      ...tileLibrary[TILE.OBSTACLE],
      sprite: "column",
    };
  }

  const layoutFn = LAYOUTS[manifest.map?.layout] || layoutPlaza;
  const { map, playerStart, protectedCells = new Set() } = layoutFn(
    width,
    height,
    rng,
    blueprint,
  );
  const outdoorPlaza = layoutFn === layoutPlaza && blueprint.id !== "nature";
  if (outdoorPlaza) {
    dressOutdoorPlaza(map, width, height, tileLibrary, blueprint, lookRng, protectedCells);
  }

  const occupied = new Set([`${playerStart.x},${playerStart.y}`]);

  const stationSpecs = manifest.map?.stations || [];
  const zoneCounts = {};
  stationSpecs.forEach((spec) => {
    zoneCounts[spec.zone] = (zoneCounts[spec.zone] || 0) + 1;
  });
  const zoneSlots = {};
  const stations = stationSpecs.map((spec) => {
    const slot = zoneSlots[spec.zone] || 0;
    zoneSlots[spec.zone] = slot + 1;
    const target = zoneCell(
      spec.zone,
      width,
      height,
      slot,
      zoneCounts[spec.zone],
      rng,
    );
    const cell = nearestOpenCell({
      map,
      width,
      height,
      tileLibrary,
      occupied,
      protectedCells,
      target,
      maxRadius: 5,
    }) || target;
    occupied.add(cellKey(cell.x, cell.y));
    setTile(map, width, cell.x, cell.y, TILE.FOOTPRINT);
    return { id: spec.id, type: spec.type, tx: cell.x, ty: cell.y };
  });

  const stationObjects = stations.map((station) => ({
    id: `station-${station.id}`,
    type: station.type,
    tx: station.tx,
    ty: station.ty,
    stationId: station.id,
  }));
  const placedDecor = placeBlueprintObjects({
    map,
    width,
    height,
    tileLibrary,
    blueprint,
    occupied,
    protectedCells,
    rng,
  });
  // Indoor appliances don't belong on an outdoor square.
  const decorativeObjects = outdoorPlaza
    ? placedDecor.map((object) => ({
        ...object,
        type: OUTDOOR_PROP_SWAPS[object.type] || object.type,
      }))
    : placedDecor;

  // Only use cells reachable from the entrance. Dense decoration can never
  // strand an NPC or quest item behind a furniture vignette.
  const walkable = collectReachableCells(
    map,
    width,
    height,
    tileLibrary,
    playerStart,
    occupied,
  );
  const shuffled = seededShuffle(walkable, rng);

  const npcCount = (manifest.cast || []).length;
  const npcSpots = [];
  // Compose the first conversation in the opening frame, including on a
  // narrow phone. Keep using reachable, unoccupied cells from this seed.
  const midX = Math.floor((width - 1) / 2);
  const midY = Math.floor((height - 1) / 2);
  const clearView = ({ x, y }) =>
    y > 1 && y < height - 2 && !tileLibrary[getCell(map, width, x, y + 1)]?.solid &&
    tileLibrary[getCell(map, width, x, y + 2)]?.sprite !== "tree";
  const guide = shuffled.find((cell) => clearView(cell) &&
    Math.abs(cell.x - midX) === 1 && cell.y === midY - 2);
  const candidates = shuffled.filter(clearView);
  if (guide) candidates.unshift(guide);
  for (const cell of candidates) {
    if (npcSpots.length >= npcCount) break;
    const nearStart =
      Math.abs(cell.x - playerStart.x) + Math.abs(cell.y - playerStart.y) < 3;
    const tooClose = npcSpots.some(
      (spot) => Math.abs(spot.tx - cell.x) + Math.abs(spot.ty - cell.y) < 4,
    );
    if (nearStart || tooClose) continue;
    npcSpots.push({ tx: cell.x, ty: cell.y });
    occupied.add(`${cell.x},${cell.y}`);
  }
  // fallback fill if spacing was too strict
  for (const cell of shuffled) {
    if (npcSpots.length >= npcCount) break;
    const key = `${cell.x},${cell.y}`;
    if (occupied.has(key)) continue;
    npcSpots.push({ tx: cell.x, ty: cell.y });
    occupied.add(key);
  }

  const firstSpeaker = manifest.beats?.[0]?.npc || 0;
  if (firstSpeaker && npcSpots[firstSpeaker]) {
    [npcSpots[0], npcSpots[firstSpeaker]] = [npcSpots[firstSpeaker], npcSpots[0]];
  }

  const itemSpawnCells = shuffled
    .filter((cell) => !occupied.has(`${cell.x},${cell.y}`))
    .filter(
      (cell) =>
        Math.abs(cell.x - playerStart.x) + Math.abs(cell.y - playerStart.y) > 2,
    )
    .slice(0, 24);

  return {
    mapWidth: width,
    mapHeight: height,
    map,
    tileLibrary,
    stations,
    objects: [...stationObjects, ...decorativeObjects],
    npcSpots,
    itemSpawnCells,
    playerStart,
    blueprint: outdoorPlaza
      ? {
          ...blueprint,
          area: "outdoor",
          decorKinds: ["grass_tuft", "flower_patch"],
        }
      : blueprint,
  };
}

export { TILE };
