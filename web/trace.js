// What a time on the map is made of, trip by trip (trial "Where does the time go?"). Loaded when somebody asks for it; the search is done by tracesearch.js,
// whose worker is ended after every question, so its memory is free again.
let running = null;
export function stopTracing() { if (running) { running.worker.terminate(); running.reject(new Error("stopped")); running = null; } }
function askWorker(message, onShare) {
  stopTracing();
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("tracesearch.js", import.meta.url), { type: "module" }), end = () => { worker.terminate(); running = null; };
    running = { worker, reject };
    worker.onmessage = ({ data }) => { if (data.share) onShare(data.share); if (!data.trips && !data.error) return; end(); if (data.error) reject(new Error(data.error)); else resolve(data); };
    worker.onerror = (event) => { end(); reject(new Error(event.message || "tracing stopped")); };
    worker.postMessage(message);
  });
}
// The legs of one followed trip in the order of the clock, without the walk at the tile where the following began; null: they do not fit together.
export function clockLegs(rides, { time, arrival }, isFrom) {
  // In the order of the search: ride after ride with the way to it, then the walk at the place.
  const legs = [], add = (kind, length, more = {}) => { if (length > 0) legs.push({ kind, seconds: length, ...more }); }; let now = time;
  for (const { begin, end, walk: way, kind } of rides) { add("walk", way); add("wait", begin - now - way); if (begin - now - way < 0) return null; add("ride", end - begin, { vehicle: kind }); now = end; }
  const rest = arrival - now; if (rest < 0) return null; add("walk", rest);
  return isFrom ? legs.reverse() : legs;
}
// tracing: what regionmap.js hands over (tracingOf). Returns the quickest trips through the day in the order of the clock, times in seconds of the day:
// (onShare is told how much is done, 0 to 1) { trips: [{ from, last, leave, arrive, legs: [{ kind: "walk" | "wait" | "ride", seconds, station, vehicle }] or null }], onFoot, seconds, memoryBytes }.
// from, last: the first and last second of setting out for which it is the quickest within one hour; legs begin when one leaves the door.
export async function traceTrips({ start, direction, stations, seconds, found, entries }, onShare = () => {}) {
  const isFrom = direction === "from", rows = [], questions = [], numbers = new Map(), walkAtPlace = new Map();
  for (let at = 0; at < found.trips.length; at += 5) {
    const [from, last, entry, leave, arrive] = found.trips.slice(at, at + 5), walk = found.walks[entry], one = isFrom ? { station: entries[entry], time: walk - arrive, arrival: -leave } : { station: entries[entry], time: leave + walk, arrival: arrive };
    const name = [one.station, one.time, one.arrival].join(); if (!numbers.has(name)) { numbers.set(name, questions.length); questions.push(one); }
    rows.push({ from, last, leave, arrive, walk, question: numbers.get(name) });
  }
  const answer = await askWorker({ start, direction, stations, seconds, trips: questions }, onShare);
  const trips = rows.map(({ from, last, leave, arrive, walk, question }) => {
    const rides = answer.trips[question]; if (!rides || !rides.length) return { from, last, leave, arrive, legs: null };
    const legs = clockLegs(rides, questions[question], isFrom), first = walk > 0 ? [{ kind: "walk", seconds: walk }] : [];
    return { from, last, leave, arrive, legs: legs && (isFrom ? [...legs, ...first] : [...first, ...legs]) };
  });
  return { trips, onFoot: found.onFoot, seconds: answer.seconds, memoryBytes: answer.memoryBytes };
}
// What the time at the tile becomes without the line most of its trips begin (or end) with (without.js). shares: 24 numbers (sum 1). Returns { before, after: mean seconds, byStop, byStopAfter: the shares of
// starting times with a ride, line, instead: the line then used most, or null }; a line: { kind, share, walk: seconds on foot between the tile and it, stop, next: numbers of the stations, -1 for none }.
export async function traceWithout({ start, direction, stations, seconds, found, entries }, shares, onShare = () => {}) {
  return (await askWorker({ start, direction, stations, seconds, trips: [], without: { entries, walks: found.walks, shares, onFoot: found.onFoot } }, onShare)).without;
}
// The mean over the hours that count. shares: 24 numbers (sum 1). In seconds: { total, before, change, walk, ride, longest, changes, known }; known: the share of starting times that could be followed.
export function timeSpent({ trips, onFoot }, shares) {
  const sum = { total: 0, before: 0, change: 0, walk: 0, ride: 0, longest: 0, changes: 0, known: 0 }; let ridden = 0;
  for (const { from, last, leave, arrive, legs } of trips) {
    const share = shares[Math.floor(from / 3600)] * (last - from + 1) / 3600, middle = (from + last) / 2; if (!share) continue;
    ridden += share; sum.total += share * (arrive - middle); if (!legs) continue;
    const of = (kind) => legs.filter((leg) => leg.kind === kind).map((leg) => leg.seconds), all = (list) => list.reduce((one, other) => one + other, 0), rides = of("ride");
    sum.known += share; sum.before += share * (leave - middle); sum.change += share * all(of("wait")); sum.walk += share * all(of("walk")); sum.ride += share * all(rides); sum.longest += share * Math.max(...rides); sum.changes += share * (rides.length - 1);
  }
  // The other starting times: on foot all the way, or no connection.
  const rest = Math.max(0, 1 - ridden); sum.total += rest * onFoot; if (onFoot < 86400) { sum.walk += rest * onFoot; sum.known += rest; }
  return sum;
}
