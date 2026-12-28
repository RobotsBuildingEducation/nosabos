import { INK, P } from "./brush";

// People and animals, in the hand of the app stickers. Feet at (0, 0).
const C = { hair: "#6699cc", deep: "#4a79b4", pink: "#f593c6", rose: "#e06aa8", skin: "#f7b9ae", coral: "#f0826b", cream: "#fff4e4", plum: P.plum };

const FAR = { skin: "#dc9388", pink: "#d868a3", cream: "#e3cdc6", shoe: "#38243f" };

// Head in the sticker's own proportions: 620 wide, chin at y 466. Buns lie
// behind it, the fringe and side locks in front.
function headFront(h, face) {
  const { fill, ink } = h;
  // Buns carry on down behind the hair, so no gap opens as the sheets shift
  h.part("crown", () => {
    fill("M176 132C138 96 158 32 236 22C290 20 302 52 296 82V210H200Z", C.hair);
    fill("M424 78C424 38 470 18 520 32C574 52 594 116 566 158L530 240H424Z", C.hair);
    fill("M176 132C150 104 156 60 196 36C176 76 190 104 214 116ZM566 158C552 130 520 104 480 92L520 78C560 84 588 116 566 158Z", C.deep);
    ink("M176 132C138 96 158 30 236 21C292 20 302 50 296 84M424 78C424 38 470 18 520 32C574 52 594 116 566 158", 14);
  });
  h.part("face", () => {
    fill("M560 300C594 304 596 374 556 388Z", C.skin);
    ink("M574 304C594 312 594 366 562 386M560 330C572 332 572 350 562 360", 11, { tip: 0.4 });
    fill("M280 170H410L520 250C522 310 520 390 502 432C486 456 420 468 352 468C290 470 204 464 182 438C160 400 162 330 166 250Z", C.skin);
    fill("M502 300C514 390 480 440 352 446C280 448 220 440 184 420C200 462 280 470 352 468C430 468 490 456 506 420C520 380 522 330 518 290Z", "#e89f95");
    blush(h); faces[face](h);
    ink("M178 432C200 462 270 466 352 467", 12, { to: 0.1 });
    ink("M366 463C420 464 470 456 500 440", 12, { from: 0.08 });
  });
  h.part("fringe", () => {
    fill("M126 240L170 236L162 294C182 360 166 400 178 440C184 486 204 516 246 537C220 540 186 534 160 500C128 440 112 360 126 240Z", C.hair);
    fill("M516 276C520 380 512 440 470 490C450 514 426 524 402 521C440 536 486 530 520 490C560 440 572 360 566 270Z", C.hair);
    fill("M548 280C552 380 530 450 484 500C460 518 430 526 402 521C440 536 486 530 520 490C560 440 572 360 566 270Z", C.deep);
    ink("M134 304C112 366 128 446 160 500C186 534 216 540 246 537C204 514 182 482 177 440C164 400 184 366 164 306", 12, { from: 0.03, to: 0.04, tip: 0.45 });
    ink("M515 314C520 390 508 446 470 490C450 514 426 525 402 520C440 538 486 530 520 490C562 440 572 356 564 282", 12, { from: 0.03, to: 0.05, tip: 0.45 });
  });
  h.part("fringe", () => {
    // Fringe: colour runs past its line and stops flat, uninked.
    fill("M92 292C72 200 128 116 262 82C360 58 470 78 536 134C584 178 594 238 578 294L508 284L418 270C414 210 408 172 386 170C368 170 356 196 342 218C326 196 312 172 296 176C276 186 276 230 282 276L206 290Z", C.hair);
    fill("M540 138C584 178 594 238 578 294L508 284C524 236 530 180 540 138Z", C.deep);
    ink("M292 82C380 58 478 74 538 134C584 180 594 230 578 270", 13, { from: 0.05, tip: 0.4 });
    ink("M196 126C120 160 72 216 92 282", 14, { tip: 0.4 });
    // Locks of fringe, a few decided strokes.
    ink("M238 140C196 176 178 226 212 272", 13, { tip: 0.35 });
    ink("M144 196C124 226 124 262 142 288", 12, { tip: 0.3 });
    ink("M284 262C268 214 278 176 298 175C314 176 328 200 342 217C356 196 370 169 387 170C410 174 408 222 418 262", 13);
    ink("M224 236C236 212 262 212 276 226M398 216C428 206 444 222 450 238", 11, { tip: 0.3 });
    ink("M486 172C504 202 504 238 490 268", 12, { tip: 0.3 });
    ink("M118 176C144 168 166 164 188 162M424 150C466 142 510 150 548 156M350 148L352 149M382 150L388 151", 8, { color: C.pink, tip: 0.6 });
  });
}

// Turned to the right: the near bun, ear and lock come forward, the far bun
// and far lock go behind the face, and the face itself sits round the curve.
function headTurned(h, face) {
  const { fill, ink, dot } = h;
  h.part("crown", () => {
    fill("M414 92C404 44 444 16 492 26C544 38 566 92 542 144L520 240H420Z", C.deep);
    ink("M414 100C404 44 444 16 492 26C544 38 566 92 544 142", 13);
  });
  h.part("behind", () => {
    // Hair down the back of the neck
    fill("M108 280C88 380 104 470 146 512C190 544 260 540 318 500L330 380Z", C.deep);
    ink("M120 420C124 462 134 494 150 514C190 542 250 540 300 512", 12, { tip: 0.45 });
    // The far lock
    fill("M500 250C528 330 528 430 488 488C474 506 454 518 432 520C474 534 514 518 538 478C568 420 572 330 552 250Z", C.deep);
    ink("M432 520C474 534 514 518 538 478C568 420 572 340 556 262", 12, { from: 0.04, to: 0.05, tip: 0.45 });
  });
  h.part("face", () => {
    const skin = "M196 180H470C522 208 534 262 526 304C522 326 536 346 534 376C530 424 478 462 404 468C320 472 236 458 208 420C184 380 184 280 196 180Z";
    fill(skin, C.skin);
    h.within(skin, () => {
      fill("M208 380C240 440 330 452 404 446C470 440 512 410 540 372V480H190Z", "#e89f95");
      // Cheeks, the far one going out of sight
      for (const [x, rx] of [[300, 36], [506, 20]]) {
        dot(x, 408, rx, 22, C.coral);
        ink(`M${x - rx * 0.36} 396L${x - rx * 0.46} 416M${x + rx * 0.4} 396L${x + rx * 0.3} 416`, 9, { tip: 0.6 });
      }
    });
    turnedFaces[face](h);
    ink("M527 296C522 324 537 346 534 376C530 424 480 460 414 467", 12, { from: 0.06, to: 0.08, tip: 0.45 });
    ink("M396 469C330 472 268 460 232 440", 12, { to: 0.1 });
  });
  h.part("fringe", () => {
    const hair = "M112 300C84 200 134 112 268 80C370 56 470 74 530 134C562 172 566 232 548 286L506 274C502 216 484 174 462 172C444 172 434 198 422 220C406 196 390 174 372 178C350 188 344 234 348 276L290 284C262 290 240 310 230 340C204 400 200 450 214 490C222 514 238 530 262 538C214 548 170 538 142 502C104 446 96 370 112 300Z";
    fill(hair, C.hair);
    // The back of the head turns away from the light
    h.within(hair, () => fill("M60 250C70 400 100 500 190 560L262 538C190 520 156 470 146 400C138 340 140 290 150 250Z", C.deep));
    ink("M300 76C388 58 480 82 532 136C562 176 566 224 550 278", 13, { from: 0.05, tip: 0.4 });
    ink("M204 106C128 142 86 210 108 300C96 372 106 448 142 502C170 538 214 548 262 538C222 520 206 478 210 436", 13, { from: 0.05, to: 0.06, tip: 0.42 });
    ink("M350 266C340 222 350 180 374 178C390 178 406 200 422 219C434 198 446 171 463 172C486 176 494 224 506 264", 13);
    ink("M300 130C262 168 246 222 268 276M222 150C184 196 170 250 184 306", 12, { tip: 0.3 });
    ink("M302 224C314 206 334 208 342 220M476 208C500 204 514 222 518 238", 11, { tip: 0.3 });
    ink("M146 184C170 172 194 166 216 164M470 146C500 150 520 158 536 170M392 148L396 149", 8, { color: C.pink, tip: 0.6 });
  });
  h.part("fringe", () => {
    fill("M176 132C130 94 146 26 232 16C296 14 312 54 304 88C270 112 220 126 176 132Z", C.hair);
    fill("M176 132C146 100 152 58 188 34C174 72 194 98 236 104C262 106 286 100 304 88C270 112 220 126 176 132Z", C.deep);
    ink("M178 134C130 94 146 26 232 16C298 14 312 54 303 90M206 70C222 54 244 52 260 62", 14, { tip: 0.4 });
  });
  // Near ear, over the hair behind it
  h.part("fringe", () => {
    fill("M262 312C232 298 210 322 216 356C220 386 244 400 266 386Z", C.skin);
    ink("M262 312C232 298 210 322 216 356C220 386 244 400 264 388M250 334C234 332 230 350 242 364", 11, { tip: 0.45 });
  });
}

