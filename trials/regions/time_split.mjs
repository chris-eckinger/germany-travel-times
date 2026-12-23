// Where the time of one search goes, region by region, one after another. Lies beside part.mjs (prototype/always-on on the branch always-on-timetables); weekday, all connections.
// Usage: node time_split.mjs <docs> <dump with part_b.i4> <station of the place>
import fs from "node:fs"; import { Part, inflate, link } from "./part.mjs";
const [, , docs, dump, stationText] = process.argv, J = JSON.parse(fs.readFileSync(docs + "/regions.json")), ab = (f) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, i4 = (f) => new Int32Array(ab(f)), ms = () => performance.now();
const part = i4(dump + "/part_b.i4"), rows = i4(dump + "/change_rows.i4"), mod = new WebAssembly.Module(fs.readFileSync(docs + "/" + J.engine)), K = J.regions.length, num = new Int32Array(part.length), n = Array(K).fill(0); for (let s = 0; s < part.length; s++) num[s] = n[part[s]]++;
const TO = new Uint32Array(ab(dump + "/tile_accessOffsets.Uint32Array")), TS = i4(dump + "/tile_accessStations.Int32Array"), TW = new Uint16Array(ab(dump + "/tile_accessSeconds.Uint16Array")), NT = TO.length - 1;
const by = Array.from({ length: K }, () => []); for (let i = 0; i < NT; i++) if (TO[i] < TO[i + 1]) by[part[TS[TO[i]]]].push(i);
const S = new Part(mod, await inflate(ab(docs + "/" + J.shared.all)), [0, 0, 0], 0, rows), station = +stationText, home = part[station], sum = { unpack: 0, tables: 0, scan: [0, 0], tiles: [0, 0], rides: 0 }, own = {}, lines = [];
{ const h = new Part(mod, await inflate(ab(docs + "/" + J.regions[home].file)), [0, 0, 0], 0, rows), l = link(S, h);
  for (const d of [0, 1]) { h.scan(d, [num[station]], [0], []); const a = ms(); S.scan(d, [], [], [{ triples: h.values(d, l[d ? 0 : 1].own), targets: l[d ? 0 : 1].theirs }]); own[d] = S.values(d, Int32Array.from({ length: S.count }, (x, i) => i)); console.log("shared table", d, (ms() - a).toFixed(0), "ms"); } }
for (let r = 0; r < K; r++) {
  const t0 = ms(), packed = await inflate(ab(docs + "/" + J.regions[r].file)), t1 = ms(), p = new Part(mod, packed, [0, 0, 0], 0, rows), t2 = ms(), l = link(S, p); sum.unpack += t1 - t0; sum.tables += t2 - t1;
  const T = by[r].slice(0, 1e9), STEP = 16384, line = [r, p.stations, T.length, t1 - t0, t2 - t1]; let most = 1; for (let a = 0; a < T.length; a += STEP) { let c = 0; for (const i of T.slice(a, a + STEP)) c += TO[i + 1] - TO[i]; most = Math.max(most, c); }
  const O = p.e.allocate(4 * STEP + 4), A = p.e.allocate(4 * most), W = p.e.allocate(4 * most), D = p.put(new Int32Array(STEP).fill(0x3fffffff)), M = p.e.allocate(48 * STEP);
  for (const d of [0, 1]) {
    const k = l[d ? 1 : 0], at = new Map([...k.theirs.keys()].map((i) => [k.theirs[i], k.own[i]])), all = own[d], tr = []; for (let i = 0; i < all.length; i += 3) if (at.has(all[i])) tr.push(all[i], all[i + 1], all[i + 2]); const targets = { }; for (const [x, y] of at) targets[x] = y;
    const a = ms(); p.scan(d, r === home ? [num[station]] : [], r === home ? [0] : [], [{ triples: Int32Array.from(tr), targets }]); const b = ms(); sum.scan[d] += b - a; line.push(b - a); let used = 0;
    for (let x = 0; x < T.length; x += STEP) { const c = Math.min(STEP, T.length - x), o = p.ints(O, c + 1), s = p.ints(A, most), w = p.ints(W, most); let e = 0; for (let i = 0; i < c; i++) { o[i] = e; const t = T[x + i]; for (let q = TO[t]; q < TO[t + 1]; q++) if (part[TS[q]] === r) { s[e] = num[TS[q]]; w[e++] = TW[q]; } } o[c] = e; const y = ms(); p.e.evaluate_tiles(c, O, A, W, D, 0, M); used += ms() - y; }
    sum.tiles[d] += used; line.push(used); }
  lines.push(line);
}
const V={Germany:[47.2,55.1,5.8,15.1],'Rhine-Main':[49.6,50.6,7.8,9.4]};for(const [name,b] of Object.entries(V)){const inside=J.regions.map(({box:q},r)=>q[0]/1e7<b[1]&&q[1]/1e7>b[0]&&q[2]/1e7<b[3]&&q[3]/1e7>b[2]);const f=(k)=>[true,false].map(v=>(lines.filter(l=>inside[l[0]]===v).reduce((a,l)=>a+k.reduce((x,i)=>x+l[i],0),0)/1e3).toFixed(2)).join(' / ');console.log(name,'regions touching the view',inside.filter(Boolean).length,'| seconds in view / rest: unpack+tables',f([3,4]),'scan to',f([5]),'scan from',f([7]),'tiles from',f([8]));}
console.log("region stations tiles | unpack tables | to: scan tiles | from: scan tiles (ms)"); for (const l of lines.sort((a, b) => b[4] - a[4]).slice(0, 8)) console.log(l.map((x) => x.toFixed(0)).join(" "));
console.log("all regions, one after another, seconds: unpack", (sum.unpack / 1e3).toFixed(2), "tables", (sum.tables / 1e3).toFixed(2), "| to: scan", (sum.scan[0] / 1e3).toFixed(2), "tiles", (sum.tiles[0] / 1e3).toFixed(2), "| from: scan", (sum.scan[1] / 1e3).toFixed(2), "tiles", (sum.tiles[1] / 1e3).toFixed(2));
