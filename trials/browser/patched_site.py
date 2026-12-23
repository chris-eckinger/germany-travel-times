#!/usr/bin/env python3
"""Makes a copy of the published site in which the hexagons are drawn by the trial's custom layer. Usage: patched_site.py TARGET_FOLDER
Data files are linked, not copied. #graphics=no in the address gives the canvas of today in the same copy."""
import os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SITE, PAGE, target = os.path.join(ROOT, "docs"), os.path.join(ROOT, "trials", "browser", "page"), sys.argv[1]
os.makedirs(target)
for name in os.listdir(SITE):
    if name not in ("main.js", "mapview.js"):
        os.symlink(os.path.join(SITE, name), os.path.join(target, name))
shutil.copy(os.path.join(PAGE, "hexagon-layer.js"), target)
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
    ("    hexagonCanvas,\n", "    hexagonCanvas,\n    useGraphicsLayer(layer) { graphicsLayer = layer; if (map.getSource(\"hexagons\")) map.addLayer(layer, \"selection-halo\"); },\n"),
])
main = open(os.path.join(SITE, "main.js"), encoding="utf-8").read()
version = re.search(r"\./mapview\.js(\?v=\w+)", main).group(1)
patch("main.js", [
    (f"import {{ createMapView, CREDITS }} from \"./mapview.js{version}\";", f"import {{ createMapView, CREDITS }} from \"./mapview.js{version}\";\nimport {{ createHexagonLayer }} from \"./hexagon-layer.js\";\nlet graphics = null, graphicsTiles = null, graphicsShown = null;\nconst graphicsWanted = !location.hash.includes(\"graphics=no\");"),
    ("  if (!mapView || !tiles) return;\n  const visible = mapView.box(0), zoom", """  if (!mapView || !tiles) return;
  if (graphicsWanted && !refinement) {
    if (graphicsTiles !== tiles) {
      if (graphics) mapView.map.removeLayer(graphics.layer.id);
      graphics = createHexagonLayer(mapView.map, tiles, tileHeights(tiles), (tile) => cornersOf(tiles.levels[0], tile), (tile) => parentCornersOf(tiles, tile), { opacity: settings.hexagonOpacity, lines: { fromZoom: settings.tileLines.fromZoom, cssWidth: settings.tileLines.cssWidth, rgba: [20 / 255, 20 / 255, 26 / 255, 0.42] } });
      graphicsTiles = tiles; graphicsShown = null; mapView.useGraphicsLayer(graphics.layer); globalThis.graphicsLayer = graphics;
    }
    const started = performance.now(); if (!tileValues && !waitingColours) waitingColours = new Uint8Array(tiles.count);
    const numbers = tileValues ? filteredTiles() : waitingColours;
    if (graphicsShown !== numbers || evenIfUnmoved) { graphics.setColours(numbers, tileValues ? shownColours() : [settings.notCalculatedYetColour]); graphicsShown = numbers; lastPaintMilliseconds = performance.now() - started; renderLegend(); }
    drawn = { box: mapView.box(settings.paintedMarginShare), zoom: mapView.map.getZoom(), levelNumber: 0, count: tiles.count };
    return;
  }
  const visible = mapView.box(0), zoom"""),
])
