// Is every file there that the packed page can ask for? Read from its text, without a browser, so it also finds what only a trial or a rare button loads.
//     node checks/site/files_check.js <folder as it will be published>
// Looked through: the links of the HTML pages and the style sheet; in all scripts of the page every module, worker, new URL and every quoted file name; and every
// file name in the lists of the page (countries.json, regions.json, index.json and so on). A script without the stamp in its name counts as missing.
const fs = require("node:fs"), path = require("node:path");
const site = path.resolve(process.argv[2] || ""), page = path.join(site, "page"), missing = [], seen = new Set(), counts = {};
if (!fs.existsSync(path.join(page, "main.js"))) { console.log("FAILED: no page/main.js in this folder"); process.exit(1); }
const NOT_ASKED_FOR = new Set(["read-me.txt", "travel-times-poster.png", "travel-times.png"]);                                         // the name under which the visitor saves a picture
// The new page searches in the files of the regions: the timetables, walks and tiles by country stay named in these two lists, but are not published with it.
const BY_COUNTRY = new Set(["days", "footpaths", "tiles", "walks", "built_for", "engine", "finer_tiles"]), LISTS_BY_COUNTRY = new Set(["countries.json", "manifest.json"]);
const FILE = /^(?:\.{0,2}\/)?[A-Za-z0-9_.\/-]+\.(?:js|json|css|wasm|bin|txt|png|svg|html)$/;
const isThere = (file) => file.startsWith(site) && fs.existsSync(file) && fs.statSync(file).isFile();
const read = (file) => fs.readFileSync(file, "utf8"), json = (file) => JSON.parse(read(file)), local = (address) => address.split(/[?#]/)[0];
const need = (kind, from, name, folders) => { counts[kind] = (counts[kind] || 0) + 1; if (!folders.some((folder) => isThere(path.resolve(folder, name)))) missing.push(`${from}: ${name} (${kind})`); };

for (const name of ["index.html", "classic/index.html", "legal-notice.html", "privacy.html"]) {
  const file = path.join(site, name), text = read(file);
  for (const [, address] of text.matchAll(/(?:href|src)="([^"#]+)"/g)) if (!/^[a-z]+:|^\/\//i.test(address)) { const target = local(address); need("HTML", name, target === "" || target.endsWith("/") ? target + "index.html" : target, [path.dirname(file)]); }
  for (const [, address] of text.matchAll(/fetch\("([^"]+)"/g)) need("HTML", name, local(address), [path.dirname(file)]);
}
for (const [, address] of read(path.join(page, "style.css")).matchAll(/url\(["']?([^"')]+)["']?\)/g)) if (!/^(data|https?):/.test(address) && !address.startsWith("#")) need("style sheet", "style.css", local(address), [page]);

// The folder of the regions this version uses, and the additional sets: parts of names that the scripts put together.
const main = read(path.join(page, "main.js")), scripts = [], open = ["main.js"], sets = (json(path.join(page, "countries.json")).sets || []).map((set) => set.key); let regions = "";
while (open.length) {
  const name = open.pop(); if (seen.has(name)) continue;
  seen.add(name); const text = name === "main.js" ? main : read(path.join(page, name)); scripts.push([name, text]); regions = regions || (text.match(/folder = "(regions-[^"\/]+)\/"/) || [])[1] || "";
  for (const [, found] of text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|new URL\(\s*|importScripts\(\s*)["'`]([^"'`$]+\.js(?:\?[^"'`]*)?)["'`]/g)) { const target = path.normalize(local(found)); need("script", name, target, [page]); if (isThere(path.join(page, target))) open.push(target); }
}
if (!regions || !fs.existsSync(path.join(page, regions))) missing.push(`the folder of the regions: ${regions || "not named in the scripts"}`);
const ofRegions = path.join(page, regions), index = isThere(path.join(ofRegions, "index.json")) ? json(path.join(ofRegions, "index.json")) : {};
if (index.shapes) NOT_ASKED_FOR.add("shapes.bin");                                           // the name of before, only for a list that names none
for (const [name, text] of scripts) {
  const code = text.replace(/^\s*\/\/.*$/gm, "");
  for (const [, found] of code.matchAll(/["']([^"'\s$]+)["']/g)) { const target = local(found); if (FILE.test(target) && !NOT_ASKED_FOR.has(target)) need("name in a script", name, target, [page, ofRegions, site]); }
  for (const [, found] of code.matchAll(/`([^`\s]*\$\{[^`\s]*\.(?:js|json|bin|wasm|png|txt))`/g)) for (const key of sets) { const target = found.replace(/\$\{folder\}/g, "").replace(/\$\{(?:set\.)?key\}/g, key); if (target.includes("${")) missing.push(`${name}: ${found}: this check does not know how the name is put together`); else need("name put together", name, target, [page, ofRegions]); }
}

// The lists: whatever looks like a file in them has to be there, beside the list or in page/.
const lists = [...fs.readdirSync(page).filter((name) => name.endsWith(".json") && name !== "files.json").map((name) => path.join(page, name)), ...(regions ? fs.readdirSync(ofRegions).filter((name) => name.endsWith(".json")).map((name) => path.join(ofRegions, name)) : [])];
for (const file of lists) {
  const from = path.relative(page, file), folders = [path.dirname(file), page], names = new Set();
  const look = (value) => { if (typeof value === "string") { if (FILE.test(value)) names.add(value); } else if (value && typeof value === "object") for (const [key, one] of Object.entries(value)) if (!(LISTS_BY_COUNTRY.has(from) && BY_COUNTRY.has(key))) look(one); }; look(json(file));
  for (const name of names) need("name in a list", from, name, folders);
}
for (const name of json(path.join(page, "files.json"))) need("files.json", "files.json", name, [page]);

console.log(`${scripts.length} scripts, ${lists.length} lists; ` + Object.entries(counts).map(([kind, count]) => `${kind}: ${count}`).join(", "));
for (const one of missing.slice(0, 40)) console.log("MISSING  " + one);
console.log(missing.length ? `FAILED: ${missing.length} missing` : "PASSED: every file is there"); process.exit(missing.length ? 1 : 0);
