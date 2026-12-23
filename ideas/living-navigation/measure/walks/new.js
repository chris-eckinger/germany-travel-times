import { buildLevels } from "./tiles.js";
import { fetchDataFile, readContainerDirectory, unpackStream } from "./data.js";
export async function loadNew(m, helpers) {
  const start = performance.now(), sum = (k) => m.new.reduce((s, p) => s + p[k], 0);
  const files = m.new.map((p) => { const f = fetchDataFile("./" + p.file); f.catch(() => {}); return f; });
  const st = readContainerDirectory(await fetchDataFile("./stations.bin")), [module, latitudes, longitudes, residents] = await Promise.all([fetch(new URL("./walks.wasm", import.meta.url)).then((r) => r.arrayBuffer()).then((b) => WebAssembly.compile(b)), unpackStream(st, "latitude_e7"), unpackStream(st, "longitude_e7"), fetchDataFile("./residents.bin").then((b) => unpackStream(readContainerDirectory(b), "population"))]);
  const got = [], times = [0, 0]; let memory = 0, next = 0, first = [], f = 0; for (const p of m.new) { first.push(f); f += p.tiles; }
  await Promise.all([...Array(helpers)].map(async () => { const w = new Worker(new URL("./walkworker.js", import.meta.url)); w.postMessage({ module, latitudes, longitudes });
    while (next < files.length) { const number = next++, buffer = await files[number]; got[number] = await new Promise((ok, no) => { w.onmessage = (e) => ok(e.data); w.onerror = no; w.postMessage({ number, buffer, first: first[number], residents }); }); times[0] += got[number].ms[0]; times[1] += got[number].ms[1]; }
    w.terminate(); }));
  const count = got.reduce((s, g) => s + g.high.length, 0), entries = got.reduce((s, g) => s + g.stations.length, 0); memory = Math.max(...got.map((g) => g.memory));
  const t = { count, high: new Uint32Array(count), low: new Uint32Array(count), latitudeE7: new Int32Array(count), longitudeE7: new Int32Array(count), population: new Uint32Array(count), isFine: new Uint8Array(count), accessOffsets: new Uint32Array(count + 1), accessStations: new Int32Array(entries), accessSeconds: new Uint16Array(entries), sortedNumbers: new Uint32Array(count) };
  let a = 0, e = 0; for (const g of got) { for (const k of ["high", "low", "latitudeE7", "longitudeE7", "population", "isFine"]) t[k].set(g[k], a); for (let i = 0; i < g.high.length; i++) t.accessOffsets[a + i] = e + g.offsets[i]; t.accessStations.set(g.stations, e); t.accessSeconds.set(g.seconds, e); a += g.high.length; e += g.stations.length; } t.accessOffsets[count] = e;
  let p = 0; for (const w of [0, 1]) for (let i = 0; i < count; i++) if (t.isFine[i] === w) t.sortedNumbers[p++] = i;
  t.resolution = 9; t.resolutions = [9, 8]; t.tileSet = "mixed"; t.mixedCount = count; const l = performance.now(); t.levels = buildLevels(t); times.push(performance.now() - l);
  return { tiles: t, ms: performance.now() - start, decode: times.map(Math.round), memory };
}

const KEYS = ["high", "low", "latitudeE7", "longitudeE7", "population", "isFine", "accessOffsets", "accessStations", "accessSeconds", "sortedNumbers"];
export async function loadKept(m, helpers) {
  const start = performance.now(), cache = await caches.open("kept"), found = await cache.match("./finished");
  if (found) { const b = await found.arrayBuffer(), h = new Uint32Array(b, 0, 32), t = { count: h[0], resolution: 9, resolutions: [9, 8], tileSet: "mixed" }, types = [Uint32Array, Uint32Array, Int32Array, Int32Array, Uint32Array, Uint8Array, Uint32Array, Int32Array, Uint16Array, Uint32Array]; KEYS.forEach((k, i) => { t[k] = new types[i](b, h[1 + 2 * i], h[2 + 2 * i]); }); t.levels = buildLevels(t); return { tiles: t, ms: performance.now() - start }; }
  const r = await loadNew(m, helpers), h = new Uint32Array(32), pieces = [h]; h[0] = r.tiles.count; let at = 128; KEYS.forEach((k, i) => { const x = r.tiles[k], pad = -x.byteLength & 7; h[1 + 2 * i] = at; h[2 + 2 * i] = x.length; pieces.push(x, new Uint8Array(pad)); at += x.byteLength + pad; });
  const t = performance.now(); await cache.put("./finished", new Response(new Blob(pieces))); r.decode.push(Math.round(performance.now() - t), at); return r;
}
