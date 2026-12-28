import { P } from "./brush";
import { make, native as foreign, picture, reduced, scrawl, sideways, sign, style as sheet } from "./dom";
import { PAPERS, SLIPS } from "./forms";
import { paperFrame } from "./frame";
import { cross, mic, speaker, stamp, tick } from "./marks";

// The card a question is asked on. What is right is for quiz.js to say; this
// shows it and passes on what is tapped. It brings its own few words along from
// the page (`words`), and the page also lends it a voice and an ear, as those
// belong to the app:
//   speak(text, { who, done })    false if there is no voice for it, and
//                                 done(false) if it turned out to be silent
//   listen({ target, ready, text, fail })
//                                 returns how to stop, or null if it cannot
//   grade(text, question)         { grade: "full", "part" or "miss", reply, tip },
//                                 or a promise of it
// As in the live game, whoever asks reads the question out, and what they say
// to an answer too. Whatever is said aloud counts, and the story goes on.
//   sound(name)                   "open", "pick", "right" or "wrong"
export const CARD_CSS = `
.pq { position: fixed; z-index: 3; left: 50%; bottom: max(24px, env(safe-area-inset-bottom)); transform: translateX(-50%); width: min(600px, calc(100vw - 32px)); box-sizing: border-box; padding: 18px 12px 14px; }
.pq [hidden] { display: none !important; }
.pq[dir="rtl"] [lang] { text-align: right; } .pq[dir="rtl"] .pq-form [lang] { text-align: start; } .pq[dir="rtl"] .brief [lang] { text-align: center; }
.pq button { font: inherit; color: inherit; background: none; border: 0; margin: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.pq button:disabled { cursor: default; }
.pq button:focus-visible { outline: 3px solid #4a79b4; outline-offset: 5px; border-radius: 12px; }
.pq-who { display: flex; align-items: center; gap: 12px; padding: 0 10px; font-weight: 700; font-size: 17px; min-height: 26px; }
.pq-who > canvas { width: 84px; height: 84px; margin-block: -54px -14px; margin-inline: -8px 0; }
.pq-shut { width: 44px; height: 44px; margin-block: -10px !important; margin-inline: auto -6px !important; font-size: 20px !important; font-weight: 700; }
.pq-in { max-height: min(70vh, 580px); max-height: min(70dvh, 580px); overflow: hidden auto; overscroll-behavior: contain; padding: 4px 10px 13px; }
.pq-ask { display: flex; align-items: flex-start; gap: 8px; margin-top: 9px; }
.pq-line { margin: 0; flex: 1; font-weight: 700; font-size: 21px; line-height: 1.3; text-wrap: pretty; }
.pq-say { flex: none; width: 44px; height: 44px; margin-block: -8px !important; margin-inline: 0 -4px !important; padding: 7px; }
.pq-say canvas { width: 30px; height: 30px; display: block; }
.pq-help { margin: 3px 0 0; font-size: 16px; line-height: 1.35; opacity: 0.8; }
.pq-ear { display: flex; align-items: center; gap: 14px; margin-top: 12px; }
.pq-ear > button { flex: none; width: 62px; height: 62px; display: grid; place-items: center; }
.pq-ear > button canvas:last-child { width: 44px; height: 44px; }
.pq-ear > div { flex: 1; min-width: 0; }
.pq-words { margin: 0; font-weight: 700; font-size: 19px; line-height: 1.35; }
.pq-scrawl { display: block; width: 100%; height: 34px; }
.pq-links { display: flex; flex-wrap: wrap; gap: 0 18px; }
.pq-link { white-space: nowrap; text-align: start; min-height: 44px; padding: 4px 0; font-size: 16px !important; text-decoration: underline; text-underline-offset: 3px; }
.pq-reply { margin: 12px 0 0; padding: 10px 14px; font-weight: 700; font-size: 17px; line-height: 1.35; }
.pq-reply small, .pq-slip small { display: block; margin-top: 2px; font-weight: 400; font-size: 15px; opacity: 0.85; }
.pq-body { margin-top: 16px; }
.pq-slips { display: grid; gap: 13px; }
.pq-slip { position: relative; min-height: 48px; padding: 10px 16px; text-align: start; font-weight: 700 !important; font-size: 17px !important; line-height: 1.3 !important; }
.pq-slip > span { display: block; text-align: start; }
.pq-slips.pics span, .pq-slips.fate span, .pq-slips.brief span { text-align: center !important; }
.pq-slips.taped { gap: 18px; padding-top: 6px; }
.pq-slips.taped .pq-slip:nth-child(odd) { rotate: -0.7deg; }
.pq-slips.taped .pq-slip:nth-child(even) { rotate: 0.6deg; }
.pq-slips.taped .pq-slip { padding: 14px 16px 11px; }
.pq-slips.pics, .pq-slips.fate, .pq-slips.brief { grid-template-columns: repeat(3, 1fr); }
.pq-slips.brief .pq-slip { text-align: center; padding: 10px 8px; }
.pq-slips.pics .pq-slip { min-height: 108px; padding: 8px 6px; display: grid; justify-items: center; align-content: center; text-align: center; }
.pq-slips.pics .pq-slip > canvas.pic { width: 100%; max-width: 116px; height: 84px; object-fit: contain; }
.pq-slips.fate .pq-slip { min-height: 150px; padding: 78px 12px 16px; text-align: center; text-wrap: balance; font-size: 16px !important; }
.pq-slip.out > span, .pq-slip.out > small, .pq-slip.out > canvas.pic { opacity: 0.42; }
.pq-slip.done:not(.right) { opacity: 0.5; }
.pq-slip > canvas.mark { position: absolute; inset-inline-end: 8px; top: 50%; width: 32px; height: 32px; margin-top: -16px; }
.pq-slips.pics .mark, .pq-slips.fate .mark, .pq-slips.brief .mark { inset-inline-end: -4px; top: 12px; width: 36px; height: 36px; } .pq-slips.brief .mark { inset-inline-end: -9px; top: 5px; width: 32px; height: 32px; }
.pq-slips .pq-slip.marked { padding-inline-end: 46px; }
.pq-slips.pics .pq-slip.marked { padding-inline-end: 6px; } .pq-slips.fate .pq-slip.marked { padding-inline-end: 9px; } .pq-slips.brief .pq-slip.marked { padding-inline-end: 8px; }
.pq-form { padding: 14px 18px 16px; }
.pq-form[dir="rtl"] > canvas { scale: -1 1; }
.pq-form > b { display: block; font-size: 17px; line-height: 1.25; }
.pq-form.pad, .pq-form.script { padding-top: 27px; } .pq-form.card { padding-top: 34px; } .pq-form.ticket { padding-inline-end: 62px; } .pq-form.notes { padding-inline-start: 42px; } .pq-form.ledger { padding-inline-start: 50px; }
.pq-row { display: flex; align-items: center; gap: 10px; margin-top: 8px; font-size: 16px; }
.pq-row > span { flex: none; width: 34%; line-height: 1.2; }
.pq-form.script .pq-row > span { width: 26%; min-width: 62px; }
.pq-gap { position: relative; flex: 1; min-width: 0; min-height: 44px; padding-block: 6px !important; padding-inline: 10px 34px !important; text-align: start; font-weight: 700 !important; line-height: 1.2 !important; color: #2c4c86 !important; border-radius: 10px; box-shadow: inset 0 -3px 0 #0b090c; }
.pq-gap.now { background: #f3c15f99; }
.pq-form.ticket .pq-gap.now { background: #fff4e4b3; }
.pq-gap > canvas { position: absolute; inset-inline-end: 4px; top: 50%; width: 28px; height: 28px; margin-top: -14px; }
.pq-form.news { padding-top: 12px; }
.pq-form.news > b { text-align: center; font-size: 18px; margin-bottom: 14px; }
.pq-form.news .pq-rows { display: flex; flex-wrap: wrap; gap: 8px; }
.pq-form.news .pq-row { flex: 1 1 auto; margin: 0; } .pq-form.news .pq-row > span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.pq-form.news .pq-gap { font-size: 21px !important; min-width: 128px; }
.pq-bank { display: flex; flex-wrap: wrap; gap: 13px; margin-top: 18px; }
.pq-bank .pq-slip { flex: 0 1 auto; min-height: 46px; padding: 8px 15px; }
.pq-bank .pq-slip.marked { padding-inline-end: 44px; }
.pq-eg { margin: 0; font-size: 16px; line-height: 1.35; } .pq-eg b { display: block; font-size: 19px; }
.pq-talk { display: flex; align-items: center; gap: 14px; margin-top: 14px; }
.pq-mic { white-space: nowrap; display: flex; align-items: center; gap: 10px; min-height: 58px; padding-block: 6px !important; padding-inline: 14px 22px !important; font-weight: 700 !important; font-size: 18px !important; }
.pq-mic canvas.icon { width: 40px; height: 40px; }
.pq-mic.on canvas.icon { animation: pq-beat 0.8s ease-in-out infinite; }
.pq-note { margin: 0; font-size: 16px; line-height: 1.35; flex: 1; }
.pq-tip { margin: 10px 0 0; font-size: 16px; line-height: 1.35; font-style: italic; }
.pq-foot { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 3px 10px 0; min-height: 54px; }
.pq-go { min-height: 46px; margin-block: 4px !important; margin-inline: auto 0 !important; padding: 8px 22px !important; font-weight: 700 !important; font-size: 17px !important; }
.pq-go + .pq-go { margin-inline-start: 0 !important; }
@media (min-width: 760px) and (min-height: 481px) { .pq.wide { width: 700px; } .pq.wide .pq-body { display: grid; grid-template-columns: 1fr 200px; gap: 20px; } .pq.wide .pq-bank { flex-direction: column; margin-top: 4px; } .pq.wide.over .pq-body { display: block; } }
@media (prefers-reduced-motion: no-preference) {
  .pq { animation: pq-up 0.2s ease-out; }
  .pq .no { animation: pq-no 0.36s ease-out; }
  .pq .yes { animation: pq-yes 0.34s ease-out; }
}
@media (prefers-reduced-motion: reduce) { .pq-mic.on canvas.icon { animation: none; } }
@keyframes pq-up { from { opacity: 0; translate: 0 12px; } }
@keyframes pq-no { 20% { translate: -7px 0; } 45% { translate: 6px 0; } 70% { translate: -4px 0; } }
@keyframes pq-yes { 40% { scale: 1.035; } }
@keyframes pq-beat { 50% { scale: 1.14; } }
@media (max-width: 420px) { .pq-talk { flex-wrap: wrap; gap: 8px 14px; } .pq-note { flex: 1 1 130px; } .pq-line { font-size: 19px; } .pq-slip { font-size: 16px !important; } .pq-row > span { width: 32%; font-size: 15px; } .pq-slips.pics, .pq-slips.fate, .pq-slips.brief { gap: 11px; } .pq-slips.fate .pq-slip { font-size: 14px !important; padding-left: 9px; padding-right: 9px; } }
@media (max-width: 359px) { .pq-link { font-size: 15px !important; } .pq-go { padding: 8px 17px !important; } .pq-links { gap: 0 14px; } .pq-ear { gap: 12px; } }
/* A phone held sideways: the card stands at the side, not across everything,
   and whoever is asking is next to it */
@media (max-height: 480px) and (min-width: 560px) {
  .pq { left: auto; right: max(12px, env(safe-area-inset-right)); bottom: 10px; transform: none; width: min(470px, 62vw); padding: 10px 8px 6px; }
  .pq-who { position: absolute; inset-inline-end: 6px; top: 10px; z-index: 1; padding: 0; } .pq-who > canvas, .pq-who > span { display: none; } .pq-shut { margin: -4px 0 0 !important; }
  .pq-in { max-height: calc(100dvh - 92px); } .pq-ask { margin-top: 2px; padding-inline-end: 40px; } .pq-line { font-size: 18px; line-height: 1.25; }
  .pq-ear { margin-top: 6px; } .pq-ear > button { width: 52px; height: 52px; } .pq-ear > button canvas:last-child { width: 36px; height: 36px; } .pq-words { font-size: 17px; }
  .pq-body { margin-top: 11px; } .pq-reply { margin-top: 8px; padding: 6px 12px; font-size: 16px; }
  .pq-slips { gap: 10px; } .pq-slip { min-height: 44px; padding: 7px 14px; font-size: 16px !important; } .pq-slips.taped { gap: 13px; } .pq-slips.taped .pq-slip { padding-top: 11px; padding-bottom: 8px; }
  .pq-slips.pics .pq-slip { min-height: 84px; } .pq-slips.pics .pq-slip > canvas.pic { height: 58px; } .pq-slips.fate .pq-slip { min-height: 124px; padding-top: 70px; padding-bottom: 8px; }
  .pq.wide .pq-body { display: grid; grid-template-columns: 1fr 138px; gap: 14px; } .pq.wide.over .pq-body { display: block; } .pq.wide .pq-bank { flex-direction: column; flex-wrap: nowrap; margin-top: 2px; gap: 9px; } .pq-bank .pq-slip { min-height: 44px; padding: 6px 12px; line-height: 1.15 !important; }
  .pq-form { padding: 10px 14px 12px; } .pq-form.ticket { padding-inline-end: 54px; } .pq-form.pad, .pq-form.script { padding-top: 23px; } .pq-form.notes { padding-inline-start: 38px; } .pq-form.ledger { padding-inline-start: 44px; } .pq-row { margin-top: 4px; font-size: 15px; gap: 8px; } .pq-form.news .pq-gap { font-size: 18px !important; min-width: 100px; }
  .pq-mic { min-height: 50px; } .pq-foot { min-height: 48px; }
}
`;

