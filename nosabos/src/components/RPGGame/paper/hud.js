import { P } from "./brush";
import { make, native, picture, reduced, sign, style } from "./dom";
import { paperFrame } from "./frame";
import { away, chat, gear, magnifier, pack, pointer, query, stampOf } from "./marks";

// Everything that lies over the picture while one is walking about: a cloth
// bookmark to leave by, a card that is stamped as the story goes on, the menu
// with help and the backpack under it, and what comes and goes: the slip of
// paper that says what to do, the
// yellow tag over whatever is in reach, notes, and the sign that hangs down
// when a place opens. What it says comes from the page.
const CSS = `
.ph { position: absolute; inset: 0; z-index: 2; overflow: hidden; pointer-events: none; --top: max(12px, env(safe-area-inset-top)); --side: max(14px, env(safe-area-inset-left), env(safe-area-inset-right)); --low: max(24px, env(safe-area-inset-bottom)); }
.ph [hidden] { display: none !important; }
.ph[dir="rtl"] .ph-task [lang], .ph[dir="rtl"] .ph-note [lang] { text-align: right; }
.ph > * { position: absolute; box-sizing: border-box; }
.ph button { font: inherit; color: inherit; background: none; border: 0; margin: 0; cursor: pointer; pointer-events: auto; -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
.ph button:focus-visible { outline: 3px solid #4a79b4; outline-offset: 5px; border-radius: 12px; }
.ph button:active { translate: 0 2px; }
.ph-left { top: 0; inset-inline-start: var(--side); display: flex; align-items: flex-start; gap: 14px; }
.ph-leave { box-sizing: border-box; flex: none; width: 46px; height: calc(var(--top) + 58px); padding: 0; }
.ph-leave > .icon { position: absolute; left: 7px; bottom: 21px; width: 32px; height: 32px; } .ph-leave > .word { display: none; }
/* Where there is room for it the way out is written down */
@media (min-width: 768px) and (min-height: 481px) {
  .ph button.ph-leave { width: auto; height: 46px; margin-top: var(--top); padding: 0 18px; font-weight: 700; font-size: 17px; white-space: nowrap; }
  .ph-leave > .icon { display: none; } .ph-leave > .word { display: inline; }
}
.ph-place { box-sizing: border-box; margin-top: var(--top); min-height: 44px; padding: 10px 16px; font-weight: 700; font-size: 17px; line-height: 24px; white-space: nowrap; }
.ph-right { top: var(--top); inset-inline-end: var(--side); display: flex; gap: 12px; }
.ph button.ph-steps { display: flex; align-items: center; gap: 5px; height: 46px; padding: 0 9px; }
.ph-steps > .slot { width: 32px; height: 32px; }
.ph button.ph-menu { width: 46px; height: 46px; padding: 7px; } .ph-menu > .icon { display: block; width: 32px; height: 32px; }
/* Help and the backpack are never further than one tap, and stay there beside a question */
.ph-tools { top: calc(var(--top) + 59px); inset-inline-end: var(--side); display: grid; gap: 13px; }
.ph-tools > button { width: 46px; height: 46px; padding: 4px; } .ph-tools .icon { display: block; width: 38px; height: 38px; } .ph-bag > .icon { width: 34px; height: 34px; margin: 3px 2px 1px; }
.ph-bag > .held { position: absolute; top: -9px; inset-inline-end: -8px; box-sizing: border-box; min-width: 23px; height: 23px; padding: 0 4px; border: 2.5px solid #0b090c; border-radius: 12px; corner-shape: round; background: #f3c15f; font-weight: 700; font-size: 13px; line-height: 18px; text-align: center; }
.ph button.ph-task { left: 50%; bottom: var(--low); transform: translateX(-50%); display: flex; align-items: center; gap: 11px; width: max-content; max-width: min(420px, calc(100% - 2 * var(--side))); min-height: 58px; padding-block: 11px; padding-inline: 12px 16px; text-align: start; font-weight: 700; font-size: 17px; line-height: 1.28; rotate: -0.6deg; }
.ph-task > .face { flex: none; width: 54px; height: 54px; margin-block: -14px -7px; margin-inline: -3px -2px; }
.ph-task > .words { flex: 1; min-width: 0; text-wrap: pretty; }
.ph-task .got { display: flex; gap: 6px; margin-top: 4px; } .ph-task .got canvas { width: 30px; height: 30px; object-fit: contain; }
.ph-task > .way { flex: none; width: 30px; height: 30px; margin-inline-end: -4px; }
.ph button.ph-tag { left: 0; top: 0; min-height: 46px; padding: 9px 18px; font-weight: 700; font-size: 17px; line-height: 1.3; white-space: nowrap; }
.ph button.ph-tag.look { padding: 7px; } .ph-tag .glass { display: block; width: 32px; height: 32px; }
.ph-note { left: 50%; bottom: var(--low); transform: translateX(-50%); width: max-content; min-width: min(290px, calc(100% - 40px)); max-width: min(520px, calc(100% - 40px)); display: flex; align-items: center; gap: 16px; padding: 13px 20px 14px; }
.ph-note > .pic { flex: none; width: 58px; height: 58px; object-fit: contain; }
.ph-note b, .ph-note span { display: block; } .ph-note b { font-size: 15px; } .ph-note .line { margin-top: 1px; font-weight: 700; font-size: 20px; line-height: 1.3; } .ph-note .help { margin-top: 2px; font-size: 16px; line-height: 1.35; opacity: 0.8; }
.ph-hint { left: 50%; bottom: var(--low); transform: translateX(-50%); max-width: calc(100% - 28px); padding: 12px 20px; font-weight: 700; font-size: 16px; line-height: 1.3; text-align: center; text-wrap: balance; }
.ph button.ph-sign { left: 50%; top: 0; width: max-content; max-width: min(440px, calc(100% - 40px)); padding: 0; transform: translateX(-50%); transform-origin: 50% 0; font-weight: 400; }
.ph-sign > .cords { display: block; width: 100%; height: calc(var(--top) + 74px); }
.ph-sign > .board { position: relative; display: block; padding: 17px 28px 21px; text-align: center; }
.ph-sign b, .ph-sign small, .ph-sign i { display: block; } .ph-sign b { font-size: 29px; line-height: 1.15; text-wrap: balance; } .ph-sign small { margin-top: 4px; font-size: 16px; opacity: 0.8; } .ph-sign i { margin-top: 9px; font-style: normal; font-size: 17px; line-height: 1.35; text-wrap: balance; }
.ph-sign .faces { display: flex; justify-content: center; gap: 2px; margin-top: 8px; } .ph-sign .faces canvas { width: 58px; height: 58px; }
.ph.under .ph-place { max-width: 40vw; overflow: hidden; text-overflow: ellipsis; }
.ph-flash { inset: 0; background: #fffaf0; opacity: 0; }
@media (prefers-reduced-motion: no-preference) {
  .ph-tag.look, .ph-note, .ph-hint, .ph-task { animation: ph-up 0.2s ease-out; }
  .ph-drop { animation: ph-drop 0.34s cubic-bezier(0.3, 1.3, 0.6, 1); }
  .ph-steps .landed { animation: ph-stamp 0.42s cubic-bezier(0.3, 0, 0.3, 1); }
  .ph-sign { animation: ph-hang 1.1s ease-out; } .ph-sign.gone { translate: 0 -110%; transition: translate 0.36s cubic-bezier(0.5, 0, 0.9, 0.5); }
  .ph-flash.on { animation: ph-flash 0.5s ease-out; }
}
@keyframes ph-up { from { opacity: 0; translate: 0 10px; } }
@keyframes ph-drop { from { translate: 0 -130px; } }
@keyframes ph-stamp { 0% { scale: 2.3; opacity: 0; } 45% { scale: 0.86; opacity: 1; } 70% { scale: 1.1; } }
@keyframes ph-hang { 0% { translate: 0 -110%; rotate: 0deg; } 34% { translate: 0 0; rotate: 2.2deg; } 55% { rotate: -1.5deg; } 76% { rotate: 0.8deg; } 100% { rotate: 0deg; } }
@keyframes ph-flash { from { opacity: 0.85; } }
@media (max-width: 620px) { .ph-place { display: none; } }
@media (max-width: 420px) { .ph button.ph-steps { gap: 3px; padding: 0 7px; } .ph-steps > .slot { width: 28px; height: 28px; } .ph-right { gap: 8px; } .ph button.ph-task { font-size: 16px; } .ph-note .line { font-size: 18px; } .ph-sign b { font-size: 26px; } .ph-sign > .board { padding: 15px 20px 18px; } }
@media (max-width: 359px) { .ph button.ph-steps { gap: 1px; } .ph-steps > .slot { width: 24px; height: 24px; } }
/* A phone held sideways: little height, and a question stands at the side */
@media (max-height: 480px) and (min-width: 560px) {
  .ph { --top: max(8px, env(safe-area-inset-top)); --low: max(12px, env(safe-area-inset-bottom)); }
  .ph button.ph-task { font-size: 16px; }
  .ph-sign > .cords { height: calc(var(--top) + 18px); } .ph-sign > .board { padding: 11px 24px 14px; } .ph-sign b { font-size: 25px; } .ph-sign .faces { margin-top: 4px; } .ph-sign .faces canvas { width: 48px; height: 48px; }
  .ph.under > :not(.ph-tools) { display: none; }
  .ph.under > .ph-tools { top: var(--top); inset-inline: var(--side) auto; }
  .ph-note { padding: 9px 18px 10px; } .ph-note > .pic { width: 46px; height: 46px; }
}
`;

