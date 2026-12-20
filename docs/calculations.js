// Runs the calculations the page asks for, one at a time, in the background worker, and keeps their results.
import { settings } from "./settings.js?v=d611da846d";

const megabytes = (bytes) => Math.round(bytes / 1048576);

// manifest, tiles: as loaded. onChange: called whenever the state below or a result changes.
export function createCalculations(manifest, tiles, onChange) {
  const results = new Map();          // key -> { minutes, usedAt }
  const state = { running: null, waiting: 0, finished: [], engine: null, loadingText: "", failure: "" };
  let wanted = [], worker = null, workerKind = null, workerTicketMode = null, workerReady = false, idleTimer = null, nextIdentifier = 1, useCounter = 0, loadSecondsNotYetShown = 0;

  // A phone: a touch screen of phone width, or a device that reports 4 GB of memory or less.
  const isPhone = (globalThis.matchMedia && matchMedia("(pointer: coarse) and (max-width: 700px)").matches) || (navigator.deviceMemory && navigator.deviceMemory <= 4);
  const spareResultsKept = isPhone ? settings.resultsKeptBeyondTheNeededOnesOnPhones : settings.resultsKeptBeyondTheNeededOnes;
  const keyOf = (job) => job.identifierText + "|" + job.direction + "|" + job.kindOfDay + "|" + job.ticketMode;
  // The timetable in memory serves one kind of day in one ticket mode.
  const fitsWorker = (job) => job.kindOfDay === workerKind && job.ticketMode === workerTicketMode;

  function releaseEngine() {
    if (worker) worker.terminate();
    worker = null; workerKind = null; workerTicketMode = null; workerReady = false; state.engine = null; state.loadingText = "";
  }
  function startWorker(kindOfDay, ticketMode) {
    releaseEngine();
    workerKind = kindOfDay; workerTicketMode = ticketMode; state.loadingText = "Starting"; state.failure = "";
    worker = new Worker(new URL("worker.js?v=d611da846d", import.meta.url), { type: "module" });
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
      state.engine.memoryMegabytes = megabytes(message.memoryBytes);
      state.finished.unshift({ name: job.name, direction: job.direction, kindOfDay: job.kindOfDay, ticketMode: job.ticketMode, searchSeconds: message.searchSeconds, tilesSeconds: message.tilesSeconds,
        seconds: (performance.now() - job.startedAt) / 1000, loadSeconds: loadSecondsNotYetShown, memoryMegabytes: state.engine.memoryMegabytes });
      loadSecondsNotYetShown = 0;
      state.finished.length = Math.min(state.finished.length, 30);
      state.running = null;
      advance(); return;
    } else if (message.type === "failed") { fail(message.text); return; }
    onChange();
  }
  function dropUnneededResults() {
    const neededKeys = new Set(wanted.map(keyOf)), spare = [...results.entries()].filter(([key]) => !neededKeys.has(key)).sort((first, second) => second[1].usedAt - first[1].usedAt);
    for (const [key] of spare.slice(spareResultsKept)) results.delete(key);
  }
  // Starts the next calculation that is wanted and not done yet.
  function advance() {
    clearTimeout(idleTimer);
    const open = wanted.filter((job) => !results.has(keyOf(job)));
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

  return {
    state,
    // jobs: [{ identifierText, tile, name, direction, kindOfDay, ticketMode }]: everything the current view needs.
    want(jobs) {
      wanted = jobs; state.failure = "";
      // A calculation for another kind of day or ticket mode than the wanted ones is not worth finishing: its tables have to go anyway.
      if (state.running && !wanted.some(fitsWorker)) { state.running = null; releaseEngine(); }
      else if (!state.running && worker && wanted.length && !wanted.some((job) => fitsWorker(job) && !results.has(keyOf(job))) && wanted.some((job) => !results.has(keyOf(job)))) releaseEngine();
      dropUnneededResults();
      advance();
    },
    resultOf(job) { const result = results.get(keyOf(job)); if (result) result.usedAt = ++useCounter; return result ? result.minutes : null; },
    releaseEngine() { if (!state.running) { releaseEngine(); onChange(); } },
  };
}
