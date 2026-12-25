// The street map in dark colours. Under the tiles lies a light ground of their own shape (mapview.js), below the roads: so every tile looks as it does by day,
// and only what lies around them is dark.
export const NIGHT = { ground: "#25282c", water: "#15202b", waiting: "#4a4e54", border: "#85868c", road: "#8d8776", roadEdge: "#6a665c", rail: "#77777a", building: "#a9a59c", letters: "#f1efe9", halo: "#17191c",
  // The greys of the tiles without a colour, as they are painted over the light ground ("under"): left out by a filter, not calculated yet, and the same beside a filter. On the map they come out as about #4a4d50, #4a4e54 and #666a70.
  under: "#e7e7e7", tiles: { rest: "#000409", waiting: "#00060f", waitingWithFilter: "#292f38" } };
// Zoomed out, light names on a dark map; close by, where tiles fill the map, the names of the day: dark with a light edge.
export const lettersAtNight = (night, day, from = 8) => ["step", ["zoom"], night, from, day];
const GROUNDS = /^(park|landuse|landcover)$/;
export function nightStyle(style) {
  const made = structuredClone(style);
  made.layers = made.layers.filter((layer) => layer.type !== "raster");                                  // the relief of the far view is a light picture
  for (const layer of made.layers) {
    const of = layer["source-layer"] || "", set = (values) => { layer.paint = { ...layer.paint, ...values }; };
    if (layer.type === "background") set({ "background-color": NIGHT.ground });
    else if (layer.type === "symbol") { if (/^highway-shield|^road_shield|arrow/.test(layer.id)) continue; set({ "text-color": /^water/.test(of) ? "#9db7d6" : lettersAtNight(NIGHT.letters, "#111111"), "text-halo-color": /^water/.test(of) ? NIGHT.halo : lettersAtNight(NIGHT.halo, "#ffffff"), "text-halo-width": Math.max(1.2, Number((layer.paint || {})["text-halo-width"]) || 0) }); }
    else if (of === "water" || of === "waterway") set(layer.type === "fill" ? { "fill-color": NIGHT.water } : { "line-color": NIGHT.water });
    else if (GROUNDS.test(of)) { if (layer.type === "line") set({ "line-color": NIGHT.ground }); else { delete layer.paint["fill-pattern"]; delete layer.paint["fill-outline-color"]; set({ "fill-color": NIGHT.ground }); } }
    else if (of === "boundary") set({ "line-color": NIGHT.border });
    else if (of === "building") set(layer.type === "fill" ? { "fill-color": NIGHT.building, "fill-outline-color": NIGHT.roadEdge } : { "fill-extrusion-color": NIGHT.building });
    else if (layer.type === "line" && of === "transportation") set({ "line-color": /casing/.test(layer.id) ? NIGHT.roadEdge : /rail/.test(layer.id) ? NIGHT.rail : NIGHT.road });
    else if (layer.type === "line") set({ "line-color": NIGHT.rail }); else if (layer.type === "fill" && of === "aeroway") set({ "fill-color": "#33363b" });
  }
  return made;
}
