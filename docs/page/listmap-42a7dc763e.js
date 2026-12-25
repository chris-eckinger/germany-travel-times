// Long lists of places on the region map: more places than the map names one by one (settings.severalMostPlaces).
//
// For a few places the page keeps every place's times at the stations and at the tiles. For 49 places that would be gigabytes. So a
// long list keeps nothing but the sums of every tile, and the search a small preparation per place. What comes into view is then
// worked out in one pass: the search hands over the times at the stations, part by part of the timetables, only for the parts in
// view; each goes straight to one of the workers, which adds it to its sums (listwork.js) and lets go of it.
// A place that comes, goes or changes its weight is a pass of its own over the tiles in view, for that place alone.
import { createAccumulator } from "./combine-42a7dc763e.js?v=42a7dc763e";
const HOURS = 24;

// page: what regionmap.js lends:
//   workers, target(): Map key -> job, searches: Map key -> { identifier, access }, neededChunks(), chunkAt(region, name), workerNumberFor(region)
//   rowsOf(region): { partOfRow, numberOfRow }, searchWorkerFor(job): Promise of the search worker, stationsReady(), placeOf(tile) -> { chunk, at }
//   isNeeded(region, name), isComing(region, name): its sums are on their way from the storage (keptlists.js), watchedTiles(), checkDone(), second(): { mark, shares, first: Map key -> minutes } while every tile shows the average with a second meeting place, else null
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
    const isPossible = changes.every(({ key }) => page.searches.get(key) && page.searches.get(key).access);
    return isPossible && changes.length < jobs.length ? changes : null;
  }

  // Looks at what is in view and begins the next pass if something is missing. A pass under way goes on as long as it serves.
  function look() {
    const jobs = [...page.target().values()]; if (!jobs.length || jobs.some((job) => !page.searches.get(job.key).access)) return;
    const mark = wantedMark();
    if (running) {
      if (running.tile !== undefined) { if (running.mark === mark) return; } else if (running.second && running.second.mark !== (page.second() || {}).mark) { /* another question by now */ } else if (running.mark === mark && running.chunks.some((one) => !one.isDone && one.chunk === page.chunkAt(one.region, one.name) && page.isNeeded(one.region, one.name))) return;
      stop();
    }
    let changes = null, signature = ""; const chunks = [];
    for (const [region, name] of page.neededChunks()) {
      const chunk = page.chunkAt(region, name); if (!chunk || page.isComing(region, name) || isUpToDate(chunk, jobs) || chunks.some((one) => one.chunk === chunk)) continue;
      let own = changesOf(chunk, jobs); if (!own) { chunk.sums = null; own = changesOf(chunk, jobs); }
      const ownSignature = own.map(({ key, change }) => key + "*" + change).join("\n");
      if (!changes) { changes = own; signature = ownSignature; } else if (signature !== ownSignature) continue;
      chunks.push({ region, name, chunk, isDone: false });
    }
    if (chunks.length) { begin({ mark, changes, chunks }); return; }
    const tile = page.watchedTiles().find((one) => one >= 0 && !hoursKnown(one, mark)), place = tile === undefined ? null : page.placeOf(tile);
    if (place) begin({ mark, tile, only: { at: place.at }, changes: jobs.map((job) => ({ key: job.key, job, weight: job.weight, change: job.weight })), chunks: [{ region: place.chunk.region, name: place.chunk.name, chunk: place.chunk, isDone: false }] }); else if (!lookAtSecond(jobs, mark)) rest();
  }

  // Trial "second": when the sums and the chosen tiles are there, one more pass over the view, with one number a tile instead of 24.
  function lookAtSecond(jobs, mark) {
    const second = page.second(); if (!second) return false; const lacking = [];
    for (const [region, name] of page.neededChunks()) { const chunk = page.chunkAt(region, name); if (chunk && !(chunk.second && chunk.second.mark === second.mark) && !lacking.some((one) => one.chunk === chunk)) lacking.push({ region, name, chunk, isDone: false }); }
    if (lacking.length) begin({ mark, second, changes: jobs.map((job) => ({ key: job.key, job, weight: job.weight, change: job.weight })), chunks: lacking }); return lacking.length > 0;
  }
  function begin(pass) {
    holdGroup(); clearTimeout(restTimer); running = pass;
    const { workers } = page, regions = new Map(), used = Math.min(pass.changes.length, pass.only ? 1 : workers.length);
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
        workers[number].postMessage({ type: "listPass", pass: pass.number, places: pass.changes.filter((one, index) => index % used === number).map(({ key, change }) => ({ identifier: page.searches.get(key).identifier, change, ...(pass.second ? { first: pass.second.first.get(key) } : {}) })), ...(pass.second ? { shares: pass.second.shares } : {}) });
        for (const [region, classes] of regions) workers[number].postMessage({ type: "listRegion", pass: pass.number, region, classes, ...page.rowsOf(region), isOwner: page.workerNumberFor(region) === number, tellsParts: number === 0, only: pass.only || null });
      }
    }).catch((error) => page.fail(error.message || error));
  }
  // The search prepares the places it does not know yet; this can go on while the tiles are being sorted.
  function prepare(pass) {
    const unknown = pass.changes.filter(({ key }) => !prepared.has(key)); if (!unknown.length) return;
    const list = nextList++; preparing.add(list); unknown.forEach(({ key }, position) => prepared.set(key, { list, position }));
    worker.postMessage({ type: "search", identifier: "list " + list, list, direction: unknown[0].job.direction, places: unknown.map(({ key }) => page.accessFor(page.searches.get(key))), selected: [], firstRegions: [], onlyRegions: true });
  }
  function searchParts(pass) {
    const parts = [...new Set(pass.regions.flatMap((region) => pass.partsOfRegion.get(region)))], lists = new Map();
    pass.changes.forEach(({ key }, index) => { const { list, position } = prepared.get(key); if (!lists.has(list)) lists.set(list, []); lists.get(list).push([position, index]); });
    if (parts.length) for (const [list, places] of lists) {
      const identifier = "pass " + pass.number + " " + list; pass.searches.set(identifier, new Map(places));
      worker.postMessage({ type: "search", identifier, list, direction: pass.changes[0].job.direction, selected: places.map(([position]) => position), firstRegions: parts, onlyRegions: true });
    }
  }
  function stop() {
    if (!running) return;
    if (worker) for (const identifier of running.searches.keys()) worker.postMessage({ type: "stop", identifier });
    for (let number = 0; number < running.used; number++) page.workers[number].postMessage({ type: "listEnd", pass: running.number });
    running = null;
  }
  // No long list is wanted any more: what the search still prepares for one would keep the next place waiting. What is prepared already stays.
  function giveUp() {
    stop();
    for (const list of preparing) { if (worker) worker.postMessage({ type: "stop", identifier: "list " + list }); for (const [key, own] of prepared) if (own.list === list) prepared.delete(key); }
    preparing.clear();
  }
  function end(pass) { for (let number = 0; number < pass.used; number++) page.workers[number].postMessage({ type: "listEnd", pass: pass.number }); running = null; page.onChange("search"); look(); }
  // The helpers of the search hold about half a gigabyte: they go soon, the preparation of the list stays.
  function rest() { if (group) { beginGroup(); return; } clearTimeout(restTimer); restTimer = setTimeout(() => { if (!running && worker) worker.postMessage({ type: "rest" }); }, page.restMilliseconds); }

  // Trial "company": the times of all places at some stations, for one spot. It comes after everything the map needs; if the map needs something, it is broken off and begins anew.
  // asked: { jobs, parts, spot: { direction, stations, seconds }, begin(), takeSpot(part, piece), spotDone(), take(index, part, counts, pairs), progress(share), done() }
  let group = null, nextGroup = 1;                                         // { asked, name, searches: Map identifier -> Map place in the list -> index, isBegun, steps }
  const PREPARING = 0.25, SPOT = 0.1;                                      // about these parts of the time go to a list not prepared yet, and to the spot's own search
  function askGroup(asked) { holdGroup(); group = asked ? { asked, name: "", searches: new Map(), isBegun: false } : null; if (group && !running) beginGroup(); else if (!running) rest(); }
  function holdGroup() { if (!group || !group.isBegun) return; if (worker) for (const identifier of [group.name, ...group.searches.keys()]) worker.postMessage({ type: "stop", identifier }); Object.assign(group, { name: "", searches: new Map(), isBegun: false }); }
  function beginGroup() {
    if (group.isBegun) return;
    const own = group, { jobs, parts, spot } = own.asked, name = own.name = "group " + nextGroup++; own.isBegun = true; clearTimeout(restTimer); own.asked.begin();
    page.searchWorkerFor(jobs[0]).then((found) => {
      if (group !== own || own.name !== name || !found) return;
      if (found !== worker) { worker = found; prepared.clear(); preparing.clear(); }
      own.first = jobs.some(({ key }) => !prepared.has(key)) || preparing.size ? PREPARING : 0; own.count = 0; own.total = jobs.length * parts.length; own.left = 1;
      prepare({ changes: jobs.map((job) => ({ key: job.key, job })) });
      worker.postMessage({ type: "search", identifier: name, direction: spot.direction, stations: spot.stations, seconds: spot.seconds, firstRegions: parts, onlyRegions: true, lateRegions: [] });
      const lists = new Map(); jobs.forEach(({ key }, index) => { const { list, position } = prepared.get(key); if (!lists.has(list)) lists.set(list, []); lists.get(list).push([position, index]); });
      for (const [list, places] of lists) { const identifier = name + " " + list; own.left++; own.searches.set(identifier, new Map(places)); worker.postMessage({ type: "search", identifier, list, direction: jobs[0].direction, selected: places.map(([position]) => position), firstRegions: parts, onlyRegions: true }); }
    }).catch((error) => page.fail(error.message || error));
  }
  function groupFromSearch(data) {
    const own = group, places = own && own.searches.get(data.identifier), isSpot = Boolean(own) && data.identifier === own.name;
    if (data.type === "profiles" && !data.bytes) worker.postMessage({ type: "taken", identifier: data.identifier });
    if (!places && !isSpot) return;                                         // of one that was given up
    if (data.type === "profiles") { if (isSpot) { if (data.isFinal) own.asked.takeSpot(data.region, data); } else { own.count++; own.asked.take(places.get(data.place), data.region, data.counts, data.pairs); } }
    if (data.type === "searched") { if (isSpot) own.asked.spotDone(); if (!--own.left) { group = null; own.asked.done(); rest(); return; } }
    own.asked.progress(Math.min(0.99, own.first + (isSpot && data.type !== "searched" ? 0 : SPOT) + (1 - own.first - SPOT) * own.count / own.total));
  }

  // Times at the stations of one part for one place: they go on to the worker that adds up this place.
  function fromSearch(data) {
    if (data.type === "searched" && data.identifier.startsWith("list ")) preparing.delete(Number(data.identifier.slice(5)));
    if (data.identifier.startsWith("group ")) { groupFromSearch(data); return; }
    if (data.type !== "profiles") return;
    const places = running && running.searches.get(data.identifier); if (!places) return;                          // of a pass that was given up
    const index = places.get(data.place), number = index % running.used;
    page.workers[number].postMessage({ type: "listProfiles", pass: running.number, part: data.region, place: (index - number) / running.used, counts: data.counts, pairs: data.pairs, identifier: data.identifier }, [data.counts.buffer, data.pairs.buffer]);
  }

  function fromWorker(message, number) {
    if (message.type === "listTaken") { if (worker) worker.postMessage({ type: "taken", identifier: message.identifier }); return; }
    const pass = running; if (!pass || message.pass !== pass.number) return;
    if (message.type === "listParts") { pass.partsOfRegion.set(message.region, message.parts); if (pass.partsOfRegion.size === pass.regions.length) searchParts(pass); }
    else if (message.type === "listHours") {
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
      if (pass.second) {
        const values = new Float32Array(partials[0][position].sums.length), all = pass.changes.reduce((sum, { weight }) => sum + weight, 0); for (const own of partials) own[position].sums.forEach((sum, tile) => { values[tile] += sum; });
        for (let tile = 0; tile < values.length; tile++) values[tile] /= all; chunk.second = { mark: pass.second.mark, values }; chunk.valuesFor = ""; return;
      }
      if (!chunk.sums) chunk.sums = createAccumulator(partials[0][position].sums.length / HOURS);
      chunk.sums.addList(partials.map((own) => own[position].sums), pass.changes.map(({ key, job, weight }, index) => { const { tiles, hours } = partials[index % pass.used][position].gaps[Math.floor(index / pass.used)]; return { key, job, weight, gapTiles: tiles, gapHours: hours }; }));
      chunk.minutes.clear(); chunk.asked.clear(); chunk.times = null; chunk.placesMark = pass.mark; chunk.valuesFor = "";
    });
    page.onChange("values"); page.checkDone();
    if (pass.chunks.every((one) => one.isDone)) end(pass);
  }
  const hoursKnown = (tile, mark) => hoursOfTiles.has(tile) && hoursOfTiles.get(tile).mark === mark;
  return {
    look, stop, giveUp, fromSearch, fromWorker, askGroup,
    // The search worker has ended: with it goes what it had prepared.
    forget() { stop(); holdGroup(); worker = null; prepared.clear(); preparing.clear(); clearTimeout(restTimer); },
    hoursAt(key, tile) { return hoursKnown(tile, wantedMark()) ? hoursOfTiles.get(tile).of.get(key) || null : null; },
    // For the status line: { places, fraction } while tiles in view are being worked out.
    // For measuring and for finding faults.
    describe: () => (running ? { number: running.number, tile: running.tile, changes: running.changes.length, chunks: running.chunks.length, done: running.chunks.filter((one) => one.isDone).length, regions: running.regions.length, partsKnown: running.partsOfRegion.size, searches: [...running.searches.keys()], waitingFor: [...running.partials].map(([region, partials]) => [region, partials.filter(Boolean).length]) } : null),
    progress: () => (running && running.tile === undefined ? { places: page.target().size, fraction: running.chunks.filter((one) => one.isDone).length / running.chunks.length } : null),
  };
}
