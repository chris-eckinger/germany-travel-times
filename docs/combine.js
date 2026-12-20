// Turning the calculations into one value per tile, and values into colours.
//   Value of a tile = weighted mean over the places of (weighted mean over the dayparts of (mean over the daypart's hours of
//   the travel minutes)), as in the Frankfurt map.
//   An hour without a usable connection counts as 24 hours, as the Frankfurt map counted its cut-off. A tile that has no
//   usable connection to one of the places in any counted hour gets no value at all ("no connection").
import { settings } from "./settings.js";

const HOURS = 24;
export const SEQUENTIAL_COLOURS = ["#cde2fb", "#b7d3f6", "#9ec5f4", "#86b6ef", "#6da7ec", "#5598e7", "#3987e5", "#2a78d6", "#256abf", "#1c5cab", "#184f95", "#104281", "#0d366b"];
export const DIVERGING_COLOURS = { worst: "#e34948", middle: "#f0efec", best: "#184f95" };
export const NO_CONNECTION_COLOUR = "#8a8984";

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

// Values of a coarser level: the mean of the tiles inside each hexagon, weighted by residents; the plain mean where nobody lives.
// A tile without a connection counts as 24 hours, as an hour without a connection does inside a tile, so that a hexagon is
// not better than the tiles in it. A hexagon in which no tile has a connection has none itself.
export function summariseLevel(level, tileValues, tilePopulation) {
  if (!level.firstTile) return tileValues;
  const values = new Float32Array(level.count);
  for (let index = 0; index < level.count; index++) {
    let weighted = 0, residents = 0, plain = 0, usable = 0;
    for (let tile = level.firstTile[index]; tile < level.firstTile[index + 1]; tile++) {
      let value = tileValues[tile];
      if (value !== value) value = settings.noConnectionMinutes;  // NaN
      else usable++;
      weighted += tilePopulation[tile] * value; residents += tilePopulation[tile]; plain += value;
    }
    values[index] = usable === 0 ? NaN : residents > 0 ? weighted / residents : plain / (level.firstTile[index + 1] - level.firstTile[index]);
  }
  return values;
}

// What the colour scales need. tileValues: all tiles, for the rank. shownValues: the hexagons on the screen; the minutes
// scale runs from their 2nd to their 98th percentile, so that it shows differences inside a town as well as across the country.
export function describeValues(tileValues) {
  return { sorted: tileValues.filter((value) => value === value).sort(), lowest: 1, highest: 2 };
}
export function fitScaleTo(description, shownValues) {
  const sorted = Float32Array.from(shownValues).filter((value) => value === value).sort();
  if (!sorted.length) return;
  const quantile = (share) => sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))];
  // Never above 24 hours: no value is longer than that.
  description.highest = Math.min(settings.noConnectionMinutes, Math.max(quantile(0.98), 1.25));
  description.lowest = Math.max(1, Math.min(quantile(0.02), description.highest / 1.25));
}
// The share of all tiles, in percent, that have a longer travel time: 100 = the best tile, 0 = the worst.
export function rankOf(description, value) {
  const sorted = description.sorted;
  if (sorted.length < 2) return 100;
  let first = 0, last = sorted.length;
  while (first < last) { const middle = (first + last) >> 1; if (sorted[middle] < value) first = middle + 1; else last = middle; }
  return 100 * (1 - Math.min(first, sorted.length - 1) / (sorted.length - 1));
}

const parseColour = (text) => [parseInt(text.slice(1, 3), 16), parseInt(text.slice(3, 5), 16), parseInt(text.slice(5, 7), 16)];
const SEQUENTIAL = SEQUENTIAL_COLOURS.map(parseColour);
const DIVERGING = { worst: parseColour(DIVERGING_COLOURS.worst), middle: parseColour(DIVERGING_COLOURS.middle), best: parseColour(DIVERGING_COLOURS.best) };
const blend = (from, to, share) => "rgb(" + from.map((part, index) => Math.round(part + (to[index] - part) * share)).join(",") + ")";

// position 0 = shortest travel time (darkest), 1 = longest (lightest).
export function sequentialColour(position) {
  const reversed = 1 - Math.min(1, Math.max(0, position)), steps = SEQUENTIAL.length - 1, step = Math.min(steps - 1, Math.floor(reversed * steps));
  return blend(SEQUENTIAL[step], SEQUENTIAL[step + 1], reversed * steps - step);
}
export function divergingColour(rank) {
  const position = Math.min(1, Math.max(0, rank / 100));
  return position < 0.5 ? blend(DIVERGING.worst, DIVERGING.middle, position * 2) : blend(DIVERGING.middle, DIVERGING.best, (position - 0.5) * 2);
}
// Minutes are placed on the scale by their ratio: each doubling of the travel time takes the same share of the scale,
// so that differences show next to the places and far away from them.
export const scalePosition = (description, value) => Math.log(Math.max(value, description.lowest) / description.lowest) / Math.log(description.highest / description.lowest);
export const scaleValue = (description, position) => description.lowest * Math.pow(description.highest / description.lowest, position);
// Colours are drawn in 64 steps per scale, so that hexagons of the same step can be painted together.
const COLOUR_STEPS = 64;
const PALETTES = { minutes: [], rank: [] };
for (let step = 0; step < COLOUR_STEPS; step++) { PALETTES.minutes.push(sequentialColour(step / (COLOUR_STEPS - 1))); PALETTES.rank.push(divergingColour(100 * step / (COLOUR_STEPS - 1))); }
export function colourOf(description, value, colourMode) {
  if (value !== value) return NO_CONNECTION_COLOUR;
  const position = colourMode === "rank" ? rankOf(description, value) / 100 : scalePosition(description, value);
  return PALETTES[colourMode === "rank" ? "rank" : "minutes"][Math.round(Math.min(1, Math.max(0, position)) * (COLOUR_STEPS - 1))];
}
export function minutesText(value) {
  if (value !== value) return "no connection";
  const rounded = Math.round(value);
  return rounded < 100 ? rounded + " min" : Math.floor(rounded / 60) + " h " + String(rounded % 60).padStart(2, "0");
}
