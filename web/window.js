// Trial "window": the colours start at the shortest time anywhere and spread over the first hour above it. The ordinary steps are an hour
// or two wide where most groups travel, so they do not show how close the next best areas are.
// The scale carries real times, not differences: differences were read as travel times.
export const WINDOW_BORDERS = [15, 30, 45, 60, 120];                              // minutes above the shortest; a step holds its lower border
// Light = short, as within each group of the ordinary map. Few steps, so that neighbours can be told apart on the map; their brightness falls
// throughout, so the order holds in grey and for colour-blind people. Everything beyond is the darkest: no grey, which means "no travel time".
export const WINDOW_COLOURS = ["#a8ffe9", "#4ed4bd", "#15a291", "#07756b", "#03504b", "#0a3231"];
export const WINDOW_CHOICES = [{ key: "all", label: "Usual colours" }, { key: "window", label: "Best areas in detail" }];
// Written under the scale: minutes above the shortest time, each where its step begins.
export const WINDOW_LABELS = [0, 30, 60, 120];

// The colour number of every tile: firstNumber + step. shortest: minutes.
export function windowNumbersOf(values, shortest, firstNumber) {
  const numbers = new Uint8Array(values.length), { length } = WINDOW_BORDERS;
  for (let tile = 0; tile < values.length; tile++) {
    const above = values[tile] - shortest; let step = 0;
    if (above !== above) step = length; else while (step < length && above >= WINDOW_BORDERS[step]) step++;      // no connection: the last step
    numbers[tile] = firstNumber + step;
  }
  return numbers;
}
