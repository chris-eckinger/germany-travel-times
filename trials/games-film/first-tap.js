// Choosing one's town by tapping only, from the opening view: today and with the trial "firsttap". The finger lands beside the wish by chance (8 pixels standard deviation each way, an assumption).
//     node first-tap.js SITE OUTPUT-FOLDER
const fs = require("fs"), path = require("path"), http = require("http"), { chromium } = require("playwright"), [, , folder, out] = process.argv;
const T = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm" };
const server = http.createServer((q, r) => { const f = path.join(folder, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html")); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); r.end(b); }); });
const TOWNS = { Freiburg: [47.996, 7.849], Kiel: [54.323, 10.133], Dresden: [51.05, 13.738], Frankfurt: [50.11, 8.682], München: [48.137, 11.575], Köln: [50.938, 6.957], Paris: [48.857, 2.352], Lyon: [45.764, 4.836], Stockholm: [59.329, 18.069], Oslo: [59.913, 10.752], Madrid: [40.417, -3.704], Manchester: [53.48, -2.243] };
let seed = 7; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647, beside = () => 8 * Math.sqrt(-2 * Math.log(chance())) * Math.cos(2 * Math.PI * chance());
const apart = ([a, o], [b, p]) => 111.2 * Math.hypot(a - b, (o - p) * Math.cos(a * Math.PI / 180));
(async () => { await new Promise((r) => server.listen(0, r)); const b = await chromium.launch();
  for (const option of ["choose", "closer"]) { const all = []; seed = 7;
    for (const [town, at] of Object.entries(TOWNS)) for (let time = 0; time < 2; time++) { const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: "reduce" }), p = await c.newPage(); p.on("pageerror", (e) => console.log("ERROR", e.message));
      await p.goto(`http://127.0.0.1:${server.address().port}/#trials=1&firsttap=${option}`); await p.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 90000 }); await p.waitForTimeout(700); let taps = 0, state, lost = false;
      while (taps < 5) { const m = await p.locator("#map").boundingBox(), spot = await p.evaluate(([a, o]) => { const s = germanyTravelTimes.map.project([o, a]); return [s.x, s.y]; }, at), x = m.x + spot[0] + beside(), y = m.y + spot[1] + beside();
        if (x < 0 || y < 0 || x > 390 || y > 790) { lost = true; break; }
        await p.touchscreen.tap(x, y); taps++; await p.waitForTimeout(900); if (out && time === 0 && town === "Freiburg") await p.screenshot({ path: path.join(out, `tap-${option}-${taps}.png`) });
        state = await p.evaluate(() => ({ open: !document.getElementById("selectionCard").hidden, note: document.getElementById("finderNote").hidden ? "" : document.getElementById("finderNote").textContent, name: document.getElementById("selectionCard").innerText.split("\n")[0] })); if (state.open || option === "choose") break; }
      let km = NaN; if (state && state.open) { await p.locator("#addPlaceButton").click(); await p.waitForTimeout(400); const tile = await p.evaluate(() => { const g = germanyTravelTimes, one = g.state.places[0]; const t = g.tiles.point(one.tile); return [t[0] / 1e7, t[1] / 1e7]; }); km = apart(at, tile); }
      all.push({ town, taps, km, lost }); console.log(option, town, taps, "taps;", lost ? "town left the view" : state.open ? state.name + "; " + km.toFixed(1) + " km beside the wish" : state.note); await c.close(); }
    const good = all.filter((x) => x.km === x.km).map((x) => x.km).sort((x, y) => x - y); console.log("==", option, "no tile:", all.length - good.length, "of", all.length, "; middle distance", good[good.length >> 1].toFixed(1), "km, farthest", good[good.length - 1].toFixed(1), "km"); }
  await b.close(); server.close(); })().catch((e) => { console.error(e); process.exit(1); });
