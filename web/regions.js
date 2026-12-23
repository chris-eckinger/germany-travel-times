// The timetables cut into regions (prototype/always-on/README.md): which files there are, and whether they belong to the
// timetables of this visit. regions.json: { format, mark, kinds, tickets, engine, partOfStation, shared: { all, deutschlandticket }, regions: [{ file, box }], pairs, rows }.
import { downloadJson } from "./data.js";

// Names the files of the timetables, stations and walks in use. Every file name carries a content hash, so the same mark means the same data.
export function timetableMark(countries, manifest) {
  const names = [], collect = (value) => { if (value && typeof value === "object") { if (typeof value.file === "string") names.push(value.file); else for (const key of Object.keys(value).sort()) collect(value[key]); } };
  collect([manifest.stations, manifest.footpaths, manifest.days, countries.feeds.map(({ stations, footpaths, days }) => [stations, footpaths, days]), countries.links.map(({ footpaths, days, stations }) => [footpaths, days, stations]), countries.groups.map(({ days }) => days)]);
  let mark = 0x811c9dc5, other = 7;
  for (const letter of names.join("\n")) { mark = Math.imul(mark ^ letter.charCodeAt(0), 16777619); other = Math.imul(other, 31) + letter.charCodeAt(0) | 0; }
  return names.length + "-" + (mark >>> 0).toString(16) + (other >>> 0).toString(16);
}
// The region files of this site, or null when there are none for exactly these countries and timetables.
export async function loadRegions(countries, manifest) {
  if (!countries) return null;
  try { const regions = await downloadJson("regions.json"); return regions.format === 1 && regions.mark === timetableMark(countries, manifest) ? regions : null; } catch (error) { return null; }
}
export const regionsServe = (regions, kindOfDay, ticketMode) => Boolean(regions && regions.kinds.includes(kindOfDay) && regions.tickets.includes(ticketMode));
