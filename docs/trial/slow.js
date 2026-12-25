// Behind "More" on the card: what the time on the card is made of, from what the page holds without knowing the trips: the wait before setting out, the walk between
// the spot and its stop, and the rest as one number. Hour by hour for each place, then as the card's own average; the three always add up to its time.
const HOURS = 24, HOUR_SECONDS = 3600;

// One place. waits: 24 numbers of seconds; found: { walks, counts } of the walks at the spot's end; shares: how much each hour counts (sum 1).
// Returns seconds { wait, walk } and byStop: the share of starting times whose quickest way uses a stop at all (else it is on foot all the way, or there is none).
export function slowPartsOf(waits, { walks, counts }, shares) {
  let wait = 0, walk = 0, byStop = 0;
  for (let hour = 0; hour < HOURS; hour++) {
    wait += shares[hour] * waits[hour];
    walks.forEach((seconds, entry) => { const part = shares[hour] * counts[HOURS * entry + hour] / HOUR_SECONDS; walk += part * seconds; byStop += part; });
  }
  return { wait, walk, byStop };
}
// Several places by their weights. parts: [{ wait, walk, byStop, weight }]; total: the minutes on the card. In whole minutes that add up, or null where the split says nothing.
export function slowMinutes(parts, total) {
  const all = parts.reduce((sum, one) => sum + one.weight, 0), mean = (key) => parts.reduce((sum, one) => sum + one.weight * one[key], 0) / all;
  if (!(total > 0) || !(mean("byStop") > 0.95)) return null;
  const whole = Math.round(total), wait = Math.round(mean("wait") / 60), walk = Math.round(mean("walk") / 60), rest = whole - wait - walk;
  return rest > 0 ? { total: whole, wait, walk, rest } : null;
}
export function slowLine({ wait, walk, rest }, isFrom, timeText) {
  const said = [wait ? timeText(wait) + " waiting to depart" : "", walk ? timeText(walk) + " on foot at the " + (isFrom ? "end" : "start") : ""].filter(Boolean);
  return said.length ? "Of this " + said.join(", ") + ", " + timeText(rest) + " on the way" : "";
}

// Behind the button "Where does the time go?" (trace.js follows the trips). spent: per place { weight, value: the minutes on the map, time: timeSpent() of trace.js }; total: the minutes
// on the card. Returns the lines in whole minutes that add up to the card (the longest stretch is part of the riding), or null when a trip was not found or the parts do not add up.
const PARTS = ["ride", "change", "before", "walk"], MOST_OFF = 1.5, LEAST_KNOWN = 0.99;
export function spentMinutes(spent, total) {
  if (!spent.length || spent.some(({ value, time }) => !(time.known >= LEAST_KNOWN) || !(Math.abs(time.total / 60 - value) <= MOST_OFF))) return null;
  const all = spent.reduce((sum, one) => sum + one.weight, 0), mean = (key) => spent.reduce((sum, one) => sum + one.weight * one.time[key], 0) / all, whole = Math.round(total);
  if (!(Math.abs(PARTS.reduce((sum, key) => sum + mean(key), 0) / 60 - total) <= MOST_OFF)) return null;
  // Whole minutes: rounded down, then one more for those that lost most, until the sum is the card's.
  const exact = PARTS.map((key) => mean(key) / 60), rounded = exact.map(Math.floor), order = [...PARTS.keys()].sort((one, other) => (exact[other] - rounded[other]) - (exact[one] - rounded[one]));
  let left = whole - rounded.reduce((sum, one) => sum + one, 0); for (let at = 0; left > 0; at++, left--) rounded[order[at % PARTS.length]]++; if (left < 0) rounded[0] += left;
  return { total: whole, ...Object.fromEntries(PARTS.map((key, at) => [key, rounded[at]])), longest: Math.min(rounded[0], Math.round(mean("longest") / 60)), changes: mean("changes") };
}
export function spentLines({ ride, change, before, walk, longest, changes }, timeText) {
  const often = Math.round(changes), count = changes < 0.15 ? "" : changes < 0.85 ? " at a change, if there is one" : " at " + (Math.abs(changes - often) < 0.15 ? (often === 1 ? "1 change" : often + " changes") : Math.floor(changes) + " to " + (Math.floor(changes) + 1) + " changes");
  return [["Riding" + (longest < ride ? "" : ", all in one seat"), timeText(ride), true], ["the longest in one seat", longest < ride ? timeText(longest) : "", false], ["Waiting" + (count || " on the way"), change ? timeText(change) : "", true], ["Waiting to depart", before ? timeText(before) : "", true], ["On foot", walk ? timeText(walk) : "", true]].filter(([, time]) => time);
}
