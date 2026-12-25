// Long lists of places on the region map: more places than the map names one by one (settings.severalMostPlaces).
//
// For a few places the page keeps every place's times at the stations and at the tiles. For 49 places that would be gigabytes. So a
// long list keeps nothing but the sums of every tile, and the search a small preparation per place. What comes into view is then
// worked out in one pass: the search hands over the times at the stations, part by part of the timetables, only for the parts in
// view; each goes straight to one of the workers, which adds it to its sums (listwork.js) and lets go of it.
// A place that comes, goes or changes its weight is a pass of its own over the tiles in view, for that place alone.
import { createAccumulator } from "./combine-76e1e2b537.js?v=76e1e2b537";
import { release } from "./data-76e1e2b537.js?v=76e1e2b537";
const HOURS = 24;

// page: what regionmap.js lends:
//   workers, target(): Map key -> job, searches: Map key -> { identifier, access }, neededChunks(), chunkAt(region, name), workerNumberFor(region)
//   laterChunks(): what is wanted after the view, rowsLacking(): { rows: { region: numbers }, count, mark } the towns whose times for every place are wanted, takeRows()
//   rowsOf(region): { partOfRow, numberOfRow }, searchWorkerFor(job): Promise of the search worker, stationsReady(), placeOf(tile) -> { chunk, at }
//   isNeeded(region, name), isComing(region, name): its sums are on their way from the storage (keptlists.js), watchedTiles(), checkDone()
//   accessFor(one): { stations, seconds } with the numbers of the timetables, onChange(what), fail(error), restMilliseconds
export function createListMap(page) {
  let running = null, nextPass = 1, nextList = 1, restTimer = 0, worker = null;
  const preparing = new Set();                                             // the numbers of the lists the search is still preparing
  const prepared = new Map(), hoursOfTiles = new Map();                    // key -> { list, position } in the search worker; tile -> { mark, of: Map key -> 24 minutes }
  const markOf = (jobs) => jobs.map((job) => job.key + "*" + job.weight).join("\n"), wantedMark = () => markOf([...page.target().values()]);
  const isUpToDate = (chunk, jobs) => Boolean(chunk.sums && chunk.sums.placeCount === jobs.length && jobs.every((job) => chunk.sums.weightOf(job.key) === job.weight));

  // What has to be added to the sums of a chunk: [{ key, job, weight, change }].
  function changesOf(chunk, jobs) {
    const all = () => jobs.map((job) => ({ key: job.key, job, weight: job.weight, change: job.weight }));
    if (!chunk.sums) return all();
    const { sums } = chunk, target = page.target(), changes = [];
    for (const job of jobs) if (sums.weightOf(job.key) !== job.weight) changes.push({ key: job.key, job, weight: job.weight, change: job.weight - sums.weightOf(job.key) });
    for (const key of sums.keys()) if (!target.has(key)) changes.push({ key, job: sums.jobOf(key), weight: 0, change: -sums.weightOf(key) });
    if (page.isFront() && (chunk.asked.size || changes.length > jobs.length / 2)) return null;                   // sums of one place, or about to change: all anew
    const isPossible = changes.every(({ key }) => page.searches.get(key) && page.searches.get(key).access);
    return isPossible && changes.length < jobs.length ? changes : null;
  }

  // What some chunks lack: { changes, chunks } for one pass, or null.
  function lacking(wanted, jobs, inFront) {
    let changes = null, signature = ""; const chunks = [];
    for (const [region, name] of wanted) {
      const chunk = page.chunkAt(region, name); if (!chunk || page.isComing(region, name) || isUpToDate(chunk, jobs) && (!page.isByPassAlone() || page.isGood(chunk)) || chunks.some((one) => one.chunk === chunk) || inFront && (page.isGood(chunk) || page.hasAllAtHand(chunk))) continue;
      let own = changesOf(chunk, jobs), replaces = inFront && !chunk.sums; if (!own || !own.length) { if (inFront) replaces = true; else chunk.sums = null; own = changesOf(replaces ? { sums: null } : chunk, jobs); }
      const ownSignature = own.map(({ key, change }) => key + "*" + change).join("\n");
      if (!changes) { changes = own; signature = ownSignature; } else if (signature !== ownSignature) continue;
      chunks.push({ region, name, chunk, isDone: false, replaces, version: chunk.sums ? chunk.sums.version : 0 });
    }
    return chunks.length ? { changes, chunks } : null;
  }
  // Looks at what is in view and begins the next pass if something is missing. A pass under way goes on as long as it serves. The view goes first, then the chosen
  // tile; what is worked out beyond the view (laterChunks, rowsLacking: the towns) stands back for both at once, and what it has finished stays.
  function look() {
    const jobs = [...page.target().values()]; if (!jobs.length || jobs.some((job) => !page.searches.get(job.key).access)) return;
    const mark = wantedMark(), inFront = page.isFront(), missingTile = () => page.watchedTiles().find((one) => one >= 0 && page.placeOf(one) && !hoursKnown(one, mark) && !(inFront && page.hasAllAtHand(page.placeOf(one).chunk)));
    if (running && running.isLater && running.mark === mark && (lacking(page.neededChunks(), jobs, inFront) || missingTile() !== undefined)) stop();
    if (running) {
      if (running.rows) { if (running.mark === mark && page.isNeeded(-1, "s")) return; } else if (running.tile !== undefined) { if (running.mark === mark) return; } else if (running.mark === mark && running.chunks.some((one) => !one.isDone && one.chunk === page.chunkAt(one.region, one.name) && page.isNeeded(one.region, one.name))) return;
      stop();
    }
    const inView = lacking(page.neededChunks(), jobs, inFront); if (inView) { begin({ mark, ...inView }); return; }
    const all = () => jobs.map((job) => ({ key: job.key, job, weight: job.weight, change: job.weight })), tile = missingTile(), place = tile === undefined ? null : page.placeOf(tile);
    if (place) { begin({ mark, tile, only: { at: place.at }, changes: all(), chunks: [{ region: place.chunk.region, name: place.chunk.name, chunk: place.chunk, isDone: false }] }); return; }
    const later = lacking(page.laterChunks(), jobs, inFront); if (later) { begin({ mark, isLater: true, ...later }); return; }
    const own = page.rowsLacking();
    if (own) begin({ mark, isLater: true, rows: own, open: own.count * jobs.length, only: { rows: own.rows }, changes: all(), chunks: Object.keys(own.rows).map((region) => ({ region: Number(region), name: "s", chunk: page.chunkAt(Number(region), "s"), isDone: false })) }); else rest();
  }

  function begin(pass) {
    clearTimeout(restTimer); running = pass;
    const { workers } = page, regions = new Map(), used = Math.min(pass.changes.length, pass.only && !pass.rows ? 1 : workers.length);
    Object.assign(pass, { number: nextPass++, used, hours: new Map(), partsOfRegion: new Map(), searches: new Map() });
    for (const { region, name } of pass.chunks) { if (!regions.has(region)) regions.set(region, []); regions.get(region).push(name); }
    pass.regions = [...regions.keys()]; pass.partials = new Map();
    page.onChange("search");
    const first = pass.changes[0].job;
    Promise.all([page.searchWorkerFor(first), page.stationsReady()]).then(([found]) => {
      if (running !== pass || !found) return;
      if (found !== worker) { worker = found; prepared.clear(); preparing.clear(); }
      prepare(pass);
      for (let number = 0; number < used; number++) {
        workers[number].postMessage({ type: "listPass", pass: pass.number, keepsEach: page.isFront() && !pass.only, places: pass.changes.filter((one, index) => index % used === number).map(({ key, change }) => ({ identifier: page.searches.get(key).identifier, change })) });
        for (const [region, classes] of regions) workers[number].postMessage({ type: "listRegion", pass: pass.number, region, classes, ...page.rowsOf(region), isOwner: page.workerNumberFor(region) === number, tellsParts: number === 0, only: pass.only || null });
      }
    }).catch((error) => page.fail(error.message || error));
  }
  // The search prepares the places it does not know yet; this can go on while the tiles are being sorted.
  function prepare(pass) {
    const unknown = pass.changes.filter(({ key }) => !prepared.has(key)); if (!unknown.length) return;
    const list = nextList++; preparing.add(list); unknown.forEach(({ key }, position) => prepared.set(key, { list, position }));
    worker.postMessage({ type: "search", identifier: "list " + list, list, direction: unknown[0].job.direction, places: unknown.map(({ key }) => page.accessFor(page.searches.get(key))), selected: [], firstRegions: [], onlyRegions: true, placesPerJob: page.placesPerJob() });
  }
  function searchParts(pass) {
    const parts = [...new Set(pass.regions.flatMap((region) => pass.partsOfRegion.get(region)))], lists = new Map();
    pass.changes.forEach(({ key }, index) => { const { list, position } = prepared.get(key); if (!lists.has(list)) lists.set(list, []); lists.get(list).push([position, index]); });
    if (parts.length) for (const [list, places] of lists) {
      const identifier = "pass " + pass.number + " " + list; pass.searches.set(identifier, new Map(places));
      worker.postMessage({ type: "search", identifier, list, direction: pass.changes[0].job.direction, selected: places.map(([position]) => position), firstRegions: parts, onlyRegions: true, placesPerJob: page.placesPerJob() });
    }
  }
  function stop() {
    if (!running) return;
    if (worker) for (const identifier of running.searches.keys()) worker.postMessage({ type: "stop", identifier });
    for (let number = 0; number < running.used; number++) page.workers[number].postMessage({ type: "listEnd", pass: running.number });
    running = null;
  }
  // Another direction, day or list: the pass under way is of no use, and the workers may have forgotten its places already. It would wait for them for ever, and every search after it too.
  function stopOutdated() { if (running && running.mark !== wantedMark()) stop(); }
  // No long list is wanted any more: what the search still prepares for one would keep the next place waiting. What is prepared already stays.
  function giveUp() {
    stop();
    for (const list of preparing) { if (worker) worker.postMessage({ type: "stop", identifier: "list " + list }); for (const [key, own] of prepared) if (own.list === list) prepared.delete(key); }
    preparing.clear();
  }
  function end(pass) { for (let number = 0; number < pass.used; number++) page.workers[number].postMessage({ type: "listEnd", pass: pass.number }); running = null; page.onChange("search"); look(); if (!running) page.onEnd(); }
  // The helpers of the search hold about half a gigabyte: they go soon, the preparation of the list stays.
  function rest() { clearTimeout(restTimer); restTimer = setTimeout(() => { if (!running && worker && !page.isBusy()) worker.postMessage({ type: "rest" }); }, page.restMilliseconds); }

  // Times at the stations of one part for one place: they go on to the worker that adds up this place.
  function fromSearch(data) {
    if (data.type === "searched" && data.identifier.startsWith("list ")) preparing.delete(Number(data.identifier.slice(5)));
    if (data.type !== "profiles") return;
    const places = running && running.searches.get(data.identifier); if (!places) return;                          // of a pass that was given up
    const index = places.get(data.place), number = index % running.used;
    page.workers[number].postMessage({ type: "listProfiles", pass: running.number, part: data.region, place: (index - number) / running.used, counts: data.counts, pairs: data.pairs, identifier: data.identifier }, [data.counts.buffer, data.pairs.buffer]);
  }

  function fromWorker(message, number) {
    if (message.type === "listTaken") { if (worker) worker.postMessage({ type: "taken", identifier: message.identifier }); return; }
    const pass = running; if (!pass || message.pass !== pass.number) return;
    if (message.type === "listParts") { pass.partsOfRegion.set(message.region, message.parts); if (pass.partsOfRegion.size === pass.regions.length) searchParts(pass); }
    else if (message.type === "listHours" && pass.rows) {
      page.takeRows({ mark: pass.rows.mark, region: message.region, rows: Array.from(message.tiles, (at) => pass.rows.rows[message.region][at]), key: pass.changes[message.place * pass.used + number].key, hours: message.hours });
      pass.open -= message.tiles.length; if (!pass.open) { page.onChange("values"); end(pass); }
    } else if (message.type === "listHours") {
      pass.hours.set(pass.changes[message.place * pass.used + number].key, message.hours);
      if (pass.hours.size === pass.changes.length) { if (hoursOfTiles.size > 50) hoursOfTiles.clear(); hoursOfTiles.set(pass.tile, { mark: pass.mark, of: pass.hours }); page.onChange("values"); end(pass); }
    } else if (message.type === "listSums") takeSums(pass, message, number);
  }
  function takeSums(pass, { region, parts }, number) {
    if (!pass.partials.has(region)) pass.partials.set(region, []);
    const partials = pass.partials.get(region); partials[number] = parts; if (partials.filter(Boolean).length < pass.used) return;
    pass.partials.delete(region);
    parts.forEach(({ name }, position) => {
      const entry = pass.chunks.find((one) => one.region === region && one.name === name), { chunk } = entry; entry.isDone = true;
      if (page.chunkAt(region, name) !== chunk) return;                    // out of view and forgotten meanwhile
      if (page.isFront() && !entry.replaces && chunk.sums && chunk.sums.version !== entry.version) return;          // changed meanwhile: looked at again after the pass
      if (entry.replaces && chunk.sums) { chunk.sums.release(); chunk.sums = null; }
      if (!chunk.sums) chunk.sums = createAccumulator(partials[0][position].sums.length / HOURS);
      chunk.sums.addList(partials.map((own) => own[position].sums), pass.changes.map(({ key, job, weight }, index) => { const { tiles, hours } = partials[index % pass.used][position].gaps[Math.floor(index / pass.used)]; return { key, job, weight, gapTiles: tiles, gapHours: hours }; }));
      const each = pass.changes.map((one, index) => { const own = partials[index % pass.used][position].minutes; return own ? own[Math.floor(index / pass.used)] : null; }), hasEach = each.every(Boolean);
      if (!hasEach || entry.replaces) { release(...chunk.minutes.values()); chunk.minutes.clear(); } if (hasEach) pass.changes.forEach(({ key, weight }, index) => { release(chunk.minutes.get(key)); if (weight || page.target().has(key)) chunk.minutes.set(key, each[index]); else chunk.minutes.delete(key); });
      chunk.ends = null; chunk.asked.clear(); chunk.times = null; chunk.placesMark = pass.mark; chunk.valuesFor = "";
    });
    page.onChange("values"); page.checkDone();
    if (pass.chunks.every((one) => one.isDone)) end(pass);
  }
  const hoursKnown = (tile, mark) => hoursOfTiles.has(tile) && hoursOfTiles.get(tile).mark === mark;
  return {
    look, stop, stopOutdated, giveUp, fromSearch, fromWorker,
    // The search worker has ended: with it goes what it had prepared.
    forget() { stop(); worker = null; prepared.clear(); preparing.clear(); clearTimeout(restTimer); },
    // The list in the search worker that holds all these places, and their numbers there; null if there is none.
    preparedFor(keys) { const own = keys.map((key) => prepared.get(key)); return own.length && own.every((one) => one && one.list === own[0].list) && !preparing.has(own[0].list) ? { list: own[0].list, positions: own.map(({ position }) => position) } : null; },
    hoursAt(key, tile) { return hoursKnown(tile, wantedMark()) ? hoursOfTiles.get(tile).of.get(key) || null : null; },
    // For the status line: { places, fraction } while tiles in view are being worked out.
    // For measuring and for finding faults.
    describe: () => (running ? { number: running.number, tile: running.tile, changes: running.changes.length, chunks: running.chunks.length, done: running.chunks.filter((one) => one.isDone).length, regions: running.regions.length, partsKnown: running.partsOfRegion.size, searches: [...running.searches.keys()], waitingFor: [...running.partials].map(([region, partials]) => [region, partials.filter(Boolean).length]) } : null),
    progress: () => (running && running.tile === undefined ? { places: page.target().size, fraction: running.chunks.filter((one) => one.isDone).length / running.chunks.length } : null),
  };
}
