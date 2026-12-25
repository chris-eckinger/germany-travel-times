"""Trial "sights": python3 -I worth_seeing.py <folder with main.js>. Fits docs/page of 29edef6, alone or after the other trials, before blink.py. Puts heritage.json (heritage.py, beside this file) into the page.
World Heritage sites carry a star, their name and the time of the map there; what the slider hides, hides its star too."""
import sys, pathlib
folder = pathlib.Path(sys.argv[1]); new = {}
def change(name, old, text):
    source = new.get(name) or (folder / name).read_text(encoding="utf-8")
    if source.count(old) != 1: raise SystemExit(f"{name}: found {source.count(old)} times: {old[:70]}")
    new[name] = source.replace(old, text)
ENTRY = '{ key: "sights", label: "Worth seeing", default: "off", options: [{ key: "off", label: "as today" }, { key: "on", label: "World Heritage sites with their time" }] }'
source = (folder / "settings.js").read_text(encoding="utf-8")
if "export const TRIALS = [];" in source: change("settings.js", "export const TRIALS = [];", "export const TRIALS = [" + ENTRY + "];")
else: change("settings.js", "export const TRIALS = [", "export const TRIALS = [" + ENTRY + ",")
change("main.js", "function switchesChanged() {", '''// Trial "sights": World Heritage sites (Wikidata, CC0) as stars with the time the map has there, about as exact as the map at this zoom.
let sights = null, sightsLoading = null, sightsTimer = 0;
function starImage() {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 32; const ink = canvas.getContext("2d"); ink.beginPath();
  for (let point = 0; point < 10; point++) { const turn = point * Math.PI / 5 - Math.PI / 2, far = point % 2 ? 6 : 13; ink.lineTo(16 + far * Math.cos(turn), 17 + far * Math.sin(turn)); }
  ink.closePath(); ink.lineJoin = "round"; ink.lineWidth = 5; ink.strokeStyle = "#fff"; ink.stroke(); ink.fillStyle = "#1a1a1a"; ink.fill(); return ink.getImageData(0, 0, 32, 32);
}
// Far out a tile stands for its neighbours: no single minutes.
const aboutText = (minutes) => "about " + timeText(minutes < 60 ? Math.max(5, Math.round(minutes / 5) * 5) : Math.round(minutes / 10) * 10);
const showSightsSoon = () => { if (!sightsTimer) sightsTimer = setTimeout(() => { sightsTimer = 0; showSights(); }, 250); };
function showSights() {
  const map = mapView && mapView.map; if (!map || !regionMap || !tiles) return;
  const isOn = trialChoice("sights") === "on"; if (!isOn && !map.getSource("sights")) return;
  if (isOn && !sights) { if (!sightsLoading) { sightsLoading = downloadJson("heritage.json").then((found) => { sights = found; map.on("moveend", showSightsSoon); showSights(); }).catch(() => { sightsLoading = null; }); } return; }
  if (!map.getSource("sights")) {
    const named = map.getStyle().layers.find((layer) => layer.type === "symbol" && layer.layout && Array.isArray(layer.layout["text-font"]) && typeof layer.layout["text-font"][0] === "string" && !/italic/i.test(layer.layout["text-font"][0])); if (!named) return;
    if (!map.hasImage("sight-star")) map.addImage("sight-star", starImage(), { pixelRatio: 2 });
    map.addSource("sights", { type: "geojson", data: { type: "FeatureCollection", features: [] }, attribution: "Sights: Wikidata" });
    map.addLayer({ id: "sights", type: "symbol", source: "sights", layout: { "icon-image": "sight-star", "text-field": ["format", ["get", "name"], {}, "\\n", {}, ["get", "time"], { "font-scale": 1.1 }], "text-font": named.layout["text-font"], "text-size": 12, "text-max-width": 9, "text-variable-anchor": ["top", "bottom", "left", "right"], "text-radial-offset": 0.8, "symbol-sort-key": ["get", "order"], "text-padding": 6 }, paint: { "text-color": "#111", "text-halo-color": "#fff", "text-halo-width": 1.8 } });
  }
  const box = map.getBounds(), limit = filterInForce(), features = [];
  if (isOn && hasValues() && !isComparing()) sights.forEach(([name, latitude, longitude], order) => {
    if (!box.contains([longitude, latitude])) return;
    const tile = tiles.at(latitude, longitude), value = tile === null || tile === undefined || tile < 0 ? NaN : valueAt(tile, true); if (value === null || value !== value || (limit && value > limit)) return;
    features.push({ type: "Feature", geometry: { type: "Point", coordinates: [longitude, latitude] }, properties: { name, time: aboutText(value), order } });
  });
  map.getSource("sights").setData({ type: "FeatureCollection", features });
}
function switchesChanged() {''')
change("main.js", "function renderFilter() {", "function renderFilter() {\n  showSightsSoon();")
change("main.js", '      if (what === "values" || what === "done") showValuesSoon();', '      if (what === "values" || what === "done") { showValuesSoon(); showSightsSoon(); }')
for name, text in new.items(): (folder / name).write_text(text, encoding="utf-8")
(folder / "heritage.json").write_bytes(pathlib.Path(__file__).with_name("heritage.json").read_bytes())
print("changed: " + ", ".join(new) + ", heritage.json")
