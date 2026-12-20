// Runs the browser engine under Node on the fixture timetable and compares the result with fixtures/expected.json.
// Usage:  node checks/engine_regression.mjs            (from the starter folder; add --write to record new expected values)
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const starterFolder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const siteFolder = path.join(starterFolder, "site");
const expectedPath = path.join(starterFolder, "fixtures", "expected.json");
const writeMode = process.argv.includes("--write");

vm.runInThisContext(fs.readFileSync(path.join(siteFolder, "bench.js"), "utf8"));
const fetchJson = async (name) => { const text = fs.readFileSync(path.join(siteFolder, name), "utf8"); return { value: JSON.parse(text), bytes: text.length }; };

const checkTrips = [
  { from: "Berlin Hbf", to: "Frankfurt Hbf" }, { from: "Köln Hbf", to: "Frankfurt Hbf" }, { from: "Oberursel Bahnhof", to: "Frankfurt Hbf" },
  { from: "München Hbf", to: "Berlin Hbf" }, { from: "Leipzig Hbf", to: "Berlin Hbf" },
];
const outcome = await globalThis.TimetableBench.run({
  fetchJson, keepHourly: true, report: () => {},
  places: [{ name: "Frankfurt Hbf" }, { name: "Berlin Hbf" }],
  origins: ["Berlin Hbf", "Köln Hbf", "Oberursel Bahnhof", "München Hbf", "Leipzig Hbf"], hours: [8],
});

const measured = { hops: outcome.hops, trips: outcome.trips, stations: outcome.stations, checkTrips: [], resultSha256: {} };
for (const result of outcome.results) {
  measured.resultSha256[result.place] = crypto.createHash("sha256").update(Buffer.from(result.hourly.buffer, result.hourly.byteOffset, result.hourly.byteLength)).digest("hex");
  for (const trip of checkTrips.filter((item) => item.to === result.place))
    measured.checkTrips.push({ from: trip.from, to: trip.to, leavingBetween: "08:00-09:00", minutes: result.examples.find((item) => item.from === trip.from).minutes[0] });
  console.log(`${result.place}: ${result.seconds.toFixed(1)} s, engine memory ${result.memoryMegabytes.toFixed(0)} MB`);
}

if (writeMode) {
  const record = Object.assign({ timetable: "Service day Tuesday 15 December 2026, gtfs.de free Germany feed, version latest-free-20261214", note: "Stop to stop, straight-line walking, the same weekday used for yesterday, today and tomorrow." }, measured);
  fs.writeFileSync(expectedPath, JSON.stringify(record, null, 2) + "\n");
  console.log("recorded", expectedPath);
} else {
  const expected = JSON.parse(fs.readFileSync(expectedPath, "utf8"));
  const problems = [];
  for (const key of ["hops", "trips", "stations"]) if (expected[key] !== measured[key]) problems.push(`${key}: expected ${expected[key]}, got ${measured[key]}`);
  expected.checkTrips.forEach((trip, index) => { if (trip.minutes !== measured.checkTrips[index].minutes) problems.push(`${trip.from} to ${trip.to}: expected ${trip.minutes} min, got ${measured.checkTrips[index].minutes} min`); });
  for (const place of Object.keys(expected.resultSha256)) if (expected.resultSha256[place] !== measured.resultSha256[place]) problems.push(`whole-day result for ${place} differs from the recorded one`);
  if (problems.length) { console.log("FAILED\n  " + problems.join("\n  ")); process.exit(1); }
  console.log("PASSED: timetable size, five check trips and both whole-day results match the recorded values");
}
