// The search for several places at once (places.h) on the real region files, step by step as web/regionsearch.js does it: the places'
// own regions, the shared table, every region. Compares every value handed from part to part and, for every station, the 24 hourly
// means, and gives the search times of both ways.
//   node prototype/always-on/places_check.mjs FOLDER_WITH_regions.json ENGINE.wasm PLACES(16) ROUNDS(3) [near]
// The engine: engine.c with seeds.patch, places.h, packed.h with forget_places() in reset_engine. Places: stations picked at random, always the same; near: all from one region.
import fs from "node:fs";
import zlib from "node:zlib";
import path from "node:path";
const [folder, engineFile, placesText = "16", roundsText = "3", near] = process.argv.slice(2), PLACES = Number(placesText), ROUNDS = Number(roundsText), DAY = 86400, NEVER = 0x3fffffff, LEAD = 3600, KEY = 2 ** 20;
const regions = JSON.parse(fs.readFileSync(path.join(folder, "regions.json"), "utf8")), engine = (await WebAssembly.instantiate(fs.readFileSync(engineFile), {})).instance.exports, atOnce = engine.places_at_once();
const check = (result) => { if (result < 0) throw new Error("the engine refused: " + result); return result; }, integers = (at, count) => new Int32Array(engine.memory.buffer, at, count);
const take = (bytes) => { const at = engine.allocate(Math.max(bytes, 4)) >>> 0; if (!at) throw new Error("no memory"); return at; }, put = (values) => { const at = take(4 * values.length); integers(at, values.length).set(values); return at; };
const unpacked = new Map(), bytesOf = (file) => { if (!unpacked.has(file)) unpacked.set(file, zlib.inflateSync(fs.readFileSync(path.join(folder, file)))); return unpacked.get(file); };
const headOf = (file) => new Int32Array(bytesOf(file).buffer, bytesOf(file).byteOffset, 24);
// Loads a part of the network, as load() in web/regionhelper.js does it for a weekday.
function load(file, isShared) {
  engine.reset_engine();
  const bytes = bytesOf(file), at = take(bytes.length); new Uint8Array(engine.memory.buffer, at, bytes.length).set(bytes);
  const head = integers(at, 24).slice(), part = { isShared, stationCount: head[1] };
  check(engine.packed_stations(at, head[17], regions.rows.length / 4, put(regions.rows))); const table = check(engine.packed_table(at, 0, 0, 0, 262144)); check(engine.choose_days(table, table, table));
  const count = part.count = engine.crossings(), pairs = integers(engine.crossing_pairs(), count), times = integers(engine.crossing_times(), count), tables = integers(engine.crossing_tables(), count);
  part.ends = integers(engine.crossing_ends(), count).slice(); part.keys = Float64Array.from(pairs, (pair, crossing) => (pair * 4 + tables[crossing]) * KEY + times[crossing]);
  part.places = [new Map(), new Map()]; for (let crossing = 0; crossing < count; crossing++) part.places[isShared ? 0 : part.ends[crossing]].set(part.keys[crossing], crossing);
  const most = part.most = Math.max(3 * count, 64) * atOnce;
  part.list = take(4 * most); part.triples = take(12 * most); part.offsets = [take(4 * atOnce + 4), take(4 * atOnce + 4)]; part.access = [take(65536), take(65536)]; part.seeds = [take(4 * most), take(4 * most), take(4 * most)];
  // One "tile" per station, up to 15 minutes away from it: every station's hourly means come from the engine's exact rule.
  const n = part.stationCount; part.tiles = [put(Int32Array.from({ length: n + 1 }, (_, station) => station)), put(Int32Array.from({ length: n }, (_, station) => station)), put(Int32Array.from({ length: n }, (_, station) => (station * 37) % 900)), put(new Int32Array(n).fill(NEVER))]; part.minutes = take(48 * n);
  return part;
}
const seedsFor = (part, side, given) => { const lists = [[], [], []]; for (const values of given) for (let index = 0; index < values.keys.length; index++) { const crossing = part.places[side].get(values.keys[index]); if (crossing === undefined) continue; lists[0].push(part.stationCount + crossing); lists[1].push(values.moments[index] + LEAD); lists[2].push(values.arrivals[index]); } return lists; };
const times = {}, note = (what, way, round, spent) => { ((times[what] ||= {})[way] ||= [])[round] = (times[what][way][round] || 0) + spent; };
// jobs: per place { access: [stations, seconds], given: [values] }. Calls finish(place) while the engine answers for it.
function searchAll(part, what, way, round, side, direction, jobs, finish) {
  if (way === "one by one") for (const [place, { access, given }] of jobs.entries()) {
    const seeds = seedsFor(part, side, given); part.seeds.forEach((at, index) => integers(at, seeds[index].length).set(seeds[index])); access.forEach((list, index) => integers(part.access[index], list.length).set(list));
    const started = performance.now(); engine.set_seeds(seeds[0].length, ...part.seeds); check(engine.scan(direction, access[0].length, ...part.access, 1)); note(what, way, round, performance.now() - started); finish(place);
  } else for (let first = 0; first < jobs.length; first += atOnce) {
    const group = Array.from({ length: atOnce }, (_, index) => jobs[Math.min(first + index, jobs.length - 1)]), seeds = group.map(({ given }) => seedsFor(part, side, given));
    const starts = (lists) => lists.reduce((all, list) => [...all, all.at(-1) + list.length], [0]);
    integers(part.offsets[0], atOnce + 1).set(starts(group.map(({ access }) => access[0]))); [0, 1].forEach((index) => { const list = group.flatMap(({ access }) => access[index]); integers(part.access[index], list.length).set(list); });
    integers(part.offsets[1], atOnce + 1).set(starts(seeds.map((lists) => lists[0]))); part.seeds.forEach((at, index) => { let to = 0; for (const lists of seeds) { integers(at, part.most).set(lists[index], to); to += lists[index].length; } });
    let started = performance.now(); engine.seed_places(part.offsets[1], ...part.seeds); check(engine.scan_places(direction, part.offsets[0], ...part.access)); note(what, way, round, performance.now() - started);
    for (let index = 0; index < atOnce && first + index < jobs.length; index++) { started = performance.now(); check(engine.take_place(index, direction)); const spent = performance.now() - started; note(what, way, round, spent); note(what, "taking out", round, spent); finish(first + index); }
  }
  memory[way] = Math.max(memory[way] || 0, engine.memory.buffer.byteLength / 1048576);
}
const memory = {};
function valuesAt(part, direction, list) {
  integers(part.list, list.length).set(list); const count = engine.crossing_values(direction, list.length, part.list, part.triples), triples = integers(part.triples, 3 * count).slice(), values = { keys: [], moments: [], arrivals: [] };
  for (let index = 0; index < count; index++) { values.keys.push(part.keys[list[triples[3 * index]]]); values.moments.push(triples[3 * index + 1]); values.arrivals.push(triples[3 * index + 2]); }
  return values;
}
const meansOf = (part, direction) => { engine.evaluate_tiles(part.stationCount, ...part.tiles, 0, part.minutes); return new Uint16Array(engine.memory.buffer, part.minutes, 24 * part.stationCount).slice(); };
const same = { values: 0, means: 0 }, different = { values: 0, means: 0 }, compare = (kind, one, other) => { same[kind] += one.length; if (one.length !== other.length) different[kind] += Math.abs(one.length - other.length); for (let index = 0; index < Math.min(one.length, other.length); index++) if (one[index] !== other[index]) different[kind]++; };
const compareValues = (one, other) => { for (const part of ["keys", "moments", "arrivals"]) compare("values", one[part], other[part]); };

