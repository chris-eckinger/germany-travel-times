// The search by regions with an additional set beside a country, against the search over the whole timetable: every tile, 24 hours, both directions.
//     node checks/site/region_sets_check.js <site with regions.json and regions-set-*.json> <coarse|mixed> <helpers> "<name latitude longitude>;..." [to|from|both] [without]
// "Frankfurt>Paris <latitude> <longitude>" looks at Paris, another place of the list, instead of at the place itself.
// KIND=friday (or saturday, sunday) in the environment: another kind of day than the weekday. TICKET=deutschlandticket: with the D-Ticket only.
// "without": the additional sets are left out in both searches. A value that is faster than in the whole search is an error; slower ones are counted.
const path = require("node:path"), { chromium } = require("playwright"), { address, serve } = require("./serve.js");
const [folder, tileSet, helperCount, placeList, which = "both", without] = process.argv.slice(2), places = placeList.split(";").map((line) => { const [name, latitude, longitude] = line.trim().split(/\s+/); return { name, latitude: Number(latitude), longitude: Number(longitude) }; });
// "Frankfurt>Paris 50.1 8.66": the place is Frankfurt, the page looks at Paris, which has to be in the list as well.
for (const place of places) { const [name, view] = place.name.split(">"); if (view) { place.name = name; place.view = places.findIndex((other) => other.name === view); if (place.view < 0) throw new Error(view + " is not in the list"); } }
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch(), page = await browser.newPage(); if (process.env.SLOWDOWN) console.log("computer slowed down by", process.env.SLOWDOWN);
  page.on("console", (message) => console.log(message.text())); page.on("pageerror", (error) => console.log("ERROR", error.message));
  await page.route((url) => url.pathname === "/blank.html", (route) => route.fulfill({ contentType: "text/html", body: "<p>" }));
  await page.goto(address + "blank.html");
  const passed = await page.evaluate(async ({ tileSet, helperCount, places, directions, without, kindOfDay, ticketMode }) => {
    const C = await import("./countries.js"), D = await import("./data.js"), T = await import("./tiles.js"), R = await import("./regions.js"), kind = kindOfDay;
    const manifest = await D.loadManifest(), index = await C.loadCountryIndex(manifest); if (without) for (const set of index.sets) index.setsLeftOut.add(set.key);
    const countries = C.describeCountries(index, Object.keys(index.countries), manifest, tileSet === "mixed"), regions = await R.loadRegions(countries, manifest);
    if (!regions) throw new Error("the region files do not fit this site");
    console.log("sets in use: " + (countries.sets.map((set) => set.key).join(", ") || "none") + "; region files for " + (regions.sets || []).map((set) => set.key).join(", "));
    const canonical = await C.loadCanonicalStations(countries), tiles = await T.addCountryTiles(await T.loadTiles(manifest, () => {}, tileSet), countries, canonical, () => {});
    const forWorker = { isSmall: Uint8Array.from({ length: tiles.count }, (nothing, tile) => (((tiles.high[tile] >>> 20) & 15) > 8 ? 1 : 0)) }; for (const name of ["count", "homeCount", "latitudeE7", "longitudeE7", "accessOffsets", "accessStations", "accessSeconds"]) forWorker[name] = tiles[name];
    const near = ({ latitude, longitude }) => { let best = -1, least = Infinity; for (let tile = 0; tile < tiles.count; tile++) { const north = tiles.latitudeE7[tile] / 1e7 - latitude, east = (tiles.longitudeE7[tile] / 1e7 - longitude) * Math.cos(latitude * Math.PI / 180), away = north * north + east * east; if (away < least) { least = away; best = tile; } } return best; };
    const start = (file, more) => new Promise((resolve, reject) => {
      const worker = new Worker(file, { type: "module" }), tables = manifest.days[kind].tables, days = [tables.yesterday, tables.today, tables.tomorrow]; let next = 0, open = null;
      worker.onerror = (event) => reject(new Error(event.message));
      worker.onmessage = ({ data }) => { if (data.type === "ready") resolve({ worker, loadSeconds: data.loadSeconds, calculate: (tile, direction, stages) => new Promise((yes, no) => { open = { yes, no, begun: performance.now(), first: null, view: stages && new Map(), full: null, wanted: stages && stages[0].tiles.length }; worker.postMessage({ type: "calculate", identifier: ++next, tile, direction, stages }); }) });
        else if (data.type === "failed") (open ? open.no : reject)(new Error(data.text)); else if (data.type === "partial") { const now = (performance.now() - open.begun) / 1000; open.first ??= now; if (open.full === null) { data.tiles.forEach((tile, index) => open.view.set(tile, data.minutes.slice(index * 24, index * 24 + 24))); if (open.view.size === open.wanted) open.full = now; } } else if (data.type === "result") open.yes({ ...data, first: open.first, full: open.full, view: open.view, seconds: (performance.now() - open.begun) / 1000 }); };
      worker.postMessage({ type: "start", usualSpeed: 0, kindOfDay: kind, ticketMode, engineFile: manifest.engine.file, stationsFile: manifest.stations.file.file, footpathsFile: manifest.footpaths.file.file, tableFiles: days.map((day) => manifest.days[day].file.file), tableKinds: days, countries, tiles: forWorker, ...more });
    });
    const cut = await start("regionsearch.js", { regions, helperCount }), whole = await start("worker.js", {}), limits = [15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1439], colour = (minutes) => { let at = 0; while (at < limits.length && limits[at] < minutes) at++; return at; };
    console.log(`from the start to ready: by regions ${cut.loadSeconds.toFixed(1)} s, whole ${whole.loadSeconds.toFixed(1)} s`);
    const around = (centre, size) => { const away = Float64Array.from({ length: tiles.count }, (nothing, tile) => Math.hypot(tiles.latitudeE7[tile] - tiles.latitudeE7[centre], (tiles.longitudeE7[tile] - tiles.longitudeE7[centre]) * 0.68)), limit = Float64Array.from(away).sort()[size]; return Int32Array.from([...away.keys()].filter((tile) => away[tile] < limit)); };
    let allRight = true;
    for (const place of places) for (const direction of directions) {
      const viewed = place.view === undefined ? null : places[place.view];
      const tile = near(place), one = await cut.calculate(tile, direction), stages = [{ tiles: around(viewed ? near(viewed) : tile, 3000) }], again = await cut.calculate(tile, direction, stages), other = await whole.calculate(tile, direction, stages);
      let slower = 0, faster = 0, colours = 0, connected = 0, largest = 0, mostFaster = 0, example = -1, repeated = 0; const touched = new Set();
      for (let at = 0; at < one.minutes.length; at++) { const mine = one.minutes[at], real = other.minutes[at]; if (real < 1440) connected++; if (mine !== again.minutes[at]) repeated++; if (mine === real) continue; touched.add(Math.floor(at / 24)); if (example < 0) example = at; if (mine > real) { slower++; largest = Math.max(largest, mine - real); } else { faster++; mostFaster = Math.max(mostFaster, real - mine); } if (colour(mine) !== colour(real)) colours++; }
      if (faster || repeated) allRight = false;
      let changed = 0; if (again.view) for (const [at, values] of again.view) if (values.some((value, hour) => value !== again.minutes[at * 24 + hour])) changed++;
      console.log(`${place.name} ${direction}: ${tiles.count} tiles, ${connected} of ${one.minutes.length} hours with a connection; slower ${slower} (at most ${largest} min), faster ${faster} (at most ${mostFaster} min), another colour ${colours}, tiles touched ${touched.size}${example < 0 ? "" : `, first: tile ${Math.floor(example / 24)} hour ${example % 24}, ${one.minutes[example]} instead of ${other.minutes[example]}, at ${tiles.latitudeE7[Math.floor(example / 24)] / 1e7} ${tiles.longitudeE7[Math.floor(example / 24)] / 1e7}`}${repeated ? `; a second run gave ${repeated} OTHER values` : ""}. By regions ${one.seconds.toFixed(2)}, again ${again.seconds.toFixed(2)} s${one.rounds ? ` with ${one.rounds} rounds` : ""}, whole ${other.seconds.toFixed(2)} s; view around ${viewed ? viewed.name : "the place"}: first colours after ${again.first?.toFixed(2)} and ${other.first?.toFixed(2)} s, all of it after ${again.full?.toFixed(2)} and ${other.full?.toFixed(2)} s (${changed} of ${again.view.size} tiles change later); engines ${Math.round(again.memoryBytes / 1e6)} and ${Math.round(other.memoryBytes / 1e6)} MB`);
    }
    return allRight;
  }, { tileSet, helperCount: Number(helperCount), places, directions: which === "both" ? ["to", "from"] : [which], without: without === "without", kindOfDay: process.env.KIND || "weekday", ticketMode: process.env.TICKET || "all" });
  await browser.close(); server.kill(); console.log(passed ? "PASSED: no value is faster" : "FAILED"); process.exit(passed ? 0 : 1);
})().catch((error) => { console.log("FAILED", String(error.message || error).slice(0, 600)); process.exit(1); });
