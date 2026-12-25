// The list of towns: every town whose tile is coloured on the part of the map in view, with its time, the quickest first. No rule of its own: what the filters grey out is not listed, all else is.
// The towns are in alltowns.json (made by prototype/all_towns.py), loaded when somebody opens the list for the first time.
import { downloadJson } from "./data-e6aa7017bf.js?v=e6aa7017bf";

let loading = null;
export function everyTown() {
  if (!loading) loading = downloadJson("alltowns.json").then(({ names, steps, people, nearby, regions, ofRegion }) => {
    let north = 0, east = 0;
    return names.map((name, number) => { north += steps[2 * number]; east += steps[2 * number + 1]; return { name, latitude: north / 1000, longitude: east / 1000, people: people[number], nearby: nearby[number], region: regions[ofRegion[number]], tile: -1 }; });
  }).catch((error) => { loading = null; throw error; });
  return loading;
}

// Goes through the towns in short slices, so that the page stays quick with fifty thousand of them. rowOf(town): { value, isAbout } if it is listed, null if not, undefined while its
// value is not there yet. isCurrent(): false once a newer list was asked for; then the answer is null. Returns { rows, missing }: the rows by their time, those without a
// connection last; how many towns have no value yet.
const SLICE = 8, order = new Intl.Collator("en");
const nextSlice = () => new Promise((resolve) => setTimeout(resolve, 0));
export async function rowsOf(towns, rowOf, isCurrent) {
  const rows = []; let missing = 0, until = performance.now() + SLICE;
  for (let number = 0; number < towns.length; number++) {
    if (number % 64 === 0 && performance.now() > until) { await nextSlice(); if (!isCurrent()) return null; until = performance.now() + SLICE; }
    const row = rowOf(towns[number]); if (row === undefined) missing++; else if (row) rows.push({ town: towns[number], ...row });
  }
  const timeOf = ({ value }) => (value === value ? Math.round(value) : Infinity);
  for (const row of rows) row.time = timeOf(row);
  rows.sort((one, other) => (one.time === other.time ? 0 : one.time - other.time) || other.town.people - one.town.people || order.compare(one.town.name, other.town.name));
  // Two towns of one name in this list: each with its region.
  const often = new Set(), known = new Set(); for (const { town } of rows) (known.has(town.name) ? often : known).add(town.name);
  for (const row of rows) row.region = often.has(row.town.name) ? row.town.region : "";
  return { rows, missing };
}

const count = (number) => (number ? number.toLocaleString("en") : "");
// A table of the first rows; more follow when somebody scrolls to its end.
const ROWS_AT_ONCE = 100;
export function townTable(box, timeText) {
  const table = document.createElement("table"), head = table.createTHead().insertRow(), body = table.createTBody(); let rows = [], drawn = 0, seen = "";
  const headings = ["Town", "", "People within 1 km", "People in the town"].map((text) => { const cell = document.createElement("th"); cell.scope = "col"; cell.textContent = text; head.append(cell); return cell; });
  const addRows = (wanted) => {
    const piece = document.createDocumentFragment();
    for (; drawn < Math.min(wanted, rows.length); drawn++) {
      const { town, value, isAbout, region: where } = rows[drawn], row = document.createElement("tr"), name = document.createElement("th"); name.scope = "row"; name.translate = false; name.textContent = town.name;
      if (where) { const region = document.createElement("small"); region.textContent = where; name.append(" ", region); }
      row.append(name); for (const text of [timeText(value, isAbout), count(town.nearby), count(town.people)]) row.insertCell().textContent = text;
      piece.append(row);
    }
    body.append(piece);
  };
  box.onscroll = () => { if (drawn < rows.length && box.scrollTop + box.clientHeight > box.scrollHeight - 400) addRows(drawn + ROWS_AT_ONCE); };
  box.append(table);
  // Only what changed is drawn anew, and the list stays where it was scrolled to.
  return { show(next, heading) {
    headings[1].textContent = heading; table.setAttribute("aria-rowcount", String(next.length + 1)); const wanted = Math.max(ROWS_AT_ONCE, Math.min(drawn, 1000)), mark = next.slice(0, wanted).map(({ town, time, isAbout, region }) => town.name + town.tile + "," + time + isAbout + region).join(); rows = next;
    if (mark === seen) return; seen = mark; const top = box.scrollTop; body.textContent = ""; drawn = 0; addRows(wanted); box.scrollTop = top;
  } };
}
// The same for a spreadsheet: a tab between the columns, times as hours:minutes, numbers without separators. A column says which times are only about right, if there are any.
export function textOf(rows, heading) {
  const hasAbout = rows.some((row) => row.isAbout), hours = (minutes) => Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0");
  return [["Town", heading + ", town centre (h:mm)", ...(hasAbout ? ["Exact?"] : []), "People within 1 km", "People in the town"], ...rows.map(({ town, time, isAbout, region }) => [town.name + (region ? " (" + region + ")" : ""), time < Infinity ? hours(time) : "no connection", ...(hasAbout ? [isAbout ? "about" : "exact"] : []), town.nearby || "", town.people || ""])].map((cells) => cells.join("\t")).join("\n");
}
