// Drives the page as a visitor would, in three browser engines, over WebDriver. Here: the public page with the real address service.
//     LIVE_ADDRESS=... LIVE_PROXY=... node independent-tests/trial_round.mjs <chromium|firefox|webkit> <laptop|phone> [output folder]
// Needs, by environment variable: CHROMEDRIVER and CHROMIUM, GECKODRIVER and FIREFOX, WEBKITDRIVER and MINIBROWSER
// (WebKitGTK, the engine of Safari in its Linux form); both it and Firefox need a display, for example "xvfb-run -a".
// Prints what the page showed at every step; a line with "??" is something to look at. Outside addresses (map background,
// address search) are not reachable for these browsers, so the page's own fallbacks are seen.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";
const [kind, size, output = "."] = process.argv.slice(2), docs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "docs");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), startedAt = Date.now();
const say = (text) => console.log(((Date.now() - startedAt) / 1000).toFixed(0).padStart(4) + " s  " + text);
const expect = (isRight, text) => say((isRight ? "ok  " : "??  ") + text);

// --- the server: can be slowed down (bytes a second for all answers together) and cut off ---
const network = { bytesPerSecond: 0, isOff: false, requests: [], sent: 0 }, types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".png": "image/png" };
const sockets = new Set();
const server = http.createServer(async (request, answer) => {
  if (network.isOff) { request.socket.destroy(); return; }
  const wanted = decodeURIComponent(new URL(request.url, "http://x").pathname).replace(/^\/$/, "/index.html"), file = path.join(docs, wanted);
  network.requests.push(wanted);
  if (!file.startsWith(docs) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { answer.writeHead(404); answer.end(); return; }
  let body = fs.readFileSync(file); const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range || ""), head = { "content-type": types[path.extname(file)] || "application/octet-stream", "accept-ranges": "bytes" }; let status = 200;
  if (range) { const from = Number(range[1]), to = range[2] ? Number(range[2]) : body.length - 1; head["content-range"] = `bytes ${from}-${to}/${body.length}`; body = body.subarray(from, to + 1); status = 206; }
  head["content-length"] = body.length; answer.writeHead(status, head);
  for (let at = 0; at < body.length; at += 65536) { if (network.isOff) { request.socket.destroy(); return; } const piece = body.subarray(at, at + 65536); answer.write(piece); network.sent += piece.length; if (network.bytesPerSecond) await sleep(1000 * piece.length / network.bytesPerSecond); }
  answer.end();
});
server.on("connection", (socket) => { sockets.add(socket); socket.on("close", () => sockets.delete(socket)); });
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = process.env.LIVE_ADDRESS;

