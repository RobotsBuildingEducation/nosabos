import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve('output/nahuatl-carousel');
const ASSETS = path.join(ROOT, 'assets');
const HTML_DIR = path.join(ROOT, 'html');
const SLIDES_DIR = path.join(ROOT, 'slides');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

fs.mkdirSync(HTML_DIR, { recursive: true });
fs.mkdirSync(SLIDES_DIR, { recursive: true });

function assetDataUri(filename) {
  const buf = fs.readFileSync(path.join(ASSETS, filename));
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

// Continuous horizontal golden codex horizon ribbon (y=1336 across all 10 slides)
function codexFooter({ index, total = 10, dark = false, label = '', isFirst = false, isLast = false }) {
  const strokeMain = dark ? 'rgba(224, 166, 62, 0.52)' : 'rgba(182, 122, 34, 0.45)';
  const strokeSoft = dark ? 'rgba(224, 166, 62, 0.20)' : 'rgba(150, 102, 42, 0.18)';
  const textCol = dark ? 'rgba(244, 235, 220, 0.72)' : 'rgba(66, 52, 42, 0.68)';
  const accentCol = dark ? '#E5AA42' : '#B6462B';
  const dotBg = dark ? 'rgba(244, 235, 220, 0.22)' : 'rgba(28, 23, 20, 0.16)';
  const dotActive = dark ? '#E5AA42' : '#B6462B';

  const progressDots = Array.from({ length: total }, (_, i) => {
    const active = i + 1 === index;
    const passed = i + 1 < index;
    const w = active ? 22 : 7;
    const bg = active ? dotActive : passed ? (dark ? 'rgba(229,170,66,0.55)' : 'rgba(182,70,43,0.45)') : dotBg;
    return `<span style="display:inline-block;width:${w}px;height:7px;border-radius:99px;background:${bg};"></span>`;
  }).join('');

  // Seamless continuous stepped-fret wave running edge-to-edge (0 to 1080)
  // Left entry at x=0, y=18; Right exit at x=1080, y=18
  const leftLine = isFirst
    ? `<circle cx="72" cy="18" r="4" fill="${accentCol}"/><line x1="76" y1="18" x2="1080" y2="18" stroke="${strokeMain}" stroke-width="1.5"/>`
    : isLast
    ? `<line x1="0" y1="18" x2="1004" y2="18" stroke="${strokeMain}" stroke-width="1.5"/><circle cx="1008" cy="18" r="4" fill="${accentCol}"/>`
    : `<line x1="0" y1="18" x2="1080" y2="18" stroke="${strokeMain}" stroke-width="1.5"/>`;

  // Stepped fret accent centered on the continuous line
  const fretPos = 140 + ((index - 1) / (total - 1)) * 800;

  return `
  <footer class="codex-footer ${dark ? 'dark' : ''}">
    <svg class="horizon-svg" viewBox="0 0 1080 36" width="1080" height="36" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="${isFirst ? 72 : 0}" y1="24" x2="${isLast ? 1008 : 1080}" y2="24" stroke="${strokeSoft}" stroke-width="1"/>
      ${leftLine}
      <g transform="translate(${fretPos.toFixed(1)}, 18)">
        <polygon points="-14,0 0,-11 14,0 0,11" fill="${dark ? '#151412' : '#F4EBDC'}" stroke="${accentCol}" stroke-width="1.8"/>
        <circle cx="0" cy="0" r="3.6" fill="${accentCol}"/>
      </g>
    </svg>
    <div class="footer-meta">
      <div class="footer-left" style="color:${textCol}">
        <span class="footer-num" style="color:${accentCol}">${String(index).padStart(2, '0')}</span>
        <span style="opacity:0.4">/</span>
        <span>${String(total).padStart(2, '0')}</span>
        ${label ? `<span class="footer-sep">·</span><span>${label}</span>` : ''}
      </div>
      <div class="footer-dots">${progressDots}</div>
      <div class="footer-right" style="color:${textCol}">
        ${
          isLast
            ? `<span style="color:${accentCol};letter-spacing:0.16em;">FIN · SAVE FOR LATER</span>`
            : `<span style="letter-spacing:0.16em;">${isFirst ? 'SWIPE TO UNFOLD' : 'NEXT RULE'}</span><span style="color:${accentCol};font-size:20px;margin-left:8px;">→</span>`
        }
      </div>
    </div>
  </footer>`;
}

// Corner stepped-fret filigree ornament for luxury codex framing
function cornerFrets(color = 'rgba(201,136,33,0.42)') {
  const one = `<svg width="46" height="46" viewBox="0 0 46 46" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M2 44V14H14V2H44" stroke="${color}" stroke-width="1.6"/>
    <path d="M9 44V21H21V9H44" stroke="${color}" stroke-width="1" opacity="0.55"/>
    <rect x="4" y="4" width="5" height="5" fill="${color}" opacity="0.7"/>
  </svg>`;
  return `
    <div class="corner tl">${one}</div>
    <div class="corner tr">${one}</div>
    <div class="corner bl">${one}</div>
    <div class="corner br">${one}</div>
  `;
}

// Shared CSS across all 10 slides
const SHARED_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');

  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1080px;
    height: 1440px;
    overflow: hidden;
    -webkit-font-smoothing: antialiased;
    text-rendering: geometricPrecision;
  }

  .slide {
    position: relative;
    width: 1080px;
    height: 1440px;
    background: #F4EBDC;
    color: #1C1714;
    font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
    overflow: hidden;
  }

  /* Subtle warm amate-paper vignette & texture for parchment slides */
  .slide.parchment::before {
    content: '';
    position: absolute;
    inset: 0;
    background:
      radial-gradient(ellipse 85% 75% at 50% 42%, rgba(255,252,244,0.45) 0%, rgba(244,235,220,0) 62%, rgba(188,162,126,0.22) 100%);
    pointer-events: none;
    z-index: 1;
  }

  .grain-overlay {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 2;
    opacity: 0.045;
  }

  .slide.obsidian {
    background: #151412;
    color: #F4EBDC;
  }

  /* Subtle inner manuscript rule frame */
  .frame-border {
    position: absolute;
    inset: 28px;
    border: 1px solid rgba(182, 132, 58, 0.24);
    pointer-events: none;
    z-index: 4;
  }
  .slide.obsidian .frame-border {
    border-color: rgba(224, 166, 62, 0.28);
  }

  .corner {
    position: absolute;
    width: 46px;
    height: 46px;
    pointer-events: none;
    z-index: 5;
  }
  .corner.tl { top: 20px; left: 20px; }
  .corner.tr { top: 20px; right: 20px; transform: scaleX(-1); }
  .corner.bl { bottom: 20px; left: 20px; transform: scaleY(-1); }
  .corner.br { bottom: 20px; right: 20px; transform: scale(-1); }

  /* Main interior layout */
  .content {
    position: relative;
    z-index: 6;
    width: 100%;
    height: 100%;
    padding: 66px 72px 136px 72px;
    display: flex;
    flex-direction: column;
  }

  /* Eyebrow header */
  .eyebrow-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 22px;
  }
  .eyebrow-left {
    display: flex;
    align-items: center;
    gap: 14px;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: #B6462B;
  }
  .eyebrow-rule {
    width: 34px;
    height: 2px;
    background: #C98821;
  }
  .eyebrow-right {
    font-family: 'Cormorant Garamond', Georgia, serif;
    font-size: 22px;
    font-weight: 600;
    font-style: italic;
    letter-spacing: 0.08em;
    color: #7A6756;
  }
  .slide.obsidian .eyebrow-left { color: #E5AA42; }
  .slide.obsidian .eyebrow-right { color: rgba(244, 235, 220, 0.62); }

  /* Headlines */
  .slide-title {
    font-family: 'Fraunces', Georgia, serif;
    font-size: 62px;
    font-weight: 600;
    line-height: 1.04;
    letter-spacing: -0.022em;
    color: #191411;
    margin-bottom: 18px;
  }
  .slide-title em {
    font-style: italic;
    color: #B6462B;
    font-weight: 600;
    padding-right: 0.1em;
  }
  .slide.obsidian .slide-title {
    color: #F6EFE2;
  }
  .slide.obsidian .slide-title em {
    color: #E5AA42;
  }

  .slide-def {
    font-size: 26px;
    line-height: 1.42;
    color: #4D3F35;
    max-width: 910px;
    font-weight: 400;
  }
  .slide-def strong {
    color: #1C1714;
    font-weight: 700;
  }
  .slide.obsidian .slide-def {
    color: rgba(244, 235, 220, 0.80);
  }
  .slide.obsidian .slide-def strong {
    color: #F9E3B4;
  }

  /* Gouache vignette art container — melts invisibly onto amate parchment */
  .art-stage {
    position: relative;
    width: 100%;
    flex: 1 1 auto;
    min-height: 360px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 8px 0 8px;
    overflow: hidden;
  }
  .art-stage img {
    display: block;
    mix-blend-mode: multiply;
    filter: brightness(1.06) contrast(1.06) saturate(1.04);
    -webkit-mask-image: radial-gradient(ellipse 46% 46% at 50% 50%, #000 72%, transparent 98%);
    mask-image: radial-gradient(ellipse 46% 46% at 50% 50%, #000 72%, transparent 98%);
  }

  .codex-divider {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 14px;
    margin: 2px 0 18px;
    opacity: 0.65;
  }
  .codex-divider span {
    width: 120px;
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(182, 122, 34, 0.7), transparent);
  }

  /* Linguistic cards & components */
  .diagram-zone {
    margin-top: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .card {
    background: rgba(255, 250, 241, 0.72);
    border: 1.5px solid rgba(145, 112, 72, 0.24);
    border-radius: 22px;
    padding: 24px 28px;
    box-shadow: 0 8px 26px rgba(56, 38, 22, 0.045);
  }
  .card.dark-card {
    background: rgba(255, 248, 236, 0.055);
    border: 1.5px solid rgba(229, 170, 66, 0.26);
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
  }
  .card.hero-card {
    background: linear-gradient(135deg, rgba(255,251,243,0.92) 0%, rgba(246,236,217,0.88) 100%);
    border: 1.8px solid rgba(182, 70, 43, 0.30);
    box-shadow: 0 14px 36px rgba(84, 48, 24, 0.08);
  }

  .lang-tag {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    padding: 6px 13px;
    border-radius: 99px;
  }
  .lang-tag.en { background: rgba(28, 23, 20, 0.07); color: #54473E; }
  .lang-tag.es { background: rgba(201, 136, 33, 0.14); color: #8A5A0F; }
  .lang-tag.nah { background: #B6462B; color: #FFF8EE; }
  .lang-tag.jade { background: #1B6B68; color: #FFF8EE; }
  .lang-tag.gold { background: rgba(229, 170, 66, 0.2); color: #F5CA73; border: 1px solid rgba(229, 170, 66, 0.45); }

  .nah-word {
    font-family: 'Fraunces', Georgia, serif;
    font-weight: 600;
    letter-spacing: -0.015em;
    color: #191411;
  }
  .gloss {
    font-family: 'Cormorant Garamond', Georgia, serif;
    font-style: italic;
    font-size: 27px;
    color: #6B5748;
  }

  /* Morpheme chips */
  .morph {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-family: 'JetBrains Mono', monospace;
    font-weight: 600;
    border-radius: 12px;
    padding: 6px 14px;
    line-height: 1.1;
  }
  .morph.terra { background: rgba(182, 70, 43, 0.13); color: #9F351C; border: 1.5px solid rgba(182, 70, 43, 0.36); }
  .morph.jade  { background: rgba(27, 107, 104, 0.13); color: #125653; border: 1.5px solid rgba(27, 107, 104, 0.38); }
  .morph.gold  { background: rgba(201, 136, 33, 0.16); color: #8B5709; border: 1.5px solid rgba(201, 136, 33, 0.45); }
  .morph.ink   { background: rgba(28, 23, 20, 0.08); color: #1C1714; border: 1.5px solid rgba(28, 23, 20, 0.22); }
  .morph.plum  { background: rgba(91, 61, 107, 0.13); color: #4E2F5E; border: 1.5px solid rgba(91, 61, 107, 0.35); }
  .morph.ghost { background: transparent; color: #A68D77; border: 1.8px dashed rgba(166, 141, 119, 0.55); text-decoration: line-through; }

  .join-dash {
    font-family: 'JetBrains Mono', monospace;
    color: #C98821;
    font-weight: 700;
    font-size: 28px;
    margin: 0 3px;
  }

  /* Footer */
  .codex-footer {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 118px;
    z-index: 8;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
  }
  .horizon-svg {
    display: block;
    width: 1080px;
    height: 36px;
  }
  .footer-meta {
    padding: 12px 72px 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }
  .footer-left { display: flex; align-items: center; gap: 9px; }
  .footer-sep { opacity: 0.4; }
  .footer-dots { display: flex; align-items: center; gap: 7px; }
  .footer-right { display: flex; align-items: center; }
`;

const GRAIN_SVG = `
<svg class="grain-overlay" xmlns="http://www.w3.org/2000/svg" width="1080" height="1440">
  <filter id="paperGrain">
    <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="3" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/>
  </filter>
  <rect width="1080" height="1440" filter="url(#paperGrain)"/>
</svg>`;

function wrapHtml(title, extraCss, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=1080, initial-scale=1.0">
<title>${title}</title>
<style>
${SHARED_CSS}
${extraCss}
</style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

// ============================================================
// SLIDE 01 — COVER
// ============================================================
function buildSlide01() {
  const coverUri = assetDataUri('01_cover.jpg');
  const css = `
    .cover-bg {
      position: absolute;
      inset: 0;
      width: 1080px;
      height: 1440px;
      object-fit: cover;
      object-position: center 54%;
      z-index: 1;
    }
    .cover-scrim {
      position: absolute;
      inset: 0;
      z-index: 2;
      background: linear-gradient(180deg,
        rgba(21,20,18,0.82) 0%,
        rgba(21,20,18,0.42) 26%,
        rgba(21,20,18,0.02) 48%,
        rgba(21,20,18,0.06) 72%,
        rgba(21,20,18,0.88) 92%,
        rgba(21,20,18,0.97) 100%);
    }
    .cover-content {
      position: relative;
      z-index: 6;
      width: 100%;
      height: 100%;
      padding: 66px 80px 140px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
    }
    .cover-kicker {
      display: inline-flex;
      align-items: center;
      gap: 16px;
      font-size: 18px;
      font-weight: 700;
      letter-spacing: 0.28em;
      text-transform: uppercase;
      color: #E5AA42;
      margin-bottom: 22px;
    }
    .cover-kicker .line {
      width: 44px;
      height: 1.5px;
      background: rgba(229, 170, 66, 0.55);
    }
    .cover-title {
      font-family: 'Fraunces', Georgia, serif;
      font-size: 104px;
      font-weight: 600;
      line-height: 0.95;
      letter-spacing: -0.025em;
      color: #FAF3E6;
      text-shadow: 0 12px 42px rgba(0, 0, 0, 0.65);
      margin-bottom: 18px;
    }
    .cover-title .accent {
      display: block;
      font-style: italic;
      color: #EBB44D;
      font-size: 114px;
      margin-top: 4px;
    }
    .cover-sub {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: 38px;
      font-weight: 500;
      font-style: italic;
      letter-spacing: 0.04em;
      color: rgba(247, 238, 222, 0.90);
      margin-bottom: 14px;
    }
    .cover-divider {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-top: 2px;
    }
    .cover-divider span {
      width: 72px;
      height: 1px;
      background: linear-gradient(90deg, transparent, rgba(229,170,66,0.7), transparent);
    }
    .cover-bottom-note {
      margin-top: auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
      padding-bottom: 18px;
    }
    .cover-pill {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      padding: 12px 26px;
      border-radius: 99px;
      border: 1px solid rgba(229, 170, 66, 0.42);
      background: rgba(21, 20, 18, 0.58);
      backdrop-filter: blur(8px);
      font-size: 19px;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #F4E7CE;
      font-weight: 600;
    }
    .cover-poetic {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: 30px;
      color: rgba(244, 235, 220, 0.78);
    }
  `;
  const body = `
  <div class="slide obsidian">
    <img class="cover-bg" src="${coverUri}" alt="Dawn over Anahuac"/>
    <div class="cover-scrim"></div>
    <div class="frame-border"></div>
    ${cornerFrets('rgba(229, 170, 66, 0.58)')}
    <div class="cover-content">
      <div class="cover-kicker">
        <span class="line"></span>
        <span>An Illustrated Codex</span>
        <span class="line"></span>
      </div>
      <h1 class="cover-title">
        Let’s Learn
        <span class="accent">Nahuatl</span>
      </h1>
      <p class="cover-sub">language and grammar rules</p>
      <div class="cover-divider">
        <span></span>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <polygon points="8,1 15,8 8,15 1,8" stroke="#E5AA42" stroke-width="1.5"/>
          <circle cx="8" cy="8" r="2.2" fill="#E5AA42"/>
        </svg>
        <span></span>
      </div>
      <div class="cover-bottom-note">
        <p class="cover-poetic">Nine living principles of an ancient &amp; living tongue</p>
        <div class="cover-pill">
          <span style="color:#E5AA42;">✦</span>
          <span>English · Spanish · Nahuatl</span>
          <span style="color:#E5AA42;">✦</span>
        </div>
      </div>
    </div>
    ${codexFooter({ index: 1, dark: true, label: 'PROLOGUE · DAWN', isFirst: true })}
  </div>`;
  return wrapHtml('Slide 01 — Cover', css, body);
}

// ============================================================
// SLIDE 02 — RULE 01: OMNIPREDICATIVITY
// ============================================================
function buildSlide02() {
  const artUri = assetDataUri('02_omnipredicativity.jpg');
  const css = `
    .art-stage img { height: 500px; width: auto; }
    .compare-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }
    .mini-card {
      background: rgba(255, 250, 241, 0.65);
      border: 1.5px solid rgba(145, 112, 72, 0.22);
      border-radius: 20px;
      padding: 20px 24px;
    }
    .mini-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
    }
    .word-count {
      font-size: 16px;
      font-weight: 600;
      color: #7D6958;
    }
    .pill-line {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-bottom: 10px;
    }
    .word-pill {
      font-size: 22px;
      font-weight: 600;
      padding: 6px 13px;
      border-radius: 10px;
      background: rgba(28, 23, 20, 0.065);
      color: #2B231E;
    }
    .word-pill.verb {
      background: rgba(182, 70, 43, 0.12);
      color: #9A341C;
      border: 1px dashed rgba(182, 70, 43, 0.45);
    }
    .mini-alt {
      font-size: 20px;
      color: #6B584B;
      margin-top: 6px;
    }
    .nah-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 18px;
      margin-top: 16px;
    }
    .fused-box {
      background: rgba(244, 235, 220, 0.72);
      border: 1.5px solid rgba(182, 70, 43, 0.22);
      border-radius: 16px;
      padding: 20px 22px;
      text-align: center;
    }
    .fused-formula {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-bottom: 10px;
    }
    .fused-formula .morph { font-size: 32px; padding: 8px 16px; }
    .fused-lit {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: 27px;
      color: #8B4229;
      font-weight: 600;
      margin-bottom: 4px;
    }
    .fused-eng {
      font-size: 20px;
      color: #5C4B3E;
      font-weight: 500;
    }
  `;
  const body = `
  <div class="slide parchment">
    ${GRAIN_SVG}
    <div class="frame-border"></div>
    ${cornerFrets()}
    <div class="content">
      <div class="eyebrow-row">
        <div class="eyebrow-left"><span class="eyebrow-rule"></span><span>Rule 01 · Omnipredicativity</span></div>
        <div class="eyebrow-right">I · Dawn Awakening</div>
      </div>
      <h1 class="slide-title">Everything Can Be a <em>Verb</em></h1>
      <p class="slide-def">Every noun and adjective already holds the meaning <strong>“to be”</strong> — attach a person prefix directly, with no helper verb like <em>am</em> or <em>are</em>.</p>

      <div class="art-stage">
        <img src="${artUri}" alt="Dawn awakening person holding golden sun-seed"/>
      </div>

      <div class="diagram-zone">
        <div class="compare-row">
          <div class="mini-card">
            <div class="mini-header">
              <span class="lang-tag en">English</span>
              <span class="word-count">3 words</span>
            </div>
            <div class="pill-line">
              <span class="word-pill">I</span>
              <span class="word-pill verb">am</span>
              <span class="word-pill">a person.</span>
            </div>
            <div class="mini-alt">You <strong style="color:#9A341C;">are</strong> good.</div>
          </div>

          <div class="mini-card">
            <div class="mini-header">
              <span class="lang-tag es">Spanish</span>
              <span class="word-count">2 words</span>
            </div>
            <div class="pill-line">
              <span class="word-pill verb">Soy</span>
              <span class="word-pill">persona.</span>
            </div>
            <div class="mini-alt"><strong style="color:#9A341C;">Eres</strong> bueno.</div>
          </div>
        </div>

        <div class="card hero-card">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span class="lang-tag nah">Nahuatl · 1 Fused Word</span>
            <span style="font-size:18px;font-weight:600;color:#7D5A36;letter-spacing:0.05em;">[Subject Prefix] – [Noun / Adj]</span>
          </div>
          <div class="nah-grid">
            <div class="fused-box">
              <div class="fused-formula">
                <span class="morph terra">Ni</span><span class="join-dash">–</span><span class="morph ink">tlakatl</span>
              </div>
              <div class="fused-lit">Lit: “I-person”</div>
              <div class="fused-eng">I am a person.</div>
            </div>
            <div class="fused-box">
              <div class="fused-formula">
                <span class="morph jade">Ti</span><span class="join-dash">–</span><span class="morph ink">kwalli</span>
              </div>
              <div class="fused-lit">Lit: “You-good”</div>
              <div class="fused-eng">You are good.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
    ${codexFooter({ index: 2, label: 'OMNIPREDICATIVITY' })}
  </div>`;
  return wrapHtml('Slide 02 — Omnipredicativity', css, body);
}

// ============================================================
// SLIDE 03 — RULE 02: POLYSYNTHESIS & THE VERBAL TEMPLATE
// ============================================================
function buildSlide03() {
  const artUri = assetDataUri('03_polysynthesis.jpg');
  const css = `
    .art-stage img { height: 470px; width: auto; }
    .strip-compare {
      display: grid;
      grid-template-columns: 1.25fr 1fr;
      gap: 16px;
    }
    .strip-box {
      background: rgba(255, 250, 241, 0.65);
      border: 1.5px solid rgba(145, 112, 72, 0.22);
      border-radius: 18px;
      padding: 18px 22px;
    }
    .strip-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 10px;
    }
    .strip-sentence {
      font-family: 'Fraunces', Georgia, serif;
      font-size: 27px;
      font-weight: 500;
      color: #241D18;
    }
    .loom-slots {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 10px;
      margin-top: 20px;
      position: relative;
    }
    .loom-slot {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      position: relative;
    }
    .slot-num {
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 0.12em;
      color: #9A816B;
      margin-bottom: 6px;
    }
    .slot-tile {
      width: 100%;
      padding: 16px 8px;
      border-radius: 14px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 32px;
      font-weight: 700;
      line-height: 1;
      margin-bottom: 12px;
    }
    .slot-tile.t1 { background: #B6462B; color: #FFF8EE; }
    .slot-tile.t2 { background: #1B6B68; color: #FFF8EE; }
    .slot-tile.t3 { background: #C98821; color: #FFF8EE; }
    .slot-tile.t4 { background: #1E1916; color: #F9E6C4; }
    .slot-tile.t5 { background: #5B3D6B; color: #FFF8EE; }
    .slot-role {
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #7D6857;
      margin-bottom: 4px;
    }
    .slot-meaning {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: 26px;
      font-weight: 600;
      color: #1F1916;
    }
    .assembled-bar {
      margin-top: 20px;
      padding-top: 18px;
      border-top: 1.5px solid rgba(182, 132, 58, 0.25);
      display: flex;
      align-items: baseline;
      justify-content: space-between;
    }
    .assembled-word {
      font-family: 'Fraunces', Georgia, serif;
      font-size: 44px;
      font-weight: 600;
      color: #191411;
      letter-spacing: -0.015em;
    }
    .assembled-trans {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: 30px;
      color: #8B4229;
      font-weight: 600;
    }
  `;
  const body = `
  <div class="slide parchment">
    ${GRAIN_SVG}
    <div class="frame-border"></div>
    ${cornerFrets()}
    <div class="content">
      <div class="eyebrow-row">
        <div class="eyebrow-left"><span class="eyebrow-rule"></span><span>Rule 02 · Polysynthesis</span></div>
        <div class="eyebrow-right">II · The Morning Path</div>
      </div>
      <h1 class="slide-title">One Word, <em>One Whole Sentence</em></h1>
      <p class="slide-def">Instead of spreading pronouns, tense, and direction across a sentence, Nahuatl snaps every piece of the action into <strong>one single word</strong> in strict left-to-right order.</p>

      <div class="art-stage">
        <img src="${artUri}" alt="Messenger walking stone path with five mosaic tiles"/>
      </div>

      <div class="diagram-zone">
        <div class="strip-compare">
          <div class="strip-box">
            <div class="strip-top">
              <span class="lang-tag en">English</span>
              <span style="font-size:16px;font-weight:600;color:#7D6958;">5 separate words</span>
            </div>
            <div class="strip-sentence">I · will · bring · it · here.</div>
          </div>
          <div class="strip-box">
            <div class="strip-top">
              <span class="lang-tag es">Spanish</span>
              <span style="font-size:16px;font-weight:600;color:#7D6958;">3 separate words</span>
            </div>
            <div class="strip-sentence">Lo · traer-é · acá.</div>
          </div>
        </div>

        <div class="card hero-card">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span class="lang-tag nah">Nahuatl · Strict 5-Slot Order</span>
            <span style="font-size:17px;font-weight:600;color:#7D5A36;">1 single polysynthetic word</span>
          </div>

          <div class="loom-slots">
            <div class="loom-slot">
              <div class="slot-num">SLOT 01</div>
              <div class="slot-tile t1">Ni-</div>
              <div class="slot-role">Subject</div>
              <div class="slot-meaning">I</div>
            </div>
            <div class="loom-slot">
              <div class="slot-num">SLOT 02</div>
              <div class="slot-tile t2">-k-</div>
              <div class="slot-role">Object</div>
              <div class="slot-meaning">it</div>
            </div>
            <div class="loom-slot">
              <div class="slot-num">SLOT 03</div>
              <div class="slot-tile t3">-wal-</div>
              <div class="slot-role">Direction</div>
              <div class="slot-meaning">hither</div>
            </div>
            <div class="loom-slot">
              <div class="slot-num">SLOT 04</div>
              <div class="slot-tile t4">-ika-</div>
              <div class="slot-role">Root</div>
              <div class="slot-meaning">bring</div>
            </div>
            <div class="loom-slot">
              <div class="slot-num">SLOT 05</div>
              <div class="slot-tile t5">-s</div>
              <div class="slot-role">Tense</div>
              <div class="slot-meaning">future</div>
            </div>
          </div>

          <div class="assembled-bar">
            <div class="assembled-word">Ni-k-wal-ika-s.</div>
            <div class="assembled-trans">“I will bring it here.”</div>
          </div>
        </div>
      </div>
    </div>
    ${codexFooter({ index: 3, label: 'THE VERBAL TEMPLATE' })}
  </div>`;
  return wrapHtml('Slide 03 — Polysynthesis', css, body);
}

// ============================================================
// SLIDE 04 — RULE 03: MANDATORY ARGUMENT SATURATION
// ============================================================
function buildSlide04() {
  const artUri = assetDataUri('04_saturation.jpg');
  const css = `
    .art-stage img { height: 575px; width: auto; }
    .socket-card {
      background: rgba(255, 250, 241, 0.80);
      border: 1.6px solid rgba(145, 112, 72, 0.25);
      border-radius: 22px;
      padding: 28px 30px;
      position: relative;
    }
    .socket-card.specific {
      background: linear-gradient(135deg, rgba(255,251,243,0.92) 0%, rgba(235,244,242,0.72) 100%);
      border-color: rgba(27, 107, 104, 0.34);
    }
    .socket-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
    }
    .scenario-title {
      font-size: 17px;
      font-weight: 700;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: #8A5A0F;
    }
    .socket-card.specific .scenario-title { color: #155B58; }
    .other-langs {
      display: flex;
      align-items: center;
      gap: 18px;
      font-size: 20px;
      color: #5E4E42;
    }
    .other-langs b { color: #1C1714; font-weight: 600; }
    .empty-badge {
      display: inline-block;
      font-size: 15px;
      padding: 2px 9px;
      border-radius: 6px;
      border: 1px dashed rgba(154, 120, 92, 0.55);
      color: #8A7360;
      margin-left: 5px;
    }
    .socket-main {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
    }
    .verb-plug {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .verb-plug .morph { font-size: 32px; padding: 9px 15px; }
    .plug-glow-gold {
      background: #C98821 !important;
      color: #FFFDF8 !important;
      border: 2px solid #9F6810 !important;
      box-shadow: 0 6px 18px rgba(201, 136, 33, 0.32);
    }
    .plug-glow-jade {
      background: #1B6B68 !important;
      color: #FFFDF8 !important;
      border: 2px solid #104947 !important;
      box-shadow: 0 6px 18px rgba(27, 107, 104, 0.30);
    }
    .noun-echo {
      font-family: 'Fraunces', Georgia, serif;
      font-size: 34px;
      font-weight: 600;
      color: #155B58;
      margin-left: 14px;
      padding-bottom: 3px;
      border-bottom: 2.5px solid rgba(27, 107, 104, 0.45);
    }
    .socket-gloss {
      text-align: right;
    }
    .socket-gloss .lit {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: 28px;
      font-weight: 600;
      color: #1F1916;
    }
    .socket-gloss .hint {
      font-size: 18px;
      color: #6B5748;
      margin-top: 2px;
    }
  `;
  const body = `
  <div class="slide parchment">
    ${GRAIN_SVG}
    <div class="frame-border"></div>
    ${cornerFrets()}
    <div class="content">
      <div class="eyebrow-row">
        <div class="eyebrow-left"><span class="eyebrow-rule"></span><span>Rule 03 · Argument Saturation</span></div>
        <div class="eyebrow-right">III · The Clay Hearth</div>
      </div>
      <h1 class="slide-title">No <em>Empty</em> Object Slots</h1>
      <p class="slide-def">Action verbs done to something cannot leave a blank object — you must plug in <strong>-tla-</strong> (<em>something</em>) or <strong>-k-</strong> (<em>it</em>) right inside the verb.</p>

      <div class="art-stage">
        <img src="${artUri}" alt="Clay comal and stacked corn tortillas tlaxkalli"/>
      </div>

      <div class="diagram-zone" style="gap:18px;">
        <!-- Unspecified object -->
        <div class="socket-card">
          <div class="socket-head">
            <span class="scenario-title">✦ Unspecified Object</span>
            <div class="other-langs">
              <span>EN <b>I eat.</b> <span class="empty-badge">blank</span></span>
              <span>ES <b>Como.</b> <span class="empty-badge">blank</span></span>
            </div>
          </div>
          <div class="socket-main">
            <div class="verb-plug">
              <span class="morph ink">Ni</span><span class="join-dash">–</span><span class="morph plug-glow-gold">tla</span><span class="join-dash">–</span><span class="morph ink">kwa.</span>
            </div>
            <div class="socket-gloss">
              <div class="lit">“I-something-eat”</div>
              <div class="hint">Slot filled with <strong>-tla-</strong> (in general)</div>
            </div>
          </div>
        </div>

        <!-- Specific object -->
        <div class="socket-card specific">
          <div class="socket-head">
            <span class="scenario-title">✦ Specific Object</span>
            <div class="other-langs">
              <span>EN <b>I eat the tortilla.</b></span>
              <span>ES <b>La como, la tortilla.</b></span>
            </div>
          </div>
          <div class="socket-main">
            <div class="verb-plug">
              <span class="morph ink">Ni</span><span class="join-dash">–</span><span class="morph plug-glow-jade">k</span><span class="join-dash">–</span><span class="morph ink">kwa</span>
              <span class="noun-echo">in tlaxkalli.</span>
            </div>
            <div class="socket-gloss">
              <div class="lit">“I-it-eat the tortilla”</div>
              <div class="hint"><strong>-k-</strong> points directly to <em>in tlaxkalli</em></div>
            </div>
          </div>
        </div>
      </div>
    </div>
    ${codexFooter({ index: 4, label: 'MANDATORY OBJECT SLOTS' })}
  </div>`;
  return wrapHtml('Slide 04 — Argument Saturation', css, body);
}

// ============================================================
// SLIDE 05 — RULE 04: NOUN STATE (ABSOLUTIVE VS. POSSESSED)
// ============================================================
function buildSlide05() {
  const artUri = assetDataUri('05_noun_state.jpg');
  const css = `
    .art-stage img {
      height: 510px;
      width: auto;
      -webkit-mask-image: radial-gradient(ellipse 42% 43% at 50% 47%, #000 72%, transparent 96%);
      mask-image: radial-gradient(ellipse 42% 43% at 50% 47%, #000 72%, transparent 96%);
    }
    .transform-card {
      background: rgba(255, 250, 241, 0.84);
      border: 1.6px solid rgba(145, 112, 72, 0.25);
      border-radius: 22px;
      padding: 24px 28px;
    }
    .transform-card.secondary {
      background: rgba(255, 250, 241, 0.68);
    }
    .tf-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
    }
    .tf-badge {
      font-size: 16px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #B6462B;
    }
    .tf-langs {
      font-size: 19px;
      color: #675447;
    }
    .tf-langs b { color: #1C1714; }
    .tf-equation {
      display: grid;
      grid-template-columns: 1fr 74px 1.15fr;
      align-items: center;
      gap: 10px;
    }
    .tf-side {
      background: rgba(244, 235, 220, 0.72);
      border: 1.4px solid rgba(145, 112, 72, 0.22);
      border-radius: 16px;
      padding: 16px 20px;
      text-align: center;
    }
    .tf-side.owned {
      background: linear-gradient(135deg, rgba(27,107,104,0.10), rgba(244,235,220,0.85));
      border-color: rgba(27, 107, 104, 0.35);
    }
    .tf-tag {
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #826E5D;
      margin-bottom: 8px;
    }
    .tf-side.owned .tf-tag { color: #155B58; }
    .tf-word {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .tf-word .morph { font-size: 30px; padding: 7px 14px; }
    .tf-note {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: 24px;
      color: #5D4B3E;
      margin-top: 8px;
    }
    .tf-arrow {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: #C98821;
      font-weight: 700;
      font-size: 30px;
    }
    .tf-arrow span.sub {
      font-size: 13px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #9A6414;
      margin-top: 3px;
      white-space: nowrap;
    }
  `;
  const body = `
  <div class="slide parchment">
    ${GRAIN_SVG}
    <div class="frame-border"></div>
    ${cornerFrets()}
    <div class="content">
      <div class="eyebrow-row">
        <div class="eyebrow-left"><span class="eyebrow-rule"></span><span>Rule 04 · Noun State</span></div>
        <div class="eyebrow-right">IV · The Sunlit House</div>
      </div>
      <h1 class="slide-title">Unowned vs. <em>Owned</em> Nouns</h1>
      <p class="slide-def">Unowned nouns wear an “unattached” ending (<strong>-tl</strong>, <strong>-tli</strong>, <strong>-li</strong>). Attach a possessive prefix to the front, and that ending drops from the back.</p>

      <div class="art-stage">
        <img src="${artUri}" alt="Sunlit Mesoamerican house kalli with agave and vines"/>
      </div>

      <div class="diagram-zone" style="gap:16px;">
        <!-- House example -->
        <div class="transform-card">
          <div class="tf-header">
            <span class="tf-badge">✦ Ending Drops When Owned</span>
            <span class="tf-langs">EN <b>a house → my house</b> · ES <b>una casa → mi casa</b></span>
          </div>
          <div class="tf-equation">
            <div class="tf-side">
              <div class="tf-tag">Unowned · Standalone</div>
              <div class="tf-word">
                <span class="morph ink">kal</span><span class="join-dash">–</span><span class="morph gold">-li</span>
              </div>
              <div class="tf-note">root + absolutive -li</div>
            </div>
            <div class="tf-arrow">
              <span>→</span>
              <span class="sub">-li drops</span>
            </div>
            <div class="tf-side owned">
              <div class="tf-tag">Owned · Attached</div>
              <div class="tf-word">
                <span class="morph jade">no-</span><span class="morph ink">kal</span><span class="morph ghost" style="font-size:22px;padding:4px 9px;margin-left:4px;">-li</span>
              </div>
              <div class="tf-note"><strong>no-kal</strong> · my house</div>
            </div>
          </div>
        </div>

        <!-- -tl stem shift -->
        <div class="transform-card secondary">
          <div class="tf-header">
            <span class="tf-badge" style="color:#155B58;">✦ -tl Stem Shift</span>
            <span class="tf-langs">EN <b>my person / husband</b> · ES <b>mi hombre / esposo</b></span>
          </div>
          <div class="tf-equation">
            <div class="tf-side">
              <div class="tf-tag">Unowned (-tl stem)</div>
              <div class="tf-word">
                <span class="morph ink">tlaka</span><span class="join-dash">–</span><span class="morph gold">-tl</span>
              </div>
            </div>
            <div class="tf-arrow">
              <span>→</span>
              <span class="sub">-tl → -w</span>
            </div>
            <div class="tf-side owned">
              <div class="tf-tag">Owned (+ possessive -w)</div>
              <div class="tf-word">
                <span class="morph jade">no-</span><span class="morph ink">tlaka</span><span class="morph terra">-w</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    ${codexFooter({ index: 5, label: 'ABSOLUTIVE VS. POSSESSED' })}
  </div>`;
  return wrapHtml('Slide 05 — Noun State', css, body);
}

// ============================================================
// SLIDE 06 — RULE 05: SPATIAL ORIENTATION
// ============================================================
function buildSlide06() {
  const artUri = assetDataUri('06_spatial.jpg');
  const css = `
    .art-stage img { height: 500px; width: auto; }
    .spatial-top {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }
    .sp-card {
      background: rgba(255, 250, 241, 0.82);
      border: 1.6px solid rgba(145, 112, 72, 0.24);
      border-radius: 22px;
      padding: 22px 24px;
    }
    .sp-kicker {
      font-size: 15px;
      font-weight: 700;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: #155B58;
      margin-bottom: 10px;
    }
    .sp-word-row {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 8px;
    }
    .sp-word-row .morph { font-size: 28px; padding: 7px 13px; }
    .sp-lit {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: 27px;
      font-weight: 600;
      color: #8B4229;
      margin-bottom: 8px;
    }
    .sp-equiv {
      font-size: 19px;
      color: #5C4B3E;
      line-height: 1.35;
    }
    .dir-card {
      background: linear-gradient(135deg, rgba(255,251,243,0.92), rgba(247,237,216,0.85));
      border: 1.6px solid rgba(201, 136, 33, 0.38);
      border-radius: 22px;
      padding: 22px 26px;
    }
    .dir-grid {
      display: grid;
      grid-template-columns: 1fr 48px 1fr;
      align-items: center;
      gap: 12px;
      margin-top: 12px;
    }
    .dir-box {
      background: rgba(255, 252, 246, 0.72);
      border: 1.3px solid rgba(145, 112, 72, 0.22);
      border-radius: 16px;
      padding: 16px 20px;
      text-align: center;
    }
    .dir-box .morph { font-size: 28px; padding: 6px 12px; }
    .dir-meaning {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: 25px;
      color: #8B4229;
      font-weight: 600;
      margin-top: 6px;
    }
    .dir-trans {
      font-size: 19px;
      color: #5A493D;
      margin-top: 2px;
    }
    .compass-mid {
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28px;
      color: #C98821;
    }
  `;
  const body = `
  <div class="slide parchment">
    ${GRAIN_SVG}
    <div class="frame-border"></div>
    ${cornerFrets()}
    <div class="content">
      <div class="eyebrow-row">
        <div class="eyebrow-left"><span class="eyebrow-rule"></span><span>Rule 05 · Spatial Orientation</span></div>
        <div class="eyebrow-right">V · The Courtyard</div>
      </div>
      <h1 class="slide-title">Space Built Into <em>Nouns &amp; Verbs</em></h1>
      <p class="slide-def">Instead of standalone prepositions (<em>in, on, with</em>), Nahuatl attaches possessive prefixes to spatial roots — or builds movement direction directly into the verb.</p>

      <div class="art-stage">
        <img src="${artUri}" alt="Mesoamerican courtyard with two companions and birds flying opposite directions"/>
      </div>

      <div class="diagram-zone" style="gap:16px;">
        <div class="spatial-top">
          <div class="sp-card">
            <div class="sp-kicker">✦ Location · “On / In”</div>
            <div class="sp-word-row">
              <span class="morph jade">i-</span><span class="morph ink">pan</span><span class="nah-word" style="font-size:32px;margin-left:6px;">kalli</span>
            </div>
            <div class="sp-lit">Lit: “its-surface house”</div>
            <div class="sp-equiv">EN <strong>on / in the house</strong> · ES <strong>en la casa</strong></div>
          </div>

          <div class="sp-card">
            <div class="sp-kicker" style="color:#B6462B;">✦ Accompaniment · “With”</div>
            <div class="sp-word-row">
              <span class="morph terra">no-</span><span class="morph ink">wan</span>
            </div>
            <div class="sp-lit">Lit: “my-company”</div>
            <div class="sp-equiv">EN <strong>with me</strong> · ES <strong>conmigo</strong></div>
          </div>
        </div>

        <div class="dir-card">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span class="sp-kicker" style="color:#9A620E;margin:0;">✦ Built-In Movement Direction</span>
            <span style="font-size:17px;color:#786352;font-weight:600;">Away vs. Toward Speaker</span>
          </div>
          <div class="dir-grid">
            <div class="dir-box">
              <div><span class="morph terra">on-</span><span class="morph ink">yawi</span></div>
              <div class="dir-meaning">thither-go</div>
              <div class="dir-trans">Go there · <em>Ve allá</em></div>
            </div>
            <div class="compass-mid">⟷</div>
            <div class="dir-box">
              <div><span class="morph jade">wal-</span><span class="morph ink">la</span></div>
              <div class="dir-meaning">hither-come</div>
              <div class="dir-trans">Come here · <em>Ven acá</em></div>
            </div>
          </div>
        </div>
      </div>
    </div>
    ${codexFooter({ index: 6, label: 'RELATIONAL NOUNS & DIRECTIONALS' })}
  </div>`;
  return wrapHtml('Slide 06 — Spatial Orientation', css, body);
}

// ============================================================
// SLIDE 07 — RULE 06: ASPECT & STEM-CLASS MORPHOLOGY
// ============================================================
function buildSlide07() {
  const artUri = assetDataUri('07_aspect.jpg');
  const css = `
    .art-stage img { height: 500px; width: auto; }
    .stem-list {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .stem-row {
      background: rgba(255, 250, 241, 0.80);
      border: 1.5px solid rgba(145, 112, 72, 0.24);
      border-radius: 20px;
      padding: 20px 26px;
      display: grid;
      grid-template-columns: 1.15fr 1.35fr;
      align-items: center;
      gap: 18px;
    }
    .stem-row.highlight {
      background: linear-gradient(135deg, rgba(255,251,243,0.94), rgba(241,234,244,0.72));
      border-color: rgba(91, 61, 107, 0.34);
    }
    .stem-row.glottal {
      background: linear-gradient(135deg, rgba(255,251,243,0.94), rgba(248,238,220,0.85));
      border-color: rgba(182, 70, 43, 0.32);
    }
    .stem-meta-tag {
      font-size: 15px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #155B58;
      margin-bottom: 6px;
    }
    .stem-row.highlight .stem-meta-tag { color: #5B3D6B; }
    .stem-row.glottal .stem-meta-tag { color: #B6462B; }
    .stem-trans {
      font-size: 22px;
      color: #3D3129;
      font-weight: 600;
    }
    .stem-trans em {
      font-weight: 400;
      color: #705D4E;
    }
    .stem-right {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }
    .stem-word {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-bottom: 6px;
    }
    .stem-word .morph { font-size: 31px; padding: 7px 14px; }
    .stem-explain {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: 24px;
      color: #6B5748;
      font-weight: 600;
    }
  `;
  const body = `
  <div class="slide parchment">
    ${GRAIN_SVG}
    <div class="frame-border"></div>
    ${cornerFrets()}
    <div class="content">
      <div class="eyebrow-row">
        <div class="eyebrow-left"><span class="eyebrow-rule"></span><span>Rule 06 · Aspect &amp; Stem Classes</span></div>
        <div class="eyebrow-right">VI · Moonrise Over Lake</div>
      </div>
      <h1 class="slide-title">Completion <em>Reshapes</em> the Root</h1>
      <p class="slide-def">Rather than adding one uniform past ending like <em>-ed</em>, Nahuatl verbs split into four groups based on how the root itself shrinks or shifts when finished.</p>

      <div class="art-stage">
        <img src="${artUri}" alt="Crescent moon over lake reeds and sleeping figure on petate mat"/>
      </div>

      <div class="diagram-zone">
        <div class="stem-list">
          <div class="stem-row">
            <div>
              <div class="stem-meta-tag">✦ Ongoing · Imperfective</div>
              <div class="stem-trans">I sleep <em>· Duermo</em></div>
            </div>
            <div class="stem-right">
              <div class="stem-word">
                <span class="morph ink">Ni-</span><span class="morph jade">kochi</span>
              </div>
              <div class="stem-explain">Full vowel stem preserved</div>
            </div>
          </div>

          <div class="stem-row highlight">
            <div>
              <div class="stem-meta-tag">✦ Completed · Class 2</div>
              <div class="stem-trans">I slept <em>· Dorm-í</em></div>
            </div>
            <div class="stem-right">
              <div class="stem-word">
                <span class="morph ink">Ni-</span><span class="morph plum">koch</span><span class="morph ghost" style="font-size:24px;padding:5px 10px;">-i</span>
              </div>
              <div class="stem-explain">Drops final vowel <strong>-i</strong></div>
            </div>
          </div>

          <div class="stem-row glottal">
            <div>
              <div class="stem-meta-tag">✦ Completed · Class 1</div>
              <div class="stem-trans">I ate <em>· Com-í</em></div>
            </div>
            <div class="stem-right">
              <div class="stem-word">
                <span class="morph ink">Ni-tla-</span><span class="morph ink">kwa</span><span class="morph terra">-j</span>
              </div>
              <div class="stem-explain">Keeps vowel + adds glottal <strong>-j</strong></div>
            </div>
          </div>
        </div>
      </div>
    </div>
    ${codexFooter({ index: 7, label: 'ASPECT & STEM MORPHOLOGY' })}
  </div>`;
  return wrapHtml('Slide 07 — Aspect & Stem Classes', css, body);
}

// ============================================================
// SLIDE 08 — RULE 07: NOUN INCORPORATION & COMPOUNDING
// ============================================================
function buildSlide08() {
  const artUri = assetDataUri('08_incorporation.jpg');
  const css = `
    .art-stage img { height: 560px; width: auto; }
    .fusion-card {
      background: rgba(255, 250, 241, 0.84);
      border: 1.6px solid rgba(145, 112, 72, 0.25);
      border-radius: 22px;
      padding: 28px 30px;
    }
    .fusion-card.garden {
      background: linear-gradient(135deg, rgba(255,251,243,0.92), rgba(235,244,242,0.72));
      border-color: rgba(27, 107, 104, 0.34);
    }
    .fc-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
    }
    .fc-kicker {
      font-size: 16px;
      font-weight: 700;
      letter-spacing: 0.15em;
      text-transform: uppercase;
      color: #B6462B;
    }
    .fusion-card.garden .fc-kicker { color: #155B58; }
    .fc-compare {
      font-size: 19px;
      color: #635144;
    }
    .fc-compare b { color: #1C1714; }
    .fc-main {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .fc-word {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .fc-word .morph { font-size: 31px; padding: 8px 14px; }
    .fc-gloss {
      text-align: right;
    }
    .fc-gloss .lit {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: 28px;
      font-weight: 600;
      color: #1F1916;
    }
    .fc-gloss .sub {
      font-size: 18px;
      color: #6B5748;
      margin-top: 2px;
    }
  `;
  const body = `
  <div class="slide parchment">
    ${GRAIN_SVG}
    <div class="frame-border"></div>
    ${cornerFrets()}
    <div class="content">
      <div class="eyebrow-row">
        <div class="eyebrow-left"><span class="eyebrow-rule"></span><span>Rule 07 · Incorporation &amp; Compounding</span></div>
        <div class="eyebrow-right">VII · The Flower House</div>
      </div>
      <h1 class="slide-title">Fusing Words Into <em>New Worlds</em></h1>
      <p class="slide-def">Slip a noun inside a verb (dropping its ending) to express a general activity — or glue two nouns together into a single poetic concept.</p>

      <div class="art-stage">
        <img src="${artUri}" alt="Botanical flower pavilion xochi-kalli with marigolds and jade hummingbird"/>
      </div>

      <div class="diagram-zone" style="gap:18px;">
        <!-- Verb + Noun -->
        <div class="fusion-card">
          <div class="fc-top">
            <span class="fc-kicker">✦ Noun Inside Verb</span>
            <span class="fc-compare">EN <b>I seek flowers.</b> · ES <b>Busco flores.</b></span>
          </div>
          <div class="fc-main">
            <div class="fc-word">
              <span class="morph ink">Ni</span><span class="join-dash">–</span><span class="morph gold">xochi</span><span class="join-dash">–</span><span class="morph terra">temowa.</span>
            </div>
            <div class="fc-gloss">
              <div class="lit">“I flower-seek”</div>
              <div class="sub"><em>xochitl</em> drops <strong>-tl</strong> → general activity</div>
            </div>
          </div>
        </div>

        <!-- Noun + Noun -->
        <div class="fusion-card garden">
          <div class="fc-top">
            <span class="fc-kicker">✦ Noun + Noun Compound</span>
            <span class="fc-compare">EN <b>house of flowers</b> · ES <b>casa de flores</b></span>
          </div>
          <div class="fc-main">
            <div class="fc-word">
              <span class="morph gold">xochi</span><span class="join-dash">–</span><span class="morph jade">kalli</span>
            </div>
            <div class="fc-gloss">
              <div class="lit">“flower-house” (greenhouse)</div>
              <div class="sub">Modifier <strong>xochi-</strong> + Head <strong>kalli</strong></div>
            </div>
          </div>
        </div>
      </div>
    </div>
    ${codexFooter({ index: 8, label: 'NOUN INCORPORATION & COMPOUNDING' })}
  </div>`;
  return wrapHtml('Slide 08 — Incorporation & Compounding', css, body);
}

// ============================================================
// SLIDE 09 — RULE 08: CLAUSE CHAINING & THE PARTICLE "IN"
// ============================================================
function buildSlide09() {
  const artUri = assetDataUri('09_clause_chaining.jpg');
  const css = `
    .art-stage img { height: 565px; width: auto; }
    .in-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: #C98821;
      color: #FFFDF8;
      font-family: 'Fraunces', Georgia, serif;
      font-style: italic;
      font-weight: 700;
      font-size: 34px;
      padding: 4px 18px 6px;
      border-radius: 12px;
      box-shadow: 0 6px 18px rgba(201, 136, 33, 0.30);
    }
    .clause-card {
      background: rgba(255, 250, 241, 0.84);
      border: 1.6px solid rgba(201, 136, 33, 0.32);
      border-radius: 22px;
      padding: 28px 30px;
    }
    .clause-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
    }
    .clause-type {
      font-size: 16px;
      font-weight: 700;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: #9A620E;
    }
    .clause-equiv {
      font-size: 19px;
      color: #5E4D40;
    }
    .clause-equiv b { color: #1C1714; }
    .clause-flow {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .clause-phrase {
      display: inline-flex;
      align-items: center;
      gap: 12px;
    }
    .clause-token {
      font-family: 'Fraunces', Georgia, serif;
      font-size: 38px;
      font-weight: 600;
      color: #191411;
    }
    .clause-gloss {
      text-align: right;
    }
    .clause-gloss .lit {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: 28px;
      font-weight: 600;
      color: #8B4229;
    }
    .clause-gloss .sub {
      font-size: 18px;
      color: #6B5748;
      margin-top: 2px;
    }
  `;
  const body = `
  <div class="slide parchment">
    ${GRAIN_SVG}
    <div class="frame-border"></div>
    ${cornerFrets()}
    <div class="content">
      <div class="eyebrow-row">
        <div class="eyebrow-left"><span class="eyebrow-rule"></span><span>Rule 08 · Clause Chaining</span></div>
        <div class="eyebrow-right">VIII · The Golden Thread</div>
      </div>
      <h1 class="slide-title">One Tiny Word <em>Links Whole Ideas</em></h1>
      <p class="slide-def">Instead of words like <em>who, which,</em> or <em>that</em>, Nahuatl places the particle <strong>in</strong> before a verb to turn an entire action into a noun phrase or description.</p>

      <div class="art-stage">
        <img src="${artUri}" alt="Golden infinity thread linking person with flower and bowl of tortillas"/>
      </div>

      <div class="diagram-zone" style="gap:18px;">
        <!-- Relative Clause -->
        <div class="clause-card">
          <div class="clause-head">
            <span class="clause-type">✦ Relative Clause</span>
            <span class="clause-equiv">EN <b>the person who eats</b> · ES <b>la persona que come</b></span>
          </div>
          <div class="clause-flow">
            <div class="clause-phrase">
              <span class="in-badge">in</span>
              <span class="clause-token">tlakatl</span>
              <span class="in-badge">in</span>
              <span class="clause-token">tlakwa</span>
            </div>
            <div class="clause-gloss">
              <div class="lit">“the person, the-one eats”</div>
              <div class="sub">No <em>who</em> or <em>que</em> needed</div>
            </div>
          </div>
        </div>

        <!-- Headless Clause -->
        <div class="clause-card">
          <div class="clause-head">
            <span class="clause-type" style="color:#155B58;">✦ Headless Clause</span>
            <span class="clause-equiv">EN <b>what I eat</b> · ES <b>lo que como</b></span>
          </div>
          <div class="clause-flow">
            <div class="clause-phrase">
              <span class="in-badge" style="background:#1B6B68;box-shadow:0 6px 18px rgba(27,107,104,0.28);">in</span>
              <span class="clause-token">nikkwa</span>
            </div>
            <div class="clause-gloss">
              <div class="lit">“the-thing I-eat-it”</div>
              <div class="sub"><strong>in</strong> turns the whole verb into a noun</div>
            </div>
          </div>
        </div>
      </div>
    </div>
    ${codexFooter({ index: 9, label: 'THE PARTICLE IN' })}
  </div>`;
  return wrapHtml('Slide 09 — Clause Chaining', css, body);
}

// ============================================================
// SLIDE 10 — RULE 09: REVERENTIAL SYSTEM (OBSIDIAN TWILIGHT FINALE)
// ============================================================
function buildSlide10() {
  const css = `
    .twilight-glow {
      position: absolute;
      inset: 0;
      background:
        radial-gradient(ellipse 68% 42% at 50% 42%, rgba(214, 134, 46, 0.22) 0%, rgba(182, 70, 43, 0.08) 42%, rgba(21, 20, 18, 0) 76%),
        radial-gradient(ellipse 90% 45% at 50% 100%, rgba(27, 107, 104, 0.14) 0%, rgba(21, 20, 18, 0) 70%);
      pointer-events: none;
      z-index: 1;
    }
    .ceremonial-stage {
      position: relative;
      flex: 1 1 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 4px 0 8px;
    }
    .ceremonial-stage svg {
      width: 860px;
      height: auto;
    }
    .rev-card {
      background: rgba(255, 246, 232, 0.055);
      border: 1.5px solid rgba(229, 170, 66, 0.28);
      border-radius: 22px;
      padding: 22px 28px;
      backdrop-filter: blur(6px);
    }
    .rev-card.verb-rev {
      background: linear-gradient(135deg, rgba(229,170,66,0.11), rgba(182,70,43,0.08));
      border-color: rgba(229, 170, 66, 0.45);
    }
    .rev-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
    }
    .rev-kicker {
      font-size: 16px;
      font-weight: 700;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: #E5AA42;
    }
    .rev-sub {
      font-size: 18px;
      color: rgba(244, 235, 220, 0.65);
    }
    .rev-row {
      display: grid;
      grid-template-columns: 0.85fr 54px 1.35fr;
      align-items: center;
      gap: 10px;
    }
    .rev-plain {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(244, 235, 220, 0.14);
      border-radius: 16px;
      padding: 15px 18px;
      text-align: center;
    }
    .rev-elevated {
      background: rgba(229, 170, 66, 0.12);
      border: 1.5px solid rgba(229, 170, 66, 0.48);
      border-radius: 16px;
      padding: 15px 18px;
      text-align: center;
    }
    .rev-label {
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.15em;
      text-transform: uppercase;
      color: rgba(244, 235, 220, 0.55);
      margin-bottom: 6px;
    }
    .rev-elevated .rev-label { color: #F2C46D; }
    .rev-w {
      font-family: 'Fraunces', Georgia, serif;
      font-size: 32px;
      font-weight: 600;
      color: #FAF3E6;
      letter-spacing: -0.01em;
    }
    .rev-w .gold-hl {
      color: #F6C564;
      background: rgba(229, 170, 66, 0.18);
      padding: 1px 7px;
      margin: 0 2px;
      border-radius: 8px;
      border: 1px solid rgba(229, 170, 66, 0.42);
    }
    .rev-w .jade-hl {
      color: #7ADAD4;
      background: rgba(43, 138, 133, 0.22);
      padding: 1px 7px;
      margin: 0 2px;
      border-radius: 8px;
      border: 1px solid rgba(92, 198, 192, 0.42);
    }
    .rev-meaning {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: 24px;
      color: rgba(244, 235, 220, 0.78);
      margin-top: 6px;
    }
    .rev-elevated .rev-meaning { color: #F9E5BE; }
    .rev-arrow {
      text-align: center;
      color: #E5AA42;
      font-size: 28px;
      font-weight: 700;
    }
    .closing-whisper {
      text-align: center;
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: 27px;
      color: rgba(244, 224, 184, 0.80);
      margin-top: 6px;
    }
  `;

  // Museum-grade bespoke gold-foil ceremonial marigold & copal hearth SVG emblem
  const marigoldEmblem = `
  <svg width="780" height="350" viewBox="0 0 780 350" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="hearthGlow" cx="50%" cy="55%" r="48%">
        <stop offset="0%" stop-color="#E8A63C" stop-opacity="0.34"/>
        <stop offset="55%" stop-color="#B6462B" stop-opacity="0.10"/>
        <stop offset="100%" stop-color="#151412" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="goldLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#FCE2A6"/>
        <stop offset="50%" stop-color="#DF9E34"/>
        <stop offset="100%" stop-color="#B56E1A"/>
      </linearGradient>
      <linearGradient id="jadeLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#6CD1CB"/>
        <stop offset="100%" stop-color="#1B6B68"/>
      </linearGradient>
    </defs>

    <!-- Soft candlelight halo -->
    <ellipse cx="390" cy="185" rx="320" ry="155" fill="url(#hearthGlow)"/>

    <!-- Subtle starfield -->
    <g fill="#F6D07C" opacity="0.72">
      <path d="M135 66 L138 74 L146 77 L138 80 L135 88 L132 80 L124 77 L132 74 Z"/>
      <path d="M645 66 L648 74 L656 77 L648 80 L645 88 L642 80 L634 77 L642 74 Z"/>
      <circle cx="195" cy="118" r="2.2" opacity="0.6"/>
      <circle cx="585" cy="118" r="2.2" opacity="0.6"/>
      <circle cx="96" cy="145" r="1.8" opacity="0.45"/>
      <circle cx="684" cy="145" r="1.8" opacity="0.45"/>
      <circle cx="240" cy="48" r="2" opacity="0.5"/>
      <circle cx="540" cy="48" r="2" opacity="0.5"/>
    </g>

    <!-- Delicate rising copal incense curls -->
    <path d="M390 128 C374 96, 408 76, 386 44 C378 32, 392 22, 390 14" stroke="url(#goldLeaf)" stroke-width="1.6" stroke-linecap="round" opacity="0.58"/>
    <path d="M366 138 C346 110, 368 86, 350 60" stroke="url(#goldLeaf)" stroke-width="1.2" stroke-linecap="round" opacity="0.38"/>
    <path d="M414 138 C434 110, 412 86, 430 60" stroke="url(#goldLeaf)" stroke-width="1.2" stroke-linecap="round" opacity="0.38"/>

    <!-- Concentric ceremonial codex rings -->
    <circle cx="390" cy="186" r="118" stroke="url(#goldLeaf)" stroke-width="1.2" stroke-dasharray="4 6" opacity="0.55"/>
    <circle cx="390" cy="186" r="96" stroke="url(#goldLeaf)" stroke-width="1.6" opacity="0.72"/>

    <!-- Radiating marigold petals (16 layered gold & terracotta petals) -->
    <g transform="translate(390, 186)">
      ${Array.from({ length: 16 }, (_, i) => {
        const deg = i * 22.5;
        const isEven = i % 2 === 0;
        return `<g transform="rotate(${deg})">
          <path d="M0,-30 C12,-54 14,-74 0,-88 C-14,-74 -12,-54 0,-30 Z"
            fill="${isEven ? 'rgba(229,170,66,0.22)' : 'rgba(182,70,43,0.26)'}"
            stroke="${isEven ? '#EBB44D' : '#D46848'}" stroke-width="1.5"/>
        </g>`;
      }).join('')}

      <!-- Inner jade-and-gold rosette -->
      ${Array.from({ length: 8 }, (_, i) => {
        const deg = i * 45 + 22.5;
        return `<g transform="rotate(${deg})">
          <path d="M0,-14 C9,-28 9,-42 0,-52 C-9,-42 -9,-28 0,-14 Z"
            fill="rgba(43,138,133,0.34)" stroke="#62C6BE" stroke-width="1.3"/>
        </g>`;
      }).join('')}

      <!-- Radiant sun-heart center -->
      <circle cx="0" cy="0" r="24" fill="#1B1714" stroke="url(#goldLeaf)" stroke-width="2.2"/>
      <circle cx="0" cy="0" r="14" fill="url(#goldLeaf)" opacity="0.92"/>
      <circle cx="0" cy="0" r="5" fill="#151412"/>
    </g>

    <!-- Symmetrical stepped-fret flanking wings (echoing Slide 1) -->
    <g stroke="url(#goldLeaf)" stroke-width="1.6" fill="none" opacity="0.78">
      <!-- Left wing -->
      <path d="M250 186 H178 V170 H148 V202 H112 V186 H64"/>
      <circle cx="64" cy="186" r="4" fill="#E5AA42"/>
      <path d="M236 164 C204 152, 178 150, 152 158" stroke="url(#jadeLeaf)" stroke-width="1.4" opacity="0.8"/>
      <path d="M236 208 C204 220, 178 222, 152 214" stroke="url(#jadeLeaf)" stroke-width="1.4" opacity="0.8"/>

      <!-- Right wing -->
      <path d="M530 186 H602 V170 H632 V202 H668 V186 H716"/>
      <circle cx="716" cy="186" r="4" fill="#E5AA42"/>
      <path d="M544 164 C576 152, 602 150, 628 158" stroke="url(#jadeLeaf)" stroke-width="1.4" opacity="0.8"/>
      <path d="M544 208 C576 220, 602 222, 628 214" stroke="url(#jadeLeaf)" stroke-width="1.4" opacity="0.8"/>
    </g>

    <!-- Delicate ceremonial vessel base line -->
    <path d="M312 316 Q390 336 468 316" stroke="url(#goldLeaf)" stroke-width="1.6" opacity="0.65"/>
    <circle cx="390" cy="326" r="3.5" fill="#E5AA42"/>
  </svg>`;

  const body = `
  <div class="slide obsidian">
    <div class="twilight-glow"></div>
    <div class="frame-border"></div>
    ${cornerFrets('rgba(229, 170, 66, 0.55)')}
    <div class="content">
      <div class="eyebrow-row">
        <div class="eyebrow-left"><span class="eyebrow-rule"></span><span>Rule 09 · The Reverential System</span></div>
        <div class="eyebrow-right">IX · Twilight Hearth</div>
      </div>
      <h1 class="slide-title">Respect Built Into <em>Grammar</em></h1>
      <p class="slide-def">Respect isn’t just polite vocabulary — it is woven into noun endings (<strong>-tsin</strong>) and layered verb wrappers that make an action gentle and deferential.</p>

      <div class="ceremonial-stage">
        ${marigoldEmblem}
      </div>

      <div class="diagram-zone" style="gap:16px;">
        <!-- Noun elevation -->
        <div class="rev-card">
          <div class="rev-head">
            <span class="rev-kicker">✦ Reverential Noun · -tsin</span>
            <span class="rev-sub">mother → dear mother · madre → madrecita</span>
          </div>
          <div class="rev-row">
            <div class="rev-plain">
              <div class="rev-label">Plain</div>
              <div class="rev-w">nantli</div>
              <div class="rev-meaning">mother · madre</div>
            </div>
            <div class="rev-arrow">→</div>
            <div class="rev-elevated">
              <div class="rev-label">Respectful · Endearing</div>
              <div class="rev-w">nan<span class="gold-hl">-tsin</span></div>
              <div class="rev-meaning">dear mother · madrecita</div>
            </div>
          </div>
        </div>

        <!-- Verb elevation -->
        <div class="rev-card verb-rev">
          <div class="rev-head">
            <span class="rev-kicker">✦ Reverential Verb Wrapper</span>
            <span class="rev-sub">you eat (comes) → respectfully (usted come)</span>
          </div>
          <div class="rev-row">
            <div class="rev-plain">
              <div class="rev-label">Plain</div>
              <div class="rev-w" style="font-size:29px;">ti-tla-kwa</div>
              <div class="rev-meaning">you eat · comes</div>
            </div>
            <div class="rev-arrow">→</div>
            <div class="rev-elevated">
              <div class="rev-label">Deferential · Indirect</div>
              <div class="rev-w" style="font-size:29px;">ti-<span class="jade-hl">mo</span>-tla-kwa<span class="gold-hl">-ltia</span></div>
              <div class="rev-meaning">Lit: “you cause yourself to eat”</div>
            </div>
          </div>
        </div>

        <p class="closing-whisper">In Nahuatl, every word is an architecture of relation, movement, and grace.</p>
      </div>
    </div>
    ${codexFooter({ index: 10, dark: true, label: 'REVERENTIAL DEIXIS · EPILOGUE', isLast: true })}
  </div>`;
  return wrapHtml('Slide 10 — Reverential System', css, body);
}

// ============================================================
// BUILD & RENDER ALL 10 SLIDES AT EXACT 1080x1440
// ============================================================
const slides = [
  { name: '01_cover', build: buildSlide01 },
  { name: '02_omnipredicativity', build: buildSlide02 },
  { name: '03_polysynthesis', build: buildSlide03 },
  { name: '04_argument_saturation', build: buildSlide04 },
  { name: '05_noun_state', build: buildSlide05 },
  { name: '06_spatial_orientation', build: buildSlide06 },
  { name: '07_aspect_stem_classes', build: buildSlide07 },
  { name: '08_incorporation_compounding', build: buildSlide08 },
  { name: '09_clause_chaining', build: buildSlide09 },
  { name: '10_reverential_system', build: buildSlide10 },
];

for (const s of slides) {
  const htmlPath = path.join(HTML_DIR, `${s.name}.html`);
  const pngPath = path.join(SLIDES_DIR, `${s.name}.png`);
  fs.writeFileSync(htmlPath, s.build(), 'utf8');

  execFileSync(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--window-size=1080,1440',
    '--virtual-time-budget=6000',
    `--screenshot=${pngPath}`,
    `file://${htmlPath}`,
  ], { stdio: 'pipe' });

  console.log(`Rendered ${s.name}.png`);
}

// Also build a handy interactive horizontal carousel viewer HTML so the user can swipe/preview all 10 seamlessly in a browser!
const viewerHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Let's Learn Nahuatl — Instagram Carousel Preview (1080×1440)</title>
<style>
  body { margin: 0; background: #0E0D0C; color: #F4EBDC; font-family: -apple-system, sans-serif; padding: 36px; }
  h1 { font-weight: 500; font-size: 20px; letter-spacing: 0.14em; text-transform: uppercase; color: #E5AA42; margin: 0 0 8px; }
  p { margin: 0 0 28px; color: rgba(244,235,220,0.65); font-size: 14px; }
  .strip { display: flex; gap: 0; overflow-x: auto; padding-bottom: 24px; scroll-snap-type: x mandatory; }
  .strip.spaced { gap: 20px; }
  .slide-wrap { flex: 0 0 auto; scroll-snap-align: start; }
  .slide-wrap img { display: block; height: 720px; width: 540px; border-radius: 0; box-shadow: 0 24px 60px rgba(0,0,0,0.6); }
  .controls { margin-bottom: 20px; display: flex; gap: 12px; }
  button { background: rgba(229,170,66,0.16); color: #F6D07C; border: 1px solid rgba(229,170,66,0.45); padding: 8px 16px; border-radius: 99px; cursor: pointer; font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase; }
  button:hover { background: rgba(229,170,66,0.28); }
</style>
</head>
<body>
  <h1>Let’s Learn Nahuatl · Living Codex Carousel</h1>
  <p>10 slides · 1080 × 1440 px · Toggle seamless mode to see the continuous golden horizon ribbon connect across every swipe.</p>
  <div class="controls">
    <button onclick="document.getElementById('strip').classList.toggle('spaced')">Toggle Seamless / Spaced View</button>
  </div>
  <div id="strip" class="strip">
    ${slides.map(s => `<div class="slide-wrap"><img src="slides/${s.name}.png" alt="${s.name}"/></div>`).join('')}
  </div>
</body>
</html>`;
fs.writeFileSync(path.join(ROOT, 'preview.html'), viewerHtml, 'utf8');
console.log('Done! Preview written to output/nahuatl-carousel/preview.html');
