// The page's reader (web/list_file.js) under Node: same values as the native one, time, memory, damaged files, wrong
// tables, the coarse tile set alone.
// Usage: node check_reader.mjs LIST_FILE.wasm TILES.raw FILE.bin VALUES.u16 [damage]     VALUES: written by measure (VALUES=...)
import fs from "node:fs";
import { decodeListFile } from "../../web/list_file.js";
const [wasm, tilesFile, file, valuesFile, damage] = process.argv.slice(2), b = fs.readFileSync(tilesFile), view = new DataView(b.buffer, b.byteOffset, b.byteLength), streams = {};
for (let e = 0; e < view.getUint32(12, true); e++) { const a = 64 + 40 * e, o = view.getUint32(a + 32, true); streams[b.subarray(a, a + 24).toString("latin1").replace(/\0+$/, "")] = b.buffer.slice(b.byteOffset + o, b.byteOffset + o + view.getUint32(a + 36, true)); }
const mixed = { high: new Uint32Array(streams.h3_high), low: new Uint32Array(streams.h3_low), latitudeE7: new Int32Array(streams.latitude_e7), longitudeE7: new Int32Array(streams.longitude_e7), accessOffsets: new Uint32Array(streams.access_offsets), accessStations: new Int32Array(streams.access_stations), accessSeconds: new Uint16Array(streams.access_seconds) };
mixed.count = mixed.high.length;
const packed = new Uint8Array(fs.readFileSync(file)), native = new Uint16Array(new Uint8Array(fs.readFileSync(valuesFile)).buffer), codec = await WebAssembly.compile(fs.readFileSync(wasm));
let largest = 0; const instantiate = WebAssembly.instantiate; let instance; WebAssembly.instantiate = async (...given) => (instance = await instantiate(...given));
const read = async (bytes, tiles = mixed) => { const result = await decodeListFile(bytes, codec, tiles, mixed.count); largest = Math.max(largest, instance.exports.memory.buffer.byteLength); return result; };
const times = []; let result; for (let i = 0; i < 3; i++) { result = null; const from = performance.now(); result = await read(packed); times.push(((performance.now() - from) / 1000).toFixed(2)); }
if (!result) throw new Error("not read");
let wrong = 0; for (let i = 0; i < native.length; i++) wrong += result.sixteenths[i] !== native[i];
console.log(`${file.split("/").pop()}: ${wrong} of ${native.length} values differ from the native ones; ${times.join(", ")} s; reader's memory ${(largest / 1048576).toFixed(0)} MB, values ${(result.sixteenths.byteLength / 1048576).toFixed(0)} MB; gaps ${result.gaps.map((g) => g.tiles.length)}`);
// The coarse set: round 0 alone, its tiles renumbered.
const picked = []; for (let i = 0; i < mixed.count; i++) if (((mixed.high[i] >>> 20) & 15) !== 9 || ((mixed.low[i] >>> 18) & 7) === 0) picked.push(i);
const coarse = { count: picked.length, high: new Uint32Array(picked.length).fill(8 << 20), low: new Uint32Array(picked.length), latitudeE7: Int32Array.from(picked, (i) => mixed.latitudeE7[i]), longitudeE7: Int32Array.from(picked, (i) => mixed.longitudeE7[i]), accessOffsets: new Uint32Array(picked.length + 1) }, stations = [], seconds = [];
picked.forEach((i, n) => { for (let e = mixed.accessOffsets[i]; e < mixed.accessOffsets[i + 1]; e++) { stations.push(mixed.accessStations[e]); seconds.push(mixed.accessSeconds[e]); } coarse.accessOffsets[n + 1] = stations.length; });
coarse.accessStations = Int32Array.from(stations); coarse.accessSeconds = Uint16Array.from(seconds); largest = 0;
const from = performance.now(), small = await read(packed, coarse); let wrongCoarse = small ? 0 : -1;
if (small) picked.forEach((i, n) => { for (let h = 0; h < 24; h++) wrongCoarse += small.sixteenths[24 * n + h] !== native[24 * i + h]; });
console.log(`  coarse set: ${wrongCoarse} values differ, ${((performance.now() - from) / 1000).toFixed(2)} s, reader's memory ${(largest / 1048576).toFixed(0)} MB`);
if (damage) {
  const outcomes = {}, note = (name, value) => { (outcomes[name] = outcomes[name] || []).push(value ? "READ" : "refused"); }; let seed = 1; const random = (below) => (seed = (seed * 48271) % 2147483647) % below;
  for (let i = 0; i < 200; i++) { const bad = packed.slice(); bad[random(bad.length)] ^= 1 << random(8); note("one bit changed", await read(bad)); }
  for (let i = 0; i < 100; i++) note("cut short", await read(packed.slice(0, random(packed.length))));
  note("empty", await read(new Uint8Array(0))); note("an error page", await read(new TextEncoder().encode("<html>not found</html>".repeat(100)))); note("a file of the old layout", await read(new TextEncoder().encode("GTTSUMS1" + "x".repeat(5000))));
  const change = async (name, edit) => { const other = { ...mixed }; edit(other); note(name, await read(packed, other)); };
  await change("one walk a second longer", (t) => { t.accessSeconds = t.accessSeconds.slice(); t.accessSeconds[1234567]++; });
  await change("one station exchanged", (t) => { t.accessStations = t.accessStations.slice(); t.accessStations[1234567] = t.accessStations[7]; });
  await change("one tile fewer", (t) => { t.count--; });
  await change("one tile moved", (t) => { t.latitudeE7 = t.latitudeE7.slice(); t.latitudeE7[999999] += 1; });
  // Stations with other numbers in the same order: nothing may depend on the numbers.
  const renumbered = { ...mixed, accessStations: mixed.accessStations.map((s) => 700000 - s) }, again = await read(packed, renumbered);
  console.log("  other station numbers:", again && again.sixteenths.every((v, i) => v === result.sixteenths[i]) ? "same values" : "DIFFERENT");
  for (const [name, list] of Object.entries(outcomes)) console.log(`  ${name}: ${list.filter((o) => o === "refused").length} of ${list.length} refused`);
}
