// Does a tile get slower when one more country is on? Calculated by the page's own worker (web/worker.js) without a browser.
//   node checks/countries_slower_tiles.mjs <site folder> <countries before> <countries after> <own tiles of> <latitude,longitude> ... [--day=weekday] [--ticket] [--accepted=<file>]
// <countries before>, <countries after>: comma-separated, "-" for Germany alone. A list that begins with "apart:" has all links and groups
// taken away, so that each country has the values it has when it stands alone. <own tiles of>: only the tiles of these
// countries are compared (comma-separated; "germany" is one of them), always as small tiles where people live.
// Every starting place is calculated in both directions; a value is one hour of one tile. Exit code 1 if one is slower.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const HOURS = 24, DIRECTIONS = ["to", "from"], NO_CONNECTION = 1440;
const own = fileURLToPath(import.meta.url), options = process.argv.slice(2).filter((text) => text.startsWith("--")), given = process.argv.slice(2).filter((text) => !text.startsWith("--"));
const option = (name) => { const found = options.find((text) => text === "--" + name || text.startsWith("--" + name + "=")); return found ? found.split("=")[1] || "yes" : ""; };

// The tiles and the worker with one choice of countries: writes for every place 2 x 24 minutes per tile of the page, and where each country's tiles lie.
async function calculateAll(site, list, output, places) {
  const room = fs.mkdtempSync(path.join(os.tmpdir(), "countries-slower-"));
  process.on("exit", () => fs.rmSync(room, { recursive: true, force: true }));
  for (const name of ["countries.js", "tiles.js", "data.js", "settings.js", "worker.js"]) fs.writeFileSync(path.join(room, name), fs.readFileSync(path.join(site, name), "utf8").replace(/\.js\?v=[0-9a-f]+/g, ".js"));
  for (const name of ["data", "vendor"]) fs.symlinkSync(path.join(site, name), path.join(room, name));
  for (const name of ["manifest.json", "countries.json"]) fs.copyFileSync(path.join(site, name), path.join(room, name));
  const isApart = list.startsWith("apart:"), keys = list.replace("apart:", "").split(",").filter((key) => key !== "-");
  if (isApart) { const file = path.join(room, "countries.json"), index = JSON.parse(fs.readFileSync(file)); index.links = []; index.groups = []; fs.writeFileSync(file, JSON.stringify(index)); }
  globalThis.fetch = async (address) => { const file = fileURLToPath(String(address)).split("?")[0]; return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response("", { status: 404 }); };
  globalThis.self = globalThis;
  const holder = { exports: {} }, library = fs.readdirSync(path.join(site, "vendor")).find((name) => /^h3.*js$/.test(name));
  new Function("exports", "module", fs.readFileSync(path.join(site, "vendor", library), "utf8") + "\n;globalThis.h3 = typeof h3 !== 'undefined' && h3.latLngToCell ? h3 : module.exports;")(holder.exports, holder);
  const load = (name) => import(pathToFileURL(path.join(room, name)).href), countriesModule = await load("countries.js"), tilesModule = await load("tiles.js");
  const manifest = JSON.parse(fs.readFileSync(path.join(room, "manifest.json"))), index = await countriesModule.loadCountryIndex(manifest);
  const countries = keys.length ? countriesModule.describeCountries(index, keys, manifest, true) : null;
  if (keys.length && countries.keys.join() !== [...keys].sort((one, other) => Object.keys(index.countries).indexOf(one) - Object.keys(index.countries).indexOf(other)).join()) throw new Error("other countries are on than asked for: " + countries.keys);
  let tiles = await tilesModule.loadTiles(manifest, () => {}, "mixed");
  const homeCount = tiles.homeCount || tiles.count, ranges = { germany: [0, homeCount] };
  if (countries) {
    tiles = await tilesModule.addCountryTiles(tiles, countries, await countriesModule.loadCanonicalStations(countries), () => {});
    let first = homeCount; for (const part of countries.parts) { const count = countriesModule.tileCountOf(part); ranges[part.key] = [first, first += count]; }
  }
  const isSmall = countries ? Uint8Array.from({ length: tiles.count }, (nothing, tile) => (((tiles.high[tile] >>> 20) & 15) > 8 ? 1 : 0)) : null;
  const waiting = [];
  globalThis.postMessage = (message) => { if (message.type === "failed") throw new Error(message.text); if (message.type === "ready" || message.type === "result") waiting.shift()(message); };
  await load("worker.js");
  const ask = (message) => new Promise((resolve) => { waiting.push(resolve); globalThis.onmessage({ data: message }); });
  const kindOfDay = option("day") || "weekday", day = manifest.days[kindOfDay], kinds = [day.tables.yesterday, day.tables.today, day.tables.tomorrow];
  globalThis.onmessage({ data: { type: "start", kindOfDay, ticketMode: option("ticket") ? "deutschlandticket" : "all", engineFile: manifest.engine.file, stationsFile: manifest.stations.file.file, footpathsFile: manifest.footpaths.file.file,
    tableFiles: kinds.map((kind) => manifest.days[kind].file.file), tableKinds: kinds, countries } });
  await ask({ type: "tiles", countries,
    tiles: { isSmall, count: tiles.count, homeCount, latitudeE7: tiles.latitudeE7, longitudeE7: tiles.longitudeE7, accessOffsets: tiles.accessOffsets, accessStations: tiles.accessStations, accessSeconds: tiles.accessSeconds } });
  const identifiers = new BigUint64Array(tiles.count);
  for (let tile = 0; tile < tiles.count; tile++) identifiers[tile] = BigInt(tiles.high[tile]) << 32n | BigInt(tiles.low[tile]);
  for (const [number, place] of places.entries()) for (const direction of DIRECTIONS) {
    const tile = tilesModule.tileAt(tiles, ...place.split(",").map(Number));
    if (!(tile >= 0)) throw new Error("no tile at " + place);
    const { minutes } = await ask({ type: "calculate", identifier: number, tile, direction });
    fs.writeFileSync(`${output}.${number}.${direction}`, minutes);
  }
  fs.writeFileSync(output + ".tiles", Buffer.concat([Buffer.from(identifiers.buffer), Buffer.from(Int32Array.from(tiles.latitudeE7.subarray(0, tiles.count)).buffer), Buffer.from(Int32Array.from(tiles.longitudeE7.subarray(0, tiles.count)).buffer)]));
  fs.writeFileSync(output + ".json", JSON.stringify({ count: tiles.count, ranges }));
}

