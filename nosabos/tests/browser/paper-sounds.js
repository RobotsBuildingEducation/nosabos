// The app's own small sounds (utils/SoundManager), made on the spot. A browser
// only lets a page make any once it has been tapped.
import { soundManager } from "/src/utils/SoundManager.js";

const NAMES = { open: "rpgDialogueOpen", pick: "rpgDialogueSelect", right: "correct", wrong: "incorrect", stamp: "submitAction", star: "select", photo: "click", end: "rpgLevelComplete" };
let ready = false;
const wake = () => { if (ready) return; ready = true; soundManager.init().catch(() => { ready = false; }); };
addEventListener("pointerup", wake); addEventListener("keydown", wake);
// In the app this row of the menu turns the music on and off
export const sounds = { name: "Sounds", on: true, set: (on) => soundManager.setEnabled(on) };
export const play = (name) => soundManager.play(NAMES[name]);
