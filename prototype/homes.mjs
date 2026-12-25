// The residents of all tiles as the page has them, for all_towns.py: three 64-bit numbers per inhabited tile (latitude, longitude, people).
//   node prototype/homes.mjs <served folder> <packed page in it, such as trial/> <homes.bin>
// The page's own tile worker reads the packed files; it is only made to hand over the middles of the tiles as well.
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), { chromium } = require("playwright"), { serve, address } = require("../checks/site/serve.js"), [, , site, page, file] = process.argv;
const program = fs.readFileSync(path.join(site, page, "tileworker.js"), "utf8"), sends = 'postMessage({ type: "tiles", region, name, ', engineFile = /engineFile: "([^"]+)"/.exec(fs.readFileSync(path.join(site, page, "regionmap.js"), "utf8"))[1], folder = fs.readdirSync(path.join(site, page)).find((name) => /^regions-[0-9a-f]+-/.test(name));
if (program.split(sends).length !== 2) throw new Error("tileworker.js has changed: look at sendTiles");
const server = await serve(path.resolve(site)), browser = await chromium.launch(), context = await browser.newContext(), tab = await context.newPage(), out = fs.openSync(file, "w"); let tiles = 0, people = 0;
await context.route(/\/homes\.html$/, (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html><title>homes</title>" }));
await context.route(/\/tileworker\.js/, (route) => route.fulfill({ contentType: "text/javascript", body: program.replace(sends, sends + "north: block.latitudeE7.slice(), east: block.longitudeE7.slice(), ") }));
await tab.exposeFunction("take", (text) => { const bytes = Buffer.from(text, "base64"), rows = new Float64Array(bytes.buffer, bytes.byteOffset, bytes.length / 8); fs.writeSync(out, bytes); tiles += rows.length / 3; for (let at = 2; at < rows.length; at += 3) people += rows[at]; });
await tab.goto(address + page + "homes.html");
await tab.evaluate(async ([folder, engineFile]) => {
  const base = new URL(folder + "/", location.href).href, index = await (await fetch(base + "index.json")).json(), STEP = 20;
  for (let first = 0; first < index.regions.length; first += STEP) {                       // a new worker now and then: it keeps what it has read
    const worker = new Worker("tileworker.js", { type: "module" }), numbers = index.regions.map((one, number) => number).slice(first, first + STEP), wanted = numbers.map((region) => [region, ["a", "b", "c"].filter((name) => index.regions[region][name])]); let left = wanted.reduce((sum, [, classes]) => sum + classes.length, 0); const saving = [];
    await new Promise((resolve, reject) => {
      worker.onerror = (event) => reject(new Error(event.message));
      worker.onmessage = ({ data }) => {
        if (data.type === "failed") { reject(new Error(data.text)); return; } if (data.type !== "tiles") return;
        const rows = []; data.population.forEach((count, tile) => { if (count) rows.push(data.north[tile] / 1e7, data.east[tile] / 1e7, count); });
        const bytes = new Uint8Array(Float64Array.from(rows).buffer); let text = ""; for (let at = 0; at < bytes.length; at += 30000) text += String.fromCharCode(...bytes.subarray(at, at + 30000)); if (rows.length) saving.push(take(btoa(text))); if (!--left) resolve();
      };
      worker.postMessage({ type: "start", index, folder: base, engineFile, unpackedMost: 64, widestGap: 700, walkingKilometresPerHour: 5, detourFactor: 1.3, noConnection: 1440 }); worker.postMessage({ type: "sets", tileSets: [] });
      for (const [region, classes] of wanted) worker.postMessage({ type: "load", region, classes });
    });
    await Promise.all(saving); worker.terminate();
  }
}, [folder, engineFile]);
console.log(tiles, "inhabited tiles,", people, "people"); fs.closeSync(out); await browser.close(); server.kill(); process.exit(0);
