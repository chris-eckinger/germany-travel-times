// Answers about one tile that the map itself does not need: the same trip on another kind of day, the other way round, with the other ticket.
// Each is a search of its own, but only over the regions of the timetables that this tile's stops lie in, so it takes a small part of a whole
// search. The map goes first: nothing starts before it is finished, and whatever runs here ends as soon as the map needs something new.
// What is found stands in the page's own list of searches, so a later change to that day begins with it; what is there already (a day
// looked at before, a search kept from an earlier visit) is taken from there.
//     want(tile, jobs)      what the card shows now; [] when nothing. jobs as in want of regionmap.js, each with its key; a job with parts is wanted for these
//                           regions of the timetables instead of those of the tile
//     stateOf(job, tile)    "here", "coming" or "failed"
// hasWork(): something is still to do; onRest() is called when nothing is.
import { startSurely } from "./sureworker-76e1e2b537.js?v=76e1e2b537";
export function createAside({ searches, newSearch, findKept, viewOf, chunkOfTile, partsFor, isAtHand, mayStart, startMessage, orderOf, lateParts, onChange, onRest }) {
  let tile = -1, jobs = [], worker = null, workerView = "", running = null, current = null, starting = false, restTimer = 0;
  const failed = new Set(), REST_MILLISECONDS = 20000, times = [];
  const nameOf = (job) => job.key + (job.parts ? "/" + job.parts.join() : "");
  const isHere = (job) => { const one = searches.get(job.key), chunk = chunkOfTile(tile); return Boolean(one && chunk && (job.parts ? one.position && (one.isPacking || job.parts.every((part) => one.raw[part])) : isAtHand(one, chunk))); };
  function end() { clearTimeout(restTimer); if (worker) worker.terminate(); worker = null; workerView = ""; running = current = null; }
  function giveUp(view) { failed.add(view); end(); onChange(); step(); }
  function want(nextTile, nextJobs) {
    if (nextTile === tile && nextJobs.map(nameOf).join("\n") === jobs.map(nameOf).join("\n")) return;
    tile = nextTile; jobs = nextJobs; failed.clear(); step(); if (!jobs.length) onRest();
  }
  // The jobs still to do, those of the view whose timetables are loaded first.
  const open = () => jobs.filter((job) => !failed.has(viewOf(job)) && !isHere(job)).sort((one, other) => (viewOf(other) === workerView) - (viewOf(one) === workerView));
  function step() {
    if (!jobs.length || !mayStart()) { if (running || (worker && jobs.length)) end(); else rest(); return; }
    const chunk = chunkOfTile(tile); if (!chunk || running || starting) return;
    const now = performance.now(), left = open();
    for (const job of left) if (!searches.has(job.key)) { const one = newSearch(job); one.usedAt = now; findKept(one, step).then(() => { onChange(); step(); }); }
    const next = left.find((job) => { const one = searches.get(job.key); return one.isLookedUp && one.access; });
    if (!next) { if (!left.length) { rest(); onRest(); } return; }
    clearTimeout(restTimer); search(searches.get(next.key), next.parts || partsFor(chunk));
  }
  function rest() { current = null; clearTimeout(restTimer); if (worker) restTimer = setTimeout(end, REST_MILLISECONDS); }
  async function search(one, parts) {
    const view = viewOf(one.job); let own = worker; current = one.job;
    if (!worker || workerView !== view) {
      end(); starting = true; current = one.job; onChange();
      try { const message = await startMessage(one.job); starting = false; if (!mayStart() || !jobs.some((job) => job.key === one.key)) { step(); return; }
        own = worker = startSurely(new URL("regionsearch-76e1e2b537.js?v=76e1e2b537", import.meta.url)); workerView = view; worker.postMessage(message);
      } catch (error) { starting = false; giveUp(view); return; }
      own.onmessage = ({ data }) => { if (own === worker) receive(data); }; own.onerror = () => { if (own === worker) giveUp(view); };
    }
    running = { one, parts, found: new Map(), began: performance.now() }; current = one.job; onChange();
    own.postMessage({ type: "search", identifier: one.identifier, direction: one.job.direction, stations: one.access.stations.map(orderOf), seconds: one.access.seconds, firstRegions: parts.filter((part) => !one.raw[part]), onlyRegions: true, lateRegions: lateParts() });
  }
  function receive(data) {
    if (data.type === "failed") { giveUp(workerView); return; }
    if (!running || data.identifier !== running.one.identifier) return;
    // A region can come a second time with better times (aroundSets in regionsearch.js): nothing is used before the end.
    if (data.type === "profiles" && data.isFinal) running.found.set(data.region, { counts: data.counts, bytes: data.bytes, starts: data.starts, isKept: true }); if (data.type === "profiles" && data.isFinal) onChange();
    if (data.type !== "searched") return;
    const { one, found, began } = running; running = null; times.push({ key: one.key, seconds: (performance.now() - began) / 1000 });
    if (!data.isStopped && searches.get(one.key) === one) for (const [part, piece] of found) if (!one.raw[part]) one.raw[part] = piece;
    onChange(); step();
  }
  return { want, step, end, hasWork: () => Boolean(jobs.length && chunkOfTile(tile) && open().length), now: () => current, isRunning: () => Boolean(running || starting), share: () => (running ? running.found.size / running.parts.length : 0), times, keys: () => jobs.map((job) => job.key), isWanted: (key) => jobs.some((job) => job.key === key), stateOf: (job, of) => (of === tile && isHere(job) ? "here" : failed.has(viewOf(job)) ? "failed" : "coming") };
}
