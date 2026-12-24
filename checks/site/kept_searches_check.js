// web/keptsearches.js in a real browser: finds what it kept, keeps to its limit, throws out the oldest, forgets old versions, clears for
// good, works with two tabs at once and without storage.
//     node checks/site/kept_searches_check.js [chromium|firefox|webkit]
const fs = require("fs"), os = require("os"), path = require("path"), playwright = require("playwright"), { serve, address } = require("./serve.js");
const engine = process.argv[2] || "chromium", folder = fs.mkdtempSync(path.join(os.tmpdir(), "kept-searches-"));
for (const name of ["keptsearches.js", "data.js", "settings.js"]) fs.copyFileSync(path.join(__dirname, "../../web", name), path.join(folder, name));
fs.writeFileSync(path.join(folder, "index.html"), "<!doctype html><title>check</title>");
let failed = 0, count = 0;
const check = (name, passed, detail) => { count++; if (!passed) failed++; console.log(`${passed ? "ok     " : "FAILED "} ${name}${detail === undefined ? "" : ": " + JSON.stringify(detail)}`); };
(async () => {
  const server = await serve(folder), browser = await playwright[engine].launch();
  try {
    const context = await browser.newContext();
    const tab = async (from = context, before) => { const page = await from.newPage(); if (before) await page.addInitScript(before); await page.goto(address); await page.evaluate(async () => {
      const module = await import("./keptsearches.js"); Object.assign(globalThis, module);
      globalThis.made = (seed, megabytes) => Array.from({ length: 458 }, (nothing, number) => { if (number % 50 === 7) return null; const piece = new Uint8Array(Math.round(megabytes * 1e6 / 448)); for (let at = 0; at < piece.length; at++) piece[at] = seed * 31 + number + at * 7; return piece; });
      globalThis.same = async (blobs, other) => { const one = await Promise.all(blobs.map(async (blob) => (blob ? new Uint8Array(await blob.arrayBuffer()) : null))); return one.length === other.length && one.every((piece, number) => (piece === null) === (other[number] === null) && (!piece || (piece.length === other[number].length && piece.every((byte, at) => byte === other[number][at])))); };
      globalThis.pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
    }); return page; };
    let page = await tab();
    check("a search comes back with every byte, after a new start of the page", await page.evaluate(async () => { const store = openKeptSearches({ version: "one", megabytes: 60 }); return await store.find("berlin") === null && await store.keep("berlin", made(1, 10), { position: [525250000, 133690000], isHome: true }); }) && await (async () => { await page.close(); page = await tab(); return page.evaluate(async () => { const store = openKeptSearches({ version: "one", megabytes: 60 }), found = await store.find("berlin"); return Boolean(found) && await same(found.pieces, made(1, 10)) && found.about.position[1] === 133690000 && await store.find("hamburg") === null; }); })());
    const times = await page.evaluate(async () => { const store = openKeptSearches({ version: "one", megabytes: 60 }), pieces = made(2, 10), started = performance.now(); await store.keep("time", pieces); const kept = performance.now(); await Promise.all((await store.find("time")).pieces.map((piece) => piece && piece.arrayBuffer())); return { keepMilliseconds: Math.round(kept - started), findMilliseconds: Math.round(performance.now() - kept) }; });
    check("10 MB are written and read whole in less than two seconds", times.keepMilliseconds + times.findMilliseconds < 2000, times);
    const full = await page.evaluate(async () => { const store = openKeptSearches({ version: "one", megabytes: 35 }); await store.clear(); for (const name of ["a", "b", "c"]) { await store.keep(name, made(3, 10)); await pause(5); } await store.find("a"); await pause(100); await store.keep("d", made(4, 10)); const held = []; for (const name of ["a", "b", "c", "d"]) if (await store.find(name)) held.push(name); return { held, ...await store.usage() }; });
    check("when it is full the search used longest ago goes", full.held.join() === "a,c,d" && full.count === 3 && full.bytes <= 35e6, full);
    const shown = await page.evaluate(async () => { const store = openKeptSearches({ version: "one", megabytes: 35 }); store.setInUse(["a", "c", "d", "e"]); const kept = await store.keep("e", made(5, 10)), tooLarge = await store.keep("f", made(5, 40)); return { kept, tooLarge, ...await store.usage() }; });
    check("a list longer than the limit does not push out its own places, and nothing goes for a search that cannot fit", !shown.kept && !shown.tooLarge && shown.count === 3, shown);
    // near: the pieces the last view of a search needed.
    const shed = await (await tab(await browser.newContext())).evaluate(async () => {
      const store = openKeptSearches({ version: "one", megabytes: 25 }), near = [0, 1, 2, 3, 4], left = (of) => of.map((piece, number) => (near.includes(number) ? piece : null));
      await store.keep("a", made(3, 10), { isHome: true }, [9]); await store.noteNear("a", near); await pause(5); await store.keep("b", made(4, 10), {}, near); await pause(5); await store.keep("c", made(5, 10), {}, near);
      const a = await store.find("a"), b = await store.find("b"), usage = await store.usage(), answer = { a: await same(a.pieces, left(made(3, 10))) && a.about.isHome, b: await same(b.pieces, made(4, 10)), c: await same((await store.find("c")).pieces, made(5, 10)), ...usage };
      await pause(200); await store.clear(); await store.noteNear("a", near); return { ...answer, isBack: await caches.has("travel-times-kept-searches") };
    });
    check("when it is full the search used longest ago first loses what its last view did not need, and only that one", shed.a && shed.b && shed.c && shed.count === 3 && shed.bytes <= 25e6, shed);
    check("noting a view after clearing does not bring the storage back", shed.isBack === false);
    const again = await page.evaluate(async () => { const store = openKeptSearches({ version: "one", megabytes: 35 }); await store.keep("a", made(6, 10)); return { ...await store.usage(), isNew: await same((await store.find("a")).pieces, made(6, 10)) }; });
    check("a search kept again replaces the old one and counts once", again.count === 3 && again.isNew, again);
    const damaged = await page.evaluate(async () => { const store = openKeptSearches({ version: "one", megabytes: 35 }), cache = await caches.open("travel-times-kept-searches"), request = (await cache.keys()).find((one) => one.url.endsWith("/search/c")); const bytes = await (await cache.match(request)).arrayBuffer(); await cache.put(request, new Response(bytes.slice(0, bytes.byteLength - 5))); return { found: await store.find("c"), ...await store.usage() }; });
    check("an entry that is not whole is not used and goes", damaged.found === null && damaged.count === 2, damaged);
    const newer = await page.evaluate(async () => { await caches.open("older-results"); const store = openKeptSearches({ version: "two", megabytes: 35, replaces: ["older-results"] }), isCleaned = await store.cleaned, cache = await caches.open("travel-times-kept-searches"); return { found: await store.find("a"), left: (await cache.keys()).length, older: await caches.has("older-results") }; });
    check("a new timetable removes every search of the old one, and the storage it replaces", newer.found === null && newer.left === 0 && !newer.older, newer);
    const second = await tab(), work = (from) => async (first) => { const store = openKeptSearches({ version: "two", megabytes: 35 }); for (let number = 0; number < 4; number++) await store.keep(first + number, made(number, 10)); return store.usage(); };
    await Promise.all([page.evaluate(work(), "x"), second.evaluate(work(), "y")]);
    const both = await page.evaluate(async () => (openKeptSearches({ version: "two", megabytes: 35 })).usage());
    check("two tabs that write at once keep to the limit together", both.count === 3 && both.bytes <= 35e6, both);
    const cleared = await page.evaluate(async () => { const store = openKeptSearches({ version: "two", megabytes: 35 }), writing = store.keep("late", made(1, 10)), isClear = await store.clear(); await writing; const cache = await caches.has("travel-times-kept-searches"); return { isClear, storageIsThere: cache, ...await store.usage(), keepsAgain: await store.keep("new", made(1, 1)) }; });
    check("clearing removes everything, also what was being written, and the store goes on working", cleared.isClear && !cleared.storageIsThere && cleared.count === 0 && cleared.keepsAgain, cleared);
    const inHand = await page.evaluate(async () => { const store = openKeptSearches({ version: "two", megabytes: 35 }); await store.keep("held", made(8, 10)); const { pieces } = await store.find("held"); await store.clear(); await pause(300); return same(pieces, made(8, 10)).catch((error) => String(error)); });
    check("what the page already holds stays readable after clearing", inHand === true, inHand);
    await page.evaluate(async () => (openKeptSearches({ version: "two", megabytes: 35 })).keep("new", made(1, 1)));
    const other = await second.evaluate(async () => { const store = openKeptSearches({ version: "two", megabytes: 35 }), had = Boolean(await store.find("new")); await store.clear(); return had; }), after = await page.evaluate(async () => (openKeptSearches({ version: "two", megabytes: 35 })).usage());
    check("clearing in one tab holds for the other", other && after.count === 0, after);
    const useAll = async () => { const store = openKeptSearches({ version: "one", megabytes: 35 }); store.setInUse(["a"]); return [await store.find("a"), await store.keep("a", made(1, 1)), await store.find("a"), (await store.usage()).bytes]; };
    for (const [name, before] of [["without storage", () => { Object.defineProperty(globalThis, "caches", { value: undefined }); }], ["with a storage that refuses everything", () => { const refuse = () => Promise.reject(new DOMException("no", "SecurityError")); Object.defineProperty(globalThis, "caches", { value: { open: refuse, has: refuse, delete: refuse } }); }],
      ["with a storage that has no room", () => { Cache.prototype.put = () => Promise.reject(new DOMException("full", "QuotaExceededError")); }]]) {
      const without = await tab(await browser.newContext(), before), answer = await without.evaluate(useAll);
      check(name + " every call answers and nothing is kept", answer[0] === null && answer[1] === false && answer[2] === null && answer[3] === 0, answer);
    }
    const small = await tab(await browser.newContext(), () => { StorageManager.prototype.estimate = async () => ({ quota: 30e6, usage: 10e6 }); });
    const scarce = await small.evaluate(async () => { const store = openKeptSearches({ version: "one", megabytes: 600 }); return [await store.keep("a", made(1, 8)), await store.keep("b", made(1, 19)), await store.keep("c", made(1, 12)), (await store.usage()).count]; });
    check("where the browser gives little room it takes at most half of what is free", scarce.join() === "true,false,true,1", scarce);
  } finally { await browser.close(); server.kill(); fs.rmSync(folder, { recursive: true, force: true }); }
  console.log(failed ? `FAILED: ${failed} of ${count}` : `PASSED in ${engine}: ${count} checks`); process.exitCode = failed ? 1 : 0;
})();
