// Compares the engine as built (engine/engine.wasm) with the engine of the published checkpoint (commit ef12151, the search
// made fast, hourly values from 12 sampling moments), on full results: six places spread over Germany, both directions
// and all four kinds of day, and the same with "D-Ticket only" for two of the places (64 calculations).
//   1. The search: after each calculation the list of pairs of every station must be the same in both engines, number
//      for number. PASSED or FAILED on this alone.
//   2. The hourly minutes of every tile of Germany, worked out the way the website does it. The engine as built forms
//      the mean over every second of the hour (checks/every_second_mean.mjs recounts it), the checkpoint the mean of 12
//      moments. Reported, not judged: how far the 12 moments are from it, in minutes and as the share of values in the
//      same colour step of the map (per calculation: median and worst).
// Usage: node --max-old-space-size=8000 checks/compare_with_before.mjs [--kinds weekday,friday,saturday,sunday] [--places 6] [--before FILE]
//   --before: a WebAssembly build to compare with instead.
// About 10 minutes for everything; --kinds weekday --places 2 is a quick look.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { projectFolder } from "./engine_host.mjs";
import { prepare } from "./real_data.mjs";
import { readTiles, tileNearest, reserveRoom, calculate, HOURS } from "./tiles_host.mjs";
import { PLACES } from "./search_timing.mjs";

const argument = (name, fallback) => { const at = process.argv.indexOf("--" + name); return at >= 0 ? process.argv[at + 1] : fallback; };
const kinds = argument("kinds", "weekday,friday,saturday,sunday").split(","), placeCount = Number(argument("places", PLACES.length));
const COMMIT_BEFORE = "ef12151", NO_CONNECTION = 1440;
const COLOUR_BORDERS = [15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080];       // web/settings.js, colourRanges
const TICKET_PLACES = [0, 4];                                                                    // which of the places also run with D-Ticket only
let beforeFile = argument("before", null);
if (!beforeFile) {
  beforeFile = path.join(projectFolder, "checks/build/engine-of-checkpoint.wasm");
  fs.mkdirSync(path.dirname(beforeFile), { recursive: true });
  fs.writeFileSync(beforeFile, execFileSync("git", ["show", COMMIT_BEFORE + ":engine/engine.wasm"], { cwd: projectFolder, maxBuffer: 1 << 26 }));
}
const colourField = new Uint8Array(NO_CONNECTION + 1);
for (let minutes = 0; minutes <= NO_CONNECTION; minutes++) colourField[minutes] = minutes >= NO_CONNECTION ? COLOUR_BORDERS.length + 1 : COLOUR_BORDERS.filter((border) => minutes > border).length;

