// A walkable preview of the paper street. The words are placeholders for
// trying out talking; the real lessons are not connected here.
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/700.css";
import { P } from "/src/components/RPGGame/paper/brush.js";
import { paperFrame } from "/src/components/RPGGame/paper/frame.js";
import { createPaperWorld, paintFace } from "/src/components/RPGGame/paper/world.js";

const $ = (id) => document.getElementById(id);
const touch = matchMedia("(pointer: coarse)").matches;
let errand = "none", near = null, open = null, turn = {}, viewing = false;

const cats = [
  ["Miau. Hoy hace sol.", "Meow. It's sunny today."],
  ["Me gusta el puente.", "I like the bridge."],
  ["El reloj de arriba no funciona.", "The clock up there doesn't work."],
];
const nuts = [
  ["¡Encontré tres nueces!", "I found three nuts!", "¡Qué suerte!"],
  ["¿Tienes hambre?", "Are you hungry?", "¡Sí, mucha!"],
  ["Mi casa está cerca de la tienda.", "My house is near the shop.", "¡Qué bonita!"],
];
const pond = [
  ["El agua está fresca hoy.", "The water is cool today.", "¡Qué rica!"],
  ["¿Sabes saltar?", "Can you jump?", "¡Claro que sí!"],
  ["Croac. Va a llover mañana.", "Ribbit. It's going to rain tomorrow.", "¿De verdad?"],
];
// The pets, when you are not playing them
const yard = {
  dog: [["¡Guau! ¿Jugamos?", "Woof! Shall we play?", "¡Sí, vamos!"]],
  alien: [["Hola. Vengo de muy lejos.", "Hello. I come from very far away.", "¡Bienvenido!"]],
  ghost: [["¡Bu! ¿Te asusté?", "Boo! Did I scare you?", "¡Un poco!"]],
  robot: [["Bip, bip. Todo funciona bien.", "Beep, beep. Everything works well.", "¡Perfecto!"]],
  slime: [["¡Me gusta saltar!", "I like to jump!", "¡A mí también!"]],
  axolotl: [["El canal es muy bonito.", "The canal is very pretty.", "¡Es verdad!"]],
};
const plans = [
  ["¡Hola! Me encanta esta canción.", "Hi! I love this song.", "¡A mí también!"],
  ["¿Una carrera hasta el puente?", "Race you to the bridge?", "¡Vamos!"],
  ["Hoy entreno en el parque.", "Today I'm training in the park.", "¡Qué bien!"],
];
const ask = { who: "yachiru", line: "¡Hola! ¿Me ayudas? Quiero una manzana.", help: "Hi! Can you help me? I want an apple.", choices: [["¡Claro que sí!", () => say(where)], ["¿Dónde hay manzanas?", () => say(where)]] };
const where = { who: "yachiru", line: "En la tienda del toldo rojo.", help: "At the shop with the red awning.", choices: [["¡Ya vuelvo!", () => { errand = "seek"; world.favour("stall"); shut(); }]] };
const thanks = { who: "yachiru", line: "¡Qué rica! ¡Muchas gracias!", help: "So tasty! Thank you so much!", choices: [["¡De nada!", () => shut()]] };
const chat = { who: "yachiru", line: "¡Qué día tan bonito!", help: "What a beautiful day!", choices: [["¡Hasta luego!", () => shut()]] };
const stall = (line = "¿Cuál es la manzana?", help = "Which one is the apple?") => ({
  who: null, name: "La tienda", line, help,
  choices: [
    ["La naranja", () => say(stall("Esa es la naranja. ¿Y la manzana?", "That one is the orange. And the apple?"))],
    ["La manzana", () => { errand = "carry"; world.favour("yachiru"); world.carry("apple"); world.invite("yachiru"); shut(); }],
    ["El melón", () => say(stall("Ese es el melón. ¿Y la manzana?", "That one is the melon. And the apple?"))],
  ],
});

const pets = { dog: "Dog", alien: "Alien", ghost: "Ghost", robot: "Robot", slime: "Slime", axolotl: "Axolotl" };
const names = { yachiru: "Yachiru", yoruichi: "Yoruichi", neko: "Neko", sheilfer: "Sheilfer", jiraiya: "Jiraiya", ...pets };
const query = new URLSearchParams(location.search), asked = query.get("pet");
const world = createPaperWorld($("stage"), {
  companion: pets[asked] ? asked : "ghost",
  everyone: true,
  onNear: (id) => { near = id; label(); },
  onFrame: (w) => {
    if (viewing) return tags(w);
    if (!$("hint").hidden && Math.hypot(w.me.dx, w.me.dz) > 0.5) $("hint").hidden = true;
    if ($("tag").hidden) return;
    const { x, y } = w.above(near), t = $("tag");
    t.style.transform = `translate(${Math.round(Math.max(12, Math.min(innerWidth - t.offsetWidth - 12, x - t.offsetWidth / 2)))}px, ${Math.round(Math.max(12, y - t.offsetHeight))}px)`;
  },
});
window.paper = world;

