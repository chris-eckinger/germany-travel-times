// Regression check: the new engine, used in the starter's simplified setup, gives the results recorded in starter/fixtures/expected.json.
// The simplified setup: direction "to the place"; the place is a station with every station within 640 m in a straight line
// (walking = distance x 1.25 at 4.8 km/h); one weekday table for yesterday, today and tomorrow; no footpath extension of the place.
// Usage: node checks/starter_regression.mjs
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { projectFolder, readStarterData, startEngine, TO_PLACE } from "./engine_host.mjs";

const expected = JSON.parse(fs.readFileSync(path.join(projectFolder, "starter", "fixtures", "expected.json"), "utf8"));
const data = readStarterData();
const host = await startEngine(data.stations);
const table = host.loadTable(data.day);
host.chooseDays(table, table, table);

// The starter's access rule, in the same 32-bit arithmetic as the starter engine.
function starterAccessList(target) {
  const xy = data.stations.xy, round = Math.fround, metresPerSecond = round(round(4.8) / round(3.6)), access = [];
  for (let station = 0; station < data.stations.count; station++) {
    const eastward = round(xy[2 * station] - xy[2 * target]), northward = round(xy[2 * station + 1] - xy[2 * target + 1]);
    const distance = round(Math.sqrt(round(round(eastward * eastward) + round(northward * northward))));
    if (distance <= 640) access.push([station, Math.ceil(round(round(distance * 1.25) / metresPerSecond))]);
  }
  return access;
}

const problems = [];
const tripCount = data.day.trip_hops.length, hopCount = data.day.hop_arrival_station.length;
for (const [key, value] of [["hops", hopCount], ["trips", tripCount], ["stations", data.stations.count]]) if (expected[key] !== value) problems.push(`${key}: expected ${expected[key]}, got ${value}`);
for (const place of Object.keys(expected.resultSha256)) {
  const started = performance.now();
  host.scan(TO_PLACE, starterAccessList(data.named[place]), false);
  const hourly = host.hourly();
  console.log(`${place}: ${((performance.now() - started) / 1000).toFixed(1)} s, engine memory ${host.memoryMegabytes().toFixed(0)} MB`);
  const digest = crypto.createHash("sha256").update(Buffer.from(hourly.buffer, hourly.byteOffset, hourly.byteLength)).digest("hex");
  if (digest !== expected.resultSha256[place]) problems.push(`whole-day result for ${place} differs from the recorded one`);
  for (const trip of expected.checkTrips.filter((item) => item.to === place)) {
    const minutes = hourly[data.named[trip.from] * 24 + 8];
    if (minutes !== trip.minutes) problems.push(`${trip.from} to ${trip.to}: expected ${trip.minutes} min, got ${minutes} min`);
  }
}
if (problems.length) { console.log("FAILED\n  " + problems.join("\n  ")); process.exit(1); }
console.log("PASSED: timetable size, five check trips and both whole-day results match starter/fixtures/expected.json");
