// The region map (web/regionmap.js) with searches kept from an earlier visit: the same minutes in every tile as after a new search, no
// search and no timetables loaded for a place that is kept, and everything as without the store when it is slow, blocked or cleared.
//     node checks/site/kept_region_map_check.js [chromium|firefox|webkit] [phone]
// Uses the published trial's data and search (docs/trial) with the modules of web/. Prints the times as well.
const fs = require("fs"), os = require("os"), path = require("path"), playwright = require("playwright"), { serve, address, linkRegionMap } = require("./serve.js");
const engine = process.argv[2] || "chromium", isPhone = process.argv[3] === "phone", root = path.join(__dirname, "../.."), trial = path.join(root, "docs/trial"), web = path.join(root, "web"), folder = fs.mkdtempSync(path.join(os.tmpdir(), "kept-region-map-"));
for (const name of fs.readdirSync(trial)) if (!name.endsWith(".js") || !fs.existsSync(path.join(web, name))) fs.symlinkSync(path.join(trial, name), path.join(folder, /^regions-[^.]*$/.test(name) ? "regions" : name));
for (const name of fs.readdirSync(web)) if (name.endsWith(".js")) fs.symlinkSync(path.join(web, name), path.join(folder, name));
linkRegionMap(web, trial, folder);
fs.symlinkSync(path.join(root, "docs/vendor"), path.join(folder, "vendor"));
fs.symlinkSync(path.join(root, "prototype/tiles.wasm"), path.join(folder, "tiles.wasm"));      // packed under a name by its content
fs.writeFileSync(path.join(folder, "check.html"), "<!doctype html><title>check</title><script src=\"vendor/h3-js.umd.js\"></script>");
let failed = 0, count = 0;
const check = (name, passed, detail) => { count++; if (!passed) failed++; console.log(`${passed ? "ok     " : "FAILED "} ${name}${detail === undefined ? "" : ": " + JSON.stringify(detail)}`); };
const NORTH = { south: 51.9, north: 53.9, west: 9.3, east: 14.2 }, SOUTH = { south: 47.4, north: 49.2, west: 9.3, east: 13.2 }, BERLIN = [52.525, 13.369], HAMBURG = [53.553, 10.006];
(async () => {
  const server = await serve(folder), browser = await playwright[engine].launch();
  const visit = async (context, { places, direction = "from", before, act, box = NORTH, then = null }) => {
    const page = await context.newPage(), files = []; page.on("request", (request) => files.push(request.url().split("/").pop())); const errors = []; page.on("pageerror", (error) => errors.push(error.message));
    if (before) await page.addInitScript(before);
    if (isPhone && engine === "chromium") await (await context.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.goto(address + "check.html");
    const answer = await page.evaluate(async ({ places, direction, isPhone, act, box: firstBox, then, SOUTH }) => {
      const { createRegionMap } = await import("./regionmap.js"), { openRegions } = await import("./regionsets.js"), { loadManifest } = await import("./data.js"), { loadCountryIndex } = await import("./countries.js"), started = performance.now(), pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
      let box = firstBox; const mapView = { box: () => box, map: { getZoom: () => 8 } };
      const getRegions = async (mark, folder) => globalThis.regionsOf(async () => { const manifest = await loadManifest(); return openRegions(await loadCountryIndex(manifest, true), manifest, mark, folder); });
      const until = async (reached, seconds) => { for (const end = performance.now() + 1000 * seconds; !reached() && performance.now() < end;) await pause(10); return reached(); };
      const map = await createRegionMap({ mapView, isPhone, getRegions, onChange() {} });
      await map.tiles.bring(places);
      const jobs = places.map((place) => { const tile = map.tiles.at(...place); return { key: [map.tiles.idText(tile), direction, "weekday", "all"].join("|"), tile, direction, kindOfDay: "weekday", ticketMode: "all", weight: 1, name: "place" }; });
      map.want(jobs);
      if (act === "clear while searching") { await until(() => map.state.searching, 60); await map.clearKept(); }
      await until(() => map.state.failure || map.state.isDone && map.isComplete(), 170); const seconds = (performance.now() - started) / 1000;
      // then: the map moves there in the same visit.
      const searchesBefore = map.state.searchSeconds.length; if (then) { box = then; map.moved(); await pause(50); await until(() => map.state.failure || map.state.isDone && map.isComplete(), 170); }
      if (act === "by a long list") {        // fourteen places, and then these again with the map elsewhere
        const more = Array.from({ length: 14 }, (nothing, number) => [50 + 0.2 * number, 9 + 0.25 * number]); await map.tiles.bring(more);
        map.want([...jobs, ...more.map((place) => { const tile = map.tiles.at(...place); return { ...jobs[0], tile, key: [map.tiles.idText(tile), direction, "weekday", "all"].join("|") }; })]);
        await pause(1500); map.want(jobs); box = SOUTH; map.moved(); await pause(50); await until(() => map.state.failure || map.state.isDone && map.isComplete(), 170);
      }
      const pieces = []; let chunks = 0; for (const [region, held] of [...map.chunks].sort((one, other) => one[0] - other[0])) for (const name of ["a", "b", "c"]) if (held[name] && (!then && act !== "by a long list" || [...map.chunksInView()].some((one) => String(one[0]) === String(region) && one[1] === name))) for (const job of jobs) { const minutes = held[name].minutes.get(job.key); if (minutes) { chunks++; pieces.push(new TextEncoder().encode(region + name + job.key), minutes); } }
      const digest = [...new Uint8Array(await crypto.subtle.digest("SHA-256", await new Blob(pieces).arrayBuffer()))].slice(0, 8).join("-");
      const usageNow = () => Promise.race([map.usageOfKept(), pause(2000).then(() => ({ count: 0, bytes: 0 }))]); await until(() => map.state.failure || !map.searchesLeft(), 60); let usage = await usageNow(); const searched = map.state.searchSeconds.length;   // the view is complete before the farthest regions are searched
      if (act === "wait until kept" || act === "wait for two") for (const end = performance.now() + 60000; usage.count < (act === "wait for two" ? 2 : places.length) && performance.now() < end; usage = await usageNow()) await pause(100);
      if (act === "clear while searching") { await pause(isPhone ? 15000 : 6000); usage = await map.usageOfKept(); }
      let cleared = null; if (act === "clear at the end") { cleared = await map.clearKept(); usage = await map.usageOfKept(); }
      return { failure: map.state.failure, isDone: map.state.isDone, seconds: Math.round(seconds * 100) / 100, searched, searchesBefore, chunks, digest, usage, cleared };
    }, { places, direction, isPhone, act, box, then: act === "by a long list" ? null : then, SOUTH });
    await page.close(); return { ...answer, errors, files: files.length, searchFiles: files.filter((name) => /^regionsearch|^regionhelper/.test(name)).length };
  };
  const brief = ({ seconds, searched, chunks, usage, files, searchFiles, failure, errors }) => ({ seconds, searched, chunks, usage, files, searchFiles, ...(failure ? { failure } : {}), ...(errors.length ? { errors } : {}) });
  const setUp = () => { globalThis.regionsOf = (open) => open(); };
  const newContext = async (extra) => { const context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 } } : {}); await context.addInitScript(setUp); if (extra) await context.addInitScript(extra); return context; };
  // Little room for what is kept: the search shown longest ago loses the regions its last view did not need, and only then goes as a whole.
  async function shortOfRoom() {
    const little = async () => { const context = await newContext(); await context.route("**/regionmap.js", (route) => route.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(folder, "regionmap.js"), "utf8").replace(/keptMegabytes: \d+/g, "keptMegabytes: " + most) })); return context; };
    let most = 600; const whole = await visit(await newContext(), { places: [BERLIN], act: "wait until kept" }), one = whole.usage.bytes / 1e6; most = Math.round(1.8 * one);
    const wholeSouth = await visit(await newContext(), { places: [BERLIN], box: SOUTH }), bothSouth = await visit(await newContext(), { places: [BERLIN, HAMBURG], box: SOUTH });
    const context = await little(); await visit(context, { places: [BERLIN], act: "wait until kept" }); const other = await visit(context, { places: [HAMBURG], act: "wait for two" });
    check("little room: both searches stay, the older one without its far regions", other.usage.count === 2 && other.usage.bytes < most * 1e6 && other.usage.bytes > one * 1e6, { megabytesOfOne: one, limit: most, usage: other.usage });
    const again = await visit(context, { places: [BERLIN] });
    check("the older one again: no search, the same minutes", again.searched === 0 && again.searchFiles === 0 && again.digest === whole.digest && !again.errors.length, brief(again));
    // The list of which station lies in which region comes 2 s late (from the browser's storage, so not by the network): the lacking regions are known only after the first look at the view.
    const late = (route) => route.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(folder, "data.js"), "utf8").replace("export async function fetchDataFile(file) {", "$& if (file.includes(\"regions-stations\")) await new Promise((resolve) => setTimeout(resolve, 2000));") }); await context.route("**/data.js", late);
    const south = await visit(context, { places: [BERLIN], box: SOUTH });
    await context.unroute("**/data.js", late);
    check("the older one with a view it has no regions for: searched again, the same minutes", south.isDone && south.searched === 1 && south.digest === wholeSouth.digest && !south.failure && !south.errors.length, { south: brief(south), whole: brief(wholeSouth) });
    const second = await little(); await visit(second, { places: [BERLIN], act: "wait until kept" }); await visit(second, { places: [HAMBURG], act: "wait for two" });
    const moved = await visit(second, { places: [BERLIN, HAMBURG], then: SOUTH, act: "wait until kept" }), straight = await visit(await newContext(), { places: [BERLIN, HAMBURG], then: SOUTH });
    check("the map moves out of the regions that are left: only that place is searched, the same minutes", moved.searchesBefore === 0 && moved.searched === 1 && moved.digest === straight.digest && !moved.failure && !moved.errors.length, { moved: brief(moved), straight: brief(straight), bothSouth: brief(bothSouth) });
    const third = await little(); await visit(third, { places: [BERLIN], act: "wait until kept" }); await visit(third, { places: [HAMBURG], act: "wait for two" });
    const long = await visit(third, { places: [BERLIN, HAMBURG], act: "by a long list" });
    check("a long list in between, then the map elsewhere: the same minutes", long.isDone && long.digest === straight.digest && !long.failure && !long.errors.length, brief(long));
  }
  try {
    if (process.argv.includes("room")) { await shortOfRoom(); return; }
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
