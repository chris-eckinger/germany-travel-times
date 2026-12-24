// What the single trips of one tile say beyond their average (trials "lasttrip" and "rhythm"): sentences for the card. Loaded when a card needs it.
// trips: [leaving, arriving, leaving, arriving, ...], door to door, in seconds of the chosen day by the page's clock (Central European Time), every one
// worth taking: each arrives before every later one. shift: hours that the clock there is ahead of the page's, at the start and at the end of the trip.
const NOON = 43200, MIDNIGHT = 86400, NIGHT_END = MIDNIGHT + 4 * 3600, GAP_WORTH_SECONDS = 2 * 3600;
export const clockText = (seconds, shift = 0) => { const minutes = (Math.floor(seconds / 60) + 60 * shift + 2880) % 1440; return Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0"); };

// The last trip of the evening: the one before the longest gap of the night, if that costs two hours or more. { leaves, next } (next: when the one after
// arrives), { isLate }: trips go on after midnight, but the search does not hold them, or null. isLikeTomorrow: the night after has the same timetable.
export function lastTripOf(flat, direction, isLikeTomorrow) {
  const trips = []; for (let at = 0; at < flat.length; at += 2) trips.push([flat[at], flat[at + 1]]);
  let known = trips.filter(([leaves]) => leaves >= NOON);
  if (direction === "from") {
    // The search joins all ways of leaving after midnight to one at 24:00.
    known = known.filter(([leaves]) => leaves < MIDNIGHT); const next = trips.find(([leaves]) => leaves >= MIDNIGHT);
    if (isLikeTomorrow) known = known.concat(trips.filter(([leaves]) => leaves < NOON).map(([leaves, arrives]) => [leaves + MIDNIGHT, arrives + MIDNIGHT]));
    else if (next && next[1] < NIGHT_END) return { isLate: true, leaves: NIGHT_END }; else if (next) known.push(next);
    let earliest = Infinity; known = known.reverse().filter(([, arrives]) => arrives < earliest && ((earliest = arrives), true)).reverse();
  }
  let last = null;
  for (let trip = 0; trip + 1 < known.length && known[trip][0] < NIGHT_END; trip++) { const gap = known[trip + 1][1] - known[trip][1]; if (gap >= GAP_WORTH_SECONDS && (!last || gap > last.gap)) last = { leaves: known[trip][0], next: known[trip + 1][1], gap }; }
  return last;
}
// places: [{ name, trips, start, end }], start and end the shifts of the clocks. Of several places (isSeveral) the one where it is over first is named.
export function lastTripLine(places, isSeveral, direction, isLikeTomorrow) {
  if (places.some(({ trips }) => !trips.some((leaves, at) => at % 2 === 0 && leaves >= NOON && leaves < MIDNIGHT))) return "";
  const lasts = places.map((place) => ({ place, last: lastTripOf(place.trips, direction, isLikeTomorrow) })).filter(({ last }) => last); if (!lasts.length) return "";
  const { place, last } = lasts.reduce((one, other) => (other.last.leaves < one.last.leaves ? other : one));
  if (last.isLate) return "Last trip after midnight (timetable)";
  return "Last trip " + clockText(last.leaves, place.start) + (isSeveral ? (direction === "from" ? " from " : " to ") + place.name : ", next arrives " + clockText(last.next, place.end)) + " (timetable)";
}
