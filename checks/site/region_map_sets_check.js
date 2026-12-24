// The region map (web/regionmap.js) with an additional set, against the search of the published page over the whole timetables: every tile in view, 24 hours.
//     node checks/site/region_map_sets_check.js <folder with new/ and reference/> [laptop|phone] ["<name latitude longitude>;..." the places] ["<name latitude longitude>;..." the views] [without]
// More places than the page names one by one (13 or more): a long list, of which the page keeps only sums; then the means of four single hours are compared.
// new/: the page's modules with regions/ (build_regions.mjs, build_set_regions.mjs), regions.json, regions-set-*.json; reference/: a published site made from the same data.
// DIRECTION=to (from): only that one. KIND=friday (saturday, sunday), TICKET=deutschlandticket: as in region_sets_check.js. SPAN: degrees of latitude in view (0.9). MISSING=<file name part>: that file cannot be
// loaded; the map then has to go on without the set. "without": the set is left out in the reference; new/ has to be without its files, or MISSING says which are.
const path = require("node:path"), { chromium } = require("playwright"), { address, serve } = require("./serve.js");
const [folder, size = "laptop", placeList = "Paris 48.8586 2.3470;Lyon 45.7578 4.8320;Frankfurt 50.1071 8.6638", viewList = placeList, without] = process.argv.slice(2), read = (list) => list.split(";").map((line) => { const [name, latitude, longitude] = line.trim().split(/\s+/); return { name, latitude: Number(latitude), longitude: Number(longitude) }; });
const kind = process.env.KIND || "weekday", ticketMode = process.env.TICKET || "all", missing = process.env.MISSING || "";
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch({ args: ["--js-flags=--max-old-space-size=8000"] }), context = await browser.newContext(), errors = [];
  await context.route((url) => url.pathname.endsWith("/blank.html"), (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html><script src=\"vendor/h3-js.umd.js\"></script>" }));
  if (missing) await context.route((url) => url.pathname.startsWith("/new/") && url.pathname.includes(missing), (route) => route.abort());
  const open = async (name) => { const page = await context.newPage(); page.on("console", (message) => { if (message.type() === "log") console.log(message.text()); }); page.on("pageerror", (error) => errors.push(error.message)); await page.goto(address + name + "/blank.html"); return page; };
  const map = await open("new"), reference = await open("reference"), places = read(placeList), views = read(viewList);
  // The published page's search, asked for whole results; compares what the map sends.
  await reference.evaluate(async ({ kind, ticketMode, without }) => {
    const C = await import("./countries.js"), D = await import("./data.js"), T = await import("./tiles.js"), manifest = await D.loadManifest(), index = await C.loadCountryIndex(manifest); if (without) for (const set of index.sets) index.setsLeftOut.add(set.key);
    const countries = C.describeCountries(index, Object.keys(index.countries), manifest, true), canonical = await C.loadCanonicalStations(countries), tiles = await T.addCountryTiles(await T.loadTiles(manifest, () => {}, "mixed"), countries, canonical, () => {});
    const forWorker = { isSmall: Uint8Array.from({ length: tiles.count }, (nothing, tile) => (((tiles.high[tile] >>> 20) & 15) > 8 ? 1 : 0)) }; for (const name of ["count", "homeCount", "latitudeE7", "longitudeE7", "accessOffsets", "accessStations", "accessSeconds"]) forWorker[name] = tiles[name];
    const tables = manifest.days[kind].tables, days = [tables.yesterday, tables.today, tables.tomorrow], worker = new Worker("worker.js", { type: "module" }); let waiting = null, next = 0;
    await new Promise((resolve, reject) => { waiting = { resolve, reject }; worker.onerror = (event) => waiting.reject(new Error(event.message)); worker.onmessage = ({ data }) => { if (data.type === "ready" || data.type === "result") waiting.resolve(data); else if (data.type === "failed") waiting.reject(new Error(data.text)); };
      worker.postMessage({ type: "start", usualSpeed: 0, kindOfDay: kind, ticketMode, engineFile: manifest.engine.file, stationsFile: manifest.stations.file.file, footpathsFile: manifest.footpaths.file.file, tableFiles: days.map((day) => manifest.days[day].file.file), tableKinds: days, countries, tiles: forWorker }); });
    const results = new Map(), find = (high, low) => { const wanted = new Map(); for (let at = 0; at < high.length; at++) wanted.set(high[at] * 4294967296 + low[at], at); const found = new Int32Array(high.length).fill(-1); for (let tile = 0; tile < tiles.count; tile++) { const at = wanted.get(tiles.high[tile] * 4294967296 + tiles.low[tile]); if (at !== undefined) found[at] = tile; } return found; };
    globalThis.calculate = async (direction, cells) => { for (const { name, high, low } of cells) { const [tile] = find([high], [low]); if (tile < 0) throw new Error("no tile at " + name); const result = await new Promise((resolve, reject) => { waiting = { resolve, reject }; worker.postMessage({ type: "calculate", identifier: ++next, tile, direction }); }); results.set(name, result.minutes); } };
    const setFirst = countries.sets.length ? countries.sets[0].offset : Infinity;
    globalThis.answers = [];
    const waitingParts = []; globalThis.compareAll = () => { for (const one of waitingParts.splice(0)) compare(one); };
    new BroadcastChannel("minutes").onmessage = ({ data }) => { waitingParts.push(data); }; globalThis.waitingCount = () => waitingParts.length;
    const compare = ({ high, low, minutes, means }) => {
      const found = find(high, low), nearSet = found.reduce((sum, tile) => { for (let entry = tiles.accessOffsets[tile]; entry < tiles.accessOffsets[tile + 1]; entry++) if (tiles.accessStations[entry] >= setFirst) return sum + 1; return sum; }, 0);
      const answer = { tiles: high.length, lost: found.filter((tile) => tile < 0).length, nearSet, places: {} };
      for (const [name, own] of Object.entries(minutes)) { const real = results.get(name); let slower = 0, faster = 0, most = 0, connected = 0, example = ""; for (let at = 0; at < found.length; at++) for (let hour = 0; hour < 24; hour++) { const one = own[24 * at + hour], other = real[24 * found[at] + hour]; if (other < 1440) connected++; if (one === other) continue; if (one > other) slower++; else faster++; most = Math.max(most, Math.abs(one - other)); example = example || `${one} instead of ${other} at ${tiles.latitudeE7[found[at]] / 1e7} ${tiles.longitudeE7[found[at]] / 1e7} hour ${hour}`; } answer.places[name] = { connected, slower, faster, most, example }; }
      for (const [hour, own] of Object.entries(means || {})) {
        let different = 0, most = 0, connected = 0, example = "";
        for (let at = 0; at < found.length; at++) { let sum = 0; for (const minutes of results.values()) { const value = minutes[24 * found[at] + Number(hour)]; sum = value >= 1440 ? NaN : sum + value; } const real = sum / results.size; if (real === real) connected++; if (real === real ? Math.abs(own[at] - real) < 0.01 : own[at] !== own[at]) continue; different++; most = Math.max(most, Math.abs(own[at] - real) || 0); example = example || `${own[at]} instead of ${real} at ${tiles.latitudeE7[found[at]] / 1e7} ${tiles.longitudeE7[found[at]] / 1e7}`; }
        answer.places[`mean of ${results.size} places, hour ${hour}`] = { connected, slower: different, faster: 0, most, example };
      }
      answers.push(answer);
    };
  }, { kind, ticketMode, without: without === "without" });
  let passed = true, compared = 0, proved = 0;
  for (const direction of process.env.DIRECTION ? [process.env.DIRECTION] : ["to", "from"]) {
    const cells = await map.evaluate(async ({ places, direction, kind, ticketMode, isPhone, span, first }) => {
      const { createRegionMap } = await import("./regionmap.js"), D = await import("./data.js"), C = await import("./countries.js"), { openRegions } = await import("./regionsets.js");
      if (!globalThis.map) {
        globalThis.look = { box: null, at: ({ latitude, longitude }) => { look.box = { south: latitude - span / 2, north: latitude + span / 2, west: longitude - span / 1.3, east: longitude + span / 1.3 }; } }; look.at(first);
        const getRegions = async (mark) => { const manifest = await D.loadManifest(); globalThis.opened = await openRegions(await C.loadCountryIndex(manifest), manifest, mark); return opened; };
        globalThis.map = await createRegionMap({ mapView: { box: () => look.box, map: { getZoom: () => 12 } }, isPhone, getRegions, onChange() {} });
      }
      globalThis.pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)); look.at(first);
      await map.tiles.bring(places.map((place) => [place.latitude, place.longitude]));
      globalThis.jobs = places.map((place) => { const tile = map.tiles.at(place.latitude, place.longitude); return { key: [map.tiles.idText(tile), direction, kind, ticketMode].join("|"), tile, direction, kindOfDay: kind, ticketMode, weight: 1, name: place.name }; });
      globalThis.begun = performance.now(); map.want(jobs);
      return jobs.map(({ name, tile }) => { const text = map.tiles.idText(tile); return { name, high: parseInt(text.slice(0, -8), 16), low: parseInt(text.slice(-8), 16) }; });
    }, { places, direction, kind, ticketMode, isPhone: size === "phone", span: Number(process.env.SPAN) || 0.9, first: views[0] });
    const seen = [];
    for (const view of views) seen.push(await map.evaluate(async ({ view, isFirst }) => {
      const from = isFirst ? begun : performance.now(); if (!isFirst) { look.at(view); map.moved(); }
      while (!map.state.failure && !(map.state.isDone && map.isComplete()) && performance.now() - from < 90000) await pause(20);
      const seconds = (performance.now() - from) / 1000, parts = [], { settings } = await import("./settings.js"), isLong = jobs.length > settings.severalMostPlaces;
      for (const [, held] of map.chunks) for (const name of ["a", "b", "c"]) if (held[name] && held[name].geometry && (isLong ? held[name].sums && held[name].sums.placeCount === jobs.length : jobs.every((job) => held[name].minutes.has(job.key)))) parts.push(held[name]);
      const count = parts.reduce((sum, part) => sum + part.geometry.count, 0), high = new Uint32Array(count), low = new Uint32Array(count), minutes = isLong ? {} : Object.fromEntries(jobs.map((job) => [job.name, new Uint16Array(24 * count)])), means = isLong ? Object.fromEntries([3, 8, 13, 22].map((hour) => [hour, new Float32Array(count)])) : null; let at = 0;
      for (const { geometry, minutes: own, sums } of parts) { high.set(geometry.high, at); low.set(geometry.low, at); if (isLong) for (const hour in means) means[hour].set(sums.values(Array.from({ length: 24 }, (_, one) => (one === Number(hour) ? 1 : 0))), at); else for (const job of jobs) minutes[job.name].set(own.get(job.key), 24 * at); at += geometry.count; }
      new BroadcastChannel("minutes").postMessage({ high, low, minutes, means }); const middle = map.tiles.at(view.latitude, view.longitude);
      return { name: view.name, seconds, failure: map.state.failure || (map.state.isDone ? "" : "not complete after 90 s"), sets: opened ? opened.tileSets.map((set) => set.key) : null, leftOut: opened && opened.setsLeftOut, searchSeconds: map.state.searchSeconds.slice(), nearest: map.tiles.firstStation(middle) };
    }, { view, isFirst: view === views[0] }));
    for (const one of seen) if (one.failure) { passed = false; console.log(`FAILED ${direction}, view of ${one.name}: ${one.failure}`); }
    const answers = await reference.evaluate(async ({ direction, cells, count }) => { await calculate(direction, cells); for (let waited = 0; waitingCount() < count && waited < 100; waited++) await new Promise((resolve) => setTimeout(resolve, 100)); compareAll(); return answers.splice(0); }, { direction, cells, count: seen.length });
    answers.forEach((answer, number) => { const one = seen[number]; if (!answer.tiles || answer.lost) passed = false;
      console.log(`${direction}, view of ${one.name}: ${answer.tiles} tiles${answer.lost ? `, ${answer.lost} UNKNOWN` : ""}, ${answer.nearSet} with walks to the set; complete after ${one.seconds.toFixed(1)} s; sets ${(one.sets || []).join() || "none"}${one.leftOut && one.leftOut.length ? ", left out " + one.leftOut.join() : ""}; nearest station ${one.nearest}`);
      for (const [name, { connected, slower, faster, most, example }] of Object.entries(answer.places)) { compared += (name.startsWith("mean of") ? 1 : 24) * answer.tiles; if (slower || faster) passed = false; if (connected) proved++; else console.log(`    ${name}: no connection anywhere, so this shows nothing`); console.log(`    ${name}: ${connected} hours with a connection, slower ${slower}, faster ${faster}${most ? `, at most ${most} min, first: ${example}` : ""}`); } });
    if (answers.length !== seen.length) passed = false;
  }
  if (!proved) { passed = false; console.log("FAILED: nothing in view is connected with the places"); }
  if (errors.length) { passed = false; console.log("ERRORS", errors.slice(0, 5)); }
  await browser.close(); server.kill(); console.log(passed ? `PASSED: ${compared} values, none different` : "FAILED"); process.exit(passed ? 0 : 1);
})().catch((error) => { console.log("FAILED", String(error.stack || error).slice(0, 900)); process.exit(1); });
