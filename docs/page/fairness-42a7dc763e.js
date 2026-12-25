// "Fairness 77%" on the card: how equally long the trips of several places are. The calculation uses nothing else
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
export const NO_FAIRNESS = "No fairness: not every place is within 24 h";
