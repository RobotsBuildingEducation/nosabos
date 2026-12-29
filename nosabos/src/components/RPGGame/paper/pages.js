import { P } from "./brush";
import { make, native, picture, reduced, scrawl, sign, style } from "./dom";
import { SLIPS } from "./forms";
import { paperFrame } from "./frame";
import { bang, cross, magnifier, query, speaker, stampOf, star, tune } from "./marks";

// The pages one opens and closes again: the notebook with the task in it, the
// backpack, the menu, the one that asks if you really want to go, and the photo at the end.
// They stand in the middle of the picture, one at a time.
const CSS = `
.pg-back { position: fixed; inset: 0; z-index: 4; display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); place-items: center; padding: max(14px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(14px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left)); box-sizing: border-box; background: #2a1c3359; }
.pg [hidden] { display: none !important; }
.pg[dir="rtl"] [lang]:not(figcaption) { text-align: right; }
.pg { position: relative; width: 100%; max-width: 540px; max-height: 100%; box-sizing: border-box; display: flex; flex-direction: column; padding: 16px 12px 14px; }
.pg button { font: inherit; color: inherit; background: none; border: 0; margin: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
.pg button:focus-visible { outline: 3px solid #4a79b4; outline-offset: 5px; border-radius: 12px; }
.pg-top { flex: none; display: flex; align-items: center; gap: 12px; padding: 0 12px; min-height: 34px; }
.pg-top h2 { margin: 0; flex: 1; font-size: 21px; line-height: 1.2; text-wrap: balance; }
.pg-shut { flex: none; width: 44px; height: 44px; margin-block: -6px !important; margin-inline: 0 -8px !important; font-size: 20px !important; font-weight: 700; }
.pg-in { flex: 0 1 auto; min-height: 0; overflow: hidden auto; overscroll-behavior: contain; padding: 6px 12px 10px; }
.pg h3 { margin: 20px 0 9px; font-size: 15px; line-height: 1.2; }
.pg p { margin: 0; }
.pg-go { min-height: 48px; padding: 9px 24px !important; font-weight: 700 !important; font-size: 17px !important; }
.pg-foot { flex: none; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 14px; padding: 10px 12px 4px; }
.pg-link { min-height: 44px; padding: 4px 0 !important; font-size: 16px !important; text-align: start; text-decoration: underline; text-underline-offset: 3px; }
.pg-say { flex: none; width: 44px; height: 44px; padding: 7px; } .pg-say canvas { display: block; width: 30px; height: 30px; }
/* The notebook */
.pg.book { padding-inline-start: 46px; } .pg.book[dir="rtl"] > canvas:first-child { scale: -1 1; }
.pg-now { display: flex; align-items: flex-start; gap: 8px; margin-top: 4px; } .pg-now > div { flex: 1; } .pg-now p { font-size: 17px; line-height: 1.4; opacity: 0.85; } .pg-now p.big { opacity: 1; font-weight: 700; font-size: 22px; line-height: 1.28; text-wrap: pretty; }
.pg-clue { margin-top: 10px !important; padding: 10px 14px; font-weight: 700; font-size: 17px; line-height: 1.35; } .pg-clue small { display: block; margin-top: 2px; font-weight: 400; font-size: 16px; opacity: 0.85; }
.pg-steps { margin: 0; padding: 0; list-style: none; display: grid; gap: 7px; } .pg-steps li { display: flex; align-items: center; gap: 12px; min-height: 40px; font-size: 17px; line-height: 1.3; }
.pg-steps li > canvas { flex: none; width: 38px; height: 38px; } .pg-steps li > div { flex: 1; min-width: 0; } .pg-steps b { display: block; font-size: 15px; } .pg-steps .scrawl { display: block; width: 76%; height: 34px; }
.pg-held { display: flex; flex-wrap: wrap; gap: 14px; } .pg-held button { display: flex; align-items: center; gap: 12px; min-height: 60px; padding: 7px 16px 7px 12px; text-align: start; font-weight: 700; font-size: 17px; line-height: 1.25; } .pg-held canvas.pic { width: 46px; height: 46px; object-fit: contain; } .pg-held .thing { display: flex; align-items: center; gap: 12px; min-height: 60px; padding: 7px 16px 7px 12px; font-weight: 700; font-size: 17px; line-height: 1.25; } .pg-held .thing button { display: block; padding: 0 !important; margin-inline-start: 6px; min-height: 44px; font-size: 15px !important; }
.pg-held small { display: block; font-weight: 400; font-size: 15px; opacity: 0.8; }
/* The backpack */
.pg.bag { max-width: 420px; } .pg.bag .pg-in { padding-top: 14px; } .pg-none { font-size: 17px; line-height: 1.4; opacity: 0.85; }
/* The menu */
.pg-pets { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 9px; } .pg-pets button { hyphens: auto; overflow-wrap: anywhere; position: relative; padding: 5px 2px 8px; min-height: 92px; font-weight: 700; font-size: 14px; line-height: 1.2; text-align: center; } .pg-pets canvas.face { display: block; width: 58px; height: 58px; margin: 0 auto 1px; } .pg-pets button:disabled { cursor: default; } .pg-pets button:disabled canvas.face { filter: grayscale(1); opacity: 0.45; } .pg-pets small { display: block; font-weight: 400; font-size: 13px; }
.pg-about { margin: -4px 0 11px !important; font-size: 16px; line-height: 1.35; opacity: 0.85; }
.pg-pets .lock { position: absolute; inset-inline-end: 3px; top: 34px; width: 28px; height: 28px; }
.pg-signs { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 16px; } .pg-signs div { display: flex; align-items: center; gap: 11px; font-size: 16px; line-height: 1.25; } .pg-signs canvas { flex: none; width: 40px; height: 40px; }
.pg-rows { display: grid; gap: 13px; margin-top: 20px; } .pg-rows button { display: flex; align-items: center; gap: 13px; min-height: 54px; padding: 6px 16px 6px 13px; font-weight: 700; font-size: 17px; text-align: start; } .pg-rows canvas.icon { flex: none; width: 36px; height: 36px; } .pg-rows span.name { flex: 1; }
.pg-switch { position: relative; flex: none; width: 58px; height: 32px; } .pg-switch > i { position: absolute; top: 3px; inset-inline-start: 4px; width: 26px; height: 26px; border-radius: 50%; background: #0b090c; corner-shape: round; } [aria-checked="true"] > .pg-switch > i { inset-inline-start: 28px; }
/* Leaving */
.pg.ask { max-width: 420px; padding-block: 24px 18px; } .pg.ask h2 { margin: 0; padding: 0 12px; font-size: 23px; line-height: 1.25; } .pg.ask p { margin: 6px 0 12px; padding: 0 12px; font-size: 17px; line-height: 1.4; } .pg.ask .pg-foot { justify-content: flex-start; }
/* The end: a photo of everybody, taped on */
.pg.end { max-width: 860px; padding: 24px 22px 18px; } .pg.end .pg-in { padding: 0 8px; margin: 0 -8px; overflow: visible; }
.pg-two { display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr); gap: 34px; align-items: center; }
.pg-photo { position: relative; rotate: -2.4deg; margin: -4px 0 0 -4px; padding: 12px 12px 0; } .pg-photo > canvas.shot { display: block; width: 100%; height: auto; background: #bfe0e4; } .pg-photo figcaption { padding: 9px 4px 13px; font-weight: 700; font-size: 19px; line-height: 1.2; text-align: center; }
.pg-tale { margin-top: 7px !important; font-size: 17px; line-height: 1.4; text-wrap: pretty; } .pg-tale small { display: block; margin-top: 2px; font-size: 15px; opacity: 0.8; }
.pg.end h2 { margin: 0; font-size: 27px; line-height: 1.15; text-wrap: balance; }
.pg-stars { display: flex; align-items: center; gap: 4px; margin: 10px 0 2px -5px; } .pg-stars canvas { width: 66px; height: 66px; } .pg-stars canvas:nth-child(2) { width: 78px; height: 78px; margin-top: -8px; }
.pg-tally { display: flex; align-items: center; gap: 16px; margin-top: 8px; font-weight: 700; font-size: 25px; line-height: 1; } .pg-tally span { position: relative; padding: 9px 15px; font-size: 17px; }
.pg-again { margin: 0; padding: 0; list-style: none; display: grid; gap: 3px; } .pg-again li { display: flex; align-items: center; gap: 8px; margin-inline-start: -7px; } .pg-again .no { flex: none; width: 26px; height: 26px; margin: 9px; } .pg-again b { font-size: 18px; line-height: 1.25; } .pg-again s { display: block; font-size: 16px; line-height: 1.3; opacity: 0.75; text-decoration-color: #d4574f; text-decoration-thickness: 2px; }
.pg-right { display: flex; align-items: center; gap: 11px; margin-top: 18px !important; font-weight: 700; font-size: 17px; line-height: 1.3; } .pg-right canvas { flex: none; width: 44px; height: 44px; rotate: -8deg; }
.pg.end .pg-foot { padding: 20px 2px 0; justify-content: flex-start; }
@media (prefers-reduced-motion: no-preference) {
  .pg { animation: pg-in 0.26s cubic-bezier(0.3, 1.2, 0.5, 1); }
  .pg.end .pg-photo { animation: pg-photo 0.5s cubic-bezier(0.3, 1.2, 0.5, 1) 0.12s backwards; }
  .pg-stars canvas.got { animation: pg-star 0.42s cubic-bezier(0.3, 0, 0.3, 1) backwards; } .pg-stars canvas:nth-child(1) { animation-delay: 0.55s !important; } .pg-stars canvas:nth-child(2) { animation-delay: 0.85s !important; } .pg-stars canvas:nth-child(3) { animation-delay: 1.15s !important; }
  .pg-switch > i { transition: inset-inline-start 0.14s ease-out; }
}
@keyframes pg-in { from { opacity: 0; translate: 0 18px; } }
@keyframes pg-photo { from { opacity: 0; translate: 0 -46px; rotate: 6deg; } }
@keyframes pg-star { 0% { scale: 2.2; opacity: 0; } 50% { scale: 0.86; opacity: 1; } 74% { scale: 1.1; } }
@media (max-width: 700px) {
  .pg-pets { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .pg.end { max-width: 440px; padding: 18px 16px 14px; } .pg.end .pg-in { overflow: hidden auto; } .pg-two { grid-template-columns: 1fr; gap: 14px; }
  .pg-photo { margin: 8px 8px 0; padding: 10px 10px 0; } .pg-photo figcaption { padding: 7px 4px 10px; font-size: 17px; }
  .pg.end h2 { font-size: 24px; } .pg-stars { margin-top: 6px; } .pg-stars canvas { width: 56px; height: 56px; } .pg-stars canvas:nth-child(2) { width: 66px; height: 66px; } .pg-sum { display: flex; align-items: center; flex-wrap: wrap; gap: 0 18px; } .pg.end h3 { margin-top: 14px; } .pg.end .pg-foot { padding-top: 14px; } .pg.end .pg-go { flex: 1; }
}
@media (max-width: 420px) { .pg.book { padding-inline-start: 38px; } .pg-now p.big { font-size: 20px; } .pg-signs { gap: 6px 10px; } .pg-signs div { font-size: 15px; gap: 8px; } .pg-signs canvas { width: 34px; height: 34px; } .pg-go { padding: 9px 18px !important; } }
@media (max-width: 599px) and (max-height: 640px) { .pg.end .pg-photo { margin-inline: 46px; } }
@media (max-width: 359px) { .pg-signs { grid-template-columns: 1fr; } .pg.end .pg-foot { gap: 11px; } .pg.end .pg-go { padding: 9px 10px !important; } .pg-photo { margin-inline: 22px; } }
@media (max-height: 480px) and (min-width: 560px) {
  .pg { max-width: 640px; padding-block: 10px 8px; } .pg.ask { padding-block: 16px 10px; } .pg h3 { margin-top: 12px; } .pg-pets { grid-template-columns: repeat(6, minmax(0, 1fr)); } .pg-pets button { min-height: 84px; } .pg-rows { grid-template-columns: 1fr 1fr; margin-top: 14px; }
  .pg.end { max-width: 720px; padding: 14px 18px 10px; } .pg-two { grid-template-columns: minmax(0, 0.85fr) minmax(0, 1fr); gap: 26px; } .pg.end .pg-in { overflow: hidden auto; } .pg-photo { margin: 6px 0 0 4px; } .pg.end h2 { font-size: 22px; } .pg-stars { margin-top: 2px; } .pg-stars canvas, .pg-stars canvas:nth-child(2) { width: 48px; height: 48px; margin-top: 0; } .pg-sum { display: flex; align-items: center; gap: 0 16px; } .pg-tally { margin-top: 0; font-size: 21px; } .pg.end h3 { margin: 8px 0 3px; } .pg-again { gap: 0; } .pg.end .pg-foot { padding-top: 8px; } .pg-right { margin-top: 6px !important; }
}
`;

