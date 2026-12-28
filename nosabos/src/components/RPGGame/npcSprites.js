// One character cell on the lesson map's native pixel grid. Each letter in
// a stamp is one texel. Dots leave the underlying layer visible.
export const RPG_NPC_TEXELS_PER_TILE = 16;
export const RPG_NPC_SPRITE = { width: 24, height: 36, footY: 33 };
export const RPG_NPC_IDS = ["hamster", "frog", "purple-girl", "cat", "yachiru"];

const { width, height, footY } = RPG_NPC_SPRITE;
const headTop = { hamster: 9, frog: 10, "purple-girl": 1, cat: 7, yachiru: 2 };

export function rpgNpcIndicatorLift(npcId) {
  // Six pixels below the bubble center, one for the mesh offset, one of air.
  return (height - (headTop[npcId] ?? 1) + 8) / RPG_NPC_TEXELS_PER_TILE;
}

const ink = "#2a1b32";
const common = {
  k: ink, w: "#fffdf1", r: "#f57683", m: "#772e46", g: "#ffbc51", G: "#fff39b",
};

// Build the silhouette from the final pose, including moving hands and
// hair. Working in palette indices avoids reading pixels back from canvas.
function painter(ctx, palette, flip) {
  const pixels = Array(width * height);
  function stamp(x, y, rows) {
    for (const row of rows) {
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== ".") pixels[y * width + x + i] = row[i];
      }
      y++;
    }
  }

  function paint(shadowWidth, airborne = false) {
    const span = (color, x, y, length) => {
      ctx.fillStyle = color;
      ctx.fillRect(flip ? width - x - length : x, y, length, 1);
    };
    const left = (width - shadowWidth) / 2;
    span("#33183338", left, footY, shadowWidth);
    span("#33183327", left + 2, footY + 1, shadowWidth - 4);
    if (!airborne) span("#32173349", left + 2, footY, shadowWidth - 4);

    for (let y = 0; y < height; y++) {
      let start = 0;
      let last;
      for (let x = 0; x <= width; x++) {
        const i = y * width + x;
        let color;
        if (x < width) {
          if (pixels[i]) color = palette[pixels[i]];
          else if (
            (x > 0 && pixels[i - 1]) || (x + 1 < width && pixels[i + 1]) ||
            pixels[i - width] || pixels[i + width]
          ) color = ink;
        }
        if (color === last) continue;
        if (last) span(last, start, y, x - start);
        last = color;
        start = x;
      }
    }
  }
  return { stamp, paint };
}

// The walk clock ticks four times during one tile crossing. The two
// passing poses keep the feet on the ground between opposite strides.
function motion(frame, mood) {
  const wave = mood === "wave";
  const talk = mood === "talk";
  const walk = mood === "walk";
  const step = walk ? [0, 1, 0, -1][frame % 4] : 0;
  const idle = frame % 32;
  return {
    wave,
    high: wave && frame % 4 < 2,
    swing: [0, 1, 2, 1][frame % 4],
    open: talk && frame % 4 < 2,
    blink: !talk && !walk && !wave && (frame % 29 === 17 || frame % 67 === 38),
    look: mood === "idle" ? (idle >= 10 && idle < 14 ? -1 : idle >= 24 && idle < 28 ? 1 : 0) : 0,
    bob: walk ? Math.abs(step) : talk ? Number(frame % 4 >= 2) : Number(frame % 10 >= 6),
    step,
    twitch: frame % 19 === 8,
    sway: [0, 0, 1, 1, 1, 0, 0, 0, -1, -1, -1, 0][frame % 12],
  };
}

// Hair runs from highlight H through h, a, b to the deep shadow d.
// s/t/u are skin, L/p/q are the light, mid and dark fabric tones.
const yoruichi = {
  ...common,
  H: "#cf84da", h: "#9258a9", a: "#644078", b: "#462958", d: "#331e46",
  s: "#ec9c70", t: "#cc7156", u: "#95434b", c: "#f27569", i: "#d884f0",
  P: "#ffb7cb", f: "#e569ab", F: "#a24085",
  L: "#9674cc", p: "#62459f", q: "#3e2c71", v: "#322342",
  l: "#62517b", n: "#413352", o: "#af5c44", O: "#73374a",
};

