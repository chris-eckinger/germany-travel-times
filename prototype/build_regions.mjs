// Prototype: writes the tiles of all countries as region files that follow no border.
//     node --max-old-space-size=6000 prototype/build_regions.mjs <site folder> <target folder>
// A region is an H3 cell of resolution 3 (about 12,400 square kilometres). Its tiles stand in tree order and fall into three classes:
//   a: the first tile in every cell of resolution 7, b: the first in every other cell of resolution 8, c: the rest.
// a alone is a picture of the region for small zooms, a and b together one for middle zooms, all three are all tiles.
// Written: index.json; shapes.bin (which tiles there are, one stream per region); a-*.bin (one per H3 cell of resolution 1, a stream
// per region), b-*.bin and c-*.bin (one per region). A stream holds, byte plane by byte plane: residents, number of entries, stations, seconds.
// Stations get new numbers, sorted by region, so that the stations of a region are one unbroken range. stations-map.bin translates them
// to the numbers of today's page; it exists only because the prototype still searches with today's timetables.
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url"; import { createHash } from "node:crypto";

const site = path.resolve(process.argv[2]), target = path.resolve(process.argv[3]), web = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "web");
fs.mkdirSync(target, { recursive: true });
const h3 = globalThis.h3 = createRequire(import.meta.url)(path.join(site, "vendor/h3-js.umd.js"));
globalThis.location = { href: "http://localhost/" };
globalThis.fetch = async (address) => { const text = String(address), file = path.join(site, text.startsWith("file:") ? path.relative(web, fileURLToPath(text)) : text); return new Response(fs.readFileSync(file)); };
const { loadTiles, addCountryTiles } = await import(path.join(web, "tiles.js")), countriesModule = await import(path.join(web, "countries.js")), { fetchDataFile, readContainerDirectory, unpackStream } = await import(path.join(web, "data.js"));

const manifest = JSON.parse(fs.readFileSync(path.join(site, "manifest.json"))), countryIndex = await countriesModule.loadCountryIndex(manifest);
countryIndex.sets = [];                           // additional sets have files of their own (build_set_regions.mjs); nothing of them may stand here
const countries = countriesModule.describeCountries(countryIndex, Object.keys(countryIndex.countries), manifest, true), canonical = await countriesModule.loadCanonicalStations(countries);
const tiles = await addCountryTiles(await loadTiles(manifest, () => {}, "mixed"), countries, canonical, () => {});
console.log(`${tiles.count} tiles, ${tiles.accessStations.length} entries`);

// The stations, sorted by region. Only those that stand for themselves (canonical) get a number.
const stationRegion = new Map(), regionOfTile = (tile) => (tiles.high[tile] >>> 4) & 0xFFFF;                     // base cell and three digits
const cellOfRegion = (region) => { const high = ((0x08300000 | (region << 4) | 0xF) >>> 0), text = high.toString(16) + "ffffffff"; return text; };
for (const { file, offset, count } of [{ file: manifest.stations.file.file, offset: 0, count: manifest.stations.count }, ...countries.parts.map((part) => ({ file: part.stations.file, offset: part.offset, count: part.stationCount }))]) {
  const container = readContainerDirectory(await fetchDataFile(file)), latitudes = await unpackStream(container, "latitude_e7"), longitudes = await unpackStream(container, "longitude_e7");
  for (let station = 0; station < count; station++) if (canonical[offset + station] === offset + station) { const cell = h3.latLngToCell(latitudes[station] / 1e7, longitudes[station] / 1e7, 3); stationRegion.set(offset + station, (parseInt(cell.slice(0, 7), 16) >>> 4) & 0xFFFF); }
}
const tilesOfRegion = new Map();
for (let tile = 0; tile < tiles.count; tile++) { const region = regionOfTile(tile); if (!tilesOfRegion.has(region)) tilesOfRegion.set(region, []); tilesOfRegion.get(region).push(tile); }
const regions = [...new Set([...tilesOfRegion.keys(), ...stationRegion.values()])].sort((one, other) => one - other), indexOfRegion = new Map(regions.map((region, index) => [region, index]));
const stationsInOrder = Int32Array.from([...stationRegion.entries()].sort((one, other) => one[1] - other[1] || one[0] - other[0]), (entry) => entry[0]);
const newNumber = new Int32Array(countries.stationCount).fill(-1), firstStation = new Int32Array(regions.length + 1);
stationsInOrder.forEach((station, number) => { newNumber[station] = number; firstStation[indexOfRegion.get(stationRegion.get(station)) + 1]++; });
for (let region = 0; region < regions.length; region++) firstStation[region + 1] += firstStation[region];
const regionOfStation = new Uint16Array(stationsInOrder.length);
for (let region = 0; region < regions.length; region++) regionOfStation.fill(region, firstStation[region], firstStation[region + 1]);

