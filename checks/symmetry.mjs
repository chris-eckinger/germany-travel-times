// Symmetry check (TECHNICAL-NOTES 8, step 1, check 2) on the national timetable:
// the "from station A" calculation, read at station B, must equal the "to station B" calculation, read at station A,
// for all 24 hours. Both are the hourly mean, by the time of leaving A, of the earliest arrival at B; they must agree exactly.
// The 1,000 pairs are every combination of 40 random origins and 25 random destinations, so 65 calculations are enough.
// A station as a place means: the station itself and its footpath neighbours (the engine's footpath extension).
// Usage: node checks/symmetry.mjs [seed, default 1] [weekday (default) | friday | saturday | sunday | starter]
// The kinds of day use the real data with their own tables for yesterday, today and tomorrow; "starter" uses the starter's data.
import { randomSource, TO_PLACE, FROM_PLACE } from "./engine_host.mjs";
import { prepare } from "./real_data.mjs";

const ORIGINS = 40, DESTINATIONS = 25;
const random = randomSource(Number(process.argv[2] || 1));
const { host, servedStations, description } = await prepare(process.argv[3] || "weekday");
console.log(description);
// servedStations: stations that some trip of the three days serves
const draw = (count) => { const chosen = new Set(); while (chosen.size < count) chosen.add(servedStations[Math.floor(random() * servedStations.length)]); return [...chosen]; };
const origins = draw(ORIGINS), destinations = draw(DESTINATIONS);

// "from": keep the 24 values at every destination; "to": keep the 24 values at every origin
const started = performance.now();
const fromValues = origins.map((origin) => { host.scan(FROM_PLACE, [[origin, 0]], true); const hourly = host.hourly(); return destinations.map((destination) => hourly.slice(destination * 24, destination * 24 + 24)); });
const toValues = destinations.map((destination) => { host.scan(TO_PLACE, [[destination, 0]], true); const hourly = host.hourly(); return origins.map((origin) => hourly.slice(origin * 24, origin * 24 + 24)); });

let compared = 0, usable = 0, different = 0, largest = 0;
origins.forEach((origin, originIndex) => destinations.forEach((destination, destinationIndex) => {
  for (let hour = 0; hour < 24; hour++) {
    const fromValue = fromValues[originIndex][destinationIndex][hour], toValue = toValues[destinationIndex][originIndex][hour];
    compared++; if (toValue < 1440) usable++;
    if (fromValue !== toValue) { if (different++ < 20) console.log(`  station ${origin} -> station ${destination}, hour ${hour}: "from" gives ${fromValue} min, "to" gives ${toValue} min`); largest = Math.max(largest, Math.abs(fromValue - toValue)); }
  }
}));
console.log(`${ORIGINS * DESTINATIONS} station pairs x 24 hours = ${compared} values, ${usable} of them with a usable connection (below 1440 minutes); ${ORIGINS + DESTINATIONS} calculations in ${((performance.now() - started) / 1000).toFixed(0)} s; engine memory ${host.memoryMegabytes().toFixed(0)} MB`);
if (different) { console.log(`FAILED: ${different} values differ, by up to ${largest} minutes`); process.exit(1); }
console.log("PASSED: every value is the same in both directions");
