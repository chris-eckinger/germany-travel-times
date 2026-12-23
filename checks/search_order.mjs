// The order of the search results when the address search and the page's own station names answer together (a second):
//   node checks/search_order.mjs
import { withOwnStation, belowShown } from "../web/search.js";

const STATIONS = [["Hauptbahnhof (oben)", 48.784, 9.1815, 1], ["München Hbf", 48.1402, 11.5600, 1], ["München Hbf Nord", 48.1420, 11.5590, 0], ["Berlin Hauptbahnhof", 52.5251, 13.3694, 1], ["Darmstadt Nordbahnhof", 49.8926, 8.6549, 1], ["Köln Hbf", 50.9430, 6.9589, 1]];
const stations = { count: STATIONS.length, latitudeE7: STATIONS.map((one) => one[1] * 1e7), longitudeE7: STATIONS.map((one) => one[2] * 1e7), trainStation: STATIONS.map((one) => one[3]), nameOf: (station) => STATIONS[station][0], simplifiedNames: null };
const answer = (label, detail, latitude, longitude) => ({ label, detail, latitude, longitude });
const CASES = [
  ["München Hbf", [answer("München Hbf Gleis 27-36, Starnberger Bahnhof", "station", 48.1418, 11.5566), answer("München Hbf Betriebshof/ICE Werk", "stop", 48.1412, 11.532), answer("Munich Central Station", "station", 48.1406, 11.558), answer("Hotel", "", 48.139, 11.562)], ["München Hbf", "Hotel"]],
  ["Munich Central Station", [answer("Munich Central Station", "station", 48.1406, 11.558)], ["München Hbf"]],
  ["Berlin", [answer("Berlin", "city", 52.517, 13.389), answer("Berliner Straße", "street", 50.1, 8.7)], ["Berlin", "Berlin Hauptbahnhof", "Berliner Straße"]],
  ["Darmstadt Nord", [answer("Darmstadt Nord", "station", 49.8926, 8.6549)], ["Darmstadt Nordbahnhof"]],
  ["Goethestraße 5 Kassel", [answer("Goethestraße 5", "", 51.316, 9.478)], ["Goethestraße 5"]],
  ["Wien Hbf", [answer("Wien Hauptbahnhof", "station", 48.185, 16.376)], ["Wien Hauptbahnhof"]],
];
let failed = 0;
for (const [question, results, expected] of CASES) {
  const labels = withOwnStation(results, stations, question, () => true).map((result) => result.label), isRight = labels.join("|") === expected.join("|");
  if (!isRight) failed++;
  console.log((isRight ? "ok      " : "FAILED  ") + question + " -> " + labels.join(" | "));
}
// What was on the screen while the address search was slow stays first and in its order.
const [hbf, nord] = [answer("München Hbf", "train station", 48.1402, 11.56), answer("Berlin Hauptbahnhof", "train station", 52.5251, 13.3694)];
const kept = belowShown([nord, hbf], [answer("Berlin", "city", 52.517, 13.389), hbf, answer("Goethestraße 5", "", 51.316, 9.478)]).map((result) => result.label).join("|");
if (kept !== "Berlin Hauptbahnhof|München Hbf|Berlin|Goethestraße 5") failed++;
console.log((failed ? "FAILED  " : "ok      ") + "entries on the screen stay in place: " + kept);
console.log(failed ? "FAILED: " + failed : "PASSED"); process.exit(failed ? 1 : 0);
