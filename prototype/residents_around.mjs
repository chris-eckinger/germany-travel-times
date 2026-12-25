// How many people live around every tile, for the filter "Residents nearby": one step of a scale per tile, worked out from the residents in the tile files.
//     node --max-old-space-size=9000 prototype/residents_around.mjs <region folder>          after split_shapes.mjs, or in a packed page (its folder regions-...)
// The page cannot add them up itself: seen from far away it holds one tile of many. Counted are the residents within settings.residentsAround.radius km of the
// middle of a tile, as the crow flies; those of a large tile (H3 resolution 8) are spread evenly over its seven parts. Written are
//   around.json                  { radius, steps, far: a file, files: [names], ofRegion: [number in files, or -1] }; index.json gets "around": true
//   around-far.<hash>.bin        for a map seen from far away: the class a of every region, a stream "<region>a"
//   around-<cell>.<hash>.bin     per H3 cell of resolution 1: the streams "<region>a", "<region>b", "<region>c", a byte per tile: how many steps are reached
import { createHash } from "node:crypto"; import fs from "node:fs"; import { createRequire } from "node:module"; import path from "node:path"; import zlib from "node:zlib";
import { residentsAround } from "../web/settings.js"; import { readPeople } from "./people_around.mjs";
const folder = process.argv[2], library = [process.argv[3], "../docs/vendor/h3-js.umd.js"].find(Boolean), h3 = createRequire(import.meta.url)(process.argv[3] ? path.resolve(library) : library);
const { radius, steps } = residentsAround, index = JSON.parse(fs.readFileSync(path.join(folder, "index.json"))), { regions } = index, inFolder = path.dirname(index.shapes), count = regions.reduce((sum, region) => sum + (region.tiles || 0), 0);
const { residents, ofClass, peopleAround } = readPeople(folder, h3, radius), reached = new Uint8Array(count), shares = new Float64Array(steps.length + 1);
for (let tile = 0; tile < count; tile++) { const people = peopleAround(tile); while (reached[tile] < steps.length && people + 1e-6 >= steps[reached[tile]]) reached[tile]++; shares[reached[tile]] += residents[tile]; }
// The container layout of web/data.js, as in build_regions.mjs.
function container(streams) {
  const names = Object.keys(streams), parts = [], directory = []; let offset = 64 + 40 * names.length;
  for (const name of names) {
    const stored = zlib.deflateSync(streams[name], { level: 9 }), entry = Buffer.alloc(40), padding = (8 - offset % 8) % 8; offset += padding;
    entry.write(name, 0, "latin1"); entry.writeUInt8(1, 24); entry.writeUInt32LE(streams[name].length, 28); entry.writeUInt32LE(offset, 32); entry.writeUInt32LE(stored.length, 36); directory.push(entry); parts.push(Buffer.alloc(padding), stored); offset += stored.length;
  }
  const header = Buffer.alloc(64); header.write("GTTDATA1", 0, "latin1"); header.writeUInt32LE(64 + 40 * names.length, 8); header.writeUInt32LE(names.length, 12); header.writeUInt32LE(1, 16); header.write("residents around", 20, "latin1");
  return Buffer.concat([header, ...directory, ...parts]);
}
let written = 0;
const write = (name, streams) => { const file = container(streams), full = path.join(inFolder, `around-${name}.${createHash("sha256").update(file).digest("hex").slice(0, 10)}.bin`).replace(/\\/g, "/"); fs.writeFileSync(path.join(folder, full), file); written += file.length; return full; };
const far = {}, near = new Map(), ofRegion = regions.map(() => -1), files = [];
regions.forEach((region, number) => { if (!region.tiles) return; const cell = /a-([0-9a-f]{6})\./.exec(region.a)[1]; if (!near.has(cell)) near.set(cell, {}); for (const name of ["a", "b", "c"]) if (ofClass[number][name].length) near.get(cell)[number + name] = Uint8Array.from(ofClass[number][name], (tile) => reached[tile]); far[number + "a"] = near.get(cell)[number + "a"]; });
const farFile = write("far", far), farBytes = written;
for (const [cell, streams] of near) { for (const key of Object.keys(streams)) ofRegion[parseInt(key, 10)] = files.length; files.push(write(cell, streams)); }
fs.writeFileSync(path.join(folder, "around.json"), JSON.stringify({ radius, steps, far: farFile, files, ofRegion })); index.around = true; fs.writeFileSync(path.join(folder, "index.json"), JSON.stringify(index));
const all = shares.reduce((sum, one) => sum + one, 0); console.log(`residents within ${radius} km of ${count} tiles: ${files.length + 1} files, ${(written / 1e6).toFixed(1)} MB, of these ${(farBytes / 1e6).toFixed(2)} MB for the far view; people by step in %: ${[...shares].map((one) => (100 * one / all).toFixed(1)).join(" ")}`);