const useful = () => near && (near !== "stall" || errand === "seek");
function label() {
  $("tag").hidden = Boolean(open) || !useful();
  $("pets").hidden = $("all").hidden = Boolean(open) || viewing;
  $("tag").lastChild?.nodeType === 3 && $("tag").lastChild.remove();
  $("tag").append(near === "stall" ? "Pick a fruit" : errand === "carry" && near === "yachiru" ? "Give the apple" : "Talk");
}
function begin() {
  if (open || !useful()) return;
  if (near === "stall") return say(stall());
  const who = near, lines = { neko: cats, yoruichi: plans, sheilfer: nuts, jiraiya: pond, ...yard }[who];
  if (lines) {
    const [line, help, yes] = lines[(turn[who] = (turn[who] ?? -1) + 1) % lines.length];
    return say({ who, line, help, choices: yes ? [[yes, () => { world.cheer(who, 2.4); shut(); }], ["¡Hasta luego!", () => shut()]] : [["¡Adiós, Neko!", () => shut()]] });
  }
  if (errand === "carry") { errand = "done"; world.carry(null); world.favour(null); world.invite("yachiru", false); world.cheer("yachiru", 4); return say(thanks); }
  say(errand === "none" ? ask : errand === "seek" ? where : chat);
}
function say(part) {
  open = part;
  world.hold(true, part.who ?? "stall");
  $("talk").hidden = false;
  $("name").textContent = part.name ?? names[part.who];
  const face = document.querySelector("#who canvas");
  face.hidden = !part.who;
  if (part.who) paintFace(face, part.who);
  $("line").textContent = part.line;
  $("help").textContent = "Show in English";
  $("help").className = "";
  $("choices").replaceChildren(...part.choices.map(([text, act], i) => {
    const b = document.createElement("button");
    b.lang = "es";
    b.textContent = text;
    b.onclick = act;
    requestAnimationFrame(() => paperFrame(b, { fill: "#ffffff", line: 3.6, seed: 9 + i * 7, shadow: false }));
    return b;
  }));
  label();
  if (!touch) $("choices").firstChild.focus({ preventScroll: true });
}
function shut() {
  open = null;
  $("talk").hidden = true;
  world.hold(false);
  document.activeElement?.blur();
  label();
}
$("help").onclick = () => { $("help").textContent = open.help; $("help").className = "open"; };
$("close").onclick = shut;
$("tag").onclick = begin;
addEventListener("keydown", (e) => {
  if (viewing) {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") along(e.key === "ArrowRight" ? 1 : -1);
    if (e.key === "Escape") one ? closer(null) : view(false);
    return;
  }
  if (e.key === "Escape" && open) shut();
  if ((e.key === " " || e.key === "Enter") && !open) { e.preventDefault(); begin(); }
  if (open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
    const all = [...$("choices").children], i = all.indexOf(document.activeElement);
    all[(i + (e.key === "ArrowDown" ? 1 : all.length - 1)) % all.length].focus();
  }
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
  const tall = innerWidth < innerHeight;
  world.lineup(on ? (tall ? [cast.slice(0, 3), cast.slice(3, 6), cast.slice(6, 9), cast.slice(9)] : [cast.slice(0, 5), cast.slice(5)]) : null);
  $("line-up").hidden = !on;
  $("hint").hidden ||= on;
  closer(null);
  if (!on) $("names").hidden = true;
  press($("moves"), $("moves").firstElementChild);
  label();
}
const along = (by) => { const all = [null, ...cast]; closer(all[(all.indexOf(one) + by + all.length) % all.length]); };
$("before").onclick = () => along(-1);
$("after").onclick = () => along(1);
$("walk").onclick = () => view(false);
$("all").onclick = () => view(true);
for (const b of $("moves").children) b.onclick = () => { world.drill(b.value); press($("moves"), b); };
// Tapping somebody brings them closer, tapping again goes back
$("stage").addEventListener("click", (e) => {
  if (!viewing) return;
  if (one) return closer(null);
  const hit = cast.map((id) => { const a = world.above(id), b = world.above(id, true); return [id, Math.hypot(a.x - e.clientX, (a.y + b.y) / 2 - e.clientY), (b.y - a.y) * 0.6]; }).filter(([, d, r]) => d < r).sort((a, b) => a[1] - b[1])[0];
  if (hit) closer(hit[0]);
});
// Try the street as any of the pets
for (const [id, name] of Object.entries(pets)) {
  const b = document.createElement("button"), c = document.createElement("canvas");
  c.width = c.height = 150;
  b.setAttribute("aria-label", `Play as the ${name.toLowerCase()}`);
  b.setAttribute("aria-pressed", String(id === world.pet));
  b.append(c);
  b.onclick = () => { world.wear(id); press($("pets"), b); b.blur(); };
  $("pets").append(b);
  paintFace(c, id);
}
$("hint").textContent = touch ? "Drag anywhere to walk" : "Walk with the arrow keys";
paperFrame($("hint"));
paperFrame($("pets"));
paperFrame($("tag"), { fill: P.mustard, line: 4.4 });
paperFrame($("talk"));
paperFrame($("all"));
paperFrame($("line-up"));
// Opens on the line-up; `?walk` goes straight to the street
if (!query.has("walk")) view(true);
