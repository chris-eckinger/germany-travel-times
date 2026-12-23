// When is everything near a place final in the search by regions? For each place: seconds until all regions whose stations serve a tile within 60, 100 and 150 km are final, and until the end.
//     node region_times.js REPOSITORY SITE HELPERS "<name latitude longitude>;..."      REPOSITORY: a copy of the branch with checks/site; SITE: the page with regions.json and its files
const path = require("node:path"), { chromium } = require("playwright"), [repository, folder, helperCount, placeList] = process.argv.slice(2), { address, serve } = require(path.resolve(repository, "checks/site/serve.js"));
const places = placeList.split(";").map((line) => { const [name, latitude, longitude] = line.trim().split(/\s+/); return { name, latitude: Number(latitude), longitude: Number(longitude) }; });
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch(), page = await browser.newPage();
  page.on("console", (message) => console.log(message.text()));
  await page.route((url) => url.pathname === "/blank.html", (route) => route.fulfill({ contentType: "text/html", body: "<p>" }));
  await page.goto(address + "blank.html");
  await page.evaluate(async ({ helperCount, places }) => {
    const C = await import("./countries.js"), D = await import("./data.js"), T = await import("./tiles.js"), R = await import("./regions.js"), kind = "weekday";
    const manifest = await D.loadManifest(), index = await C.loadCountryIndex(manifest), countries = C.describeCountries(index, Object.keys(index.countries), manifest, false), regions = await R.loadRegions(countries, manifest);
    if (!regions) throw new Error("the region files do not fit this site");
    const canonical = await C.loadCanonicalStations(countries), tiles = await T.addCountryTiles(await T.loadTiles(manifest, () => {}, "coarse"), countries, canonical, () => {});
    const regionOf = new Uint8Array(await new Response(new Blob([await D.fetchDataFile(regions.partOfStation)]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer()), regionCount = regions.regions.length;
    const tables = manifest.days[kind].tables, days = [tables.yesterday, tables.today, tables.tomorrow], tile$ = { isSmall: new Uint8Array(tiles.count) }; for (const name of ["count", "homeCount", "latitudeE7", "longitudeE7", "accessOffsets", "accessStations", "accessSeconds"]) tile$[name] = tiles[name];
    const worker = new Worker("regionsearch.js", { type: "module" }); let use = null; worker.onmessage = ({ data }) => use(data);
    await new Promise((yes, no) => { use = (data) => { if (data.type === "ready") yes(); else if (data.type === "failed") no(new Error(data.text)); }; worker.postMessage({ type: "start", usualSpeed: 0, kindOfDay: kind, ticketMode: "all", engineFile: manifest.engine.file, stationsFile: manifest.stations.file.file, footpathsFile: manifest.footpaths.file.file, tableFiles: days.map((day) => manifest.days[day].file.file), tableKinds: days, countries, tiles: tile$, regions, helperCount }); });
    let number = 0; const sums = {};
    for (let round = 0; round < 2; round++) for (const { name, latitude, longitude } of places) {
      const away = Float64Array.from({ length: tiles.count }, (nothing, tile) => Math.hypot((tiles.latitudeE7[tile] / 1e7 - latitude) * 110.6, (tiles.longitudeE7[tile] / 1e7 - longitude) * 111.3 * Math.cos(latitude * Math.PI / 180)));
      let place = 0; for (let tile = 1; tile < tiles.count; tile++) if (away[tile] < away[place]) place = tile;
      const nearest = new Float64Array(regionCount).fill(Infinity); let served = 0;                    // of each region the nearest tile that one of its stations serves
      for (let tile = 0; tile < tiles.count; tile++) for (let at = tiles.accessOffsets[tile]; at < tiles.accessOffsets[tile + 1]; at++) { const region = regionOf[tiles.accessStations[at]]; if (away[tile] < nearest[region]) nearest[region] = away[tile]; }
      const firstRegions = [...nearest.keys()].filter((region) => nearest[region] < Infinity).sort((one, other) => nearest[one] - nearest[other]), from = tiles.accessOffsets[place], to = tiles.accessOffsets[place + 1], access = { stations: [...tiles.accessStations.subarray(from, to)], seconds: [...tiles.accessSeconds.subarray(from, to)] };
      for (const direction of ["from", "to"]) {
        const done = new Map(), begun = performance.now(), identifier = ++number;
        await new Promise((yes, no) => { use = (data) => { if (data.type === "failed") no(new Error(data.text)); else if (data.type === "profiles" && data.isFinal) done.set(data.region, (performance.now() - begun) / 1000); else if (data.type === "searched") yes(); }; worker.postMessage({ type: "search", identifier, direction, ...access, firstRegions }); });
        const total = (performance.now() - begun) / 1000, until = (km) => { const needed = firstRegions.filter((region) => nearest[region] < km); return [Math.max(...needed.map((region) => done.get(region))), needed.length]; };
        if (!round) continue;                                                                        // the first round only loads the files
        const row = [60, 100, 150].map(until); (sums[direction] ||= []).push([...row.map(([seconds]) => seconds), Math.min(...done.values()), total]);
        console.log(`${name} ${direction}: first region ${Math.min(...done.values()).toFixed(2)} s; ` + row.map(([seconds, count], at) => `${[60, 100, 150][at]} km ${seconds.toFixed(2)} s (${count} regions)`).join("; ") + `; all ${total.toFixed(2)} s`);
      }
    }
    const middle = (list) => list.sort((one, other) => one - other)[list.length >> 1];
    for (const [direction, rows] of Object.entries(sums)) console.log(`middle of ${rows.length}, ${direction}: 60 km ${middle(rows.map((row) => row[0])).toFixed(2)} s, 100 km ${middle(rows.map((row) => row[1])).toFixed(2)} s, 150 km ${middle(rows.map((row) => row[2])).toFixed(2)} s, first region ${middle(rows.map((row) => row[3])).toFixed(2)} s, all ${middle(rows.map((row) => row[4])).toFixed(2)} s`);
  }, { helperCount: Number(helperCount), places });
  await browser.close(); server.kill();
})().catch((error) => { console.log("FAILED", String(error.stack || error).slice(0, 900)); process.exit(1); });
