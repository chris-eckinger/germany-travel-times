// Lets the page itself calculate and keeps the value of every tile, for comparisons between states.
//     node independent-tests/page_values.mjs <folder with the published site> <output folder> <jobs.json>
// A job: { "name", "countries": ["luxembourg", …], "place": [latitude, longitude], "direction": "from"|"to", "kind": "weekday"|… }.
// Writes <name>.bin: per tile Float64 latitude, longitude, minutes (NaN: no connection), high and low half of the identifier.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url), { chromium } = require("playwright"), [folder, output, jobsFile] = process.argv.slice(2);
const { address, serve } = require("../checks/site/serve.js"), server = await serve(path.resolve(folder)), jobs = JSON.parse(fs.readFileSync(jobsFile));
fs.mkdirSync(output, { recursive: true });
const browser = await chromium.launch();
for (const job of jobs) {
  const begun = Date.now(), context = await browser.newContext({ viewport: { width: 1200, height: 800 } }), page = await context.newPage(), errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await context.route((url) => url.hostname !== "localhost", (route) => route.abort());
  try {
    await context.addInitScript(({ place, countries, direction, kind }) => { if (location.protocol === "about:" || localStorage.getItem("germany-travel-times-v1")) return;
      localStorage.setItem("germany-travel-times-v1", JSON.stringify({ places: [{ identifierText: "", name: "Test", weight: 1, point: [Math.round(place[0] * 1e7), Math.round(place[1] * 1e7)] }], direction, kindOfDay: kind }));
      localStorage.setItem("germany-travel-times-v1-countries", JSON.stringify(countries)); }, { direction: "from", kind: "weekday", ...job });
    await page.goto(address);
    await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.state.places.length === 1 && germanyTravelTimes.isComplete() && !germanyTravelTimes.calculations.state.running && !germanyTravelTimes.isRefining(), null, { timeout: 280000, polling: 300 });
    const packed = await page.evaluate(() => { const { tiles } = germanyTravelTimes, values = germanyTravelTimes.allValues(), row = new Float64Array(5 * tiles.count);
      for (let tile = 0; tile < tiles.count; tile++) row.set([tiles.latitudeE7[tile] / 1e7, tiles.longitudeE7[tile] / 1e7, values[tile], tiles.high[tile], tiles.low[tile]], 5 * tile);
      const bytes = new Uint8Array(row.buffer), parts = []; for (let at = 0; at < bytes.length; at += 32768) parts.push(String.fromCharCode.apply(null, bytes.subarray(at, at + 32768))); return [btoa(parts.join("")), germanyTravelTimes.countries()?.keys ?? [], germanyTravelTimes.state.direction, germanyTravelTimes.state.kindOfDay]; });
    const bytes = Buffer.from(packed[0], "base64"); fs.writeFileSync(path.join(output, job.name + ".bin"), bytes);
    console.log(`${job.name}: ${bytes.length / 40} tiles, ${packed.slice(1).join(" / ")}, ${((Date.now() - begun) / 1000).toFixed(0)} s${errors.length ? "; errors " + errors.join(" | ") : ""}`);
  } catch (error) { console.log(`${job.name}: FAILED ${error.message.slice(0, 200)} ${errors.join(" | ")} status "${await page.evaluate(() => document.getElementById("statusLine").textContent).catch(() => "")}"`); }
  await context.close();
}
await browser.close(); server.kill();
