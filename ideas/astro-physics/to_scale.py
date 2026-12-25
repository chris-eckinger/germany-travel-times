"""Trial "scale": python3 -I to_scale.py <folder with main.js>. Fits docs/page of 29edef6, alone or after the other trials (after two_axes.py, with which it shares the change to regionmap.js), before blink.py.
Puts to_scale.js (beside this file) into the page; needs towns.json (towns.py) in the same folder. With two to six places a button under "Show" opens their areas side by side at the same scale."""
import sys, pathlib
folder = pathlib.Path(sys.argv[1]); new = {}
def change(name, old, text):
    source = new.get(name) or (folder / name).read_text(encoding="utf-8")
    if source.count(old) != 1: raise SystemExit(f"{name}: found {source.count(old)} times: {old[:70]}")
    new[name] = source.replace(old, text)
ENTRY = '{ key: "scale", label: "Places at the same scale", default: "off", options: [{ key: "off", label: "as today" }, { key: "on", label: "with a button" }] }'
source = (folder / "settings.js").read_text(encoding="utf-8")
if "export const TRIALS = [];" in source: change("settings.js", "export const TRIALS = [];", "export const TRIALS = [" + ENTRY + "];")
else: change("settings.js", "export const TRIALS = [", "export const TRIALS = [" + ENTRY + ",")
change("main.js", "function switchesChanged() {", '''// Trial "scale": what each place reaches, side by side at the same scale (to_scale.js).
function renderScaleButton() {
  let row = element("scaleRow");
  if (!row) {
    row = document.createElement("div"); row.id = "scaleRow"; row.style.marginTop = "8px"; row.innerHTML = '<button type="button" id="scaleButton" class="quiet">Your places at the same scale</button> <div id="scaleNote" class="note" role="status"></div>';
    element("showSection").append(row); element("scaleButton").onclick = openScale;
  }
  const count = state.places.filter((place) => place.weight > 0).length; row.hidden = trialChoice("scale") !== "on" || count < 2 || count > 6;
}
async function openScale() {
  const note = element("scaleNote"); note.textContent = "";
  if (!hasValues() || isComparing() || countedJobs.length < 2 || countedJobs.length !== wantedJobs().length) { note.textContent = isComparing() ? "End the comparison first." : "Still calculating. Try again when the map has colours."; return; }
  const inks = new Map(), colourOf = (value) => { const colour = SHOWN_COLOURS[colourNumbersOf([value])[0]]; if (!inks.has(colour)) inks.set(colour, colour.startsWith("#") ? [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16)) : colour.match(/\\d+/g).map(Number)); return inks.get(colour); };
  regionMap.keepTimes(true);
  try {
    const { showToScale } = await import("./to_scale.js"), parts = partsThatCount();
    await showToScale({ map: mapView.map, words: state.direction, colourOf, isReady: () => hasValues() && regionMap.state.isDone, onClose: () => regionMap.keepTimes(false),
      places: countedJobs.map((job) => { const [latitude, longitude] = tiles.point(job.tile).map((degrees) => degrees / 1e7), key = keyOf(job); return { name: job.name, latitude, longitude,
        timeAt: (north, east) => { const tile = tiles.at(north, east); if (tile === null || tile === undefined || tile < 0) return NaN; const time = regionMap.timeAt(key, tile, parts, true); if (time === time) return time; return valueAt(tile, true) === null ? undefined : NaN; } }; }),
      loadTowns: async () => { const found = await downloadJson("towns.json"), list = []; for (const kind of ["cities", "towns"]) { let north = 0, east = 0; found[kind].names.forEach((name, number) => { north += found[kind].steps[2 * number]; east += found[kind].steps[2 * number + 1]; list.push({ name, latitude: north / 1000, longitude: east / 1000, isCity: kind === "cities" }); }); } return list; } });
  } catch (error) { console.error(error); regionMap.keepTimes(false); note.textContent = "That did not work here."; }
}
function switchesChanged() {''')
change("main.js", "function renderFilter() {", "function renderFilter() {\n  renderScaleButton();")
# The map keeps only the average of regions that are done (makeSmall). While the pictures are open they get the times of every place back. Same change as in two_axes.py.
if "keepTimes(on)" not in (folder / "regionmap.js").read_text(encoding="utf-8"):
    change("regionmap.js", "  const hasOnlyValues = (chunk) => Boolean(!chunk.sums", "  let wantsTimes = false;\n  const hasOnlyValues = (chunk) => Boolean(!wantsTimes && !chunk.sums")
    change("regionmap.js", "if (exact && exact.chunk.values) return exact;", "const isFit = (chunk) => chunk.values && (!wantsTimes || [...target.keys()].every((key) => chunk.minutes.has(key))); if (exact && isFit(exact.chunk)) return exact;")
    change("regionmap.js", "if (!chunk || !chunk.geometry || !chunk.values) continue;\n      const { positions } = chunk.geometry, group", "if (!chunk || !chunk.geometry || !isFit(chunk)) continue;\n      const { positions } = chunk.geometry, group")
    change("regionmap.js", "    if (isLong() || !isUpToDate(chunk)", "    if (wantsTimes || isLong() || !isUpToDate(chunk)")
    change("regionmap.js", "    isSearchReady: () => Boolean(search),", "    isSearchReady: () => Boolean(search),\n    keepTimes(on) { wantsTimes = on; state.isDone = false; look(); },")
for name, text in new.items(): (folder / name).write_text(text, encoding="utf-8")
(folder / "to_scale.js").write_text(pathlib.Path(__file__).with_name("to_scale.js").read_text(encoding="utf-8"), encoding="utf-8")
print("changed: " + ", ".join(new) + ", to_scale.js")
