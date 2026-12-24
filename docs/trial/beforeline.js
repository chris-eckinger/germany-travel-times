// Trial "before": the border of the tiles within the filter time stays as a line when the day, the direction or the ticket changes.
// It is read from the finished picture of the view before, so nothing is calculated for it.
const CELL = 2;                      // screen points: the size of a square the picture is read in
const SMALLEST_PIECE = 60;           // squares: smaller islands and holes get no line, or it becomes a tangle
const mercator = (latitude) => Math.log(Math.tan(Math.PI / 4 + latitude * Math.PI / 360)), latitudeOf = (height) => Math.atan(Math.sinh(height)) * 180 / Math.PI;
const partsOf = (colour) => [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16));

// canvas: the picture, evenly spaced in longitude and mercator height over box; rest: the colours of tiles that do not count. Returns lines of [longitude, latitude].
export function borderOfPicture(canvas, box, screenWidth, rest) {
  const across = Math.max(1, Math.round(screenWidth / CELL)), down = Math.max(1, Math.round(across * canvas.height / canvas.width));
  const pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data, greys = rest.map(partsOf), kinds = new Uint8Array(across * down);
  for (let row = 0; row < down; row++) for (let column = 0; column < across; column++) {
    const at = 4 * (Math.floor((row + 0.5) * canvas.height / down) * canvas.width + Math.floor((column + 0.5) * canvas.width / across));
    kinds[row * across + column] = pixels[at + 3] > 127 && !greys.some((grey) => Math.abs(pixels[at] - grey[0]) + Math.abs(pixels[at + 1] - grey[1]) + Math.abs(pixels[at + 2] - grey[2]) < 24) ? 1 : 0;
  }
  const seen = new Uint8Array(kinds.length), piece = new Int32Array(kinds.length); let isTiny = false;
  for (let start = 0; start < kinds.length; start++) if (!seen[start]) {
    const kind = kinds[start]; let length = 1; piece[0] = start; seen[start] = 1;
    for (let next = 0; next < length; next++) {
      const at = piece[next], column = at % across;
      for (const to of [column ? at - 1 : -1, column < across - 1 ? at + 1 : -1, at - across, at + across]) if (to >= 0 && to < kinds.length && !seen[to] && kinds[to] === kind) { seen[to] = 1; piece[length++] = to; }
    }
    if (length < SMALLEST_PIECE && kind) isTiny = true;
    if (length < SMALLEST_PIECE) for (let next = 0; next < length; next++) kinds[piece[next]] = 1 - kind;
  }
  const top = mercator(box.north), bottom = mercator(box.south), longitude = (column) => box.west + (box.east - box.west) * column / across, latitude = (row) => latitudeOf(top + (bottom - top) * row / down), lines = [];
  // Neighbouring stretches in one direction become one line.
  for (let row = 1; row < down; row++) for (let column = 0; column < across; column++) {
    if (kinds[row * across + column] === kinds[(row - 1) * across + column]) continue;
    const from = column; while (column + 1 < across && kinds[row * across + column + 1] !== kinds[(row - 1) * across + column + 1]) column++;
    lines.push([[longitude(from), latitude(row)], [longitude(column + 1), latitude(row)]]);
  }
  for (let column = 1; column < across; column++) for (let row = 0; row < down; row++) {
    if (kinds[row * across + column] === kinds[row * across + column - 1]) continue;
    const from = row; while (row + 1 < down && kinds[(row + 1) * across + column] !== kinds[(row + 1) * across + column - 1]) row++;
    lines.push([[longitude(column), latitude(from)], [longitude(column), latitude(row + 1)]]);
  }
  lines.isTooSmall = !lines.length && isTiny;      // there was an area, only too small for a line at this distance
  return lines;
}
