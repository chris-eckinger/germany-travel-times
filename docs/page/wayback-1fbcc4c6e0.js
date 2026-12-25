// "And the way back?", one line for the chosen spot: how long the way back takes against the way there, and when the last trip leaves.
// Loaded when a card needs it.
import { minutesOfTile, minutesText } from "./combine-1fbcc4c6e0.js?v=1fbcc4c6e0";
import { settings } from "./settings-1fbcc4c6e0.js?v=1fbcc4c6e0";
import { lastTripLine } from "./trips-1fbcc4c6e0.js?v=1fbcc4c6e0";

const WALK_INSTEAD_MINUTES = 60;
// there, back: the mean minutes over the hours that count. each: one { name, direction, kindOfDay, hours, trips, start, end, careful } per place, for the way back; start, end: how far the
// clocks where one leaves and arrives are ahead of the page's. Returns { time, last }.
export function wayBackText(there, back, each) {
  const difference = Math.round(back) - Math.round(there), isEqual = Math.abs(difference) <= (there < settings.shortAverage ? settings.equalMinutesWhenShort : settings.equalMinutes);
  const time = "Back: " + minutesText(back) + (difference !== difference ? "" : isEqual ? ", about the same" : ", " + minutesText(Math.abs(difference)) + (difference > 0 ? " longer" : " shorter"));
  const far = each.filter(({ hours }) => Math.max(...hours) > WALK_INSTEAD_MINUTES);      // on foot at any hour
  return { time, last: far.length ? lastTripLine(far, each.length > 1, each[0].direction, each[0].kindOfDay === "weekday") : "" };
}
export const meanOf = (hours, shares) => { const minutes = minutesOfTile(hours, 0, shares); return minutes >= settings.noConnectionMinutes ? NaN : minutes; };
