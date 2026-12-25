"""Trial "picture": a button "Save as picture". Puts picture.js (beside this file) into the page and calls it.
    python3 -I save_picture.py FOLDER_OF_THE_PAGE        fits docs/page of 29edef6; changes settings.js and main.js, adds picture.js"""
import sys, pathlib
folder = pathlib.Path(sys.argv[1]); new = {}
def change(name, old, text):
    source = new.get(name) or (folder / name).read_text()
    if source.count(old) != 1: raise SystemExit(f"{name}: found {source.count(old)} times: {old[:70]}")
    new[name] = source.replace(old, text)
ENTRY = '{ key: "picture", label: "Save as picture", default: "off", options: [{ key: "off", label: "as today" }, { key: "on", label: "with a button" }] }'
source = (folder / "settings.js").read_text()
if "export const TRIALS = [];" in source: change("settings.js", "export const TRIALS = [];", "export const TRIALS = [" + ENTRY + "];")
else: change("settings.js", "export const TRIALS = [", "export const TRIALS = [" + ENTRY + ",")
change("main.js", "function switchesChanged() {", '''// Trial "picture": a button under "Show". Only a finished map becomes a picture, so that none goes round with half of its colours.
function renderPictureButton() {
  let row = element("pictureRow");
  if (!row) {
    row = document.createElement("div"); row.id = "pictureRow"; row.style.marginTop = "8px"; row.innerHTML = '<button type="button" id="pictureButton" class="quiet">Save as picture</button> <span class="note">with the names of your places, without house numbers</span> <div id="pictureNote" class="note" role="status"></div>';
    element("showSection").append(row); element("pictureButton").onclick = savePicture;
  }
  row.hidden = trial.choices.picture !== "on" || !state.places.length;
}
// A picture that was passed on cannot be taken back: no house numbers and no coordinates in it, and no exact spot (plates stand in the middle of a
// field of about 2 km, the traced tile is left out, and close in no picture is made while a place is in view).
const nameToShare = (name) => { const short = name.replace(/^\\d+\\s?[a-z]?,?\\s+(?=\\D)/i, "").replace(/(\\p{L}[^,]*?)\\s+\\d+\\s?[a-z]?(\\s?[-\\u2013\\/+]\\s?\\d+\\s?[a-z]?)*(?=\\s*(,|$))/giu, "$1").trim(); return !short || /\\u00b0/.test(short) ? "a chosen point" : short; };
const spotToShare = (tile) => { const [latitude, longitude] = tiles.point(tile).map((degrees) => degrees / 1e7); return { latitude: (Math.floor(latitude / 0.02) + 0.5) * 0.02, longitude: (Math.floor(longitude / 0.03) + 0.5) * 0.03 }; };
const PICTURE_ZOOM = 10.5;
async function savePicture() {
  const note = element("pictureNote"), button = element("pictureButton"); note.textContent = "";
  if (!hasValues() || !regionMap.state.isDone || countedJobs.length < wantedJobs().length) { note.textContent = "Still calculating. Try again when the map is finished."; return; }
  if (isComparing()) { note.textContent = "End the comparison first."; return; }
  const { map } = mapView, view = map.getBounds();
  if (map.getZoom() > PICTURE_ZOOM && state.places.some((place) => { const [latitude, longitude] = tiles.point(place.tile); return view.contains([longitude / 1e7, latitude / 1e7]); })) { note.textContent = "Zoom out a little first: this close, the picture would show where your place is."; return; }
  button.disabled = true;
  try {
    const { makePicture, handOver } = await import("./picture.js"), names = state.places.map((place, number) => (place.name ? nameToShare(place.name) : "Place " + (number + 1))), last = names[names.length - 1];
    const who = names.length === 1 ? last : names.length <= 4 ? names.slice(0, -1).join(", ") + " and " + last : names.length + " places";
    const title = (longestShown() ? "Longest trip " : "How long ") + (state.direction === "to" ? "to " : "from ") + who, day = KINDS_OF_DAY.find((kind) => kind.key === state.kindOfDay).label;
    const hours = state.activeDaypart < 0 ? (nightIsApart() ? "average over the day, except nights" : "average over all hours") : "average: " + state.dayparts[state.activeDaypart].name;
    const lines = ["By public transport, door to door, with walking and waiting. " + day + ", " + hours + "."];
    if (names.length > 1 && !longestShown()) lines.push(new Set(state.places.map((place) => place.weight)).size > 1 ? "Average of all places, some count more than others." : "Average of all places.");
    if (longestShown()) lines.push("Each tile shows the time of whoever travels longest.");
    if (filterInForce()) lines.push("Only tiles within " + timeText(filterInForce()) + ".");
    const ranges = [...COLOUR_RANGES, { label: settings.noConnectionLabel, borders: [], colours: [NO_CONNECTION_COLOUR] }], made = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    const blob = await makePicture({ map: mapView.map, places: state.places.map((place, number) => ({ ...spotToShare(place.tile), name: names[number] })), title, lines, ranges,
      credits: ["Estimates from published timetables; made on " + made + " with " + location.host + location.pathname, "Map \u00a9 OpenStreetMap contributors, OpenFreeMap \u00a9 OpenMapTiles. Timetables: for Germany DELFI e.V. via gtfs.de (CC BY 4.0), changed for this map. Sources of all countries: " + new URL("legal-notice.html", location.href).href.replace(/^https?:\\/\\//, "")] });
    await handOver(blob, "travel-times.png");
  } catch (error) { note.textContent = "That did not work here. A screenshot does it too."; } finally { button.disabled = false; }
}
function switchesChanged() {''')
change("main.js", "function renderFilter() {", "function renderFilter() {\n  renderPictureButton();")
for name, text in new.items(): (folder / name).write_text(text)
(folder / "picture.js").write_text(pathlib.Path(__file__).with_name("picture.js").read_text())
print("changed: " + ", ".join(new) + ", picture.js")
