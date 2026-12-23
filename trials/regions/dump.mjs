// Writes the joined timetable of all countries of a site folder as plain number files, one folder per kind of day.
// Uses the page's own joining (web/countries.js), so the trips are exactly those the page searches.
// Usage: node trials/regions/dump.mjs <site folder> <output folder> [kind ...]
// Output: stations/{offsets,targets,seconds,change_rows}.i4, change_row.u1, canonical.i4, country.u1, xy.f4 (if known), countries.json
//         <kind>/<stream>.bin and <kind>/ticket_flags.bin (the hop flags of "D-Ticket only")
import fs from "node:fs";
import path from "node:path";
import { projectFolder } from "../../checks/engine_host.mjs";

const [site, output, ...kindsAsked] = process.argv.slice(2);
globalThis.fetch = async (address) => {
  const file = path.join(site, decodeURIComponent(String(address).replace(/^file:\/\/[^?]*?\/(data\/|countries\.json|manifest\.json)/, "$1").replace(/\?.*$/, "")));
  return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response("", { status: 404 });
};
const countriesCode = await import(path.join(projectFolder, "web", "countries.js"));
const data = await import(path.join(projectFolder, "web", "data.js"));
const manifest = JSON.parse(fs.readFileSync(path.join(site, "manifest.json"), "utf8"));
const index = await countriesCode.loadCountryIndex(manifest);
const countries = countriesCode.describeCountries(index, Object.keys(index.countries), manifest, false);
const write = (name, array) => { const file = path.join(output, name); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, new Uint8Array(array.buffer, array.byteOffset, array.byteLength)); };
const nameOf = (entry) => (typeof entry === "string" ? entry : entry.file && entry.file.file ? entry.file.file : entry.file);
const stationsFile = nameOf(manifest.stations), footpathsFile = nameOf(manifest.footpaths);

const canonical = await countriesCode.loadCanonicalStations(countries);
write("stations/canonical.i4", canonical);
const footpaths = await countriesCode.loadJoinedFootpaths(countries, footpathsFile, canonical);
for (const name of ["offsets", "targets", "seconds"]) write(`stations/${name}.i4`, footpaths[name]);
const changes = await countriesCode.loadJoinedChangeTimes(countries, stationsFile, canonical);
write("stations/change_row.u1", changes.stationRows); write("stations/change_rows.i4", changes.rows);
const country = new Uint8Array(countries.stationCount);
countries.parts.forEach((part, number) => country.fill(number + 1, part.offset, part.offset + part.stationCount));
write("stations/country.u1", country);
const files = [stationsFile, ...countries.parts.map((part) => part.stations.file)];
let at = 0; const positions = {};
for (const file of files) {
  const container = data.readContainerDirectory(await data.fetchDataFile(file));
  if (!at) console.log("streams of a station file:", Object.entries(container.streams).map(([name, stream]) => `${name}:${stream.type.name}:${stream.count}`).join(" "));
  for (const name of Object.keys(container.streams)) if (/lat|lon|xy|x$|y$/.test(name)) (positions[name] ||= []).push([at, await data.unpackStream(container, name)]);
  at += container.header.stationCount;
}
for (const [name, parts] of Object.entries(positions)) {
  const width = Math.round(parts[0][1].length / manifest.stations.count), all = new parts[0][1].constructor(width * countries.stationCount);
  for (const [first, values] of parts) all.set(values, width * first);
  write(`stations/${name}.${all.constructor.name}`, all);
}
const about = { countries: ["germany", ...countries.keys], stations: countries.stationCount, links: countries.links.length, groups: countries.groups.length, days: {} };
for (const kind of kindsAsked.length ? kindsAsked : Object.keys(manifest.days)) {
  for (const mode of ["all", "deutschlandticket"]) {
    const arrays = {}, joined = await countriesCode.openJoinedTimetable(countries, nameOf(manifest.days[kind]), kind, canonical, mode);
    const lists = await joined.fill((name, Type, count) => { arrays[name] = new Type(count); return () => arrays[name]; });
    if (mode === "all") {
      for (const [name, array] of Object.entries(arrays)) write(`${kind}/${name}.bin`, array);
      for (const [name, list] of Object.entries(lists)) write(`${kind}/${name}.bin`, Int32Array.from(list));
      about.days[kind] = { trips: joined.tripCount, hops: joined.hopCount };
    } else write(`${kind}/ticket_flags.bin`, arrays.hop_flags);
  }
  console.log(kind, about.days[kind]);
}
fs.writeFileSync(path.join(output, "about-" + (kindsAsked.join("-") || "all") + ".json"), JSON.stringify(about));
