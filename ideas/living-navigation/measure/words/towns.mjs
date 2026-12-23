// Orders the towns of the text for screen readers by the residents in the page's own tiles, within 8 km of each town.
//   node towns.mjs <packed page, e.g. docs/trial> <h3-js.umd.js> <Natural Earth: ne_10m_populated_places_simple.geojson> <towns.json to write>
// Run it in a folder with web/middles.js, web/data.js and web/settings.js and a package.json that says "type": "module".
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm";
import { facesOf, planeOf, middles } from "./middles.js"; import { readContainerDirectory, unpackStream } from "./data.js";
const [page, library, source, target] = process.argv.slice(2), RADIUS = 8, LEAST = 5000, DEGREE = 111.2;
vm.runInThisContext(fs.readFileSync(library, "utf8")); const h3 = globalThis.h3, faces = facesOf(h3);
const folder = path.join(page, fs.readdirSync(page).find((name) => name.startsWith("regions-") && !name.includes("."))), index = JSON.parse(fs.readFileSync(path.join(folder, "index.json")));
const held = new Map(), open = (file) => { if (!held.has(file)) { if (held.size > 40) held.clear(); const bytes = fs.readFileSync(path.join(folder, file)); held.set(file, readContainerDirectory(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length))); } return held.get(file); };
const shapes = open("shapes.bin"), towns = JSON.parse(fs.readFileSync(source)).features.map(({ properties: { name, latitude, longitude } }) => ({ name, latitude, longitude, residents: 0 }));
const cells = new Map(), key = (latitude, longitude) => Math.floor(latitude * 5) + "|" + Math.floor(longitude * 5);
for (const town of towns) for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const cell = key(town.latitude + y / 5, town.longitude + x / 5); if (!cells.has(cell)) cells.set(cell, []); cells.get(cell).push(town); }
let all = 0, tilesRead = 0;
for (let region = 0; region < index.regions.length; region++) {
  const about = index.regions[region]; if (!about.tiles) continue;
  const bytes = await unpackStream(shapes, String(region)), count = bytes.length / 4, high = parseInt(about.cell.slice(0, 7), 16), lists = { a: [], b: [], c: [] }; let position = 0, last7 = -1, last8 = -1;
  for (let tile = 0; tile < count; tile++) { position += bytes[count + tile] | bytes[2 * count + tile] << 8 | bytes[3 * count + tile] << 16; lists[position >>> 6 !== last7 ? "a" : position >>> 3 !== last8 ? "b" : "c"].push([position, bytes[tile] & 1]); last7 = position >>> 6; last8 = position >>> 3; }
  const idOf = (at, resolution = 9) => [(((at & 0x3FFF) << 18) | 0x3FFFF | (resolution < 9 ? 7 << 18 : 0)) >>> 0, ((high & 0x000FFFF0) | 0x08000000 | (resolution << 20) | (at >>> 14)) >>> 0], plane = planeOf(h3, faces, (at) => idOf(at));
  for (const name of ["a", "b", "c"]) {
    if (!about[name]) continue; const list = lists[name], block = await unpackStream(open(about[name]), name === "a" ? String(region) : "block"), length = list.length;
    if ((block[0] | block[3] << 8 | block[6] << 16) !== length) throw new Error("region " + region + name + " does not fit");
    const latitudes = new Int32Array(length), longitudes = new Int32Array(length);
    if (plane) middles(plane, Uint32Array.from(list, ([at, small]) => (small ? at : at & ~7)), latitudes, longitudes); else list.forEach(([at, small], tile) => { const point = h3.cellToLatLng(idOf(at, 8 + small)); latitudes[tile] = point[0] * 1e7; longitudes[tile] = point[1] * 1e7; });
    for (let tile = 0; tile < length; tile++) {
      const residents = block[12 + tile] | block[12 + length + tile] << 8 | block[12 + 2 * length + tile] << 16; tilesRead++; if (!residents) continue; all += residents;
      const latitude = latitudes[tile] / 1e7, longitude = longitudes[tile] / 1e7;
      for (const town of cells.get(key(latitude, longitude)) || []) if (Math.hypot((latitude - town.latitude) * DEGREE, (longitude - town.longitude) * DEGREE * Math.cos(latitude * Math.PI / 180)) <= RADIUS) town.residents += residents;
    }
  }
}
const kept = towns.filter(({ residents }) => residents >= LEAST).sort((one, other) => other.residents - one.residents || (one.name < other.name ? -1 : 1));
fs.writeFileSync(target, '{"source": "Names and places: Natural Earth, populated places 1:10m (public domain). Order: residents in the tiles of this page within ' + RADIUS + ' km", "towns": [\n' + kept.map(({ name, latitude, longitude }) => JSON.stringify([name, +latitude.toFixed(3), +longitude.toFixed(3)])).join(",\n") + "\n]}\n");
console.log(tilesRead, "tiles of", index.tiles, "|", all, "residents |", kept.length, "towns |", kept.slice(0, 60).map(({ name, residents }) => name + " " + Math.round(residents / 1000) + "k").join(", "));
for (const name of ["Hamburg", "Mannheim", "Osnabrück", "Stuttgart", "Passau"]) console.log(name, kept.findIndex((one) => one.name === name) + 1, kept.find((one) => one.name === name)?.residents);
