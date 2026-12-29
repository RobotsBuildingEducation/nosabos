import { MAPS } from "./maps";

// Who plays whom in each story, in the order of its cast in
// episodes/manifests.js. Everybody named here lives in that place (`places` in
// its map), so the barista stands behind the counter and the editor at a desk.
const ROLES = {
  marketRush: ["yachiru"],
  cafeShift: ["yachiru", "neko", "yoruichi"],
  movingDay: ["jiraiya", "sheilfer", "yachiru"],
  frontDesk: ["yoruichi", "neko", "jiraiya"],
  ticketWindow: ["yachiru", "sheilfer", "yoruichi"],
  clinic: ["jiraiya", "yachiru", "neko"],
  partyPrep: ["yachiru", "sheilfer", "jiraiya"],
  detective: ["neko", "jiraiya", "yoruichi"],
  fortuneTeller: ["yoruichi", "yachiru", "sheilfer"],
  newsroom: ["neko", "yachiru", "sheilfer"],
  tertulia: ["yoruichi", "neko", "jiraiya"],
  storyWorkshop: ["yoruichi", "yachiru", "sheilfer"],
};
// The market has room for all five, so whoever comes shopping there changes
const SHOPPERS = ["neko", "yoruichi", "sheilfer", "jiraiya"];

// The names the rest of the app knows them by, for their voices
export const CHARACTERS = {
  yachiru: { id: "yachiru", name: "Yachiru" },
  yoruichi: { id: "purple-girl", name: "Yoruichi" },
  neko: { id: "cat", name: "Neko" },
  sheilfer: { id: "hamster", name: "Sheilfer" },
  jiraiya: { id: "frog", name: "Jiraiya" },
};

// The paper place a story happens in, or null if it has none
export const paperPlaceOf = (scenario) => {
  const id = scenario?.authoredEpisode?.id;
  return Object.hasOwn(MAPS, id ?? "") ? id : null;
};

export function castFor(place, count = 3, roll = Math.random) {
  const cast = [...ROLES[place]], rest = SHOPPERS.filter((id) => !cast.includes(id));
  while (cast.length < count && rest.length) cast.push(rest.splice(Math.floor(roll() * rest.length), 1)[0]);
  return Array.from({ length: count }, (_, i) => cast[i % cast.length]);
}

// Fetched ahead, while the story is still being written
export const warmPaperPlace = (id) => { MAPS[id]?.().catch(() => {}); };
