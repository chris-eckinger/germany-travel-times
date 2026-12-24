// The change times of every station that several countries know, against the file of the country it lies in, as that country's
// builder wrote it. Whatever is switched on, they must be those. Where a station lies is worked out here from the page's outlines, not
// from the marks in the packaged files.
//   node checks/countries_changes.mjs <site folder> [<country>,<country>,... ...]        (from the repository folder; without a selection: each country alone, each two and all)
// Exit code 1 if a station has other change times than its country gives it.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const [siteFolder, ...selections] = process.argv.slice(2), NEAR_THE_BORDER = 0.006;                 // degrees; the outlines are simplified, so nearer than this the side is not certain
globalThis.fetch = async (address) => { const file = fileURLToPath(String(address)); return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response("", { status: 404 }); };
const load = (name) => import(pathToFileURL(path.resolve(siteFolder, name)).href);
const page = await load("countries.js"), { readContainerDirectory, unpackStream } = await load("data.js");
const read = async (file, names) => { const bytes = fs.readFileSync(file), container = readContainerDirectory(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), found = {}; for (const name of names) found[name] = await unpackStream(container, name); return found; };
const json = (name) => JSON.parse(fs.readFileSync(path.join(siteFolder, name), "utf8"));
const manifest = json("manifest.json"), index = await page.loadCountryIndex(manifest), names = Object.keys(index.countries);
const STREAMS = ["latitude_e7", "longitude_e7", "names_utf8", "name_offsets", "change_row", "change_rows"];

const own = { germany: await read(path.join(siteFolder, manifest.stations.file.file), STREAMS) }, rings = {};
for (const name of names) {
  // Without a country's own files the published site's do: there every station at home has the change times of its own country.
  const published = () => path.join(process.env.PUBLISHED || "docs", JSON.parse(fs.readFileSync(path.join(process.env.PUBLISHED || "docs", "countries.json"), "utf8")).countries[name].stations.file.file);
  own[name] = await read([`country-data/${name}/built/stations.bin`, `data/${name}/built/stations.bin`].find((file) => fs.existsSync(file)) || published(), STREAMS);
  rings[name] = json(index.countries[name].outline.file || index.countries[name].outline);
}
const germany = JSON.parse(fs.readFileSync("data/walking/work/germany_land.geojson", "utf8")).geometry;
rings.germany = (germany.type === "Polygon" ? [germany.coordinates] : germany.coordinates).flat();
const boxes = Object.fromEntries(Object.entries(rings).map(([name, list]) => [name, list.map((ring) => { let [west, south, east, north] = [180, 90, -180, -90]; for (const [x, y] of ring) { west = Math.min(west, x); east = Math.max(east, x); south = Math.min(south, y); north = Math.max(north, y); } return [west, south, east, north]; })]));
// The country a point lies in for certain, "" if it lies in none or near a border.
function countryAt(x, y) {
  const isIn = (name, x, y) => rings[name].reduce((inside, ring, number) => {
    const [west, south, east, north] = boxes[name][number];
    if (x < west || x > east || y < south || y > north) return inside;
    for (let at = 0, last = ring.length - 1; at < ring.length; last = at++) if ((ring[at][1] > y) !== (ring[last][1] > y) && x < (ring[last][0] - ring[at][0]) * (y - ring[at][1]) / (ring[last][1] - ring[at][1]) + ring[at][0]) inside = !inside;
    return inside;
  }, false);
  const d = NEAR_THE_BORDER;
  return Object.keys(rings).find((name) => [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]].every(([right, up]) => isIn(name, x + right, y + up))) || "";
}
const rowOf = (streams, station) => streams.change_rows.slice(4 * streams.change_row[station], 4 * streams.change_row[station] + 4).join("/");
const nameOf = (streams, station) => new TextDecoder().decode(streams.names_utf8.slice(streams.name_offsets[station], streams.name_offsets[station + 1]));
const places = {};
const placeOf = (country, station) => { const key = country + station; if (!(key in places)) places[key] = countryAt(own[country].longitude_e7[station] / 1e7, own[country].latitude_e7[station] / 1e7); return places[key]; };

if (!selections.length) { for (const [number, one] of names.entries()) { selections.push(one); for (const other of names.slice(number + 1)) if (index.links.some((link) => link.countries.includes(one) && link.countries.includes(other))) selections.push(one + "," + other); } selections.push(names.join(",")); }
let wrong = 0;
for (const selection of selections) {
  const keys = selection.split(","), countries = page.describeCountries(index, keys, manifest, false), canonical = await page.loadCanonicalStations(countries);
  const { stationRows, rows } = await page.loadJoinedChangeTimes(countries, manifest.stations.file.file, canonical);
  const members = new Map(), starts = [["germany", 0, countries.homeStationCount], ...countries.parts.map((part) => [part.key, part.offset, part.stationCount])];
  for (const [country, offset, count] of starts) for (let station = 0; station < count; station++) { const name = canonical[offset + station]; if (!members.has(name)) members.set(name, []); members.get(name).push([country, station]); }
  let checked = 0, unclear = 0, faults = 0;
  for (const [name, group] of members) {
    if (new Set(group.map(([country]) => country)).size < 2) continue;
    const home = group.filter(([country, station]) => placeOf(country, station) === country);
    if (!home.length) { unclear++; continue; }
    checked++;
    const used = Array.from(rows.slice(4 * stationRows[name], 4 * stationRows[name] + 4)).join("/");
    if (home.some(([country, station]) => rowOf(own[country], station) === used)) continue;
    if (++faults <= 6) console.log(`    ${nameOf(own[home[0][0]], home[0][1])} (${home[0][0]}): ${home.map(([country, station]) => rowOf(own[country], station)).join(" or ")} in its own file, ${used} on the page`);
  }
  wrong += faults;
  console.log(`${faults ? "FAILED" : "ok"}: ${selection}: ${checked} joined stations, ${faults} with other change times than in their own country; ${unclear} lie in no country on the page or too near a border to say`);
}
process.exit(wrong ? 1 : 0);
