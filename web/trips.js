// What the single trips of one tile say beyond their average (the last trip, the rhythm): sentences for the card. Loaded when a card needs it.
// trips: [leaving, arriving, leaving, arriving, ...], door to door, in seconds of the chosen day by the page's clock (Central European Time), every one
// worth taking: each arrives before every later one. shift: hours that the clock there is ahead of the page's, at the start and at the end of the trip.
const NOON = 43200, MIDNIGHT = 86400, NIGHT_END = MIDNIGHT + 4 * 3600, GAP_WORTH_SECONDS = 2 * 3600;
export const clockText = (seconds, shift = 0) => { const minutes = (Math.floor(seconds / 60) + 60 * shift + 2880) % 1440; return Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0"); };

export const leavesInTheEvening = (flat) => flat.some((leaves, at) => at % 2 === 0 && leaves >= NOON && leaves < MIDNIGHT);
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
  if (places.some(({ trips }) => !leavesInTheEvening(trips))) return "";
  const lasts = places.map((place) => ({ place, last: lastTripOf(place.trips, direction, isLikeTomorrow) })).filter(({ last }) => last); if (!lasts.length) return "";
  const { place, last } = lasts.reduce((one, other) => (other.last.leaves < one.last.leaves ? other : one));
  if (last.isLate) return "Last trip after midnight.";
  const start = "Last trip " + clockText(last.leaves, place.start); if (isSeveral) return start + (direction === "from" ? " from " : " to ") + place.name + ".";
  return start + ". After that you arrive at " + clockText(last.next, place.end) + " at the earliest.";
}

// The rhythm of a connection: the departures between 6:00 and 20:00 laid over each other, hour by hour and two hours by two hours, as astronomers fold the light of a star.
// A minute counts when a trip leaves within one minute of it in at least nine of ten rounds; the earlier minute is named, so that nobody comes too late.
const RHYTHM_FROM = 6 * 60, RHYTHM_TO = 20 * 60, FEWEST_FOR_RHYTHM = 4, SHARE_OF_ROUNDS = 0.9;
export function rhythmOf(leaving) {
  const during = leaving.filter((minute) => minute >= RHYTHM_FROM && minute < RHYTHM_TO); if (during.length < FEWEST_FOR_RHYTHM) return { count: during.length };
  for (const period of [60, 120]) {
    const rounds = (RHYTHM_TO - RHYTHM_FROM) / period, kept = [], covered = new Set(), hits = [], said = []; let isWhole = true;
    for (let phase = 0; phase < period; phase++) {
      const near = during.filter((minute) => { const off = (minute - RHYTHM_FROM - phase + period) % period; return Math.min(off, period - off) <= 1; }), rows = new Set(near.map((minute) => Math.floor((minute - RHYTHM_FROM - phase + 1 + period) / period)));
      hits.push({ phase, near, exact: near.filter((minute) => (minute - RHYTHM_FROM) % period === phase).length, rows: rows.size, safe: near.some((minute) => (minute - RHYTHM_FROM + 1) % period === phase) ? phase - 1 : phase });
    }
    hits.sort((first, second) => second.rows - first.rows || second.exact - first.exact);
    for (const { phase, near, rows, safe } of hits) if (rows >= SHARE_OF_ROUNDS * rounds && !kept.some((other) => Math.min((phase - other + period) % period, (other - phase + period) % period) <= 2)) { kept.push(phase); said.push(safe); isWhole = isWhole && rows >= rounds; near.forEach((minute) => covered.add(minute)); }
    if (kept.length) return { count: during.length, period, kept: said.map((phase) => (phase + period) % period).sort((first, second) => first - second), isWhole, others: during.length - covered.size };
  }
  return { count: during.length };
}
// place: { name, trips, directWalk, start }; from: whom one leaves, "Köln" or "here". Trips that take longer than walking all the way do not count. Minutes are only
// named when most trips of the whole day leave at them; else how many trips there are.
export function rhythmLine(place, from) {
  const leaving = []; for (let at = 0; at < place.trips.length; at += 2) if (place.trips[at + 1] - place.trips[at] < place.directWalk) leaving.push(Math.floor(place.trips[at] / 60) + 60 * place.start);
  const all = leaving.length, { count, period, kept, isWhole, others } = rhythmOf(leaving), two = (minute) => ":" + String(minute % 60).padStart(2, "0"), many = (list) => (list.length > 1 ? list.slice(0, -1).join(", ") + " and " + list[list.length - 1] : list[0]), time = "6:00 to 20:00";
  if (!all) return "";
  if (!kept || count - others <= all / 2) return all === 1 ? "One trip a day." : (all < 10 ? all : "About " + all) + " trips a day" + (all < FEWEST_FOR_RHYTHM ? "." : ", no fixed rhythm.");
  if (period === 60 && kept.length > 4) return "Leave " + from + " about every " + Math.round((RHYTHM_TO - RHYTHM_FROM) / count) + " min, " + time + ".";
  const first = [0, 120].flatMap((more) => kept.map((minute) => minute + RHYTHM_FROM + more)).map((minute) => Math.floor(minute / 60) + two(minute));
  return "Leave " + from + " " + (isWhole ? "" : "almost ") + (period === 60 ? "every hour at " + many(kept.map(two)) : (kept.length > 1 ? "at the same minutes every two hours: " : "every two hours: ") + first.join(", ") + ", …") + ", " + time + (others >= 3 ? "; " + others + " other trips" : "") + ".";
}
