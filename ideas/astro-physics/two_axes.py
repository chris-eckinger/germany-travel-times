"""Trial "between": python3 -I two_axes.py <folder with main.js>. Fits docs/page of 29edef6, alone or after the other trials, before blink.py. Puts two_axes.js (beside this file)
into the page; needs towns.json (towns.py) in the same folder. With exactly two places that count, a button under "Show" opens a chart of all known towns by their time to each place."""
import sys, pathlib
folder = pathlib.Path(sys.argv[1]); new = {}
def change(name, old, text):
    source = new.get(name) or (folder / name).read_text(encoding="utf-8")
    if source.count(old) != 1: raise SystemExit(f"{name}: found {source.count(old)} times: {old[:70]}")
    new[name] = source.replace(old, text)
ENTRY = '{ key: "between", label: "Towns between two places", default: "off", options: [{ key: "off", label: "as today" }, { key: "on", label: "with a button" }] }'
source = (folder / "settings.js").read_text(encoding="utf-8")
if "export const TRIALS = [];" in source: change("settings.js", "export const TRIALS = [];", "export const TRIALS = [" + ENTRY + "];")
else: change("settings.js", "export const TRIALS = [", "export const TRIALS = [" + ENTRY + ",")
change("main.js", "function switchesChanged() {", '''// Trial "between": all known towns by their time to each of two places (two_axes.js).
function renderBetweenButton() {
  let row = element("betweenRow");
  if (!row) {
    row = document.createElement("div"); row.id = "betweenRow"; row.style.marginTop = "8px"; row.innerHTML = '<button type="button" id="betweenButton" class="quiet">Towns between your two places</button> <div id="betweenNote" class="note" role="status"></div>';
    element("showSection").append(row); element("betweenButton").onclick = openBetween;
  }
  row.hidden = trialChoice("between") !== "on" || state.places.filter((place) => place.weight > 0).length !== 2;
}
async function openBetween() {
  const note = element("betweenNote"); note.textContent = "";
  if (!hasValues() || isComparing() || countedJobs.length !== 2) { note.textContent = isComparing() ? "End the comparison first." : "Still calculating. Try again when the map has colours."; return; }
  const jobs = countedJobs.slice(), tileOf = (north, east) => { const tile = tiles.at(north, east); return tile === undefined || tile === null || tile < 0 ? -1 : tile; };
  regionMap.keepTimes(true);
  try {
    const { showTwoAxes } = await import("./two_axes.js");
    await showTwoAxes({ map: mapView.map, places: jobs.map((job) => { const [latitude, longitude] = tiles.point(job.tile).map((degrees) => degrees / 1e7); return { latitude, longitude }; }), names: jobs.map((job) => job.name), words: state.direction === "to" ? "to" : "from", timeText, onClose: () => regionMap.keepTimes(false), isReady: () => hasValues() && regionMap.state.isDone && placeTimesReady(),
      timesAt: (north, east) => { const tile = tileOf(north, east); if (tile < 0) return null; const average = valueAt(tile, true); if (average === null || average !== average) return average === null ? undefined : null; const times = jobs.map((job) => regionMap.timeAt(keyOf(job), tile, partsThatCount(), true)); return times.every((time) => time === time) ? times : undefined; },
      colourAt: (north, east) => SHOWN_COLOURS[colourNumbersOf([valueAt(tileOf(north, east), true)])[0]],
      choose: (town) => selectPoint(town.latitude, town.longitude, town.name, true),
      loadTowns: async () => { const found = await downloadJson("towns.json"), list = []; for (const kind of ["cities", "towns"]) { let north = 0, east = 0; found[kind].names.forEach((name, number) => { north += found[kind].steps[2 * number]; east += found[kind].steps[2 * number + 1]; list.push({ name, latitude: north / 1000, longitude: east / 1000, isCity: kind === "cities" }); }); } return list; } });
  } catch (error) { console.error(error); regionMap.keepTimes(false); note.textContent = "That did not work here."; }
}
function switchesChanged() {''')
# The map keeps only the average of regions that are done (makeSmall). While the chart is open they get the times of every place back.
change("regionmap.js", "  const hasOnlyValues = (chunk) => Boolean(!chunk.sums", "  let wantsTimes = false;\n  const hasOnlyValues = (chunk) => Boolean(!wantsTimes && !chunk.sums")
change("regionmap.js", "if (exact && exact.chunk.values) return exact;", "const isFit = (chunk) => chunk.values && (!wantsTimes || [...target.keys()].every((key) => chunk.minutes.has(key))); if (exact && isFit(exact.chunk)) return exact;")
change("regionmap.js", "if (!chunk || !chunk.geometry || !chunk.values) continue;\n      const { positions } = chunk.geometry, group", "if (!chunk || !chunk.geometry || !isFit(chunk)) continue;\n      const { positions } = chunk.geometry, group")
change("regionmap.js", "    if (isLong() || !isUpToDate(chunk)", "    if (wantsTimes || isLong() || !isUpToDate(chunk)")
change("regionmap.js", "    isSearchReady: () => Boolean(search),", "    isSearchReady: () => Boolean(search),\n    keepTimes(on) { wantsTimes = on; state.isDone = false; look(); },")
change("main.js", "function renderFilter() {", "function renderFilter() {\n  renderBetweenButton();")
for name, text in new.items(): (folder / name).write_text(text, encoding="utf-8")
(folder / "two_axes.js").write_text(pathlib.Path(__file__).with_name("two_axes.js").read_text(encoding="utf-8"), encoding="utf-8")
print("changed: " + ", ".join(new) + ", two_axes.js")
