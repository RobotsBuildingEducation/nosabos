// THREE texture wrappers over the canvas painters in pixelArtCanvas.js — the
// painters own the whole look; this file only adapts canvases for the scene.
import * as THREE from "three";
import {
  createTileCanvas,
  createGroundLayerCanvas,
  createGroundDecalCanvas,
  createCharacterCanvas,
  createSpriteCanvas,
  createNPCIndicatorCanvas,
  createWallUpperCanvas,
  createWindowLightCanvas,
  planBackWall,
  GRID_SPRITE_TYPES,
  gridSpriteTiles,
  NPC_PRESETS,
  PLAYER_COLORS,
} from "./pixelArtCanvas";

function makeTexture(canvas) {
  if (!canvas) return null;
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createTileTexture(tileDef, tileX, tileY, seed, edges) {
  return makeTexture(createTileCanvas(tileDef, tileX, tileY, seed, edges));
}

export { createGroundLayerCanvas };

export function createGroundLayerTexture(options) {
  return makeTexture(createGroundLayerCanvas(options));
}

export function createGroundDecalTexture(kind, seed) {
  return makeTexture(createGroundDecalCanvas(kind, seed));
}

export function createCharacterTexture(colors, direction = "down", frame = 0) {
  return makeTexture(createCharacterCanvas(colors, direction, frame));
}

export function createSpriteTexture(type, seed) {
  return makeTexture(createSpriteCanvas(type, seed));
}

export function createNPCIndicatorTexture() {
  return makeTexture(createNPCIndicatorCanvas());
}

export function createWallUpperTexture(tileDef, tileX, seed, feature, edges) {
  return makeTexture(createWallUpperCanvas(tileDef, tileX, seed, feature, edges));
}

export function createWindowLightTexture() {
  return makeTexture(createWindowLightCanvas());
}

export {
  planBackWall,
  GRID_SPRITE_TYPES,
  gridSpriteTiles,
  NPC_PRESETS,
  PLAYER_COLORS,
};
