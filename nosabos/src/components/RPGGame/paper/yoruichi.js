import { INK, P } from "./brush";
import { TRUNK, personBody } from "./cast";

// Yoruichi, from her stickers: plum hair with a curl standing up, cat-ear
// headphones, a fang. She wears the purple jacket, leggings and boots she has
// always had in the game. Build, walk and wave are shared with Yachiru.
const Y = {
  hair: "#4f3556", hairDark: "#3b2742", lilac: "#c377d3", skin: "#d08d6f", coral: "#c96957",
  jacket: "#8f69c9", jacketDark: "#6d4aa8", top: "#3a2745", moon: "#f2c14e",
};

const TRUNK_LINE = {
  front: "M-54 -450C-80 -444 -98 -430 -102 -404C-104 -350 -86 -304 -88 -239C-40 -222 42 -222 88 -239C86 -304 104 -350 102 -404C98 -430 82 -444 56 -450",
  side: "M-52 -448C-74 -440 -85 -424 -86 -398C-88 -344 -76 -300 -80 -239C-34 -222 42 -224 84 -240C88 -300 100 -344 92 -394C88 -422 78 -440 58 -449",
};

// An open bomber jacket over a dark top, and dark shorts.
function jacket(h, view) {
  const { fill, ink, mass, dot } = h, side = view === "side", on = TRUNK[side ? "side" : "front"];
  mass([side ? "M-70 -262H74L78 -192C46 -178 10 -180 -6 -188C-30 -178 -56 -180 -76 -190Z" : "M-80 -262H80L86 -188C62 -178 24 -178 4 -194C-18 -178 -62 -178 -86 -188Z"], P.night, () => fill("M20 -270H110V-170H34C44 -200 40 -230 20 -270Z", "#2a1b34"));
  if (view !== "back") {
    // Neck, inside a standing collar
    const collar = side ? "M-54 -436C-70 -466 -52 -486 -14 -488H52C70 -482 76 -462 66 -436Z" : "M-66 -438C-78 -468 -58 -488 -28 -490H30C60 -488 80 -468 68 -438Z";
    fill(collar, Y.jacketDark); ink(collar, 11, { from: 0.03, to: 0.03, tip: 0.7, again: 0 });
    fill(side ? "M-10 -430L-6 -540H48L50 -430Z" : "M-26 -430L-25 -540H27L28 -430Z", "#ae6b57");
    ink(side ? "M-10 -452L-7 -500M50 -452L48 -500" : "M-27 -452L-26 -500M29 -452L28 -500", 9, { tip: 0.5, again: 0 });
  }
  fill(on, Y.jacket);
  h.within(on, () => {
    fill(side ? "M130 -470V-200H-100V-256C-20 -240 34 -262 54 -310C72 -352 66 -410 56 -470Z" : "M130 -470V-200H-110V-254C-30 -238 24 -252 48 -306C70 -352 72 -410 64 -470Z", Y.jacketDark);
    fill("M-120 -258C-40 -240 50 -242 120 -260V-200H-120Z", Y.lilac);
    if (view === "back") { dot(0, -316, 25, 25, Y.lilac); dot(12, -323, 20, 20, Y.jacket); return; }
    // The top shows down the middle, and widens a little to the hem
    fill(side ? "M-6 -470C6 -400 0 -320 -10 -200H72C72 -300 66 -390 60 -470Z" : "M-32 -470C-22 -400 -32 -310 -44 -200H46C36 -310 26 -400 36 -470Z", Y.top);
  });
  if (view !== "back") h.shade(on, side ? "M-60 -480H110V-430C70 -416 10 -418 -30 -430Z" : "M-80 -480H80V-432C40 -416 -40 -416 -80 -432Z");
  ink(TRUNK_LINE[side ? "side" : "front"], 12, { from: 0.03, to: 0.04, tip: 0.45, again: 0 });
  if (view === "back") {
    ink("M-80 -260C-30 -244 36 -244 82 -260", 8, { tip: 0.4, again: 0 });
    return;
  }
  // Edges of the opening, and the hem either side of it
  ink(side ? "M-8 -444C4 -396 0 -320 -9 -234M62 -444C68 -392 72 -310 71 -234" : "M-34 -446C-24 -396 -33 -310 -43 -233M38 -446C28 -396 37 -310 45 -233", 11, { from: 0.05, to: 0.05, tip: 0.5, again: 0 });
  ink(side ? "M-78 -260C-54 -252 -32 -250 -10 -249M74 -254L84 -257" : "M-86 -260C-70 -254 -56 -251 -44 -250M46 -250C60 -251 74 -255 86 -260", 8, { tip: 0.4, again: 0 });
  // A little moon on a cord
  const x = side ? 28 : 0;
  ink(`M${x - 20} -426L${x} -388L${x + 20} -426`, 6, { color: Y.moon, tip: 0.8, again: 0 });
  dot(x, -376, 13, 13, Y.moon); dot(x + 6, -380, 10, 10, Y.top);
}

