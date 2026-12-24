// browser.mjs <docs folder> <search.js to use, or - for its own> <folder of make.mjs> <Mbit/s> <ms until the address search answers, or "never"> <question> [page, such as /trial/] [ms before typing, 4000]: how long until the page shows results?
// The address search is a stand-in in this program: nothing goes to the public one. No map background, fresh browser without a store.
import fs from "node:fs"; import http from "node:http"; import path from "node:path"; import zlib from "node:zlib"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"), [docs, searchFile, trainsFolder, speed, answerAfter, question, start = "/", before = 4000] = process.argv.slice(2);
const KINDS = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm" }; let sent = 0, names = 0;
const server = http.createServer((ask, answer) => {
  let name = decodeURIComponent(new URL(ask.url, "http://x").pathname); if (name.endsWith("/")) name += "index.html";
  const file = searchFile !== "-" && /\/page\/search(-[0-9a-f]+)?\.js$/.test(name) ? searchFile : searchFile !== "-" && /\/trains[a-z-]*\.json$/.test(name) ? path.join(trainsFolder, path.basename(name)) : path.join(docs, name); if (!fs.existsSync(file)) { answer.writeHead(404); answer.end(); return; }
  const kind = path.extname(name), whole = fs.readFileSync(file), body = KINDS[kind] ? zlib.gzipSync(whole) : whole; sent += body.length; if (/stations[^/]*\.bin$|canonical|trains[a-z-]*\.json/.test(name)) names += body.length;
  answer.writeHead(200, { "content-type": KINDS[kind] || "application/octet-stream", "content-length": body.length, "cache-control": "no-store", ...(KINDS[kind] ? { "content-encoding": "gzip" } : {}) }); answer.end(body);
}); await new Promise((done) => server.listen(0, done));
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), client = await page.context().newCDPSession(page);
await page.route((url) => url.hostname !== "localhost", (route) => route.abort()); let asked = 0;
const town = { type: "Feature", geometry: { coordinates: [8.4044, 49.0069] }, properties: { name: "Karlsruhe", osm_key: "place", osm_value: "city", type: "city", countrycode: "DE", country: "Germany", state: "Baden-Württemberg" } };
await page.route(/photon/, async (route) => { asked++; if (answerAfter === "never") return route.abort(); await new Promise((d) => setTimeout(d, Number(answerAfter))); return route.fulfill({ json: { features: [town] }, headers: { "access-control-allow-origin": "*" } }); });
await page.goto("http://localhost:" + server.address().port + start); await page.waitForTimeout(Number(before));
await client.send("Network.enable"); await client.send("Network.emulateNetworkConditions", { offline: false, latency: 40, downloadThroughput: Number(speed) * 125000, uploadThroughput: 250000 }); sent = names = 0;
const field = page.locator("input[type=search], #searchInput, #placeInput").first(); await field.click(); const began = Date.now(); await field.pressSequentially(question, { delay: 60 }); const typed = Date.now();
await page.waitForSelector(".searchResult", { timeout: 90000 }); const firstLine = Date.now() - typed; let text = "";
await page.waitForFunction(() => !document.querySelector(".searchMore") && document.querySelector(".searchResult"), null, { timeout: 90000 }); const full = Date.now() - typed;
text = await page.evaluate(() => [...document.querySelectorAll(".searchResult")].slice(0, 4).map((b) => b.querySelector("span").textContent).join(" | "));
console.log(JSON.stringify({ search: path.basename(searchFile), speed, answerAfter, first: +(firstLine / 1000).toFixed(1), full: +(full / 1000).toFixed(1), namesMB: +(names / 1e6).toFixed(2), sentMB: +(sent / 1e6).toFixed(2), asked, text }));
await browser.close(); server.close();
