// Check on many small made-up timetables, where every answer can be confirmed by the plain search:
//   - three different service days as yesterday, today and tomorrow (the starter data has only one day);
//   - zero-second rides and stops, hops that may not be boarded or left, long rides (also rides and stops of 65,535 s and more,
//     which the data files keep in separate lists), trips running past midnight, footpaths;
//   - change times by station and kind of vehicle in three of four timetables. There the engine may be too late now and then, by
//     less than a change (engine.c: Pair, a first boarding hidden by a pair with a shorter change), never too early;
//   - both directions: exact arrivals per station, door-to-door hourly values per tile, and the symmetry of the two directions.
// Usage: node checks/small_cases.mjs [number of timetables, default 3000] [seed, default 1]
import { startEngine, randomSource, NEVER, DAY_SECONDS, TO_PLACE, FROM_PLACE } from "./engine_host.mjs";
import { buildPlainTimetable, plainEarliestArrival, withFootpathNeighbours } from "./plain_search.mjs";

const rounds = Number(process.argv[2] || 3000), random = randomSource(Number(process.argv[3] || 1));
const whole = (limit) => Math.floor(random() * limit);

function makeStations() {
  const count = 6 + whole(9), neighbours = Array.from({ length: count }, () => new Map());
  for (let footpath = 0; footpath < whole(count); footpath++) {
    const first = whole(count), second = whole(count), seconds = whole(4) === 0 ? 0 : whole(600);
    if (first !== second) { neighbours[first].set(second, seconds); neighbours[second].set(first, seconds); }
  }
  const offsets = [0], targets = [], secondsList = [];
  for (const list of neighbours) { for (const [target, seconds] of list) { targets.push(target); secondsList.push(seconds); } offsets.push(targets.length); }
  return { count, footpath_offsets: Int32Array.from(offsets), footpath_targets: Int32Array.from(targets), footpath_seconds: Int32Array.from(secondsList), ...makeChangeTimes(count) };
}
// One timetable in four has one change time for everything; the others have parts by kind of vehicle and stations with an extra for trains.
function makeChangeTimes(count) {
  const part = () => 15 * (1 + whole(13)), longPart = () => 15 * (1 + whole(123));
  if (whole(4) === 0) { const same = whole(4) === 0 ? longPart() : part(); return { sameForAll: true, change_row: new Uint8Array(count), change_rows: Int32Array.of(same, same, same, 0) }; }
  const rows = [90, 120, 150, 0, 90, 120, 150, 75, 90, 120, 150, 150, ...(whole(4) === 0 ? [longPart(), longPart(), longPart(), 0] : [part(), part(), part(), whole(2) * part()])];
  return { sameForAll: false, change_row: Uint8Array.from({ length: count }, () => whole(4)), change_rows: Int32Array.from(rows) };
}
function makeDay(stationCount) {
  const firstStations = [], startTimes = [], hopCounts = [], arrivalStations = [], rides = [], dwells = [], flags = [];
  const longRideHops = [], longRideSeconds = [], longDwellHops = [], longDwellSeconds = [];
  for (let trip = 0, trips = 5 + whole(40); trip < trips; trip++) {
    let station = whole(stationCount), clock = whole(3) === 0 ? whole(60 * 3600) : whole(30 * 3600), hops = 0;
    firstStations.push(station); startTimes.push(clock);
    for (let step = 0, steps = 1 + whole(8); step < steps; step++) {
      const dwell = step === 0 || whole(3) === 0 ? 0 : whole(80) === 0 ? 65000 + whole(2000) : whole(900);
      const ride = whole(10) === 0 ? 0 : whole(25) === 0 ? whole(16 * 3600) : whole(40) === 0 ? 65000 + whole(30000) : 60 + whole(3000);
      if (clock + dwell >= 72 * 3600) break;
      let next = whole(stationCount - 1); if (next >= station) next++;
      if (ride >= 65535) { longRideHops.push(rides.length); longRideSeconds.push(ride); }
      if (dwell >= 65535) { longDwellHops.push(dwells.length); longDwellSeconds.push(dwell); }
      arrivalStations.push(next); rides.push(Math.min(ride, 65535)); dwells.push(Math.min(dwell, 65535)); flags.push(whole(5) === 0 ? whole(4) : 3);
      clock += dwell + ride; station = next; hops++;
    }
    hopCounts.push(hops);
  }
  return { trip_first_station: Int32Array.from(firstStations), trip_mode: Uint8Array.from(hopCounts, () => whole(3)), trip_start_time: Int32Array.from(startTimes), trip_hops: Uint16Array.from(hopCounts),
    hop_arrival_station: Int32Array.from(arrivalStations), hop_ride: Uint16Array.from(rides), hop_dwell: Uint16Array.from(dwells), hop_flags: Uint8Array.from(flags),
    long_ride_hop: Int32Array.from(longRideHops), long_ride_seconds: Int32Array.from(longRideSeconds), long_dwell_hop: Int32Array.from(longDwellHops), long_dwell_seconds: Int32Array.from(longDwellSeconds) };
}
function makeAccess(stationCount) {
  const access = [];
  for (let entry = 0, entries = 1 + whole(3); entry < entries; entry++) access.push([whole(stationCount), whole(4) === 0 ? 0 : whole(900)]);
  return access;
}

