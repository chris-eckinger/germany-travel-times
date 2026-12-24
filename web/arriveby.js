// "Arrive by": the time of being there is given, and what counts is how late one can leave. Idea of the line: ideas/fair-division.md, section 20.
// Which hours of arrival the page has so far: "" when it has them, else the sentence for the visitor. places: how many count; most: how many a short list has.
export function arrivingNotHere({ kindOfDay, places, most }) {
  if (kindOfDay !== "weekday") return "“Arrive by” works from Monday to Thursday so far.";
  return places > most ? "“Arrive by” works with up to " + most + " places so far." : "";
}
// ON TRIAL (leaveby): a line on the card, read from the trips of the tapped tile (tripsAt in regionmap.js), so it needs no search.
const HOUR = 3600, DAY = 86400;
const clockText = (seconds) => { const minutes = ((Math.floor(seconds / 60) % 1440) + 1440) % 1440; return Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0"); };
// The latest second of leaving that is there by "until", both in the page's time from midnight of the day; -Infinity without one within 24 hours, NaN when that lies on
// the day before and is not known. trips: [leaving, arriving, ...]. isLikeBefore: the day before has the same timetable (Mon to Thu), so its evening is known.
export function latestLeaving({ trips, directWalk }, until, isLikeBefore) {
  let latest = until - directWalk;
  for (const shift of isLikeBefore ? [0, DAY] : [0]) for (let at = 0; at < trips.length; at += 2) if (trips[at + 1] - shift <= until && trips[at] - shift > latest) latest = trips[at] - shift;
  if (latest < 0 && !isLikeBefore) return NaN;
  return latest < until - DAY ? -Infinity : latest;
}
// places: [{ name, trips, directWalk, start, end }], start and end: hours that the clocks there are ahead of the page's; by: the hour of being there, by the clock there.
export function leaveByLine(places, by, kindOfDay, dayName) {
  const isLikeBefore = kindOfDay === "weekday", all = places.map((place) => ({ place, leaves: latestLeaving(place, (by - place.end) * HOUR, isLikeBefore) })), isAlone = places.length === 1;
  const when = (isAlone ? "There by " : "All there by ") + (isLikeBefore ? by + ":00 (" + dayName + ")" : dayName + " " + by + ":00") + ": ", never = all.find(({ leaves }) => leaves === -Infinity), before = all.filter(({ leaves }) => leaves !== leaves);
  if (never) return when + "not within 24 hours" + (isAlone ? "" : " for " + never.place.name);
  if (before.length) return when + (isAlone ? "leave the day before" : before.map(({ place }) => place.name).join(", ") + (before.length > 1 ? " have" : " has") + " to leave the day before");
  const { place, leaves } = all.reduce((first, other) => (other.leaves < first.leaves ? other : first)), local = leaves + place.start * HOUR;
  return when + "leave by " + clockText(local) + (local < 0 ? " the day before" : "") + " at the latest" + (isAlone ? "" : " (first: " + place.name + (new Set(places.map((one) => one.start)).size > 1 ? ", clock there" : "") + ")");
}
