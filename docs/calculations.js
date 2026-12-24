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
import { settings } from "./settings.js?v=e08dcb65c4";
import { DOWNLOAD_FAILED, release as giveBack, usualSpeed } from "./data.js?v=e08dcb65c4";
import { minutesOfSmall, spreadPartial, spreadValues } from "./refine.js?v=e08dcb65c4";

const megabytes = (bytes) => Math.round(bytes / 1048576);

// How many engines this device may run side by side. Each takes about 0.4 GB while it holds Germany's timetable, and about
// twice that with every other country (hops: the rides of the largest kind of day of everything in use).
//   A phone (as recognised below): one.
//   Less than 8 GB reported: one. Otherwise as many as half the cores, up to settings.enginesSideBySide, that together stay within
//   settings.enginesMegabytes on a device that reports 8 GB (the most that older browsers report), in proportion more on one
//   that reports more, up to settings.enginesMegabytesAtMost. Small devices: up to settings.enginesOnFewCores also on all cores but one, within settings.enginesMegabytes.
//   No memory reported at all (Firefox, Safari): at most settings.enginesSideBySideWithoutMemoryFigure.
export function engineLimitOf(isPhone, cores, reportedGigabytes, hops) {
  if (isPhone || reportedGigabytes < 8) return 1;
  const within = (megabytesTogether) => Math.floor(megabytesTogether / (hops * settings.engineBytesPerHop / 1048576));
  const onHalf = Math.min(settings.enginesSideBySide, Math.floor((cores || 1) / 2), within(Math.min(settings.enginesMegabytesAtMost, settings.enginesMegabytes * (reportedGigabytes || 8) / 8)));
  const onFew = Math.min(settings.enginesOnFewCores, (cores || 1) - 1, within(settings.enginesMegabytes));
  return Math.max(1, Math.min(Math.max(onHalf, onFew), reportedGigabytes === undefined ? settings.enginesSideBySideWithoutMemoryFigure : Infinity));
}

// A phone: a touch screen of phone width, or a device that reports 4 GB of memory or less.
export const isPhoneDevice = () => Boolean((globalThis.matchMedia && matchMedia("(pointer: coarse) and (max-width: 700px)").matches) || (navigator.deviceMemory && navigator.deviceMemory <= 4));

// manifest, tiles: as loaded. onChange: called whenever the state below or a result changes.
// store: the result store of storage.js, or null.
// countries: null, or the countries in use besides Germany (countries.js).
// The name under which a result is kept: the place's tile, the view, and the tile set and countries it was calculated with.
export const resultSuffix = (tileSet, countries) => (tileSet === "mixed" ? "" : "|" + tileSet) + (countries ? countries.resultMark : "");
export const resultKey = (job, suffix) => job.identifierText + "|" + job.direction + "|" + job.kindOfDay + "|" + job.ticketMode + suffix;

// Tells why a worker stopped. The browser does not say why one did not start: without a connection its program cannot be fetched either.
function explainWorkerError(event, tell) {
  const short = "The device may have too little free memory.";
  if (event.message) { tell(event.message + ". " + short); return; }
  const lacksConnection = () => tell(DOWNLOAD_FAILED + " (worker.js: no connection)");
  if (navigator.onLine === false) lacksConnection(); else fetch(new URL("worker.js?v=e08dcb65c4", import.meta.url), { method: "HEAD", cache: "no-store" }).then(() => tell("the background worker could not run. " + short), lacksConnection);
}
// Starts an engine that loads its timetable. The timetable does not depend on the tiles, so this can happen while the page still
// loads them; the engine is ready once it has got them too (takeOver). Until then its messages are collected in received.
export function prepareEngine(manifest, kindOfDay, ticketMode, countries) {
  const engine = { worker: null, kindOfDay, ticketMode, ready: false, othersMayStart: false, running: null, loadingText: "Starting", loadSeconds: 0, loadSecondsNotYetShown: 0, memoryMegabytes: 0, idleTimer: null, received: [] };
  engine.worker = new Worker(new URL("worker.js?v=e08dcb65c4", import.meta.url), { type: "module" });
  engine.worker.onmessage = (event) => engine.received.push(event.data);
  engine.tellFailure = (text) => engine.received.push({ type: "failed", text });
  engine.worker.onerror = (event) => explainWorkerError(event, (text) => engine.tellFailure(text));       // the explanation may come after takeOver
  const day = manifest.days[kindOfDay], kinds = [day.tables.yesterday, day.tables.today, day.tables.tomorrow];
  engine.worker.postMessage({ type: "start", usualSpeed: usualSpeed(), kindOfDay, ticketMode, engineFile: manifest.engine.file, stationsFile: manifest.stations.file.file, footpathsFile: manifest.footpaths.file.file,
    tableFiles: kinds.map((kind) => manifest.days[kind].file.file), tableKinds: kinds, countries });
  return engine;
}

