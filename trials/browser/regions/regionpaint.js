// Draws the regions of tiles with the graphics processor (hexagonlayer.js): each region and class of tiles is a piece of its own on the
// graphics processor, brought up once and then only drawn. Moving the map needs the list of the regions in view and nothing else.
// Bringing up a piece of 30,000 tiles takes a phone about ten milliseconds, so only a few milliseconds of it go into one picture. A region
// that has to wait stays as it was shown before; onMore is then called for the next picture.
import { createPieceLayer } from "./hexagonlayer.js";

export function createRegionPainter(map, { h3, mercatorHeight, noValueYet, mostEntriesKept, millisecondsPerPicture = 4, onMore, layerOptions }) {
  const layer = createPieceLayer(map, layerOptions), held = new Map();              // key -> { geometry, colours, seenAt }
  const resolutionOf = [7, 8, 9]; let round = 0, colourList = null, shownOf = new Map(), moreAsked = false;      // shownOf: region -> its pieces as last shown
  const cornersOfCell = (cell) => { const ring = h3.cellToBoundary(cell), corners = new Float64Array(2 * ring.length); ring.forEach(([latitude, longitude], corner) => { corners[2 * corner] = longitude; corners[2 * corner + 1] = mercatorHeight(latitude); }); return corners; };
  function bringUp(key, geometry, ready) {
    const { count, small, low, high } = geometry, { longitudeE7, latitudeE7 } = geometry.drawn[ready], heights = new Float64Array(count);
    for (let tile = 0; tile < count; tile++) heights[tile] = mercatorHeight(latitudeE7[tile] / 1e7);
    layer.addPiece(key, { count, longitudeE7, heights, low, sizeOf: ready === 9 ? (tile) => 1 + small[tile] : () => ready - 7,
      cornersOf: (tile, size) => { const cell = [low[tile], high[tile]]; return cornersOfCell(resolutionOf[size] === 8 + small[tile] ? cell : h3.cellToParent(cell, resolutionOf[size])); } });
  }
  return {
    layer,
    // pieces: { key, region, geometry, ready, colours or null }, the regions wanted first at the front; colours: a number per tile, a new
    // array when they change. Coarser pieces are drawn first. Returns whether everything is shown as asked.
    paint(pieces, colours) {
      round++; if (colourList !== colours) layer.setPalette(colourList = colours);
      const began = performance.now(), ofRegion = new Map(), next = new Map(), drawn = []; let isWhole = true;
      for (const piece of pieces) { const list = ofRegion.get(piece.region); if (list) list.push(piece); else ofRegion.set(piece.region, [piece]); }
      for (const [region, wanted] of ofRegion) {
        let list = wanted;
        for (const { key, geometry, ready } of wanted) {
          const one = held.get(key); if (one && one.geometry === geometry) continue;
          if (performance.now() - began >= millisecondsPerPicture) { list = null; break; }
          bringUp(key, geometry, ready); held.set(key, { geometry, colours: undefined, seenAt: round });
        }
        if (!list) { isWhole = false; list = (shownOf.get(region) || []).filter(({ key, geometry }) => held.has(key) && held.get(key).geometry === geometry); }
        for (const { key, geometry, colours: numbers } of list) {
          const one = held.get(key); one.seenAt = round;
          if (one.colours !== numbers) { layer.setPieceColours(key, numbers || new Uint8Array(geometry.count).fill(noValueYet)); one.colours = numbers; }
        }
        for (const { key } of wanted) if (held.has(key)) held.get(key).seenAt = round;                 // brought up already for the next picture
        next.set(region, list); drawn.push(...list);
      }
      shownOf = next; layer.show(drawn.sort((one, other) => one.ready - other.ready).map(({ key }) => key));
      if (layer.statistics.entries > mostEntriesKept) for (const [key, one] of [...held].sort((first, second) => first[1].seenAt - second[1].seenAt)) {
        if (one.seenAt === round || layer.statistics.entries <= mostEntriesKept) break;
        layer.removePiece(key); held.delete(key);
      }
      if (!isWhole && !moreAsked) { moreAsked = true; requestAnimationFrame(() => { moreAsked = false; onMore(); }); }
      return isWhole;
    },
  };
}