const WEAR = {
  skin: Y.skin, skinShade: "#b87059", farSkin: "#ae6b57",
  cloth: Y.jacket, clothShade: Y.jacketDark, farCloth: "#6b489f", farClothShade: "#54377f", cuff: Y.lilac, farCuff: "#9a5aac",
  leg: ["#6b5589", "#523f6d", "#4a3963", "#3c2d52"], boot: true, shoe: ["#efe6f6", "#ffffff", "#cbbbdc"],
  torso: jacket,
};
export const yoruichiBody = (h, pose) => personBody(h, pose, WEAR);

// Her head is drawn at the size of the sticker: 900 across, chin at y 730.
const LINE = 18;
export function yoruichiHead(h, view, face = "open") {
  h.ctx.save();
  h.ctx.scale(0.598, 0.598);
  h.cover("M-150 30H150V350H-150Z");
  h.ctx.translate(-430, -730);
  (view === "back" ? headBack : view === "side" ? headTurned : headFront)(h, face);
  h.ctx.restore();
}

function curl({ fill, ink }, x, y) {
  fill(`M${x - 74} ${y - 92}C${x - 54} ${y - 142} ${x + 26} ${y - 148} ${x + 66} ${y - 112}C${x + 96} ${y - 72} ${x + 76} ${y - 22} ${x + 46} ${y + 30}L${x - 14} ${y + 30}C${x + 2} ${y - 42} ${x - 24} ${y - 82} ${x - 74} ${y - 92}Z`, Y.hair);
  ink(`M${x - 2} ${y + 4}C${x + 2} ${y - 46} ${x - 24} ${y - 84} ${x - 74} ${y - 92}C${x - 54} ${y - 142} ${x + 26} ${y - 148} ${x + 66} ${y - 112}C${x + 94} ${y - 72} ${x + 74} ${y - 24} ${x + 48} ${y + 8}`, LINE, { from: 0.04, to: 0.04, tip: 0.5 });
}
function catEar({ fill, ink }, a, tip, b, back) {
  fill(`M${a}L${tip}L${b}Z`, Y.lilac);
  if (!back) {
    const m = [a, tip, b].map((s) => s.split(" ").map(Number)), c = [0, 1].map((i) => (m[0][i] + m[1][i] + m[2][i]) / 3), at = (p) => `${c[0] + (p[0] - c[0]) * 0.52} ${c[1] + 8 + (p[1] - c[1]) * 0.52}`;
    fill(`M${at(m[0])}L${at(m[1])}L${at(m[2])}Z`, Y.coral);
  }
  ink(`M${a}L${tip}L${b}`, LINE, { from: 0.03, to: 0.03, tip: 0.6, again: 0 });
}
function streaks(h, d) { h.ink(d, 14, { color: Y.lilac, tip: 0.55, again: 0 }); }

