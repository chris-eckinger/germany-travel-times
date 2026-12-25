// Follows single trips through the timetable (trial "Where does the time go?"): which rides, changes and walks stand behind a time on the map.
// A worker of its own with an engine of its own (engine/trace), started for one question and ended after it. It goes through the steps of regionsearch.js,
// one region after another, and then follows each trip from the tile: through its region, the shared table and the region of the place.
// In: { start, direction, stations, seconds, trips: [{ station, time, arrival }] }, times in the time of the search: from the place they are negative and run backwards.
// With wantsVehicles a ride also has vehicles: [[region, number], ...], the same for all who sit in it, and its stations by the page's numbers (-1: none).
// Out: { share } on the way, how much is done, then { trips: [[ride, ...] or null], memoryBytes, seconds }. A ride: { from, to, begin, end, walk, kind }, in the order and time of the search; walk: seconds on foot before it.
import { accessByRegion, afterTable, known, partOf, sharedPart, start, useHelper } from "./regionsearch-9a7359deb9.js?v=9a7359deb9";
import { check, engineNow, forget, jobs, load, putSeeds, search } from "./regionhelper-9a7359deb9.js?v=9a7359deb9";

const ENGINE = "trace-a9622a999f.wasm", FROM_PLACE = 1, TO_PLACE = 0, ROW = 8, MOST_RIDES = 60, WALKS = 1, GOES_ON = 2, SHARED = -1;
let mostMemory = 0, stepsDone = 0, stepsExpected = 0;
// Each search of one part of the network is a step. How many it takes shows only on the way, so the share stops short of the whole.
const tellStep = () => { if (!stepsExpected) return; stepsDone++; self.postMessage({ share: Math.min(0.95, stepsDone / stepsExpected) }); };
const ask = async (message) => { const answer = await jobs[message.job](message); if (engineNow()) mostMemory = Math.max(mostMemory, engineNow().memory_bytes()); tellStep(); return answer; };
useHelper(() => ({ ask, end() {}, isAsked: () => false, memoryBytes: 0, isTrickling: false }));

// Searches one part of the network and follows trips in it. starts: [{ trip, station | key, time, arrival }]. exit(trip, rides, how, key, time) is told where each one goes on.
async function followIn(wanted, side, startSide, direction, access, given, starts, exit) {
  const part = await load(wanted), engine = engineNow(), seeds = putSeeds(part, side, given, 0);
  search(part, side, direction, access, given);
  const out = engine.allocate(4 * ROW * MOST_RIDES); check(engine.begin_trace(seeds, ...part.seeds));
  for (const { trip, station, key, time, arrival } of starts) {
    const crossing = key === undefined ? -1 : part.places[startSide].get(key), from = key === undefined ? station : part.stationCount + crossing;
    if (crossing === undefined) { exit(trip, null); continue; }
    if (key !== undefined && wanted.isShared && engine.seeded(from, time, arrival)) { exit(trip, [], GOES_ON, key, time); continue; }
    const count = engine.follow(from, time, arrival, out); if (!count) { exit(trip, null); continue; }
    const rows = new Int32Array(engine.memory.buffer, out, ROW * count).slice(), rides = [];
    for (let at = 0; at < rows.length; at += ROW) rides.push({ from: rows[at], begin: rows[at + 1], to: rows[at + 2], end: rows[at + 3], walk: rows[at + 4], kind: rows[at + 5], vehicle: rows[at + 7] });
    const how = rows.at(-2), last = rides.at(-1);
    exit(trip, rides, how, how === GOES_ON ? part.keys[last.to - part.stationCount] : undefined, last.end);
  }
  tellStep(); mostMemory = Math.max(mostMemory, engine.memory_bytes()); forget();                      // what following took lies behind the answer of the search
}

