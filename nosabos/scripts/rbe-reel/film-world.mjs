// Films one of the 3D shots in world.js into a folder of JPEGs.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openStudio } from "./studio.mjs";
import { frameFor } from "./shapes.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

export async function filmWorld({ origin, shot, out, width, height, outWidth, outHeight, language = "en", seconds, every = 1 }) {
  const scale = outWidth / width;
  const options = { shot, outWidth, outHeight, width, height, scale, language, seconds };
  const html = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400..900&display=swap" rel="stylesheet">
<style>html,body{margin:0;background:#494480}#host{position:fixed;left:0;top:0;width:${width}px;height:${height}px;overflow:hidden}#host canvas{display:block}</style>
<script type="module">
import RefreshRuntime from "/@react-refresh";
RefreshRuntime.injectIntoGlobalHook(window);
window.$RefreshReg$ = () => {};
window.$RefreshSig$ = () => (type) => type;
window.__vite_plugin_react_preamble_installed__ = true;
</script></head><body><div id="host"></div>
<script id="options" type="application/json">${JSON.stringify(options)}</script>
<script type="module">${fs.readFileSync(path.join(here, "world.js"), "utf8")}</script>
</body></html>`;
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const url = `${origin}/__reel.html`;
  const studio = await openStudio({ width, height, scale, page: { url, html } });
  try {
    await studio.goto(url);
    await studio.until("window.ready");
    await studio.evaluate("film.setup().then(() => true)");
    const frames = await studio.evaluate("film.frames");
    for (let i = 0; i < frames; i++) {
      const data = await studio.evaluate(`film.frame(${i})`);
      if (i % every === 0) fs.writeFileSync(path.join(out, `${String(i).padStart(5, "0")}.jpg`), Buffer.from(data.split(",")[1], "base64"));
    }
    return frames;
  } finally {
    studio.close();
  }
}

// node film-world.mjs <shot> <out> [phone|tablet|desktop] [every] [panel]
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [shot, out, shape = "desktop", every = "1", panel] = process.argv.slice(2);
  const began = Date.now();
  const frames = await filmWorld({ origin: process.env.ORIGIN || "http://localhost:4445", shot, out, every: Number(every), ...frameFor(shape, Boolean(panel)) });
  console.log(shot, shape, frames, "frames", ((Date.now() - began) / 1000).toFixed(1) + "s");
}
