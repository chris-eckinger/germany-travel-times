const { chromium } = require("playwright"), { address, serve } = require(process.argv[2] + "/checks/site/serve.js"), [,, , root, phone] = process.argv;
(async () => { const server = await serve(root), b = await chromium.launch(), c = await b.newContext(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } }), p = await c.newPage(), cd = await c.newCDPSession(p);
  await cd.send("Network.emulateNetworkConditions", { offline: false, latency: 40, downloadThroughput: 10e6 / 8, uploadThroughput: 5e6 / 8 }); await p.goto(address + "trial/", { waitUntil: "commit" });
  const at = (f) => p.waitForFunction(f, null, { timeout: 90000, polling: 50 }).then(() => p.evaluate(() => performance.now()));
  const [ready, colours] = await Promise.all([at(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady()), root.endsWith("ui1") ? at(() => document.body.classList.contains("showsStartMap")) : 0]);
  await at(() => germanyTravelTimes.regionMap.state.marks.firstTiles > 0);
  const tiles = await p.evaluate(() => germanyTravelTimes.regionMap.state.marks.firstTiles); console.log(root.slice(-3), phone ? "phone" : "laptop", "tiles", Math.round(tiles), "search ready", Math.round(ready), "colours", Math.round(colours)); await b.close(); server.kill(); process.exit(); })();
