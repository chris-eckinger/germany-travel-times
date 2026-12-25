"""Trial "surprise me": python3 -I surprise.py <folder with main.js>. Fits docs/page of 29edef6 after summit_minutes.py (its list of towns), with or without colour_band.py; before blink.py.
A button picks a town at random among those on the visible map that are in colour now, as a telescope with a computer turns to a good object by itself."""
import sys, os
folder = sys.argv[1]
def changed(name, pairs):
    text = open(os.path.join(folder, name), encoding="utf-8").read()
    for old, new in pairs:
        if text.count(old) != 1: sys.exit(f"{name}: found {text.count(old)} times instead of once: {old[:70]}")
        text = text.replace(old, new)
    return name, text
entry = '  { key: "surprise", label: "Surprise me", options: [{ key: "off", label: "Off" }, { key: "on", label: "Button in the legend" }], default: "off", look: "Press “Surprise me” in the legend: the map picks a town. With “Show tiles” you say how far it may be." },'
results = [
 changed("settings.js", [("export const TRIALS = [", "export const TRIALS = [\n" + entry)]),
 changed("main.js", [
  ('shown.summits = trialChoice("summits") === "on";', 'shown.summits = trialChoice("summits") === "on" || trialChoice("surprise") === "on";'),
  ("// Trial \"summits\": the minutes of the view,", '''// Trial "surprise me": one of the towns in view that are in colour now, at random; none twice before all others have been shown.
const surprisesShown = new Set();
function townsForSurprise() {
  const within = filterInForce(), box = mapView.map.getBounds(), band = typeof bandInForce === "function" ? bandInForce() : -1, own = state.places.filter((place) => place.tile >= 0).map((place) => tiles.point(place.tile)), isOwn = (row) => own.some((point) => Math.hypot(point[0] / 1e7 - row.latitude, (point[1] / 1e7 - row.longitude) * Math.cos(row.latitude * Math.PI / 180)) < 0.05), free = (row) => !surprisesShown.has(row.latitude + "," + row.longitude);
  const rows = regionMap.summitsInView(24).filter((row) => row.value < settings.noConnectionMinutes && (!within || row.value < within) && box.contains([row.longitude, row.latitude]) && !isOwn(row) && (band < 0 || BAND_OF_NUMBER[colourNumbersOf([row.value])[0]] === band));
  if (rows.length && !rows.some(free)) for (const row of rows) surprisesShown.delete(row.latitude + "," + row.longitude);
  return rows.filter(free).slice(0, 40);      // the most important 40 first: summitsInView sorts by importance
}
async function surprise() {
  const rows = townsForSurprise(), row = rows[Math.floor(Math.random() * rows.length)], said = element("surpriseSaid");
  said.textContent = row ? "" : "No town to suggest here. Move the map or change the times."; if (!row) return;
  surprisesShown.add(row.latitude + "," + row.longitude);
  if (!await selectPoint(row.latitude, row.longitude, row.name, false) && !(state.selection && state.selection.name === row.name)) return;
  // The card must not hide the town; otherwise the map stays where it is.
  const { map } = mapView, frame = map.getContainer().getBoundingClientRect(), at = map.project([row.longitude, row.latitude]), card = element("selectionCard").getBoundingClientRect(), legend = element("legend").getBoundingClientRect(), x = frame.left + at.x, y = frame.top + at.y;
  const isUnder = (box) => x > box.left - 12 && x < box.right + 12 && y > box.top - 12 && y < box.bottom + 12;
  const wanted = isUnder(card) || isUnder(legend) ? (card.left > legend.right || card.right < legend.left || card.bottom + 24 > legend.top ? card.bottom + 60 : (card.bottom + legend.top) / 2) : y;
  if (wanted !== y) map.panBy([0, y - wanted], { duration: 300 });
  const ring = document.createElement("div"); ring.className = "surpriseRing"; ring.style.left = at.x + "px"; ring.style.top = at.y + wanted - y + "px"; map.getContainer().append(ring); setTimeout(() => ring.remove(), 1600);
}
function renderSurprise() {
  if (trialChoice("surprise") !== "on") return;
  let row = document.getElementById("surpriseRow");
  if (!row) { row = document.createElement("div"); row.id = "surpriseRow"; row.innerHTML = "<button type=\\"button\\" class=\\"quiet\\">Surprise me</button><span id=\\"surpriseSaid\\" role=\\"status\\"></span>"; row.firstChild.onclick = surprise; element("legendNote").before(row); }
  row.hidden = !hasValues() || isComparing() || !regionMap.hasSummits();
}
// Trial "summits": the minutes of the view,'''),
  ("  drawHexagons(!quietly); renderSelection(); renderSummits();\n}", "  drawHexagons(!quietly); renderSelection(); renderSummits(); renderSurprise();\n}"),
 ]),
]
for name, text in results: open(os.path.join(folder, name), "w", encoding="utf-8").write(text)
with open(os.path.join(folder, "style.css"), "a", encoding="utf-8") as style: style.write('''/* Trial "surprise me". */
#surpriseRow { display: flex; align-items: center; gap: 8px; margin: 4px 0; font-size: 12px; } #surpriseRow[hidden] { display: none; } #surpriseRow button { min-height: 32px; }
.surpriseRing { position: absolute; z-index: 1; width: 56px; height: 56px; margin: -28px 0 0 -28px; border: 3px solid #111; border-radius: 50%; box-shadow: 0 0 0 2px #fff, inset 0 0 0 2px #fff; pointer-events: none; animation: surprise 1.6s ease-out forwards; }
@keyframes surprise { from { transform: scale(2.4); opacity: 0; } 35% { transform: scale(0.7); opacity: 1; } 75% { opacity: 1; } to { transform: scale(0.7); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { @keyframes surprise { from, 80% { opacity: 1; } to { opacity: 0; } } }
''')
