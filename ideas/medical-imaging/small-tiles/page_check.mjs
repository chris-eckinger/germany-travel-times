// node page_check.mjs SMALL.wasm FILE PLACES: packs with the WebAssembly file, reads in JavaScript, compares with the exact values, and times both
// against what the page does today for a change of the hours (24 numbers a tile).
import { readFileSync } from "node:fs"; import { valuesOf } from "./reader.mjs";
const [wasm, file, placeCount] = process.argv.slice(2), { exports: engine } = new WebAssembly.Instance(new WebAssembly.Module(readFileSync(wasm))), bytes = readFileSync(file), raw = new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2);
const places = Number(placeCount), tiles = raw.length / 24 / places, borders = [15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1439.99], colour = (value) => { let at = 0; while (at < 15 && value > borders[at]) at++; return at; };
const part = (hours) => { const shares = new Float64Array(24); for (const hour of hours) shares[hour] = 1 / hours.length; return shares; }, overall = part([6, 7, 8, 9]).map((one, hour) => .4 * one + .2 * part([10, 11, 12, 13, 14, 15])[hour] + .4 * part([16, 17, 18, 19])[hour]);
const views = { overall, "6-9": part([6, 7, 8, 9]), "16-19": part([16, 17, 18, 19]), night: part([20, 21, 22, 23, 0, 1, 2, 3, 4, 5]), "one hour, 7": part([7]) }, middle = (list) => list.sort((a, b) => a - b)[list.length >> 1];
for (const limits of [[2, .02, 1, .01], [3, .04, 1.5, .015], [5, .06, 2, .02]]) {
  let size = 0; const packing = [], reading = [], today = [], found = Object.fromEntries(Object.keys(views).map((name) => [name, [0, 0, 0]]));
  for (let place = 0; place < places; place++) {
    const own = raw.subarray(place * 24 * tiles, (place + 1) * 24 * tiles), blocks = []; let began = performance.now();
    for (let tile = 0; tile < tiles;) { const count = Math.min(4096 - tile % 4096, tiles - tile); new Uint16Array(engine.memory.buffer, engine.minutes(), 24 * count).set(own.subarray(24 * tile, 24 * (tile + count))); const length = engine.pack(count, 0, ...limits); blocks.push(new Uint8Array(engine.memory.buffer, engine.packed(), length).slice()); size += length; tile += engine.taken(); }
    packing.push(performance.now() - began);
    const got = new Float32Array(tiles), exact = new Float32Array(tiles);
    for (const [name, shares] of Object.entries(views)) {
      began = performance.now(); let at = 0; for (const block of blocks) at += valuesOf(block, shares, got, at); reading.push(performance.now() - began);
      began = performance.now(); for (let tile = 0, from = 0; tile < tiles; tile++, from += 24) { let sum = 0, gap = false; for (let hour = 0; hour < 24; hour++) if (shares[hour] > 0) { const one = own[from + hour]; sum += shares[hour] * one; if (one >= 1440) gap = true; } exact[tile] = gap ? 1440 : sum; } today.push(performance.now() - began);
      for (let tile = 0; tile < tiles; tile++) { if (exact[tile] >= 1440 && got[tile] >= 1440) continue; const off = Math.abs(colour(got[tile]) - colour(exact[tile])); found[name][0]++; found[name][1] += off > 0; found[name][2] = Math.max(found[name][2], off); }
    }
  }
  const perMillion = (list) => (middle(list) / tiles * 1e6).toFixed(1);
  console.log(`limits ${limits}: ${(size / tiles / places).toFixed(2)} bytes a tile; ms per million tiles: packing ${perMillion(packing)}, another part of the day ${perMillion(reading)}, today ${perMillion(today)}`);
  console.log("  other colour (largest, steps): " + Object.entries(found).map(([name, [count, other, most]]) => `${name} ${(100 * other / count).toFixed(2)}% (${most})`).join(", "));
}
