// Checks web/countries.js on small made-up countries, where every answer is known:
//   - countries without a border to Germany: offered when a chain of links reaches Germany, switched on together with those in
//     between, switched off together with them;
//   - one number for a station that three countries share, whatever the order of the links, and no false one;
//   - a group of three countries: closes the trips it names in countries and links, adds the whole trip, counts only when all are on.
//   - a train through four countries, in all sixteen choices of them: it runs exactly once.
// With a site folder as argument it also compares, for every country of that site, station numbers and timetables with those of
// another version of web/countries.js (second argument: a commit).
// Usage: node checks/countries_chains.mjs [<site folder> <commit>]
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { projectFolder } from "./engine_host.mjs";

globalThis.fetch = async (address) => { const file = fileURLToPath(String(address)); return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response("", { status: 404 }); };
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "countries-chains-"));
process.on("exit", () => fs.rmSync(temporary, { recursive: true, force: true }));
for (const name of ["countries.js", "data.js", "settings.js"]) fs.copyFileSync(path.join(projectFolder, "web", name), path.join(temporary, name));

const KINDS = ["weekday", "friday", "saturday", "sunday"], TYPES = { i4: Int32Array, u2: Uint16Array, u1: Uint8Array };
// An uncompressed container (prep/README.md). streams: name -> [type, values].
function writeContainer(file, streams, trips = 0, hops = 0) {
  const names = Object.keys(streams), directory = Buffer.alloc(64 + 40 * names.length), blobs = [];
  directory.write("GTTDATA1", 0, "latin1"); directory.writeUInt32LE(directory.length, 8); directory.writeUInt32LE(names.length, 12); directory.writeUInt32LE(trips, 44); directory.writeUInt32LE(hops, 48);
  let offset = directory.length;
  names.forEach((name, number) => {
    const [type, values] = streams[name], array = TYPES[type].from(values), at = 64 + 40 * number, padding = (8 - offset % 8) % 8;
    blobs.push(Buffer.alloc(padding), Buffer.from(array.buffer)); offset += padding;
    directory.write(name, at, "latin1"); directory[at + 24] = array.BYTES_PER_ELEMENT; directory[at + 25] = type[0] === "i" ? 1 : 0;
    directory.writeUInt32LE(array.length, at + 28); directory.writeUInt32LE(offset, at + 32); directory.writeUInt32LE(array.byteLength, at + 36); offset += array.byteLength;
  });
  fs.writeFileSync(path.join(temporary, file), Buffer.concat([directory, ...blobs]));
  return { file };
}
// A timetable: trips as lists of stations, one hop a minute.
const timetable = (trips, extra = {}) => {
  const hops = trips.flatMap((trip) => trip.slice(1)), count = hops.length;
  return [{ trip_first_station: ["i4", trips.map((trip) => trip[0])], trip_start_time: ["i4", trips.map(() => 0)], trip_hops: ["u2", trips.map((trip) => trip.length - 1)], trip_mode: ["u1", trips.map(() => 2)],
    hop_arrival_station: ["i4", hops], hop_ride: ["u2", hops.map(() => 60)], hop_dwell: ["u2", hops.map(() => 0)], hop_flags: ["u1", hops.map(() => 3)], hop_deutschlandticket: ["u1", hops.map(() => 1)], ...extra }, trips.length, count];
};
const everyKind = (make) => Object.fromEntries(KINDS.map((kind) => [kind, make(kind)]));

// Germany (a) 0..3, then b, c, d with 4 stations each and e with 2. Links: a-b, a-c, b-c, c-d. e has none.
const stations = { a: 4, b: 4, c: 4, d: 4, e: 2 };
const day = (key, trips) => { const file = writeContainer(key + "-day.bin", ...timetable(trips)); return everyKind(() => ({ trips: trips.length, hops: trips.flatMap((trip) => trip.slice(1)).length, file })); };
const manifest = { stations: { count: stations.a, identifier: "A" }, days: day("a", [[0, 1, 2]]) };
const code = { first: (station) => station, second: (station) => -station - 1 };
const link = (first, second, same, trips = [], replaced = [[], []]) => ({ countries: [first === "a" ? "germany" : first, second], version: first + second,
  built_for: { stations: "A", days: everyKind(() => "a-day.bin") }, stations: writeContainer(`${first}${second}-stations.bin`, { same_first: ["i4", same.map((pair) => pair[0])], same_second: ["i4", same.map((pair) => pair[1])] }),
  days: everyKind((kind) => ({ ...writeContainer(`${first}${second}-${kind}.bin`, ...timetable(trips, { replaced_first: ["i4", replaced[0]], replaced_second: ["i4", replaced[1]], uncovered_first_trip: ["i4", []], uncovered_first_hop: ["u2", []] })), trips: trips.length })) });
