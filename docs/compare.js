// Trial "compare": the map in minutes shorter or longer than at one tile, "here", instead of travel times.
// A scale of its own: blue is shorter, orange longer, near white about the same. The two hues and the steps stay apart in
// simulated red-blind, green-blind and blue-blind vision at the strength of the map (research/reading-maps.md).
export const COMPARE_BORDERS = [-120, -60, -30, -10, 10, 30, 60, 120];          // minutes; a step holds its lower border
export const COMPARE_COLOURS = ["#062a5c", "#2f6fae", "#7fb2dc", "#c3dcef", "#fbfaf6", "#fbd9a8", "#f0a24a", "#c0640f", "#5e2a00"];

// The colour number of every tile: firstNumber + step. A tile beyond 24 hours (no value) has the last step, "longer".
export function compareNumbersOf(values, here, firstNumber) {
  const numbers = new Uint8Array(values.length);
  for (let tile = 0; tile < values.length; tile++) {
    const difference = values[tile] - here;
    if (difference !== difference) { numbers[tile] = firstNumber + COMPARE_BORDERS.length; continue; }
    let step = 0;
    while (step < COMPARE_BORDERS.length && difference >= COMPARE_BORDERS[step]) step++;
    numbers[tile] = firstNumber + step;
  }
  return numbers;
}
