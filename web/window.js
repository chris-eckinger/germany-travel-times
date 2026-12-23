// Trial "window": the colours spread over the first two hours above the shortest time anywhere. The ordinary steps are an hour or two
// wide where most groups travel, so they do not show how close the next best areas are.
// The scale carries real times, not differences: differences were read as travel times.
export const WINDOW_STEP = 15, WINDOW_STEPS = 8;                                   // minutes; so many steps, then one for everything beyond
// Light = short, as within each group of the ordinary map; even steps of brightness, so that the order holds in grey and for
// colour-blind people. Everything beyond is the darkest: no grey, which means "no travel time" on this page.
export const WINDOW_COLOURS = ["#a8ffe9", "#7eeed6", "#55d8c1", "#2fbfab", "#16a493", "#0b887b", "#056c63", "#03504b", "#0a3231"];
export const WINDOW_CHOICES = [{ key: "all", label: "All times" }, { key: "window", label: "Near the shortest" }];
// Written under the scale: minutes above the shortest time. The last one is where the last step begins.
export const WINDOW_LABELS = [0, 30, 60, 120];

// The colour number of every tile: firstNumber + step. shortest: minutes, or null while it is not known: then every tile has waitingNumber.
export function windowNumbersOf(values, shortest, firstNumber, waitingNumber) {
  const numbers = new Uint8Array(values.length); if (shortest === null) return numbers.fill(waitingNumber);
  for (let tile = 0; tile < values.length; tile++) { const above = values[tile] - shortest; numbers[tile] = firstNumber + (above < WINDOW_STEP * WINDOW_STEPS ? Math.max(0, Math.floor(above / WINDOW_STEP)) : WINDOW_STEPS); }   // no connection: the last step
  return numbers;
}
