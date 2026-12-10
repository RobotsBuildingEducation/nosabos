const tau = 2 * Math.PI;

// Tapered limb through joints, round at every joint.
export function limb(ctx, color, points, widths) {
  ctx.fillStyle = color;
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i],
      [x1, y1] = points[i + 1];
    const l = Math.hypot(x1 - x0, y1 - y0) || 1e-6;
    const nx = -(y1 - y0) / l,
      ny = (x1 - x0) / l;
    const w0 = widths[i] / 2,
      w1 = widths[i + 1] / 2;
    ctx.beginPath();
    ctx.moveTo(x0 + nx * w0, y0 + ny * w0);
    ctx.lineTo(x1 + nx * w1, y1 + ny * w1);
    ctx.lineTo(x1 - nx * w1, y1 - ny * w1);
    ctx.lineTo(x0 - nx * w0, y0 - ny * w0);
    ctx.fill();
  }
  for (let i = 0; i < points.length; i++) {
    ctx.beginPath();
    ctx.arc(points[i][0], points[i][1], widths[i] / 2, 0, tau);
    ctx.fill();
  }
}

// Angles are measured forward from a hanging arm in the figure's local space.
export function armJoint([x, y], length, degrees) {
  const angle = degrees * Math.PI / 180;
  return [x + length * Math.sin(angle), y + length * Math.cos(angle)];
}

export function drawArm(ctx, shoulder, elbow, wrist, colors, handAngle) {
  const cuff = shoulder.map((v, i) => v + (elbow[i] - v) * 0.72);
  limb(ctx, colors.skin, [cuff, elbow, wrist], [2.9, 2.7, 1.65]);
  limb(ctx, colors.sleeve, [shoulder, cuff], [4.5, 3.8]);

  // Follow the sleeve hem around the arm, even when the elbow lifts.
  ctx.save();
  ctx.translate(...cuff);
  ctx.rotate(Math.atan2(elbow[1] - shoulder[1], elbow[0] - shoulder[0]));
  ctx.fillStyle = colors.hem;
  ctx.fillRect(0, -1.7, 0.65, 3.4);
  ctx.restore();

  ctx.save();
  ctx.translate(...wrist);
  ctx.rotate(handAngle ?? Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]));
  ctx.fillStyle = colors.hand;
  ctx.beginPath();
  ctx.ellipse(0.9, 0, 1.75, 1.05, 0, 0, tau);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0.9, -0.72, 0.9, 0.55, -0.35, 0, tau);
  ctx.fill();
  ctx.restore();
}
