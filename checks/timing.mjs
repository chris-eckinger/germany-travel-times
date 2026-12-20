// Measures the WebAssembly engine under Node on the starter's weekday: seconds per calculation in both directions,
// engine memory, and the time to turn one result into door-to-door values for tiles (exact rule and shortcut).
// The tiles are made up: each has 8 random served stations as its access list. Real tiles come with the walking tables.
// Usage: node checks/timing.mjs [number of places per direction, default 5]
import { readStarterData, startEngine, randomSource, NEVER, TO_PLACE, FROM_PLACE } from "./engine_host.mjs";

const placeCount = Number(process.argv[2] || 5), TILES = 100000, ACCESS_PER_TILE = 8;
const random = randomSource(7);
let started = performance.now();
const data = readStarterData();
console.log(`read and unpacked the data files in ${((performance.now() - started) / 1000).toFixed(1)} s`);
started = performance.now();
const host = await startEngine(data.stations);
const table = host.loadTable(data.day);
host.chooseDays(table, table, table);
host.reserveTileRoom(TILES, TILES * ACCESS_PER_TILE);
console.log(`built the hop table in ${((performance.now() - started) / 1000).toFixed(1)} s, engine memory ${host.memoryMegabytes().toFixed(0)} MB`);

const served = new Uint8Array(data.stations.count);
data.day.hop_arrival_station.forEach((station) => { served[station] = 1; });
const servedStations = [...served.keys()].filter((station) => served[station]);
const places = ["Frankfurt Hbf", "Berlin Hbf", "München Hbf", "Flensburg", "Garmisch-Partenkirchen", "Köln Hbf", "Leipzig Hbf", "Oberursel Bahnhof", "Erfurt Hbf", "Nürnberg Hbf"].slice(0, placeCount);
const tiles = Array.from({ length: TILES }, () => ({ directWalkSeconds: NEVER, access: Array.from({ length: ACCESS_PER_TILE }, () => [servedStations[Math.floor(random() * servedStations.length)], Math.floor(random() * 900)]) }));

for (const [direction, word] of [[TO_PLACE, "to"], [FROM_PLACE, "from"]]) {
  const seconds = [];
  for (const place of places) {
    started = performance.now();
    host.scan(direction, [[data.named[place], 0]], true);
    seconds.push((performance.now() - started) / 1000);
  }
  console.log(`${word}: ${seconds.map((value) => value.toFixed(1)).join(", ")} s; mean ${(seconds.reduce((sum, value) => sum + value, 0) / seconds.length).toFixed(1)} s; ${host.engine.profile_pairs()} profile pairs in the last one; engine memory ${host.memoryMegabytes().toFixed(0)} MB`);
  for (const [method, name] of [[0, "exact rule"], [1, "shortcut"]]) {
    started = performance.now();
    host.evaluateTiles(tiles, method);
    console.log(`  ${TILES} tiles with ${ACCESS_PER_TILE} access stations each, ${name}: ${((performance.now() - started) / 1000).toFixed(2)} s (includes handing the tiles to the engine)`);
  }
}
