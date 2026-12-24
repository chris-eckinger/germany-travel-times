import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [site, web, townsFile, out] = process.argv.slice(2);
globalThis.fetch = async (a) => { const n = String(a).split("?")[0].replace(/^.*?(?=data\/|trains[a-z-]*\.json|manifest\.json|countries\.json)/, ""), f = path.join(site, n); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response("", { status: 404 }); };
globalThis.location ||= new URL("http://localhost/");
const load = (n) => import(pathToFileURL(path.join(path.resolve(web), n)).href);
const { loadStations, searchStations } = await load("search.js"), { describeCountries, loadCanonicalStations } = await load("countries.js");
const manifest = JSON.parse(fs.readFileSync(path.join(site, "manifest.json"))), index = Object.assign(JSON.parse(fs.readFileSync(path.join(site, "countries.json"))), { setsLeftOut: new Set() });
const countries = describeCountries(index, Object.keys(index.countries), manifest, false), stations = await loadStations(manifest, countries, await loadCanonicalStations(countries));
const km = (r, t) => Math.hypot((r.latitude - t.lat) * 111.2, (r.longitude - t.lon) * 111.3 * Math.cos(t.lat * Math.PI / 180)), known = new Map();
const found = (t, q) => { if (!known.has(q)) known.set(q, searchStations(stations, q, () => true, true)); const r = known.get(q), at = r.slice(0, 3).findIndex((x) => km(x, t) < 12); return { at, first: r[0] && r[0].label }; };
const simple = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const missing = []; let reachable = 0, towns = 0, names = 0; const per = {};
for (const t of JSON.parse(fs.readFileSync(townsFile))) { towns++; const all = [t.name, ...t.names.map((n) => n[1])]; if (!all.some((q) => found(t, q).at >= 0)) continue; reachable++;
  const by = new Map(); for (const [lang, name] of t.names) { const k = simple(name); (by.get(k) || by.set(k, { name, langs: new Set() }).get(k)).langs.add(lang); }
  for (const { name, langs } of by.values()) { names++; const f = found(t, name); for (const l of langs) { (per[l] ||= [0, 0])[0]++; if (f.at < 0) per[l][1]++; } if (f.at < 0) missing.push({ town: t.name, cc: t.cc, pop: t.pop, name, langs: [...langs].join(), instead: f.first || "nothing" }); } }
console.log({ towns, reachable, names, missing: missing.length }, per); fs.writeFileSync(out, JSON.stringify(missing));
for (const m of missing.slice(0, 150)) console.log(m.cc, Math.round(m.pop / 1e3), m.town, "<-", m.name, "[" + m.langs + "] ->", m.instead);
