// The reference of region_page_check.js: one search over the whole timetable of all countries, without any regions, in Node. It uses the
// worker of the page as it was before the map by regions (web/worker.js) with the tiles and joins of web/tiles.js and web/countries.js.
//     node --max-old-space-size=9000 checks/site/full_search.mjs <site folder with the whole timetables> <questions.json> <answers.json>
// questions: [{ kindOfDay, ticketMode, direction, place: [latitude, longitude], points: { name: [latitude, longitude] } }]
// answers: the same list with place: id of the tile, tiles: { name: { id, hours: 24 minutes } } (null: no tile there).
// Everything the timetables hold is used, countries without a connection included. About 60 s and 6 GB for 14 countries and one kind of day.
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath, pathToFileURL } from "node:url";
const [site, questionsFile, answersFile] = process.argv.slice(2).map((one) => path.resolve(one)), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), web = path.join(root, "web"), engineFile = path.join(root, "engine/engine.wasm");
globalThis.h3 = createRequire(import.meta.url)(path.join(site, "vendor/h3-js.umd.js")); globalThis.location = { href: "http://localhost/" };
// names are looked up in the site folder, whatever folder the module that asks lies in
globalThis.fetch = async (address) => { const text = String(address), name = text.startsWith("file:") ? path.relative(web, fileURLToPath(text)) : text, file = name.endsWith("engine.wasm") ? engineFile : path.resolve(site, name); return new Response(fs.readFileSync(file)); };
const own = (name) => import(pathToFileURL(path.join(web, name)).href);
const { loadTiles, addCountryTiles, tileAt, tileIdentifierText } = await own("tiles.js"), { loadCountryIndex, describeCountries, loadCanonicalStations } = await own("countries.js");
const questions = JSON.parse(fs.readFileSync(questionsFile)), manifest = JSON.parse(fs.readFileSync(path.join(site, "manifest.json"))), index = await loadCountryIndex(manifest), keys = Object.keys(index.countries);
const describe = () => describeCountries(index, keys, manifest, true), canonical = await loadCanonicalStations(describe());
const waiting = new Map(); let ready = null;
globalThis.self = globalThis; globalThis.postMessage = (message) => { if (message.type === "ready") ready.done(); else if (message.type === "failed") { if (waiting.has(message.identifier)) waiting.get(message.identifier).fail(new Error(message.text)); else ready.fail(new Error(message.text)); } else if (message.type === "result") waiting.get(message.identifier).done(message.minutes); };
const views = [...new Set(questions.map((one) => one.kindOfDay + "|" + one.ticketMode))];
if (views.length > 1) throw new Error("One view (kind of day and ticket) per run: the engine's memory never shrinks");
const [kindOfDay, ticketMode] = views[0].split("|"), day = manifest.days[kindOfDay], fileOf = (kind) => manifest.days[kind].file.file, kinds = ["yesterday", "today", "tomorrow"].map((one) => day.tables[one]);
// The tiles are made anew for the worker, which lets go of their lists; the page's names of the tiles are read from the first set.
const countries = describe(), tiles = await addCountryTiles(await loadTiles(manifest, () => {}, "mixed"), countries, canonical, () => {});
await own("worker.js");
const isReady = new Promise((done, fail) => { ready = { done, fail }; });
self.onmessage({ data: { type: "start", kindOfDay, ticketMode, engineFile: "engine.wasm", stationsFile: manifest.stations.file.file, footpathsFile: manifest.footpaths.file.file, tableFiles: kinds.map(fileOf), tableKinds: kinds, countries } });
const isSmall = tiles.isSmall || Uint8Array.from({ length: tiles.count }, (_, tile) => (tileIdentifierText(tiles, tile)[1] === "9" ? 1 : 0));
self.onmessage({ data: { type: "tiles", countries, tiles: { isSmall, count: tiles.count, homeCount: tiles.homeCount, latitudeE7: tiles.latitudeE7, longitudeE7: tiles.longitudeE7, accessOffsets: tiles.accessOffsets, accessStations: tiles.accessStations, accessSeconds: tiles.accessSeconds } } });
await isReady;
let identifier = 0; const answers = [];
for (const question of questions) {
  const place = tileAt(tiles, ...question.place), names = Object.keys(question.points), wanted = names.map((name) => tileAt(tiles, ...question.points[name])), known = [...new Set(wanted.filter((tile) => tile >= 0))].sort((one, other) => one - other), own = identifier++;
  if (place < 0) throw new Error("no tile at the place " + question.place);
  const minutes = await new Promise((done, fail) => { waiting.set(own, { done, fail }); self.onmessage({ data: { type: "calculate", identifier: own, tile: place, direction: question.direction, stages: [], onlyTiles: Int32Array.from(known), pauseBeforeTheRest: 0 } }); });
  answers.push({ ...question, place: tileIdentifierText(tiles, place), tiles: Object.fromEntries(names.map((name, at) => [name, wanted[at] < 0 ? null : { id: tileIdentifierText(tiles, wanted[at]), hours: Array.from(minutes.subarray(24 * known.indexOf(wanted[at]), 24 * known.indexOf(wanted[at]) + 24)) }])) });
}
fs.writeFileSync(answersFile, JSON.stringify(answers)); process.exit(0);
