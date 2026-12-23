// Checks the 23-bit trip numbers of the engine, on the packaged timetables, for Germany alone and with every country of the site.
//   1. Same values as before: an engine build with 20-bit trip numbers and the present one give the same profiles (every
//      pair of every station) and the same 24 hourly values at every station taken as a tile, to the last byte.
//   2. Beyond the old limit: the whole timetable twice, side by side, the second time with stations of its own. The place is
//      the station and its copy, so both halves must give what the single timetable gives. The trips of both halves are numbered
//      together by their start; with numbers cut to 20 bits, trips of one half would sit in the seats of the other.
// Usage: node checks/wide_trips.mjs <site folder> <engine.wasm of before, or a commit> [kinds of day] [ticket modes] [same|doubled|both] [engine.wasm to check]
//   kinds of day and ticket modes: separated by commas, default all. The site needs package_site.py and package_countries.py.
//   COUNTRIES=luxembourg,netherlands in front: these instead of every country of the site.
//   VALUES_ONLY=1 in front: only the hourly values, for an engine of before that packs the pairs of a profile differently.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DAYS_OF_KIND } from "./real_data.mjs";
import { CLOCK_LIMIT, DAY_SECONDS, NEVER, projectFolder, randomSource } from "./engine_host.mjs";

const [siteFolder, before, kindList, ticketList, part = "both", engineFile = path.join(projectFolder, "engine", "engine.wasm")] = process.argv.slice(2);
const kinds = (kindList || "weekday,friday,saturday,sunday").split(","), ticketModes = (ticketList || "all,deutschlandticket").split(",");
const OLD_TRIP_LIMIT = 1048576;
const wasmBefore = fs.existsSync(before) ? fs.readFileSync(before) : execFileSync("git", ["show", before + ":engine/engine.wasm"], { cwd: projectFolder, maxBuffer: 1 << 26 });
const wasmNow = fs.readFileSync(engineFile);

globalThis.fetch = async (address) => { const file = fileURLToPath(String(address)); return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response("", { status: 404 }); };
const countriesModule = await import(pathToFileURL(path.resolve(siteFolder, "countries.js")).href);
const { fetchDataFile, readContainerDirectory, unpackStream } = await import(pathToFileURL(path.resolve(siteFolder, "data.js")).href);
const manifest = JSON.parse(fs.readFileSync(path.join(siteFolder, "manifest.json"), "utf8")), index = await countriesModule.loadCountryIndex(manifest);
if (!index || !Object.keys(index.countries).length) throw new Error("the site has no countries");
const everyCountry = countriesModule.describeCountries(index, process.env.COUNTRIES ? process.env.COUNTRIES.split(",") : Object.keys(index.countries), manifest, true);
const germanyAlone = { keys: [], parts: [], sets: [], feeds: [], links: [], groups: [], offsets: { germany: 0 }, isFine: true, stationCount: manifest.stations.count, homeStationCount: manifest.stations.count };

