// Writes the files with which an additional set (such as Paris and Lyon) joins the region map: web/regionsets.js says what they hold.
//     node --max-old-space-size=9000 prototype/build_set_regions.mjs <site folder> <folder of build_regions.mjs> <target folder> <key of the set>
// The general region files are only read, never changed: nothing of a set may stand in them.
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url"; import { createHash } from "node:crypto";

const [site, general, target] = process.argv.slice(2, 5).map((one) => path.resolve(one)), key = process.argv[5], web = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "web");
fs.mkdirSync(target, { recursive: true });
const h3 = globalThis.h3 = createRequire(import.meta.url)(path.join(site, "vendor/h3-js.umd.js"));
globalThis.location = { href: "http://localhost/" };
globalThis.fetch = async (address) => { const text = String(address), file = path.isAbsolute(text) ? text : path.join(site, text.startsWith("file:") ? path.relative(web, fileURLToPath(text)) : text); return new Response(fs.readFileSync(file)); };
const { loadTiles, addCountryTiles } = await import(path.join(web, "tiles.js")), countriesModule = await import(path.join(web, "countries.js")), { fetchDataFile, readContainerDirectory, unpackStream } = await import(path.join(web, "data.js"));

const index = JSON.parse(fs.readFileSync(path.join(general, "index.json"))), manifest = JSON.parse(fs.readFileSync(path.join(site, "manifest.json"))), countryIndex = await countriesModule.loadCountryIndex(manifest);
for (const set of countryIndex.sets) if (set.key !== key) countryIndex.setsLeftOut.add(set.key);
const countries = countriesModule.describeCountries(countryIndex, Object.keys(countryIndex.countries), manifest, true), [set] = countries.sets; if (!set) throw new Error("The site has no set " + key);
const canonical = await countriesModule.loadCanonicalStations(countries), tiles = await addCountryTiles(await loadTiles(manifest, () => {}, "mixed"), countries, canonical, () => {});
if (tiles.count !== index.tiles) throw new Error("The region files were made from another site");

// The set's stops, sorted by cell. A stop keeps its own number everywhere: a set has no stop in common with a country.
const stops = readContainerDirectory(await fetchDataFile(set.stations.file)), latitudes = await unpackStream(stops, "latitude_e7"), longitudes = await unpackStream(stops, "longitude_e7");
for (let stop = 0; stop < set.stationCount; stop++) if (canonical[set.offset + stop] !== set.offset + stop) throw new Error("A stop of the set stands under another number");
const cellOfStop = Array.from({ length: set.stationCount }, (_, stop) => h3.latLngToCell(latitudes[stop] / 1e7, longitudes[stop] / 1e7, 3)), cells = [...new Set(cellOfStop)].sort();
const order = Int32Array.from({ length: set.stationCount }, (_, stop) => stop).sort((one, other) => (cellOfStop[one] < cellOfStop[other] ? -1 : cellOfStop[one] > cellOfStop[other] ? 1 : one - other)), rowOf = new Int32Array(set.stationCount);
order.forEach((stop, row) => { rowOf[stop] = row; });

// Which tile of the general files a tile is: region, class and place in the class, read from those files themselves.
const shapes = readContainerDirectory(new Uint8Array(fs.readFileSync(path.join(general, index.shapes || "shapes.bin"))).buffer), shapeOfRegion = new Map(), numberOfCell = new Map(index.regions.map((region, number) => [region.cell.slice(0, 7), number]));
async function shapeOf(number) {
  if (shapeOfRegion.has(number)) return shapeOfRegion.get(number);
  const bytes = await unpackStream(shapes, String(number)), count = bytes.length / 4, places = new Map(), next = { a: 0, b: 0, c: 0 }; let position = 0, last7 = -1, last8 = -1;
  for (let tile = 0; tile < count; tile++) { position += bytes[count + tile] | bytes[2 * count + tile] << 8 | bytes[3 * count + tile] << 16; const name = position >>> 6 !== last7 ? "a" : position >>> 3 !== last8 ? "b" : "c"; last7 = position >>> 6; last8 = position >>> 3; places.set(position, { name, at: next[name]++, isSmall: bytes[tile] & 1 }); }
  shapeOfRegion.set(number, places); return places;
}
const cellHead = (high) => ((0x08300000 | (high & 0xFFFF0) | 0xF) >>> 0).toString(16), walks = new Map(); let entries = 0, tilesWithWalks = 0;
for (let tile = 0; tile < tiles.count; tile++) {
  const own = []; for (let entry = tiles.accessOffsets[tile]; entry < tiles.accessOffsets[tile + 1]; entry++) if (tiles.accessStations[entry] >= set.offset) own.push([rowOf[tiles.accessStations[entry] - set.offset], tiles.accessSeconds[entry]]);
  if (!own.length) continue;
  const number = numberOfCell.get(cellHead(tiles.high[tile])), position = Math.floor(((tiles.high[tile] & 0xF) * 4294967296 + tiles.low[tile]) / 262144), found = (await shapeOf(number)).get(position);
  if (!found || found.isSmall !== ((tiles.high[tile] >>> 20 & 0xF) === 9 ? 1 : 0)) throw new Error("A tile is missing in the region files");
  if (own.length > 255) throw new Error("More than 255 stops at one tile");
  if (!walks.has(number)) walks.set(number, { a: [], b: [], c: [] });
  walks.get(number)[found.name].push([found.at, own]); entries += own.length; tilesWithWalks++;
}

