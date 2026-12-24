// The page's own station search with the real station files: the first letters of ten towns in ten countries, and names typed in full.
//     node checks/station_order.mjs <site folder> <folder of trains*.json> [web folder]
// The towns are fixed; if a timetable update takes a station away or renames it, this check says so.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [site, trainsFolder, web = new URL("../web", import.meta.url).pathname] = process.argv.slice(2);
globalThis.fetch = async (address) => { const name = String(address).split("?")[0].replace(/^.*?(?=data\/|train(?:s|stations)[a-z-]*\.json|manifest\.json|countries\.json)/, ""); const file = path.join(name.startsWith("train") ? trainsFolder : site, name); return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response("", { status: 404 }); };
globalThis.location ||= new URL("http://localhost/");
const load = (name) => import(pathToFileURL(path.join(path.resolve(web), name)).href);
const { loadStations, loadTrainStations, searchStations } = await load("search.js"), { describeCountries, loadCanonicalStations } = await load("countries.js");
const manifest = JSON.parse(fs.readFileSync(path.join(site, "manifest.json"))), index = Object.assign(JSON.parse(fs.readFileSync(path.join(site, "countries.json"))), { setsLeftOut: new Set() });
const countries = describeCountries(index, Object.keys(index.countries), manifest, false), stations = await loadStations(manifest, countries, await loadCanonicalStations(countries));
const FIRST_LETTERS = [["lon", 51.507, -0.128], ["bar", 41.385, 2.17], ["pari", 48.857, 2.35], ["mun", 48.14, 11.56], ["ams", 52.378, 4.9], ["prah", 50.08, 14.43], ["stoc", 59.33, 18.06], ["osl", 59.911, 10.75], ["hels", 60.17, 24.94], ["brat", 48.15, 17.11]];
const IN_FULL = [["frankfurt", 50.107, 8.663], ["par", 50.355, -4.705], ["koln hbf", 50.943, 6.958], ["pasing", 48.15, 11.461], ["halle", 51.477, 11.987], ["barr", 48.408, 7.45], ["lyon", 45.76, 4.86], ["ulm", 48.399, 9.983]];
const kilometres = (result, [, latitude, longitude]) => Math.hypot((result.latitude - latitude) * 111.2, (result.longitude - longitude) * 111.3 * Math.cos(latitude * Math.PI / 180));
let failed = 0; const show = (results) => results.map((result) => result.label).join(" | ");
const check = (wanted, most, results) => { const at = results.slice(0, most).findIndex((result) => kilometres(result, wanted) < 12), isGood = at >= 0; failed += !isGood; console.log(isGood ? "ok    " : "FAILED", wanted[0].padEnd(15), show(results)); };
searchStations(stations, "warm up", () => true, true);
for (const wanted of FIRST_LETTERS) check(wanted, 4, searchStations(stations, wanted[0], () => true, true));
for (const wanted of IN_FULL) check(wanted, 2, searchStations(stations, wanted[0], () => true, true));
// The small files of the first search give the same answers as the large ones.
const small = await loadTrainStations(); console.log("trainstations*.json:", small.count, "train stations");
for (const wanted of FIRST_LETTERS) check(wanted, 4, searchStations(small, wanted[0], () => true, true));
for (const wanted of IN_FULL) check(wanted, 2, searchStations(small, wanted[0], () => true, true));
const first = (list, text) => searchStations(list, text, () => true, true).slice(0, 4), several = Array.from({ length: 300 }, (_, at) => small.nameOf(Math.floor((at + 0.5) * small.count / 300)));
const alike = several.filter((name) => { const large = first(stations, name), light = first(small, name); return large.length === light.length && large.every((one, at) => kilometres(one, [0, light[at].latitude, light[at].longitude]) < 1); }).length;
const isAlike = alike >= 0.95 * several.length; failed += !isAlike; console.log(isAlike ? "ok    " : "FAILED", alike, "of", several.length, "names: the same first four train stations from the small and the large files");
const began = performance.now(); for (const [text] of FIRST_LETTERS) searchStations(stations, text, () => true); console.log("one question, stops included:", ((performance.now() - began) / FIRST_LETTERS.length).toFixed(0), "ms");
console.log(failed ? failed + " FAILED" : "all " + (2 * (FIRST_LETTERS.length + IN_FULL.length) + 1) + " good"); process.exitCode = failed ? 1 : 0;
