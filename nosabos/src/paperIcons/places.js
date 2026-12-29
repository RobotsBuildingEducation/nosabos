import { Columns, Flask, Plane, Plate, Tree } from "./lessons";
import { Book, Gamepad, House, Party, PersonGlad, Sparkles, Trophy } from "./things";

// Game places are stored with an emoji; this is the drawing for each one.
const DRAWN = {
  "✨": Sparkles, "👋": PersonGlad, "🎮": Gamepad, "🏆": Trophy, "🛋️": House, "🍽️": Plate,
  "📚": Book, "✈️": Plane, "🌲": Tree, "🏛️": Columns, "🔬": Flask, "🎉": Party,
};
export const placeIcon = (emoji, otherwise = Trophy) => DRAWN[emoji] || otherwise;
export { Bulb } from "./lessons";
