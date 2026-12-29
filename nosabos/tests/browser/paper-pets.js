// Every pet dancing and in all its moods, with no account or data.
import { perform } from "../../src/components/paperPet/stage";

const pets = ["ghost", "alien", "robot", "slime", "dog", "axolotl"];
const moods = { happy: "Happy", healthy: "Healthy", unhappy: "Unhappy", stressed: "Stressed", unhealthy: "Unhealthy", dead: "Not active" };
function put(home, words, options) {
  const box = document.createElement("figure"), canvas = document.createElement("canvas"), name = document.createElement("figcaption");
  canvas.setAttribute("aria-hidden", "true");
  name.textContent = words;
  box.append(canvas, name);
  document.getElementById(home).append(box);
  return perform(canvas, options);
}
for (const type of pets) put("dance", type[0].toUpperCase() + type.slice(1), { type, dance: true });
for (const type of pets) for (const mood of Object.keys(moods)) put("moods", moods[mood], { type, mood });