// --- the browser ---
const port = 20000 + process.pid % 30000, [width, height] = size === "phone" ? [390, 844] : [1366, 800], env = process.env;
const programs = {
  chromium: [env.CHROMEDRIVER, ["--port=" + port], { browserName: "chrome", "goog:chromeOptions": { binary: env.CHROMIUM, args: ["--headless=new", "--no-sandbox", ...(env.LIVE_PROXY ? ["--proxy-server=" + env.LIVE_PROXY] : ["--no-proxy-server"]), `--window-size=${width},${height}`], ...(size === "phone" ? { mobileEmulation: { deviceMetrics: { width, height, pixelRatio: 2, touch: true } } } : {}) } }],
  firefox: [env.GECKODRIVER, ["--port", String(port)], { browserName: "firefox", "moz:firefoxOptions": { binary: env.FIREFOX, args: [`--width=${width}`, `--height=${height}`], prefs: env.LIVE_PROXY ? { "network.proxy.type": 1, "network.proxy.ssl": "127.0.0.1", "network.proxy.ssl_port": Number(new URL(env.LIVE_PROXY).port), "network.proxy.http": "127.0.0.1", "network.proxy.http_port": Number(new URL(env.LIVE_PROXY).port) } : { "network.proxy.type": 0 } } }],
  webkit: [env.WEBKITDRIVER, ["--port=" + port], { browserName: "MiniBrowser", "webkitgtk:browserOptions": { binary: env.MINIBROWSER, args: ["--automation"] } }],
};
const [program, args, wish] = programs[kind], driver = spawn(program, args, { stdio: "ignore", env: { ...env, http_proxy: env.LIVE_PROXY || "", https_proxy: env.LIVE_PROXY || "", no_proxy: env.LIVE_PROXY ? "localhost,127.0.0.1" : "*" } });
let session = "";
const call = async (method, where, body) => { const reply = await fetch(`http://127.0.0.1:${port}${session}${where}`, { method, headers: { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) }), { value } = await reply.json(); if (!reply.ok) throw new Error(where + ": " + (value.message || value.error).slice(0, 300)); return value; };
const run = (work, ...given) => call("POST", "/execute/sync", { script: `return (${work}).apply(null, arguments)`, args: given });
const until = async (work, seconds, what, ...given) => { const end = Date.now() + seconds * 1000; for (;;) { try { const value = await run(work, ...given); if (value) return value; } catch (error) { if (!/undefined|null|not defined|navigat|context/i.test(error.message)) throw error; } if (Date.now() > end) { expect(false, "waited " + seconds + " s in vain for: " + what); return null; } await sleep(250); } };
const find = async (selector) => Object.values(await call("POST", "/element", { using: "css selector", value: selector }))[0];
const click = async (selector) => call("POST", `/element/${await find(selector)}/click`, {});
const type = async (selector, text) => { const field = await find(selector); await call("POST", `/element/${field}/clear`, {}); await call("POST", `/element/${field}/value`, { text }); };
const picture = async (name) => fs.writeFileSync(path.join(output, `${kind}-${size}-${name}.png`), Buffer.from(await call("GET", "/screenshot"), "base64"));
const textOf = (selector) => run((wanted) => { const found = document.querySelector(wanted); return found && found.getClientRects().length ? found.innerText.trim() : ""; }, selector);
const isReady = () => until(() => globalThis.germanyTravelTimes && !document.getElementById("countriesSection").hidden && document.readyState === "complete", 90, "the page to start");
const isDone = (seconds = 150) => until(() => germanyTravelTimes.isComplete() && !germanyTravelTimes.calculations.state.running && !germanyTravelTimes.isRefining(), seconds, "the calculation");
const openPanel = async () => { if (await run(() => document.getElementById("panel").classList.contains("collapsed"))) { await click("#panelHeader"); await sleep(400); } };
const closePanel = async () => { if (size === "phone" && !(await run(() => document.getElementById("panel").classList.contains("collapsed")))) { await click("#panelHeader"); await sleep(400); } };
const choose = async (row, value) => { await openPanel(); await click(`#${row} button[data-value="${value}"]`); };
const spots = { "Leipzig Hbf": [51.3452, 12.3821], "Kassel": [51.3127, 9.4797], "Berlin": [52.5251, 13.3694], "Trier": [49.7567, 6.6518], "München": [48.1402, 11.5586] };
const values = async () => run((points) => { const all = germanyTravelTimes.allValues(); let sum = 0, known = 0; for (const value of all) if (value === value) { sum += value; known++; } const row = {}; for (const [name, [a, b]] of Object.entries(points)) { const value = germanyTravelTimes.valueOfTile(germanyTravelTimes.tileAt(a, b)); row[name] = value === value ? Math.round(value * 10) / 10 : null; } return { mean: Math.round(sum / known * 100) / 100, known, of: all.length, row }; }, spots);
const show = async (name) => { const now = await values(); say(`     ${name}: mean ${now.mean} over ${now.known} of ${now.of}; ${JSON.stringify(now.row)}`); return now; };
const search = async (words) => { await closePanel(); await type("#searchInput", words); return until(() => { const all = [...document.querySelectorAll("#searchResults button")]; return all.length ? all.map((each) => each.innerText.replace(/\n/g, " / ")) : null; }, 20, "results for " + words); };

