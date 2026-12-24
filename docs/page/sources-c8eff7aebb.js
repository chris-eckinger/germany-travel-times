// Whose timetables the part of the map in view rests on: one small line in the legend, and the words under a saved or printed picture.
// All countries alike: a country is named when it is in view or a place of the visitor lies in it, the one that fills most of the view first.
// Two licences ask that whoever sees the map learns where the data come from: ODbL (France) and the Mobility Data Licence (Paris, Lyon).
// Where not all names fit into the line, these stay, with their licence, and "and others" or "more" leads to the full list.
import { downloadJson } from "./data-c8eff7aebb.js?v=c8eff7aebb";

// Short names; the full ones with their licences are in countries.json and one tap away. A country without one here is named by its publisher.
const SHORT_NAMES = {
  germany: "DELFI, gtfs.de", luxembourg: "ATP Luxembourg", netherlands: "OVapi", denmark: "Rejseplan", belgium: "De Lijn, STIB, LETEC, SNCB", czechia: "Oběhy", slovakia: "ŽSR, gtfs.sk",
  slovenia: "DUJPP", ireland: "TFI, Translink", finland: "Fintraffic", estonia: "agri.ee", latvia: "ATD, Rīgas satiksme, Vivi", lithuania: "LTSA", sweden: "Trafiklab", norway: "Entur", cyprus: "Traffic4Cyprus",
  iceland: "ASHB", "south-tyrol-trentino": "STA, Trentino trasporti", "great-britain": "DfT, Network Rail", spain: "Renfe, FGC", romania: "Informatică Feroviară", france: "data.gouv.fr",
};
const MUST_BE_SEEN = { france: "ODbL" };
// The additional sets: where each of their sources lies ([west, south, east, north]), in the order of countries.json.
const SET_SOURCES = { "paris-lyon": [{ name: "IDFM", box: [1.44, 48.12, 3.56, 49.24] }, { name: "TCL", box: [4.55, 45.5, 5.25, 46] }] };
const COLUMNS = 24, ROWS = 24;