const yachiru = {
  ...common,
  H: "#9ef1fa", h: "#60bcf3", a: "#4888de", b: "#385bb0", d: "#31347b",
  s: "#ffc29c", t: "#fc937b", u: "#cb5d65", c: "#ff796b", j: "#a55058",
  e: "#493452", i: "#497fda", z: "#324272",
  P: "#ffb2cd", f: "#f7619f", F: "#cb3e7d",
  L: "#ffbbcb", p: "#ff80aa", q: "#cd4b83", v: "#713570",
  l: "#fff0d8", n: "#cbabcc", o: "#ac5381", O: "#673762",
};

function eyes(stamp, m, y, xs, round = false) {
  for (const x of xs) {
    if (m.wave) stamp(x, y + 1, [".k.", "k.k"]);
    else if (m.blink) stamp(x, y + 1, ["kkk"]);
    else {
      const pupil = m.look < 0 ? ["kkw", "ik."] : m.look > 0 ? ["wkk", ".ki"] : ["wkk", "kik"];
      stamp(x, y, [round ? (x < 12 ? ".kk" : "kk.") : "kkk", ...pupil]);
    }
  }
}

function drawYoruichiFace(stamp, m, side) {
  const y = 11 + m.bob;
  eyes(stamp, m, y, side ? [7] : [8, 13]);
  if (side) {
    stamp(8, y + 3, ["cc"]);
    stamp(6, y + 3, m.open || m.wave ? ["mm", ".r"] : ["m"]);
  } else {
    stamp(8, y + 3, ["cc....cc"]);
    const smile = ["...k", "mmm."];
    stamp(10, y + 3, m.open || m.wave ? ["kkkk", "mrrm", ".rr."] : smile);
  }
}

function drawHeadphones(stamp, m, dir) {
  const y = 3 + m.bob;
  stamp(12 + m.sway, y - 1, [".hhaa", "..ba", "..b"]);
  if (dir === "left") {
    stamp(5, y, [
      "......aa",
      "....ahhhha.a",
      "..ahhaaabakfa",
      ".ahHhaaafkPab",
      ".hhaaahPkhaaab",
      "ahHaahfkaahhab",
      "aaabbfkbaaaabb",
      "abttbFkkkbbabb",
      ".sssstkPffkbbb",
      ".sssstkPfhFkbb",
      "ssssstkPffFkbb",
      ".sssstkfFFkbbd",
      "..tttubkkkbbbd",
      "...uubbabbabddb",
      ".....dbbbdbbdb",
      "......ddb..ddb",
    ]);
    return;
  }
  stamp(4, y, [
    "......ahaa",
    ".a..ahhhhaab..a",
    ".afkahaaaabkafb",
    ".aPkffPPPPffkPb",
    ".akfahhhhhaafkb",
    "akfHHhaaahHhafkb",
    "akfaabhaaaabbfkb",
    "kPfkbtbaabttbkfk",
    "kPfkssstbassskfk",
    "kPfksssstbssskFk",
    "kffkssssssssskFk",
    ".bFbsssssssstFb",
    "..bbtsssssstbb",
    "..bdbttttttbdb",
    "..bbdduuuuddbb",
    "..dbb......bbdb",
    ".bb.........db",
  ]);
  if (dir === "up") {
    stamp(7, y + 6, [
      "aahaaaaaab", "ahaaaaahab", "ahaaaabaab", "aaaabaaaab",
      "aababaaabb", "baabbababb", "babbbabbdb", "bbabbbdbbb",
      "dbbbdbbbdd", ".dbdddbdd",
    ]);
  }
}

function drawYachiruFace(stamp, m, side) {
  const y = 11 + m.bob;
  const open = m.open || m.wave;
  for (const x of side ? [7] : [8, 13]) {
    if (m.wave) stamp(x, y, [".e.", "e.e"]);
    else if (m.blink) stamp(x, y + 1, ["eee"]);
    else {
      // Keep a light pixel beside the blue iris in every gaze direction.
      const centered = side || x > 12 ? "iiw" : "wii";
      const iris = m.look < 0 ? "izw" : m.look > 0 ? "wzi" : centered;
      stamp(x, y, [x < 12 ? ".ee" : "ee.", iris]);
    }
  }
  if (side) {
    stamp(8, y + 2, ["cc"]);
    stamp(6, y + 3, open ? ["m", "r"] : ["m"]);
  } else {
    stamp(7, y + 2, ["cc......cc"]);
    stamp(11, y + 3, open ? ["mm", "rr"] : ["..u", "mm."]);
  }
}

