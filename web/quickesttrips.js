// The quickest trips through a day at one tile, put together from what its stops know. Used for the lines on the card (tileworker.js) and for a line taken out (tracesearch.js).
export const CHANGE_BITS = 7, CHANGE_MASK = 127, CHANGE_LIMIT = 123, CHANGE_SECONDS = 15, DAY_SECONDS = 86400, NEVER = 0x3FFFFFFF;               // CHANGE_UNIT_... in engine.c

// walks: the seconds on foot to each stop; pairsAt(entry): { pairs, from, count }, its pairs as the engine keeps them, two numbers each, beginning at from; limit: seconds on foot all the way.
// Returns { counts, sums, trips }: counts, per stop 24 numbers, the seconds of the hour in which it is the quickest; sums, 24 numbers, the travel seconds of all starting seconds of the hour together.
export function quickestTrips(walks, pairsAt, isFrom, limit) {
  // Each station as its rides in the order of the last moment to set out: until, the moment; arrival, at the other end.
  const takenOff = (packed) => (CHANGE_LIMIT - (packed & CHANGE_MASK)) * CHANGE_SECONDS;
  const rides = walks.map((walk, entry) => {
    const { pairs, from, count } = pairsAt(entry);
    const until = [], arrival = [], leaves = [];          // leaves: the moment to set out of the ride that has this arrival
    for (let at = 0; at < count; at++) { const leave = pairs[from + 2 * at], packed = pairs[from + 2 * at + 1]; until.push(isFrom ? -(packed >> CHANGE_BITS) : leave - walk + takenOff(packed)); arrival.push(isFrom ? -leave - takenOff(packed) + walk : packed >> CHANGE_BITS); }
    if (!isFrom) { until.reverse(); arrival.reverse(); }
    // A later ride may arrive earlier all the same: then that arrival counts.
    if (isFrom) { leaves.push(...until); for (let at = arrival.length - 2; at >= 0; at--) if (arrival[at + 1] < arrival[at]) { arrival[at] = arrival[at + 1]; leaves[at] = leaves[at + 1]; } }
    return { until, arrival, leaves: isFrom ? leaves : until, next: 0 };
  });
  const counts = new Uint16Array(24 * walks.length), sums = new Float64Array(24), trips = [];      // trips: five numbers each, the seconds of the day from and to which it is the quickest, its entry, when it sets out and when it arrives
  for (let second = 0; second < DAY_SECONDS;) {
    const hour = Math.floor(second / 3600); let best = -1, arrival = NEVER, through = -1;
    rides.forEach((ride, entry) => { while (ride.next < ride.until.length && ride.until[ride.next] < second) ride.next++; if (ride.next === ride.until.length) return; const own = ride.arrival[ride.next], until = ride.until[ride.next]; if (own < arrival || (own === arrival && until > through)) { best = entry; arrival = own; through = until; } });
    const last = Math.min(best >= 0 ? through : NEVER, 3600 * hour + 3599), from = best >= 0 ? Math.max(second, arrival - limit) : last + 1, ridden = Math.max(0, last - from + 1), others = last - second + 1 - ridden;
    if (ridden) { trips.push(from, last, best, rides[best].leaves[rides[best].next], arrival); counts[24 * best + hour] += ridden; sums[hour] += ridden * arrival - ridden * (from + last) / 2; }
    sums[hour] += others * limit; second = last + 1;
  }
  return { counts, sums, trips };
}
