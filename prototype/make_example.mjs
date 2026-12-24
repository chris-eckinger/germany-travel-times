// The ready-made times of the example before the first own place (settings.examplePlace in web/settings.js):
//     node prototype/make_example.mjs <site folder> <page, such as trial/>
// After every packing (pack_trial.py): the file only counts for the timetables and tiles it was made with; without it the page starts empty, as before.
// The packed page itself calculates the place, as on mobile data: only for the part of the map in view. What it keeps of that in the browser is the file.
import { createHash } from "node:crypto"; import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const require = createRequire(import.meta.url), { chromium } = require("playwright"), { address, serve } = require("../checks/site/serve.js"), [, , site, page] = process.argv;
if (!page) { console.log("node prototype/make_example.mjs <site folder> <page, such as trial/>"); process.exit(2); }
const folder = path.resolve(site, page), [mark] = fs.readdirSync(folder).filter((name) => name.startsWith("regions-") && fs.existsSync(path.join(folder, name, "index.json"))), indexFile = path.join(folder, mark, "index.json"), index = JSON.parse(fs.readFileSync(indexFile));
delete index.example; fs.writeFileSync(indexFile, JSON.stringify(index));      // the page must not start with the example of before
const { settings } = await import("data:text/javascript;base64," + fs.readFileSync(path.join(folder, "settings.js")).toString("base64")), { examplePlace: place } = settings, server = await serve(path.resolve(site)), browser = await chromium.launch();
try {
  // The page with the map of just the size that shows the whole box at the example's zoom.
  const heightOf = (latitude) => Math.log(Math.tan(Math.PI / 4 + latitude * Math.PI / 360)) * 180 / Math.PI, [west, south, east, north] = place.box, scale = 512 * 2 ** place.zoom / 360, SIDE = 348;
  const context = await browser.newContext({ viewport: { width: Math.ceil((east - west) * scale) + SIDE, height: Math.ceil((heightOf(north) - heightOf(south)) * scale) } });
  await context.addInitScript(() => { Object.defineProperty(navigator, "connection", { value: { type: "cellular", saveData: false, addEventListener() {} } }); });
  const tab = await context.newPage(); await tab.goto(address + page);
  await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 90000 }); await tab.waitForTimeout(3000);
  // The place is tapped in the middle of the map and added, so nothing outside the view is ever asked for.
  await tab.evaluate(({ longitude, latitude, zoom }) => germanyTravelTimes.map.jumpTo({ center: [longitude, latitude], zoom }), place); await tab.waitForTimeout(3000);
  const middle = await tab.evaluate(() => { const { left, top, width, height } = document.getElementById("map").getBoundingClientRect(); return [left + width / 2, top + height / 2]; });
  await tab.mouse.click(...middle); await tab.waitForSelector("#addPlaceButton:visible", { timeout: 30000 }); await tab.click("#addPlaceButton");
  await tab.waitForFunction(() => germanyTravelTimes.countedPlaces() === 1 && germanyTravelTimes.isComplete(), null, { timeout: 180000 });
  const read = () => tab.evaluate(async () => {
    for (const name of await caches.keys()) { const cache = await caches.open(name); for (const request of await cache.keys()) {
      const found = /kept-searches\/([^/]+)\/search\/(.+)$/.exec(request.url); if (!found || !/^[0-9a-f]+\|\w+\|\w+\|\w+$/.test(decodeURIComponent(found[2]))) continue;
      const bytes = new Uint8Array(await (await cache.match(request)).arrayBuffer()); let text = ""; for (let at = 0; at < bytes.length; at += 32768) text += String.fromCharCode(...bytes.subarray(at, at + 32768));
      return { version: decodeURIComponent(found[1]), name: decodeURIComponent(found[2]), text: btoa(text) };
    } }
    return null;
  });
  // It is written a little after the map is complete: taken once it stays the same.
  let kept = null, isSteady = false; for (let turn = 0; turn < 20 && !isSteady; turn++) { await tab.waitForTimeout(3000); const next = await read(); isSteady = Boolean(next && kept && next.text === kept.text); kept = next; }
  if (!isSteady) throw new Error("The page has kept nothing, or it still changes");
  const bytes = Buffer.from(kept.text, "base64"), HEAD = 16, count = bytes.readUInt32LE(8), textBytes = bytes.readUInt32LE(12), textAt = HEAD + 4 * count, about = JSON.parse(bytes.subarray(textAt, textAt + textBytes));
  if (!about.isPart) throw new Error("The whole search was kept, not only the part in view");
  const text = Buffer.from(JSON.stringify({ ...about, version: kept.version, name: kept.name })), head = Buffer.from(bytes.subarray(0, textAt)); head.writeUInt32LE(text.length, 12);
  const file = Buffer.concat([head, text, bytes.subarray(textAt + textBytes)]), name = "example." + createHash("sha256").update(file).digest("hex").slice(0, 10) + ".bin", pool = path.join(folder, "tiles");
  for (const old of fs.readdirSync(pool)) if (/^example\.[0-9a-f]{10}\.bin$/.test(old)) fs.rmSync(path.join(pool, old));
  fs.writeFileSync(path.join(pool, name), file); index.example = "../tiles/" + name; fs.writeFileSync(indexFile, JSON.stringify(index));
  console.log(name + ": " + (file.length / 1e6).toFixed(1) + " MB, " + place.name + ", " + kept.name);
} finally { await browser.close(); server.kill(); }