function drawBuns(stamp, m, dir) {
  const y = 4 + m.bob;
  const side = dir === "left";
  // Tuck the buns behind the crown, with a ribbon at each join.
  for (const x of side ? [14] : [5, 14]) {
    stamp(x, y - 1 + Number(m.twitch), [
      ".hha.", "hHHab", "haabb", "abbbd", ".Pfb.",
    ]);
  }
  if (side) {
    stamp(5, y, [
      ".....hhhaa",
      "...hHHhhaaab",
      "..hHhhaaaaabb",
      ".hhhaahaahPPf",
      ".hhaabhhaaahab",
      "ahabbthhaaahab",
      "abttsshaaaabab",
      ".tsssshaabstbb",
      ".ssssshaabttbb",
      "sssssshaabubbd",
      ".ssssshaabdbb",
      "..sssthaabdb",
      "...jjjahabd",
      "......hab",
      ".......ab",
    ]);
    return;
  }
  stamp(5, y, [
    "....hhhhaa",
    "...hhHHhaab",
    "..PHHhaaaafb",
    ".Phhhaabahaaf",
    "ahHhaabtbaahab",
    "hPPabtstsbbaPb",
    "haatssssssttab",
    "haassssssssabb",
    "hassssssssssab",
    "hassssssssssab",
    ".atsssssssstb",
    ".abtsssssstbb",
    "..abussssubb",
    "...bdjjjjdb",
    "...b......b",
  ]);
  if (dir === "up") {
    stamp(7, y + 4, [
      "hhaaaaaaah", "hhahaaahab", "ahaaaahaab", "ahaaabaabb",
      "aaaabababb", "aaabbabaab", "baabbababb", "babbdbabbb",
      "dbbbdbbbdd", ".dbddbbdd",
    ]);
  }
}

// The feet stay planted while the upper body settles over the knees.
function drawBoots(stamp, m, side, back, closeStance) {
  if (side) {
    // Offset the darker far boot even at rest so the heels stay distinct.
    for (const sign of [-1, 1]) {
      const stride = sign * m.step;
      const x = 9 + (m.step ? stride * 2 : sign);
      stamp(x, 25 - Number(stride < 0), sign < 0
        ? ["..nn", "..nn", "..nn", "..nn", "..OO", "..OO", ".OOO", "OOOk"]
        : ["..nn", "..ln", "..ln", "..ln", "..oO", "..oO", ".ooO", "oOOk"]);
    }
    return;
  }
  for (const sign of [-1, 1]) {
    const lift = Number(sign * m.step > 0);
    const inset = closeStance || lift ? 1 : 0;
    const x = sign < 0 ? 8 + inset : 14 - inset;
    stamp(x, 25 - lift, ["nn", "ln", "ln", "ln", "oO", "OO", "oO"]);
    const toe = Number(!back && sign < 0);
    stamp(x - toe, 32 - lift, [back ? "OO" : sign < 0 ? "ooO" : "Ooo"]);
  }
}

// The shoulder stays put while the forearm rocks through three poses. In side
// view the arm stays short: the hand never reaches past column 4 and keeps a
// gap from the face.
// Each pose lists Yachiru's bare forearm, then Yoruichi's long sleeve.
const wavingArms = {
  side: [
    [4, -2, [
      "ss", "sss", "sst", ".tu...LLp", "..sstwLppq", "...ttwfppq", ".......qq",
    ], [
      "ss", "sss", "sst", ".fL...LLp", "..LppLppq", "...qpppqq", "......qq",
    ]],
    [4, -1, [
      "ss", "sss", "sst...LLp", ".tustwLppq", "...ttwfppq", ".......qq",
    ], [
      "ss", "sss", "sst...LLp", ".fLppLppq", "..qqpppqq", "......qq",
    ]],
    [4, 0, [
      ".ss", "sss...LLp", "ssttswLppq", ".tuttwfppq", ".......qq",
    ], [
      ".ss", "sss...LLp", "sstLppLppq", ".tfqqpppqq", "......qq",
    ]],
  ],
  // The dark edge separates the palm from the hair it passes in front of.
  front: [
    [16, -4, [
      "..kss", "kskss", "kssst", ".ktu", "Lpkst", "ppwst", ".pwtu",
    ], [
      ".kss", ".ksss", "kssst", ".ksst", "LpkfL", "ppLpq", ".pppq", "..qq",
    ]],
    [16, -4, [
      "...kss", ".kskss", ".kssst", "..ktu", "Lpkst", "ppwst", ".pwtu",
    ], [
      "..kss", "..ksss", ".kssst", "..ksst", "LpkfL", "ppLpq", ".pppq", "..qq",
    ]],
    [16, -3, [
      "....kss", "..kskss", "..kssst", "Lpk.tu", "ppwst", ".pwtu",
    ], [
      "...kss", "..kssss", "...ssst", "LpkfLt", "ppLpq", ".pppq", "..qq",
    ]],
  ],
};

