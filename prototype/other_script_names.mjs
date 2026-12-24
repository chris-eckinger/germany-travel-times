// Writes web/townscripts.js: the names of towns in Greek and Cyrillic letters (Greek, Russian, Ukrainian, Bulgarian), for the search (search.js: inLatinLetters).
//     node prototype/other_script_names.mjs <GeoNames folder> [least number of people, 15000]
// GeoNames folder: cities15000.txt and one <country>.txt from alternatenames/<country>.zip (https://download.geonames.org/export/dump/, CC BY 4.0). Only needed again when a country is added.
import fs from "node:fs"; import path from "node:path"; import { scriptKey } from "../web/scripts.js";
const [geonames, least = "15000"] = process.argv.slice(2), target = new URL("../web/townscripts.js", import.meta.url).pathname;
const COUNTRIES = "DE LU NL DK BE CZ SK SI IE FI EE LV LT SE NO CY IT GB FR ES RO IS".split(" "), LANGUAGES = new Set(["el", "ru", "uk", "bg"]);
const lines = (file) => fs.readFileSync(path.join(geonames, file), "utf8").split("\n").map((line) => line.split("\t")), towns = new Map();
for (const [id, name, , , , , , kind, country, , region, , , , people] of lines("cities15000.txt")) if (COUNTRIES.includes(country) && Number(people) >= Number(least) && kind !== "PPLX" && (country !== "IT" || region === "17")) towns.set(id, { name, people: Number(people), names: [] });
for (const country of COUNTRIES) for (const [, id, language, name, , , colloquial, historic] of lines(country + ".txt")) if (towns.has(id) && LANGUAGES.has(language) && colloquial !== "1" && historic !== "1") towns.get(id).names.push(name);
const taken = new Set(), written = [];
for (const town of [...towns.values()].sort((first, second) => second.people - first.people)) {      // of two towns of one name the larger one has it
  const names = [...new Set(town.names.filter((name) => !/[(/,;]/.test(name)).map(scriptKey))].filter((name) => /^[\p{Script=Greek}\p{Script=Cyrillic} ]+$/u.test(name) && name.length > 2 && !taken.has(name));
  for (const name of names) taken.add(name);
  if (names.length) written.push([town.name.replace(/[,;"]/g, " "), ...names].join(","));
}
fs.writeFileSync(target, `// Names of towns in Greek and Cyrillic letters, largest town first: "name in Latin letters, other name, other name; next town". Made by prototype/other_script_names.mjs from GeoNames (geonames.org, CC BY 4.0).\nexport const TOWN_SCRIPTS = "${written.join(";")}";\n`);
console.log(written.length, "towns of", towns.size + ",", taken.size, "names");
