// node trials/typing-errors/page.mjs <site folder> [4]   In a browser with the processor slowed so many times: how long, and how long does the page stand still?
import fs from "node:fs"; import http from "node:http"; import path from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"), site = path.resolve(process.argv[2]), here = path.dirname(new URL(import.meta.url).pathname), slower = Number(process.argv[3] || 4);
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json" };
const server = http.createServer((request, response) => { const name = decodeURIComponent(request.url.split("?")[0]); if (name === "/empty.html") { response.setHeader("content-type", "text/html"); return response.end("<!doctype html><title>trial</title>"); }
  if (name === "/search.js") { response.setHeader("content-type", "text/javascript"); return response.end(fs.readFileSync(path.join(site, "search.js"), "utf8") + "\nexport { simplified, fullNameOf };"); }      // the page's own search, with two inner functions opened
  const file = name === "/tolerant.mjs" ? path.join(here, "tolerant.mjs") : path.join(site, path.normalize(name)); if (!fs.existsSync(file)) { response.statusCode = 404; return response.end(); } response.setHeader("content-type", TYPES[path.extname(file)] || "application/octet-stream"); response.end(fs.readFileSync(file)); }).listen(0);
const browser = await chromium.launch(), page = await browser.newPage(); await page.goto(`http://localhost:${server.address().port}/empty.html`);
const devtools = await page.context().newCDPSession(page); await devtools.send("Emulation.setCPUThrottlingRate", { rate: slower });
for (const everything of [false, true]) console.log(await page.evaluate(async (everything) => {
  const S = await import("/search.js"), { tolerantSearch, tolerantSearchInSteps, namesInSteps, completeNames } = await import("/tolerant.mjs"), manifest = await (await fetch("/manifest.json")).json(); let stations, feeds = [];
  if (everything) { const C = await import("/countries.js?again"), index = await C.loadCountryIndex(manifest), all = C.describeCountries(index, Object.keys(index.countries), manifest, true), T = await import("/search.js?all"); feeds = all.feeds; stations = await T.loadStations(manifest, all, await C.loadCanonicalStations(all)); } else stations = await S.loadStations(manifest);
  const lines = [], rank = (number) => stations.trainStation[number] ? 0 : 3;
  // The page stands still as long as the longest gap between two beats.
  const watch = async (work) => { let last = performance.now(), longest = 0, on = true; const channel = new MessageChannel(); channel.port1.onmessage = () => { const now = performance.now(); longest = Math.max(longest, now - last); last = now; if (on) channel.port2.postMessage(0); }; channel.port2.postMessage(0); await new Promise((go) => setTimeout(go, 50)); longest = 0; const began = performance.now(); last = began; const result = await work(); const took = performance.now() - began; await new Promise((go) => setTimeout(go, 50)); on = false; return { took, longest, result }; };
  const tell = (name, { took, longest }) => lines.push(`  ${name}: ${took.toFixed(0)} ms, page stands still up to ${longest.toFixed(0)} ms`);
  const D = await import("/data.js"), files = [manifest.stations.file.file, ...feeds.map((feed) => feed.stations.file)], packed = [];
  for (const file of files) { const container = D.readContainerDirectory(await D.fetchDataFile(file)); packed.push(await Promise.all(["name_offsets", "names_utf8"].map((name) => D.unpackStream(container, name)))); }
  const names = await watch(async () => { const all = []; for (const [offsets, bytes] of packed) await namesInSteps(offsets, bytes, all); return all; }); tell("the names prepared in steps", names);
  const completing = await watch(async () => completeNames(names.result, (number) => S.simplified(S.fullNameOf(stations, number)))); tell("the few names in full", completing);
  tell("today's search, the first one", await watch(async () => S.searchStations(stations, "qqqqq", () => true)));
  let other = 0; for (let station = 0; station < stations.count; station++) other += names.result[station] !== stations.simplifiedNames[station]; lines.push(`  names prepared differently: ${other}`);
  tell("today's search, later ones", await watch(async () => S.searchStations(stations, "frankfrut", () => true)));
  for (const question of ["frankfrut", "mucnhen hbf", "sten", "strassbourg"]) {
    const whole = await watch(async () => tolerantSearch(stations.simplifiedNames, question, rank)), steps = await watch(() => tolerantSearchInSteps(stations.simplifiedNames, question, rank));
    tell(`"${question}" in one go`, whole); tell(`"${question}" in steps`, steps); if (JSON.stringify(whole.result) !== JSON.stringify(steps.result)) lines.push("  DIFFERENT RESULTS");
  }
  let wanted = 1; const old = tolerantSearchInSteps(stations.simplifiedNames, "mucnhen hbf", rank, () => wanted === 1), began = performance.now(); setTimeout(() => { wanted = 2; }, 100); lines.push(`  the next letter typed after 100 ms: old search ${(await old) === null ? "given up" : "NOT given up"} after ${(performance.now() - began).toFixed(0)} ms`);
  return `${everything ? "all countries" : "Germany"}, ${stations.count} names\n${lines.join("\n")}`;
}, everything));
await browser.close(); server.close();
