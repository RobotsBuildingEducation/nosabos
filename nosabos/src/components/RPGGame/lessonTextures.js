// THREE adapters for the painted lesson world. The canvas painters own the
// whole look; this file only decides how their pictures reach the screen.
import * as THREE from "three";
import { surface } from "./celArt";
import { drawLessonIcon } from "./lessonIcons";
import { createSpriteCanvas } from "./lessonProps";
import {
  createGroundDecalCanvas,
  createForestCanvas,
  createGroundLayerCanvas,
  createHorizonCanvas,
  createNPCIndicatorCanvas,
  createTileCanvas,
  createWallUpperCanvas,
  createWindowLightCanvas,
  FOREST_TILES,
} from "./lessonTerrain";

// Pictures are uploaded premultiplied and without color conversion, and the
// renderer writes them out the same way, so soft edges blend exactly as they
// do on a 2D canvas: no dark fringes around light shapes. `live` canvases are
// repainted at screen resolution many times a second and skip the mipmaps.
export function createArtTexture(canvas, { live = false } = {}) {
  if (!canvas) return null;
  const texture = new THREE.CanvasTexture(canvas);
  texture.premultiplyAlpha = true;
  texture.colorSpace = THREE.NoColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = live ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = !live;
  return texture;
}

export function createArtMaterial(map, opacity = 1) {
  const material = new THREE.MeshBasicMaterial({
    map,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  fadeArt(material, opacity);
  return material;
}

// Premultiplied pictures fade by scaling color and alpha together.
export function fadeArt(material, opacity) {
  material.opacity = opacity;
  material.color.setScalar(opacity);
}

export const createTileTexture = (...args) =>
  createArtTexture(createTileCanvas(...args));
export const createGroundLayerTexture = (options) =>
  createArtTexture(createGroundLayerCanvas(options));
export const createGroundDecalTexture = (kind, seed) =>
  createArtTexture(createGroundDecalCanvas(kind, seed));
export const createSpriteTexture = (type, seed) =>
  createArtTexture(createSpriteCanvas(type, seed));
export const createNPCIndicatorTexture = () =>
  createArtTexture(createNPCIndicatorCanvas());
export const createWallUpperTexture = (...args) =>
  createArtTexture(createWallUpperCanvas(...args));
export const createWindowLightTexture = () =>
  createArtTexture(createWindowLightCanvas());

export const createHorizonTexture = (widthTiles, seed) =>
  createArtTexture(createHorizonCanvas(widthTiles, seed));

// A forest floor as large as needed, from one repeating picture.
export function createForestTexture(widthTiles, heightTiles, seed) {
  const texture = createArtTexture(createForestCanvas(seed));
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(widthTiles / FOREST_TILES, heightTiles / FOREST_TILES);
  return texture;
}

export function createBlockedTileHintTexture() {
  const ctx = surface(16, 16, 10);
  drawLessonIcon(ctx, "blocked", 16);
  return createArtTexture(ctx.canvas);
}

// Two flat ovals, the same shadow the characters stand on.
export function createContactShadowTexture() {
  const ctx = surface(64, 24, 2);
  for (const [rx, ry, alpha] of [
    [31, 11, 0.62],
    [22, 7.5, 0.5],
  ]) {
    ctx.fillStyle = `rgba(38, 24, 50, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(32, 12, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return createArtTexture(ctx.canvas);
}

export function createMoteTexture(color) {
  const ctx = surface(16, 16, 2);
  for (const [radius, alpha] of [
    [7.5, 0.25],
    [3.6, 0.95],
  ]) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(8, 8, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  return createArtTexture(ctx.canvas);
}