function headFront(h, face) {
  const { fill, ink, limb, within } = h;
  h.part("behind", () => {
    // Long hair down her back, cut straight and ragged at one side
    const d = "M130 560C126 680 134 780 108 868C250 890 420 938 610 900C690 882 726 866 752 850L742 822L756 806C776 826 796 846 808 840C818 824 792 790 776 762C752 716 748 660 748 560Z";
    fill(d, Y.hair);
    within(d, () => fill("M60 700C240 800 600 810 860 690V780C600 850 300 850 60 780Z", Y.hairDark));
    ink("M132 640C134 720 130 800 108 868C250 890 420 938 610 900C690 882 726 866 752 850L742 822L756 806C776 826 796 846 808 840C818 824 792 790 776 762C760 730 752 690 750 650", LINE, { from: 0.03, to: 0.03, tip: 0.5 });
  });
  h.part("crown", () => {
    fill("M64 440C40 320 90 210 200 160C290 112 440 104 560 146C680 180 770 260 780 420L740 520H110Z", Y.hair);
    fill("M690 200C750 236 786 330 780 440L740 520L700 460Z", Y.hairDark);
    ink("M78 430C44 330 92 214 200 164C270 124 350 114 430 128", LINE, { from: 0.04, to: 0.1, tip: 0.4 });
    ink("M668 190C742 226 788 316 776 440", LINE, { from: 0.1, to: 0.05, tip: 0.4 });
    streaks(h, "M74 346C92 334 106 330 122 330M704 300L748 288");
    curl(h, 455, 148);
  });
  h.part("face", () => {
    const skin = "M160 400H704V600C710 650 690 676 640 698C560 728 430 738 330 732C230 726 170 702 158 630Z";
    fill(skin, Y.skin);
    within(skin, () => fill("M150 610C200 700 420 712 560 692C640 680 690 640 712 560V760H150Z", "#b87059"));
    features[face](h, [[272, 556, 1], [574, 552, 1]], 424);
    ink("M156 604C152 684 220 726 332 732C480 740 636 716 684 664C698 646 704 630 704 604", LINE, { from: 0.05, to: 0.05, tip: 0.45 });
  });
  h.part("fringe", () => {
    fill("M150 476C120 380 150 290 236 236C330 172 540 172 630 252C700 312 716 380 694 440L655 424C590 402 508 385 465 332C432 392 436 460 460 524C390 512 334 432 326 318C300 392 240 448 150 476Z", Y.hair);
    fill("M560 200C640 240 716 340 694 440L655 424C600 406 560 398 520 376C590 350 600 270 560 200Z", Y.hairDark);
    ink("M162 470C240 446 300 392 326 318C332 430 390 512 460 523C434 460 432 392 465 332C508 385 590 402 662 424", LINE, { from: 0.05, to: 0.05, tip: 0.4 });
    streaks(h, "M196 318C220 310 246 308 270 310M616 292L648 290M398 332L401 334M446 330L449 332");
  });
  h.part("fringe", () => {
    catEar(h, "160 300", "134 142", "268 206"); catEar(h, "560 180", "668 92", "690 266");
    limb("M122 376C176 240 292 174 426 174C562 174 664 244 706 340", 32, Y.lilac, LINE * 0.8);
    limb("M122 384L118 420", 40, Y.lilac, 12); limb("M702 350L708 394", 40, Y.lilac, 12);
  });
  h.part("fringe", () => {
    for (const [d, pad, low] of [
      ["M108 412C60 430 44 520 50 580C56 640 78 664 112 662Z", "M104 414C122 404 146 406 152 420C160 500 160 580 150 652C136 666 110 666 98 658C92 570 94 490 104 414Z", "M40 500C70 520 84 580 90 640L150 610V680H40Z"],
      ["M722 388C776 398 800 470 800 540C798 600 776 630 736 630Z", "M676 398C690 386 716 386 728 396C742 470 744 550 742 622C728 636 704 634 692 622C680 550 674 470 676 398Z", "M810 440C770 450 760 510 744 570L700 600V640H810Z"],
    ]) {
      const both = `${d}${pad}`;
      fill(both, Y.lilac);
      within(both, () => fill(low, Y.coral));
      ink(d.slice(0, -1), LINE, { from: 0.02, to: 0.02, tip: 0.7, again: 0 }); ink(pad, LINE * 0.9, { from: 0.02, to: 0.02, tip: 0.7, again: 0 });
    }
  });
  if (face === "joy") crownMark(h, 60, 60);
}

