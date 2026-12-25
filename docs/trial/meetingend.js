// Behind "More" on the card (end): "When should the meeting end?" A few minutes earlier or later can save half an hour on the way home, because the trains have a beat. Idea:
// ideas/medical-imaging.md, 5i. Read from the trips of the way home, which hold every departure of the day; so all minutes cost no more than one.
const AROUND = 30 * 60, STEP = 5 * 60, GOODBYE = 5 * 60, WORTH = 5 * 60, NEVER = 48 * 3600;                   // seconds; GOODBYE: from the end of the meeting to setting out
// people: [{ name, weight, trips, walk }], walk: the seconds on foot all the way; trips [leaving, arriving] in seconds, each arriving before every later one. Answers, for a meeting that ends at that second, how long
// each of them is on the way until home, waiting included; null: somebody has no trip any more.
export function waysHome(people, end) {
  const ways = people.map(({ trips, walk = Infinity }) => { let low = 0, high = trips.length; while (low < high) { const middle = (low + high) >> 1; if (trips[middle][0] < end + GOODBYE) low = middle + 1; else high = middle; } const way = Math.min(low < trips.length ? trips[low][1] - end : Infinity, walk + GOODBYE); return way < NEVER ? way : null; });
  return ways.includes(null) ? null : ways;
}
const meanOf = (people, ways) => { const all = people.reduce((sum, { weight }) => sum + weight, 0); return ways.reduce((sum, way, at) => sum + way * people[at].weight, 0) / all; };
// { end, saved, mean, gains } of the best end within half an hour, the nearest to the one asked for among equals; null: no trip after the one asked for.
export function bestEnd(people, asked) {
  const now = waysHome(people, asked); if (!now) return null;
  const mean = meanOf(people, now); let best = { end: asked, saved: 0, mean, gains: now.map(() => 0) };
  for (let step = STEP; step <= AROUND; step += STEP) for (const end of [asked - step, asked + step]) {
    const ways = waysHome(people, end), saved = ways ? mean - meanOf(people, ways) : -Infinity; if (saved > best.saved + 30) best = { end, saved, mean: mean - saved, gains: ways.map((way, at) => now[at] - way) };
  }
  return best;
}
const clockText = (seconds) => { const minutes = Math.round(seconds / 60) % 1440; return Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0"); };
const lengthText = (seconds) => { const minutes = Math.round(seconds / 60), hours = Math.floor(minutes / 60); return hours ? hours + "\u00a0h" + (minutes % 60 ? "\u00a0" + String(minutes % 60).padStart(2, "0") : "") : minutes + "\u00a0min"; };
// asked: the second of the day by the clock of the spot, which is ahead of the page's by so many hours.
export function endText(people, asked, ahead = 0) {
  const best = bestEnd(people, asked - 3600 * ahead); if (!best) return "Not everybody gets home after " + clockText(asked) + " that day.";
  const isAlone = people.length === 1, way = isAlone ? "the way home" : "the way home on average";
  if (best.saved < WORTH) return clockText(asked) + " is a good time to end: " + lengthText(best.mean + best.saved) + " " + (isAlone ? "until home" : "until home on average") + ", and nothing within half an hour is much better.";
  const most = Math.max(...best.gains), who = people[best.gains.indexOf(most)].name;
  return "End at " + clockText(best.end + 3600 * ahead) + " rather than " + clockText(asked) + ": " + way + " is " + lengthText(best.saved) + " shorter" + (isAlone ? "" : ", most for " + who + " (" + lengthText(most) + ")") + ".";
}
