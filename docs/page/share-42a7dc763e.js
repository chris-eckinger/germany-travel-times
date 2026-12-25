// ON TRIAL (share): "Who shares the ride?" Everybody travels to the chosen spot on their own, but who comes through the same station in time for the same
// train has met already. Idea: ideas/living-navigation.md, 19, and ideas/fair-division.md, 37.
// Read from the times that the map has: from every place to a station, and from there to the spot (one more search, aside.js). At a station the last
// ride that still arrives in time is common to all who can catch it. So a common way ends at the spot and begins at the station where the last of
// them joins. Way back ("to the places"): the same with the clock turned round, so one sum serves both; the engine keeps the times that way already.
import { downloadJson } from "./data-42a7dc763e.js?v=42a7dc763e";

export const CHANGE_BITS = 7;
const CHANGE_MASK = 127, CHANGE_LIMIT = 123, CHANGE_SECONDS = 15;                             // CHANGE_UNIT_... in engine.c
const MOST_HUBS = 400, LEAST_TRAINS = 8 * Math.log2(21), DETOUR = 1.5, DETOUR_KILOMETRES = 40, NEAR_KILOMETRES = 2, RIDES_TRIED = 6;
export const SAME_SECONDS = 60;
export const EARLIER_AT_MOST = 30 * 60, WORTH_SECONDS = 20 * 60, JOIN_WORTH_SECONDS = 60 * 60, JOIN_GAIN_SECONDS = 30 * 60, SMALL_LOSS_SECONDS = 5 * 60, NEARLY_SECONDS = 15 * 60;

// ---- the stations where people can meet: train stations with 20 trains a weekday and more
let loading = null;
// offsetOf: the name of a stations file -> the number its first station has in the page, or undefined when it is not in use
export function loadHubs(offsetOf) {
  return (loading = loading || (async () => {
    const names = ["trainstations.json", ...(await downloadJson("trainstations.json")).others], hubs = [];
    // Those of a set or of one country may be missing: then its stations are.
    const add = async (name) => {
      const [rows, stops] = await Promise.all([downloadJson(name), downloadJson(name.replace("trainstations", "trainstops"))]), trains = atob(rows.trains), of = atob(stops.of), titles = rows.names.split("\n"), offsets = stops.files.map(offsetOf); let station = 0;
      for (let row = 0; row < titles.length; row++) { station += stops.stations[row]; const offset = offsets[of.charCodeAt(row)], mark = trains.charCodeAt(row); if (offset !== undefined && mark >= LEAST_TRAINS) hubs.push({ station: offset + station, name: titles[row], latitude: rows.latitudes[row] / 1e4, longitude: rows.longitudes[row] / 1e4, trains: mark }); }
    };
    await Promise.all(names.map((name, at) => (at ? add(name).catch(() => {}) : add(name))));
    return hubs;
  })().catch((error) => { loading = null; throw error; }));
}
const kilometres = (one, other) => Math.hypot((one.latitude - other.latitude) * 111.2, (one.longitude - other.longitude) * 111.2 * Math.cos((one.latitude + other.latitude) * Math.PI / 360));
export const isNearSpot = (place, spot) => kilometres(place, spot) < NEAR_KILOMETRES;
// Those that lie roughly on the way of two people at least, the ones with the most trains.
export function hubsBetween(hubs, places, spot, most = MOST_HUBS) {
  const reach = places.map((place) => DETOUR * kilometres(place, spot) + DETOUR_KILOMETRES);
  return hubs.filter((hub) => { const rest = kilometres(hub, spot); let count = 0; places.forEach((place, at) => { if (kilometres(place, hub) + rest <= reach[at]) count++; }); return count > 1; }).sort((one, other) => other.trains - one.trains).slice(0, most);
}