// Turned to the right: the near cup and cat ear come round to us, and the far
// ones go behind the face.
function headTurned(h, face) {
  const { fill, ink, limb, within, dot } = h;
  h.part("behind", () => {
    fill("M236 560H706C700 660 716 760 690 836C600 880 380 900 236 880Z", Y.hairDark);
    ink("M702 640C704 720 712 780 690 836C620 872 520 890 420 892", LINE, { from: 0.05, to: 0.1, tip: 0.45 });
  });
  h.part("crown", () => {
    const d = "M66 470C36 320 100 190 230 146C340 100 500 104 612 164C722 224 764 330 748 450L700 520L320 620C292 690 262 770 254 886C216 888 180 880 146 862L152 832L134 818C116 838 92 852 80 842C74 820 96 786 104 746C116 660 84 580 66 470Z";
    fill(d, Y.hair);
    within(d, () => { fill("M20 380C60 560 120 700 90 860H360V600C250 640 170 560 150 420Z", Y.hairDark); });
    ink("M292 690C268 760 258 820 254 886C216 888 180 880 146 862L152 832L134 818C116 838 92 852 80 842C74 820 96 786 104 746C116 660 84 580 66 470C36 320 100 190 230 146C310 114 400 106 480 120", LINE, { from: 0.05, to: 0.06, tip: 0.42 });
    ink("M590 156C712 206 768 320 748 448", LINE, { from: 0.1, to: 0.05, tip: 0.4 });
    ink("M190 700C182 760 182 800 190 838", 13, { tip: 0.3, again: 0 });
    curl(h, 500, 146);
    // The far cup, mostly out of sight
    const cup = "M700 420C738 420 756 480 750 540C746 600 730 634 700 632Z";
    fill(cup, Y.lilac); within(cup, () => fill("M690 540C720 540 740 520 760 500V650H690Z", Y.coral));
    ink(cup, LINE, { from: 0.02, to: 0.02, tip: 0.7, again: 0 });
  });
  h.part("face", () => {
    const skin = "M300 400L420 330H640C700 370 712 440 702 500C696 532 718 556 712 602C704 672 628 724 520 733C396 739 273 718 231 662C214 630 210 560 226 500Z";
    fill(skin, Y.skin);
    within(skin, () => {
      fill("M232 604C290 696 410 712 520 704C616 694 678 650 722 588V760H200Z", "#b87059");
      dot(566, 598, 66, 25, Y.coral);
    });
    features[face](h, [[436, 552, 1], [642, 550, 0.72]], 566, 0.88);
    ink("M702 498C696 532 718 556 712 602C704 670 632 724 530 733C420 740 300 722 246 676", LINE, { from: 0.05, to: 0.08, tip: 0.45 });
  });
  h.part("fringe", () => {
    fill("M232 500C190 380 236 262 350 212C460 162 606 176 686 262C738 322 746 390 730 456L704 442C656 420 616 388 590 334C560 396 568 462 592 526C508 512 442 434 432 318C408 392 340 462 232 500Z", Y.hair);
    fill("M610 200C700 260 752 360 730 456L704 442C672 428 650 412 630 390C664 340 660 260 610 200Z", Y.hairDark);
    ink("M300 474C366 440 412 390 432 318C442 434 508 514 592 525C566 462 560 396 590 334C616 388 656 420 712 446", LINE, { from: 0.05, to: 0.05, tip: 0.4 });
    streaks(h, "M320 326C340 318 362 316 384 318M650 312L680 316M512 330L515 332M556 330L559 332");
  });
  h.part("fringe", () => {
    catEar(h, "290 292", "262 126", "404 194"); catEar(h, "580 178", "674 84", "690 262");
    limb("M262 412C258 300 324 204 446 176C556 154 656 200 706 312", 32, Y.lilac, LINE * 0.8);
    limb("M262 400L260 436", 42, Y.lilac, 12);
  });
  h.part("fringe", () => {
    // Near cup, square on to us
    const pad = "M286 424C336 424 352 486 350 552C348 622 328 668 284 668Z", shell = "M250 420C306 420 326 482 324 548C322 620 300 670 250 670C200 670 180 612 180 546C180 480 200 420 250 420Z";
    fill(pad, Y.lilac); within(pad, () => fill("M280 560C310 560 340 540 360 520V680H280Z", Y.coral));
    ink(pad, LINE, { from: 0.02, to: 0.02, tip: 0.7, again: 0 });
    fill(shell, Y.lilac); within(shell, () => fill("M170 560C220 600 280 590 330 520V690H170Z", Y.coral));
    ink(shell, LINE, { from: 0.02, to: 0.02, tip: 0.75, again: 0 });
    ink("M214 500C218 474 230 460 246 456", 12, { tip: 0.4, again: 0 });
  });
  if (face === "joy") crownMark(h, 40, 90);
}