let seed = 7; const random = (limit) => (seed = (seed * 1103515245 + 12345) % 2147483648) % limit, big = regions.regions.map((_, region) => region).filter((region) => headOf(regions.regions[region].file)[1] > 5000), chosen = big[random(big.length)];
const places = Array.from({ length: PLACES }, () => { const region = near ? chosen : big[random(big.length)]; return { region, station: random(headOf(regions.regions[region].file)[1]) }; });
console.log(`${PLACES} places in ${new Set(places.map(({ region }) => region)).size} regions, ${atOnce} at once, ${ROUNDS} rounds`);
const WAYS = ["one by one", "at once"], none = [[], []];
for (const direction of [0, 1]) {
  const name = direction ? "from" : "to  ", leaving = new Map();
  for (const region of new Set(places.map((place) => place.region))) {                    // 1. the places' own regions
    const part = load(regions.regions[region].file, false), mine = places.map((_, place) => place).filter((place) => places[place].region === region), list = []; part.ends.forEach((end, crossing) => { if (end === (direction ? 0 : 1)) list.push(crossing); });
    const results = {}; for (let round = 0; round < ROUNDS; round++) for (const way of round % 2 ? [...WAYS].reverse() : WAYS) { const found = results[way] = []; searchAll(part, name + " own regions", way, round, 0, direction, mine.map((place) => ({ access: [[places[place].station], [120]], given: [] })), (index) => { if (!round) found[index] = valuesAt(part, direction, list); }); if (round) results[way] = null; else results["first " + way] = found; }
    mine.forEach((place, index) => { compareValues(results["first one by one"][index], results["first at once"][index]); leaving.set(place, results["first one by one"][index]); });
  }
  const shared = load(regions.shared.all, true), whole = Array.from({ length: shared.count }, (_, crossing) => crossing), results = {};      // 2. the shared table
  for (let round = 0; round < ROUNDS; round++) for (const way of round % 2 ? [...WAYS].reverse() : WAYS) searchAll(shared, name + " shared table", way, round, 0, direction, places.map((_, place) => ({ access: none, given: [leaving.get(place)] })), (index) => { if (!round) (results[way] ||= [])[index] = valuesAt(shared, direction, whole); });
  const ofRegion = places.map((_, place) => {
    const values = results["one by one"][place], members = new Map(); compareValues(values, results["at once"][place]);
    for (let index = 0; index < values.keys.length; index++) { const region = regions.pairs[2 * Math.floor(values.keys[index] / 2 ** 22) + direction]; if (!members.has(region)) members.set(region, { keys: [], moments: [], arrivals: [] }); const mine = members.get(region); for (const part of ["keys", "moments", "arrivals"]) mine[part].push(values[part][index]); }
    return members;
  });
  for (let region = 0; region < regions.regions.length; region++) {                          // 3. every region
    const part = load(regions.regions[region].file, false), means = {}; if (!part.stationCount) continue;
    for (let round = 0; round < ROUNDS; round++) for (const way of round % 2 ? [...WAYS].reverse() : WAYS) searchAll(part, name + " every region", way, round, direction, direction, places.map((place, index) => ({ access: place.region === region ? [[place.station], [120]] : none, given: ofRegion[index].has(region) ? [ofRegion[index].get(region)] : [] })), (index) => { if (!round) (means[way] ||= [])[index] = meansOf(part, direction); });
    places.forEach((_, place) => compare("means", means["one by one"][place], means["at once"][place]));
  }
}
const show = (values) => { const sorted = [...values].sort((a, b) => a - b); return `${sorted[sorted.length >> 1].toFixed(0)} (${sorted[0].toFixed(0)}-${sorted.at(-1).toFixed(0)})`; };
for (const [what, ways] of Object.entries(times)) console.log(what.padEnd(20), WAYS.map((way) => `${way} ${show(ways[way]).padEnd(20)}`).join(" "), `ms for all places; of it taking them out ${show(ways["taking out"])}`);
console.log(`engine memory so far (the ways take turns in one engine): ${Math.max(...Object.values(memory)).toFixed(0)} MB`);
console.log(`values handed on: ${same.values} numbers, ${different.values} different; hourly means of all stations: ${same.means}, ${different.means} different`);
process.exitCode = different.values || different.means ? 1 : 0;
