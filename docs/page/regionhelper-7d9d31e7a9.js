// One helper of regionsearch.js: an engine that works through regions of the network, one after the other. It forgets a region
// before it takes the next, so its memory stays that of the largest region.
// Messages in: { id, job, ... }, out: { id, memoryBytes, ...answer } or { id, error }.
import { asStep, isGettingOn } from "./progress-7d9d31e7a9.js?v=7d9d31e7a9";
import { settings } from "./settings-7d9d31e7a9.js?v=7d9d31e7a9";
import { fetchDataFile, noteUsualSpeed, isLoading, onLoading, onTrickling, release, releaseDataFile } from "./data-7d9d31e7a9.js?v=7d9d31e7a9";
import { ofFeed } from "./countries-7d9d31e7a9.js?v=7d9d31e7a9";
import { keepWithinKnownWalks, walkFrom, walksByStation } from "./directwalk-7d9d31e7a9.js?v=7d9d31e7a9";
import { withWalks } from "./regions-7d9d31e7a9.js?v=7d9d31e7a9";
import { writeTimes } from "./shorttimes-7d9d31e7a9.js?v=7d9d31e7a9";

const DAY_SECONDS = 86400, CLOCK_LIMIT = 262144, HOURS = 24, FROM_PLACE = 1, EXACT_RULE = 0, FEWEST_AT_ONCE = 4, PAIRS_AT_A_TIME = 262144, LONGEST_ACCESS_LIST = 4096, SEED_LEAD = 3600;
let engine = null, rows = null, held = null, passed = 0;                    // held: the part of the network that is in the engine

const integers = (at, count) => new Int32Array(engine.memory.buffer, at, count);
function allocate(bytes) { const at = engine.allocate(Math.max(bytes, 4)); if (!at) throw new Error("The device has too little memory for this calculation"); return at; }
function put(values) { const at = allocate(4 * values.length); integers(at, values.length).set(values); return at; }
function putBytes(values) { const at = allocate(values.length); new Uint8Array(engine.memory.buffer, at, values.length).set(values); return at; }
function check(result) { if (result < 0) throw new Error(result === -1 ? "The device has too little memory for this calculation" : "The timetable of a region could not be used (" + result + ")"); return result; }

async function unpackOne(file) {
  const packed = await fetchDataFile(file), blob = new Blob([packed]); releaseDataFile(file, packed);        // the blob has a copy
  const reader = blob.stream().pipeThrough(new DecompressionStream("deflate")).getReader(), pieces = [];
  let length = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) return { pieces, length }; pieces.push(value); length += value.length; }
}

// A region whose walks lie in a file of their own has two names, "file walks" (regions.js).
async function unpack(files) {
  const [timetable, walks] = await Promise.all(files.split(" ").map(unpackOne)); if (!walks) return timetable;
  const whole = new Uint8Array(walks.length); let at = 0; for (const piece of walks.pieces) { whole.set(piece, at); at += piece.length; release(piece); }
  return withWalks(timetable.pieces, whole);
}

