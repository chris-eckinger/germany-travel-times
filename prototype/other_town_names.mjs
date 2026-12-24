// Writes web/townnames.js: the names of towns in other languages ("Straßburg", "Seville", "Londres") that the page's own station search does not find by itself.
//     node prototype/other_town_names.mjs <site folder> <folder of trains*.json> <GeoNames folder> [least number of people, 40000]
// GeoNames folder: cities15000.zip unpacked, and alternatenames/<country>.zip unpacked to <country>.txt (https://download.geonames.org/export/dump/, CC BY 4.0).
// Only needed again when a country is added. A name is kept if the search does not have the town among its first three answers, but has it under another of the town's names.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [site, trainsFolder, geonames, least = "40000"] = process.argv.slice(2), web = new URL("../web", import.meta.url).pathname, target = path.join(web, "townnames.js");
const LANGUAGES = new Set("en de fr nl lb da sv no nb nn fi et lv lt cs sk sl it es ca pt ro pl hu ga cy".split(" "));
const COUNTRIES = { DE: "germany", LU: "luxembourg", NL: "netherlands", DK: "denmark", BE: "belgium", CZ: "czechia", SK: "slovakia", SI: "slovenia", IE: "ireland", FI: "finland", EE: "estonia", LV: "latvia", LT: "lithuania", SE: "sweden", NO: "norway", CY: "cyprus", IT: "south-tyrol-trentino", GB: "great-britain", FR: "france", ES: "spain", RO: "romania" };
fs.writeFileSync(target, 'export const TOWN_NAMES = "";\n');              // the search is asked without the table
globalThis.fetch = async (address) => { const name = String(address).split("?")[0].replace(/^.*?(?=data\/|trains[a-z-]*\.json|manifest\.json|countries\.json)/, ""), file = path.join(name.startsWith("trains") ? trainsFolder : site, name); return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response("", { status: 404 }); };
globalThis.location ||= new URL("http://localhost/");
const load = (name) => import(pathToFileURL(path.join(web, name)).href);
const { loadStations, searchStations, simplified } = await load("search.js"), { describeCountries, loadCanonicalStations } = await load("countries.js");
const manifest = JSON.parse(fs.readFileSync(path.join(site, "manifest.json"))), index = Object.assign(JSON.parse(fs.readFileSync(path.join(site, "countries.json"))), { setsLeftOut: new Set() });
const countries = describeCountries(index, Object.keys(index.countries), manifest, false), stations = await loadStations(manifest, countries, await loadCanonicalStations(countries));
const lines = (file) => fs.readFileSync(path.join(geonames, file), "utf8").split("\n").map((line) => line.split("\t")), towns = new Map();
for (const [id, name, , , latitude, longitude, , kind, country, , region, , , , people] of lines("cities15000.txt")) if (COUNTRIES[country] && Number(people) >= Number(least) && kind !== "PPLX" && (country !== "IT" || region === "17")) towns.set(id, { name, latitude: Number(latitude), longitude: Number(longitude), people: Number(people), names: [] });
for (const country of Object.keys(COUNTRIES)) for (const [, id, language, name, , , colloquial, historic] of lines(country + ".txt")) if (towns.has(id) && LANGUAGES.has(language) && colloquial !== "1" && historic !== "1") towns.get(id).names.push(name);
const kilometres = (result, town) => Math.hypot((result.latitude - town.latitude) * 111.2, (result.longitude - town.longitude) * 111.3 * Math.cos(town.latitude * Math.PI / 180)), answers = new Map();
const placeOf = (town, name) => { if (!answers.has(name)) answers.set(name, searchStations(stations, name, () => true, true)); return answers.get(name).slice(0, 3).findIndex((result) => kilometres(result, town) < 12); };
const taken = new Set(), written = [];
for (const town of [...towns.values()].sort((first, second) => second.people - first.people)) {
  const names = [...new Set([town.name, ...town.names].filter((name) => !/[(/,]|\b(city|stad|ville|municipality|borough|città) (of|de|di)\b| (city|kommun|town|borough)$|innenstadt/i.test(name)).map(simplified))].filter((name) => name.length > 3);
  const places = names.map((name) => placeOf(town, name)), lower = places.findIndex((place) => place > 0);
  let own = names[places.indexOf(0)];
  if (!own && lower >= 0) { const label = simplified(answers.get(names[lower])[places[lower]].label); own = placeOf(town, label) === 0 ? label : names[lower]; }      // "Forest" in Brussels, not Forest Hill in London: the station's full name
  if (!own) continue;                                                       // no train station of that name
  const others = names.filter((name, number) => places[number] < 0 && !taken.has(name));
  for (const name of others) taken.add(name);
  if (others.length) written.push([own, ...others].join(","));
}
fs.writeFileSync(target, `// Names of towns in other languages, largest town first: "the name the timetable has, other name, other name; next town". Made by prototype/other_town_names.mjs from GeoNames (geonames.org, CC BY 4.0).\nexport const TOWN_NAMES = "${written.join(";")}";\n`);
console.log(written.length, "towns,", taken.size, "names");
