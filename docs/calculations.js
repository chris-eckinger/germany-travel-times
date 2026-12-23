// Runs the calculations the page asks for in background workers and keeps their results.
// A result is 24 hourly minutes for every tile (26 MB). The most recently used ones stay in memory. While the page works
// with few places, each result is also kept in the browser's storage (storage.js; packed with a small loss, see
// compact.js) and read back from there on a later visit. With many places the single results are not kept; the page keeps their sum instead (combine.js).
// Besides what the page needs now there is a second, background list of calculations (the other views of a saved list).
// It only runs when nothing is needed now and the page is visible, and its results are handed over, not held here.
//
// Several calculations can run side by side, each in a worker with an engine and a timetable of its own (the workers
// cannot share the timetable: that needs memory shared between threads, which the site's host does not allow). How many
// is decided from what the device reports (engineLimitOf below); one is always possible. A second engine is only
// started when there is enough to do for it, and the extra engines are released soon after the work is done.
import { settings } from "./settings.js?v=359b226f75";
import { usualSpeed } from "./data.js?v=359b226f75";

const megabytes = (bytes) => Math.round(bytes / 1048576);

// How many engines this device may run side by side. Each takes about 0.4 GB while it holds Germany's timetable, and more
// with other countries: together they stay within settings.enginesMegabytes, but one is always possible.
// hops: the rides of the largest kind of day of everything in use.
//   A phone (as recognised below): one.
//   Otherwise one core stays free for the page, and the reported memory sets a ceiling: 8 GB or more (the most a
//   browser reports) allows settings.enginesSideBySide, less than that one. A browser that reports no memory at all
//   (Firefox, Safari) gets settings.enginesSideBySideWithoutMemoryFigure.
export function engineLimitOf(isPhone, cores, reportedGigabytes, hops = 0) {
  if (isPhone) return 1;
  const byMemory = reportedGigabytes === undefined ? settings.enginesSideBySideWithoutMemoryFigure : reportedGigabytes >= 8 ? settings.enginesSideBySide : 1;
  const byTimetable = hops ? Math.floor(settings.enginesMegabytes / (hops * settings.engineBytesPerHop / 1048576)) : settings.enginesSideBySide;
  return Math.max(1, Math.min(settings.enginesSideBySide, (cores || 1) - 1, byMemory, byTimetable));
}

// A phone: a touch screen of phone width, or a device that reports 4 GB of memory or less.
export const isPhoneDevice = () => Boolean((globalThis.matchMedia && matchMedia("(pointer: coarse) and (max-width: 700px)").matches) || (navigator.deviceMemory && navigator.deviceMemory <= 4));

