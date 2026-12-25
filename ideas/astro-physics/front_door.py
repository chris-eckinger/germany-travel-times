"""Trial "front": python3 -I front_door.py <folder with main.js>. Fits docs/page of 29edef6, alone or after the other trials, before blink.py. Puts front_door.js (beside this file)
into the page; needs towns.json (towns.py) in the same folder. A button under "Show" opens the picture. It is only to look at: near the bottom it shows where the place is, so there is no button to save it."""
import sys, pathlib
folder = pathlib.Path(sys.argv[1]); new = {}
def change(name, old, text):
    source = new.get(name) or (folder / name).read_text(encoding="utf-8")
    if source.count(old) != 1: raise SystemExit(f"{name}: found {source.count(old)} times: {old[:70]}")
    new[name] = source.replace(old, text)
ENTRY = '{ key: "front", label: "From your front door", default: "off", options: [{ key: "off", label: "as today" }, { key: "on", label: "with a button" }] }'
source = (folder / "settings.js").read_text(encoding="utf-8")
if "export const TRIALS = [];" in source: change("settings.js", "export const TRIALS = [];", "export const TRIALS = [" + ENTRY + "];")
else: change("settings.js", "export const TRIALS = [", "export const TRIALS = [" + ENTRY + ",")
change("main.js", "function switchesChanged() {", '''// Trial "front": one picture from the front door to 600 km, near things large (front_door.js).
function renderFrontButton() {
  let row = element("frontRow");
  if (!row) {
    row = document.createElement("div"); row.id = "frontRow"; row.style.marginTop = "8px"; row.innerHTML = '<button type="button" id="frontButton" class="quiet">From your front door</button> <span class="note">everything in one picture, near things large</span> <div id="frontNote" class="note" role="status"></div>';
    element("showSection").append(row); element("frontButton").onclick = openFrontDoor;
  }
  row.hidden = trialChoice("front") !== "on" || !state.places.some((place) => place.weight > 0);
}
async function openFrontDoor() {
  const note = element("frontNote"); note.textContent = "";
  if (!hasValues() || isComparing()) { note.textContent = isComparing() ? "End the comparison first." : "Still calculating. Try again when the map has colours."; return; }
  const counted = state.places.filter((place) => place.weight > 0), first = counted[0], [latitude, longitude] = tiles.point(first.tile).map((degrees) => degrees / 1e7), inks = new Map();
  const colourAt = (value) => { const colour = SHOWN_COLOURS[colourNumbersOf([value])[0]]; if (!inks.has(colour)) inks.set(colour, colour.startsWith("#") ? [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16)) : colour.match(/\\d+/g).map(Number)); return inks.get(colour); };
  const name = first.name || "your place", others = counted.length - 1;
  const title = others ? "Seen from " + name + ", " + (longestShown() ? "longest trip" : "average time") + (state.direction === "to" ? " to all " : " from all ") + counted.length + " places" : (state.direction === "to" ? "The way to " : "Out from ") + name;
  try {
    const { showFrontDoor } = await import("./front_door.js");
    await showFrontDoor({ map: mapView.map, start: { latitude, longitude }, title, colourOf: colourAt, timeText, isReady: () => hasValues() && regionMap.state.isDone,
      valueAtSpot: (north, east) => { const tile = tiles.at(north, east); return tile === null || tile === undefined || tile < 0 ? null : valueAt(tile, true); },
      loadTowns: async () => { const found = await downloadJson("towns.json"), list = []; for (const kind of ["cities", "towns"]) { let north = 0, east = 0; found[kind].names.forEach((name, number) => { north += found[kind].steps[2 * number]; east += found[kind].steps[2 * number + 1]; list.push({ name, latitude: north / 1000, longitude: east / 1000, isCity: kind === "cities" }); }); } return list; } });
  } catch (error) { console.error(error); note.textContent = "That did not work here."; }
}
function switchesChanged() {''')
change("main.js", "function renderFilter() {", "function renderFilter() {\n  renderFrontButton();")
for name, text in new.items(): (folder / name).write_text(text, encoding="utf-8")
(folder / "front_door.js").write_text(pathlib.Path(__file__).with_name("front_door.js").read_text(encoding="utf-8"), encoding="utf-8")
print("changed: " + ", ".join(new) + ", front_door.js")
