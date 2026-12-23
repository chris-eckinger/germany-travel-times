// Finland: which trips found by calendar_end.py have no counterpart in the published map?
// Call: node calendar_end.mjs PROJECT_FOLDER FOLDER
// Counterpart: a direct ride within 15 minutes, stops within 500 m (start) and 900 m (end), over the whole route or half of it.
import fs from "node:fs"; const [T, D] = process.argv.slice(2); const { load } = await import(T + "/independent-tests/connections.mjs"); const data = await load(["finland"], "weekday");
const shift = 3600, n = data.trip.length; console.log("rides", n);
const csv = (l) => l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map((x) => x.replace(/,$/, "").replace(/^"|"$/g, ""));
const S = {}; for (const l of fs.readFileSync(D + "/stops.txt", "utf8").split("\n").slice(1)) { const c = csv(l); if (c.length > 7) S[c[0]] = [c[1], +c[6], +c[7]]; }
const trips = {}; for (const l of fs.readFileSync(D + "/lost.txt", "utf8").split("\n")) { if (!l) continue; const c = csv(l); (trips[c[20]] ||= []).push([+c[21], c[2], c[3], c[10]]); }
const info = {}; for (const l of fs.readFileSync(D + "/lost.tsv", "utf8").split("\n")) { const c = l.split("\t"); if (c[1]) info[c[0]] = c; }
const cellOf = (a, b) => Math.floor(a / .005) + ":" + Math.floor(b / .01), far = (a, b, c, d) => Math.hypot((a - c) * 111200, (b - d) * 111200 * Math.cos(a * Math.PI / 180));
const byCell = new Map(), byTrip = new Map(); for (let i = 0; i < n; i++) { const s = data.from[i], k = cellOf(data.latitude[s], data.longitude[s]); if (!byCell.has(k)) byCell.set(k, []); byCell.get(k).push(i); const t = data.trip[i]; if (!byTrip.has(t)) byTrip.set(t, []); byTrip.get(t).push(i); }
const sec = (t) => { const [h, m, s] = t.split(":").map(Number); return h * 3600 + m * 60 + s; };
const direct = (a, b, dep, slack) => { const x = Math.floor(a[1] / .005), y = Math.floor(a[2] / .01); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const h of byCell.get((x + i) + ":" + (y + j)) || []) { if (Math.abs(data.leaves[h] + shift - dep) > slack) continue; const s = data.from[h]; if (far(a[1], a[2], data.latitude[s], data.longitude[s]) > 500) continue; for (const r of byTrip.get(data.trip[h])) if (data.arrives[r] >= data.arrives[h]) { const e = data.to[r]; if (far(b[1], b[2], data.latitude[e], data.longitude[e]) < 900) return true; } } return false; };
const count = {}, list = []; for (const [id, rows] of Object.entries(trips)) { rows.sort((p, q) => p[0] - q[0]); const f = rows[0], l = rows.at(-1), a = S[f[2]], b = S[l[2]], g = info[id]; if (!a || !b || !g) continue; const mid = S[rows[rows.length >> 1][2]], hm = sec(rows[rows.length >> 1][1]); const c = count[g[1]] ||= [0, 0]; c[0]++; if (!direct(a, b, sec(f[1]), 900) && !direct(a, mid, sec(f[1]), 900) && !direct(mid, b, hm, 900)) { c[1]++; list.push([g[1], g[2], g[3], f[1], a[0], l[3], b[0], rows.length]); } }
for (const [g, c] of Object.entries(count).sort((x, y) => y[1][1] - x[1][1])) if (c[1]) console.log(g, c.join(" / "));
console.log("trips", Object.keys(trips).length, "without a counterpart", list.length); fs.writeFileSync(D + "/really.tsv", list.map((r) => r.join("\t")).join("\n"));