// engineAhead: null, or an engine that prepareEngine has started while the page was still loading its tiles.
// enginesTrial: tells the choice of the trial "engines" (settings.js).
export function createCalculations(manifest, tiles, store, onChange, countries = null, engineAhead = null, enginesTrial = () => "off") {
  // key -> { minutes, usedAt }: the results in memory. When a country got its small tiles while the page runs (refine.js), a
  // result of before has the values of the large tiles there: isSpread. ownOfSmall: the minutes of those tiles, once calculated.
  const results = new Map();
  // Calculations that lack the small tiles alone: { jobs, tiles, onResult(job, minutes), onFailure }.
  const finer = { jobs: [], tiles: null, onResult: null, onFailure: null };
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
  // The engines: { worker, kindOfDay, ticketMode, ready, othersMayStart: whether its first place has its colours in view, running: the calculation under way or null, loadingText, loadSeconds, loadSecondsNotYetShown, memoryMegabytes, idleTimer }
  const engines = [];
  let wanted = [], nextIdentifier = 1, useCounter = 0, waitingSince = 0, waitedFor = "";

  const isPhone = isPhoneDevice();
  // The numbers in the settings are for the coarse tiles (26 MB a result); a set with more tiles holds fewer, that much larger, results.
  const countKeptInMemory = () => Math.max(1, Math.floor((isPhone ? settings.resultsKeptInMemoryOnPhones : settings.resultsKeptInMemory) * manifest.tiles.count / tiles.count));
  let resultsKeptInMemory = countKeptInMemory();
  state.engineLimit = engineLimitOf(isPhone, navigator.hardwareConcurrency, navigator.deviceMemory, countries ? countries.mostHops : Math.max(...Object.values(manifest.days).map((day) => day.hops)));
  // Results of another tile set than the page's own (mixed) carry its name, so that they never mix.
  // So do results with other countries: a trip may pass through them, so even German tiles can have other values. The mark
  // names the countries with the versions of their data; Germany's own results carry none and stay valid.
  const suffix = () => resultSuffix(tiles.tileSet, countries);
  let keySuffix = suffix();
  const keyOf = (job) => resultKey(job, keySuffix);
  const keyFrom = (jobOrKey) => (typeof jobOrKey === "string" ? jobOrKey : keyOf(jobOrKey));
  // A timetable in memory serves one kind of day in one ticket mode.
  const fits = (engine, job) => job.kindOfDay === engine.kindOfDay && job.ticketMode === engine.ticketMode;
  const sameView = (first, second) => first.kindOfDay === second.kindOfDay && first.ticketMode === second.ticketMode;

  // Which tiles are small ones (H3 resolution 9), for the walks that must not cross open water.
  const smallTiles = () => { const isSmall = new Uint8Array(tiles.count); for (let tile = 0; tile < tiles.count; tile++) isSmall[tile] = ((tiles.high[tile] >>> 20) & 15) > 8 ? 1 : 0; return isSmall; };
  const tilesForWorker = () => ({ isSmall: countries ? smallTiles() : null, count: tiles.count, homeCount: tiles.homeCount, latitudeE7: tiles.latitudeE7, longitudeE7: tiles.longitudeE7, accessOffsets: tiles.accessOffsets, accessStations: tiles.accessStations, accessSeconds: tiles.accessSeconds });
  const isStored = (key) => Boolean(store && store.has(key));
  const hasResult = (job) => results.has(keyOf(job)) || isStored(keyOf(job));
  // Keeps at most resultsKeptInMemory results in memory: the least recently used go, those not wanted first.
  // Results that have left the memory here but may still be in use elsewhere: see letGo.
  let givenUp = [];
  function trimMemory() {
    const neededKeys = new Set(wanted.map(keyOf)), inMemory = [...results.entries()];
    inMemory.sort((first, second) => (neededKeys.has(first[0]) - neededKeys.has(second[0])) || first[1].usedAt - second[1].usedAt);
    for (const [key] of inMemory.slice(0, Math.max(0, inMemory.length - resultsKeptInMemory))) { givenUp.push(results.get(key).minutes); results.delete(key); }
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
  function startEngine(kindOfDay, ticketMode) { return takeOver(prepareEngine(manifest, kindOfDay, ticketMode, countries)); }
  // Gives an engine the tiles and takes its messages from here on, first those it has sent already.
  function takeOver(engine) {
    const early = engine.received;
    state.failure = "";
    engines.push(engine);
    engine.worker.postMessage({ type: "tiles", tiles: tilesForWorker(), countries });
    engine.worker.onmessage = (event) => receive(engine, event.data);
    engine.tellFailure = (text) => fail(engine, text);
    queueMicrotask(() => { for (const message of early) receive(engine, message); });       // not at once: the caller does not have these calculations yet
    return engine;
  }
  function fail(engine, text) {
    if (!engines.includes(engine)) return;                    // released meanwhile
    const wasFiner = engine.running ? engine.running.finer : !wanted.some((job) => !hasResult(job)) && finer.jobs.length > 0;
    const wasBackground = engine.running ? engine.running.background : !wanted.some((job) => !hasResult(job)) && background.jobs.length > 0;
    release(engine);
    // One of several engines failed (most likely the device has no memory for it): the others carry on, and from now on
    // the page does with as many as are left. What it was calculating is given to another engine.
    if (engines.length) { state.engineLimit = engines.length; advance(); return; }
    state.engineLimit = 1;
    // Without the small tiles' own values the page keeps showing those of the large ones.
    if (wasFiner) { const { onFailure } = finer; finer.jobs = []; if (onFailure) onFailure(text); advance(); return; }
    // A background calculation that fails ends the background work quietly; what the visitor sees stays as it is.
    if (wasBackground) { state.backgroundFailure = text; background.jobs = []; advance(); return; }
    state.failure = text; wanted = []; state.waiting = 0;
    describe(); onChange();
  }
  function letOthersStart(engine) { if (!engine.othersMayStart) { engine.othersMayStart = true; queueMicrotask(advance); } }      // after the message is dealt with
  function receive(engine, message) {
    if (!engines.includes(engine)) return;                    // released meanwhile
    if (message.type === "trickling") engine.isTrickling = message.isTrickling;
    else if (message.type === "loading") engine.loadingText = message.text;
    else if (message.type === "ready") { engine.ready = true; engine.loadingText = ""; engine.loadSeconds = engine.loadSecondsNotYetShown = message.loadSeconds; engine.memoryMegabytes = megabytes(message.memoryBytes); advance(); return; }
    else if (message.type === "progress" && engine.running && engine.running.identifier === message.identifier) { engine.running.step = message.step; engine.running.fraction = message.fraction; if (message.step === "tiles") letOthersStart(engine); }
    else if (message.type === "partial" && engine.running && engine.running.identifier === message.identifier) {
      if (!message.stage) engine.running.firstSeconds = message.seconds;
      letOthersStart(engine);
      if (!engine.running.background && !engine.running.finer) {
        const key = keyOf(engine.running), parts = message.stage ? partials.get(key) || [] : [];
        let part = { tiles: message.tiles, minutes: message.minutes, standsFor: engine.running.stagesStandFor[message.stage] };
        for (const newStart of engine.running.tilesChanged) part = spreadPartial(part, newStart);
        parts.push(part);
        partials.set(key, parts); state.partialCount++; state.partialStage = message.stage;
        state.partialAfterView = message.stage > 0 && !engine.running.stagesStandFor[0];        // a preview that follows the tiles in view changes nothing in view
      }
    }
    else if (message.type === "result" && engine.running && engine.running.identifier === message.identifier) {
      const job = engine.running;
      let minutes = message.minutes;
      for (const newStart of job.tilesChanged) minutes = spreadValues(minutes, 24, newStart);         // begun before a country got its small tiles
      engine.running = null; engine.memoryMegabytes = megabytes(message.memoryBytes); engine.othersMayStart = true;
      if (job.finer) {
        finer.jobs = finer.jobs.filter((other) => keyOf(other) !== keyOf(job));
        const entry = results.get(keyOf(job));
        if (entry && entry.isSpread) entry.ownOfSmall = message.minutes;
        const { onResult } = finer;
        advance();
        if (onResult) onResult(job, message.minutes);
        return;
      }
      if (job.background) {
        // Handed over and not held here, so that it cannot push out a result the visitor is looking at.
        background.jobs = background.jobs.filter((other) => keyOf(other) !== keyOf(job));
        state.backgroundFinishedCount++; state.backgroundSeconds.unshift(message.searchSeconds + message.tilesSeconds); state.backgroundSeconds.length = Math.min(state.backgroundSeconds.length, 5);
        advance();                                             // the engine gets its next calculation before the result is worked in
        if (background.onResult) background.onResult(job, message.minutes);
        return;
      }
      results.set(keyOf(job), { minutes, usedAt: ++useCounter, isSpread: job.tilesChanged.length > 0, keepSingle: keepSingleResults });
      if (keepSingleResults && store && !job.tilesChanged.length) store.writeSingle(keyOf(job), minutes);
      if (watched.tile >= 0) watched.hours.set(keyOf(job), Array.from(minutes.subarray(watched.tile * 24, watched.tile * 24 + 24)));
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
    const underWay = new Set(engines.filter((engine) => engine.running).map((engine) => (engine.running.finer ? "finer|" : "") + keyOf(engine.running)));
    const open = wanted.filter((job) => !hasResult(job)), openToStart = open.filter((job) => !underWay.has(keyOf(job)));
    const isFiner = !open.length && finer.jobs.length > 0, isForeground = open.length > 0 || isFiner;
    state.waiting = openToStart.length;
    if (store) store.setSinglesHeldBack(isForeground);                 // results are packed for keeping once the visitor's calculations are through
    // What the visitor needs now comes first; the background list only when nothing of that is open.
    const backgroundAllowed = !isForeground && !background.paused && !pageIsHidden() && background.jobs.length > 0;
    const candidates = open.length ? openToStart : isFiner ? finer.jobs.filter((job) => !underWay.has("finer|" + keyOf(job))) : backgroundAllowed ? background.jobs.filter((job) => !underWay.has(keyOf(job))) : [];
    const isBackground = !isForeground;
    if (candidates.length) {
      // One view at a time: the one an engine is already loaded for, else the first in the list.
      const lead = candidates.find((job) => engines.some((engine) => fits(engine, job))) || candidates[0];
      const queue = candidates.filter((job) => sameView(job, lead));
      const busyInView = engines.filter((engine) => engine.running && fits(engine, lead)).length;
      // An engine more only pays when at least two calculations are left for it: loading a timetable takes about as long as one calculation's search.
      const limit = isBackground ? Math.min(state.engineLimit, settings.enginesSideBySideInBackground) : state.engineLimit;
      // On trial: from three calculations on, an engine for each of the visitor's places, as far as the limit allows.
      const calculationsLeft = queue.length + busyInView, isOnePerPlace = enginesTrial() !== "off" && open.length > 0 && calculationsLeft >= 3;
      const enginesWanted = Math.max(1, Math.min(limit, isOnePerPlace ? calculationsLeft : Math.ceil(calculationsLeft / 2)));
      // Engines that hold another timetable and have nothing to do make room.
      for (const engine of [...engines]) if (!fits(engine, lead) && !engine.running) release(engine);
      // Two engines may load side by side from the start; more would make the first place later, so they wait until it has its colours in view.
      const inView = engines.filter((engine) => fits(engine, lead)), wantedNow = inView.some((engine) => engine.othersMayStart) ? enginesWanted : Math.min(enginesWanted, isOnePerPlace && enginesTrial() === "together" ? enginesWanted : settings.enginesAtTheStart);
      for (let count = inView.length; count < wantedNow && engines.length < state.engineLimit; count++) startEngine(lead.kindOfDay, lead.ticketMode);
      for (const engine of engines.filter((candidate) => candidate.ready && fits(candidate, lead)).slice(0, limit)) {
        if (!queue.length) break;
        if (engine.running) continue;
        const next = queue.shift();
        // What the visitor needs now starts with the tiles in view, when the page names some (view first).
        const stages = (!isBackground && !isFiner && firstTilesSource && firstTilesSource(engines.filter((other) => other.running && !other.running.background).length)) || [];
        engine.running = Object.assign({}, next, { identifier: nextIdentifier++, step: "search", fraction: 0, startedAt: performance.now(), background: isBackground, finer: isFiner, tilesChanged: [], firstTileCount: stages.length ? stages[0].tiles.length : 0, stageCount: stages.length, stagesStandFor: stages.map((stage) => stage.standsFor) });
        engine.worker.postMessage({ type: "calculate", identifier: engine.running.identifier, tile: next.tile, direction: next.direction, stages: stages.map((stage) => ({ tiles: stage.tiles })), onlyTiles: isFiner ? finer.tiles : null, pauseBeforeTheRest: stages.length ? pauseBeforeTheRest : 0 });
        // For the checks: how long a calculation the visitor needs had to wait for the background to give way.
        if (!isBackground && waitingSince) { state.gaveWay.unshift({ seconds: (performance.now() - waitingSince) / 1000, waitedFor }); state.gaveWay.length = Math.min(state.gaveWay.length, 20); }
        if (!isBackground) waitingSince = 0;
      }
    }
    // An engine without work is released after a pause: the first one late, the extra ones soon.
    for (const [index, engine] of engines.entries()) {
      if (engine.running || !engine.ready || candidates.some((job) => fits(engine, job))) { clearTimeout(engine.idleTimer); engine.idleTimer = null; }
      else if (!engine.idleTimer) engine.idleTimer = setTimeout(() => { release(engine); describe(); onChange(); }, index === 0 ? (isPhone ? settings.engineIdleMillisecondsBeforeReleaseOnPhones : settings.engineIdleMillisecondsBeforeRelease) : settings.extraEngineIdleMillisecondsBeforeRelease);
    }
    describe(); onChange();
  }

  if (engineAhead) takeOver(engineAhead);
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
        else if (![...wanted, ...finer.jobs].some((job) => fits(engine, job))) release(engine);
      }
      if (inTheWay) waitedFor = inTheWay;
      trimMemory();
      advance();
    },
    keyOf,
    // How many calculations are still to come, the running ones included.
    openCount: () => wanted.filter((job) => !hasResult(job)).length,
    finerOpenCount: () => finer.jobs.length,
    // Below, a result is named by its job or by the job's key.
    has(job) { return results.has(keyFrom(job)) || isStored(keyFrom(job)); },
    isPhone, get resultsKeptInMemory() { return resultsKeptInMemory; },
    resultsInMemory: () => results.size,
    // The 24 hourly minutes of every tile, straight from memory, or null when the result is not in memory.
    minutesInMemory(job) { const entry = results.get(keyFrom(job)); if (entry) entry.usedAt = ++useCounter; return entry ? entry.minutes : null; },
    // The same, read back from the browser's storage when needed. Resolves to null when the result is gone or damaged.
    async minutes(job) {
      const key = keyFrom(job), entry = results.get(key);
      if (entry) { entry.usedAt = ++useCounter; return entry.minutes; }
      if (!isStored(key)) return null;
      const unpacked = await store.read(key, false, true);
      if (unpacked && unpacked.byteLength !== tiles.count * 24 * 2) { await store.remove(key); return null; }     // damaged: it will be calculated again
      if (!unpacked) return null;
      const minutes = new Uint16Array(unpacked);
      results.set(key, { minutes, usedAt: ++useCounter }); trimMemory();
      return minutes;
    },
    // The same without holding the result in memory afterwards.
    async minutesInPassing(key) {
      if (results.has(key)) return results.get(key).minutes;
      const unpacked = isStored(key) ? await store.read(key, false, true) : null;
      return unpacked && unpacked.byteLength === tiles.count * 24 * 2 ? new Uint16Array(unpacked) : null;
    },
    // The page calls this when it reads no result: those given up whose minutes nobody uses any more give their memory back at once.
    letGo(isInUse) {
      const held = new Set([...results.values()].map((entry) => entry.minutes.buffer));      // by their memory: two arrays may lie in the same
      givenUp = givenUp.filter((minutes) => { if (held.has(minutes.buffer)) return false; if (isInUse(minutes) || (store && store.holds(minutes))) return true; giveBack(minutes); return false; });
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
    // A country got its small tiles (refine.js). What is at hand and what is being calculated goes on with the values of the large
    // ones there; the background work is dropped. keep(key): whether a result in memory is still of use. Returns the new name of a key.
    changeTiles(newTiles, newCountries, newStart, keep) {
      const suffixBefore = keySuffix;
      tiles = newTiles; countries = newCountries; keySuffix = suffix(); resultsKeptInMemory = countKeptInMemory();
      const renamed = (key) => key.slice(0, key.length - suffixBefore.length) + keySuffix, moved = (job) => Object.assign({}, job, { tile: newStart[job.tile] });
      const before = [...results], partialsBefore = [...partials];
      results.clear(); partials.clear(); watched.hours.clear(); finer.jobs = []; background.jobs = [];
      for (const [key, entry] of before) if (keep(key)) results.set(renamed(key), { minutes: spreadValues(entry.minutes, 24, newStart), usedAt: entry.usedAt, isSpread: true, keepSingle: keepSingleResults });
      for (const [key, parts] of partialsBefore) partials.set(renamed(key), parts.map((part) => spreadPartial(part, newStart)));
      wanted = wanted.map(moved);
      for (const engine of [...engines]) {
        if (engine.running && (engine.running.background || engine.running.finer)) { release(engine); continue; }
        if (engine.running) { Object.assign(engine.running, moved(engine.running)); engine.running.tilesChanged.push(newStart); }
        engine.worker.postMessage({ type: "tiles", tiles: tilesForWorker(), countries });
      }
      return renamed;
    },
    isSpread: (key) => Boolean(results.has(key) && results.get(key).isSpread),
    // The minutes the small tiles have themselves, for one place, or null when they have to be calculated.
    async ownMinutesOfSmall(job, small) {
      const key = keyFrom(job), entry = results.get(key);
      if (entry && entry.ownOfSmall) return entry.ownOfSmall;
      if (entry && !entry.isSpread) return minutesOfSmall(entry.minutes, small);
      if (!isStored(key)) return null;
      const unpacked = await store.read(key, false, true);
      if (!unpacked || unpacked.byteLength !== tiles.count * 24 * 2) return null;
      const own = minutesOfSmall(new Uint16Array(unpacked), small);
      if (entry && results.get(key) === entry) entry.ownOfSmall = own;
      return own;
    },
    // Calculates the small tiles alone, after what is wanted for itself and before the background.
    wantFiner(jobs, small, onResult, onFailure) { Object.assign(finer, { jobs, tiles: small, onResult: onResult || null, onFailure: onFailure || null }); advance(); },
    // The results in memory get the small tiles' own values. Those without are of no use any more.
    takeOverFiner(small) {
      for (const [key, entry] of [...results]) {
        if (!entry.isSpread) continue;
        if (!entry.ownOfSmall) { results.delete(key); continue; }
        for (let index = 0; index < small.length; index++) entry.minutes.set(entry.ownOfSmall.subarray(index * 24, index * 24 + 24), small[index] * 24);
        entry.isSpread = false; entry.ownOfSmall = null;
        if (entry.keepSingle && store && !store.has(key)) store.writeSingle(key, entry.minutes);
      }
    },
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
