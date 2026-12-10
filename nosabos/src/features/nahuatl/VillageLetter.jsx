import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { randomSeed } from "./pixelArt.js";
import { paintCodexIcon } from "./villageIcons.js";
import { huitzilinNote } from "./villageNoteCopy.js";
import VillageToasts from "./VillageToasts.jsx";
import { holdToasts } from "./villageToasts.js";

const SHEET_W = 104;
const SHEET_H = 128;
const INK_START_MS = 780;
const LONG_PUNCTUATION = new Set([".", ";", ":", "!", "?"]);
const SHORT_PUNCTUATION = new Set([",", "—", "–"]);
const AMATE = {
  base: "#c69a68",
  light: "#d9b07c",
  pale: "#e6c493",
  dark: "#a77846",
  bark: "#7d5532",
};

// Amate: bark paper, its strips beaten flat in a loose crossing grid. Painted
// at a few texels per screen pixel like the rest of the game, folded once
// across the middle, with a torn, uneven edge.
function paintAmate(canvas) {
  canvas.width = SHEET_W;
  canvas.height = SHEET_H;
  const ctx = canvas.getContext("2d");
  const rand = randomSeed(1771);
  ctx.fillStyle = AMATE.base;
  ctx.fillRect(0, 0, SHEET_W, SHEET_H);
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = rand() < 0.5 ? AMATE.light : AMATE.dark;
    ctx.globalAlpha = rand(0.25, 0.6);
    ctx.fillRect(Math.floor(rand(0, SHEET_W)), Math.floor(rand(0, SHEET_H)), Math.floor(rand(2, 8)), 1);
  }
  ctx.globalAlpha = 1;

  // Strands that wander a texel now and then and break off, faint enough
  // that the ink reads over them.
  function strand(across, length, horizontal) {
    let offset = across;
    const pale = rand() < 0.3;
    ctx.fillStyle = pale ? AMATE.pale : AMATE.dark;
    ctx.globalAlpha = pale ? rand(0.25, 0.45) : rand(0.3, 0.55);
    let run = Math.floor(rand(6, 40));
    for (let t = 0; t < length; t++) {
      if (rand() < 0.1) offset += rand() < 0.5 ? -1 : 1;
      if (--run < 0) {
        // A gap, then the strand picks up again.
        t += Math.floor(rand(2, 9));
        run = Math.floor(rand(6, 40));
        continue;
      }
      if (horizontal) ctx.fillRect(t, offset, 1, 1);
      else ctx.fillRect(offset, t, 1, 1);
    }
  }
  for (let y = 2; y < SHEET_H; y += Math.floor(rand(3, 9))) strand(y, SHEET_W, true);
  for (let x = 3; x < SHEET_W; x += Math.floor(rand(5, 14))) strand(x, SHEET_H, false);
  ctx.globalAlpha = 1;
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = AMATE.bark;
    ctx.fillRect(Math.floor(rand(0, SHEET_W)), Math.floor(rand(0, SHEET_H)), 1, 1);
  }

  // The fold: a shadowed valley with a lit ridge under it.
  const fold = Math.round(SHEET_H * 0.52);
  ctx.fillStyle = AMATE.bark;
  ctx.globalAlpha = 0.55;
  ctx.fillRect(0, fold, SHEET_W, 1);
  ctx.fillStyle = AMATE.pale;
  ctx.globalAlpha = 0.7;
  ctx.fillRect(0, fold + 1, SHEET_W, 1);
  ctx.globalAlpha = 1;

  // Older, darker toward the edges.
  const age = ctx.createRadialGradient(SHEET_W / 2, SHEET_H / 2, SHEET_H * 0.3, SHEET_W / 2, SHEET_H / 2, SHEET_H * 0.75);
  age.addColorStop(0, "#7d553200");
  age.addColorStop(1, "#7d55326b");
  ctx.fillStyle = age;
  ctx.fillRect(0, 0, SHEET_W, SHEET_H);

  // A torn edge: bites out of the border, deeper here and there.
  for (let x = 0; x < SHEET_W; x++) {
    ctx.clearRect(x, 0, 1, rand() < 0.3 ? Math.floor(rand(1, 3)) : 0);
    ctx.clearRect(x, SHEET_H - (rand() < 0.3 ? Math.floor(rand(1, 3)) : 0), 1, 3);
  }
  for (let y = 0; y < SHEET_H; y++) {
    ctx.clearRect(0, y, rand() < 0.3 ? Math.floor(rand(1, 3)) : 0, 1);
    ctx.clearRect(SHEET_W - (rand() < 0.3 ? Math.floor(rand(1, 3)) : 0), y, 3, 1);
  }
}