// Puts a region (or the shared table) with the days of the search into the engine. days: the kinds of day (0 to 3) of yesterday, today and tomorrow.
// mostEntries: the most entries of walking lists in one step of tiles that will be asked of it (0: no tiles).
// placesAtOnce: how many places one search is to take (1, or what the engine takes at a time).
// joined: null, or { files, changeMaps, walks }: further files that go into the engine behind the first, the rows of rows for the change times each file
// names, and the walks between the files' stations: (station, station, seconds), one after another.
async function load({ file, days, ticket, isShared, mostEntries, joined = null }, placesAtOnce = 1) {
  const key = (joined ? [file, ...joined.files].join("+") : file) + "|" + days + "|" + ticket + "|" + mostEntries + "|" + placesAtOnce;
  if (held && held.key === key) return held;
  const unpacked = await Promise.all([unpack(file), ...(joined ? joined.files.map((other, index) => ofFeed(joined.setKeys[index] ? { country: true, key: joined.setKeys[index] } : null, unpack(other))) : [])]);
  held = null; engine.reset_engine();
  const places = unpacked.map(({ pieces, length }) => {
    const at = allocate(length);
    let to = at;
    for (const piece of pieces) { new Uint8Array(engine.memory.buffer, to, piece.length).set(piece); to += piece.length; release(piece); }
    return at;
  });
  const at = places[0], heads = places.map((place) => integers(place, 24).slice()), kinds = [...new Set(days)], part = { key, isShared, stationCount: heads.reduce((sum, head) => sum + head[1], 0) };
  const crossingRoom = kinds.reduce((sum, kind) => sum + heads.reduce((some, head) => some + head[17 + kind], 0), 0);
  if (joined) {
    places.forEach((place, index) => check(engine.add_packed(place, joined.changeMaps[index] ? putBytes(joined.changeMaps[index]) : 0)));
    check(engine.joined_stations(crossingRoom, rows.length / 4, put(rows), joined.walks.length / 3, put(joined.walks)));
  } else check(engine.packed_stations(at, crossingRoom, rows.length / 4, put(rows)));
  const tables = new Map();
  for (const kind of kinds) {                                          // a table used for one day only is cut to the part that day reads
    const day = days.filter((other) => other === kind).length === 1 ? days.indexOf(kind) : -1;
    tables.set(kind, check((joined ? engine.joined_table : engine.packed_table)(...(joined ? [] : [at]), kind, isShared ? 0 : ticket, day === 0 ? DAY_SECONDS : 0, day === 2 ? DAY_SECONDS : day === 1 ? 2 * DAY_SECONDS : CLOCK_LIMIT)));
  }
  check(engine.choose_days(...days.map((kind) => tables.get(kind))));
  // The crossings: where a ride enters or leaves the region. Each is known everywhere by pair of stations, table and clock.
  const count = part.count = engine.crossings(), pairs = integers(engine.crossing_pairs(), count), times = integers(engine.crossing_times(), count), tableNumbers = integers(engine.crossing_tables(), count);
  part.ends = integers(engine.crossing_ends(), count).slice(); part.keys = new Float64Array(count);
  for (let crossing = 0; crossing < count; crossing++) part.keys[crossing] = (pairs[crossing] * 4 + tableNumbers[crossing]) * 2 ** 20 + times[crossing];
  part.places = [new Map(), new Map()];
  for (let crossing = 0; crossing < count; crossing++) part.places[isShared ? 0 : part.ends[crossing]].set(part.keys[crossing], crossing);
  part.mostValues = Math.max(3 * count, 64);
  part.list = allocate(4 * part.mostValues); part.triples = allocate(12 * part.mostValues); part.seeds = [0, 0, 0].map(() => allocate(4 * part.mostValues * placesAtOnce));
  part.access = [0, 0].map(() => allocate(4 * LONGEST_ACCESS_LIST * placesAtOnce));
  if (placesAtOnce > 1) { part.starts = [0, 0].map(() => allocate(4 * (placesAtOnce + 1))); part.stations = put(Int32Array.from({ length: part.stationCount }, (nothing, station) => station)); part.lengths = allocate(4 * part.stationCount); part.pairs = allocate(8 * PAIRS_AT_A_TIME); }
  if (mostEntries) part.room = roomForTiles(mostEntries);
  held = part;
  return part;
}
// Room for one step of tiles. Taken before the first search: what is allocated later lies behind the profiles, whose memory grows.
function roomForTiles(most) {
  const step = settings.tilesPerEvaluationStep;
  return { most, offsets: allocate(4 * (step + 1)), walks: allocate(4 * step), minutes: allocate(2 * HOURS * step), stations: allocate(4 * most), seconds: allocate(4 * most) };
}

