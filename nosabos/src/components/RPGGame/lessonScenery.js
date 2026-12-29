import * as THREE from "three";
import { createGroundLayerCanvas } from "./lessonTerrain";
import { createSpriteCanvas, propSize } from "./lessonProps";
import { createArtMaterial, createArtTexture } from "./lessonTextures";
import { artDirection, board, block } from "./ink/studio";
import { horizon, streetLine } from "./ink/valley";
import { canopy, bush, planter } from "./ink/garden";
import {
  facade,
  produce,
  rail,
  stall,
  festivalGate,
  station as clockTower,
} from "./ink/shops";
import { furniture } from "./ink/furniture";
import { sidePiece } from "./ink/sides";
import { stand, STANDS } from "./ink/stands";

function drawProp(b, type, v, station) {
  const { outside, place } = b.style;
  if (place && type.startsWith("side:")) return sidePiece(b, type.slice(5), place);
  if (place && type === "column") return sidePiece(b, place.pillar ?? "goldPillar", place);
  if (place && stand(b, type, place, v % 2)) return;
  switch (type) {
    case "gateArch":
      return festivalGate(b);
    case "clockTower":
      return clockTower(b);
    case "rail":
      return rail(b, b.style.night);
    case "house":
    case "building":
    case "pavilion":
      return facade(b, v);
    case "sakura":
      return canopy(b, true);
    case "tree":
      return canopy(b, v === 1 || v === 3);
    case "hedge":
    case "azalea":
      return bush(b, type);
    case "trough":
    case "plant":
    case "basket":
    case "ivy":
    case "daisies":
      return planter(b, type);
    case "counter":
      if (outside) return stall(b, station === "stallB" ? 1 : 0);
      break;
    case "shelf":
      if (outside) {
        block(b, 7, 40, 86, 46, 8, b.style.wood);
        for (let j = 0; j < 4; j++)
          produce(
            b,
            28 + 44 * (j % 2),
            39 + 38 * Math.floor(j / 2),
            1.36,
            (j + v) % 4,
          );
        return;
      }
      break;
  }
  return furniture(b, type, v);
}

// These canvases are GPU texture sources. Everything is drawn locally from
// map metadata, with a small shared set of variations for repeated props.
export function createScenery(outside, environment, seed) {
  const style = artDirection(environment, outside);
  const { theme } = style;
  const textures = new Map();
  function texture(type, position, station) {
    const count =
      type === "tree"
        ? 5
        : [
              "house",
              "hedge",
              "azalea",
              "shelf",
              "plant",
              "table",
              "bookshelf",
              "boxes",
            ].includes(type)
          ? 3
          : 1;
    const variant =
      (Math.imul(position ^ (position >>> 4), 2654435761) >>> 0) % count;
    const key = [type, variant, station].join(":");
    if (textures.has(key)) return textures.get(key);
    const b = board(
      100,
      100,
      seed + variant * 157,
      style,
      type === "tree" || type === "house" ? 3 : 2,
    );
    const legacy = drawProp(b, type, variant, station) === false;
    const canvas = legacy ? createSpriteCanvas(type, position) : b.ctx.canvas;
    const map = createArtTexture(canvas);
    textures.set(key, map);
    return map;
  }
  function ground(options) {
    return createArtTexture(
      createGroundLayerCanvas({ ...options, outside, theme, style }),
    );
  }

  // Generic furniture in the map data becomes whatever suits the place.
  // Stations keep their own look, since tasks refer to them.
  function kind({ type, stationId }, index = 0) {
    const swap = !stationId && style.place?.stands?.[type];
    return Array.isArray(swap) ? swap[index % swap.length] : swap || type;
  }

  function size(type) {
    if (style.place && STANDS[type]) return { width: STANDS[type][0], height: STANDS[type][1] };
    // The illustrated stalls and trees are landmarks. Adjacent kitchen
    // appliances stay narrow enough to fit a single bay.
    const bounds = {
      column: [0.85, 1.9],
      tree: [2.93, 2.9],
      counter: outside ? [2.36, 2.32] : [1.76, 1.68],
      plant: [1.23, 1.36],
      shelf: outside ? [1.4, 1.26] : [1.12, 1.46],
      table: [1.66, outside || theme === "market" ? 1.4 : 1.52],
      desk: [1.68, 1.48],
      bench: [1.82, 1.22],
      lamp: outside ? [1.28, 2.08] : [0.76, 1.7],
      freezer: [1.58, 1.23],
      bookshelf: [1.44, 1.76],
      gate: [1.62, 1.25],
      speaker: [1.14, 1.31],
      sofa: [2, 1.44],
      fountain: [2.18, 2.18],
      balloons: [1.79, 1.87],
    }[type];
    return bounds ? { width: bounds[0], height: bounds[1] } : propSize(type);
  }
  return {
    texture,
    ground,
    kind,
    size,
    style,
    horizon: (span) => createArtTexture(horizon(style, span, seed)),
    wires: (span) => createArtTexture(streetLine(style, span, seed)),
    dispose: () => textures.clear(),
  };
}
// Project a prop's actual silhouette away from the upper-left light. The
// shared alpha follows the same texture as it loads. Feet remain anchored.
export function castShadow(mesh, outside, footInset = 0) {
  const { width, height } = mesh.geometry.parameters;
  const material = createArtMaterial(mesh.material.map, outside ? 0.28 : 0.22);
  // Projecting down the floor flips the plane's winding.
  material.side = THREE.BackSide;
  material.color.setRGB(0.022, 0.026, 0.09);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    material,
  );
  const lean = outside ? 0.55 : 0.34;
  const depth = outside ? 0.36 : 0.24;
  const anchor = height / 2 - footInset;
  shadow.geometry.applyMatrix4(
    new THREE.Matrix4().set(
      1,
      lean,
      0,
      lean * anchor,
      0,
      -depth,
      0,
      -(1 + depth) * anchor + height * 0.045,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1,
    ),
  );
  shadow.position.copy(mesh.position);
  shadow.renderOrder = 90;
  return shadow;
}
