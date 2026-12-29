// Floors and rugs for the catalogue of places. World-space patterns, 48 units
// to a tile: flat values, a lit edge and a shaded edge, nothing scattered.
const UNIT = 48;

const floors = {
  checker(b, w, h, [a, c, lo, hi]) {
    for (let y = 0; y < h; y += UNIT)
      for (let x = 0; x < w; x += UNIT) {
        const dark = (x + y) / UNIT % 2;
        b.rect(x, y, UNIT, UNIT, dark ? c : a);
        b.rect(x, y, UNIT, 2, hi + (dark ? "66" : "cc"));
        b.rect(x, y, 2, UNIT, hi + (dark ? "66" : "cc"));
        b.fill(`M${x + UNIT} ${y}v48h-48l3 -3h42v-42Z`, lo + (dark ? "aa" : "4d"));
        if ((x * 3 + y * 5) % 7 === 0) b.fill(`M${x + 8} ${y + 26}L${x + 26} ${y + 8}h7L${x + 8} ${y + 33}Z`, hi + "55");
      }
  },
  tatami(b, w, h, [mid, hi, lo, hem]) {
    // Two mats one way, then two the other.
    const mat = (x, y, mw, mh) => {
      b.rect(x, y, mw, mh, mw > mh ? mid : hi);
      const along = mw > mh;
      for (let i = 3; i < (along ? mh : mw); i += 3.4)
        b.line(along ? `M${x} ${y + i}h${mw}` : `M${x + i} ${y}v${mh}`, lo + "3c", 0.9);
      for (const e of [0, (along ? mh : mw) - 5]) {
        b.rect(along ? x : x + e, along ? y + e : y, along ? mw : 5, along ? 5 : mh, hem);
        b.rect(along ? x : x + e + 1, along ? y + e + 1 : y, along ? mw : 1, along ? 1 : mh, "#6fa08c");
      }
      b.paint(`M${x} ${y}h${mw}v${mh}h${-mw}Z`, null, lo, 1);
    };
    for (let y = 0; y < h; y += 96)
      for (let x = 0; x < w; x += 96)
        for (const i of [0, 48]) (x + y) / 96 % 2 ? mat(x + i, y, 48, 96) : mat(x, y + i, 96, 48);
  },
  marble(b, w, h, [mid, lo, inlay, hi]) {
    b.rect(0, 0, w, h, mid);
    for (let y = 0; y < h + 96; y += 96)
      for (let x = 0; x < w + 96; x += 96) {
        b.fill(`M${x + 6} ${y + 62}q22 -20 34 -14t40 -30l3 1q-22 28 -42 30t-34 15Z`, lo + "52");
        b.fill(`M${x + 14} ${y + 14}h26l-26 26Z`, hi);
        b.line(`M${x} ${y}h96M${x} ${y}v96`, lo, 1.6);
        b.line(`M${x + 2} ${y + 2}h92`, hi, 1.2);
        b.paint(`M${x} ${y - 15}l15 15l-15 15l-15 -15Z`, inlay, lo, 1.4);
        b.fill(`M${x} ${y - 11}l11 11h-22Z`, "#4a5cac");
      }
  },
  slabs(b, w, h, [mid, hi, lo, shine]) {
    b.rect(0, 0, w, h, mid);
    for (let y = 0, j = 0; y < h; y += 48, j++)
      for (let x = -(j % 2) * 48; x < w; x += 96) {
        if ((x / 48 + j * 3) % 4 === 0) b.rect(x, y, 96, 48, hi);
        b.line(`M${x} ${y + 48}v-48h96`, lo, 1.5);
        b.line(`M${x + 3} ${y + 2.4}h90`, shine, 1.4);
        b.fill(`M${x + 58} ${y + 5}h18L${x + 44} ${y + 43}h-18Z`, shine + "40");
      }
  },
  vinyl(b, w, h, [mid, soft, lo, accent]) {
    b.rect(0, 0, w, h, mid);
    for (let y = 0, j = 0; y < h; y += 48, j++)
      for (let x = 0, i = 0; x < w; x += 48, i++) {
        if ((i + j) % 2) b.rect(x, y, 48, 48, soft);
        b.line(`M${x} ${y + 48}v-48h48`, lo + "a0", 1.2);
        b.line(`M${x + 3} ${y + 2.6}h42`, "#ffffff", 1.5);
        if (i % 4 === 2 && j % 4 === 2) {
          b.fill(`M${x} ${y - 11}l11 11l-11 11l-11 -11Z`, accent);
          b.fill(`M${x} ${y - 11}l11 11h-22Z`, "#ffd6d8");
        }
      }
  },
  planks(b, w, h, tones) {
    planks(b, w, h, tones, 24, 150);
  },
  stage(b, w, h, [mid, , lo, shine]) {
    planks(b, w, h, [lo, mid, shine], 32, 230);
    for (let y = 16; y < h; y += 32) for (let x = (y % 64) * 2 + 20; x < w; x += 230) b.dot(x, y, 1.6, 1.6, lo);
    // Tape marks for the actors.
    for (const [x, y, c] of [[0.24, 0.42, "#ffd35d"], [0.77, 0.5, "#6fd8d0"], [0.33, 0.78, "#ff7a6c"], [0.7, 0.82, "#ffd35d"]])
      b.at(w * x, h * y, 0.5, () => {
        b.rect(-13, -2.6, 26, 5.2, c);
        b.rect(-2.6, -13, 5.2, 26, c);
      });
  },
  carpet(b, w, h, [mid, hi, lo, thread]) {
    for (let y = 0, j = 0; y < h; y += 48, j++)
      for (let x = 0, i = 0; x < w; x += 48, i++) {
        const turned = (i + j) % 2;
        b.rect(x, y, 48, 48, turned ? mid : hi);
        for (let q = 5; q < 48; q += 6.4) b.line(turned ? `M${x + q} ${y + 2}v44` : `M${x + 2} ${y + q}h44`, (turned ? thread : lo) + "38", 1.5);
        b.line(`M${x} ${y + 48}v-48h48`, lo, 1.3);
      }
  },
  herringbone(b, w, h, [lo, mid, hi, gap]) {
    b.rect(0, 0, w, h, gap);
    const L = 48;
    const T = 16;
    b.ctx.save();
    b.ctx.rotate(Math.PI / 4);
    const reach = (w + h) * 0.75;
    for (let row = -Math.ceil(reach / T); row < reach / T; row++)
      for (let k = -2; k < reach / L + 2; k++) {
        // Each step pairs one board along with one across.
        const x = row * T + k * L * 2;
        const y = row * T;
        for (const [bx, by, bw, bh, c] of [[x, y, L, T, mid], [x + L, y + T - L, T, L, lo]]) {
          const shade = (row * 7 + k * 3) % 5 === 0 ? hi : c;
          b.rect(bx + 0.8, by + 0.8, bw - 1.6, bh - 1.6, shade);
          b.rect(bx + 0.8, by + 0.8, bw - 1.6, 1.3, hi);
        }
      }
    b.ctx.restore();
  },
};

