// ON TRIAL (company): "How many travel together?" For a group of five and more: how many of them can spend half an hour or more of the way with others of the group.
// Idea: ideas/medical-imaging.md, 5h. The rides and who catches them come from share.js; here they are only counted, per person instead of for the largest common way.
// Everybody arrives in time (or leaves at the hour) on their own best way and loses at most a minute by it. No verdict on the spot: the farther away, the more is shared.
import { bestEnds, commonRides, lastRides, seatOf, CHANGE_BITS, SAME_SECONDS } from "./share-42a7dc763e.js?v=42a7dc763e";

export const LEAST_PEOPLE = 5, TOGETHER_SECONDS = 30 * 60, HUBS = 1500, LONGEST_STOP = 15 * 60;                                          // HUBS: the most stations looked at
// The trips of one person as [end at home, end at the spot], both counted as in share.js, from their times at the stations near the spot. spot: { stations, seconds }, the walks there; onFoot: seconds all the way.
export function waysOver(table, spot, onFoot, last) {
  const ways = onFoot < 86400 ? [[onFoot - last, last]] : [];
  spot.stations.forEach((station, at) => { const pairs = table.get(station) || []; for (let one = 0; one < pairs.length; one += 2) ways.push([pairs[one + 1] >> CHANGE_BITS, spot.seconds[at] - pairs[one] - seatOf(pairs[one + 1])]); });
  return ways;
}
// Of a person's times at a station only what the last rides from there can need: with 49 people and 1500 stations the rest would be hundreds of megabytes.
// Both numbers fall along the list, so the first one from behind that leaves time for the change is better than all before it.
export function neededPairs(pairs, spotPairs, last) {
  let low = pairs.length, high = 0;
  for (const ride of lastRides(spotPairs, last)) for (let one = pairs.length - 2; one >= 0; one -= 2) {
    if (pairs[one] + ride.at + seatOf(pairs[one + 1]) + ride.seat < 0) continue;
    low = Math.min(low, one); high = Math.max(high, one + 2); if (pairs[one] + ride.at >= 0) break;
  }
  return low < high ? pairs.slice(low, high) : null;
}
// ways: per person as waysOver gives them; onFoot: per person station -> seconds, the walks from home; spot as in waysOver; the rest as in share.js. Answers { all, together, without }: how many there
// are, travel with others, have no trip then; longest: the longest common way of each, in seconds; own: their best end at home.
export function companyOf({ ways, tables, spotTable, spot, onFoot, hubs, limit, isTowards }) {
  const last = isTowards ? limit : -limit, own = bestEnds(ways, last), longest = new Float64Array(ways.length), ridesAt = new Map(), walks = new Map(spot.stations.map((station, at) => [station, spot.seconds[at]]));
  for (const [station, pairs] of spotTable) if (pairs.length) ridesAt.set(station, lastRides(pairs, last));
  // When each of them comes through a station on a way without loss: the times turned round, as in the pairs (at + the part for the change).
  const passes = tables.map((table, at) => { const found = new Map(); for (const [station, pairs] of table) { const times = []; if (pairs) for (let one = 0; one < pairs.length; one += 2) if ((pairs[one + 1] >> CHANGE_BITS) - own[at] <= SAME_SECONDS) times.push(pairs[one] + seatOf(pairs[one + 1])); if (times.length) found.set(station, times); } return found; });
  // Where one of these arrives who sits in this ride: every later station from where the ride goes on (or the walk begins) to the same end, as { station, time }. Not only the first one: that can
  // belong to another train to the same end. All of them are asked, because a trip of their own that is there even earlier can hide this ride in somebody's times.
  const stopsOf = (some, ride) => {
    const found = [], leaves = ride.at + ride.seat;
    for (const person of some) for (const [station, times] of passes[person]) for (const time of times) {
      if (-time <= leaves || found.some((one) => one.station === station && one.time === time)) continue;
      if (walks.get(station) - time === ride.end || (ridesAt.get(station) || []).some(({ at, seat, end }) => end === ride.end && at + seat + time >= 0 && at + seat + time <= LONGEST_STOP)) found.push({ station, time });
    }
    return found;
  };
  const isAt = (person, station, time) => (passes[person].get(station) || []).includes(time);
  for (const { hub, ride, atOnce, seconds, lost } of commonRides({ direct: ways, own, tables, spotTable, hubs, last, onFoot })) {
    if (seconds < TOGETHER_SECONDS) continue;
    const people = lost.flatMap((one, at) => (one <= SAME_SECONDS ? [at] : [])); if (people.length < 2 || people.every((at) => longest[at] >= seconds)) continue;
    // Whoever has no time for the change must sit in this very train: then they are at a later stop of it at the same second as those who board here.
    const boarding = people.filter((at) => atOnce[at]), seated = people.filter((at) => !atOnce[at]), together = new Set(boarding.length > 1 ? boarding : []);
    if (boarding.length && seated.length) {
      const common = stopsOf(boarding, ride), stops = common.length ? common : stopsOf(seated, ride);                       // the latter: whoever boards could all be there earlier
      for (const at of seated) if (stops.some(({ station, time }) => isAt(at, station, time))) { together.add(at); for (const other of boarding) together.add(other); }
    }
    // Two who sit in it already have come here together too.
    if (seated.length > 1) for (const one of seated) for (const time of passes[one].get(hub.station) || []) {
      const same = seated.filter((other) => isAt(other, hub.station, time)); if (same.length < 2 || same.every((at) => together.has(at))) continue;
      for (const next of stopsOf(same, ride)) { const still = same.filter((other) => isAt(other, next.station, next.time)); if (still.length > 1) for (const at of still) together.add(at); }
    }
    for (const at of together) if (seconds > longest[at]) longest[at] = seconds;
  }
  return { all: ways.length, together: longest.filter((seconds) => seconds >= TOGETHER_SECONDS).length, without: own.filter((end) => end === Infinity).length, longest, own };
}
export function companyText({ all, together, without }, hour, isTowards) {
  const who = together === all ? "all " + all : (together || "none") + " of " + all, lacking = without ? " " + (without === 1 ? "One has" : without + " have") + (isTowards ? " no trip on the same day." : " no trip then.") : "";
  return (isTowards ? "There by " : "Way back from ") + hour + ":00: " + who + " can travel at least half an hour with others." + lacking + " The farther away, the more travel together.";
}