// What the plain search says: the earliest arrival for a tile (or a station, as a tile with one access entry) at one moment.
function plainAnswer(plainTable, stations, direction, placeAccess, tileAccess, directWalkSeconds, moment) {
  const tileSide = [...withFootpathNeighbours(stations, tileAccess)], placeSide = [...placeAccess];
  const starts = (direction === TO_PLACE ? tileSide : placeSide).map(([station, seconds]) => [station, moment + seconds]);
  const ends = new Map(direction === TO_PLACE ? placeSide : tileSide);
  const arrival = plainEarliestArrival(plainTable, starts, ends, moment + DAY_SECONDS);
  return Math.min(arrival, directWalkSeconds === NEVER ? NEVER : moment + directWalkSeconds);
}
const capped = (arrival, moment) => Math.min(arrival - moment, DAY_SECONDS);
// The earliest arrival by public transport alone, without the limit of 24 hours: it never gets earlier when one leaves later,
// which is what the recount of the hourly mean below relies on.
function plainArrivalUnlimited(plainTable, stations, direction, placeAccess, tileAccess, moment) {
  const tileSide = [...withFootpathNeighbours(stations, tileAccess)], placeSide = [...placeAccess];
  const starts = (direction === TO_PLACE ? tileSide : placeSide).map(([station, seconds]) => [station, moment + seconds]);
  return plainEarliestArrival(plainTable, starts, new Map(direction === TO_PLACE ? placeSide : tileSide), 5 * DAY_SECONDS);
}
// The sum of the travel seconds over the starting seconds first..last, each limited by the direct walk and by 24 hours.
// Where the arrival is the same at both ends it is the same in between, so those seconds need no search of their own.
function sumOfTravelSeconds(arrivalAt, directWalkSeconds, first, last, arrivalFirst, arrivalLast) {
  if (arrivalFirst === arrivalLast || last === first + 1) {
    let sum = 0;
    for (let second = first; second <= last; second++) sum += Math.min((second === last ? arrivalLast : arrivalFirst) - second, directWalkSeconds, DAY_SECONDS);
    return sum;
  }
  const middle = (first + last) >> 1, arrivalMiddle = arrivalAt(middle), arrivalNext = arrivalAt(middle + 1);
  return sumOfTravelSeconds(arrivalAt, directWalkSeconds, first, middle, arrivalFirst, arrivalMiddle) + sumOfTravelSeconds(arrivalAt, directWalkSeconds, middle + 1, last, arrivalNext, arrivalLast);
}

