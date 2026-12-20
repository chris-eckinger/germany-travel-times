// The map: a street map in the background (if its service answers), the hexagons underneath its labels, the outline of
// the selected tile and the markers of the places.
import { settings } from "./settings.js?v=f8ef31700b";

const maplibregl = globalThis.maplibregl;
const EMPTY = { type: "FeatureCollection", features: [] };
const PLAIN_STYLE = { version: 8, sources: {}, layers: [{ id: "plain-background", type: "background", paint: { "background-color": "#f3f2ee" } }] };
export const CREDITS = "Timetable: <a href=\"https://www.delfi.de\" target=\"_blank\" rel=\"noopener\">DELFI e.V.</a>, provided by <a href=\"https://gtfs.de\" target=\"_blank\" rel=\"noopener\">gtfs.de</a>, <a href=\"https://creativecommons.org/licenses/by/4.0/\" target=\"_blank\" rel=\"noopener\">CC BY 4.0</a> · " +
  "Walking paths: © <a href=\"https://www.openstreetmap.org/copyright\" target=\"_blank\" rel=\"noopener\">OpenStreetMap contributors</a> · " +
  "Population: Statistische Ämter des Bundes und der Länder, Zensus 2022, <a href=\"https://www.govdata.de/dl-de/by-2-0\" target=\"_blank\" rel=\"noopener\">dl-de/by-2-0</a> · " +
  "Search: <a href=\"https://photon.komoot.io\" target=\"_blank\" rel=\"noopener\">Photon by komoot</a>";

