// Compares the engine as built (engine/engine.wasm) with the engine before the speed work, on full results: for six places
// spread over Germany, both directions and all four kinds of day, the hourly minutes of every tile of Germany, worked out
// the way the website does it; and the same with "D-Ticket only" for two of the places.
// With no options (all approximations off) every value must be the same: PASSED or FAILED.
// With an option that changes results, the differences are reported: how many values are equal or within 1, 2, 5, 10
// minutes, the mean difference (new minus before; negative means the new values are shorter), the largest differences,
// the tile-hours whose colour step on the map changes (per calculation: median and worst), and the tile-hours that gain
// or lose their connection. It then passes when at least 95% of all values stay in the same colour step.
//   --sample-stride N (2, 3, 4, 6, 12): the tile step with 12/N sampling moments per hour (engine.c, set_sample_stride)
//   --footpath-changes-until HOURS: "to the place" without changes by footpath from that hour on, 24 = tomorrow 0:00
//   --every-second: the hourly mean over every second instead of 12 sampling moments (set_hourly_mean_of_every_second)
// Usage: node --max-old-space-size=8000 checks/compare_with_before.mjs [--sample-stride N] [--footpath-changes-until HOURS] [--every-second] [--kinds weekday,friday,saturday,sunday]
//          [--places 6] [--before FILE]
//   --before: a WebAssembly build to compare with; by default the engine of commit b41310f, taken from git.
// About 10 minutes for everything; --kinds weekday --places 2 is a quick look.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { projectFolder } from "./engine_host.mjs";
import { prepare } from "./real_data.mjs";
import { readTiles, tileNearest, reserveRoom, calculate, HOURS } from "./tiles_host.mjs";
import { PLACES } from "./search_timing.mjs";

const argument = (name, fallback) => { const at = process.argv.indexOf("--" + name); return at >= 0 ? process.argv[at + 1] : fallback; };
const sampleStride = Number(argument("sample-stride", 0)), footpathHours = Number(argument("footpath-changes-until", 0)), everySecond = process.argv.includes("--every-second"), options = sampleStride || footpathHours || everySecond, kinds = argument("kinds", "weekday,friday,saturday,sunday").split(","), placeCount = Number(argument("places", PLACES.length));
const COMMIT_BEFORE = "b41310f", NO_CONNECTION = 1440;
const COLOUR_BORDERS = [15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080];       // web/settings.js, colourRanges
const TICKET_PLACES = [0, 4];                                                                    // which of the places also run with D-Ticket only
let beforeFile = argument("before", null);
if (!beforeFile) {
  beforeFile = path.join(projectFolder, "checks/build/engine-before-speed-work.wasm");
  fs.mkdirSync(path.dirname(beforeFile), { recursive: true });
  fs.writeFileSync(beforeFile, execFileSync("git", ["show", COMMIT_BEFORE + ":engine/engine.wasm"], { cwd: projectFolder, maxBuffer: 1 << 26 }));
}
const colourField = new Uint8Array(NO_CONNECTION + 1);
for (let minutes = 0; minutes <= NO_CONNECTION; minutes++) colourField[minutes] = minutes >= NO_CONNECTION ? COLOUR_BORDERS.length + 1 : COLOUR_BORDERS.filter((border) => minutes > border).length;

const tiles = readTiles();
const total = { values: 0, equal: 0, within: [0, 0, 0, 0], sum: 0, shorter: 0, longer: 0, colour: 0, gained: 0, lost: 0, largest: [], worstShare: 1, worstName: "" };
const WITHIN = [1, 2, 5, 10];
let calculations = 0; const colourShares = [];
for (const kind of kinds) for (const ticketMode of ["all", "deutschlandticket"]) {
  const before = (await prepare(kind, ticketMode, beforeFile)).host.engine, now = (await prepare(kind, ticketMode)).host.engine;
  const roomBefore = reserveRoom(before, tiles), roomNow = reserveRoom(now, tiles);
  if (sampleStride) { if (!now.set_sample_stride) throw new Error("this build has no set_sample_stride"); now.set_sample_stride(sampleStride); }
  if (everySecond) { if (!now.set_hourly_mean_of_every_second) throw new Error("this build has no set_hourly_mean_of_every_second"); now.set_hourly_mean_of_every_second(1); }
  if (footpathHours) { if (!now.set_footpath_changes_until) throw new Error("this build has no set_footpath_changes_until"); now.set_footpath_changes_until(footpathHours * 3600); }
  const placesHere = PLACES.slice(0, placeCount).filter((_, index) => ticketMode === "all" || TICKET_PLACES.includes(index));
  for (const [name, latitude, longitude] of placesHere) for (const direction of ["to", "from"]) {
    const placeTile = tileNearest(tiles, latitude, longitude);
    const old = calculate(before, roomBefore, tiles, placeTile, direction).minutes, fresh = calculate(now, roomNow, tiles, placeTile, direction).minutes;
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
    console.log(`${label}: ${here.equal === old.length ? "all values the same" : `${(here.equal / old.length * 100).toFixed(2)}% the same, ${(share * 100).toFixed(2)}% within 2 minutes, ${(sameColour * 100).toFixed(2)}% in the same colour step, largest difference ${here.largest} min`}`);
  }
}
const percent = (count) => (count / total.values * 100).toFixed(3) + "%";
console.log(`\n${calculations} calculations, ${total.values} values (tiles x hours)${sampleStride ? ", every " + sampleStride + ". sampling moment" : ""}${footpathHours ? ", changes by footpath until hour " + footpathHours + " (24 = tomorrow 0:00)" : ""}${everySecond ? ", mean over every second" : ""}${options ? "" : ", all approximations off"}`);
console.log(`the same: ${percent(total.equal)}; ` + WITHIN.map((minutes, level) => `within ${minutes} min: ${percent(total.equal + total.within[level])}`).join("; "));
if (total.equal !== total.values) {
  console.log(`mean difference (new minus before) ${(total.sum / total.values).toFixed(4)} min; ${percent(total.shorter)} shorter than before, ${percent(total.longer)} longer`);
  console.log(`colour field changes: ${percent(total.colour)}; gain a connection: ${total.gained}; lose their connection: ${total.lost}`);
  console.log(`calculation with the smallest share within 2 minutes: ${(total.worstShare * 100).toFixed(2)}% (${total.worstName})`);
  console.log("largest differences:"); for (const entry of total.largest) console.log(`  ${entry.difference > 0 ? "+" : ""}${entry.difference} min: ${entry.label}, tile ${entry.tile}, hour ${entry.hour}: before ${entry.before}, now ${entry.now}`);
}
colourShares.sort((first, second) => first.share - second.share);
console.log(`same colour step, per calculation: median ${(colourShares[colourShares.length >> 1].share * 100).toFixed(2)}%, worst ${(colourShares[0].share * 100).toFixed(2)}% (${colourShares[0].label})`);
// The rule for an approximation: at least 95% of the values stay in the same colour step of the map.
const passed = options ? 1 - total.colour / total.values >= 0.95 : total.equal === total.values;
console.log(passed ? (options ? "PASSED: at least 95% of the values are in the same colour step" : "PASSED: every value is the same as before the speed work") : "FAILED");
process.exit(passed ? 0 : 1);
