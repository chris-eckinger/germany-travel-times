// Compares region files with today's search over the whole network, also for networks too large for one browser engine.
//   node compare_large.mjs <folder of build.cpp> <days, e.g. 0,1,2> <ticket 0 or 1> <places file> <every n-th tile>
// Same arguments, figures and working folder as multi.mjs (../europe is the folder of dump.mjs, engq.wasm the engine for the regions); it also needs
// the program ./reference (reference.c). The two halves run one after the other: first reference answers for the sampled tiles and ends,
// then the regions are loaded and searched as web/regionsearch.js does it: the place's own regions, the shared table, every region, the tiles between regions.
// Exit code 1 with LIMIT set (most values in percent with another colour): when more differ, or when a single value is faster than today's search.
// REFERENCE: another program than ./reference. ANSWERS: a file to keep today's values in. FAST=1 lists the faster values.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { Part, inflate, link } from "./part.mjs";
const [,, folder, daysText, ticketText, placesFile, everyText] = process.argv, days = daysText.split(",").map(Number), ticket = Number(ticketText), every = Number(everyText) || 40;
const BASE = "../europe/", KINDS = ["weekday", "friday", "saturday", "sunday"], NEVER = 0x3fffffff, limit = process.env.LIMIT ? Number(process.env.LIMIT) : Infinity;
if (days.length !== 3 || days.some((day) => !KINDS[day]) || ![0, 1].includes(ticket) || Number.isNaN(limit)) { console.error("see the first lines of this file for the arguments"); process.exit(2); }
const read = (file) => { const bytes = fs.readFileSync(file); return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length); }, integers = (file) => new Int32Array(read(file));
const rows = integers(BASE + "change_rows.i4"), numberInRegion = integers(folder + "/numbers.i4"), firstOfRegion = integers(folder + "/offsets.i4"), regionOf = integers(folder + "/part.i4"), regionCount = firstOfRegion.length - 1;
const tileOffsets = new Uint32Array(read(BASE + "tile_accessOffsets.Uint32Array")), tileStations = integers(BASE + "tile_accessStations.Int32Array"), tileSeconds = new Uint16Array(read(BASE + "tile_accessSeconds.Uint16Array"));
const latitudes = integers(BASE + "tile_latitudeE7.Int32Array"), longitudes = integers(BASE + "tile_longitudeE7.Int32Array"), tileCount = tileOffsets.length - 1;

// The tiles between regions: their stations lie in several regions, so they get an engine of their own that is handed the results at these stations.
const seam = integers(folder + "/tiles-seam.i4"), [seamCount, seamEntries, seamStations] = seam; let read_to = 4; const cut = (count) => seam.subarray(read_to, read_to += count);
const seamTiles = cut(seamCount), seamOffsets = cut(seamCount + 1), seamAt = cut(seamEntries), seamSeconds = cut(seamEntries), seamLocal = cut(seamStations), seamRegion = cut(seamStations);
const seamNumber = new Map(); seamTiles.forEach((tile, index) => seamNumber.set(tile, index));

// What is asked: every n-th tile with a station, more of the tiles between regions, and the tile nearest to each place.
const chosen = new Set(); for (let index = 0; index < seamCount; index += Math.max(1, every >> 3)) chosen.add(seamTiles[index]);
const sample = [...chosen]; for (let tile = 0; tile < tileCount; tile += every) if (tileOffsets[tile] < tileOffsets[tile + 1]) sample.push(tile); sample.sort((one, other) => one - other);
const places = fs.readFileSync(placesFile, "utf8").trim().split("\n").map((line) => {
  const [name, latitude, longitude] = line.trim().split(/\s+/), narrower = Math.cos(latitude * Math.PI / 180); let home = 0, least = Infinity;
  for (let tile = 0; tile < tileCount; tile++) { const north = latitudes[tile] / 1e7 - latitude, east = (longitudes[tile] / 1e7 - longitude) * narrower, distance = north * north + east * east; if (distance < least) { least = distance; home = tile; } }
  return { name, home };
});

