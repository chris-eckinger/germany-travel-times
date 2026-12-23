// The search over pattern files gives the same hourly values as the search over the sorted list of rides, to the last minute, with
// the real files of a packaged site: Germany alone and with every country, both directions, both ticket settings.
// Compared are the 24 values of every station taken as a tile (itself and its neighbours on foot), which are the exact means
// over every second. The lists of pairs behind them may differ by pairs that serve nobody, so they are not compared.
// Usage: node --max-old-space-size=6000 checks/patterns_same.mjs SITE_FOLDER PATTERN_FOLDER [kinds of day] [ticket settings] [alone|all|COUNTRY,...] [ENGINE]
//   PATTERN_FOLDER: written by prep/package_patterns.py from the same site. SPOIL=1 in front leaves the closed trips open: must fail.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DAYS_OF_KIND } from "./real_data.mjs";
import { CLOCK_LIMIT, DAY_SECONDS, NEVER, projectFolder, randomSource } from "./engine_host.mjs";

const [siteFolder, patternFolder, kindList, ticketList, which = "all", engineFile = path.join(projectFolder, "engine", "engine.wasm")] = process.argv.slice(2);
const KINDS = ["weekday", "friday", "saturday", "sunday"], kinds = (kindList || KINDS.join()).split(","), ticketModes = (ticketList || "all,deutschlandticket").split(",");
globalThis.fetch = async (address) => { const file = fileURLToPath(String(address)); return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response("", { status: 404 }); };
const countriesModule = await import(pathToFileURL(path.resolve(siteFolder, "countries.js")).href);
const { fetchDataFile, readContainerDirectory, unpackStream } = await import(pathToFileURL(path.resolve(siteFolder, "data.js")).href);
const { openAllPatterns, mapOrder } = await import("../web/patterns.js");
const manifest = JSON.parse(fs.readFileSync(path.join(siteFolder, "manifest.json"), "utf8")), index = await countriesModule.loadCountryIndex(manifest);
const countries = which === "alone" ? { keys: [], parts: [], links: [], groups: [], offsets: { germany: 0 }, stationCount: manifest.stations.count }
  : countriesModule.describeCountries(index, which === "all" ? Object.keys(index.countries) : which.split(","), manifest, true);
const canonical = await countriesModule.loadCanonicalStations(countries), footpaths = await countriesModule.loadJoinedFootpaths(countries, manifest.footpaths.file.file, canonical), changes = await countriesModule.loadJoinedChangeTimes(countries, manifest.stations.file.file);
const stationCount = countries.stationCount, wasm = fs.readFileSync(engineFile);

const places = [], random = randomSource(11);
for (const { offset, file } of [{ offset: 0, file: manifest.stations.file.file }, ...countries.parts.map((part) => ({ offset: part.offset, file: part.stations.file }))]) {
  const container = readContainerDirectory(await fetchDataFile(file)), isTrain = await unpackStream(container, "train_station"), served = await unpackStream(container, "served_days");
  for (let found = 0, wanted = offset ? 1 : 3, tries = 0; found < wanted && tries < 1e6; tries++) { const own = Math.floor(random() * isTrain.length), station = offset + own; if ((isTrain[own] || tries > 1e5) && served[own] === 15 && canonical[station] === station) { places.push(station); found++; } }
}

// The pattern engine numbers the stations along the map, country by country, as its files are meant to be used; the list engine keeps the page's numbers.
const mapNumber = new Int32Array(stationCount);
for (const { offset, file } of [{ offset: 0, file: manifest.stations.file.file }, ...countries.parts.map((part) => ({ offset: part.offset, file: part.stations.file }))]) {
  const container = readContainerDirectory(await fetchDataFile(file));
  mapOrder(await unpackStream(container, "latitude_e7"), await unpackStream(container, "longitude_e7")).forEach((rank, station) => { mapNumber[offset + station] = offset + rank; });
}
async function start(numbers) {
  const engine = (await WebAssembly.instantiate(wasm, {})).instance.exports;
  const put = (values) => { const pointer = engine.allocate(Math.max(values.byteLength, 1)); if (!pointer) throw new Error("no memory left"); new values.constructor(engine.memory.buffer, pointer, values.length).set(values); return pointer; };
  const old = new Int32Array(stationCount); numbers.forEach((number, station) => { old[number] = station; });
  const offsets = new Int32Array(stationCount + 1), targets = new Int32Array(footpaths.targets.length), walks = new Int32Array(targets.length), rows = new Uint8Array(stationCount);
  for (let number = 0, at = 0; number < stationCount; number++) {
    rows[number] = changes.stationRows[old[number]];
    for (let path = footpaths.offsets[old[number]]; path < footpaths.offsets[old[number] + 1]; path++, at++) { targets[at] = numbers[footpaths.targets[path]]; walks[at] = footpaths.seconds[path]; }
    offsets[number + 1] = at;
  }
  if (engine.set_stations(stationCount, put(offsets), put(targets), put(walks)) !== 0) throw new Error("set_stations failed");
  if (engine.set_change_times(put(rows), changes.rows.length / 4, put(changes.rows)) !== 0) throw new Error("set_change_times failed");
  const tileOffsets = new Int32Array(stationCount + 1), stations = [], seconds = [];
  for (let station = 0; station < stationCount; station++) { stations.push(numbers[station]); seconds.push(60); for (let at = footpaths.offsets[station]; at < footpaths.offsets[station + 1]; at++) { stations.push(numbers[footpaths.targets[at]]); seconds.push(60 + footpaths.seconds[at]); } tileOffsets[station + 1] = stations.length; }
  const room = { place: put(new Int32Array(1)), walk: put(new Int32Array(1).fill(60)), offsets: put(tileOffsets), stations: put(Int32Array.from(stations)), seconds: put(Int32Array.from(seconds)), direct: put(new Int32Array(stationCount).fill(NEVER)), minutes: put(new Uint16Array(24 * stationCount)) };
  return { engine, put, room, numbers, values(search) {
    const started = performance.now(), result = search(room.place, room.walk), took = (performance.now() - started) / 1000;
    if (result < 0) throw new Error("the search failed: " + result);
    engine.evaluate_tiles(stationCount, room.offsets, room.stations, room.seconds, room.direct, 0, room.minutes);
    return { minutes: new Uint16Array(engine.memory.buffer, room.minutes, 24 * stationCount).slice(), took };
  } };
}
const patternEngine = await start(mapNumber), began = performance.now();
if (process.env.SPOIL) patternEngine.engine = { ...patternEngine.engine, close_trips: () => 0 };
await openAllPatterns(patternEngine.engine, JSON.parse(fs.readFileSync(path.join(patternFolder, "patterns.json"), "utf8")), countries, canonical.map((station) => mapNumber[station]), async (name) => new Uint8Array(fs.readFileSync(path.join(patternFolder, name))).buffer);
console.log(`pattern files open after ${((performance.now() - began) / 1000).toFixed(2)} s, all kinds of day, engine memory ${(patternEngine.engine.memory_bytes() / 1048576).toFixed(0)} MB; ${countries.keys.length + 1} countries, ${places.length} places`);

