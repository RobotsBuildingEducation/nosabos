import { abuelo } from "./abuelo.js";
import { xochitl } from "./xochitl.js";
import { xolotl } from "./xolotl.js";
import { huitzilin } from "./huitzilin.js";
import { descents, doors, farmEars, portals, villageBone } from "./villageQuestProps.js";
import { shawlBird } from "./villageVisitors.js";
import { DOWN_PORTAL, LEVELS, UP_PORTAL, isLevel, levelStage, noteXOf } from "./mictlanLevels.js";
import { mictecacihuatl } from "./mictecacihuatl.js";

// The quest helper: what to do next, and which way to walk for it.
// World order: farm ← (door) village (portal) → Mictlan (deeper portal) → Apanohuayan.

// Close enough that the helper says "right here" instead of pointing.
const HERE = 36;

const people = {
  xochitl: { name: "Xochitl", place: "village", x: xochitl.x },
  xolotl: { name: "Xolotl", place: "mictlan", x: xolotl.x },
  abuelo: { name: "Weyitatah", place: "farm", x: abuelo.x },
};

// `talks`: the step is a word with the person standing in that place, who
// wears a quest marker until it's done.
const talk = (who) => ({
  action: "talkTo", name: people[who].name, place: people[who].place, xs: [people[who].x], talks: true,
});
const bring = (action, who) => ({ ...talk(who), action });

function objectiveFor(quest, stage, ears) {
  if (quest === "introduction") return talk("xochitl");
  if (quest === "omitl") {
    if (stage === "active") return { action: "findBone", place: "village", xs: [villageBone.x] };
    return stage === "carrying" ? bring("bringBone", "xolotl") : talk("xolotl");
  }
  if (stage === "active") {
    const left = farmEars.filter((_, i) => !ears.includes(i)).map((ear) => ear.x);
    return { action: "gatherCorn", place: "farm", xs: left.length ? left : [abuelo.x] };
  }
  return stage === "carrying" ? bring("bringCorn", "abuelo") : talk("abuelo");
}

// Following the hummingbird: it comes off the shawl in the village, wakes
// in Itzcuintlan and calls the deeper portal at its east end, and takes the
// dog to her in Apanohuayan.
const birdGoals = {
  locked: { place: "village", xs: [shawlBird.x] },
  active: { place: "mictlan", xs: [portals.mictlan.x + 40] },
  awake: { place: "mictlan", xs: [descents.mictlan.x] },
  open: { place: "apanohuayan", xs: [huitzilin.x] },
};

// The next step in story order: a quest already under way comes before one
// not started yet. Huitzilin's note waits for the first three, and the
// hummingbird for the note. null when there's nothing to point at. `key`
// changes whenever the step does.
export function nextObjective({
  intro, bone, corn, note, bird = "locked", ears = [], levels = {}, ending = "locked", answered = false,
}) {
  const quests = [["introduction", intro], ["omitl", bone], ["centli", corn]];
  const pick = quests.find(([, stage]) => stage === "active" || stage === "carrying")
    || quests.find(([, stage]) => stage !== "learned");
  if (pick) return { key: pick.join(":"), ...objectiveFor(pick[0], pick[1], ears) };
  if (note === "locked") return { key: "amatl:locked", ...talk("xochitl") };
  // The note was read but not yet translated for her.
  if (note === "active") return { key: "amatl:active", ...bring("translateNote", "xochitl") };
  const goal = birdGoals[bird];
  if (goal) return { key: `huitzilin:${bird}`, action: "followHummingbird", ...goal };
  // Act 2: down to the next level for her memory, then up with the note.
  for (const level of LEVELS) {
    const stage = levelStage(levels, level.id);
    if (stage === "learned") continue;
    if (stage === "carrying") {
      return { key: `${level.id}:carrying`, ...bring("bringNote", level.recipient) };
    }
    // On the ninth, Mictecacihuatl first; her question answered, the memory.
    const asks = level.trial.kind === "answer" && !answered;
    return {
      key: `${level.id}:${stage}`, action: "findMemory", place: level.id, xs: [asks ? mictecacihuatl.x : noteXOf(level)],
      talks: asks,
    };
  }
  if (ending === "active") {
    return { key: "ending:active", action: "visitHuitzilin", place: "apanohuayan", xs: [huitzilin.x], talks: true };
  }
  return null;
}

// Each place's ways out, where they lead, and the scene's name for each.
const links = {};
for (const [name, exits] of [["portal", portals], ["door", doors], ["descent", descents]]) {
  for (const [place, exit] of Object.entries(exits)) (links[place] ||= []).push({ to: exit.to, x: exit.x, name });
}
// Each level is reached from the deep portal at the east end of Apanohuayan,
// and left by the one at its own west end.
for (const level of LEVELS) {
  links.apanohuayan.push({ to: level.id, x: DOWN_PORTAL.x, name: "down" });
  links[level.id] = [{ to: "apanohuayan", x: UP_PORTAL.x, name: "up" }];
}

// The first way out of `from` on the shortest road to `to`.
function firstExit(from, to) {
  const queue = [[from, null]];
  const seen = new Set([from]);
  while (queue.length) {
    const [place, first] = queue.shift();
    if (place === to) return first;
    for (const link of links[place] || []) {
      if (seen.has(link.to)) continue;
      seen.add(link.to);
      queue.push([link.to, first || link]);
    }
  }
  return null;
}

function headingTo(goal, x) {
  if (Math.abs(goal - x) < HERE) return "here";
  return goal < x ? "left" : "right";
}

// "left", "right" or "here" for a dog at x in place; null if there's no road.
export function guideHeading(objective, place, x) {
  if (!objective || !place || !Number.isFinite(x)) return null;
  if (place === objective.place) {
    const goal = objective.xs.reduce((best, next) => (Math.abs(next - x) < Math.abs(best - x) ? next : best));
    return headingTo(goal, x);
  }
  const exit = firstExit(place, objective.place);
  return exit ? headingTo(exit.x, x) : null;
}

// The way out of `place` the next step needs ("portal", "door", "descent",
// "up" or "down"), with its x; null when the step is in this place.
export function guideExit(objective, place) {
  if (!objective || !place || place === objective.place) return null;
  const exit = firstExit(place, objective.place);
  return exit ? { name: exit.name, x: exit.x } : null;
}

// Both the village and the farm are in Tlaltícpac; Mictlan's black river is
// Itzcuintlan; below it lies Apanohuayan.
export function guideRealm(objective) {
  if (objective.place === "apanohuayan") return "apanohuayan";
  if (isLevel(objective.place)) return objective.place;
  return objective.place === "mictlan" ? "itzcuintlan" : "tlalticpac";
}
