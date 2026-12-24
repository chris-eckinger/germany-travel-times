// Places searched before, offered in the empty search field: what appears when, and is it as before when switched off?
// node searched_before.mjs <served folder> <off|on> <laptop|phone>      The outside address search is replaced by fixed answers.
import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const { chromium, devices } = createRequire(import.meta.url)("playwright"), [root, choice, kind] = process.argv.slice(2), rate = 0, network = "none";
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

let asked = 0; page.on("request", (request) => { if (request.url().includes("photon")) asked++; });
const open = async () => { await page.goto(`http://localhost:${server.address().port}/trial/#trials&again=${choice}`); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 90000 }); await wait(1500); };
const list = () => page.evaluate(() => { const box = document.getElementById("searchResults"); return box.hidden ? "closed" : [...box.querySelectorAll(".searchResult")].map((e) => e.innerText.replace(/\s+/g, " ")).join("; ") + (box.querySelector(".searchedLine") ? " | " + box.querySelector(".searchedLine").innerText.replace(/\s+/g, " ") : ""); });
const say = async (what) => console.log(what.padEnd(46), await list());
const tap = async () => { await page.evaluate(() => document.getElementById("searchInput").blur()); await page.click("#searchInput"); await wait(400); };
const look = async (name, which, at = 0) => { await page.fill("#searchInput", name); await page.waitForFunction((name) => document.getElementById("searchResults").dataset.question === name && document.querySelector(".addResult"), name, { timeout: 60000 }); await page.locator(which).nth(at).click(); await wait(1200); };
await open(); await tap(); await say("first visit, field tapped");
await look("Kassel", ".addResult"); await look("Neustadt", ".searchResult", 2); await look("Hamburg", ".searchResult");
await page.fill("#searchInput", ""); await tap(); await say("Kassel added, two looked at");
await page.screenshot({ path: `again-${kind}-${choice}.png` });
await page.keyboard.press("Escape"); await wait(200); await say("Escape");
await tap(); await page.keyboard.type("ha"); await wait(900); await say("typed ha"); await page.keyboard.press("Escape");
await page.reload(); await open(); await page.fill("#searchInput", ""); await tap(); await say("after opening the page again");
const before = asked; if (choice === "on") { await page.locator(".searchResult").first().click(); await wait(1500); console.log("chosen:", await page.locator("#selectionName").innerText(), "| address searches for it:", asked - before);
  await page.fill("#searchInput", ""); await tap(); await page.locator(".addResult").last().click(); await wait(2500); await page.fill("#searchInput", ""); await tap(); await say("one of them added as a place");
  await page.keyboard.press("ArrowDown"); console.log("arrow down stands on:", await page.evaluate(() => document.activeElement.innerText.replace(/\s+/g, " "))); await page.keyboard.press("Escape"); await tap();
  await page.fill("#searchInput", "Neustadt"); await wait(2500); await say("typed Neustadt"); await page.fill("#searchInput", ""); await wait(700); await say("emptied again");
  await page.mouse.click(kind === "phone" ? 200 : 900, kind === "phone" ? 330 : 500); await wait(500); await say("tapped the map"); await page.fill("#searchInput", ""); await tap();
  await page.locator(".searchedLine button").click(); await wait(400); await say("Forget"); await tap(); await say("field tapped again"); }
console.log("kept:", await page.evaluate(() => Object.keys(localStorage).filter((key) => key.includes("searched")).join() || "nothing"));
process.exit(0);
