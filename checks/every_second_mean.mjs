// Checks the hourly mean over every second, which the engine's tile step forms (engine/engine.c, every_second_means),
// against a plain recount.
// For every 499th tile of Germany the recount takes the stations' lists of pairs from the engine (profile_data), works
// out the travel time for each of the 86,400 starting seconds of the day on its own (the best over the tile's stations,
// the direct walk, the 24-hour cap), adds them up per hour and rounds as the engine does. The engine's value must be
// the same whole minute for every tile and hour: PASSED or FAILED. The recount shares no code with the engine's tile step.
// Places, directions, kinds of day and ticket modes as in compare_with_before.mjs (64 calculations).
// Usage: node --max-old-space-size=8000 checks/every_second_mean.mjs [--kinds weekday,friday,saturday,sunday] [--places 6] [--every 499]
import { prepare } from "./real_data.mjs";
import { arrivalOfPair, takenOff } from "./engine_host.mjs";
import { readTiles, tileNearest, reserveRoom, calculate, HOURS } from "./tiles_host.mjs";
import { PLACES } from "./search_timing.mjs";

const argument = (name, fallback) => { const at = process.argv.indexOf("--" + name); return at >= 0 ? process.argv[at + 1] : fallback; };
const kinds = argument("kinds", "weekday,friday,saturday,sunday").split(","), placeCount = Number(argument("places", PLACES.length)), every = Number(argument("every", 499));
const TICKET_PLACES = [0, 4], DAY = 86400, NEVER = 0x3fffffff;
const EARTH_RADIUS_METRES = 6371008.8, METRES_PER_SECOND = 4.8 / 3.6, DETOUR = 1.33;                // as checks/tiles_host.mjs
const directWalkSeconds = (tiles, from, to) => {
  const radians = Math.PI / 180e7, latitudeA = tiles.latitudeE7[from] * radians, latitudeB = tiles.latitudeE7[to] * radians;
  const sineLatitude = Math.sin((latitudeB - latitudeA) / 2), sineLongitude = Math.sin((tiles.longitudeE7[to] - tiles.longitudeE7[from]) * radians / 2);
  const metres = 2 * EARTH_RADIUS_METRES * Math.asin(Math.sqrt(sineLatitude * sineLatitude + Math.cos(latitudeA) * Math.cos(latitudeB) * sineLongitude * sineLongitude));
  const seconds = Math.ceil(metres * DETOUR / METRES_PER_SECOND);
  return seconds < DAY ? seconds : NEVER;
};

const tiles = readTiles();
let calculations = 0, values = 0, different = 0, largest = 0, connected = 0; const examples = [];
const arrival = new Int32Array(DAY);
for (const kind of kinds) for (const ticketMode of ["all", "deutschlandticket"]) {
  const engine = (await prepare(kind, ticketMode)).host.engine, room = reserveRoom(engine, tiles);
  const placesHere = PLACES.slice(0, placeCount).filter((_, index) => ticketMode === "all" || TICKET_PLACES.includes(index));
  for (const [name, latitude, longitude] of placesHere) for (const direction of ["to", "from"]) {
    const placeTile = tileNearest(tiles, latitude, longitude), minutes = calculate(engine, room, tiles, placeTile, direction).minutes;
    const label = `${kind}, ${ticketMode === "all" ? "all connections" : "D-Ticket only"}, ${direction} ${name}`; let differentHere = 0, tilesHere = 0;
    for (let tile = 0; tile < tiles.count; tile += every) {
      arrival.fill(NEVER);                                                              // per starting second: the earliest arrival over the tile's stations
      for (let entry = tiles.accessOffsets[tile]; entry < tiles.accessOffsets[tile + 1]; entry++) {
        const station = tiles.accessStations[entry], walk = tiles.accessSeconds[entry], count = engine.profile_length(station);
        if (!count) continue;
        const pairs = new Int32Array(engine.memory.buffer, engine.profile_data(station), 2 * count);
        for (let index = 0; index < count; index++) {
          // "to": leave the station at pairs[2i] at the latest (change time taken off), be at the place at pairs[2i+1].
          // "from": pairs hold minus (arrival at the station + change time) and minus (leaving the place).
          const through = direction === "to" ? pairs[2 * index] - walk + takenOff(pairs[2 * index + 1]) : -arrivalOfPair(pairs[2 * index + 1]);
          const there = direction === "to" ? arrivalOfPair(pairs[2 * index + 1]) : -pairs[2 * index] - takenOff(pairs[2 * index + 1]) + walk;
          // Every pair on its own, for all the seconds it can serve: no use of the order of the list.
          for (let second = Math.min(through, DAY - 1); second >= 0 && there < arrival[second]; second--) arrival[second] = there;
        }
      }
      const limit = Math.min(directWalkSeconds(tiles, placeTile, tile), DAY);
      for (let hour = 0; hour < HOURS; hour++) {
        let sum = 0;
        for (let second = hour * 3600; second < (hour + 1) * 3600; second++) sum += Math.min(arrival[second] - second, limit);
        const expected = Math.floor((Math.floor(sum / 3600) + 30) / 60), found = minutes[tile * HOURS + hour];
        values++; if (expected < 1440) connected++;
        if (expected !== found) {
          different++; differentHere++; largest = Math.max(largest, Math.abs(expected - found));
          if (examples.length < 8) examples.push(`${label}, tile ${tile}, hour ${hour}: recount ${expected}, engine ${found}`);
        }
      }
      tilesHere++;
    }
    calculations++;
    console.log(`${label}: ${tilesHere} tiles, ${differentHere} of ${tilesHere * HOURS} values differ`);
  }
}
console.log(`\n${calculations} calculations, ${values} values (tiles x hours), ${connected} of them with a connection (below 1440 minutes)`);
for (const example of examples) console.log("  " + example);
console.log(different === 0 ? "PASSED: the engine's mean over every second is the recount's whole minute for every value" : `FAILED: ${different} values differ, the largest difference is ${largest} min`);
process.exit(different === 0 ? 0 : 1);
