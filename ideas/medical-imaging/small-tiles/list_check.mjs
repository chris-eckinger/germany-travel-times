// node list_check.mjs SMALL.wasm FILE PLACES_IN_FILE PLACES_OF_THE_LIST: a list stored as one mean per place (2 bytes a tile) and ONE packed day of the whole list.
//   value(weights, hours) = sum of weights x means of the places + (packed list at these hours - packed list in "Overall")
// Compared with the exact values for the old weights and for changed ones, and with every place packed on its own. Also the time one portion (one block) takes.
import { readFileSync } from "node:fs"; import { valuesOf } from "./reader.mjs";
const [wasm, file, inFile, wanted] = process.argv.slice(2), { exports: engine } = new WebAssembly.Instance(new WebAssembly.Module(readFileSync(wasm))), bytes = readFileSync(file), raw = new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2);
const places = Number(wanted), all = raw.length / 24 / Number(inFile), borders = [15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1439.99], colour = (value) => { let at = 0; while (at < 15 && value > borders[at]) at++; return at; }, limits = [3, .04, 1.5, .015];
const part = (hours) => { const shares = new Float64Array(24); for (const hour of hours) shares[hour] = 1 / hours.length; return shares; }, overall = part([6, 7, 8, 9]).map((one, hour) => .4 * one + .2 * part([10, 11, 12, 13, 14, 15])[hour] + .4 * part([16, 17, 18, 19])[hour]);
const views = { overall, "6-9": part([6, 7, 8, 9]), "16-19": part([16, 17, 18, 19]), night: part([20, 21, 22, 23, 0, 1, 2, 3, 4, 5]), "one hour, 7": part([7]) };
// only tiles that every place of the list reaches in every hour, as only they have a value in every view
const use = []; for (let tile = 0; tile < all; tile++) { let is = true; for (let place = 0; is && place < places; place++) for (let hour = 0; hour < 24; hour++) if (raw[24 * (place * all + tile) + hour] >= 1440) { is = false; break; } if (is) use.push(tile); }
const tiles = use.length, of = (place, tile, hour) => raw[24 * (place * all + use[tile]) + hour], portions = [];
function pack(fill, isSums) { const blocks = []; let size = 0; for (let tile = 0; tile < tiles;) { const count = Math.min(4096 - tile % 4096, tiles - tile), room = isSums ? new Float32Array(engine.memory.buffer, engine.sums(), 24 * count) : new Uint16Array(engine.memory.buffer, engine.minutes(), 24 * count); fill(room, tile, count); const began = performance.now(), length = engine.pack(count, isSums ? 1 : 0, ...limits); portions.push(performance.now() - began); blocks.push(new Uint8Array(engine.memory.buffer, engine.packed(), length).slice()); size += length; tile += engine.taken(); } return { blocks, size }; }
const read = ({ blocks }, shares) => { const out = new Float32Array(tiles); let at = 0; for (const block of blocks) at += valuesOf(block, shares, out, at); return out; };
const meansOf = (place, shares) => { const out = new Float64Array(tiles); for (let tile = 0; tile < tiles; tile++) { let sum = 0; for (let hour = 0; hour < 24; hour++) if (shares[hour]) sum += shares[hour] * of(place, tile, hour); out[tile] = sum; } return out; };
const exact = Object.fromEntries(Object.entries(views).map(([name, shares]) => [name, Array.from({ length: places }, (_, place) => meansOf(place, shares))])), kept = exact.overall.map((means) => means.map((one) => Math.round(one * 32) / 32));
const own = Array.from({ length: places }, (_, place) => pack((room, first, count) => { for (let tile = 0; tile < count; tile++) for (let hour = 0; hour < 24; hour++) room[24 * tile + hour] = of(place, first + tile, hour); }, false));
const list = pack((room, first, count) => { for (let tile = 0; tile < count; tile++) for (let hour = 0; hour < 24; hour++) { let sum = 0; for (let place = 0; place < places; place++) sum += of(place, first + tile, hour); room[24 * tile + hour] = sum / places; } }, true);
console.log(`${places} places, ${tiles} tiles: each on its own ${(own.reduce((sum, one) => sum + one.size, 0) / tiles).toFixed(1)} bytes a tile, together ${(list.size / tiles + 2 * places).toFixed(1)}`);
portions.sort((a, b) => a - b); console.log(`  one portion of up to 4096 tiles: middle ${portions[portions.length >> 1].toFixed(1)} ms, 9 of 10 below ${portions[Math.floor(.9 * portions.length)].toFixed(1)}, longest ${portions.at(-1).toFixed(1)}`);
const changes = { "as packed": 1, "one counts double": 2, "one counts five times": 5, "one removed": 0 }, base = read(list, overall);
for (const [name, more] of Object.entries(changes)) {
  const line = [];
  for (const [view, shares] of Object.entries(views)) {
    const day = read(list, shares), each = own.map((one) => read(one, shares)), found = [[0, 0], [0, 0]];
    for (let changed = 0; changed < places; changed++) { const weights = new Float64Array(places).fill(1); weights[changed] = more; const sum = weights.reduce((a, b) => a + b);
      for (let tile = 0; tile < tiles; tile++) { let truth = 0, together = 0, alone = 0; for (let place = 0; place < places; place++) { truth += weights[place] * exact[view][place][tile]; together += weights[place] * kept[place][tile]; alone += weights[place] * each[place][tile]; }
        const right = colour(truth / sum); [together / sum + day[tile] - base[tile], alone / sum].forEach((value, way) => { const off = Math.abs(colour(value) - right); found[way][0] += off > 0; if (off > found[way][1]) found[way][1] = off; }); } }
    line.push(`${view} ${found.map(([other, most]) => (100 * other / tiles / places).toFixed(1) + "% (" + most + ")").join(" / ")}`);
  }
  console.log(`  ${name}: other colour (largest, steps), together / each on its own: ${line.join("; ")}`);
}
