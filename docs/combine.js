// Turning the calculations into one value per tile, and values into colours.
//   Value of a tile = weighted mean over the places of (weighted mean over the dayparts of (mean over the daypart's hours of
//   the travel minutes)), as in the Frankfurt map.
//   An hour without a usable connection counts as 24 hours, as the Frankfurt map counted its cut-off. A tile that has no
//   usable connection to one of the places in any counted hour gets no value at all ("no connection").
import { settings } from "./settings.js?v=d611da846d";

const HOURS = 24;
export const NO_CONNECTION_COLOUR = settings.noConnectionColour;

// The share of each hour in the value: all dayparts by their weights (activeDaypart -1), or one daypart alone.
// Returns null when no hour counts.
export function hourShares(dayparts, activeDaypart) {
  const shares = new Float64Array(HOURS), counted = activeDaypart >= 0 ? [Object.assign({}, dayparts[activeDaypart], { weight: 1 })] : dayparts;
  let weightSum = 0;
  for (const daypart of counted) if (daypart.weight > 0 && daypart.hours.length) weightSum += daypart.weight;
  if (!(weightSum > 0)) return null;
  for (const daypart of counted) {
    if (!(daypart.weight > 0) || !daypart.hours.length) continue;
    for (const hour of daypart.hours) shares[hour] += daypart.weight / weightSum / daypart.hours.length;
  }
  return shares;
}

// Minutes of one calculation for one tile, averaged over the hours by their shares.
export function minutesOfTile(minutes, tile, shares) {
  let sum = 0;
  for (let hour = 0; hour < HOURS; hour++) if (shares[hour] > 0) sum += shares[hour] * minutes[tile * HOURS + hour];
  return sum;
}

// calculations: [{ minutes: Uint16Array of 24 values per tile, weight }]. Returns one value per tile; NaN = no connection.
export function combineTiles(calculations, shares, tileCount) {
  const values = new Float32Array(tileCount), unusable = new Uint8Array(tileCount);
  let weightSum = 0;
  for (const calculation of calculations) weightSum += calculation.weight;
  const hours = [];
  for (let hour = 0; hour < HOURS; hour++) if (shares[hour] > 0) hours.push(hour);
  const limit = settings.noConnectionMinutes - 0.5;
  for (const calculation of calculations) {
    const minutes = calculation.minutes, placeShare = calculation.weight / weightSum;
    for (let tile = 0, base = 0; tile < tileCount; tile++, base += HOURS) {
      let sum = 0;
      for (let index = 0; index < hours.length; index++) sum += shares[hours[index]] * minutes[base + hours[index]];
      if (sum >= limit) unusable[tile] = 1;
      values[tile] += placeShare * sum;
    }
  }
  for (let tile = 0; tile < tileCount; tile++) if (unusable[tile]) values[tile] = NaN;
  return values;
}

// Values of a coarser level, one per hexagon, from the tiles inside it.
//   "mean": the mean of the tiles, weighted by residents; the plain mean where nobody lives. A tile without a connection
//   counts as 24 hours, as an hour without a connection does inside a tile, so that a hexagon is not better than its tiles.
//   "shortest": the shortest time among the tiles that have a connection.
// A hexagon in which no tile has a connection has none itself.
export function summariseLevel(level, tileValues, tilePopulation, method) {
  if (!level.firstTile) return tileValues;
  const values = new Float32Array(level.count);
  for (let index = 0; index < level.count; index++) {
    let weighted = 0, residents = 0, plain = 0, usable = 0, shortest = Infinity;
    for (let tile = level.firstTile[index]; tile < level.firstTile[index + 1]; tile++) {
      let value = tileValues[tile];
      if (value !== value) value = settings.noConnectionMinutes;  // NaN
      else { usable++; if (value < shortest) shortest = value; }
      weighted += tilePopulation[tile] * value; residents += tilePopulation[tile]; plain += value;
    }
    values[index] = usable === 0 ? NaN : method === "shortest" ? shortest : residents > 0 ? weighted / residents : plain / (level.firstTile[index + 1] - level.firstTile[index]);
  }
  return values;
}

// Colours: the fixed ranges of settings.colourRanges. A value on a border belongs to the range above it (30 min is "medium").
const parseColour = (text) => [parseInt(text.slice(1, 3), 16), parseInt(text.slice(3, 5), 16), parseInt(text.slice(5, 7), 16)];
const blend = (from, to, share) => "rgb(" + from.map((part, index) => Math.round(part + (to[index] - part) * share)).join(",") + ")";
// Per range: { name, label, from, upTo, borders, colours: one per field, the shortest times first }.
export const COLOUR_RANGES = settings.colourRanges.map((range, index) => {
  const fields = range.borders.length + 1, palest = parseColour(range.palest), strongest = parseColour(range.strongest), colours = [];
  for (let field = 0; field < fields; field++) colours.push(blend(palest, strongest, field / (fields - 1)));
  return { name: range.name, label: range.label, from: index ? settings.colourRanges[index - 1].upTo : 0, upTo: range.upTo, borders: range.borders, colours };
});
export function rangeOf(value) {
  for (const range of COLOUR_RANGES) if (value < range.upTo) return range;
  return COLOUR_RANGES[COLOUR_RANGES.length - 1];
}
export function colourOf(value) {
  if (value !== value) return NO_CONNECTION_COLOUR;
  const range = rangeOf(value);
  return range.colours[range.borders.filter((border) => value >= border).length];
}
export function minutesText(value) {
  if (value !== value) return "no connection";
  const rounded = Math.round(value);
  return rounded < 100 ? rounded + " min" : Math.floor(rounded / 60) + " h " + String(rounded % 60).padStart(2, "0");
}
