// How many people live within so many km of the middle of a tile, as the crow flies: for residents_around.mjs (the filter "People within 1 km") and town_tiles.mjs (the number in the list of
// towns), so that both say the same. Those of a large tile (H3 resolution 8) are spread evenly over its seven parts.
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib";
// Gives { count, residents, ofClass: region -> { a, b, c }, the numbers of its tiles in the order of the tile files, peopleAround(tile) }.
export function readPeople(folder, h3, radius) {
  const { regions } = JSON.parse(fs.readFileSync(path.join(folder, "index.json"))), count = regions.reduce((sum, region) => sum + (region.tiles || 0), 0);
  let held = { file: "" };
  function streamOf(file, name) {
    if (held.file !== file) held = { file, bytes: fs.readFileSync(path.join(folder, file)) };
    const { bytes } = held; if (bytes.toString("latin1", 0, 8) !== "GTTDATA1") throw new Error(file + " is not in the expected format");
    for (let entry = 0; entry < bytes.readUInt32LE(12); entry++) { const at = 64 + 40 * entry; if (bytes.toString("latin1", at, at + 24).replace(/\0.*/s, "") === name) { const from = bytes.readUInt32LE(at + 32); return zlib.inflateSync(bytes.subarray(from, from + bytes.readUInt32LE(at + 36))); } }
    throw new Error(file + " lacks the stream " + name);
  }
  // The tiles of all regions one after the other.
  const latitude = new Float64Array(count), longitude = new Float64Array(count), residents = new Uint32Array(count), ofClass = []; let first = 0, points = 0; const homes = [];
  regions.forEach((region, number) => {
    ofClass.push({ a: [], b: [], c: [] }); if (!region.tiles) return;
    const bytes = streamOf(region.shape, String(number)), length = bytes.length / 4, high = parseInt(region.cell.slice(0, 7), 16), positions = new Uint32Array(length); let position = 0, last7 = -1, last8 = -1;
    const middleOf = (position, resolution) => h3.cellToLatLng([(((position & 0x3FFF) << 18) | 0x3FFFF | (resolution < 9 ? 7 << 18 : 0)) >>> 0, ((high & 0x000FFFF0) | 0x08000000 | (resolution << 20) | (position >>> 14)) >>> 0]);
    for (let tile = 0; tile < length; tile++) {
      positions[tile] = position += bytes[length + tile] | bytes[2 * length + tile] << 8 | bytes[3 * length + tile] << 16;
      ofClass[number][position >>> 6 !== last7 ? "a" : position >>> 3 !== last8 ? "b" : "c"].push(first + tile); last7 = position >>> 6; last8 = position >>> 3;
      [latitude[first + tile], longitude[first + tile]] = middleOf(position, 8 + (bytes[tile] & 1));
    }
    for (const name of ["a", "b", "c"]) {
      const list = ofClass[number][name]; if (!list.length) continue;
      const block = streamOf(region[name], name === "a" ? String(number) : "block"), blockCount = block[0] | block[3] << 8 | block[6] << 16 | block[9] << 24; if (blockCount !== list.length) throw new Error("The files of a region do not belong together");
      list.forEach((tile, at) => {
        const people = residents[tile] = block[12 + at] | block[12 + blockCount + at] << 8 | block[12 + 2 * blockCount + at] << 16; if (!people) return;
        if (bytes[tile - first] & 1) homes.push(latitude[tile], longitude[tile], people); else for (let part = 0; part < 7; part++) homes.push(...middleOf(positions[tile - first] & ~7 | part, 9), people / 7);
      });
    }
    first += length;
  });
  if (first !== count) throw new Error("The index names another number of tiles");
  // Sorted into fields of about 2 km, so that each tile looks only at those around it.
  const KILOMETRES = 111.2, HIGH = 0.02, WIDE = 0.04, ACROSS = Math.ceil(360 / WIDE), fieldOf = (north, east) => Math.floor((north + 90) / HIGH) * ACROSS + Math.floor((east + 180) / WIDE);
  points = homes.length / 3; const fields = new Uint32Array(points), begins = new Uint32Array(Math.ceil(180 / HIGH) * ACROSS + 1); for (let at = 0; at < points; at++) begins[(fields[at] = fieldOf(homes[3 * at], homes[3 * at + 1])) + 1]++;
  for (let field = 1; field < begins.length; field++) begins[field] += begins[field - 1];
  const next = begins.slice(), sorted = new Float64Array(3 * points); for (let at = 0; at < points; at++) { const to = 3 * next[fields[at]]++; for (let part = 0; part < 3; part++) sorted[to + part] = homes[3 * at + part]; }
  function peopleAround(tile) {
    const north = latitude[tile], east = longitude[tile], wide = KILOMETRES * Math.cos(north * Math.PI / 180), up = radius / KILOMETRES, aside = radius / wide; let people = 0;
    for (let row = Math.floor((north - up + 90) / HIGH); row <= Math.floor((north + up + 90) / HIGH); row++) {
      const from = 3 * begins[row * ACROSS + Math.floor((east - aside + 180) / WIDE)], to = 3 * begins[row * ACROSS + Math.floor((east + aside + 180) / WIDE) + 1];
      for (let at = from; at < to; at += 3) { const high = (sorted[at] - north) * KILOMETRES, across = (sorted[at + 1] - east) * wide; if (high * high + across * across <= radius * radius) people += sorted[at + 2]; }
    }
    return people;
  }
  return { count, residents, ofClass, peopleAround };
}