function Amate() {
  const canvas = useRef(null);
  useEffect(() => {
    paintAmate(canvas.current);
  }, []);
  return <canvas ref={canvas} className="village-letter-paper" aria-hidden="true" />;
}

// Her signature: the hummingbird, her name written as a picture.
function Signature() {
  const canvas = useRef(null);
  useEffect(() => {
    paintCodexIcon(canvas.current, "hummingbird", false);
  }, []);
  return <canvas ref={canvas} className="village-letter-signature" aria-hidden="true" />;
}

// Give each character its own ink-in delay so wrapped lines write strictly
// letter by letter, pausing slightly at punctuation and paragraph breaks.
function scheduleInk(lines) {
  const letters = lines.reduce(
    (sum, line) => sum + Array.from(line).filter((ch) => !/\s/.test(ch)).length,
    0,
  );
  const step = Math.round(Math.max(17, Math.min(34, 3400 / Math.max(1, letters))));
  const spacePause = Math.round(step * 0.45);
  const linePause = Math.round(step * 6.5);
  let time = INK_START_MS;

  const paragraphs = lines.map((line, lineIndex) => {
    const tokens = Array.from(line).map((ch) => {
      if (/\s/.test(ch)) {
        time += spacePause;
        return { ch, delay: null };
      }
      const delay = time;
      time += step;
      if (SHORT_PUNCTUATION.has(ch)) time += step * 3;
      else if (LONG_PUNCTUATION.has(ch)) time += step * 5;
      return { ch, delay };
    });
    if (lineIndex < lines.length - 1) time += linePause;
    return { text: line, tokens };
  });

  return { paragraphs, signAt: time + 140 };
}

// Huitzilin's note to Xochitl, in Nahuatl: the letters ink in one by one,
// then the hummingbird she signs with. `action` ({ label, onClick })
// replaces the plain Continue button.
// `lines`: the note's Nahuatl (Huitzilin's first note by default).
export default function VillageLetter({ label, next, dir, action, onClose, lines = huitzilinNote }) {
  const dialog = useRef(null);
  const [skippedFor, setSkippedFor] = useState(null);
  const { paragraphs, signAt } = useMemo(() => scheduleInk(lines), [lines]);
  const done = skippedFor === lines;

  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    element.querySelector("[data-scroll-focus]")?.focus({ preventScroll: true });
    const release = holdToasts();
    return () => {
      release();
      element.close();
    };
  }, []);

  return (
    <dialog ref={dialog} className="village-scroll village-letter" aria-label={label} dir={dir}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}>
      <figure className="village-letter-sheet" onClick={() => setSkippedFor(lines)}>
        <Amate />
        {/* A long letter is written smaller, to fit the sheet. */}
        <div
          className={`village-letter-ink${lines.join("").length > 90 ? " village-letter-ink--long" : ""}${done ? " village-letter-ink--done" : ""}`}
          lang="nah" dir="ltr" style={{ "--sign-delay": `${signAt}ms` }}>
          {paragraphs.map(({ text, tokens }, lineIndex) => (
            <p key={`${lineIndex}-${text}`}>
              <span className="village-sr-only">{text}</span>
              <span aria-hidden="true">
                {tokens.map((token, charIndex) => (
                  token.delay === null
                    ? " "
                    : (
                      <span key={charIndex} className="village-letter-char" style={{ "--delay": `${token.delay}ms` }}>
                        {token.ch}
                      </span>
                    )
                ))}
              </span>
            </p>
          ))}
          <Signature />
        </div>
      </figure>
      <button type="button" className="codex-action village-letter-close" data-scroll-focus
        onClick={action ? action.onClick : onClose}>
        {action ? action.label : next}
      </button>
      <VillageToasts inPage />
    </dialog>
  );
}
