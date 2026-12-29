// Loader mini-map art. The loading mini-game used to hand-draw its own tiles,
// so it never looked like the RPG it was loading. Rooms now bake through the
// SAME canvas painters the game uses (seamless ground layer, terrain
// transitions, two-tile back walls, props) — none of them import three.js, so
// the loader chunk stays light.
import {
  createGroundLayerCanvas,
  createNPCIndicatorCanvas,
  createTileCanvas,
  createWallUpperCanvas,
  createWindowLightCanvas,
} from "./RPGGame/lessonTerrain";
import { createSpriteCanvas, propSize } from "./RPGGame/lessonProps";
import { planBackWall } from "./RPGGame/pixelArtCanvas";

const PX = 96; // picture pixels per tile (the loader fits this to the screen)

// Palettes mirror the game's world blueprints (worldGen.js) so outdoor and
// indoor rooms read as the same world the game renders.
export const LOADER_OUTDOOR_THEMES = [
  {
    ground: [[0x5e8a42, 0x6b9849, 0x78a454]],
    groundDetail: "grass",
    path: [[0xc9a576, 0xbb986b]],
    pathDetail: "dirt",
  },
  {
    ground: [[0x56803e, 0x628c46, 0x6f9a50]],
    groundDetail: "grass",
    path: [[0xb8ab92, 0xa89a80]],
    pathDetail: "stone_path",
  },
  {
    ground: [[0x66904a, 0x729c52, 0x80a85c]],
    groundDetail: "grass",
    path: [[0xd2bc8f, 0xc4ae82]],
    pathDetail: "sunny_plaza",
  },
];

export const LOADER_INDOOR_THEMES = {
  library: {
    ground: [[0xc78e52, 0xb37a42, 0xd49f63]],
    groundDetail: "wood_floor",
    path: [[0x9e4040, 0x832f39]],
    pathDetail: "rug",
    wall: [[0xe4d5b8, 0xd4c29e]],
  },
  cabin: {
    ground: [[0xb07a48, 0x9c6a3c, 0xc08a56]],
    groundDetail: "wood_floor",
    path: [[0x53948c, 0x477f78]],
    pathDetail: "rug",
    wall: [[0xd9c3a0, 0xc9b08a]],
  },
  workshop: {
    ground: [[0xd8cdb6, 0xcabda2]],
    groundDetail: "tile_floor",
    path: [[0xb3a68a, 0xa29477]],
    pathDetail: "mat",
    wall: [[0xb9c5d1, 0xa7b6c4]],
  },
  bedroom: {
    ground: [[0xd69a58, 0xc2854a, 0xe2aa68]],
    groundDetail: "wood_floor",
    path: [[0xb5779f, 0x9c6488]],
    pathDetail: "rug",
    wall: [[0xe8d4b0, 0xd9bf94]],
  },
  lounge: {
    ground: [[0xc78e52, 0xb37a42, 0xd49f63]],
    groundDetail: "wood_floor",
    path: [[0x5f86b5, 0x4f74a0]],
    pathDetail: "rug",
    wall: [[0xe6dcc6, 0xd6caae]],
  },
};

// Same sizing convention as the game's SCENARIO_OBJECT_VISUALS (tiles):
// width/height of the sprite quad, yOffset = center height above row bottom.
const PROP_VISUALS = {
  tree: { sprite: "tree", width: 1.3, height: 1.6, yOffset: 0.6 },
  sign: { sprite: "sign", width: 0.95, height: 1.15, yOffset: 0.55 },
  lamp: { sprite: "lamp", width: 0.75, height: 1.15, yOffset: 0.55 },
  table: { sprite: "table", width: 1.1, height: 0.95, yOffset: 0.45 },
  sofa: { sprite: "sofa", width: 1.2, height: 0.95, yOffset: 0.45 },
  desk: { sprite: "desk", width: 1.1, height: 0.95, yOffset: 0.45 },
  plant: { sprite: "plant", width: 0.9, height: 1.1, yOffset: 0.5 },
  bookshelf: { sprite: "bookshelf", width: 1.0, height: 1.3, yOffset: 0.55 },
  door: { sprite: "house", width: 1.75, height: 2.2, yOffset: 0.82 },
  chest: { sprite: "chest", width: 0.85, height: 0.75, yOffset: 0.42 },
  rock: { sprite: "rock", width: 0.95, height: 0.72, yOffset: 0.4 },
  bed: { sprite: "bed", width: 1.0, height: 1.38, yOffset: 0.62 },
  fireplace: { sprite: "fireplace", width: 1.1, height: 1.38, yOffset: 0.62 },
};

const INDEX_BY_KIND = {
  grass: 0,
  floor: 0,
  path: 1,
  rug: 1,
  wall: 2,
  water: 3,
  flower: 4,
  bridge: 5,
  exit: 7,
};
const FOOTPRINT_INDEX = 6;

