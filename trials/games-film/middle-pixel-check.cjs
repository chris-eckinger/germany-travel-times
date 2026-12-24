// The second painting (the pixel in the middle for inhabited tiles) inside the page's own paintStamps: what it changes at each zoom, and its time.
//     node middle-pixel-check.cjs MAPVIEW.js H3.js TILES.bin RESIDENTS.bin FINE.bin HOURS.bin PLACE
// MAPVIEW.js: web/mapview.js. Paints with and without the piece and compares the two pictures pixel by pixel.
const fs = require("fs"), [, , page, library, tilesFile, residentsFile, fineFile, hoursFile, place] = process.argv, h3 = require(library), b = fs.readFileSync(tilesFile);
const get = (w) => { for (let i = 0; i < b.readUInt32LE(12); i++) { const a = 64 + 40 * i; if (b.toString("latin1", a, a + 24).replace(/\0+$/, "") === w) { const c = b.readUInt32LE(a + 28), o = b.readUInt32LE(a + 32); return new Int32Array(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + 4 * c)); } } };
const lat = get("latitude_e7"), lon = get("longitude_e7"), n = lat.length, fine = fs.readFileSync(fineFile), r = fs.readFileSync(residentsFile), residents = new Int32Array(r.buffer, r.byteOffset, n);
const PIECE = `
      // Zoomed out, several tiles share a pixel: the one in the middle of an inhabited tile belongs to the tile with most residents.
      if (residents) for (const [least, below] of [[20, 100], [100, 300], [300, Infinity]]) for (const tile of found) {
        if (residents[tile] < least || residents[tile] >= below) continue;
        const ink = inks[colourNumbers[tile]], across = Math.round((longitudesE7[tile] - westE7) * acrossE7), down = Math.round((top - heights[tile]) * downFactor);
        if (ink && across >= 0 && across < width && down >= 0 && down < height) pixels[down * width + across] = ink;
      }
`;
const text = fs.readFileSync(page, "utf8"), from = text.indexOf("    pictureOf(box) {"), put = text.indexOf("      context.putImageData(image, 0, 0)", from), end = text.indexOf("\n    },", put) + 7;
let methods = text.slice(from, put) + PIECE + text.slice(put, end); methods = methods.replace("kinds, isMiddleOfSeven) {", "kinds, isMiddleOfSeven, residents) {");
if (!methods.includes("isMiddleOfSeven, residents")) throw new Error("paintStamps looks different now");
let shown; const canvas = { getContext: () => ({ createImageData: (width, height) => ({ data: new Uint8ClampedArray(4 * width * height) }), putImageData: (image) => { shown = new Uint32Array(image.data.buffer); } }) };
const mercator = (v) => Math.log(Math.tan(Math.PI / 4 + v * Math.PI / 360)), heights = Float64Array.from(lat, (v) => mercator(v / 1e7));
const fd = fs.openSync(hoursFile), raw = Buffer.alloc(n * 48); fs.readSync(fd, raw, 0, raw.length, n * 48 * +place); const h = new Uint16Array(raw.buffer, raw.byteOffset, n * 24), borders = [15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1440];
const numbers = Uint8Array.from(lat, (_, i) => { let sum = 0; for (let k = 6; k < 22; k++) sum += h[24 * i + k]; const at = borders.findIndex((v) => sum / 16 < v); return at < 0 ? 15 : at; }), colours = Array.from({ length: 16 }, (_, i) => "#" + (0x101010 + i * 0x0d0b07).toString(16).padStart(6, "0"));
const kinds = fine, corners = (tile) => { const ring = h3.cellToBoundary(h3.latLngToCell(lat[tile] / 1e7, lon[tile] / 1e7, fine[tile] ? 9 : 8)); return ring.flatMap(([a, o]) => [o, mercator(a)]); };
for (const [name, wide, high, sharp] of [["computer", 1200, 850, 1], ["phone", 390, 700, 2]]) for (const zoom of [5, 6, 7, 8, 9, 10, 10.5, 11, 11.5]) {
  const window = { devicePixelRatio: sharp }, settings = { largestCanvasSide: 8192 }, points = 512 * 2 ** zoom / 360, middle = [13.4, 52.5], box = { west: middle[0] - wide / 2 / points, east: middle[0] + wide / 2 / points }, m = mercator(middle[1]), up = high / 2 / points * Math.PI / 180, back = (y) => (2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180 / Math.PI; box.south = back(m - up); box.north = back(m + up);
  const container = { clientWidth: wide, clientHeight: high }, map = { getContainer: () => container, getBounds: () => ({ getEast: () => box.east, getWest: () => box.west }) };
  const painter = new Function("hexagonCanvas", "map", "window", "settings", "container", "let stamped = new Uint32Array(0); return { showPicture() {},\n" + methods + "\n};")(canvas, map, window, settings, container);
  const pixelsWide = painter.hexagonPixels(box, 9); if (pixelsWide >= 9) { console.log(`${name}, zoom ${zoom}: a small tile is ${pixelsWide.toFixed(1)} pixels wide, drawn as hexagons, paintStamps is not used`); continue; }
  const run = (extra) => { const times = []; for (let i = 0; i < 5; i++) { const s = performance.now(); painter.paintStamps(box, lon, heights, numbers, colours, corners, kinds, undefined, extra); times.push(performance.now() - s); } return [shown, times.sort((x, y) => x - y)[2]]; };
  const [before, t0] = run(undefined), [after, t1] = run(residents); let changed = 0, painted = 0; for (let i = 0; i < before.length; i++) { if (before[i]) painted++; if (before[i] !== after[i]) changed++; }
  console.log(`${name}, zoom ${zoom}: a small tile is ${pixelsWide.toFixed(2)} pixels wide; ${changed} of ${painted} pixels change (${(100 * changed / painted).toFixed(3)}%); ${t0.toFixed(0)} ms without, ${t1.toFixed(0)} ms with`);
}