function drawWavingArm(stamp, y, side, swing, blue) {
  const [x, lift, bare, sleeved] = wavingArms[side ? "side" : "front"][swing];
  stamp(x, y + lift, blue ? bare : sleeved);
}

function drawHuman(stamp, dir, m, blue) {
  const side = dir === "left";
  const back = dir === "up";
  const y = 17 + m.bob;
  // Lean back a little from a side-view wave to make room for the hand.
  const lean = Number(side && m.wave);
  const headStamp = (x, top, rows) => stamp(x + 2 * lean, top, rows);
  drawBoots(stamp, m, side, back, blue);
  if (side) {
    stamp(9 + lean, y, [
      "..tt", ".Lpqq", "Lppppq", "Lpppqq", ".ppqq", ".gOOF", ".Lppqq",
      blue ? "Lpqpqqv" : "llpnnq", blue ? "Lpqppqpv" : "llnnnq", blue ? "wlwlwlnn" : ".lnnn",
    ]);
    if (!m.wave) {
      // Only the forearm swings. The shoulder stays anchored under the hair.
      stamp(11, y + 2, blue ? ["Lp", "Lpq", "wf"] : ["Lp", "Lpq", "pq"]);
      stamp(11 - m.step, y + 5, blue ? ["st", "st"] : ["pq", "Lf"]);
      stamp(11 - 2 * m.step, y + 7, ["st", "tu"]);
    }
  } else {
    stamp(8, y, [
      "...tt", ".LLttLp", "Lppppppq", "Lpppppqq", ".ppppqq", ".FOggOF", ".Lpppqq",
    ]);
    if (blue) {
      stamp(7, y + 7, [".LpqpLppq", "LpqpLppqpq", "wlwlwlwlnn"]);
    } else {
      stamp(8, y + 7, ["lppqqppn", "llnnnlnn", "lnn..lnn"]);
    }
    if (!back) stamp(9, y + 1, blue ? ["wwffww", ".fGgf.", ".F..F."] : ["ffPPff", ".Lgfq.", "..Gg.."]);
    else stamp(9, y + 5, ["FFffff", ".F..F."]);

    stamp(5, y + 2 + Number(m.step > 0), blue
      ? ["..L", ".Lp", ".Lp", ".wf", ".st", ".st", ".tu"]
      : ["..L", ".Lp", ".pq", "pq", "Lf", ".st", ".tu"]);
    if (!m.wave) stamp(16, y + 2 + Number(m.step < 0), blue
      ? ["p", "pq", "pq", "fw", "st", "st", "tu"]
      : ["p", "pq", "pq", ".qq", ".fL", "st", "tu"]);
  }
  if (blue) {
    drawBuns(headStamp, m, dir);
    if (!back) drawYachiruFace(headStamp, m, side);
  } else {
    drawHeadphones(headStamp, m, dir);
    if (!back) drawYoruichiFace(headStamp, m, side);
  }
  if (m.wave) drawWavingArm(stamp, y, side, m.swing, blue);
}

const hamster = {
  ...common,
  H: "#eee4f4", h: "#d1c8e4", a: "#b4a7cc", b: "#9382a8", d: "#645078",
  s: "#fff3ef", t: "#f2d5d8", u: "#c49fad", c: "#ff9b97", i: "#895277",
  p: "#ffb1ac", q: "#d16d82",
};

const cat = {
  ...common,
  H: "#ffdfa3", h: "#ffbf76", a: "#f69a5b", b: "#d96e49", d: "#994348",
  s: "#fff7e8", t: "#fcdad2", u: "#d69fa3", c: "#ff9980", i: "#984f3d",
  p: "#ffaba2", q: "#d16d82",
};

