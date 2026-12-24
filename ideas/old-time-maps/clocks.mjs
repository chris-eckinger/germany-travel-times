// Which country a tile of the joined inputs lies in, and how far its clock is from Germany's.   node clocks.mjs <docs folder of the site> <inputs folder>   writes clock.i8 and countries.txt
import fs from "node:fs"; import { pathToFileURL } from "node:url";
const [site, out] = process.argv.slice(2), index = JSON.parse(fs.readFileSync(site + "/countries.json")), manifest = JSON.parse(fs.readFileSync(site + "/manifest.json"));
index.setsLeftOut = new Set(); globalThis.self = globalThis; const C = await import(pathToFileURL(site + "/countries.js").href), countries = C.describeCountries(index, Object.keys(index.countries), manifest, false);
const total = JSON.parse(fs.readFileSync(out + "/places.json")).tiles, counts = countries.keys.map((key) => index.countries[key].tiles.coarse.tiles), home = total - counts.reduce((a, b) => a + b, 0);
const hours = (zone) => { const at = (z) => Number(new Intl.DateTimeFormat("en-GB", { timeZone: z, hour: "2-digit", hourCycle: "h23" }).format(new Date("2027-01-07T12:00:00Z"))); return at(zone) - at("Europe/Berlin"); };
const clock = new Int8Array(total), lines = [["germany", 0, home, 0].join(" ")]; let from = home;
countries.keys.forEach((key, i) => { const h = hours(index.countries[key].time_zone); clock.fill(h, from, from + counts[i]); lines.push([key, from, from + counts[i], h].join(" ")); from += counts[i]; });
fs.writeFileSync(out + "/clock.i8", clock); fs.writeFileSync(out + "/countries.txt", lines.join("\n") + "\n"); console.log(lines.join("\n"), "\nsets:", countries.sets.map((s) => s.key).join(), "links:", countries.links.length, "groups:", countries.groups.length);
