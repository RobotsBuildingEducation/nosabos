import { LEVELS } from "./mictlanLevels.js";

// The quest log's entries, in story order: only quests that exist.
export const codexEntries = [
  {
    id: "introduction",
    word: "notokaj",
    icon: "dog",
  },
  {
    id: "omitl",
    word: "omitl",
    icon: "bone",
  },
  {
    id: "centli",
    word: "sintli",
    icon: "corn",
  },
  {
    id: "amatl",
    word: "amatl",
    icon: "note",
  },
  {
    id: "huitzilin",
    word: "huitzilin",
    icon: "hummingbird",
  },
  // Act 2: one entry per level of Mictlan, then the crossing.
  ...LEVELS.map((level) => ({ id: level.id, word: level.name, icon: level.icon })),
  {
    id: "ending",
    word: "Apanohuayan",
    icon: "crossing",
  },
];
