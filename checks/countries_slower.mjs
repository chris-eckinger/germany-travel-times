// From which stations does one place get reached later once a country is switched on? Names the stations nearest to the place first, which leads to the
// trip or change behind a slower tile (checks/site/slower_tiles.js finds the tiles, but not why).
//   node checks/countries_slower.mjs <site folder> <weekday|friday|saturday|sunday> <country>:<station number> <countries before> <countries after> [same-changes]
// for example: node checks/countries_slower.mjs site saturday sweden:10938 denmark,sweden denmark,sweden,norway
// Uses the page's own joining and engine. Every pair (leave, arrive) of a station's profile must be matched by one that leaves no earlier and arrives no
// later. "leave" has the change time taken off, so a longer change shows as well: with same-changes both sides get the change times of the countries
// after, and what is left comes from trips and walks alone. A station of a switched-on country may show up under its number in a neighbour's file,
// where no trip calls any more: that is no loss if it has another number at home. Exit code 1 if any station is reached later.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { arrivalOfPair, startEngine, TO_PLACE } from "./engine_host.mjs";

const [siteFolder, kind, target, before, after, sameChanges] = process.argv.slice(2), DAY = 86400, SHOWN = 40;
if (!after) { console.error("node checks/countries_slower.mjs <site folder> <kind of day> <country>:<station> <countries before> <countries after> [same-changes]"); process.exit(1); }
globalThis.fetch = async (address) => { const file = fileURLToPath(String(address)); return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response("", { status: 404 }); };
const load = (name) => import(pathToFileURL(path.resolve(siteFolder, name)).href), page = await load("countries.js"), { fetchDataFile, readContainerDirectory, unpackStream } = await load("data.js");
const manifest = JSON.parse(fs.readFileSync(path.join(siteFolder, "manifest.json"), "utf8")), index = await page.loadCountryIndex(manifest), homeStations = manifest.stations.file.file;

const listOf = (countries) => [["germany", 0, manifest.stations.count, homeStations], ...countries.parts.map((part) => [part.key, part.offset, part.stationCount, part.stations])];
async function describe(keys) {
  const countries = page.describeCountries(index, keys.split(","), manifest, false), canonical = await page.loadCanonicalStations(countries);
  return { countries, canonical, list: listOf(countries), changes: await page.loadJoinedChangeTimes(countries, homeStations, canonical) };
}
// The change times of another selection for the stations of this one; where it had made one station of several, the longest counts.
function changesFrom(own, other) {
  const rows = new Uint8Array(own.countries.stationCount), known = new Uint8Array(rows.length), start = Object.fromEntries(other.list.map(([key, offset]) => [key, offset]));
  const total = (row) => other.changes.rows.slice(4 * row, 4 * row + 4).reduce((sum, part) => sum + part, 0);
  for (const [key, offset, count] of own.list) for (let station = 0; station < count; station++) {
    const name = own.canonical[offset + station], row = other.changes.stationRows[other.canonical[start[key] + station]];
    if (!known[name] || total(row) > total(rows[name])) { rows[name] = row; known[name] = 1; }
  }
  return { stationRows: rows, rows: other.changes.rows };
}
// Per station "country:number" its list of [leave, arrive].
async function profiles({ countries, canonical, list }, { stationRows, rows }) {
  const paths = await page.loadJoinedFootpaths(countries, manifest.footpaths.file.file, canonical);
  const host = await startEngine({ count: countries.stationCount, footpath_offsets: paths.offsets, footpath_targets: paths.targets, footpath_seconds: paths.seconds, change_row: stationRows, change_rows: rows });
  const { yesterday, today, tomorrow } = manifest.days[kind].tables, tables = [];
  for (const [day, earliest, limit] of [[yesterday, DAY, undefined], [today, 0, undefined], [tomorrow, 0, DAY]]) {
    const joined = await page.openJoinedTimetable(countries, manifest.days[day].file.file, day, canonical, "all"), arrays = {};
    const lists = await joined.fill((name, Type, count) => { arrays[name] = new Type(count); return () => arrays[name]; });
    for (const name of Object.keys(lists)) arrays[name] = Int32Array.from(lists[name]);
    tables.push(host.loadTable(arrays, earliest, limit));
  }
  host.chooseDays(...tables);
  const [country, station] = target.split(":"), place = list.find(([key]) => key === country);
  if (!place) throw new Error(country + " is not among the countries");
  host.scan(TO_PLACE, [[canonical[place[1] + Number(station)], 0]], true);
  const found = new Map();
  for (const [key, offset, count] of list) for (let number = 0; number < count; number++) {
    const name = canonical[offset + number], length = host.engine.profile_length(name);
    if (!length) continue;
    const pairs = new Int32Array(host.engine.memory.buffer, host.engine.profile_data(name), 2 * length), own = [];
    for (let at = 0; at < length; at++) own.push([pairs[2 * at], arrivalOfPair(pairs[2 * at + 1])]);
    found.set(key + ":" + number, own);
  }
  return found;
}

const less = await describe(before), more = await describe(after);
const old = await profiles(less, sameChanges ? changesFrom(less, more) : less.changes), now = await profiles(more, more.changes), worse = [];
for (const [station, pairs] of old) {
  const others = now.get(station) || [];
  for (const [leave, arrive] of pairs) {
    if (leave < 0 || leave >= DAY) continue;
    const best = others.reduce((least, [from, to]) => (from >= leave ? Math.min(least, to) : least), Infinity);
    if (best > arrive) worse.push([arrive - leave, station, leave, arrive, best]);
  }
}
const clock = (seconds) => `${Math.floor(seconds / 3600)}:${String(Math.floor(seconds % 3600 / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`, texts = {};
for (const [key, , , file] of less.list) { const container = readContainerDirectory(await fetchDataFile(file.file || file)); texts[key] = [await unpackStream(container, "names_utf8"), await unpackStream(container, "name_offsets")]; }
const nameOf = (station) => { const [key, number] = station.split(":"), [bytes, offsets] = texts[key]; return new TextDecoder().decode(bytes.slice(offsets[+number], offsets[+number + 1])); };
worse.sort((one, other) => one[0] - other[0]);
for (const [, station, leave, arrive, best] of worse.slice(0, SHOWN)) console.log(`${station} ${nameOf(station)}: leave ${clock(leave)}, arrive ${clock(arrive)} before, ${best === Infinity ? "never" : clock(best)} now`);
console.log(`${worse.length ? "FAILED" : "ok"}: ${kind}, to ${target}, ${before} against ${after}: ${worse.length} connections later, at ${new Set(worse.map(([, station]) => station)).size} stations`);
process.exit(worse.length ? 1 : 0);
