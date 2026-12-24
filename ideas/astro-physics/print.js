// Idea 63: what comes out of the printer. node print.js <docs folder of the site> <out folder> [script to add: print_sheet.js]
// The live page with Frankfurt set, printed to PDF as Chromium's print button does: A4 upright and sideways, from a laptop window and a phone.
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const [folder, out, add] = process.argv.slice(2), T = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm" };
(async () => {
  const server = http.createServer((q, r) => { const f = path.join(folder, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); r.end(e ? "" : d); }); }).listen(0);
  await new Promise((r) => server.once("listening", r)); const b = await chromium.launch();
  await Promise.all([["laptop", 1280, 800], ["phone", 390, 844]].map(async ([name, w, h]) => {
    const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); p.on("pageerror", (e) => console.log(name, "ERR", e.message));
    await c.addInitScript((K) => { if (location.protocol !== "about:") localStorage.setItem(K, JSON.stringify({ places: [{ identifierText: "", name: "Frankfurt", weight: 1, point: [501070000, 86640000] }], prepareViews: false })); }, process.env.KEY || "travel-times-v1");
    await p.goto(`http://127.0.0.1:${server.address().port}/`); await p.waitForFunction(() => globalThis.germanyTravelTimes, null, { timeout: 120000 }); await p.waitForTimeout(3000);
    await p.waitForFunction(() => germanyTravelTimes.isComplete() && germanyTravelTimes.countedPlaces() === 1, null, { timeout: 300000, polling: 500 }); await p.waitForTimeout(1500);
    if (add) await p.addScriptTag({ path: add });
    await p.screenshot({ path: `${out}/${name}-screen.png` });
    for (const side of [false, true]) { const f = `${out}/${name}-${side ? "sideways" : "upright"}.pdf`; await p.pdf({ path: f, format: "A4", landscape: side, printBackground: process.env.BACK === "1" }); const n = (fs.readFileSync(f, "latin1").match(/\/Type\s*\/Page\b/g) || []).length; console.log(name, side ? "sideways" : "upright", n, "pages"); }
    await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/${name}-after.png` }); const same = fs.readFileSync(`${out}/${name}-screen.png`).equals(fs.readFileSync(`${out}/${name}-after.png`));
    console.log(name, "screen after printing", same ? "exactly as before" : "DIFFERENT", "| pins", await p.evaluate(() => [...document.querySelectorAll("#map .maplibregl-marker")].map((e) => e.className + ":" + e.textContent.trim()).join(" ; ")));
    await c.close(); }));
  await b.close(); server.close();
})();