// The same head walking away: all hair, parted down the middle.
function headBack(h) {
  const { fill, ink } = h;
  h.part("face", () => {
  fill("M176 132C138 96 158 32 236 22C290 20 302 52 296 82Z", C.hair);
  fill("M424 78C424 38 470 18 520 32C574 52 594 116 566 158Z", C.hair);
  fill("M92 292C72 200 128 116 262 82C360 58 470 78 536 134C584 178 594 238 578 294C582 372 556 440 520 474C440 500 230 502 164 474C116 430 96 360 92 292Z", C.hair);
  fill("M110 372C180 424 260 402 340 430C420 404 500 424 566 370C556 430 540 456 520 474C440 500 230 502 164 474C136 448 118 412 110 372Z", C.deep);
  fill("M104 330C100 420 128 486 166 512C190 530 220 538 246 537C212 512 190 478 184 440Z", C.hair);
  fill("M568 330C572 420 544 486 506 508C480 526 440 532 402 521C444 506 474 476 490 440Z", C.hair);
  ink("M176 132C138 96 158 30 236 21C292 20 302 50 296 84M424 78C424 38 470 18 520 32C574 52 594 116 566 158", 14);
  ink("M292 82C380 58 478 74 538 134C584 180 596 250 576 330C570 400 552 456 512 502C482 528 440 534 402 521C436 510 462 492 478 466", 13, { from: 0.04, tip: 0.4 });
  ink("M196 126C110 164 70 236 100 330C104 400 126 462 160 500C186 532 216 540 246 537C216 518 198 494 188 462", 13, { from: 0.05, tip: 0.4 });
  ink("M338 78C346 150 330 220 342 300M236 120C200 180 186 250 196 330M446 118C478 176 492 250 480 330M284 380C300 410 320 424 340 430M400 372C386 404 368 420 348 428", 11, { tip: 0.3 });
  ink("M118 196C144 186 166 180 190 178M420 160C462 152 506 160 546 168", 8, { color: C.pink, tip: 0.6 });
  });
}

const faces = {
  blink(h) {
    h.ink("M222 344C240 360 280 360 300 340M222 344L208 336M392 340C412 360 452 360 470 344M470 344L486 334", 13, { tip: 0.45 });
    h.fill("M306 393L360 382C366 410 354 438 340 440C322 430 310 412 306 393Z", C.pink);
    h.ink("M306 391C324 392 344 386 360 384C364 412 354 436 340 440M308 396C312 408 316 414 320 420", 11, { tip: 0.5 });
  },
  open(h) {
    const { ink, dot, fill } = h;
    for (const [x, y] of [[262, 334], [428, 332]]) {
      dot(x, y, 39, 49, INK, 0.06);
      dot(x + 2, y - 30, 23, 14, C.hair, -0.1);
      dot(x + 4, y + 26, 26, 16, C.pink, -0.42);
      dot(x - 14, y - 32, 6, 5, "#ffffff");
    }
    ink("M172 318C182 330 188 332 196 320C212 296 240 270 288 282", 13, { from: 0.1, to: 0.3, tip: 0.35 });
    ink("M394 276C420 258 456 262 480 288C492 300 502 300 516 294", 13, { from: 0.25, to: 0.1, tip: 0.35 });
    fill("M306 393L360 382C366 410 354 438 340 440C322 430 310 412 306 393Z", C.pink);
    ink("M306 391C324 392 344 386 360 384C364 412 354 436 340 440M308 396C312 408 316 414 320 420", 11, { tip: 0.5 });
  },
  joy(h) {
    const { ink, fill } = h;
    ink("M196 344C220 306 262 300 296 340M196 344L182 330M394 338C424 300 468 304 492 342M492 342L508 330", 13, { tip: 0.45 });
    fill("M286 386C330 392 376 384 408 366C420 404 388 440 344 440C308 438 284 418 286 386Z", C.coral);
    ink("M286 386C330 392 376 384 408 366C420 404 388 440 344 440C308 438 280 418 286 386", 12, { from: 0.04, to: 0.04 });
  },
};

// The same looks on a turned head: the far eye is narrower and nearer the edge.
const turnedFaces = {
  open({ ink, dot, fill }) {
    for (const [x, y, k] of [[352, 334, 1], [482, 332, 0.7]]) {
      dot(x, y, 38 * k, 49, INK, 0.04);
      dot(x + 3 * k, y - 30, 23 * k, 14, C.hair, -0.1);
      dot(x + 5 * k, y + 26, 26 * k, 16, C.pink, -0.3);
      dot(x - 12 * k, y - 32, 6, 5, "#ffffff");
    }
    ink("M268 316C278 328 284 328 290 316C306 292 334 268 378 280", 13, { from: 0.1, to: 0.3, tip: 0.35 });
    ink("M454 276C476 260 500 264 514 284", 13, { from: 0.25, to: 0.1, tip: 0.35 });
    fill("M398 392L450 382C456 408 444 436 430 438C414 430 402 412 398 392Z", C.pink);
    ink("M396 391C416 392 436 386 451 383C456 410 446 434 430 439M400 396C404 408 408 414 412 420", 11, { tip: 0.5 });
  },
  blink({ ink, fill }) {
    ink("M314 342C332 360 370 360 390 342M314 342L300 334M462 342C474 356 496 356 508 344", 13, { tip: 0.45 });
    fill("M398 392L450 382C456 408 444 436 430 438C414 430 402 412 398 392Z", C.pink);
    ink("M396 391C416 392 436 386 451 383C456 410 446 434 430 439", 11, { tip: 0.5 });
  },
  joy({ ink, fill }) {
    ink("M306 344C330 304 370 302 392 340M306 344L292 332M456 340C472 306 500 306 512 342", 13, { tip: 0.45 });
    fill("M372 386C410 392 450 384 480 366C490 404 462 440 424 440C392 438 370 418 372 386Z", C.coral);
    ink("M372 386C410 392 450 384 480 366C490 404 462 440 424 440C392 438 366 418 372 386", 12, { from: 0.04, to: 0.04 });
  },
};

function blush({ dot, ink }) {
  for (const x of [234, 438]) {
    dot(x, 408, 37, 22, C.coral);
    ink(`M${x - 13} 396L${x - 17} 416M${x + 15} 396L${x + 11} 416`, 9, { tip: 0.6 });
  }
}

// Her open hand, one skin from the wrist to the fingertips. Origin at the
// wrist, fingers up, thumb on the side of her face.
function palm({ mass, fill, wear }) {
  mass([
    [[0, 4, 16], [0, -18, 23], [1, -34, 24]],
    [[14, -46, 11], [31, -84, 10]], [[4, -50, 11], [8, -101, 10.5]], [[-9, -48, 11], [-17, -96, 10]], [[-18, -38, 10.5], [-40, -76, 9]],
    [[14, -14, 12], [45, -42, 10]],
  ], wear.skin, () => fill("M-60 10C-40 -14 -8 -6 14 -12C22 -30 30 -36 60 -52V30H-60Z", wear.skinShade), 10);
}