// Writing that runs its own way, whichever that is
let tongue = "es";
const native = (e) => foreign(e, tongue);

const rtl = (lang) => (/^(ar|he|fa|ur)\b/.test(lang) ? "rtl" : "ltr");
// `lang` is the language being learned, `support` the one it is explained in
export function createAsk(host, { lang = "es", support = "en", words: W, speak = () => false, listen = () => null, grade = () => ({ grade: "full" }), sound = () => {}, touch = false }) {
  const look = sheet(host, CARD_CSS);
  let now = null, english = false, box = null, stop = null, frames = [];
  const paper = (el, options) => { const f = paperFrame(el, options); frames.push(f); return f; };
  // Drawn once it has a size
  const later = (el, options) => { const f = {}; requestAnimationFrame(() => { if (el.isConnected) Object.assign(f, paper(el, options)); if (f.fill) f.tint?.(f.fill); }); return f; };
  const tint = (f, color) => { f.fill = color; f.tint?.(color); };
  const quiet = () => { stop?.(true); stop = null; speak(null); };

  function shut() {
    if (!now) return;
    quiet();
    for (const f of frames) f.stop();
    frames = [];
    box.remove();
    box = null; now = null;
  }
  // `face` paints whoever asks, or is left out when it is a thing
  // `react` hears at once how it went, `end` once they are ready to go on, and
  // `leave` if they walk off in the middle: it can be opened again as it was
  function card({ who: id, name, face, leave, wide = false }) {
    shut();
    tongue = lang;
    const k = {};
    now = { k, leave, id };
    box = make("section", wide ? "pq wide" : "pq");
    box.lang = support; box.dir = rtl(support);
    box.setAttribute("role", "dialog"); box.setAttribute("aria-label", name);
    const who = make("div", "pq-who"), inside = make("div", "pq-in"), close = make("button", "pq-shut", "✕");
    if (face) { const c = make("canvas"); c.width = c.height = 186; c.setAttribute("aria-hidden", "true"); face(c); who.append(c); }
    who.append(make("span", "", name), close);
    close.setAttribute("aria-label", W.close);
    close.onclick = () => { const was = now; shut(); was.leave?.(); };
    // What is asked, or said
    const top = make("div", "pq-ask");
    k.line = make("p", "pq-line"); native(k.line); k.line.setAttribute("aria-live", "polite");
    k.voice = make("button", "pq-say"); k.voice.append(sign(speaker)); k.voice.setAttribute("aria-label", W.hear);
    k.voice.onclick = () => say(k.line.textContent, k.voice);
    top.append(k.line, k.voice);
    k.help = make("p", "pq-help"); foreign(k.help, support);
    inside.append(top, k.help);
    k.body = make("div", "pq-body");
    k.foot = make("div", "pq-foot");
    k.english = make("button", "pq-link", ""); k.english.onclick = () => { english = !english; translate(); };
    k.foot.append(k.english);
    box.append(who, inside, k.foot);
    return { k, inside };
  }
  // Somebody with something to say, and what can be said back:
  // `line` [text, help], `choices` [[text, act], ...]
  function talk({ who, name, face, line: said, choices, leave }) {
    const { k, inside } = card({ who, name, face, leave }), list = make("div", "pq-slips");
    box.dataset.kind = "talk";
    k.slips = choices.map(([text, act], i) => {
      const b = make("button", "pq-slip"), s = make("span", "", text);
      native(s); b.append(s); b.onclick = () => { sound("pick"); act(); };
      later(b, { fill: SLIPS.plain.fill, line: 3.6, seed: 9 + i * 7, shadow: false });
      return b;
    });
    list.append(...k.slips); k.body.append(list); inside.append(k.body);
    host.append(box); paper(box, {});
    line(said); translate(); sound("open"); say(said[0], k.voice);
    if (!touch) k.slips[0].focus({ preventScroll: true });
  }
  function open({ quiz, who, name, face, react, end, leave }) {
    const { q } = quiz, { k, inside } = card({ who, name, face, leave, wide: q.kind === "form" });
    Object.assign(now, { quiz, react, end, heard: q.words === "shown", active: 0 });
    k.voice.hidden = Boolean(q.hear);
    if (q.hear) inside.append(ear(q.hear));
    k.reply = make("p", "pq-reply"); k.reply.setAttribute("role", "status"); k.reply.hidden = true; k.said = make("span"); k.reply.append(k.said);
    inside.append(k.reply, k.body);
    k.go = make("button", "pq-go"); k.goes = make("span"); k.go.append(k.goes);
    k.skip = make("button", "pq-link", W.skip); k.skip.hidden = true;
    k.foot.append(k.skip, k.go);
    k.go.hidden = true;
    host.append(box);
    paper(box, {});
    later(k.reply, { fill: "#ffe3dc", line: 3, seed: 17, shadow: false });
    later(k.go, { fill: P.mustard, line: 4.4, seed: 9 });
    ({ form, say: aloud })[q.kind]?.() ?? answers();
    if (quiz.over) finished(quiz.end.how === "right" ? q.yes : null, true); else line(q.ask);
    translate();
    sound("open");
    if (!quiz.over) { if (q.hear) play(); else say(q.ask[0], k.voice); }
    if (!touch) (k.body.querySelector("button:not(:disabled)") ?? k.go).focus({ preventScroll: true });
  }
  const line = ([text, help = ""]) => { now.k.line.textContent = text; now.k.told = help; };
  function translate() {
    const { k } = now;
    k.english.textContent = english ? W.hide : W.english;
    k.help.textContent = k.told ?? "";
    k.help.hidden = !english || !k.told;
    for (const s of box.querySelectorAll("small[data-help]")) s.hidden = !english;
    k.english.hidden = !k.told && !box.querySelector("small[data-help]");
  }
  const small = (text) => { const s = make("small", "", text); foreign(s, support); s.dataset.help = "1"; s.hidden = !english; return s; };
  // Reads something out, with the sound spreading from that button
  function say(text, button, options = {}) {
    const mine = now, c = button.querySelector("canvas:last-child");
    let beat = 0;
    clearInterval(mine.beat);
    const turn = (mine.turn = (mine.turn ?? 0) + 1);
    mine.rest?.();
    mine.rest = () => stamp(c, speaker);
    const ok = speak(text, { ...options, who: mine.id, done: (heard) => { if (now !== mine || mine.turn !== turn) return; clearInterval(mine.beat); mine.rest(); options.done?.(heard); } });
    if (ok && !reduced()) mine.beat = setInterval(() => (box?.contains(c) ? stamp(c, (b) => speaker(b, (beat = (beat + 1) % 3))) : clearInterval(mine.beat)), 220);
    return ok;
  }

  // ── What is only heard ──
  function ear([, help]) {
    const { k } = now, row = make("div", "pq-ear"), b = make("button"), side = make("div"), links = make("div", "pq-links");
    b.append(sign(speaker, 120)); b.setAttribute("aria-label", W.replay); b.onclick = () => play();
    later(b, { fill: P.sky, line: 4, seed: 21 });
    k.words = make("p", "pq-words"); native(k.words);
    k.scrawl = make("canvas", "pq-scrawl"); k.scrawl.setAttribute("role", "img"); k.scrawl.setAttribute("aria-label", W.hidden);
    k.show = make("button", "pq-link", W.show); k.show.onclick = () => { now.heard = true; written(); };
    links.append(k.show);
    k.heardHelp = small(help ?? "");
    side.append(k.words, k.scrawl, k.heardHelp, links);
    row.append(b, side);
    k.ear = b;
    requestAnimationFrame(() => { if (k.scrawl.isConnected) { scrawl(k.scrawl, now.quiz.q.hear[0].length); written(); } });
    return row;
  }
  function written() {
    const { k, quiz, heard } = now;
    k.words.textContent = heard ? quiz.q.hear[0] : "";
    k.words.hidden = !heard; k.scrawl.hidden = heard; k.show.hidden = heard;
    // What it means would give it away before the words themselves
    k.heardHelp.textContent = heard ? quiz.q.hear[1] ?? "" : "";
  }
  function play() {
    const { quiz, k } = now;
    const ok = say(quiz.q.hear[0], k.ear, { done: (heard) => { if (!heard || quiz.q.words === "later") { now.heard = true; written(); } } });
    // No voice for it on this device: then it has to be read
    if (!ok) { now.heard = true; written(); }
  }

  // ── Answers to choose from ──
  function slip(option, i, field, look, act) {
    const b = make("button", "pq-slip"), style = SLIPS[look] ?? SLIPS.plain;
    if (option.pic) { b.append(picture(option.pic)); b.setAttribute("aria-label", option.text ?? option.pic); }
    else { const s = make("span", "", option.text); native(s); b.append(s); }
    if (option.help && !option.pic) b.append(small(option.help));
    b.paper = later(b, { fill: style.fill, line: 3.6, seed: 9 + i * 7 + field * 3, shadow: false, trim: style.trim && ((g, w, h) => style.trim(g, w, h, i)), over: style.over });
    b.onclick = () => act(i, b);
    if (now.quiz.out(i, field)) struck(b);
    return b;
  }
  const mark = (b, drawing) => { b.querySelector(".mark")?.remove(); b.classList.add("marked"); b.append(sign(drawing, 80, "mark")); };
  const struck = (b) => { b.classList.add("out"); b.disabled = true; mark(b, cross); };
  function answers() {
    const { quiz, k } = now, { q } = quiz, pics = quiz.lists[0].some((o) => o.pic), look = q.look ?? (q.kind === "odd" ? "taped" : "plain");
    // Three short ones fit next to each other
    const brief = look === "plain" && quiz.lists[0].length === 3 && quiz.lists[0].every((o) => (o.text ?? "").length < 11);
    const list = make("div", `pq-slips ${pics ? "pics" : look}${brief && !pics ? " brief" : ""}`);
    k.slips = quiz.lists[0].map((o, i) => slip(o, i, 0, look, (n, b) => {
      const was = quiz.pick(n);
      if (!was) return;
      if (was.kind === "right") return finished(was.reply);
      struck(b); shake(b);
      if (was.kind === "shown") finished(was.reply); else told(was.reply);
    }));
    list.append(...k.slips);
    k.body.append(list);
    return true;
  }
  const shake = (el) => { el.classList.remove("no"); void el.offsetWidth; el.classList.add("no"); };
  // What they say to a wrong answer. The question stays where it is.
  function told([text, help] = []) {
    const { k } = now;
    sound("wrong");
    k.reply.hidden = !text;
    if (!text) return;
    const s = make("span", "", text); native(s);
    k.said.replaceChildren(s, ...(help ? [small(help)] : []));
    translate();
    if (!touch) k.body.querySelector("button:not(:disabled)")?.focus({ preventScroll: true });
    k.reply.scrollIntoView({ block: "nearest" });
    say(text, k.voice);
  }

  // ── A form ──
  function form() {
    const { quiz, k } = now, { q } = quiz, look = PAPERS[q.look] ? q.look : "pad";
    const sheet = make("div", `pq-form ${look}`), rows = make("div", "pq-rows");
    sheet.dir = rtl(lang);
    if (q.title) { const t = make("b", "", q.title[0]); native(t); sheet.append(t); }
    k.gaps = q.fields.map((f, i) => {
      const row = make("div", "pq-row"), label = make("span", "", f.name[0]), gap = make("button", "pq-gap");
      native(label); native(gap);
      if (f.name[1]) label.append(small(f.name[1]));
      gap.onclick = () => { if (!quiz.sure(i)) { now.active = i; blanks(); } };
      row.append(label, gap);
      rows.append(row);
      return gap;
    });
    sheet.append(rows);
    k.bank = make("div", "pq-bank");
    k.body.append(sheet, k.bank);
    later(sheet, { fill: PAPERS[look].fill, line: 3.6, seed: 31, trim: PAPERS[look].trim });
    k.goes.textContent = W.check;
    k.go.onclick = hand;
    now.active = Math.max(0, quiz.filled.indexOf(null));
    blanks();
    return true;
  }
  // What stands in the blanks, and the words there are for the one in hand
  function blanks() {
    const { quiz, k } = now, { filled } = quiz;
    k.gaps.forEach((gap, i) => {
      const o = quiz.lists[i][filled[i]], name = quiz.q.fields[i].name[0];
      gap.textContent = o?.text ?? "";
      gap.classList.toggle("now", !quiz.over && i === now.active);
      gap.disabled = quiz.sure(i);
      gap.setAttribute("aria-label", `${name}: ${o?.text ?? W.empty}`);
      if (quiz.sure(i)) gap.append(sign(tick, 72));
    });
    for (const b of k.bank.children) b.paper.stop?.();
    k.bank.replaceChildren(...(quiz.over ? [] : quiz.lists[now.active].map((o, i) => {
      const b = slip(o, i, now.active, "plain", () => {
        quiz.fill(now.active, i);
        sound("pick");
        // On to the next empty one, if there is one
        const next = quiz.filled.findIndex((v, n) => v === null && n > now.active), any = quiz.filled.indexOf(null);
        if (next >= 0 || any >= 0) now.active = next >= 0 ? next : any;
        k.reply.hidden = true;
        blanks();
        if (!touch) (quiz.full ? k.go : k.bank.querySelector("button:not(:disabled)")).focus({ preventScroll: true });
      });
      if (filled[now.active] === i) b.paper.fill = "#fbe3ae";
      return b;
    })));
    k.go.hidden = !quiz.over && !quiz.full;
    translate();
  }
  function hand() {
    const { quiz, k } = now, was = quiz.check();
    if (!was) return;
    if (was.kind === "wrong") now.active = was.wrong[0];
    blanks();
    if (was.kind === "right" || was.kind === "shown") return finished(was.reply);
    for (const i of was.wrong) shake(k.gaps[i]);
    told(was.reply);
  }

  // ── Saying it aloud ──
  function aloud() {
    const { quiz, k } = now, { q } = quiz, eg = make("p", "pq-eg"), lead = make("span", "", W.example), b = make("b", "", `«${q.samples[0]}»`), row = make("div", "pq-talk"), button = make("button", "pq-mic"), label = make("span", "", W.speak), note = make("p", "pq-note");
    native(b); eg.append(lead, b);
    if (q.sampleHelp) eg.append(small(q.sampleHelp));
    // In the end what was said stands there instead of what could be
    k.mine = (heard) => { lead.textContent = W.you; b.textContent = `«${heard}»`; eg.querySelector("small")?.remove(); };
    note.setAttribute("role", "status");
    button.append(sign(mic, 96, "icon"), label);
    later(button, { fill: P.mustard, line: 4.4, seed: 25 });
    row.append(button, note);
    k.body.append(eg, row);
    k.skip.hidden = false;
    k.skip.onclick = () => { quiet(); quiz.leave(); finished(null); };
    const show = (how) => { button.disabled = how === "wait"; button.classList.toggle("on", how === "hears"); label.textContent = { wait: W.wait, hears: W.listening, again: W.retry }[how] ?? W.speak; };
    // No microphone, or it was not allowed: say it all the same, and go on
    const without = () => { stop = null; show(); note.textContent = W.noMic; row.classList.add("off"); label.textContent = W.said; button.onclick = () => finished(quiz.leave() && q.yes); };
    button.onclick = () => {
      if (stop) return stop();
      speak(null);
      note.textContent = ""; k.reply.hidden = true;
      const mine = now, here = () => now === mine && !quiz.over;
      stop = listen({
        target: q.samples[0],
        ready: () => { if (here()) show("hears"); },
        text: async (heard) => {
          if (!here()) return;
          stop = null;
          if (!heard) { show("again"); note.textContent = W.nothing; return; }
          show("wait"); k.skip.hidden = true;
          const was = await grade(heard, q);
          if (!here()) return;
          quiz.say(was.grade, heard); k.mine(heard);
          if (was.tip) k.body.append(foreign(make("p", "pq-tip", was.tip), support));
          finished(was.reply ?? (was.grade === "full" ? q.yes : q.no));
        },
        fail: () => { if (here()) without(); },
      });
      if (!stop) return without();
      show("wait");
    };
    return true;
  }

  // ── And then ── what they say to it, and a way on
  function finished(reply, again = false) {
    const { quiz, k } = now, { q } = quiz;
    clearInterval(now.beat);
    speak(null);
    box.classList.add("over");
    if (!again) { now.react?.(quiz.end.how); sound(quiz.end.how === "right" ? "right" : "pick"); }
    if (q.hear) { now.heard = true; if (k.show) k.show.hidden = true; written(); }
    k.reply.hidden = true; k.voice.hidden = false;
    if (k.slips) k.slips.forEach((b, i) => {
      b.disabled = true; b.classList.add("done");
      const o = quiz.lists[0][i];
      if (o.pic && o.text && !b.querySelector("span")) { const s = make("span", "", o.text); native(s); b.append(s); }
      if (quiz.filled[0] === i) { b.classList.add("right"); tint(b.paper, "#dcebc6"); mark(b, tick); if (!again) b.classList.add("yes"); }
    });
    if (k.gaps) blanks();
    if (q.kind === "say") k.body.querySelector(".pq-talk").hidden = true;
    line(reply?.[0] ? reply : q.ask);
    if (reply?.[0] && !again) say(reply[0], k.voice);
    k.skip.hidden = true; k.go.hidden = false; k.goes.textContent = W.go;
    k.go.onclick = () => { const was = now; shut(); was.end?.(); };
    translate();
    if (!touch) k.go.focus({ preventScroll: true });
    box.querySelector(".pq-in").scrollTop = 0;
  }

  // Up and down through whatever can be chosen, 1 to 9 for the answers
  const keys = (e) => {
    if (!now) return;
    if (e.key === "Escape") { e.stopImmediatePropagation(); return box.querySelector(".pq-shut").click(); }
    const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (by) {
      const all = [...box.querySelectorAll(".pq-body button:not(:disabled), .pq-go:not([hidden])")], i = all.indexOf(document.activeElement);
      e.preventDefault(); e.stopImmediatePropagation();
      all[(i + by + all.length) % all.length]?.focus();
    }
    const n = Number(e.key);
    if (n && !e.repeat) (now.k.slips ?? [...(now.k.bank?.children ?? [])])[n - 1]?.click();
  };
  addEventListener("keydown", keys);
  // How much of the page the card is lying on, for the picture to make room
  const covers = () => { if (!box) return {}; const r = box.getBoundingClientRect(); return sideways() ? { right: innerWidth - r.left } : { bottom: innerHeight - r.top }; };
  return { open, talk, shut, covers, stop() { shut(); removeEventListener("keydown", keys); look.remove(); }, get isOpen() { return Boolean(now); } };
}
