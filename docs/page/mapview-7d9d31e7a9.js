// The map: a street map in the background (if its service answers), the hexagons underneath its labels, the outline of
// the selected tile and the markers of the places.
import { writeText } from "./words-7d9d31e7a9.js?v=7d9d31e7a9";
import { settings } from "./settings-7d9d31e7a9.js?v=7d9d31e7a9";
import { bringStyle, openStreets } from "./streets-7d9d31e7a9.js?v=7d9d31e7a9";
import { mercatorHeight } from "./tiles-7d9d31e7a9.js?v=7d9d31e7a9";

const maplibregl = globalThis.maplibregl;
const EMPTY = { type: "FeatureCollection", features: [] };
const PLAIN_STYLE = { version: 8, sources: {}, layers: [{ id: "plain-background", type: "background", paint: { "background-color": "#f3f2ee" } }] };
// What holds for the whole map, and Germany's own sources; those of the other countries come from countries.json (main.js: allCredits).
export const GERMAN_CREDITS = "timetable <a href=\"https://www.delfi.de\" target=\"_blank\" rel=\"noopener\">DELFI e.V.</a>, provided by <a href=\"https://gtfs.de\" target=\"_blank\" rel=\"noopener\">gtfs.de</a>, <a href=\"https://creativecommons.org/licenses/by/4.0/\" target=\"_blank\" rel=\"noopener\">CC BY 4.0</a>; 24 bus lines in the Ostallgäu from <a href=\"https://www.mvv-muenchen.de/service-hilfe/mvv-content-fuer-entwickler\" target=\"_blank\" rel=\"noopener\">Münchner Verkehrs- und Tarifverbund GmbH (MVV)</a>, retrieved 23 December 2026, feed version 20261222, <a href=\"https://creativecommons.org/licenses/by/4.0/\" target=\"_blank\" rel=\"noopener\">CC BY 4.0</a>; 19 bus lines and 2 Rhine ferries in North Rhine-Westphalia and nearby from <a href=\"https://www.opendata-oepnv.de/ht/de/organisation/bundeslaender/nrw/startseite\" target=\"_blank\" rel=\"noopener\">AVV, NWL, VRR, VRS (Soll-Fahrplandaten NRW)</a>, retrieved 23 December 2026, feed version 20261222, <a href=\"https://creativecommons.org/licenses/by/4.0/\" target=\"_blank\" rel=\"noopener\">CC BY 4.0</a>; bus trips missing there, in Schleswig-Holstein from <a href=\"https://opendata.schleswig-holstein.de/dataset/fahrplandaten\" target=\"_blank\" rel=\"noopener\">nah.sh</a>, retrieved 24 December 2026, <a href=\"https://creativecommons.org/licenses/by/4.0/\" target=\"_blank\" rel=\"noopener\">CC BY 4.0</a>, changed; in Baden-Württemberg, Rhineland-Palatinate and Saarland from <a href=\"https://www.mobidata-bw.de/dataset/gebundelte-soll-fahrplandaten-fur-baden-wurttemberg-rheinland-pfalz-und-saarland-ohne-linienverlauf\" target=\"_blank\" rel=\"noopener\">MobiData BW / NVBW</a>, retrieved 24 December 2026, <a href=\"https://www.govdata.de/dl-de/by-2-0\" target=\"_blank\" rel=\"noopener\">Datenlizenz Deutschland – Namensnennung – Version 2.0</a>, changed, residents Statistische Ämter des Bundes und der Länder, Zensus 2022, <a href=\"https://www.govdata.de/dl-de/by-2-0\" target=\"_blank\" rel=\"noopener\">dl-de/by-2-0</a>";
export const CREDITS = "Walking paths: © <a href=\"https://www.openstreetmap.org/copyright\" target=\"_blank\" rel=\"noopener\">OpenStreetMap contributors</a> · " +
  "Slopes on the walks: produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30. · " +
  "Search: <a href=\"https://photon.komoot.io\" target=\"_blank\" rel=\"noopener\">Photon by komoot</a>";

// handlers: { onSelect(latitude, longitude, byRestingFinger, byFinger), onPoint(latitude, longitude, x, y), onPointLeft(), onMoved(), onMoving(), onHeading({ zoom, west, east, south, north }), onBackground(isAvailable) }
// A colour as the four bytes of a pixel; 0: tiles of this colour are left out.
function inkOf(colour) {
  if (!colour) return 0;
  const parts = colour.startsWith("#") ? [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16)) : colour.match(/\d+/g).map(Number);
  return (0xFF000000 | (parts[2] << 16) | (parts[1] << 8) | parts[0]) >>> 0;
}

