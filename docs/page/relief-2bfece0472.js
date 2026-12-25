// The map as a solid body for a 3D printer: every colour one step, the quickest on top. No page needed: also runs in node (checks/site/relief_check.mjs).
// Heights are whole layers of 0.2 mm. A field of heights has no overhangs, so it prints without supports.
const LAYER = 0.2, PLATE = 8, PEG = 12, NARROWEST = 3, PEG_RADIUS = 3.2, CORNER = 12;       // layers; the last three in cells

// numbers: per cell the number of its colour (0: quickest), -1: none; rows from the north. steps: how many colours. pegs: [{ x, y }] from 0 to 1.
export function makeRelief({ numbers, across, down, steps, pegs }) {
  const STEP = steps > 10 ? 5 : 8;                                     // 1.6 mm, with many colours 1 mm
  const layersOf = (number) => (number < 0 ? PLATE : PLATE + STEP * (steps - number)), wide = across + 2;
  let field = Int32Array.from(numbers, layersOf);
  // What is narrower than three cells goes: a printer would lose it, or it would break off.
  const pass = (from, first, last, take) => { const to = new Int32Array(from.length); for (let row = 0; row < down; row++) for (let column = 0; column < across; column++) { let best = from[row * across + column]; for (let y = Math.max(0, row + first); y <= Math.min(down - 1, row + last); y++) for (let x = Math.max(0, column + first); x <= Math.min(across - 1, column + last); x++) best = take(best, from[y * across + x]); to[row * across + column] = best; } return to; };
  const half = (NARROWEST - 1) / 2; field = pass(pass(field, -half, half, Math.min), -half, half, Math.max);
  for (const { x, y } of pegs) {
    const middleX = Math.min(across - 5, Math.max(5, x * across)), middleY = Math.min(down - 5, Math.max(5, y * down)), cells = [];
    for (let row = Math.floor(middleY - 4); row < middleY + 4; row++) for (let column = Math.floor(middleX - 4); column < middleX + 4; column++) if (row >= 0 && column >= 0 && row < down && column < across && Math.hypot(column + 0.5 - middleX, row + 0.5 - middleY) < PEG_RADIUS) cells.push(row * across + column);
    const top = Math.min(layersOf(0), Math.max(...cells.map((cell) => field[cell]))) + PEG; for (const cell of cells) field[cell] = top;                                  // pegs side by side do not grow on each other
  }
  // With an empty rim; the corner in the north-west is cut off, so that fingers find the north.
  const all = new Int32Array(wide * (down + 2)); for (let row = 0; row < down; row++) for (let column = 0; column < across; column++) if (row + column >= CORNER) all[(row + 1) * wide + column + 1] = field[row * across + column];
  // Two high cells that touch only at a corner would share an edge with four faces, which no printer program likes: the higher of the two low ones comes up.
  for (let isChanged = true; isChanged;) { isChanged = false; for (let row = 0; row <= down; row++) for (let column = 0; column <= across; column++) { const at = row * wide + column, a = at, b = at + 1, c = at + wide, d = c + 1;
    for (const [one, two, three, four] of [[a, d, b, c], [b, c, a, d]]) { const low = Math.max(all[three], all[four]), high = Math.min(all[one], all[two]); if (low < high) { all[all[three] >= all[four] ? three : four] = high; isChanged = true; } } } }
  return { triangles: skinOf(all, wide, down + 2), top: LAYER * all.reduce((most, one) => Math.max(most, one), 0), heightOf: (number) => LAYER * layersOf(number), field: all };
}

// The skin as triangles, nine numbers each (x and y in cells, z in millimetres), y to the north. Every line between two rows has one list of corner points that all faces along it use:
// so each edge belongs to exactly two triangles.
function skinOf(field, wide, high) {
  const heights = [...new Set(field)].sort((a, b) => a - b); let out = new Float32Array(1 << 20), used = 0;
  const corner = (x, y, z) => { out[used++] = x - 1; out[used++] = high - 1 - y; out[used++] = z * LAYER; };
  const triangle = (a, b, c) => { if (used + 9 > out.length) { const more = new Float32Array(out.length * 2); more.set(out); out = more; } corner(...a); corner(...b); corner(...c); };
  const wall = (x0, y0, x1, y1, low, top) => { for (let at = heights.indexOf(low); heights[at] < top; at++) { const z = heights[at], up = heights[at + 1]; triangle([x0, y0, z], [x1, y1, z], [x1, y1, up]); triangle([x0, y0, z], [x1, y1, up], [x0, y0, up]); } };
  const lines = Array.from({ length: high + 1 }, () => new Set()); for (let y = 0; y < high; y++) for (let x = 1; x < wide; x++) if (field[y * wide + x] !== field[y * wide + x - 1]) { lines[y].add(x); lines[y + 1].add(x); }
  const points = lines.map((one) => [...one].sort((a, b) => a - b));
  // A strip one row high between two of these lists. isTop: seen from above, else from below.
  const strip = (y, from, to, z, isTop) => {
    const north = points[y].filter((x) => x >= from && x <= to), south = points[y + 1].filter((x) => x >= from && x <= to); let i = 0, j = 0;
    while (i < north.length - 1 || j < south.length - 1) { const goNorth = j === south.length - 1 || (i < north.length - 1 && north[i + 1] <= south[j + 1]), a = [north[i], y, z], b = [south[j], y + 1, z], c = goNorth ? [north[++i], y, z] : [south[++j], y + 1, z]; if (isTop) triangle(a, b, c); else triangle(a, c, b); }
  };
  for (let y = 0; y < high; y++) {
    let start = 0, bottom = 0;
    for (let x = 1; x <= wide; x++) {
      const now = x < wide ? field[y * wide + x] : -1, before = field[y * wide + x - 1];
      if (now !== before) { if (before > 0) strip(y, start, x, before, true); start = x; }
      if (now > 0 !== before > 0) { if (before > 0) strip(y, bottom, x, 0, false); bottom = x; }
      if (x < wide && now !== before) { if (before > now) wall(x, y + 1, x, y, now, before); else wall(x, y, x, y + 1, before, now); }
    }
    if (y) for (let at = 0; at < points[y].length - 1; at++) { const x0 = points[y][at], x1 = points[y][at + 1], north = field[(y - 1) * wide + x0], south = field[y * wide + x0]; if (north > south) wall(x0, y, x1, y, south, north); else if (south > north) wall(x1, y, x0, y, north, south); }
  }
  return out.subarray(0, used);
}

// Binary STL, in millimetres.
export function stlOf(triangles, cell, title) {
  const count = triangles.length / 9, bytes = new Uint8Array(84 + 50 * count), view = new DataView(bytes.buffer); bytes.set(new TextEncoder().encode(title.replace(/[^\x20-\x7e]/g, "?").replace(/^solid/i, "")).subarray(0, 80)); view.setUint32(80, count, true);
  for (let number = 0, at = 84; number < count; number++, at += 50) {
    const p = Array.from(triangles.subarray(9 * number, 9 * number + 9), (value, index) => (index % 3 < 2 ? value * cell : value)), u = [p[3] - p[0], p[4] - p[1], p[5] - p[2]], v = [p[6] - p[0], p[7] - p[1], p[8] - p[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], long = Math.hypot(...n) || 1;
    n.forEach((value, index) => view.setFloat32(at + 4 * index, value / long, true)); p.forEach((value, index) => view.setFloat32(at + 12 + 4 * index, value, true));
  }
  return bytes;
}
