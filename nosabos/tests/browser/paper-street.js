// A walkable preview of the twelve paper places. The words are placeholders
// for trying out talking; the real game is not connected here.
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/700.css";
import { P } from "/src/components/RPGGame/paper/brush.js";
import { paperFrame } from "/src/components/RPGGame/paper/frame.js";
import { padlock, stampOf } from "/src/components/RPGGame/paper/marks.js";
import { createPaperWorld, paintFace } from "/src/components/RPGGame/paper/world.js";
import { MAPS } from "/src/components/RPGGame/paper/maps/index.js";
import { QUESTS } from "/src/components/RPGGame/paper/maps/quests.js";
import { createErrand } from "/src/components/RPGGame/paper/errand.js";
import { getItemName } from "/src/components/RPGGame/episodes/itemArt.js";
import { PLACES } from "./paper-places.js";
import { WORDS } from "./paper-quests.js";
import { createAsk } from "/src/components/RPGGame/paper/ask.js";
import { createHud } from "/src/components/RPGGame/paper/hud.js";
import { createPages } from "/src/components/RPGGame/paper/pages.js";
import { EPISODE_MANIFESTS } from "/src/components/RPGGame/episodes/manifests.js";
import { MAX_BASE_SCORE, starsForScore, xpForRun } from "/src/components/RPGGame/episodes/profile.js";
import { fillIn, PAPER_GAME_TEXT } from "/src/utils/paperGameText.js";
import { COMPANIONS } from "./paper-companions.js";
import { play, sounds } from "./paper-sounds.js";
import { createStory, gradeSpoken } from "/src/components/RPGGame/paper/quiz.js";
import { STORIES } from "./paper-questions.js";
import { listen, silent, speak } from "./paper-voice.js";

const $ = (id) => document.getElementById(id);
const touch = matchMedia("(pointer: coarse)").matches;
// The single page to open on a phone cannot reach the app's voices
if (silent) document.documentElement.classList.add("silent");
let near = null, open = null, turn = {}, viewing = false, job = null, story = null, past = [], closing = 0;
let ui = "en", W, hud, pages, ask;

const pets = { dog: "Dog", alien: "Alien", ghost: "Ghost", robot: "Robot", slime: "Slime", axolotl: "Axolotl" };
const names = { yachiru: "Yachiru", yoruichi: "Yoruichi", neko: "Neko", sheilfer: "Sheilfer", jiraiya: "Jiraiya", ...pets };
const query = new URLSearchParams(location.search), asked = query.get("pet");
const order = Object.keys(MAPS), street = "marketRush";
let map = MAPS[query.get("map")] ? query.get("map") : "movingDay", world = null, things = {}, moving = false;
async function enter(id, pet = world?.pet ?? (pets[asked] ? asked : "ghost")) {
  if (moving) return;
  moving = true;
  const build = await MAPS[id]();
  if (world) { clearTimeout(closing); pages.shut(); if (open) shut(); putAway(); world.dispose(); near = null; }
  map = id; turn = {}; things = PLACES[id].things;
  world = window.paper = createPaperWorld($("stage"), {
    build,
    companion: pet,
    everyone: true,
    onNear: (id) => { near = id; label(); },
    onUse: () => begin(),
    onFrame: (w) => (viewing ? tags(w) : hud.frame(w)),
  });
  $("place").textContent = PLACES[id].name;
  for (const b of $("all-places").children) b.setAttribute("aria-pressed", String(b.value === id));
  fresh();
  moving = false;
}

