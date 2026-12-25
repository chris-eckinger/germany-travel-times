// The list of towns: every town whose tile is coloured on the part of the map in view, with its time, the quickest first. No rule of its own: what the filters grey out is not listed, all else is.
// The towns are in alltowns.json (made by prototype/all_towns.py), loaded when somebody opens the list for the first time.
import { downloadJson } from "./data.js";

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

// ---- the towns of the whole map -------------------------------------------------------------------------------------------
// What stands under the list: every town in colour on the whole map, with exact times. Nothing is drawn here.
//   open(changed), close()   opening loads the towns and starts working their times out, the view first; changed() comes whenever something is new, at most four times a second
//   state()                  { isLoaded, isDone, failure: "" or text }
//   rows()                   the towns that pass all filters and whose time is known, the quickest first, then by people, then by name; the same array until something changes
//   want(rows), ready(rows)  these need each place's own time next; ready: a promise, false when the places, filters or hours changed meanwhile
//   places()                 [{ name, weight }] in the order of row.times
// row: { town, time, isExact, times, longest }   time: whole minutes, Infinity without a connection; times: null until known; longest: { place, time }, place: a number in places()
// town: { name, region ("" unless the name stands twice in the list), latitude, longitude, tile, people, nearby, city }   city: { name, people } when it counts as a part of a larger city
// page: { regionMap, view() }   view(): null while there is nothing to list, else { mark, passes(value), parts, places: [{ key, name, weight }] }; notify() has to be called when any of it may have changed
const CHANGED_MILLISECONDS = 250, RANKS = 65536;
export function createTowns(page) {
  const { regionMap } = page; let towns = null, peopled = null, rank = null, byRank = null, nameNumber = null, isOpen = false, failure = "", tell = null, timer = 0, isOld = true, list = [], known = [], listMark = "", wanted = [], copied = [], waiting = [];
  const view = () => (isOpen && towns ? page.view() : null);
  class Town {
    constructor(given, number) { Object.assign(this, { name: given.name, region: "", latitude: given.latitude, longitude: given.longitude, tile: -1, people: given.people, nearby: given.nearby }); Object.defineProperty(this, "number", { value: number }); Object.defineProperty(this, "ofRegion", { value: given.region }); }
    // As the filter "Near a city of" counts it: asked at the middle of its tile, so that list and filter say the same.
    get city() {
      const found = this.tile >= 0 ? regionMap.townOf(this.tile) : null, city = found ? peopled[found.city] : null;
      return city && city !== this && city.people > this.people ? { name: city.name, people: city.people } : null;
    }
  }
  async function load() {
    if (towns) return;
    const given = await everyTown(), all = given.map((one, number) => new Town(one, number)), order = new Intl.Collator("en");
    // Towns of one time stand by people, then by name: that order never changes, so it is found once.
    byRank = Array.from(all.keys()); const names = new Map(); nameNumber = Int32Array.from(all, ({ name }) => { if (!names.has(name)) names.set(name, names.size); return names.get(name); });
    byRank.sort((one, other) => all[other].people - all[one].people || order.compare(all[one].name, all[other].name)); rank = new Int32Array(all.length); byRank.forEach((town, at) => { rank[town] = at; });
    peopled = all.filter(({ people }) => people); towns = all;
  }
  function open(changed) {
    isOpen = true; tell = changed; failure = ""; notify();
    Promise.all([load(), regionMap.towns.open()]).then(notify, (error) => { console.error(error); failure = "The towns did not load."; settle(); if (tell) tell(); });
  }
  function close() { isOpen = false; tell = null; clearTimeout(timer); timer = 0; wanted = []; copied = []; list = []; known = []; isOld = true; settle(); regionMap.towns.close(); }
  function notify() { if (!isOpen) return; isOld = true; if (!timer) timer = setTimeout(() => { timer = 0; settle(); if (tell) tell(); }, CHANGED_MILLISECONDS); }
  const state = () => ({ isLoaded: Boolean(towns) && regionMap.towns.isLoaded(), isDone: Boolean(towns) && regionMap.towns.isDone(), failure });
  function rows() {
    if (!isOld) return list; isOld = false; const now = view(); if (!now || !regionMap.towns.isLoaded()) { listMark = ""; return (list = list.length ? [] : list); }
    if (listMark !== now.mark) { listMark = now.mark; known = []; }
    // One number holds the time and the place among towns of one time: sorting numbers is many times quicker than comparing towns.
    const values = regionMap.towns.values(now.passes), keys = new Float64Array(values.length); let count = 0;
    for (let town = 0; town < values.length; town++) { const value = values[town]; if (value >= 0 || value !== value) keys[count++] = (value === value ? Math.round(value) : 1e6) * RANKS + rank[town]; }
    const sorted = keys.subarray(0, count).sort(), often = new Uint8Array(nameNumber.length), next = new Array(count); let isSame = count === list.length;
    for (let at = 0; at < count; at++) {
      const number = byRank[sorted[at] % RANKS], minutes = Math.floor(sorted[at] / RANKS), time = minutes === 1e6 ? Infinity : minutes; let row = known[number]; if (often[nameNumber[number]] < 2) often[nameNumber[number]]++;
      if (!row || row.time !== time) { row = known[number] = { town: towns[number], time, isExact: true, times: null, longest: null }; if (row.town.tile < 0) row.town.tile = regionMap.towns.tileOf(number); }
      if (isSame && list[at] !== row) isSame = false; next[at] = row;
    }
    for (const { town } of next) town.region = often[nameNumber[town.number]] > 1 ? town.ofRegion : "";
    if (!isSame) list = next; return list;
  }
  // The times of the places in the rows wanted, as far as they are known.
  function fill() {
    const now = view(); if (!now || listMark !== now.mark) return; const keys = now.places.map(({ key }) => key);
    for (const row of new Set([...wanted, ...copied])) {
      if (row.times) continue; const times = regionMap.towns.timesOf(row.town.number, keys, now.parts); if (!times) continue;
      row.times = times.map((time) => (time === time ? Math.round(time) : Infinity)); let place = 0; for (let at = 1; at < times.length; at++) if (!(times[at] <= times[place])) if (times[place] === times[place]) place = at;
      row.longest = { place, time: row.times[place] };
    }
  }
  function ask() { const now = view(); if (now && regionMap.towns.isLoaded()) regionMap.towns.wantTimes([...new Set([...wanted, ...copied])].filter((row) => !row.times).map((row) => row.town.number), now.parts); }
  function settle() {
    if (isOpen) { rows(); fill(); ask(); }
    waiting = waiting.filter((one) => { const now = view(), isGone = !now || now.mark !== one.mark || Boolean(failure); if (!isGone && !one.rows.every((row) => row.times)) return true; one.resolve(!isGone); return false; });
    if (!waiting.length) copied = [];
  }
  return {
    open, close, state, notify,
    rows() { return rows(); }, places: () => { const now = view(); return now ? now.places.map(({ name, weight }) => ({ name, weight })) : []; },
    want(next) { wanted = next; rows(); fill(); ask(); },
    ready(next) { const now = view(); if (!now) return Promise.resolve(false); rows(); copied = [...new Set([...copied, ...next])]; const answer = new Promise((resolve) => { waiting.push({ mark: now.mark, rows: next, resolve }); }); settle(); return answer; },
  };
}