// Puts the values known at crossings behind the first "begin" ones. given: a list of { keys, moments, arrivals }. Returns where they end.
function putSeeds(part, side, given, begin) {
  const [crossings, moments, arrivals] = part.seeds.map((at) => integers(at, begin + part.mostValues));
  let count = begin;
  for (const values of given) for (let index = 0; index < values.keys.length; index++) {
    const crossing = part.places[side].get(values.keys[index]);
    if (crossing === undefined) continue;
    if (count === begin + part.mostValues) throw new Error("More values at the border of a region than expected");
    crossings[count] = part.stationCount + crossing; moments[count] = values.moments[index] + SEED_LEAD; arrivals[count++] = values.arrivals[index];
  }
  return count;
}
// One place. access: { stations, seconds } of the place in this region, or null.
function search(part, side, direction, access, given) {
  passed = 0;
  const count = putSeeds(part, side, given, 0), accessCount = access ? access.stations.length : 0;
  if (accessCount) { integers(part.access[0], accessCount).set(access.stations); integers(part.access[1], accessCount).set(access.seconds); }
  engine.set_seeds(count, ...part.seeds);
  check(engine.scan(direction, accessCount, ...part.access, 1));
}
// Several places, each { access, given }. finish(index) is called while the engine answers for that place. The engine takes a fixed number of
// places at once; where only a few come together, or their surroundings are too large for it, they are searched one by one.
function searchPlaces(part, side, direction, places, finish) {
  passed = 0;
  const atOnce = engine.places_at_once();
  for (let first = 0; first < places.length; first += atOnce) {
    const group = places.slice(first, first + atOnce);
    let result = -3;
    if (group.length >= FEWEST_AT_ONCE) {
      const accessStarts = [0], seedStarts = [0];
      for (let index = 0; index < atOnce; index++) {                    // a short group names its last place again
        const { access, given } = group[Math.min(index, group.length - 1)], begin = accessStarts[index], count = access ? access.stations.length : 0;
        if (count > LONGEST_ACCESS_LIST) throw new Error("A place has more stations nearby than expected");
        if (count) { integers(part.access[0] + 4 * begin, count).set(access.stations); integers(part.access[1] + 4 * begin, count).set(access.seconds); }
        accessStarts.push(begin + count); seedStarts.push(putSeeds(part, side, given, seedStarts[index]));
      }
      integers(part.starts[0], atOnce + 1).set(accessStarts); integers(part.starts[1], atOnce + 1).set(seedStarts);
      engine.seed_places(part.starts[1], ...part.seeds);
      result = engine.scan_places(direction, part.starts[0], ...part.access);
      if (result !== -3) check(result);
    }
    for (let index = 0; index < group.length; index++) {
      if (result === -3) search(part, side, direction, group[index].access, group[index].given); else check(engine.take_place(index, direction));
      finish(first + index);
    }
  }
}
// The crossings where rides leave the region (their values go to the shared table).
function leavingCrossings(part, direction) {
  const list = [];
  for (let crossing = 0; crossing < part.count; crossing++) if (part.ends[crossing] === (direction === FROM_PLACE ? 0 : 1)) list.push(crossing);
  return list;
}
// Values of the shared table by the region that needs them. isLeaving: by the region where the ride of the crossing leaves instead.
function byRegion(values, direction, regionsOfPairs, isLeaving = false) {
  const members = new Map(), ofRegion = new Map();
  for (let index = 0; index < values.keys.length; index++) {
    const region = regionsOfPairs[2 * Math.floor(values.keys[index] / 2 ** 22) + ((direction === FROM_PLACE) !== isLeaving ? 1 : 0)];
    if (!members.has(region)) members.set(region, []);
    members.get(region).push(index);
  }
  for (const [region, list] of members) ofRegion.set(region, { keys: Float64Array.from(list, (index) => values.keys[index]), moments: Int32Array.from(list, (index) => values.moments[index]), arrivals: Int32Array.from(list, (index) => values.arrivals[index]) });
  return ofRegion;
}
// The profiles of all stations of the region, one after another, each list filled up to an even number of pairs. list, lengths: room for a number
// per station; at: room for "most" pairs. isShort: as { counts, bytes, starts } of shorttimes.js instead of { counts, pairs }. They are fetched in pieces, so that the room can be taken before the first search and stay small.
function allProfiles(stationCount, list, lengths, at, most, isShort = false) {
  engine.gather_profiles(stationCount, list, lengths, 0);
  const counts = new Uint32Array(engine.memory.buffer, lengths, stationCount).slice(), pairs = isShort ? null : new Int32Array(2 * counts.reduce((sum, count) => sum + count + (count & 1), 0)), short = isShort ? writeTimes(stationCount, counts.reduce((sum, count) => sum + count, 0)) : null;
  for (let first = 0, to = 0; first < stationCount;) {
    let end = first, total = 0;
    while (end < stationCount && total + counts[end] <= most) total += counts[end++];
    if (end === first) throw new Error("A station has more departures than expected");
    engine.gather_profiles(end - first, list + 4 * first, lengths, at);
    const packed = integers(at, 2 * total);
    for (let from = 0; first < end; first++) { const length = 2 * counts[first]; if (short) { short.add(packed, from, counts[first]); from += length; continue; } pairs.set(packed.subarray(from, from + length), to); from += length; to += length + (length & 2); }
  }
  return short ? { counts, ...short.done() } : { counts, pairs };
}
function valuesAt(part, direction, list) {
  integers(part.list, list.length).set(list);
  const count = engine.crossing_values(direction, list.length, part.list, part.triples), triples = integers(part.triples, 3 * count);
  const values = { keys: new Float64Array(count), moments: new Int32Array(count), arrivals: new Int32Array(count) };
  for (let index = 0; index < count; index++) { values.keys[index] = part.keys[list[triples[3 * index]]]; values.moments[index] = triples[3 * index + 1]; values.arrivals[index] = triples[3 * index + 2]; }
  return values;
}

