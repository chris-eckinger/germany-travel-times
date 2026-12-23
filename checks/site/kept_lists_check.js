// Long lists on the region map with sums kept from an earlier visit (web/keptlists.js): the same sums and gaps, bit for bit, as when all is worked
// out anew, also when only a part of the view is kept, a weight has changed, or the timetables are others; clearing and a missing storage.
//     node checks/site/kept_lists_check.js [chromium|firefox|webkit] [phone]
// Uses the published trial's data (docs/trial) with the modules of web/ and the first ready-made list of docs/lists.json. Prints the times as well.
const fs = require("fs"), os = require("os"), path = require("path"), playwright = require("playwright"), { serve, address } = require("./serve.js");
const engine = process.argv[2] || "chromium", isPhone = process.argv[3] === "phone", root = path.join(__dirname, "../.."), trial = path.join(root, "docs/trial"), web = path.join(root, "web"), folder = fs.mkdtempSync(path.join(os.tmpdir(), "kept-lists-"));
for (const name of fs.readdirSync(trial)) if (!name.endsWith(".js")) fs.symlinkSync(path.join(trial, name), path.join(folder, name));
for (const name of fs.readdirSync(web)) if (name.endsWith(".js")) fs.symlinkSync(path.join(web, name), path.join(folder, name));
fs.symlinkSync(path.join(root, "docs/vendor"), path.join(folder, "vendor"));
// The trial names the folder of the regions after its mark.
const regionFolder = fs.readdirSync(trial).find((name) => /^regions(-[0-9a-f]+)?$/.test(name)) + "/";
fs.writeFileSync(path.join(folder, "check.html"), "<!doctype html><title>check</title><script src=\"vendor/h3-js.umd.js\"></script>");
let failed = 0, count = 0;
const check = (name, passed, detail) => { count++; if (!passed) failed++; console.log(`${passed ? "ok     " : "FAILED "} ${name}${detail === undefined ? "" : ": " + JSON.stringify(detail)}`); };
const places = JSON.parse(fs.readFileSync(path.join(root, "docs/lists.json"))).lists[0].places.map(({ latitude, longitude }) => [latitude, longitude]);
const GERMANY = { zoom: 5.6, box: { south: 46.5, north: 55.5, west: 3, east: 18 } }, BERLIN = { zoom: 8.5, box: { south: 52, north: 53, west: 12.6, east: 14.2 } };
(async () => {
  const server = await serve(folder), browser = await playwright[engine].launch(), newContext = () => browser.newContext(isPhone ? { viewport: { width: 390, height: 844 } } : {});
  // steps: [{ view, weights (place number -> weight), watch, clear, wait: until something new is kept }]
  const visit = async (context, steps, before) => {
    const page = await context.newPage(), files = [], errors = []; page.on("request", (request) => files.push(request.url().split("/").pop())); page.on("pageerror", (error) => errors.push(error.message));
    if (before) await page.addInitScript(before);
    if (isPhone && engine === "chromium") await (await context.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.goto(address + "check.html");
    const answers = await page.evaluate(async ({ places, steps, isPhone, regionFolder }) => {
      const { createRegionMap } = await import("./regionmap.js"), { loadRegions } = await import("./regions.js"), { downloadJson } = await import("./data.js"), { loadCountryIndex, describeCountries } = await import("./countries.js"), pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
      let view = steps[0].view, started = performance.now(); const mapView = { box: () => view.box, map: { getZoom: () => view.zoom } }, answers = [];
      const getRegions = async () => { const manifest = await downloadJson("manifest.json"), index = await loadCountryIndex(manifest); const regions = await loadRegions(describeCountries(index, Object.keys(index.countries), manifest, true), manifest); return globalThis.otherMark ? { ...regions, mark: globalThis.otherMark } : regions; };
      const map = globalThis.map = await createRegionMap({ folder: regionFolder, mapView, isPhone, getRegions, onChange() {} }); await map.tiles.bring(places);
      const usageNow = () => Promise.race([map.usageOfKept(), pause(2000).then(() => ({ count: 0, lists: 0, bytes: 0 }))]);
      for (const { view: next, weights = {}, watch, clear, wait } of steps) {
        if (answers.length) started = performance.now(); view = next; const jobs = new Map();
        places.forEach((place, number) => { const tile = map.tiles.at(...place), key = [map.tiles.idText(tile), "from", "weekday", "all"].join("|"), weight = weights[number] === undefined ? 1 : weights[number]; if (weight) jobs.set(key, { key, tile, direction: "from", kindOfDay: "weekday", ticketMode: "all", weight: weight + (jobs.has(key) ? jobs.get(key).weight : 0), name: "place" }); });
        const bytesBefore = (await usageNow()).bytes;
        map.want([...jobs.values()]); if (watch !== undefined) map.watch([map.tiles.at(...places[watch])]);
        const end = performance.now() + 100000, isLate = () => performance.now() > end; while (!map.state.failure && !isLate() && !(map.state.isDone && map.isComplete())) await pause(10);
        const seconds = Math.round(performance.now() - started) / 1000, pieces = []; let chunks = 0;
        const hoursKnown = () => { const tile = map.tiles.at(...places[watch]); return [...jobs.keys()].every((key) => map.hoursAt(key, tile)); }; if (watch !== undefined) while (!map.state.failure && !isLate() && !hoursKnown()) await pause(20);
        const shown = map.chunksInView();
        for (const [region, name] of shown) { const { sums, places: held } = map.chunks.get(region)[name].sums.content(); chunks++; pieces.push(new TextEncoder().encode(region + name), sums); for (const key of [...held.keys()].sort()) { const { weight, gapTiles, gapHours } = held.get(key); const order = [...gapTiles.keys()].sort((one, other) => gapTiles[one] - gapTiles[other]); pieces.push(new TextEncoder().encode(key + weight), gapTiles.map((nothing, at) => gapTiles[order[at]]), gapHours.map((nothing, at) => gapHours[order[at]])); } }      // their order depends on which worker was first
        const digest = [...new Uint8Array(await crypto.subtle.digest("SHA-256", await new Blob(pieces).arrayBuffer()))].slice(0, 8).join("-");
        let cleared = null; if (clear) { cleared = await map.clearKept(); await pause(4000); }
        if (wait) for (const last = performance.now() + 40000; (await usageNow()).bytes === bytesBefore && performance.now() < last;) await pause(100);
        answers.push({ seconds, chunks, digest, cleared, isSearching: map.isSearchReady(), failure: map.state.failure || (isLate() ? "too late" : ""), usage: await usageNow() });
      }
      return answers;
    }, { places, steps, isPhone, regionFolder });
    await page.close(); const last = answers[answers.length - 1]; return { ...last, answers, errors, searchFiles: files.filter((name) => /^regionsearch|^regionhelper/.test(name)).length, timetables: files.filter((name) => /^regions-\d/.test(name)).length };
  };
  const brief = ({ seconds, chunks, usage, searchFiles, timetables, failure, errors }) => ({ seconds, chunks, usage, searchFiles, timetables, ...(failure ? { failure } : {}), ...(errors && errors.length ? { errors } : {}) });
  const isGood = (one) => !one.answers.some((answer) => answer.failure) && !one.errors.length && one.chunks > 0;
  try {
    const context = await newContext(), first = await visit(context, [{ view: GERMANY, wait: true }]);
    check("a first visit works the list out and keeps it", isGood(first) && first.usage.lists === 1, brief(first));
    const second = await visit(context, [{ view: GERMANY }]);
    check("the second visit has the same sums and gaps, bit for bit", isGood(second) && second.digest === first.digest && second.chunks === first.chunks, brief(second));
    check("it loads no search and no timetables", second.searchFiles === 0 && second.timetables === 0);
    const fresh = await visit(await newContext(), [{ view: BERLIN }]), further = await visit(context, [{ view: GERMANY }, { view: BERLIN, wait: true }]);
    check("another view is worked out for the missing tiles only, with the same values", isGood(further) && further.digest === fresh.digest && further.usage.lists === 1 && further.usage.bytes > first.usage.bytes, { fresh: brief(fresh), further: brief(further) });
    const both = await visit(context, [{ view: BERLIN }, { view: GERMANY }]);
    check("after that both views are kept", isGood(both) && both.answers[0].digest === fresh.digest && both.digest === first.digest && both.searchFiles === 0, both.answers.map(({ seconds }) => seconds));
    const changedFresh = await visit(await newContext(), [{ view: GERMANY, weights: { 3: 2.5, 7: 0 } }]), changed = await visit(context, [{ view: GERMANY }, { view: GERMANY, weights: { 3: 2.5, 7: 0 }, wait: true }]), changedKept = await visit(context, [{ view: GERMANY, weights: { 3: 2.5, 7: 0 } }]);
    check("a changed weight and a removed place: the same as anew, also with a weight that is no whole number", isGood(changed) && changed.digest === changedFresh.digest && changedKept.digest === changedFresh.digest && changedKept.searchFiles === 0 && changedKept.usage.lists === 2, { changed: brief(changed), kept: brief(changedKept) });
    for (const [name, weights] of [["taking one place out", { 7: 0 }], ["another weight for one place", { 3: 2 }]]) {
      const step = await visit(context, [{ view: GERMANY }, { view: GERMANY, weights }]), anew = await visit(await newContext(), [{ view: GERMANY, weights }]);
      check(name + " after a kept visit: the same as anew, in less than half the time", isGood(step) && step.digest === anew.digest && step.seconds < anew.seconds / 2, { seconds: step.seconds, anew: anew.seconds });
    }
    const added = await visit(context, [{ view: GERMANY, weights: { 7: 0 }, wait: true }, { view: GERMANY }]);
    check("putting it in again: the same", isGood(added) && added.digest === first.digest, { seconds: added.answers[1].seconds });
    const watched = await visit(context, [{ view: GERMANY, watch: 3 }]);
    check("a chosen tile still gets the times of every place", isGood(watched) && watched.searchFiles > 0, brief(watched));
    const other = await visit(context, [{ view: GERMANY }], () => { globalThis.otherMark = "other timetables"; });
    check("with other timetables nothing kept is used and the old lists go", isGood(other) && other.searchFiles > 0 && other.usage.lists === 0, brief(other));
    const cleared = await visit(context, [{ view: GERMANY, wait: true }, { view: BERLIN, clear: true }]);
    check("after clearing nothing is left, and this list is not kept again", cleared.cleared === true && cleared.usage.count === 0, brief(cleared));
    const without = await visit(await newContext(), [{ view: GERMANY }], () => { Object.defineProperty(globalThis, "caches", { value: undefined }); });
    check("without storage the map is the same", isGood(without) && without.digest === first.digest && without.usage.count === 0, brief(without));
    const stuck = await visit(await newContext(), [{ view: GERMANY }], () => { const real = Worker.prototype.postMessage; Worker.prototype.postMessage = function (message, ...rest) { if (!message || message.type !== "findKept") real.call(this, message, ...rest); }; });
    check("a storage that does not answer delays it by no more than a moment", isGood(stuck) && stuck.digest === first.digest, brief(stuck));
  } finally { await browser.close(); server.kill(); fs.rmSync(folder, { recursive: true, force: true }); }
  console.log(failed ? `FAILED: ${failed} of ${count}` : `PASSED in ${engine}${isPhone ? ", phone size, slowed four times" : ""}: ${count} checks`); process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.log("FAILED", error.message); process.exit(1); });