export function createMapView(container, handlers) {
  // The map is drawn with WebGL; without it the library only throws a piece of JSON.
  const probe = document.createElement("canvas");
  if (!probe.getContext("webgl2") && !probe.getContext("webgl")) throw new Error("this browser cannot draw the map. It needs WebGL, which is switched off or missing here. Another browser may work.");
  // streets: resolves when the first tiles of the street map are there with their names, or when it is not answering.
  let tellStreets = null; const streets = new Promise((resolve) => { tellStreets = resolve; }), tellBackground = (isThere) => { if (!isThere) tellStreets(); handlers.onBackground(isThere); };
  const map = new maplibregl.Map({ container, style: PLAIN_STYLE, center: settings.firstView.centre, zoom: settings.firstView.zoom, minZoom: 4, maxZoom: 16,
    dragRotate: false, pitchWithRotate: false, touchPitch: false, attributionControl: false,
    transformRequest: openStreets(maplibregl, settings.mapStyleAddress, tellBackground),
    maxTileCacheSize: 20 });                       // parts of the street map kept out of view: without a limit they add up to 200 MB
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  let creditsControl = null;
  const foldCredits = () => { const box = map.getContainer().querySelector(".maplibregl-ctrl-attrib"); if (box) { box.classList.remove("maplibregl-compact-show"); box.removeAttribute("open"); } };
  // The full credits stay folded behind the "i" button at every size, or they would cover the map; the legend carries a short line that is always in view.
  const showCredits = (credits) => { if (creditsControl) map.removeControl(creditsControl); creditsControl = new maplibregl.AttributionControl({ compact: true, customAttribution: credits }); map.addControl(creditsControl, "bottom-right"); foldCredits(); };
  showCredits(CREDITS + " · Germany: " + GERMAN_CREDITS);
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
  map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-right");
  let selectionData = EMPTY, placeOutlineData = EMPTY, placeDotData = EMPTY, markerColour = settings.markerColour;
  // The hexagons are painted on a canvas of our own, which the map shows as a picture stretched over a box of the map.
  // (Handing some 20,000 hexagons to the map library as shapes cost several hundred megabytes of memory.)
  let lineBeforeData = { type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: [] } };
  const hexagonCanvas = document.createElement("canvas");
  hexagonCanvas.width = hexagonCanvas.height = 2;
  let hexagonCorners = [[0, 1], [1, 1], [1, 0], [0, 0]];
  const markers = [];
  let stamped = new Uint32Array(0);                                  // room for the numbers of the tiles in a picture, used again
  let overviewData = null, overviewFilter = null;                    // the rough outlines of the countries
  let markerPlaces = [], badgesOnPointing = false, pictureOpacity = settings.hexagonOpacity;

  // The countries as grey shapes, under the tiles: pale while a country is still to come, in the grey of the tiles once it is there.
  function addOverview(below) {
    if (!overviewData || map.getSource("overview") || !map.getSource("hexagons")) return;
    map.addSource("overview", { type: "geojson", data: overviewData });
    map.addLayer({ id: "overview", type: "fill", source: "overview", filter: overviewFilter.shown, paint: { "fill-color": night ? night.NIGHT.waiting : settings.notCalculatedYetColour, "fill-antialias": false, "fill-opacity": overviewFilter.opacity } }, below);
  }
  // The hexagons as the graphics processor draws them (hexagonlayer.js), or null while the canvas is in use. They stand where the
  // canvas picture stands: above the background, under the names.
  let graphicsLayer = null;
  function addGraphicsLayer() {
    if (!graphicsLayer || !map.getLayer("hexagon-fill") || map.getLayer(graphicsLayer.id)) return;
    const order = map.getLayersOrder();
    map.addLayer(graphicsLayer, order[order.indexOf("hexagon-fill") + 1]);
  }
  // Countries whose last day has passed: their tiles are covered with the colour of the land.
  let coveredShapes = null;
  function addCover() {
    if (!coveredShapes || !map.getLayer("hexagon-fill") || map.getSource("cover")) return;
    const layers = map.getStyle().layers, ground = layers.find((layer) => layer.type === "background");
    map.addSource("cover", { type: "geojson", data: coveredShapes });
    map.addLayer({ id: "cover", type: "fill", source: "cover", paint: { "fill-color": (ground && ground.paint && ground.paint["background-color"]) || "#f2f3f0", "fill-antialias": false } }, aboveColours);
  }
  // The mark of a place while the map is zoomed out: a ring, 14 points wide with its white edge, drawn three times as fine. Open in the middle, so that a good area under it still shows.
  // middle: the colour of the place's own tile, painted as the land shows it, so that ring and number agree; without one the ring is open.
  function dotPicture(colour, middle) {
    const canvas = document.createElement("canvas"), pen = canvas.getContext("2d"); canvas.width = canvas.height = 42;
    const disc = (radius, fill, strength = 1) => { pen.globalAlpha = strength; pen.fillStyle = fill; pen.beginPath(); pen.arc(21, 21, radius, 0, 2 * Math.PI); pen.fill(); };
    disc(21, "#ffffff"); disc(17, colour); pen.globalCompositeOperation = "destination-out"; disc(9, "#000000"); pen.globalCompositeOperation = "source-over";
    if (middle) { disc(9.5, "#e8e7e3"); disc(9.5, middle, pictureOpacity); }
    return pen.getImageData(0, 0, 42, 42);
  }
  // Pictures go with the style, so they are made again after a change of it.
  function addPlaceDotPictures() {
    for (const { properties: { dot } } of [{ properties: { dot: "place-dot" } }, ...placeDotData.features]) if (!map.hasImage(dot)) map.addImage(dot, dotPicture(markerColour, dot.slice("place-dot-".length)), { pixelRatio: 3 });
  }
  function addSummitPictures() { for (const { colour } of summitRows) if (!map.hasImage("summit-" + colour)) map.addImage("summit-" + colour, dotImage(colour), { pixelRatio: 2 }); }
  // Woods, parks and hills of the background map lose their green while whole countries are in view, where
  // pale green beside the tiles reads as "very near". Each colour changes back over one step of zoom.
  const groundBefore = new Map();
  function paintGround() {
    if (night) return;
    const far = settings.countriesInViewZoom, set = (layer, name, grey, usual) => {
      const key = layer.id + " " + name; if (!groundBefore.has(key)) groundBefore.set(key, map.getPaintProperty(layer.id, name)); const before = groundBefore.get(key);
      map.setPaintProperty(layer.id, name, ["interpolate", ["linear"], ["zoom"], far, grey, far + 1, before === undefined ? usual : before]); };
    for (const layer of map.getStyle().layers) {
      if (layer.type === "background") set(layer, "background-color", settings.farGroundColour, "#f8f4f0");
      else if (layer.type === "raster" && layer.source !== "hexagons") set(layer, "raster-saturation", -1, 0);
      else if (layer.type === "fill" && ["park", "landcover"].includes(layer["source-layer"]) && !(layer.paint || {})["fill-pattern"]) { set(layer, "fill-color", settings.farGroundColour, "#f8f4f0"); if ((layer.paint || {})["fill-outline-color"]) set(layer, "fill-outline-color", settings.farGroundColour, "#f8f4f0"); }
    }
  }
  // At night: what nightstyle.js holds, handed over by main.js. The map by day never loads it.
  let night = null, dayStyle = null; const styleNow = () => (night ? night.nightStyle(dayStyle) : dayStyle);
  const letters = () => (night ? { "text-color": night.lettersAtNight(night.NIGHT.letters, markerColour), "text-halo-color": night.lettersAtNight(night.NIGHT.halo, "#ffffff") } : { "text-color": markerColour, "text-halo-color": "#ffffff" });
  let aboveColours;                                          // the layer of the map style that follows the colours
  let frontData = null;
  function addFront() {
    if (!frontData || !map.getLayer("selection-halo") || map.getSource("front")) return;
    const named = map.getStyle().layers.find((layer) => layer.type === "symbol" && layer["source-layer"] === "place" && layer.layout && layer.layout["text-font"]);
    map.addSource("front", { type: "geojson", data: frontData, tolerance: 0 });
    map.addLayer({ id: "front-edge", type: "line", source: "front", layout: { "line-cap": "round" }, paint: { "line-color": "#ffffff", "line-width": 6 } }, "selection-halo");
    map.addLayer({ id: "front", type: "line", source: "front", layout: { "line-cap": "round" }, paint: { "line-color": "#0b0b0b", "line-width": 2.6 } }, "selection-halo");
    map.addLayer({ id: "front-names", type: "symbol", source: "front", filter: ["has", "text"], layout: { "text-field": ["get", "text"], ...(named ? { "text-font": named.layout["text-font"] } : {}), "text-size": 14, "text-allow-overlap": true }, paint: { ...letters(), "text-halo-width": 2.4 } });
  }
  // Trial "before": its layers come with the first line, below the chosen tile.
  function addLineBefore() {
    if (!lineBeforeData.geometry.coordinates.length || !map.getLayer("selection-halo") || map.getSource("line-before")) return;
    map.addSource("line-before", { type: "geojson", data: lineBeforeData, tolerance: 0 });
    map.addLayer({ id: "line-before-edge", type: "line", source: "line-before", layout: { "line-cap": "round" }, paint: { "line-color": "#ffffff", "line-width": 3.4 } }, "selection-halo");
    map.addLayer({ id: "line-before", type: "line", source: "line-before", layout: { "line-cap": "round" }, paint: { "line-color": "#0b0b0b", "line-width": 1.4 } }, "selection-halo");
  }
  // Our layers have to be put back whenever the style changes.
  function addOwnLayers() {
    if (map.getSource("hexagons")) return;
    const firstLabelLayer = (map.getStyle().layers || []).find((layer) => layer.type === "symbol");
    // The dots that the background map puts at towns and cities are taken away: they look like place markers. The names stay.
    for (const layer of map.getStyle().layers || []) if (layer.type === "symbol" && layer["source-layer"] === "place" && layer.layout && layer.layout["icon-image"] !== undefined) {
      map.setLayoutProperty(layer.id, "icon-image", ""); map.setLayoutProperty(layer.id, "text-offset", [0, 0]); map.setLayoutProperty(layer.id, "text-anchor", "center");
    }
    // The colours lie above the bridges too, which the map style draws after its first symbols (the arrows of one-way streets): otherwise
    // main roads on bridges stand out of the colours. Buildings, borders and names stay on top.
    const order = map.getStyle().layers || [], lastBridge = order.findLastIndex((layer) => layer.id.startsWith("bridge_")), afterBridges = order[lastBridge + 1];
    const below = aboveColours = lastBridge >= 0 && afterBridges && order.indexOf(firstLabelLayer) <= lastBridge ? afterBridges.id : firstLabelLayer ? firstLabelLayer.id : undefined;
    map.addSource("hexagons", { type: "canvas", canvas: hexagonCanvas, coordinates: hexagonCorners, animate: false });
    // The traced borders of the places' tiles. The line lies half inside a tile; a line of width w leaves the share
    // (1 - w / (2 r))^2 of a hexagon with inner radius r free, so w = 2 r (1 - sqrt(share)) keeps exactly the wanted share.
    // r in pixels doubles with every zoom, hence the exponential rise up to the largest width.
    const pixelsPerMetreAtZoom0 = 1 / (78271.5 * Math.cos(51 * Math.PI / 180));                       // in the middle of Germany
    const widthAtZoom0 = 2 * settings.tileInnerRadiusMetres * pixelsPerMetreAtZoom0 * (1 - Math.sqrt(settings.markerOutlineVisibleShare));
    const zoomOfLargest = Math.log2(settings.markerOutlineLargestPixels / widthAtZoom0);
    map.addSource("place-outlines", { type: "geojson", data: placeOutlineData });
    map.addLayer({ id: "place-outlines", type: "line", source: "place-outlines", paint: { "line-color": markerColour,
      "line-width": ["interpolate", ["exponential", 2], ["zoom"], 0, widthAtZoom0, zoomOfLargest, settings.markerOutlineLargestPixels, 24, settings.markerOutlineLargestPixels] } });
    const fadingOut = ["interpolate", ["linear"], ["zoom"], settings.placeDotZoom, 1, settings.placeDotZoom + 0.5, 0];
    map.addSource("place-dots", { type: "geojson", data: placeDotData });
    // The visitor's own name for the place stands beside its dot. Symbols of the last layer are placed first, and the room kept
    // around the dot hides the background map's name of the same town, so that "Köln Hbf" does not stand beside "Cologne".
    addPlaceDotPictures();
    map.addLayer({ id: "place-dots", type: "symbol", source: "place-dots",
      layout: { "icon-image": ["get", "dot"], "icon-size": ["get", "size"], "icon-allow-overlap": true, "icon-padding": ["get", "room"],
        "text-field": ["concat", ["get", "name"], ["get", "time"]], "text-font": ["Noto Sans Bold"], "text-max-width": 14, "text-size": ["get", "letters"], "text-variable-anchor": ["bottom", "top", "left", "right"], "text-radial-offset": ["interpolate", ["linear"], ["zoom"], 10.5, 0.8, 12, 1.7, 13, 2.9, 14, 5.2], "text-optional": true },
      paint: { "icon-opacity": fadingOut, ...letters(), "text-halo-width": 1.5 } });
    // Nothing to see: placed before the names, it keeps the room of every ring, so that no name covers the ring of another place. Smaller than the ring: else its own name would find no room above it.
    map.addLayer({ id: "place-dots-room", type: "symbol", source: "place-dots", layout: { "icon-image": ["get", "dot"], "icon-size": ["*", 0.6, ["get", "size"]], "icon-allow-overlap": true, "icon-padding": 0 }, paint: { "icon-opacity": 0 } });
    map.addSource("selection", { type: "geojson", data: selectionData });
    const underOurs = below || "place-outlines";      // without the background map there is no name to stay under: rings, names and outlines still lie on the colours
    addOverview(underOurs);
    // The light ground under the tiles: their own picture in one tone, below the roads.
    if (night) { const roads = (map.getStyle().layers || []).find((layer) => layer["source-layer"] === "transportation"); map.addLayer({ id: "tile-ground", type: "raster", source: "hexagons", paint: { "raster-brightness-min": 0.905, "raster-brightness-max": 0.905, "raster-saturation": 0, "raster-fade-duration": 0 } }, roads ? roads.id : underOurs); }
    map.addLayer({ id: "hexagon-fill", type: "raster", source: "hexagons", paint: { "raster-opacity": pictureOpacity, "raster-fade-duration": 0 } }, underOurs);
    map.addLayer({ id: "selection-halo", type: "line", source: "selection", paint: { "line-color": "#ffffff", "line-width": 5.5 } });
    map.addLayer({ id: "selection-line", type: "line", source: "selection", paint: { "line-color": "#0b0b0b", "line-width": 2.5 } });
  }
  // Minutes at places that stand out: below the names in the order of the layers, so that a name goes before a number, and the number
  // stands on the spot itself or, where a name stands there, under or above the name.
  let summitData = EMPTY, summitRows = [];
  // The dot on the exact tile, in that tile's own colour as the land shows it, that is over the pale land of the background map: white edge, thin dark line.
  function dotImage(colour) {
    const size = 24, canvas = document.createElement("canvas"); canvas.width = canvas.height = size; const context = canvas.getContext("2d");
    for (const [radius, fill] of [[11, "#222"], [9.6, "#fff"], [6.8, "#e8e7e3"], [6.8, colour]]) { context.beginPath(); context.arc(size / 2, size / 2, radius, 0, 7); context.fillStyle = fill; context.globalAlpha = fill === colour ? pictureOpacity : 1; context.fill(); }
    return context.getImageData(0, 0, size, size);
  }
  function drawSummits() {
    if (map.getSource("summits")) addSummitPictures();
    const places = markerPlaces.map((place) => map.project([place.longitude, place.latitude]));
    summitData = { type: "FeatureCollection", features: summitRows.filter((row) => { const at = map.project([row.longitude, row.latitude]); return !places.some((place) => Math.hypot(place.x - at.x, place.y - at.y) < 24); }).map(({ latitude, longitude, text, rank, name, colour }) => ({ type: "Feature", properties: { text, rank, name, latitude, longitude, dot: "summit-" + colour }, geometry: { type: "Point", coordinates: [longitude, latitude] } })) };
    const source = map.getSource("summits"); if (source) source.setData(summitData);
  }
  // Above the background map's names of towns, below those of countries: dot, name and minutes come as one, and the background's own name of that town gives way.
  function addSummits() {
    const layers = map.getStyle().layers || [], fontOf = (layer) => layer.type === "symbol" && layer.layout && Array.isArray(layer.layout["text-font"]) && layer.layout["text-font"][0], names = layers.find((layer) => /regular/i.test(fontOf(layer) || "")) || layers.find(fontOf);
    if (!summitRows.length || !names || !map.getSource("hexagons") || map.getLayer("summit-minutes")) return;          // the layer comes with the first minutes
    addSummitPictures();
    if (!map.getSource("summits")) map.addSource("summits", { type: "geojson", data: summitData });
    const bold = layers.map((layer) => layer.layout && layer.layout["text-font"]).find((font) => Array.isArray(font) && /bold/i.test(font[0])), countries = layers.find((layer) => layer.type === "symbol" && /"country"/.test(JSON.stringify(layer.filter || "")) && !/"match"/.test(JSON.stringify(layer.filter)));
    map.addLayer({ id: "summit-minutes", type: "symbol", source: "summits", layout: { "icon-image": ["get", "dot"], "icon-padding": 1, "text-field": ["format", ["get", "name"], { "text-font": ["literal", names.layout["text-font"]] }, "\n", {}, ["get", "text"], { "text-font": ["literal", bold || names.layout["text-font"]] }], "text-font": names.layout["text-font"], "text-max-width": 9, "text-size": 12, "text-line-height": 1.1, "symbol-sort-key": ["get", "rank"], "text-padding": 2,
      "text-variable-anchor-offset": ["bottom", [0, -0.55], "top", [0, 0.55], "left", [0.7, 0], "right", [-0.7, 0], "bottom-right", [-0.3, -0.4], "top-right", [-0.3, 0.4], "bottom-left", [0.3, -0.4], "top-left", [0.3, 0.4]], "text-justify": "auto" }, paint: { "text-color": "#0b0b0b", "text-halo-color": "rgba(255,255,255,0.92)", "text-halo-width": 1.8 } }, countries && countries.id);
  }
  // After a lost graphics context the map library puts everything back by itself but such a layer.
  map.on("style.load", () => { addOwnLayers(); addLineBefore(); addFront(); addSummits(); addGraphicsLayer(); addCover(); groundBefore.clear(); paintGround(); });
  map.on("load", () => { addOwnLayers(); addLineBefore(); addFront(); addSummits(); addGraphicsLayer(); addCover(); });
  map.once("load", foldCredits);

  const lookAtStreets = () => { if (map.getSource("openmaptiles") && map.isSourceLoaded("openmaptiles")) { map.off("render", lookAtStreets); tellStreets(); } }; map.on("render", lookAtStreets);
  // The background map. The page works without it, so a failure only switches the note on; it is asked for again meanwhile.
  bringStyle(settings.mapStyleAddress, tellBackground).then((style) => { dayStyle = style; map.setStyle(styleNow(), { diff: false }); }).catch(() => handlers.onBackground(false));

  // While the map is zoomed out, a tap on a town with its time, or on the ring of a place of the visitor, means exactly that one: a finger covers many
  // tiles there, and the card of a neighbour would tell another time than the one that was tapped.
  function namedAt(point) {
    if (!point || !map.getLayer("summit-minutes") || map.getZoom() >= settings.placeDotZoom) return null;
    // Of the visitor's places only the ring counts: with all of Europe in view its name can lie over another town.
    const [ring] = placeDotData.features.map(({ properties }) => { const at = map.project([properties.longitude, properties.latitude]); return { properties, away: Math.hypot(at.x - point.x, at.y - point.y) }; }).filter(({ away }) => away <= 14).sort((one, other) => one.away - other.away);
    if (ring) return ring.properties;
    const [found] = map.queryRenderedFeatures(point, { layers: ["summit-minutes"] });
    return found ? found.properties : null;
  }
  map.on("click", (event) => { const named = namedAt(event.point); if (named) handlers.onSelect(named.latitude, named.longitude); else handlers.onSelect(event.lngLat.lat, event.lngLat.lng, performance.now() - touchedAt < 1000 && !fingerMoved, performance.now() - touchedAt < 1000); });
  // An unsteady tap stays a tap as long as the browser reports no movement (Chromium: up to 15 pixels, the map then stands still). Reported movement
  // from 3 pixels on moves the map, and two fingers pinch it: neither may choose a tile it did not hit.
  let fingerMoved = false, fingerFrom = null;
  const followFinger = (event) => {
    const [finger] = event.touches;
    if (event.touches.length > 1) fingerMoved = true;
    else if (event.type === "touchstart") { fingerMoved = false; fingerFrom = finger; }
    else if (finger && fingerFrom && Math.hypot(finger.clientX - fingerFrom.clientX, finger.clientY - fingerFrom.clientY) >= 3) fingerMoved = true;
  };
  for (const name of ["touchstart", "touchmove"]) map.getContainer().addEventListener(name, followFinger, { capture: true, passive: true });
  // After a tap the browser also sends a mousemove, which does not say that it comes from a finger: the card of the tile is enough there.
  let touchedAt = -Infinity;
  for (const name of ["touchstart", "touchend"]) map.getContainer().addEventListener(name, () => { touchedAt = performance.now(); }, { capture: true, passive: true });
  map.on("mousemove", (event) => { if (performance.now() - touchedAt > 1000) handlers.onPoint(event.lngLat.lat, event.lngLat.lng, event.point.x, event.point.y); });
  map.on("mouseout", () => handlers.onPointLeft());
  // Whether the page itself brought the map to a point (showPoint) and the visitor has not moved it since: by hand, wheel, key or button.
  const markSigns = [];
  let broughtByPage = false, hereMarker = null;
  map.on("movestart", (event) => { if (event.originalEvent) broughtByPage = false; handlers.onPointLeft(); });
  map.on("moveend", () => { if (map.getZoom() <= settings.zoomAfterAdding) broughtByPage = false; });      // back out: a place tapped there does not move the map
  map.on("moveend", () => handlers.onMoved());
  map.on("move", () => handlers.onMoving());
  // A flight, a zoom by button and the run-out of a swipe know their end when they begin: handlers.onHeading gets that view at once.
  for (const name of ["easeTo", "flyTo"]) {
    const plain = map[name];
    map[name] = function (options, data) {
      const before = map.getZoom(), zoom = options.zoom === undefined ? before : Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), +options.zoom)), size = 512 * 2 ** zoom;
      const centre = maplibregl.LngLat.convert(options.center || map.getCenter()), offset = options.offset ? maplibregl.Point.convert(options.offset) : { x: 0, y: 0 };
      let longitude = centre.lng - 360 * offset.x / size, middle = mercatorHeight(centre.lat) + 2 * Math.PI * offset.y / size;
      if (options.around) { const around = maplibregl.LngLat.convert(options.around), height = mercatorHeight(around.lat), share = 2 ** (before - zoom); longitude = around.lng + (longitude - around.lng) * share; middle = height + (middle - height) * share; }
      const answer = plain.call(map, options, data);
      if (handlers.onHeading && map.isMoving()) {
        const { clientWidth, clientHeight } = map.getContainer(), width = 180 * clientWidth / size, height = Math.PI * clientHeight / size, latitudeAt = (at) => 360 / Math.PI * Math.atan(Math.exp(at)) - 90;
        handlers.onHeading({ zoom, west: longitude - width, east: longitude + width, south: latitudeAt(middle - height), north: latitudeAt(middle + height) });
      }
      return answer;
    };
  }

  return {
    map, streetsIn: () => streets,
    // outlines: country -> rings; states: country -> "waiting", "ready" (its tiles are loaded) or "drawn" (they are on the map, the shape goes).
    showOverview(outlines, states) {
      const keysIn = (wanted) => Object.keys(outlines).filter((key) => wanted.includes(states[key]));
      overviewData = overviewData || { type: "FeatureCollection", features: Object.entries(outlines).map(([key, rings]) => ({ type: "Feature", properties: { key }, geometry: { type: "MultiPolygon", coordinates: rings.map((ring) => [[...ring, ring[0]]]) } })) };
      overviewFilter = { shown: ["in", ["get", "key"], ["literal", keysIn(["waiting", "ready"])]], opacity: ["case", ["in", ["get", "key"], ["literal", keysIn(["ready"])]], pictureOpacity, pictureOpacity * 0.7] };
      if (map.getLayer("overview")) { map.setFilter("overview", overviewFilter.shown); map.setPaintProperty("overview", "fill-opacity", overviewFilter.opacity); }
      else if (map.getLayer("hexagon-fill")) addOverview("hexagon-fill");
    },
    // The rings of the countries to cover, all of them each time.
    cover(rings) {
      coveredShapes = { type: "FeatureCollection", features: rings.map((ring) => ({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[...ring, ring[0]]] } })) };
      if (map.getSource("cover")) map.getSource("cover").setData(coveredShapes); else addCover();
    },
    showCredits,                                       // the whole text of the credits
    openCredits() { const box = map.getContainer().querySelector(".maplibregl-ctrl-attrib"); if (!box) return; box.classList.add("maplibregl-compact-show"); box.setAttribute("open", ""); const button = box.querySelector(".maplibregl-ctrl-attrib-button"); if (button) button.focus(); },
    // The box to fill with hexagons: the visible part of the map and a margin around it, so that small moves need no redraw.
    box(marginShare, view) {                       // view: another one than that of now, as onHeading gives it
      const bounds = map.getBounds(), { west, east, south, north } = view || { west: bounds.getWest(), east: bounds.getEast(), south: bounds.getSouth(), north: bounds.getNorth() }, width = east - west, height = north - south;
      return { west: west - marginShare * width, east: east + marginShare * width, south: Math.max(-85, south - marginShare * height), north: Math.min(85, north + marginShare * height) };
    },
    // Paints the hexagons into the box. groups: colour -> list of corner lists (longitude and Mercator height in turn).
    // The size of the picture for a box, and its pixels per degree of longitude.
    pictureOf(box) {
      const container = map.getContainer(), sharpness = Math.min(window.devicePixelRatio || 1, 2), marginFactor = (box.east - box.west) / Math.max(1e-9, map.getBounds().getEast() - map.getBounds().getWest());
      let width = container.clientWidth * marginFactor * sharpness, height = container.clientHeight * marginFactor * sharpness;
      const shrink = Math.min(1, settings.largestCanvasSide / Math.max(width, height));
      width = Math.max(2, Math.round(width * shrink)); height = Math.max(2, Math.round(height * shrink));
      return { width, height, acrossFactor: width / (box.east - box.west), perScreenPoint: width / Math.max(1, container.clientWidth * marginFactor) };
    },
    // How many pixels of the picture a hexagon of this resolution is wide (0.0132 degrees of longitude at resolution 8 in
    // the middle of Germany; each coarser resolution is the square root of 7 times as wide).
    hexagonPixels(box, resolution) { return 0.0132 * Math.pow(7, (8 - resolution) / 2) * this.pictureOf(box).acrossFactor; },
    // Paints the tiles whose centres lie in the box straight into the pixels of the picture, each as a stamp of the shape
    // of the tile nearest to the middle of the box (the tiles of one view are near enough alike). About twenty times as
    // fast as drawing every hexagon as a path. Returns the number of tiles.
    // heights: Mercator height per tile; colourNumbers: per tile, a number in colourList; cornersOfTile(tile): longitude
    // and Mercator height of its corners in turn.
    // kinds (the mixed tile set): per tile 0 or 1 for its size; each size gets a stamp of its own.
    // isMiddleOfSeven(tile): seven small tiles do not cover exactly the large one they come from, which left dots open beside
    // large neighbours. So the large one is stamped first, under everything, in the colour of the middle one of its seven.
    // colourList null: nothing is shown; the numbers themselves are painted, one byte per pixel, and returned as { box, numbers } for recolour.
    // colourNumbers null as well: every pixel gets the number of its tile plus one, 0 where there is none, for recolourTiles.
    paintStamps(box, longitudesE7, heights, colourNumbers, colourList, cornersOfTile, kinds, isMiddleOfSeven) {
      const mercator = (latitude) => Math.log(Math.tan(Math.PI / 4 + Math.max(-85, Math.min(85, latitude)) * Math.PI / 360));
      const top = mercator(box.north), bottom = mercator(box.south), { width, height, acrossFactor } = this.pictureOf(box), downFactor = height / (top - bottom);
      if (colourList) { hexagonCanvas.width = width; hexagonCanvas.height = height; }
      const context = hexagonCanvas.getContext("2d"), image = colourList && context.createImageData(width, height), pixels = colourList ? new Uint32Array(image.data.buffer) : colourNumbers ? new Uint8Array(width * height).fill(255) : new Uint32Array(width * height);
      const inks = colourList ? colourList.map(inkOf) : null;
      const westE7 = box.west * 1e7, eastE7 = box.east * 1e7, acrossE7 = acrossFactor / 1e7, middleE7 = (westE7 + eastE7) / 2, middleHeight = (top + bottom) / 2;
      if (stamped.length < heights.length) stamped = new Uint32Array(Math.ceil(heights.length * 1.25));
      let foundCount = 0; const nearestOfKind = [-1, -1, -1], distanceOfKind = [Infinity, Infinity, Infinity];
      for (let tile = 0; tile < heights.length; tile++) {
        const longitude = longitudesE7[tile], tileHeight = heights[tile];
        if (longitude < westE7 || longitude > eastE7 || tileHeight < bottom || tileHeight > top) continue;
        stamped[foundCount++] = tile;
        const distance = Math.abs(longitude - middleE7) * acrossE7 + Math.abs(tileHeight - middleHeight) * downFactor;
        const kind = kinds ? kinds[tile] : 0;
        if (distance < distanceOfKind[kind]) { distanceOfKind[kind] = distance; nearestOfKind[kind] = tile; }
      }
      const rowsOfKind = nearestOfKind.map((nearest) => {
        if (nearest < 0) return null;
        // The stamp: per row of pixels, from where to where the model tile reaches, a little widened so that no gaps stay.
        const corners = cornersOfTile(nearest), across = [], down = [], widened = 0.75;
        for (let corner = 0; corner < corners.length; corner += 2) { across.push((corners[corner] * 1e7 - longitudesE7[nearest]) * acrossE7); down.push((heights[nearest] - corners[corner + 1]) * downFactor); }
        const highest = Math.min(...down), lowest = Math.max(...down), rows = [];
        for (let row = Math.ceil(highest - widened); row <= Math.floor(lowest + widened); row++) {
          // The widest the tile gets within half a pixel above and below: an edge that lies nearly level would otherwise end in a point.
          let from = Infinity, to = -Infinity;
          const reach = (place) => { if (place < from) from = place; if (place > to) to = place; };
          for (const line of [row - 0.5, row + 0.5]) for (let corner = 0, count = across.length, at = Math.min(lowest - 1e-6, Math.max(highest + 1e-6, line)); corner < count; corner++) {
            const next = (corner + 1) % count;
            if (Math.abs(down[corner] - row) <= 0.5) reach(across[corner]);
            if ((down[corner] - at) * (down[next] - at) > 0 || down[corner] === down[next]) continue;
            reach(across[corner] + (across[next] - across[corner]) * (at - down[corner]) / (down[next] - down[corner]));
          }
          if (to >= from) rows.push(row, Math.round(from - widened), Math.max(Math.round(from - widened) + 1, Math.round(to + widened)));
        }
        if (!rows.length) rows.push(0, 0, 1);
        return rows;
      });
      const found = stamped.subarray(0, foundCount), under = kinds && isMiddleOfSeven && rowsOfKind[0] ? found.filter((tile) => kinds[tile] && isMiddleOfSeven(tile)) : [];
      for (const [tilesNow, isUnder] of [[under, true], [found, false]]) {
        for (let number = 0; number < tilesNow.length; number++) {
          const tile = tilesNow[number];
          const rows = rowsOfKind[kinds && !isUnder ? kinds[tile] : 0], middleAcross = Math.round((longitudesE7[tile] - westE7) * acrossE7), middleDown = Math.round((top - heights[tile]) * downFactor), ink = inks ? inks[colourNumbers[tile]] : colourNumbers ? colourNumbers[tile] : tile + 1;
          if (inks && !ink) continue;
          for (let part = 0; part < rows.length; part += 3) {
            const row = middleDown + rows[part];
            if (row < 0 || row >= height) continue;
            const end = row * width + Math.min(width, middleAcross + rows[part + 2]);
            for (let at = row * width + Math.max(0, middleAcross + rows[part + 1]); at < end; at++) pixels[at] = ink;
          }
        }
      }
      if (!colourList) return { box, width, height, numbers: pixels, image: null };
      context.putImageData(image, 0, 0);
      this.showPicture(box);
      return found.length;
    },
    // The picture of paintStamps in other colours, without looking at a single tile: every pixel goes through a small table (as in the display of
    // CT images, where moving the window leaves the values alone). colourList: per number its colour; the number 255 is a pixel without a tile.
    recolour(sorted, colourList) {
      const { box, width, height, numbers } = sorted, context = hexagonCanvas.getContext("2d"), table = new Uint32Array(256);
      colourList.forEach((colour, number) => { table[number] = inkOf(colour); });
      if (hexagonCanvas.width !== width || hexagonCanvas.height !== height) { hexagonCanvas.width = width; hexagonCanvas.height = height; }
      const image = sorted.image || (sorted.image = context.createImageData(width, height)), pixels = new Uint32Array(image.data.buffer);
      for (let at = 0; at < pixels.length; at++) pixels[at] = table[numbers[at]];
      context.putImageData(image, 0, 0); this.showPicture(box);
    },
    // The same tiles in the same place, each with another colour: numbers per tile, colourList per number.
    recolourTiles(sorted, numbers, colourList) {
      const { box, width, height, numbers: tiles } = sorted, context = hexagonCanvas.getContext("2d"), inks = Uint32Array.from(colourList, (colour) => (colour ? inkOf(colour) : 0)), inkOfTile = new Uint32Array(numbers.length + 1);
      for (let tile = 0; tile < numbers.length; tile++) inkOfTile[tile + 1] = inks[numbers[tile]];
      if (hexagonCanvas.width !== width || hexagonCanvas.height !== height) { hexagonCanvas.width = width; hexagonCanvas.height = height; }
      const image = sorted.image || (sorted.image = context.createImageData(width, height)), pixels = new Uint32Array(image.data.buffer);
      for (let at = 0; at < pixels.length; at++) pixels[at] = inkOfTile[tiles[at]];
      context.putImageData(image, 0, 0); if (sorted.lines) context.drawImage(sorted.lines, 0, 0); this.showPicture(box);
    },
    // The same with two of them: the pixels of `own` say which of the tiles pass (passing[number]), those of `base` what colour they have then. A tile of `base` with the
    // number `waiting` keeps its colour, one that does not pass gets that of the number `rest`.
    recolourBoth(base, own, colourList, passing, rest, waiting) {
      const { box, width, height, numbers } = base, context = hexagonCanvas.getContext("2d"), table = new Uint32Array(256), others = new Uint32Array(256);
      colourList.forEach((colour, number) => { if (colour) { table[number] = inkOf(colour); others[number] = number === waiting ? table[number] : inkOf(colourList[rest]); } });
      if (hexagonCanvas.width !== width || hexagonCanvas.height !== height) { hexagonCanvas.width = width; hexagonCanvas.height = height; }
      const image = base.image || (base.image = context.createImageData(width, height)), pixels = new Uint32Array(image.data.buffer), ownNumbers = own.numbers;
      for (let at = 0; at < pixels.length; at++) pixels[at] = (passing[ownNumbers[at]] ? table : others)[numbers[at]];
      context.putImageData(image, 0, 0); this.showPicture(box);
    },
    // drawOutlines: false, true (the lines of today), or a line style { colour, cssWidth, edgeColour, edgeCssWidth }.
    // Wide tiles, sorted like in paintStamps for recolourTiles: every pixel gets the number of its tile plus one. layers: as in paintHexagons, with that number in the place of
    // the colour. Each tile is filled row by row, a little widened as with the stamps. The lines between tiles do not depend on the hour: they are drawn once, on a canvas of their own.
    sortHexagons(box, layers, lineStyle) {
      const mercator = (latitude) => Math.log(Math.tan(Math.PI / 4 + Math.max(-85, Math.min(85, latitude)) * Math.PI / 360));
      const top = mercator(box.north), bottom = mercator(box.south), { width, height, acrossFactor } = this.pictureOf(box), downFactor = height / (top - bottom), numbers = new Uint32Array(width * height), widened = 0.4;
      const across = new Float64Array(16), down = new Float64Array(16);
      for (const layer of layers) for (const [tile, [corners]] of layer) {
        const count = corners.length / 2; let highest = Infinity, lowest = -Infinity;
        for (let corner = 0; corner < count; corner++) { across[corner] = (corners[2 * corner] - box.west) * acrossFactor - 0.5; const at = down[corner] = (top - corners[2 * corner + 1]) * downFactor - 0.5; if (at < highest) highest = at; if (at > lowest) lowest = at; }
        for (let row = Math.max(0, Math.ceil(highest - widened)), end = Math.min(height - 1, Math.floor(lowest + widened)); row <= end; row++) {
          const line = Math.min(lowest, Math.max(highest, row)); let from = Infinity, to = -Infinity;
          for (let corner = 0; corner < count; corner++) {
            const next = corner + 1 === count ? 0 : corner + 1, one = down[corner], other = down[next]; if (one < line && other < line || one > line && other > line) continue;
            if (one === other) { from = Math.min(from, across[corner], across[next]); to = Math.max(to, across[corner], across[next]); continue; }
            const place = across[corner] + (across[next] - across[corner]) * (line - one) / (other - one); if (place < from) from = place; if (place > to) to = place;
          }
          const first = Math.max(0, Math.ceil(from - widened)), last = Math.min(width - 1, Math.floor(to + widened)); if (first <= last) numbers.fill(tile + 1, row * width + first, row * width + last + 1);
        }
      }
      let lines = null;
      if (lineStyle) { lines = document.createElement("canvas"); lines.width = width; lines.height = height; this.drawLines(lines.getContext("2d"), box, layers, lineStyle); }
      return { box, width, height, numbers, lines };
    },
    // groups: colour -> list of corners; or (the mixed tile set) several such maps, painted one over the other,
    // of which one marked withoutLines gets no outlines.
    paintHexagons(box, groups, drawOutlines) {
      const layers = Array.isArray(groups) ? groups : [groups];
      const lineStyle = drawOutlines && drawOutlines.colour ? drawOutlines : null;
      if (lineStyle) drawOutlines = false;
      const mercator = (latitude) => Math.log(Math.tan(Math.PI / 4 + Math.max(-85, Math.min(85, latitude)) * Math.PI / 360));
      const top = mercator(box.north), bottom = mercator(box.south), { width, height, acrossFactor } = this.pictureOf(box);
      hexagonCanvas.width = width; hexagonCanvas.height = height;                     // also clears it
      const context = hexagonCanvas.getContext("2d"), downFactor = height / (top - bottom);
      context.lineJoin = "round";
      // Painted in batches: one path with tens of thousands of hexagons takes seconds, many short ones do not.
      const batch = 300;
      for (const layer of layers) for (const [colour, list] of layer) {
        const outlined = drawOutlines && !layer.withoutLines;
        context.fillStyle = colour; context.strokeStyle = outlined ? "rgba(255,255,255,0.3)" : colour; context.lineWidth = outlined ? 1 : 0.8;
        for (let first = 0; first < list.length; first += batch) {
          context.beginPath();
          for (let number = first, end = Math.min(list.length, first + batch); number < end; number++) {
            const corners = list[number];
            context.moveTo((corners[0] - box.west) * acrossFactor, (top - corners[1]) * downFactor);
            for (let corner = 2; corner < corners.length; corner += 2) context.lineTo((corners[corner] - box.west) * acrossFactor, (top - corners[corner + 1]) * downFactor);
            context.closePath();
          }
          context.fill(); context.stroke();   // the stroke closes the hairline gaps between neighbours
        }
      }
      // The lines of a line style go over the finished fills in a pass of their own, so that no neighbour's fill covers half a
      // line; the edge first (wider, under the line), then the line. Widths are in screen points.
      if (lineStyle) this.drawLines(context, box, layers, lineStyle);
      this.showPicture(box);
    },
    drawLines(context, box, layers, lineStyle) {
      const mercator = (latitude) => Math.log(Math.tan(Math.PI / 4 + Math.max(-85, Math.min(85, latitude)) * Math.PI / 360));
      const top = mercator(box.north), { height, acrossFactor, perScreenPoint } = this.pictureOf(box), downFactor = height / (top - mercator(box.south)), batch = 300; context.lineJoin = "round";
      for (const [colour, lineWidth] of [[lineStyle.edgeColour, lineStyle.edgeCssWidth], [lineStyle.colour, lineStyle.cssWidth]]) {
        if (!colour) continue;
        context.strokeStyle = colour; context.lineWidth = lineWidth * perScreenPoint;
        for (const layer of layers) for (const list of layer.withoutLines ? [] : layer.values()) for (let first = 0; first < list.length; first += batch) {
          context.beginPath();
          for (let number = first, end = Math.min(list.length, first + batch); number < end; number++) {
            const corners = list[number];
            context.moveTo((corners[0] - box.west) * acrossFactor, (top - corners[1]) * downFactor);
            for (let corner = 2; corner < corners.length; corner += 2) context.lineTo((corners[corner] - box.west) * acrossFactor, (top - corners[corner + 1]) * downFactor);
            context.closePath();
          }
          context.stroke();
        }
      }
    },
    // Draws a line around the marked tiles as one area, over the picture just painted. isSmall: per tile 1 for the smaller size, or null.
    paintFrame(box, marks, longitudesE7, heights, cornersOfTile, isSmall, resolution) {
      const mercator = (latitude) => Math.log(Math.tan(Math.PI / 4 + Math.max(-85, Math.min(85, latitude)) * Math.PI / 360));
      const top = mercator(box.north), bottom = mercator(box.south), { width, height, acrossFactor, perScreenPoint } = this.pictureOf(box), downFactor = height / (top - bottom), found = [];
      for (let tile = 0; tile < marks.length; tile++) if (marks[tile] && longitudesE7[tile] >= box.west * 1e7 && longitudesE7[tile] <= box.east * 1e7 && heights[tile] >= bottom && heights[tile] <= top) found.push(tile);
      if (!found.length) return 0;
      const areaCanvas = document.createElement("canvas"); areaCanvas.width = width; areaCanvas.height = height;
      const area = areaCanvas.getContext("2d", { willReadFrequently: true }); area.lineWidth = 1.5;
      // Zoomed out, rectangles of the size of a tile do: as hexagons, so many would take seconds.
      const asRectangles = found.length > 20000, halfOf = (level) => 0.0066 * Math.pow(7, (8 - level) / 2) * acrossFactor + 0.75, large = halfOf(isSmall ? resolution - 1 : resolution), small = halfOf(resolution);
      for (let first = 0; first < found.length; first += 300) {
        area.beginPath();
        for (const tile of found.slice(first, first + 300)) {
          if (asRectangles) { const half = isSmall && isSmall[tile] ? small : large; area.rect((longitudesE7[tile] / 1e7 - box.west) * acrossFactor - half, (top - heights[tile]) * downFactor - half, 2 * half, 2 * half); continue; }
          const corners = cornersOfTile(tile);
          for (let corner = 0; corner < corners.length; corner += 2) area[corner ? "lineTo" : "moveTo"]((corners[corner] - box.west) * acrossFactor, (top - corners[corner + 1]) * downFactor);
          area.closePath();
        }
        area.fill(); if (!asRectangles) area.stroke();
      }
      const filled = area.getImageData(0, 0, width, height).data, inside = new Uint8Array(width * height);
      for (let at = 0; at < inside.length; at++) inside[at] = filled[4 * at + 3] > 127 ? 1 : 0;
      // The area made wider by so many pixels on every side, first along the rows, then along the columns.
      const wider = (from, by) => {
        const along = new Uint8Array(from.length), all = new Uint8Array(from.length);
        for (let row = 0; row < height; row++) for (let step = 0, until = -1; step < width + by; step++) { if (step < width && from[row * width + step]) until = step + 2 * by; if (step >= by && step <= until) along[row * width + step - by] = 1; }
        for (let column = 0; column < width; column++) for (let step = 0, until = -1; step < height + by; step++) { if (step < height && along[step * width + column]) until = step + 2 * by; if (step >= by && step <= until) all[(step - by) * width + column] = 1; }
        return all;
      };
      const line = Math.max(1, Math.round(1.5 * perScreenPoint)), dark = wider(inside, line), light = wider(dark, Math.max(1, Math.round(perScreenPoint)));
      const context = hexagonCanvas.getContext("2d"), image = context.getImageData(0, 0, width, height), pixels = new Uint32Array(image.data.buffer);
      for (let at = 0; at < pixels.length; at++) if (!inside[at] && light[at]) pixels[at] = dark[at] ? 0xFF000000 : 0xFFFFFFFF;
      context.putImageData(image, 0, 0);
      this.showPicture(box);
      return found.length;
    },
    // Puts the painted picture on the map at the place of the box.
    showPicture(box) {
      hexagonCorners = [[box.west, box.north], [box.east, box.north], [box.east, box.south], [box.west, box.south]];
      const source = map.getSource("hexagons");
      if (source) { source.setCoordinates(hexagonCorners); source.play(); map.triggerRepaint(); map.once("render", () => source.pause()); }
    },
    hexagonCanvas,
    // Puts a layer of hexagonlayer.js in the place of the canvas picture, or takes it away again (null).
    useGraphicsLayer(layer) {
      if (graphicsLayer && map.getLayer(graphicsLayer.id)) map.removeLayer(graphicsLayer.id);
      graphicsLayer = layer; addGraphicsLayer();
      if (layer) { hexagonCanvas.width = hexagonCanvas.height = 2; this.showPicture(this.box(0)); }      // an empty picture
    },
    pictureOpacity: () => pictureOpacity,
    // colours: nightstyle.js, or null for the map by day.
    setNight(colours) { if (colours === night) return; night = colours; if (dayStyle) map.setStyle(styleNow(), { diff: false }); },
    // Once all of the map in view is drawn; after a few seconds in any case.
    whenDrawn: () => new Promise((resolve) => { const end = setTimeout(resolve, 6000); map.once("idle", () => { clearTimeout(end); resolve(); }); map.triggerRepaint(); }),
    setSelection(ring) {
      selectionData = ring ? { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: ring } }] } : EMPTY;
      const source = map.getSource("selection"); if (source) source.setData(selectionData);
    },
    // The name under the tile everything is compared with; null takes it away.
    // rows: [{ latitude, longitude, text, rank, name, colour }]; none within 24 points of a place of the visitor.
    // isFirst: towns with their time choose their room before all other names. The name beside a dot of the visitor can move to another side.
    showSummits(rows, isFirst) {
      summitRows = rows; drawSummits(); addSummits(); if (!map.getLayer("summit-minutes")) return;
      const layers = map.getStyle().layers, order = layers.map((layer) => layer.id), at = order.indexOf("summit-minutes");
      const country = layers.find((layer) => layer.type === "symbol" && /"country"/.test(JSON.stringify(layer.filter || "")) && !/"match"/.test(JSON.stringify(layer.filter)));
      if (isFirst ? at < order.length - 2 : country && order[at + 1] !== country.id) map.moveLayer("summit-minutes", isFirst ? undefined : country.id);
      if (isFirst && map.getStyle().layers.at(-1).id !== "place-dots-room") { map.moveLayer("place-dots"); map.moveLayer("place-dots-room"); }          // the visitor's own places before the towns: one of them can be the best of all
    },
    setHere(spot) {
      if (hereMarker) { hereMarker.remove(); hereMarker = null; }
      if (!spot) return;
      const element = document.createElement("div"), stem = document.createElement("div"), badge = document.createElement("div");
      element.className = "hereMarker"; stem.className = "hereStem"; badge.className = "hereBadge"; badge.translate = false; badge.textContent = spot.name;
      element.append(stem, badge);
      hereMarker = new maplibregl.Marker({ element, anchor: "top" }).setLngLat([spot.longitude, spot.latitude]).addTo(map);
    },
    // Spots the visitor marked: [{ latitude, longitude, name, time, colour }]. The time is part of the sign, onPick(number) is told of a tap on it.
    setMarks(marks, onPick) {
      while (markSigns.length > marks.length) markSigns.pop().remove();
      marks.forEach((mark, number) => {
        if (!markSigns[number]) { const button = document.createElement("button"); button.type = "button"; button.className = "markSign"; markSigns[number] = new maplibregl.Marker({ element: button, anchor: "bottom", offset: [0, -3] }).setLngLat([mark.longitude, mark.latitude]).addTo(map); }
        const sign = markSigns[number].setLngLat([mark.longitude, mark.latitude]), button = sign.getElement(), text = mark.time ? "★ " + mark.time : "★";
        writeText(button, text);
        button.title = mark.name; button.setAttribute("aria-label", "Marked: " + mark.name + (mark.time ? ", " + mark.time : "")); button.style.borderColor = mark.colour || "";
        button.onclick = (event) => { event.stopPropagation(); onPick(number); };
      });
    },
    // places: [{ latitude, longitude, label }]
    // rings: the closed outlines of the places' tiles, or none.
    // "Who travels longer?": the line and, on either side of it, who travels longer.
    setFront(lines, names) { frontData = { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: lines } }, ...names.map((name) => ({ type: "Feature", properties: { text: name.text }, geometry: { type: "Point", coordinates: name.at } }))] }; const source = map.getSource("front"); if (source) source.setData(frontData); else addFront(); },
    setLineBefore(lines) {
      lineBeforeData = { type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: lines } };
      const source = map.getSource("line-before"); if (source) source.setData(lineBeforeData); else addLineBefore();
    },
    setPlaceOutlines(rings) {
      placeOutlineData = { type: "FeatureCollection", features: rings.map((ring) => ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: ring } })) };
      const source = map.getSource("place-outlines"); if (source) source.setData(placeOutlineData);
    },
    // A ring with its name at each place while the map is zoomed out. Many places get smaller ones; names without room are left out.
    // isAwaited: a promise that says whether they stand on the drawn map, for a picture of it.
    setPlaceDots(places, isAwaited) {
      const isMany = places.length > 12;
      placeDotData = { type: "FeatureCollection", features: places.map(({ point: [latitude, longitude], name, time = "", colour = "", beside = "" }) => ({ type: "Feature", geometry: { type: "Point", coordinates: [longitude, latitude] },
        properties: { name: name.split("\n").map((one) => (one.length > 24 ? one.slice(0, 23).trimEnd() + "…" : one)).join("\n"), time: beside ? " " + beside.replaceAll(" ", "\u00a0") : time && "\n" + time, latitude, longitude, dot: colour ? "place-dot-" + colour : "place-dot", size: isMany ? 0.5 : 1, room: isMany ? 2 : 14, letters: isMany ? 11 : 13 } })) };
      const source = map.getSource("place-dots"); if (source) { addPlaceDotPictures(); source.setData(placeDotData); }
      if (isAwaited) return !source ? Promise.resolve(false) : new Promise((resolve) => { const done = () => { clearTimeout(timer); resolve(true); }, timer = setTimeout(() => { map.off("idle", done); resolve(false); }, 8000); map.once("idle", done); map.triggerRepaint(); });
    },
    // The colour of ring, stem, badge and traced outline.
    setMarkerColour(colour) {
      map.getContainer().style.setProperty("--marker", colour);
      if (map.getLayer("place-outlines")) map.setPaintProperty("place-outlines", "line-color", colour);
      markerColour = colour;
    },
    // style: "pin" = a small badge on a stem above the spot; "ring" = no badge. spot: "thin" = an open ring on the spot;
    // "outline" = no ring, the tile's border is traced by setPlaceOutlines instead. Only the badge takes the pointer,
    // so the tiles underneath can still be pointed at.
    setPlaceMarkers(places, style, spot) {
      const withRing = spot !== "outline";
      while (markers.length) markers.pop().remove();
      markerPlaces = places; badgesOnPointing = style !== "pin";
      for (const place of places) {
        const element = document.createElement("div");
        element.className = "placeMarkerOpen" + (badgesOnPointing ? " placeMarkerWaiting" : "");   // waiting: badge and name appear when the pointer comes near
        const badge = document.createElement("div"), stem = document.createElement("div");
        badge.className = "placeMarkerBadge"; badge.translate = false; stem.className = "placeMarkerStem"; badge.textContent = badgesOnPointing ? place.label + " · " + place.title : place.label; badge.title = place.title;
        element.append(badge, stem);
        if (withRing) { const ring = document.createElement("div"); ring.className = "placeMarkerRing"; element.append(ring); }
        markers.push(new maplibregl.Marker({ element, anchor: "bottom", offset: [0, withRing ? 4.5 : 0] }).setLngLat([place.longitude, place.latitude]).addTo(map));
      }
    },
    // Without badges: show the badge and name of the place whose tile the pointer is on, or whose spot is within a few pixels.
    // ON TRIAL: another strength of the tiles than the page's own.
    setPictureOpacity(opacity) { pictureOpacity = opacity; if (graphicsLayer) graphicsLayer.setOpacity(opacity); if (map.getLayer("hexagon-fill")) map.setPaintProperty("hexagon-fill", "raster-opacity", opacity); },
    revealMarkers(x, y, placeNumber, none, reach) {
      if (!badgesOnPointing) return;
      markers.forEach((marker, number) => {
        let near = false;
        if (!none) { const spot = map.project([markerPlaces[number].longitude, markerPlaces[number].latitude]); const edge = map.project([markerPlaces[number].longitude + settings.tileOuterRadiusMetres / (111320 * Math.cos(markerPlaces[number].latitude * Math.PI / 180)), markerPlaces[number].latitude]); near = number === placeNumber || Math.hypot(spot.x - x, spot.y - y) <= Math.max(reach.pixels, reach.tileRadii * (edge.x - spot.x)); }
        marker.getElement().classList.toggle("placeMarkerWaiting", !near);
      });
    },
    isWhereThePageBroughtIt: () => broughtByPage,
    showPoint(latitude, longitude) { map.easeTo({ center: [longitude, latitude], zoom: Math.max(map.getZoom(), settings.selectionZoom), duration: 600 }); broughtByPage = true; },
    centre() { const centre = map.getCenter(); return { latitude: centre.lat, longitude: centre.lng }; },
  };
}
