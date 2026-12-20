// Runs the calculations the page asks for, one at a time, in the background worker, and keeps their results.
// A result is 24 hourly minutes for every tile (26 MB). The most recently used ones stay in memory. While the page works
// with few places, each result is also kept, compressed, in the browser's storage (storage.js) and read back from there on
// a later visit. With many places the single results are not kept; the page keeps their sum instead (combine.js).
import { settings } from "./settings.js?v=f3dfd9205c";

const megabytes = (bytes) => Math.round(bytes / 1048576);

// manifest, tiles: as loaded. onChange: called whenever the state below or a result changes.
// store: the result store of storage.js, or null.
export function createCalculations(manifest, tiles, store, onChange) {
  const results = new Map();          // key -> { minutes, usedAt }: the results in memory
  const watched = { tile: -1, hours: new Map() };   // for the checks: the hourly minutes of one tile from every result that comes in
  let keepSingleResults = false;
  const state = { running: null, waiting: 0, finished: [], finishedCount: 0, engine: null, loadingText: "", failure: "" };
  let wanted = [], worker = null, workerKind = null, workerTicketMode = null, workerReady = false, idleTimer = null, nextIdentifier = 1, useCounter = 0, loadSecondsNotYetShown = 0;

  // A phone: a touch screen of phone width, or a device that reports 4 GB of memory or less.
  const isPhone = (globalThis.matchMedia && matchMedia("(pointer: coarse) and (max-width: 700px)").matches) || (navigator.deviceMemory && navigator.deviceMemory <= 4);
  const resultsKeptInMemory = isPhone ? settings.resultsKeptInMemoryOnPhones : settings.resultsKeptInMemory;
  const keyOf = (job) => job.identifierText + "|" + job.direction + "|" + job.kindOfDay + "|" + job.ticketMode;
  const keyFrom = (jobOrKey) => (typeof jobOrKey === "string" ? jobOrKey : keyOf(jobOrKey));
  // The timetable in memory serves one kind of day in one ticket mode.
  const fitsWorker = (job) => job.kindOfDay === workerKind && job.ticketMode === workerTicketMode;

  const expectedBytes = tiles.count * 24 * 2;
  const isStored = (key) => Boolean(store && store.has(key));
  // Keeps at most resultsKeptInMemory results in memory: the least recently used go, those not wanted first.
  function trimMemory() {
    const neededKeys = new Set(wanted.map(keyOf)), inMemory = [...results.entries()];
    inMemory.sort((first, second) => (neededKeys.has(first[0]) - neededKeys.has(second[0])) || first[1].usedAt - second[1].usedAt);
    for (const [key] of inMemory.slice(0, Math.max(0, inMemory.length - resultsKeptInMemory))) results.delete(key);
  }

  function releaseEngine() {
    if (worker) worker.terminate();
    worker = null; workerKind = null; workerTicketMode = null; workerReady = false; state.engine = null; state.loadingText = "";
  }
  function startWorker(kindOfDay, ticketMode) {
    releaseEngine();
    workerKind = kindOfDay; workerTicketMode = ticketMode; state.loadingText = "Starting"; state.failure = "";
    worker = new Worker(new URL("worker.js?v=f3dfd9205c", import.meta.url), { type: "module" });
    worker.onmessage = (event) => receive(event.data);
    worker.onerror = (event) => fail("The calculation stopped: " + (event.message || "the background worker could not run") + ". The device may have too little free memory.");
    const day = manifest.days[kindOfDay];
    worker.postMessage({ type: "start", kindOfDay, ticketMode, engineFile: manifest.engine.file, footpathsFile: manifest.footpaths.file.file,
      tableFiles: [day.tables.yesterday, day.tables.today, day.tables.tomorrow].map((kind) => manifest.days[kind].file.file),
      tiles: { count: tiles.count, latitudeE7: tiles.latitudeE7, longitudeE7: tiles.longitudeE7, accessOffsets: tiles.accessOffsets, accessStations: tiles.accessStations, accessSeconds: tiles.accessSeconds } });
  }
  function fail(text) {
    state.failure = text; state.running = null;
    releaseEngine(); wanted = []; state.waiting = 0;
    onChange();
  }
  function receive(message) {
    if (message.type === "loading") state.loadingText = message.text;
    else if (message.type === "ready") { workerReady = true; state.loadingText = ""; loadSecondsNotYetShown = message.loadSeconds; state.engine = { kindOfDay: workerKind, ticketMode: workerTicketMode, loadSeconds: message.loadSeconds, memoryMegabytes: megabytes(message.memoryBytes) }; advance(); return; }
    else if (message.type === "progress" && state.running && state.running.identifier === message.identifier) { state.running.step = message.step; state.running.fraction = message.fraction; }
    else if (message.type === "result" && state.running && state.running.identifier === message.identifier) {
      const job = state.running;
      results.set(keyOf(job), { minutes: message.minutes, usedAt: ++useCounter });
      if (keepSingleResults && store) store.write(keyOf(job), [message.minutes]);
      if (watched.tile >= 0) watched.hours.set(keyOf(job), Array.from(message.minutes.subarray(watched.tile * 24, watched.tile * 24 + 24)));
      state.finishedCount++;
      state.engine.memoryMegabytes = megabytes(message.memoryBytes);
      state.finished.unshift({ name: job.name, direction: job.direction, kindOfDay: job.kindOfDay, ticketMode: job.ticketMode, searchSeconds: message.searchSeconds, tilesSeconds: message.tilesSeconds,
        seconds: (performance.now() - job.startedAt) / 1000, loadSeconds: loadSecondsNotYetShown, memoryMegabytes: state.engine.memoryMegabytes });
      loadSecondsNotYetShown = 0;
      state.finished.length = Math.min(state.finished.length, 30);
      state.running = null;
      trimMemory();
      advance(); return;
    } else if (message.type === "failed") { fail(message.text); return; }
    onChange();
  }
  // Starts the next calculation that is wanted and not done yet.
  function advance() {
    clearTimeout(idleTimer);
    const open = wanted.filter((job) => !results.has(keyOf(job)) && !isStored(keyOf(job)));
    state.waiting = Math.max(0, open.length - 1);
    if (!state.running && open.length) {
      const job = open[0];
      if (!fitsWorker(job)) startWorker(job.kindOfDay, job.ticketMode);
      if (workerReady) {
        state.running = Object.assign({}, job, { identifier: nextIdentifier++, step: "search", fraction: 0, startedAt: performance.now() });
        worker.postMessage({ type: "calculate", identifier: state.running.identifier, tile: job.tile, direction: job.direction });
      }
    }
    if (!state.running && !open.length && worker) idleTimer = setTimeout(() => { releaseEngine(); onChange(); }, settings.engineIdleMillisecondsBeforeRelease);
    onChange();
  }

  const hasResult = (job) => results.has(keyOf(job)) || isStored(keyOf(job));
  return {
    state,
    // jobs: [{ identifierText, tile, name, direction, kindOfDay, ticketMode }]: every result the page still needs.
    // keepSingle: whether each result is also kept in the browser's storage (few places) or not (many: the page keeps their sum).
    want(jobs, keepSingle) {
      const seen = new Set();
      wanted = jobs.filter((job) => !seen.has(keyOf(job)) && seen.add(keyOf(job))); state.failure = ""; keepSingleResults = Boolean(keepSingle);
      // A calculation for another kind of day or ticket mode than the wanted ones is not worth finishing: its tables have to go anyway.
      if (state.running && !wanted.some(fitsWorker)) { state.running = null; releaseEngine(); }
      else if (!state.running && worker && wanted.length && !wanted.some((job) => fitsWorker(job) && !hasResult(job)) && wanted.some((job) => !hasResult(job))) releaseEngine();
      trimMemory();
      advance();
    },
    keyOf,
    // How many calculations are still to come, the running one included.
    openCount: () => wanted.filter((job) => !hasResult(job)).length,
    // Below, a result is named by its job or by the job's key.
    has(job) { return results.has(keyFrom(job)) || isStored(keyFrom(job)); },
    isPhone, resultsKeptInMemory,
    resultsInMemory: () => results.size,
    // The 24 hourly minutes of every tile, straight from memory, or null when the result is not in memory.
    minutesInMemory(job) { const entry = results.get(keyFrom(job)); if (entry) entry.usedAt = ++useCounter; return entry ? entry.minutes : null; },
    // The same, read back from the browser's storage when needed. Resolves to null when the result is gone or damaged.
    async minutes(job) {
      const key = keyFrom(job), entry = results.get(key);
      if (entry) { entry.usedAt = ++useCounter; return entry.minutes; }
      if (!isStored(key)) return null;
      const unpacked = await store.read(key);
      if (unpacked && unpacked.byteLength !== expectedBytes) { await store.remove(key); return null; }     // damaged: it will be calculated again
      if (!unpacked) return null;
      const minutes = new Uint16Array(unpacked);
      results.set(key, { minutes, usedAt: ++useCounter }); trimMemory();
      return minutes;
    },
    // The 24 hourly minutes of one tile, when the result is in memory.
    hoursInMemory(job, tile) { const entry = results.get(keyFrom(job)); return entry ? entry.minutes.subarray(tile * 24, tile * 24 + 24) : null; },
    watched,
    releaseEngine() { if (!state.running) { releaseEngine(); onChange(); } },
  };
}
