import { glowSprite } from "./villageMagic.js";
import { line, oval, rect } from "./pixelArt.js";

// Quetzalcoatl, the feathered serpent, crossing the sky over Abuelo's valley:
// a serpent's body clothed in emerald quetzal plumes, a ruff of red, gold and
// turquoise feathers at the neck, long tail streamers. He goes over one way,
// turns where nobody can see, and comes back. Nobody on the farm looks up.
const PARALLAX = 0.25;
const SPEED = 28;
const FROM = -130;
const TO = 1040;
const PASS = (TO - FROM) / SPEED;
const SEGMENTS = 34;
const STEP = 2.2 / SPEED;
const RUFF = ["#d8343e", "#f2c14e", "#1f9a6b", "#33c6b8"];

// Where the head is at time t, in sky pixels.
function headAt(t) {
  const lap = ((t % (PASS * 2)) + PASS * 2) % (PASS * 2);
  const u = (lap % PASS) / PASS;
  const x = lap < PASS ? FROM + u * (TO - FROM) : TO - u * (TO - FROM);
  return [x, 84 + Math.sin(t * 0.21) * 16 + Math.sin(t * 0.083 + 1) * 12];
}

export function createQuetzalcoatl() {
  const aura = glowSprite(14, "120,240,190", 0.45);
  const spark = glowSprite(4, "255,215,120", 0.7);

  function stamp(ctx, sprite, x, y, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(sprite, Math.round(x - sprite.width / 2), Math.round(y - sprite.height / 2));
    ctx.globalAlpha = 1;
  }

  // `glow` is how strongly he shines: most at night, least at noon.
  return (ctx, camera, t, glow = 1) => {
    const shift = camera * PARALLAX;
    const path = [];
    for (let i = 0; i <= SEGMENTS + 1; i++) {
      const [x, y] = headAt(t - i * STEP);
      path.push([x - shift, y]);
    }
    const width = ctx.canvas.width;
    if (path.every(([x]) => x < -50 || x > width + 50)) return;
    // The body swims through the air: a wave runs from the neck to the tail.
    const body = path.map(([x, y], i) => {
      const [ax, ay] = path[Math.max(i - 1, 0)],
        [bx, by] = path[Math.min(i + 1, path.length - 1)];
      const length = Math.hypot(ax - bx, ay - by) || 1;
      const dx = (ax - bx) / length,
        dy = (ay - by) / length;
      const wave = Math.sin(t * 2.6 - i * 0.42) * (0.5 + 2.6 * (i / SEGMENTS));
      return { x: x - dy * wave, y: y + dx * wave, dx, dy };
    });
    const head = body[0];
    const facing = head.dx < 0 ? -1 : 1;

    // Gold dust falls behind him.
    for (let k = 0; k < 12; k++) {
      const [x, y] = headAt(t - (SEGMENTS + 3 + k * 2) * STEP);
      const sx = x - shift + Math.sin(k * 1.7 + t) * 2,
        sy = y + 3 + k * 0.8 + Math.sin(k * 2.3 + t * 2) * 2;
      ctx.globalAlpha = (1 - k / 12) * 0.8;
      rect(ctx, k % 3 ? "#ffd77a" : "#8ff7e6", sx, sy, 1, 1);
    }
    ctx.globalAlpha = 1;

    // Three long tail plumes, each ending in a turquoise eye.
    const tail = body[SEGMENTS];
    for (let s = -1; s <= 1; s++) {
      let px = tail.x,
        py = tail.y;
      for (let j = 1; j <= 11; j++) {
        const sway = Math.sin(t * 3 + j * 0.5 + s * 1.3) * j * 0.22 + s * j * 0.45;
        const nx = tail.x - tail.dx * j * 2.2 - tail.dy * sway,
          ny = tail.y - tail.dy * j * 2.2 + tail.dx * sway;
        line(ctx, j % 2 ? "#1f8f62" : "#2fbf7f", px, py, nx, ny);
        px = nx;
        py = ny;
      }
      oval(ctx, "#5fe0c8", px, py, 1.5, 1.2);
      rect(ctx, "#1b5fa8", px, py, 1, 1);
    }

    // The body, tail first, thickening toward the neck.
    for (let i = SEGMENTS; i >= 1; i--) {
      const { x, y } = body[i];
      const r = 0.9 + 2.6 * (1 - i / SEGMENTS) ** 0.9;
      oval(ctx, "#136b4c", x, y + 0.6, r, r);
      oval(ctx, i % 4 === 0 ? "#33c6b8" : "#1f9a6b", x, y, r, r);
      rect(ctx, "#6fe3a6", x - r * 0.4, y - r * 0.7, Math.max(1, r * 0.8), 1);
      if (i % 2 === 0) rect(ctx, "#f2c14e", x, y + r * 0.6, 1, 1);
    }
    // Quetzal plumes rise off his back and stream behind.
    for (let i = 4; i < SEGMENTS - 2; i += 3) {
      const { x, y, dx, dy } = body[i];
      const r = 0.9 + 2.6 * (1 - i / SEGMENTS) ** 0.9;
      const lift = 2.4 + (1 - i / SEGMENTS) * 2.4 + Math.sin(t * 4 + i) * 0.6;
      const back = 5 + lift * 0.5;
      const ex = x - dx * back + facing * dy * lift,
        ey = y - dy * back - facing * dx * lift - r;
      line(ctx, i % 9 === 1 ? "#d8343e" : "#2fbf7f", x, y - r, ex, ey);
      rect(ctx, "#9ff0c0", ex, ey, 1, 1);
    }

    // The ruff at his neck: feathers fanned out behind the head.
    const neck = body[2];
    for (let k = 0; k < 13; k++) {
      const a = Math.atan2(-neck.dy, -neck.dx) + (k - 6) * 0.36;
      const reach = 4.5 + (k % 2) * 1.6 + Math.sin(t * 5 + k) * 0.5;
      const ex = neck.x + Math.cos(a) * reach,
        ey = neck.y + Math.sin(a) * reach;
      line(ctx, RUFF[k % 4], neck.x + Math.cos(a) * 1.5, neck.y + Math.sin(a) * 1.5, ex, ey, k % 2 ? 1 : 2);
      rect(ctx, k % 2 ? "#ffe9a0" : RUFF[(k + 1) % 4], ex, ey, 1, 1);
    }

    // The head: a serpent's, open-jawed, with a feathered crest.
    stamp(ctx, aura, head.x, head.y, glow * (0.5 + Math.sin(t * 1.4) * 0.12));
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.scale(facing * 1.35, 1.35);
    ctx.rotate(Math.atan2(head.dy, head.dx * facing));
    for (const [cx, cy, tip] of [[-7, -7, "#5fe0c8"], [-8.5, -4.6, "#f2c14e"], [-5.6, -9, "#5fe0c8"]]) {
      ctx.strokeStyle = "#2fbf7f";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-0.6, -2.4);
      ctx.quadraticCurveTo(cx * 0.4, cy * 0.9, cx, cy);
      ctx.stroke();
      ctx.fillStyle = tip;
      ctx.fillRect(cx - 0.5, cy - 0.5, 1.2, 1.2);
    }
    ctx.fillStyle = "#17704f";
    ctx.beginPath();
    ctx.moveTo(-0.6, 1);
    ctx.lineTo(6.2, 2.4 + Math.sin(t * 3) * 0.4);
    ctx.lineTo(5.2, 3.4);
    ctx.lineTo(-0.8, 2.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#a0202e";
    ctx.beginPath();
    ctx.moveTo(1, 0.9);
    ctx.lineTo(6.2, 1.2);
    ctx.lineTo(5.6, 2.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#1e8a60";
    ctx.beginPath();
    ctx.ellipse(1.6, -0.6, 4.8, 2.8, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4fd393";
    ctx.beginPath();
    ctx.ellipse(2.2, -1.9, 3, 0.9, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff6e0";
    ctx.fillRect(5, 1, 0.8, 1);
    ctx.fillStyle = "#ffd75a";
    ctx.fillRect(2.6, -1.6, 1.6, 1.1);
    ctx.fillStyle = "#2a1c24";
    ctx.fillRect(3.2, -1.7, 0.6, 1.3);
    ctx.fillStyle = "#2fbf7f";
    ctx.fillRect(5.6, -2.6, 1.4, 1);
    if (Math.sin(t * 5) > 0.35) {
      ctx.strokeStyle = "#ff5a6a";
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(6, 1.8);
      ctx.lineTo(8.6, 1.6);
      ctx.lineTo(9.6, 1);
      ctx.moveTo(8.6, 1.6);
      ctx.lineTo(9.6, 2.3);
      ctx.stroke();
    }
    ctx.restore();
    for (let k = 0; k < 3; k++) {
      const a = t * 2 + k * 2.1;
      stamp(ctx, spark, head.x + Math.cos(a) * 6, head.y + Math.sin(a) * 4, glow * 0.6);
    }
  };
}
