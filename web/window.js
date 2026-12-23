// Trial "window": the colours spread over the first two hours above the shortest time anywhere. The ordinary steps are an hour or two
// wide where most groups travel, so they do not show how close the next best areas are.
// The scale carries real times, not differences: differences were read as travel times.
export const WINDOW_ENDS = [15, 30, 45, 60, 120], WINDOW_SPAN = 135;                  // minutes above the shortest where each step ends, then one for everything beyond; the length of the bar
// Light = short, as within each group of the ordinary map; even steps of brightness, so that the order holds in grey and for
// colour-blind people. Everything beyond is the darkest, and violet, as "very far" is on the ordinary map: a dark grey was taken for missing data.
export const WINDOW_COLOURS = ["#a8ffe9", "#52d6bf", "#18a695", "#087b70", "#054a45", "#2a1466"];
export const WINDOW_CHOICES = [{ key: "all", label: "Usual colours" }, { key: "window", label: "Best areas in detail" }];
// Written under the scale: minutes above the shortest time. The last one is where the last step begins.
export const WINDOW_LABELS = [0, 30, 60, 120];

// Every field of the bar is as wide as the time it covers; the last, open one is as wide as 15 minutes.
export const windowWidth = (number) => (WINDOW_ENDS[number] ?? WINDOW_SPAN) - (WINDOW_ENDS[number - 1] ?? 0);

// The colour number of every tile: firstNumber + step. shortest: minutes.
export function windowNumbersOf(values, shortest, firstNumber) {
  const numbers = new Uint8Array(values.length);
  for (let tile = 0; tile < values.length; tile++) { const above = values[tile] - shortest; numbers[tile] = firstNumber + WINDOW_ENDS.reduce((step, end) => step + (above >= end || above !== above), 0); }   // no connection: the last step
  return numbers;
}
