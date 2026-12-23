// Packs the tile files of a country into the form the page downloads (engine/TILE-FILE.md), and reads them back to compare.
//     node prep/pack_tiles.mjs <description.json> <target folder> <name>
// The description: { "coarse": { "files": [...] }, "split": { "files": [...] }, "population": "file" }, all in the container format of
// prep/container.py; population only where the large tiles' files hold no residents. Prints one line of JSON: the groups "coarse" and
// "split" as the site describes them, each file with its path.
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import zlib from "node:zlib"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), web = path.join(here, "..", "web"), [descriptionFile, target, name] = process.argv.slice(2);
const TILES_PER_PART = 70000, MOST_RECENT = 250, NEW_STATION = 255, NEAR_ROUNDING = 0.4999;
const h3File = [process.env.H3_LIBRARY, path.join(here, "../docs/vendor/h3-js.umd.js")].find((file) => file && fs.existsSync(file));
vm.runInThisContext(fs.readFileSync(h3File, "utf8"));
globalThis.location ||= { href: "http://localhost/" };
globalThis.fetch = async (address) => new Response(fs.readFileSync(fileURLToPath(String(address))));
const { readContainerDirectory, unpackStream } = await import(path.join(web, "data.js")), { placesOf, loadPackedTiles } = await import(path.join(web, "packed_tiles.js"));
const stop = (reason) => { console.error(`STOPPED: ${name}: ${reason}`); process.exit(1); };

