#!/usr/bin/env python3
"""Makes a copy of the published site in which the hexagons are drawn by the trial's custom layer. Usage: patched_site.py TARGET_FOLDER
Data files are linked, not copied. #graphics=no in the address gives the canvas of today in the same copy; #picture=no leaves out the picture kept from the last visit."""
import os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SITE, PAGE, target = os.path.join(ROOT, "docs"), os.path.join(ROOT, "trials", "browser", "page"), sys.argv[1]
os.makedirs(target)
for name in os.listdir(SITE):
    if name not in ("main.js", "mapview.js"):
        os.symlink(os.path.join(SITE, name), os.path.join(target, name))
for name in ("hexagon-layer.js", "last-picture.js"):
    shutil.copy(os.path.join(PAGE, name), target)
os.symlink(PAGE, os.path.join(target, "speed-test"))


def patch(name, changes):
    text = open(os.path.join(SITE, name), encoding="utf-8").read()
    for old, new in changes:
        if text.count(old) != 1:
            sys.exit(f"{name}: found {text.count(old)} times, expected once: {old[:70]}")
        text = text.replace(old, new)
    open(os.path.join(target, name), "w", encoding="utf-8").write(text)


patch("mapview.js", [
    ("    map.addLayer({ id: \"selection-halo\"", "    if (graphicsLayer) map.addLayer(graphicsLayer, below);\n    map.addLayer({ id: \"selection-halo\""),
    ("  const hexagonCanvas = document.createElement(\"canvas\");", "  let graphicsLayer = null;\n  const hexagonCanvas = document.createElement(\"canvas\");"),
    # after a lost graphics context (phones do that to pages in the background) the map library puts back everything but custom layers
    ("  map.on(\"style.load\", addOwnLayers);", "  map.on(\"style.load\", () => { addOwnLayers(); if (graphicsLayer && !map.getLayer(graphicsLayer.id)) map.addLayer(graphicsLayer, \"selection-halo\"); });"),
    ("    hexagonCanvas,\n", "    hexagonCanvas,\n    useGraphicsLayer(layer) { graphicsLayer = layer; if (layer && map.getSource(\"hexagons\")) map.addLayer(layer, \"selection-halo\"); },\n"),
])
main = open(os.path.join(SITE, "main.js"), encoding="utf-8").read()
version = re.search(r"\./mapview\.js(\?v=\w+)", main).group(1)
patch("main.js", [
    (f"import {{ createMapView, CREDITS }} from \"./mapview.js{version}\";", f"import {{ createMapView, CREDITS }} from \"./mapview.js{version}\";\nimport {{ createHexagonLayer }} from \"./hexagon-layer.js\";\nimport {{ readLastPicture, keepLastPicture }} from \"./last-picture.js\";\nconst pictureWanted = !location.hash.includes(\"picture=no\"); let lastPicture = null;\nif (pictureWanted) readLastPicture().then((picture) => {{ lastPicture = picture; if (picture && accumulator && !tileValues) drawHexagons(true); }});\n// everything the picture depends on; the picture of the last visit is painted while the values are not there yet\nconst pictureName = () => JSON.stringify([dataVersionOf(manifest), tiles.tileSet, tiles.count, countries && countries.keys, state.places.map(keptPlace).map((place) => [place.point, place.weight]), state.direction, state.kindOfDay, state.ticketMode, state.filterMinutes, state.dayparts, state.activeDaypart]);\nfunction pictureOfLastVisit() {{\n  if (tileValues || !lastPicture || !accumulator || lastPicture.numbers.length !== tiles.count || lastPicture.name !== pictureName()) return null;\n  if (!globalThis.lastPictureShown) globalThis.lastPictureShown = {{ at: performance.now(), numbers: lastPicture.numbers, colours: shownColours() }}; return lastPicture.numbers;\n}}\nlet graphics = null, graphicsTiles = null, graphicsShown = null;\nlet graphicsWanted = !location.hash.includes(\"graphics=no\");"),
    ("  const tileColours = waiting ? waitingColours : filteredTiles(), COLOUR_LIST = waiting ? [", "  const keptPicture = waiting ? pictureOfLastVisit() : null, tileColours = waiting ? keptPicture || waitingColours : filteredTiles(), COLOUR_LIST = waiting && !keptPicture ? ["),
    ("  accumulator = createAccumulator(tiles.count);\n  // If the device", "  accumulator = createAccumulator(tiles.count);\n  if (lastPicture) drawHexagons(true);\n  // If the device"),
    ("  drawHexagons(!quietly); renderSelection();\n}", "  drawHexagons(!quietly); renderSelection();\n  if (pictureWanted && tileValues && !tilesNotYet) keepLastPicture(pictureName(), () => { if (!foregroundComplete || !tileValues || tilesNotYet) throw new Error(\"not finished\"); return filteredTiles(); });\n}"),
    ("  if (!mapView || !tiles) return;\n  const visible = mapView.box(0), zoom", """  if (!mapView || !tiles) return;
  if (graphicsWanted && !refinement) {
    if (graphicsTiles !== tiles) {
      if (graphics) mapView.map.removeLayer(graphics.layer.id);
      graphics = createHexagonLayer(mapView.map, tiles, tileHeights(tiles), (tile) => cornersOf(tiles.levels[0], tile), (tile) => parentCornersOf(tiles, tile), { opacity: settings.hexagonOpacity, lines: { fromZoom: settings.tileLines.fromZoom, cssWidth: settings.tileLines.cssWidth, rgba: [20 / 255, 20 / 255, 26 / 255, 0.42] }, onFailure: (why) => { console.warn("hexagons back on the canvas: " + why); graphicsWanted = false; mapView.map.removeLayer(graphics.layer.id); mapView.useGraphicsLayer(null); drawHexagons(true); } });
      graphicsTiles = tiles; graphicsShown = null; mapView.useGraphicsLayer(graphics.layer); globalThis.graphicsLayer = graphics;
    }
    const started = performance.now(); if (!tileValues && !waitingColours) waitingColours = new Uint8Array(tiles.count);
    const numbers = tileValues ? filteredTiles() : pictureOfLastVisit() || waitingColours;
    if (graphicsShown !== numbers || evenIfUnmoved) { graphics.setColours(numbers, numbers !== waitingColours ? shownColours() : [settings.notCalculatedYetColour]); graphicsShown = numbers; lastPaintMilliseconds = performance.now() - started; renderLegend(); }
    drawn = { box: mapView.box(settings.paintedMarginShare), zoom: mapView.map.getZoom(), levelNumber: 0, count: tiles.count };
    return;
  }
  const visible = mapView.box(0), zoom"""),
])
