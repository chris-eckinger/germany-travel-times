// "And the way back?", one line for the chosen spot: how long the way back takes against the way there, and when the last trip leaves.
// Loaded when a card needs it.
import { minutesOfTile, minutesText } from "./combine.js";
import { settings } from "./settings.js";
import { clockText, lastTripOf, leavesInTheEvening } from "./trips.js";

const WALK_INSTEAD_MINUTES = 60, LAST_TRIP_WITHIN_MINUTES = 180;
// there, back: the mean minutes over the hours that count. each: one { name, direction, kindOfDay, hours, trips, start } per place, for the way back; start: how far the clock where one
// leaves is ahead of the page's.
export function wayBackText(there, back, each) {
  const difference = Math.round(back) - Math.round(there), isEqual = Math.abs(difference) <= (there < settings.shortAverage ? settings.equalMinutesWhenShort : settings.equalMinutes);
  const time = "Back: " + minutesText(back) + (difference !== difference ? "" : isEqual ? ", about the same" : ", " + minutesText(Math.abs(difference)) + (difference > 0 ? " longer" : " shorter"));
  // For an evening out: farther away the last trip of the night is no way home the same evening.
  if (!(back <= LAST_TRIP_WITHIN_MINUTES) || each.some(({ trips }) => !leavesInTheEvening(trips))) return time;
  const far = each.filter(({ hours }) => Math.max(...hours) > WALK_INSTEAD_MINUTES); if (!far.length) return time;      // on foot at any hour
  const lasts = far.map((one) => ({ one, last: lastTripOf(one.trips, one.direction, one.kindOfDay === "weekday") })).filter(({ last }) => last);
  if (!lasts.length) return time + " · trips all night";
  const { one, last } = lasts.reduce((first, other) => (other.last.leaves < first.last.leaves ? other : first));
  return time + (last.isLate ? " · last trip after midnight" : " · last trip " + clockText(last.leaves, one.start) + (each.length > 1 ? (one.direction === "from" ? " from " : " to ") + one.name : ""));
}
export const meanOf = (hours, shares) => { const minutes = minutesOfTile(hours, 0, shares); return minutes >= settings.noConnectionMinutes ? NaN : minutes; };