async function readGroup(files, populationFile) {
  const pieces = [];
  const read = async (file, streams) => { const bytes = fs.readFileSync(file), container = readContainerDirectory(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)); return Promise.all(streams.map((stream) => unpackStream(container, stream))); };
  for (const file of files) pieces.push(await read(file, ["h3_high", "h3_low", "latitude_e7", "longitude_e7", "access_offsets", "access_stations", "access_seconds", ...(populationFile ? [] : ["population"])]));
  const joined = (index, Kind) => { const all = new Kind(pieces.reduce((sum, piece) => sum + piece[index].length, 0)); let at = 0; for (const piece of pieces) { all.set(piece[index], at); at += piece[index].length; } return all; };
  const group = { high: joined(0, Uint32Array), low: joined(1, Uint32Array), latitudeE7: joined(2, Int32Array), longitudeE7: joined(3, Int32Array), accessStations: joined(5, Int32Array), accessSeconds: joined(6, Uint16Array) };
  group.count = group.high.length; group.population = populationFile ? Uint32Array.from((await read(populationFile, ["population"]))[0]) : joined(7, Uint32Array); group.accessOffsets = new Uint32Array(group.count + 1);
  let tile = 0, before = 0;
  for (const piece of pieces) { const offsets = piece[4]; for (let index = 1; index < offsets.length; index++) group.accessOffsets[++tile] = before + offsets[index]; before += offsets[offsets.length - 1]; }
  if (tile !== group.count || group.population.length !== group.count || before !== group.accessStations.length) stop("its tile files do not fit together");
  return group;
}
const regionOf = (group, tile) => group.high[tile] >>> 4 & 0xFFFF, positionOf = (group, tile) => (group.high[tile] & 0xF) << 14 | group.low[tile] >>> 18;
const numbers = (list) => Buffer.from(Int32Array.from(list).buffer), zigzag = (value) => (value << 1 ^ value >> 31) >>> 0;
function planes(values, count) {
  const out = Buffer.alloc(values.length * count);
  for (let at = 0; at < values.length; at++) { if (!(values[at] >= 0 && values[at] < 2 ** (8 * count))) stop(`the number ${values[at]} does not fit into ${count} bytes`); for (let plane = 0; plane < count; plane++) out[plane * values.length + at] = values[at] >>> 8 * plane & 255; }
  return out;
}
class Lists {
  constructor(group) { Object.assign(this, { group, recent: [], codes: [], added: [], walks: [], last: 0 }); }
  front(station) { const at = this.recent.indexOf(station); if (at >= 0) this.recent.splice(at, 1); this.recent.unshift(station); if (this.recent.length > MOST_RECENT) this.recent.pop(); return at; }
  add(tile) {
    const { accessOffsets: offsets, accessStations: stations, accessSeconds: seconds } = this.group;
    for (let entry = offsets[tile], second = 0; entry < offsets[tile + 1]; entry++) {
      const station = stations[entry], at = this.front(station);
      if (at >= 0) this.codes.push(at); else { this.codes.push(NEW_STATION); this.added.push(zigzag(station - this.last)); this.last = station; }
      if (seconds[entry] < second) stop("the walks of a tile are not sorted by length");
      this.walks.push(seconds[entry] - second); second = seconds[entry];
    }
    return offsets[tile + 1] - offsets[tile];
  }
  repeat(group, tile) { for (let entry = group.accessOffsets[tile]; entry < group.accessOffsets[tile + 1]; entry++) this.front(group.accessStations[entry]); }
  streams() { return [planes(this.codes, 1), planes(this.added, 3), planes(this.walks, 2)]; }
}
// Middles that the reader would not certainly round to the number in the files.
function corrections(group, first, end, resolution) {
  const found = [];
  for (let from = first; from < end;) {
    let to = from + 1; while (to < end && regionOf(group, to) === regionOf(group, from)) to++;
    const latitudes = new Float64Array(to - from), longitudes = new Float64Array(to - from), isClose = (value, wanted) => Math.abs(value - wanted) < NEAR_ROUNDING;
    placesOf(regionOf(group, from), Uint32Array.from({ length: to - from }, (_, index) => positionOf(group, from + index) & (resolution === 8 ? ~7 : ~0)), new Uint8Array(to - from).fill(resolution - 8), latitudes, longitudes);
    for (let tile = from; tile < to; tile++) if (!isClose(latitudes[tile - from], group.latitudeE7[tile]) || !isClose(longitudes[tile - from], group.longitudeE7[tile])) found.push(tile - first, group.latitudeE7[tile], group.longitudeE7[tile]);
    from = to;
  }
  return found;
}
const description = JSON.parse(fs.readFileSync(descriptionFile)), coarse = await readGroup(description.coarse.files, description.population), split = await readGroup(description.split.files);
const groups = { coarse: { form: "packed", tiles: coarse.count, access_entries: coarse.accessStations.length, parts: [] }, split: { form: "packed", tiles: split.count, access_entries: split.accessStations.length, parts: [] } };
fs.mkdirSync(target, { recursive: true });
let corrected = 0;
function write(group, tiles, entries, buffers, more = {}) {
  const block = Buffer.concat(buffers), file = path.resolve(target, `${name}-${group}-${String(groups[group].parts.length).padStart(3, "0")}.bin`), stored = zlib.deflateSync(block, { level: 9 });
  fs.writeFileSync(file, stored); groups[group].parts.push({ tiles, access_entries: entries, ...more, unpacked_bytes: block.length, file: { file, bytes: stored.length } });
}
// Where the residents of the seven small tiles add up to those of the large one, the middle one's are not stored. In Germany the two come from different grids.
let addsUp = true;
for (let tile = 0, at = 0; tile < coarse.count; tile++) if (at < split.count && regionOf(split, at) === regionOf(coarse, tile) && positionOf(split, at) >>> 3 === positionOf(coarse, tile) >>> 3) { addsUp &&= split.population.subarray(at, at + 7).reduce((sum, one) => sum + one, 0) === coarse.population[tile]; at += 7; }
let child = 0;
for (let first = 0; first < coarse.count;) {
  let end = Math.min(coarse.count, first + TILES_PER_PART); while (end < coarse.count && regionOf(coarse, end) === regionOf(coarse, end - 1)) end++;           // a part ends with a region
  const regions = [], steps = [], marks = [], counts = [], residents = [], lists = new Lists(coarse), small = { residents: [], middles: [], counts: [], lists: new Lists(split) }, firstChild = child;
  for (let tile = first, before = 0; tile < end; tile++) {
    if (tile === first || regionOf(coarse, tile) !== regionOf(coarse, tile - 1)) { regions.push(regionOf(coarse, tile), 0); before = 0; }
    regions[regions.length - 1]++;
    const position = positionOf(coarse, tile) >>> 3; steps.push(position - before); before = position;
    residents.push(coarse.population[tile]); counts.push(lists.add(tile));
    const isSplit = child < split.count && regionOf(split, child) === regionOf(coarse, tile) && positionOf(split, child) >>> 3 === position; marks.push(isSplit ? 1 : 0);
    if (!isSplit) continue;
    small.lists.repeat(coarse, tile);
    for (let digit = 1; digit < 7; digit++) { small.residents.push(split.population[child + digit]); small.counts.push(small.lists.add(child + digit)); }
    small.middles.push(split.population[child]); child += 7;
  }
  const near = corrections(coarse, first, end, 8), nearSmall = corrections(split, firstChild, child, 9); corrected += (near.length + nearSmall.length) / 3;
  write("coarse", end - first, coarse.accessOffsets[end] - coarse.accessOffsets[first], [numbers([end - first, lists.codes.length, lists.added.length, regions.length / 2, near.length / 3]), numbers(regions), numbers(near), planes(steps, 2), planes(residents, 3), planes(marks, 1), planes(counts, 2), ...lists.streams()]);
  write("split", child - firstChild, split.accessOffsets[child] - split.accessOffsets[firstChild], [numbers([small.counts.length, small.lists.codes.length, small.lists.added.length, addsUp ? 0 : small.middles.length, nearSmall.length / 3]), numbers(nearSmall), planes(small.residents, 3), ...(addsUp ? [] : [planes(small.middles, 3)]), planes(small.counts, 2), ...small.lists.streams()], { added_entries: small.lists.codes.length });
  first = end;
}
if (child !== split.count) stop("the small tiles do not fit the large ones");
// Read back as the page does it, the large tiles alone and the mixed ones, and compared number by number with the files that came in. This
// also finds out if a split tile's middle child does not have its list, which the form takes for granted.
const fromDisk = (group) => ({ ...group, parts: group.parts.map((part) => ({ ...part, file: { file: "file://" + part.file.file } })) }), steps = () => {};
function compare(what, tiles, sources) {
  let entry = 0;
  const differ = (name, tile) => stop(`${name} of the ${what} differ after packing, first at tile ${tile}`);
  for (let tile = 0; tile < tiles.count; tile++) {
    const [group, from] = sources(tile), first = group.accessOffsets[from], length = group.accessOffsets[from + 1] - first;
    for (const name of ["high", "low", "latitudeE7", "longitudeE7", "population"]) if (tiles[name][tile] !== group[name][from]) differ(name, tile);
    if (tiles.accessOffsets[tile] !== entry || tiles.accessOffsets[tile + 1] !== entry + length) differ("the lengths of the lists", tile);
    for (let index = 0; index < length; index++, entry++) if (tiles.accessStations[entry] !== group.accessStations[first + index] || tiles.accessSeconds[entry] !== group.accessSeconds[first + index]) differ("the lists", tile);
  }
  if (entry !== tiles.accessStations.length || entry !== tiles.accessSeconds.length) stop(`the ${what} have more walks after packing`);
}
const large = await loadPackedTiles(fromDisk(groups.coarse), null, steps), mixed = await loadPackedTiles(fromDisk(groups.coarse), fromDisk(groups.split), steps);
if (large.count !== coarse.count || mixed.count !== coarse.count + split.count / 7 * 6) stop("not as many tiles after packing");
compare("large tiles", large, (tile) => [coarse, tile]);
const order = [];
for (let tile = 0, at = 0; tile < coarse.count; tile++) {
  if (!(at < split.count && regionOf(split, at) === regionOf(coarse, tile) && positionOf(split, at) >>> 3 === positionOf(coarse, tile) >>> 3)) { order.push(-1 - tile); continue; }
  for (let digit = 0; digit < 7; digit++) order.push(at++);
}
compare("mixed tiles", mixed, (tile) => (order[tile] < 0 ? [coarse, -1 - order[tile]] : [split, order[tile]]));
if (order.some((from, tile) => mixed.isFine[tile] !== (from < 0 ? 0 : 1))) stop("small and large tiles are mixed up after packing");
const megabytes = (group) => (groups[group].parts.reduce((sum, part) => sum + part.file.bytes, 0) / 1e6).toFixed(2);
console.error(`${name}: ${coarse.count.toLocaleString("en")} large tiles ${megabytes("coarse")} MB, ${split.count.toLocaleString("en")} small ones ${megabytes("split")} MB, ${corrected} middles written out, read back the same`);
console.log(JSON.stringify(groups));
