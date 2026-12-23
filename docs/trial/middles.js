// The middles of the tiles of a region without a library call per tile.
// H3 draws its hexagons on the 20 faces of an icosahedron, evenly on each plane. So on the plane the middle of a cell is the middle of
// the region plus one step per digit, and the step for digit d of a level is always the same. Seven library calls give all steps.
const UNIT = Math.PI / 180, AXES = [[0, 0, 0], [0, 0, 1], [0, 1, 0], [0, 1, 1], [1, 0, 0], [1, 0, 1], [1, 1, 0]];     // digit -> steps along the three axes
const spherical = ([latitude, longitude]) => { const c = Math.cos(latitude * UNIT); return [c * Math.cos(longitude * UNIT), c * Math.sin(longitude * UNIT), Math.sin(latitude * UNIT)]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const scaled = (a, s) => [a[0] * s, a[1] * s, a[2] * s], unit = (a) => scaled(a, 1 / Math.sqrt(dot(a, a)));
// The middles of the 20 faces, from the library's twelve pentagons, which sit on the corners.
export function facesOf(h3) {
  const corners = h3.getPentagons(5).map((cell) => spherical(h3.cellToLatLng(cell))), faces = [], near = (a, b) => dot(corners[a], corners[b]) > 0.4;
  for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) if (near(a, b) && near(a, c) && near(b, c)) faces.push(unit([0, 1, 2].map((axis) => corners[a][axis] + corners[b][axis] + corners[c][axis])));
  return faces;
}
const nearest = (faces, point) => faces.reduce((best, one) => dot(one, point) > dot(best, point) ? one : best);
// Turns the plane of one face around the edge it shares with another until both are one plane: [nine numbers, then the shift].
function fold(from, to) {
  const axis = unit(cross(from, to)), cosine = dot(from, to), sine = Math.sqrt(1 - cosine * cosine), middle = unit([from[0] + to[0], from[1] + to[1], from[2] + to[2]]), edge = scaled(middle, 1 / dot(middle, from));
  const turn = (p) => { const side = cross(axis, p), along = dot(axis, p) * (1 - cosine); return [0, 1, 2].map((k) => p[k] * cosine + side[k] * sine + axis[k] * along); };
  const columns = [turn([1, 0, 0]), turn([0, 1, 0]), turn([0, 0, 1])], moved = turn(edge);
  return [...[0, 1, 2].flatMap((row) => columns.map((column) => column[row])), ...[0, 1, 2].map((row) => edge[row] - moved[row])];
}
const folded = (m, p) => [0, 1, 2].map((row) => m[3 * row] * p[0] + m[3 * row + 1] * p[1] + m[3 * row + 2] * p[2] + m[9 + row]);
// Around a corner of the icosahedron the plane cannot be laid flat: there null, and the caller asks the library for every tile.
// idOf(position): the H3 id of the cell of resolution 9 at a position (18 bits, six digits) in the region.
export function planeOf(h3, faces, idOf) {
  const face = nearest(faces, spherical(h3.cellToLatLng(idOf(0))));
  const onPlane = (id) => { const point = spherical(h3.cellToLatLng(id)), own = nearest(faces, point), flat = scaled(point, 1 / dot(point, own)); return own === face ? flat : folded(fold(own, face), flat); };
  const steps = new Float64Array(3 * 64 * 3), start = onPlane(idOf(0)), perLevel = [];
  for (let level = 0; level < 6; level++) {
    const at = onPlane(idOf(4 << (15 - 3 * level))), i = [0, 1, 2].map((axis) => at[axis] - start[axis]), side = cross(face, i);
    const turned = (sign) => [0, 1, 2].map((axis) => -0.5 * i[axis] + sign * Math.sqrt(3) / 2 * side[axis]), axes = [i, turned(1), turned(-1)];
    perLevel.push(AXES.map((n) => [0, 1, 2].map((axis) => n[0] * axes[0][axis] + n[1] * axes[1][axis] + n[2] * axes[2][axis])));
  }
  let reach = 0;
  for (let pair = 0; pair < 3; pair++) for (let two = 0; two < 64; two++) { const a = perLevel[2 * pair][two >> 3], b = perLevel[2 * pair + 1][two & 7]; if (a && b) for (let axis = 0; axis < 3; axis++) steps[3 * (64 * pair + two) + axis] = a[axis] + b[axis] + (pair ? 0 : start[axis]); }
  for (const level of perLevel) reach += Math.max(...level.map((step) => Math.sqrt(dot(step, step))));
  if (h3.getPentagons(5).some((cell) => dot(spherical(h3.cellToLatLng(cell)), unit(start)) > Math.cos(1.5 * reach))) return null;
  // The faces that the region may reach into, with the way there.
  const beyond = faces.filter((other) => other !== face && dot(other, face) > 0.7 && (dot(other, start) - 1) + reach > 0).map((other) => ({ other, turn: fold(face, other) }));
  return { steps, beyond };
}
export function middles({ steps, beyond }, positions, latitudeE7, longitudeE7) {
  const scale = 1e7 / UNIT;
  for (let tile = 0; tile < positions.length; tile++) {
    const position = positions[tile], a = 3 * (position >>> 12), b = 3 * (64 + (position >>> 6 & 63)), c = 3 * (128 + (position & 63));
    let x = steps[a] + steps[b] + steps[c], y = steps[a + 1] + steps[b + 1] + steps[c + 1], z = steps[a + 2] + steps[b + 2] + steps[c + 2];
    for (let index = 0; index < beyond.length; index++) {
      const { other, turn } = beyond[index]; if (!(other[0] * x + other[1] * y + other[2] * z > 1 + 1e-15)) continue;
      const wasX = x, wasY = y, wasZ = z;                // folded, without making arrays for every tile
      x = turn[0] * wasX + turn[1] * wasY + turn[2] * wasZ + turn[9]; y = turn[3] * wasX + turn[4] * wasY + turn[5] * wasZ + turn[10]; z = turn[6] * wasX + turn[7] * wasY + turn[8] * wasZ + turn[11]; break;
    }
    latitudeE7[tile] = Math.round(Math.atan2(z, Math.sqrt(x * x + y * y)) * scale); longitudeE7[tile] = Math.round(Math.atan2(y, x) * scale);
  }
}