// ---- the sum
// Pairs as the engine keeps them: at, the time at the station with the time for a change taken off, and end, the time at the place's or the spot's door. For a way
// towards the station both are counted backwards (negative), so that in either direction a smaller end is better and two ways fit together when at + at >= 0.
export const seatOf = (packed) => (CHANGE_LIMIT - (packed & CHANGE_MASK)) * CHANGE_SECONDS;                             // that time for a change, which nobody needs who stays in the train
// The best end for this person who shares the ride (at, seat, end) of the spot from this station on; Infinity: does not catch it. direct: [end at home, end at the spot]
function endWith(pairs, ride, direct) {
  let best = Infinity;
  for (let one = 0; one < pairs.length; one += 2) {
    const at = pairs[one], packed = pairs[one + 1], end = packed >> CHANGE_BITS; if (end >= best || at + ride.at + seatOf(packed) + ride.seat < 0) continue;
    // Too short for a change: then only for somebody who sits in this train already, which shows in a trip of their own just as good.
    if (at + ride.at >= 0 || direct.some(([home, spot]) => home <= end && spot <= ride.end)) best = end;
  }
  return best;
}
// All rides of the last hours from the stations on the way: { hub, seconds, lost }, lost: what each person loses by it against their own best way. For the trials "share" and "company".
// atOnce: which of them have time for the change, so do not have to sit in the train already. onFoot (company): per person station -> seconds, the stations near home, where nobody has to arrive by train first.
// direct: per person their own trips as [end at home, end at the spot]; own: the best end at home; last: the limit, counted like the ends. A person without a trip loses Infinity.
export const bestEnds = (direct, last) => direct.map((trips) => trips.reduce((best, [home, spot]) => (spot <= last && home < best ? home : best), Infinity));
export function lastRides(spotPairs, last) {
  const rides = []; for (let one = 0; one < spotPairs.length; one += 2) { const end = spotPairs[one + 1] >> CHANGE_BITS; if (end <= last) rides.push({ at: spotPairs[one], seat: seatOf(spotPairs[one + 1]), end }); }
  return rides.sort((one, other) => other.at - one.at).slice(0, RIDES_TRIED);
}
export function* commonRides({ direct, own, tables, spotTable, hubs, last, onFoot = null }) {
  for (const hub of hubs) {
    const spotPairs = spotTable.get(hub.station), theirs = tables.map((table) => table.get(hub.station)); if (!spotPairs || !spotPairs.length) continue;
    for (const ride of lastRides(spotPairs, last)) {
      const atOnce = onFoot && theirs.map((pairs, at) => Math.min(pairs && pairs.length ? endWith(pairs, ride, []) : Infinity, (onFoot[at].get(hub.station) ?? Infinity) - ride.at - ride.seat) - own[at] <= SAME_SECONDS);
      yield { hub, ride, atOnce, seconds: ride.end - ride.at - ride.seat, lost: theirs.map((pairs, at) => (atOnce && atOnce[at] ? 0 : pairs && pairs.length && own[at] < Infinity ? endWith(pairs, ride, direct[at]) - own[at] : Infinity)) };
    }
  }
}
// people: [{ name, trips }] trips as tripsAt gives them. tables: for each of them station -> pairs. spotTable: the same for the spot. limit: seconds of the day,
// the arrival (isTowards) or the start of the way back. Answers { count, all, seconds, hub, who } of the longest common way without anybody losing time, and join: all of
// them from one station on, with at most EARLIER_AT_MOST lost by anyone: { seconds, hub, lost, who }. null: somebody has no trip then.
export function commonWay({ people, tables, spotTable, hubs, limit, isTowards }) {
  const last = isTowards ? limit : -limit;
  const direct = people.map(({ trips }) => trips.map(([leaves, arrives]) => (isTowards ? [-leaves, arrives] : [arrives, -leaves])));
  const own = bestEnds(direct, last); if (own.some((end) => end === Infinity)) return null;
  const sharedOnes = [], joinOnes = [];
  for (const { hub, seconds, lost } of commonRides({ direct, own, tables, spotTable, hubs, last })) {
    const who = people.filter((person, at) => lost[at] <= SAME_SECONDS), most = Math.max(...lost);
    if (who.length > 1) sharedOnes.push({ worth: (who.length - 1) * seconds,  count: who.length, all: people.length, seconds, hub, who: who.map(({ name }) => name) });
    if (most <= EARLIER_AT_MOST) joinOnes.push({ worth: seconds - most,  seconds, all: people.length, hub, lost: Math.max(0, most), who: people[lost.indexOf(most)].name });
  }
  // The longest common way; where another station gives nearly as much to as many, the one with more trains: people meet at Frankfurt Hbf, not two stops before it.
  const bestOf = (ones) => ones.reduce((first, one) => (first && first.worth >= one.worth ? first : one), null), shared = bestOf(sharedOnes);
  const isAsGood = (one) => one.count === shared.count && one.seconds >= shared.seconds - NEARLY_SECONDS;
  return { shared: shared && sharedOnes.reduce((first, one) => (isAsGood(one) && one.hub.trains > first.hub.trains ? one : first), shared), join: bestOf(joinOnes) };
}
const lengthText = (seconds) => { const minutes = Math.round(seconds / 60), hours = Math.floor(minutes / 60); return hours ? hours + "\u00a0h" + (minutes % 60 ? "\u00a0" + String(minutes % 60).padStart(2, "0") : "") : minutes + "\u00a0min"; };
const NUMBERS = ["", "", "Two", "Three", "Four", "Five", "Six"], listed = (names) => names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
const hubName = ({ name }) => name.replace(/^[^\p{L}]+/u, "").replace(/,? (Hauptbahnhof|Hbf)\b.*$/, " Hbf").replace(/\.$/, "");
const allOf = (all, isStart) => (all === 2 ? "both of you" : "all " + all + " of you").replace(/^./, (letter) => (isStart ? letter.toUpperCase() : letter));
// One or two sentences: the common way that costs nobody anything, and one for all of them that costs somebody up to half an hour.
export function shareText({ shared, join }, isTowards) {
  const isWorth = shared && shared.seconds >= WORTH_SECONDS, isAll = isWorth && shared.count === shared.all;
  const isJoinWorth = join && join.lost > SAME_SECONDS && join.seconds >= JOIN_WORTH_SECONDS && !(isAll && join.seconds < shared.seconds + JOIN_GAIN_SECONDS);
  const way = (one) => (isTowards ? "the last " : "the first ") + lengthText(one.seconds) + (isTowards ? ", from " : ", to ") + hubName(one.hub), price = join && join.who + (isTowards ? " leaves " : " is home ") + lengthText(join.lost) + (isTowards ? " earlier" : " later");
  // A few minutes for one of them, and all have the same: then that is the answer.
  if (isJoinWorth && join.lost <= SMALL_LOSS_SECONDS && (!isWorth || join.seconds >= 0.8 * shared.seconds)) return allOf(join.all, true) + " can share " + way(join) + ", if " + price + ".";
  const first = isWorth ? (isAll ? allOf(shared.all, true) : NUMBERS[shared.count] + " of you (" + listed(shared.who) + ")") + " share " + way(shared) + "." : "";
  return (first + (isJoinWorth ? (first ? " Or " + allOf(join.all) : allOf(join.all, true)) + " could share " + way(join) + ", if " + price + "." : "")) || "Nobody shares more than " + WORTH_SECONDS / 60 + " min of the way.";
}