// Door to door, 24 minutes for every tile. tiles: { count, latitudeE7, longitudeE7, isAbroad, offsets, stations, seconds }; place: { latitudeE7, longitudeE7, isAbroad, gaps }.
// access: { stations, seconds } of the place, in the numbers of the tiles' stations, or null. The steps are cut so that neither the tiles nor their walking lists outgrow the room.
function evaluate(room, tiles, place, access) {
  const known = access && walksByStation(tiles.stations.reduce((most, station) => Math.max(most, station + 1), access.stations.reduce((most, station) => Math.max(most, station + 1), 0)), access);
  const walk = walkFrom(place.latitudeE7, place.longitudeE7, place.isAbroad, place.gaps), minutes = new Uint16Array(tiles.count * HOURS);
  for (let first = 0; first < tiles.count;) {
    const from = tiles.offsets[first];
    let count = Math.min(settings.tilesPerEvaluationStep, tiles.count - first);
    while (tiles.offsets[first + count] - from > room.most) { if (count === 1) throw new Error("A tile has more stations nearby than expected"); count = Math.ceil(count / 2); }
    const to = tiles.offsets[first + count], offsets = integers(room.offsets, count + 1), walks = integers(room.walks, count);
    for (let index = 0; index <= count; index++) offsets[index] = tiles.offsets[first + index] - from;
    integers(room.stations, to - from).set(tiles.stations.subarray(from, to)); integers(room.seconds, to - from).set(tiles.seconds.subarray(from, to));
    for (let index = 0; index < count; index++) walks[index] = walk(tiles.latitudeE7[first + index], tiles.longitudeE7[first + index], tiles.isAbroad[first + index] === 1);
    if (known) keepWithinKnownWalks(walks, count, offsets, integers(room.stations, to - from), integers(room.seconds, to - from), known);
    engine.evaluate_tiles(count, room.offsets, room.stations, room.seconds, room.walks, EXACT_RULE, room.minutes);
    minutes.set(new Uint16Array(engine.memory.buffer, room.minutes, count * HOURS), first * HOURS);
    first += count;
  }
  return minutes;
}

