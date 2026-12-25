// Trial "overnight": until when one has to leave to arrive the same day. trips: the quickest trips of the day at one tile, five numbers each (tileworker.js, endWalks):
// the seconds of the day from and to which it is the quickest, its walk, when it sets out and when it arrives.
const HOUR = 3600, MORNING = 6 * HOUR, DAY = 24 * HOUR, LATEST = DAY + 2 * HOUR, NEXT_MORNING = DAY + 4 * HOUR;      // there by 2:00 is still the same night; there from 4:00 on is the next morning

const USUAL = 1.25, TOO_LONG = 1.5, NIGHT_END = DAY + 4 * HOUR;

// The last trip that gets there the same day: { leave, arrive, next } (next: when the one after it is there), seconds of the day; leave on the clock of the start, arrive and next on that of the goal.
// null: there is no such border. People get home by this, so it is null too when a later trip of about the usual length leaves before 4:00, or may do so, and when the last one itself is a makeshift (mostly walking).
// The trips run on Central European Time; leaveAhead and arriveAhead: how many hours the clocks at the start and at the goal are ahead of it. isFrom: the search joins all departures after midnight to one at 24:00.
export function lastSameDay(trips, onFoot, leaveAhead = 0, arriveAhead = 0, isFrom = true) {
  if (!trips || onFoot < 5 * HOUR) return null;
  const list = []; for (let at = 0; at < trips.length; at += 5) list.push({ leave: trips[at + 3], arrive: trips[at + 4], length: trips[at + 4] - trips[at + 3] });
  list.sort((one, other) => one.arrive - other.arrive || one.leave - other.leave);
  const byDay = [...new Map(list.filter(({ leave }) => leave + HOUR * leaveAhead >= MORNING && leave < 20 * HOUR).map((one) => [one.arrive, one.length])).values()].sort((one, other) => one - other); if (!byDay.length) return null;
  const usual = byDay[byDay.length >> 1], at = list.findLastIndex((one) => one.arrive + HOUR * arriveAhead <= LATEST), last = list[at], later = list.slice(at + 1);
  if (!last || last.leave + HOUR * leaveAhead < MORNING || last.length > TOO_LONG * usual || !later.length || later[0].arrive + HOUR * arriveAhead < NEXT_MORNING) return null;
  if (later.some((one) => (isFrom && one.leave >= DAY ? one.arrive - USUAL * usual < NIGHT_END : one.leave < NIGHT_END && one.length <= USUAL * usual))) return null;
  return { leave: last.leave + HOUR * leaveAhead, arrive: last.arrive + HOUR * arriveAhead, next: later[0].arrive + HOUR * arriveAhead };
}

const minute = (whole) => Math.floor(whole / 60) % 24 + ":" + String(whole % 60).padStart(2, "0");
export const leaveClock = (seconds) => minute(Math.floor(seconds / 60)), arriveClock = (seconds) => minute(Math.ceil(seconds / 60));      // never later than it leaves, never earlier than it is there
const LATE = 20 * HOUR;                                                 // from then on everybody expects it
export function overnightWords(found) {
  if (!found || found.leave > LATE) return "";
  return "there the same day only if you leave by " + leaveClock(found.leave) + " (arrives " + arriveClock(found.arrive) + "). After that not before " + arriveClock(found.next) + (found.next < DAY + 12 * HOUR ? "" : " the next day");
}
