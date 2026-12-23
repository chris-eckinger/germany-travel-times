// make.mjs <docs folder> <folder with the page's data.js without ?v= marks> <output folder>: the train stations of all countries in one small file, trains.json.
// Paris and Lyon keep a file of their own because of their licence: trains-paris-lyon.json.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [docs, page, output] = process.argv.slice(2), { readContainerDirectory, unpackStream } = await import(pathToFileURL(path.resolve(page, "data.js")).href);
const files = []; for (const folder of ["page/data", "page/data/countries"]) for (const name of fs.readdirSync(path.join(docs, folder))) if (/(^|-)stations\.[0-9a-f]+\.bin$/.test(name)) files.push(path.join(docs, folder, name));
const decoder = new TextDecoder(), seen = new Set(), parts = { "trains.json": [], "trains-paris-lyon.json": [] };
files.sort((a, b) => /set-/.test(a) - /set-/.test(b));
for (const file of files) {
  const rows = parts[/set-paris-lyon/.test(file) ? "trains-paris-lyon.json" : "trains.json"];
  const container = readContainerDirectory(new Uint8Array(fs.readFileSync(file)).buffer), s = {}; if (!container.streams.names_utf8 || !container.streams.latitude_e7) continue;      // border files hold no names
  for (const name of ["latitude_e7", "longitude_e7", "train_station", "name_offsets", "names_utf8"]) s[name] = await unpackStream(container, name);
  s.train_station.forEach((isTrain, i) => { if (!isTrain) return; const name = decoder.decode(s.names_utf8.subarray(s.name_offsets[i], s.name_offsets[i + 1])), row = [name, Math.round(s.latitude_e7[i] / 1e3), Math.round(s.longitude_e7[i] / 1e3)], key = name + "|" + Math.round(row[1] / 200) + "|" + Math.round(row[2] / 200); if (!seen.has(key)) { seen.add(key); rows.push(row); } });
}
for (const [name, rows] of Object.entries(parts)) {
  rows.sort((a, b) => (a[0] < b[0] ? -1 : 1));      // alike names side by side pack better
  fs.writeFileSync(path.join(output, name), JSON.stringify({ names: rows.map((r) => r[0]).join("\n"), latitudes: rows.map((r) => r[1]), longitudes: rows.map((r) => r[2]) })); console.log(name, rows.length, "train stations");
}