const tiles = readTiles();
const total = { values: 0, equal: 0, within: [0, 0, 0, 0], sum: 0, shorter: 0, longer: 0, colour: 0, gained: 0, lost: 0, largest: [], worstShare: 1, worstName: "" };
const WITHIN = [1, 2, 5, 10];
let calculations = 0, stationsWithOtherPairs = 0, pairsCompared = 0; const colourShares = [];
for (const kind of kinds) for (const ticketMode of ["all", "deutschlandticket"]) {
  const prepared = await prepare(kind, ticketMode, beforeFile), before = prepared.host.engine, now = (await prepare(kind, ticketMode)).host.engine, stationCount = prepared.stations.count;
  const roomBefore = reserveRoom(before, tiles), roomNow = reserveRoom(now, tiles);
  const placesHere = PLACES.slice(0, placeCount).filter((_, index) => ticketMode === "all" || TICKET_PLACES.includes(index));
  for (const [name, latitude, longitude] of placesHere) for (const direction of ["to", "from"]) {
    const placeTile = tileNearest(tiles, latitude, longitude);
    const old = calculate(before, roomBefore, tiles, placeTile, direction).minutes, fresh = calculate(now, roomNow, tiles, placeTile, direction).minutes;
    let pairDifferences = 0;                                          // the search: every station's list of pairs, number for number
    for (let station = 0; station < stationCount; station++) {
      const count = now.profile_length(station);
      if (count !== before.profile_length(station)) { pairDifferences++; continue; }
      if (!count) continue;
      const listNow = new Int32Array(now.memory.buffer, now.profile_data(station), 2 * count), listBefore = new Int32Array(before.memory.buffer, before.profile_data(station), 2 * count);
      for (let index = 0; index < 2 * count; index++) if (listNow[index] !== listBefore[index]) { pairDifferences++; break; }
    }
    stationsWithOtherPairs += pairDifferences; pairsCompared += now.profile_pairs();
    const here = { equal: 0, within2: 0, largest: 0, colour: 0 }, label = `${kind}, ${ticketMode === "all" ? "all connections" : "D-Ticket only"}, ${direction} ${name}`;
    for (let index = 0; index < old.length; index++) {
      const difference = fresh[index] - old[index];
      if (difference === 0) { here.equal++; continue; }
      const size = Math.abs(difference);
      for (let level = 0; level < WITHIN.length; level++) if (size <= WITHIN[level]) total.within[level]++;
      if (size <= 2) here.within2++;
      total.sum += difference; if (difference < 0) total.shorter++; else total.longer++;
      if (colourField[fresh[index]] !== colourField[old[index]]) { total.colour++; here.colour++; }
      if (old[index] >= NO_CONNECTION) total.gained++; else if (fresh[index] >= NO_CONNECTION) total.lost++;
      if (size > here.largest) here.largest = size;
      if (total.largest.length < 8 || size > Math.abs(total.largest[total.largest.length - 1].difference)) {
        total.largest.push({ difference, label, tile: Math.floor(index / HOURS), hour: index % HOURS, before: old[index], now: fresh[index] });
        total.largest.sort((first, second) => Math.abs(second.difference) - Math.abs(first.difference)); total.largest.length = Math.min(total.largest.length, 8);
      }
    }
    total.values += old.length; total.equal += here.equal; calculations++;
    const share = (here.equal + here.within2) / old.length, sameColour = 1 - here.colour / old.length;
    colourShares.push({ share: sameColour, label });
    if (share < total.worstShare) { total.worstShare = share; total.worstName = label; }
    console.log(`${label}: ${pairDifferences} stations with other pairs; tile values: ${here.equal === old.length ? "all the same" : `${(here.equal / old.length * 100).toFixed(2)}% the same, ${(share * 100).toFixed(2)}% within 2 minutes, ${(sameColour * 100).toFixed(2)}% in the same colour step, largest difference ${here.largest} min`}`);
  }
}
const percent = (count) => (count / total.values * 100).toFixed(3) + "%";
console.log(`\n${calculations} calculations. The search: ${pairsCompared} pairs compared, ${stationsWithOtherPairs} stations with other pairs.`);
console.log(`The tile values, ${total.values} (tiles x hours), mean over every second (now) against 12 sampling moments (before):`);
console.log(`the same: ${percent(total.equal)}; ` + WITHIN.map((minutes, level) => `within ${minutes} min: ${percent(total.equal + total.within[level])}`).join("; "));
if (total.equal !== total.values) {
  console.log(`mean difference (now minus before) ${(total.sum / total.values).toFixed(4)} min; ${percent(total.shorter)} shorter than before, ${percent(total.longer)} longer`);
  console.log(`in another colour step: ${percent(total.colour)}; with a connection only now: ${total.gained}; only before: ${total.lost}`);
  console.log(`calculation with the smallest share within 2 minutes: ${(total.worstShare * 100).toFixed(2)}% (${total.worstName})`);
  console.log("largest differences:"); for (const entry of total.largest) console.log(`  ${entry.difference > 0 ? "+" : ""}${entry.difference} min: ${entry.label}, tile ${entry.tile}, hour ${entry.hour}: before ${entry.before}, now ${entry.now}`);
}
colourShares.sort((first, second) => first.share - second.share);
console.log(`same colour step, per calculation: median ${(colourShares[colourShares.length >> 1].share * 100).toFixed(2)}%, worst ${(colourShares[0].share * 100).toFixed(2)}% (${colourShares[0].label})`);
console.log(stationsWithOtherPairs === 0 ? "PASSED: the search gives the same pairs at every station as the checkpoint" : "FAILED: the search gives other pairs");
process.exit(stationsWithOtherPairs === 0 ? 0 : 1);