function muzzle(stamp, m, x, y, teeth = false) {
  if (m.open || m.wave) {
    stamp(x, y, [".mm.", teeth ? "mwwm" : "mmmm", "mrrm", ".rr."]);
  } else {
    stamp(x, y, ["..q..", "m.m.m", ".m.m."]);
  }
}

function drawHamster(stamp, dir, m) {
  const y = 14 + m.bob;
  const side = dir === "left";
  const back = dir === "up";
  stamp(5 + m.step, 31 - Number(m.step < 0), ["pppp", "pqpq"]);
  stamp(15 - m.step, 31 - Number(m.step > 0), ["pppp", "pqpq"]);
  stamp(5, 25, [
    ".wsssssssssst", "wsssssssssssst", "wsssssssssssst", "wssssssssssstt",
    "wssssssssssstt", "tssssssssssttu", ".ttttttttttuu",
  ]);
  if (side) {
    stamp(5, y - 1, [".hh.", "haab", "habb", ".bb."]);
    stamp(2, y, [
      "......hhhhha",
      "....hhHHhhaaaa",
      "...hHHhhaaaaaab",
      "..hhhhbaaaaabbab",
      ".hhhaaaaaaaaababb",
      ".hhaaaaaaahaaabba",
      ".aaaaaasssshaaabbb",
      "aaasssssssssaaaabb",
      "wssssssssssssaabbbb",
      "wsssssssssssssabbbb",
      "wssssssssssssstabb",
      ".sssssssssssssttabb",
      "..tttsssssssssttbbb",
      "...ssssssssssssttab",
      "...ssssssssssssttu",
      "...tsssssssssstttu",
      "....ttttttttttuuu",
    ]);
    stamp(12, y - 2 - Number(m.twitch), [".hhh.", "hHab.", "hdpab", "abqab", ".aab"]);
    eyes(stamp, m, y + 5, [5]);
    stamp(2, y + 8, ["q....cc", "m"]);
    if (m.open || m.wave) stamp(2, y + 9, ["mm", "rr"]);
    stamp(6, y + 12, [".uu.", "dwsp", "uspp", ".uqt"]);
    if (m.wave) stamp(2, y + (m.high ? 10 : 11), [".pp.", "pqqp", "uppu", ".sst", "..st"]);
    return;
  }
  stamp(2, y, [
    ".......hhhhhh",
    ".....hHHHhbbhha",
    "...hHHhhhhabaaaaa",
    "..hHhhhhaaabaaaaab",
    "..hhhaabahabaaaaab",
    ".hhaabbaaaaahbbaaab",
    ".haaaaaaaaaaaaaaaab",
    ".aaaaaaaassaaaaaaab",
    "haaaaassssssssaaaaab",
    "wsssssssssssssssssst",
    "wsssssssssssssssssst",
    "wssssssssssssssssstt",
    ".wssssssssssssssstt",
    "..ttsssssssssssttu",
    "....utttssssttuu",
  ]);
  for (const x of [3, 16]) {
    stamp(x, y - 3 - Number(m.twitch && x === 3), back
      ? [".hhh.", "hHhab", "hhaab", "aaabb", ".aaa."]
      : [".hhh.", "hHhab", "hdpab", "aqpab", ".aaa."]);
  }
  if (back) {
    stamp(3, y + 6, [
      "hhhaaaaabbaaaaaaab", "hhaaaaaaabbaaaaabb", "haaaaaaaabbaaaaabb",
      "haaaaaaaabaaaaabbb", "aaaaaaaaaaaaaaabbb", "baaaaaaaaaaaaabbbb",
      ".baaaaaaaaaaabbbb", "..bbbaaaaabbbbb", "...ttbbbbbbttu",
    ]);
    stamp(10, 28, [".uu.", "uwst", "uttt", ".uu."]);
    return;
  }
  eyes(stamp, m, y + 6, [6, 15], true);
  stamp(4, y + 9, ["ccc..........ccc"]);
  muzzle(stamp, m, 10, y + 9, true);
  const paw = [".dd.", "dwsp", "uspp", ".uqt"];
  stamp(7, y + 13 - Number(m.twitch), paw);
  if (m.wave) {
    stamp(17, y + (m.high ? 8 : 10), [".ppp.", "pqrqp", "pqppq", ".sstu", "wsst", "sstu", "ttu"]);
  } else stamp(13, y + 13, paw);
}

