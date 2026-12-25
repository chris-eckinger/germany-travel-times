// The tiles at the centre of every town (web/alltowns.json) in one small file, for the list of towns: with it the page knows the exact times of all towns without loading
// the tiles of all of Europe. Run after build_regions.mjs, build_set_regions.mjs, residents_around.mjs and near_city_files.mjs, and again whenever alltowns.json changes.
//     node prototype/town_tiles.mjs <region folder> <h3-js as .cjs> web/alltowns.json [folder for the results]
// Also puts "nearby" of the list right: the people within 1 km of the middle of the town's tile, the count the filter "People within 1 km" goes by, so that the list never shows another number.
// Writes towntiles.json, towns.<content>.bin and towns-set-<key>.<content>.bin. Streams of towns.bin: "<region>": the walks, in the layout of a, b and c, copied from those;
// "k<region>": which tiles, rising: steps of position * 2 + small (3 planes), then their kinds; "towns": region and row of each town (2 planes each, 65535: no tile);
// "filters": for each region in rising order the step of residents nearby of every row, then the steps to a city of each size.
import crypto from "node:crypto"; import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib";
import { createRequire } from "node:module"; import { readPeople } from "./people_around.mjs";
const [folder, library, listFile, target = folder] = process.argv.slice(2), h3 = createRequire(import.meta.url)(library), list = JSON.parse(fs.readFileSync(listFile)), read = (name) => JSON.parse(fs.readFileSync(path.join(folder, name))), index = read("index.json");
const open = (file) => { const b = fs.readFileSync(path.join(folder, file)), found = new Map(); for (let e = 0; e < b.readUInt32LE(12); e++) { const at = 64 + 40 * e; found.set(b.toString("latin1", at, at + 24).replace(/\0+$/, ""), [b.readUInt32LE(at + 32), b.readUInt32LE(at + 36)]); } return (name) => found.has(name) ? zlib.inflateSync(b.subarray(found.get(name)[0], found.get(name)[0] + found.get(name)[1])) : null; };
const planes = (values, bytes) => { const out = Buffer.alloc(values.length * bytes); for (let plane = 0; plane < bytes; plane++) for (let at = 0; at < values.length; at++) out[plane * values.length + at] = (values[at] >>> (8 * plane)) & 255; return out; };
const zigzag = (value) => ((value << 1) ^ (value >> 31)) >>> 0, back = (step) => (step >>> 1) ^ -(step & 1);
function write(file, streams) {
  const names = Object.keys(streams), blobs = [], directory = []; let offset = 64 + 40 * names.length;
  for (const name of names) { const raw = streams[name], stored = zlib.deflateSync(raw, { level: 9 }), entry = Buffer.alloc(40), padding = (8 - offset % 8) % 8; offset += padding; entry.write(name, 0, "latin1"); entry.writeUInt8(1, 24); entry.writeUInt32LE(raw.length, 28); entry.writeUInt32LE(offset, 32); entry.writeUInt32LE(stored.length, 36); directory.push(entry); blobs.push(Buffer.alloc(padding), stored); offset += stored.length; }
  const header = Buffer.alloc(64); header.write("GTTDATA1", 0, "latin1"); header.writeUInt32LE(64 + 40 * names.length, 8); header.writeUInt32LE(names.length, 12); header.writeUInt32LE(1, 16); header.write("tile regions", 20, "latin1");
  // Named after its content: browsers keep data files for good, and the choice of towns can change while the tiles stay the same.
  const bytes = Buffer.concat([header, ...directory, ...blobs]), named = file.replace(/bin$/, crypto.createHash("sha256").update(bytes).digest("hex").slice(0, 10) + ".bin");
  fs.writeFileSync(path.join(target, named), bytes); console.log(named, offset, "bytes"); return named;
}
// The walks of the wanted rows of a block: row -> { residents, walks: [[station, seconds], ...] }
function pick(bytes, wanted) {
  let at = 0; const read = (count, width) => { const values = new Uint32Array(count); for (let plane = 0; plane < width; plane++, at += count) for (let one = 0; one < count; one++) values[one] |= bytes[at + one] << 8 * plane; return values; };
  const [count, entries, added] = read(3, 4), residents = read(count, 3), counts = read(count, 1), codes = read(entries, 1), fresh = read(added, 3), seconds = read(entries, 3), recent = [], found = new Map(); let last = 0, next = 0, entry = 0;
  for (let row = 0; row < count; row++) {
    const own = wanted.has(row) ? [] : null; let second = 0;
    for (const end = entry + counts[row]; entry < end; entry++) {
      let station; if (codes[entry] === 255) { last += back(fresh[next++]); station = last; } else station = recent.splice(codes[entry], 1)[0];
      recent.unshift(station); if (recent.length > 250) recent.pop();
      second += back(seconds[entry]); if (own) own.push([station, second]);
    }
    if (own) found.set(row, { residents: residents[row], walks: own });
  }
  return found;
}
function pack(list) {
  const residents = [], counts = [], codes = [], added = [], seconds = [], recent = []; let lastAdded = 0;
  for (const tile of list) { residents.push(tile.residents); counts.push(tile.walks.length); let before = 0;
    for (const [station, walk] of tile.walks) { const at = recent.indexOf(station); if (at >= 0) { codes.push(at); recent.splice(at, 1); } else { codes.push(255); added.push(zigzag(station - lastAdded)); lastAdded = station; } recent.unshift(station); if (recent.length > 250) recent.pop(); seconds.push(zigzag(walk - before)); before = walk; } }
  return Buffer.concat([planes([list.length, codes.length, added.length], 4), planes(residents, 3), planes(counts, 1), planes(codes, 1), planes(added, 3), planes(seconds, 3)]);
}
const sets = fs.readdirSync(folder).filter((name) => /^set-.*\.json$/.test(name)).map((name) => ({ ...read(name), streams: {} }));
// What the filters "People within 1 km" and "Near a city of" know of a tile, from their own files: one byte each.
const opened = new Map(), openOnce = (file) => { if (!opened.has(file)) opened.set(file, open(file)); return opened.get(file); }, around = read("around.json"), near = fs.existsSync(path.join(folder, "nearcity.json")) ? read("nearcity.json") : { bands: [] };
const stepsOf = (region, name) => [around.files[around.ofRegion[region]], ...near.bands.map((band, at) => near.files[at][near.ofRegion[region]])].map((file) => openOnce(file)(region + name));
const shapes = new Map(), shapeOf = (region) => { const file = index.regions[region].shape || index.shapes; if (!shapes.has(file)) shapes.set(file, open(file)); return shapes.get(file)(String(region)); };
const numberOf = new Map(index.regions.map((region, number) => [region.cell, number])), keysHeld = new Map();
// Every tile of a region as position * 2 + small, rising.
function keysIn(cell) {
  if (!keysHeld.has(cell)) { const region = numberOf.get(cell); let keys = new Uint32Array(0); if (region !== undefined && index.regions[region].tiles) { const bytes = shapeOf(region), count = bytes.length / 4; let position = 0; keys = Uint32Array.from({ length: count }, (nothing, tile) => { position += bytes[count + tile] | (bytes[2 * count + tile] << 8) | (bytes[3 * count + tile] << 16); return position * 2 + (bytes[tile] & 1); }); } keysHeld.set(cell, keys); }
  return keysHeld.get(cell);
}
const holds = (keys, key) => { let low = 0, high = keys.length - 1; while (low <= high) { const middle = (low + high) >> 1; if (keys[middle] === key) return true; if (keys[middle] < key) low = middle + 1; else high = middle - 1; } return false; };
// The tile of each town: the small or large one at its centre. Nobody lives there now and then (a wood, a lake): then the nearest tile there is, up to RINGS small tiles away (about 2 km).
const TILE = 9, REGION = 3, RINGS = 6, points = {}; let moved = 0;
function tileOf(latitude, longitude) {
  const centre = h3.latLngToCell(latitude, longitude, TILE);
  for (let ring = 0; ring <= RINGS; ring++) {
    const near = ring ? h3.gridRingUnsafe(centre, ring).map((cell) => [h3.greatCircleDistance(h3.cellToLatLng(cell), [latitude, longitude], "km"), cell]).sort((one, other) => one[0] - other[0]).map(([, cell]) => cell) : [centre];
    for (const cell of near) { const region = h3.cellToParent(cell, REGION), keys = keysIn(region), position = Number((BigInt("0x" + cell) >> 18n) & 0x3FFFFn); for (const key of [position * 2 + 1, (position & ~7) * 2]) if (holds(keys, key)) { if (ring) moved++; return { region, key }; } }
  }
  return null;
}
let north = 0, east = 0; const tileOfTown = list.names.map((name, town) => { north += list.steps[2 * town]; east += list.steps[2 * town + 1]; const found = tileOf(north / 1000, east / 1000); if (found) (points[found.region] ||= new Set()).add(found.key); return found; }); keysHeld.clear();
const streams = {}, counts = {}, filters = [], people = readPeople(folder, h3, around.radius), nearbyOf = new Map(), coarse = new Map(), rowOf = new Map(); let total = 0;
for (const region of index.regions.keys()) {
  const info = index.regions[region], all = info.tiles && points[info.cell]; if (!all) continue;
  const bytes = shapeOf(region), count = bytes.length / 4, classes = { a: 0, b: 0, c: 0 }, place = new Map(); let position = 0, last7 = -1, last8 = -1;
  for (let tile = 0; tile < count; tile++) { position += bytes[count + tile] | (bytes[2 * count + tile] << 8) | (bytes[3 * count + tile] << 16); const name = position >>> 6 !== last7 ? "a" : position >>> 3 !== last8 ? "b" : "c"; last7 = position >>> 6; last8 = position >>> 3; const at = classes[name]++, key = position * 2 + (bytes[tile] & 1); if (all.has(key)) place.set(key, { name, at, kind: bytes[tile] }); }
  const wanted = [...place.keys()].sort((one, other) => one - other); if (!wanted.length) continue;
  const rows = { a: new Set(), b: new Set(), c: new Set() }; for (const { name, at } of place.values()) rows[name].add(at);
  const got = {}, steps = {}; for (const name of ["a", "b", "c"]) if (rows[name].size) { if (name === "a" && !coarse.has(info.a)) coarse.set(info.a, open(info.a)); got[name] = pick(name === "a" ? coarse.get(info.a)(String(region)) : open(info[name])("block"), rows[name]); steps[name] = stepsOf(region, name); for (const one of steps[name]) if (one.length !== classes[name]) throw new Error("The filters do not belong to these tiles"); }
  streams[region] = pack(wanted.map((key) => got[place.get(key).name].get(place.get(key).at)));
  streams["k" + region] = Buffer.concat([planes(wanted.map((key, at) => key - (at ? wanted[at - 1] : 0)), 3), Buffer.from(wanted.map((key) => place.get(key).kind))]);
  for (let filter = 0; filter <= near.bands.length; filter++) filters.push(Buffer.from(wanted.map((key) => steps[place.get(key).name][filter][place.get(key).at])));
  counts[region] = wanted.length; total += wanted.length; wanted.forEach((key, row) => rowOf.set(info.cell + "/" + key, [region, row]));
  for (const key of wanted) {
    const { name, at } = place.get(key), own = people.peopleAround(people.ofClass[region][name][at]) + 1e-6, step = around.steps.filter((least) => own >= least).length; if (step !== steps[name][0][at]) throw new Error("The filter for people nearby was counted for other tiles");
    const digits = 10 ** Math.max(0, Math.floor(Math.log10(own)) - 2); nearbyOf.set(info.cell + "/" + key, Math.floor(own / digits) * digits);      // three digits, never up: a number must not reach a step the filter does not
  }
  // The walks to the stops of additional sets: [row, stops and seconds], in the layout of those files.
  for (const set of sets) { const walks = set.walks[info.cell]; if (!walks) continue; const own = [];
    for (const name of walks.classes) { if (!rows[name].size) continue; const raw = name === "a" ? open(set.coarse)(info.cell) : open(walks.file)(name); let at = 0; const read = (n, width) => { const values = new Uint32Array(n); for (let plane = 0; plane < width; plane++, at += n) for (let one = 0; one < n; one++) values[one] |= raw[at + one] << 8 * plane; return values; };
      const [tiles, entries] = read(2, 4), steps = read(tiles, 3), stops = read(tiles, 1), stations = read(entries, 3), seconds = read(entries, 3); let row = 0, entry = 0;
      for (let one = 0; one < tiles; one++) { row += steps[one]; const to = wanted.findIndex((key) => place.get(key).name === name && place.get(key).at === row), flat = []; for (const end = entry + stops[one]; entry < end; entry++) flat.push([stations[entry], seconds[entry]]); if (to >= 0) own.push([to, flat]); } }
    if (!own.length) continue; own.sort((one, other) => one[0] - other[0]); const flat = own.flatMap((one) => one[1]);
    set.streams[info.cell] = Buffer.concat([planes([own.length, flat.length], 4), planes(own.map(([at], n) => at - (n ? own[n - 1][0] : 0)), 3), planes(own.map((one) => one[1].length), 1), planes(flat.map((one) => one[0]), 3), planes(flat.map((one) => one[1]), 3)]); }
}
const NONE = 65535, found = tileOfTown.map((one) => (one ? rowOf.get(one.region + "/" + one.key) : [NONE, NONE]));
streams.towns = Buffer.concat([planes(found.map(([region]) => region), 2), planes(found.map(([, row]) => row), 2)]); streams.filters = Buffer.concat(filters);
const ofTowns = write("towns.bin", streams), ofSets = {};
for (const set of sets) ofSets[set.coarse] = { file: write(`towns-set-${set.key}.bin`, set.streams), cells: Object.keys(set.streams) };
tileOfTown.forEach((one, town) => { if (one) list.nearby[town] = nearbyOf.get(one.region + "/" + one.key); }); fs.writeFileSync(listFile, JSON.stringify(list));
// sum: that of the list the numbers of the towns count in, so that a newer list never gets the times of an older one.
const text = JSON.stringify({ file: ofTowns, towns: found.length, sum: crypto.createHash("sha256").update(JSON.stringify([list.names, list.steps])).digest("hex").slice(0, 10), steps: around.steps, bands: near.bands, regions: counts, sets: ofSets });
fs.writeFileSync(path.join(target, "towntiles.json"), text); console.log(found.length, "towns on", total, "tiles,", found.filter(([region]) => region === NONE).length, "without one,", moved, "beside their centre;", text.length, "bytes of index");