// Files in the container layout of web/data.js, with raw streams compressed one by one.
function writeContainer(file, streams) {
  const names = Object.keys(streams), blobs = [], directory = [];
  let offset = 64 + 40 * names.length;
  for (const name of names) {
    const raw = streams[name], stored = zlib.deflateSync(raw, { level: 9 }), entry = Buffer.alloc(40), padding = (8 - offset % 8) % 8;
    offset += padding; entry.write(name, 0, "latin1"); entry.writeUInt8(1, 24); entry.writeUInt8(0, 25); entry.writeUInt32LE(raw.length, 28); entry.writeUInt32LE(offset, 32); entry.writeUInt32LE(stored.length, 36);
    directory.push(entry); blobs.push(Buffer.alloc(padding), stored); offset += stored.length;
  }
  const header = Buffer.alloc(64); header.write("GTTDATA1", 0, "latin1"); header.writeUInt32LE(64 + 40 * names.length, 8); header.writeUInt32LE(names.length, 12); header.writeUInt32LE(1, 16); header.write("tile regions", 20, "latin1");
  fs.writeFileSync(path.join(target, file), Buffer.concat([header, ...directory, ...blobs]));
  return offset;
}
const planes = (values, bytes) => { const out = Buffer.alloc(values.length * bytes); for (let plane = 0; plane < bytes; plane++) for (let at = 0; at < values.length; at++) out[plane * values.length + at] = (values[at] >>> (8 * plane)) & 255; return out; };
const zigzag = (value) => ((value << 1) ^ (value >> 31)) >>> 0;
const positionWithin = (tile) => { const digits = Math.floor(((tiles.high[tile] & 0xF) * 4294967296 + tiles.low[tile]) / 262144); return digits; };   // 18 bits: digits 4 to 9
const isSmall = (tile) => ((tiles.high[tile] >>> 20) & 0xF) === 9;

