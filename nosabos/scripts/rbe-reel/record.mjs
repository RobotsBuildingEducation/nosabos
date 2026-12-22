// Re-records the Robots Building Education reel on /links from the real app
// in embedded-sunset, in every shape and both languages, into public/media.
// Needs embedded-sunset's dev server running, Google Chrome, and Swift (macOS).
//
//   node scripts/rbe-reel/record.mjs [--origin http://localhost:4445]
//        [--shape phone|tablet|desktop] [--language en|es] [--shots roof,sign] [--out dir]
//
// The reel follows one idea: you answer, the robots build it, the school
// grows. App screens are filmed by film-app.mjs and the 3D shots, each with a
// job and a camera of its own, by world.js. `--shots` films only those again
// and re-cuts the reel with the frames that are already there.
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { filmApp } from "./film-app.mjs";
import { filmWorld } from "./film-world.mjs";
import { SHAPES, frameFor } from "./shapes.mjs";

const run = promisify(execFile);
const REEL = [
  { app: "trace" }, // a question about the roof, answered
  { world: "roof" }, // and the three sheets it called for
  { app: "type" }, // a loop, typed
  { world: "ladder" }, // rung by rung
  { world: "timelapse" }, // the hall, over two days and nights
  { panels: ["solar", "garden", "paving"] },
  { world: "safe" }, // indoors, a lesson about access rules
  { world: "sign" }, // the night shift
  { world: "opening" }, // the ribbon and the first class
];
const TRANSITION = 10;
const FPS = 30;
const AT_ONCE = Number(process.env.AT_ONCE) || 3;

const here = path.dirname(fileURLToPath(import.meta.url));
const option = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const origin = option("origin", "http://localhost:4445");
const media = path.resolve(option("out", path.resolve(here, "../../public/media")));
const only = option("shots", "")?.split(",").filter(Boolean);
const work = path.join(os.tmpdir(), "rbe-reel");
const shapes = option("shape") ? [option("shape")] : Object.keys(SHAPES);
const languages = option("language") ? [option("language")] : ["en", "es"];
fs.mkdirSync(media, { recursive: true });

const reels = shapes.flatMap((shape) => languages.map((language) => ({ shape, language })));
const folder = ({ shape, language }, shot) => path.join(work, `${shape}-${language}`, shot);
const films = reels.flatMap((reel) => REEL.flatMap((item) => (item.panels ?? [item.app || item.world]).map((name) => {
  const out = folder(reel, name);
  const options = { origin, language: reel.language, out, ...frameFor(reel.shape, Boolean(item.panels)) };
  return { name, out, film: () => (item.app ? filmApp({ ...options, scene: name }) : filmWorld({ ...options, shot: name })) };
}))).filter(({ name, out }) => !only.length || only.includes(name) || !fs.existsSync(out));

// A busy computer can keep a page from loading in time, so a shot gets a
// second try. One that still fails leaves no half-filmed folder behind.
const take = async ({ film, out }) => {
  try {
    return await film();
  } catch {
    try {
      return await film();
    } catch (error) {
      fs.rmSync(out, { recursive: true, force: true });
      throw error;
    }
  }
};
const queue = [...films];
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  for (let next = queue.shift(); next; next = queue.shift()) {
    const frames = await take(next);
    console.log(path.relative(work, next.out), `${(frames / FPS).toFixed(1)}s`);
  }
}));

const cutter = path.join(work, `encode-${process.pid}`);
await run("swiftc", ["-O", path.join(here, "encode.swift"), "-o", cutter]);
const count = (dir) => fs.readdirSync(dir).filter((file) => file.endsWith(".jpg")).length;
for (const reel of reels) {
  const { size, bitrate } = SHAPES[reel.shape];
  const name = `rbe-reel-${reel.shape}-${reel.language}`;
  const shots = REEL.map((item) => {
    if (!item.panels) {
      const dir = folder(reel, item.app || item.world);
      return { dir, frames: count(dir) };
    }
    const panels = item.panels.map((shot) => folder(reel, shot));
    return { panels, frames: Math.min(...panels.map(count)) };
  });
  const config = path.join(work, `${name}.json`);
  fs.writeFileSync(config, JSON.stringify({
    out: path.join(work, `${name}.mp4`), poster: path.join(work, `${name}.jpg`),
    width: size[0], height: size[1], fps: FPS, bitrate, transition: TRANSITION, shots,
  }));
  const { stdout } = await run(cutter, [config]);
  for (const type of ["mp4", "jpg"]) fs.copyFileSync(path.join(work, `${name}.${type}`), path.join(media, `${name}.${type}`));
  console.log(stdout.trim());
}
fs.rmSync(cutter);
