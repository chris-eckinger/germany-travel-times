// Trial "goodfor": what a trip is good for. trips: the quickest trips of the day in one direction (as in overnight.js); the other direction is taken to run alike, which
// timetables mostly do. checks/site/goodfor_check.js compares with the real ways back.
// The evening is asked for an hour more than the 3 h it should leave: the last bus out of a city to a village often runs later than the last one back.
const HOUR = 3600, STAY_EVENING = 4 * HOUR, STAY_LONG = 6 * HOUR, STAY_SHORT = 4.5 * HOUR;

// The time left there in seconds when leaving from first on and home by last (seconds of the day): there with the first trip, back as late as the last trip that still arrives in time.
function stayBetween(trips, onFoot, first, last) {
  let there = first + onFoot, back = last - onFoot;
  for (let at = 0; at < trips.length; at += 5) { const leave = trips[at + 3], arrive = trips[at + 4]; if (leave >= first && arrive < there) there = arrive; if (arrive <= last && leave > back) back = leave; }
  return back - there;
}
// ahead: how many hours the clock at the start is ahead of the trips. Returns { kind: "evening" | "day" | "short" | "night", stay: seconds left there by day }.
export function goodFor(trips, onFoot, ahead = 0) {
  const at = (hour) => (hour - ahead) * HOUR, stay = stayBetween(trips, onFoot, at(8), at(22));
  if (stayBetween(trips, onFoot, at(17), at(24)) >= STAY_EVENING) return { kind: "evening", stay };
  return { kind: stay >= STAY_LONG ? "day" : stay >= STAY_SHORT ? "short" : "night", stay };
}
export function goodForWords({ kind, stay }) {
  const left = Math.floor(stay / HOUR + 0.25) + " h there between 8:00 and 22:00";
  return { evening: "Near enough for an evening", day: "Good for a day out: about " + left, short: "A long day out: only about " + left, night: "Better stay the night" }[kind];
}
