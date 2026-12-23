// Opens ready-made lists in Chromium at phone size with a slowed processor; MBIT=20 in the environment also slows the
// connection (Mbit/s, 50 ms delay).
// Usage: node browser_test.mjs SITE_FOLDER MODE [SLOWDOWN] [LIST_AND_VIEW]
//   times    from the address to the coloured map, and how much of it is reading the list; again after a reload
//   coarse   a device with little memory: the coarse tiles
//   damaged  the list file arrives with one changed bit: nothing of it may be shown, the page calculates
//   country  with Luxembourg on, Germany's preview has the values it has alone
import fs from "node:fs"; import http from "node:http"; import path from "node:path"; import crypto from "node:crypto"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"), [folder, mode, slowdown = "4", view = "list=esn-west"] = process.argv.slice(2), TYPES = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".wasm": "application/wasm", ".json": "application/json" };
let damage = false;
const server = http.createServer((request, response) => {
  const file = path.join(folder, decodeURIComponent(request.url.split(/[?#]/)[0]).replace(/\/$/, "/index.html"));
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404); response.end(); return; }
  const bytes = fs.readFileSync(file); if (damage && file.includes("prestored-")) bytes[bytes.length >> 1] ^= 4;
  response.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "content-length": bytes.length }); response.end(bytes);
}).listen(0), address = await new Promise((resolve) => server.on("listening", () => resolve(`http://localhost:${server.address().port}/`)));
const browser = await chromium.launch(), context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
if (mode === "coarse") await context.addInitScript(() => Object.defineProperty(navigator, "deviceMemory", { get: () => 2 }));
async function open(page, hash) {
  page.on("pageerror", (error) => { console.log("  PAGE ERROR", error.message); process.exit(1); }); page.on("request", (request) => { if (request.url().includes("prestored-")) page.asked = Date.now(); }); page.on("requestfinished", (request) => { if (request.url().includes("prestored-")) page.arrived = Date.now(); });
  const cdp = await context.newCDPSession(page); await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(slowdown) });
  if (process.env.MBIT) { await cdp.send("Network.enable"); await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 50, downloadThroughput: Number(process.env.MBIT) * 125000, uploadThroughput: 625000 }); }
  await page.goto(address + "#" + hash); return page;
}
const coloured = async (page) => { await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.allValues() && germanyTravelTimes.countedPlaces() > 0, null, { timeout: 280000, polling: 50 }); return Date.now(); };
const digest = async (page) => crypto.createHash("sha256").update(Buffer.from(await page.evaluate(() => { const values = germanyTravelTimes.allValues(), bytes = new Uint8Array(values.buffer, values.byteOffset, 4 * (germanyTravelTimes.tiles.homeCount || values.length)); let text = ""; for (let at = 0; at < bytes.length; at += 32768) text += String.fromCharCode(...bytes.subarray(at, at + 32768)); return btoa(text); }), "base64")).digest("hex").slice(0, 12);
const page = await context.newPage();
if (mode === "times" || mode === "coarse") {
  const from = Date.now(); await open(page, view); const done = await coloured(page);
  console.log(`${path.basename(path.resolve(folder))} ${view} x${slowdown} ${mode}: coloured after ${((done - from) / 1000).toFixed(1)} s, list file loading ${((page.arrived - page.asked) / 1000).toFixed(1)} s, then ${((done - page.arrived) / 1000).toFixed(1)} s; tiles ${await page.evaluate(() => germanyTravelTimes.tiles.count + " " + germanyTravelTimes.tiles.tileSet)}, calculations ${await page.evaluate(() => germanyTravelTimes.calculations.state.finished.length)}, values ${await digest(page)}`);
  await page.waitForTimeout(4000); page.arrived = 0; const again = Date.now(); await page.reload(); const reloaded = await coloured(page);
  console.log(`  after a reload: ${((reloaded - again) / 1000).toFixed(1)} s, ${page.arrived ? "downloaded again" : "from the browser's store"}, values ${await digest(page)}`);
}
if (mode === "damaged") {
  damage = true; await open(page, view); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.calculations.openCount() > 0, null, { timeout: 200000 });
  const early = await page.evaluate(() => ({ places: germanyTravelTimes.countedPlaces(), values: Boolean(germanyTravelTimes.allValues()) })); await page.waitForFunction(() => germanyTravelTimes.calculations.state.finished.length > 0, null, { timeout: 280000 });
  console.log(`damaged file: the page calculates; when it began ${early.places} places were counted, values shown: ${early.values}`);
}
if (mode === "country") {
  await open(page, view); await coloured(page); const alone = await digest(page), second = await context.newPage(); await page.close();
  await open(second, view + "&countries=" + (process.argv[6] || "luxembourg")); await second.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.homePreviewShown(), null, { timeout: 280000, polling: 50 });
  console.log(`with another country (${await second.evaluate(() => germanyTravelTimes.tiles.count - germanyTravelTimes.tiles.homeCount)} more tiles, ${await second.evaluate(() => germanyTravelTimes.tiles.homeAccess ? germanyTravelTimes.tiles.homeAccess.size : "-")} of Germany's with more stations): Germany's preview ${await digest(second) === alone ? "has the same values as alone" : "DIFFERS"}`);
}
await browser.close(); server.close();