// handlers: { onSelect(latitude, longitude), onPoint(latitude, longitude, x, y), onPointLeft(), onMoved(), onBackground(isAvailable) }
export function createMapView(container, handlers) {
  const map = new maplibregl.Map({ container, style: PLAIN_STYLE, center: settings.firstView.centre, zoom: settings.firstView.zoom, minZoom: 4, maxZoom: 16,
    dragRotate: false, pitchWithRotate: false, touchPitch: false, attributionControl: false });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.addControl(new maplibregl.AttributionControl({ compact: window.innerWidth < 700, customAttribution: CREDITS }), "bottom-right");
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
  map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-right");
  let selectionData = EMPTY;
  // The hexagons are painted on a canvas of our own, which the map shows as a picture stretched over a box of the map.
  // (Handing some 20,000 hexagons to the map library as shapes cost several hundred megabytes of memory.)
  const hexagonCanvas = document.createElement("canvas");
  hexagonCanvas.width = hexagonCanvas.height = 2;
  let hexagonCorners = [[0, 1], [1, 1], [1, 0], [0, 0]];
  const markers = [];

  // Our layers have to be put back whenever the style changes.
  function addOwnLayers() {
    if (map.getSource("hexagons")) return;
    const firstLabelLayer = (map.getStyle().layers || []).find((layer) => layer.type === "symbol");
    const below = firstLabelLayer ? firstLabelLayer.id : undefined;
    map.addSource("hexagons", { type: "canvas", canvas: hexagonCanvas, coordinates: hexagonCorners, animate: false });
    map.addSource("selection", { type: "geojson", data: selectionData });
    map.addLayer({ id: "hexagon-fill", type: "raster", source: "hexagons", paint: { "raster-opacity": settings.hexagonOpacity, "raster-fade-duration": 0 } }, below);
    map.addLayer({ id: "selection-halo", type: "line", source: "selection", paint: { "line-color": "#ffffff", "line-width": 5.5 } });
    map.addLayer({ id: "selection-line", type: "line", source: "selection", paint: { "line-color": "#0b0b0b", "line-width": 2.5 } });
  }
  map.on("style.load", addOwnLayers);
  map.on("load", addOwnLayers);
  // On a phone the full credits would cover a third of the map: they start folded behind the "i" button, and a short
  // credits line stays visible in the legend.
  if (window.innerWidth < 700) map.once("load", () => { const credits = container instanceof Element ? container : document.getElementById(container); const box = credits.querySelector(".maplibregl-ctrl-attrib"); if (box) { box.classList.remove("maplibregl-compact-show"); box.removeAttribute("open"); } });

  // The background map. The page works without it, so a failure only switches the note on.
  (async () => {
    const control = new AbortController(), timer = setTimeout(() => control.abort(), settings.mapStyleWaitMilliseconds);
    try {
      const response = await fetch(settings.mapStyleAddress, { signal: control.signal, credentials: "omit", referrerPolicy: "no-referrer" });
      if (!response.ok) throw new Error("status " + response.status);
      const style = await response.json();
      map.setStyle(style, { diff: false });
      handlers.onBackground(true);
    } catch (error) { handlers.onBackground(false); } finally { clearTimeout(timer); }
  })();

  map.on("click", (event) => handlers.onSelect(event.lngLat.lat, event.lngLat.lng));
  map.on("mousemove", (event) => { if (!event.originalEvent || event.originalEvent.pointerType !== "touch") handlers.onPoint(event.lngLat.lat, event.lngLat.lng, event.point.x, event.point.y); });
  map.on("mouseout", () => handlers.onPointLeft());
  map.on("movestart", () => handlers.onPointLeft());
  map.on("moveend", () => handlers.onMoved());

  return {
    map,
    // The box to fill with hexagons: the visible part of the map and a margin around it, so that small moves need no redraw.
    box(marginShare) {
      const bounds = map.getBounds(), width = bounds.getEast() - bounds.getWest(), height = bounds.getNorth() - bounds.getSouth();
      return { west: bounds.getWest() - marginShare * width, east: bounds.getEast() + marginShare * width, south: bounds.getSouth() - marginShare * height, north: bounds.getNorth() + marginShare * height };
    },
    // Paints the hexagons into the box. groups: colour -> list of corner lists (longitude and Mercator height in turn).
    // The size of the picture for a box, and its pixels per degree of longitude.
    pictureOf(box) {
      const container = map.getContainer(), sharpness = Math.min(window.devicePixelRatio || 1, 2), marginFactor = (box.east - box.west) / Math.max(1e-9, map.getBounds().getEast() - map.getBounds().getWest());
      let width = container.clientWidth * marginFactor * sharpness, height = container.clientHeight * marginFactor * sharpness;
      const shrink = Math.min(1, settings.largestCanvasSide / Math.max(width, height));
      width = Math.max(2, Math.round(width * shrink)); height = Math.max(2, Math.round(height * shrink));
      return { width, height, acrossFactor: width / (box.east - box.west) };
    },
    // How many pixels of the picture a hexagon of this resolution is wide (0.0132 degrees of longitude at resolution 8 in
    // the middle of Germany; each coarser resolution is the square root of 7 times as wide).
    hexagonPixels(box, resolution) { return 0.0132 * Math.pow(7, (8 - resolution) / 2) * this.pictureOf(box).acrossFactor; },
    // squaresOfResolution: null, or the resolution of hexagons that are painted as squares; the lists then hold longitude
    // and latitude of the centres in turn.
    paintHexagons(box, groups, drawOutlines, squaresOfResolution) {
      const mercator = (latitude) => Math.log(Math.tan(Math.PI / 4 + Math.max(-85, Math.min(85, latitude)) * Math.PI / 360));
      const top = mercator(box.north), bottom = mercator(box.south), { width, height, acrossFactor } = this.pictureOf(box);
      hexagonCanvas.width = width; hexagonCanvas.height = height;                     // also clears it
      const context = hexagonCanvas.getContext("2d"), downFactor = height / (top - bottom);
      context.lineJoin = "round";
      if (squaresOfResolution != null) {
        const side = Math.max(1, this.hexagonPixels(box, squaresOfResolution)) + 0.6, half = side / 2;
        for (const [colour, list] of groups) {
          context.fillStyle = colour;
          for (let number = 0; number < list.length; number += 2) context.fillRect((list[number] - box.west) * acrossFactor - half, (top - mercator(list[number + 1])) * downFactor - half, side, side);
        }
        groups = new Map();
      }
      // Painted in batches: one path with tens of thousands of hexagons takes seconds, many short ones do not.
      const batch = 300;
      for (const [colour, list] of groups) {
        context.fillStyle = colour; context.strokeStyle = drawOutlines ? "rgba(255,255,255,0.3)" : colour; context.lineWidth = drawOutlines ? 1 : 0.8;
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
      hexagonCorners = [[box.west, box.north], [box.east, box.north], [box.east, box.south], [box.west, box.south]];
      const source = map.getSource("hexagons");
      if (source) { source.setCoordinates(hexagonCorners); source.play(); map.triggerRepaint(); map.once("render", () => source.pause()); }
    },
    hexagonCanvas,
    setSelection(ring) {
      selectionData = ring ? { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: ring } }] } : EMPTY;
      const source = map.getSource("selection"); if (source) source.setData(selectionData);
    },
    // places: [{ latitude, longitude, label }]
    setPlaceMarkers(places) {
      while (markers.length) markers.pop().remove();
      for (const place of places) {
        const element = document.createElement("div");
        element.className = "placeMarker"; element.textContent = place.label; element.title = place.title;
        markers.push(new maplibregl.Marker({ element }).setLngLat([place.longitude, place.latitude]).addTo(map));
      }
    },
    showPoint(latitude, longitude) { map.easeTo({ center: [longitude, latitude], zoom: Math.max(map.getZoom(), settings.selectionZoom), duration: 600 }); },
    centre() { const centre = map.getCenter(); return { latitude: centre.lat, longitude: centre.lng }; },
  };
}
