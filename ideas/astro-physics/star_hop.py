"""Trial "whereabouts": python3 -I star_hop.py <folder with main.js>. Fits docs/page of 29edef6, alone or after the other trials, before blink.py. Needs towns.json (towns.py) in the same folder.
The card says where the tapped tile lies: "27 km south-east of Coventry", as an observer finds a faint star from a bright one nearby. Stops are
often called "Church" or "Mairie", hundreds of times in one country."""
import sys, os
folder = sys.argv[1]
def changed(name, pairs):
    text = open(os.path.join(folder, name), encoding="utf-8").read()
    for old, new in pairs:
        if text.count(old) != 1: sys.exit(f"{name}: found {text.count(old)} times instead of once: {old[:70]}")
        text = text.replace(old, new)
    return name, text
entry = '  { key: "where", label: "Whereabouts", options: [{ key: "off", label: "Off" }, { key: "on", label: "Known town on the card" }], default: "off", look: "Tap somewhere in Great Britain or France: does the line under the name tell you where you are?" },'
results = [
 changed("settings.js", [("export const TRIALS = [", "export const TRIALS = [\n" + entry)]),
 changed("main.js", [
  ("// The name of a chosen point comes with its tile and with the names of the stations.", '''// Trial "whereabouts": where a tile lies, seen from a known town. A city within 40 km goes first, else the nearest town; beyond 100 km nothing is said.
let towns = null, townsLoading = null;
const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
function loadTowns() {
  if (!townsLoading) townsLoading = downloadJson("towns.json").then((found) => {
    towns = [found.cities, found.towns].map(({ names, steps }) => { let latitude = 0, longitude = 0; return names.map((name, at) => { latitude += steps[2 * at]; longitude += steps[2 * at + 1]; return { name, latitude: latitude / 1000, longitude: longitude / 1000 }; }); });
    renderSelection();
  }).catch(() => { townsLoading = null; });
}
function whereLineOf(tile) {
  if (trialChoice("where") !== "on") return "";
  if (!towns) { loadTowns(); return ""; }
  const [latitude, longitude] = tiles.point(tile).map((value) => value / 1e7), narrower = Math.cos(latitude * Math.PI / 180);
  const [city, town] = towns.map((list) => { let best = { distance: Infinity }; for (const one of list) { const north = (latitude - one.latitude) * 111.2, east = (longitude - one.longitude) * 111.2 * narrower, distance = Math.hypot(north, east); if (distance < best.distance) best = { name: one.name, north, east, distance }; } return best; });
  const chosen = city.distance <= 40 || city.distance <= 3 * town.distance ? city : town;
  if (chosen.distance > 100) return "";
  if (chosen.distance < (chosen === city ? 8 : 3)) return "in or near " + chosen.name;
  return Math.round(chosen.distance) + " km " + COMPASS[Math.round(Math.atan2(chosen.east, chosen.north) / (Math.PI / 4) + 8) % 8] + " of " + chosen.name;
}
// The name of a chosen point comes with its tile and with the names of the stations.'''),
  ('  element("selectionValues").innerHTML = lines.join("<br>");', '''  const whereabouts = whereLineOf(selection.tile);
  if (whereabouts) lines.unshift("<span id=\\"selectionWhere\\" class=\\"quietText\\">" + escapeText(whereabouts) + "</span>");
  element("selectionValues").innerHTML = lines.join("<br>");''')]),
]
for name, text in results: open(os.path.join(folder, name), "w", encoding="utf-8").write(text)
