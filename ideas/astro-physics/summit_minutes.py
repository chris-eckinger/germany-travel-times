"""Puts the trial "minutes at places that stand out" into a folder of the page: python3 -I summit_minutes.py <folder with main.js> [without-dots].
The files s.bin, s-set-*.bin and summits.json come from build_summits.mjs. Fits docs/trial of 527a2ae and docs/page of 29edef6, with or without waiting_colours.py."""
import sys, os
folder = sys.argv[1]
def changed(name, pairs):
    text = open(os.path.join(folder, name), encoding="utf-8").read()
    for old, new in pairs:
        if text.count(old) != 1: sys.exit(f"{name}: found {text.count(old)} times instead of once: {old[:70]}")
        text = text.replace(old, new)
    return name, text
entry = '  { key: "summits", label: "Minutes on the map", options: [{ key: "off", label: "Off" }, { key: "on", label: "At places that stand out" }], default: "off", look: "Places that are clearly quicker to reach than the land around them carry their time. Zoom in for more of them." },\n'
settings = open(os.path.join(folder, "settings.js"), encoding="utf-8").read()
results = [
 changed("settings.js", [("export const TRIALS = [];", "export const TRIALS = [\n" + entry + "];") if "export const TRIALS = [];" in settings else ("export const TRIALS = [\n", "export const TRIALS = [\n" + entry)]),
 changed("regionmap.js", [
  ("{ a: 48, b: 36, c: 24 }[chunk.name]", "{ a: 48, b: 36, c: 24, s: 48 }[chunk.name]"),
  ('CLASSES = ["a", "b", "c"], HOURS', 'CLASSES = ["a", "b", "c", "s"], HOURS'),
  ("const classesOfLevel = (level) => CLASSES.slice(0, level - 6);", "const classesOfLevel = (level) => CLASSES.slice(0, Math.min(3, level - 6));"),
  ("    for (const region of wantedRegions) if (index.regions[region][coarsest]) yield [region, coarsest];\n",
   "    for (const region of wantedRegions) if (index.regions[region][coarsest]) yield [region, coarsest];\n    if (shown.summits && !isLong()) for (const region of wantedRegions) if (index.regions[region].s) yield [region, \"s\"];\n"),
  ("for (const chunk of everyChunk()) if (chunk.wasInView && isUpToDate(chunk) && valuesOf(chunk)) {", 'for (const chunk of everyChunk()) if (chunk.name !== "s" && chunk.wasInView && isUpToDate(chunk) && valuesOf(chunk)) {'),
  ("  // ---- painting ---", '''  // ---- summits ------------------------------------------------------------------------------------------------------
  // Places that are clearly quicker to reach than the land around them: a small class of their own, "s", so that their minutes are
  // those of the exact tile at every zoom. found: summits.json.
  let summits = null;
  function useSummits(found) { if (summits) return; summits = found; joinSummits(index, found); for (const worker of workers) worker.postMessage({ type: "summits", found }); state.isDone = false; look(); }
  // Those to be shown at a zoom, with the value of the view: the most important first.
  function summitsInView(zoom) {
    const rows = []; if (!summits || !shown.summits || !target.size || isLong()) return rows;
    for (const region of wantedRegions) {
      const list = index.regions[region].summits, held = chunks.get(region), chunk = held && held.s, values = list && chunk && isUpToDate(chunk) ? valuesOf(chunk) : null; if (!values) continue;
      const { latitudeE7, longitudeE7 } = chunk.geometry.drawn[9];
      for (let at = 0; at < list.length; at++) if (list[at][1] <= zoom && values[at] === values[at]) rows.push({ latitude: latitudeE7[at] / 1e7, longitude: longitudeE7[at] / 1e7, value: values[at], rank: list[at][1], name: list[at][2] });
    }
    return rows.sort((one, other) => one.rank - other.rank);
  }

  // ---- painting ---'''),
  ("want, moved, moving,", "want, useSummits, hasSummits: () => Boolean(summits), summitsInView, moved, moving,"),
  ("import { joinSets } from", "import { joinSets, joinSummits } from")]),
 changed("regionsets.js", [
  ("// Adds the sets to the index, in the page and in every worker alike.\n", '''// Adds the summits (summits.json) to the index, in the page and in every worker alike: a class "s" of the regions that have any.
export function joinSummits(index, found) { for (const [region, list] of Object.entries(found.regions)) Object.assign(index.regions[region], { s: "s.bin", summits: list }); index.summitsOfSets = found.sets; }

// Adds the sets to the index, in the page and in every worker alike.
'''),
  ("    if (!classes.includes(name)) continue;\n", '    const ofSummits = name === "s" && index.summitsOfSets[coarse]; if (name === "s" ? !ofSummits || !ofSummits.cells.includes(index.regions[region].cell) : !classes.includes(name)) continue;\n'),
  ('await containerOf(name === "a" ? coarse : file), name === "a" ?', 'await containerOf(ofSummits ? ofSummits.file : name === "a" ? coarse : file), name === "a" || ofSummits ?')]),
 changed("tileworker.js", [
  ("import { joinSets, withSetWalks } from", "import { joinSets, joinSummits, withSetWalks } from"),
  ("numbers: { a: lists[0], b: lists[1], c: lists[2] }, high", "numbers: { a: lists[0], b: lists[1], c: lists[2], get s() { return summitNumbers(region, positions, kinds); } }, high"),
  ("const SHAPES_KEPT = 8,", '''// The places of a region's summits in its list of tiles; both lists rise.
function summitNumbers(region, positions, kinds) {
  const list = index.regions[region].summits, numbers = new Uint32Array(list.length); let tile = 0;
  list.forEach(([key], at) => { while (tile < positions.length && positions[tile] * 2 + (kinds[tile] & 1) < key) tile++; if (tile === positions.length || positions[tile] * 2 + (kinds[tile] & 1) !== key) throw new Error("The list of summits does not fit the tiles"); numbers[at] = tile; });
  return numbers;
}
const SHAPES_KEPT = 8,'''),
  ('name === "a" ? String(region) : "block")', 'name === "a" || name === "s" ? String(region) : "block")'),
  ('    if (name !== "a") containers.delete(', '    if (name !== "a" && name !== "s") containers.delete('),
  ('  if (type === "sets") {', '  if (type === "summits") { joinSummits(index, event.data.found); return; }\n  if (type === "sets") {')]),
 changed("mapview.js", [
  ("    addOverview(below);\n    map.addLayer({ id: \"hexagon-fill\"", '''    addOverview(below);
    map.addSource("summits", { type: "geojson", data: summitData });
    map.addLayer({ id: "hexagon-fill"'''),
  ("  // After a lost graphics context the map library puts everything back", '''  // Minutes at places that stand out: below the names in the order of the layers, so that a name goes before a number, and the number
  // stands on the spot itself or, where a name stands there, under or above the name.
  let summitData = EMPTY, summitRows = [];
  // The dot on the exact tile, in that tile's own colour as the land shows it, that is over the pale land of the background map: white edge, thin dark line.
  function dotImage(colour) {
    const size = 24, canvas = document.createElement("canvas"); canvas.width = canvas.height = size; const context = canvas.getContext("2d");
    for (const [radius, fill] of [[11, "#222"], [9.6, "#fff"], [6.8, "#e8e7e3"], [6.8, colour]]) { context.beginPath(); context.arc(size / 2, size / 2, radius, 0, 7); context.fillStyle = fill; context.globalAlpha = fill === colour ? pictureOpacity : 1; context.fill(); }
    return context.getImageData(0, 0, size, size);
  }
  function drawSummits() {
    for (const { colour } of summitRows) if (!map.hasImage("summit-" + colour)) map.addImage("summit-" + colour, dotImage(colour), { pixelRatio: 2 });
    const places = markerPlaces.map((place) => map.project([place.longitude, place.latitude]));
    summitData = { type: "FeatureCollection", features: summitRows.filter((row) => { const at = map.project([row.longitude, row.latitude]); return !places.some((place) => Math.hypot(place.x - at.x, place.y - at.y) < 24); }).map(({ latitude, longitude, text, rank, name, colour }) => ({ type: "Feature", properties: { text, rank, name, dot: "summit-" + colour }, geometry: { type: "Point", coordinates: [longitude, latitude] } })) };
    const source = map.getSource("summits"); if (source) source.setData(summitData);
  }
  // Above the background map's names of towns, below those of countries: dot, name and minutes come as one, and the background's own name of that town gives way.
  function addSummits() {
    const layers = map.getStyle().layers || [], fontOf = (layer) => layer.type === "symbol" && layer.layout && Array.isArray(layer.layout["text-font"]) && layer.layout["text-font"][0], names = layers.find((layer) => /regular/i.test(fontOf(layer) || "")) || layers.find(fontOf);
    if (!names || !map.getSource("summits") || map.getLayer("summit-minutes")) return;
    const bold = layers.map((layer) => layer.layout && layer.layout["text-font"]).find((font) => Array.isArray(font) && /bold/i.test(font[0])), countries = layers.find((layer) => layer.type === "symbol" && /"country"/.test(JSON.stringify(layer.filter || "")) && !/"match"/.test(JSON.stringify(layer.filter)));
    map.addLayer({ id: "summit-minutes", type: "symbol", source: "summits", layout: { "icon-image": ["get", "dot"], "icon-padding": 1, "text-field": ["format", ["get", "name"], { "text-font": ["literal", names.layout["text-font"]] }, "\\n", {}, ["get", "text"], { "text-font": ["literal", bold || names.layout["text-font"]] }], "text-font": names.layout["text-font"], "text-max-width": 9, "text-size": 12, "text-line-height": 1.1, "symbol-sort-key": ["get", "rank"], "text-padding": 2,
      "text-variable-anchor-offset": ["bottom", [0, -0.55], "top", [0, 0.55], "left", [0.7, 0], "right", [-0.7, 0]], "text-justify": "auto" }, paint: { "text-color": "#0b0b0b", "text-halo-color": "rgba(255,255,255,0.92)", "text-halo-width": 1.8 } }, countries && countries.id);
  }
  // After a lost graphics context the map library puts everything back'''),
  ('map.on("style.load", () => { addOwnLayers();', 'map.on("style.load", () => { addOwnLayers(); addSummits();'),
  ('map.on("load", () => { addOwnLayers();', 'map.on("load", () => { addOwnLayers(); addSummits();'),
  ("    setHere(", '''    // rows: [{ latitude, longitude, text, rank, name, colour }]; none within 24 points of a place of the visitor.
    showSummits(rows) { summitRows = rows; drawSummits(); },
    setHere(''')]),
 changed("main.js", [
  ("  regionMap.setShown(shown);\n", "  shown.summits = trialChoice(\"summits\") === \"on\";\n  regionMap.setShown(shown); if (shown.summits) loadSummits();\n"),
  ("  drawHexagons(!quietly); renderSelection();\n}\n", '''  drawHexagons(!quietly); renderSelection(); renderSummits();
}
// Trial "summits": the minutes of the view, average or longest trip as chosen, at places that stand out. None while the map shows a comparison or
// for a time beyond the filter.
let summitsLoading = null, summitsShown = "";
function loadSummits() { if (!summitsLoading) summitsLoading = downloadJson(regionMap.folder + "summits.json").then((found) => regionMap.useSummits(found)).catch(() => { summitsLoading = null; }); }
function renderSummits() {
  const within = filterInForce(), isOn = trialChoice("summits") === "on" && state.places.length && !isComparing();
  const rows = isOn ? regionMap.summitsInView(mapView.map.getZoom()).filter(({ value }) => value < settings.noConnectionMinutes && (!within || value < within)).map((row) => Object.assign(row, { text: minutesText(row.value), colour: SHOWN_COLOURS[colourNumbersOf([row.value])[0]] })) : [];
  const now = rows.length ? mapView.map.getZoom().toFixed(2) + rows.map((row) => row.latitude + row.text + row.colour).join() + state.places.map((place) => place.tile).join() : ""; if (now === summitsShown) return;
  summitsShown = now; mapView.showSummits(rows);
}
'''),
  ("regionMap.moved(); drawHexagons(false); }", "regionMap.moved(); drawHexagons(false); renderSummits(); }")])]
if "without-dots" in sys.argv[2:]:      # name and minutes alone, in the middle of the spot
    for old, new in [('"icon-image": ["get", "dot"], "icon-padding": 1, ', ""), ('["bottom", [0, -0.55], "top", [0, 0.55], "left", [0.7, 0], "right", [-0.7, 0]]', '["center", [0, 0]]')]:
        assert sum(text.count(old) for _, text in results) == 1, old
        results = [(name, text.replace(old, new)) for name, text in results]
for name, text in results: open(os.path.join(folder, name), "w", encoding="utf-8").write(text)
print("changed:", ", ".join(name for name, _ in results))
