// Trial "overnight": until when one has to leave to arrive the same day. trips: the quickest trips of the day at one tile, five numbers each (tileworker.js, endWalks):
// the seconds of the day from and to which it is the quickest, its walk, when it sets out and when it arrives.
const HOUR = 3600, MORNING = 6 * HOUR, DAY = 24 * HOUR, LATEST = DAY + 2 * HOUR, NEXT_MORNING = DAY + 4 * HOUR;      // there by 2:00 is still the same night; there from 4:00 on is the next morning

// { leave: the second of the day of the last trip that gets there the same day, seconds: how long it takes on average before that, arrive: when the next one gets there }.
// null: there is no such border (it goes on all night, nothing gets there the same day, or one can walk it).
// The trips run on Central European Time; leaveAhead and arriveAhead: how many hours the clocks at the start and at the goal are ahead of it. leave is on the clock of the start, arrive on that of the goal.
export function lastSameDay(trips, onFoot, leaveAhead = 0, arriveAhead = 0) {
  if (!trips || onFoot < 5 * HOUR) return null;
  const list = []; for (let at = 0; at < trips.length; at += 5) if (trips[at + 1] + HOUR * leaveAhead >= MORNING) list.push({ from: Math.max(trips[at], MORNING - HOUR * leaveAhead), last: trips[at + 1], leave: trips[at + 3] + HOUR * leaveAhead, arrive: trips[at + 4] + HOUR * arriveAhead });
  list.sort((one, other) => one.from - other.from);
  const at = list.findLastIndex((one) => one.arrive <= LATEST), next = list[at + 1]; if (at < 0 || !next || next.arrive < NEXT_MORNING) return null;
  let all = 0, sum = 0; for (const one of list.slice(0, at + 1)) { const length = one.last - one.from; all += length; sum += length * (one.arrive - HOUR * arriveAhead - (one.from + one.last) / 2); }
  return all > 0 ? { leave: list[at].leave, seconds: sum / all, arrive: next.arrive } : null;
}

export const clock = (seconds) => { const whole = 15 * Math.floor(seconds / 60 / 15); return Math.floor(whole / 60) % 24 + ":" + String(whole % 60).padStart(2, "0"); };      // rounded down to a quarter of an hour: a little early never misses it
const LATE = 20 * HOUR;                                                 // from then on everybody expects it
export function overnightWords(found, timeText) {
  if (!found || found.leave > LATE) return "";
  const minutes = found.seconds / 60, next = found.arrive < DAY + 12 * HOUR ? "next morning" : "next day";
  return "about " + timeText(minutes < 180 ? 5 * Math.round(minutes / 5) : 10 * Math.round(minutes / 10)).replace(" h 00", " h") + " if you leave by " + clock(found.leave) + ". Later you arrive the " + next;
}
