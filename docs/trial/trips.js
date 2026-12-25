// What the single trips of one tile say beyond their average (the last trip, the rhythm): sentences for the card. Loaded when a card needs it.
// trips: [leaving, arriving, leaving, arriving, ...], door to door, in seconds of the chosen day by the page's clock (Central European Time), every one
// worth taking: each arrives before every later one. shift: hours that the clock there is ahead of the page's, at the start and at the end of the trip.
const HOUR = 3600, NOON = 12 * HOUR, MIDNIGHT = 24 * HOUR, NIGHT_END = 27 * HOUR, MORNING = 29 * HOUR, GAP_WORTH_SECONDS = 2 * HOUR, SLOWER_SECONDS = 1800, ALL_NIGHT_FROM = 22 * HOUR, ALL_NIGHT_TO = 28 * HOUR;
export const clockText = (seconds, shift = 0) => { const minutes = (Math.floor(seconds / 60) + 60 * shift + 2880) % 1440; return Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0"); };

export const leavesInTheEvening = (flat) => flat.some((leaves, at) => at % 2 === 0 && leaves >= NOON && leaves < MIDNIGHT);
// How long a trip may take and still be of the usual length; NaN without trips. trips: [[leaves, arrives], ...].
export function longestUsual(trips) {
  const ofDay = trips.filter(([leaves]) => leaves >= 6 * HOUR && leaves < 20 * HOUR), lengths = (ofDay.length ? ofDay : trips.filter(([leaves]) => leaves < MIDNIGHT)).map(([leaves, arrives]) => arrives - leaves).sort((one, other) => one - other);
  const usual = lengths[Math.floor((lengths.length - 1) / 2)]; return lengths.length ? Math.max(1.5 * usual, usual + SLOWER_SECONDS) : NaN;
}
// Until when one can leave in the evening. Only trips of about the usual length decide: a trip counts as slow if it takes half as long again as the middle one of the day, and half an
// hour more. The last trip is the one before the longest time without a departure, if that is two hours or more and lies in the night (at least an hour of it between 0:00 and 5:00
// where one leaves); a gap in the afternoon is none. { last: [leaves, arrives], slower: the next slow one after it, or null, countSlower }, { isAllNight }: trips of usual length leave from 22:00 to 4:00, never two hours apart,
// { only }: the one trip of the day,
// { isLate }: trips go on after midnight, but the search does not say until when, or null: nothing certain. isLikeTomorrow: the night after has the same timetable. start, end: how far
// the clocks where one leaves and arrives are ahead of the page's.
export function lastTripOf(flat, direction, isLikeTomorrow, start = 0, end = 0) {
  const trips = []; for (let at = 0; at < flat.length; at += 2) trips.push([flat[at], flat[at + 1]]);
  const longest = longestUsual(trips); if (longest !== longest) return null;
  const today = trips.filter(([leaves]) => leaves >= 0 && leaves < MIDNIGHT), inNight = trips.some(([leaves, arrives]) => leaves >= MIDNIGHT && (direction === "from" ? arrives + end * HOUR : leaves + start * HOUR) < MORNING);
  if (today.length === 1) return inNight ? null : { only: today[0] };
  const isSlow = ([leaves, arrives]) => arrives - leaves > longest;
  let known = trips.filter(([leaves]) => leaves >= NOON), joined = null;
  if (direction === "from") {
    // The search joins all ways of leaving after midnight to one at 24:00: when it arrives is known, when it leaves is not.
    known = known.filter(([leaves]) => leaves < MIDNIGHT); joined = trips.find(([leaves]) => leaves >= MIDNIGHT) || null;
    if (isLikeTomorrow) { joined = null; known = known.concat(today.map(([leaves, arrives]) => [leaves + MIDNIGHT, arrives + MIDNIGHT])); }
    let earliest = Infinity; known = known.reverse().filter(([, arrives]) => arrives < earliest && ((earliest = arrives), true)).reverse();
  }
  const steady = known.filter((trip) => !isSlow(trip)); if (!steady.length) return null;
  // The first trip of usual length after midnight leaves then at the earliest.
  if (joined) {
    if (joined[1] - MIDNIGHT <= longest || joined[1] - steady.at(-1)[1] < GAP_WORTH_SECONDS) return joined[1] + end * HOUR < MORNING ? { isLate: true } : null;
    steady.push([joined[1] - longest, joined[1]]); if (steady.at(-1)[0] < steady.at(-2)[0] + GAP_WORTH_SECONDS) return null;
  }
  let last = null, next = null, most = 0;
  for (let at = 0; at + 1 < steady.length; at++) {
    const gap = steady[at + 1][0] - steady[at][0], ofNight = Math.min(steady[at + 1][0] + start * HOUR, MORNING) - Math.max(steady[at][0] + start * HOUR, MIDNIGHT);
    if (steady[at][0] + start * HOUR < NIGHT_END && ofNight >= HOUR && gap >= GAP_WORTH_SECONDS && gap > most) { most = gap; last = steady[at]; next = steady[at + 1]; }
  }
  if (!last) {
    // All night only where trips are known to leave through the whole night.
    const times = steady.map(([leaves]) => leaves + start * HOUR); if (joined || !(times[0] <= ALL_NIGHT_FROM) || times.at(-1) < ALL_NIGHT_TO) return null;
    return times.every((time, at) => !at || time <= ALL_NIGHT_FROM || times[at - 1] >= ALL_NIGHT_TO || time - times[at - 1] < GAP_WORTH_SECONDS) ? { isAllNight: true } : null;
  }
  if (last[1] + end * HOUR >= MORNING) return null;                               // under way all night: no last trip to get home by
  if (next[0] + start * HOUR < NIGHT_END) return null;                            // one of usual length leaves again before 3:00, a night ferry for example: then none is the last
  // The slow ones that still arrive in the same night, before the next one of usual length does; one that sits the night out somewhere helps nobody.
  const later = known.filter((trip) => isSlow(trip) && trip[0] > last[0] && trip[0] < next[0] && trip[1] < next[1] && trip[1] + end * HOUR < MORNING);
  return { last, slower: later[0] || null, countSlower: later.length };
}
// Whether the last trip hangs on a tight change. careful: the trips of the same day with 15 more minutes for each change, as flat as the others. Nothing to say (null) where one of them
// leaves as late and arrives in the same night, an hour later at most. Else { safer }: the last of them before it that arrives about as early, or null.
const LATER_AT_MOST = HOUR, ALIKE_SECONDS = 60;
export function tightnessOf([leaves, arrives], careful, direction, isLikeTomorrow, end = 0) {
  let trips = []; for (let at = 0; at < careful.length; at += 2) trips.push([careful[at], careful[at + 1]]);
  if (direction === "from") { trips = trips.filter(([from]) => from < MIDNIGHT); if (isLikeTomorrow) trips = trips.concat(trips.filter(([from]) => from >= 0).map(([from, to]) => [from + MIDNIGHT, to + MIDNIGHT])); }
  if (trips.some(([from, to]) => from >= leaves - ALIKE_SECONDS && to <= arrives + LATER_AT_MOST && to + end * HOUR < MORNING)) return null;
  return { safer: trips.filter(([from, to]) => from < leaves && to <= arrives + SLOWER_SECONDS).sort((one, other) => other[0] - one[0])[0] || null };
}
// A safer trip that leaves only a few minutes earlier is simply named instead, without a word on the tight one after it. safer, trip: [leaves, arrives].
const SAFER_ALONE_WITHIN = 600;
export const isSaferAlone = (safer, trip) => Boolean(safer) && trip[0] - safer[0] < SAFER_ALONE_WITHIN && safer[1] - trip[1] <= SLOWER_SECONDS;
// "Last trip 19:38, arrives 20:45. Later only slow ones, the next 20:03, arrives 22:48." or "Later only a slow one: …". start, end: the shifts of the clocks. where: " from Köln" of several places, else "".
// tight: "Last trip 21:32, arrives 0:13, with a tight change. Safer: 20:52, arrives 0:13."
export function lastTripText(found, start, end, where = "", tight = null) {
  if (!found) return ""; if (found.isLate) return "Trips go on after midnight."; if (found.isAllNight) return "Trips all night.";
  const said = ([leaves, arrives], place) => clockText(leaves, start) + place + ", arrives " + clockText(arrives, end) + (leaves + start * HOUR < MIDNIGHT && arrives + end * HOUR >= MORNING ? " next day" : "");
  const hint = tight ? ", with a tight change." + (tight.safer ? " Safer: " + said(tight.safer, "") + "." : "") : "";
  if (tight && isSaferAlone(tight.safer, found.only || found.last)) return (found.only ? "Only trip " : "Last trip ") + said(tight.safer, where) + ".";
  if (found.only) return "Only trip " + said(found.only, where) + (hint || ".");
  if (hint) return "Last trip " + said(found.last, where) + hint;
  return "Last trip " + said(found.last, where) + "." + (found.slower ? (found.countSlower > 1 ? " Later only slow ones, the next " : " Later only a slow one: ") + said(found.slower, "") + "." : "");
}
// places: [{ name, trips, start, end, careful }], careful(): the trips with longer changes, null while they are not there; asked for only where a last trip is named. start and end the shifts of the clocks. Of several places (isSeveral) the one where it is over first is named.
export function lastTripLine(places, isSeveral, direction, isLikeTomorrow) {
  const lasts = places.map((place) => ({ place, found: lastTripOf(place.trips, direction, isLikeTomorrow, place.start, place.end) })); if (lasts.some(({ place, found }) => !found || !found.only && !leavesInTheEvening(place.trips))) return "";
  const leaves = ({ found }) => (found.only || found.last)[0], ending = lasts.filter(({ found }) => found.only || found.last); if (!ending.length) return lastTripText(lasts.find(({ found }) => found.isLate)?.found || lasts[0].found, 0, 0);
  const { place, found } = ending.reduce((one, other) => (leaves(other) < leaves(one) ? other : one));
  const careful = place.careful && place.careful(), tight = careful ? tightnessOf(found.only || found.last, careful, direction, isLikeTomorrow, place.end) : null;
  return lastTripText(found, place.start, place.end, isSeveral ? (direction === "from" ? " from " : " to ") + place.name : "", tight);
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
// place: { name, trips, directWalk, start }; from: whom one leaves, "Köln" or "here". Trips that take longer than walking all the way do not count. Trips of the days before
// and after do not count either. Minutes are only named when most trips of the whole day leave at them; else how many trips there are.
export function rhythmLine(place, from) {
  const leaving = []; for (let at = 0; at < place.trips.length; at += 2) if (place.trips[at] >= 0 && place.trips[at] < MIDNIGHT && place.trips[at + 1] - place.trips[at] < place.directWalk) leaving.push(Math.floor(place.trips[at] / 60) + 60 * place.start);
  const all = leaving.length, { count, period, kept, isWhole, others } = rhythmOf(leaving), two = (minute) => ":" + String(minute % 60).padStart(2, "0"), many = (list) => (list.length > 1 ? list.slice(0, -1).join(", ") + " and " + list[list.length - 1] : list[0]), time = "6:00 to 20:00";
  if (!all) return "";
  if (!kept || count - others <= all / 2) return all === 1 ? "One trip a day." : (all < 10 ? all : "About " + all) + " trips a day" + (all < FEWEST_FOR_RHYTHM ? "." : ", no fixed rhythm.");
  if (period === 60 && kept.length > 4) return "Leave " + from + " about every " + Math.round((RHYTHM_TO - RHYTHM_FROM) / count) + " min, " + time + ".";
  const first = [0, 120].flatMap((more) => kept.map((minute) => minute + RHYTHM_FROM + more)).map((minute) => Math.floor(minute / 60) + two(minute));
  return "Leave " + from + " " + (isWhole ? "" : "almost ") + (period === 60 ? "every hour at " + many(kept.map(two)) : (kept.length > 1 ? "at the same minutes every two hours: " : "every two hours: ") + first.join(", ") + ", …") + ", " + time + (others >= 3 ? "; " + others + " other trips" : "") + ".";
}