function planks(b, w, h, [lo, mid, hi], deep, long) {
  b.rect(0, 0, w, h, mid);
  for (let y = 0, j = 0; y < h; y += deep, j++)
    for (let x = -((j * 67) % long); x < w; x += long) {
      const k = (j * 5 + Math.round(x / long) * 3) % 4;
      if (k === 0) b.rect(x, y, long, deep, hi + "38");
      if (k === 2) b.rect(x, y, long, deep, lo + "44");
      b.line(`M${x} ${y + deep}v${-deep}h${long}`, lo, 1.6);
      b.line(`M${x + 3} ${y + 2}h${long - 6}`, hi + "aa", 1.2);
      b.fill(`M${x + 16} ${y + deep * 0.5}q${long * 0.28} -5 ${long * 0.6} 0q-${long * 0.3} 3 -${long * 0.6} 0Z`, lo + "4d");
    }
}

export function placeFloor(b, w, h, { kind, tones }) {
  (floors[kind] ?? floors.planks)(b, w, h, tones);
}

// ── Rugs. The motif repeats on the cloth; the hem follows its outline. ──
const motifs = {
  stripe(b, w, h, [, hi]) {
    for (let y = 0; y < h; y += 24) {
      b.rect(0, y, w, 9, hi);
      b.rect(0, y + 14, w, 1.6, "#fff0cf70");
    }
  },
  waves(b, w, h, [lo, hi]) {
    for (let y = -6, j = 0; y < h + 30; y += 12, j++)
      for (let x = (j % 2) * 24; x < w + 24; x += 48) {
        b.dot(x, y + 12, 23.4, 23.4, lo);
        for (const r of [22.6, 15.6, 8.6]) b.oval(x, y + 12, r, r, null, hi, 2.2);
      }
  },
  medallion(b, w, h, [, hi], light) {
    for (let y = 0, j = 0; y < h + 48; y += 36, j++)
      for (let x = (j % 2) * 36; x < w + 40; x += 72)
        b.at(x, y, 0, () => {
          b.fill("M0 -23Q8 -10 23 0Q8 10 0 23Q-8 10 -23 0Q-8 -10 0 -23Z", hi);
          b.fill("M0 -9L9 0L0 9L-9 0Z", light);
          b.fill("M0 -5L5 0L0 5L-5 0Z", hi);
        });
  },
  tactile(b, w, h, [, hi]) {
    for (let y = 0; y < h; y += 48)
      for (let x = 0; x < w; x += 48) {
        if ((x + y) / 48 % 2) b.rect(x, y, 48, 48, hi);
        b.line(`M${x} ${y + 48}v-48h48`, "#33506c", 1.2);
      }
  },
  plus(b, w, h, [, hi]) {
    for (let y = 24, j = 0; y < h + 24; y += 32, j++)
      for (let x = (j % 2) * 32; x < w + 32; x += 64) b.fill(`M${x - 3.4} ${y - 10}h6.8v6.6h6.6v6.8h-6.6v6.6h-6.8v-6.6h-6.6v-6.8h6.6Z`, hi);
  },
  stars(b, w, h, [, hi], light) {
    for (let y = 0, j = 0; y < h + 40; y += 40, j++)
      for (let x = (j % 2) * 40; x < w + 40; x += 80) {
        b.dot(x, y, 19, 19, hi);
        b.fill(`M${x} ${y - 15}Q${x + 2} ${y - 2} ${x + 15} ${y}Q${x + 2} ${y + 2} ${x} ${y + 15}Q${x - 2} ${y + 2} ${x - 15} ${y}Q${x - 2} ${y - 2} ${x} ${y - 15}Z`, light);
        b.dot(x + 40, y, 2.6, 2.6, light);
      }
  },
  chevron(b, w, h, [, hi]) {
    for (let y = -30; y < h + 20; y += 30) {
      let d = `M-4 ${y}`;
      for (let x = 0; x < w; x += 48) d += `l24 15l24 -15`;
      b.line(d, hi, 9);
    }
  },
  persian(b, w, h, [lo, hi], light) {
    for (let y = 0, j = 0; y < h + 48; y += 48, j++)
      for (let x = (j % 2) * 48; x < w + 48; x += 96)
        b.at(x, y, 0, () => {
          b.fill("M0 -32Q11 -21 23 -23Q21 -11 32 0Q21 11 23 23Q11 21 0 32Q-11 21 -23 23Q-21 11 -32 0Q-21 -11 -23 -23Q-11 -21 0 -32Z", hi);
          b.fill("M0 -20Q7 -13 14 -14Q13 -7 20 0Q13 7 14 14Q7 13 0 20Q-7 13 -14 14Q-13 7 -20 0Q-13 -7 -14 -14Q-7 -13 0 -20Z", "#2a2a54");
          for (let i = 0; i < 4; i++) b.at(0, 0, (i * Math.PI) / 2, () => b.fill("M0 -3Q5 -9 0 -15Q-5 -9 0 -3Z", light));
          b.fill("M48 -7l7 7l-7 7l-7 -7Z", light);
          b.fill("M48 -3l3 3l-3 3l-3 -3Z", lo);
        });
  },
  plain(b, w, h, [, hi]) {
    for (let y = 0; y < h; y += 16) b.rect(0, y, w, 6, hi);
  },
};

export function placeRug(b, path, edge, w, h, { motif, tones, hem }) {
  const [dark, light] = hem;
  b.paint(path, tones[0], null);
  motifs[motif]?.(b, w, h, tones, light);
  if (motif === "tactile") {
    // Raised studs warn that the platform edge is close.
    b.line(edge, dark, 27);
    b.line(edge, light, 24);
    b.ctx.save();
    b.ctx.setLineDash([0.1, 7]);
    b.line(edge, dark, 17);
    b.line(edge, light, 8);
    b.ctx.restore();
    b.line(edge, "#33506c", 2.4);
    return;
  }
  b.line(edge, "#1d143355", 25);
  b.line(edge, light, 21);
  b.line(edge, dark, 17);
  b.ctx.save();
  b.ctx.setLineDash([5, 7]);
  b.line(edge, light, 9.5);
  b.ctx.restore();
  b.line(edge, dark, 6);
  b.line(edge, light, 3.6);
  b.line(edge, "#1d1433", 1.4);
}