// manifest, tiles: as loaded. onChange: called whenever the state below or a result changes.
// store: the result store of storage.js, or null.
// countries: null, or the countries in use besides Germany (countries.js).
export function createCalculations(manifest, tiles, store, onChange, countries = null) {
  const results = new Map();          // key -> { minutes, usedAt }: the results in memory
  const watched = { tile: -1, hours: new Map() };   // for the checks: the hourly minutes of one tile from every result that comes in
  let keepSingleResults = false;
  // View first: the tiles in view of a calculation under way or just finished, sent ahead by the worker.
  // key -> [{ tiles, minutes: 24 per tile of tiles, standsFor: how the page reads them (see main.js) }, ...], one per stage. The page shows them until the whole result is in its sums, then forgets them.
  const partials = new Map();
  let firstTilesSource = null, pauseBeforeTheRest = 0;
  // running: the calculation the status line tells about (the visitor's own before a background one); runningCount: all of them.
  const state = { partialCount: 0, partialStage: 0, broughtIntoMemoryCount: 0, running: null, runningCount: 0, waiting: 0, finished: [], finishedCount: 0, engine: null, loadingText: "", failure: "", backgroundFinishedCount: 0, backgroundSeconds: [], backgroundFailure: "", gaveWay: [], engineLimit: 1 };
  // The background list: jobs still to do, and who gets each result. paused: the visitor has stopped it.
  const background = { jobs: [], onResult: null, paused: false };
  const pageIsHidden = () => Boolean(globalThis.document && document.hidden);
  // The engines: { worker, kindOfDay, ticketMode, ready, running: the calculation under way or null, loadingText, loadSeconds, loadSecondsNotYetShown, memoryMegabytes, idleTimer }
  const engines = [];
  let wanted = [], nextIdentifier = 1, useCounter = 0, waitingSince = 0, waitedFor = "";

  const isPhone = isPhoneDevice();
  // The numbers in the settings are for the coarse tiles (26 MB a result); a set with more tiles holds fewer, that much larger, results.
  const resultsKeptInMemory = Math.max(1, Math.floor((isPhone ? settings.resultsKeptInMemoryOnPhones : settings.resultsKeptInMemory) * manifest.tiles.count / tiles.count));
  state.engineLimit = engineLimitOf(isPhone, navigator.hardwareConcurrency, navigator.deviceMemory, countries ? countries.mostHops : 0);
  // Results of another tile set than the page's own (mixed) carry its name, so that they never mix.
  // So do results with other countries: a trip may pass through them, so even German tiles can have other values. The mark
  // names the countries with the versions of their data; Germany's own results carry none and stay valid.
  const keySuffix = (tiles.tileSet === "mixed" ? "" : "|" + tiles.tileSet) + (countries ? countries.resultMark : "");
  const keyOf = (job) => job.identifierText + "|" + job.direction + "|" + job.kindOfDay + "|" + job.ticketMode + keySuffix;
  const keyFrom = (jobOrKey) => (typeof jobOrKey === "string" ? jobOrKey : keyOf(jobOrKey));
  // A timetable in memory serves one kind of day in one ticket mode.
  const fits = (engine, job) => job.kindOfDay === engine.kindOfDay && job.ticketMode === engine.ticketMode;
  const sameView = (first, second) => first.kindOfDay === second.kindOfDay && first.ticketMode === second.ticketMode;

  const expectedBytes = tiles.count * 24 * 2;
  const isStored = (key) => Boolean(store && store.has(key));
  const hasResult = (job) => results.has(keyOf(job)) || isStored(keyOf(job));
  // Keeps at most resultsKeptInMemory results in memory: the least recently used go, those not wanted first.
  function trimMemory() {
    const neededKeys = new Set(wanted.map(keyOf)), inMemory = [...results.entries()];
    inMemory.sort((first, second) => (neededKeys.has(first[0]) - neededKeys.has(second[0])) || first[1].usedAt - second[1].usedAt);
    for (const [key] of inMemory.slice(0, Math.max(0, inMemory.length - resultsKeptInMemory))) results.delete(key);
  }

  // What the page shows of the engines: the calculation to tell about, how many run, the timetable in memory.
  function describe() {
    const running = engines.filter((engine) => engine.running).map((engine) => engine.running).sort((first, second) => (first.background - second.background) || first.startedAt - second.startedAt);
    state.running = running[0] || null; state.runningCount = running.length;
    const ready = engines.filter((engine) => engine.ready), loading = engines.find((engine) => !engine.ready);
    state.engine = ready.length ? { kindOfDay: ready[0].kindOfDay, ticketMode: ready[0].ticketMode, loadSeconds: ready[0].loadSeconds, memoryMegabytes: Math.max(...ready.map((engine) => engine.memoryMegabytes)), count: ready.length } : null;
    state.loadingText = loading ? loading.loadingText : "";
  }
  function release(engine) {
    const index = engines.indexOf(engine);
    if (index < 0) return;
    engines.splice(index, 1);
    clearTimeout(engine.idleTimer);
    engine.worker.terminate(); engine.running = null;
  }
  function releaseAll() { for (const engine of [...engines]) release(engine); describe(); }
  function startEngine(kindOfDay, ticketMode) {
    const engine = { worker: null, kindOfDay, ticketMode, ready: false, running: null, loadingText: "Starting", loadSeconds: 0, loadSecondsNotYetShown: 0, memoryMegabytes: 0, idleTimer: null };
    state.failure = "";
    engine.worker = new Worker(new URL("worker.js?v=359b226f75", import.meta.url), { type: "module" });
    engine.worker.onmessage = (event) => receive(engine, event.data);
    engine.worker.onerror = (event) => fail(engine, "The calculation stopped: " + (event.message || "the background worker could not run") + ". The device may have too little free memory.");
    const day = manifest.days[kindOfDay];
    engine.worker.postMessage({ type: "start", usualSpeed: usualSpeed(), kindOfDay, ticketMode, engineFile: manifest.engine.file, stationsFile: manifest.stations.file.file, footpathsFile: manifest.footpaths.file.file,
      tableFiles: [day.tables.yesterday, day.tables.today, day.tables.tomorrow].map((kind) => manifest.days[kind].file.file),
      tableKinds: [day.tables.yesterday, day.tables.today, day.tables.tomorrow], countries,
      tiles: { count: tiles.count, homeCount: tiles.homeCount, latitudeE7: tiles.latitudeE7, longitudeE7: tiles.longitudeE7, accessOffsets: tiles.accessOffsets, accessStations: tiles.accessStations, accessSeconds: tiles.accessSeconds } });
    engines.push(engine);
    return engine;
  }
  function fail(engine, text) {
    if (!engines.includes(engine)) return;                    // released meanwhile
    const wasBackground = engine.running ? engine.running.background : !wanted.some((job) => !hasResult(job)) && background.jobs.length > 0;
    release(engine);
    // One of several engines failed (most likely the device has no memory for it): the others carry on, and from now on
    // the page does with as many as are left. What it was calculating is given to another engine.
    if (engines.length) { state.engineLimit = engines.length; advance(); return; }
    state.engineLimit = 1;
    // A background calculation that fails ends the background work quietly; what the visitor sees stays as it is.
    if (wasBackground) { state.backgroundFailure = text; background.jobs = []; advance(); return; }
    state.failure = text; wanted = []; state.waiting = 0;
    describe(); onChange();
  }
  function receive(engine, message) {
    if (!engines.includes(engine)) return;                    // released meanwhile
    if (message.type === "trickling") engine.isTrickling = message.isTrickling;
    else if (message.type === "loading") engine.loadingText = message.text;
    else if (message.type === "ready") { engine.ready = true; engine.loadingText = ""; engine.loadSeconds = engine.loadSecondsNotYetShown = message.loadSeconds; engine.memoryMegabytes = megabytes(message.memoryBytes); advance(); return; }
    else if (message.type === "progress" && engine.running && engine.running.identifier === message.identifier) { engine.running.step = message.step; engine.running.fraction = message.fraction; }
    else if (message.type === "partial" && engine.running && engine.running.identifier === message.identifier) {
      if (!message.stage) engine.running.firstSeconds = message.seconds;
      if (!engine.running.background) {
        const key = keyOf(engine.running), parts = message.stage ? partials.get(key) || [] : [];
        parts.push({ tiles: message.tiles, minutes: message.minutes, standsFor: engine.running.stagesStandFor[message.stage] });
        partials.set(key, parts); state.partialCount++; state.partialStage = message.stage;
        state.partialAfterView = message.stage > 0 && !engine.running.stagesStandFor[0];        // a preview that follows the tiles in view changes nothing in view
      }
    }
    else if (message.type === "result" && engine.running && engine.running.identifier === message.identifier) {
      const job = engine.running;
      engine.running = null; engine.memoryMegabytes = megabytes(message.memoryBytes);
      if (job.background) {
        // Handed over and not held here, so that it cannot push out a result the visitor is looking at.
        background.jobs = background.jobs.filter((other) => keyOf(other) !== keyOf(job));
        state.backgroundFinishedCount++; state.backgroundSeconds.unshift(message.searchSeconds + message.tilesSeconds); state.backgroundSeconds.length = Math.min(state.backgroundSeconds.length, 5);
        advance();                                             // the engine gets its next calculation before the result is worked in
        if (background.onResult) background.onResult(job, message.minutes);
        return;
      }
      results.set(keyOf(job), { minutes: message.minutes, usedAt: ++useCounter });
      if (keepSingleResults && store) store.writeSingle(keyOf(job), message.minutes);
      if (watched.tile >= 0) watched.hours.set(keyOf(job), Array.from(message.minutes.subarray(watched.tile * 24, watched.tile * 24 + 24)));
      state.finishedCount++;
      state.finished.unshift({ name: job.name, direction: job.direction, kindOfDay: job.kindOfDay, ticketMode: job.ticketMode, searchSeconds: message.searchSeconds, tilesSeconds: message.tilesSeconds,
        seconds: message.searchSeconds + message.tilesSeconds, firstSeconds: job.firstSeconds || 0, firstTileCount: job.firstTileCount || 0, stageCount: job.stageCount || 0, loadSeconds: engine.loadSecondsNotYetShown, memoryMegabytes: engine.memoryMegabytes });
      engine.loadSecondsNotYetShown = 0;
      state.finished.length = Math.min(state.finished.length, 30);
      trimMemory();
      advance(); return;
    } else if (message.type === "failed") { fail(engine, message.text); return; }
    describe(); onChange();
  }
  // Gives every free engine its next calculation, and starts or releases engines as the work at hand asks.
  function advance() {
    const underWay = new Set(engines.filter((engine) => engine.running).map((engine) => keyOf(engine.running)));
    const open = wanted.filter((job) => !hasResult(job)), openToStart = open.filter((job) => !underWay.has(keyOf(job)));
    state.waiting = openToStart.length;
    if (store) store.setSinglesHeldBack(open.length > 0);                 // results are packed for keeping once the visitor's calculations are through
    // What the visitor needs now comes first; the background list only when nothing of that is open.
    const backgroundAllowed = !open.length && !background.paused && !pageIsHidden() && background.jobs.length > 0;
    const candidates = open.length ? openToStart : backgroundAllowed ? background.jobs.filter((job) => !underWay.has(keyOf(job))) : [];
    const isBackground = !open.length;
    if (candidates.length) {
      // One view at a time: the one an engine is already loaded for, else the first in the list.
      const lead = candidates.find((job) => engines.some((engine) => fits(engine, job))) || candidates[0];
      const queue = candidates.filter((job) => sameView(job, lead));
      const busyInView = engines.filter((engine) => engine.running && fits(engine, lead)).length;
      // An engine more only pays when at least two calculations are left for it: loading a timetable takes about as long as one calculation's search.
      const limit = isBackground ? Math.min(state.engineLimit, settings.enginesSideBySideInBackground) : state.engineLimit;
      const enginesWanted = Math.max(1, Math.min(limit, Math.ceil((queue.length + busyInView) / 2)));
      // Engines that hold another timetable and have nothing to do make room.
      for (const engine of [...engines]) if (!fits(engine, lead) && !engine.running) release(engine);
      while (engines.filter((engine) => fits(engine, lead)).length < enginesWanted && engines.length < state.engineLimit) startEngine(lead.kindOfDay, lead.ticketMode);
      for (const engine of engines.filter((candidate) => candidate.ready && fits(candidate, lead)).slice(0, limit)) {
        if (!queue.length) break;
        if (engine.running) continue;
        const next = queue.shift();
        // What the visitor needs now starts with the tiles in view, when the page names some (view first).
        const stages = (!isBackground && firstTilesSource && firstTilesSource(engines.filter((other) => other.running && !other.running.background).length)) || [];
        engine.running = Object.assign({}, next, { identifier: nextIdentifier++, step: "search", fraction: 0, startedAt: performance.now(), background: isBackground, firstTileCount: stages.length ? stages[0].tiles.length : 0, stageCount: stages.length, stagesStandFor: stages.map((stage) => stage.standsFor) });
        engine.worker.postMessage({ type: "calculate", identifier: engine.running.identifier, tile: next.tile, direction: next.direction, stages: stages.map((stage) => ({ tiles: stage.tiles })), pauseBeforeTheRest: stages.length ? pauseBeforeTheRest : 0 });
        // For the checks: how long a calculation the visitor needs had to wait for the background to give way.
        if (!isBackground && waitingSince) { state.gaveWay.unshift({ seconds: (performance.now() - waitingSince) / 1000, waitedFor }); state.gaveWay.length = Math.min(state.gaveWay.length, 20); }
        if (!isBackground) waitingSince = 0;
      }
    }
    // An engine without work is released after a pause: the first one late, the extra ones soon.
    for (const [index, engine] of engines.entries()) {
      if (engine.running || !engine.ready || candidates.some((job) => fits(engine, job))) { clearTimeout(engine.idleTimer); engine.idleTimer = null; }
      else if (!engine.idleTimer) engine.idleTimer = setTimeout(() => { release(engine); describe(); onChange(); }, index === 0 ? settings.engineIdleMillisecondsBeforeRelease : settings.extraEngineIdleMillisecondsBeforeRelease);
    }
    describe(); onChange();
  }

  return {
    state,
    // jobs: [{ identifierText, tile, name, direction, kindOfDay, ticketMode }]: every result the page still needs.
    // keepSingle: whether each result is also kept in the browser's storage (few places) or not (many: the page keeps their sum).
    want(jobs, keepSingle) {
      const seen = new Set();
      wanted = jobs.filter((job) => !seen.has(keyOf(job)) && seen.add(keyOf(job))); state.failure = ""; keepSingleResults = Boolean(keepSingle);
      const openNow = wanted.filter((job) => !hasResult(job));
      let inTheWay = "";
      for (const engine of [...engines]) {
        if (!engine.running) continue;
        // Giving way: a background calculation is in the way of something the visitor needs now. It is dropped at once, and
        // the timetable is loaded afresh (about a second from the browser's cache), which is quicker than waiting for the
        // search to end. Only in its last step, the tiles, with the right timetable in memory, it is finished: that is under a second.
        if (engine.running.background) {
          if (!openNow.length) continue;
          waitingSince = waitingSince || performance.now();
          if (openNow.some((job) => fits(engine, job)) && engine.running.step === "tiles") { inTheWay = inTheWay || "the background calculation to finish its last step"; continue; }
          inTheWay = "the timetable to load again (the background calculation was dropped)"; release(engine);
        }
        // A calculation for another kind of day or ticket mode than the wanted ones is not worth finishing: its result is not what is shown now.
        else if (!wanted.some((job) => fits(engine, job))) release(engine);
      }
      if (inTheWay) waitedFor = inTheWay;
      trimMemory();
      advance();
    },
    keyOf,
    // How many calculations are still to come, the running ones included.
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
      const unpacked = await store.read(key, false, true);
      if (unpacked && unpacked.byteLength !== expectedBytes) { await store.remove(key); return null; }     // damaged: it will be calculated again
      if (!unpacked) return null;
      const minutes = new Uint16Array(unpacked);
      results.set(key, { minutes, usedAt: ++useCounter }); trimMemory();
      return minutes;
    },
    isInMemory: (jobOrKey) => results.has(keyFrom(jobOrKey)),
    // Reads kept results into memory ahead of their use (as many as memory holds), a few side by side, while nothing is calculated.
    async bringIntoMemory(keys) {
      const lacking = keys.filter((key) => !results.has(key) && isStored(key)).slice(0, resultsKeptInMemory);
      const one = async () => { for (let key = lacking.shift(); key; key = lacking.shift()) { if (wanted.some((job) => !hasResult(job))) return; if (await this.minutes(key)) { state.broughtIntoMemoryCount++; onChange(); } } };
      await Promise.all(Array.from({ length: store ? store.helperCount : 1 }, one));
    },
    // The 24 hourly minutes of one tile, when the result is in memory.
    hoursInMemory(job, tile) { const entry = results.get(keyFrom(job)); return entry ? entry.minutes.subarray(tile * 24, tile * 24 + 24) : null; },
    watched, isTrickling: () => engines.some((engine) => engine.isTrickling),
    // What a calculation does first. source(): the stages, [{ tiles: Int32Array of tile numbers, standsFor: anything,
    // handed back with the stage's partial result }, ...], or null when the whole map is to be done in one go.
    setFirstTilesSource(source) { firstTilesSource = source; },
    partials,
    // Forgets the tiles sent ahead for which keep(key) does not hold.
    forgetPartials(keep) { for (const key of [...partials.keys()]) if (!keep(key)) partials.delete(key); },
    // For the checks: the worker waits this long between the tiles in view and the rest.
    // Setting it to 0 also ends a wait that is under way.
    setPauseBeforeTheRest(milliseconds) { pauseBeforeTheRest = Math.max(0, Number(milliseconds) || 0); if (!pauseBeforeTheRest) for (const engine of engines) engine.worker.postMessage({ type: "continue" }); },
    // The background list. jobs: as for want(); onResult(job, minutes) gets each result. An empty list ends the background
    // work; background calculations under way are then dropped.
    wantBackground(jobs, onResult) {
      const seen = new Set();
      background.jobs = jobs.filter((job) => !seen.has(keyOf(job)) && seen.add(keyOf(job))); background.onResult = onResult || null; state.backgroundFailure = "";
      for (const engine of [...engines]) if (engine.running && engine.running.background && !background.jobs.some((job) => keyOf(job) === keyOf(engine.running))) release(engine);
      advance();
    },
    backgroundOpenCount: () => background.jobs.length,
    setBackgroundPaused(isPaused) {
      background.paused = Boolean(isPaused);
      if (background.paused) for (const engine of [...engines]) if (engine.running && engine.running.background) release(engine);
      advance();
    },
    // The page was hidden or shown again: nothing runs in the background while it is hidden.
    visibilityChanged() {
      if (pageIsHidden()) for (const engine of [...engines]) if (engine.running && engine.running.background) release(engine);
      advance();
    },
    releaseEngine() { if (!engines.some((engine) => engine.running)) { releaseAll(); onChange(); } },
    // For the checks and for measuring: how many engines may run side by side from now on.
    setEngineLimit(count) { state.engineLimit = Math.max(1, Math.round(count)); advance(); },
  };
}