const planes = (values, bytes) => { const out = Buffer.alloc(values.length * bytes); for (let plane = 0; plane < bytes; plane++) for (let at = 0; at < values.length; at++) out[plane * values.length + at] = values[at] >>> 8 * plane & 255; return out; };
function blockOf(list) {
  list.sort((one, other) => one[0] - other[0]); const flat = list.flatMap((one) => one[1]);
  return Buffer.concat([planes([list.length, flat.length], 4), planes(list.map(([at], place) => at - (place ? list[place - 1][0] : 0)), 3), planes(list.map((one) => one[1].length), 1), planes(flat.map((one) => one[0]), 3), planes(flat.map((one) => one[1]), 3)]);
}
// The container layout of web/data.js, as in build_regions.mjs. The name carries the content.
const written = [];
function writeFile(name, streams) {
  const names = Object.keys(streams), blobs = [], directory = []; let offset = 64 + 40 * names.length;
  for (const one of names) {
    const raw = streams[one], stored = zlib.deflateSync(raw, { level: 9 }), entry = Buffer.alloc(40), padding = (8 - offset % 8) % 8;
    offset += padding; entry.write(one, 0, "latin1"); entry.writeUInt8(1, 24); entry.writeUInt32LE(raw.length, 28); entry.writeUInt32LE(offset, 32); entry.writeUInt32LE(stored.length, 36); directory.push(entry); blobs.push(Buffer.alloc(padding), stored); offset += stored.length;
  }
  const header = Buffer.alloc(64); header.write("GTTDATA1", 0, "latin1"); header.writeUInt32LE(64 + 40 * names.length, 8); header.writeUInt32LE(names.length, 12); header.writeUInt32LE(1, 16); header.write("tile regions", 20, "latin1");
  const all = Buffer.concat([header, ...directory, ...blobs]), file = `set-${key}-${name}.${createHash("sha256").update(all).digest("hex").slice(0, 10)}.bin`; fs.writeFileSync(path.join(target, file), all); written.push([file, all.length]); return file;
}
const coarse = {}, result = { key, general: index.mark, version: countryIndex.sets.find((one) => one.key === key).version, mark: "", mostTakenOff: 0, coarse: "", order: "", regions: cells.map((cell) => ({ cell, stations: cellOfStop.filter((one) => one === cell).length })), walks: {} };
const firstRow = []; { let row = 0; for (const { stations } of result.regions) { firstRow.push(row); row += stations; } }
const partOfRow = (row) => { let part = firstRow.length - 1; while (firstRow[part] > row) part--; return part; };
for (const [number, lists] of [...walks].sort((one, other) => one[0] - other[0])) {
  const { cell } = index.regions[number], classes = Object.keys(lists).filter((name) => lists[name].length), needs = [...new Set(classes.flatMap((name) => lists[name].flatMap(([, own]) => own.map(([row]) => partOfRow(row)))))].sort((one, other) => one - other);
  if (lists.a.length) coarse[cell] = blockOf(lists.a);
  const finer = classes.filter((name) => name !== "a");
  result.walks[cell] = { file: finer.length ? writeFile(cell.slice(0, 7), Object.fromEntries(finer.map((name) => [name, blockOf(lists[name])]))) : "", needs, classes };
}
result.coarse = writeFile("a", coarse); result.order = writeFile("order", { order: planes(order, 3) });
const changes = await countriesModule.loadJoinedChangeTimes(countries, manifest.stations.file.file, canonical);
for (let row = 0; row < changes.rows.length; row += 4) for (let mode = 0; mode < 3; mode++) result.mostTakenOff = Math.max(result.mostTakenOff, changes.rows[row + mode] + (mode === 2 ? changes.rows[row + 3] : 0));
result.mark = createHash("sha256").update(JSON.stringify(result)).digest("hex").slice(0, 16);
fs.writeFileSync(path.join(target, `set-${key}.json`), JSON.stringify(result));
console.log(`${key}: ${set.stationCount} stops in ${cells.length} cells, walks from ${tilesWithWalks} tiles in ${walks.size} regions, ${entries} entries, ${written.length} files, ${(written.reduce((sum, one) => sum + one[1], 0) / 1e6).toFixed(1)} MB`);
