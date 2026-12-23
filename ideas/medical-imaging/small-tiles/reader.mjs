// Reads what small.c packed. valuesOf(packed, shares, out, first): the value of every tile for these shares of the 24 hours, 1440 = no connection.
// packed: a Uint8Array starting at a multiple of two bytes. Returns the number of tiles.
const height = new Float32Array(256);
export function valuesOf(packed, shares, out, first = 0) {
  const head = new Uint16Array(packed.buffer, packed.byteOffset, 2), tiles = head[0], shapes = head[1];
  if (!shapes) { out.fill(1440, first, first + tiles); return tiles; }
  const means = new Uint16Array(packed.buffer, packed.byteOffset + 8, tiles), numbers = 8 + 2 * tiles; let at = numbers + tiles;
  for (let shape = 0; shape < shapes; shape++) {
    const from = packed[at], step = packed[at + 1] / 4; let sum = 0; at += 2;
    if (from === 255) { for (let hour = 0; hour < 24; hour++) if (shares[hour] > 0) { const one = packed[at + hour] << 24 >> 24; sum += one === -128 ? 1e9 : shares[hour] * one; } height[shape] = sum * step; at += 24; }
    else { for (let hour = 0; hour < 24; hour += 2) { const two = packed[at++]; sum += shares[hour] * (two << 28 >> 28) + shares[hour + 1] * (two << 24 >> 28); } height[shape] = height[from] + sum * step; }
  }
  for (let tile = 0; tile < tiles; tile++) { const mean = means[tile], value = mean / 32 + height[packed[numbers + tile]]; out[first + tile] = mean === 65535 || value > 1440 ? 1440 : value; }
  return tiles;
}