const frog = {
  ...common,
  k: "#112f2b", i: "#196049", H: "#e1f99a", h: "#b4eb69", a: "#82cc50",
  b: "#55a34b", d: "#337245", s: "#fffde6", t: "#c2e6ab", u: "#85bf89",
  c: "#fa486b",
};

function frogEye(stamp, x, y, m, back) {
  stamp(x, y, [".hhha.", "hHhaab", "hhaaab", "haaaab", "aaaabb", ".aaab"]);
  if (back) return;
  if (m.blink || m.wave) {
    stamp(x + 1, y + 2, m.wave ? [".kk.", "k..k"] : ["kkkk"]);
  } else {
    stamp(x + 1, y + 1, [".kk.", m.look < 0 ? "wkkk" : m.look ? "kkwk" : "kwkk", "kkki", ".ki."]);
  }
}

function drawFrog(stamp, dir, m) {
  const side = dir === "left";
  const back = dir === "up";
  const hop = m.high || m.step ? 3 : 0;
  const y = 18 - hop + (hop ? 0 : m.bob);
  const foot = 32 - hop;
  if (side) {
    stamp(2, y, [
      "......hhhaaaaa",
      "....hhHhhaaaaabb",
      "..hhHhhaaaaaababb",
      ".hHhaaaaaaaabbbabb",
      "hhaaaaaaaaaaaaabbb",
      "haaaaaaaaaabababbb",
      "aaaaaaaaaaaaaaaabbb",
      "sssssttaaaaaaaaaabb",
      "wsssssttaaaaaaaabbb",
      ".sssssstaabaaaabbbb",
      ".tsssssttabbbbbbbbb",
      "..tttttuubbbbbbddd",
      "...uuuubbbddddddd",
    ]);
    frogEye(stamp, 12, y - 2, m, true);
    frogEye(stamp, 5, y - 4, m, false);
    stamp(2, y + 4, ["..d...ccc"]);
    stamp(2, y + 6, m.open || m.wave ? ["mmmmm", "rrrm"] : ["kkk"]);
    stamp(13, foot - 7, [
      "..hhhaa", ".hHaaabb", "haaaabab", "haaabbabb",
      "aaabbbbbb", "bbddbbbdb", ".baaaabb", "hhabhabab",
    ]);
    stamp(6, foot - 5, [".hab", ".hab", ".aab", ".abb", "hhabb", "aba.ab"]);
    return;
  }
  for (const x of [1, 17]) {
    stamp(x, foot - 6, [".hhaa", "hHaabb", "haabbb", "aabbbb", ".abbd", ".abb", "haabb"]);
  }
  stamp(3, y, [
    "...hhhhhhhhhaaa",
    "..hhHHhhaaaaaaaa",
    ".hhhaaaaaaaaaaaab",
    ".haaaaaaaaaaaaaab",
    "hhaaaaaaaaaaaaaaab",
    "haaaaaaaaaaaaaaabb",
    "aaaaattssssttaaabb",
    "aaaatwwwwwwwstaabb",
    "baatwwwwwwwwsstbbb",
    "baatwssssssssttabb",
    ".batsssssssssttbb",
    ".bbtsssssssstttbb",
    "..bbtttttttttubb",
    "...bbuuuuuuuubb",
  ]);
  stamp(7, y - 2, ["...hhhh...", ".hhhhhaaab"]);
  for (const x of [3, 15]) frogEye(stamp, x, y - 4, m, back);
  if (back) {
    stamp(5, y + 4, [
      "haaaaaaaaaaabb", "aaabaaaaabbaab", "aabbaaaaabbaab",
      "aaaaaaaaaaaaab", "aaaaabbaaaabab", "abaaaabbaaaabb",
      "baaaaaaaaaabbb", "baaaaaaaababbb", "abbbbbbbbbbbbd", ".bbddddddddbb",
    ]);
    return;
  }
  stamp(4, y + 2, ["ccc..........ccc"]);
  stamp(9, y + 3, m.open || m.wave ? [".kkkk.", ".kmmk.", ".mrrm.", "..rr.."] : ["k.kk.k", ".k..k."]);
  stamp(5, foot - 6, [".ha.", "dhha", "dhad", "baad", "babd", "hhab", "ab.aa"]);
  stamp(14, foot - 6, ["..ha", ".dhha", ".dhab", ".daab", ".dabb", ".hhab", "aa.ab"]);
}

