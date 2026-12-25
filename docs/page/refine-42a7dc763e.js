// A country changes from its large tiles to the small ones while the page runs (main.js: refineCountries).
// newStart comes from refineCountryTiles in tiles.js: the tile t of before has become the tiles newStart[t] ..
// newStart[t + 1] - 1 of now, seven small ones or itself. Until the small tiles have values of their own, each of the
// seven shows what the large one had, so that the picture stays as it was; then all of them change at once.

// The numbers of the small tiles that have no values of their own yet.
export function smallTilesOf(newStart) {
  const small = [];
  for (let tile = 0; tile + 1 < newStart.length; tile++) if (newStart[tile + 1] - newStart[tile] > 1) for (let own = newStart[tile]; own < newStart[tile + 1]; own++) small.push(own);
  return Int32Array.from(small);
}
// values: width numbers per tile of before. Returns the same for the tiles of now.
export function spreadValues(values, width, newStart) {
  const count = newStart.length - 1, spread = new values.constructor(newStart[count] * width);
  for (let tile = 0; tile < count;) {
    // tiles that only got another number, as many as follow each other, in one piece
    let end = tile;
    while (end < count && newStart[end + 1] - newStart[end] === 1) end++;
    if (end > tile) { spread.set(values.subarray(tile * width, end * width), newStart[tile] * width); tile = end; continue; }
    for (let own = newStart[tile]; own < newStart[tile + 1]; own++) spread.set(values.subarray(tile * width, tile * width + width), own * width);
    tile++;
  }
  return spread;
}
// What a calculation sent ahead (calculations.js: partials), for the tiles of now.
export function spreadPartial(partial, newStart) {
  if (partial.standsFor && partial.standsFor.groupEnds) return { tiles: Int32Array.from(partial.tiles, (tile) => newStart[tile]), minutes: partial.minutes, standsFor: { groupEnds: Int32Array.from(partial.standsFor.groupEnds, (end) => newStart[end]) } };
  const tiles = [], from = [];
  partial.tiles.forEach((tile, index) => { for (let own = newStart[tile]; own < newStart[tile + 1]; own++) { tiles.push(own); from.push(index); } });
  const minutes = new Uint16Array(tiles.length * 24);
  from.forEach((index, position) => minutes.set(partial.minutes.subarray(index * 24, index * 24 + 24), position * 24));
  return { tiles: Int32Array.from(tiles), minutes, standsFor: partial.standsFor };
}
// The minutes of the small tiles alone, out of a whole result.
export function minutesOfSmall(minutes, small) {
  const own = new Uint16Array(small.length * 24);
  for (let index = 0; index < small.length; index++) { const from = small[index] * 24; for (let hour = 0; hour < 24; hour++) own[index * 24 + hour] = minutes[from + hour]; }
  return own;
}
// A whole result with the value of the middle one, which is the first of the seven, on all seven small tiles. It lies where
// the large tile lay. For a place added while the others still have the values of the large tiles: a country never shows both.
export function asLargeTiles(minutes, small) {
  const flat = minutes.slice();
  for (let index = 0; index < small.length; index++) { const from = small[index - index % 7] * 24, to = small[index] * 24; if (from !== to) for (let hour = 0; hour < 24; hour++) flat[to + hour] = minutes[from + hour]; }
  return flat;
}
