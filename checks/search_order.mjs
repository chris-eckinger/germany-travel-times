// The order of the search results when the address search and the page's own station names answer together (a second):
//   node checks/search_order.mjs
import { withOwnStation, belowShown, searchStations } from "../web/search.js";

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
// One entry for a station with several names, every name finds it, and trains come before stops.
const NAMED = [["Paris-Gare-de-Lyon", 48.8447, 2.3736, 1, 0], ["Paris Gare de Lyon Hall 1 - 2", 48.8449, 2.3735, 1, 1], ["Barcelona (Sants)", 41.3798, 2.1393, 0, 2], ["Estación de tren Barcelona-Sants", 41.3799, 2.1410, 1, 3],
  ["Estación de tren Madrid Pta.Atocha - Almudena Grandes", 40.4064, -3.6909, 1, 4], ["Madrid-Puerta de Atocha-Almudena Grandes", 40.4064, -3.6909, 1, 4], ["Lyon Part Dieu", 45.7606, 4.86, 1, 6], ["Lyon Part Dieu", 45.9, 4.86, 0, 7], ["Frankfurt (Main) Hauptbahnhof", 50.107, 8.663, 1, 8], ["Frankfurt (Oder)", 52.336, 14.546, 1, 9]];
const named = { count: NAMED.length, latitudeE7: NAMED.map((one) => one[1] * 1e7), longitudeE7: NAMED.map((one) => one[2] * 1e7), trainStation: NAMED.map((one) => one[3]), canonical: NAMED.map((one) => one[4]), nameOf: (station) => NAMED[station][0], simplifiedNames: null };
for (const [question, expected] of [["Paris Gare de Lyon", "Paris-Gare-de-Lyon"], ["Barcelona-Sants", "Barcelona-Sants"], ["Madrid-Puerta de Atocha", "Madrid-Puerta de Atocha-Almudena Grandes"], ["Madrid Atocha", "Madrid-Puerta de Atocha-Almudena Grandes"], ["Frankfurt am Main Hbf", "Frankfurt (Main) Hauptbahnhof"], ["Frankfurt (Main) Hbf", "Frankfurt (Main) Hauptbahnhof"], ["Frankfurt an der Oder", "Frankfurt (Oder)"]]) {
  const labels = searchStations(named, question, () => true).map((result) => result.label).join("|"), isRight = labels === expected;
  if (!isRight) failed++;
  console.log((isRight ? "ok      " : "FAILED  ") + "stations with several names: " + question + " -> " + labels);
}
console.log(failed ? "FAILED: " + failed : "PASSED"); process.exit(failed ? 1 : 0);
