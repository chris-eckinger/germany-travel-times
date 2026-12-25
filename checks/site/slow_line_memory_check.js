// A slow line (all files together at so many MB per second) and several places at once: the highest memory of the browser, when the map is half coloured and when complete; and with places taken out
// halfway the map still finishes (nothing held back is forgotten).
//     node checks/site/slow_line_memory_check.js <site folder> <page> [laptop|phone] [places, up to 12] [MB per second, 0: as fast as it goes] [remove]
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), [, , site, page = "", size = "laptop", most = "12", speed = "1", change = ""] = process.argv;
const PLACES = [["Köln", 6.9587, 50.943], ["Berlin", 13.369, 52.525], ["Praha", 14.4357, 50.0833], ["Utrecht", 5.1097, 52.0893], ["Hamburg", 10.0064, 53.5528], ["Stuttgart", 9.1816, 48.7843], ["Wien", 16.3757, 48.1851], ["Paris", 2.3592, 48.8809], ["Zürich", 8.5402, 47.3782], ["København", 12.5645, 55.6727], ["Milano", 9.2049, 45.4861], ["Kraków", 19.9474, 50.0677]].slice(0, Number(most));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".png": "image/png" }, pause = (milliseconds) => new Promise((done) => setTimeout(done, milliseconds));
let freeAt = 0;      // all answers share one line
const server = http.createServer((ask, answer) => {
  const name = decodeURIComponent(ask.url.split(/[?#]/)[0]), file = path.join(path.resolve(site), name.endsWith("/") ? name + "index.html" : name);
  if (!file.startsWith(path.resolve(site)) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { answer.writeHead(404); answer.end(); return; }
  const whole = fs.readFileSync(file), range = /bytes=(\d+)-(\d*)/.exec(ask.headers.range || ""), from = range ? Number(range[1]) : 0, body = range ? whole.subarray(from, range[2] ? Number(range[2]) + 1 : undefined) : whole;
  answer.writeHead(range ? 206 : 200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Content-Length": body.length, "Accept-Ranges": "bytes", ...(range ? { "Content-Range": `bytes ${from}-${from + body.length - 1}/${whole.length}` } : {}) });
  (async () => { for (let at = 0; at < body.length && !answer.destroyed; at += 16384) { const piece = body.subarray(at, at + 16384); if (Number(speed)) { const now = Date.now(); freeAt = Math.max(freeAt, now) + piece.length / (Number(speed) * 1000); if (freeAt - now > 1) await pause(freeAt - now); } answer.write(piece); } answer.end(); })();
});
// The memory of a process and all it started, in MB; what several share is counted once (Linux).
function memoryOf(root) {
  const children = new Map(); for (const one of fs.readdirSync("/proc")) if (/^\d+$/.test(one)) try { const parent = Number(/\) \S (\d+)/.exec(fs.readFileSync(`/proc/${one}/stat`, "utf8"))[1]); children.set(parent, [...(children.get(parent) || []), Number(one)]); } catch { /* gone meanwhile */ }
  let sum = 0; const add = (one) => { try { sum += Number(/^Pss:\s+(\d+)/m.exec(fs.readFileSync(`/proc/${one}/smaps_rollup`, "utf8"))[1]) / 1024; } catch { /* gone meanwhile */ } for (const child of children.get(one) || []) add(child); }; add(root); return sum;
}
(async () => {
  await new Promise((done) => server.listen(0, "127.0.0.1", done)); const address = `http://localhost:${server.address().port}/`, own = await chromium.launchServer(), browser = await chromium.connect(own.wsEndpoint()), errors = [];
  const isPhone = size === "phone", context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 800 } }), tab = await context.newPage(); tab.on("pageerror", (error) => errors.push(error.message));
  await context.route((url) => !address.includes(url.host), (route) => route.abort());
  await tab.addInitScript((places) => { if (location.protocol !== "about:" && !localStorage.getItem("travel-times-trial-v1")) for (const key of ["travel-times-trial-v1", "travel-times-v1"]) localStorage.setItem(key, JSON.stringify({ places, lists: [] })); }, PLACES.map(([name, longitude, latitude]) => ({ identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] })));
  const began = Date.now(); let restarts = 0, highest = 0, first = 0, half = 0, complete = 0, left = PLACES.length; await tab.goto(address + page, { timeout: 120000 });
  while (Date.now() - began < 360000 && !complete) {
    highest = Math.max(highest, memoryOf(own.process().pid)); await pause(400);
    const now = await tab.evaluate(() => { const g = globalThis.germanyTravelTimes; if (!g || !g.isReady() || !g.regionMap) return null; const drawn = g.regionMap.drawn(); return { restarts: g.regionMap.state.restarts || 0, share: g.countedPlaces() && drawn && drawn.count ? drawn.coloured / drawn.count : 0, isDone: g.countedPlaces() === g.state.places.length && g.isComplete() && !g.regionMap.searchesLeft() }; }); if (!now) continue; ({ restarts } = now);
    const seconds = (Date.now() - began) / 1000; if (now.share > 0.001) first ||= seconds; if (now.share >= 0.5) half ||= seconds; if (now.isDone && now.share > 0.5) complete = seconds;
    if (change === "remove" && first && left > 2) { left--; await tab.evaluate(() => { const list = document.getElementById("placesList"), buttons = [...list.querySelectorAll("button")].filter((one) => /✕|×/.test(one.textContent)); buttons[0].click(); }); }
  }
  highest = Math.max(highest, memoryOf(own.process().pid)); const isRight = complete && !errors.length && !restarts;      // the safety net (web/standstill.js) must not take waiting for a standstill
  console.log(`${isRight ? "PASSED" : "FAILED"}: ${size}, ${PLACES.length} places${change ? ", all but " + left + " taken out on the way" : ""}, ${Number(speed) ? speed + " MB/s" : "fast"}: at most ${Math.round(highest)} MB, first colours ${first.toFixed(0)} s, half ${half.toFixed(0)} s, complete ${complete.toFixed(0)} s${restarts ? `, begun again ${restarts} times` : ""} ${errors.join("; ")}`);
  await browser.close(); await own.close(); server.close(); process.exit(isRight ? 0 : 1);
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 300)); process.exit(1); });
