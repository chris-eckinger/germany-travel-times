// How long a changed weight takes: one number per station and place. node bench_weights.mjs <folder with tiles.bin> <engine_quick.wasm> [places]
import fs from "node:fs";
const [folder, file, placesText] = process.argv.slice(2), places = Number(placesText || 49), bytes = fs.readFileSync(folder + "/tiles.bin"), streams = {};
for (let at = 64; at < 64 + 40 * bytes.readUInt32LE(12); at += 40) streams[bytes.toString("latin1", at, at + 24).replace(/\0.*/, "")] = new Uint8Array(bytes.buffer, bytes.byteOffset + bytes.readUInt32LE(at + 32), bytes[at + 24] * bytes.readUInt32LE(at + 28));
const engine = (await WebAssembly.instantiate(fs.readFileSync(file), {})).instance.exports, room = (size) => { const at = engine.allocate(size) >>> 0; if (!at) throw new Error("no memory"); return at; };
const put = (values) => { const at = room(values.byteLength); new Uint8Array(engine.memory.buffer, at, values.byteLength).set(values); return at; };
const offsets = put(streams.access_offsets), stations = put(streams.access_stations), seconds = put(streams.access_seconds), tiles = streams.access_offsets.length / 4 - 1;
let count = 0; for (const station of new Int32Array(engine.memory.buffer, stations, streams.access_stations.length / 4)) if (station >= count) count = station + 1;
const kept = room(2 * count * places), weights = room(4 * places), sums = room(4 * count), values = room(4 * tiles);
new Uint16Array(engine.memory.buffer, kept, count * places).forEach((nothing, at, all) => { all[at] = Math.imul(at, 2654435761) >>> 22; });
const times = [[], []];
for (let round = 0; round < 15; round++) {
  new Float32Array(engine.memory.buffer, weights, places).fill(1 / places);
  const started = performance.now(); engine.weigh_stations(count, places, kept, weights, sums); const middle = performance.now(); engine.quick_values(tiles, offsets, stations, seconds, sums, values); const end = performance.now();
  if (round > 2) { times[0].push(middle - started); times[1].push(end - middle); }
}
const show = (list) => { list.sort((a, b) => a - b); return `${list[list.length >> 1].toFixed(0)} ms (${list[0].toFixed(0)} to ${list.at(-1).toFixed(0)})`; };
console.log(`${tiles} tiles, ${count} stations, ${places} places: weigh ${show(times[0])}, tiles ${show(times[1])}; kept ${(2 * count * places / 1e6).toFixed(0)} MB`);
