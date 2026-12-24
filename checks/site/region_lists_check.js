// A list of places that is searched in parts (web/regionsearch.js: list, selected, forgetList, rest) has to give the same profiles as one fresh search for all of it.
//     node checks/site/region_lists_check.js <site with regions.json and the files of web/> <helpers> "<name latitude longitude>;..." [without]
// "without": additional sets are left out. KIND=friday (or saturday, sunday) and TICKET=deutschlandticket in the environment. At least four places. PLACES_AT_ONCE=1: less memory, more time.
const path = require("node:path"), { chromium } = require("playwright"), { address, serve } = require("./serve.js");
const [folder, helperCount, placeList, without] = process.argv.slice(2), places = placeList.split(";").map((line) => { const [name, latitude, longitude] = line.trim().split(/\s+/); return { name, latitude: Number(latitude), longitude: Number(longitude) }; });
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch(), page = await browser.newPage();
  const giveUp = setTimeout(() => { console.log("FAILED: no answer in time"); server.kill(); process.exit(1); }, Number(process.env.WAIT) || 600000);
  page.on("console", (message) => console.log(message.text()));
  await page.route((url) => url.pathname === "/blank.html", (route) => route.fulfill({ contentType: "text/html", body: "<p>" }));
  await page.goto(address + "blank.html");
  const passed = await page.evaluate(async ({ placesAtOnce, helperCount, places, without, kind, ticketMode }) => {
    const C = await import("./countries.js"), D = await import("./data.js"), T = await import("./tiles.js"), R = await import("./regions.js");
    const manifest = await D.loadManifest(), index = await C.loadCountryIndex(manifest); if (without) for (const set of index.sets) index.setsLeftOut.add(set.key);
    const countries = C.describeCountries(index, Object.keys(index.countries), manifest, false), regions = await R.loadRegions(countries, manifest);
    if (!regions) throw new Error("the region files do not fit this site");
    const canonical = await C.loadCanonicalStations(countries), tiles = await T.addCountryTiles(await T.loadTiles(manifest, () => {}, "coarse"), countries, canonical, () => {});
    if (ticketMode === "deutschlandticket") await C.addTicketLists(tiles, countries, canonical);
    const near = ({ latitude, longitude }) => { let best = -1, least = Infinity; for (let tile = 0; tile < tiles.count; tile++) { const north = tiles.latitudeE7[tile] / 1e7 - latitude, east = (tiles.longitudeE7[tile] / 1e7 - longitude) * Math.cos(latitude * Math.PI / 180), away = north * north + east * east; if (away < least) { least = away; best = tile; } } return best; };
    const given = places.map((place) => { const tile = near(place), from = tiles.accessOffsets[tile], to = tiles.accessOffsets[tile + 1]; return { stations: [...tiles.accessStations.subarray(from, to)], seconds: [...tiles.accessSeconds.subarray(from, to)] }; });
    const tables = manifest.days[kind].tables, days = [tables.yesterday, tables.today, tables.tomorrow], worker = new Worker("regionsearch.js", { type: "module" });
    let use = null, number = 0, allRight = true;
    worker.onmessage = ({ data }) => use(data); worker.onerror = (event) => console.log("ERROR", event.message);
    await new Promise((yes, no) => { use = (data) => { if (data.type === "ready") yes(); if (data.type === "failed") no(new Error(data.text)); };
      worker.postMessage({ type: "start", placesAtOnce, usualSpeed: 0, kindOfDay: kind, ticketMode, engineFile: manifest.engine.file, stationsFile: manifest.stations.file.file, footpathsFile: manifest.footpaths.file.file, tableFiles: days.map((day) => manifest.days[day].file.file), tableKinds: days, countries, tiles: null, regions, helperCount }); });
    const search = (message, isStopped) => new Promise((yes, no) => { const found = new Map(), identifier = ++number; let twice = 0;
      use = (data) => { if (data.identifier !== identifier) return; if (data.type === "failed") no(new Error(data.text));
        if (data.type === "profiles") { if (data.isFinal) { const key = `${data.region}|${data.place ?? 0}`; if (found.has(key)) twice++; found.set(key, data); } if (data.place !== undefined) worker.postMessage({ type: "taken", identifier }); }
        if (data.type === "searched") yes({ found, twice, ...data }); };
      worker.postMessage({ type: "search", identifier, ...message }); if (isStopped) worker.postMessage({ type: "stop", identifier }); });
    const refused = async (message) => { try { await search(message); return false; } catch (error) { return /has not been prepared/.test(error.message); } };
    // Which places are worked out together can leave a journey in a profile that sets off earlier and arrives at the same second as another: of no use, and left out here.
    const listsOf = ({ counts, pairs }) => { const lists = []; let at = 0; for (const count of counts) { lists.push(Array.from({ length: count }, (nothing, index) => [pairs[at + 2 * index], pairs[at + 2 * index + 1] >> 7])); at += 2 * (count + (count & 1)); } return lists; };
    const useful = (list) => { let best = Infinity; return list.slice().sort((one, other) => other[0] - one[0] || one[1] - other[1]).filter(([, arrival]) => arrival < best && ((best = arrival), true)).join(); };
    const equal = (one, other) => one.length === other.length && one.every((value, at) => value === other[at]);
    const same = (one, other) => { if (equal(one.counts, other.counts) && equal(one.pairs, other.pairs)) return true; const mine = listsOf(one), real = listsOf(other); return mine.length === real.length && mine.every((list, at) => useful(list) === useful(real[at])); };
    const check = (text, isRight) => { if (!isRight) allRight = false; console.log((isRight ? "right  " : "WRONG  ") + text); };
    for (const direction of ["to", "from"]) {
      const fresh = await search({ direction, places: given }), keys = [...fresh.found.keys()], every = [...new Set(keys.map((key) => Number(key.split("|")[0])))], half = every.filter((region, at) => at % 2 === 0), rest = every.filter((region) => !half.includes(region));
      // Every part that came is the one of the fresh search, and every region asked for came for every place asked for.
      const compare = (text, part, asked, wanted) => check(`${direction}, ${text}: ${part.found.size} profiles, ${part.seconds.toFixed(2)} s`, !part.twice && [...part.found].every(([key, data]) => wanted.includes(data.place) && same(data, fresh.found.get(key))) && asked.every((region) => wanted.every((place) => part.found.has(`${region}|${place}`))));
      const all = given.map((nothing, place) => place), some = [2, 0, 3];
      check(`${direction}, fresh search: ${fresh.found.size} profiles, ${every.length} regions, ${fresh.seconds.toFixed(2)} s, helpers ${(fresh.memoryBytes / 1048576).toFixed(0)} MB`, fresh.found.size === every.length * given.length && !fresh.twice);
      compare("half of the regions, list kept", await search({ direction, list: 1, places: given, firstRegions: half, onlyRegions: true }), half, all);
      compare("the other half, without places", await search({ direction, list: 1, firstRegions: rest, onlyRegions: true }), rest, all);
      worker.postMessage({ type: "rest" });
      compare("the other half after a rest", await search({ direction, list: 1, firstRegions: rest, onlyRegions: true }), rest, all);
      worker.postMessage({ type: "rest" }); worker.postMessage({ type: "rest" });
      compare("three places after two rests", await search({ direction, list: 1, places: given, selected: some, firstRegions: half.slice(0, 3) }), every, some);
      compare("three places, list not kept", await search({ direction, places: given, selected: some }), every, some);
      const halted = await search({ direction, list: 2, places: given }, true);
      check(`${direction}, stopped while preparing: ${halted.found.size} profiles`, halted.isStopped && halted.found.size === 0 && await refused({ direction, list: 2 }));
      compare("the same list after the stop", await search({ direction, list: 2, places: given, firstRegions: half, onlyRegions: true }), half, all);
      check(`${direction}, kept for the other direction only`, await refused({ direction: direction === "to" ? "from" : "to", list: 2 }));
      worker.postMessage({ type: "forgetList", list: 1 }); worker.postMessage({ type: "forgetList", list: 2 });
      check(`${direction}, forgotten`, await refused({ direction, list: 1 }) && await refused({ direction, list: 2 }));
      worker.postMessage({ type: "rest" });
      const alone = await search({ direction, ...given[1] });
      check(`${direction}, one place alone after a rest: ${alone.found.size} regions, ${alone.seconds.toFixed(2)} s`, alone.found.size === every.length);
    }
    return allRight;
  }, { placesAtOnce: Number(process.env.PLACES_AT_ONCE) || 0, helperCount: Number(helperCount), places, without: without === "without", kind: process.env.KIND || "weekday", ticketMode: process.env.TICKET || "all" });
  clearTimeout(giveUp); await browser.close(); server.kill(); console.log(passed ? "PASSED" : "FAILED"); process.exit(passed ? 0 : 1);
})().catch((error) => { console.log("FAILED", String(error.message || error).slice(0, 600)); process.exit(1); });