async function trace({ start: beginning, direction: wanted, stations, seconds, trips, wantsVehicles }) {
  const begun = performance.now(), direction = wanted === "from" ? FROM_PLACE : TO_PLACE;
  await start({ ...beginning, regions: { ...beginning.regions, engine: ENGINE } });
  const { regionsOfPairs, regionOfStation, numberInRegion, joins } = known(), access = accessByRegion({ stations, seconds }), side = direction === FROM_PLACE ? 1 : 0, given = new Map();
  stepsDone = 0; stepsExpected = 2 * access.size + 4 + (joins.size ? 3 * joins.size + 1 : 0);
  for (const home of access.keys()) given.set(home, (await ask({ job: "surroundings", part: partOf(home), direction, access: access.get(home), tiles: null, place: null })).values);
  const table = await afterTable(direction, access, [...given.values()]);
  // What the shared table gets in the end: with additional sets more than comes out of the place's surroundings.
  for (const unit of joins.keys()) if (table.has(unit)) given.set(unit, (await ask({ job: "passing", part: partOf(unit), direction, access: access.get(unit) || null, given: table.get(unit) })).values);
  const found = trips.map(() => []), waiting = new Map(), wait = (part, one) => { if (!waiting.has(part)) waiting.set(part, []); waiting.get(part).push(one); };
  trips.forEach(({ station, time, arrival }, trip) => wait("first " + regionOfStation[station], { trip, station: numberInRegion[station], time, arrival }));
  const goOn = (isShared, region = SHARED) => (trip, rides, how, key, time) => {
    if (!rides || !found[trip]) { found[trip] = null; return; }
    for (const ride of rides) { ride.vehicles = [[region, ride.vehicle]]; ride.regionFrom = ride.regionTo = region; }
    const known = found[trip], isSameSeat = known.length > 0 && known.at(-1).isOpen;
    rides.forEach((ride, at) => { if (isSameSeat && at === 0) { const before = known.at(-1); before.to = ride.to; before.regionTo = region; before.vehicles.push(...ride.vehicles); before.end = ride.end; before.isOpen = false; } else known.push(ride); });
    if (how === WALKS) return;
    if (known.length) known.at(-1).isOpen = true;                                          // at a crossing nobody gets off
    wait(isShared ? "then " + regionsOfPairs[2 * Math.floor(key / 2 ** 22) + (direction === FROM_PLACE ? 0 : 1)] : SHARED, { trip, key, time, arrival: trips[trip].arrival });
  };
  for (let step = 0; waiting.size && step < 200; step++) {
    // The regions first, so that the shared table is searched for all trips at once.
    const name = [...waiting.keys()].sort((one, other) => (one === SHARED) - (other === SHARED))[0], starts = waiting.get(name); waiting.delete(name);
    if (name === SHARED) { await followIn(sharedPart(), 0, 0, direction, null, [...given.values()], starts, goOn(true)); continue; }
    const [when, number] = name.split(" "), region = Number(number), isAlone = when === "then" && access.has(region) && !joins.has(region);     // the shared table got what the place's region gives alone
    const values = isAlone ? null : table.get(region) || null;
    await followIn(partOf(region), isAlone ? 0 : side, direction === FROM_PLACE ? 0 : 1, direction, access.get(region) || null, values ? [values] : [], starts, goOn(false, region));
  }
  if (wantsVehicles) {
    const stations = new Map(); regionOfStation.forEach((region, station) => { const name = region * 2 ** 24 + numberInRegion[station]; if (!stations.has(name)) stations.set(name, station); });
    const pageNumber = (region, own) => stations.get(region * 2 ** 24 + own) ?? -1;
    for (const rides of found) for (const ride of rides || []) { ride.from = pageNumber(ride.regionFrom, ride.from); ride.to = pageNumber(ride.regionTo, ride.to); }
  }
  return { trips: found, memoryBytes: mostMemory, seconds: (performance.now() - begun) / 1000 };
}
self.onmessage = async ({ data }) => { try { self.postMessage(await trace(data)); } catch (error) { self.postMessage({ error: String((error && error.message) || error) }); } };
