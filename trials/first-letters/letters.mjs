// How many letters until the station meant is in the list? The page's own order against "most trains first".
import fs from "node:fs"; import { searchStations } from "./page/search.mjs";
const all = JSON.parse(fs.readFileSync(process.argv[2])), only = process.argv[3], S = all.filter((s) => !only || only === "all" || s.c === only), N = S.length, COUNT = +(process.argv[4] || 1200);
const stations = { count: N, latitudeE7: S.map((s) => s.la * 1e7), longitudeE7: S.map((s) => s.lo * 1e7), trainStation: S.map(() => 1), nameOf: (i) => S[i].n, simplifiedNames: null, canonical: null };
const LET = { "ß": "ss", "ø": "o", "æ": "ae", "œ": "oe", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" };
const simple = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[ßøæœłđðþı]/g, (l) => LET[l]).replace(/[^a-z0-9]+/g, " ").trim();
const names = S.map((s) => simple(s.n)), typed = names.map((n) => n.replace(/^(s u|s|u|bahnhof|bf|gare de|gare d|estacion de tren) /, ""));
const near = (i, r) => Math.abs(S[i].la - r.latitude) < 0.02 && Math.abs(S[i].lo - r.longitude) < 0.03;
const starts = (n, q) => n.startsWith(q) ? 0 : (" " + n).includes(" " + q) ? 1 : 2;
function popular(q, pen) { const f = []; for (let i = 0; i < N; i++) { const k = starts(typed[i], q); if (k < 2) f.push([Math.log(S[i].t + 1) - k * pen, i]); } f.sort((a, b) => b[0] - a[0]);
  const out = []; for (const [, i] of f) { if (out.some((j) => near(i, { latitude: S[j].la, longitude: S[j].lo }) && typed[j].split(" ")[0] === typed[i].split(" ")[0])) continue; out.push(i); if (out.length === 7) break; } return out.map((i) => ({ latitude: S[i].la, longitude: S[i].lo })); }
// Towns: stations that begin with the same word within 20 km. A town weighs what all its trains weigh; its main station (or the busiest one) stands for it.
const MAIN = /\b(hbf|hauptbahnhof|centraal|central|centrale|centralstation|hl n|hlavni nadrazi|hlavna stanica|hovedbanegard|rautatieasema)\b/;
const town = new Int32Array(N).fill(-1), T = [], byWord = new Map();
for (const i of S.map((_, i) => i).sort((a, b) => S[b].t - S[a].t)) { const w = typed[i].split(" ")[0]; const l = byWord.get(w) || byWord.set(w, []).get(w);
  let g = l.find((g) => Math.hypot((S[i].la - T[g].la) * 111, (S[i].lo - T[g].lo) * 111 * Math.cos(S[i].la / 57.3)) < 20); if (g === undefined) { g = T.length; T.push({ la: S[i].la, lo: S[i].lo, t: 0, w: 0, head: i, m: -1, list: [] }); l.push(g); }
  town[i] = g; T[g].t += S[i].t; T[g].w += S[i].w; T[g].list.push(i); if (MAIN.test(names[i]) && T[g].m < 0) T[g].m = i; }
for (const g of T) if (g.m >= 0) g.head = g.m;
function mixed(q, first) { const f = [], seen = new Set(), g = []; for (let i = 0; i < N; i++) { const k = starts(typed[i], q); if (k > 1) continue; f.push([Math.log(S[i].t + 1) - k * 3, i]); if (k === 0 && !seen.has(town[i])) { seen.add(town[i]); g.push([T[town[i]].t, town[i]]); } }
  g.sort((a, b) => b[0] - a[0]); f.sort((a, b) => b[0] - a[0]); const out = [], put = (i) => { if (out.length < 7 && !out.some((j) => Math.abs(S[i].la - S[j].la) < 0.005 && Math.abs(S[i].lo - S[j].lo) < 0.008)) out.push(i); };
  for (const [, n] of g.slice(0, first)) put(starts(typed[T[n].head], q) === 0 ? T[n].head : T[n].list.find((i) => starts(typed[i], q) === 0)); for (const [, i] of f) put(i); return out.map((i) => ({ latitude: S[i].la, longitude: S[i].lo, i })); }
const cum = []; let sum = 0; for (const s of S) cum.push(sum += s.w); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rules = { page: (q) => searchStations(stations, q, () => true, true), popular2: (q) => popular(q, 2), towns4: (q) => mixed(q, 4), towns7: (q) => mixed(q, 7) };
const forTown = process.argv[6] === 'town'; const cache = {}; const L = 10, res = {}; for (const r in rules) res[r] = { seven: new Array(L + 1).fill(0), three: new Array(L + 1).fill(0), one: new Array(L + 1).fill(0), need: 0 }; let ms = 0, calls = 0;
for (let k = 0; k < COUNT; k++) { const x = rnd() * sum; let lo = 0, hi = N - 1; while (lo < hi) { const m = lo + hi >> 1; if (cum[m] < x) lo = m + 1; else hi = m; }
  for (const r in rules) { let need = 0; for (let l = 1; l <= L; l++) { const q = (forTown ? typed[lo].split(' ')[0] : typed[lo]).slice(0, l).trim(), key = r + q; let a = cache[key]; if (!a) { const t0 = performance.now(); a = cache[key] = rules[r](q); if (r === "page") { ms += performance.now() - t0; calls++; } }
    const at = a.findIndex((e) => near(lo, e) || (forTown && T[town[lo]].list.some((i) => near(i, e)))); if (at >= 0) { res[r].seven[l]++; if (at < 3) res[r].three[l]++; if (!at) res[r].one[l]++; if (!need) need = l; } } res[r].need += need || Math.min(typed[lo].length, 12); } }
console.log(only || "all", N, "stations; page rule", (ms / calls).toFixed(1), "ms per question");
for (const r in rules) for (const w of ["seven", "three", "one"]) console.log(r.padEnd(9), w.padEnd(6), res[r][w].slice(1).map((v) => String(Math.round(100 * v / COUNT)).padStart(3)).join(" "), w === "seven" ? "  letters " + (res[r].need / COUNT).toFixed(2) : "");
if (process.argv[5]) for (const q of process.argv[5].split(",")) { const n = (l) => l.map((e) => S[S.findIndex((s) => s.la === e.latitude && s.lo === e.longitude)]?.n || e.label).join(" | "); console.log(q, "\n  towns4:", rules.towns4(q).map((e) => S[e.i].n).join(" | "), "\n  page:", rules.page(q).map((e) => e.label).join(" | "), "\n  trains:", n(rules.popular2(q))); }