const country = (key, trips) => ({ stations: { count: stations[key], file: { file: key + "-stations.bin" } }, footpaths: { file: {} }, days: day(key, trips), tiles: {}, version: key });
// One station of all three: a3 = b0 = c0. b1 and b2 are both a2 (two platforms). c1 = b3, and b3 is in no other link.
// A contradiction: c2 = a1 by one link and c2 = b1 by another, where b1 = a2. The later pair must stay apart.
const links = [
  link("a", "b", [[3, 0], [2, 1], [2, 2]], [[2, 3, code.second(3)]], [[0], [0]]),      // the joined trip a2 - a3 - b3 replaces a's and b's only trip
  link("a", "c", [[3, 0], [1, 2]]),
  link("b", "c", [[0, 0], [3, 1], [1, 2]]),
  link("c", "d", [[3, 0]]),
];
const wholeTrip = timetable([[1, 3, 3, 1]], { trip_first_country: ["u1", [0]], hop_arrival_country: ["u1", [0, 1, 2]], closed_source: ["u1", [3, 2]], closed_trip: ["i4", [0, 0]] });
const group = { countries: ["germany", "b", "c"], sources: ["germany", "b", "c", ["germany", "b"]], built_for: { stations: "A", days: everyKind(() => "a-day.bin") }, version: "abc", days: everyKind((kind) => ({ ...writeContainer(`abc-${kind}.bin`, ...wholeTrip), trips: 1 })) };
const module = await import(pathToFileURL(path.join(temporary, "countries.js")).href);
async function indexWith(linksUsed, groups = [group]) {
  fs.writeFileSync(path.join(temporary, "countries.json"), JSON.stringify({ countries: { b: country("b", [[0, 3]]), c: country("c", [[0, 1], [2, 3]]), d: country("d", [[0, 1]]), e: country("e", [[0, 1]]) }, links: linksUsed, groups }));
  return module.loadCountryIndex(manifest);
}

// Which countries are offered and which come along
let index = await indexWith(links);
assert.deepEqual(Object.keys(index.countries), ["b", "c", "d", "e"], "d is reached through c; e has no link and stands by itself");
assert.deepEqual(module.withCountriesBetween(index, ["e"]), ["e"]);
assert.deepEqual(module.withoutCountry(index, ["b", "e"], "b"), ["e"]);
assert.deepEqual(module.withoutCountry(index, ["b", "e"], "e"), ["b"]);
assert.deepEqual(module.withCountriesBetween(index, ["d"]), ["c", "d"]);
assert.deepEqual(module.withCountriesBetween(index, ["b"]), ["b"]);
assert.deepEqual(module.withoutCountry(index, ["c", "d"], "c"), []);
assert.deepEqual(module.withoutCountry(index, ["b", "c", "d"], "b"), ["c", "d"]);
assert.deepEqual(module.describeCountries(index, ["d"], manifest, true).keys, ["c", "d"]);
const withoutDirect = await indexWith([links[0], links[2], links[3]]);
assert.deepEqual(module.withCountriesBetween(withoutDirect, ["d"]), ["b", "c", "d"], "without a border between a and c the chain is longer");
{ const old = await indexWith([{ ...links[0], built_for: { stations: "old", days: {} } }, links[3]]); assert.deepEqual([Object.keys(old.countries), old.links.length], [["c", "d", "e"], 1], "a link for other German files cuts b off; c and d never had a way to Germany here"); }
assert.equal((await indexWith(links.slice(1))).groups.length, 0, "a group needs the links it names");

// Station numbers, whatever the order of the links: a 0..3, b 4..7, c 8..11, d 12..15
const permutations = (list) => (list.length < 2 ? [list] : list.flatMap((item, at) => permutations([...list.slice(0, at), ...list.slice(at + 1)]).map((rest) => [item, ...rest])));
for (const order of permutations(links)) {
  const countries = module.describeCountries(await indexWith(order), ["b", "c", "d"], manifest, true), canonical = await module.loadCanonicalStations(countries);
  assert.deepEqual([...canonical], [0, 1, 2, 3, 3, 2, 2, 7, 3, 7, 1, 11, 11, 13, 14, 15]);
  assert.equal(countries.stationsKeptApart, 1);
  assert.ok(canonical.subarray(0, stations.a).every((number, station) => number === station), "Germany's stations keep their numbers");
}
// The same through a middle country alone: c0 = b0 = a3 with no link between a and c
{ const countries = module.describeCountries(withoutDirect, ["b", "c"], manifest, true), canonical = await module.loadCanonicalStations(countries); assert.equal(canonical[8], 3); assert.equal(canonical[10], 2); }

