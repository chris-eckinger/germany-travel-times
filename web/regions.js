// The timetables cut into regions (prototype/always-on/README.md): which files there are, and whether they belong to the
// timetables of this visit. regions.json: { format, mark, kinds, tickets, engine, partOfStation, shared: { all, deutschlandticket }, regions: [{ file, box }], pairs, rows }.
// Format 2 has the walks between stops in files of their own, because of their licence: regions: [{ file, walks, box }] and sharedWalks. Here both names of a
// region become one text, "file walks", which regionhelper.js takes apart again: it fetches both at the same time.
import { downloadJson } from "./data.js";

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

function upToDate(regions, mark) {
  if (![1, 2].includes(regions.format) || regions.mark !== mark) throw new Error("made for other timetables");
  if (regions.format === 1) return regions;
  const both = (file, walks) => file + " " + walks;
  return { ...regions, regions: regions.regions.map((region) => ({ ...region, file: both(region.file, region.walks) })), ...(regions.shared ? { shared: Object.fromEntries(Object.entries(regions.shared).map(([ticket, file]) => [ticket, both(file, regions.sharedWalks[ticket])])) } : {}) };
}
// A region file with its walks put back where the engine expects them (made by split_walks.mjs). pieces: the unpacked region file in parts, walks: the unpacked
// file of walks (four numbers: stations, walks, and where the second and third list begin; then the lists). No two pieces of the result share memory: whoever takes them may free each at once.
export function withWalks(pieces, walks) {
  const HEAD_BYTES = 168, FOOTPATHS = 7, SECTIONS = 21; pieces = pieces.filter((piece) => piece.length);
  while (pieces[0].length < HEAD_BYTES && pieces.length > 1) { const first = new Uint8Array(pieces[0].length + pieces[1].length); first.set(pieces[0]); first.set(pieces[1], pieces[0].length); pieces.splice(0, 2, first); }
  const headBytes = pieces[0].slice(0, HEAD_BYTES), head = new Int32Array(headBytes.buffer), [stations, footpaths, second, third] = new Int32Array(walks.buffer, walks.byteOffset, 4), lists = walks.subarray(16), begin = head[SECTIONS + 1];
  if (head[1] !== stations || head[FOOTPATHS]) throw new Error("The walks do not belong to this region");
  head[FOOTPATHS] = footpaths; head[SECTIONS + 2] = begin + second; head[SECTIONS + 3] = begin + third; for (let section = 4; section < 21; section++) head[SECTIONS + section] += lists.length;
  const joined = [headBytes]; let at = 0, length = lists.length, isIn = false;
  for (const piece of pieces) {
    const from = at ? 0 : HEAD_BYTES, cut = begin - at;
    if (!isIn && cut <= piece.length) { joined.push(piece.subarray(from, cut), lists, piece.slice(cut)); isIn = true; } else joined.push(piece.subarray(from));
    at += piece.length; length += piece.length;
  }
  return { pieces: joined, length };
}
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
  } catch (error) { return null; }
}
export const regionsServe = (regions, kindOfDay, ticketMode) => Boolean(regions && regions.kinds.includes(kindOfDay) && regions.tickets.includes(ticketMode));