// One foot through a whole step. For half the time it is planted and the
// ground carries it back; for the other half it swings through the air.
const BEATS = 8;
function footfall(phase) {
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.5) return { reach: 1 - 4 * p, lift: 0, roll: p < 0.06 ? -0.24 : p > 0.36 ? (p - 0.36) * 3.4 : 0 };
  const q = (p - 0.5) * 2;
  return { reach: -Math.cos(q * Math.PI), lift: Math.sin(q * Math.PI) ** 0.8, roll: 0.62 * (1 - q) - 0.2 * q };
}

// A shoe pointing right, ankle at the origin.
function shoe({ fill, ink, wear }, far) {
  fill("M-40 30C-50 -6 -26 -26 2 -24L26 -20C54 -8 72 14 68 36C30 44 -10 44 -40 38Z", far ? wear.shoe[2] : wear.shoe[0]);
  if (!far) fill("M-22 -14C0 -24 30 -14 46 6C24 0 0 0 -22 4Z", wear.shoe[1]);
  ink("M-26 -20C-46 -6 -48 18 -40 36C-6 44 34 44 68 37C70 14 52 -10 24 -21M-22 -4C-8 4 8 4 20 -2", 12, { tip: 0.5, again: 0 });
}
const STRIDE = 100;
const sock = { from: 0, to: 0, tip: 1, wobble: 0, again: 0, rough: 0.1 };
// Seen from the side. The far foot stands a little further up the picture.
function sideLeg(h, hip, foot, far) {
  const { ink, tube, at, limb, wear } = h, { leg } = wear;
  const { reach, lift, roll } = foot;
  const x = hip * 0.5 + reach * STRIDE, y = -lift * 34 - Math.max(0, roll) * 44 - (far ? 15 : 0);
  // The knee leads, more so in the air
  const kx = (hip + x) / 2 + 14 + lift * 46, ky = (y - 262) / 2 - lift * 8;
  const path = `M${hip} -236C${(hip + kx) / 2 + 4} ${(ky - 236) / 2} ${kx} ${ky} ${x} ${y - 50}`;
  tube(path, far ? 36 : 39, leg[far ? 2 : 0], leg[far ? 3 : 1]);
  if (wear.boot) limb(`M${x + (kx - x) * 0.2} ${y - 82}L${x} ${y - 40}`, far ? 36 : 39, wear.shoe[far ? 2 : 0], 10);
  else ink(`M${x + (kx - x) * 0.14} ${y - 72}L${x} ${y - 44}`, far ? 38 : 41, { ...sock, color: wear.sock[far ? 1 : 0] });
  at(x, y - 34, roll, () => shoe(h, far), far ? 0.84 : 0.9);
}
// Coming or going: the foot in front is lower and bigger, the one behind
// higher, smaller and in shade.
function endLeg(h, x, near, lift, k = 1) {
  const { fill, ink, tube, limb, wear } = h, { leg } = wear;
  const up = lift * 38 + (1 - near) * 13, s = (0.82 + near * 0.12) * k, far = near < 0.5;
  tube(`M${x} -236C${x + 3} -180 ${x - 2} ${-120 - up * 0.6} ${x} ${-66 - up}`, 38 * s, leg[far ? 2 : 0], leg[far ? 3 : 1]);
  if (wear.boot) limb(`M${x} ${-90 - up}V${-50 - up}`, 39 * s, wear.shoe[far ? 2 : 0], 10);
  else ink(`M${x} ${-84 - up}V${-56 - up}`, 40 * s, { ...sock, color: wear.sock[far ? 1 : 0] });
  const shape = `C${x - 52 * s} ${-46 * s - up} ${x - 26 * s} ${-68 * s - up} ${x} ${-68 * s - up}C${x + 26 * s} ${-68 * s - up} ${x + 52 * s} ${-46 * s - up} ${x + 44 * s} ${-8 - up}C${x + 20} ${2 - up} ${x - 20} ${2 - up} ${x - 44 * s} ${-8 - up}`;
  fill(`M${x - 44 * s} ${-8 - up}${shape}Z`, wear.shoe[far ? 2 : 0]);
  if (!far) fill(`M${x - 28} ${-40 - up}C${x - 14} ${-58 - up} ${x + 10} ${-60 - up} ${x + 22} ${-46 - up}C${x + 6} ${-50 - up} ${x - 12} ${-46 - up} ${x - 28} ${-40 - up}Z`, wear.shoe[1]);
  ink(`M${x - 44 * s} ${-8 - up}${shape}`, 12, { from: 0.03, to: 0.03, tip: 0.6, again: 0 });
  // A boot is one piece from the ankle down
  if (wear.boot) ink(`M${x} ${-86 - up}V${-52 - up}`, 33 * s, { ...sock, color: wear.shoe[far ? 2 : 0] });
}

// A sleeve and hand from the shoulder (x, y). `to` is where the wrist is.
// The near sleeve is the same cloth as the body, so nothing is inked where it
// joins the shoulder.
function arm(h, x, y, [wx, wy], [ex, ey], { far = false, size = 1, thumb = 1, join = [10, 8] } = {}) {
  const { dot, ink, mass, fill, wear } = h;
  const lx = wx - ex, ly = wy - ey, l = Math.hypot(lx, ly) || 1, nx = -ly / l, ny = lx / l, r = 23 * size;
  const hx = wx + (lx / l) * 22, hy = wy + (ly / l) * 22;
  mass([[[x, y, 27 * size], [ex, ey, 23.5 * size], [wx, wy, r]]], far ? wear.farCloth : wear.cloth, () => {
    // Shade down the side away from the light
    fill(`M${x + 12} ${y - 30}C${x + 14} ${y + 10} ${ex + 10} ${ey - 10} ${ex + 9} ${ey}L${wx + 9} ${wy + 40}H${wx + 80}L${x + 80} ${y - 30}Z`, far ? wear.farClothShade : wear.clothShade);
  });
  if (!far && join) dot(x + join[0], y + join[1], 25 * size, 25 * size, wear.cloth);
  dot(hx, hy, 26 * size, 25 * size, INK);
  dot(hx, hy, 17.5 * size, 17 * size, far ? wear.farSkin : wear.skin);
  if (!far) ink(`M${hx + 2 * thumb} ${hy - 4}C${hx + 10 * thumb} ${hy} ${hx + 9 * thumb} ${hy + 8} ${hx + 3 * thumb} ${hy + 11}`, 6, { tip: 0.4, again: 0 });
  // Cuff, over the wrist
  h.limb(`M${wx + nx * (r - 6)} ${wy + ny * (r - 6)}L${wx - nx * (r - 6)} ${wy - ny * (r - 6)}`, 15 * size, far ? wear.farCuff : wear.cuff, 8);
}

