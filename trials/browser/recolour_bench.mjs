// Trial: new colours for another daypart: the page's own functions against recolour.c, on made-up sums for 1.6 and 4.5 million tiles. Compares every
// value and colour. node trials/browser/recolour_bench.mjs   (Node runs the same engine as Chrome)
import { readFileSync, mkdtempSync, writeFileSync } from "node:fs"; import { join } from "node:path"; import { tmpdir } from "node:os"; import { pathToFileURL } from "node:url";
const folder = mkdtempSync(join(tmpdir(), "recolour-")), docs = new URL("../../docs/", import.meta.url);
for (const name of ["combine", "settings", "refine"]) writeFileSync(join(folder, name + ".mjs"), readFileSync(new URL(name + ".js", docs), "utf8").replace(/"\.\/(\w+)\.js(\?v=\w+)?"/g, '"./$1.mjs"'));
const { createAccumulator, hourShares, colourNumbersOf, FIELD_ENDS } = await import(pathToFileURL(join(folder, "combine.mjs"))), code = readFileSync(new URL("page/recolour.wasm", import.meta.url));
const parts = [{ hours: [5, 6, 7, 8], weight: 2 }, { hours: [9, 10, 11, 12, 13, 14, 15], weight: 1 }, { hours: [16, 17, 18, 19], weight: 2 }, { hours: [20, 21, 22, 23, 0, 1, 2, 3, 4], weight: 0.5 }];
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1], text = (list) => `${middle(list).toFixed(0)} (${Math.min(...list).toFixed(0)}-${Math.max(...list).toFixed(0)})`;
for (const count of [1619098, 4462934]) {
  const accumulator = createAccumulator(count), minutes = new Uint16Array(24 * count); let seed = 1;
  for (let tile = 0; tile < count; tile++) { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; const base = 10 + (seed >>> 8) % 1000; for (let hour = 0; hour < 24; hour++) minutes[24 * tile + hour] = Math.min(1439, base + (seed >>> hour) % 60); }
  accumulator.setWeight("one", minutes, 3, {}); accumulator.setWeight("two", minutes.map((value) => Math.min(1439, value * 1.3)), 2, {});
  const memory = new WebAssembly.Memory({ initial: 1 }), core = (await WebAssembly.instantiate(code, { env: { memory } })).instance.exports, heap = core.memory, room = (count + 3) & ~3, sumsAt = core.heap_base(), valuesAt = sumsAt + 96 * room, numbersAt = valuesAt + 4 * room, smallAt = (numbersAt + room + 15) & ~15;
  heap.grow(Math.ceil((smallAt + 4096) / 65536) - heap.buffer.byteLength / 65536 + 1); new Float32Array(heap.buffer, sumsAt, 24 * count).set(accumulator.content().sums);
  for (const active of [-1, 0, 1]) {
    const shares = hourShares(parts, active), hours = [...shares.keys()].filter((hour) => shares[hour] > 0), today = [], core1 = []; let values, numbers, low, high;
    for (let run = 0; run < 5; run++) { let at = performance.now(); values = accumulator.values(shares); low = Infinity; high = -Infinity; for (let tile = 0; tile < count; tile++) { const value = values[tile]; if (value === value) { if (value < low) low = value; if (value > high) high = value; } } numbers = colourNumbersOf(values); today.push(performance.now() - at);
      at = performance.now(); new Float64Array(heap.buffer, smallAt, 24).set(hours.map((hour) => shares[hour] * 1 / 5)); new Int32Array(heap.buffer, smallAt + 256, 24).set(hours); new Float32Array(heap.buffer, smallAt + 512, 32).set(FIELD_ENDS); core.recolour(0, sumsAt, room, smallAt, smallAt + 256, hours.length, smallAt + 512, FIELD_ENDS.length, valuesAt, numbersAt, smallAt + 1024); core1.push(performance.now() - at); }
    const ourValues = new Float32Array(heap.buffer, valuesAt, count), ourNumbers = new Uint8Array(heap.buffer, numbersAt, count); let wrong = 0; for (let tile = 0; tile < count; tile++) if (ourValues[tile] !== values[tile] || ourNumbers[tile] !== numbers[tile]) wrong++;
    console.log(`${(count / 1e6).toFixed(1)} M tiles, ${hours.length} hours: today ${text(today)} ms, core ${text(core1)} ms, ${wrong} differ`);
  }
}
