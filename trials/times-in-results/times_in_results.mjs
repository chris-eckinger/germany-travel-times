// Travel times beside the search results: do the names come as early as without them, does nothing move, are the times those of the card, how much is loaded?
// node times_in_results.mjs <served folder> <off|results> <laptop|phone> <Mbit/s, 0: no limit> <places: 1|3> <network told by the browser: none|wifi|cellular|save>
// The outside address search is replaced by fixed answers after half a second.
import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const { chromium, devices } = createRequire(import.meta.url)("playwright"), [root, choice, kind, rate, places, network] = process.argv.slice(2);
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm" }, bytesPerSecond = Number(rate) * 125000;
let bytes = 0, lineFreeAt = 0;
const wait = (milliseconds) => new Promise((done) => setTimeout(done, milliseconds));
const server = http.createServer(async (request, reply) => {
  let file = path.join(root, decodeURIComponent(request.url.split("?")[0])); if (file.endsWith("/")) file += "index.html";
  if (!fs.existsSync(file)) { reply.writeHead(404); reply.end(); return; }
  const data = fs.readFileSync(file); reply.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "content-length": data.length, "cache-control": "max-age=600" });
  if (!bytesPerSecond) { bytes += data.length; reply.end(data); return; }
  await wait(60);
  for (let at = 0; at < data.length; at += 16384) { const part = data.subarray(at, at + 16384); lineFreeAt = Math.max(lineFreeAt, Date.now()) + 1000 * part.length / bytesPerSecond; await wait(lineFreeAt - Date.now()); if (reply.destroyed) return; bytes += part.length; reply.write(part); }
  reply.end();
}); await new Promise((done) => server.listen(0, done));
const T = (name, latitude, longitude, state, countrycode = "DE", country = "Germany") => ({ geometry: { coordinates: [longitude, latitude] }, properties: { name, osm_key: "place", osm_value: "town", type: "city", state, country, countrycode } });
const ANSWERS = { Kassel: [T("Kassel", 51.3155, 9.4979, "Hessen"), T("Kassel", 50.207, 9.265, "Hessen")],
  Neustadt: [T("Neustadt an der Weinstraße", 49.3501, 8.1389, "Rheinland-Pfalz"), T("Neustadt am Rübenberge", 52.5055, 9.4636, "Niedersachsen"), T("Neustadt in Holstein", 54.1072, 10.8145, "Schleswig-Holstein"), T("Neustadt (Hessen)", 50.8506, 9.1161, "Hessen"), T("Neustadt in Sachsen", 51.0236, 14.2167, "Sachsen"), T("Neustadt an der Donau", 48.8085, 11.7646, "Bayern")],
  Paris: [T("Paris", 48.8566, 2.3522, "Île-de-France", "FR", "France")], Hamburg: [T("Hamburg", 53.5503, 10.0007, ""), T("Hamburg-Altona", 53.55, 9.9333, "Hamburg")] };
