// Fits the list of summits (trial "minutes on the map", prototype/summits/points.json) to the region files of this version. Run after build_regions.mjs and
// build_set_regions.mjs, before pack_trial.py; takes seconds.
//     node prototype/fit_summits.mjs <region folder>      writes s.<content>.bin, s-set-<key>.<content>.bin and summits.json there
// points.json: { cell of the region: [[position * 2 + small, zoom, name], ...] }; how it was chosen: build_summits.mjs on claude/ideas-astro-physics. s.bin: a stream
// per region in the layout of a, b and c, its walks copied from those.
import crypto from "node:crypto"; import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib";
const folder = process.argv[2], points = JSON.parse(fs.readFileSync(new URL("summits/points.json", import.meta.url))), index = JSON.parse(fs.readFileSync(path.join(folder, "index.json")));
const open = (file) => { const b = fs.readFileSync(path.join(folder, file)), found = new Map(); for (let e = 0; e < b.readUInt32LE(12); e++) { const at = 64 + 40 * e; found.set(b.toString("latin1", at, at + 24).replace(/\0+$/, ""), [b.readUInt32LE(at + 32), b.readUInt32LE(at + 36)]); } return (name) => found.has(name) ? zlib.inflateSync(b.subarray(found.get(name)[0], found.get(name)[0] + found.get(name)[1])) : null; };
const planes = (values, bytes) => { const out = Buffer.alloc(values.length * bytes); for (let plane = 0; plane < bytes; plane++) for (let at = 0; at < values.length; at++) out[plane * values.length + at] = (values[at] >>> (8 * plane)) & 255; return out; };
const zigzag = (value) => ((value << 1) ^ (value >> 31)) >>> 0, back = (step) => (step >>> 1) ^ -(step & 1);
function write(file, streams) {
  const names = Object.keys(streams), blobs = [], directory = []; let offset = 64 + 40 * names.length;
  for (const name of names) { const raw = streams[name], stored = zlib.deflateSync(raw, { level: 9 }), entry = Buffer.alloc(40), padding = (8 - offset % 8) % 8; offset += padding; entry.write(name, 0, "latin1"); entry.writeUInt8(1, 24); entry.writeUInt32LE(raw.length, 28); entry.writeUInt32LE(offset, 32); entry.writeUInt32LE(stored.length, 36); directory.push(entry); blobs.push(Buffer.alloc(padding), stored); offset += stored.length; }
  const header = Buffer.alloc(64); header.write("GTTDATA1", 0, "latin1"); header.writeUInt32LE(64 + 40 * names.length, 8); header.writeUInt32LE(names.length, 12); header.writeUInt32LE(1, 16); header.write("tile regions", 20, "latin1");
  // Named after its content: browsers keep data files for good, and the choice of towns can change while the tiles stay the same.
  const bytes = Buffer.concat([header, ...directory, ...blobs]), named = file.replace(/bin$/, crypto.createHash("sha256").update(bytes).digest("hex").slice(0, 10) + ".bin");
  fs.writeFileSync(path.join(folder, named), bytes); console.log(named, offset, "bytes"); return named;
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
const sets = fs.readdirSync(folder).filter((name) => /^set-.*\.json$/.test(name)).map((name) => ({ ...JSON.parse(fs.readFileSync(path.join(folder, name))), streams: {} }));
const shapes = open(index.shapes || "shapes.bin"), streams = {}, list = {}, coarse = new Map(), numberOf = new Map(index.regions.map((region, number) => [region.cell, number])); let total = 0, gone = 0;
for (const [cell, all] of Object.entries(points)) {
  const region = numberOf.get(cell); if (region === undefined || !index.regions[region].tiles) { gone += all.length; continue; }
  const info = index.regions[region], bytes = shapes(String(region)), count = bytes.length / 4, classes = { a: [], b: [], c: [] }, place = new Map(); let position = 0, last7 = -1, last8 = -1;
  for (let tile = 0; tile < count; tile++) { position += bytes[count + tile] | (bytes[2 * count + tile] << 8) | (bytes[3 * count + tile] << 16); const name = position >>> 6 !== last7 ? "a" : position >>> 3 !== last8 ? "b" : "c"; last7 = position >>> 6; last8 = position >>> 3; place.set(position * 2 + (bytes[tile] & 1), [name, classes[name].length]); classes[name].push(tile); }
  const wanted = all.filter(([key]) => place.has(key)).sort((one, other) => one[0] - other[0]); gone += all.length - wanted.length; if (!wanted.length) continue;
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
const ofTowns = write("s.bin", streams), ofSets = {};
for (const set of sets) { ofSets[set.coarse] = { file: write(`s-set-${set.key}.bin`, set.streams), cells: Object.keys(set.streams) }; }
fs.writeFileSync(path.join(folder, "summits.json"), JSON.stringify({ file: ofTowns, regions: list, sets: ofSets })); console.log(total, "summits,", gone, "of the list have no tile any more,", fs.statSync(path.join(folder, "summits.json")).size, "bytes of list,", zlib.gzipSync(fs.readFileSync(path.join(folder, "summits.json"))).length, "packed");