// ── The story ── questions and errands in turn: paper-questions.js has the
// order. What an errand asks for is in maps/quests.js, how it goes in
// errand.js, and everything said about it in paper-quests.js
const busy = () => story.errand && job.started;
// Who has something to say just now
const asker = () => (story.over ? null : story.quiz ? story.quiz.q.who : job.next);
const upper = (t) => t[0].toUpperCase() + t.slice(1), said = (id) => id.replace("item:", "");
function fresh() {
  job = window.errand = createErrand(QUESTS[map], QUESTS[map].spots);
  story = window.story = createStory(STORIES[map]);
  past = [];
  world.tidy();
  world.favour(null);
  // Who there is to meet, on the sign that hangs down as it opens
  const { name, objective } = EPISODE_MANIFESTS[map].copy, cast = [...new Set([...STORIES[map].map((q) => q.who), ...QUESTS[map].stages.flatMap((s) => s.ask ?? [])])].filter((who) => names[who]);
  hud.place(name.es, { title: name.es, help: ui === "es" ? "" : name[ui], about: objective[ui], faces: cast.map((who) => (c) => paintFace(c, who)) });
  setting();
}
// Lays out whatever is there to be found now, and puts the sign over whoever
// has something to say
function setting() {
  const { spots, marks = {} } = QUESTS[map], put = QUESTS[map].stages[job.stage].want, who = asker();
  if (busy()) {
    for (const item of job.held) if (!world.finds.held.includes(item)) world.take(item, { x: world.me.x + 1.2, y: world.me.y + 1.6, z: world.me.z });
    world.scatter(Object.entries(job.lying).filter(([item]) => !world.finds.state(item)).map(([item, spot]) => ({ item, ...spots[spot] })));
  }
  world.marks(busy() ? Object.entries(marks).filter(([id]) => job.missing.some((item) => put[item] === `mark:${id}`)).map(([id, [x, z]]) => ({ id, x, z })) : []);
  world.beckon(who, Boolean(story.quiz));
  const stage = QUESTS[map].stages[job.stage], seek = job.held.length < (stage.hold ?? 1) ? job.missing.filter((item) => item in job.lying).map((item) => `item:${item}`) : [];
  world.heed(who ? [who] : story.over ? [] : [...seek, ...(job.held.length ? [...job.missing.map((item) => put[item]), ...Object.keys(stage.trade ?? {})] : Object.keys(WORDS[map].clue ?? {}))]);
  slip();
  label();
}
const todo = () => { const who = asker(); return story.quiz?.q.go ?? (who ? [`Habla con ${names[who]}.`, `Talk to ${names[who]}.`] : story.over ? ["¡Muy bien!", "Well done!"] : WORDS[map].slip[job.stage]); };
function slip() {
  const who = asker(), done = busy() && !QUESTS[map].stages[job.stage].trade ? job.done : [];
  hud.bag(job.held.length, "Backpack");
  hud.steps(story.marks, `${W.notebook}: ${fillIn(W.progress, { done: story.step, total: story.size })}`);
  hud.task({ text: todo()[0], to: who, paint: names[who] && ((c) => paintFace(c, who)), icon: who ? null : stampOf("errand", "star"), got: done, label: W.notebook });
}
// On to the next step, with what to write about this one in the notebook
function onward(who, text) {
  past[story.step] = { who: names[who] ?? null, text };
  story.next();
  play("stamp");
  if (story.over) closing = setTimeout(finale, matchMedia("(prefers-reduced-motion: reduce)").matches ? 500 : 1700);
}
function finale() {
  const { name } = EPISODE_MANIFESTS[map].copy, part = story.best ? story.score / story.best : 0, points = part * MAX_BASE_SCORE;
  if (open) shut();
  putAway();
  world.hold(true); hud.quiet(true); hud.flash(); play("photo");
  pages.end({
    photo: (c) => world.photo(c), title: name.es, stars: starsForScore(points), percent: story.best ? Math.round(part * 100) : null, xp: xpForRun({ baseScore: points }),
    // Of three sentences the odd one out is the wrong one, so that is struck out
    missed: story.misses.slice(0, 3).map((m) => (m.primitive === "spot-the-mismatch" ? { said: m.expectedAnswer } : { right: m.expectedAnswer, said: m.userAnswer })),
    onAgain: () => fresh(), onGo: () => step(1),
  });
}
function notebook() {
  if (open || viewing) return;
  world.hold(true); hud.quiet(true); putAway();
  const { name } = EPISODE_MANIFESTS[map].copy;
  pages.notes({
    title: name.es, now: todo(), hint: busy() ? () => clue() : null,
    steps: story.marks.map((m, i) => ({ ...m, ...(past[i] ?? (i === story.step ? { label: W.now } : {})) })),
  });
}
function backpack() {
  if (open || viewing) return;
  world.hold(true); hud.quiet(true); putAway();
  pages.bag({ title: "Backpack", empty: "Nothing yet.", held: job.held.map((item) => ({ item, name: getItemName(item, "es"), help: ui === "es" ? "" : getItemName(item, ui) })) });
}
function menu() {
  if (open || viewing) return;
  world.hold(true); hud.quiet(true); putAway();
  // The last two stay locked here, to see how that looks
  pages.menu({
    pets: Object.keys(pets).map((id, i) => ({ id, name: COMPANIONS[ui][id], paint: (c) => paintFace(c, id), ...(i > 3 && query.has("locked") ? { locked: COMPANIONS[ui].unlockLevel.replace("{level}", (i + 1) * 5), lock: padlock } : {}) })),
    pet: world.pet, onPet: (id) => world.wear(id),
    switches: [sounds],
  });
}
// Leaving in the middle is asked about, but not before anything has happened
const exit = () => { const go = () => list(true); if (!story.step && !job.held.length) return go(); world.hold(true); hud.quiet(true); pages.leave({ onLeave: go }); };
const line = ([text, help, yes], who, act = shut) => ({ who, line: text, help, choices: [[yes ?? "¡Vale!", act]] });
// One thing after another, and then `end`
const tell = (who, lines, end, i = 0) => say(line(lines[i], who, () => (i + 1 < lines.length ? tell(who, lines, end, i + 1) : (shut(), end?.()))));
// Where the first thing still missing is, or a better clue
function clue(who = Object.keys(WORDS[map].again?.[job.stage] ?? {})[0]) {
  const words = WORDS[map], swaps = Object.values(QUESTS[map].stages[job.stage].trade ?? {}).map(([takes]) => takes), item = [...job.missing, ...swaps].find((m) => job.lying[m]), held = job.held[0];
  // "The milk is on the counter", but a riddle is not given away
  const there = item && words.where?.[job.where(item)], tell = there && (words.use ? there : [there[0].replace("Está", `${upper(getItemName(item, "es"))} está`), there[1].replace("It's", `${upper(getItemName(item, "en"))} is`)]);
  return words.hint?.[job.stage] ?? (tell ? tell : held ? [`Ya tienes ${getItemName(held, "es")}.`, `You already have ${getItemName(held, "en")}.`] : words.again?.[job.stage]?.[who] ?? todo());
}
const hint = (who) => { const [es, en] = clue(who); say({ who, line: es, help: en, choices: [["¡Gracias!", shut]] }); };
function offer(to) {
  const words = WORDS[map], person = names[to], back = () => setting(), stage = job.stage, got = job.offer(to), { rests = {}, marks = {} } = QUESTS[map];
  if (got.kind === "wrong") {
    world.sendBack(got.item);
    if (person) say(line(words.wrong[to], to)); else tellNote(words.wrong[to]);
    return setting();
  }
  if (got.kind === "stage" || got.kind === "over") onward([].concat(QUESTS[map].stages[stage].ask ?? [])[0], words.slip[stage][0]);
  const items = got.items ?? [got.took], [mx, mz] = marks[to.replace("mark:", "")] ?? rests[to] ?? [];
  items.forEach((item, i) => (person ? world.hand(item, to, i) : mx === undefined ? world.finds.away(item) : world.place(item, { x: mx, z: mz, up: rests[to]?.[2] ?? 0 })));
  for (const item of got.rest ?? []) world.sendBack(item);
  if (got.kind === "trade") { const p = world.people.find((q) => q.id === to); world.take(got.gave, { x: p.x, y: p.y + 1.4, z: p.z }); world.cheer(to, 2); tell(to, [words.trade[to]], back); return setting(); }
  if (got.kind !== "part") world.tidy(true);
  if (got.kind === "over") world.beckon(null);
  const done = got.kind === "part" ? words.part : words.done;
  if (person) {
    const [first, next] = [done[to].slice(0, 3), done[to][3]];
    if (map === street) { world.invite(to, false); world.favour(null); }
    tell(to, next ? [first, next] : [first], () => { world.cheer(to, got.kind === "over" ? 4 : 2); back(); });
    if (got.kind !== "stage") setting();
  } else {
    // Nobody is there to say thank you, so whoever asked calls it across
    const who = [].concat(QUESTS[map].stages[stage].ask ?? [])[0];
    if (got.kind === "over") { world.cheer(who, 4); tellNote([names[who], ...done[who]]); } else tellNote(done[to]);
    setting();
  }
}
// ── A question ── paper/ask.js has the card, paper/quiz.js the rules
// Everything with words of its own, in one of the app's languages
function dress(lang) {
  ui = lang; hud?.stop(); pages?.stop(); ask?.stop();
  W = { ...PAPER_GAME_TEXT[lang], companion: COMPANIONS[lang].companion };
  const same = { lang: "es", support: lang, dir: lang === "ar" ? "rtl" : "ltr", words: W, touch, speak, sound: play };
  ask = createAsk(document.body, { ...same, listen, // In the live game a model grades it and answers in character. That comes
    // along when this is connected; here they are simply pleased.
    grade: (heard, q) => ({ grade: gradeSpoken(heard, q.samples, { lang: "es", level: "A1" }), reply: q.yes }) });
  hud = createHud(document.body, { ...same, onLeave: exit, onNotes: notebook, onMenu: menu, onBag: backpack, onHelp: () => tellNote([W.help, "", "In the app, this opens the helper chat."]), onUse: () => world.use() });
  pages = createPages(document.body, { ...same, onShut: () => { hud.quiet(false); world.hold(false); label(); } });
}
function question(quiz = story.quiz) {
  const { who } = quiz.q, person = names[who];
  open = { who };
  putAway();
  world.hold(true, who, ask.covers);
  ask.open({
    quiz, who, name: person ?? things[who][0], face: person && ((c) => paintFace(c, who)),
    react: (how) => { if (person && how === "right") world.cheer(who, 2.2); },
    leave: () => { shut(); setting(); },
    end: () => { shut(); if (quiz !== story.quiz) return; onward(who, quiz.end.how === "left" ? "—" : quiz.answer); if (story.over && person) world.cheer(who, 4); setting(); },
  });
  label();
}
window.question = question;
const pickable = () => (near === "stall" && busy() ? job.shop("stall") : null);
const fruit = { orange: "La naranja", apple: "La manzana", melon: "El melón" };
const shop = (text = "¿Cuál es la manzana?", help = "Which one is the apple?") => ({
  who: null, name: "La tienda", line: text, help,
  choices: pickable().map((item) => [fruit[item], () => {
    if (item === "orange") return say(shop("Esa es la naranja. ¿Y la manzana?", "That one is the orange. And the apple?"));
    if (item === "melon") return say(shop("Ese es el melón. ¿Y la manzana?", "That one is the melon. And the apple?"));
    job.pick(item);
    world.take(item, { x: world.street.stall.x + 1.4, y: 1, z: world.street.stall.z - 0.6 });
    world.favour("yachiru"); world.invite("yachiru");
    shut(); got(item); setting();
  }]),
});
const got = (item) => { play("pick"); tellNote([W.youHave, getItemName(item, "es"), ui === "es" ? "" : getItemName(item, ui)], null, item); };
// Something to read for a few seconds, while you carry on walking
let reading = null;
const read = (id) => tellNote(things[id], id);
function tellNote([name, line, help], id = null, item = null) {
  hud.note({ name, line, help, item, own: !item });
  clearTimeout(reading?.timer);
  reading = { id, timer: setTimeout(() => { putAway(); label(); }, 5000) };
  label();
}
function putAway() { clearTimeout(reading?.timer); reading = null; hud.note(null); }
function label() {
  const person = names[near], loot = near?.startsWith("item:"), asked = Boolean(near) && near === story?.quiz?.q.who, give = job?.held.length > 0 && job.has(near), look = Boolean(things[near]) && !give && !asked && !pickable();
  const none = Boolean(open) || !near || story?.over || (look && reading?.id === near) || (near.startsWith("mark:") && !give);
  hud.quiet(Boolean(open) || viewing || pages.isOpen);
  $("tools").hidden = Boolean(open) || viewing;
  hud.tag(none ? null : look ? `${W.look}: ${things[near][0]}` : loot ? W.pickUp : asked ? story.quiz.q.use ?? W.talk : pickable() ? "Pick a fruit" : give ? (person ? W.give : WORDS[map].use ?? W.putHere) : W.talk, { look });
}
function begin() {
  if (open || !near || story.over || pages.isOpen) return;
  hud.lift();
  const words = WORDS[map], who = near;
  if (near.startsWith("item:")) {
    const item = said(near), picked = job.pick(item);
    if (!picked) return;
    if (picked.left) world.sendBack(picked.left);
    world.take(item);
    if (map === street) world.favour(job.missing.includes(item) ? "neko" : null);
    got(item);
    return setting();
  }
  if (story.quiz && who === story.quiz.q.who) return question();
  if (pickable()) return say(shop());
  if (job.held.length && job.has(near)) return offer(near);
  if (things[near]) return read(near);
  if (near.startsWith("mark:")) return;
  if (story.errand && job.next === who) return tell(who, words.ask[job.stage][who], () => { job.hear(who); if (map === street && job.stage === 0) world.favour("stall"); setting(); });
  const again = busy() && words.again[job.stage][who];
  if (again) return say({ who, line: again[0], help: again[1], choices: [["¿Me das una pista?", () => hint(who)], ["¡Ya voy!", shut]] });
  if (busy() && words.clue?.[who]) return say(line(words.clue[who], who));
  if (job.over && words.after?.[who]) return say(line(words.after[who], who));
  const lines = PLACES[map].talk[who] ?? [["¡Hola! ¿Qué tal?", "Hi! How are you?", "¡Muy bien!"]];
  const [text, help, yes] = lines[(turn[who] = (turn[who] ?? -1) + 1) % lines.length];
  say({ who, line: text, help, choices: yes ? [[yes, () => { world.cheer(who, 2.4); shut(); }], ["¡Hasta luego!", () => shut()]] : [["¡Adiós, Neko!", () => shut()]] });
}
function say(part) {
  open = part;
  putAway();
  world.hold(true, part.who ?? "stall", ask.covers);
  ask.talk({ who: part.who, name: part.name ?? names[part.who], face: part.who && ((c) => paintFace(c, part.who)), line: [part.line, part.help], choices: part.choices, leave: shut });
  label();
}
function shut() {
  open = null;
  ask.shut();
  world.hold(false);
  document.activeElement?.blur();
  label();
}
addEventListener("keydown", (e) => {
  if (viewing) {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") along(e.key === "ArrowRight" ? 1 : -1);
    if (e.key === "Escape") one ? closer(null) : view(false);
    return;
  }
  if ((e.key === " " || e.key === "Enter") && !open && !document.activeElement?.closest("button, select")) { e.preventDefault(); if (!e.repeat) world.use(); }
});
const press = (row, b) => { for (const o of row.querySelectorAll("button")) o.setAttribute("aria-pressed", String(o === b)); };

