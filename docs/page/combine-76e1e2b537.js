// Turning the calculations into one value per tile, and values into colours.
//   Value of a tile = weighted mean over the places of (weighted mean over the dayparts of (mean over the daypart's hours of
//   the travel minutes)), as in the Frankfurt map.
//   An hour without a usable connection counts as 24 hours, as the Frankfurt map counted its cut-off. A tile that has no
//   usable connection to one of the places in any counted hour gets no value at all ("no connection").
//   Two places on the same tile share one calculation; their weights add up.
import { settings } from "./settings-76e1e2b537.js?v=76e1e2b537";
import { release } from "./data-76e1e2b537.js?v=76e1e2b537";
import { spreadValues } from "./refine-76e1e2b537.js?v=76e1e2b537";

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

// Combining many places without holding all their results in memory at once.
// It keeps, for every tile and hour, the sum over the places of weight times minutes (24 numbers per tile, 52 MB, however
// many places there are), and per place the few tiles that have hours without a connection. A place is added, removed or
// reweighted by one pass over its result; dayparts need no result at all. The whole of it can be written to a file in the
// compact layout and taken over again, which is how a long list survives a reload without its single results, and how
// the site's ready-made results for the prestored lists come in.
export function createAccumulator(tileCount) {
  const noConnection = settings.noConnectionMinutes, places = new Map();   // key -> { weight, gapTiles, gapHours: bit h set = hour h has no connection }
  let sums = null, unit = 1, weightSum = 0, version = 0, isFromFile = false, carriesLoss = false;
  // One place alone needs no sums of its own: sums is then its result itself, not a copy (half the size, and the same array the
  // page holds anyway), and onlyWeight its weight. It is never written to. 0: sums are sums.
  let onlyWeight = 0;
  // A ready-made file comes as 16-bit means in 1/16 minutes, which take half the memory of sums. They stay like that
  // (unit: what one step of them is as a sum) until a place is changed.
  const toSums = () => { if (onlyWeight) { const wide = new Float32Array(sums.length); for (let at = 0; at < wide.length; at++) wide[at] = onlyWeight * sums[at]; sums = wide; onlyWeight = 0; } if (unit !== 1) { const wide = new Float32Array(sums.length); for (let at = 0; at < wide.length; at++) wide[at] = sums[at] * unit; release(sums); sums = wide; unit = 1; } return sums; };
  return {
    tileCount,
    // Counts every change of the sums: equal numbers mean the values are still the same.
    get version() { return version; },
    // isFromFile: the sums are those of a file in the compact layout, unchanged. carriesLoss: they were taken over from
    // such a file and may have been changed since, so the file's loss is still in them.
    get isFromFile() { return isFromFile; },
    get carriesLoss() { return carriesLoss; },
    weightOf: (key) => (places.has(key) ? places.get(key).weight : 0),
    jobOf: (key) => (places.has(key) ? places.get(key).job : null),
    keys: () => [...places.keys()],
    get placeCount() { return places.size; },
    // Whether these minutes are what the sums stand on (one place alone).
    holds: (minutes) => onlyWeight > 0 && sums.buffer === minutes.buffer,
    // When another one takes its place: the memory of the sums goes back at once. Nothing can be asked afterwards.
    release() { if (!onlyWeight) release(sums); sums = null; onlyWeight = 0; places.clear(); },
    reset() { if (unit !== 1 || onlyWeight) { if (!onlyWeight) release(sums); sums = null; unit = 1; onlyWeight = 0; } if (sums) sums.fill(0); places.clear(); weightSum = 0; version++; isFromFile = carriesLoss = false; },
    // minutes: Uint16Array of 24 values per tile. weight 0 takes the place out.
    // job: what the page needs to calculate the place again, kept with it.
    setWeight(key, minutes, weight, job) {
      let place = places.get(key);
      const isAlone = !place && !places.size && weight > 0;
      if (place && places.size === 1 && !(weight > 0)) { this.reset(); return; }
      if (isAlone) { if (!onlyWeight) release(sums); sums = minutes; unit = 1; onlyWeight = weight; } else if (!sums) sums = new Float32Array(tileCount * HOURS); else toSums();
      version++;
      const change = weight - (place ? place.weight : 0);
      if (change !== 0) isFromFile = false;
      if (!place && weight > 0) {
        const gapTiles = [], gapHours = [];
        for (let tile = 0, at = 0; tile < tileCount; tile++) {
          let gaps = 0;
          if (isAlone) { for (let hour = 0; hour < HOURS; hour++, at++) if (minutes[at] >= noConnection) gaps |= 1 << hour; }
          else for (let hour = 0; hour < HOURS; hour++, at++) { const value = minutes[at]; sums[at] += change * value; if (value >= noConnection) gaps |= 1 << hour; }
          if (gaps) { gapTiles.push(tile); gapHours.push(gaps); }
        }
        places.set(key, (place = { weight: 0, job, gapTiles: Uint32Array.from(gapTiles), gapHours: Uint32Array.from(gapHours) }));
      } else if (place && change !== 0) for (let at = 0; at < sums.length; at++) sums[at] += change * minutes[at];
      if (!place) return;
      place.weight = weight; weightSum += change;
      if (!(weight > 0)) places.delete(key);
      if (!places.size) this.reset();              // also clears what rounding left behind
    },
    // The same sums for other tiles, when a country got its small ones (refine.js): keyOf and jobFor give each place's new key and job.
    withTiles(newStart, keyFor, jobFor) {
      const spreadGaps = (place) => {
        const gapTiles = [], gapHours = [];
        place.gapTiles.forEach((tile, index) => { for (let own = newStart[tile]; own < newStart[tile + 1]; own++) { gapTiles.push(own); gapHours.push(place.gapHours[index]); } });
        return { gapTiles: Uint32Array.from(gapTiles), gapHours: Uint32Array.from(gapHours) };
      };
      const next = createAccumulator(newStart[newStart.length - 1]);
      if (places.size) next.takeState({ sums: spreadValues(sums, HOURS, newStart), unit, onlyWeight, weightSum, isFromFile, carriesLoss, places: [...places].map(([key, place]) => [keyFor(key), Object.assign({ weight: place.weight, job: jobFor(place.job) }, spreadGaps(place))]) }, version);
      return next;
    },
    takeState(state, versionBefore) { sums = state.sums; unit = state.unit; onlyWeight = state.onlyWeight; weightSum = state.weightSum; isFromFile = state.isFromFile; carriesLoss = state.carriesLoss; version = versionBefore + 1; for (const [key, place] of state.places) places.set(key, place); },
    // Puts the sums of the same places over some tiles in the place of what stood there, all at once. tileNumbers: which tile each
    // tile of the other accumulator is, in rising order.
    takeTiles(tileNumbers, other) {
      const from = other.content();
      toSums();
      for (let index = 0; index < tileNumbers.length; index++) sums.set(from.sums.subarray(index * HOURS, index * HOURS + HOURS), tileNumbers[index] * HOURS);
      const isReplaced = new Uint8Array(tileCount);
      for (const tile of tileNumbers) isReplaced[tile] = 1;
      for (const [key, place] of places) {
        const gaps = [], given = from.places.get(key);
        place.gapTiles.forEach((tile, index) => { if (!isReplaced[tile]) gaps.push([tile, place.gapHours[index]]); });
        given.gapTiles.forEach((tile, index) => gaps.push([tileNumbers[tile], given.gapHours[index]]));
        gaps.sort((first, second) => first[0] - second[0]);
        place.gapTiles = Uint32Array.from(gaps, (gap) => gap[0]); place.gapHours = Uint32Array.from(gaps, (gap) => gap[1]);
      }
      version++; isFromFile = false;
    },
    content: () => ({ sums: toSums(), places }),
    // Everything above for the compact layout (compact.js): the sums, and per place what names it and its gaps.
    toCompact: () => ({ tileCount, sums: toSums(), weightSum, places: [...places.values()].map((place) => ({ identifierText: place.job.identifierText, weight: place.weight })),
      gaps: [...places.values()].map((place) => ({ tiles: place.gapTiles, hours: place.gapHours })) }),
    // Takes over what compact.js or listfile.js read: decoded.sums or decoded.sixteenths, decoded.weightSum, decoded.gaps, and per place its key, weight and job.
    fromCompact(decoded, placesOfFile) {
      this.reset();
      if (!onlyWeight) release(sums);
      onlyWeight = 0; sums = decoded.sums || decoded.sixteenths; unit = decoded.sums ? 1 : decoded.weightSum / 16; weightSum = decoded.weightSum; version++; isFromFile = carriesLoss = true;
      placesOfFile.forEach((place, index) => places.set(place.key, { weight: place.weight, job: place.job, gapTiles: decoded.gaps[index].tiles, gapHours: decoded.gaps[index].hours }));
    },
    // Many places at once, already added up (listmap.js). partials: the sums of their minutes times the change of their weights, in several
    // arrays that are used up here; changes: [{ key, job, weight (the new one), gapTiles, gapHours }].
    addList(partials, changes) {
      version++; isFromFile = false;
      if (!sums) [sums, ...partials] = partials; else toSums();
      for (const own of partials) { for (let at = 0; at < sums.length; at++) sums[at] += own[at]; release(own); }
      for (const { key, job, weight, gapTiles, gapHours } of changes) {
        const before = places.get(key); weightSum += weight - (before ? before.weight : 0);
        if (weight > 0) places.set(key, { weight, job, gapTiles, gapHours }); else places.delete(key);
      }
      if (!places.size) this.reset();
    },
    // The value of one tile for the given hour shares, as values() below has it without places ahead.
    valueAt(tile, shares) {
      let sum = 0, counted = 0;
      if (!places.size) return NaN;
      for (let hour = 0; hour < HOURS; hour++) if (shares[hour] > 0) { const held = sums[tile * HOURS + hour]; sum += shares[hour] * unit / weightSum * (onlyWeight ? Math.fround(onlyWeight * held) : held); counted |= 1 << hour; }
      for (const place of places.values()) { const index = place.gapTiles.indexOf(tile); if (index >= 0 && (place.gapHours[index] & counted) === counted) return NaN; }
      return sum;
    },
    // One value per tile for the given hour shares; NaN = no connection: one of the places has none in any counted hour.
    // ahead (optional, view first): places that are not in the sums yet but whose minutes are known for some tiles:
    // { sums: per tile, weight x minutes already averaged over the hours (NaN = no connection), weights: per tile, the
    // weights of those places }. Such a tile gets the mean over the places in the sums and those ahead. Without any
    // place in the sums the other tiles get NaN; the caller knows them by weights being 0.
    values(shares, ahead) {
      const values = new Float32Array(tileCount), hours = [];
      let counted = 0;
      for (let hour = 0; hour < HOURS; hour++) if (shares[hour] > 0) { hours.push(hour); counted |= 1 << hour; }
      const factors = hours.map((hour) => shares[hour] * unit / weightSum), sumAt = onlyWeight ? (at) => Math.fround(onlyWeight * sums[at]) : (at) => sums[at];       // as toSums would have it
      const held = sums, only = onlyWeight, count = hours.length;
      if (onlyWeight) for (let tile = 0, base = 0; tile < tileCount; tile++, base += HOURS) {
        let sum = 0;
        for (let index = 0; index < count; index++) sum += factors[index] * Math.fround(only * held[base + hours[index]]);
        values[tile] = sum;
      }
      else for (let tile = 0, base = 0; places.size && tile < tileCount; tile++, base += HOURS) {
        let sum = 0;
        for (let index = 0; index < count; index++) sum += factors[index] * held[base + hours[index]];
        values[tile] = sum;
      }
      if (ahead) {
        for (let tile = 0, base = 0; tile < tileCount; tile++, base += HOURS) {
          const weight = ahead.weights[tile];
          if (!(weight > 0)) { if (!places.size) values[tile] = NaN; continue; }
          let sum = ahead.sums[tile];
          if (places.size) for (let index = 0; index < hours.length; index++) sum += shares[hours[index]] * unit * sumAt(base + hours[index]);
          values[tile] = sum / (weightSum + weight);
        }
      }
      for (const place of places.values()) for (let index = 0; index < place.gapTiles.length; index++) if ((place.gapHours[index] & counted) === counted) values[place.gapTiles[index]] = NaN;
      return values;
    },
  };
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
// The words of the scale, on the page and in a saved picture. The numbers have the unit of the words above them: 40 and 50 stand under "30–60 min", not under "½–1 h"; "1½" as on a clock, not "1.5".
export const rangeLabel = (range) => (range.upTo === 60 ? "30–60 min" : range.label), borderText = (border) => String(border < 60 ? border : border % 60 === 30 ? Math.floor(border / 60) + "½" : border / 60);
export function rangeOf(value) {
  for (const range of COLOUR_RANGES) if (value < range.upTo) return range;
  return COLOUR_RANGES[COLOUR_RANGES.length - 1];
}
export function colourOf(value) {
  if (value !== value) return NO_CONNECTION_COLOUR;
  const range = rangeOf(value);
  return range.colours[range.borders.filter((border) => value >= border).length];
}
// All colours as one list (the last is "no connection"), and the number of a value's colour in it; for painting many tiles.
export const COLOUR_LIST = [...COLOUR_RANGES.flatMap((range) => range.colours), NO_CONNECTION_COLOUR];
// The upper ends of the fields of COLOUR_LIST, in minutes (the last field of the scale and "no connection" have none).
export const FIELD_ENDS = COLOUR_RANGES.flatMap((range) => [...range.borders, range.upTo]).slice(0, -1);
// The grey for the tiles a filter leaves out: the one whose nearest among these colours (numbers of the scale) is farthest. The first, light one has to be beaten clearly (favour), as it is the calmest.
export function restGreyFor(colours) {
  const { colours: greys, apart, favour } = settings.restGreys, nearest = greys.map((grey, at) => Math.min(...colours.map((colour) => apart[colour][at]))); let best = 0;
  for (let at = 1; at < greys.length; at++) if (nearest[at] > nearest[best] + (best ? 0 : favour)) best = at;
  return greys[best];
}
const borderList = COLOUR_RANGES.flatMap((range) => [...range.borders, range.upTo]).slice(0, -1);
export function colourNumbersOf(values) {
  const numbers = new Uint8Array(values.length);
  for (let index = 0; index < values.length; index++) {
    const value = values[index];
    let number = 0;
    if (value !== value) number = COLOUR_LIST.length - 1;
    else while (number < borderList.length && value >= borderList[number]) number++;
    numbers[index] = number;
  }
  return numbers;
}
export function minutesText(value) {
  if (value !== value) return "more than " + settings.noConnectionMinutes / 60 + " h";
  const rounded = Math.round(value);
  return rounded < 60 ? rounded + " min" : Math.floor(rounded / 60) + " h " + String(rounded % 60).padStart(2, "0");
}
