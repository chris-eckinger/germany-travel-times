// Behind "More" on the card (together): "About 5 h together on a day out", one line for the chosen spot. Nobody leaves home before 8:00 and everybody is home by 22:00, each by the
// clock at home. From the single trips both ways, not from averages. The idea is from ideas/fair-division.md, section 4.
export const LEAVES_FROM = 8 * 3600, HOME_BY = 22 * 3600, FEWEST_SECONDS = 3600;      // with less than an hour together it is no day out

// trips: [leaving, arriving, ...] in seconds by the page's clock; directWalk: seconds on foot all the way, which is possible at any time.
export const earliestArrival = ({ trips, directWalk }, from) => { let best = from + directWalk; for (let at = 0; at < trips.length; at += 2) if (trips[at] >= from && trips[at + 1] < best) best = trips[at + 1]; return best; };
export const latestDeparture = ({ trips, directWalk }, by) => { let best = by - directWalk; for (let at = 0; at < trips.length; at += 2) if (trips[at + 1] <= by && trips[at] > best) best = trips[at]; return best; };

// people: [{ name, there, back, shift }], shift: hours that the clock at home is ahead of the page's. Who arrives last, and who has to leave first.
export function togetherOf(people) {
  const each = people.map(({ name, there, back, shift }) => ({ name, arrives: earliestArrival(there, LEAVES_FROM - 3600 * shift), leaves: latestDeparture(back, HOME_BY - 3600 * shift) }));
  const last = each.reduce((one, other) => (other.arrives > one.arrives ? other : one)), first = each.reduce((one, other) => (other.leaves < one.leaves ? other : one));
  return { seconds: first.leaves - last.arrives, last, first };
}
const roundedText = (seconds) => { const halves = Math.round(seconds / 1800); return Math.floor(halves / 2) + " h" + (halves % 2 ? " 30" : ""); };
// clockText: of trips.js; shift: that of the clock at the spot; dayText: "Mon–Thu". Returns the line and what stands behind it.
export function togetherText({ seconds, last, first }, { clockText, shift, dayText }) {
  const line = seconds >= FEWEST_SECONDS ? "About " + roundedText(seconds) + " together on a day out" : "Too far for one day: plan a night", rule = "Nobody leaves home before 8:00, and everybody is home by 22:00 (timetable " + dayText + "). ";
  const DAY = 86400, there = clockText(last.arrives, shift), back = clockText(first.leaves, shift), isTold = last.arrives < DAY && first.leaves > 0;
  if (!isTold) return { line, why: rule + (last.arrives >= DAY ? last.name + " would not arrive that day." : first.name + " would not get home that day.") };
  return { line, why: rule + (seconds >= FEWEST_SECONDS ? last.name + " arrives last, at " + there + (first === last ? ", and has to leave first, at " : "; " + first.name + " has to leave first, at ") + back + "." : last.name + " would only arrive at " + there + (first === last ? " and" : ", and " + first.name) + " would have to leave at " + back + ".") };
}