function headBack(h) {
  const { fill, ink, limb, within } = h;
  h.part("face", () => {
    for (const d of ["M108 412C60 430 44 520 50 580C56 640 78 664 130 662Z", "M722 388C776 398 800 470 800 540C798 600 776 630 716 630Z"]) {
      fill(d, Y.lilac); within(d, () => fill("M0 560C100 600 700 590 860 520V700H0Z", Y.coral));
      ink(d, LINE, { from: 0.02, to: 0.02, tip: 0.7, again: 0 });
    }
    const d = "M96 440C40 330 90 210 200 160C290 112 440 104 560 146C690 186 790 300 752 450C742 560 752 690 776 762C792 790 818 824 808 840C796 846 776 826 756 806L742 822L752 850C726 866 690 882 610 900C420 938 250 890 108 868C134 780 120 640 96 440Z";
    fill(d, Y.hair);
    within(d, () => { fill("M560 100C700 260 720 560 640 960H900V100Z", Y.hairDark); fill("M60 800C240 870 480 880 700 800V960H60Z", Y.hairDark); });
    ink("M430 128C350 114 270 124 200 164C92 214 44 330 96 440C120 640 134 780 108 868C250 890 420 938 610 900C690 882 726 866 752 850L742 822L756 806C776 826 796 846 808 840C818 824 792 790 776 762C752 690 742 560 752 450C790 300 690 186 560 146", LINE, { from: 0.03, to: 0.05, tip: 0.42 });
    ink("M424 300C420 460 436 620 424 790M270 330C240 480 250 640 236 780M590 330C616 480 606 640 624 770", 15, { tip: 0.3, again: 0 });
    streaks(h, "M140 420C176 404 214 398 250 398M600 392C640 392 680 400 716 414");
    curl(h, 455, 148);
  });
  h.part("fringe", () => {
    catEar(h, "160 300", "134 142", "268 206", true); catEar(h, "560 180", "668 92", "690 266", true);
    limb("M110 420C150 250 292 174 426 174C562 174 700 244 730 400", 32, Y.lilac, LINE * 0.8);
  });
}