// Shoulders, a waist and a ribbed hem, over shorts.
export const TRUNK = {
  front: "M-50 -452C-78 -446 -98 -432 -102 -404C-104 -350 -86 -304 -88 -238C-40 -222 42 -222 88 -238C86 -304 104 -350 102 -404C98 -432 80 -446 50 -452Z",
  side: "M-40 -452C-70 -446 -84 -428 -86 -398C-88 -344 -76 -300 -80 -238C-34 -222 42 -224 84 -240C88 -300 100 -344 92 -394C88 -424 76 -444 48 -452Z",
};
const SHORTS = { front: "M-80 -262H80L86 -186C62 -176 24 -176 4 -192C-18 -176 -62 -176 -86 -186Z", side: "M-70 -262H74L78 -190C46 -176 10 -178 -6 -186C-30 -176 -56 -178 -76 -188Z" };
function hoodie(h, view) {
  const { fill, ink, mass } = h, side = view === "side", on = TRUNK[side ? "side" : "front"], shorts = SHORTS[side ? "side" : "front"];
  mass([shorts], C.deep, () => fill("M20 -270H110V-170H34C44 -200 40 -230 20 -270Z", "#3a5f94"));
  const neck = side ? "M-10 -440L-6 -540H48L50 -440Z" : "M-26 -440L-25 -540H27L28 -440Z";
  // Neck, with the hood folded down behind it
  if (view !== "back") {
    const cowl = side ? "M-70 -426C-112 -452 -96 -500 -40 -502C10 -504 60 -492 74 -458L40 -430Z" : "M-84 -436C-104 -470 -66 -500 0 -500C66 -500 104 -470 84 -436Z";
    fill(cowl, C.rose); ink(cowl, 11, { from: 0.03, to: 0.03, tip: 0.7, again: 0 });
    fill(neck, "#e39a90"); ink(side ? "M-10 -452L-7 -500M50 -452L48 -500" : "M-27 -452L-26 -500M29 -452L28 -500", 9, { tip: 0.5, again: 0 });
  }
  fill(on, C.pink);
  h.within(on, () => {
    fill(side ? "M130 -470V-200H-100V-256C-20 -240 34 -262 54 -310C72 -352 66 -410 56 -470Z" : "M130 -470V-200H-110V-254C-30 -238 24 -252 48 -306C70 -352 72 -410 64 -470Z", C.rose);
    // Ribbed hem
    fill("M-120 -256C-40 -238 50 -240 120 -258V-200H-120Z", C.rose);
  });
  // What the head keeps in shade
  if (view !== "back") h.shade(on, side ? "M-60 -480H110V-428C70 -414 10 -416 -30 -428Z" : "M-80 -480H80V-430C40 -414 -40 -414 -80 -430Z");
  ink(side ? "M-52 -448C-74 -440 -85 -424 -86 -398C-88 -344 -76 -300 -80 -239C-34 -222 42 -224 84 -240C88 -300 100 -344 92 -394C88 -422 78 -440 58 -449" : "M-54 -450C-80 -444 -98 -430 -102 -404C-104 -350 -86 -304 -88 -239C-40 -222 42 -222 88 -239C86 -304 104 -350 102 -404C98 -430 82 -444 56 -450", 12, { from: 0.03, to: 0.04, tip: 0.45, again: 0 });
  ink("M-78 -258C-30 -242 36 -242 80 -258", 8, { tip: 0.4, again: 0 });
  ink("M-46 -246L-47 -232M-6 -240V-227M36 -243L37 -230", 7, { tip: 0.4, again: 0 });
  if (view === "back") { ink("M2 -350C-1 -326 2 -300 0 -280", 8, { tip: 0.3, again: 0 }); return; }
  // Neckline, strings and pocket
  if (side) {
    ink("M-30 -446C-10 -420 44 -416 62 -444", 10, { tip: 0.35, again: 0 });
    ink("M20 -416C17 -400 18 -388 15 -374M46 -416C51 -400 48 -388 51 -376", 7.5, { color: C.cream, tip: 0.7, again: 0 });
    ink("M20 -306C42 -294 66 -296 86 -306M20 -306C17 -290 14 -278 8 -266", 8, { tip: 0.35, again: 0 });
  } else {
    ink("M-46 -446C-28 -416 30 -416 48 -446", 10, { tip: 0.35, again: 0 });
    ink("M-15 -416C-18 -400 -17 -388 -20 -372M17 -416C21 -400 19 -388 22 -376", 7.5, { color: C.cream, tip: 0.7, again: 0 });
    ink("M-44 -304C-22 -292 24 -292 46 -304M-44 -304C-48 -290 -54 -280 -62 -272M46 -304C50 -290 56 -280 64 -272", 8, { tip: 0.35, again: 0 });
  }
}

// Her wave: the arm goes up by way of two drawings, then rocks from the elbow
// with the hand a little behind it. Angles are in degrees from hanging down.
export const WAVE = 8;
function waving(pose) {
  if (pose.startsWith("lift")) return pose === "lift0" ? { upper: 40, fore: 82, hand: 70, up: 0.35 } : { upper: 78, fore: 128, hand: 114, up: 0.75 };
  if (!pose.startsWith("wave")) return null;
  const a = (Number(pose.slice(4)) / WAVE) * Math.PI * 2;
  return { upper: 99 - Math.sin(a) * 4, fore: 156 - Math.sin(a) * 17, hand: 160 - Math.sin(a - 0.8) * 26, up: 1, sway: Math.sin(a - 0.5) };
}
function wavingArm(h, { upper, fore, hand, up }) {
  const { fill, mass, dot, wear } = h, turn = (d) => (d * Math.PI) / 180, go = ([x, y], d, l) => [x - Math.sin(turn(d)) * l, y + Math.cos(turn(d)) * l];
  const top = [-48 - up * 8, -412 - up * 8], elbow = go(top, upper, 82), wrist = go(elbow, fore, 76), palmAt = go(wrist, fore, 8);
  h.part("raised", () => h.at(palmAt[0], palmAt[1], Math.PI - turn(hand) > 0 ? -(Math.PI - turn(hand)) : 0, () => palm(h)), { shade: 0 });
  h.part("raised", () => {
    mass([[[top[0] + 4, top[1], 28], [...go(top, upper, 40), 26.5], [...elbow, 24], [...go(elbow, fore, 40), 23], [...wrist, 23]]], wear.cloth, () => {
      // Shade along the underside, round the elbow and up the outer edge
      const [p, q, r] = [go(top, upper, 20), elbow, wrist], n = turn(upper), m = turn(fore);
      const off = ([x, y], a, d) => [x - Math.cos(a) * d, y - Math.sin(a) * d].join(" ");
      fill(`M${off(p, n, -10)}L${off(q, (n + m) / 2, -9)}L${off(r, m, -8)}L${off(r, m, -60)}L${off(q, (n + m) / 2, -80)}L${off(p, n, -60)}Z`, wear.clothShade);
    });
    // The sleeve and the shoulder are one piece of cloth
    dot(top[0] + 17, top[1] + 7, 28, 27, wear.cloth);
    const across = turn(fore), [x, y] = go(wrist, fore, -2);
    h.limb(`M${x - Math.cos(across) * 18} ${y - Math.sin(across) * 18}L${x + Math.cos(across) * 18} ${y + Math.sin(across) * 18}`, 16, wear.cuff, 9);
  });
}

// How she stands at each beat: how high she rides, which way she leans, and
// where that puts her neck.
export function personNeck(pose) {
  const way = /^(side|front|back)\d$/.test(pose) ? pose.slice(0, -1) : null, t = way ? Number(pose.slice(-1)) / BEATS : 0;
  // She sinks as a foot lands and rises as she passes over it.
  const ends = way && way !== "side", rise = way ? (ends ? 5 : 7) * (1 - Math.cos((t - 1 / 16) * Math.PI * 4)) : 0;
  // The head follows a beat late.
  const nod = way ? Math.cos((t - 3 / 16) * Math.PI * 4) * (ends ? 0.008 : 0.018) : 0, wave = waving(pose);
  const x = way === "side" ? 6 : way ? Math.sin(t * Math.PI * 2) * -3 : 0, lean = way === "side" ? 0.035 : way ? Math.sin(t * Math.PI * 2) * 0.004 : 0;
  const turned = way === "side" || pose === "turned" || wave;
  return { x: x + (turned ? 22 : 2), y: -486 - rise, r: lean + nod + (way ? 0.01 : wave ? 0.03 - wave.up * 0.05 + (wave.sway ?? 0) * 0.012 : pose === "turned" ? 0.03 : pose === "away" ? 0.05 : -0.07), body: { x, y: -rise, r: lean } };
}

