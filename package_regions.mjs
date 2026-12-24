// Puts the region files (timetables cut into regions, prototype/always-on/README.md) into the packaged site: the last step, after
// package_site.py and package_countries.py.
//   node package_regions.mjs <folder with regions.json and data/regions-*> [site folder: site]
// Refuses files that were made for other timetables, stations or walks than the site has, that are incomplete, or whose contents do not
// fit the hash in their name. The site then stays without region files, and the page calculates as it does without them.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { timetableMark } from "./web/regions.js";
import { describeCountries, loadCountryIndex } from "./web/countries.js";

const [source, site = "site"] = process.argv.slice(2), LARGEST_FILE_BYTES = 25e6;
if (!source) { console.error("usage: node package_regions.mjs <folder with regions.json> [site folder]"); process.exit(2); }
const stop = (reason) => { console.error("STOPPED: " + reason + ". The site has no region files now."); process.exit(1); };
const read = (folder, name) => JSON.parse(fs.readFileSync(path.join(folder, name), "utf8"));
const regions = read(source, "regions.json"), files = [regions.engine, regions.partOfStation, ...Object.values(regions.shared), ...regions.regions.map(({ file }) => file)];
const contents = new Map(files.map((file) => [file, fs.existsSync(path.join(source, file)) ? fs.readFileSync(path.join(source, file)) : null]));

// What an earlier run left behind goes first, so that old and new files never stand side by side.
if (path.resolve(source) !== path.resolve(site)) {
  fs.rmSync(path.join(site, "regions.json"), { force: true });
  for (const name of fs.readdirSync(path.join(site, "data"))) if (name.startsWith("regions-")) fs.rmSync(path.join(site, "data", name));
}

// The mark names every timetable, station and walk file in use, with its content hash; the page compares it in the same way.
// The page's own code reads the site's index; here it gets the files from the folder.
const web = fileURLToPath(new URL("./web/", import.meta.url));
globalThis.fetch = async (file) => { const at = path.join(site, path.relative(web, fileURLToPath(new URL(file)))); return fs.existsSync(at) ? new Response(fs.readFileSync(at)) : new Response(null, { status: 404 }); };
if (!fs.existsSync(path.join(site, "countries.json"))) stop("the site has no countries.json: run package_countries.py first");
const manifest = read(site, "manifest.json"), index = await loadCountryIndex(manifest), countries = index && describeCountries(index, Object.keys(index.countries), manifest, false);
if (!index) stop("the countries of the site could not be read");
if (regions.format !== 1) stop("the files have another format than the page reads");
const mark = timetableMark(countries, manifest);
if (regions.mark !== mark) stop(`the files were made for other timetables, stations or walks (mark ${regions.mark}, the site has ${mark})`);
for (const [file, bytes] of contents) {
  if (!/^data\/regions-[a-z0-9-]+\.(bin|wasm)$/.test(file)) stop("unexpected file name " + file);
  if (!bytes) stop(file + " is missing");
  if (!file.includes("-" + createHash("sha256").update(bytes).digest("hex").slice(0, 10) + ".")) stop(file + " does not fit the hash in its name");
  if (bytes.length > LARGEST_FILE_BYTES) stop(file + " is above 25 MB");
}
for (const [file, bytes] of contents) fs.writeFileSync(path.join(site, file), bytes);
fs.writeFileSync(path.join(site, "regions.json"), JSON.stringify(regions));
console.log(`region files: ${contents.size}, ${([...contents.values()].reduce((sum, bytes) => sum + bytes.length, 0) / 1e6).toFixed(1)} MB; ${regions.kinds.join(", ")}; ${regions.tickets.join(", ")}`);
