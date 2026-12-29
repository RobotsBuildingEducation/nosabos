import { useEffect, useRef, useState } from "react";

import { fillIn, PAPER_GAME_TEXT } from "../../../utils/paperGameText";
import { CARD_CSS } from "./ask";
import { sideways } from "./dom";
import { createHud } from "./hud";
import { MAPS } from "./maps";
import { QUESTS } from "./maps/quests";
import { padlock, stampOf } from "./marks";
import { createPages } from "./pages";
import PaperCard, { MORE_CSS } from "./PaperCard";
import { paperObjects } from "./things";
import { createPaperWorld, paintFace } from "./world";

// Game Review on paper: the place, the buttons round it, the card and the
// pages. It only draws. What is asked, what counts, what is said aloud and what
// is kept all come from index.jsx in `game`, and everything done here is handed
// straight back to it.
const LOOK = `
.paper-game { position: absolute; inset: 0; overflow: hidden; isolation: isolate; contain: layout; color: #1d1433; font: 500 16px/1.3 "DM Sans", system-ui, sans-serif; -webkit-user-select: none; user-select: none; }
.paper-game h2, .paper-game h3, .paper-game b { font-weight: 700; }
.paper-game .stage { position: absolute; inset: 0; } .paper-game .stage canvas { display: block; outline: none; }
.paper-game .cover { position: absolute; inset: 0; z-index: 5; background: var(--desk, #d9b184); transition: opacity 0.35s ease-out; }
.paper-game .cover.off { opacity: 0; pointer-events: none; }
`;
const STEP = 0.75, shuffled = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const same = (item, p) => item.episodeItemId === p.episodeItemId && (item.stepIdx ?? null) === (p.stepIdx ?? null);

