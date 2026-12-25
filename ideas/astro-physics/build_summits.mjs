// Writes the summits as a fourth, tiny class "s" of the region files, so that their minutes are exact at every zoom:
//     node build_summits.mjs <folder regions-*> <points.json of summit_all.py> <names.json of summit_names.py>      writes s.bin, s-set-<key>.bin and summits.json there
// s.bin: a stream per region in the layout of a, b and c. summits.json: { region: [[position * 2 + small, zoom, name], ...] }
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import { createRequire } from "node:module";
const folder = process.argv[2], points = JSON.parse(fs.readFileSync(process.argv[3])), index = JSON.parse(fs.readFileSync(path.join(folder, "index.json")));
const names = JSON.parse(fs.readFileSync(process.argv[4])); for (const [region, all] of Object.entries(points)) points[region] = all.map((one, at) => [...one.slice(0, 4), ...names[region][at]]).filter((one) => one[4]);      // no name: nobody knows what the number belongs to
const open = (file) => { const b = fs.readFileSync(path.join(folder, file)), found = new Map(); for (let e = 0; e < b.readUInt32LE(12); e++) { const at = 64 + 40 * e; found.set(b.toString("latin1", at, at + 24).replace(/\0+$/, ""), [b.readUInt32LE(at + 32), b.readUInt32LE(at + 36)]); } return (name) => found.has(name) ? zlib.inflateSync(b.subarray(found.get(name)[0], found.get(name)[0] + found.get(name)[1])) : null; };
const planes = (values, bytes) => { const out = Buffer.alloc(values.length * bytes); for (let plane = 0; plane < bytes; plane++) for (let at = 0; at < values.length; at++) out[plane * values.length + at] = (values[at] >>> (8 * plane)) & 255; return out; };
const zigzag = (value) => ((value << 1) ^ (value >> 31)) >>> 0, back = (step) => (step >>> 1) ^ -(step & 1);
function write(file, streams) {
  const names = Object.keys(streams), blobs = [], directory = []; let offset = 64 + 40 * names.length;
  for (const name of names) { const raw = streams[name], stored = zlib.deflateSync(raw, { level: 9 }), entry = Buffer.alloc(40), padding = (8 - offset % 8) % 8; offset += padding; entry.write(name, 0, "latin1"); entry.writeUInt8(1, 24); entry.writeUInt32LE(raw.length, 28); entry.writeUInt32LE(offset, 32); entry.writeUInt32LE(stored.length, 36); directory.push(entry); blobs.push(Buffer.alloc(padding), stored); offset += stored.length; }
  const header = Buffer.alloc(64); header.write("GTTDATA1", 0, "latin1"); header.writeUInt32LE(64 + 40 * names.length, 8); header.writeUInt32LE(names.length, 12); header.writeUInt32LE(1, 16); header.write("tile regions", 20, "latin1");
  fs.writeFileSync(path.join(folder, file), Buffer.concat([header, ...directory, ...blobs])); console.log(file, offset, "bytes");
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
// How important a summit is: what it is worth (summit_all.py), more when many people live around it (about 40 square kilometres). Its zoom: from
// where on the nearest more important one is 70 points away on the screen.
const h3 = createRequire(import.meta.url)(path.resolve(folder, "../../vendor/h3-js.umd.js")), people = new Map(), all3 = open("shapes.bin"), files = new Map(), openOnce = (file) => { if (!files.has(file)) files.set(file, open(file)); return files.get(file); };
index.regions.forEach((info, region) => {
  if (!info.tiles) return;
  const bytes = all3(String(region)), count = bytes.length / 4, lists = { a: [], b: [], c: [] }; let position = 0, last7 = -1, last8 = -1;
  for (let tile = 0; tile < count; tile++) { position += bytes[count + tile] | (bytes[2 * count + tile] << 8) | (bytes[3 * count + tile] << 16); lists[position >>> 6 !== last7 ? "a" : position >>> 3 !== last8 ? "b" : "c"].push(position >>> 6); last7 = position >>> 6; last8 = position >>> 3; }
  for (const name of ["a", "b", "c"]) if (lists[name].length) { const raw = name === "a" ? openOnce(info.a)(String(region)) : open(info[name])("block"), n = lists[name].length; for (let row = 0; row < n; row++) { const own = raw[12 + row] | raw[12 + n + row] << 8 | raw[12 + 2 * n + row] << 16; if (own) { const cell = region + "/" + lists[name][row]; people.set(cell, (people.get(cell) || 0) + own); } } }
});
const regionOfCell = new Map(index.regions.map((region, number) => [region.cell, number])), nameOf7 = (cell) => { const region = regionOfCell.get(h3.cellToParent(cell, 3)), low = parseInt(cell.slice(-8), 16), high = parseInt(cell.slice(0, -8), 16); return region + "/" + ((((high & 0xF) << 14) | (low >>> 18)) >>> 6); };
// A point beside a city goes to the tile in the city's middle (it may lie in another region).
const tilesOf = (region) => { const bytes = all3(String(region)), found = new Set(); if (!bytes) return found; const count = bytes.length / 4; let position = 0; for (let tile = 0; tile < count; tile++) { position += bytes[count + tile] | (bytes[2 * count + tile] << 8) | (bytes[3 * count + tile] << 16); found.add(position * 2 + (bytes[tile] & 1)); } return found; }, tilesKept = new Map();
const moved = new Set(); for (const [region, all] of Object.entries(points)) for (const one of [...all]) {
  if (one.length < 8) continue; let to = null;
  for (let ring = 0; ring < 4 && !to; ring++) for (const cell of h3.gridDisk(h3.latLngToCell(one[6], one[7], 9), ring)) {
    const other = regionOfCell.get(h3.cellToParent(cell, 3)); if (other === undefined || !index.regions[other].tiles) continue; if (!tilesKept.has(other)) tilesKept.set(other, tilesOf(other));
    const low = parseInt(cell.slice(-8), 16), high = parseInt(cell.slice(0, -8), 16), position = ((high & 0xF) << 14) | (low >>> 18), key = [position * 2, position * 2 + 1].find((key) => tilesKept.get(other).has(key));
    if (key !== undefined) { to = [other, key, ...h3.cellToLatLng(cell)]; break; }
  }
  if (!to) { console.log("not on the map, left out:", one[4]); points[region].splice(points[region].indexOf(one), 1); continue; }
  moved.add(one); one[0] = to[1]; one[1] = to[2]; one[2] = to[3]; if (String(to[0]) !== region) { points[region].splice(points[region].indexOf(one), 1); (points[to[0]] = points[to[0]] || []).push(one); }
}
console.log("moved to the middle of a city:", moved.size);
// Known towns come first.
const KNOWN = { city: 2.5, town: 1.2 };
const ranked = Object.values(points).flat().map((one) => { const around = h3.gridDisk(h3.latLngToCell(one[1], one[2], 7), 1).reduce((sum, cell) => sum + (people.get(nameOf7(cell)) || 0), 0); return { one, around, weight: one[3] * Math.sqrt(1 + around / 10000) * (KNOWN[one[5]] || 0.7), isMoved: one.length > 7 }; }).sort((first, second) => second.weight - first.weight);
// The city's own quick spot stays before one that was moved there, and takes the better rank.
const ownSpot = new Map(); for (const entry of ranked) if (!entry.isMoved) ownSpot.set(entry.one[4], [...(ownSpot.get(entry.one[4]) || []), entry]);
for (const entry of ranked) if (entry.isMoved) for (const own of ownSpot.get(entry.one[4]) || []) if (h3.greatCircleDistance([own.one[1], own.one[2]], [entry.one[1], entry.one[2]], "km") < 12) { own.weight = Math.max(own.weight, entry.weight) * 1.0001; }
ranked.sort((first, second) => second.weight - first.weight);
const rad = Math.PI / 180, spots = ranked.map(({ one }) => [Math.cos(one[1] * rad) * Math.cos(one[2] * rad), Math.cos(one[1] * rad) * Math.sin(one[2] * rad), Math.sin(one[1] * rad)]);
ranked.forEach(({ one }, at) => { let nearest = 0.6; for (let other = 0; other < at; other++) { const distance = Math.hypot(spots[at][0] - spots[other][0], spots[at][1] - spots[other][1], spots[at][2] - spots[other][2]); if (distance < nearest) nearest = distance; } one[3] = Math.round(10 * Math.max(3, Math.min(14, Math.log2(70 / (nearest * 6371) * 40075 * Math.cos(one[1] * rad) / 512)))) / 10; });
// The same name twice within 12 km: only the more important one stays.
const twice = new Set(), byName = new Map(); ranked.forEach(({ one }, at) => { const same = byName.get(one[4]) || []; if (same.some((other) => Math.hypot(...spots[at].map((value, axis) => value - spots[other][axis])) * 6371 < 12)) twice.add(one); else byName.set(one[4], [...same, at]); });
for (const region of Object.keys(points)) points[region] = points[region].filter((one) => !twice.has(one)); console.log("left out as a second one of the same name:", twice.size);
// From zoom 6 on they come later, by up to 0.7: with 70 points between them the map was too full there.
for (const { one } of ranked) one[3] = Math.round(10 * (one[3] + 0.7 * Math.max(0, Math.min(1, one[3] - 6)))) / 10;
console.log("shown at zoom 4 to 10:", [4, 5, 6, 7, 8, 9, 10].map((zoom) => ranked.filter(({ one }) => one[3] <= zoom).length).join(", "));
const sets = fs.readdirSync(folder).filter((name) => /^set-.*\.json$/.test(name)).map((name) => ({ ...JSON.parse(fs.readFileSync(path.join(folder, name))), streams: {} }));
const shapes = open("shapes.bin"), streams = {}, list = {}, coarse = new Map(); let total = 0;
for (const [region, all] of Object.entries(points)) {
  const info = index.regions[region], bytes = shapes(String(region)), count = bytes.length / 4, classes = { a: [], b: [], c: [] }, place = new Map(); let position = 0, last7 = -1, last8 = -1;
  for (let tile = 0; tile < count; tile++) { position += bytes[count + tile] | (bytes[2 * count + tile] << 8) | (bytes[3 * count + tile] << 16); const name = position >>> 6 !== last7 ? "a" : position >>> 3 !== last8 ? "b" : "c"; last7 = position >>> 6; last8 = position >>> 3; place.set(position * 2 + (bytes[tile] & 1), [name, classes[name].length]); classes[name].push(tile); }
  const wanted = all.map((one) => [one[0], one[3], one[4]]).filter(([key]) => place.has(key)).sort((one, other) => one[0] - other[0]); if (wanted.length !== all.length) console.log("not found in region", region, all.length - wanted.length); if (!wanted.length) continue;
  const rows = { a: new Set(), b: new Set(), c: new Set() }; for (const [key] of wanted) rows[place.get(key)[0]].add(place.get(key)[1]);
  const got = {}; for (const name of ["a", "b", "c"]) if (rows[name].size) { if (name === "a" && !coarse.has(info.a)) coarse.set(info.a, open(info.a)); got[name] = pick(name === "a" ? coarse.get(info.a)(String(region)) : open(info[name])("block"), rows[name]); }
  streams[region] = pack(wanted.map(([key]) => got[place.get(key)[0]].get(place.get(key)[1]))); list[region] = wanted; total += wanted.length;
  // the walks to the stops of additional sets: [row, stops and seconds], in the layout of those files
  for (const set of sets) { const walks = set.walks[info.cell]; if (!walks) continue; const own = [];
    for (const name of walks.classes) { if (!rows[name].size) continue; const raw = name === "a" ? open(set.coarse)(info.cell) : open(walks.file)(name); let at = 0; const read = (n, width) => { const values = new Uint32Array(n); for (let plane = 0; plane < width; plane++, at += n) for (let one = 0; one < n; one++) values[one] |= raw[at + one] << 8 * plane; return values; };
      const [tiles, entries] = read(2, 4), steps = read(tiles, 3), counts = read(tiles, 1), stations = read(entries, 3), seconds = read(entries, 3); let row = 0, entry = 0;
      for (let one = 0; one < tiles; one++) { row += steps[one]; const to = wanted.findIndex(([key]) => place.get(key)[0] === name && place.get(key)[1] === row), flat = []; for (const end = entry + counts[one]; entry < end; entry++) flat.push([stations[entry], seconds[entry]]); if (to >= 0) own.push([to, flat]); } }
    if (!own.length) continue; own.sort((one, other) => one[0] - other[0]); const flat = own.flatMap((one) => one[1]);
    set.streams[info.cell] = Buffer.concat([planes([own.length, flat.length], 4), planes(own.map(([at], n) => at - (n ? own[n - 1][0] : 0)), 3), planes(own.map((one) => one[1].length), 1), planes(flat.map((one) => one[0]), 3), planes(flat.map((one) => one[1]), 3)]); }
}
write("s.bin", streams); const ofSets = {};
for (const set of sets) { write(`s-set-${set.key}.bin`, set.streams); ofSets[set.coarse] = { file: `s-set-${set.key}.bin`, cells: Object.keys(set.streams) }; }
fs.writeFileSync(path.join(folder, "summits.json"), JSON.stringify({ regions: list, sets: ofSets })); console.log(total, "summits,", fs.statSync(path.join(folder, "summits.json")).size, "bytes of list,", zlib.gzipSync(fs.readFileSync(path.join(folder, "summits.json"))).length, "packed");
