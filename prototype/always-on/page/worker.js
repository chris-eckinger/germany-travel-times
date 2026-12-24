// One engine that works through parts of the network, one after the other. Prototype.
let e, rows, pairs, instanceBytes = 0; const PAGE = 262144, NEVER = 0x3fffffff; const packed = new Map(); let keepPacked = true, downloaded = 0;
const u8 = () => new Uint8Array(e.memory.buffer), ints = (at, count) => new Int32Array(e.memory.buffer, at, count), check = (r) => { if (r < 0) throw new Error("engine " + r); return r; };
async function get(name) { if (packed.has(name)) return packed.get(name); const response = await fetch("data/" + name), b = await response.arrayBuffer(); downloaded += b.byteLength; packed.set(name, b); return b; }
async function inflateInto(name) { const reader = new Blob([await get(name)]).stream().pipeThrough(new DecompressionStream("deflate")).getReader(), pieces = []; let length = 0; for (;;) { const { done, value } = await reader.read(); if (done) break; pieces.push(value); length += value.length; } return { pieces, length }; }
const place = ({ pieces, length }) => { const at = e.allocate(length); let to = at; const bytes = u8(); for (const piece of pieces) { bytes.set(piece, to); to += piece.length; } return at; };
const putInts = (a) => { const at = e.allocate(4 * a.length + 4); ints(at, a.length).set(a); return at; };
let now = null; // the part in the engine
async function load(kind, r, days, ticket, wantTiles) {
  const name = kind === "shared" ? "overlay-0" + ticket + ".bin" : "region-" + String(r).padStart(2, "0") + ".bin", key = name + days + ticket; if (now && now.key === key && (now.tiles || !wantTiles)) return now;
  const [data, tileData] = await Promise.all([inflateInto(name), wantTiles ? inflateInto("tiles-" + String(r).padStart(2, "0") + ".bin") : null]);
  now = null; e.reset_engine(); const file = place(data), head = ints(file, 64).slice(), kinds = [...new Set(days)], room = kinds.reduce((s, k) => s + head[17 + k], 0), p = { key, r, stations: head[1] };
  check(e.packed_stations(file, room, rows.length / 4, putInts(rows))); const tables = new Map();
  for (const k of kinds) { const only = days.filter((d) => d === k).length === 1 ? days.indexOf(k) : -1; tables.set(k, check(e.packed_table(file, k, kind === "shared" ? 0 : ticket, only === 0 ? 86400 : 0, only === 2 ? 86400 : only === 1 ? 172800 : PAGE))); }
  check(e.choose_days(...days.map((k) => tables.get(k)))); const n = p.count = e.crossings(), pair = ints(e.crossing_pairs(), n), time = ints(e.crossing_times(), n), table = ints(e.crossing_tables(), n); p.pair = pair.slice(); p.keys = new Float64Array(n); for (let i = 0; i < n; i++) p.keys[i] = (pair[i] * 4 + table[i]) * 2 ** 20 + time[i]; p.ends = ints(e.crossing_ends(), n).slice();
  p.most = Math.max(3 * n, 4096); p.list = e.allocate(4 * p.most); p.triples = e.allocate(12 * p.most); p.seeds = [0, 0, 0].map(() => e.allocate(4 * p.most)); p.access = [e.allocate(16384), e.allocate(16384)];
  p.index = [new Map(), new Map()]; for (let i = 0; i < n; i++) p.index[kind === "shared" ? 0 : p.ends[i]].set(p.keys[i], i);
  if (wantTiles) p.tiles = readTiles(tileData); return now = p;
}
function readTiles(data, seam) {
  const bytes = new Uint8Array(data.length); let to = 0; for (const x of data.pieces) { bytes.set(x, to); to += x.length; }
  const head = new Int32Array(bytes.buffer, 0, 12), n = head[0], m = head[1]; let at = 48; const start = []; for (let s = 0; s < (seam ? 8 : 6); s++) { start.push(at); at += head[2 + s]; }
  let q; const next = () => { let v = bytes[q++]; if (v < 128) return v; v &= 127; for (let k = 7; ; k += 7) { const b = bytes[q++]; v |= (b & 127) << k; if (b < 128) return v >>> 0; } }, signed = () => { const v = next(); return (v >>> 1) ^ -(v & 1); };
  const lat = new Int32Array(n), lon = new Int32Array(n), ids = new Int32Array(n); q = start[0]; for (let i = 0, l = 0; i < n; i++) lat[i] = l += signed(); q = start[1]; for (let i = 0, l = 0; i < n; i++) lon[i] = l += signed(); q = start[5]; for (let i = 0, l = 0; i < n; i++) ids[i] = l += next();
  const O = e.allocate(4 * n + 4), S = e.allocate(4 * m + 4), W = e.allocate(4 * m + 4); let v = ints(O, n + 1); q = start[2]; for (let i = 0, l = 0; i < n; i++) { v[i] = l; l += next(); } v[n] = m; v = ints(S, m); q = start[3]; for (let i = 0, l = 0; i < m; i++) v[i] = l += signed(); v = ints(W, m); q = start[4]; for (let i = 0; i < m; i++) v[i] = next();
  const t = { n, lat, lon, ids, O, S, W, D: e.allocate(4 * n + 4), step: 20000 }; t.M = e.allocate(48 * t.step);
  if (seam) { const c = head[8] / 4; t.locals = new Int32Array(bytes.slice(start[6], start[6] + 4 * c).buffer); t.regions = new Int32Array(bytes.slice(start[7], start[7] + 4 * c).buffer); } return t;
}
// values given: keys, moments, arrivals
function scan(p, side, direction, stations, seconds, given) {
  let c = 0; const [a, b, d] = p.seeds.map((x) => ints(x, p.most)); for (const g of given) for (let i = 0; i < g.keys.length; i++) { const x = p.index[side].get(g.keys[i]); if (x === undefined) continue; a[c] = p.stations + x; b[c] = g.moments[i] + 3600; d[c++] = g.arrivals[i]; }
  ints(p.access[0], 4096).set(stations); ints(p.access[1], 4096).set(seconds); e.set_seeds(c, ...p.seeds); check(e.scan(direction, stations.length, ...p.access, 1));
}
function values(p, direction, list) { ints(p.list, list.length).set(list); const f = e.crossing_values(direction, list.length, p.list, p.triples), t = ints(p.triples, 3 * f), keys = new Float64Array(f), moments = new Int32Array(f), arrivals = new Int32Array(f); for (let i = 0; i < f; i++) { keys[i] = p.keys[list[t[3 * i]]]; moments[i] = t[3 * i + 1]; arrivals[i] = t[3 * i + 2]; } return { keys, moments, arrivals }; }
// The mean over the chosen hours, for every tile; all 24 hours when "hourly"
function tilesOf(t, at, hourly) {
  const d = ints(t.D, t.n), f = Math.PI / 180e5, cos = Math.cos(at[0] * f); if (at[2]) d.fill(NEVER); else for (let i = 0; i < t.n; i++) { const y = (t.lat[i] - at[0]) * f, x = (t.lon[i] - at[1]) * f * cos, s = Math.ceil(6371008.8 * Math.sqrt(x * x + y * y) * 1.3 / (4.8 / 3.6)); d[i] = s < 86400 ? s : NEVER; }
  const out = new Uint16Array(hourly ? 24 * t.n : t.n); for (let a = 0; a < t.n; a += t.step) { const c = Math.min(t.step, t.n - a); e.evaluate_tiles(c, t.O + 4 * a, t.S, t.W, t.D + 4 * a, 0, t.M); const m = new Uint16Array(e.memory.buffer, t.M, 24 * c); if (hourly) out.set(m, 24 * a); else for (let i = 0; i < c; i++) { let s = 0; for (let h = 0; h < 24; h++) s += m[24 * i + h]; out[a + i] = s / 24 + 0.5; } } return out;
}
let seam = null;
const jobs = {
  async start(m) { e = (await WebAssembly.instantiate(await (await fetch("engine.wasm")).arrayBuffer(), {})).instance.exports; rows = Int32Array.from(m.rows); pairs = m.pairs; return {}; },
  // The place's own region alone: colours for the surroundings, and what the shared table needs
  async home(m) { const p = await load("region", m.r, m.days, m.ticket, true); scan(p, 0, m.direction, m.stations, m.seconds, []); const list = []; for (let i = 0; i < p.count; i++) if (p.ends[i] === (m.direction ? 0 : 1)) list.push(i); const given = values(p, m.direction, list); return { given, minutes: m.paint ? tilesOf(p.tiles, m.at, false) : null, lat: p.tiles.lat, lon: p.tiles.lon }; },
  async shared(m) {
    const p = await load("shared", 0, m.days, m.ticket, false); scan(p, 0, m.direction, [], [], m.given); const all = [...Array(p.count).keys()], v = values(p, m.direction, all), byRegion = {};
    for (let i = 0; i < v.keys.length; i++) { const pair = Math.floor(v.keys[i] / 2 ** 22), r = pairs[2 * pair + (m.direction ? 1 : 0)]; (byRegion[r] = byRegion[r] || []).push(i); } const out = {}; for (const r in byRegion) { const l = byRegion[r]; out[r] = { keys: Float64Array.from(l, (i) => v.keys[i]), moments: Int32Array.from(l, (i) => v.moments[i]), arrivals: Int32Array.from(l, (i) => v.arrivals[i]) }; } return { byRegion: out }; },
  async region(m) {
    const t0 = performance.now(), p = await load("region", m.r, m.days, m.ticket, true), t1 = performance.now(); scan(p, m.direction ? 1 : 0, m.direction, m.stations || [], m.seconds || [], m.given ? [m.given] : []); const t2 = performance.now(), minutes = tilesOf(p.tiles, m.at, m.hourly), t3 = performance.now(); let hand = null;
    if (m.seam && m.seam.length) { const at = putInts(m.seam), l = e.allocate(4 * m.seam.length), total = e.gather_profiles(m.seam.length, at, l, 0), out = e.allocate(8 * total + 8); e.gather_profiles(m.seam.length, at, l, out); hand = { lengths: ints(l, m.seam.length).slice(), pairs: ints(out, 2 * total).slice() }; }
    return { minutes, hand, lat: p.tiles.lat, lon: p.tiles.lon, ids: m.hourly ? p.tiles.ids : null, times: [t1 - t0, t2 - t1, t3 - t2] }; },
  // One region for several places: loaded once, the weighted sum over the places comes back. Values capped at 24 hours, as for one place.
  async regionMany(m) {
    const p = await load("region", m.r, m.days, m.ticket, true), sum = new Float32Array(p.tiles.n), hands = [], mark = null; const at = m.seam.length ? putInts(m.seam) : 0, l = m.seam.length ? e.allocate(4 * m.seam.length) : 0; let out = 0, room = 0;
    for (const q of m.places) { scan(p, m.direction ? 1 : 0, m.direction, q.stations || [], q.seconds || [], q.given ? [q.given] : []); const v = tilesOf(p.tiles, q.at, false); for (let i = 0; i < v.length; i++) sum[i] += v[i] * q.weight;
      if (m.seam.length) { const total = e.gather_profiles(m.seam.length, at, l, 0); if (total > room) { room = 2 * total; out = e.allocate(8 * room); } e.gather_profiles(m.seam.length, at, l, out); hands.push({ lengths: ints(l, m.seam.length).slice(), pairs: ints(out, 2 * total).slice() }); } }
    p.dirty = true; now = null; return { minutes: sum, hands, lat: p.tiles.lat, lon: p.tiles.lon, ids: m.ids ? p.tiles.ids : null }; },
  async seamMany(m) {
    const d = await inflateInto("tiles-seam.bin"); now = null; e.reset_engine(); const t = readTiles(d, true), n = t.locals.length; check(e.set_stations(n, putInts(new Int32Array(n + 1)), putInts([0]), putInts([0]))); check(e.set_change_times(putInts(new Int32Array(n / 4 + 1)), 1, putInts([60, 60, 60, 0]))); const sum = new Float32Array(t.n), l = e.allocate(4 * n), mostPairs = Math.max(...m.places.map((q) => q.hands.reduce((a, h) => a + h.pairs.length, 0))), b = e.allocate(4 * mostPairs + 8);
    for (const q of m.places) { e.clear_profiles(m.direction); let a = 0; for (const h of q.hands) { ints(l, h.lengths.length).set(h.lengths); ints(b, h.pairs.length).set(h.pairs); check(e.put_profiles(a, h.lengths.length, l, b)); a += h.lengths.length; } const v = tilesOf(t, q.at, false); for (let i = 0; i < v.length; i++) sum[i] += v[i] * q.weight; }
    return { minutes: sum, lat: t.lat, lon: t.lon, ids: m.ids ? t.ids : null }; },
  async seamList() { const d = await inflateInto("tiles-seam.bin"); now = null; e.reset_engine(); const t = readTiles(d, true); return { locals: t.locals, regions: t.regions }; },
  async seam(m) {
    const d = await inflateInto("tiles-seam.bin"); now = null; e.reset_engine(); const first = readTiles(d, true), n = first.locals.length; check(e.set_stations(n, putInts(new Int32Array(n + 1)), putInts([0]), putInts([0]))); check(e.set_change_times(putInts(new Int32Array(n / 4 + 1)), 1, putInts([60, 60, 60, 0]))); e.clear_profiles(m.direction); let at = 0;
    const l = m.hands.map((h) => [putInts(h.lengths), putInts(h.pairs), h.lengths.length]); e.clear_profiles(m.direction); for (const [a, b, c] of l) { check(e.put_profiles(at, c, a, b)); at += c; } return { minutes: tilesOf(first, m.at, m.hourly), lat: first.lat, lon: first.lon, ids: m.hourly ? first.ids : null }; },
};
onmessage = async ({ data }) => { try { const r = await jobs[data.job](data), move = []; const walk = (x) => { if (ArrayBuffer.isView(x)) { if (x.buffer.byteLength && !move.includes(x.buffer)) move.push(x.buffer); } }; if (r.minutes) walk(r.minutes); if (r.hand) { walk(r.hand.lengths); walk(r.hand.pairs); } postMessage({ id: data.id, ...r, downloaded, memory: e.memory_bytes() }, move); } catch (error) { postMessage({ id: data.id, error: String(error.stack || error) }); } };