// Bound down the side, with holes, and lines to write on
const bound = (b, w, h) => {
  for (let y = 62; y < h - 12; y += 29) b.ink(`M38 ${y}C${w * 0.4} ${y - 1.5} ${w * 0.7} ${y + 1.5} ${w - 12} ${y}`, 1.6, { color: "#4a79b433", tip: 0.8, again: 0 });
  b.fill(`M-4 -4L27 -4L26 ${h + 4}L-4 ${h + 4}Z`, P.coral);
  b.ink(`M27 -4L26 ${h + 4}`, 3.4, { tip: 0.9, again: 0 });
};
const rings = (b, w, h) => {
  const n = Math.max(4, Math.round(h / 62));
  for (let i = 0; i < n; i++) { const y = ((i + 0.5) / n) * h; b.dot(13, y, 5, 5, "#0b090c"); b.ink(`M13 ${y}C2 ${y - 13} -11 ${y - 7} -9 ${y + 2}`, 4.4, { tip: 0.85, again: 0, from: 0, to: 0 }); }
};
const tapes = (b, w) => { b.at(w * 0.5, 1, -0.05, () => b.fill("M-42 -13L41 -11L43 11L-40 10Z", "#f3c15fd9", { streaks: false })); };
const signOf = (drawing, low) => (low ? (b) => b.at(0, 44, 0, () => drawing(b)) : drawing);