// Everybody side by side, to look them over one by one
const cast = Object.keys(names);
let one = null;
for (const id of cast) {
  const b = document.createElement("button");
  b.textContent = names[id];
  b.onclick = () => closer(id);
  $("names").append(b);
}
// Each name goes under its owner's feet
function tags(w) {
  [...$("names").children].forEach((b, i) => {
    const { x, y } = w.above(cast[i], true);
    b.style.transform = `translate(${Math.round(x - b.offsetWidth / 2)}px, ${Math.round(y)}px)`;
  });
}
function closer(id) {
  one = id;
  world.inspect(id);
  $("names").hidden = Boolean(id);
  $("which").textContent = id ? names[id] : "Everyone";
}
function view(on) {
  viewing = on;
  putAway();
  const tall = innerWidth < innerHeight;
  world.lineup(on ? (tall ? [cast.slice(0, 3), cast.slice(3, 6), cast.slice(6, 9), cast.slice(9)] : [cast.slice(0, 5), cast.slice(5)]) : null);
  $("line-up").hidden = !on;
  closer(null);
  if (!on) $("names").hidden = true;
  press($("moves"), $("moves").firstElementChild);
  label();
}
const along = (by) => { const all = [null, ...cast]; closer(all[(all.indexOf(one) + by + all.length) % all.length]); };
$("before").onclick = () => along(-1);
$("after").onclick = () => along(1);
$("walk").onclick = () => view(false);
$("all").onclick = async () => { list(false); if (map !== street) await enter(street); hud.lift(); view(true); };
for (const b of $("moves").children) b.onclick = () => { world.drill(b.value); press($("moves"), b); };
// Tapping somebody brings them closer, tapping again goes back
$("stage").addEventListener("click", (e) => {
  if (!viewing) return;
  if (one) return closer(null);
  const hit = cast.map((id) => { const a = world.above(id), b = world.above(id, true); return [id, Math.hypot(a.x - e.clientX, (a.y + b.y) / 2 - e.clientY), (b.y - a.y) * 0.6]; }).filter(([, d, r]) => d < r).sort((a, b) => a[1] - b[1])[0];
  if (hit) closer(hit[0]);
});
// The twelve places: step through them, or open the list
const step = (by) => enter(order[(order.indexOf(map) + by + order.length) % order.length]);
$("back").onclick = () => step(-1);
$("next").onclick = () => step(1);
function list(on) { $("list").hidden = !on; $("place").setAttribute("aria-expanded", String(on)); }
$("place").onclick = () => list($("list").hidden);
for (const id of order) {
  const b = document.createElement("button");
  b.value = id;
  b.textContent = PLACES[id].name.replace(/^The (.)/, (_, c) => c.toUpperCase());
  b.setAttribute("aria-pressed", String(id === map));
  b.onclick = () => { list(false); enter(id); };
  $("all-places").append(b);
}
// The labels in any of the app's languages. What is said stays Spanish.
for (const [lang, name] of Object.entries({ en: "English", es: "Español", pt: "Português", it: "Italiano", fr: "Français", de: "Deutsch", ja: "日本語", hi: "हिन्दी", ar: "العربية", zh: "中文" })) $("ui").append(new Option(name, lang));
$("ui").onchange = () => { list(false); clearTimeout(closing); if (open) shut(); dress($("ui").value); $("ui").blur(); fresh(); };
dress(PAPER_GAME_TEXT[query.get("ui")] ? query.get("ui") : "en");
$("ui").value = ui;
Object.assign(window, { hud: () => hud, pages: () => pages, finale, notebook, menu, exit });
paperFrame($("places"), { seed: 5, fill: "#e9cfa8", line: 3.6 });
paperFrame($("list"), { seed: 11, fill: "#e9cfa8" });
paperFrame($("line-up"));
// `?all` opens on the line-up
enter(query.has("all") ? street : map).then(() => { if (query.has("all")) view(true); });
