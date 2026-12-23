// The timetables cut into regions (prototype/always-on/README.md): which files there are, and whether they belong to the
// timetables of this visit. regions.json: { format, mark, kinds, tickets, engine, partOfStation, shared: { all, deutschlandticket }, regions: [{ file, box }], pairs, rows }.
import { downloadJson } from "./data-5e8e21d635.js?v=5e8e21d635";

// Names files. Every file name carries a content hash, so the same mark means the same data.
function markOf(values) {
  const names = [], collect = (value) => { if (value && typeof value === "object") { if (typeof value.file === "string") names.push(value.file); else for (const key of Object.keys(value).sort()) collect(value[key]); } };
  collect(values);
  let mark = 0x811c9dc5, other = 7;
  for (const letter of names.join("\n")) { mark = Math.imul(mark ^ letter.charCodeAt(0), 16777619); other = Math.imul(other, 31) + letter.charCodeAt(0) | 0; }
  return names.length + "-" + (mark >>> 0).toString(16) + (other >>> 0).toString(16);
}
// The timetables, stations and walks in use, without the additional sets: those have region files and marks of their own, and regions.json
// is made as if they did not exist.
export const timetableMark = (countries, manifest) => markOf([manifest.stations, manifest.footpaths, manifest.days, countries.parts.map(({ stations, footpaths, days }) => [stations, footpaths, days]), countries.links.map(({ footpaths, days, stations }) => [footpaths, days, stations]), countries.groups.map(({ days }) => days)]);
// An additional set, its walks to the country, and the stations of the country they lead to.
export const setMark = (set, countries) => markOf([set.stations, set.footpaths, set.between, set.days, countries.parts.find((part) => part.key === set.country).stations].map((value) => (typeof value === "string" ? { file: value } : value)));

const upToDate = (regions, mark) => { if (regions.format !== 1 || regions.mark !== mark) throw new Error("made for other timetables"); return regions; };
// The region files of this site, or null when there are none for exactly these countries, their additional sets and timetables. sets: what regionsearch.js
// needs of each set in use. A set without files of its own must not be left out silently: then the page calculates as without regions.
export async function loadRegions(countries, manifest) {
  if (!countries) return null;
  try {
    const regions = upToDate(await downloadJson("regions.json"), timetableMark(countries, manifest));
    if (!countries.sets.length) return regions;
    if (new Set(countries.sets.map((set) => set.country)).size < countries.sets.length) return null;      // two sets of one country: the walks between them are not in any file
    const sets = await Promise.all(countries.sets.map(async (set) => {
      if (!set.between) throw new Error("the walks between the set and its country are not in a file");
      return { ...upToDate(await downloadJson(`regions-set-${set.key}.json`), setMark(set, countries)), key: set.key, offset: set.offset, stationCount: set.stationCount, countryOffset: countries.parts.find((part) => part.key === set.country).offset, between: set.between };
    }));
    const inAll = (name) => regions[name].filter((one) => sets.every((set) => set[name].includes(one)));
    return { ...regions, version: [regions, ...sets].map((one) => one.version).join("-"), kinds: inAll("kinds"), tickets: inAll("tickets"), sets };
  } catch (error) { if (error && error.name === "DownloadError") throw error; return null; }      // no connection is not "no such files"
}
export const regionsServe = (regions, kindOfDay, ticketMode) => Boolean(regions && regions.kinds.includes(kindOfDay) && regions.tickets.includes(ticketMode));
