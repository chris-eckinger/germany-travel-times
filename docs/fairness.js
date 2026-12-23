// Trial "fairness": how equally long the trips of several places are, and the map by it. The calculation uses nothing else
// of the page, so that another page can take this file as it is.

// The Gini coefficient of the times, by weight: 0 when all are equally long. It is the mean difference between two places
// picked at random (the same one twice included), as a share of twice the average. NaN when a time is missing.
// times and weights may be longer than count: only the first count entries are read.
export function giniOf(times, weights, count = times.length) {
  let weightSum = 0, sum = 0, differences = 0;
  for (let one = 0; one < count; one++) {
    const time = times[one], weight = weights[one];
    if (time !== time) return NaN;
    weightSum += weight; sum += weight * time;
    for (let other = 0; other < one; other++) differences += weight * weights[other] * Math.abs(time - times[other]);
  }
  return sum > 0 ? differences / (weightSum * sum) : 0;
}
export function averageOf(times, weights, count = times.length) {
  let weightSum = 0, sum = 0;
  for (let one = 0; one < count; one++) { weightSum += weights[one]; sum += weights[one] * times[one]; }
  return sum / weightSum;
}
// Fairness in per cent. It says nothing about how long the trips are: equally far for all is 100%.
export const fairnessOf = (times, weights, count) => 100 * (1 - giniOf(times, weights, count));
// "Short and fair", in minutes: of two places picked at random, the time of the one with the longer trip, on average.
export const fairToAllOf = (times, weights, count) => averageOf(times, weights, count) * (1 + giniOf(times, weights, count));

// Per cent; a step holds its lower border. Most people live where four big cities have 75 to 90%, so the steps are finer there.
export const FAIRNESS_BORDERS = [60, 70, 80, 85, 90, 95];
// White to dark teal, the fairest darkest: no colour of the travel times, and in order by brightness alone (research/fairness.md).
export const FAIRNESS_COLOURS = ["#ffffff", "#bfdfdd", "#7fbfba", "#3f9f98", "#2a7a75", "#155551", "#00302e"];
// The colour number of every tile: firstNumber + step, or noneNumber without a fairness.
export function fairnessNumbersOf(values, firstNumber, noneNumber) {
  const numbers = new Uint8Array(values.length);
  for (let tile = 0; tile < values.length; tile++) {
    const value = values[tile];
    if (value !== value) { numbers[tile] = noneNumber; continue; }
    let step = 0;
    while (step < FAIRNESS_BORDERS.length && value >= FAIRNESS_BORDERS[step]) step++;
    numbers[tile] = firstNumber + step;
  }
  return numbers;
}

// What the page says about it. Tried on readers (research/fairness.md).
export const FAIRNESS_CHOICES = [{ key: "average", label: "Average" }, { key: "fair", label: "Short and fair" }, { key: "fairness", label: "Fairness %" }];
export const FAIRNESS_SENTENCES = {
  fair: "Average time, plus a penalty where some travel much longer than others.",
  fairness: "100%: everyone travels equally long. It can still be far.",
};
export const NO_FAIRNESS = "No fairness: not every place is within 24 h";