let different = 0, compared = 0, usable = 0;
for (const kind of kinds) for (const ticketMode of ticketModes) {
  const list = await start(Int32Array.from({ length: stationCount }, (nothing, station) => station)), { engine, put } = list;
  const loadTable = async (name, earliest, limit) => {
    const joined = await countriesModule.openJoinedTimetable(countries, manifest.days[name].file.file, name, canonical, ticketMode), arrays = {}, order = [];
    const table = engine.begin_table(joined.tripCount, joined.hopCount); if (table < 0) throw new Error("begin_table failed: " + table);
    const lists = await joined.fill((stream, type, count) => { arrays[stream] = new type(count); order.push(stream); return () => arrays[stream]; });
    const pair = (hopName, valueName) => [lists[hopName].length, put(Int32Array.from(lists[hopName])), put(Int32Array.from(lists[valueName]))];
    const streams = ["trip_first_station", "trip_start_time", "trip_hops", "trip_mode", "hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags"].map((stream) => put(arrays[stream]));
    const kept = engine.finish_table(table, ...streams, ...pair("mismatch_hop", "mismatch_station"), ...pair("long_ride_hop", "long_ride_seconds"), ...pair("long_dwell_hop", "long_dwell_seconds"), earliest, limit);
    if (kept < 0) throw new Error("finish_table failed: " + kept);
    return table;
  };
  const names = DAYS_OF_KIND[kind], tables = [];
  if (new Set(names).size === 1) { const table = await loadTable(names[0], 0, CLOCK_LIMIT); tables.push(table, table, table); }
  else tables.push(await loadTable(names[0], DAY_SECONDS, CLOCK_LIMIT), await loadTable(names[1], 0, 2 * DAY_SECONDS), await loadTable(names[2], 0, DAY_SECONDS));
  if (engine.choose_days(...tables) !== 0) throw new Error("choose_days failed");
  let here = 0, listSeconds = 0, patternSeconds = 0;
  for (const place of places) for (const direction of [0, 1]) {
    const search = (one, call) => one.values((stations, walks) => { new Int32Array(one.engine.memory.buffer, stations, 1)[0] = one.numbers[place]; return call(stations, walks); });
    const before = search(list, (stations, walks) => engine.scan(direction, 1, stations, walks, 1));
    const now = search(patternEngine, (stations, walks) => patternEngine.engine.scan_patterns(direction, 1, stations, walks, 1, ...names.map((name) => KINDS.indexOf(name)), ticketMode === "all" ? 0 : 1));
    let differing = 0; for (let at = 0; at < before.minutes.length; at++) { differing += before.minutes[at] !== now.minutes[at]; usable += before.minutes[at] < 1440; }
    if (differing) console.log(`  place ${place}, ${direction ? "from" : "to"}: ${differing} values differ`);
    here += differing; compared += before.minutes.length; listSeconds += before.took; patternSeconds += now.took;
  }
  different += here;
  const searches = 2 * places.length;
  console.log(`${kind}, ${ticketMode}: ${here ? here + " values DIFFERENT" : "all values the same"}; a search takes ${(listSeconds / searches).toFixed(2)} s with the list of rides (${(engine.memory_bytes() / 1048576).toFixed(0)} MB), ${(patternSeconds / searches).toFixed(2)} s with patterns (${(patternEngine.engine.memory_bytes() / 1048576).toFixed(0)} MB)`);
}
console.log(different || !usable ? `FAILED: ${different} of ${compared} values differ` : `PASSED: ${compared} hourly values the same, ${usable} of them below 24 hours`);
process.exit(different || !usable ? 1 : 0);
