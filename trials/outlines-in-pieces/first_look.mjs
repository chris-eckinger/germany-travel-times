// How soon does the map stand for someone who comes back with one place, over a slow line?
//     node first_look.mjs <served folder with trial/ in it> <Mbit/s> [town, or "none"]
// The server here behaves like GitHub Pages (ten minutes in the browser's cache, files gzipped) behind one line that all requests share, 60 ms away.
// Nothing is asked of other hosts. Times in seconds after opening, from the page's own marks.
import { createRequire } from "node:module"; import fs from "node:fs"; import http from "node:http"; import path from "node:path"; import zlib from "node:zlib";
const { chromium, devices } = createRequire(import.meta.url)("playwright"), [root, speed = "8", town = "München"] = process.argv.slice(2), TYPES = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm" };
const line = { mbit: 0, credit: 0, at: performance.now(), queue: [] }, sent = [], zipped = new Map();
setInterval(() => {
  const now = performance.now(), perMillisecond = line.mbit * 125; line.credit = Math.min(line.credit + perMillisecond * (now - line.at), perMillisecond * 50); line.at = now;
  while (line.credit > 0 && line.queue.length) { const one = line.queue.shift(), piece = one.data.subarray(one.at, one.at + 4096); if (one.response.destroyed) continue; one.response.write(piece); one.at += piece.length; line.credit -= piece.length; if (one.at < one.data.length) line.queue.push(one); else one.response.end(); }
}, 5);
const server = http.createServer((request, response) => {
  let file = path.join(root, decodeURIComponent(request.url.split("?")[0])); if (file.endsWith("/")) file += "index.html"; if (!fs.existsSync(file)) { response.writeHead(404); response.end(); return; }
  if (!zipped.has(file)) zipped.set(file, zlib.gzipSync(fs.readFileSync(file))); const data = zipped.get(file); sent.push([path.basename(file), data.length]);
  response.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "content-encoding": "gzip", "content-length": data.length, "cache-control": "max-age=600" });
  if (line.mbit) setTimeout(() => line.queue.push({ response, data, at: 0 }), 60); else response.end(data);
});
await new Promise((done) => server.listen(0, done)); const origin = `http://localhost:${server.address().port}`, browser = await chromium.launch({ args: ["--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost"] }), laptop = { viewport: { width: 1280, height: 800 } };
let kept = {};
if (town !== "none") {                                 // the page keeps the place itself
  const context = await browser.newContext(laptop), page = await context.newPage(); await page.goto(origin + "/trial/"); await page.waitForTimeout(5000); await page.fill("#searchInput", town); await page.waitForTimeout(6000);
  await page.locator(".addResult").first().click(); await page.waitForTimeout(3000); kept = await page.evaluate(() => ({ ...localStorage })); await context.close();
}
line.mbit = Number(speed);
for (const [kind, options] of [["phone", devices["Pixel 5"]], ["laptop", laptop]]) {
  sent.length = 0; const context = await browser.newContext({ ...options, storageState: { cookies: [], origins: [{ origin, localStorage: Object.entries(kept).map(([name, value]) => ({ name, value })) }] } }), page = await context.newPage(); page.on("pageerror", (error) => console.log("script error:", error.message));
  await page.goto(origin + "/trial/", { waitUntil: "commit" }); let all = null; const began = Date.now();
  while (Date.now() - began < 25000) { await page.waitForTimeout(200); const drawn = await page.evaluate(() => { const map = globalThis.germanyTravelTimes; return map && map.regionMap && map.regionMap.state.marks.firstTiles && map.drawn() ? map.drawn().count : 0; }).catch(() => 0); if (drawn && (!all || drawn > all[1])) all = [Date.now() - began, drawn]; }
  const marks = await page.evaluate(() => { const { firstTiles, firstColours, finished } = germanyTravelTimes.regionMap.state.marks; return { firstTiles, firstColours, finished }; }), shapes = sent.filter(([name]) => name.startsWith("shapes")), seconds = (value) => (value ? (value / 1000).toFixed(1) : "not in 25 s");
  console.log(`${kind}, ${speed} Mbit/s, ${town}: first tiles ${seconds(marks.firstTiles)}, all tiles of the view ${seconds(all && all[0])}, first colours ${seconds(marks.firstColours)}, finished ${seconds(marks.finished)}; outlines: ${shapes.length} files, ${(shapes.reduce((sum, [, size]) => sum + size, 0) / 1e6).toFixed(1)} MB`); await context.close();
}
await browser.close(); process.exit(0);
