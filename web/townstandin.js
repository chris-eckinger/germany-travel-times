// STAND-IN until web/townlist.js gives the towns of the whole map: the same form, but only towns whose times the map holds already, and nothing worked out for the list itself.
import { everyTown } from "./townlist.js";
import { loadTownAreas } from "./townareas.js";

// page: { tiles, valueOf(tile): whole minutes, null; timesOf(tile): [minutes] or null; passes(tile, value), isComplete(), places() }
export function standInTowns(page) {
  let all = null, rows = [], tell = () => {}, timer = 0, failure = "", mark = "", kept = new Map(), keptTimes = new Map(), keptFor = "";
  const whole = (value) => (value === value ? Math.round(value) : Infinity), order = new Intl.Collator("en");
  async function load() {
    try {
      const [towns, areas] = await Promise.all([everyTown(), loadTownAreas()]), counted = towns.filter((town) => town.people); await page.tiles.bring(towns.map(({ latitude, longitude }) => [latitude, longitude]));
      for (const town of towns) { town.tile = page.tiles.at(town.latitude, town.longitude); const own = town.people && areas.townAt(town.latitude * 1e7, town.longitude * 1e7), city = own && counted[own.city]; town.city = own && own.town !== own.city && counted[own.town] === town ? { name: city.name, people: city.people } : null; town.where = town.region; }
      all = towns; work();
    } catch (error) { console.error(error); failure = "The towns did not load. Close the list and open it again."; tell(); }
  }
  function work() {
    if (!all) return; const next = []; if (page.viewKey() !== keptFor) { keptFor = page.viewKey(); kept = new Map(); keptTimes = new Map(); }
    for (const town of all) { if (town.tile < 0) continue; const now = page.valueOf(town.tile), value = kept.get(town.tile) ?? now; if (value === null || now !== null && !page.passes(town.tile, value)) continue; kept.set(town.tile, value); next.push({ town, time: whole(value), isExact: true, times: keptTimes.get(town.tile) || null }); }
    next.sort((one, other) => (one.time === other.time ? 0 : one.time - other.time) || other.town.people - one.town.people || order.compare(one.town.name, other.town.name));
    const seen = new Set(), often = new Set(); for (const { town } of next) (seen.has(town.name) ? often : seen).add(town.name); for (const { town } of next) town.region = often.has(town.name) ? town.where : "";
    const now = next.map(({ town, time }) => town.name + time).join(); if (now === mark) { tell(); return; } mark = now; rows = next; tell();
  }
  // Each place's own times only for the rows that are asked for.
  function fill(wanted) { let isNew = false; for (const row of wanted) { if (row.times) continue; const times = page.timesOf(row.town.tile); if (times && !(row.time < Infinity && times.some((time) => time !== time))) { keptTimes.set(row.town.tile, row.times = times.map(whole)); isNew = true; } } return isNew; }
  return { open(changed) { tell = changed; work(); if (!all) load(); clearInterval(timer); timer = setInterval(work, 700); }, close() { clearInterval(timer); tell = () => {}; }, state: () => ({ isLoaded: Boolean(all), isDone: Boolean(all) && page.isComplete(), failure }), rows: () => rows, want(wanted) { if (fill(wanted)) tell(); }, ready: async (wanted) => { fill(wanted); }, places: page.places };
}
export async function copyBoth({ text, cells }) {
  const table = document.createElement("table"); for (const row of cells) { const line = table.insertRow(); for (const cell of row) line.insertCell().textContent = cell; }
  await navigator.clipboard.write([new ClipboardItem({ "text/plain": new Blob([text], { type: "text/plain" }), "text/html": new Blob([table.outerHTML], { type: "text/html" }) })]); return true;
}
