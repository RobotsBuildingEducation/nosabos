import { glowSprite } from "./villageMagic.js";
import { blit, rect } from "./pixelArt.js";
import { createXolo } from "./xolo.js";
import { snap } from "./smoothArt.js";

// Xolotl keeps the black river of Mictlan. He is a bone dog: a skeleton
// xoloitzcuintle in a faint turquoise spirit, with spirit ears, turquoise
// light in his eye sockets, calavera paint on his skull and a garland of
// cempasúchil.
export const xolotl = {
  id: "xolotl",
  name: "Xolotl",
  x: 548,
  width: 38,
  height: 36,
};

export const XOLOTL_LOOK = {
  bones: true,
  bone: "#efe4cc", farBone: "#887967", boneShade: "#ad997e", socket: "#1c1024",
  spirit: "#7ff5e01f", spiritEar: "#7ff5e04d", rim: "#fffaf0",
  shadow: "#0a061455", eye: "#7ff5e0", paint: "#f49b2a", garland: ["#f49b2a", "#ffcc4d"],
};

const SCALE = 1.16;
const drawDog = createXolo(XOLOTL_LOOK);
let aura = null;

export function drawXolotl(ctx, x, y, facing, time, greeting) {
  aura ||= glowSprite(24, "127,245,224", 0.32);
  const t = time || 0;
  ctx.globalAlpha = 0.7 + Math.sin(t * 1.3) * 0.15;
  blit(ctx, aura, snap(ctx, x - 24), snap(ctx, y - 38));
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(snap(ctx, x), snap(ctx, y));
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
