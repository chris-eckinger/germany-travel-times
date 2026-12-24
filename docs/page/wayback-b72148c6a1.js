// ON TRIAL (back): "And the way back?", one line for the chosen spot: how long the way back takes against the way there, and when the last trip leaves.
// The rule for the last trip is that of ideas/living-navigation.md, 27: the departure before the longest gap of the night, if that gap is two hours or more.
import { minutesOfTile, minutesText } from "./combine-b72148c6a1.js?v=b72148c6a1";
import { settings } from "./settings-b72148c6a1.js?v=b72148c6a1";

const GAP_WORTH_SECONDS = 2 * 3600, WALK_INSTEAD_MINUTES = 60, LAST_TRIP_WITHIN_MINUTES = 180, NOON = 43200, MIDNIGHT = 86400, NIGHT_END = MIDNIGHT + 4 * 3600;
// trips: [leaving, arriving] in seconds, door to door, each arriving before every later one. isLikeTomorrow: the next day has the same timetable. "From" a place
// the search joins all ways of leaving after midnight to one at 24:00, so on the other days only that it goes on after midnight is known.
export function lastTripOf(trips, direction, isLikeTomorrow) {
  let known = trips.filter(([leaves]) => leaves >= NOON);
  if (direction === "from") {
    known = known.filter(([leaves]) => leaves < MIDNIGHT); const next = trips.find(([leaves]) => leaves >= MIDNIGHT);
    if (isLikeTomorrow) known = known.concat(trips.filter(([leaves]) => leaves < NOON).map(([leaves, arrives]) => [leaves + MIDNIGHT, arrives + MIDNIGHT]));
    else if (next && next[1] < NIGHT_END) return { leaves: NIGHT_END, isLate: true }; else if (next) known.push(next);
    let earliest = Infinity; known = known.reverse().filter(([, arrives]) => arrives < earliest && ((earliest = arrives), true)).reverse();
  }
  let last = null; for (let trip = 0; trip + 1 < known.length && known[trip][0] < NIGHT_END; trip++) { const gap = known[trip + 1][1] - known[trip][1]; if (gap >= GAP_WORTH_SECONDS && (!last || gap > last.gap)) last = { leaves: known[trip][0], next: known[trip + 1][1], gap }; }
  return last;
}
const clockText = (seconds) => { const minutes = Math.floor(seconds / 60) % 1440; return Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0"); };
// there, back: the mean minutes over the hours that count. each: one { name, direction, kindOfDay, hours, trips } per place, for the way back.
export function wayBackText(there, back, each) {
  const difference = Math.round(back) - Math.round(there), isEqual = Math.abs(difference) <= (there < settings.shortAverage ? settings.equalMinutesWhenShort : settings.equalMinutes);
  const time = "Back: " + minutesText(back) + (difference !== difference ? "" : isEqual ? ", about the same" : ", " + minutesText(Math.abs(difference)) + (difference > 0 ? " longer" : " shorter"));
  // For an evening out: farther away the last trip of the night is no way home the same evening.
  if (!(back <= LAST_TRIP_WITHIN_MINUTES) || each.some(({ trips }) => !trips.some(([leaves]) => leaves >= NOON && leaves < MIDNIGHT))) return time;
  const far = each.filter(({ hours }) => Math.max(...hours) > WALK_INSTEAD_MINUTES); if (!far.length) return time;      // on foot at any hour
  const lasts = far.map((one) => ({ one, last: lastTripOf(one.trips, one.direction, one.kindOfDay === "weekday") })).filter(({ last }) => last);
  if (!lasts.length) return time + " · trips all night";
  const { one, last } = lasts.reduce((first, other) => (other.last.leaves < first.last.leaves ? other : first));
  return time + (last.isLate ? " · last trip after midnight" : " · last trip " + clockText(last.leaves) + (each.length > 1 ? (one.direction === "from" ? " from " : " to ") + one.name : ""));
}
export const meanOf = (hours, shares) => { const minutes = minutesOfTile(hours, 0, shares); return minutes >= settings.noConnectionMinutes ? NaN : minutes; };
