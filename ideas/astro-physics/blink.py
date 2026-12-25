"""Trial "hold to see before": python3 -I blink.py <folder with main.js>. Fits docs/page of 29edef6, alone or after the other trials (before spread_play.py or after it).
The last finished picture is kept as a copy. While the button in the legend is held, it lies on the map in place of the present one, like the two plates of a blink comparator."""
import sys, os
folder = sys.argv[1]
def changed(name, pairs):
    text = open(os.path.join(folder, name), encoding="utf-8").read()
    for old, new in pairs:
        if text.count(old) != 1: sys.exit(f"{name}: found {text.count(old)} times instead of once: {old[:70]}")
        text = text.replace(old, new)
    return name, text
entry = '  { key: "blink", label: "See what a change did", options: [{ key: "off", label: "Off" }, { key: "on", label: "Hold to see before" }], default: "off", look: "Change the day, the direction or a place, wait until the map is finished, then hold the button in the legend." },\n'
results = [
 changed("settings.js", [("export const TRIALS = [", "export const TRIALS = [\n" + entry)]),
 changed("mapview.js", [
  ("    hexagonCanvas,\n", r'''    hexagonCanvas,
    // A copy of the picture and its place on the map; into: an earlier copy that is no longer needed.
    copyPicture(into) {
      const canvas = (into && into.canvas) || document.createElement("canvas"); canvas.width = hexagonCanvas.width; canvas.height = hexagonCanvas.height; canvas.getContext("2d").drawImage(hexagonCanvas, 0, 0);
      return { canvas, corners: hexagonCorners };
    },
    // Lays a copy on the map in place of the present picture; null: the present one is back. Marks that belong to the present picture are hidden as long.
    showCopy(copy) {
      const marks = ["summit-minutes", "place-outlines", "selection-halo", "selection-line"].filter((name) => map.getLayer(name));
      if (map.getLayer("hexagons-before")) { map.removeLayer("hexagons-before"); map.removeSource("hexagons-before"); }
      if (copy) {
        map.addSource("hexagons-before", { type: "canvas", canvas: copy.canvas, coordinates: copy.corners, animate: false });
        map.addLayer({ id: "hexagons-before", type: "raster", source: "hexagons-before", paint: { "raster-opacity": pictureOpacity, "raster-fade-duration": 0 } }, "hexagon-fill");
        const source = map.getSource("hexagons-before"); source.play(); map.once("render", () => source.pause());
      }
      map.setLayoutProperty("hexagon-fill", "visibility", copy ? "none" : "visible"); for (const name of marks) map.setLayoutProperty(name, "visibility", copy ? "none" : "visible");
    },
''')]),
 changed("main.js", [
  ("  if (!whileMoving) renderLegend();\n}\n", r'''  if (!whileMoving) renderLegend();
  keepForBlink(whileMoving);
}
// Trial "hold to see before". A view that stood finished for a moment is kept when another one takes its place; steps of a dragged slider are not.
let blinkNow = null, blinkBefore = null, blinkHeld = false;
const blinkIsOn = () => trialChoice("blink") === "on";
function keepForBlink(whileMoving) {
  if (!blinkIsOn() || whileMoving || !regionMap.state.isDone || !hasValues() || countedJobs.length < wantedJobs().length) { renderBlink(); return; }
  const within = filterInForce(), places = state.places.filter((place) => place.weight > 0).map((place) => place.tile + "*" + place.weight).join(), title = element("legendTitle").textContent, key = [title, places, within].join("|");
  const isNew = !blinkNow || blinkNow.key !== key, settled = blinkNow && performance.now() - blinkNow.since > 1200, spare = isNew && settled ? blinkBefore : blinkNow;
  if (isNew && settled) blinkBefore = blinkNow;
  blinkNow = { key, since: isNew ? performance.now() : blinkNow.since, places, count: state.places.length, title: title + (within ? ", within " + timeText(within) : ""), ...mapView.copyPicture(spare) };
  renderBlink();
}
// Only where the kept picture covers the whole map in view.
function blinkFits() {
  if (!blinkBefore || !blinkNow || !regionMap.state.isDone) return false;
  const [[west, north], , [east, south]] = blinkBefore.corners, view = mapView.map.getBounds();
  return view.getWest() >= west && view.getEast() <= east && view.getNorth() <= north && view.getSouth() >= south;
}
// Only what was different before: "Mon-Thu", "To your places", "2 places".
function blinkDifference() {
  const now = blinkNow.title.split(", "), parts = blinkBefore.title.split(", ").filter((part) => !now.includes(part));
  if (blinkBefore.places !== blinkNow.places) parts.unshift(blinkBefore.count === blinkNow.count ? "other places" : blinkBefore.count + (blinkBefore.count === 1 ? " place" : " places"));
  return parts.join(", ") || "all tiles";
}
function renderBlink() {
  let button = element("blinkButton");
  if (!button) {
    if (!blinkIsOn()) return;
    button = document.createElement("button"); button.id = "blinkButton"; button.type = "button"; button.className = "quiet"; button.textContent = "Hold to see before";
    button.style.cssText = "touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;margin-top:5px;min-height:32px;width:100%"; element("legend").append(button);
    const hold = (isHeld) => {
      if (isHeld === blinkHeld || (isHeld && !blinkFits())) return; blinkHeld = isHeld; mapView.showCopy(isHeld ? blinkBefore : null);
      element("legendTitle").textContent = isHeld ? "Before: " + blinkDifference() : blinkNow.title; button.classList.toggle("on", isHeld); if (!isHeld) renderLegend();
    };
    button.onpointerdown = (event) => { event.preventDefault(); button.setPointerCapture(event.pointerId); hold(true); }; for (const kind of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) button.addEventListener(kind, () => hold(false));
    button.onkeydown = (event) => { if (event.key === " " || event.key === "Enter") { event.preventDefault(); hold(true); } }; button.onkeyup = () => hold(false); button.oncontextmenu = (event) => event.preventDefault();
    addEventListener("blur", () => hold(false)); mapView.map.on("moveend", renderBlink);
  }
  button.hidden = !blinkIsOn() || (!blinkHeld && !blinkFits());
}
''')])]
for name, text in results: open(os.path.join(folder, name), "w", encoding="utf-8").write(text)
print("changed:", ", ".join(name for name, _ in results))
