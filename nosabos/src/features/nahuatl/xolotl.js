import { glowSprite } from "./villageMagic.js";
import { rect } from "./pixelArt.js";
import { createXolo } from "./xolo.js";

// Xolotl keeps the black river of Mictlan. In the old stories only a reddish
// dog will carry a soul across, so he is copper, with bone-white paint on his
// face, a white crest, turquoise eyes and a garland of cempasúchil.
export const xolotl = {
  id: "xolotl",
  name: "Xolotl",
  x: 548,
  width: 38,
  height: 36,
};

export const XOLOTL_LOOK = {
  skin: "#9a4f36", farSkin: "#763a2a", underSkin: "#82422e", sheen: "#bd6d48", rim: "#f3b878",
  ink: "#2a1620", shadow: "#0a061455", legLight: "#c27a52", neckLight: "#eaa56c", mouth: "#3a1420",
  tongue: "#e27b8c", jaw: "#7c3f2e", cheek: "#b0603f", brow: "#f2d9b0", eye: "#7ff5e0",
  eyeGlint: "#ffffff", noseGlint: "#c9928a", ear: "#8a4632", earInner: "#d98a76",
  spots: "#f2dcb4", tuft: "#f6eedb", paint: "#f6eedb", garland: ["#f49b2a", "#ffcc4d"],
};

const SCALE = 1.16;
const drawDog = createXolo(XOLOTL_LOOK);
let aura = null;

export function drawXolotl(ctx, x, y, facing, time, greeting) {
  aura ||= glowSprite(24, "127,245,224", 0.32);
  const t = time || 0;
  ctx.globalAlpha = 0.7 + Math.sin(t * 1.3) * 0.15;
  ctx.drawImage(aura, Math.round(x - 24), Math.round(y - 38));
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(SCALE, SCALE);
  drawDog(ctx, 0, 0, facing, { gait: 0, time: t, attention: greeting ? 1 : 0, idle: t + 4 });
  ctx.restore();
  // Souls he has carried still keep him company: small lights that circle.
  for (let i = 0; i < 3; i++) {
    const a = t * (0.7 + i * 0.2) + i * 2.1;
    const px = x + Math.cos(a) * (16 + i * 3),
      py = y - 24 + Math.sin(a * 1.4) * 6 - i * 3;
    ctx.globalAlpha = 0.5 + Math.sin(t * 2 + i) * 0.3;
    rect(ctx, i % 2 ? "#bff7ee" : "#e8dcff", px, py, 1, 1);
  }
  ctx.globalAlpha = 1;
}