// The timetable with the group
async function trips(keys, groups) {
  const countries = module.describeCountries(await indexWith(links, groups), keys, manifest, true), canonical = await module.loadCanonicalStations(countries), arrays = {};
  const joined = await module.openJoinedTimetable(countries, "a-day.bin", "weekday", canonical, "all");
  await joined.fill((name, type, count) => { arrays[name] = new type(count); return () => arrays[name]; });
  const open = []; let hop = 0;
  for (let trip = 0; trip < joined.tripCount; trip++) { const stops = [arrays.trip_first_station[trip]], flags = new Set(); for (let end = hop + arrays.trip_hops[trip]; hop < end; hop++) { stops.push(arrays.hop_arrival_station[hop]); flags.add(arrays.hop_flags[hop]); } if (flags.has(3)) open.push(stops.join("-")); }
  return { open, mark: countries.resultMark, count: joined.tripCount };
}
const before = await trips(["b", "c"], []), after = await trips(["b", "c"], [group]), partly = await trips(["b"], [group]);
assert.deepEqual(before.open, ["3-7", "1-11", "2-3-7"], "the link's trip stands for those of a and b");
assert.deepEqual(after.open, ["1-11", "1-3-7-7"], "the group closes the link's trip and c's first one");      // stations a1, a3, b3, c1
assert.equal(after.count, before.count + 1);
assert.notEqual(after.mark, before.mark, "a kept result names the group");
assert.deepEqual(partly.open, ["2-3-7"], "without c the group does not count");
assert.deepEqual((await trips(["e"], [group])).open, ["0-1-2", "4-5"], "a country without any link runs beside Germany");
assert.deepEqual((await trips(["b", "e"], [group])).open, ["8-9", "2-3-7"], "also beside others");

// A train through four countries w, x, y, z. Each has its own part of it (stations 0 border, 1 middle, 2 border); links join
// two parts, groups three and four. For every choice of the four the train runs exactly once over every stretch: one trip for
// each run of neighbours that are on. Germany (always on) borders on all four and has no part in the train.
{
  const names = ["w", "x", "y", "z"], at = (from, to) => { const list = [[from, 0]]; for (let number = from; number <= to; number++) list.push([number, 1], [number, 2]); return list; };
  names.forEach((name) => { stations[name] = 3; });
  const joinedTrip = (from, to, sources) => timetable([at(from, to).map(([, station]) => station)], { trip_first_country: ["u1", [0]], hop_arrival_country: ["u1", at(from, to).slice(1).map(([number]) => number - from)], closed_source: ["u1", sources.map((source, position) => position)], closed_trip: ["i4", sources.map(() => 0)] });
  const groupOf = (from, to, sources) => { const countries = names.slice(from, to + 1); return { countries, sources, built_for: null, version: countries.join(""), days: everyKind((kind) => ({ ...writeContainer(`${countries.join("")}-${kind}.bin`, ...joinedTrip(from, to, sources)), trips: 1 })) }; };
  const linksOfTrain = [...names.map((name) => link("a", name, [])), ...[0, 1, 2].map((from) => link(names[from], names[from + 1], [[2, 0]], [[0, 1, 2, code.second(1), code.second(2)]], [[0], [0]]))];
  const groupsOfTrain = [groupOf(0, 3, [["w", "x", "y"], ["x", "y", "z"]]), groupOf(0, 2, [["w", "x"], ["x", "y"]]), groupOf(1, 3, [["x", "y"], ["y", "z"]])];      // the largest first: the page has to sort them
  const run = async (keys, groups) => {
    fs.writeFileSync(path.join(temporary, "countries.json"), JSON.stringify({ countries: Object.fromEntries(names.map((name) => [name, country(name, [[0, 1, 2]])])), links: linksOfTrain, groups }));
    const read = await module.loadCountryIndex(manifest), countries = module.describeCountries(read, keys, manifest, true) || { keys: [], parts: [], sets: [], feeds: [], links: [], groups: [], offsets: { germany: 0 }, stationCount: stations.a };
    const canonical = await module.loadCanonicalStations(countries), arrays = {}, joined = await module.openJoinedTimetable(countries, "a-day.bin", "weekday", canonical, "all");
    await joined.fill((name, type, count) => { arrays[name] = new type(count); return () => arrays[name]; });
    const open = []; let hop = 0;
    for (let trip = 0; trip < joined.tripCount; trip++) { const stops = [arrays.trip_first_station[trip]]; let flags = 3; for (let end = hop + arrays.trip_hops[trip]; hop < end; hop++) { stops.push(arrays.hop_arrival_station[hop]); flags &= arrays.hop_flags[hop]; } if (flags === 3) open.push(stops.join("-")); }
    const wanted = ["0-1-2"];                                                // Germany's own trip
    for (let from = 0; from < 4; from++) if (keys.includes(names[from]) && !keys.includes(names[from - 1])) { let to = from; while (keys.includes(names[to + 1])) to++; wanted.push(at(from, to).map(([number, station]) => canonical[countries.offsets[names[number]] + station]).join("-")); }
    return { open: open.sort(), wanted: wanted.sort(), groups: read.groups.length };
  };
  for (let choice = 0; choice < 16; choice++) { const keys = names.filter((name, number) => choice >> number & 1), { open, wanted } = await run(keys, groupsOfTrain); assert.deepEqual(open, wanted, "on: " + keys.join(" ")); }
  // The test notices what it is for: without the group of four the train runs twice.
  { const { open, wanted } = await run(names, groupsOfTrain.slice(1)); assert.notDeepEqual(open, wanted); }
  assert.equal((await run(names, [groupsOfTrain[0], groupsOfTrain[1]])).groups, 1, "a group is left out when a smaller one it names is missing");
}
console.log("made-up countries: PASSED");