export default function PaperGame({ place, cast, game }) {
  const root = useRef(null), stage = useRef(null), card = useRef(null), live = useRef(game), kit = useRef(null);
  const [ready, setReady] = useState(false), [seen, setSeen] = useState(false), [near, setNear] = useState(null), [aside, setAside] = useState(null), [page, setPage] = useState(false);
  const { support, lang, dialogue, over } = game, touch = useRef(matchMedia("(pointer: coarse)").matches).current;
  const W = { ...(PAPER_GAME_TEXT[support] ?? PAPER_GAME_TEXT.en), companion: game.petWords.companion };
  const words = useRef(W);
  live.current = game; words.current = W;
  // Whoever has the next step, or whom one is talking to
  const asker = cast[game.npcIdx] ?? null, other = dialogue ? cast[dialogue.npcIdx] : null;

  // ── The place, and what hangs in front of it ──
  useEffect(() => {
    let gone = false, mine = null;
    const now = () => live.current, objects = paperObjects(place);
    const use = (id) => {
      const k = kit.current;
      if (!id || !k || k.pages.isOpen || now().dialogue || now().over) return;
      k.hud.lift();
      const item = now().placements.find((p) => `item:${p.episodeItemId}` === id && k.dealt.has(p.episodeItemId));
      if (id.startsWith("item:")) return item && now().onPick(item);
      const thing = objects.find((o) => o.id === id);
      if (thing) return now().onLook(thing);
      const instead = now().onTalk(cast.indexOf(id));
      if (instead) setAside({ who: id, text: instead, at: performance.now() });
    };
    const open = () => { const k = kit.current; k.world.hold(true); k.hud.quiet(true); setPage(true); };
    MAPS[place]().then((build) => {
      if (gone) return;
      let step = 0, was = null;
      const world = createPaperWorld(stage.current, {
        build, companion: now().pet,
        onNear: setNear, onUse: use,
        onFrame: (w) => {
          kit.current?.hud.frame(w);
          if (w.frames === 3) setSeen(true);
          // A small sound for each step
          if (was && !w.me.hold) { step += Math.hypot(w.me.x - was[0], w.me.z - was[1]); if (step > STEP) { step = 0; now().play("rpgStep"); } }
          was = [w.me.x, w.me.z];
        },
      });
      mine = { world, dealt: new Map(), marks: [], done: 0, score: 0 };
      kit.current = mine;
      const shared = { dir: now().dir, support, lang, words: words.current, touch };
      mine.pages = createPages(root.current, { ...shared, sound: (name) => { if (name === "pick") now().play("select"); }, onShut: () => setPage(false) });
      mine.hud = createHud(root.current, {
        ...shared,
        skip: now().ui.skip,
        onUse: () => world.use(),
        onLeave: () => {
          // Nothing is lost yet, so there is nothing to ask about
          if (now().quick || (!now().done && !now().inventory.length && !now().dialogue)) return now().onLeave();
          open(); mine.pages.leave({ onLeave: () => now().onLeave() });
        },
        onNotes: () => { open(); notebook(mine); },
        onMenu: () => { open(); menu(mine); },
        onHelp: () => now().onHelp(),
        onBag: () => { open(); backpack(mine); },
      });
      const { title, name, about } = now();
      mine.hud.place(name, { title, help: title === name ? "" : name, about, faces: [...new Set(cast)].map((id) => (c) => paintFace(c, id)) }, support);
      setReady(true);
    }).catch((error) => { if (!gone) { console.error("The paper place could not be opened:", error); live.current.onFail(); } });
    const notebook = ({ pages, marks }) => {
      const g = now();
      pages.notes({
        title: g.name, now: g.log, own: support,
        steps: marks.map((m, i) => ({ ...m, ...(i < g.done ? { who: g.steps[i].who, text: g.steps[i].answer } : i === g.done ? { label: words.current.now } : {}) })),
      });
    };
    const backpack = ({ pages }) => {
      const g = now();
      pages.bag({
        title: g.ui.inventory, empty: g.ui.noItems, drop: g.ui.dropItem,
        held: g.inventory.map((item, i) => ({ item: item.episodeItemId, name: item.name, help: item.supportName, onDrop: () => now().onDrop(i) })),
      });
    };
    const menu = ({ pages, world }) => {
      const g = now();
      pages.menu({
        pets: g.pets.map((p) => ({ ...p, paint: (c) => paintFace(c, p.id), ...(p.locked ? { lock: padlock } : {}) })), pet: world.pet, about: g.petWords.appWide,
        onPet: g.onPet, switches: [{ name: words.current.music, on: g.music, set: () => now().onMusic(), heard: true }],
      });
    };
    const keys = (e) => {
      if ((e.key !== " " && e.key !== "Enter") || !kit.current || now().dialogue || now().over || kit.current.pages.isOpen) return;
      if (e.target?.closest?.("button, a, input, textarea, select, [contenteditable], [role='dialog']")) return;
      e.preventDefault();
      if (!e.repeat) kit.current.world.use();
    };
    addEventListener("keydown", keys);
    return () => {
      gone = true;
      removeEventListener("keydown", keys);
      if (mine) { mine.pages.stop(); mine.hud.stop(); mine.world.dispose(); }
      kit.current = null;
      setReady(false); setSeen(false); setNear(null); setAside(null); setPage(false);
    };
  }, [place, cast, support, lang, touch]);

  // ── Who one is walking about as ──
  useEffect(() => { if (ready) kit.current.world.wear(game.pet); }, [ready, game.pet]);

  // ── How far the story has come ── a stamp for every step, a star on it for
  // those that went right the first time
  useEffect(() => {
    if (!ready) return;
    const k = kit.current;
    if (game.done < k.done) Object.assign(k, { won: [], done: 0, score: 0 });
    k.won ??= [];
    for (; k.done < game.done; k.done++) { k.won[k.done] = game.score - k.score >= 100 * (game.steps[k.done]?.weight ?? 1) ? "star" : "tick"; k.score = game.score; }
    k.marks = game.steps.map((s, i) => ({ kind: s.errand ? "errand" : "ask", how: k.won[i] ?? (i === game.done && !over ? "now" : undefined) }));
    k.hud.steps(k.marks, `${words.current.notebook}: ${fillIn(words.current.progress, { done: game.done, total: game.steps.length })}`);
  }, [ready, game.done, game.score, game.steps, over]);

  // ── What is in the backpack ──
  useEffect(() => { if (ready) kit.current.hud.bag(game.inventory.length, live.current.ui.inventory); }, [ready, game.inventory.length]);

  // ── What to do now ──
  const todo = game.log[0], { errand, searching } = game;
  useEffect(() => {
    if (!ready) return;
    const { hud, world } = kit.current, who = searching ? null : asker;
    hud.task({ text: todo, lang: support, to: over ? null : who, paint: who && ((c) => paintFace(c, who)), icon: stampOf("errand", "now"), label: words.current.notebook });
    world.beckon(over || searching ? null : asker, !errand);
  }, [ready, todo, asker, searching, errand, over, support]);

  // ── What there is to find ── laid out when it is asked for, on the pile while
  // it is carried, and given over or cleared away at the end
  const { placements, inventory, hunting, stepIdx } = game, right = game.feedback === "correct";
  useEffect(() => {
    if (!ready) return;
    const { world, dealt } = kit.current, wanted = hunting ? placements.filter((p) => p.stepIdx == null || p.stepIdx === stepIdx) : [];
    if (!wanted.length) {
      if (!dealt.size) return;
      const given = right ? [...dealt.values()].find((d) => d.isCorrect) : null, to = dialogue ? cast[dialogue.npcIdx] : null;
      if (given && to) world.hand(given.item, to);
      for (const item of world.finds.held) world.finds.away(item);
      world.tidy(true);
      dealt.clear();
      world.heed(asker ? [asker] : []);
      return;
    }
    const { spots } = QUESTS[place], free = shuffled(Object.values(spots).filter((s) => !s.kept)), fresh = [];
    for (const p of wanted) {
      const item = p.episodeItemId;
      if (!dealt.has(item)) { dealt.set(item, { item, isCorrect: p.isCorrect, spot: free.find((s) => ![...dealt.values()].some((d) => d.spot === s)) ?? free[0] }); fresh.push(item); }
      const held = inventory.some((i) => same(i, p)), state = world.finds.state(item);
      if (held && state !== "held") world.take(item, { x: world.me.x, y: world.me.y + 1.8, z: world.me.z });
      else if (!held && state === "held") world.sendBack(item);
    }
    world.scatter(fresh.filter((item) => !world.finds.state(item)).map((item) => { const { x, z, up } = dealt.get(item).spot; return { item, x, z, up }; }));
    // While something is missing it comes before whoever is standing next to it
    world.heed(asker && !searching ? [asker] : []);
  }, [ready, hunting, stepIdx, inventory, placements, right, dialogue, cast, place, asker, searching]);
  useEffect(() => { if (ready && !hunting) kit.current.world.heed(asker ? [asker] : []); }, [ready, hunting, asker]);

  // ── Talking ── one stands beside them, and the picture makes room for the card
  useEffect(() => {
    if (!ready) return undefined;
    const { world, hud } = kit.current;
    const covers = () => {
      const c = card.current?.getBoundingClientRect(), r = root.current?.getBoundingClientRect();
      return !c || !r ? {} : sideways() ? { right: r.right - c.left } : { bottom: r.bottom - c.top };
    };
    if (other) { hud.lift(); world.hold(true, other, covers); } else if (!page && !over) world.hold(game.helping);
    hud.quiet(Boolean(other) || page || over, Boolean(other) && !page && !over);
    if (!other) document.activeElement?.closest?.(".paper-game")?.querySelector(":focus")?.blur();
    return undefined;
  }, [ready, other, page, over, game.helping]);
  useEffect(() => { if (ready && right && other) kit.current.world.cheer(other, 2.2); }, [ready, right, other]);

  // ── Something to read for a moment ── what was picked up, what a thing is, or
  // who should be asked instead
  useEffect(() => {
    if (!aside) return undefined;
    const timer = setTimeout(() => setAside(null), 2600);
    return () => clearTimeout(timer);
  }, [aside]);
  const { found, looked } = game;
  useEffect(() => {
    if (!ready) return;
    const { hud } = kit.current, w = words.current;
    if (found) hud.note({ name: w.youHave, line: found.name, help: found.supportName, item: found.episodeItemId });
    else if (looked) hud.note(looked.text ? { name: looked.supportName ? `${looked.name} (${looked.supportName})` : looked.name, own: true, line: looked.text, help: looked.supportText } : { name: looked.supportName, line: looked.name, help: looked.pending ? "…" : "" });
    else if (aside) hud.note({ name: live.current.nameOf(aside.who), line: aside.text, lang: support });
    else hud.note(null);
  }, [ready, found, looked, aside, support]);

  // ── The tag over whatever is in reach ──
  useEffect(() => {
    if (!ready) return;
    const { hud } = kit.current, w = words.current, thing = near && paperObjects(place).find((o) => o.id === near);
    if (!near || dialogue || over || page || (thing && looked)) hud.tag(null);
    else if (thing) hud.tag(w.look, { look: true });
    else hud.tag(near.startsWith("item:") ? w.pickUp : w.talk);
  }, [ready, near, dialogue, over, page, looked, place]);

  // ── The end ── a picture of everybody, and how it went
  const ends = over && !game.quick;
  useEffect(() => {
    if (!ready || !ends) return undefined;
    const { world, hud, pages } = kit.current;
    world.beckon(null); world.tidy();
    const timer = setTimeout(() => {
      const g = live.current;
      world.hold(true); hud.quiet(true); hud.flash();
      pages.end({ photo: (c) => world.photo(c), title: g.ending.title, tale: g.ending.tale, stars: g.ending.stars, percent: g.ending.percent, xp: 0, onAgain: g.onAgain, onGo: () => live.current.onFinish(), next: g.ending.next, stay: true });
      setPage(true);
    }, 900);
    return () => { clearTimeout(timer); pages.shut(); };
  }, [ready, ends]);

  return (
    <div className="paper-game" ref={root}>
      <style>{LOOK + CARD_CSS + MORE_CSS}</style>
      <div className="stage" ref={stage} />
      {ready && dialogue && !over ? <PaperCard key={`${dialogue.stepIdx} ${dialogue.node?.id}`} game={game} place={place} who={other} words={W} touch={touch} sheetRef={card} /> : null}
      <div className={seen ? "cover off" : "cover"} aria-hidden="true" />
    </div>
  );
}