const jobs = {
  async start({ engineFile, changeRows, usualSpeed }) {
    noteUsualSpeed(usualSpeed); onTrickling((isTrickling) => self.postMessage({ trickling: isTrickling }));
    engine = (await WebAssembly.instantiate(await fetchDataFile(engineFile), {})).instance.exports; rows = Int32Array.from(changeRows);
    return {};
  },
  async fetch({ files }) { await Promise.all(files.map(fetchDataFile)); return {}; },
  async prepare({ part }) { await load(part); return {}; },
  // The region the place lies in, alone: what the shared table needs from it, and the first colours for the tiles asked for.
  async surroundings({ part: wanted, direction, access, tiles, place }) {
    const part = await load(wanted);
    search(part, 0, direction, access, []);
    return { values: valuesAt(part, direction, leavingCrossings(part, direction)), minutes: tiles ? evaluate(part.room, tiles, place, access) : null };
  },
  // withLeaving: also the values it has for the crossings where rides leave a region.
  async shared({ part: wanted, direction, given, regionsOfPairs, withLeaving = false }) {
    const part = await load(wanted);
    search(part, 0, direction, null, given);
    const values = valuesAt(part, direction, Array.from({ length: part.count }, (nothing, crossing) => crossing)), ofRegion = byRegion(values, direction, regionsOfPairs);
    return withLeaving ? { ofRegion, leaving: byRegion(values, direction, regionsOfPairs, true) } : { ofRegion };
  },
  // A region on the way: what comes out of it when these values go in.
  // token: a number of this very search; the job "region" with the same number finds it done, if nothing else was in the engine since. tiles: the first colours, as above.
  async passing({ part: wanted, direction, access, given, token = 0, tiles = null, place = null }) {
    const started = performance.now(), part = await load(wanted), loaded = performance.now();
    search(part, direction === FROM_PLACE ? 1 : 0, direction, access, [given]);
    passed = token;
    return { values: valuesAt(part, direction, leavingCrossings(part, direction)), minutes: tiles ? evaluate(part.room, tiles, place, access) : null, loadSeconds: (loaded - started) / 1000, searchSeconds: (performance.now() - loaded) / 1000 };
  },
  // handOver: stations of this region whose profiles are needed for tiles that reach stations of several regions.
  async region({ part: wanted, direction, access, given, tiles, place, handOver, token = 0 }) {
    const started = performance.now(), before = held, part = await load(wanted), isDone = token > 0 && token === passed && before === part;
    if (!isDone) search(part, direction === FROM_PLACE ? 1 : 0, direction, access, given ? [given] : []);
    const searched = performance.now(), minutes = evaluate(part.room, tiles, place, access);
    let profiles = null;
    if (handOver.length) {
      const list = put(handOver), lengths = allocate(4 * handOver.length), total = engine.gather_profiles(handOver.length, list, lengths, 0), pairs = allocate(8 * total);
      engine.gather_profiles(handOver.length, list, lengths, pairs);
      profiles = { lengths: integers(lengths, handOver.length).slice(), pairs: integers(pairs, 2 * total).slice() };
      held = null;                                                      // the lists above took room that only a fresh start gives back
    }
    return { minutes, profiles, searchSeconds: (searched - started) / 1000, tilesSeconds: (performance.now() - searched) / 1000 };
  },
  // The same without tiles: the profiles of all stations of the region, in its order. counts: pairs per station; bytes, starts: the pairs
  // (leaving time, arrival with the change time in the low 7 bits) in the short form of shorttimes.js.
  async profiles({ part: wanted, direction, access, given, isSurroundings, token = 0 }) {
    const started = performance.now(), before = held, part = await load(wanted), stationCount = part.stationCount;
    if (!token || token !== passed || before !== part) search(part, !isSurroundings && direction === FROM_PLACE ? 1 : 0, direction, access, given ? [given] : []);
    const searchSeconds = (performance.now() - started) / 1000, values = isSurroundings ? valuesAt(part, direction, leavingCrossings(part, direction)) : null;
    const list = put(Int32Array.from({ length: stationCount }, (nothing, station) => station)), lengths = allocate(4 * stationCount);
    const short = allProfiles(stationCount, list, lengths, allocate(8 * PAIRS_AT_A_TIME), PAIRS_AT_A_TIME, true);
    held = null;                                                        // the lists above took room that only a fresh start gives back
    return { values, ...short, searchSeconds };
  },
  // The same steps for several places of a list in one search. places: [{ access, given }]; the answers come in their order.
  async surroundingsOfPlaces({ part: wanted, direction, places }) {
    const part = await load(wanted, engine.places_at_once()), list = leavingCrossings(part, direction), values = [];
    searchPlaces(part, 0, direction, places, () => values.push(valuesAt(part, direction, list)));
    return { values };
  },
  async sharedOfPlaces({ part: wanted, direction, places, regionsOfPairs, withLeaving = false }) {
    const part = await load(wanted, engine.places_at_once()), list = Array.from({ length: part.count }, (nothing, crossing) => crossing), answers = [];
    searchPlaces(part, 0, direction, places, () => { const values = valuesAt(part, direction, list); answers.push({ ofRegion: byRegion(values, direction, regionsOfPairs), leaving: withLeaving ? byRegion(values, direction, regionsOfPairs, true) : null }); });
    return { ofRegions: answers.map(({ ofRegion }) => ofRegion), answers };
  },
  async passingOfPlaces({ part: wanted, direction, places }) {
    const part = await load(wanted, engine.places_at_once()), list = leavingCrossings(part, direction), values = [];
    searchPlaces(part, direction === FROM_PLACE ? 1 : 0, direction, places, () => values.push(valuesAt(part, direction, list)));
    return { values };
  },
  async profilesOfPlaces({ part: wanted, direction, places, isShort }) {
    const part = await load(wanted, engine.places_at_once()), profiles = [];
    searchPlaces(part, direction === FROM_PLACE ? 1 : 0, direction, places, () => profiles.push(allProfiles(part.stationCount, part.stations, part.lengths, part.pairs, PAIRS_AT_A_TIME, isShort)));
    return { profiles };
  },
  // The tiles that reach stations of several regions: no timetable, only the profiles the regions handed over, one list after another.
  async between({ direction, profiles, tiles, place, access, mostEntries }) {
    held = null; engine.reset_engine();
    const count = profiles.reduce((sum, { lengths }) => sum + lengths.length, 0);
    check(engine.set_stations(count, put(new Int32Array(count + 1)), put([0]), put([0]))); check(engine.set_change_times(put(new Int32Array((count >> 2) + 1)), rows.length / 4, put(rows)));      // the real change times: their longest says how far the engine looks for an earlier arrival
    const lists = profiles.map(({ lengths, pairs }) => [lengths.length, put(lengths), put(pairs)]), room = roomForTiles(mostEntries);
    engine.clear_profiles(direction);
    let first = 0;
    for (const [length, lengths, pairs] of lists) { check(engine.put_profiles(first, length, lengths, pairs)); first += length; }
    return { minutes: evaluate(room, tiles, place, access) };
  },
};
// One job after the other: each waits while its files are unpacked, and another one that came in between would put its own region into the
// engine, so that the first would search the wrong one. Only fetching ahead does not touch the engine.
let earlier = Promise.resolve();
onLoading((loaded) => self.postMessage({ loaded }));
self.onmessage = ({ data }) => { if (data.job === "isBusy") self.postMessage({ id: data.id, memoryBytes: engine ? engine.memory_bytes() : 0, isBusy: isLoading() || isGettingOn() }); else if (data.job === "fetch") work(data); else earlier = earlier.then(() => work(data)); };
async function work(data) {
  try {
    const answer = await asStep(() => jobs[data.job](data)), handed = [];
    if (answer.minutes) handed.push(answer.minutes.buffer);
    if (data.job === "region" && answer.profiles) handed.push(answer.profiles.lengths.buffer, answer.profiles.pairs.buffer);
    if (answer.counts) handed.push(answer.counts.buffer, answer.bytes.buffer, answer.starts.buffer);
    if (data.job === "profilesOfPlaces") for (const { counts, pairs, bytes, starts } of answer.profiles) handed.push(counts.buffer, ...(bytes ? [bytes.buffer, starts.buffer] : [pairs.buffer]));
    self.postMessage({ id: data.id, memoryBytes: engine.memory_bytes(), ...answer }, handed);
  } catch (error) { held = null; self.postMessage({ id: data.id, error: String((error && error.message) || error) }); }
}
// For tracesearch.js, which works in one worker with this file and an engine of its own. forget: the next region starts afresh.
const engineNow = () => engine, forget = () => { held = null; };
export { jobs, load, search, putSeeds, check, engineNow, forget };
postMessage({ isHere: true });                                          // sureworker.js: the program runs