// Her body without the head. Feet at (0, 0). `pose`: side0…side7 walks to the
// right, front and back come and go; stand, turned and away stay put. lift0, lift1
// and wave0…wave7 are turned, with the near arm up.
export function personBody(h, pose, wear) {
  h.wear = wear;
  const way = /^(side|front|back)\d$/.test(pose) ? pose.slice(0, -1) : null, t = way ? Number(pose.slice(-1)) / BEATS : 0;
  const { body } = personNeck(pose);
  const riding = (draw) => () => { h.ctx.translate(body.x, body.y); h.ctx.rotate(body.r); draw(); };
  const wave = waving(pose);
  if (way === "side" || pose === "turned" || wave) {
    const still = !way, near = still ? { reach: -0.22, lift: 0, roll: 0 } : footfall(t), other = still ? { reach: 0.42, lift: 0, roll: 0 } : footfall(t + 0.5);
    // Each arm goes with the opposite leg, a little bent when it comes forward
    const swing = still ? 0.06 : Math.cos(t * Math.PI * 2);
    const reach = (x, s) => { const a = -s * 0.46 + 0.05, bend = Math.max(0, s); return [[x - Math.sin(a) * 136 + bend * 12, -414 + Math.cos(a) * 136 - bend * 24], [x - Math.sin(a) * 66 - 9 + bend * 2, -414 + Math.cos(a) * 76]]; };
    h.part("far", riding(() => arm(h, 60, -408, ...reach(60, still ? 0.3 : swing), { far: true, size: 0.94 })));
    h.part("far", () => sideLeg(h, 26, other, true));
    h.part("body", () => sideLeg(h, -20, near, false));
    h.part("body", riding(() => wear.torso(h, "side")));
    if (wave) wavingArm(h, wave);
    else h.part("near", riding(() => arm(h, -40, -412, ...reach(-40, -swing), { join: [15, 9] })));
    return;
  }
  const away = way === "back" || pose === "away", view = away ? "back" : "front";
  // Arms hang close, and a swing shows only as the forearm coming up a little
  const hang = (s, near) => arm(h, s * 77, -409, [s * (99 - Math.max(0, near) * 12), -281 - Math.abs(near) * 13], [s * 98, -346 - Math.max(0, near) * 3], { size: 0.95 + near * 0.025, thumb: -s, join: [s * -15, 8] });
  if (!way) {
    // Standing: weight on the near leg, the far one a little behind
    const [l, r] = away ? [-38, 38] : [-38, 42];
    h.part("far", () => endLeg(h, r, 0.2, 0));
    h.part("body", () => endLeg(h, l, 1, 0));
    h.part("body", () => wear.torso(h, view));
    h.part("near", () => { hang(1, 0); });
    h.part("near", () => { hang(-1, 0); });
    if (away && wear.nape) h.part("near", () => wear.nape(h));
    return;
  }
  // Coming or going. Whatever swings towards us goes in front, and is bigger.
  const toUs = away ? -1 : 1, legs = [[-38, footfall(t)], [38, footfall(t + 0.5)]].map(([x, f]) => ({ x, lift: f.lift, near: (1 + f.reach * toUs) / 2 }));
  const [backLeg, frontLeg] = [...legs].sort((a, b) => a.near - b.near);
  h.part("far", () => endLeg(h, backLeg.x, backLeg.near, backLeg.lift));
  h.part("body", () => endLeg(h, frontLeg.x, frontLeg.near, frontLeg.lift));
  h.part("body", riding(() => wear.torso(h, view)));
  // Each arm goes against the leg on its side
  for (const { x, near } of legs) h.part("near", riding(() => hang(Math.sign(x), 1 - near * 2)));
  if (away && wear.nape) h.part("near", riding(() => wear.nape(h)));
}
// Hood lying on her shoulders
function hood({ fill, ink }) {
  fill("M-92 -452C-90 -390 -44 -352 0 -350C46 -352 92 -390 92 -452C50 -474 -50 -474 -92 -452Z", C.pink);
  fill("M-48 -364C-10 -378 60 -390 92 -452C92 -390 46 -352 0 -350C-16 -350 -34 -356 -48 -364Z", C.rose);
  ink("M-94 -450C-90 -390 -44 -351 0 -350C46 -351 90 -390 94 -450", 11, { tip: 0.45, again: 0 });
}

// What Yachiru wears. Anybody with the same build needs one of these. Lists run
// near, its shade, far, its shade.
const YACHIRU = {
  skin: C.skin, skinShade: "#e89f95", farSkin: FAR.skin,
  cloth: C.pink, clothShade: C.rose, farCloth: FAR.pink, farClothShade: "#b9518a", cuff: C.rose, farCuff: "#b9518a",
  leg: [C.skin, "#e89f95", FAR.skin, "#c67d78"], sock: [C.cream, FAR.cream], shoe: [C.plum, P.plumMid, FAR.shoe],
  torso: hoodie, nape: hood,
};
export const yachiruBody = (h, pose) => personBody(h, pose, YACHIRU);

// Her head, neck at the origin.
export function yachiruHead(h, view, face = "open") {
  h.ctx.save();
  h.ctx.scale(0.88, 0.88);
  h.cover("M-104 20H104V240H-104Z");
  h.ctx.translate(-343, -466);
  if (view === "back") headBack(h);
  else (view === "side" ? headTurned : headFront)(h, face);
  h.ctx.restore();
}

const FUR = { white: "#fffaf3", shade: "#f2cbc0", far: "#e8b9b0", farShade: "#cf9a95", patch: "#f0b07a", patchDark: "#d98f5c", ear: "#d98a5e" };
// Neko is a set of joints with one skin over them, so he can never come apart.
// `sit` runs from standing (0) to sitting (1); `t` is how far through a stride.
export const CAT_BEATS = 16;
const mix = (a, b, k) => a + (b - a) * k;
// A cat keeps each paw down for longer than it is in the air.
const DOWN = 0.62, REACH = 72;
function pawfall(phase) {
  const p = ((phase % 1) + 1) % 1;
  if (p < DOWN) return { reach: 1 - (2 * p) / DOWN, lift: 0, tip: p / DOWN > 0.86 ? (p / DOWN - 0.86) * 3 : 0 };
  const q = (p - DOWN) / (1 - DOWN), e = q * q * (3 - 2 * q);
  return { reach: -1 + 2 * e, lift: Math.sin(Math.PI * q ** 0.8), tip: mix(0.7, -0.25, e) };
}
// The joint between two bones, bending to one side.
function joint([ax, ay], [bx, by], l1, l2, side) {
  const dx = bx - ax, dy = by - ay, d = Math.min(l1 + l2 - 1, Math.max(Math.abs(l1 - l2) + 1, Math.hypot(dx, dy))), a = Math.atan2(dy, dx) + side * Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  return [ax + Math.cos(a) * l1, ay + Math.sin(a) * l1];
}
// `creep` is the first and last small steps of a walk.
function catFrame(pose) {
  const creep = pose.startsWith("creep"), walking = creep || pose.startsWith("walk"), sit = pose.startsWith("sit") ? 1 : pose.startsWith("down") ? [0, 0.3, 0.72][pose.slice(4)] : 0;
  const t = creep ? Number(pose.slice(5)) / 8 : walking ? Number(pose.slice(4)) / CAT_BEATS : 0, size = creep ? 0.5 : 1, wave = (at) => (walking ? Math.cos((t - at) * Math.PI * 4) * size : 0);
  const sway = pose.startsWith("sit") ? Math.sin((Number(pose.slice(3)) / 6) * Math.PI * 2) : 0;
  const hip = [mix(-112, -74, sit), mix(-170, -78, sit) - wave(DOWN / 2) * 4], chest = [mix(88, 52, sit), mix(-184, -186, sit) - wave(DOWN / 2 + 0.25) * 4];
  return { walking, size, sit, t, wave, sway, hip, chest };
}
// Where his neck is in each pose.
export function nekoNeck(pose) {
  if (/^(front|back)/.test(pose)) { const t = (Number(pose.slice(-1)) || 0) / 8; return { x: Math.sin(t * Math.PI * 2) * 5, y: -198 + Math.cos(t * Math.PI * 4) * 3, r: Math.sin(t * Math.PI * 2) * 0.02 }; }
  const { sit, wave, chest } = catFrame(pose);
  return { x: chest[0] + mix(48, 6, sit), y: chest[1] - mix(16, 34, sit) + wave(0.1) * 2, r: mix(0.03, 0, sit) };
}