const browser = await chromium.launch({ args: ["--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost"] }), page = await (await browser.newContext(kind === "phone" ? devices["Pixel 5"] : { viewport: { width: 1280, height: 800 } })).newPage();
page.on("pageerror", (error) => console.log("ERROR", error.message));
await page.addInitScript(({ answers, network }) => {
  const line = { type: network === "none" ? undefined : network === "save" ? "wifi" : network, saveData: network === "save", addEventListener() {} }; Object.defineProperty(navigator, "connection", { get: () => line });
  const fetchFile = window.fetch; window.fetch = async (address, options) => { const url = String(address.url || address); if (!url.includes("photon")) return fetchFile(address, options); await new Promise((done) => setTimeout(done, 500)); return new Response(JSON.stringify({ features: answers[new URL(url).searchParams.get("q")] || [] }), { headers: { "content-type": "application/json" } }); };
}, { answers: ANSWERS, network });
await page.goto(`http://localhost:${server.address().port}/trial/#trials&fairness=on&times=${choice}`); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 90000 });
const settled = () => page.waitForFunction(() => germanyTravelTimes.isComplete() && germanyTravelTimes.countedPlaces() === germanyTravelTimes.state.places.length, null, { timeout: 100000 });
const add = async (name) => { await page.fill("#searchInput", name); await page.waitForFunction((name) => document.getElementById("searchResults").dataset.question === name && document.querySelector(".addResult"), name, { timeout: 60000 }); await page.locator(".addResult").first().click(); };
for (const name of ["Göttingen", "Erfurt", "Fulda"].slice(0, Number(places))) { await add(name); await settled(); }
await wait(2000);
// Every 30 ms: the names with their place on the screen, and the times.
const watch = (name, long) => page.evaluate(async ({ name, long }) => {
  const box = document.getElementById("searchResults"), input = document.getElementById("searchInput"), from = performance.now(), seen = { first: null, all: null, known: null, asked: null, moved: 0 }; delete box.dataset.question; let layout = "";
  input.value = name; input.dispatchEvent(new Event("input", { bubbles: true }));
  while (performance.now() - from < long) { await new Promise((done) => setTimeout(done, 30)); const now = (performance.now() - from) / 1000, rows = [...box.querySelectorAll(".resultRow")]; if (box.hidden || !rows.length) continue;
    seen.first ??= now; if (box.dataset.question !== name) continue;
    if (seen.all === null) { seen.all = now; seen.known = rows.map((row) => row.querySelector(".resultTime")?.textContent || "–").join(" "); }
    const next = rows.map((row) => { const at = row.getBoundingClientRect(), text = row.querySelector(".searchResult span").getBoundingClientRect(); return [row.querySelector(".searchResult span").textContent, at.top, at.height, text.top, text.width].join(); }).join("|"); if (layout && next !== layout) seen.moved++; layout = next;
    if (seen.asked === null && rows.slice(0, 3).every((row) => row.querySelector(".resultTime")?.textContent)) seen.asked = now; }
  seen.times = [...box.querySelectorAll(".resultRow")].map((row) => row.querySelector(".resultTime")?.textContent || "–"); seen.names = [...box.querySelectorAll(".searchResult > span:first-child")].map((e) => e.textContent); return seen;
}, { name, long });
const card = async () => (await page.locator("#selectionValues").innerText()).replace(/\n+/g, " / ");
for (const name of Object.keys(ANSWERS)) {
  await page.evaluate(() => { document.getElementById("searchInput").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); }); await wait(300);
  const before = bytes, seen = await watch(name, bytesPerSecond ? 15000 : 6000);
  console.log(name, "| first name", seen.first?.toFixed(2), "| list", seen.all?.toFixed(2), "| three times", seen.asked?.toFixed(2) ?? "-", "| moved", seen.moved, "|", Math.round((bytes - before) / 1000), "kB\n   at once:", seen.known, "\n   later:  ", seen.names.map((one, at) => one + " " + seen.times[at]).join("; "));
  if (name === "Neustadt") await page.screenshot({ path: `times-${kind}-${network}.png` });
}
if (choice === "results" && !bytesPerSecond) {      // each time against the large number of the card, for every measure there is
  const switches = Number(places) > 1 ? await page.locator("#acrossSwitch button").allInnerTexts() : [""]; let right = 0, wrong = 0;
  for (const label of switches) {
    if (label) { await page.evaluate((label) => [...document.querySelectorAll("#acrossSwitch button")].find((b) => b.innerText === label).click(), label); await settled(); await wait(500); }
    const seen = await watch("Neustadt", 5000);
    for (let at = 0; at < seen.times.length; at++) { if (seen.times[at] === "–") continue; await watch("Neustadt", 3500); await page.evaluate((at) => document.querySelectorAll(".searchResult")[at].click(), at); await wait(2500); const main = await page.evaluate(() => { const e = document.querySelector("#selectionValues .mainTime"); return e ? e.textContent : document.querySelector("#selectionValues").innerText.slice(0, 40); }); if (seen.times[at].replace(" fair", "") === main) right++; else { wrong++; console.log("DIFFERENT", label, seen.names[at], seen.times[at], "card:", main); } }
    console.log("measure", label || "one place", seen.times.join(" "));
  }
  console.log("same as the card:", right, "different:", wrong);
}
process.exit(0);
