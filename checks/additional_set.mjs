// A country with an additional set beside it (web/countries.js: sets) against the same country whole, from the stand-in that
// checks/additional_set_standin.py makes. Runs the page's own modules and worker.js in Node.
//   node checks/additional_set.mjs <stand-in folder> <output folder> whole|real-walks|rule <kind of day> coarse|fine [all|deutschlandticket]
//   node checks/additional_set.mjs <stand-in folder> <output folder> compare <kind of day> coarse|fine [all|deutschlandticket]
// whole: the country as published. rule: country and set as the page joins them. real-walks: the same, but with the real walks
// between the stops of the two in place of the straight lines. "compare" then asks two things:
//   whole = real-walks, for every tile and hour: cutting and joining change nothing;
//   real-walks against rule: what the straight line changes, which is all that is left.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const [standin, output, variant, kind, size, ticketMode = "all"] = process.argv.slice(2);
const PLACES_OF = {
  netherlands: [["Amsterdam, Dam", 52.3731, 4.8926], ["Utrecht, Kanaleneiland", 52.0725, 5.0950], ["Hilversum", 52.2258, 5.1816], ["Haarlem", 52.3878, 4.6386], ["Groningen", 53.2106, 6.5641], ["Emmerich", 51.8343, 6.2542], ["Köln Hbf", 50.9430, 6.9589]],
  france: [["Paris, Châtelet", 48.8586, 2.3470], ["Versailles", 48.8010, 2.1300], ["Meaux", 48.9560, 2.8740], ["Lyon, Bellecour", 45.7578, 4.8320], ["Villefranche-sur-Saône", 45.9850, 4.7200], ["Marseille", 43.2965, 5.3698], ["Lille", 50.6366, 3.0635]],
};
const PLACES = PLACES_OF[Object.keys(JSON.parse(fs.readFileSync(path.join(standin, "with-set", "countries.json"), "utf8")).countries)[0]];
const fileOf = (name) => path.join(output, [name, kind, size, ticketMode].join("-") + ".bin");

if (variant === "compare") {
  const read = (name) => { const buffer = fs.readFileSync(fileOf(name)); return new Uint16Array(buffer.buffer, buffer.byteOffset, buffer.length / 2); };
  // After additional_set_whole.py there are no real walks to compare with: the merged country has the walks of the rule.
  if (!fs.existsSync(fileOf("real-walks"))) {
    const files = ["whole", "rule"].map((name) => fs.openSync(fileOf(name))), [bytes, others] = files.map((file) => fs.fstatSync(file).size), pieces = files.map(() => new Uint16Array(1 << 24));
    if (bytes !== others) throw new Error("not the same tiles");
    let different = 0, reached = 0;                                   // read piece by piece: with the small tiles a file has more than 2 GB
    for (let at = 0; at < bytes; at += pieces[0].byteLength) {
      const length = Math.min(pieces[0].byteLength, bytes - at); files.forEach((file, number) => { if (fs.readSync(file, pieces[number], 0, length, at) !== length) throw new Error("a file ended early"); });
      for (let value = 0; value < length / 2; value++) { if (pieces[0][value] < 1440) reached++; if (pieces[0][value] !== pieces[1][value]) different++; }
    }
    console.log(`${kind}, ${size}, ${ticketMode}: ${PLACES.length} places, both directions = ${bytes / 2} values, ${reached} of them with a connection. Merged country and country with set: ${different} values differ`);
    process.exit(different ? 1 : 0);
  }
  const whole = read("whole"), real = read("real-walks"), rule = read("rule"), count = whole.length / 24 / 2 / PLACES.length;
  if (real.length !== whole.length || rule.length !== whole.length) throw new Error("not the same tiles");
  let different = 0;
  for (let at = 0; at < whole.length; at++) if (whole[at] !== real[at]) different++;
  console.log(`${kind}, ${size}, ${ticketMode}: ${count} tiles, ${PLACES.length} places, both directions = ${whole.length} values. Whole country and country with set, real walks between them: ${different} values differ`);
  for (let number = 0; number < PLACES.length * 2; number++) {
    let faster = 0, slower = 0, most = 0, least = 0, touched = 0, noted = 0;
    for (let tile = 0; tile < count; tile++) {
      let sum = 0;
      for (let hour = 0; hour < 24; hour++) { const at = (number * count + tile) * 24 + hour; sum += rule[at] - real[at]; }
      const mean = sum / 24;
      if (sum) touched++; if (Math.abs(mean) >= 1) noted++;
      if (mean < 0) faster++; if (mean > 0) slower++; most = Math.max(most, mean); least = Math.min(least, mean);
    }
    console.log(`  ${PLACES[number >> 1][0]}, ${number % 2 ? "from" : "to"}: straight lines instead of real walks change ${touched} tiles (${faster} faster, ${slower} slower), ${noted} by a minute or more over the day; most ${least.toFixed(1)} / +${most.toFixed(1)} min`);
  }
  process.exit(different ? 1 : 0);
}