function toes({ ink }, x, y, s) { ink(`M${x + 6 * s} ${y - 1}C${x + 3 * s} ${y - 8 * s} ${x + 4 * s} ${y - 13 * s} ${x + 7 * s} ${y - 17 * s}M${x + 19 * s} ${y - 1}C${x + 17 * s} ${y - 8 * s} ${x + 18 * s} ${y - 12 * s} ${x + 21 * s} ${y - 15 * s}`, 6.5, { tip: 0.4, again: 0 }); }
const swept = (x, y, r, tip = 0) => { const c = Math.cos(tip), s = Math.sin(tip); return [[x - 8 * c, y - r - 8 * s, r], [x + 14 * c, y - r + 14 * s, r * 0.96]]; };

// His body without the head. Feet at (0, 0). walk0…walk15 goes to the right,
// front0…7 and back0…7 come and go, down0…down2 and sit0…sit5 settle down.
export function nekoBody(h, pose) {
  const { fill, ink, mass, dot } = h;
  if (/^(front|back)/.test(pose)) return nekoEnd(h, pose);
  const { walking, size, sit, t, sway, hip, chest } = catFrame(pose);
  // Paws: [x, y, how far tipped], walking or planted
  const step = (home, phase, far) => {
    const f = walking ? pawfall(phase) : { reach: 0, lift: 0, tip: 0 }, reach = f.reach * size, lift = f.lift * mix(0.4, 1, size), tip = f.tip * size;
    return { x: home + reach * REACH, y: -lift * 34 - Math.max(0, tip) * 12 - (far ? 15 : 0), lift, tip: walking ? tip : 0, reach };
  };
  const hind = (phase, far) => {
    const p = step(mix(-122, -8, sit) + (far ? mix(20, 34, sit) : 0), phase, far), k = far ? 0.92 : 1;
    const heel = [p.x - mix(30, 54, sit) - p.tip * 14, p.y - mix(50, 16, sit) - p.lift * 10 - Math.max(0, p.tip) * 18];
    const root = [hip[0] + (far ? 16 : 0) + p.reach * 6, hip[1] + 6], knee = joint(root, heel, 80, 76, -1);
    return { p, k, bones: [[root[0], root[1], 58 * k], [mix(root[0], knee[0], 0.62), mix(root[1], knee[1], 0.62), mix(48, 56, sit) * k], [knee[0], knee[1] + 4, mix(31, 40, sit) * k], [mix(knee[0], heel[0], 0.62), mix(knee[1], heel[1], 0.62), 22 * k], [heel[0], heel[1], 17 * k], [p.x - 6, p.y - 17, 17 * k]], paw: swept(p.x, p.y, 18 * k, p.tip) };
  };
  const fore = (phase, far) => {
    const p = step(mix(102, 84, sit) + (far ? mix(18, 26, sit) : 0), phase, far), k = far ? 0.92 : 1;
    // The shoulder rides forward with the leg, as a cat's does
    const root = [chest[0] - 4 + (far ? 14 : 0) + p.reach * 13, chest[1] + 18 - p.lift * 5], wrist = [p.x - 4 - p.tip * 20, p.y - 40 - Math.max(0, p.tip) * 10];
    const elbow = joint(root, wrist, 64, 72, 1);
    return { p, k, bones: [[root[0], root[1], 40 * k], [elbow[0], elbow[1], 27 * k], [mix(elbow[0], wrist[0], 0.6), mix(elbow[1], wrist[1], 0.6), 21 * k], [wrist[0], wrist[1], 18 * k], [p.x - 2, p.y - 18, 18 * k]], paw: swept(p.x, p.y, 18.5 * k, p.tip) };
  };
  h.part("far", () => {
    const legs = [hind(t + 0.5, true), fore(t + 0.25, true)];
    mass(legs.flatMap((l) => [l.bones, l.paw]), FUR.far, () => { for (const { p } of legs) fill(`M${p.x - 40} ${p.y - 2}C${p.x - 10} ${p.y - 14} ${p.x + 20} ${p.y - 8} ${p.x + 50} ${p.y - 12}V${p.y + 20}H${p.x - 40}Z`, FUR.farShade); });
    for (const { p, k } of legs) if (p.lift < 0.3) toes(h, p.x, p.y, k);
  });
  const back = hind(t, false), front = fore(t + 0.75, false);
  // The spine: rump, a waist, the chest, and up into the neck
  const spine = [[hip[0] - 12, hip[1] - 6, 62], [mix(hip[0], chest[0], 0.36), mix(hip[1], chest[1], 0.36) - 2, mix(59, 66, sit)], [mix(hip[0], chest[0], 0.7), mix(hip[1], chest[1], 0.7) + 2, 58], [chest[0] + 2, chest[1], mix(60, 56, sit)], [chest[0] + mix(34, 10, sit), chest[1] - mix(34, 48, sit), 46]];
  // The tail leaves the end of the back and trails a beat behind the hips
  const lag = (k) => (walking ? Math.sin((t - k * 0.13) * Math.PI * 2) * 15 * k : 0), curl = sway * 9;
  const root = [hip[0] - mix(52, 46, sit), hip[1] - mix(26, -34, sit)];
  const tail = [[root[0], root[1], 24], [root[0] - mix(40, 52, sit), root[1] - mix(20, -18, sit) + lag(0.4), 18], [root[0] - mix(62, 98, sit) - lag(0.6) * 0.5, root[1] - mix(70, 0, sit) - curl * 0.6, 17], [root[0] - mix(58, 112, sit) + lag(1), root[1] - mix(122, 44, sit) - curl, 16], [root[0] - mix(34, 92, sit) + lag(1.4) - curl, root[1] - mix(150, 74, sit) - curl * 1.3, 13]];
  h.part("body", () => {
    mass([tail, spine, back.bones, back.paw, front.bones, front.paw], FUR.white, () => {
      // Ginger over the back and down the tail
      const [x, y] = spine[1];
      fill(`M${hip[0] - 300} ${hip[1] - 300}H${x + 40}C${x + 62} ${y - 50} ${x + 40} ${y - 22} ${x - 6} ${y - 22}C${x - 50} ${y - 20} ${hip[0] - 20} ${hip[1] + mix(4, -6, sit)} ${hip[0] - 48} ${hip[1] + mix(8, 34, sit)}C${hip[0] - 62} ${hip[1] + mix(20, 78, sit)} ${hip[0] - 120} ${hip[1] + 100} ${hip[0] - 300} ${hip[1] + 120}Z`, FUR.patch);
      fill(`M${tail[2][0] - 60} ${tail[2][1] + 60}C${tail[2][0] - 4} ${tail[2][1] + 20} ${tail[3][0] - 10} ${tail[3][1] + 20} ${tail[3][0] - 8} ${tail[3][1] - 10}L${tail[3][0] - 60} ${tail[3][1] - 40}Z`, FUR.patchDark);
      // Shade gathers under the belly, behind the elbow and down the back of each leg
      const [u, w] = [mix(hip[0], chest[0], 0.22), mix(hip[0], chest[0], 0.9)], low = mix(hip[1], chest[1], 0.5) + 64;
      if (sit < 0.5) fill(`M${u} ${low + 4}C${mix(u, w, 0.25)} ${low - 30} ${mix(u, w, 0.7)} ${low - 34} ${w} ${low - 8}C${mix(u, w, 0.75)} ${low + 10} ${mix(u, w, 0.3)} ${low + 12} ${u} ${low + 4}Z`, FUR.shade);
      // Sitting, it runs along under the haunch instead
      else fill(`M${hip[0] - 90} -10C${hip[0] - 20} -26 ${hip[0] + 60} -26 ${hip[0] + 104} -78L${hip[0] + 130} -60V30H${hip[0] - 90}Z`, FUR.shade);
      for (const { bones } of sit < 0.5 ? [back, front] : [front]) { const n = bones.length; fill(`M${bones[n - 3][0] - 34} ${bones[n - 3][1]}C${bones[n - 3][0] - 8} ${bones[n - 3][1] + 4} ${bones[n - 2][0] - 6} ${bones[n - 2][1]} ${bones[n - 1][0] - 8} ${bones[n - 1][1] + 4}L${bones[n - 1][0] - 40} ${bones[n - 1][1] + 30}L${bones[n - 3][0] - 60} ${bones[n - 3][1]}Z`, FUR.shade); }
      // His head keeps his neck in shade
      dot(chest[0] + mix(52, 10, sit), chest[1] - mix(12, 24, sit), mix(70, 62, sit), 46, FUR.shade, mix(0.5, 0, sit));
    });
    // Only the lines a hand would add inside: the thigh, the elbow, a chest tuft
    const knee = back.bones[2], thigh = back.bones[0];
    ink(`M${thigh[0] + mix(30, 6, sit)} ${thigh[1] - mix(34, 58, sit)}C${thigh[0] + mix(62, 74, sit)} ${thigh[1] - mix(12, 44, sit)} ${knee[0] + mix(40, 52, sit)} ${knee[1] - mix(34, 26, sit)} ${knee[0] + mix(30, 40, sit)} ${knee[1] + mix(2, 18, sit)}`, 9, { from: 0.4, to: 0.1, tip: 0.15, again: 0 });
    const el = front.bones[1];
    ink(`M${el[0] - 26} ${el[1] + 8}C${el[0] - 30} ${el[1] - 14} ${el[0] - 26} ${el[1] - 30} ${el[0] - 16} ${el[1] - 44}`, 8, { from: 0.1, to: 0.5, tip: 0.15, again: 0 });
    for (const { p } of [back, front]) if (p.lift < 0.3) toes(h, p.x, p.y, 1);
  });
}