// `eyes`: [x, y, how wide], and `c` the middle of the mouth.
const features = {
  open(h, eyes, c, k = 1) {
    const { ink, dot } = h;
    for (const [i, [x, y, w]] of eyes.entries()) {
      const s = i ? 1 : -1;
      dot(x, y, 56 * w, 60, INK, 0.04);
      dot(x - 4 * w, y - 28, 30 * w, 18, Y.lilac, -0.12);
      dot(x + 4 * w, y + 33, 34 * w, 15, "#8a5f9c", -0.1);
      // A heavy, slightly amused lid, flicked at the outer corner
      ink(`M${x + s * 84 * w} ${y - 14}L${x + s * 62 * w} ${y - 40}C${x + s * 26 * w} ${y - 70} ${x - s * 34 * w} ${y - 70} ${x - s * 60 * w} ${y - 34}`, LINE, { from: 0.08, to: 0.25, tip: 0.4 });
    }
    blushOn(h, c, k);
    grin(h, c, k);
  },
  blink(h, eyes, c, k = 1) {
    for (const [i, [x, y, w]] of eyes.entries()) {
      const s = i ? 1 : -1;
      h.ink(`M${x + s * 78 * w} ${y - 4}L${x + s * 56 * w} ${y + 12}C${x + s * 22 * w} ${y + 34} ${x - s * 26 * w} ${y + 34} ${x - s * 58 * w} ${y + 8}`, LINE, { from: 0.08, to: 0.2, tip: 0.4 });
    }
    blushOn(h, c, k);
    grin(h, c, k);
  },
  joy(h, eyes, c, k = 1) {
    const { fill, ink } = h;
    for (const [i, [x, y, w]] of eyes.entries()) {
      const s = i ? -1 : 1;
      ink(`M${x - s * 44 * w} ${y - 62}L${x + s * 50 * w} ${y + 22}L${x - s * 62 * w} ${y + 14}`, LINE * 1.1, { from: 0.05, to: 0.05, tip: 0.6, again: 0 });
    }
    blushOn(h, c, k);
    const d = `M${c - 128 * k} 598C${c - 50 * k} 640 ${c + 60 * k} 636 ${c + 124 * k} 586C${c + 134 * k} 650 ${c + 60 * k} 706 ${c - 8 * k} 706C${c - 80 * k} 706 ${c - 136 * k} 664 ${c - 128 * k} 598Z`;
    fill(d, Y.coral);
    fill(`M${c + 62 * k} 626L${c + 98 * k} 610L${c + 88 * k} 650Z`, "#fff4e4");
    ink(d, LINE * 0.9, { from: 0.02, to: 0.02, tip: 0.7, again: 0 });
    ink(`M${c + 62 * k} 626L${c + 88 * k} 650L${c + 98 * k} 612`, 11, { tip: 0.6, again: 0 });
  },
};
function blushOn({ dot }, c, k) { dot(c, 598, 66 * k, 24, Y.coral); }
// Half a smile, with the fang showing.
function grin({ fill, ink }, c, k) {
  const d = `M${c - 58 * k} 636L${c + 52 * k} 616C${c + 74 * k} 650 ${c + 52 * k} 692 ${c + 4 * k} 696C${c - 34 * k} 696 ${c - 58 * k} 672 ${c - 58 * k} 636Z`;
  fill(d, "#a8483f");
  fill(`M${c + 14 * k} 624L${c + 42 * k} 619L${c + 32 * k} 648Z`, "#fff4e4");
  ink(d, LINE * 0.85, { from: 0.02, to: 0.02, tip: 0.7, again: 0 });
  ink(`M${c + 14 * k} 624L${c + 32 * k} 648L${c + 42 * k} 619`, 10, { tip: 0.6, again: 0 });
}
// The little crown her sticker pops when she is pleased with herself.
function crownMark(h, x, y) {
  const d = `M${x} ${y + 68}L${x + 48} ${y + 118}L${x + 144} ${y + 36}L${x + 94} ${y - 24}L${x + 98} ${y + 40}L${x + 40} ${y + 8}L${x + 58} ${y + 64}Z`;
  h.part("extra", () => { h.fill(d, Y.lilac); h.ink(d, 15, { from: 0.02, to: 0.02, tip: 0.7, again: 0 }); }, { shade: 0 });
}
