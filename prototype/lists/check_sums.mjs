// Checks list_sums.c against the page itself: the page's own worker (worker.js) works out every place of one list, and the sums and the hours without
// a connection must be the same for every tile.   node --max-old-space-size=9000 check_sums.mjs <site folder> <list_inputs folder> <list_sums folder> <list> <kinds, e.g. weekday,weekday,weekday> <from|to> [all|deutschlandticket]
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { pathToFileURL } from "node:url";
const [site, inputs, results, listText, kinds, direction, ticketMode = "all"] = process.argv.slice(2), root = path.resolve(site), list = Number(listText), tableKinds = kinds.split(",");
globalThis.location = { href: "http://localhost/" }; globalThis.h3 = createRequire(import.meta.url)(path.join(root, "vendor/h3-js.umd.js"));
globalThis.fetch = async (address) => { let text = String(address instanceof Request ? address.url : address).split("?")[0]; const file = text.startsWith("file:") ? decodeURIComponent(new URL(text).pathname) : path.join(root, text.replace("http://localhost/", "")); return new Response(fs.readFileSync(file), { headers: file.endsWith(".wasm") ? { "content-type": "application/wasm" } : {} }); };
let waiting = null; globalThis.self = globalThis; globalThis.postMessage = (message) => { if (message.type === "failed") { console.error(message.text); process.exit(3); } if (waiting && (message.type === "ready" || message.type === "result")) waiting(message); };
const load = (name) => import(pathToFileURL(path.join(root, name)));
const { loadTiles, addCountryTiles } = await load("tiles.js"), C = await load("countries.js"), manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"))), index = await C.loadCountryIndex(manifest);
const countries = C.describeCountries(index, Object.keys(index.countries), manifest, true), canonical = await C.loadCanonicalStations(countries), tiles = await addCountryTiles(await loadTiles(manifest, () => {}, "mixed"), countries, canonical, () => {});
if (!tiles.isSmall) tiles.isSmall = Uint8Array.from(tiles.high, (high) => ((high >>> 20) & 15) === 9 ? 1 : 0);
await load("worker.js");
const ask = (message) => new Promise((resolve) => { waiting = resolve; globalThis.onmessage({ data: message }); });
await ask({ type: "start", kindOfDay: tableKinds[1], ticketMode, engineFile: manifest.engine.file, stationsFile: manifest.stations.file.file, footpathsFile: manifest.footpaths.file.file, tableFiles: tableKinds.map((kind) => manifest.days[kind].file.file), tiles, countries, tableKinds });
const read = (folder, name) => { const bytes = fs.readFileSync(path.join(folder, name)); return new Uint32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4); }, order = read(inputs, "order.u4");
const homes = fs.readFileSync(path.join(inputs, "places.txt"), "utf8").trim().split("\n").map((line) => Number(line.split(" ")[0])), places = JSON.parse(fs.readFileSync(path.join(inputs, "lists.json")))[list].places, sums = new Uint32Array(24 * tiles.count);
if (order.length !== tiles.count) throw new Error("other tiles");
let gapFaults = 0;
for (const { place, weight } of places) {
  const { minutes } = await ask({ type: "calculate", identifier: "p" + place, tile: homes[place], direction }), gaps = read(results, `gaps-${place}.u4`); let at = 0;
  for (let row = 0; row < order.length; row++) { const from = 24 * order[row]; let hours = 0; for (let hour = 0; hour < 24; hour++) { const value = minutes[from + hour]; sums[24 * row + hour] += weight * value; if (value >= 1440) hours |= 1 << hour; } if (hours) { if (gaps[at] !== row || gaps[at + 1] !== hours >>> 0) gapFaults++; else at += 2; } }
  if (at !== gaps.length) gapFaults++;
  console.log(`place ${place} done`);
}
const given = new Uint32Array(24 * tiles.count), file = fs.openSync(path.join(results, `sums-${list}.u4`)); fs.readSync(file, new Uint8Array(given.buffer), 0, given.byteLength, 0);
let other = 0, most = 0; for (let at = 0; at < sums.length; at++) if (sums[at] !== given[at]) { other++; most = Math.max(most, Math.abs(sums[at] - given[at])); }
console.log(`${places.length} places, ${sums.length} sums: ${other} different (at most ${most}), hours without a connection: ${gapFaults} faults`); process.exit(other || gapFaults ? 1 : 0);