// Coming towards us, or going away.
function nekoEnd(h, pose) {
  const { fill, ink, mass, dot } = h, away = pose.startsWith("back"), still = pose.endsWith("Still"), t = still ? 0 : Number(pose.slice(-1)) / 8;
  const roll = Math.sin(t * Math.PI * 2) * 5, dip = Math.cos(t * Math.PI * 4) * 3;
  const leg = (x, phase, top, wide, far) => {
    const { reach, lift } = still ? { reach: 0, lift: 0 } : pawfall(phase), near = (1 + reach * (away ? -1 : 1)) / 2, k = (far ? 0.88 : 0.95) + near * 0.1;
    const y = -lift * 30 - (1 - near) * 12 - (far ? 16 : 0), fx = x * 0.86;
    return { fx, y, k, near, lift, shapes: [[[x + roll * 0.6, top, wide * k], [x * 1.04, mix(top, y, 0.5), 23 * k], [fx, y - 34, 19 * k], [fx, y - 19, 20 * k]], [[fx - 9 * k, y - 17 * k, 17 * k], [fx + 9 * k, y - 17 * k, 17 * k]]] };
  };
  // Hind paws land a quarter stride before the fore paw on the same side
  const pair = (hindLegs, far) => [-1, 1].map((s) => leg(s * (hindLegs ? 54 : 40), t + (s < 0 ? 0 : 0.5) + (hindLegs ? 0 : 0.75), hindLegs ? -118 : -128, hindLegs ? 44 : 30, far));
  const behind = pair(!away, true), ahead = pair(away, false).sort((a, b) => a.near - b.near);
  const paws = (legs) => { for (const { fx, y, k, lift } of legs) if (!away && lift < 0.4) ink(`M${fx - 6 * k} ${y - 1}V${y - 14 * k}M${fx + 7 * k} ${y - 1}V${y - 14 * k}`, 6.5, { tip: 0.4, again: 0 }); };
  const swing = (k) => Math.sin((t - k * 0.13) * Math.PI * 2) * 17 * k;
  const tail = [[roll, -212 + dip, 22], [roll + 12 + swing(0.4), -262, 18], [roll + 34 + swing(0.8), -318, 17], [roll + 30 + swing(1.2), -372, 16], [roll + 4 + swing(1.5), -398, 13]];
  if (!away) h.part("far", () => mass([[[34, -178, 20], [92, -170, 18], [140 + swing(0.5) * 0.4, -190, 17], [172 + swing(0.9) * 0.7, -236, 16], [178 + swing(1.3), -290, 13]]], FUR.patch, () => fill("M20 -160C90 -150 150 -170 190 -240L240 -100H20Z", FUR.patchDark)));
  h.part("far", () => { mass(behind.flatMap((l) => l.shapes), FUR.far); paws(behind); });
  h.part("body", () => {
    mass([[[roll, -206 + dip, away ? 58 : 50], [roll, -158 + dip, away ? 78 : 66], [roll * 0.6, -128 + dip, away ? 70 : 58]], ...ahead.flatMap((l) => l.shapes)], FUR.white, () => {
      if (away) fill("M-140 -320H140V-190C110 -168 70 -176 48 -152C30 -132 -10 -138 -34 -160C-60 -178 -100 -176 -140 -200Z", FUR.patch);
      fill("M44 -260C66 -200 62 -150 36 -116C10 -98 -24 -96 -48 -100C-20 -76 30 -74 58 -92C84 -112 120 -170 140 -260Z", FUR.shade);
      if (!away) dot(roll, -204, 92, 44, FUR.shade);
      const back = ahead[0];
      fill(`M${back.fx - 40} -58C${back.fx - 14} -84 ${back.fx + 14} -86 ${back.fx + 40} -70V10H${back.fx - 40}Z`, FUR.shade);
    });
    paws(ahead);
    // Between the legs, and the ruff
    ink(`M${roll * 0.6} -92C${roll * 0.6 - 3} -84 ${roll * 0.6 - 2} -78 ${roll * 0.6} -70`, 8, { tip: 0.2, again: 0 });
    if (away) ink(`M${-74 + roll} -120C-60 -96 -52 -84 -50 -70M${74 + roll} -120C60 -96 52 -84 50 -70`, 8, { tip: 0.15, again: 0 });
  });
  if (away) h.part("near", () => mass([tail], FUR.patch, () => fill(tail.map(([x, y], i) => `${i ? "L" : "M"}${x + 7} ${y}`).join("") + "L200 -420V-180Z", FUR.patchDark)));
}

