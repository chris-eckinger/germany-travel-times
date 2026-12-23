importScripts("../docs/vendor/h3-js.umd.js");
let wasm, stationsAt;
const inflate = async (bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
const T = { "1,0": Uint8Array, "2,0": Uint16Array, "4,0": Uint32Array, "4,1": Int32Array };
async function read(buffer, first) { const v = new DataView(buffer, first), b = new Uint8Array(buffer, first), out = {}, jobs = []; for (let i = 0; i < v.getUint32(12, true); i++) { const a = 64 + 40 * i; let name = ""; for (let j = a; b[j]; j++) name += String.fromCharCode(b[j]); const o = v.getUint32(a + 32, true), n = v.getUint32(a + 36, true), type = T[b[a + 24] + "," + b[a + 25]]; jobs.push(inflate(b.subarray(o, o + n)).then((x) => { out[name] = new type(x.buffer); })); } await Promise.all(jobs); return out; }
let latitudes, longitudes;
onmessage = async ({ data }) => {
  if (data.module) { wasm = (await WebAssembly.instantiate(data.module, {})).exports; latitudes = data.latitudes; longitudes = data.longitudes; return; }
  const buffer = data.buffer, h = new Uint32Array(buffer, 0, 8), [xl, n, ns, cw, sw, a, b] = h, s = await read(buffer.slice(32, 32 + xl), 0), t0 = performance.now();
  const total = n + ns - ns / 7, high = new Uint32Array(total), low = new Uint32Array(total), latitudeE7 = new Int32Array(total), longitudeE7 = new Int32Array(total), population = new Uint32Array(total), isFine = new Uint8Array(total);
  wasm.reset(); const put = (x) => { const p = wasm.take(x.byteLength); new Uint8Array(wasm.memory.buffer, p, x.byteLength).set(new Uint8Array(x.buffer, x.byteOffset, x.byteLength)); return p; }, room = (m) => wasm.take(m);
  wasm.stations(put(latitudes), put(longitudes));
  const cla = new Int32Array(n), clo = new Int32Array(n), fla = new Int32Array(ns), flo = new Int32Array(ns), split = new Int32Array(n), key = [0, 0]; let l = 0, at = 0, f = 0;
  const place = (lo, hi) => { key[0] = lo; key[1] = hi; const p = h3.cellToLatLng(key); return [Math.round(p[0] * 1e7), Math.round(p[1] * 1e7)]; };
  for (let i = 0; i < n; i++) { l = (l + s.h3_low_steps[i]) >>> 0; const hi = s.h3_high[i]; split[i] = s.split[i >> 3] >> (i & 7) & 1; const p = place(l, hi); cla[i] = p[0]; clo[i] = p[1];
    if (!split[i]) { high[at] = hi; low[at] = l; latitudeE7[at] = p[0]; longitudeE7[at] = p[1]; population[at++] = data.residents[data.first + i]; continue; }
    const fh = (hi + (1 << 20)) >>> 0, base = (l & ~(7 << 18)) >>> 0;
    for (let c = 0; c < 7; c++) { const lo = (base | (c << 18)) >>> 0, q = c ? place(lo, fh) : p; high[at] = fh; low[at] = lo; latitudeE7[at] = fla[f] = q[0]; longitudeE7[at] = flo[f] = q[1]; isFine[at] = 1; population[at++] = s.population[f++]; } }
  const t1 = performance.now(), entries = cw + sw, oo = room(4 * total + 4), os = room(4 * entries), ot = room(2 * entries), B = new Uint8Array(buffer, 32 + xl + (-xl & 3));
  const args = [put(cla), put(clo), put(split), put(fla), put(flo), put(B.subarray(0, a)), put(B.subarray(a, a + b))];
  const m = wasm.decode(n, args[0], args[1], args[2], cw, ns, args[3], args[4], sw, args[5], args[6], oo, os, ot), M = wasm.memory.buffer;
  const o = { number: data.number, high, low, latitudeE7, longitudeE7, population, isFine, offsets: new Uint32Array(M, oo, total + 1).slice(), stations: new Int32Array(M, os, m).slice(), seconds: new Uint16Array(M, ot, m).slice(), ms: [t1 - t0, performance.now() - t1], memory: M.byteLength };
  postMessage(o, ["high", "low", "latitudeE7", "longitudeE7", "population", "isFine", "offsets", "stations", "seconds"].map((k) => o[k].buffer));
};
