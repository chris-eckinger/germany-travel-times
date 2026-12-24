// What is usual for "How quickly a place opens up", country by country, for the trial of that name (web/openup.js):
//   node prototype/fit_open_up.mjs <measured.json> [<measured.json> ...]          writes web/openuptimes.js
// Each measured file comes from checks/site/open_up_times.js: { country: [residents reached from one home after each of STEPS, ...] }. The same rule for every country: the middle half of its homes. A country with fewer than LEAST homes stays out.
import { readFileSync, writeFileSync } from "node:fs";

const STEPS = [30, 60, 90, 120, 180, 240, 300, 360], LEAST = 20, homes = {}, usual = {};
for (const path of process.argv.slice(2)) for (const [country, list] of Object.entries(JSON.parse(readFileSync(path, "utf8")))) homes[country] = [...(homes[country] || []), ...list.filter(Boolean)];
const at = (sorted, share) => { const place = share * (sorted.length - 1), low = Math.floor(place); return sorted[low] + (place - low) * ((sorted[low + 1] ?? sorted[low]) - sorted[low]); };
const digits = (value) => Number(value.toPrecision(3));
for (const country of Object.keys(homes).sort()) {
  if (homes[country].length < LEAST) { console.log("left out: " + country + ", " + homes[country].length + " homes"); continue; }
  usual[country] = STEPS.map((_, step) => { const sorted = homes[country].map((own) => own[step]).sort((one, other) => one - other); return [digits(at(sorted, 0.25)), digits(at(sorted, 0.75))]; });
  console.log(country.padEnd(22), homes[country].length, usual[country].map((range) => range.join("-")).join("  "));
}
writeFileSync(new URL("../web/openuptimes.js", import.meta.url), "// Made by prototype/fit_open_up.mjs, not by hand. Residents reached after so many minutes, from the lower to the upper quarter of the homes drawn in each country.\nexport const STEPS = " + JSON.stringify(STEPS) + ";\nexport const USUAL_REACH = {\n" + Object.entries(usual).map(([country, ranges]) => "  " + JSON.stringify(country) + ": " + JSON.stringify(ranges)).join(",\n") + "\n};\n");