const [siteFolder, commit] = process.argv.slice(2);
if (siteFolder) {
  const old = path.join(temporary, "old"); fs.mkdirSync(old);
  for (const name of ["countries.js", "data.js", "settings.js"]) fs.writeFileSync(path.join(old, name), execFileSync("git", ["show", `${commit}:web/${name}`], { cwd: projectFolder }));
  for (const folder of [old, temporary]) { fs.rmSync(path.join(folder, "countries.json"), { force: true }); fs.copyFileSync(path.join(siteFolder, "countries.json"), path.join(folder, "countries.json")); fs.symlinkSync(path.resolve(siteFolder, "data"), path.join(folder, "data")); }
  const siteManifest = JSON.parse(fs.readFileSync(path.join(siteFolder, "manifest.json"), "utf8")), results = [];
  for (const folder of [old, temporary]) {
    const { loadCountryIndex, describeCountries, loadCanonicalStations, openJoinedTimetable, loadJoinedFootpaths } = await import(pathToFileURL(path.join(folder, "countries.js")).href + "?site");
    const siteIndex = await loadCountryIndex(siteManifest), countries = describeCountries(siteIndex, Object.keys(siteIndex.countries), siteManifest, true), canonical = await loadCanonicalStations(countries), parts = [canonical, ...Object.values(await loadJoinedFootpaths(countries, siteManifest.footpaths.file.file, canonical))];
    for (const kind of KINDS) for (const mode of ["all", "deutschlandticket"]) { const arrays = {}, joined = await openJoinedTimetable(countries, siteManifest.days[kind].file.file, kind, canonical, mode), lists = await joined.fill((name, type, count) => { arrays[name] = new type(count); return () => arrays[name]; }); parts.push(...Object.values(arrays), ...Object.values(lists).map((list) => Int32Array.from(list))); }
    const { createHash } = await import("node:crypto"), hash = createHash("sha256"); for (const part of parts) hash.update(new Uint8Array(part.buffer, part.byteOffset, part.byteLength));
    for (let station = 0; station < countries.parts[0].offset; station++) assert.equal(canonical[station], station);      // the ready-made lists count on Germany's own numbers
    results.push({ mark: countries.resultMark, content: hash.digest("hex"), keptApart: countries.stationsKeptApart || 0 });
  }
  console.log(results);
  assert.equal(results[0].mark, results[1].mark); assert.equal(results[0].content, results[1].content);
  console.log("the countries of the site, eight timetables, station numbers and footpaths: the same as with " + commit + ". PASSED");
}
