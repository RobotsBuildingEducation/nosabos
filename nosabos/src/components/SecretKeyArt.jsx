import { useEffect, useRef } from "react";
import { Box } from "@chakra-ui/react";
import { cropped, paintParts } from "./RPGGame/paper/sheets";

// A gold key with a mint gem in its ring, inked and cut out of paper like the
// pets. The glint that passes over it is a strip of lighter paper.
const GOLD = "#f2b53f", LIT = "#ffe08a", DARK = "#c98524", MINT = "#8fe3cf", MINT_LIT = "#d6fbf0", MINT_DARK = "#56bfa9";
const VIEW = { w: 540, h: 280 };
const KEY = [
  // Shaft and its two teeth, the collar, then the ring
  "M196 -152H506C522 -152 524 -108 506 -108H492V-74C492 -62 452 -62 452 -74V-108H424V-88C424 -76 386 -76 386 -88V-108H196Z",
  "M250 -178C262 -184 274 -184 280 -176V-84C274 -76 262 -76 250 -82Z",
  "M306 -174C316 -180 328 -180 334 -172V-88C328 -80 316 -80 306 -86Z",
  "M134 -252C200 -254 250 -200 250 -132C250 -64 198 -12 132 -12C66 -12 14 -66 16 -134C18 -200 68 -250 134 -252Z",
];
const GEM = "M132 -206C174 -208 206 -174 206 -132C206 -90 174 -58 132 -58C90 -58 60 -90 60 -132C60 -174 90 -206 132 -206Z";
function drawKey({ part, mass, fill, ink, within }) {
  part("body", () => {
    mass(KEY, GOLD, () => {
      // Lit along the top, dark along the undersides
      fill("M190 -160H530V-138H190ZM-10 -270H150C80 -250 40 -200 40 -140H-10Z", LIT);
      fill("M190 -118H530V-104H190ZM462 -82H500V-50H462ZM394 -96H430V-60H394ZM270 0H60C160 -10 226 -60 236 -160H270Z", DARK);
    }, 12);
    ink("M250 -178V-82M306 -174V-86", 7, { again: 0, tip: 0.8 });
    fill(GEM, MINT);
    within(GEM, () => {
      fill("M196 -190C200 -110 160 -70 76 -66V-40H230V-190Z", MINT_DARK);
      ink("M88 -146C92 -166 104 -178 122 -184", 13, { color: MINT_LIT, tip: 0.6, again: 0 });
      fill("M146 -118L160 -132L172 -118L158 -104Z", MINT_LIT);
    });
    ink(GEM, 11, { again: 0, tip: 0.9 });
  }, { shade: 0 });
}

const star = (ctx, x, y, r) => {
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) { const a = (i * Math.PI) / 4, q = i % 2 ? r * 0.3 : r; ctx.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); }
  ctx.closePath(); ctx.fillStyle = "#fff4d0"; ctx.fill();
};

export default function SecretKeyArt({ height = 84 }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current, ctx = canvas?.getContext("2d");
    if (!ctx) return undefined;
    const sharp = Math.min(3, Math.max(2, window.devicePixelRatio || 1)), k = (height * sharp) / VIEW.h, room = 20 * k;
    canvas.width = VIEW.w * k + room * 2; canvas.height = VIEW.h * k + room * 2;
    const { body } = paintParts(VIEW.w / 50, VIEW.h / 100 + 0.4, drawKey, { below: 0.2, res: k, seed: 7, bare: 4 }), { kept, x, y } = cropped(body, 4);
    // The painting's origin is the middle of its width, 20 units up
    const left = room + x - (VIEW.w / 50) * 50 * k, top = room + y - 0.2 * 100 * k;
    const lit = document.createElement("canvas");
    lit.width = kept.width; lit.height = kept.height;
    const shine = lit.getContext("2d"), calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const show = (s) => {
      const lift = calm ? 0 : Math.sin(s * 2.1) * 5 * k, tilt = calm ? 0 : Math.sin(s * 1.05) * 0.03;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.translate(canvas.width / 2, canvas.height / 2 - lift); ctx.rotate(tilt); ctx.translate(-canvas.width / 2, -canvas.height / 2);
      ctx.drawImage(kept, left, top);
      if (calm) return;
      // Across the gold, never over the ink
      const pass = (s % 2.8) / 0.75;
      if (pass < 1) {
        const at = -0.2 * kept.width + pass * 1.4 * kept.width, wide = 26 * k;
        shine.setTransform(1, 0, 0, 1, 0, 0); shine.globalCompositeOperation = "copy"; shine.drawImage(kept, 0, 0);
        shine.globalCompositeOperation = "source-in"; shine.fillStyle = "#ffffff"; shine.beginPath();
        shine.moveTo(at, 0); shine.lineTo(at + wide, 0); shine.lineTo(at + wide - kept.height * 0.4, kept.height); shine.lineTo(at - kept.height * 0.4, kept.height); shine.fill();
        ctx.globalAlpha = 0.5; ctx.globalCompositeOperation = "soft-light"; ctx.drawImage(lit, left, top); ctx.globalAlpha = 0.28; ctx.globalCompositeOperation = "lighter"; ctx.drawImage(lit, left, top);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
      }
      for (const [sx, sy, r, shift] of [[8, 30, 17, 0], [VIEW.w - 60, 34, 14, 1.4]]) { const u = ((s + shift) % 2.8) / 0.8; if (u < 1) star(ctx, room + sx * k, room + sy * k, r * k * Math.sin(u * Math.PI)); }
    };
    show(0.9);
    if (calm) return undefined;
    let request = 0, last = 0;
    const tick = (now) => { request = requestAnimationFrame(tick); if (now - last > 30) { last = now; show(now / 1000); } };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [height]);
  const room = (20 / VIEW.h) * height;
  return <Box as="canvas" ref={canvasRef} aria-hidden="true" display="block" flexShrink={0} w={`${(height * VIEW.w) / VIEW.h + room * 2}px`} h={`${height + room * 2}px`} m={`${-room}px`} />;
}
