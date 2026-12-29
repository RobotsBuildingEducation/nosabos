/**
 * The A1-C2 flashcards as one list, for the game's word pools.
 * The cards themselves live in ./flashcards, one file per level.
 */

import { FLASHCARDS_A1 } from "./flashcards/a1.js";
import { FLASHCARDS_A2 } from "./flashcards/a2.js";
import { FLASHCARDS_B1 } from "./flashcards/b1.js";
import { FLASHCARDS_B2 } from "./flashcards/b2.js";
import { FLASHCARDS_C1 } from "./flashcards/c1.js";
import { FLASHCARDS_C2 } from "./flashcards/c2.js";

export const FLASHCARD_DATA = [
  ...FLASHCARDS_A1,
  ...FLASHCARDS_A2,
  ...FLASHCARDS_B1,
  ...FLASHCARDS_B2,
  ...FLASHCARDS_C1,
  ...FLASHCARDS_C2,
];