// Starts an engine with the countries of one setting. copies: how often the whole timetable stands side by side.
async function load(wasm, setting, kind, ticketMode, copies) {
  const { countries, canonical, footpaths, changes } = setting, one = countries.stationCount, stationCount = one * copies;
  const engine = (await WebAssembly.instantiate(wasm, {})).instance.exports;
  const allocate = (bytes) => { const pointer = engine.allocate(Math.max(bytes, 1)); if (!pointer) throw new Error("no memory left"); return pointer; };
  // An array of the engine's memory with the values once per copy. shift: what is added to the values from copy to copy.
  const put = (values, shift = 0, type = values.constructor) => {
    const pointer = allocate(values.length * copies * type.BYTES_PER_ELEMENT), room = new type(engine.memory.buffer, pointer, values.length * copies);
    for (let copy = 0; copy < copies; copy++) { room.set(values, copy * values.length); if (copy && shift) for (let at = copy * values.length, end = at + values.length; at < end; at++) room[at] += copy * shift; }
    return pointer;
  };
  const edges = footpaths.targets.length, offsets = new Int32Array(stationCount + 1);
  for (let copy = 0; copy < copies; copy++) for (let station = 0; station <= one; station++) offsets[copy * one + station] = copy * edges + footpaths.offsets[station];
  const offsetsPointer = allocate(offsets.byteLength); new Int32Array(engine.memory.buffer, offsetsPointer, offsets.length).set(offsets);
  if (engine.set_stations(stationCount, offsetsPointer, put(footpaths.targets, one), put(footpaths.seconds)) !== 0) throw new Error("set_stations failed");
  const rows = allocate(4 * changes.rows.length); new Int32Array(engine.memory.buffer, rows, changes.rows.length).set(changes.rows);
  if (engine.set_change_times(put(changes.stationRows), changes.rows.length / 4, rows) !== 0) throw new Error("set_change_times failed");
  const placeStations = allocate(4 * 4096), placeSeconds = allocate(4 * 4096), directWalk = allocate(4 * one), minutes = allocate(48 * one);
  new Int32Array(engine.memory.buffer, directWalk, one).fill(NEVER);
  // every station as a tile of its own: itself and its neighbours on foot
  const tileOffsets = new Int32Array(one + 1), tileStations = [], tileSeconds = [];
  for (let station = 0; station < one; station++) { tileStations.push(station); tileSeconds.push(60); for (let at = footpaths.offsets[station]; at < footpaths.offsets[station + 1]; at++) { tileStations.push(footpaths.targets[at]); tileSeconds.push(60 + footpaths.seconds[at]); } tileOffsets[station + 1] = tileStations.length; }
  const tilePointers = [tileOffsets, Int32Array.from(tileStations), Int32Array.from(tileSeconds)].map((values) => { const pointer = allocate(values.byteLength); new Int32Array(engine.memory.buffer, pointer, values.length).set(values); return pointer; });

  let mostTrips = 0;
  async function loadTable(name, earliest, limit) {
    const joined = await countriesModule.openJoinedTimetable(countries, manifest.days[name].file.file, name, canonical, ticketMode), arrays = {}, order = [];
    const table = engine.begin_table(joined.tripCount * copies, joined.hopCount * copies);
    if (table < 0) throw new Error("begin_table failed: " + table);
    mostTrips = Math.max(mostTrips, joined.tripCount * copies);
    const lists = await joined.fill((stream, type, count) => { arrays[stream] = new type(count); order.push(stream); return () => arrays[stream]; });
    const pointers = {};
    for (const stream of order) { pointers[stream] = put(arrays[stream], /station/.test(stream) ? one : 0); delete arrays[stream]; }
    const pair = (hopName, valueName) => [lists[hopName].length * copies, put(Int32Array.from(lists[hopName]), joined.hopCount), put(Int32Array.from(lists[valueName]), valueName === "mismatch_station" ? one : 0)];
    const kept = engine.finish_table(table, ...["trip_first_station", "trip_start_time", "trip_hops", "trip_mode", "hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags"].map((stream) => pointers[stream]),
      ...pair("mismatch_hop", "mismatch_station"), ...pair("long_ride_hop", "long_ride_seconds"), ...pair("long_dwell_hop", "long_dwell_seconds"), earliest, limit);
    if (kept < 0) throw new Error("finish_table failed: " + kept);
    return table;
  }
  const names = DAYS_OF_KIND[kind], tables = [];
  if (new Set(names).size === 1) { const table = await loadTable(names[0], 0, CLOCK_LIMIT); tables.push(table, table, table); }
  else tables.push(await loadTable(names[0], DAY_SECONDS, CLOCK_LIMIT), await loadTable(names[1], 0, 2 * DAY_SECONDS), await loadTable(names[2], 0, DAY_SECONDS));
  if (engine.choose_days(...tables) !== 0) throw new Error("choose_days failed");

  // One calculation: per copy a fingerprint of all profiles and tile values. usable: hourly values below 24 hours in the first copy.
  function calculate(station, direction) {
    const stations = new Int32Array(engine.memory.buffer, placeStations, copies); for (let copy = 0; copy < copies; copy++) stations[copy] = station + copy * one;
    new Int32Array(engine.memory.buffer, placeSeconds, copies).fill(60);
    const started = performance.now(), scanned = engine.scan(direction, copies, placeStations, placeSeconds, 1), seconds = (performance.now() - started) / 1000;
    if (scanned < 0) throw new Error("scan failed: " + scanned);
    const fingerprints = []; let usable = 0;
    for (let copy = 0; copy < copies; copy++) {
      const hash = crypto.createHash("sha256");
      if (!process.env.VALUES_ONLY) for (let at = 0; at < one; at++) { const length = engine.profile_length(at + copy * one); hash.update(String(length) + ","); if (length) hash.update(new Uint8Array(engine.memory.buffer, engine.profile_data(at + copy * one), 8 * length)); }
      if (copy) { const list = new Int32Array(engine.memory.buffer, tilePointers[1], tileStations.length); for (let at = 0; at < list.length; at++) list[at] += one; }
      engine.evaluate_tiles(one, tilePointers[0], tilePointers[1], tilePointers[2], directWalk, 0, minutes);
      const values = new Uint16Array(engine.memory.buffer, minutes, 24 * one);
      hash.update(new Uint8Array(engine.memory.buffer, minutes, 48 * one)); fingerprints.push(hash.digest("hex"));
      if (!copy) for (const value of values) if (value < 1440) usable++;
    }
    if (copies > 1) new Int32Array(engine.memory.buffer, tilePointers[1], tileStations.length).set(tileStations);
    return { fingerprints, usable, seconds };
  }
  return { calculate, mostTrips, megabytes: () => engine.memory_bytes() / 1048576 };
}

