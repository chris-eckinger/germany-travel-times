// Draws the regions of tiles with the graphics processor (hexagonlayer.js): each region and class of tiles is a piece of its own on the
// graphics processor, brought up once and then only drawn. Moving the map needs the list of the regions in view and nothing else.
//   cellOf(low, high, resolution): the H3 cell of a tile or of the larger one around it, as h3-js takes it
import { createPieceLayer } from "./hexagonlayer.js";

export function createRegionPainter(map, { h3, mercatorHeight, noValueYet, mostEntriesKept, layerOptions }) {
  const layer = createPieceLayer(map, layerOptions), held = new Map();              // key -> { geometry, colours, seenAt }
  const resolutionOf = [7, 8, 9]; let round = 0, colourList = null;
  const cornersOfCell = (cell) => { const ring = h3.cellToBoundary(cell), corners = new Float64Array(2 * ring.length); ring.forEach(([latitude, longitude], corner) => { corners[2 * corner] = longitude; corners[2 * corner + 1] = mercatorHeight(latitude); }); return corners; };
  function bringUp(key, geometry, ready) {
    const { count, small, low, high } = geometry, { longitudeE7, latitudeE7 } = geometry.drawn[ready], heights = new Float64Array(count);
    for (let tile = 0; tile < count; tile++) heights[tile] = mercatorHeight(latitudeE7[tile] / 1e7);
    layer.addPiece(key, { count, longitudeE7, heights, low, sizeOf: ready === 9 ? (tile) => 1 + small[tile] : () => ready - 7,
      cornersOf: (tile, size) => { const cell = [low[tile], high[tile]]; return cornersOfCell(resolutionOf[size] === 8 + small[tile] ? cell : h3.cellToParent(cell, resolutionOf[size])); } });
  }
  return {
    layer,
    // pieces: { key, geometry, ready, colours or null } in the order in which they are drawn; colours: a number per tile, a new array when they change
    paint(pieces, colours) {
      round++; if (colourList !== colours) layer.setPalette(colourList = colours);
      for (const { key, geometry, ready, colours: numbers } of pieces) {
        let one = held.get(key);
        if (!one || one.geometry !== geometry) { bringUp(key, geometry, ready); held.set(key, one = { geometry, colours: undefined, seenAt: 0 }); }
        if (one.colours !== numbers) { layer.setPieceColours(key, numbers || new Uint8Array(geometry.count).fill(noValueYet)); one.colours = numbers; }
        one.seenAt = round;
      }
      layer.show(pieces.map(({ key }) => key));
      if (layer.statistics.entries > mostEntriesKept) for (const [key, one] of [...held].sort((first, second) => first[1].seenAt - second[1].seenAt)) {
        if (one.seenAt === round || layer.statistics.entries <= mostEntriesKept) break;
        layer.removePiece(key); held.delete(key);
      }
    },
  };
}