let outlines = null, boxes = null;
export const loadSourceOutlines = () => downloadJson("overview.json").then((found) => {
  boxes = Object.fromEntries(Object.entries(found).map(([key, rings]) => [key, rings.map((ring) => { const x = ring.map((one) => one[0]), y = ring.map((one) => one[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; })]));
  outlines = found;
});
const isIn = ([west, south, east, north], x, y) => x >= west && x <= east && y >= south && y <= north;
function holds(key, x, y) {
  return outlines[key].some((ring, number) => {
    if (!isIn(boxes[key][number], x, y)) return false;
    let inside = false;
    for (let at = 0, before = ring.length - 1; at < ring.length; before = at++) { const [oneX, oneY] = ring[at], [otherX, otherY] = ring[before]; if ((oneY > y) !== (otherY > y) && x < (otherX - oneX) * (y - oneY) / (otherY - oneY) + oneX) inside = !inside; }
    return inside;
  });
}
// view: [west, south, east, north]; points: [longitude, latitude] each; keys: the countries in use. The countries, the one with the largest share of the view first.
export function countriesSeen(view, points, keys) {
  if (!outlines) return null;
  const [west, south, east, north] = view, share = new Map(), known = keys.filter((key) => outlines[key]);
  const add = (key, much) => share.set(key, (share.get(key) || 0) + much);
  for (let row = 0; row < ROWS; row++) for (let column = 0; column < COLUMNS; column++) {
    const x = west + (column + 0.5) / COLUMNS * (east - west), y = south + (row + 0.5) / ROWS * (north - south), key = known.find((one) => holds(one, x, y)); if (key) add(key, 1);
  }
  // Small ones between the points of the grid: a corner in view is enough.
  for (const key of known) if (!share.has(key) && outlines[key].some((ring) => ring.some(([x, y]) => isIn(view, x, y)))) add(key, 0.1);
  for (const [x, y] of points) { const key = known.find((one) => holds(one, x, y)); if (key) add(key, 0.01); }
  return [...share].sort((first, second) => second[1] - first[1]).map(([key]) => key);
}
// One entry per source: { name, address, licence, licenceAddress, notice, mustBeSeen }. sets: the additional sets in use, as countries.json describes them.
export function sourcesSeen(view, points, keys, countries, sets) {
  const seen = countriesSeen(view, points, keys); if (!seen) return null;
  const [west, south, east, north] = view;
  return seen.flatMap((key) => {
    const timetable = countries[key] && countries[key].timetable;
    const own = { name: SHORT_NAMES[key] || timetable.publisher, address: timetable ? timetable.url : "https://gtfs.de", licence: MUST_BE_SEEN[key] || (timetable ? timetable.licence : "CC BY 4.0"), licenceAddress: timetable ? timetable.licence_url : "https://creativecommons.org/licenses/by/4.0/", mustBeSeen: Boolean(MUST_BE_SEEN[key]) };
    const added = sets.filter((set) => set.country === key).flatMap((set) => set.sources.map((source, number) => ({ source, place: (SET_SOURCES[set.key] || [])[number] })))
      .filter(({ place }) => !place || (place.box[0] <= east && place.box[2] >= west && place.box[1] <= north && place.box[3] >= south) || points.some(([x, y]) => isIn(place.box, x, y)))
      .map(({ source, place }) => ({ name: place ? place.name : source.publisher, address: source.url, licence: "Mobility Data Licence", licenceAddress: source.licence_url, notice: source.notice, mustBeSeen: true }));
    return [own, ...added];
  });
}

const link = (text, address) => { const one = document.createElement("a"); one.textContent = text; one.href = address; one.target = "_blank"; one.rel = "noopener"; return one; };
// Writes the line. One that is too long in any wording begins in the line above it (isLong). As many names as fit, those that must be seen in any case; the button at its end leads to all sources.
export function writeSources(line, sources, button) {
  const write = (shown, start, isTight = false) => {
    line.replaceChildren(start);
    shown.forEach((source, number) => {
      if (number) line.append(", ");
      if (!source.mustBeSeen) { line.append(source.name); return; }
      line.append(link(source.name, source.address));
      // Neighbours under one licence name it once.
      const next = shown[number + 1]; if (!next || !next.mustBeSeen || next.licence !== source.licence) line.append(" (", link(source.licence, source.licenceAddress), ")");
    });
    button.textContent = isTight ? "more" : shown.length < sources.length ? "and others" : "all sources"; line.append(isTight || shown.length < sources.length ? " " : " · ", button);
  };
  line.classList.remove("isLong");
  const needed = sources.filter((source) => source.mustBeSeen), free = sources.filter((source) => !source.mustBeSeen);
  const fits = () => line.scrollWidth <= line.clientWidth;
  // Those with a licence stand together, so that it is named once. A long name that does not fit leaves its room to the next one.
  write(sources.length ? [...needed, ...free] : [], "Timetables: "); if (fits()) return;
  const shown = [...needed];
  for (const source of free) { write([...shown, source], "Timetables: "); if (fits()) shown.push(source); }
  write(shown, "Timetables: "); if (fits()) return;
  write(shown, "Data: "); if (fits()) return;
  write(shown, "Data: ", true); if (!fits()) line.classList.add("isLong");
}
// The same as text, for paper and pictures, where nothing can be tapped.
export const sourcesInWords = (sources) => "Timetables, changed for this map: " + sources.filter((source) => !source.notice).map((source) => (source.mustBeSeen ? source.address.replace(/^https?:\/\/|\/$/g, "") : source.name) + (source.licence.length < 30 ? " (" + source.licence + ")" : "")).join("; ") + "." +
  sources.filter((source) => source.notice).map((source) => " " + source.notice).join("") + [...new Set(sources.filter((source) => source.mustBeSeen).map((source) => source.licenceAddress))].map((address, number) => (number ? ", " : " Licences: ") + address.replace(/^https?:\/\//, "")).join("") + (sources.some((source) => source.mustBeSeen) ? "." : "");