function drawCat(stamp, dir, m) {
  const side = dir === "left";
  const back = dir === "up";
  const y = 9 + m.bob;
  const x = side ? 1 : 3;
  const tail = () => {
    const tx = back ? 11 : 16;
    stamp(tx, 27, [".....st", ".....st", "....hat", "...haab", ".ssaab", "tttab"]);
    stamp(tx + 3, 24 + m.sway, [".ha", "haa", ".aab", "..st", "..st"]);
  };
  if (!back) tail();
  stamp(5, 21, [
    "....tttttt", "...ssssssst", "..wsssssssst", "..swsssssaaab",
    ".swsssssshhab", ".wsssssssaabb", "wssssssssssat",
    "wsssssssssstt", "wsssssssssstt", "tsssssssssttu", ".ttttttttttu",
  ]);
  for (const px of side ? [6, 14] : [7, 13]) {
    if (m.wave && dir === "down" && px === 13) continue;
    stamp(px, 27 - Number(m.step === (px < 12 ? 1 : -1)),
      ["ssst", "ssst", "sssu", "sssu", "wwst", "ttut"]);
  }
  if (back) {
    stamp(7, 24, ["hhhhhhha", "hhaaaaab", ".aaabb", "..bb"]);
    tail();
  }
  stamp(x + (side ? 4 : 2), y - Number(m.twitch), ["h", "ha", "hHa", "hqpa", "hqpaa", "hhaaaa"]);
  stamp(x + (side ? 8 : 10), y, [".....w", "....ws", "...wst", "..wqpt", ".wqppt", "wstttt"]);
  stamp(x, y + 3, side ? [
    "......hhhaaass",
    "....hHHhaaaaws",
    "...hhhhaaaaswss",
    "..hhhaaaasssssst",
    "..hhaaaassssssst",
    ".hhaaaassssssssst",
    ".aaaaasssssssssst",
    "waaasssssssssssst",
    "wssssssssssssssst",
    "wsssssssssssssstt",
    ".ssssssssssssstt",
    "..tsssssssssstt",
    "....tttttttttu",
  ] : [
    ".....hhhaasss",
    "...hHHhaaaswwss",
    "..hHhhaaaaswwsss",
    ".hhhaaaaaasssssst",
    ".hhaaaaaassssssst",
    "hhaaaaaassssssssst",
    "haaaaaasssssssssst",
    "haaassssssssssssst",
    "wsssssssssssssssst",
    "wssssssssssssssstt",
    ".sssssssssssssstt",
    "..tssssssssssstt",
    "....tttttttttu",
  ]);
  if (back) {
    stamp(10, y + 7, [".aaasssss", "aaaasssss", "aaahaaass", "aahaassss", "aaassssss", "sssss"]);
    return;
  }
  eyes(stamp, m, y + 8, side ? [5] : [6, 15], true);
  stamp(x + 1, y + 11, side ? ["...ccc"] : ["ccc..........ccc"]);
  if (side) {
    stamp(1, y + 11, m.open ? ["q", "mm", "rr"] : ["q", "m"]);
    stamp(8, y + 11, ["uu", "...", ".uu"]);
  } else {
    stamp(2, y + 11, ["uu................uu", ".uu..............uu"]);
    muzzle(stamp, m, 10, y + 11);
  }
  if (m.wave) {
    stamp(side ? 2 : 14, 22 - Number(m.high), [
      ".hhh.", "hphph", "hqrqa", "hrrra", "haaaa", "haabt", ".aabt", ".sstt", ".sstt",
    ]);
  }
}

const colors = { hamster, frog, "purple-girl": yoruichi, cat, yachiru };

/** Draw one 24×36 world-grid frame. The caller clears the cell between poses. */
export function drawRpgNpcFrame(ctx, npcId, { dir = "down", frame = 0, mood = "idle" } = {}) {
  const m = motion(frame, mood);
  const human = npcId === "purple-girl" || npcId === "yachiru";
  const facing = dir === "right" ? "left" : dir;
  const { stamp, paint } = painter(ctx, colors[npcId] ?? hamster, dir === "right");
  if (npcId === "frog") drawFrog(stamp, facing, m);
  else if (npcId === "cat") drawCat(stamp, facing, m);
  else if (human) drawHuman(stamp, facing, m, npcId === "yachiru");
  else drawHamster(stamp, facing, m);
  const shadowWidth = npcId === "frog" ? 20 : human ? 12 : 16;
  paint(shadowWidth, npcId === "frog" && (m.high || m.step));
}