export function createPages(host, { dir = "ltr", support = "en", lang = "es", words: W, speak = () => false, sound = () => {}, touch = false, onShut = () => {} } = {}) {
  const sheet = style(host, CSS);
  let now = null, frames = [];
  const paper = (el, options) => frames.push(paperFrame(el, options)), quietly = (p) => { if (!touch) p?.focus({ preventScroll: true }); };
  const button = (className, text, act, options) => { const b = make("button", className), s = make("span", "", text); b.append(s); b.onclick = act; if (options) b.look = options; return b; };
  const go = (text, act, first = true) => button("pg-go", text, act, { fill: first ? P.mustard : "#ffffff", line: 4.4, seed: first ? 9 : 23 });
  const voice = (text) => { const b = make("button", "pg-say"); b.append(sign(speaker)); b.setAttribute("aria-label", `${W.hear}: ${text}`); b.onclick = () => speak(text); return b; };

  function shut() {
    if (!now) return;
    const was = now;
    now = null;
    speak(null);
    for (const f of frames) f.stop();
    frames = [];
    was.back.remove();
    onShut();
    was.then?.();
  }
  // `must`: it has to be answered, so tapping beside it does nothing
  function page(className, label, { must = false, look = {} } = {}, ...parts) {
    if (now) shut();
    const veil = make("div", "pg-back"), box = make("section", `pg ${className}`);
    box.lang = support; box.dir = dir;
    box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", label);
    box.append(...parts); veil.append(box);
    veil.onclick = (e) => { if (e.target === veil && !must) shut(); };
    now = { back: veil, box, must };
    host.append(veil);
    paper(box, look);
    for (const e of box.querySelectorAll("*")) if (e.look) paper(e, e.look);
    sound("open");
    return box;
  }
  const head = (title, own) => { const top = make("div", "pg-top"), h = make("h2", "", title), x = make("button", "pg-shut", "✕"); if (own) native(h, lang); x.setAttribute("aria-label", W.close); x.onclick = shut; top.append(h, x); return top; };
  const small = (text) => native(make("small", "", text), support);

  // What one is carrying. `empty` is said if that is nothing, and `drop` is
  // the word on the button that puts something back
  function bag({ title, held, empty, drop = "" }) {
    const inside = make("div", "pg-in"), all = make("div", "pg-held");
    for (const [i, { item, name, help: means, onDrop }] of held.entries()) { const b = make(onDrop ? "div" : "button", onDrop ? "thing" : ""), s = native(make("span", "", name), lang); if (means) s.append(small(means)); b.append(picture(item), s); if (onDrop) { const away = make("button", "pg-link", drop); away.setAttribute("aria-label", `${drop}: ${name}`); away.onclick = () => { shut(); onDrop(); }; b.append(away); } else b.onclick = () => speak(name); b.look = { fill: SLIPS.plain.fill, line: 3.6, seed: 9 + i * 7, shadow: false }; all.append(b); }
    inside.append(held.length ? all : make("p", "pg-none", empty));
    const box = page("bag", title, { look: { seed: 21 } }, head(title), inside);
    quietly(box.querySelector(".pg-shut"));
  }

  // What to do now, a clue if one is wanted, and how far the story has come.
  // Whatever is still to come cannot be read yet.
  // `own` is what the task is written in, if that is not what is being learned
  function notes({ title, now: [text, help], hint = null, steps, own = lang }) {
    const inside = make("div", "pg-in"), row = make("div", "pg-now"), says = make("div"), list = make("ol", "pg-steps");
    says.append(native(make("p", "big", text), own)); if (help) says.append(native(make("p", "", help), support));
    row.append(says); if (own === lang) row.append(voice(text)); inside.append(row);
    if (hint) {
      const more = button("pg-link", W.hint, () => { const [clue, told] = hint(), p = make("p", "pg-clue"); p.append(native(make("span", "", clue), lang)); if (told) p.append(small(told)); p.setAttribute("role", "status"); more.replaceWith(p); paper(p, { fill: "#fbe3ae", line: 3, seed: 17, shadow: false }); });
      inside.append(more);
    }
    for (const s of steps) {
      const li = make("li"), side = make("div");
      if (s.who) side.append(make("b", "", s.who));
      if (s.label) side.append(make("span", "", s.label)); else if (s.text) side.append(native(make("span", "", s.text), lang)); else side.append(make("canvas", "scrawl"));
      li.append(sign(stampOf(s.kind, s.how), 88), side); if (s.how === "now") li.setAttribute("aria-current", "step");
      list.append(li);
    }
    inside.append(make("h3", "", W.soFar), list);
    const box = page("book", W.notebook, { look: { fill: "#fffaf0", seed: 27, trim: bound, over: rings } }, head(title, own === lang), inside);
    [...box.querySelectorAll(".scrawl")].forEach((c, i) => { c.setAttribute("aria-hidden", "true"); scrawl(c, 17 + ((i * 7) % 12)); });
    quietly(box.querySelector(".pg-shut"));
  }

  // `pets` [{ id, name, paint, locked }], `switches` [{ name, on, set }]
  function menu({ pets = [], pet, onPet, about = "", switches = [] }) {
    const inside = make("div", "pg-in"), top = head(W.menu);
    if (pets.length) {
      const all = make("div", "pg-pets"), tiles = pets.map((p, i) => {
        const b = make("button"), c = make("canvas", "face");
        c.width = c.height = 130; p.paint(c);
        b.append(c, make("span", "", p.name)); b.setAttribute("aria-pressed", String(p.id === pet));
        if (p.locked) { b.disabled = true; b.append(make("small", "", p.locked)); if (p.lock) b.append(sign(p.lock, 72, "lock")); }
        b.look = { fill: p.id === pet ? P.mustard : "#ffffff", line: 3.6, seed: 9 + i * 7, shadow: false };
        b.onclick = () => { sound("pick"); onPet(p.id); shut(); };
        return b;
      });
      all.append(...tiles);
      inside.append(make("h3", "", W.companion)); if (about) inside.append(make("p", "pg-about", about)); inside.append(all);
    }
    const signs = make("div", "pg-signs");
    for (const [drawing, text, low] of [[bang, W.signHelp, true], [query, W.signAsk, true], [magnifier, W.signLook], [cross, W.signStop]]) { const d = make("div"); d.append(sign(signOf(drawing, low), 88), make("span", "", text)); signs.append(d); }
    inside.append(make("h3", "", W.signs), signs);
    const rows = make("div", "pg-rows");
    switches.forEach((s, i) => {
      const b = make("button"), knob = make("span", "pg-switch"), set = () => { b.setAttribute("aria-checked", String(s.on)); knob.frame?.tint(s.on ? P.leaf : "#ffffff"); };
      knob.append(make("i")); b.setAttribute("role", "switch");
      b.append(sign(tune, 90, "icon"), make("span", "name", s.name), knob);
      b.look = { fill: "#ffffff", line: 3.6, seed: 31 + i * 5, shadow: false };
      b.onclick = () => { s.on = !s.on; set(); s.set(s.on); if (!s.heard) sound("pick"); };
      knob.set = set; rows.append(b);
    });
    if (rows.children.length) inside.append(rows);
    const box = page("", W.menu, {}, top, inside);
    for (const knob of box.querySelectorAll(".pg-switch")) { knob.frame = paperFrame(knob, { fill: "#ffffff", line: 3, seed: 20, shadow: false }); frames.push(knob.frame); knob.set(); }
    quietly(box.querySelector(".pg-shut"));
  }

  function leave({ onLeave }) {
    const foot = make("div", "pg-foot"), stay = go(W.stay, shut);
    foot.append(stay, go(W.leaveGo, () => { shut(); onLeave(); }, false));
    page("ask", W.leaveAsk, {}, make("h2", "", W.leaveAsk), make("p", "", W.leaveNote), foot);
    quietly(stay);
  }

  // `photo` paints the picture, `missed` [{ right, said }] is worth another look.
  // `said` is struck out, and stands alone if it was itself the wrong thing.
  // `tale` is how the story ended, and what that means. Without `onAgain` there
  // is only the one way on, and with `stay` the page waits there to be taken away.
  function end({ photo, title, tale = [], stars, percent, xp, missed = [], onAgain, onGo, next = W.go, stay = false }) {
    const inside = make("div", "pg-in"), two = make("div", "pg-two"), figure = make("figure", "pg-photo"), shot = make("canvas", "shot"), side = make("div"), sum = make("div", "pg-sum"), row = make("div", "pg-stars"), tally = make("div", "pg-tally"), foot = make("div", "pg-foot");
    shot.width = 960; shot.height = 700; shot.setAttribute("role", "img"); shot.setAttribute("aria-label", title); photo(shot);
    figure.append(shot, native(make("figcaption", "", title), lang)); figure.look = { fill: "#fffdf8", line: 4, seed: 33, over: tapes };
    row.setAttribute("role", "img"); row.setAttribute("aria-label", W.stars.replace("{n}", stars));
    for (let i = 0; i < 3; i++) row.append(sign((b) => star(b, i < stars), 150, i < stars ? "got" : ""));
    if (percent !== null) tally.append(`${percent}%`);
    if (xp) { const s = make("span", "", W.xp.replace("{n}", xp)); s.dir = "ltr"; s.look = { fill: P.mustard, line: 3.6, seed: 68, shadow: false }; tally.append(s); }
    sum.append(row, tally); side.append(make("h2", "", W.done));
    if (tale[0]) { const p = make("p", "pg-tale"); p.append(native(make("span", "", tale[0]), lang)); if (tale[1]) p.append(small(tale[1])); side.append(p); }
    side.append(sum);
    if (missed.length) {
      const list = make("ul", "pg-again");
      for (const { right, said } of missed) { const li = make("li"), d = make("div"); if (right) d.append(native(make("b", "", right), lang)); if (said) d.append(native(make("s", "", said), lang)); li.append(right ? voice(right) : sign(cross, 90, "no"), d); list.append(li); }
      side.append(make("h3", "", W.another), list);
    } else if (percent === 100 && !stay) { const p = make("p", "pg-right"); p.append(sign(stampOf("ask", "star"), 100), make("span", "", W.allRight)); side.append(p); }
    const on = go(next, () => { if (!stay) shut(); onGo(); });
    foot.append(on); if (onAgain) foot.append(go(W.again, () => { if (!stay) shut(); onAgain(); }, false));
    // On a narrow page the way on stays in sight, under whatever has to scroll
    const narrow = matchMedia("(max-width: 700px)").matches;
    if (!narrow) side.append(foot);
    two.append(figure, side); inside.append(two);
    page("end", W.done, { must: true, look: { seed: 21 } }, inside, ...(narrow ? [foot] : []));
    sound("end");
    if (!reduced()) for (let i = 0; i < stars; i++) setTimeout(() => { if (now?.box.contains(row)) sound("star"); }, 700 + i * 300);
    quietly(on);
  }

  // Escape closes it, and Tab stays inside
  const keys = (e) => {
    if (!now) return;
    if (e.key === "Escape") { e.stopImmediatePropagation(); if (!now.must) shut(); return; }
    if (/^Arrow/.test(e.key) || e.key === " " || e.key === "Enter") e.stopImmediatePropagation();
    if (e.key !== "Tab") return;
    const all = [...now.box.querySelectorAll("button:not(:disabled)")], i = all.indexOf(document.activeElement), last = all.length - 1;
    if (i < 0 || (e.shiftKey ? i === 0 : i === last)) { e.preventDefault(); all[e.shiftKey ? last : 0]?.focus(); }
  };
  addEventListener("keydown", keys, true);
  return { notes, bag, menu, leave, end, shut, get isOpen() { return Boolean(now); }, stop() { shut(); removeEventListener("keydown", keys, true); sheet.remove(); } };
}
