// The other kinds of day of one spot for a long list of places (trial "weeklist"). A search from every place would be 49 for each day. The trips between the
// spot and all places are also those of one search that has the spot as its place and goes the other way round: the trips are the same, and an hour is
// still the one in which one sets out, whoever does. So a day is one search, whatever the length of the list.
//     want({ tile, jobs: one per kind of day, with the direction of the map, places: [{ key }] } or null)
//     hoursOf(kind)         Map place key -> 24 minutes, or null while they are not there
//     stateOf(kind)         "here", "coming" or "failed"
// Of what the search hands over only the stations beside the places are kept: a few hundred, not all of the country.
import { startSurely } from "./sureworker.js";

export function createListWeek({ searches, newSpot, dropSpot, askAccess, viewOf, mayStart, startMessage, accessFor, partOf, numberInPart, lateParts, evaluate, onChange }) {
  const MOST_SPOTS = 20, REST_MILLISECONDS = 20000;
  let wanted = null, spot = null, worker = null, workerView = "", running = null, isStarting = false, restTimer = 0, turn = 0;
  const known = new Map(), failed = new Set(), times = [];                       // known: spot, view and places -> Map place key -> minutes
  const nameOf = (job) => [wanted.tile, job.direction, viewOf(job), wanted.placesMark].join("/");
  function end() { clearTimeout(restTimer); turn++; if (worker) worker.terminate(); worker = running = null; workerView = ""; isStarting = false; }
  function want(next) {
    const mark = next ? [next.tile, next.places.map(({ key }) => key).join("\n"), next.jobs.map((job) => job.direction + viewOf(job)).join()].join("/") : "";
    if (mark === (wanted ? wanted.mark : "")) return;
    if (running || isStarting) end();
    wanted = next && { ...next, mark, placesMark: next.places.map(({ key }) => key).sort().join("\n") }; failed.clear();
    if (spot && (!wanted || spot.job.tile !== wanted.tile || spot.job.direction !== turned(wanted.jobs[0]))) { dropSpot(spot); spot = null; }
    step();
  }
  const turned = (job) => (job.direction === "from" ? "to" : "from");
  function step() {
    if (!wanted || !mayStart()) { if (running || isStarting) end(); rest(); return; }
    if (running || isStarting) return;
    const left = wanted.jobs.filter((job) => !known.has(nameOf(job)) && !failed.has(nameOf(job))), next = left.find((job) => viewOf(job) === workerView) || left[0]; if (!next) { rest(); return; }
    if (!spot) { spot = newSpot({ ...next, tile: wanted.tile, direction: turned(next) }); askAccess(spot); }
    const places = wanted.places.map(({ key }) => searches.get(key)); if (places.some((one) => !one)) return;
    for (const one of places) if (!one.access && !one.isAccessAsked) { one.isAccessAsked = true; askAccess(one); }
    if (!spot.access || places.some((one) => !one.access)) return;                 // step() comes again with each
    clearTimeout(restTimer); search(next, places);
  }
  function rest() { clearTimeout(restTimer); if (worker) restTimer = setTimeout(end, REST_MILLISECONDS); }
  async function search(job, places) {
    const name = nameOf(job), view = viewOf(job), began = performance.now(); let own = turn;
    const fail = () => { if (own !== turn) return; end(); failed.add(name); onChange(); step(); };
    if (workerView !== view) {
      end(); own = turn; isStarting = true; onChange();
      try {
        const message = await startMessage(job); if (own !== turn) return;
        worker = startSurely(new URL("regionsearch.js", import.meta.url)); workerView = view; worker.postMessage(message);
      } catch (error) { fail(); return; }
      isStarting = false;
    }
    // The stations beside the places, each once, and where each place finds its own among them.
    const numbers = new Map(), rows = places.map((one) => { const { stations, seconds } = accessFor(one); return { position: one.position, isHome: one.isHome, seconds, stations: stations.map((station) => { if (!numbers.has(station)) numbers.set(station, numbers.size); return numbers.get(station); }) }; });
    const fromSpot = new Int32Array(numbers.size).fill(-1); { const { stations, seconds } = accessFor(spot); stations.forEach((station, at) => { if (numbers.has(station)) fromSpot[numbers.get(station)] = seconds[at]; }); }
    const byPart = new Map(), pieces = new Array(numbers.size); for (const [station, at] of numbers) { const part = partOf(station); if (!byPart.has(part)) byPart.set(part, []); byPart.get(part).push([numberInPart(station), at]); }
    running = { job }; onChange();
    worker.onerror = fail;
    worker.onmessage = async ({ data }) => {
      if (own !== turn) return; if (data.type === "failed") { fail(); return; }
      if (data.identifier !== spot.identifier) return;
      // A region can come a second time with better times: the last one counts.
      if (data.type === "profiles" && data.isFinal) for (const [number, at] of byPart.get(data.region) || []) pieces[at] = { count: data.counts[number], bytes: data.bytes.slice(data.starts[number], data.starts[number + 1]) };
      if (data.type !== "searched" || data.isStopped) return;
      if (pieces.includes(undefined)) { fail(); return; }
      const bytes = new Uint8Array(pieces.reduce((sum, piece) => sum + piece.bytes.length, 0)); let at = 0; for (const piece of pieces) { bytes.set(piece.bytes, at); at += piece.bytes.length; }
      const minutes = await evaluate(spot, rows, { stations: pieces.length, numbers: pieces.reduce((sum, { count }) => sum + 2 * (count + (count & 1)), 0), bytes, fromSpot }).catch(() => null);
      if (own !== turn) return; if (!minutes) { fail(); return; }
      if (known.size > MOST_SPOTS * 3) known.delete(known.keys().next().value);
      known.set(name, new Map(places.map((one, row) => [one.key, minutes.subarray(24 * row, 24 * row + 24)]))); times.push({ view, seconds: (performance.now() - began) / 1000, regions: byPart.size, stations: pieces.length });
      running = null; onChange(); step();
    };
    const { stations, seconds } = accessFor(spot);
    worker.postMessage({ type: "search", identifier: spot.identifier, direction: spot.job.direction, stations, seconds, firstRegions: [...byPart.keys()], onlyRegions: true, lateRegions: lateParts() });
  }
  const jobOf = (kind) => wanted && wanted.jobs.find((job) => job.kindOfDay === kind);
  return {
    want, step, times, now: () => (running ? running.job : null), isWanted: (key) => Boolean(spot && spot.key === key),
    hoursOf: (kind) => { const job = jobOf(kind); return job ? known.get(nameOf(job)) || null : null; },
    stateOf: (kind) => { const job = jobOf(kind); return !job ? "coming" : known.has(nameOf(job)) ? "here" : failed.has(nameOf(job)) ? "failed" : "coming"; },
  };
}
