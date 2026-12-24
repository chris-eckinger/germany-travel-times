// Whether the packed page will use its timetables and every additional set (Paris and Lyon): asked with the page's own code, which leaves out a set
// silently when one of its files is missing or was made for other files. Stops with an error then.
//     node checks/sets_are_in.mjs <packed page>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const packed = path.resolve(process.argv[2]), load = (name) => import(pathToFileURL(path.join(packed, name)).href), stop = (text) => { console.error("STOPPED: " + text); process.exit(1); };
globalThis.location = { href: "http://localhost/" };
globalThis.fetch = async (address) => {
  const text = decodeURIComponent(String(address && address.url || address).replace(/[?#].*$/, "")), file = text.startsWith("file:") ? text.slice(7) : path.join(packed, text.replace(/^http:\/\/localhost\//, ""));
  return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response("", { status: 404 });
};
const read = (name) => JSON.parse(fs.readFileSync(path.join(packed, name))), manifest = read("manifest.json"), all = read("countries.json").sets.map((one) => one.key);
const folder = fs.readdirSync(packed).find((name) => /^regions-[0-9a-f]{16}/.test(name)) + "/", { loadCountryIndex } = await load("countries.js"), { openRegions } = await load("regionsets.js");
const found = await openRegions(await loadCountryIndex(manifest), manifest, read(folder + "index.json").mark, folder);
if (!found) stop("regions.json was made for other timetables than those of the site");
if (found.setsLeftOut.length || found.tileSets.length !== all.length) stop("the page would leave out " + (found.setsLeftOut.join(", ") || "an additional set") + ": its files were made for others");
console.log("The page uses " + found.regions.length + " regions, " + found.kinds.length + " kinds of day, " + found.tickets.length + " tickets and all additional sets: " + (all.join(", ") || "none"));
