// node trials/typing-errors/try.mjs <site folder>   How often is the station meant among the first 7, with one typing error? Today's own search against tolerant.mjs.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const site = path.resolve(process.argv[2]) + "/"; globalThis.self = globalThis;
globalThis.fetch = async (address) => new Response(fs.readFileSync(fileURLToPath(String(address))));
const S = await import(pathToFileURL(site + "search.js").href), { tolerantSearch } = await import("./tolerant.mjs"), manifest = JSON.parse(fs.readFileSync(site + "manifest.json")), index = JSON.parse(fs.readFileSync(site + "countries.json"));
const feeds = Object.values(index.countries), data = await import(pathToFileURL(site + "data.js").href); let total = 0; const counts = [];
const homeOnly = process.argv[3] === "home"; let stations;
if (homeOnly) stations = await S.loadStations(manifest); else { const C = await import(pathToFileURL(site + "countries.js").href), full = await C.loadCountryIndex(manifest), all = C.describeCountries(full, Object.keys(full.countries), manifest, true); stations = await S.loadStations(manifest, all, await C.loadCanonicalStations(all)); }
const everywhere = () => true; let begun = performance.now(); S.searchStations(stations, "qqqqq", everywhere); const first = performance.now() - begun;
const names = stations.simplifiedNames, rank = (number) => stations.trainStation[number] ? 0 : 3;
let seed = 7; const random = (below) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return Math.floor(seed / 4294967296 * below); };
const NEAR = { q: "wa", w: "qes", e: "wrd", r: "etf", t: "rzg", z: "tuh", u: "zij", i: "uok", o: "ipl", p: "ol", a: "qsy", s: "adwx", d: "sfec", f: "dgrv", g: "fhtb", h: "gjzn", j: "hkum", k: "jli", l: "ko", y: "xas", x: "ycs", c: "xvd", v: "cbf", b: "vng", n: "bmh", m: "nj" };
const KINDS = { "wrong letter": (w, i) => w.slice(0, i) + (NEAR[w[i]] || "e")[random((NEAR[w[i]] || "e").length)] + w.slice(i + 1), "missing letter": (w, i) => w.slice(0, i) + w.slice(i + 1), "doubled letter": (w, i) => w.slice(0, i) + w[i] + w.slice(i), "swapped letters": (w, i) => i + 1 < w.length ? w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2) : w.slice(0, i - 1) + w[i] + w[i - 1] };
const trains = []; for (let n = 0; n < stations.count; n++) if (stations.trainStation[n] && names[n].split(" ")[0].length >= 5 && !/^\d/.test(names[n])) trains.push(n);
const near = (one, other) => Math.abs(stations.latitudeE7[one] - stations.latitudeE7[other]) < 1e5 && Math.abs(stations.longitudeE7[one] - stations.longitudeE7[other]) < 1.5e5;
const where = (result) => ({ latitudeE7: result.latitude * 1e7, longitudeE7: result.longitude * 1e7 });
const tell = (list) => { list.sort((a, b) => a - b); return `${list[list.length >> 1].toFixed(0)} ms, 9 of 10 below ${list[Math.floor(list.length * .9)].toFixed(0)}, most ${list.at(-1).toFixed(0)}`; };
console.log(`${stations.count} names, ${trains.length} train stations; first search ${first.toFixed(0)} ms`);
for (const [kind, damage] of Object.entries({ "no error": (w) => w, ...KINDS })) {
  let today = 0, tolerant = 0, empty = 0, top = 0; const N = Number(process.argv[4] || 250), t0 = [], t1 = [];
  for (let at = 0; at < N; at++) {
    const meant = trains[random(trains.length)], word = names[meant].split(" ")[0], question = damage(word, 1 + random(word.length - 1));
    const good = (latitude, longitude) => Math.abs(stations.latitudeE7[meant] / 1e7 - latitude) < .01 && Math.abs(stations.longitudeE7[meant] / 1e7 - longitude) < .015;
    let start = performance.now(); const old = S.searchStations(stations, question, everywhere); t0.push(performance.now() - start); today += old.some((r) => good(r.latitude, r.longitude)); empty += !old.length;
    start = performance.now(); const seen = new Set(), list = []; for (const n of tolerantSearch(names, question, rank)) { if (seen.has(names[n])) continue; seen.add(names[n]); if (list.length < 7) list.push(n); } t1.push(performance.now() - start);
    tolerant += list.some((n) => good(stations.latitudeE7[n] / 1e7, stations.longitudeE7[n] / 1e7)); top += list.length > 0 && good(stations.latitudeE7[list[0]] / 1e7, stations.longitudeE7[list[0]] / 1e7);
  }
  console.log(`${kind}: today ${(100 * today / N).toFixed(0)}% (${(100 * empty / N).toFixed(0)}% nothing at all), tolerant ${(100 * tolerant / N).toFixed(0)}% (first line ${(100 * top / N).toFixed(0)}%) | ${tell(t0)} | ${tell(t1)}`);
}
for (const question of ["frankfrut", "mucnhen hbf", "oberusrel", "hambrug altona", "rosenhiem", "kolen", "amsterdm centraal", "zuerich", "strassbourg", "berlin sudkreutz"]) { const seen = new Set(), list = []; for (const n of tolerantSearch(names, question, rank)) if (!seen.has(names[n])) { seen.add(names[n]); list.push(stations.nameOf(n)); } console.log(question, "| today:", S.searchStations(stations, question, everywhere).slice(0, 2).map((r) => r.label).join("; ") || "nothing", "| tolerant:", list.slice(0, 4).join("; ")); }