async function prepareSetting(name, countries) {
  const canonical = await countriesModule.loadCanonicalStations(countries), random = randomSource(7);
  const setting = { name, countries, canonical, footpaths: await countriesModule.loadJoinedFootpaths(countries, manifest.footpaths.file.file, canonical), changes: await countriesModule.loadJoinedChangeTimes(countries, manifest.stations.file.file, canonical) };
  // the places: train stations with neighbours on foot and trips on all four kinds of day, two in Germany and one in every other country
  setting.places = [];
  for (const { offset, file } of [{ offset: 0, file: manifest.stations.file.file }, { offset: 0, file: manifest.stations.file.file }, ...countries.parts.map((part) => ({ offset: part.offset, file: part.stations.file }))]) {
    const container = readContainerDirectory(await fetchDataFile(file)), isTrain = await unpackStream(container, "train_station"), servedDays = await unpackStream(container, "served_days");
    const hasTrains = isTrain.some((mark, own) => mark && servedDays[own] === 15);           // Iceland and Cyprus have none: any stop then
    for (;;) { const own = Math.floor(random() * isTrain.length), station = offset + own; if ((isTrain[own] || !hasTrains) && servedDays[own] === 15 && canonical[station] === station && setting.footpaths.offsets[station + 1] - setting.footpaths.offsets[station] >= 3) { setting.places.push(station); break; } }
  }
  return setting;
}

let problems = 0, calculations = 0, beyond = 0;
const settings = [await prepareSetting("Germany alone", germanyAlone), await prepareSetting("Germany, " + everyCountry.keys.join(", "), everyCountry)];
for (const kind of kinds) for (const ticketMode of ticketModes) for (const setting of settings) {
  const expected = [], cases = setting.places.flatMap((place) => [0, 1].map((direction) => [place, direction]));
  const run = async (label, wasm, copies) => {
    const loaded = await load(wasm, setting, kind, ticketMode, copies); let different = 0, empty = 0, seconds = 0, usable = 0;
    cases.forEach(([place, direction], number) => {
      const result = loaded.calculate(place, direction); seconds += result.seconds; usable += result.usable; calculations++;
      if (!expected[number]) { expected[number] = result.fingerprints[0]; if (!result.usable) { empty++; console.log("  nothing can be reached from station " + place + " (a place abroad without a station the D-Ticket covers)"); } }
      if (result.fingerprints.some((fingerprint) => fingerprint !== expected[number])) different++;
    });
    if (copies > 1 && loaded.mostTrips > OLD_TRIP_LIMIT) beyond++;
    problems += different;
    if (2 * empty >= cases.length) { problems++; console.log("  too many places without a connection: this run shows too little"); }
    console.log(`${kind}, ${ticketMode}, ${setting.name}, ${label}: ${loaded.mostTrips.toLocaleString("en")} trips, ${cases.length} calculations, ${usable.toLocaleString("en")} usable hourly values, ${different ? different + " DIFFERENT" : "all the same"}; ${(seconds / cases.length).toFixed(2)} s a search, ${loaded.megabytes().toFixed(0)} MB`);
  };
  await run("engine of before", wasmBefore, 1);
  if (part !== "doubled") await run("engine now", wasmNow, 1);
  if (part !== "same") await run("engine now, timetable twice", wasmNow, 2);
}
if (part !== "same" && !beyond) { problems++; console.log("no timetable went beyond the old limit of " + OLD_TRIP_LIMIT.toLocaleString("en") + " trips"); }
console.log(problems ? `FAILED: ${problems} problems` : `PASSED: ${calculations} calculations, all values the same` + (beyond ? `; ${beyond} timetables beyond the old limit` : ""));
process.exit(problems ? 1 : 0);