const site = path.resolve(standin, variant === "rule" ? "with-set" : variant), load = (name) => import(pathToFileURL(path.join(site, name)).href);
globalThis.fetch = async (address) => { const file = fileURLToPath(String(address)); return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response("", { status: 404 }); };
globalThis.h3 = createRequire(import.meta.url)(path.join(site, "vendor", "h3-js.umd.js"));
const [countriesModule, tilesModule] = [await load("countries.js"), await load("tiles.js")];
const manifest = JSON.parse(fs.readFileSync(path.join(site, "manifest.json"), "utf8")), index = await countriesModule.loadCountryIndex(manifest);
const countries = countriesModule.describeCountries(index, Object.keys(index.countries), manifest, size === "fine");
if (countries.sets.length !== (variant === "whole" ? 0 : 1)) throw new Error("the set is not as expected");
const canonical = await countriesModule.loadCanonicalStations(countries);
const tiles = await tilesModule.addCountryTiles(await tilesModule.loadTiles(manifest, () => {}, size === "fine" ? "mixed" : "coarse"), countries, canonical, () => {});
// worker.js as it is, with this process as its thread
let receive = null;
globalThis.self = { postMessage: (message) => receive(message) };
await load("worker.js");
const ask = (message, until) => new Promise((resolve, reject) => { receive = (answer) => { if (answer.type === "failed") reject(new Error(answer.text)); else if (answer.type === until) resolve(answer); }; self.onmessage({ data: message }); });
const day = manifest.days[kind], kinds = [day.tables.yesterday, day.tables.today, day.tables.tomorrow], isSmall = Uint8Array.from({ length: tiles.count }, (nothing, tile) => (((tiles.high[tile] >>> 20) & 15) > 8 ? 1 : 0));
const ready = await ask({ type: "start", kindOfDay: kind, ticketMode, engineFile: manifest.engine.file, stationsFile: manifest.stations.file.file, footpathsFile: manifest.footpaths.file.file, tableFiles: kinds.map((name) => manifest.days[name].file.file), tableKinds: kinds, countries, tiles: { ...tiles, isSmall } }, "ready");
const handle = fs.openSync(fileOf(variant), "w");
let seconds = 0;
for (const [number, [, latitude, longitude]] of PLACES.entries()) for (const direction of ["to", "from"]) {
  const result = await ask({ type: "calculate", identifier: 2 * number, tile: tilesModule.tileAt(tiles, latitude, longitude), direction }, "result");
  fs.writeSync(handle, Buffer.from(result.minutes.buffer)); seconds += result.searchSeconds + result.tilesSeconds;
}
fs.closeSync(handle);
console.log(`${variant}, ${kind}, ${size}, ${ticketMode}: ${tiles.count} tiles, engine ready after ${ready.loadSeconds.toFixed(1)} s with ${(ready.memoryBytes / 1048576).toFixed(0)} MB, ${(seconds / PLACES.length / 2).toFixed(2)} s a calculation`);
