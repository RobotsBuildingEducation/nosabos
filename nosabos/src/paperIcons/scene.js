import { createElement, useEffect, useRef } from "react";
import { paintParts } from "../components/RPGGame/paper/sheets";

// Bigger pictures than an icon, made of several pieces of cut paper. A scene is
// { w, h, draw(b, piece) }: each `piece` is cut out on its own, back to front,
// and shades whatever lies under it, as in the game.
export function paintScene({ w, h, draw }, res) {
  return paintParts(w / 100, h / 100, (b) => {
    b.ctx.translate(-w / 2, 0);
    draw(b, (paint, options) => b.part("all", paint, options));
  }, { below: h / 100, res, loose: 0.6, again: 0.12 }).all;
}

// Painted when it is about to be seen, at the size it is seen at.
export function PaperScene({ scene, ...rest }) {
  const own = useRef(null);
  useEffect(() => {
    const el = own.current;
    let timer = 0;
    const paint = () => {
      timer = setTimeout(() => {
        const wide = el.clientWidth || scene.w;
        const sheet = paintScene(scene, Math.max(1, Math.min(2.5, (wide * (window.devicePixelRatio || 1)) / scene.w)));
        el.width = sheet.width; el.height = sheet.height;
        el.getContext("2d").drawImage(sheet, 0, 0);
        sheet.width = sheet.height = 0;
      }, 0);
    };
    if (typeof IntersectionObserver === "undefined") { paint(); return () => clearTimeout(timer); }
    const watch = new IntersectionObserver((seen) => { if (seen.some((s) => s.isIntersecting)) { watch.disconnect(); paint(); } }, { rootMargin: "600px" });
    watch.observe(el);
    return () => { watch.disconnect(); clearTimeout(timer); };
  }, [scene]);
  return createElement("canvas", { width: scene.w, height: scene.h, "aria-hidden": true, ...rest, ref: own });
}
