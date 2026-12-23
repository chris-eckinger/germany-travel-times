// How many countries a page can hold: memory and seconds with more and more countries on, one browser per step.
//     SITE_FOLDER=<site> node checks/site/capacity_check.js laptop|phone [near|everywhere] [country,country;country,...]
// near: one place, in Berlin. everywhere: one more in every country with a point below, so that a laptop loads all small tiles.
// Ends before the machine runs out: when less than 2 GB are available, the browser is closed and no further step is tried.
// The countries are added group by group (groups separated by semicolons). Browser: the resident memory of the page's own process at its peak.
const fs = require("node:fs"), path = require("node:path"), { execSync } = require("node:child_process"), { chromium } = require("playwright");
const siteFolder = process.env.SITE_FOLDER || path.resolve(__dirname, "..", "..", "site"), { address, serve, chosenByHand } = require("./serve.js");
const [size = "laptop", where = "near", list = ";luxembourg,netherlands,belgium,denmark;sweden;norway;finland;ireland,estonia,latvia;cyprus,iceland"] = process.argv.slice(2);
const SIZES = { laptop: { viewport: { width: 1366, height: 800 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
const POINTS = { france: [48.8586, 2.3470], luxembourg: [49.6, 6.1343], netherlands: [52.0894, 5.1101], denmark: [55.6727, 12.5646], belgium: [50.8457, 4.3570], ireland: [53.3466, -6.2930], estonia: [59.44, 24.737], latvia: [56.947, 24.12], cyprus: [35.1725, 33.3617], iceland: [64.144, -21.941], finland: [60.1719, 24.9414], norway: [59.911, 10.753], sweden: [59.3303, 18.0586] };
const kept = ([latitude, longitude], name) => ({ identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] });
const parentOf = (pid) => { try { return Number(fs.readFileSync(`/proc/${pid}/stat`, "utf8").split(") ").pop().split(" ")[1]); } catch (error) { return 0; } };
const isOurs = (pid) => { for (let at = pid; at > 1; at = parentOf(at)) if (at === process.pid) return true; return false; };
const largestRenderer = () => { let most = 0; for (const line of execSync("ps -eo pid,rss,args --no-headers", { maxBuffer: 1 << 26 }).toString().split("\n")) { const [, pid, rss, args] = line.match(/^\s*(\d+)\s+(\d+)\s+(.*)$/) || []; if (args && args.includes("--type=renderer") && isOurs(Number(pid))) most = Math.max(most, Number(rss)); } return most / 1024; };
const LEAST_AVAILABLE_MEGABYTES = 2048, availableMegabytes = () => Number(fs.readFileSync("/proc/meminfo", "utf8").match(/MemAvailable:\s+(\d+)/)[1]) / 1024;
(async () => {
  const server = await serve(siteFolder), on = [];
  try {
    for (const group of list.split(";")) {
      on.push(...group.split(",").filter(Boolean));
      const browser = chosenByHand(await chromium.launch()), context = await browser.newContext(SIZES[size]), page = await context.newPage(), errors = []; let peak = 0, crashed = false, machineIsFull = false;
      page.on("pageerror", (error) => errors.push(error.message)); page.on("crash", () => { crashed = true; });
      const watch = setInterval(() => { if (!machineIsFull && availableMegabytes() < LEAST_AVAILABLE_MEGABYTES) { machineIsFull = true; browser.close().catch(() => {}); return; } peak = Math.max(peak, largestRenderer()); }, 400);
      const places = [kept([52.525, 13.369], "Berlin"), ...(where === "everywhere" ? on.map((key) => kept(POINTS[key], key)) : [])];
      await context.addInitScript(([places, on]) => { if (location.protocol === "about:") return; if (!localStorage.getItem("germany-travel-times-v1")) { localStorage.setItem("germany-travel-times-v1", JSON.stringify({ places })); localStorage.setItem("germany-travel-times-v1-countries", JSON.stringify(on)); } }, [places, on]);
      const finished = () => page.waitForFunction(() => germanyTravelTimes.isComplete() && !germanyTravelTimes.calculations.state.running, null, { timeout: 900000, polling: 200 });
      const started = Date.now(); let line;
      try {
        await page.goto(address); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.allValues(), null, { timeout: 400000, polling: 100 });
        const coloured = (Date.now() - started) / 1000; await finished();
        const done = (Date.now() - started) / 1000, first = await page.evaluate(() => ({ tiles: germanyTravelTimes.tiles.count, keys: germanyTravelTimes.countries() ? germanyTravelTimes.countries().keys.length : 0, engine: (germanyTravelTimes.calculations.state.engine || {}).memoryMegabytes || 0 }));
        const again = Date.now(); await page.evaluate(() => document.querySelector("#kindOfDaySwitch button[data-value=friday]").click()); await page.waitForTimeout(500); await finished();
        const friday = (Date.now() - again) / 1000, engine = await page.evaluate(() => (germanyTravelTimes.calculations.state.engine || {}).memoryMegabytes || 0);
        line = `${first.keys} countries, ${(first.tiles / 1e6).toFixed(2)} million tiles, ${places.length} places: coloured after ${coloured.toFixed(0)} s, done after ${done.toFixed(0)} s, Friday ${friday.toFixed(0)} s; engine ${first.engine} MB, Friday ${engine} MB; browser at most ${peak.toFixed(0)} MB`;
      } catch (error) { line = `${on.length} countries: ${machineIsFull ? "ended by this check, the machine had less than 2 GB left" : crashed ? "THE PAGE CRASHED" : "STOPPED: " + error.message.split("\n")[0]}; browser at most ${peak.toFixed(0)} MB`; }
      clearInterval(watch); console.log(`${size}, ${where}, ${group || "Germany alone"}: ${line}${errors.length ? "; script errors: " + errors.join(" | ") : ""}`);
      await browser.close().catch(() => {}); if (crashed || machineIsFull) break;
    }
  } finally { server.kill(); }
})();
