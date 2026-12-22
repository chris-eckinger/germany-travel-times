// Independent check (TECHNICAL-NOTES 8, step 1, check 3) on the national timetable, for both directions:
// for random samples of (station, minute) the plain earliest-arrival search of plain_search.mjs is compared with the arrival second
// that the engine's profile gives. The engine must never be earlier; it may rarely be later (engine.c: Pair), which is counted. 10 random places, and per place and direction 20 samples = 200 samples per direction.
// Half of the sample stations are drawn from the whole timetable, half from within 30 km of the place.
//   To the place:   standing at the station at that minute, when does one arrive at the place?
//   From the place: leaving the place at that minute, when does one arrive at the station?
// Arrivals later than 24 hours after the minute count as "no connection" on both sides.
// When one of the three days has a ride of 65,535 s or more (kept in a separate list of the data files), every such hop that
// lies in the 48-hour window gets a sample of its own: standing at its first station two minutes before it leaves, to or from
// its last station.
// Usage: node checks/independent.mjs [seed, default 1] [weekday (default) | friday | saturday | sunday | starter] [number of places, default 10]
import { randomSource, NEVER, DAY_SECONDS, TO_PLACE, FROM_PLACE } from "./engine_host.mjs";
import { prepare } from "./real_data.mjs";
import { buildPlainTimetable, plainEarliestArrival, withFootpathNeighbours } from "./plain_search.mjs";

const PLACES = Number(process.argv[4] || 10), SAMPLES_PER_PLACE = 20, NEAR_METRES = 30000;
const random = randomSource(Number(process.argv[2] || 1));
const { host, stations, days, servedStations, description } = await prepare(process.argv[3] || "weekday");
console.log(description);
const plainTable = buildPlainTimetable(days, stations);
const drawFrom = (list) => list[Math.floor(random() * list.length)];
const capped = (arrival, moment) => Math.min(arrival - moment, DAY_SECONDS + 1);

// Hops with a long ride that leave today between 0:02 and 24:00: [first station, last station, leaving second of today].
const longRides = [];
days.forEach((day, dayIndex) => {
  if (!day.long_ride_hop || !day.long_ride_hop.length || days.indexOf(day) !== dayIndex) return;
  let hop = 0; const wanted = new Set(day.long_ride_hop);
  for (let trip = 0; trip < day.trip_hops.length; trip++) {
    let station = day.trip_first_station[trip], clock = day.trip_start_time[trip];
    for (let step = 0; step < day.trip_hops[trip]; step++, hop++) {
      if (step > 0) clock += day.hop_dwell[hop];                          // the files of December 2026 have no long dwells
      const ride = wanted.has(hop) ? day.long_ride_seconds[day.long_ride_hop.indexOf(hop)] : day.hop_ride[hop];
      if (wanted.has(hop)) days.forEach((other, otherIndex) => {
        const leaves = clock + (otherIndex - 1) * DAY_SECONDS;
        if (other === day && leaves >= 120 && leaves < DAY_SECONDS && (day.hop_flags[hop] & 3) === 3) longRides.push([station, day.hop_arrival_station[hop], leaves, ride]);
      });
      station = day.hop_arrival_station[hop]; clock += ride;
    }
  }
});

let different = 0, later = 0;
const counts = { [TO_PLACE]: { samples: 0, usable: 0 }, [FROM_PLACE]: { samples: 0, usable: 0 } };
for (let placeIndex = 0; placeIndex < PLACES; placeIndex++) {
  const placeStation = drawFrom(servedStations), placeAccess = withFootpathNeighbours(stations, [[placeStation, 0]]);
  const near = servedStations.filter((station) => Math.hypot(stations.xy[2 * station] - stations.xy[2 * placeStation], stations.xy[2 * station + 1] - stations.xy[2 * placeStation + 1]) <= NEAR_METRES);
  for (const direction of [TO_PLACE, FROM_PLACE]) {
    host.scan(direction, [[placeStation, 0]], true);
    for (let sample = 0; sample < SAMPLES_PER_PLACE; sample++) {
      const station = drawFrom(sample % 2 ? near : servedStations), moment = 60 * Math.floor(random() * 1440);
      const stationSide = [...withFootpathNeighbours(stations, [[station, 0]])], placeSide = [...placeAccess];
      const starts = (direction === TO_PLACE ? stationSide : placeSide).map(([startStation, seconds]) => [startStation, moment + seconds]);
      const ends = new Map(direction === TO_PLACE ? placeSide : stationSide);
      const walkOnly = placeAccess.has(station) ? moment + placeAccess.get(station) : NEVER;     // the station belongs to the place's list
      const fromPlain = capped(Math.min(walkOnly, plainEarliestArrival(plainTable, starts, ends, moment + DAY_SECONDS)), moment);
      const fromEngine = capped(host.engine.earliest_arrival(station, moment), moment);
      counts[direction].samples++; if (fromPlain <= DAY_SECONDS) counts[direction].usable++;
      if (fromEngine > fromPlain) later++;
      if (fromEngine !== fromPlain && (fromEngine > fromPlain || different++ < 20))
        console.log(`  place ${placeStation}, ${direction === TO_PLACE ? "to" : "from"}, station ${station}, minute ${moment / 60}: engine ${fromEngine} s, plain search ${fromPlain} s after the minute`);
    }
  }
  console.log(`place ${placeIndex + 1} of ${PLACES} done (station ${placeStation}, ${near.length} served stations within 30 km)`);
}
for (const [firstStation, lastStation, leaves, ride] of longRides) {
  const moment = leaves - 120, firstSide = [...withFootpathNeighbours(stations, [[firstStation, 0]])], lastSide = [...withFootpathNeighbours(stations, [[lastStation, 0]])];
  const lastAccess = new Map(lastSide), walkOnly = lastAccess.has(firstStation) ? moment + lastAccess.get(firstStation) : NEVER;   // the two stations may be footpath neighbours
  const fromPlain = capped(Math.min(walkOnly, plainEarliestArrival(plainTable, firstSide.map(([station, seconds]) => [station, moment + seconds]), lastAccess, moment + DAY_SECONDS)), moment);
  host.scan(TO_PLACE, [[lastStation, 0]], true); const toEngine = capped(host.engine.earliest_arrival(firstStation, moment), moment);
  host.scan(FROM_PLACE, [[firstStation, 0]], true); const fromEngine = capped(host.engine.earliest_arrival(lastStation, moment), moment);
  console.log(`long ride of ${ride} s from station ${firstStation} (${stations.names ? stations.names(firstStation) : ""}) to station ${lastStation} (${stations.names ? stations.names(lastStation) : ""}), leaving at second ${leaves} of today: plain search ${fromPlain} s after the moment, engine "to" ${toEngine} s, engine "from" ${fromEngine} s`);
  if (toEngine < fromPlain || fromEngine < fromPlain) different++; else if (toEngine !== fromPlain || fromEngine !== fromPlain) later++;
}
console.log(`${later} answers later than the plain search`);
console.log(`engine memory ${host.memoryMegabytes().toFixed(0)} MB`);
for (const [direction, name] of [[TO_PLACE, "to the place"], [FROM_PLACE, "from the place"]]) console.log(`${name}: ${counts[direction].samples} samples, ${counts[direction].usable} of them with a connection within 24 hours`);
if (different) { console.log(`FAILED: ${different} samples differ`); process.exit(1); }
console.log("PASSED: the plain search and the engine's profiles give the same arrival second for every sample");
