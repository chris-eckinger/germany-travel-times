// Drives the page as a visitor would, in three browser engines, over WebDriver. The page is served from docs/ by this script.
//     node independent-tests/browser_tour.mjs <chromium|firefox|webkit> <laptop|phone> [output folder]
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
const address = `http://127.0.0.1:${server.address().port}/`;

// --- the browser ---
const port = 20000 + process.pid % 30000, [width, height] = size === "phone" ? [390, 844] : [1366, 800], env = process.env;
const programs = {
  chromium: [env.CHROMEDRIVER, ["--port=" + port], { browserName: "chrome", "goog:chromeOptions": { binary: env.CHROMIUM, args: ["--headless=new", "--no-sandbox", "--no-proxy-server", `--window-size=${width},${height}`], ...(size === "phone" ? { mobileEmulation: { deviceMetrics: { width, height, pixelRatio: 2, touch: true } } } : {}) } }],
  firefox: [env.GECKODRIVER, ["--port", String(port)], { browserName: "firefox", "moz:firefoxOptions": { binary: env.FIREFOX, args: [`--width=${width}`, `--height=${height}`], prefs: { "network.proxy.type": 0 } } }],
  webkit: [env.WEBKITDRIVER, ["--port=" + port], { browserName: "MiniBrowser", "webkitgtk:browserOptions": { binary: env.MINIBROWSER, args: ["--automation"] } }],
};
const [program, args, wish] = programs[kind], driver = spawn(program, args, { stdio: "ignore", env: { ...env, http_proxy: "", https_proxy: "", HTTP_PROXY: "", HTTPS_PROXY: "", ALL_PROXY: "", all_proxy: "", no_proxy: "*" } });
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

