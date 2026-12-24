// The program of a worker never arrives, or its loading fails, as on a train (web/sureworker.js): the page has to finish all the same, or say so.
//     node checks/site/lost_worker_check.js <folder with the packed page, vendor/ in it> [phone|laptop]
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), [folder, size = "phone"] = process.argv.slice(2);
const KINDS = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm" }, plan = { file: "", which: 0, isSilent: false, isForGood: false, seen: 0 }; let failed = 0;
const check = (name, passed, detail) => { if (!passed) failed++; console.log((passed ? "ok      " : "FAILED  ") + name + ": " + JSON.stringify(detail)); };
const server = http.createServer((request, answer) => {
  const file = path.join(folder, new URL(request.url, "http://x").pathname.replace(/\/$/, "/index.html"));
  if (plan.file && file.endsWith("/" + plan.file) && request.headers["sec-fetch-dest"] === "worker" && (++plan.seen === plan.which || plan.isForGood && plan.seen > plan.which)) { if (!plan.isSilent) { answer.writeHead(503); answer.end(); } return; }
  fs.readFile(file, (error, bytes) => { answer.writeHead(error ? 404 : 200, { "content-type": KINDS[path.extname(file)] || "application/octet-stream", "cache-control": "no-store" }); answer.end(error ? "" : bytes); });
});
(async () => {
  await new Promise((resolve) => server.listen(0, resolve)); const address = `http://localhost:${server.address().port}/`, key = /storageKey: "([^"]+)"/.exec(fs.readFileSync(path.join(folder, "settings.js"), "utf8"))[1], browser = await chromium.launch();
  const places = JSON.stringify({ places: [["Paris", 488800000, 23550000], ["London", 515310000, -1240000]].map(([name, latitude, longitude]) => ({ identifierText: "", name, weight: 1, point: [latitude, longitude] })) });
  async function visit(next, triesAgain = false) {
    Object.assign(plan, { file: "", which: 0, isSilent: false, isForGood: false, seen: 0 }, next);
    const context = await browser.newContext(size === "phone" ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } }), page = await context.newPage(), began = Date.now();
    await page.goto(address + "lists.json"); await page.evaluate(([key, places]) => localStorage.setItem(key, places), [key, places]); await page.goto(address);
    const settled = () => page.waitForFunction(() => { const g = globalThis.germanyTravelTimes; return g && g.regionMap && (g.regionMap.state.failure || g.isReady() && g.isComplete() && g.countedPlaces() === 2 && !g.regionMap.searchesLeft()); }, null, { timeout: 170000, polling: 200 }).then(() => true, () => false);
    const look = () => page.evaluate(() => { const g = germanyTravelTimes, m = g.regionMap; return { failure: m.state.failure, restarts: m.state.restarts || 0, counted: g.countedPlaces(), left: m.searchesLeft(), places: g.state.places.length, coloured: (g.drawn() || {}).coloured, values: [[48.86, 2.35], [51.5, -0.1], [50.63, 3.06]].map(([latitude, longitude]) => m.valueAt(g.tileAtPoint(latitude, longitude), true)), note: document.getElementById("startNote").textContent }; });
    let ends = await settled(), seen = { ends, ...await look(), seconds: Math.round((Date.now() - began) / 1000) };
    if (triesAgain) { const before = seen; plan.file = ""; await page.click("#startNote button"); await page.waitForTimeout(100); const atOnce = await look(); ends = await settled(); seen = { before, atOnce: { places: atOnce.places, coloured: atOnce.coloured }, ends, ...await look() }; }
    await context.close(); return seen;
  }
  const calm = await visit({}); check("undisturbed", calm.ends && !calm.failure && !calm.restarts, calm);
  const isWhole = (seen) => seen.ends && !seen.failure && seen.counted === 2 && !seen.left && JSON.stringify(seen.values) === JSON.stringify(calm.values);
  for (const [name, file, which] of [["the first helper", "regionhelper.js", 1], ["a helper that replaces another", "regionhelper.js", 4], ["the search", "regionsearch.js", 1], ["a tile worker", "tileworker.js", 2]]) for (const isSilent of [false, true]) {
    const seen = await visit({ file, which, isSilent }); check(`${name} ${isSilent ? "never arrives" : "can't be loaded"}: the page finishes, same values`, plan.seen >= which && isWhole(seen), seen);
  }
  const again = await visit({ file: "regionhelper.js", which: 4, isForGood: true }, true);
  check("no helper can be loaded any more: the visitor is told, with a button", again.before.ends && again.before.failure && /Try again/.test(again.before.note), again.before);
  check("Try again: places and colours stay, then it finishes with the same values", again.atOnce.places === 2 && again.atOnce.coloured >= again.before.coloured && isWhole(again), again);
  console.log(failed ? failed + " FAILED" : "PASSED"); process.exit(failed ? 1 : 0);
})().catch((error) => { console.log("FAILED  " + error.message); process.exit(1); });
