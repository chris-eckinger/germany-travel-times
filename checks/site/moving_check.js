// The map keeps its colours while it is dragged and zoomed: with a real mouse, looking at the picture several times a second.
//     node checks/site/moving_check.js <site folder> [phone]
// The folder holds the page by regions with vendor/ beside or in it. Land without colours is counted against the same view when it is finished.
const playwright = require("playwright"), { serve, address } = require("./serve.js"), folder = process.argv[2], isPhone = process.argv[3] === "phone";
if (!folder) { console.log("The folder of the site is missing"); process.exit(2); }
let failed = 0, count = 0;
const check = (name, passed, detail) => { count++; if (!passed) failed++; console.log(`${passed ? "ok     " : "FAILED "} ${name}${detail === undefined ? "" : ": " + JSON.stringify(detail)}`); };
const WIDTH = isPhone ? 390 : 1366, HEIGHT = isPhone ? 844 : 800, pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
(async () => {
  const server = await serve(folder), browser = await playwright.chromium.launch(), errors = [];
  const context = await browser.newContext(isPhone ? { viewport: { width: WIDTH, height: HEIGHT }, isMobile: true, hasTouch: true } : { viewport: { width: WIDTH, height: HEIGHT } }), page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message)); await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
  await page.goto(address);
  await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 });
  const finished = () => page.waitForFunction(() => germanyTravelTimes.state.places.length && germanyTravelTimes.isComplete() && !germanyTravelTimes.regionMap.searchesLeft(), null, { timeout: 90000, polling: 50 });
  {                                                   // a place as kept from an earlier visit
    const key = await page.evaluate(() => Object.keys(localStorage).find((name) => /^travel-times.*-v1$/.test(name)) || "travel-times-trial-v1");
    await page.evaluate((name) => localStorage.setItem(name, JSON.stringify({ places: [{ identifierText: "", name: "Berlin", weight: 1, point: [525250000, 133690000] }] })), key); await page.reload();
    await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 });
  }
  await finished();
  await page.evaluate(() => {
    const ACROSS = 48, DOWN = 36, small = Object.assign(document.createElement("canvas"), { width: ACROSS, height: DOWN }), context = small.getContext("2d", { willReadFrequently: true }), { mapView } = germanyTravelTimes;
    const mercator = (latitude) => Math.log(Math.tan(Math.PI / 4 + latitude * Math.PI / 360)); context.imageSmoothingEnabled = false;
    // For each field of the screen: 1 with a colour of the scale, 0 empty or grey.
    globalThis.colouredFields = () => {
      const drawn = germanyTravelTimes.drawn(), view = mapView.box(0), fields = new Uint8Array(ACROSS * DOWN); if (!drawn || !drawn.box) return fields;
      const { hexagonCanvas: picture } = mapView, { box } = drawn, across = picture.width / (box.east - box.west), top = mercator(box.north), down = picture.height / (top - mercator(box.south));
      context.clearRect(0, 0, ACROSS, DOWN); context.drawImage(picture, (view.west - box.west) * across, (top - mercator(view.north)) * down, (view.east - view.west) * across, (mercator(view.north) - mercator(view.south)) * down, 0, 0, ACROSS, DOWN);
      const { data } = context.getImageData(0, 0, ACROSS, DOWN);
      for (let field = 0; field < fields.length; field++) { const [red, green, blue, solid] = data.subarray(4 * field, 4 * field + 4); fields[field] = solid < 100 || Math.abs(red - green) < 8 && Math.abs(green - blue) < 8 ? 0 : 1; }
      return fields;
    };
    globalThis.record = () => {
      const samples = [], began = performance.now(); let isOn = true, next = 0;
      const look = () => { if (!isOn) return; if (performance.now() >= next) { next = performance.now() + 200; const { lng, lat } = germanyTravelTimes.map.getCenter(); samples.push({ after: Math.round(performance.now() - began), centre: [lng, lat], zoom: germanyTravelTimes.map.getZoom(), fields: colouredFields() }); } requestAnimationFrame(look); };
      requestAnimationFrame(look); globalThis.stopRecording = () => { isOn = false; return samples; };
    };
  });
  // Returns the share of coloured land that was missing in each sample, in percent.
  const film = async (centre, zoom, act) => {
    await page.evaluate(([middle, level]) => germanyTravelTimes.map.jumpTo({ center: middle, zoom: level }), [centre, zoom]); await pause(200); await finished(); await pause(1500);
    await page.evaluate(() => record()); await act(); await pause(300);
    return page.evaluate(async () => {
      const samples = stopRecording(), shares = [];
      for (const { centre, zoom, fields } of samples) {
        germanyTravelTimes.map.jumpTo({ center: centre, zoom }); await new Promise((resolve) => setTimeout(resolve, 120));
        for (let tries = 0; tries < 400 && !germanyTravelTimes.isComplete(); tries++) await new Promise((resolve) => setTimeout(resolve, 25));
        await new Promise((resolve) => setTimeout(resolve, 150)); const land = colouredFields(); let all = 0, empty = 0;
        for (let field = 0; field < land.length; field++) if (land[field]) { all++; if (!fields[field]) empty++; }
        shares.push(all ? Math.round(100 * empty / all) : 0);
      }
      return shares;
    });
  };
  const middle = [WIDTH / 2 + (isPhone ? 0 : 150), HEIGHT / 2 - 60];
  const drag = async (across, down, milliseconds) => {
    const from = [middle[0] - across / 2, middle[1] - down / 2], began = Date.now(); await page.mouse.move(...from); await page.mouse.down();
    for (let share = 0; share < 1;) { share = Math.min(1, (Date.now() - began) / milliseconds); await page.mouse.move(from[0] + across * share, from[1] + down * share); await pause(12); }
    await page.mouse.up();
  };
  const wheel = async (turns, delta) => { await page.mouse.move(...middle); for (let turn = 0; turn < turns; turn++) { await page.mouse.wheel(0, delta); await pause(90); } };
  const mean = (shares) => Math.round(shares.reduce((sum, share) => sum + share, 0) / shares.length), step = isPhone ? 300 : 800;
  const passes = (name, shares, most) => check(`${name}: hardly any land without colours`, shares.length > 5 && mean(shares) <= most, { mean: mean(shares), worst: Math.max(...shares), samples: shares.length });
  passes("slow drag over three screens", await film([9, 50], 7, async () => { for (let time = 0; time < 3; time++) await drag(-step, 0, 1500); }), 4);
  passes("fast drag over four screens", await film([2.5, 47.5], 7, async () => { for (let time = 0; time < 4; time++) await drag(-step, 0, 350); }), 10);
  passes("zooming out with the wheel from a city to the whole country", await film([8.68, 50.11], 10, () => wheel(14, 240)), 5);
  const coarse = () => page.evaluate(() => [...germanyTravelTimes.regionMap.chunks.values()].filter((held) => held.a && held.a.geometry).length); let before = 0;
  passes("zooming in and dragging on", await film([10, 50.5], 5.6, async () => { before = await coarse(); await wheel(14, -200); for (let time = 0; time < 3; time++) { await drag(-step, 0, 500); await drag(0, -400, 500); } }), 5);
  const after = await coarse(); check("the coarse tiles seen before are still there", before > 50 && after >= before, { before, after });
  check("no errors", !errors.length && !await page.evaluate(() => germanyTravelTimes.regionMap.state.failure), errors);
  console.log(`${failed ? "FAILED" : "PASSED"}: ${count} checks`); await browser.close(); server.kill(); process.exit(failed ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
