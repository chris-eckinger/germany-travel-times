// ON TRIAL (times): the clock times of the trip that counts, under each place on the card. Read from the trips of the tapped tile (tripsAt in regionmap.js), door to door.
// "Leave at": the first trip that leaves in the chosen hours. "Arrive by": the latest that is there before they end. With more hours than this one trip would mislead.
import { clockText } from "./trips-7afbe8271d.js?v=7afbe8271d";
import { stretchesOf } from "./when-7afbe8271d.js?v=7afbe8271d";
const HOUR = 3600, DAY = 86400, MOST_HOURS = 3, MOST_FURTHER = 3;

// The chosen hours as one short stretch, in seconds of the day by the page's clock: { from, until }, or null when they are too many or apart.
export function shortStretch(hours) {
  const all = stretchesOf(hours); if (all.length !== 1 || all[0].length > MOST_HOURS) return null;
  return { from: all[0].from * HOUR, until: (all[0].from + all[0].length) * HOUR };
}
// The trips of the day, and with isLikeTomorrow (Mon to Thu, the same timetable) those of the evening before and the morning after. From the places, everything that leaves after midnight is
// joined to one trip at 24:00 by the search, without its true time: left out.
function tripsAround(flat, isFrom, isLikeTomorrow) {
  const own = []; for (let at = 0; at < flat.length; at += 2) if (!isFrom || flat[at] < DAY) own.push([flat[at], flat[at + 1]]);
  if (!isLikeTomorrow) return own;
  const ofDay = own.filter(([leaves]) => leaves >= 0 && leaves < DAY), all = [-DAY, 0, DAY].flatMap((shift) => ofDay.map(([leaves, arrives]) => [leaves + shift, arrives + shift]));
  // Worth taking is only what arrives before every later one.
  let earliest = Infinity; return all.reverse().filter(([, arrives]) => arrives < earliest && ((earliest = arrives), true)).reverse();
}
// { trip: [leaves, arrives], further: up to three more, nearest first }, { onFoot: seconds } or { isNone }.
export function tripsThatCount({ trips, directWalk }, { from, until }, { isArriving, isFrom, isLikeTomorrow }) {
  const all = tripsAround(trips, isFrom, isLikeTomorrow).filter(([leaves, arrives]) => arrives - leaves < directWalk), found = isArriving ? all.filter(([, arrives]) => arrives < until).reverse() : all.filter(([leaves]) => leaves >= from), [trip, ...further] = found;
  if (directWalk < DAY && (!trip || (isArriving ? until - directWalk >= trip[0] : from + directWalk <= trip[1]))) return { onFoot: directWalk };
  return trip ? { trip, further: further.slice(0, MOST_FURTHER) } : { isNone: true };
}
const dayOf = (seconds, ahead) => Math.floor((seconds + ahead * HOUR) / DAY), named = (day) => (day > 0 ? " next day" : day < 0 ? " the day before" : "");
// "15:12 → 17:48", each by the clock of the place where it happens. start, end: hours that those clocks are ahead of the page's.
export function tripClock([leaves, arrives], start, end) {
  const first = dayOf(leaves, start), last = dayOf(arrives, end);
  return clockText(leaves, start) + named(first) + " → " + clockText(arrives, end) + (last === first ? "" : last === 0 ? " that day" : named(last));
}
const minutesOf = ([leaves, arrives]) => Math.floor(arrives / 60) - Math.floor(leaves / 60);
// The row under a place. found: from tripsThatCount, null while it is not known (the room is kept). key: which place; isOpen: the further trips are shown.
export function clockRow(found, { key, start, end, isOpen, isArriving, minutesText, escapeText }) {
  const quiet = (text) => "<span class=\"clockRow\">" + text + "</span>", said = (trip) => tripClock(trip, start, end) + " · " + minutesText(minutesOf(trip));
  if (!found) return quiet("&nbsp;"); if (found.onFoot) return quiet("on foot, " + minutesText(Math.round(found.onFoot / 60))); if (found.isNone) return quiet(isArriving ? "no trip that day by then" : "no later trip that day");
  if (!found.further.length) return quiet(said(found.trip));
  const further = isOpen ? "<span class=\"clockFurther\">" + (isArriving ? "Earlier:" : "Later:") + found.further.map((trip) => "<span>" + said(trip) + "</span>").join("") + "<span>Door to door. The average also counts the wait.</span></span>" : "";
  return "<span class=\"clockRow\"><button type=\"button\" class=\"clockButton\" data-place=\"" + escapeText(key) + "\" aria-expanded=\"" + Boolean(isOpen) + "\">" + said(found.trip) + " <span aria-hidden=\"true\">" + (isOpen ? "▴" : "▾") + "</span></button>" + further + "</span>";
}
export const CHOOSE_AN_HOUR = "Choose an hour to see departure times.";
