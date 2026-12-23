// A long list changes: seconds until the changed places are searched exactly, against the estimate from 8 kept maps.   node change_times.js REPOSITORY SITE HELPERS change.json
// The search ends with the times at all stations of the view; the step to the tiles comes on top. The estimate is complete: fit of the weights and new value of every tile in the view.
const path = require("node:path"), fs = require("node:fs"), { chromium } = require("playwright"), [repository, folder, helpers, planFile] = process.argv.slice(2), { address, serve } = require(path.resolve(repository, "checks/site/serve.js"));
(async () => {
  const server = await serve(path.resolve(folder)), browser = await chromium.launch(), page = await browser.newPage(); page.on("console", (message) => console.log(message.text()));
  await page.route((url) => url.pathname === "/blank.html", (route) => route.fulfill({ contentType: "text/html", body: "<p>" })); await page.goto(address + "blank.html");
  await page.evaluate(async ({ plan, helpers }) => {
    const regions = await (await fetch("regions.json")).json(), worker = new Worker("regionsearch.js", { type: "module" }), middle = (list) => list.sort((a, b) => a - b)[list.length >> 1];
    await new Promise((yes, no) => { worker.onerror = (error) => no(new Error(error.message)); worker.onmessage = ({ data }) => data.type === "ready" ? yes() : data.type === "failed" && no(new Error(data.text)); worker.postMessage({ type: "start", regions, countries: null, ticketMode: "all", tiles: null, tableKinds: ["weekday", "weekday", "weekday"], helperCount: helpers, usualSpeed: 0 }); });
    let identifier = 0;
    const search = (direction, places, firstRegions) => new Promise((yes, no) => { const begun = performance.now(), own = ++identifier; let last = 0; worker.onmessage = ({ data }) => { if (data.type === "failed") no(new Error(data.text)); if (data.type === "profiles" && data.isFinal) { last = performance.now() - begun; worker.postMessage({ type: "taken", identifier: own }); } if (data.type === "searched") yes(last / 1000); }; worker.postMessage({ type: "search", onlyRegions: true, identifier: own, direction, places, firstRegions }); });
    for (const [view, { regions: wanted, tiles }] of Object.entries(plan.views)) {
      for (const direction of ["to", "from"]) await search(direction, plan.places.slice(0, 8), wanted);         // loads the files
      const row = [];
      for (const count of [1, 4, 8, 16]) { const seconds = []; for (let round = 0; round < 4; round++) for (const direction of ["to", "from"]) { const first = (round * 11 + count) % (49 - count); seconds.push(await search(direction, plan.places.slice(first, first + count), wanted)); } seconds.sort((a, b) => a - b); row.push(`${count}: ${middle(seconds).toFixed(2)} (${seconds[0].toFixed(2)} to ${seconds.at(-1).toFixed(2)})`); }
      const maps = Array.from({ length: 8 }, (_, map) => Uint16Array.from({ length: tiles }, (_, tile) => (tile * 7 + map * 991) % 57600)), sums = new Float32Array(tiles).fill(400), values = new Float32Array(tiles), times = [];
      for (let round = 0; round < 7; round++) {
        const begun = performance.now(), size = 8, rows = Array.from({ length: 24 }, (_, r) => Array.from({ length: 49 }, (_, c) => 100 + (r * 37 + c * 53 + round) % 300));       // 8 control tiles x 3 parts of the day; the weights by one linear system
        const matrix = Array.from({ length: size }, (_, i) => Array.from({ length: size + 1 }, (_, j) => rows.reduce((sum, r) => sum + r[i] * (j < size ? r[j] : r.reduce((s, x) => s + x, 0) / 49), 0) + (i === j ? 65536 : 0)));
        for (let i = 0; i < size; i++) for (let k = 0; k < size; k++) if (k !== i) { const f = matrix[k][i] / matrix[i][i]; for (let j = i; j <= size; j++) matrix[k][j] -= f * matrix[i][j]; }
        const w = matrix.map((r, i) => r[size] / r[i] / 40), [a, b, c, d, e, f, g, h] = maps, share = 8 / 49;
        for (let t = 0; t < tiles; t++) values[t] = (1 - share) * sums[t] + share * (w[0] * a[t] + w[1] * b[t] + w[2] * c[t] + w[3] * d[t] + w[4] * e[t] + w[5] * f[t] + w[6] * g[t] + w[7] * h[t]);
        times.push(performance.now() - begun);
      }
      console.log(`${helpers} helpers | ${view}, ${wanted.length} regions, ${tiles} tiles | places searched, seconds: ${row.join(", ")} | estimate ${(middle(times) / 1000).toFixed(3)} s`);
    }
  }, { plan: JSON.parse(fs.readFileSync(planFile)), helpers: Number(helpers) });
  await browser.close(); server.kill();
})().catch((error) => { console.log("FAILED", String(error.stack || error).slice(0, 900)); process.exit(1); });
