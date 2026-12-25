// The goals for "minutes by public transport to the nearest city": per band of city sizes (settings.townSizes.bands) the tiles in the inner part of every city of that size.
//     node --max-old-space-size=4000 prototype/city_goals.mjs <region folder> <folder for the lists>          after all_towns.py and build_regions.mjs
// Inner part: 0.4 of the radius of the city's circle (townareas.js), at least its nearest tile. A town grown together with a larger city is no goal of its own: it counts as that city,
// as in the filter "Size of town or city". Written are goals-<band>.txt, one H3 id per line: ids, not tile numbers, which change with every new set of tiles.
import fs from "node:fs"; import { createRequire } from "node:module"; import path from "node:path"; import zlib from "node:zlib";
import { townSizes } from "../web/settings.js";
const [, , folder, out] = process.argv, h3 = createRequire(import.meta.url)("../docs/vendor/h3-js.umd.js"), INNER = 0.4, KILOMETRES = 111.2, read = (name) => JSON.parse(fs.readFileSync(new URL("../web/" + name, import.meta.url)));
const areas = read("townareas.json"), index = JSON.parse(fs.readFileSync(path.join(folder, "index.json"))), { steps, bands } = townSizes, joined = new Set(areas.joined.filter((_, at) => at % 2 === 0));
const cities = [], fields = new Map(), ROWS = 10, COLUMNS = 6, fieldOf = (latitude, longitude) => Math.floor((latitude + 90) * ROWS) * 10000 + Math.floor((longitude + 180) * COLUMNS); let north = 0, east = 0;
areas.radii.forEach((radius, at) => {
  north += areas.steps[2 * at]; east += areas.steps[2 * at + 1]; if (at >= areas.sizes.length || joined.has(at) || !areas.sizes[at]) return;
  const band = bands.findLastIndex((from) => steps[areas.sizes[at] - 1] >= from); if (band < 0) return;
  const city = { band, north: north / 1000, east: east / 1000, wide: KILOMETRES * Math.cos(north / 1000 * Math.PI / 180), reach: radius / 10 * INNER, nearest: "", least: 3, goals: 0 }, around = Math.max(city.reach, city.least); cities.push(city);
  for (let row = Math.floor((city.north - around / KILOMETRES + 90) * ROWS); row <= Math.floor((city.north + around / KILOMETRES + 90) * ROWS); row++) for (let column = Math.floor((city.east - around / city.wide + 180) * COLUMNS); column <= Math.floor((city.east + around / city.wide + 180) * COLUMNS); column++) { const field = row * 10000 + column; if (!fields.has(field)) fields.set(field, []); fields.get(field).push(city); }
});
// The tiles of all regions, as in residents_around.mjs.
const lists = bands.map(() => new Set()), files = new Map(); let count = 0;
const streamOf = (file, name) => {
  if (!files.has(file)) { files.clear(); files.set(file, fs.readFileSync(path.join(folder, file))); } const bytes = files.get(file); if (bytes.toString("latin1", 0, 8) !== "GTTDATA1") throw new Error(file + " is not in the expected format");
  for (let entry = 0; entry < bytes.readUInt32LE(12); entry++) { const at = 64 + 40 * entry; if (bytes.toString("latin1", at, at + 24).replace(/\0.*/s, "") === name) { const from = bytes.readUInt32LE(at + 32); return zlib.inflateSync(bytes.subarray(from, from + bytes.readUInt32LE(at + 36))); } }
  throw new Error(file + " lacks the stream " + name);
};
index.regions.forEach((region, number) => {
  if (!region.tiles) return; const bytes = streamOf(region.shape || index.shapes, String(number)), length = bytes.length / 4, high = parseInt(region.cell.slice(0, 7), 16); let position = 0;
  for (let tile = 0; tile < length; tile++) {
    position += bytes[length + tile] | bytes[2 * length + tile] << 8 | bytes[3 * length + tile] << 16; const resolution = 8 + (bytes[tile] & 1); count++;
    const parts = [(((position & 0x3FFF) << 18) | 0x3FFFF | (resolution < 9 ? 7 << 18 : 0)) >>> 0, ((high & 0x000FFFF0) | 0x08000000 | (resolution << 20) | (position >>> 14)) >>> 0], [latitude, longitude] = h3.cellToLatLng(parts); let id = "";
    for (const city of fields.get(fieldOf(latitude, longitude)) || []) {
      const away = Math.hypot((latitude - city.north) * KILOMETRES, (longitude - city.east) * city.wide); if (away > city.reach && away >= city.least) continue;
      id ||= h3.splitLongToH3Index(...parts); if (away < city.least) { city.least = away; city.nearest = id; } if (away <= city.reach) { lists[city.band].add(id); city.goals++; }
    }
  }
});
let without = 0; for (const city of cities) if (!city.goals) { if (city.nearest) lists[city.band].add(city.nearest); else without++; }
fs.mkdirSync(out, { recursive: true }); lists.forEach((list, band) => { fs.writeFileSync(path.join(out, `goals-${bands[band]}.txt`), [...list].join("\n") + "\n"); console.log(`from ${bands[band]} people: ${cities.filter((city) => city.band === band).length} cities, ${list.size} goal tiles`); });
console.log(`${count} tiles, ${without} cities without a tile within 3 km`);
