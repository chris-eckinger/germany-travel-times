// Long lists on the region map with sums kept from an earlier visit (web/keptlists.js): the same sums and gaps, bit for bit, as when all is worked
// out anew, also when only a part of the view is kept, a weight has changed, or the timetables are others; clearing and a missing storage.
//     node checks/site/kept_lists_check.js [chromium|firefox|webkit] [phone] [days]
// With "days": all kinds of day, both directions, all connections and the D-Ticket, each against a new calculation, while the others are kept too.
// Uses the published trial's data (docs/trial) with the modules of web/ and the first ready-made list of docs/lists.json. Prints the times as well.
const fs = require("fs"), os = require("os"), path = require("path"), playwright = require("playwright"), { serve, address, linkRegionMap } = require("./serve.js");
const engine = process.argv[2] || "chromium", isPhone = process.argv.includes("phone"), withDays = process.argv.includes("days"), root = path.join(__dirname, "../.."), trial = path.join(root, "docs/trial"), web = path.join(root, "web"), folder = fs.mkdtempSync(path.join(os.tmpdir(), "kept-lists-"));
for (const name of fs.readdirSync(trial)) if (!name.endsWith(".js")) fs.symlinkSync(path.join(trial, name), path.join(folder, name));
for (const name of fs.readdirSync(web)) if (name.endsWith(".js")) fs.symlinkSync(path.join(web, name), path.join(folder, name));
fs.symlinkSync(path.join(root, "docs/vendor"), path.join(folder, "vendor"));
fs.symlinkSync(path.join(root, "prototype/tiles.wasm"), path.join(folder, "tiles.wasm"));      // packed under a name by its content
linkRegionMap(web, trial, folder);
// The trial names the folder of the regions after its mark.
const regionFolder = fs.readdirSync(trial).find((name) => /^regions(-[0-9a-f]+)*$/.test(name)) + "/";
fs.writeFileSync(path.join(folder, "check.html"), "<!doctype html><title>check</title><script src=\"vendor/h3-js.umd.js\"></script>");
let failed = 0, count = 0;
const check = (name, passed, detail) => { count++; if (!passed) failed++; console.log(`${passed ? "ok     " : "FAILED "} ${name}${detail === undefined ? "" : ": " + JSON.stringify(detail)}`); };
const { tickets } = JSON.parse(fs.readFileSync(path.join(trial, "regions.json")));      // the page may offer only all connections
const places = JSON.parse(fs.readFileSync(path.join(root, "docs/lists.json"))).lists[0].places.map(({ latitude, longitude }) => [latitude, longitude]);
const GERMANY = { zoom: 5.6, box: { south: 46.5, north: 55.5, west: 3, east: 18 } }, BERLIN = { zoom: 8.5, box: { south: 52, north: 53, west: 12.6, east: 14.2 } };
(async () => {
  const server = await serve(folder), browser = await playwright[engine].launch(), newContext = () => browser.newContext(isPhone ? { viewport: { width: 390, height: 844 } } : {});
  // steps: [{ view, day: [direction, kind of day, ticket], weights (place number -> weight), watch, clear, wait: until something new is kept }]
  const visit = async (context, steps, before) => {
    const page = await context.newPage(), files = [], errors = []; page.on("request", (request) => files.push(request.url().split("/").pop())); page.on("pageerror", (error) => errors.push(error.message));
    if (before) await page.addInitScript(before);
    if (isPhone && engine === "chromium") await (await context.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.goto(address + "check.html");
    const answers = await page.evaluate(async ({ places, steps, isPhone, regionFolder }) => {
      const { createRegionMap } = await import("./regionmap.js"), { openRegions } = await import("./regionsets.js"), { loadManifest } = await import("./data.js"), { loadCountryIndex } = await import("./countries.js"), pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
      let view = steps[0].view, started = performance.now(); const mapView = { box: () => view.box, map: { getZoom: () => view.zoom } }, answers = [];
      const getRegions = async (mark, folder) => { const manifest = await loadManifest(), index = await loadCountryIndex(manifest, true); if (globalThis.withoutSets) for (const { key } of index.sets) index.setsLeftOut.add(key); const regions = await openRegions(index, manifest, mark, folder); return globalThis.otherMark ? { ...regions, mark: globalThis.otherMark } : regions; };
      const map = globalThis.map = await createRegionMap({ folder: regionFolder, mapView, isPhone, getRegions, onChange() {} }); await map.tiles.bring(places);
      const usageNow = () => Promise.race([map.usageOfKept(), pause(2000).then(() => ({ count: 0, lists: 0, bytes: 0 }))]);
      for (const { view: next, day: [direction, kindOfDay, ticketMode] = ["from", "weekday", "all"], weights = {}, watch, clear, wait, leaveAfter, leaveWhenReady } of steps) {
        if (answers.length) started = performance.now(); view = next; const jobs = new Map();
        places.forEach((place, number) => { const tile = map.tiles.at(...place), key = [map.tiles.idText(tile), direction, kindOfDay, ticketMode].join("|"), weight = weights[number] === undefined ? 1 : weights[number]; if (weight) jobs.set(key, { key, tile, direction, kindOfDay, ticketMode, weight: weight + (jobs.has(key) ? jobs.get(key).weight : 0), name: "place" }); });
        const bytesBefore = (await usageNow()).bytes;
        map.want([...jobs.values()]); if (watch !== undefined) map.watch([map.tiles.at(...places[watch])]);
        if (leaveWhenReady) { while (!map.state.failure && [...map.chunks.values()].flatMap((held) => ["a", "b", "c"].filter((name) => held[name] && held[name].sums)).length < leaveWhenReady) await pause(20); answers.push({ seconds: Math.round(performance.now() - started) / 1000, chunks: 1, isDone: map.state.isDone, failure: map.state.failure }); continue; }
        if (leaveAfter) { await pause(leaveAfter); answers.push({ seconds: leaveAfter / 1000, chunks: 1, failure: map.state.failure }); continue; }
        const end = performance.now() + 100000, isLate = () => performance.now() > end; while (!map.state.failure && !isLate() && !(map.state.isDone && map.isComplete())) await pause(10);
        const seconds = Math.round(performance.now() - started) / 1000, pieces = [], onlySums = []; let chunks = 0;
        const hoursKnown = () => { const tile = map.tiles.at(...places[watch]); return [...jobs.keys()].every((key) => map.hoursAt(key, tile)); }; if (watch !== undefined) while (!map.state.failure && !isLate() && !hoursKnown()) await pause(20);
        const shown = map.chunksInView();
        for (const [region, name] of shown) { const chunk = map.chunks.get(region)[name]; if (!chunk.sums) { chunks++; pieces.push(new TextEncoder().encode(region + name), ...[...chunk.minutes.keys()].sort().map((key) => chunk.minutes.get(key))); continue; } const { sums, places: held } = chunk.sums.content(); chunks++; onlySums.push(sums.slice()); pieces.push(new TextEncoder().encode(region + name), sums); for (const key of [...held.keys()].sort()) { const { weight, gapTiles, gapHours } = held.get(key); const order = [...gapTiles.keys()].sort((one, other) => gapTiles[one] - gapTiles[other]); pieces.push(new TextEncoder().encode(key + weight), gapTiles.map((nothing, at) => gapTiles[order[at]]), gapHours.map((nothing, at) => gapHours[order[at]])); } }      // their order depends on which worker was first
        const digestOf = async (parts) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", await new Blob(parts).arrayBuffer()))].slice(0, 8).join("-"), digest = await digestOf(pieces), sumsDigest = await digestOf(onlySums);
        let cleared = null; if (clear) { cleared = await map.clearKept(); await pause(4000); }
        if (wait) for (const last = performance.now() + 40000; (await usageNow()).bytes === bytesBefore && performance.now() < last;) await pause(100);
        answers.push({ seconds, chunks, digest, sumsDigest, cleared, isSearching: map.isSearchReady(), failure: map.state.failure || (isLate() ? "too late" : ""), usage: await usageNow() });
      }
      return answers;
    }, { places, steps, isPhone, regionFolder });
    await page.close(); const last = answers[answers.length - 1]; return { ...last, answers, errors, searchFiles: files.filter((name) => /^regionsearch|^regionhelper/.test(name)).length, timetables: files.filter((name) => /^regions-\d/.test(name)).length };
  };
  const brief = ({ seconds, chunks, usage, searchFiles, timetables, failure, errors }) => ({ seconds, chunks, usage, searchFiles, timetables, ...(failure ? { failure } : {}), ...(errors && errors.length ? { errors } : {}) });
  const isGood = (one) => !one.answers.some((answer) => answer.failure) && !one.errors.length && one.chunks > 0;
  const checkDays = async () => {
    const days = ["weekday", "friday", "saturday", "sunday"].flatMap((kind) => ["from", "to"].flatMap((direction) => tickets.map((ticket) => [direction, kind, ticket])));
    const context = await newContext(), right = [], same = (one, number) => isGood(one) && one.answers.every(({ digest }, at) => digest === right[number][at].digest);
    for (const [number, day] of days.entries()) {
      const anew = await visit(await newContext(), [{ view: GERMANY, day }, { view: BERLIN, day }]); right.push(anew.answers);
      const own = await visit(context, [{ view: GERMANY, day }, { view: BERLIN, day, wait: true }]);
      check(`${day.join(", ")}: worked out while ${number} others are kept, the same as in an empty browser`, isGood(anew) && same(own, number) && own.searchFiles > 0 && own.usage.lists === number + 1, { ...brief(own), seconds: own.answers.map(({ seconds }) => seconds), anew: anew.answers.map(({ seconds }) => seconds) });
    }
    for (const at of [0, 1]) check(`${at ? "Berlin" : "Germany"}: the sums of the ${days.length} are all different`, new Set(right.map((answers) => answers[at].sumsDigest)).size === days.length);
    for (const [number, day] of days.entries()) { const again = await visit(context, [{ view: GERMANY, day }, { view: BERLIN, day }]); check(`${day.join(", ")}: kept, the same without a search`, same(again, number) && again.searchFiles === 0 && again.timetables === 0, again.answers.map(({ seconds }) => seconds)); }
    // One page, one switch after the other; the order brings together what differs in one thing only.
    const order = days.map((day, number) => number).concat([15, 0, 1, 0, 2, 0, 4, 0, 5, 1, 4]), stepsOf = (view) => order.map((number) => ({ view, day: days[number] }));
    for (const [at, view] of [GERMANY, BERLIN].entries()) { const switched = await visit(context, stepsOf(view)); check(`${order.length} switches in one page with everything kept: always the right sums`, isGood(switched) && switched.answers.every(({ digest }, step) => digest === right[order[step]][at].digest) && switched.searchFiles === 0, { slowest: Math.max(...switched.answers.map(({ seconds }) => seconds)) }); }
    const some = [0, 1, 0, 2, 4, 0, 13], fresh = await visit(await newContext(), some.map((number) => ({ view: BERLIN, day: days[number] })));
    check("switches in one page with nothing kept before: always the right sums", isGood(fresh) && fresh.answers.every(({ digest }, step) => digest === right[some[step]][1].digest), fresh.answers.map(({ seconds }) => seconds));
    // Switched on before the map is complete: what was begun for one day must not count for the next.
    const hasty = await visit(await newContext(), [{ view: BERLIN, day: days[0], leaveAfter: 2500 }, { view: BERLIN, day: days[4], leaveAfter: 1500 }, { view: BERLIN, day: days[5], leaveAfter: 4000 }, { view: BERLIN, day: days[2], wait: true }, { view: BERLIN, day: days[0] }]);
    check("switched on before the map is complete: the right sums", !hasty.errors.length && [[3, 2], [4, 0]].every(([step, number]) => !hasty.answers[step].failure && hasty.answers[step].digest === right[number][1].digest), hasty.answers.map(({ seconds }) => seconds));
  };
  try {
    if (withDays) await checkDays(); else await checkOneDay();
  } finally { await browser.close(); server.kill(); fs.rmSync(folder, { recursive: true, force: true }); }
  console.log(failed ? `FAILED: ${failed} of ${count}` : `PASSED in ${engine}${isPhone ? ", phone size, slowed four times" : ""}: ${count} checks`); process.exitCode = failed ? 1 : 0;
  async function checkOneDay() {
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
    const withoutSets = await visit(context, [{ view: GERMANY }], () => { globalThis.withoutSets = true; });
    check("without the additional timetables nothing kept with them is used", isGood(withoutSets) && withoutSets.searchFiles > 0 && withoutSets.digest !== first.digest, brief(withoutSets));
    const spared = await newContext(); await visit(spared, [{ view: GERMANY, wait: true }]);
    const passing = await visit(spared, [{ view: GERMANY }], () => { globalThis.withoutSets = true; }), afterwards = await visit(spared, [{ view: GERMANY }]);
    check("a visit without them removes nothing: the next one has the list again", isGood(passing) && passing.digest === withoutSets.digest && isGood(afterwards) && afterwards.digest === first.digest && afterwards.searchFiles === 0, { passing: passing.seconds, afterwards: afterwards.seconds, usage: afterwards.usage });
    const left = await newContext(), half = await visit(left, [{ view: GERMANY, leaveWhenReady: 20 }, { view: BERLIN, day: ["to", "weekday", "all"], wait: true }]), back = await visit(left, [{ view: GERMANY, leaveWhenReady: 20 }, { view: GERMANY }]);
    check("a list left before it is complete: its finished part is kept and there at once, the rest is worked out, the same sums", half.answers[0].isDone === false && isGood(half) && half.usage.lists > 0 && isGood(back) && back.answers[0].isDone === false && back.answers[0].seconds < (isPhone ? 3 : 2) && back.digest === first.digest && back.searchFiles > 0, { firstPart: half.answers[0].seconds, again: back.answers[0].seconds, half: brief(half), back: brief(back) });
    const cleared = await visit(context, [{ view: GERMANY, wait: true }, { view: BERLIN, clear: true }]);
    check("after clearing nothing is left, and this list is not kept again", cleared.cleared === true && cleared.usage.count === 0, brief(cleared));
    const without = await visit(await newContext(), [{ view: GERMANY }], () => { Object.defineProperty(globalThis, "caches", { value: undefined }); });
    check("without storage the map is the same", isGood(without) && without.digest === first.digest && without.usage.count === 0, brief(without));
    const late = [];
    for (const wait of [5000, 25000]) {
      const context = await newContext(); await visit(context, [{ view: GERMANY, wait: true }]);
      const visited = await visit(context, [{ view: GERMANY }], `{ const real = Worker.prototype.postMessage; Worker.prototype.postMessage = function (message, ...rest) { if (message && message.type === "findKept") setTimeout(() => real.call(this, message, ...rest), ${wait}); else real.call(this, message, ...rest); }; }`);
      late.push({ wait, isRight: isGood(visited) && visited.digest === first.digest, seconds: visited.seconds, lists: visited.usage.lists, bytes: visited.usage.bytes });
    }
    check("a storage that answers late: what it has is taken all the same, the same sums, and it stays kept", late.every((one) => one.isRight && one.lists === 1 && one.bytes > 0.9 * first.usage.bytes && one.seconds < one.wait / 1000 + (isPhone ? 6 : 3)), late);
    // Reading from the storage fails, as WebKit does now and then ("The I/O read operation failed"): once for every piece, or always.
    const two = Object.fromEntries(places.map((place, number) => [number, number < 2 ? 1 : 0])), steps = (own) => [{ view: GERMANY, ...own }], unreadable = [];
    const source = fs.readFileSync(path.join(web, "tileworker.js"), "utf8"), failing = (always) => `const readBefore = Blob.prototype.arrayBuffer, failed = new WeakSet(); let fails = 0; Blob.prototype.arrayBuffer = function () { if (/patiently/.test(new Error().stack) && (${always} || !failed.has(this))) { failed.add(this); if (!fails++) console.log("reading fails"); return Promise.reject(new DOMException("The I/O read operation failed.", "NotReadableError")); } return readBefore.call(this); }; const wholeBefore = Response.prototype.arrayBuffer; let tries = 0; Response.prototype.arrayBuffer = function () { if (/patiently/.test(new Error().stack) && (${always} || !tries++)) { if (!fails++) console.log("reading fails"); return Promise.reject(new DOMException("The I/O read operation failed.", "NotReadableError")); } return wholeBefore.call(this); };\n`;
    for (const own of [{ weights: two }, {}]) for (const always of [false, true]) {
      const context = await newContext(), fresh = await visit(context, steps({ ...own, wait: true })); let said = 0;
      await context.route("**/tileworker.js", (route) => route.fulfill({ contentType: "text/javascript", body: failing(always) + source })); context.on("console", (message) => { if (message.text() === "reading fails") said++; });
      const visited = await visit(context, steps(own)); unreadable.push({ places: own.weights ? 2 : places.length, always, hasFailed: said > 0, isRight: isGood(visited) && visited.digest === fresh.digest, failure: visited.failure, anew: fresh.seconds, seconds: visited.seconds, searchFiles: visited.searchFiles });
    }
    check("kept pieces that cannot be read: tried again, else worked out anew, never a map that stops", unreadable.every((one) => one.hasFailed && one.isRight && (one.always || one.places === 2 || one.seconds < 4)), unreadable);
    const unread = await newContext(); await unread.route("**/tileworker.js", (route) => route.fulfill({ contentType: "text/javascript", body: `let fails = 0; Blob.prototype.stream = function () { if (!fails++) console.log("reading fails"); return new ReadableStream({ start(own) { own.error(new DOMException("The I/O read operation failed.", "NotReadableError")); } }); };\n` + source }));
    let hasFailed = false; unread.on("console", (message) => { hasFailed ||= message.text() === "reading fails"; });
    const throughout = await visit(unread, [{ view: GERMANY }]);
    check("tile files that cannot be read by way of a Blob: the same map", hasFailed && isGood(throughout) && throughout.digest === first.digest, { hasFailed, ...brief(throughout) });
    const stuck = await visit(await newContext(), [{ view: GERMANY }], () => { const real = Worker.prototype.postMessage; Worker.prototype.postMessage = function (message, ...rest) { if (!message || message.type !== "findKept") real.call(this, message, ...rest); }; });
    check("a storage that does not answer delays it by no more than a moment", isGood(stuck) && stuck.digest === first.digest, brief(stuck));
  }
})().catch((error) => { console.log("FAILED", error.message); process.exit(1); });
