// "Arrive by": the time of being there is given, and what counts is how late one can leave. Idea of the line: ideas/fair-division.md, section 20.
// ON TRIAL (leaveby): a line on the card, read from the trips of the tapped tile (tripsAt in regionmap.js). It follows the rules of the last trip (trips.js): departure and
// arrival; the trip of usual length first, a slow one only if it leaves later, and named as slow; a word where the trip hangs on a tight change.
import { clockText, isSaferAlone, longestUsual } from "./trips-42a7dc763e.js?v=42a7dc763e";
const HOUR = 3600, DAY = 86400, ALIKE_SECONDS = 60;
// The trips one can take to be there by "until": those of the day, and with isLikeBefore (Mon to Thu, the same timetable) those of the evening before. What leaves after midnight is
// joined to one trip at 24:00 by the search, without its true time, so it is left out: the next day knows it.
function tripsUntil(flat, until, isLikeBefore) {
  const found = []; for (let at = 0; at < flat.length; at += 2) if (flat[at] < DAY) for (const shift of isLikeBefore && flat[at] >= 0 ? [0, DAY] : [0]) found.push([flat[at] - shift, flat[at + 1] - shift]);
  return found.filter(([leaves, arrives]) => arrives <= until && leaves >= until - DAY && (isLikeBefore || leaves >= 0)).sort((one, other) => one[0] - other[0]);
}
const pairsOfDay = (flat) => { const trips = []; for (let at = 0; at < flat.length; at += 2) if (flat[at] >= 0) trips.push([flat[at], flat[at + 1]]); return trips; };
const lastOf = (trips, longest) => trips.filter(([leaves, arrives]) => !(arrives - leaves > longest)).at(-1) || null;
// The latest trip of usual length that is there by "until" (page's time, seconds from midnight of the day): { trip: [leaves, arrives], slower: the latest slow one after it, or null,
// isSlow: there is none of usual length, isOnFoot }, { isBefore }: only on the day before, whose timetable is not known here, or { isNever }: not within 24 hours.
export function latestTrip({ trips, directWalk }, until, isLikeBefore) {
  const known = tripsUntil(trips, until, isLikeBefore), usual = lastOf(known, longestUsual(pairsOfDay(trips))), latest = known.at(-1) || null, onFoot = [until - directWalk, until];
  if (directWalk < DAY && (isLikeBefore || onFoot[0] >= 0) && !(latest && latest[0] > onFoot[0])) return { trip: onFoot, slower: null, isSlow: false, isOnFoot: true };
  if (!latest) return isLikeBefore ? { isNever: true } : { isBefore: true };
  return { trip: usual || latest, slower: usual && latest[0] > usual[0] ? latest : null, isSlow: !usual, isOnFoot: false };
}
// Whether that trip hangs on a tight change. careful: the trips with 15 more minutes for each change. null where one of them leaves as late and is there by "until" too; else { safer }: the latest
// of them before it, of usual length if there is one, or null.
export function tightnessBy([leaves], careful, until, isLikeBefore) {
  const known = tripsUntil(careful, until, isLikeBefore); if (known.some(([from]) => from >= leaves - ALIKE_SECONDS)) return null;
  return { safer: lastOf(known, longestUsual(pairsOfDay(careful))) || known.at(-1) || null };
}
// places: [{ name, trips, directWalk, start, end, careful }], start and end: hours that the clocks there are ahead of the page's; careful(): the trips with longer changes, null while
// they are not there, asked for only for the place that is named. by: the hour of being there, by the clock there.
// "All there by Friday 22:00: leave by 15:26 at the latest (first: Malmö), arrives 21:12, with a tight change. Safer: 14:26, arrives 20:12."
export function leaveByLine(places, by, kindOfDay, dayName) {
  const isLikeBefore = kindOfDay === "weekday", all = places.map((place) => ({ place, until: (by - place.end) * HOUR, found: latestTrip(place, (by - place.end) * HOUR, isLikeBefore) })), isAlone = places.length === 1;
  const when = (isAlone ? "To be there by " : "All there by ") + (isLikeBefore ? by + ":00 (" + dayName + ")" : dayName + " " + by + ":00") + ": ", never = all.find(({ found }) => found.isNever), before = all.filter(({ found }) => found.isBefore);
  if (never) return when + "not within 24 hours" + (isAlone ? "" : " for " + never.place.name);
  if (before.length) return when + (isAlone ? "leave the day before" : before.map(({ place }) => place.name).join(", ") + (before.length > 1 ? " have" : " has") + " to leave the day before");
  const { place, until, found } = all.reduce((first, other) => (other.found.trip[0] < first.found.trip[0] ? other : first)), { slower, isSlow, isOnFoot } = found; let { trip } = found;
  const clock = (seconds, ahead) => clockText(seconds, ahead) + (seconds + ahead * HOUR < 0 ? " the day before" : ""), said = ([leaves, arrives]) => clock(leaves, place.start) + ", arrives " + clock(arrives, place.end);
  const careful = !isOnFoot && place.careful && place.careful(); let tight = careful ? tightnessBy(trip, careful, until, isLikeBefore) : null;
  const isMoved = Boolean(tight) && isSaferAlone(tight.safer, trip); if (isMoved) { trip = tight.safer; tight = null; }      // a few minutes earlier: the safer one alone
  return when + "leave by " + clock(trip[0], place.start) + " at the latest" + (isAlone ? "" : " (first: " + place.name + (new Set(places.map((one) => one.start)).size > 1 ? ", clock there" : "") + ")") + ", arrives " + clock(trip[1], place.end)
    + (isOnFoot ? ", on foot" : isSlow ? ", only a slow trip" : "") + (tight ? ", with a tight change." + (tight.safer ? " Safer: " + said(tight.safer) + "." : "") : "." + (slower && !isMoved ? " Later only a slow one: " + said(slower) + "." : ""));
}