if (option("child")) { await calculateAll(given[0], given[1], given[2], given.slice(3)); process.exit(0); }

const [siteFolder, before, after, compared, ...places] = given, site = path.resolve(siteFolder);
if (!places.length) { console.error("node checks/countries_slower_tiles.mjs <site folder> <countries before> <countries after> <own tiles of> <latitude,longitude> ..."); process.exit(2); }
const folder = fs.mkdtempSync(path.join(os.tmpdir(), "countries-slower-values-"));
process.on("exit", () => fs.rmSync(folder, { recursive: true, force: true }));
const run = (list, name) => new Promise((resolve, reject) => execFile(process.execPath, ["--max-old-space-size=6000", own, "--child", ...options, site, list, path.join(folder, name), ...places], { maxBuffer: 1 << 26 }, (error, text, errors) => (error ? reject(new Error(errors.slice(-1500))) : resolve())));
await run(before, "before"); await run(after, "after");
const read = (name) => {
  const { count, ranges } = JSON.parse(fs.readFileSync(path.join(folder, name + ".json"))), { buffer: bytes } = Uint8Array.from(fs.readFileSync(path.join(folder, name + ".tiles")));
  return { ranges, identifiers: new BigUint64Array(bytes, 0, count), latitude: new Int32Array(bytes, 8 * count, count), longitude: new Int32Array(bytes, 12 * count, count),
    minutes: (number, direction) => { const values = fs.readFileSync(path.join(folder, `${name}.${number}.${direction}`)); return new Uint16Array(values.buffer, values.byteOffset, count * HOURS); } };
};
const one = read("before"), other = read("after"), acceptedAreas = option("accepted") ? JSON.parse(fs.readFileSync(option("accepted"))) : [];
let failed = 0;
for (const key of compared.split(",")) {
  const [start, end] = one.ranges[key], [otherStart, otherEnd] = other.ranges[key];
  if (end - start !== otherEnd - otherStart) throw new Error(key + " has another number of tiles");
  for (let index = 0; index < end - start; index++) if (one.identifiers[start + index] !== other.identifiers[otherStart + index]) throw new Error(key + " has its tiles in another order");
  for (const [number, place] of places.entries()) for (const direction of DIRECTIONS) {
    const first = one.minutes(number, direction), second = other.minutes(number, direction), slower = [];
    let faster = 0, values = 0, most = 0, sum = 0, accepted = 0;
    for (let index = 0; index < end - start; index++) {
      let worst = 0, hourOf = 0, count = 0, gain = 0;
      for (let hour = 0; hour < HOURS; hour++) {
        const loss = Math.min(NO_CONNECTION, second[(otherStart + index) * HOURS + hour]) - Math.min(NO_CONNECTION, first[(start + index) * HOURS + hour]);
        if (loss > 0) { count++; sum += loss; if (loss > worst) { worst = loss; hourOf = hour; } } else if (loss < 0) gain++;
      }
      if (gain) faster++;
      if (!count) continue;
      const latitude = one.latitude[start + index] / 1e7, longitude = one.longitude[start + index] / 1e7;
      if (acceptedAreas.some((area) => latitude > area.south && latitude < area.north && longitude > area.west && longitude < area.east && worst <= area.minutes)) { accepted++; continue; }
      slower.push([worst, hourOf, latitude, longitude, first[(start + index) * HOURS + hourOf], second[(otherStart + index) * HOURS + hourOf]]); values += count; most = Math.max(most, worst);
    }
    failed += slower.length;
    console.log(`${slower.length ? "SLOWER" : "ok"}: ${direction} ${place}, tiles of ${key}: ${slower.length} of ${end - start} slower in some hour (${values} hourly values, at most ${most} min)${accepted ? `, ${accepted} accepted` : ""}; ${faster} faster`);
    for (const [worst, hour, latitude, longitude, was, now] of slower.sort((a, b) => b[0] - a[0]).slice(0, +option("show") || 3)) console.log(`     ${latitude.toFixed(4)},${longitude.toFixed(4)} at ${hour} h: ${was} -> ${now} (+${worst})`);
  }
}
process.exit(failed ? 1 : 0);
