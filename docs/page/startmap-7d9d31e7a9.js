// The start map: before any place is chosen, every tile shows its average travel time to everyone on the map. Worked out beforehand for the large
// tiles and kept in one small file (index.startMap); a smaller tile shows the number of the large one around it.
import { settings } from "./settings-7d9d31e7a9.js?v=7d9d31e7a9";
import { fetchDataFile, numbersOfSteps } from "./data-7d9d31e7a9.js?v=7d9d31e7a9";

export const START_COLOURS = [...settings.startMap.colours, settings.noConnectionColour, settings.notCalculatedYetColour], START_WAITING = START_COLOURS.length - 1;
const NEVER = START_WAITING - 1;

// Resolves to { countries, numbersOf(region, positions, positionsOfLarge), minutesAt(...) }. A region whose tiles do not fit the file stays without colours.
// The page adds regions at the end of its list when it knows the additional sets (regionsets.js); the file ends before them.
export async function openStartMap(file, regionCount) {
  const row = await numbersOfSteps(await fetchDataFile(file)), [version, countries, , low, coarse, fineFrom, fine, never, regions] = row, counts = row.subarray(9, 9 + regions);
  if (version !== 1 || regions > regionCount) throw new Error("The start map does not belong to these tiles");
  const starts = new Int32Array(regions + 1); starts[0] = 9 + regions; for (let region = 0; region < regions; region++) starts[region + 1] = starts[region] + counts[region];
  if (starts[regions] !== row.length) throw new Error("The start map is damaged");
  const steps = (fineFrom - low) / coarse, minutesOf = (number) => (number === never ? Infinity : number < steps ? low + coarse * number : fineFrom + fine * (number - steps));
  const colourOf = Uint8Array.from({ length: never + 1 }, (_, number) => { const minutes = minutesOf(number), at = settings.startMap.borders.findIndex((border) => minutes < border); return number === never ? NEVER : at < 0 ? NEVER - 1 : at; });
  const fits = (region, large) => Boolean(large) && large.length === counts[region];
  // The large tile around a position: the last one that begins at or before it. The large tiles come in the order of their positions.
  const find = (large, position) => { let below = 0, above = large.length; while (above - below > 1) { const middle = (below + above) >> 1; if (large[middle] >>> 6 <= position >>> 6) below = middle; else above = middle; } return large.length && large[below] >>> 6 === position >>> 6 ? below : -1; };
  return {
    countries,
    // positions: of the tiles to colour; large: those of the region's large tiles. Both ascending.
    numbersOf(region, positions, large) {
      if (!fits(region, large)) return null;
      const numbers = new Uint8Array(positions.length).fill(START_WAITING), start = starts[region]; let at = 0;
      for (let tile = 0; tile < positions.length; tile++) { const group = positions[tile] >>> 6; while (at < large.length && large[at] >>> 6 < group) at++; if (at < large.length && large[at] >>> 6 === group) numbers[tile] = colourOf[row[start + at]]; }
      return numbers;
    },
    // Minutes: Infinity where almost everyone is over 24 hours away, NaN where nothing is known.
    minutesAt(region, position, large) { const at = fits(region, large) ? find(large, position) : -1; return at < 0 ? NaN : minutesOf(row[starts[region] + at]); },
    colourOfMinutes: (minutes) => { const at = settings.startMap.borders.findIndex((border) => minutes < border); return START_COLOURS[minutes === Infinity ? NEVER : at < 0 ? NEVER - 1 : at]; },
  };
}
