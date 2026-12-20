// The "D-Ticket only" setting of the website, on the national timetable, with the tiles and the exact rule as the site uses them.
// For each place (direction "to the place") the calculation runs twice: with all connections and with D-Ticket only.
//   1. No value may be smaller with D-Ticket only than with all connections, over all tiles and all 24 hours.
//   2. A far pair that needs long-distance trains must get clearly slower (at least 60 minutes at 8-9 h) and keep a connection.
//   3. A local pair must keep all its 24 values.
// Usage: node --max-old-space-size=6000 checks/ticket_modes.mjs [walking folder, default data/walking/germany] [kind of day, default weekday]
import fs from "node:fs";
import path from "node:path";
import { TO_PLACE, NEVER, DAY_SECONDS, projectFolder } from "./engine_host.mjs";
import { prepare, readContainer } from "./real_data.mjs";

const folder = path.resolve(projectFolder, process.argv[2] || "data/walking/germany"), kind = process.argv[3] || "weekday";
const POINTS = { "Frankfurt Hbf": [50.1071, 8.6638], "Berlin Hbf": [52.5251, 13.3694], "Oberursel Bahnhof": [50.1990, 8.5871], "München Hbf": [48.1402, 11.5600], "Hamburg Hbf": [53.5528, 10.0067], "München Marienplatz": [48.1372, 11.5755] };
const PLACES = [{ place: "Frankfurt Hbf", far: "Berlin Hbf", local: "Oberursel Bahnhof" }, { place: "München Hbf", far: "Hamburg Hbf", local: "München Marienplatz" }];
const NO_CONNECTION = 1440, STEP = 20000;

const manifest = JSON.parse(fs.readFileSync(path.join(folder, "manifest.json"), "utf8"));
const metres = (a, b) => { const r = Math.PI / 180, h = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2; return 2 * 6371008.8 * Math.asin(Math.sqrt(h)); };
const tiles = [];
for (const part of manifest.tile_parts) {
  const streams = readContainer(path.join(folder, part.native.file)).streams;
  for (let tile = 0; tile < streams.latitude_e7.length; tile++) {
    const access = []; for (let entry = streams.access_offsets[tile]; entry < streams.access_offsets[tile + 1]; entry++) access.push([streams.access_stations[entry], streams.access_seconds[entry]]);
    tiles.push({ centre: [streams.latitude_e7[tile] / 1e7, streams.longitude_e7[tile] / 1e7], access });
  }
}
const tileNear = (point) => { let nearest = 0, best = Infinity; tiles.forEach((tile, index) => { const distance = metres(tile.centre, point); if (distance < best) { best = distance; nearest = index; } }); return nearest; };
const mostEntries = Math.max(...Array.from({ length: Math.ceil(tiles.length / STEP) }, (_, step) => tiles.slice(step * STEP, (step + 1) * STEP).reduce((sum, tile) => sum + tile.access.length, 0)));

const values = {};                                           // ticket mode -> place -> minutes of every tile and hour
for (const ticketMode of ["all", "deutschlandticket"]) {
  const started = performance.now(), { host, description } = await prepare(kind, ticketMode);
  host.reserveTileRoom(STEP, mostEntries);
  console.log(`${description}; tables loaded in ${((performance.now() - started) / 1000).toFixed(1)} s`);
  values[ticketMode] = {};
  for (const { place } of PLACES) {
    const placeTile = tileNear(POINTS[place]), scanStarted = performance.now();
    for (const tile of tiles) { const seconds = Math.ceil(metres(tile.centre, tiles[placeTile].centre) * 1.33 / (4.8 / 3.6)); tile.directWalkSeconds = seconds < DAY_SECONDS ? seconds : NEVER; }
    host.scan(TO_PLACE, tiles[placeTile].access, true);
    const scanSeconds = (performance.now() - scanStarted) / 1000, minutes = new Uint16Array(tiles.length * 24);
    for (let first = 0; first < tiles.length; first += STEP) minutes.set(host.evaluateTiles(tiles.slice(first, first + STEP), 0), first * 24);
    values[ticketMode][place] = minutes;
    console.log(`  to ${place} (tile ${placeTile}): search ${scanSeconds.toFixed(1)} s, with tiles ${((performance.now() - scanStarted) / 1000).toFixed(1)} s, engine memory ${host.memoryMegabytes().toFixed(0)} MB`);
  }
}

let failed = false;
const fail = (text) => { failed = true; console.log("  FAILED: " + text); };
for (const { place, far, local } of PLACES) {
  const all = values.all[place], ticket = values.deutschlandticket[place];
  let smaller = 0, larger = 0, lost = 0, without = 0, largestRise = 0;
  for (let index = 0; index < all.length; index++) {
    if (ticket[index] < all[index]) smaller++;
    else if (ticket[index] > all[index]) { larger++; if (ticket[index] >= NO_CONNECTION) lost++; else largestRise = Math.max(largestRise, ticket[index] - all[index]); }
    if (all[index] >= NO_CONNECTION) without++;
  }
  console.log(`to ${place}: ${tiles.length} tiles x 24 hours = ${all.length} values; with D-Ticket only ${smaller} are smaller, ${larger} larger (${(larger / all.length * 100).toFixed(1)}%), ` +
    `${all.length - smaller - larger} the same; largest rise ${largestRise} min; ${lost} lose their connection (${without} have none either way)`);
  if (smaller) fail(`${smaller} values are smaller with D-Ticket only`);
  const farTile = tileNear(POINTS[far]), localTile = tileNear(POINTS[local]);
  const farAll = all[farTile * 24 + 8], farTicket = ticket[farTile * 24 + 8];
  console.log(`  ${far} tile -> ${place} tile, leaving 8-9 h: all connections ${farAll} min, D-Ticket only ${farTicket} min`);
  if (!(farTicket >= farAll + 60 && farTicket < NO_CONNECTION)) fail("the far pair is not clearly slower, or has lost its connection");
  const localAll = [...all.subarray(localTile * 24, localTile * 24 + 24)], localTicket = [...ticket.subarray(localTile * 24, localTile * 24 + 24)];
  console.log(`  ${local} tile -> ${place} tile, leaving 8-9 h: all connections ${localAll[8]} min, D-Ticket only ${localTicket[8]} min; all 24 hours the same: ${localAll.join() === localTicket.join()}`);
  if (localAll.join() !== localTicket.join()) fail("the local pair changed");
}
console.log(failed ? "FAILED" : "PASSED: D-Ticket only is never faster, the far pairs are clearly slower and still connected, the local pairs are unchanged");
process.exit(failed ? 1 : 0);
