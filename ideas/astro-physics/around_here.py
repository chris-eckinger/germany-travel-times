"""Trial "around": python3 -I around_here.py <folder with main.js>. Fits docs/page of 29edef6, alone or after the other trials, before blink.py.
A button in the card draws a circle around the tapped tile and says how long it takes from its homes: half of the residents, nearly all, and a bar in the colours of the map.
As in aperture photometry, where a star is measured by all the light inside a circle and not by one pixel."""
import sys, pathlib
folder = pathlib.Path(sys.argv[1]); new = {}
def change(name, old, text):
    source = new.get(name) or (folder / name).read_text(encoding="utf-8")
    if source.count(old) != 1: raise SystemExit(f"{name}: found {source.count(old)} times: {old[:70]}")
    new[name] = source.replace(old, text)
ENTRY = '{ key: "around", label: "The area around a spot", default: "off", options: [{ key: "off", label: "as today" }, { key: "on", label: "button in the card" }] }'
source = (folder / "settings.js").read_text(encoding="utf-8")
if "export const TRIALS = [];" in source: change("settings.js", "export const TRIALS = [];", "export const TRIALS = [" + ENTRY + "];")
else: change("settings.js", "export const TRIALS = [", "export const TRIALS = [" + ENTRY + ",")
change("main.js", "// The ＋ beside a search result:", '''// Trial "around": the times of all homes in a circle around the chosen tile.
const AROUND_RADII = [0.5, 1, 2, 5]; let aroundFor = -1, aroundRadius = 1, aroundTimer = 0, aroundShown = "";
const aroundText = (radius) => (radius < 1 ? radius * 1000 + " m" : radius + " km");
function aroundRing(tile, radius) {
  const [latitude, longitude] = tiles.point(tile).map((degrees) => degrees / 1e7), ring = [];
  for (let step = 0; step <= 72; step++) { const turn = step * Math.PI / 36; ring.push([longitude + radius / (111.2 * Math.cos(latitude * Math.PI / 180)) * Math.sin(turn), latitude + radius / 111.2 * Math.cos(turn)]); }
  return ring;
}
function drawAround(ring) {
  const map = mapView.map, mark = ring ? String(ring[0]) : ""; if (mark === aroundShown && Boolean(map.getSource("around")) === Boolean(ring || map.getSource("around"))) return; aroundShown = mark;
  const data = { type: "FeatureCollection", features: ring ? [{ type: "Feature", geometry: { type: "LineString", coordinates: ring }, properties: {} }] : [] };
  if (map.getSource("around")) { map.getSource("around").setData(data); return; } if (!ring) return;
  map.addSource("around", { type: "geojson", data }); map.addLayer({ id: "around-edge", type: "line", source: "around", paint: { "line-color": "#fff", "line-width": 5 } }); map.addLayer({ id: "around", type: "line", source: "around", paint: { "line-color": "#111", "line-width": 2 } });
}
// Brings the circle into the part of the map that is not covered by the card, so near that every tile has its own time.
function showAround() {
  const ring = aroundRing(aroundFor, aroundRadius), box = [[Math.min(...ring.map((spot) => spot[0])), Math.min(...ring.map((spot) => spot[1]))], [Math.max(...ring.map((spot) => spot[0])), Math.max(...ring.map((spot) => spot[1]))]];
  const map = mapView.map, frame = map.getContainer().getBoundingClientRect(), card = element("selectionCard").getBoundingClientRect(), isOver = card.right > frame.left && card.left < frame.left + frame.width / 2 && card.width > 0.6 * frame.width;
  map.fitBounds(box, { padding: { top: 20 + (isOver ? Math.min(frame.height * 0.55, card.bottom - frame.top) : 0), bottom: 20 + frame.height * (isOver ? 0.08 : 0.02), left: 20, right: 20 }, maxZoom: 14 });
}
function renderAround() {
  let box = element("aroundBox");
  if (!box) {
    const rule = document.createElement("style"); rule.textContent = "[data-around-hides]{display:none!important}"; document.head.append(rule);
    box = document.createElement("div"); box.id = "aroundBox"; box.style.marginTop = "8px"; element("selectionCard").append(box);
    box.innerHTML = '<button type="button" id="aroundButton" class="quiet" aria-expanded="false" aria-controls="aroundPart">The area around it</button><div id="aroundPart" hidden><div id="aroundRadii" role="group" aria-label="Distance" style="display:flex;gap:6px;margin:8px 0"></div><div id="aroundTimes" role="status"></div></div>';
    for (const radius of AROUND_RADII) { const button = document.createElement("button"); button.type = "button"; button.className = "quiet"; button.textContent = aroundText(radius); button.dataset.radius = radius; button.onclick = () => { aroundRadius = radius; renderAround(); showAround(); }; element("aroundRadii").append(button); }
    element("aroundButton").onclick = () => { aroundFor = aroundFor === state.selection.tile ? -1 : state.selection.tile; renderAround(); if (aroundFor >= 0) showAround(); };
  }
  const tile = state.selection ? state.selection.tile : -1, isFit = trialChoice("around") === "on" && tile >= 0 && hasValues() && !isComparing(), isOpen = isFit && aroundFor === tile;
  box.hidden = !isFit; if (!isOpen) aroundFor = -1; element("aroundPart").hidden = !isOpen; element("aroundButton").setAttribute("aria-expanded", String(isOpen)); drawAround(isOpen ? aroundRing(tile, aroundRadius) : null);
  const isSmall = isOpen && element("selectionCard").getBoundingClientRect().width > 0.6 * mapView.map.getContainer().clientWidth; element("aroundButton").textContent = isSmall ? "Back to the card" : "The area around it";
  for (const part of element("selectionCard").children) if (part !== box && part.id !== "selectionClose" && !part.contains(element("selectionName")) && !part.contains(element("selectionClose"))) { if (isSmall) part.dataset.aroundHides = "1"; else delete part.dataset.aroundHides; }
  if (!isOpen) return;
  for (const button of element("aroundRadii").children) { const isIt = Number(button.dataset.radius) === aroundRadius; button.setAttribute("aria-pressed", String(isIt)); button.style.fontWeight = isIt ? "700" : ""; }
  // Every tile whose middle lies in the circle, found on a grid finer than the tiles.
  const [north, east] = tiles.point(tile).map((degrees) => degrees / 1e7), narrower = Math.cos(north * Math.PI / 180), step = Math.max(0.1, aroundRadius / 25), found = new Set(); let isMissing = false;
  for (let up = -aroundRadius; up <= aroundRadius; up += step) for (let across = -aroundRadius; across <= aroundRadius; across += step) { if (Math.hypot(up, across) > aroundRadius) continue; const one = tiles.at(north + up / 111.2, east + across / (111.2 * narrower)); if (one === undefined || one === null) isMissing = true; else if (one >= 0) found.add(one); }
  const homes = []; let people = 0;
  for (const one of found) {
    const [latitude, longitude] = tiles.point(one).map((degrees) => degrees / 1e7); if (Math.hypot((latitude - north) * 111.2, (longitude - east) * 111.2 * narrower) > aroundRadius) continue;
    const residents = tiles.residents(one); if (!residents) continue; const time = valueAt(one); if (time === null || time === undefined) { isMissing = true; continue; } homes.push([time === time ? time : Infinity, residents]); people += residents;
  }
  const times = element("aroundTimes"); if (isMissing) { times.textContent = "calculating…"; clearTimeout(aroundTimer); aroundTimer = setTimeout(renderAround, 400); return; }
  if (!people) { times.textContent = "Nobody lives within " + aroundText(aroundRadius) + "."; return; }
  homes.sort((one, other) => one[0] - other[0]);
  const timeOfShare = (share) => { let sum = 0; for (const [time, residents] of homes) { sum += residents; if (sum >= share * people) return time; } return homes[homes.length - 1][0]; }, said = (time) => (time === Infinity ? "no connection" : timeText(time)), parts = new Map();
  for (const [time, residents] of homes) { const colour = time === Infinity ? "#8c8c8c" : SHOWN_COLOURS[colourNumbersOf([time])[0]]; parts.set(colour, (parts.get(colour) || 0) + residents); }
  const low = said(timeOfShare(0.1)), high = said(timeOfShare(0.9));
  times.innerHTML = "<b>" + said(timeOfShare(0.5)) + "</b> for a typical home within " + aroundText(aroundRadius) + (homes.length < 2 ? ". Only one tile has homes." : low === high ? ", nearly the same for all." : ", for most between " + low + " and " + high + ".") + '<div style="display:flex;height:12px;margin:6px 0 4px;border-radius:3px;overflow:hidden">' + [...parts].map(([colour, count]) => '<i style="background:' + colour + ";width:" + (100 * count / people).toFixed(1) + '%"></i>').join("") + '</div><span class="note">about ' + Number(people.toPrecision(2)).toLocaleString("en") + " residents, by colour</span>";
}
// The ＋ beside a search result:''')
change("main.js", "if (!selection) { mapView.setSelection(null); return; }", "if (!selection) { mapView.setSelection(null); aroundFor = -1; drawAround(null); return; }")
change("main.js", 'compare.textContent = here ? COMPARE_BUTTON_AGAIN : COMPARE_BUTTON;', 'compare.textContent = here ? COMPARE_BUTTON_AGAIN : COMPARE_BUTTON;\n  renderAround();')
for name, text in new.items(): (folder / name).write_text(text, encoding="utf-8")
print("changed: " + ", ".join(new))
