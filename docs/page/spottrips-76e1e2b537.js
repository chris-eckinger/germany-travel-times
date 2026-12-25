// The single trips between the tapped spot and every place, for any number of places. One search that has the spot as its place and goes the other way round holds
// the trips of all places at once (listweek.js), so 49 places cost about as much as one. A second step follows these trips through the timetable (tracesearch.js).
// Reached as regionMap.spotTrips; loaded when a card first asks. The map goes first: nothing starts before it is finished, and whatever runs ends at once when another spot is tapped.
//     want({ tile, needs } or null)    needs: any of "there" (the direction of the map), "back", "followed", "carefulThere", "carefulBack" (15 more minutes for each change)
//     allow()                          on mobile data nothing is loaded before this is called; it holds for the spot
//     stateOf(need)                    "asks" (waits for allow), "coming", "here" or "failed"
//     tripsOf(key, need)               { trips: [leaves, arrives, leaves, arrives, ...], directWalk } in seconds of the day, as tripsAt gives them, or null
//     hoursOf(key, need)               24 minutes, or null
//     spentOf(key, shares)             what the time is made of (timeSpent in trace.js), in seconds, or null
//     ridesOf(key, trip)               trip: [leaves, arrives]. The rides of that trip by the clock: [{ kind, from, to, leaves, arrives, walk }], stations by the page's numbers; null: not known
//     sharedRides([{ key, trip }])     who sits in the same vehicle: [{ one, other, kind, from, to, leaves, arrives }], from where the second gets on to where the first gets off
// ONE RULE OVER MIDNIGHT, for both directions: everything that leaves after midnight is joined to one trip at 24:00, whose arrival is known and whose time of leaving is not. So the
// functions of trips.js and cardtimes.js are told "from" for these trips, whichever way they go.
import { readTimes } from "./shorttimes-76e1e2b537.js?v=76e1e2b537";
import { CHANGE_BITS, CHANGE_LIMIT, CHANGE_MASK, CHANGE_SECONDS, DAY_SECONDS } from "./quickesttrips-76e1e2b537.js?v=76e1e2b537";
import { clockLegs, timeSpent } from "./trace-76e1e2b537.js?v=76e1e2b537";

const HOUR = 3600, REST_MILLISECONDS = 20000, MOST_KEPT = 40, OWN_MILLISECONDS = 1000, ORDER = ["there", "back", "followed", "carefulThere", "carefulBack"];
const turned = (direction) => (direction === "from" ? "to" : "from");

export function joinedAtMidnight(trips) {
  const at = trips.findIndex((leaves, index) => index % 2 === 0 && leaves >= DAY_SECONDS);
  return at < 0 ? trips : Int32Array.from([...trips.slice(0, at), DAY_SECONDS, trips[at + 1]]);
}
// One place: its trips from what its stations know, every one worth taking: each arrives before every later one. Each also names the question that follows it. isFromSpot: the search began at the spot's end of the day.
function tripsOfRow({ stations, seconds }, profileOf, isFromSpot) {
  const found = [];
  stations.forEach((station, entry) => {
    const { count, pairs, from } = profileOf(station), walk = seconds[entry];
    for (let at = from; at < from + 2 * count; at += 2) {
      const leave = pairs[at], packed = pairs[at + 1], takenOff = (CHANGE_LIMIT - (packed & CHANGE_MASK)) * CHANGE_SECONDS;
      found.push(isFromSpot ? { leaves: -(packed >> CHANGE_BITS), arrives: walk - leave - takenOff, station, walk } : { leaves: leave - walk + takenOff, arrives: packed >> CHANGE_BITS, station, walk });
    }
  });
  found.sort((one, other) => other.leaves - one.leaves || one.arrives - other.arrives);
  let earliest = Infinity; return found.filter(({ arrives }) => arrives < earliest && ((earliest = arrives), true)).reverse();
}

