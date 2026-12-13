import { useEffect, useRef, useState } from "react";
import { guideExit, guideHeading, guideRealm } from "./villageGuide.js";

const GUIDE_MS = 6000;
// Once the player knows the ropes (`brief`), it shows this long and that's all.
const BRIEF_MS = 4000;
// After a panel closes or the dog arrives somewhere, before the helper shows.
const SETTLE_MS = 700;
// A helper cut off this soon by a panel opening shows again afterwards.
const CUT_SHORT_MS = 2500;
// Standing still this long brings the helper back, until he walks on. Under
// GUIDE_MS, so a dog that hasn't moved since it came up keeps it up.
const IDLE_MS = 5000;
// Once he walks on, it stays this long before it goes.
const WALK_ON_MS = 2500;
const WATCH_MS = 200;
// How far the dog walks before "drag to move" counts as learned.
const MOVED = 10;
// Close enough to Xochitl, or to the portal, that the first walk asks for a tap.
const TAP_REACH = 48;
const TOUCH_QUERY = "(pointer: coarse), (hover: none)";

// The first walk, before the helper's usual ways: move, walk to Xochitl and
// tap her, then walk to the portal and tap it. Each step waits for the
// player to do it. Off the village, or past those steps, it's the usual helper.
function tutorialStep(objective, place, moved, near) {
  if (!moved) return "move";
  if (place !== "village" || !objective) return null;
  if (objective.key.startsWith("introduction:")) return near === "goal" ? "tapHer" : "walkTo";
  if (objective.key === "omitl:locked") return near === "exit" ? "tapPortal" : "walkPortal";
  return null;
}

// The quest helper: what to do next, said in a bubble over the dog's head
// with an arrow that keeps pointing the way while he walks. It comes up on
// load, whenever the next step changes, on arriving in another place, and
// when he's stood still a while, as soon as no panel is open. While
// `tutorial` is on, the first walk's steps stay up until each is done. Once
// `brief` (Xolotl's quest is done), it only comes up for a moment on a new
// step or place, and standing still doesn't bring it back.
//   bubble: what the bubble says, or null.
//   tap: { target, label } when a step asks for a tap on a person ("npc")
//        or a way out (its scene name), said over it instead.
export function useVillageGuide({ objective, panel, place, scene, copy, guide, tutorial, brief = false }) {
  const [heading, setHeading] = useState(null);
  const [near, setNear] = useState(null);
  const [still, setStill] = useState(false);
  const [moved, setMoved] = useState(false);
  const [open, setOpen] = useState(false);
  // { ms, at } while it's up on a timer, for the bubble's countdown fuse.
  const [fuse, setFuse] = useState(null);
  const [settled, setSettled] = useState(false);
  const [touch, setTouch] = useState(
    () => typeof window !== "undefined" && Boolean(window.matchMedia?.(TOUCH_QUERY).matches),
  );

  useEffect(() => {
    const query = typeof window !== "undefined" ? window.matchMedia?.(TOUCH_QUERY) : null;
    if (!query) return undefined;
    const update = (event) => setTouch(event.matches);
    setTouch(query.matches);
    if (query.addEventListener) {
      query.addEventListener("change", update);
      return () => query.removeEventListener("change", update);
    }
    query.addListener?.(update);
    return () => query.removeListener?.(update);
  }, []);
  const current = useRef(objective);
  current.current = objective;
  const panelOpen = useRef(Boolean(panel));
  panelOpen.current = Boolean(panel);
  // `start`: where he stood when the scene last opened, for "drag to move".
  const track = useRef({ x: null, place: null, since: 0, start: null });
  const shown = useRef({ key: null, place: null, at: 0 });
  const hide = useRef(0);
  const key = objective?.key ?? null;

  // Where the dog is, every so often: which way the step lies, whether he's
  // near what the first walk wants tapped, and whether he's moving.
  useEffect(() => {
    const watch = window.setInterval(() => {
      const where = scene.current?.where();
      if (!where || !Number.isFinite(where.x)) return;
      const now = Date.now();
      const seen = track.current;
      if (where.place !== seen.place || Math.abs(where.x - seen.x) > 0.5) seen.since = now;
      seen.x = where.x;
      seen.place = where.place;
      setStill(now - seen.since >= IDLE_MS);
      if (panelOpen.current) seen.start = null;
      else if (!seen.start) seen.start = { place: where.place, x: where.x };
      else if (where.place !== seen.start.place || Math.abs(where.x - seen.start.x) > MOVED) setMoved(true);
      const step = current.current;
      setHeading(guideHeading(step, where.place, where.x));
      const exit = guideExit(step, where.place);
      const goal = step && where.place === step.place
        && step.xs.some((x) => Math.abs(x - where.x) < TAP_REACH);
      setNear(goal ? "goal" : exit && Math.abs(exit.x - where.x) < TAP_REACH ? "exit" : null);
    }, WATCH_MS);
    return () => window.clearInterval(watch);
  }, [scene]);

  // Nothing comes up the moment a panel closes or a page turns.
  useEffect(() => {
    setSettled(false);
    if (panel) return undefined;
    const timer = window.setTimeout(() => setSettled(true), SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [panel, place]);

  function showFor(ms) {
    window.clearTimeout(hide.current);
    setOpen(true);
    const timed = Number.isFinite(ms);
    setFuse(timed ? { ms, at: Date.now() } : null);
    if (timed) hide.current = window.setTimeout(() => setOpen(false), ms);
  }

  // A panel takes the helper away (one cut off early comes back after).
  useEffect(() => {
    if (!panel) return;
    window.clearTimeout(hide.current);
    setOpen(false);
    if (Date.now() - shown.current.at < CUT_SHORT_MS) shown.current = { key: null, place: null, at: 0 };
  }, [panel]);

  // A new step, or another place, brings it up for a while.
  useEffect(() => {
    if (!key || panel || !settled || !place) return;
    if (shown.current.key === key && shown.current.place === place) return;
    shown.current = { key, place, at: Date.now() };
    showFor(brief ? BRIEF_MS : GUIDE_MS);
  }, [brief, key, panel, place, settled]);

  // Standing still brings it back; walking on lets it go (not once brief).
  const idle = useRef(false);
  useEffect(() => {
    const wasIdle = idle.current;
    idle.current = still;
    if (!key || panel || !settled || brief) return;
    if (still) showFor(Infinity);
    else if (wasIdle) showFor(WALK_ON_MS);
  }, [brief, key, panel, settled, still]);

  useEffect(() => () => window.clearTimeout(hide.current), []);

  const step = tutorial ? tutorialStep(objective, place, moved, near) : null;
  const way = heading || "here";
  let bubble = null;
  let tap = null;
  if (!panel && settled) {
    if (step === "move") bubble = { kind: "move", text: touch ? guide.move : guide.moveKeys };
    else if (step === "walkTo") bubble = { heading: way, text: guide.walkTo.replace("{name}", objective.name || "") };
    else if (step === "walkPortal") bubble = { heading: way, text: guide.walkPortal };
    else if (step === "tapHer") tap = { target: "npc", label: guide.tapHer };
    else if (step === "tapPortal") tap = { target: guideExit(objective, place)?.name, label: guide.tapPortal };
    else if (open && objective) {
      bubble = {
        heading: way,
        text: guide[objective.action].replace("{name}", objective.name || ""),
        // Which realm, when it's somewhere else.
        sub: objective.place === place ? null : guide.where.replace("{place}", copy.realms[guideRealm(objective)].name),
        fuse,
      };
    }
  }
  return { bubble, tap };
}