// First half: today's search.
const work = fs.mkdtempSync(path.join(os.tmpdir(), "compare-")), answersFile = process.env.ANSWERS || path.join(work, "answers");
let answers, milliseconds;
try {
  fs.writeFileSync(path.join(work, "questions"), Int32Array.from([sample.length, places.length, ...sample, ...places.map(({ home }) => home)]));
  const run = spawnSync(process.env.REFERENCE || "./reference", [BASE, ...days.map((day) => KINDS[day]), String(ticket), path.join(work, "questions"), answersFile], { stdio: "inherit" });
  if (run.error || run.status !== 0) { console.error("today's search failed: " + (run.error?.message ?? run.signal ?? "code " + run.status)); process.exit(3); }
  const all = read(answersFile), size = 48 * sample.length * 2 * places.length;
  if (all.byteLength !== size + 8 * places.length) { console.error("today's search gave an incomplete answer"); process.exit(3); }
  answers = new Uint16Array(all, 0, size / 2); milliseconds = new Int32Array(all.slice(size));
} finally { fs.rmSync(work, { recursive: true, force: true }); }

// Second half: the regions.
const now = () => performance.now(), begun = now(), module = new WebAssembly.Module(fs.readFileSync("engq.wasm")), regions = [];
for (let region = 0; region < regionCount; region++) regions.push(new Part(module, await inflate(read(`${folder}/region-${String(region).padStart(2, "0")}.bin`)), days, ticket, rows));
const shared = new Part(module, await inflate(read(`${folder}/overlay-0${ticket}.bin`)), days, ticket && 0, rows), links = regions.map((region) => link(shared, region));
console.log("loaded", (now() - begun).toFixed(0), "ms, crossings shared", shared.count, "regions", regions.reduce((sum, { count }) => sum + count, 0));
const between = new WebAssembly.Instance(module, {}).exports, take = (bytes) => { const at = between.allocate(Math.max(4, bytes)) >>> 0; if (!at) throw new Error("no memory for the tiles between regions"); return at; };
const put = (array) => { const at = take(array.byteLength); new Uint8Array(between.memory.buffer).set(new Uint8Array(array.buffer, array.byteOffset, array.byteLength), at); return at; };
// The real change times: handed-over profiles are read with them ("from" the place).
if (seamStations && (between.set_stations(seamStations, put(new Int32Array(seamStations + 1)), put(new Int32Array(1)), put(new Int32Array(1))) || between.set_change_times(put(new Uint8Array(seamStations)), rows.length / 4, put(rows)))) throw new Error("setup of the tiles between regions");
const seamInput = [seamOffsets, seamAt, seamSeconds, new Int32Array(seamCount).fill(NEVER)].map(put), seamMinutes = take(48 * seamCount), seamLengths = take(4 * seamStations);
const seamFirst = []; for (let region = 0, at = 0; region <= regionCount; region++) { while (at < seamStations && seamRegion[at] < region) at++; seamFirst.push(at); }
const lists = regions.map(() => ({ positions: [], stations: [], offsets: [0], seconds: [] }));
sample.forEach((tile, position) => {
  if (seamNumber.has(tile)) return; const region = regionOf[tileStations[tileOffsets[tile]]], list = lists[region]; list.positions.push(position);
  for (let entry = tileOffsets[tile]; entry < tileOffsets[tile + 1]; entry++) { list.stations.push(numberInRegion[tileStations[entry]] - firstOfRegion[region]); list.seconds.push(tileSeconds[entry]); }
  list.offsets.push(list.stations.length);
});
const tilesOf = lists.map(({ positions, stations, offsets, seconds }, region) => {
  const part = regions[region], handed = seamLocal.slice(seamFirst[region], seamFirst[region + 1]);
  return { positions, input: [offsets, stations, seconds].map((list) => part.put(Int32Array.from(list))).concat(part.put(new Int32Array(positions.length).fill(NEVER))), minutes: part.e.allocate(48 * positions.length + 16),
    handed: handed.length, stations: part.put(handed), lengths: part.e.allocate(4 * handed.length + 16), pairs: part.e.allocate(8 * 400 * Math.max(handed.length, 1)) };
});
const BORDERS = [15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1440], colour = (minutes) => { let step = 0; while (step < 15 && minutes > BORDERS[step]) step++; return minutes >= 1440 ? 15 : step; };
const share = (part, whole, digits) => (whole ? 100 * part / whole : 0).toFixed(digits) + "%", failed = [];
places.forEach(({ name, home }, place) => { for (const direction of [0, 1]) {
  const entries = Array.from({ length: tileOffsets[home + 1] - tileOffsets[home] }, (_, index) => tileOffsets[home] + index), homes = [...new Set(entries.map((entry) => regionOf[tileStations[entry]]))];
  const own = homes.map((region) => { const mine = entries.filter((entry) => regionOf[tileStations[entry]] === region); return [mine.map((entry) => numberInRegion[tileStations[entry]] - firstOfRegion[region]), mine.map((entry) => tileSeconds[entry])]; });
  const start = now(), given = homes.map((region, index) => { regions[region].scan(direction, ...own[index], []); const ends = links[region][direction ? 0 : 1]; return { triples: regions[region].values(direction, ends.own), targets: ends.theirs }; });
  const homeDone = now(); shared.scan(direction, [], [], given); const sharedDone = now(), found = new Uint16Array(24 * sample.length); if (seamStations) between.clear_profiles(direction); let longest = 0, together = 0;
  regions.forEach((part, region) => {
    const from = now(), ends = links[region][direction ? 1 : 0], index = homes.indexOf(region); part.scan(direction, ...(index < 0 ? [[], []] : own[index]), [{ triples: shared.values(direction, ends.theirs), targets: ends.own }]);
    const spent = now() - from, tiles = tilesOf[region]; longest = Math.max(longest, spent); together += spent;
    part.e.evaluate_tiles(tiles.positions.length, ...tiles.input, 0, tiles.minutes); const minutes = new Uint16Array(part.e.memory.buffer, tiles.minutes, 24 * tiles.positions.length);
    tiles.positions.forEach((position, at) => found.set(minutes.subarray(24 * at, 24 * at + 24), 24 * position));
    if (!tiles.handed) return;
    const pairs = part.e.gather_profiles(tiles.handed, tiles.stations, tiles.lengths, 0); if (pairs > 400 * tiles.handed) throw new Error("not enough room for the results handed over");
    part.e.gather_profiles(tiles.handed, tiles.stations, tiles.lengths, tiles.pairs); const at = take(8 * pairs);
    new Int32Array(between.memory.buffer, seamLengths, tiles.handed).set(part.ints(tiles.lengths, tiles.handed)); new Int32Array(between.memory.buffer, at, 2 * pairs).set(part.ints(tiles.pairs, 2 * pairs));
    if (between.put_profiles(seamFirst[region], tiles.handed, seamLengths, at)) throw new Error("the results between regions were refused");
  });
  const from = now(); between.evaluate_tiles(seamCount, ...seamInput, 0, seamMinutes); const seamSpent = now() - from, seamFound = new Uint16Array(between.memory.buffer, seamMinutes, 24 * seamCount);
  sample.forEach((tile, position) => { const index = seamNumber.get(tile); if (index !== undefined) found.set(seamFound.subarray(24 * index, 24 * index + 24), 24 * position); });

  const today = answers.subarray(24 * sample.length * (2 * place + direction), 24 * sample.length * (2 * place + direction + 1)), count = { inside: 0, seam: 0 }, value = { inside: 0, seam: 0 }, coloured = { inside: 0, seam: 0 }; let faster = 0, dayColour = 0;
  sample.forEach((tile, position) => {
    const kind = seamNumber.has(tile) ? "seam" : "inside"; let sumToday = 0, sumFound = 0;
    for (let hour = 0; hour < 24; hour++) {
      const one = today[24 * position + hour], other = found[24 * position + hour]; sumToday += one; sumFound += other; count[kind]++;
      if (one === other) continue; value[kind]++; if (colour(one) !== colour(other)) coloured[kind]++;
      if (other < one) { faster++; if (process.env.FAST) console.log("faster: tile", tile, kind, "hour", hour, "today", one, "regions", other); }
    }
    if (colour(sumToday / 24) !== colour(sumFound / 24)) dayColour++;
  });
  if (limit < Infinity && (faster || 100 * (coloured.inside + coloured.seam) / (24 * sample.length) > limit)) failed.push(name + (direction ? " from" : " to"));
  console.log(`${name} ${direction ? "from" : "to"} homes ${homes.join("+")}: other value ${share(value.inside, count.inside, 3)}, other colour ${share(coloured.inside, count.inside, 4)}, seam tiles ${share(coloured.seam, count.seam, 4)} (other value ${share(value.seam, count.seam, 3)}), values that differ ${value.inside + value.seam} of ${count.inside + count.seam}, whole day ${share(dayColour, sample.length, 4)}, faster ${faster} | ` +
    `today ${milliseconds[2 * place + direction]} ms (native); home ${(homeDone - start).toFixed(0)}, shared ${(sharedDone - homeDone).toFixed(0)}, regions ${together.toFixed(0)} (longest ${longest.toFixed(0)}), seam tiles ${seamSpent.toFixed(0)}`);
} });
console.log(`compared: ${sample.length} tiles, ${sample.filter((tile) => seamNumber.has(tile)).length} of them between regions, ${places.length} places, both directions, 24 hours`);
if (failed.length) { console.log("TOO DIFFERENT FROM TODAY'S SEARCH: " + failed.join("; ")); process.exitCode = 1; }
