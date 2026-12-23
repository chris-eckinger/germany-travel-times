// The region map (web/regionmap.js) with searches kept from an earlier visit: the same minutes in every tile as after a new search, no
// search and no timetables loaded for a place that is kept, and everything as without the store when it is slow, blocked or cleared.
//     node checks/site/kept_region_map_check.js [chromium|firefox|webkit] [phone]
// Uses the published trial's data and search (docs/trial) with the modules of web/. Prints the times as well.
const fs = require("fs"), os = require("os"), path = require("path"), playwright = require("playwright"), { serve, address, linkRegionMap } = require("./serve.js");
const engine = process.argv[2] || "chromium", isPhone = process.argv[3] === "phone", root = path.join(__dirname, "../.."), trial = path.join(root, "docs/trial"), web = path.join(root, "web"), folder = fs.mkdtempSync(path.join(os.tmpdir(), "kept-region-map-"));
for (const name of fs.readdirSync(trial)) if (!name.endsWith(".js") || !fs.existsSync(path.join(web, name))) fs.symlinkSync(path.join(trial, name), path.join(folder, /^regions-[0-9a-f]{16}/.test(name) ? "regions" : name));
for (const name of fs.readdirSync(web)) if (name.endsWith(".js")) fs.symlinkSync(path.join(web, name), path.join(folder, name));
linkRegionMap(web, trial, folder);
fs.symlinkSync(path.join(root, "docs/vendor"), path.join(folder, "vendor"));
fs.symlinkSync(path.join(root, "prototype/tiles.wasm"), path.join(folder, "tiles.wasm"));      // packed under a name by its content
fs.writeFileSync(path.join(folder, "check.html"), "<!doctype html><title>check</title><script src=\"vendor/h3-js.umd.js\"></script>");
let failed = 0, count = 0;
const check = (name, passed, detail) => { count++; if (!passed) failed++; console.log(`${passed ? "ok     " : "FAILED "} ${name}${detail === undefined ? "" : ": " + JSON.stringify(detail)}`); };
const BERLIN = [52.525, 13.369], HAMBURG = [53.553, 10.006];
(async () => {
  const server = await serve(folder), browser = await playwright[engine].launch();
  const visit = async (context, { places, direction = "from", before, act }) => {
    const page = await context.newPage(), files = []; page.on("request", (request) => files.push(request.url().split("/").pop())); const errors = []; page.on("pageerror", (error) => errors.push(error.message));
    if (before) await page.addInitScript(before);
    if (isPhone && engine === "chromium") await (await context.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.goto(address + "check.html");
    const answer = await page.evaluate(async ({ places, direction, isPhone, act }) => {
      const { createRegionMap } = await import("./regionmap.js"), { loadRegions } = await import("./regions.js"), { downloadJson } = await import("./data.js"), { loadCountryIndex, describeCountries } = await import("./countries.js"), started = performance.now(), pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
      const box = { south: 51.9, north: 53.9, west: 9.3, east: 14.2 }, mapView = { box: () => box, map: { getZoom: () => 8 } };
      const getRegions = async (mark, folder) => { const manifest = await downloadJson("manifest.json"), { openRegions } = await import("./regionsets.js"); return openRegions(await loadCountryIndex(manifest), manifest, mark, folder); };
      const until = async (reached, seconds) => { for (const end = performance.now() + 1000 * seconds; !reached() && performance.now() < end;) await pause(10); return reached(); };
      const map = await createRegionMap({ mapView, isPhone, getRegions, onChange() {} });
      await map.tiles.bring(places);
      const jobs = places.map((place) => { const tile = map.tiles.at(...place); return { key: [map.tiles.idText(tile), direction, "weekday", "all"].join("|"), tile, direction, kindOfDay: "weekday", ticketMode: "all", weight: 1, name: "place" }; });
      map.want(jobs);
      if (act === "clear while searching") { await until(() => map.state.searching, 60); await map.clearKept(); }
      await until(() => map.state.failure || map.state.isDone && map.isComplete(), 170); const seconds = (performance.now() - started) / 1000;
      const pieces = []; let chunks = 0; for (const [region, held] of [...map.chunks].sort((one, other) => one[0] - other[0])) for (const name of ["a", "b", "c"]) if (held[name]) for (const job of jobs) { const minutes = held[name].minutes.get(job.key); if (minutes) { chunks++; pieces.push(new TextEncoder().encode(region + name + job.key), minutes); } }
      const digest = [...new Uint8Array(await crypto.subtle.digest("SHA-256", await new Blob(pieces).arrayBuffer()))].slice(0, 8).join("-");
      const usageNow = () => Promise.race([map.usageOfKept(), pause(2000).then(() => ({ count: 0, bytes: 0 }))]); await until(() => map.state.failure || !map.searchesLeft(), 60); let usage = await usageNow(); const searched = map.state.searchSeconds.length;   // the view is complete before the farthest regions are searched
      if (act === "wait until kept") for (const end = performance.now() + 60000; usage.count < places.length && performance.now() < end; usage = await usageNow()) await pause(100);
      if (act === "clear while searching") { await pause(isPhone ? 15000 : 6000); usage = await map.usageOfKept(); }
      let cleared = null; if (act === "clear at the end") { cleared = await map.clearKept(); usage = await map.usageOfKept(); }
      return { failure: map.state.failure, isDone: map.state.isDone, seconds: Math.round(seconds * 100) / 100, searched, chunks, digest, usage, cleared };
    }, { places, direction, isPhone, act });
    await page.close(); return { ...answer, errors, files: files.length, searchFiles: files.filter((name) => /^regionsearch|^regionhelper/.test(name)).length };
  };
  const brief = ({ seconds, searched, chunks, usage, files, searchFiles, failure, errors }) => ({ seconds, searched, chunks, usage, files, searchFiles, ...(failure ? { failure } : {}), ...(errors.length ? { errors } : {}) });
  const setUp = () => { globalThis.regionsOf = async (manifest, { loadRegions, loadCountryIndex, describeCountries }) => { const index = await loadCountryIndex(manifest); return loadRegions(describeCountries(index, Object.keys(index.countries), manifest, true), manifest); }; };
  const newContext = async (extra) => { const context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 } } : {}); await context.addInitScript(setUp); if (extra) await context.addInitScript(extra); return context; };
  try {
    const context = await newContext(), first = await visit(context, { places: [BERLIN], act: "wait until kept" });
    check("a first visit searches and keeps the search", !first.failure && first.isDone && first.searched === 1 && first.usage.count === 1 && first.chunks > 0, brief(first));
    const second = await visit(context, { places: [BERLIN] });
    check("the second visit has the same minutes in every tile", second.isDone && second.chunks === first.chunks && second.digest === first.digest, brief(second));
    check("it searches nothing and does not even load the search", second.searched === 0 && second.searchFiles === 0, second.searchFiles);
    const more = await visit(context, { places: [BERLIN, HAMBURG], act: "wait until kept" }), both = await visit(context, { places: [BERLIN, HAMBURG] }), other = await newContext(), fresh = await visit(other, { places: [BERLIN, HAMBURG] });
    check("with one place kept and one new only the new one is searched", more.isDone && more.searched === 1 && more.usage.count === 2, brief(more));
    check("both kept, one kept, none kept: the same minutes", both.searched === 0 && fresh.searched === 2 && both.digest === fresh.digest && more.digest === fresh.digest && fresh.chunks === both.chunks, { both: brief(both), fresh: brief(fresh) });
    const back = await visit(context, { places: [BERLIN], direction: "to" });
    check("the other direction is another search", back.isDone && back.searched === 1 && back.digest !== first.digest, brief(back));
    const cleared = await visit(context, { places: [BERLIN], act: "clear at the end" }), afterwards = await visit(context, { places: [BERLIN], act: "clear while searching" });
    check("after clearing nothing is left and the next visit searches again", cleared.cleared === true && cleared.usage.count === 0 && afterwards.searched === 1 && afterwards.digest === first.digest, brief(afterwards));
    check("a search that was running when it was cleared is not kept", afterwards.usage.count === 0, afterwards.usage);
    for (const [name, before] of [["without storage", () => { Object.defineProperty(globalThis, "caches", { value: undefined }); }], ["with a storage that never answers", () => { for (const name of ["has", "open"]) { const real = CacheStorage.prototype[name]; CacheStorage.prototype[name] = function (which) { return which === "travel-times-kept-searches" ? new Promise(() => {}) : real.call(this, which); }; } }]]) {
      const without = await visit(await newContext(before), { places: [BERLIN] });
      check(name + " the map is the same", without.isDone && without.searched === 1 && without.digest === first.digest && without.usage.count === 0, brief(without));
    }
  } finally { await browser.close(); server.kill(); fs.rmSync(folder, { recursive: true, force: true }); }
  console.log(failed ? `FAILED: ${failed} of ${count}` : `PASSED in ${engine}${isPhone ? ", phone size, slowed four times" : ""}: ${count} checks`); process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.log("FAILED", error.message); process.exit(1); });