const status = () => run(() => ["what", "status", "problem", "choices"].map((x) => document.getElementById(x)).filter((x) => x && x.getClientRects().length).map((x) => x.innerText.replace(/\s+/g, " ").trim()).join(" | "));
const drag = async (dx, dy) => { const x = Math.round(width / 2), y = Math.round(height * .6); await call("POST", "/actions", { actions: [{ type: "pointer", id: "f", parameters: { pointerType: "mouse" }, actions: [{ type: "pointerMove", duration: 0, x, y }, { type: "pointerDown", button: 0 }, { type: "pointerMove", duration: 300, x: x + dx, y: y + dy }, { type: "pointerUp", button: 0 }] }] }); };
const settled = async (seconds, what) => { const begun = Date.now(); let last = "", text = ""; for (;;) { text = await status(); if (text !== last) { last = text; } if (/trial stopped|too little/i.test(text)) { expect(false, what + ": " + text); return; } if (/complete after/.test(text) && !/Working/.test(text)) break; if (Date.now() - begun > seconds * 1000) { expect(false, `${what}: not finished after ${seconds} s: ${text.slice(0, 220)}`); return; } await sleep(300); } say(`${what}: ${((Date.now() - begun) / 1000).toFixed(1)} s; ${text.slice(0, 260)}`); };
try {
  for (let attempt = 0; ; attempt++) { try { const made = await call("POST", "/session", { capabilities: { alwaysMatch: wish } }); session = "/session/" + made.sessionId; say(`${made.capabilities.browserName} ${made.capabilities.browserVersion}`); break; } catch (error) { if (attempt > 40) throw error; await sleep(250); } }
  await call("POST", "/window/rect", { width, height }).catch(() => {}); await call("POST", "/timeouts", { pageLoad: 120000, script: 60000 });
  await call("POST", "/url", { url: address }); await sleep(1500); say("first words: " + await status()); await picture("trial-1-early");
  await settled(90, "Berlin, whole view"); await sleep(1500); await picture("trial-2-done");
  say("loaded: " + await run(() => { const r = performance.getEntriesByType("resource"); return r.length + " files, " + (r.reduce((a, x) => a + (x.transferSize || x.encodedBodySize || 0), 0) / 1e6).toFixed(1) + " MB as far as the browser tells"; }));
  await drag(-150, -200); await sleep(700); await settled(60, "map pushed aside"); await sleep(500); await picture("trial-3-moved");
  for (let i = 0; i < 3; i++) { await run(() => document.querySelector(".maplibregl-ctrl-zoom-in, [aria-label='Zoom in']")?.click()); await sleep(600); } await settled(60, "three times closer"); await sleep(1500); await picture("trial-4-closer");
  const before = await status(); await call("POST", "/actions", { actions: [{ type: "pointer", id: "f", parameters: { pointerType: "mouse" }, actions: [{ type: "pointerMove", duration: 0, x: Math.round(width / 2), y: Math.round(height * .6) }, { type: "pointerDown", button: 0 }, { type: "pointerUp", button: 0 }] }] }); await sleep(1200); await picture("trial-5-tapped"); say(`tap on the map: ${(await status()) === before ? "text unchanged" : await status()}; popup: ${await run(() => document.querySelector(".maplibregl-popup")?.innerText || "none")}`);
  await run(() => [...document.querySelectorAll("#choices a")].find((a) => a.textContent === "Prague").click()); await sleep(2500); await settled(90, "Prague"); await sleep(1500); await picture("trial-6-prague"); say(await run(() => location.search));
  for (const at of ["51.0,11.0", "35.17,33.36"]) { await call("POST", "/url", { url: address + "?places=" + at }); await sleep(1500); await settled(90, "place " + at); await sleep(1000); await picture("trial-7-" + at.slice(0, 2)); }
} catch (error) { say("??  stopped: " + error.message); await picture("trial-stopped").catch(() => {}); }
if (session) await call("DELETE", "").catch(() => {}); driver.kill(); process.exit(0);