try {
  for (let attempt = 0; ; attempt++) { try { const made = await call("POST", "/session", { capabilities: { alwaysMatch: wish } }); session = "/session/" + made.sessionId; say(`${made.capabilities.browserName} ${made.capabilities.browserVersion}`); break; } catch (error) { if (attempt > 40) throw error; await sleep(250); } }
  await call("POST", "/window/rect", { width, height }).catch(() => {});
  // 1. open
  let begun = Date.now(); await call("POST", "/url", { url: address }); await isReady();
  await run(() => { globalThis.seenErrors = []; addEventListener("error", (event) => seenErrors.push(String(event.message))); addEventListener("unhandledrejection", (event) => seenErrors.push(String(event.reason))); });
  const view = await run(() => [innerWidth, innerHeight, devicePixelRatio, document.documentElement.scrollWidth]);
  say(`open after ${((Date.now() - begun) / 1000).toFixed(1)} s, ${(network.sent / 1e6).toFixed(1)} MB; window ${view.join(" x ")}; "${await textOf("#statusLine")}"`);
  expect(view[3] <= view[0], "nothing sticks out sideways"); await sleep(1500); await picture("1-open");
  // 2. three places by search
  for (const words of ["Leipzig Hbf", "Frankfurt Hbf", "München Hbf"]) {
    const found = await search(words); say(`     search "${words}": ${(found || []).slice(0, 3).join(" | ")}`); if (!found) continue;
    await click("#searchResults button"); await until(() => !document.getElementById("selectionCard").hidden, 20, "the selection card");
    if (words === "Leipzig Hbf") { await sleep(700); await picture("2-selected"); }
    const before = await run(() => germanyTravelTimes.state.places.length); await click("#addPlaceButton"); await until((count) => germanyTravelTimes.state.places.length > count, 30, "the new place", before);
  }
  begun = Date.now(); await sleep(300); say(`     while calculating: "${await textOf("#statusLine")}"`); await isDone(); say(`three places calculated ${((Date.now() - begun) / 1000).toFixed(1)} s after the last was added; "${await textOf("#statusLine")}"`);
  const first = await show("weekday"); await sleep(800); await closePanel(); await picture("3-three-places"); await openPanel(); await sleep(400); await picture("4-panel");
  // 3. weights, hours, days, directions
  const setWeight = (at, weight) => run((index, value) => { const field = document.querySelectorAll("#placesList input[type=number]")[index]; if (!field) return; field.value = value; field.dispatchEvent(new Event("input", { bubbles: true })); field.dispatchEvent(new Event("change", { bubbles: true })); }, at, weight);
  await setWeight(1, "0"); await setWeight(2, "0"); await sleep(500); await isDone(); const single = await show("only Leipzig"); expect(single.row["Leipzig Hbf"] < 15 && single.row.Kassel > first.row.Kassel - 200, "with the other weights at 0 Leipzig itself is near");
  await setWeight(1, "1"); await setWeight(2, "1"); await sleep(500); await isDone(); expect((await values()).mean === first.mean, "weights back: the values are back");
  const dayparts = await run(() => [...document.querySelectorAll("#daypartBar button")].map((each) => each.innerText.trim())); say("     dayparts: " + dayparts.join(" | "));
  await run((index) => document.querySelectorAll("#daypartBar button")[index].click(), Math.min(1, dayparts.length - 1)); await sleep(500); await isDone(); await show("daypart " + dayparts[1]); await run(() => document.querySelectorAll("#daypartBar button")[0].click()); await sleep(400);
  begun = Date.now(); await choose("kindOfDaySwitch", "sunday"); await sleep(300); await isDone(); say(`Sunday took ${((Date.now() - begun) / 1000).toFixed(1)} s`); const sunday = await show("Sunday"); expect(sunday.mean > first.mean, "Sunday is slower than a weekday");
  await choose("kindOfDaySwitch", "weekday"); await sleep(300); await isDone();
  const ways = await run(() => [...document.querySelectorAll("#directionSwitch button")].map((each) => [each.dataset.value, each.innerText.trim(), each.className])); const other = ways.find((way) => !/active|chosen|selected|on/.test(way[2])) || ways[1];
  await choose("directionSwitch", other[0]); await sleep(300); await isDone(); const back = await show(`direction "${other[1]}"`); expect(Math.abs(back.mean / first.mean - 1) < 0.1, "both directions are alike on average");
  await choose("directionSwitch", ways.find((way) => way[0] !== other[0])[0]); await sleep(300); await isDone();
  // 4. reload
  await until(() => germanyTravelTimes.allKept(), 90, "everything to be kept"); network.requests.length = 0; await call("POST", "/refresh", {}); await isReady(); await isDone(); const again = await show("after a reload"); expect(Math.abs(again.mean - first.mean) < 0.5, "a reload shows the same values"); say("     data files loaded again: " + network.requests.filter((file) => /\.bin/.test(file)).length);
  // 5. offline: what goes on without a connection
  network.isOff = true; for (const socket of sockets) socket.destroy();
  await choose("kindOfDaySwitch", "friday"); await sleep(1500); await until(() => document.querySelector("#failureNote:not([hidden])") || (germanyTravelTimes.isComplete() && !germanyTravelTimes.calculations.state.running), 100, "an end without a connection"); say(`offline, Friday chosen: "${await textOf("#statusLine")}"; note "${await textOf("#failureNote")}"`); await picture("5-offline");
  network.isOff = false; const retry = await run(() => { const found = document.getElementById("tryAgain"); return Boolean(found); }); say("     connection back, button \"Try again\" there: " + retry);
  if (retry) { await run(() => document.getElementById("tryAgain").click()); await sleep(1500); await isReady(); } else { await call("POST", "/refresh", {}); await isReady(); } await isDone(); await show("Friday after the connection came back");
  // 6. a country on and off
  await openPanel(); await run(() => document.getElementById("countriesSection").scrollIntoView()); say("     countries offered: " + (await run(() => [...document.querySelectorAll("#countryRows input")].map((box) => box.dataset.country).join(" "))));
  begun = Date.now(); await click("#countryRows input[data-country=luxembourg]"); await sleep(1500); await until(() => globalThis.germanyTravelTimes && germanyTravelTimes.countries() && !document.getElementById("countriesSection").hidden, 90, "the start with Luxembourg"); await isDone(); say(`Luxembourg on after ${((Date.now() - begun) / 1000).toFixed(1)} s, address ${(await call("GET", "/url")).replace(address, "/")}`);
  const luxembourg = await run(() => { const value = germanyTravelTimes.valueOfTile(germanyTravelTimes.tileAt(49.6, 6.1343)); return value === value ? value : null; }); expect(luxembourg > 100, "Luxembourg has a travel time: " + luxembourg); await closePanel(); await picture("6-luxembourg");
  await openPanel(); await run(() => document.getElementById("countriesSection").scrollIntoView()); await click("#countryRows input[data-country=luxembourg]"); await sleep(1500); await until(() => globalThis.germanyTravelTimes && !germanyTravelTimes.countries() && !document.getElementById("countriesSection").hidden, 90, "the start without Luxembourg"); await isDone(); expect((await values()).of === first.of, "Luxembourg off again");
  say("errors seen since the last start: " + JSON.stringify(await run(() => globalThis.seenErrors || [])));
  // 7. a link to a ready-made list, as a new visitor
  await run(() => { localStorage.clear(); }); await call("POST", "/url", { url: "about:blank" }); await call("POST", "/url", { url: address + "#list=esn-east" }); await isReady(); await isDone(60); expect((await run(() => germanyTravelTimes.state.places.length)) === 8, `the link opens the list: "${await textOf("#statusLine")}", list "${await run(() => document.getElementById("listSelect").selectedOptions[0].textContent)}"`); await show("ESN East"); await closePanel(); await picture("7-link");
  // 8. a slow connection, nothing kept (a new visitor): 1.6 Mbit/s
  await run(() => { localStorage.clear(); }); await call("POST", "/execute/async", { script: "const done = arguments[0]; (async () => { for (const name of await caches.keys()) await caches.delete(name); done(true); })();", args: [] }).catch((error) => say("     " + error.message)); await call("POST", "/url", { url: "about:blank" });
  network.bytesPerSecond = 200000; network.sent = 0; begun = Date.now(); call("POST", "/timeouts", { pageLoad: 120000 }); const opening = call("POST", "/url", { url: address }).catch((error) => say("     " + error.message)); let last = "";
  for (let tick = 0; tick < 150; tick++) { await sleep(1000); let now; try { now = await run(() => { const at = (id) => { const found = document.getElementById(id); return found && !found.hidden && found.getClientRects().length ? found.innerText.trim() : ""; }; return at("startNote") + " # " + at("statusLine"); }); } catch { continue; } if (now !== last) { say(`     slow, ${((Date.now() - begun) / 1000).toFixed(0)} s, ${(network.sent / 1e6).toFixed(1)} MB: ${now.replace(/\n/g, " ")}`); last = now; } if (await run(() => Boolean(globalThis.germanyTravelTimes && !document.getElementById("countriesSection").hidden)).catch(() => false)) { say(`slow connection: usable after ${((Date.now() - begun) / 1000).toFixed(0)} s, ${(network.sent / 1e6).toFixed(1)} MB`); break; } }
  await opening; await picture("8-slow");
} catch (error) { say("??  stopped: " + error.message); await picture("stopped").catch(() => {}); }
await call("DELETE", "").catch(() => {}); driver.kill(); server.close(); for (const socket of sockets) socket.destroy(); process.exit(0);