export function createSpotTrips({ searches, target, newSpot, dropSpot, askAccess, viewOf, mayStart, mayGoOn, isMetered, isLong, startMessage, accessFor, partOf, numberInPart, lateParts, evaluate, tripsAtHand, borrow, onChange }) {
  let wanted = null, borrowed = null, worker = null, workerView = "", running = "", restTimer = 0, graceTimer = 0, turn = 0, tracer = null, isFollowing = false, allowed = -1;
  const known = new Map(), failed = new Set(), spots = new Map(), times = [];         // known: name of a search -> { places: Map key -> { trips, directWalk, hours }, legs }
  const jobOf = (need) => ({ ...wanted.job, direction: need === "back" || need === "carefulBack" ? turned(wanted.job.direction) : wanted.job.direction, changes: need.startsWith("careful") ? "longer" : wanted.job.changes });
  const nameOf = (need) => { const job = jobOf(need); return [wanted.tile, job.direction, viewOf(job), wanted.placesMark].join("/"); };
  const isAtHand = (need) => need === "there" && wanted.places.every(({ key }) => tripsAtHand(key, wanted.tile));
  const isHere = (need) => (need === "followed" ? Boolean(known.get(nameOf(need))?.legs) : known.has(nameOf(need)) || isAtHand(need));
  const asks = () => isMetered() && allowed !== wanted.tile;
  function end() { clearTimeout(restTimer); turn++; if (borrowed) borrowed.stop(); borrowed = null; if (worker) worker.terminate(); if (tracer) tracer.terminate(); worker = tracer = null; isFollowing = false; workerView = running = ""; }
  const rest = () => { clearTimeout(restTimer); if (worker) restTimer = setTimeout(end, REST_MILLISECONDS); };
  function want(next) {
    const places = next ? [...target()].map(([key, job]) => ({ key, job })) : [], placesMark = places.map(({ key }) => key).sort().join("\n");
    const mark = next && places.length ? next.tile + "/" + placesMark : "";
    if (mark === (wanted ? wanted.mark : "") && (!wanted || next.needs.every((need) => wanted.needs.includes(need)) && next.needs.length === wanted.needs.length)) return;
    if (mark !== (wanted ? wanted.mark : "")) {
      if (running) end();
      if (!mark || !wanted || wanted.tile !== next.tile) { for (const spot of spots.values()) dropSpot(spot); spots.clear(); }
      failed.clear(); if (!mark) allowed = -1;
    }
    wanted = mark ? { tile: next.tile, needs: ORDER.filter((need) => next.needs.includes(need)), places, placesMark, mark, job: places[0].job, since: wanted && wanted.mark === mark ? wanted.since : performance.now() } : null; step();
  }
  function step() {
    if (!wanted || !(isFollowing ? mayGoOn() : mayStart())) { if (running) end(); rest(); return; }
    if (running || asks()) return;
    // A short list usually has the trips there from the places' own searches within a second. With twelve places they can wait behind the map's tiles: then the search
    // from the spot is quicker, and what follows the trips needs it anyway.
    const open = wanted.needs.filter((one) => !isHere(one) && !failed.has(one)), waits = open[0] === "there" && !isLong(), need = waits && open[1] === "back" ? "back" : open[0];
    if (!need) { rest(); return; }
    if (need === "there" && waits && performance.now() - wanted.since < OWN_MILLISECONDS) { clearTimeout(graceTimer); graceTimer = setTimeout(step, OWN_MILLISECONDS); return; }
    if (need === "followed" && known.has(nameOf(need))) { follow(); return; }
    search(need);
  }
  // Following the trips keeps one core busy for some seconds and needs no timetable of another day: the search for the other days (listweek.js) goes beside it. Beside a search it waits.
  const leavesRoom = () => !wanted || isFollowing || !running && wanted.needs.every((need) => need.startsWith("careful") || isHere(need) || failed.has(need));
  function fail(need, own) { if (own !== turn) return; end(); failed.add(need); onChange(); step(); }
  async function search(need) {
    const job = jobOf(need), direction = turned(job.direction), view = viewOf(job), name = nameOf(need);
    if (!spots.has(direction)) { const spot = newSpot({ ...job, tile: wanted.tile, direction }); spots.set(direction, spot); askAccess(spot); }
    const spot = spots.get(direction), places = wanted.places.map(({ key }) => searches.get(key)); if (places.some((one) => !one)) return;
    for (const one of places) if (!one.access && !one.isAccessAsked) { one.isAccessAsked = true; askAccess(one); }
    if (!spot.access || places.some((one) => !one.access)) return;                 // step() comes again with each
    clearTimeout(restTimer); const began = performance.now(); running = need; onChange();
    let own = turn;
    // The map's own search worker has these timetables loaded already, if it is still there: no second one beside it.
    const lent = borrow(job, spot.identifier, () => { if (own === turn) { borrowed = null; end(); step(); } });
    if (lent) { if (worker) { end(); running = need; own = turn; } borrowed = lent; } else if (workerView !== view) {
      end(); running = need; own = turn;
      try {
        const message = await startMessage(job); if (own !== turn) return;
        worker = new Worker(new URL("regionsearch-76e1e2b537.js?v=76e1e2b537", import.meta.url), { type: "module" }); workerView = view; worker.postMessage(message);
      } catch (error) { fail(need, own); return; }
    }
    // The stations beside the places, each once, and where each place finds its own among them.
    const numbers = new Map(), rows = places.map((one) => { const { stations, seconds } = accessFor(one); return { position: one.position, isHome: one.isHome, seconds, stations: stations.map((station) => { if (!numbers.has(station)) numbers.set(station, numbers.size); return numbers.get(station); }) }; });
    const byPart = new Map(), pieces = new Array(numbers.size); for (const [station, at] of numbers) { const part = partOf(station); if (!byPart.has(part)) byPart.set(part, []); byPart.get(part).push([numberInPart(station), at]); }
    // The walks from the spot to the stations beside the places: they bound how far a place can be on foot (directwalk.js).
    const { stations, seconds } = accessFor(spot), ownWalks = new Int32Array(numbers.size).fill(-1); stations.forEach((station, at) => { if (numbers.has(station)) ownWalks[numbers.get(station)] = seconds[at]; });
    const receive = async ({ data }) => {
      if (own !== turn) return; if (data.type === "failed") { fail(need, own); return; }
      if (data.identifier !== spot.identifier) return;
      // A region can come a second time with better times: the last one counts.
      if (data.type === "profiles" && data.isFinal) for (const [number, at] of byPart.get(data.region) || []) pieces[at] = { count: data.counts[number], bytes: data.bytes.slice(data.starts[number], data.starts[number + 1]) };
      if (data.type !== "searched" || data.isStopped) return;
      if (pieces.includes(undefined)) { fail(need, own); return; }
      const bytes = new Uint8Array(pieces.reduce((sum, piece) => sum + piece.bytes.length, 0)); let at = 0; for (const piece of pieces) { bytes.set(piece.bytes, at); at += piece.bytes.length; }
      const profile = { stations: pieces.length, numbers: pieces.reduce((sum, { count }) => sum + 2 * (count + (count & 1)), 0), bytes }, { counts, pairs } = readTimes(profile);
      const answer = await evaluate(spot, rows, ownWalks, profile).catch(() => null); if (own !== turn) return; if (!answer) { fail(need, own); return; }
      const starts = []; let from = 0; for (const count of counts) { starts.push(from); from += 2 * (count + (count & 1)); }
      const profileOf = (station) => ({ count: counts[station], pairs, from: starts[station] }), stationAt = [...numbers.keys()], isFromSpot = direction === "from";
      if (known.size >= MOST_KEPT) known.delete(known.keys().next().value);
      known.set(name, { legs: null, places: new Map(places.map((one, row) => { const list = tripsOfRow(rows[row], profileOf, isFromSpot); return [one.key, { list: list.map((trip) => ({ ...trip, station: stationAt[trip.station] })), trips: joinedAtMidnight(Int32Array.from(list.flatMap(({ leaves, arrives }) => [leaves, arrives]))), directWalk: answer.onFoot[row], hours: answer.minutes.subarray(24 * row, 24 * row + 24) }]; })) });
      times.push({ need, seconds: (performance.now() - began) / 1000 }); if (borrowed) borrowed.done(); borrowed = null; running = ""; onChange(); step();
    };
    if (borrowed) borrowed.listen(receive); else { worker.onerror = () => fail(need, own); worker.onmessage = receive; }
    (borrowed || worker).postMessage({ type: "search", identifier: spot.identifier, direction, stations, seconds, firstRegions: [...byPart.keys()], onlyRegions: true, lateRegions: lateParts() });
  }
  // The trips of the day and the first after it, each asked for once, however many places take it.
  async function follow() {
    const name = nameOf("followed"), found = known.get(name), job = jobOf("followed"), direction = turned(job.direction), isFromSpot = direction === "from", began = performance.now();
    const questions = [], numbers = new Map(); end(); const own = turn; running = "followed"; isFollowing = true; onChange();
    for (const { list } of found.places.values()) {
      const until = list.findIndex(({ leaves }) => leaves >= DAY_SECONDS);
      for (const trip of until < 0 ? list : list.slice(0, until + 1)) {
        const { station, walk, leaves, arrives } = trip, one = isFromSpot ? { station, time: walk - arrives, arrival: -leaves } : { station, time: leaves + walk, arrival: arrives }, mark = [one.station, one.time, one.arrival].join();
        if (!numbers.has(mark)) { numbers.set(mark, questions.length); questions.push(one); } trip.question = numbers.get(mark);
      }
    }
    try {
      const { type, ...start } = await startMessage(job); if (own !== turn) return; const spot = spots.get(direction), { stations, seconds } = accessFor(spot);
      tracer = new Worker(new URL("tracesearch-76e1e2b537.js?v=76e1e2b537", import.meta.url), { type: "module" }); tracer.onerror = () => fail("followed", own);
      tracer.onmessage = ({ data }) => {
        if (own !== turn || !data.trips && !data.error) return; if (data.error) { console.error(data.error); fail("followed", own); return; }
        tracer.terminate(); tracer = null; found.legs = data.trips.map((rides, at) => ({ rides, legs: rides && rides.length ? clockLegs(rides, questions[at], isFromSpot) : null, isFromSpot }));
        times.push({ need: "followed", seconds: (performance.now() - began) / 1000, asked: questions.length, memoryBytes: data.memoryBytes }); running = ""; isFollowing = false; onChange(); step();
      };
      tracer.postMessage({ start: { ...start, tiles: null, helperCount: 1 }, direction, stations, seconds: Array.from(seconds), trips: questions, wantsVehicles: true });
    } catch (error) { fail("followed", own); }
  }
  const placeOf = (key, need) => (wanted && known.get(nameOf(need))?.places.get(key)) || null;
  function tripsOf(key, need = "there") {
    if (!wanted) return null; const own = placeOf(key, need); if (own) return { trips: own.trips, directWalk: own.directWalk };
    const near = need === "there" && tripsAtHand(key, wanted.tile); return near ? { trips: joinedAtMidnight(near.trips), directWalk: near.directWalk } : null;
  }
  const listOf = (key, need) => placeOf(key, need)?.trips || null;              // only what a search from the spot found, for the check
  // The same trips with the stretch of the day in which each is the next one to take, cut at the full hours; walking all the way goes before a trip that takes longer.
  function spentOf(key, shares) {
    const own = placeOf(key, "followed"), all = wanted && known.get(nameOf("followed"))?.legs; if (!own || !all) return null;
    const trips = []; let next = 0;
    for (const { leaves, arrives, walk, question } of own.list) {
      if (question === undefined) break;
      const last = Math.min(leaves, DAY_SECONDS - 1), { legs } = all[question], whole = legs && (all[question].isFromSpot ? [...legs, { kind: "walk", seconds: walk }] : [{ kind: "walk", seconds: walk }, ...legs]);
      for (let from = Math.max(next, arrives - own.directWalk, 0); from <= last;) { const until = Math.min(last, HOUR * Math.floor(from / HOUR) + HOUR - 1); trips.push({ from, last: until, leave: leaves, arrive: arrives, legs: whole }); from = until + 1; }
      next = Math.max(next, leaves + 1);
    }
    return timeSpent({ trips, onFoot: own.directWalk }, shares);
  }
  function rawRidesOf(key, [leaves, arrives]) {
    const own = placeOf(key, "followed"), all = wanted && known.get(nameOf("followed"))?.legs, trip = own && all && own.list.find((one) => one.leaves === leaves && one.arrives === arrives && one.question !== undefined); if (!trip) return null;
    const { rides, isFromSpot } = all[trip.question]; if (!rides || !rides.length) return null;
    return isFromSpot ? rides.map(({ from, to, begin, end, kind, walk, vehicles }) => ({ kind, from: to, to: from, leaves: -end, arrives: -begin, walk, vehicles })).reverse() : rides.map(({ from, to, begin, end, kind, walk, vehicles }) => ({ kind, from, to, leaves: begin, arrives: end, walk, vehicles }));
  }
  const ridesOf = (key, trip) => { const rides = rawRidesOf(key, trip); return rides && rides.map(({ vehicles, ...ride }) => ride); };
  // Only what is sure: the same vehicle by its number in the timetable, while both sit in it.
  function sharedRides(people) {
    const each = people.map(({ key, trip }) => ({ key, rides: rawRidesOf(key, trip) || [] })), shared = [];
    each.forEach((one, first) => each.slice(first + 1).forEach((other) => {
      for (const ride of one.rides) for (const its of other.rides) {
        if (!ride.vehicles.some(([region, number]) => its.vehicles.some((same) => same[0] === region && same[1] === number))) continue;
        const later = its.leaves > ride.leaves ? its : ride, sooner = its.arrives < ride.arrives ? its : ride; if (sooner.arrives <= later.leaves) continue;
        shared.push({ one: one.key, other: other.key, kind: ride.kind, from: later.from, to: sooner.to, leaves: later.leaves, arrives: sooner.arrives });
      }
    }));
    return shared;
  }
  return {
    want, step, times, tripsOf, listOf, spentOf, ridesOf, sharedRides, allow() { if (wanted) allowed = wanted.tile; onChange(); step(); },
    hoursOf: (key, need) => placeOf(key, need)?.hours || null, isBusy: () => Boolean(running), hasWork: () => Boolean(wanted) && !asks() && wanted.needs.some((need) => !isHere(need) && !failed.has(need)), leavesRoom, isWanted: (key) => [...spots.values()].some((spot) => spot.key === key),
    stateOf: (need) => (!wanted ? "coming" : isHere(need) ? "here" : failed.has(need) ? "failed" : asks() ? "asks" : "coming"),
  };
}
