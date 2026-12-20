// Times the search and the tile step in headless Chromium, on the packaged site (docs/) as it is, through the page's own
// worker: what a visitor's browser does for one calculation. With --engine FILE the site is copied to a temporary folder
// and that WebAssembly build takes the place of the packaged engine, so that two builds can be compared in one session.
// Needs Playwright with Chromium. The page's background map comes from the internet and is not needed for the figures.
// Usage: node checks/search_timing_browser.mjs [--engine FILE] [--kind weekday] [--ticket all|deutschlandticket] [--runs 5] [--places 6]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";
import { projectFolder } from "./engine_host.mjs";
import { PLACES } from "./search_timing.mjs";

const argument = (name, fallback) => { const at = process.argv.indexOf("--" + name); return at >= 0 ? process.argv[at + 1] : fallback; };
const engineFile = argument("engine", null), kind = argument("kind", "weekday"), ticketMode = argument("ticket", "all"), runs = Number(argument("runs", 5)), placeCount = Number(argument("places", PLACES.length));
const { chromium } = createRequire(import.meta.url)("playwright");

let siteFolder = path.join(projectFolder, "docs"), temporaryFolder = null;
if (engineFile) {
  temporaryFolder = fs.mkdtempSync(path.join(os.tmpdir(), "site-with-engine-"));
  fs.cpSync(siteFolder, temporaryFolder, { recursive: true });
  const manifest = JSON.parse(fs.readFileSync(path.join(temporaryFolder, "manifest.json"), "utf8"));
  fs.copyFileSync(path.resolve(engineFile), path.join(temporaryFolder, manifest.engine.file));
  siteFolder = temporaryFolder;
}
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm" };
const server = http.createServer((request, response) => {
  const file = path.join(siteFolder, decodeURIComponent(new URL(request.url, "http://localhost").pathname).replace(/\/$/, "/index.html"));
  if (!file.startsWith(siteFolder) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); response.end(); return; }
  response.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" }); fs.createReadStream(file).pipe(response);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

const browser = await chromium.launch(), page = await browser.newPage();
await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
await page.waitForFunction(() => globalThis.germanyTravelTimes && globalThis.germanyTravelTimes.calculations, null, { timeout: 120000 });
const summary = (values) => { const sorted = [...values].sort((a, b) => a - b); return `${sorted[Math.floor(sorted.length / 2)].toFixed(2)} (${sorted[0].toFixed(2)}-${sorted[sorted.length - 1].toFixed(2)})`; };
console.log(`headless Chromium ${browser.version()}, ${kind}, ${ticketMode === "all" ? "all connections" : "D-Ticket only"}, engine ${engineFile || "as packaged in docs/"}, ${runs} runs per figure: median (range)`);
const all = { search: [], tiles: [] };
let number = 0, memory = 0;
for (const [name, latitude, longitude] of PLACES.slice(0, placeCount)) for (const direction of ["to", "from"]) {
  const search = [], tiles = [];
  for (let run = 0; run < runs; run++) {
    // every run gets a name of its own, so that the page works it out again instead of showing the kept result
    const finished = await page.evaluate(async ({ latitude, longitude, direction, kind, ticketMode, label }) => {
      const site = globalThis.germanyTravelTimes, tile = site.tileAt(latitude, longitude), before = site.calculations.state.finished.length ? site.calculations.state.finished[0] : null;
      site.calculations.want([{ identifierText: label, tile, name: label, direction, kindOfDay: kind, ticketMode }]);
      for (;;) {
        await new Promise((resolve) => setTimeout(resolve, 50));
        if (site.calculations.state.failure) throw new Error(site.calculations.state.failure);
        const latest = site.calculations.state.finished[0];
        if (latest && latest !== before && latest.name === label) return { searchSeconds: latest.searchSeconds, tilesSeconds: latest.tilesSeconds, memoryMegabytes: latest.memoryMegabytes };
      }
    }, { latitude, longitude, direction, kind, ticketMode, label: "timing run " + ++number });
    search.push(finished.searchSeconds); tiles.push(finished.tilesSeconds); memory = finished.memoryMegabytes;
  }
  all.search.push(...search); all.tiles.push(...tiles);
  console.log(`  ${direction.padEnd(4)} ${name.padEnd(24)} search ${summary(search)} s, tile step ${summary(tiles)} s`);
}
console.log(`all ${all.search.length} runs: search median ${summary(all.search)} s, tile step median ${summary(all.tiles)} s; engine memory ${memory} MB`);
await browser.close(); server.close();
if (temporaryFolder) fs.rmSync(temporaryFolder, { recursive: true, force: true });
