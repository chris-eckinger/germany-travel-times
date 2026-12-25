// The last safety net (web/standstill.js): a worker is made to hang for good, and the page has to go on by itself, with the same places and all values.
// A slow device and a slow line must not set it off.
//     node checks/site/standstill_check.js <folder with the packed page, vendor/ in it> [laptop|phone]
const fs = require("node:fs"), path = require("node:path"), { chromium } = require("playwright"), { address, serve } = require("./serve.js");
const [folder, size = "laptop"] = process.argv.slice(2); let wrong = 0;
const check = (name, passed, detail) => { if (!passed) wrong++; console.log((passed ? "ok      " : "FAILED  ") + name + ": " + JSON.stringify(detail)); };
// Where work is taken up, by file; the work at which it hangs. A helper is started by the search, where the browser's tool cannot change its program: the search loses its job instead. The worker asks the check whether to hang, so that it can be let off.
const HANGS = { "tileworker.js": ["earlier = earlier.then(() => handle(event.data))", "type"], "regionsearch.js": ["earlier = earlier.then(() => handle(event.data))", "event.data.type"], "a helper": ["worker.postMessage(Object.assign({ id }, message))", "message.job"] };
const SHORT = [["Berlin", 525250000, 133690000], ["Hamburg", 535530000, 99930000]];
// More places than are held one by one: they are worked through as a list (listmap.js).
const LONG = [["Berlin", 52.525, 13.369], ["Hamburg", 53.553, 9.993], ["Munich", 48.14, 11.56], ["Cologne", 50.943, 6.959], ["Frankfurt", 50.107, 8.663], ["Stuttgart", 48.784, 9.182], ["Leipzig", 51.345, 12.381], ["Dresden", 51.04, 13.732], ["Hanover", 52.377, 9.741], ["Nuremberg", 49.446, 11.082], ["Bremen", 53.083, 8.813], ["Erfurt", 50.972, 11.038], ["Kiel", 54.315, 10.132], ["Rostock", 54.078, 12.131], ["Mannheim", 49.479, 8.469], ["Freiburg", 47.997, 7.842], ["Kassel", 51.313, 9.446], ["Dortmund", 51.518, 7.459], ["Augsburg", 48.365, 10.886], ["Ulm", 48.399, 9.983], ["Mainz", 50.001, 8.259], ["Schwerin", 53.635, 11.407], ["Magdeburg", 52.13, 11.627], ["Potsdam", 52.392, 13.067]].map(([name, latitude, longitude]) => [name, Math.round(latitude * 1e7), Math.round(longitude * 1e7)]);
(async () => {
  const key = /storageKey: "([^"]+)"/.exec(fs.readFileSync(path.join(folder, "settings.js"), "utf8"))[1]; await serve(path.resolve(folder)); const browser = await chromium.launch();
  async function visit({ file: name, at, times = 0, places = SHORT, slowness = 1, isSlowLine = false }) {
    const context = await browser.newContext(size === "phone" ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } }); let left = times; const file = name === "a helper" ? "regionsearch.js" : name;
    await context.route((url) => url.pathname === "/hangs", (route) => route.fulfill({ body: left-- > 0 ? "yes" : "no" }));
    if (file) await context.route((url) => url.pathname.endsWith("/" + file), (route) => {
      const text = fs.readFileSync(path.join(folder, file), "utf8"), [taken, kind] = HANGS[name]; if (text.split(taken).length !== 2) throw new Error(file + " has changed");
      route.fulfill({ contentType: "text/javascript", body: text.replace(taken, () => name === "a helper" ? `(${kind} === "${at}" && hangsNow()) || ${taken}` : `(${kind} === "${at}" && hangsNow() ? earlier = new Promise(() => {}) : 0), ${taken}`) + '\nfunction hangsNow() { const asked = new XMLHttpRequest(); asked.open("GET", "/hangs?" + Math.random(), false); asked.send(); return asked.responseText === "yes"; }' });
    });
    if (isSlowLine) await context.route((url) => url.pathname.endsWith(".bin"), async (route) => { await new Promise((resolve) => setTimeout(resolve, 2000)); await route.continue().catch(() => {}); });
    const page = await context.newPage(); const errors = []; page.on("pageerror", (error) => errors.push(error.message));
    if (slowness > 1) await (await context.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: slowness });
    await page.goto(address + "lists.json"); await page.evaluate(([key, places]) => localStorage.setItem(key, JSON.stringify({ places: places.map(([name, a, o]) => ({ identifierText: "", name, weight: 1, point: [a, o] })) })), [key, places]);
    const began = Date.now(); await page.goto(address);
    await page.waitForFunction((count) => { const g = globalThis.germanyTravelTimes; return g && g.regionMap && (g.regionMap.state.failure || g.isReady() && g.isComplete() && g.countedPlaces() === count && !g.regionMap.searchesLeft()); }, places.length, { timeout: 240000, polling: 200 }).catch(() => {});
    const seen = await page.evaluate(() => { const g = germanyTravelTimes, { regionMap } = g, tiles = [[52.5, 13.4], [53.55, 10], [51.3, 12.4], [48.1, 11.6]].map(([latitude, longitude]) => g.tileAtPoint(latitude, longitude)); return { restarts: regionMap.state.restarts || 0, failure: regionMap.state.failure, counted: g.countedPlaces(), isComplete: g.isComplete(), values: tiles.map((tile) => regionMap.valueAt(tile, true)), note: document.getElementById("startNote").textContent }; });
    await context.close(); return { ...seen, seconds: Math.round((Date.now() - began) / 1000), errors };
  }
  const calm = await visit({}); check("undisturbed", calm.isComplete && !calm.restarts && !calm.errors.length, calm);
  const isWhole = (seen) => seen.isComplete && seen.counted === 2 && !seen.failure && !seen.errors.length && JSON.stringify(seen.values) === JSON.stringify(calm.values);
  for (const [name, file, at] of [["a tile worker hangs at its first work", "tileworker.js", "work"], ["a tile worker hangs at the question for the stations", "tileworker.js", "accessOf"], ["the search hangs", "regionsearch.js", "search"], ["a helper of the search hangs", "a helper", "profiles"]]) {
    const seen = await visit({ file, at, times: 1 }); check(name + ": it goes on by itself, same values", seen.restarts === 1 && isWhole(seen), seen);
  }
  const calmList = await visit({ places: LONG }); check("a long list, undisturbed", calmList.isComplete && calmList.counted === LONG.length && !calmList.restarts, calmList);
  for (const [name, file, at] of [["a tile worker hangs in a long list", "tileworker.js", "listProfiles"], ["the search hangs in a long list", "regionsearch.js", "search"]]) {
    const seen = await visit({ places: LONG, file, at, times: 1 }); check(name + ": it goes on by itself, same values", seen.restarts === 1 && seen.isComplete && seen.counted === LONG.length && !seen.failure && JSON.stringify(seen.values) === JSON.stringify(calmList.values), seen);
  }
  const forGood = await visit({ file: "regionsearch.js", at: "search", times: 1000 }); check("it hangs every time: the visitor is told, with a button", forGood.failure && /Try again/.test(forGood.note), forGood);
  const slow = await visit({ slowness: 6 }); check("a slow device does not set it off", isWhole(slow) && !slow.restarts, slow);
  // With the machine kept busy, because a quick one is done before it matters. The search works on such a list for up to a minute in many short steps and tells the page nothing; between two of them its helpers can answer.
  const WHOLE = JSON.parse(fs.readFileSync(path.join(__dirname, "../../docs/lists.json"))).lists[0].places.map(({ name, latitude, longitude }) => [name, Math.round(latitude * 1e7), Math.round(longitude * 1e7)]);
  const load = require("node:os").cpus().map(() => new (require("node:worker_threads").Worker)("for (;;);", { eval: true })), all = await visit({ places: WHOLE }); for (const one of load) await one.terminate();
  check(`a list of ${WHOLE.length} places on a busy machine does not set it off`, all.isComplete && all.counted >= WHOLE.length - 2 && !all.restarts && !all.failure, all);
  const line = await visit({ isSlowLine: true }); check("files that take 2 s to answer do not set it off", isWhole(line) && !line.restarts, line);
  console.log(wrong ? wrong + " FAILED" : "PASSED"); process.exit(wrong ? 1 : 0);
})().catch((error) => { console.log("FAILED  " + error.message); process.exit(1); });