// In a stream a station goes by its place in its own region, plus 2^17 for each region before that one in needs (numbersByRegion in index.json; web/tileworker.js
// reads it). So a stop added in one region leaves the files of all regions as they are that do not walk there.
function numberFor(station, needs) { const region = regionOfStation[station], within = station - firstStation[region]; if (within >= 1 << 17) throw new Error("a region has too many stations"); return (needs.indexOf(region) << 17) + within; }
function needsOf(list) { const found = new Set(); for (const tile of list) for (let entry = tiles.accessOffsets[tile]; entry < tiles.accessOffsets[tile + 1]; entry++) found.add(regionOfStation[newNumber[tiles.accessStations[entry]]]); return [...found].sort((one, other) => one - other); }
function blockOf(list, needs) {
  const residents = [], counts = [], codes = [], added = [], seconds = [], recent = [];
  let lastAdded = 0;
  for (const tile of list) {
    residents.push(tiles.population[tile]); counts.push(tiles.accessOffsets[tile + 1] - tiles.accessOffsets[tile]);
    let before = 0;
    for (let entry = tiles.accessOffsets[tile]; entry < tiles.accessOffsets[tile + 1]; entry++) {
      const station = numberFor(newNumber[tiles.accessStations[entry]], needs), at = recent.indexOf(station);
      if (at >= 0) { codes.push(at); recent.splice(at, 1); } else { codes.push(255); added.push(zigzag(station - lastAdded)); lastAdded = station; }
      recent.unshift(station); if (recent.length > 250) recent.pop();
      seconds.push(zigzag(tiles.accessSeconds[entry] - before)); before = tiles.accessSeconds[entry];
    }
  }
  return Buffer.concat([planes([list.length, codes.length, added.length], 4), planes(residents, 3), planes(counts, 1), planes(codes, 1), planes(added, 3), planes(seconds, 3)]);
}
const shapes = {}, coarseFiles = {}, index = { regions: [], stations: stationsInOrder.length, tiles: tiles.count, mostTakenOff: 0, numbersByRegion: true, shapes: "shapes.bin", stationsMap: "" }, order = new Int32Array(tiles.count), bytes = { shapes: 0, a: 0, b: 0, c: 0 };
let firstTile = 0;
for (const [number, region] of regions.entries()) {
  const list = (tilesOfRegion.get(region) || []).sort((one, other) => positionWithin(one) - positionWithin(other)), cell = cellOfRegion(region), needs = needsOf(list), classes = { a: [], b: [], c: [] };
  let last7 = -1, last8 = -1, before = 0;
  const kinds = [], steps = [];
  for (const tile of list) {
    const position = positionWithin(tile), of7 = position >>> 6, of8 = position >>> 3;
    classes[of7 !== last7 ? "a" : of8 !== last8 ? "b" : "c"].push(tile); last7 = of7; last8 = of8;
    kinds.push((isSmall(tile) ? 1 : 0) | (tile < tiles.homeCount ? 2 : 0)); steps.push(position - before); before = position;
  }
  order.set(list, firstTile);
  const entry = { cell, tiles: list.length, firstTile, firstStation: firstStation[number], stations: firstStation[number + 1] - firstStation[number], a: "", b: "", c: "", needs: [] };
  if (list.length) {
    shapes[number] = Buffer.concat([planes(kinds, 1), planes(steps, 3)]);
    const of1 = h3.cellToParent(cell, 1).slice(0, 6), coarse = coarseFiles[of1] || (coarseFiles[of1] = {});
    coarse[number] = blockOf(classes.a, needs); entry.a = `a-${of1}.bin`;
    for (const name of ["b", "c"]) if (classes[name].length) { entry[name] = `${name}-${cell.slice(0, 7)}.bin`; bytes[name] += writeContainer(entry[name], { block: blockOf(classes[name], needs) }); }
  }
  entry.needs = needs; firstTile += list.length; index.regions.push(entry);
}
for (const [name, streams] of Object.entries(coarseFiles)) bytes.a += writeContainer(`a-${name}.bin`, streams);
bytes.shapes = writeContainer("shapes.bin", shapes);
const changes = await countriesModule.loadJoinedChangeTimes(countries, manifest.stations.file.file, canonical);
for (let row = 0; row < changes.rows.length; row += 4) for (let mode = 0; mode < 3; mode++) index.mostTakenOff = Math.max(index.mostTakenOff, changes.rows[row + mode] + (mode === 2 ? changes.rows[row + 3] : 0));
// Names this state of the files: whatever is kept in a browser or prepared for these regions belongs to exactly one mark.
const names = fs.readdirSync(target).filter((name) => /^(shapes|[abc]-.*)\.bin$/.test(name)).sort(), hash = createHash("sha256").update(JSON.stringify(index)).update(new Uint8Array(stationsInOrder.buffer));
for (const name of names) hash.update(name).update(fs.readFileSync(path.join(target, name)));
index.mark = hash.digest("hex").slice(0, 16);
const steps = new Uint8Array(4 * stationsInOrder.length);                                                  // read by numbersOfSteps in web/data.js
for (let at = 0; at < stationsInOrder.length; at++) { const step = stationsInOrder[at] - (at ? stationsInOrder[at - 1] : 0), folded = step << 1 ^ step >> 31; for (let byte = 0; byte < 4; byte++) steps[byte * stationsInOrder.length + at] = folded >>> 8 * byte; }
fs.writeFileSync(path.join(target, "stations-map.bin"), zlib.deflateSync(steps, { level: 9 }));
// Every file is named after its content: a browser that has it from an earlier version does not load it again. index.json names the current ones.
const named = (file) => { const name = file.replace(/\.bin$/, "." + createHash("sha256").update(fs.readFileSync(path.join(target, file))).digest("hex").slice(0, 10) + ".bin"); fs.renameSync(path.join(target, file), path.join(target, name)); return name; }, newNames = new Map();
for (const file of [...names, "stations-map.bin"]) newNames.set(file, named(file));
index.shapes = newNames.get("shapes.bin"); index.stationsMap = newNames.get("stations-map.bin"); for (const region of index.regions) for (const name of ["a", "b", "c"]) if (region[name]) region[name] = newNames.get(region[name]);
fs.writeFileSync(path.join(target, "index.json"), JSON.stringify(index));
if (process.argv[4]) fs.writeFileSync(process.argv[4], new Uint8Array(order.buffer));                       // for the comparison: the page's number of every tile
console.log(`${regions.length} regions, ${Object.keys(coarseFiles).length} files of class a; megabytes: ` + Object.entries(bytes).map(([name, size]) => `${name} ${(size / 1e6).toFixed(1)}`).join(", "));
