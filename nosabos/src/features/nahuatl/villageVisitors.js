import { celFill, paintCelPlanes } from "./smoothArt.js";
import { line, rect } from "./pixelArt.js";

const shawlX = 510;
const shawlY = 195;

// A stitched hummingbird can leave the cloth hanging from the courtyard line.
const shawl = new Path2D("M-12 -3 Q-2 0 12 1 L10 20 Q4 17 -1 20 L-11 18Z");
const wing = new Path2D("M1 0 Q-1 -6 -7 -9 Q-7 -4 -3 0Z");
const bird = new Path2D("M-8 4 L-3 0 Q-2 -2 1 -2 Q2 -5 5 -4 Q7 -3 5 -1 Q4 2 1 3 Q-3 3 -8 5Z");

const birdPlanes = {
  outline: bird,
  shadow: new Path2D("M-9 4 Q-4 2 -1 1.4 Q1.2 1.7 2.8 0.45 Q4.7 -0.3 6 -2 L7 4 L-9 6Z"),
  light: new Path2D("M-5 1.8 Q-1.2 -1.3 0.6 -1.6 Q2 -4.7 5 -4.2 L5.7 -3.35 Q3.4 -3.9 2.1 -2 Q1.3 -0.6 -0.4 -0.5Z"),
};
const wingVane = new Path2D("M-6.8 -8.7 Q-3.9 -5.7 0.3 -0.35 Q-3 -1.9 -4.85 -4.5Z");
const throat = new Path2D("M1.4 0.6 Q3.8 0.4 5 -1 Q4.7 1.4 2.1 2.4Z");
const bill = new Path2D("M5 -2.5 Q7.8 -3.2 11 -3.3 Q8.1 -2.5 5 -1.7Z");

// Where the stitched hummingbird sits on the shawl when it's home.
export const shawlBird = { x: shawlX, y: shawlY + 8 };

// `empty`: the hummingbird is away, and only loose threads show where it
// was stitched.
export function drawShawl(ctx, empty = false) {
  ctx.save();
  ctx.translate(shawlX, shawlY);
  ctx.fillStyle = celFill(ctx, -11, 0, 12, 5, "#b4556a", "#8c4c63", "#683650");
  ctx.fill(shawl);
  for (let i = 0; i < 9; i++) {
    const x = -10 + i * 2.4;
    line(ctx, i % 3 ? "#b26a76" : "#edaa87", x, -1 + i * 0.35, x - 1, 16 + Math.sin(i));
    line(ctx, "#bf877e", x - 1, 18, x - 2, 21 + (i % 3));
  }
  line(ctx, "#eabd94", -10, 13, 10, 15);
  rect(ctx, "#947553", -10, -3, 2, 4);
  rect(ctx, "#be976d", 8, 0, 2, 4);
  if (empty) {
    // The needle holes of its outline, and two threads left hanging.
    for (const [x, y] of [[-8, 12], [-5, 9], [-2, 7], [1, 6], [3, 4], [5, 4], [6, 6], [4, 9], [0, 11], [-4, 12]]) {
      rect(ctx, "#6f3a4f", x, y, 1, 1);
    }
    line(ctx, "#598e93", 2, 8, 3, 12);
    line(ctx, "#efad8c", 4, 9, 4, 11);
  }
  ctx.restore();
}

// The stitched bird itself, beak toward `dir`. `flight` (0 to 1) beats its
// wing; at rest it lies flat on the cloth.
export function drawStitchedHummingbird(ctx, x, y, dir, time, flight) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.fillStyle = flight > 0.02 ? "#477a80" : "#648e89";
  ctx.save();
  ctx.scale(1, 1 - Math.abs(Math.sin(time * 20)) * flight * 1.65);
  ctx.fill(wing);
  ctx.fillStyle = "#94b9a8";
  ctx.fill(wingVane);
  ctx.restore();
  paintCelPlanes(ctx, birdPlanes, "#558a85", "#2b5363", "#9cc6ac");
  ctx.fillStyle = "#d68d77";
  ctx.fill(throat);
  rect(ctx, "#342f42", 4, -3);
  ctx.fillStyle = "#463844";
  ctx.fill(bill);
  ctx.restore();
}

export function drawHummingbird(ctx, player, facing, time, visit) {
  // Smooth the takeoff and landing, with one high arc over the garden.
  const u = visit * visit * (3 - 2 * visit);
  const fromX = shawlBird.x,
    fromY = shawlBird.y;
  const x = fromX + (player + facing * 28 - fromX) * u + Math.sin(visit * Math.PI) * 20;
  const y = fromY + (257 - fromY) * u - Math.sin(visit * Math.PI) * 20;
  drawStitchedHummingbird(ctx, x, y + Math.sin(time * 5) * u, u > 0.65 ? -facing : 1, time, visit > 0.02 ? u : 0);
}

// The same hare that sleeps on the moon is traced out by lights above the maize.
const hare = new Path2D(
  "M-12 6 Q-14 2 -11 2 Q-12 -4 -7 -6 Q-3 -8 0 -5 L2 -7 Q0 -12 2 -16 Q5 -14 5 -9 Q7 -16 10 -16 Q10 -12 7 -7 Q11 -7 12 -3 L14 -2 Q12 0 8 0 Q8 3 5 5 L8 6 Q7 8 2 7 Q-4 8 -10 7Z",
);

export function moonHare(ctx) {
  ctx.save();
  ctx.translate(368, 81);
  ctx.rotate(-0.16);
  ctx.scale(0.9, 0.9);
  ctx.fillStyle = celFill(ctx, 4, -8, 0, 5, "#e0bd9c69", "#d5ae906b", "#bd9c886b");
  ctx.fill(hare);
  ctx.fillStyle = "#bd9c8866";
  ctx.fillRect(9, -5, 1, 1);
  ctx.restore();
}

const silkLights = [
  [-12, 3],
  [-10, -2],
  [-7, -5],
  [-2, -5],
  [1, -3],
  [4, -7],
  [2, -15],
  [5, -10],
  [7, -7],
  [10, -14],
  [9, -8],
  [12, -4],
  [13, -2],
  [9, 0],
  [6, 5],
  [8, 6],
  [2, 6],
  [-4, 7],
  [-9, 6],
  [-13, 5],
];

export function drawCornLights(ctx, time, player) {
  const nearness = Math.max(0, 1 - Math.abs(player - 939) / 97);
  ctx.save();
  for (const [i, [dx, dy]] of silkLights.entries()) {
    const phase = time * 0.7 + i * 2.3;
    const fieldX = 873 + i * 6.7 + Math.sin(phase) * 4;
    const fieldY = 208 + Math.cos(phase * 0.73) * 9;
    const x = fieldX + (939 + dx * 1.35 - fieldX) * nearness;
    const y = fieldY + (198 + dy * 1.35 - fieldY) * nearness;
    ctx.globalAlpha = 0.12 + nearness * 0.1;
    rect(ctx, "#ffc575", x - 1, y - 1, 4, 3);
    ctx.globalAlpha = 0.65 + Math.sin(phase) * 0.2 + nearness * 0.12;
    rect(ctx, "#ffeb93", x, y, i % 4 ? 1 : 2, 1);
  }
  ctx.restore();
}
