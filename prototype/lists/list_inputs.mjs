// Ready-made lists of the joined page, step 1: what list_sums.c needs beside the timetables.
//   node list_inputs.mjs <site folder> <folder of dump.mjs> <folder of build_regions.mjs> <target folder> [lists.json]
// order.u4      the tiles in the order of the tile regions (prototype/build_regions.mjs): region, class a, b, c, H3 id
// blocks.u4     per region and class: number of the region in index.json, class (0 to 2), first tile, number of tiles
// station_order.i4, station_points.u2   per station in the order of the regions: the page's number; how far east and north, in 100 metres (all east, then all north)
// places.txt    per place: tile, number of tiles within a day's walk; lists.json: the lists with positions in places.txt and weights
// all/ and deutschlandticket/   the walks between tiles and stations: access_offsets.u4, access_stations.i4, access_seconds.i4. With the D-Ticket, tiles abroad
//               have more of them, to the nearest stations the ticket covers; the page's own addTicketLists() appends them
// walk-<n>.u4   the tiles within a day's walk of place n: tile, seconds; by the page's own directwalk.js
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import { createRequire } from "node:module"; import { pathToFileURL } from "node:url";
const [site, dump, regionFolder, target, listsFile = path.join(site, "lists.json")] = process.argv.slice(2).map((one) => path.resolve(one));
const h3 = createRequire(import.meta.url)(path.join(site, "vendor/h3-js.umd.js")), { gapsAround, walkFrom } = await import(path.join(site, "directwalk.js"));
const read = (name, type) => { const bytes = fs.readFileSync(path.join(dump, name)); return new type(bytes.buffer, bytes.byteOffset, bytes.byteLength / type.BYTES_PER_ELEMENT); }, save = (name, array) => fs.writeFileSync(path.join(target, name), new Uint8Array(array.buffer, array.byteOffset, array.byteLength));
fs.mkdirSync(target, { recursive: true });
const high = read("tile_high.Uint32Array", Uint32Array), low = read("tile_low.Uint32Array", Uint32Array), latitudeE7 = read("tile_latitudeE7.Int32Array", Int32Array), longitudeE7 = read("tile_longitudeE7.Int32Array", Int32Array), count = high.length;
const homeCount = JSON.parse(fs.readFileSync(path.join(dump, "meta.json"))).homeTiles, isSmall = Uint8Array.from(high, (one) => ((one >>> 20) & 15) === 9 ? 1 : 0);
if (!homeCount) throw new Error("meta.json lacks homeTiles, the number of German tiles");
// Region (16 bits) and position in it (18 bits) as one number; sorted, then parted into classes.
const keys = new Float64Array(count); for (let tile = 0; tile < count; tile++) keys[tile] = (((high[tile] >>> 4) & 0xFFFF) * 2 ** 18 + (((high[tile] & 15) << 14) | (low[tile] >>> 18))) * 2 ** 18 + 0;
const tileOf = new Map(), sorted = new Uint32Array(count).map((_, tile) => tile).sort((one, other) => keys[one] - keys[other]), order = new Uint32Array(count), blocks = [];
let filled = 0;
const index = JSON.parse(fs.readFileSync(path.join(regionFolder, "index.json"))); if (index.tiles !== count) throw new Error("the regions were made of other tiles");
for (let first = 0, end = 0, number = 0; number < index.regions.length; number++, first = end) {
  const region = (parseInt(index.regions[number].cell.slice(0, 7), 16) >>> 4) & 0xFFFF, parts = [[], [], []]; let last7 = -1, last8 = -1;
  for (end = first; end < count && ((high[sorted[end]] >>> 4) & 0xFFFF) === region; end++) { const tile = sorted[end], position = ((high[tile] & 15) << 14) | (low[tile] >>> 18); parts[position >>> 6 !== last7 ? 0 : position >>> 3 !== last8 ? 1 : 2].push(tile); last7 = position >>> 6; last8 = position >>> 3; }
  parts.forEach((part, name) => { blocks.push(number, name, filled, part.length); order.set(part, filled); filled += part.length; });
  if (end - first !== index.regions[number].tiles) throw new Error("the regions were made of other tiles");
}
// Plain numbers, or, since they are packed, the steps from one to the next (zigzag, the four bytes apart).
function stationNumbers(bytes) {
  if (bytes.length === 4 * index.stations) return new Int32Array(Uint8Array.from(bytes).buffer);
  const planes = zlib.inflateSync(bytes), size = planes.length / 4, numbers = new Int32Array(size); if (size !== index.stations) throw new Error("stations-map.bin has another format");
  for (let at = 0, last = 0; at < size; at++) { const step = planes[at] | planes[size + at] << 8 | planes[2 * size + at] << 16 | planes[3 * size + at] << 24; numbers[at] = last += ((step >>> 1) ^ -(step & 1)); }
  return numbers;
}
let outside = 0; const today = stationNumbers(fs.readFileSync(path.join(regionFolder, "stations-map.bin"))), latitude = read("lat.f8", Float64Array), longitude = read("lon.f8", Float64Array), points = new Uint16Array(2 * today.length);
today.forEach((station, number) => { points[number] = Math.round((longitude[station] / 1e7 + 32) * 700); points[today.length + number] = Math.round((latitude[station] / 1e7 - 27) * 1112); if (!(Math.abs(longitude[station] / 1e7 - 14) < 45 && latitude[station] / 1e7 > 28 && latitude[station] / 1e7 < 82)) outside++; });
if (outside > today.length / 1000) throw new Error(`${outside} stations lie outside Europe`);          // a few feeds have stations without a position
save("station_order.i4", Int32Array.from(today)); save("station_points.u2", points);
save("order.u4", order); save("blocks.u4", Uint32Array.from(blocks));
for (let tile = 0; tile < count; tile++) tileOf.set(high[tile] * 2 ** 32 + low[tile], tile);
const find = (latitude, longitude) => { for (const resolution of [9, 8]) { const cell = h3.latLngToCell(latitude, longitude, resolution), tile = tileOf.get(parseInt(cell.slice(0, 7), 16) * 2 ** 32 + parseInt(cell.slice(7), 16)); if (tile !== undefined && isSmall[tile] === (resolution === 9 ? 1 : 0)) return tile; } return -1; };
// The walks, without and with those of the D-Ticket, from the page's own modules.
const walks = { count, homeCount, accessOffsets: read("tile_accessOffsets.Uint32Array", Uint32Array), accessStations: read("tile_accessStations.Int32Array", Int32Array), accessSeconds: Int32Array.from(read("tile_accessSeconds.Uint16Array", Uint16Array)) };
const saveWalks = (name) => { fs.mkdirSync(path.join(target, name), { recursive: true }); save(name + "/access_offsets.u4", walks.accessOffsets); save(name + "/access_stations.i4", walks.accessStations); save(name + "/access_seconds.i4", walks.accessSeconds); return walks.accessStations.length; };
globalThis.location = { href: "http://localhost/" }; globalThis.fetch = async (address) => { const text = String(address instanceof Request ? address.url : address).split("?")[0]; return new Response(fs.readFileSync(text.startsWith("file:") ? new URL(text) : path.join(site, text.replace("http://localhost/", "")))); };
const pageCountries = await import(pathToFileURL(path.join(site, "countries.js"))), manifest = JSON.parse(fs.readFileSync(path.join(site, "manifest.json"))), countryIndex = await pageCountries.loadCountryIndex(manifest), countries = pageCountries.describeCountries(countryIndex, Object.keys(countryIndex.countries), manifest, true);
const usual = saveWalks("all"); await pageCountries.addTicketLists(walks, countries, await pageCountries.loadCanonicalStations(countries)); const withTicket = saveWalks("deutschlandticket");
const numbers = new Map(), lists = JSON.parse(fs.readFileSync(listsFile)).lists.map((list) => {
  const weights = new Map();
  for (const place of list.places) { const tile = find(place.latitude, place.longitude); if (tile < 0) throw new Error(place.name + " lies in no tile"); if (!numbers.has(tile)) numbers.set(tile, numbers.size); weights.set(numbers.get(tile), (weights.get(numbers.get(tile)) || 0) + (place.weight ?? 1)); }
  const homes = [...numbers.keys()], textOf = (tile) => high[tile].toString(16) + low[tile].toString(16).padStart(8, "0");
  return { name: list.name, mark: index.mark, places: [...weights].map(([place, weight]) => ({ place, weight, identifierText: textOf(homes[place]) })) };
});
const tiles = { count, homeCount, latitudeE7, longitudeE7, isSmall }, lines = [];
for (const [tile, number] of numbers) {
  const walk = walkFrom(latitudeE7[tile], longitudeE7[tile], tile >= homeCount, gapsAround(tiles, tile)), found = [];
  for (let other = 0; other < count; other++) { if (Math.abs(latitudeE7[other] - latitudeE7[tile]) > 1.2e7) continue; const seconds = walk(latitudeE7[other], longitudeE7[other], other >= homeCount); if (seconds < 86400) found.push(other, seconds); }
  save(`walk-${number}.u4`, Uint32Array.from(found)); lines.push(`${tile} ${found.length / 2}`);
}
fs.writeFileSync(path.join(target, "places.txt"), lines.join("\n") + "\n"); fs.writeFileSync(path.join(target, "lists.json"), JSON.stringify(lists));
fs.writeFileSync(path.join(target, "lists.txt"), lists.map((list) => [list.places.length, ...list.places.flatMap(({ place, weight }) => [place, weight])].join(" ")).join("\n") + "\n");
console.log(`${count} tiles, ${blocks.length / 12} regions, ${numbers.size} places, ${lists.length} lists, ${usual} walks, with the D-Ticket ${withTicket}`);
