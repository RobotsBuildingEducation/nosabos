import { abuelo } from "./abuelo.js";
import { xochitl } from "./xochitl.js";
import { xolotl } from "./xolotl.js";
import { doors, farmEars, portals, villageBone } from "./villageQuestProps.js";

// The quest helper: what to do next, and which way to walk for it.
// World order: farm ← (door) village (portal) → Mictlan.

// Close enough that the helper says "right here" instead of pointing.
const HERE = 36;

const people = {
  xochitl: { name: "Xochitl", place: "village", x: xochitl.x },
  xolotl: { name: "Xolotl", place: "mictlan", x: xolotl.x },
  abuelo: { name: "Weyitatah", place: "farm", x: abuelo.x },
};

const talk = (who) => ({ action: "talkTo", name: people[who].name, place: people[who].place, xs: [people[who].x] });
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

// The next step in story order: a quest already under way comes before one
// not started yet. Huitzilin's note waits for the first three. null when
// there's nothing to point at. `key` changes whenever the step does.
export function nextObjective({ intro, bone, corn, note, ears = [] }) {
  const quests = [["introduction", intro], ["omitl", bone], ["centli", corn]];
  const pick = quests.find(([, stage]) => stage === "active" || stage === "carrying")
    || quests.find(([, stage]) => stage !== "learned");
  if (pick) return { key: pick.join(":"), ...objectiveFor(pick[0], pick[1], ears) };
  if (note === "locked") return { key: "amatl:locked", ...talk("xochitl") };
  // The note was read but not yet translated for her.
  return note === "active" ? { key: "amatl:active", ...bring("translateNote", "xochitl") } : null;
}

// Each place's ways out, and where they lead.
const links = {};
for (const exits of [portals, doors]) {
  for (const [place, exit] of Object.entries(exits)) (links[place] ||= []).push({ to: exit.to, x: exit.x });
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

// Both the village and the farm are in Tlaltícpac; Mictlan's black river is Itzcuintlan.
export function guideRealm(objective) {
  return objective.place === "mictlan" ? "itzcuintlan" : "tlalticpac";
}
