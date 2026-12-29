// Saves what tests/browser/voice-samples.html records as small audio files in
// src/assets/voiceSamples. Run it, then press Record on that page. Needs macOS
// (afconvert). It only listens on this computer.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PORT = 4599;
const MAX_BYTES = 2 * 1024 * 1024;
const folder = fileURLToPath(new URL("../src/assets/voiceSamples/", import.meta.url));
fs.mkdirSync(folder, { recursive: true });

http
  .createServer((request, response) => {
    response.setHeader("Access-Control-Allow-Origin", "http://localhost:5173");
    response.setHeader("Access-Control-Allow-Headers", "content-type");
    response.setHeader("Access-Control-Allow-Methods", "GET, PUT, OPTIONS");
    const voice = request.url.slice(1);
    // The voices that have a recording.
    if (request.method === "GET") {
      const files = fs.readdirSync(folder).filter((file) => file.endsWith(".m4a"));
      return response.end(JSON.stringify(files.map((file) => file.replace(".m4a", ""))));
    }
    if (request.method === "OPTIONS") return response.writeHead(204).end();
    if (request.method !== "PUT" || !/^[a-z0-9-]+$/.test(voice)) {
      return response.writeHead(400).end("Not a voice");
    }
    const chunks = [];
    let size = 0;
    request.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BYTES) request.destroy();
      else chunks.push(chunk);
    });
    request.on("end", () => {
      const work = fs.mkdtempSync(path.join(os.tmpdir(), "voice-sample-"));
      try {
        const wav = path.join(work, "take.wav");
        fs.writeFileSync(wav, Buffer.concat(chunks));
        const file = path.join(folder, `${voice}.m4a`);
        execFileSync("afconvert", ["-f", "m4af", "-d", "aac", "-b", "48000", wav, file]);
        console.log(`${voice}.m4a ${fs.statSync(file).size} bytes`);
        response.end("saved");
      } catch (error) {
        console.error(voice, error.message);
        response.writeHead(500).end(error.message);
      } finally {
        fs.rmSync(work, { recursive: true, force: true });
      }
    });
  })
  .listen(PORT, "127.0.0.1", () => console.log(`Saving voice samples to ${folder}`));