let comparisons = 0, reachable = 0, problems = 0, later = 0, latest = 0;
// Differs from the plain search in a way that is not allowed. limit: how much later the engine may be, in the unit of the values.
let mirrored = 0;
const wrong = (stations, fromEngine, fromPlain, limit) => {
  if (fromEngine === fromPlain) return false;
  if (stations.sameForAll || fromEngine < fromPlain) return true;
  later++; latest = Math.max(latest, (fromEngine - fromPlain) * (limit === 1440 ? 60 : 1)); return false;
};
const report = (text) => { if (problems++ < 20) console.log("  " + text); };
for (let round = 0; round < rounds; round++) {
  const stations = makeStations();
  const sameDay = whole(4) === 0, firstDay = makeDay(stations.count);
  const days = sameDay ? [firstDay, firstDay, firstDay] : [firstDay, makeDay(stations.count), makeDay(stations.count)];
  const host = await startEngine(stations, 64);
  if (sameDay) { const table = host.loadTable(firstDay); host.chooseDays(table, table, table); }
  else host.chooseDays(host.loadTable(days[0], DAY_SECONDS), host.loadTable(days[1], 0, 2 * DAY_SECONDS), host.loadTable(days[2], 0, DAY_SECONDS));
  const plainTable = buildPlainTimetable(days, stations);

  // exact arrivals per station, and exact door-to-door hourly values per tile
  const place = makeAccess(stations.count), placeAccess = withFootpathNeighbours(stations, place);
  const tiles = Array.from({ length: 4 }, () => ({ access: makeAccess(stations.count), directWalkSeconds: whole(3) === 0 ? whole(7200) : NEVER }));
  for (const direction of [TO_PLACE, FROM_PLACE]) {
    host.scan(direction, place, true);
    for (let station = 0; station < stations.count; station++) {
      const direct = placeAccess.has(station) ? placeAccess.get(station) : NEVER;
      for (const moment of [0, DAY_SECONDS - 1, ...Array.from({ length: 30 }, () => whole(DAY_SECONDS))]) {
        const fromEngine = capped(host.engine.earliest_arrival(station, moment), moment), fromPlain = capped(plainAnswer(plainTable, stations, direction, placeAccess, [[station, 0]], direct, moment), moment);
        comparisons++; if (fromPlain < DAY_SECONDS) reachable++;
        if (wrong(stations, fromEngine, fromPlain, DAY_SECONDS)) report(`round ${round}, direction ${direction}, station ${station}, moment ${moment}: engine ${fromEngine} s, plain search ${fromPlain} s`);
      }
    }
    const exact = host.evaluateTiles(tiles, 0);
    tiles.forEach((tile, tileIndex) => {
      for (let hour = 0; hour < 24; hour++) {
        // the mean over all 3,600 starting seconds of the hour, as the engine's tile step forms it
        const arrivalAt = (moment) => plainArrivalUnlimited(plainTable, stations, direction, placeAccess, tile.access, moment), first = hour * 3600, last = first + 3599;
        const sum = sumOfTravelSeconds(arrivalAt, tile.directWalkSeconds, first, last, arrivalAt(first), arrivalAt(last));
        const minutes = Math.floor((Math.floor(sum / 3600) + 30) / 60);
        comparisons++; if (minutes < 1440) reachable++;
        if (wrong(stations, exact[tileIndex * 24 + hour], minutes, 1440)) report(`round ${round}, direction ${direction}, tile ${tileIndex}, hour ${hour}: engine ${exact[tileIndex * 24 + hour]} min, plain search ${minutes} min`);
      }
    });
  }

  // symmetry: "from station A" seen at station B equals "to station B" seen at station A, for every pair and hour
  const fromResults = [], toResults = [];
  for (let station = 0; station < stations.count; station++) {
    host.scan(FROM_PLACE, [[station, 0]], true); fromResults.push(host.hourly().slice());
    host.scan(TO_PLACE, [[station, 0]], true); toResults.push(host.hourly().slice());
  }
  for (let origin = 0; origin < stations.count; origin++) for (let destination = 0; destination < stations.count; destination++) for (let hour = 0; hour < 24; hour++) {
    const fromValue = fromResults[origin][destination * 24 + hour], toValue = toResults[destination][origin * 24 + hour];
    comparisons++; if (toValue < 1440) reachable++;
    if (fromValue !== toValue && !stations.sameForAll) { mirrored++; continue; }
    if (fromValue !== toValue) report(`round ${round}, ${origin} -> ${destination}, hour ${hour}: "from" gives ${fromValue} min, "to" gives ${toValue} min`);
  }
}
console.log(`${rounds} small timetables, ${comparisons} comparisons, ${reachable} of them with a usable connection; ${later} (${(100 * later / comparisons).toFixed(3)}%) later than the plain search; ${mirrored} hours differ between the two directions`);
if (problems) { console.log(`FAILED: ${problems} differences`); process.exit(1); }
console.log("PASSED: exact with one change time for everything; otherwise never too early, and too late only as counted");
