// A plain earliest-arrival search, written separately from the engine and sharing no code with it.
// It answers one question at a time: leaving at one moment, when does one arrive at the earliest?
// The checks use it to confirm what the engine's profiles say.
const NEVER = 0x3fffffff, DAY_SECONDS = 86400, CHANGE_SLACK_SECONDS = 120;

// Lists every hop of the 48-hour window in the order of departure (TECHNICAL-NOTES 3.4):
// yesterday's hops leaving at 24:00 or later (moved back a day), today's hops leaving before 48:00,
// tomorrow's hops leaving before 24:00 (moved on a day). days = [yesterday, today, tomorrow], each with the streams of prep.
export function buildPlainTimetable(days, stations) {
  const windows = [[DAY_SECONDS, Infinity, -DAY_SECONDS], [0, 2 * DAY_SECONDS, 0], [0, DAY_SECONDS, DAY_SECONDS]];
  const tripBase = [0, days[0].trip_hops.length, days[0].trip_hops.length + days[1].trip_hops.length];
  const tripTotal = tripBase[2] + days[2].trip_hops.length;

  // Walks through one day's trips and calls visit for every hop inside the day's window.
  function forEachHop(dayIndex, visit) {
    const day = days[dayIndex], [earliest, limit, shift] = windows[dayIndex];
    let hop = 0, mismatch = 0;
    // rides and dwells of 65,535 seconds or more are stored as 65535 with the true value in a separate list (prep/README.md)
    const longRides = new Map(), longDwells = new Map();
    if (day.long_ride_hop) day.long_ride_hop.forEach((longHop, index) => longRides.set(longHop, day.long_ride_seconds[index]));
    if (day.long_dwell_hop) day.long_dwell_hop.forEach((longHop, index) => longDwells.set(longHop, day.long_dwell_seconds[index]));
    for (let trip = 0; trip < day.trip_hops.length; trip++) {
      let station = day.trip_first_station[trip], clock = day.trip_start_time[trip];
      for (let step = 0; step < day.trip_hops[trip]; step++, hop++) {
        if (step > 0) clock += day.hop_dwell[hop] === 65535 ? longDwells.get(hop) : day.hop_dwell[hop];
        if (day.mismatch_hop && mismatch < day.mismatch_hop.length && day.mismatch_hop[mismatch] === hop) station = day.mismatch_station[mismatch++];
        const nextStation = day.hop_arrival_station[hop], arrivalClock = clock + (day.hop_ride[hop] === 65535 ? longRides.get(hop) : day.hop_ride[hop]);
        if (clock >= earliest && clock < limit) visit(tripBase[dayIndex] + trip, station, nextStation, clock + shift, arrivalClock + shift, day.hop_flags[hop]);
        station = nextStation; clock = arrivalClock;
      }
    }
  }
  // Sort by departure second, keeping the order inside a trip: count the hops of each second, then place them.
  const seconds = 2 * DAY_SECONDS, firstOfSecond = new Int32Array(seconds + 1);
  for (let dayIndex = 0; dayIndex < 3; dayIndex++) forEachHop(dayIndex, (trip, from, to, departure) => { firstOfSecond[departure + 1]++; });
  for (let second = 0; second < seconds; second++) firstOfSecond[second + 1] += firstOfSecond[second];
  const total = firstOfSecond[seconds], nextFree = firstOfSecond.slice(0, seconds);
  const table = { total, tripTotal, stationCount: stations.count, firstOfSecond,
    trip: new Int32Array(total), from: new Int32Array(total), to: new Int32Array(total), departure: new Int32Array(total), arrival: new Int32Array(total), flags: new Uint8Array(total),
    footpath_offsets: stations.footpath_offsets, footpath_targets: stations.footpath_targets, footpath_seconds: stations.footpath_seconds,
    readyAt: new Int32Array(stations.count), onTrip: new Uint8Array(tripTotal) };
  for (let dayIndex = 0; dayIndex < 3; dayIndex++) forEachHop(dayIndex, (trip, from, to, departure, arrival, flags) => {
    const position = nextFree[departure]++;
    table.trip[position] = trip; table.from[position] = from; table.to[position] = to; table.departure[position] = departure; table.arrival[position] = arrival; table.flags[position] = flags;
  });
  return table;
}

// The earliest arrival, or NEVER.
//   starts: list of [station, second at which one stands there, free to board without change slack]
//   ends:   Map of station -> walking seconds from that station to the end
//   The search gives up on anything that would arrive later than latestUseful.
// Rules: boarding and alighting only where the hop allows it; after alighting, 120 seconds before the next boarding at the
// same station, or the footpath seconds plus 120 seconds at a footpath neighbour; staying seated costs nothing.
export function plainEarliestArrival(table, starts, ends, latestUseful) {
  const { readyAt, onTrip, from, to, departure, arrival, flags, trip, footpath_offsets, footpath_targets, footpath_seconds } = table;
  readyAt.fill(NEVER); onTrip.fill(0);
  let firstMoment = NEVER, best = NEVER;
  for (const [station, second] of starts) { if (second < readyAt[station]) readyAt[station] = second; if (second < firstMoment) firstMoment = second; }
  if (firstMoment >= 2 * DAY_SECONDS) return NEVER;
  for (let hop = table.firstOfSecond[Math.max(firstMoment, 0)]; hop < table.total; hop++) {
    const leaves = departure[hop];
    if (leaves >= best || leaves > latestUseful) break;
    if (!onTrip[trip[hop]]) {
      if (!(flags[hop] & 1) || readyAt[from[hop]] > leaves) continue;
      onTrip[trip[hop]] = 1;
    }
    if (!(flags[hop] & 2)) continue;
    const station = to[hop], arrives = arrival[hop], walk = ends.get(station);
    if (walk !== undefined && arrives + walk < best) best = arrives + walk;
    if (arrives + CHANGE_SLACK_SECONDS < readyAt[station]) readyAt[station] = arrives + CHANGE_SLACK_SECONDS;
    for (let footpath = footpath_offsets[station]; footpath < footpath_offsets[station + 1]; footpath++) {
      const neighbour = footpath_targets[footpath], ready = arrives + footpath_seconds[footpath] + CHANGE_SLACK_SECONDS;
      if (ready < readyAt[neighbour]) readyAt[neighbour] = ready;
    }
  }
  return best <= latestUseful ? best : NEVER;
}

// A station with its footpath neighbours, as [station, walking seconds] pairs; walking seconds are added to baseSeconds.
export function withFootpathNeighbours(stations, list) {
  const smallest = new Map();
  const offer = (station, seconds) => { if (!smallest.has(station) || seconds < smallest.get(station)) smallest.set(station, seconds); };
  for (const [station, seconds] of list) {
    offer(station, seconds);
    for (let footpath = stations.footpath_offsets[station]; footpath < stations.footpath_offsets[station + 1]; footpath++)
      offer(stations.footpath_targets[footpath], seconds + stations.footpath_seconds[footpath]);
  }
  return smallest;
}
