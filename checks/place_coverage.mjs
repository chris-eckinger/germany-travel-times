// Not a check by itself: one place, direction "to the place", for each kind of day the 24 hourly values of every tile
// of Germany by the exact rule, as the site computes them. Used to count tiles without any connection.
// Usage: node --max-old-space-size=6000 checks/place_coverage.mjs <walking folder, e.g. data/walking/germany> <latitude> <longitude> <output prefix>
// Writes <output prefix>-<kind>.u16 (tiles x 24 minutes, 1440 = no usable connection) and prints the place's tile number.
// Count with: python3 -I checks/place_coverage_count.py <output prefix>
import fs from "node:fs";
import path from "node:path";
import { TO_PLACE, NEVER, DAY_SECONDS } from "./engine_host.mjs";
import { prepare, readContainer } from "./real_data.mjs";

const [folder, latitudeText, longitudeText, prefix] = process.argv.slice(2);
const place = [Number(latitudeText), Number(longitudeText)], manifest = JSON.parse(fs.readFileSync(path.join(folder, "manifest.json"), "utf8"));
const parts = manifest.tile_parts.map((part) => readContainer(path.join(folder, part.native.file)).streams);
const metres = (a, b) => { const r = Math.PI / 180, h = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2; return 2 * 6371008.8 * Math.asin(Math.sqrt(h)); };
const tiles = [];
for (const s of parts) for (let tile = 0; tile < s.latitude_e7.length; tile++) {
  const access = []; for (let e = s.access_offsets[tile]; e < s.access_offsets[tile + 1]; e++) access.push([s.access_stations[e], s.access_seconds[e]]);
  tiles.push({ centre: [s.latitude_e7[tile] / 1e7, s.longitude_e7[tile] / 1e7], access });
}
let placeTile = 0, best = Infinity;
tiles.forEach((tile, index) => { const d = metres(tile.centre, place); if (d < best) { best = d; placeTile = index; } });
console.log("place tile", placeTile, "centre", tiles[placeTile].centre, "access entries", tiles[placeTile].access.length);
for (const tile of tiles) { const seconds = Math.ceil(metres(tile.centre, tiles[placeTile].centre) * 1.33 / (4.8 / 3.6)); tile.directWalkSeconds = seconds < DAY_SECONDS ? seconds : NEVER; }
for (const kind of ["weekday", "friday", "saturday", "sunday"]) {
  const { host } = await prepare(kind), STEP = 20000, minutes = new Uint16Array(tiles.length * 24);
  host.reserveTileRoom(STEP, Math.max(...Array.from({ length: Math.ceil(tiles.length / STEP) }, (_, i) => tiles.slice(i * STEP, (i + 1) * STEP).reduce((sum, tile) => sum + tile.access.length, 0))));
  host.scan(TO_PLACE, tiles[placeTile].access, true);
  for (let first = 0; first < tiles.length; first += STEP) minutes.set(host.evaluateTiles(tiles.slice(first, first + STEP), 0), first * 24);
  fs.writeFileSync(`${prefix}-${kind}.u16`, Buffer.from(minutes.buffer));
  console.log(kind, "written");
}