// A strip of cloth with a swallow's tail, hanging in from above the page
const ribbon = (w, h) => [
  `M2 -14L${w - 2} -14L${w - 1} ${h - 2}L${w / 2} ${h - 15}L1 ${h}Z`,
  `M2 -14C4 ${h * 0.3} 0 ${h * 0.7} 1 ${h}L${w / 2} ${h - 15}L${w - 1} ${h - 2}C${w + 1} ${h * 0.6} ${w - 4} ${h * 0.3} ${w - 2} -14`,
];
const SHOWN = 3500;
const tape = (b, w) => { b.at(w * 0.5, -1, 0, () => { b.fill("M-34 -10L33 -8L35 9L-32 8Z", "#e9b8a4d9", { streaks: false }); }); };

export function createHud(host, { dir = "ltr", support = "en", lang = "es", words: W, touch = false, skip = W.leave, onLeave, onNotes, onMenu, onHelp, onBag, onUse } = {}) {
  const sheet = style(host, CSS), root = make("div", "ph"), frames = [];
  root.lang = support; root.dir = dir;
  const paper = (el, options) => { const f = paperFrame(el, options); frames.push(f); return f; };
  const add = (tag, className, ...inside) => { const e = make(tag, className); e.append(...inside); e.hidden = true; root.append(e); return e; };
  const button = (className, label, act, ...inside) => { const b = add("button", className, ...inside); if (label) b.setAttribute("aria-label", label); b.onclick = () => { b.blur(); act?.(); }; return b; };

  const left = add("div", "ph-left"), leave = button("ph-leave", skip, onLeave, sign(away, 96, "icon"), make("span", "word", skip)), place = add("div", "ph-place", make("span"));
  leave.hidden = place.hidden = false;
  left.append(leave, place);
  const right = add("div", "ph-right"), steps = button("ph-steps", "", onNotes), menu = button("ph-menu", W.menu, onMenu, sign(gear, 96, "icon"));
  steps.hidden = menu.hidden = false;
  right.append(steps, menu);
  const tools = add("div", "ph-tools"), help = button("ph-help", W.help, onHelp, sign(chat, 96, "icon")), held = make("span", "held"), bag = button("ph-bag", "", onBag, sign(pack, 96, "icon"), held);
  help.hidden = false; held.hidden = true;
  tools.append(help, bag);
  const task = button("ph-task", "", onNotes), face = make("canvas", "face"), says = make("span", "words"), what = make("span"), got = make("span", "got"), way = sign(pointer, 90, "way");
  face.setAttribute("aria-hidden", "true"); what.setAttribute("aria-live", "polite");
  says.append(what, got); task.append(face, says, way);
  const tag = button("ph-tag", "", onUse), label = make("span"), glass = sign(magnifier, 96, "glass");
  tag.append(label);
  const note = add("div", "ph-note"), hint = add("div", "ph-hint", make("span")), flash = add("div", "ph-flash");
  note.setAttribute("role", "status");
  flash.hidden = false; flash.addEventListener("animationend", () => flash.classList.remove("on"));
  host.append(root);
  paper(leave, { fill: P.coral, line: 4.4, seed: 20, cut: (w, h) => (h > w ? ribbon(w, h) : null) });
  // On something this small a crooked hand shows, so these are its straighter tries
  paper(place, { seed: 47, line: 4.4 }); paper(steps, { seed: 37, line: 4.4 }); paper(menu, { seed: 20, line: 4.4 }); paper(help, { seed: 37, line: 4.4 }); paper(bag, { seed: 20, line: 4.4 });
  paper(task, { seed: 9, line: 4.4, over: tape }); paper(tag, { fill: P.mustard, seed: 20, line: 4.4 }); paper(note, { seed: 10 }); paper(hint, { seed: 68 });

  let quiet = false, corners = false, card = null, timer = 0, slots = [], goal = null, ahead = 0, tagged = false, noted = false, hinted = false, due = false, told = null, clock = 0;
  // What is on show: behind a card nothing but the buttons in the corners, or
  // not even those, and only the sign while it hangs. At the foot of the page
  // there is one thing at a time: a note, then what to do, then how to walk.
  function show() {
    const on = !quiet && !card;
    for (const e of [left, right, tools]) e.hidden = Boolean(card) || (quiet && !corners);
    task.hidden = !on || noted || !due;
    root.classList.toggle("under", quiet && corners);
    hint.hidden = !on || noted || due || !hinted;
    tag.hidden = !on || !tagged;
    note.hidden = quiet || !noted;
    if (card) card.hidden = quiet;
    // The last two leave by themselves. What was covered up starts again.
    const read = task.hidden ? (hint.hidden ? null : hint) : task;
    if (read === told) return;
    clearTimeout(clock); told = read;
    if (read) clock = setTimeout(() => { if (read === task) due = false; else hinted = false; show(); }, SHOWN);
  }
  const arrive = () => { if (!reduced()) for (const e of [left, right, tools]) { e.classList.add("ph-drop"); e.addEventListener("animationend", () => e.classList.remove("ph-drop"), { once: true }); } };
  function lift() {
    if (!card) return;
    const old = card, still = reduced();
    clearTimeout(timer); card = null;
    old.classList.add("gone"); old.disabled = true;
    setTimeout(() => { old.frame.stop(); old.remove(); }, still ? 0 : 380);
    show(); arrive();
  }
  const api = {
    // The name of the place, on the strip beside the bookmark. With `sign` it
    // also hangs down for a moment: { title, help, about, faces }
    place(name, board = null, own = lang) {
      native(place.lastElementChild, own).textContent = name;
      if (card) { clearTimeout(timer); card.frame.stop(); card.remove(); card = null; }
      if (!board) return show();
      const cords = make("canvas", "cords"), b = make("span", "board"), title = native(make("b", "", board.title), lang), faces = make("span", "faces");
      b.append(title, make("small", "", board.help), make("i", "", board.about), faces);
      for (const paint of board.faces ?? []) { const c = make("canvas"); c.width = c.height = 120; paint(c); faces.append(c); }
      card = make("button", "ph-sign"); card.append(cords, b); card.onclick = lift;
      root.append(card);
      const f = paper(b, { seed: 19, over: (p, w) => { for (const x of [w * 0.16, w * 0.84]) { p.dot(x, 11, 5.5, 5.5, "#0b090c"); p.ink(`M${x} 11L${x} -12`, 4, { tip: 1, again: 0, from: 0, to: 0 }); } } });
      card.frame = f;
      // Two cords, up and out of the page
      const w = cords.clientWidth, h = cords.clientHeight, d = Math.min(devicePixelRatio, 2), ctx = cords.getContext("2d");
      cords.width = w * d; cords.height = h * d; ctx.scale(d, d); ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.strokeStyle = "#0b090c";
      for (const x of [w * 0.16, w * 0.84]) { ctx.beginPath(); ctx.moveTo(x + (x < w / 2 ? 5 : -4), -4); ctx.quadraticCurveTo(x - 2, h * 0.5, x, h + 2); ctx.stroke(); }
      timer = setTimeout(lift, 4200);
      show();
    },
    lift,
    get hanging() { return Boolean(card); },
    // One stamp for every step: [{ kind: "ask" | "errand", how }]
    steps(list, label) {
      steps.setAttribute("aria-label", label);
      const old = slots;
      slots = list.map((s, i) => {
        const key = `${s.kind} ${s.how}`, was = old[i];
        if (was?.key === key) return was;
        const c = sign(stampOf(s.kind, s.how), 88, "slot"), done = s.how && s.how !== "now";
        // Nobody presses a stamp on quite straight
        if (done && s.how !== "skip") { c.style.rotate = `${[-9, 7, -5, 10, -7][i % 5]}deg`; if (was) c.classList.add("landed"); }
        return { key, c };
      });
      for (const c of [...steps.querySelectorAll(".slot")]) if (!slots.some((s) => s.c === c)) c.remove();
      steps.append(...slots.map((s) => s.c));
    },
    // The backpack, with how many things are in it
    bag(count, label) {
      bag.hidden = false;
      held.hidden = !count; held.textContent = count;
      bag.setAttribute("aria-label", count ? `${label}: ${count}` : label);
    },
    // What to do now. `to` is who or what the arrow points to, `paint` draws
    // whoever it is about, and `got` are the things that are already done with.
    // It is only shown again when it says something else.
    task({ text, lang: own = lang, to = null, paint = null, icon = null, got: done = [], label = "" }) {
      if (text !== what.textContent) { due = true; told = null; }
      what.textContent = text; native(what, own);
      face.width = face.height = 120;
      if (paint) paint(face); else { const c = sign(icon ?? query, 120); face.getContext("2d").drawImage(c, 0, 0); }
      got.replaceChildren(...done.map((item) => picture(item))); got.hidden = !done.length;
      task.setAttribute("aria-label", `${text} ${label}`.trim());
      goal = to; way.style.visibility = "hidden"; way.hidden = !to;
      show();
    },
    // The tag over whatever is in reach: words, or a glass if it can be looked at
    tag(text, { look = false } = {}) {
      tagged = Boolean(text);
      if (text) { label.replaceChildren(look ? glass : text); tag.classList.toggle("look", look); if (look) tag.setAttribute("aria-label", text); else tag.removeAttribute("aria-label"); }
      show();
    },
    // Something to read for a while, while you carry on walking
    note(told) {
      noted = Boolean(told);
      if (told) {
        const { name, line, help, item } = told, side = make("span"), b = make("b", "", name), l = native(make("span", "line", line), told.lang ?? lang);
        if (told.own) native(b, lang);
        side.append(b, l); if (help) side.append(native(make("span", "help", help), support));
        for (const c of note.querySelectorAll(":scope > span, :scope > .pic")) c.remove();
        if (item) note.append(picture(item)); note.append(side);
        hinted = false;
      }
      show();
    },
    hint(text) { hinted = Boolean(text); if (text) hint.lastElementChild.textContent = text; show(); },
    // Out of the way of a card, or back again
    quiet(on, left = false) { quiet = on; corners = left; show(); },
    flash() { flash.classList.remove("on"); void flash.offsetWidth; flash.classList.add("on"); },
    // Once a frame: the tag follows whatever it hangs over, the arrow turns
    frame(world) {
      const moving = Math.hypot(world.me.dx, world.me.dz) > 0.5;
      if (moving && card) lift();
      if (moving && hinted) api.hint(null);
      if (!tag.hidden && world.near) {
        const { x, y } = world.above(world.near), w = tag.offsetWidth, h = tag.offsetHeight;
        tag.style.transform = `translate(${Math.round(Math.max(12, Math.min(root.clientWidth - w - 12, x - w / 2)))}px, ${Math.round(Math.max(12, y - h))}px)`;
      }
      if (goal && !task.hidden && (ahead = (ahead + 1) % 3) === 0) {
        const to = world.toward(goal), near = !to || to.far < 2.1;
        way.style.visibility = near ? "hidden" : "visible";
        if (!near) way.style.rotate = `${Math.round((to.turn * 180) / Math.PI / 4) * 4}deg`;
      }
    },
    stop() { clearTimeout(timer); clearTimeout(clock); card?.frame.stop(); for (const f of frames) f.stop(); root.remove(); sheet.remove(); },
    root,
  };
  api.hint(touch ? W.walkTouch : W.walkKeys);
  return api;
}
