// The profiles the search by regions hands to the page (message "search", for one place and for a list), with an additional set beside a country: every tile is
// worked out from them and compared with the search over the whole timetable.
//     node checks/site/region_sets_profiles_check.js <site as in region_sets_check.js> <helpers> "<name latitude longitude>;..." [without]
// KIND=friday (or saturday, sunday) in the environment: another kind of day than the weekday.
const path = require("node:path"), { chromium } = require("playwright"), { address, serve } = require("./serve.js");
const [folder, helperCount, placeList, without] = process.argv.slice(2), places = placeList.split(";").map((line) => { const [name, latitude, longitude] = line.trim().split(/\s+/); return { name, latitude: Number(latitude), longitude: Number(longitude) }; });
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch(), page = await browser.newPage();
  page.on("console", (message) => console.log(message.text()));
  await page.route((url) => url.pathname === "/blank.html", (route) => route.fulfill({ contentType: "text/html", body: "<p>" }));
  await page.goto(address + "blank.html");
  const passed = await page.evaluate(async ({ helperCount, places, without, kindOfDay }) => {
    const C = await import("./countries.js"), D = await import("./data.js"), T = await import("./tiles.js"), R = await import("./regions.js"), W = await import("./directwalk.js"), kind = kindOfDay;
    const manifest = await D.loadManifest(), index = await C.loadCountryIndex(manifest); if (without) for (const set of index.sets) index.setsLeftOut.add(set.key);
    const countries = C.describeCountries(index, Object.keys(index.countries), manifest, false), regions = await R.loadRegions(countries, manifest);
    const canonical = await C.loadCanonicalStations(countries), tiles = await T.addCountryTiles(await T.loadTiles(manifest, () => {}, "coarse"), countries, canonical, () => {});
    const forWorker = { isSmall: new Uint8Array(tiles.count) }; for (const name of ["count", "homeCount", "latitudeE7", "longitudeE7", "accessOffsets", "accessStations", "accessSeconds"]) forWorker[name] = tiles[name];
    // The region of each station, and the numbers of a region's stations in the order of its profiles.
    const parts = async (file) => new Uint8Array(await new Response(new Blob([await D.fetchDataFile(file)]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
    const general = await parts(regions.partOfStation), sets = regions.sets || [], stationTotal = general.length + sets.reduce((sum, set) => sum + set.stationCount, 0), regionOf = new Int32Array(stationTotal); regionOf.set(general);
    let regionCount = regions.regions.length; for (const set of sets) { (await parts(set.partOfStation)).forEach((part, station) => { regionOf[set.offset + station] = regionCount + part; }); regionCount += set.regions.length; }
    const sizes = new Int32Array(regionCount); for (const region of regionOf) sizes[region]++;
    const starts = new Int32Array(regionCount + 1); for (let region = 0; region < regionCount; region++) starts[region + 1] = starts[region] + sizes[region];
    const next = starts.slice(), order = Int32Array.from(regionOf, (region) => next[region]++);
    const near = ({ latitude, longitude }) => { let best = -1, least = Infinity; for (let tile = 0; tile < tiles.count; tile++) { const north = tiles.latitudeE7[tile] / 1e7 - latitude, east = (tiles.longitudeE7[tile] / 1e7 - longitude) * Math.cos(latitude * Math.PI / 180), away = north * north + east * east; if (away < least) { least = away; best = tile; } } return best; };
    const tables = manifest.days[kind].tables, days = [tables.yesterday, tables.today, tables.tomorrow], onMessage = (worker, use) => { worker.onmessage = ({ data }) => use(data); };
    const start = (file, more) => new Promise((resolve, reject) => { const worker = new Worker(file, { type: "module" }); worker.onerror = (event) => reject(new Error(event.message)); onMessage(worker, (data) => { if (data.type === "ready") resolve(worker); else if (data.type === "failed") reject(new Error(data.text)); });
      worker.postMessage({ type: "start", usualSpeed: 0, kindOfDay: kind, ticketMode: "all", engineFile: manifest.engine.file, stationsFile: manifest.stations.file.file, footpathsFile: manifest.footpaths.file.file, tableFiles: days.map((day) => manifest.days[day].file.file), tableKinds: days, countries, tiles: forWorker, ...more }); });
    const cut = await start("regionsearch.js", { regions, helperCount }), whole = await start("worker.js", {}); let number = 0;
    const search = (message) => new Promise((yes, no) => { const found = [], identifier = ++number; onMessage(cut, (data) => { if (data.type === "failed") no(new Error(data.text)); if (data.type === "profiles" && data.isFinal) { found.push(data); if (message.places) cut.postMessage({ type: "taken", identifier }); } if (data.type === "searched") yes({ found, ...data }); }); cut.postMessage({ type: "search", identifier, ...message }); });
    const calculate = (tile, direction) => new Promise((yes, no) => { onMessage(whole, (data) => { if (data.type === "failed") no(new Error(data.text)); if (data.type === "result") yes(data.minutes); }); whole.postMessage({ type: "calculate", identifier: ++number, tile, direction }); });
    // All tiles from the profiles, by the helper's own work for tiles between regions.
    const reckoner = new Worker("regionhelper.js", { type: "module" }), ask = (message) => new Promise((yes, no) => { onMessage(reckoner, (data) => (data.error ? no(new Error(data.error)) : yes(data))); reckoner.postMessage({ id: ++number, ...message }); });
    await ask({ job: "start", engineFile: regions.engine, changeRows: regions.rows, usualSpeed: 0 });
    const isAbroad = Uint8Array.from({ length: tiles.count }, (nothing, tile) => (tile >= tiles.homeCount ? 1 : 0)), stations = Int32Array.from(tiles.accessStations, (station) => order[station]);
    let mostEntries = 4096; for (let first = 0; first < tiles.count; first += 256) mostEntries = Math.max(mostEntries, tiles.accessOffsets[Math.min(first + 4096, tiles.count)] - tiles.accessOffsets[first]);
    const fromProfiles = async (tile, direction, found) => {
      const profiles = Array.from(sizes, (size) => ({ lengths: new Int32Array(size), pairs: new Int32Array(0) })), seen = new Set();
      for (const { region, counts, pairs } of found) { if (seen.has(region) || counts.length !== sizes[region]) throw new Error("region " + region + " came twice or with another number of stations"); seen.add(region);
        const tight = new Int32Array(2 * counts.reduce((sum, count) => sum + count, 0)); let from = 0, to = 0; for (const count of counts) { tight.set(pairs.subarray(from, from + 2 * count), to); from += 2 * (count + (count & 1)); to += 2 * count; } if (from !== pairs.length) throw new Error("region " + region + ": the pairs do not fit the counts"); profiles[region] = { lengths: Int32Array.from(counts), pairs: tight }; }
      if (seen.size !== regionCount) throw new Error(`${seen.size} of ${regionCount} regions came`);
      const place = { latitudeE7: tiles.latitudeE7[tile], longitudeE7: tiles.longitudeE7[tile], isAbroad: tile >= tiles.homeCount, gaps: W.gapsAround({ ...forWorker }, tile) };
      return (await ask({ job: "between", direction: direction === "from" ? 1 : 0, profiles, tiles: { count: tiles.count, latitudeE7: tiles.latitudeE7, longitudeE7: tiles.longitudeE7, isAbroad, offsets: tiles.accessOffsets, stations, seconds: tiles.accessSeconds }, place, mostEntries })).minutes;
    };
    let allRight = true;
    for (const direction of ["to", "from"]) {
      const accessOf = (tile) => { const from = tiles.accessOffsets[tile], to = tiles.accessOffsets[tile + 1]; return { stations: [...tiles.accessStations.subarray(from, to)], seconds: [...tiles.accessSeconds.subarray(from, to)] }; };
      const list = await search({ direction, places: places.map((place) => accessOf(near(place))) });
      for (const [index, place] of places.entries()) {
        const tile = near(place), one = await search({ direction, ...accessOf(tile) }), real = await calculate(tile, direction), results = [];
        for (const found of [one.found, list.found.filter((part) => part.place === index)]) { const mine = await fromProfiles(tile, direction, found); let slower = 0, faster = 0; for (let at = 0; at < real.length; at++) if (mine[at] > real[at]) slower++; else if (mine[at] < real[at]) faster++; results.push(`slower ${slower}, faster ${faster}`); if (faster) allRight = false; }
        console.log(`${place.name} ${direction}: alone (first finished region after ${Math.min(...one.found.map((part) => part.seconds)).toFixed(2)} s, region with the place after ${one.found.find((part) => part.region === regionOf[accessOf(tile).stations[0]])?.seconds.toFixed(2)} s, all ${one.seconds.toFixed(2)} s, ${one.rounds || 0} rounds) ${results[0]}; in the list of ${places.length} (${list.seconds.toFixed(2)} s, ${list.rounds || 0} rounds) ${results[1]}; of ${real.length} hours`);
      }
    }
    return allRight;
  }, { helperCount: Number(helperCount), places, without: without === "without", kindOfDay: process.env.KIND || "weekday" });
  await browser.close(); server.kill(); console.log(passed ? "PASSED: no value is faster" : "FAILED"); process.exit(passed ? 0 : 1);
})().catch((error) => { console.log("FAILED", String(error.message || error).slice(0, 600)); process.exit(1); });
