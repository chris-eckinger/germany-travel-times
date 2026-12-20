// Runs the calculations the page asks for, one at a time, in the background worker, and keeps their results.
// A result is 24 hourly minutes for every tile (26 MB). The most recently used ones stay in memory. While the page works
// with few places, each result is also kept, compressed, in the browser's storage (storage.js) and read back from there on
// a later visit. With many places the single results are not kept; the page keeps their sum instead (combine.js).
// Besides what the page needs now there is a second, background list of calculations (the other views of a saved list).
// It only runs when nothing is needed now and the page is visible, and its results are handed over, not held here.
import { settings } from "./settings.js?v=cf0dede4e4";

const megabytes = (bytes) => Math.round(bytes / 1048576);

// manifest, tiles: as loaded. onChange: called whenever the state below or a result changes.
// store: the result store of storage.js, or null.
export function createCalculations(manifest, tiles, store, onChange) {
  const results = new Map();          // key -> { minutes, usedAt }: the results in memory
  const watched = { tile: -1, hours: new Map() };   // for the checks: the hourly minutes of one tile from every result that comes in
  let keepSingleResults = false;
  const state = { running: null, waiting: 0, finished: [], finishedCount: 0, engine: null, loadingText: "", failure: "", backgroundFinishedCount: 0, backgroundSeconds: [], backgroundFailure: "", gaveWay: [] };
  // The background list: jobs still to do, and who gets each result. paused: the visitor has stopped it.
  const background = { jobs: [], onResult: null, paused: false };
  const pageIsHidden = () => Boolean(globalThis.document && document.hidden);
  let wanted = [], worker = null, workerKind = null, workerTicketMode = null, workerReady = false, idleTimer = null, nextIdentifier = 1, useCounter = 0, loadSecondsNotYetShown = 0, waitingSince = 0, waitedFor = "";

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
    worker = new Worker(new URL("worker.js?v=cf0dede4e4", import.meta.url), { type: "module" });
    worker.onmessage = (event) => receive(event.data);
    worker.onerror = (event) => fail("The calculation stopped: " + (event.message || "the background worker could not run") + ". The device may have too little free memory.");
    const day = manifest.days[kindOfDay];
    worker.postMessage({ type: "start", kindOfDay, ticketMode, engineFile: manifest.engine.file, footpathsFile: manifest.footpaths.file.file,
      tableFiles: [day.tables.yesterday, day.tables.today, day.tables.tomorrow].map((kind) => manifest.days[kind].file.file),
      tiles: { count: tiles.count, latitudeE7: tiles.latitudeE7, longitudeE7: tiles.longitudeE7, accessOffsets: tiles.accessOffsets, accessStations: tiles.accessStations, accessSeconds: tiles.accessSeconds } });
  }
  function fail(text) {
    // A background calculation that fails ends the background work quietly; what the visitor sees stays as it is.
    if ((state.running && state.running.background) || (!state.running && !wanted.some((job) => !hasResult(job)) && background.jobs.length)) {
      state.backgroundFailure = text; state.running = null; background.jobs = [];
      releaseEngine(); advance();
      return;
    }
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
      if (job.background) {
        // Handed over and not held here, so that it cannot push out a result the visitor is looking at.
        background.jobs = background.jobs.filter((other) => keyOf(other) !== keyOf(job));
        state.backgroundFinishedCount++; state.backgroundSeconds.unshift((performance.now() - job.startedAt) / 1000); state.backgroundSeconds.length = Math.min(state.backgroundSeconds.length, 5);
        state.engine.memoryMegabytes = megabytes(message.memoryBytes);
        state.running = null;
        if (background.onResult) background.onResult(job, message.minutes);
        advance(); return;
      }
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
    // What the visitor needs now comes first; the background list only when nothing of that is open.
    const backgroundAllowed = !open.length && !background.paused && !pageIsHidden() && background.jobs.length > 0;
    const next = open.length ? open[0] : backgroundAllowed ? (background.jobs.find(fitsWorker) || background.jobs[0]) : null;
    if (!state.running && next) {
      if (!fitsWorker(next)) startWorker(next.kindOfDay, next.ticketMode);
      if (workerReady) {
        state.running = Object.assign({}, next, { identifier: nextIdentifier++, step: "search", fraction: 0, startedAt: performance.now(), background: !open.length });
        worker.postMessage({ type: "calculate", identifier: state.running.identifier, tile: next.tile, direction: next.direction });
        // For the checks: how long a calculation the visitor needs had to wait for the background to give way.
        if (open.length && waitingSince) { state.gaveWay.unshift({ seconds: (performance.now() - waitingSince) / 1000, waitedFor }); state.gaveWay.length = Math.min(state.gaveWay.length, 20); }
        waitingSince = 0;
      }
    }
    if (!state.running && !next && worker) idleTimer = setTimeout(() => { releaseEngine(); onChange(); }, settings.engineIdleMillisecondsBeforeRelease);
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
      // Giving way: a background calculation is in the way of something the visitor needs now. It is dropped at once, and
      // the timetable is loaded afresh (about a second from the browser's cache), which is quicker than waiting for the
      // search to end. Only in its last step, the tiles, with the right timetable in memory, it is finished: that is under a second.
      const openNow = wanted.filter((job) => !hasResult(job));
      if (state.running && state.running.background) {
        if (openNow.length) { waitingSince = waitingSince || performance.now(); waitedFor = "the background calculation to finish its last step"; if (!(openNow.some(fitsWorker) && state.running.step === "tiles")) { waitedFor = "the timetable to load again (the background calculation was dropped)"; state.running = null; releaseEngine(); } }
      }
      // A calculation for another kind of day or ticket mode than the wanted ones is not worth finishing: its tables have to go anyway.
      else if (state.running && !wanted.some(fitsWorker)) { state.running = null; releaseEngine(); }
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
    // The background list. jobs: as for want(); onResult(job, minutes) gets each result. An empty list ends the background
    // work; a background calculation under way is then dropped.
    wantBackground(jobs, onResult) {
      const seen = new Set();
      background.jobs = jobs.filter((job) => !seen.has(keyOf(job)) && seen.add(keyOf(job))); background.onResult = onResult || null; state.backgroundFailure = "";
      if (state.running && state.running.background && !background.jobs.some((job) => keyOf(job) === keyOf(state.running))) { state.running = null; releaseEngine(); }
      advance();
    },
    backgroundOpenCount: () => background.jobs.length,
    setBackgroundPaused(isPaused) {
      background.paused = Boolean(isPaused);
      if (background.paused && state.running && state.running.background) { state.running = null; releaseEngine(); }
      advance();
    },
    // The page was hidden or shown again: nothing runs in the background while it is hidden.
    visibilityChanged() {
      if (pageIsHidden() && state.running && state.running.background) { state.running = null; releaseEngine(); }
      advance();
    },
    releaseEngine() { if (!state.running) { releaseEngine(); onChange(); } },
  };
}