function buildLibrary(theme) {
  return {
    0: { name: "ground", solid: false, colors: theme.ground, detail: theme.groundDetail },
    1: { name: "path", solid: false, colors: theme.path, detail: theme.pathDetail },
    2: {
      name: "void",
      solid: true,
      void: true,
      colors: theme.wall || [[0x86694a, 0x715741]],
      detail: "wall",
    },
    // Water/flowers/bridges are painted as ground overlays (the loader keeps
    // its own collision), which gives ponds the game's scalloped shorelines.
    3: { name: "water", solid: false, colors: [[0x3d8fd1, 0x4fa3e0, 0x358ac9]], detail: "water" },
    // Flower cells share the lawn's palette so blooms sit in the grass
    // instead of on lighter square patches.
    4: { name: "flower", solid: false, colors: theme.ground, detail: "flower" },
    5: { name: "bridge", solid: false, colors: [[0x9a6b3e, 0x8a5d34]], detail: "wood_floor" },
    [FOOTPRINT_INDEX]: {
      name: "prop footprint",
      solid: true,
      colors: theme.ground,
      detail: theme.groundDetail,
    },
    7: { name: "doormat", solid: false, colors: [[0x8f6a3e, 0x7d5c35]], detail: "mat" },
  };
}

/**
 * Bake one loader room. `kinds` is a 2D array of semantic cell kinds (grass,
 * path, water, wall, tree, sign, …). Returns the static floor canvas (PX per
 * tile, with `topRows` extra rows above the map for the back wall), the prop
 * sprites to depth-sort with the player each frame, and the cells that get
 * per-frame animation.
 */
export function bakeLoaderRoom({ kinds, indoor, theme, seed }) {
  const h = kinds.length;
  const w = kinds[0].length;
  const library = buildLibrary(theme);
  const mapData = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const kind = kinds[y][x];
      mapData.push(
        kind in INDEX_BY_KIND
          ? INDEX_BY_KIND[kind]
          : PROP_VISUALS[kind]
            ? FOOTPRINT_INDEX
            : 0,
      );
    }
  }
  const topRows = indoor ? 1 : 0;
  const floor = document.createElement("canvas");
  floor.width = w * PX;
  floor.height = (h + topRows) * PX;
  const ctx = floor.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    createGroundLayerCanvas({ mapData, tiles: library, mapWidth: w, mapHeight: h, seed }),
    0,
    topRows * PX,
    w * PX,
    h * PX,
  );

  if (indoor) {
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 2 : mapData[y * w + x]);
    const interior = (x, y) => x >= 0 && y >= 0 && x < w && y < h && at(x, y) !== 2;
    const touchesInterior = (x, y) => {
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && interior(x + dx, y + dy)) return true;
      return false;
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (at(x, y) !== 2 || !touchesInterior(x, y)) continue;
        const faceDown = interior(x, y + 1);
        const edges = {
          exposedUp: interior(x, y - 1),
          exposedDown: interior(x, y + 1),
          exposedLeft: interior(x - 1, y),
          exposedRight: interior(x + 1, y),
          faceDown,
          tall: y === 0 && faceDown,
          linkedUp: at(x, y - 1) === 2,
          linkedDown: at(x, y + 1) === 2,
          linkedLeft: at(x - 1, y) === 2,
          linkedRight: at(x + 1, y) === 2,
        };
        ctx.drawImage(createTileCanvas(library[2], x, y, seed, edges), x * PX, (y + topRows) * PX, PX, PX);
      }
    }
    const plan = planBackWall(w, seed);
    let light = null;
    for (let x = 0; x < w; x++) {
      const faceDown = interior(x, 1);
      const upper = faceDown
        ? createWallUpperCanvas(library[2], x, seed, plan[x], {
            linkedLeft: interior(x - 1, 1),
            linkedRight: interior(x + 1, 1),
          })
        : createTileCanvas(library[2], x, -1, seed, {
            faceDown: false,
            linkedUp: true,
            linkedDown: true,
            linkedLeft: true,
            linkedRight: true,
          });
      ctx.drawImage(upper, x * PX, 0, PX, PX);
      if (faceDown && plan[x]?.kind === "window" && plan[x].part === "left") {
        light = light || createWindowLightCanvas();
        ctx.drawImage(light, (x + 1 / 16) * PX, (1 + topRows) * PX, 2.5 * PX, 2.75 * PX);
      }
    }
  }

  const props = [];
  const water = [];
  const lamps = [];
  const fireplaces = [];
  const exits = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const kind = kinds[y][x];
      if (kind === "water") water.push({ x, y });
      if (kind === "exit") exits.push({ x, y });
      const tableVisual = PROP_VISUALS[kind];
      if (!tableVisual) continue;
      const canvas = createSpriteCanvas(tableVisual.sprite, seed + x * 7 + y * 13);
      if (!canvas) continue;
      // Same sizes as in the game, standing slightly above the tile's edge.
      let visual = tableVisual;
      const size = propSize(tableVisual.sprite);
      if (size) {
        visual = {
          ...tableVisual,
          ...size,
          yOffset: size.height / 2 + (tableVisual.sprite === "tree" ? -1 : 1) / 16,
        };
      }
      // Soft contact shadow baked onto the floor under each prop.
      ctx.fillStyle = "rgba(45, 31, 18, 0.24)";
      ctx.beginPath();
      ctx.ellipse(
        (x + 0.5) * PX,
        (y + topRows + 1 - 0.12) * PX,
        (Math.max(0.65, visual.width * 0.82) * PX) / 2,
        PX * 0.17,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      props.push({ tx: x, ty: y, kind, canvas, visual });
      if (kind === "lamp") lamps.push({ x, y, visual });
      if (kind === "fireplace") fireplaces.push({ x, y, visual });
    }
  }

  return { floor, topRows, width: w, height: h, props, water, lamps, fireplaces, exits };
}

let indicatorCanvas = null;
export function getLoaderIndicatorCanvas() {
  indicatorCanvas = indicatorCanvas || createNPCIndicatorCanvas();
  return indicatorCanvas;
}