// Puts a text and the same as a table on the clipboard at once: a chat takes the text, a spreadsheet the table. cells: rows of texts, the first one the headings; heading: lines above the
// table. Has to be called in the tap itself, without waiting for anything before (Safari). Resolves to whether it worked.
const safe = (text) => String(text).replace(/[&<>"]/g, (sign) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[sign]);
export const tableOf = (cells, heading = "") => heading.split("\n").filter(Boolean).map((line) => "<p>" + safe(line) + "</p>").join("") + "<table>" + cells.map((row, at) => "<tr>" + row.map((cell) => (at ? "<td>" + safe(cell) + "</td>" : "<th>" + safe(cell) + "</th>")).join("") + "</tr>").join("") + "</table>";
export async function copyBoth({ text, cells, heading = "" }) {
  const html = tableOf(cells, heading);
  // The way of old browsers, in the same tap: the page answers the copying itself, with both forms.
  const byEvent = () => {
    let isTaken = false; const take = (event) => { event.preventDefault(); event.stopImmediatePropagation(); event.clipboardData.setData("text/plain", text); event.clipboardData.setData("text/html", html); isTaken = true; };
    document.addEventListener("copy", take, true); try { return document.execCommand("copy") && isTaken; } catch (error) { return false; } finally { document.removeEventListener("copy", take, true); }
  };
  if (globalThis.ClipboardItem && navigator.clipboard && navigator.clipboard.write) try { await navigator.clipboard.write([new ClipboardItem({ "text/plain": new Blob([text], { type: "text/plain" }), "text/html": new Blob([html], { type: "text/html" }) })]); return true; } catch (error) { /* the next way */ }
  if (byEvent()) return true;
  try { await navigator.clipboard.writeText(text); return true; } catch (error) { return false; }
}
