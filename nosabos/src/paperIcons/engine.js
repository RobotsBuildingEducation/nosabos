import { createElement, forwardRef, useCallback, useLayoutEffect, useRef, useState } from "react";
import { chakra } from "@chakra-ui/react";
import { brush } from "../components/RPGGame/paper/brush";
import { BARE, EDGE } from "../components/RPGGame/paper/sheets";
import { useThemeStore } from "../useThemeStore";

// Icons cut out of paper, painted with the same brush as the game. They take
// what react-icons take (size, color, style, className), so one can stand in
// for the other. A drawing sits in a square about 120 units across with its
// origin in the middle.
//
// `picture` is a thing in its own colours. `stroke` is one mark of the brush,
// for arrows and the like, in whatever colour the text round it has. A picture
// can also have a `mark`: itself in one colour, for coloured buttons (./tone).
const SPAN = 134;
// Pictures reach a little beyond their box: a drawing needs more room than an
// outline to read as well.
const OVER = 124;
// On a dark page the black line all but vanishes, so there the paper round it is
// cut wide, as on a sticker. That takes a little more room on every side.
const NIGHT = 1.22;
const STEPS = [48, 72, 96, 144, 216, 300, 420];

const painted = new Map(), queue = [];
let spent = 0, ticking = false;

function paint(draw, pixels, pen, bare, night) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = pixels;
  const ctx = canvas.getContext("2d"), k = pixels / (night ? SPAN * NIGHT : SPAN);
  ctx.translate(pixels / 2, pixels / 2);
  ctx.scale(k, k);
  draw(brush(ctx, 4, { loose: 0.6, again: 0, dabs: false, pen }));
  if (bare) {
    // A sliver of bare paper round the outside, as scissors leave it.
    const rim = document.createElement("canvas");
    rim.width = rim.height = pixels;
    const r = rim.getContext("2d");
    r.drawImage(canvas, 0, 0);
    r.globalCompositeOperation = "source-in";
    r.fillStyle = BARE;
    r.fillRect(0, 0, pixels, pixels);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "destination-over";
    if (night) for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2, wide = night * (1 + 0.14 * Math.sin(a * 3 + 1));
      ctx.drawImage(rim, Math.cos(a) * wide * k, Math.sin(a) * wide * k);
    } else for (const [x, y] of EDGE) ctx.drawImage(rim, x * 3 * k, y * 3 * k);
  }
  return canvas.toDataURL();
}

// A screen full of new icons is painted a few at a time, so nothing stalls.
function run({ key, job, done }) {
  const start = performance.now();
  if (!painted.has(key)) painted.set(key, job());
  spent += performance.now() - start;
  done(painted.get(key));
}
function tick() {
  if (ticking) return;
  ticking = true;
  setTimeout(() => {
    ticking = false; spent = 0;
    while (queue.length && spent < 8) run(queue.shift());
    if (queue.length) tick();
  }, 0);
}
function want(task) {
  if (painted.has(task.key)) return task.done(painted.get(task.key));
  if (queue.length || spent >= 8) queue.push(task); else run(task);
  tick();
}

// How to paint it for the size it is seen at: small ones get a thicker pen and,
// at night, a wider edge.
function plan(id, wide, bare, heavy, dark) {
  const night = bare && dark ? (wide < 30 ? 6.4 : 5.4) : 0;
  const need = wide * (bare ? (OVER / 100) * (night ? NIGHT : 1) : 1) * Math.max(1.5, Math.min(3, window.devicePixelRatio || 1));
  const pixels = STEPS.find((s) => s >= need) ?? STEPS.at(-1);
  const pen = heavy * (wide < 20 ? 1.3 : wide < 30 ? 1.12 : 1);
  return { key: `${id} ${pixels} ${pen} ${night}`, pixels, pen, night };
}

let made = 0, masks = 0;
function icon(draw, { bare, mark, pen: heavy = 1 }) {
  const id = ++made;
  return forwardRef(function PaperIcon({ size, color, style, ...rest }, given) {
    const own = useRef(null);
    const dark = useThemeStore((state) => bare && state.themeMode === "dark");
    const [seen, setSeen] = useState(() => {
      const first = typeof size === "number" ? plan(id, size, bare, heavy, dark) : null;
      return first && painted.has(first.key) ? { url: painted.get(first.key), night: first.night } : { url: null, night: 0 };
    });
    const [markUrl, setMarkUrl] = useState(() => (mark && typeof size === "number" ? painted.get(plan(`${id} mark`, size, true, 1).key) : null) ?? null);
    const [maskId] = useState(() => (mark ? `paper-mark-${++masks}` : null));
    const hold = useCallback((el) => {
      own.current = el;
      if (typeof given === "function") given(el); else if (given) given.current = el;
    }, [given]);
    useLayoutEffect(() => {
      let here = true;
      const wide = typeof size === "number" ? size : parseFloat(getComputedStyle(own.current).width) || Number(own.current.getAttribute("width")) || 18;
      const { key, pixels, pen, night } = plan(id, wide, bare, heavy, dark);
      want({ key, job: () => paint(draw, pixels, pen, bare, night), done: (url) => { if (here) setSeen((old) => (old.url === url ? old : { url, night })); } });
      if (mark) {
        const one = plan(`${id} mark`, wide, true, 1);
        want({ key: one.key, job: () => paint(mark, one.pixels, one.pen, false), done: (u) => { if (here) setMarkUrl(u); } });
      }
      return () => { here = false; };
    }, [size, dark]);
    const { url, night } = seen;
    const mask = url && !bare ? `url("${url}") center / contain no-repeat` : undefined;
    const box = { x: (100 - OVER) / 2, y: (100 - OVER) / 2, width: OVER, height: OVER };
    const room = night ? OVER * NIGHT : OVER, view = { x: (100 - room) / 2, y: (100 - room) / 2, width: room, height: room };
    const colored = bare && url ? createElement("image", { key: "picture", href: url, ...view, style: markUrl ? { display: "var(--paper-picture, inline)" } : undefined }) : null;
    const plain = markUrl ? createElement("g", { key: "mark", style: { display: "var(--paper-mark, none)" } },
      createElement("mask", { id: maskId, maskUnits: "userSpaceOnUse", ...box, style: { maskType: "alpha" } }, createElement("image", { href: markUrl, ...box })),
      createElement("rect", { ...box, fill: "currentColor", mask: `url(#${maskId})` })) : null;
    return createElement("svg", {
      width: size ?? "1em", height: size ?? "1em", viewBox: "0 0 100 100", focusable: false, "aria-hidden": true,
      ...rest, ref: hold,
      style: { overflow: "visible", ...(color && { color }), ...(mask && { backgroundColor: "currentColor", WebkitMask: mask, mask }), ...style },
    }, colored, plain);
  });
}

export const picture = (draw, options) => icon(draw, { bare: true, ...options });
export const stroke = (draw, options) => icon(draw, { bare: false, ...options });

// Chakra's own icons also take style props (boxSize, me, color="teal.300").
export const styled = (Paper) => chakra(Paper, { baseStyle: { w: "1em", h: "1em", display: "inline-block", lineHeight: "1em", flexShrink: 0, verticalAlign: "middle" } });

// For parts that other pages share: paper at "/", "/onboarding" and
// "/proficiency", the usual icon elsewhere.
export const atHome = () => /^\/(proficiency\/?|onboarding(\/.*)?)?$|^\/tests\//.test(window.location.pathname);
export const homeOnly = (Paper, Usual) => forwardRef(function HomeIcon(props, ref) {
  return createElement(atHome() ? Paper : Usual, { ...props, ref });
});