// His head, neck at the origin.
export function nekoHead(h, view, eyes) {
  h.ctx.save();
  h.ctx.scale(0.8, 0.8);
  h.ctx.translate(0, view === "side" ? 222 : 226);
  h.cover(view === "side" ? "M-260 -330H70V60H-260Z" : "M-100 -260H100V60H-100Z");
  h.part(view === "back" ? "behind" : "face", () => (view === "side" ? catTurned : view === "back" ? catBehind : catFront)(h, eyes));
  h.ctx.restore();
}
const EARS = {
  front: ["M-176 -380C-190 -452 -184 -510 -166 -548C-132 -534 -98 -502 -70 -470L-60 -400Z", "M70 -470C104 -504 140 -532 172 -544C190 -490 190 -440 180 -376L60 -400Z"],
  side: ["M-152 -420C-168 -500 -158 -550 -134 -572C-90 -550 -46 -512 -20 -474L-60 -400Z", "M64 -470C94 -512 126 -540 154 -550C170 -506 170 -460 158 -414L90 -400Z"],
};
function catFront(h, eyes) {
  const { fill, ink, dot, mass } = h;
  const skull = "M-176 -330C-184 -400 -166 -446 -118 -466C-60 -490 60 -490 120 -464C166 -442 186 -400 180 -330C186 -250 110 -206 0 -206C-112 -206 -186 -250 -176 -330Z";
  mass([skull, ...EARS.front], FUR.white, () => {
    fill("M-220 -600H-6C4 -420 -16 -350 -70 -326C-110 -310 -150 -306 -220 -312Z", FUR.patch);
    fill("M-154 -512C-128 -498 -108 -480 -92 -458C-116 -452 -140 -438 -156 -420C-162 -454 -160 -486 -154 -512ZM158 -508C134 -496 112 -480 98 -460C122 -452 146 -438 160 -420C166 -452 164 -484 158 -508Z", FUR.ear);
    fill("M-200 -300C-170 -246 -100 -232 0 -234C100 -234 160 -262 200 -350V-180H-200Z", FUR.shade);
  });
  if (eyes === "smile") ink("M-122 -336C-104 -372 -66 -374 -48 -338M50 -340C68 -374 106 -372 122 -336", 12, { tip: 0.45 });
  else if (eyes === "blink") ink("M-114 -346C-98 -336 -70 -336 -54 -346M56 -346C72 -336 100 -336 116 -346", 12, { tip: 0.45 });
  else for (const x of [-84, 86]) { dot(x, -352, 27, 32, INK); dot(x - 8, -366, 10, 10, "#ffffff"); dot(x + 7, -338, 6, 6, "#ffffff"); }
  ink("M-32 -302C-28 -284 -6 -282 0 -300C8 -282 28 -284 32 -302", 9, { tip: 0.5 });
  dot(-116, -288, 26, 14, "#ee8f7e"); dot(116, -288, 26, 14, "#ee8f7e");
  ink("M-122 -296L-126 -282M-106 -296L-110 -282M110 -296L106 -282M126 -296L122 -282", 7, { tip: 0.6 });
}
// Turned to the right: near ear in front, far ear behind, muzzle leading.
function catTurned(h, eyes) {
  const { fill, ink, dot, mass } = h;
  const skull = "M-178 -340C-190 -410 -160 -462 -100 -480C-40 -498 60 -494 112 -468C156 -444 172 -404 172 -360C186 -338 200 -306 186 -276C164 -226 90 -204 0 -204C-110 -204 -184 -250 -178 -340Z";
  mass([skull, ...EARS.side], FUR.white, () => {
    fill("M-220 -620H-8C16 -520 24 -440 8 -396C-6 -356 -30 -346 -56 -336C-100 -316 -150 -310 -220 -318Z", FUR.patch);
    // The far ear and the back of the head turn out of the light
    fill("M60 -474C100 -486 134 -470 168 -430L200 -600H40Z", "#f8e2d8");
    fill("M-126 -530C-94 -510 -66 -488 -46 -464C-76 -460 -104 -448 -130 -432C-138 -470 -136 -506 -126 -530ZM144 -516C124 -500 106 -482 94 -460C112 -452 130 -440 144 -426C152 -458 152 -490 144 -516Z", FUR.ear);
    fill("M-220 -470C-170 -440 -168 -380 -150 -314L-220 -300Z", FUR.patchDark);
    fill("M-210 -330C-170 -250 -90 -230 10 -232C100 -234 160 -256 210 -330V-180H-210Z", FUR.shade);
    dot(160, -290, 17, 14, "#ee8f7e");
  });
  if (eyes === "smile") ink("M-58 -338C-40 -374 -2 -376 16 -340M106 -342C116 -374 146 -374 156 -342", 12, { tip: 0.45 });
  else if (eyes === "blink") ink("M-50 -348C-34 -338 -6 -338 10 -348M108 -348C118 -340 142 -340 152 -348", 12, { tip: 0.45 });
  else for (const [x, k] of [[-20, 1], [132, 0.72]]) { dot(x, -354, 27 * k, 32, INK); dot(x - 7 * k, -368, 10 * k, 10, "#ffffff"); dot(x + 7 * k, -340, 6 * k, 6, "#ffffff"); }
  // Nose out on the muzzle
  fill("M66 -322H94L82 -308Z", FUR.ear);
  ink("M48 -304C52 -286 74 -284 80 -304C88 -286 106 -288 110 -306", 9, { tip: 0.5 });
  dot(-52, -290, 27, 14, "#ee8f7e");
  ink("M-58 -298L-62 -284M-42 -298L-46 -284", 7, { tip: 0.6 });
}
function catBehind(h) {
  const { fill, ink, mass } = h;
  mass(["M-176 -330C-184 -400 -166 -446 -118 -466C-60 -490 60 -490 120 -464C166 -442 186 -400 180 -330C180 -270 110 -226 0 -226C-112 -226 -180 -270 -176 -330Z", ...EARS.front], FUR.white, () => {
    fill("M-20 -620H220V-330C150 -310 90 -330 50 -370C10 -410 -14 -470 -20 -620Z", FUR.patch);
    fill("M-200 -300C-150 -262 -80 -256 0 -258C90 -256 150 -270 200 -320V-190H-200Z", FUR.shade);
  });
  ink("M-120 -462C-104 -458 -90 -452 -80 -444M122 -460C106 -456 92 -450 82 -442", 8, { tip: 0.2, again: 0 });
}

// The app's own ghost pet (drawGhostCharacter in companionDrawing.js), in ink:
// 24 wide by 26 tall, a round top on straight sides, three soft lobes, two
// smiling navy eyes set low, and nothing else. About 360 tall.
// `turn`: 0 looks at us, half a turn looks away. `trail`: how far the hem lags.
const GHOST = { body: "#e6ecfa", shade: "#c2cde8", light: "#ffffff", eye: "#2f3566" };
export function ghost(h, { turn = 0, trail = 0, beat = 0 } = {}) {
  const { fill, ink } = h;
  const X = (x, y) => (x - trail * Math.max(0, (y + 230) / 230) ** 1.7).toFixed(1);
  const lobe = (i) => Math.sin((beat / 4 + i / 3) * Math.PI * 2) * 7;
  const at = (x, y) => `${X(x, y)} ${y.toFixed(1)}`;
  const [l, m, r] = [lobe(0), lobe(1), lobe(2)], back = trail * 0.34;
  const dome = `C${at(-164, -120)} ${at(-166, -190)} ${at(-157, -232)}C${at(-142, -314)} ${at(-84, -352)} ${at(0, -352)}C${at(84, -352)} ${at(142, -314)} ${at(157, -232)}C${at(166, -190)} ${at(164, -120)} ${at(160, -34)}`;
  const hem = `C${at(162, 2 + r)} ${at(146, 8 + r)} ${at(116, 8 + r)}C${at(86 - back, 8 + r)} ${at(74 - back, -4)} ${at(62 - back, -20)}C${at(52 - back, -2 + m)} ${at(34 - back, 6 + m)} ${at(0 - back, 6 + m)}C${at(-34 - back, 6 + m)} ${at(-52 - back, -4 + m)} ${at(-62 - back, -20)}C${at(-74 - back, -4)} ${at(-90 - back, 8 + l)} ${at(-118 - back, 8 + l)}C${at(-148 - back, 8 + l)} ${at(-164, 0 + l)} ${at(-160, -34)}`;
  const body = `M${at(-160, -34)}${dome}${hem}Z`;
  fill(body, GHOST.body);
  h.within(body, () => {
    // Shade keeps to the far edge and the undersides of the lobes
    fill(`M${at(92, -350)}C${at(136, -300)} ${at(134, -150)} ${at(128, -20)}L${at(150, 30)}L${at(200, 0)}L${at(200, -360)}Z`, GHOST.shade);
    fill(`M${at(-190, -14 + l)}C${at(-120, 0 + l)} ${at(-60, -22)} ${at(0, -8 + m)}C${at(60, -20)} ${at(110, -2 + r)} ${at(190, -16)}V40H-300Z`, GHOST.shade);
  });
  ink(`M-118 -252C-106 -290 -82 -312 -50 -324`, 14, { color: GHOST.light, tip: 0.6, again: 0 });
  ink(`M${at(-160, -34)}${dome}`, 13, { from: 0.03, to: 0.04, tip: 0.5 });
  ink(`M${at(160, -34)}${hem}`, 13, { from: 0.03, to: 0.04, tip: 0.5, again: 0 });
  for (const side of [-0.56, 0.56]) {
    const seen = Math.cos(turn + side);
    if (seen < 0.2) continue;
    const x = 136 * Math.sin(turn + side), w = 38 * Math.min(1, seen * 1.12);
    ink(`M${x - w} -158C${x - w * 0.62} -200 ${x + w * 0.62} -200 ${x + w} -158`, 17, { color: GHOST.eye, tip: 0.75, from: 0.08, to: 0.08, again: 0 });
  }
}

// Little cross-hatch bursts the stickers use for noise and delight.
export function burst({ ink, at }, x, y, r, s = 1) {
  at(x, y, r, () => ink("M-16 -26C-6 -8 0 8 4 28M-26 -6L10 -18M-20 12L16 0", 8, { tip: 0.4 }), s);
}
