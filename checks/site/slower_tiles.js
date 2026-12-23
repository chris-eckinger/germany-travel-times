// No tile of Germany may become slower when a country is switched on. From the repository folder, with site/ packaged:
//     node checks/site/slower_tiles.js <countries,with,commas> <latitude> <longitude> [<latitude> <longitude> ...]
// For each starting place the page calculates Germany alone and then with the countries (weekday, both directions as the page starts).
// Every slower tile counts, however little, except those accepted by name in ACCEPTED. Exit code 1 if one is left.
const path = require("node:path");
const { chromium } = require("playwright");
const siteFolder = path.resolve(process.env.SITE_FOLDER || path.join(__dirname, "..", "..", "site")), { address, serve } = require("./serve.js");

// Accepted one by one, each with its entry in DECISIONS.md: the area, and by how many minutes at most. Never widen one to make the check pass.
const ACCEPTED = [
  { country: "czechia", name: "Zittau", south: 50.85, north: 50.97, west: 14.55, east: 14.80, minutes: 1.7 },
];
const LEAST = 0.01;      // minutes; below this it is rounding

const [, , list, ...numbers] = process.argv, keys = (list || "").split(",").filter(Boolean), places = [];
for (let i = 0; i + 1 < numbers.length; i += 2) places.push([+numbers[i], +numbers[i + 1]]);
if (!keys.length || !places.length || places.flat().some(Number.isNaN)) { console.error("node checks/site/slower_tiles.js <countries> <latitude> <longitude> ..."); process.exit(1); }

async function values(browser, hash, [latitude, longitude]) {
  const context = await browser.newContext({ viewport: { width: 1300, height: 850 } }), page = await context.newPage();
  await context.addInitScript((point) => { if (location.protocol !== "about:") localStorage.setItem("germany-travel-times-v1", JSON.stringify({ places: [{ identifierText: "", name: "x", weight: 1, point }], lists: [] })); }, [Math.round(latitude * 1e7), Math.round(longitude * 1e7)]);
  await page.goto(address + hash);
  await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.calculations && germanyTravelTimes.state.places.length && germanyTravelTimes.isComplete() && !germanyTravelTimes.isCombining(), null, { timeout: 180000 });
  const found = await page.evaluate(() => { const page = germanyTravelTimes, { tiles } = page, count = tiles.homeCount || tiles.count; return {
    on: page.countries() ? page.countries().keys : [], values: Array.from(page.allValues().subarray(0, count), (value) => (value === value ? value : -1)),
    latitude: Array.from(tiles.latitudeE7.subarray(0, count), (value) => value / 1e7), longitude: Array.from(tiles.longitudeE7.subarray(0, count), (value) => value / 1e7) }; });
  await context.close();
  return found;
}

(async () => {
  const server = await serve(siteFolder), browser = await chromium.launch();
  let wrong = 0;
  for (const place of places) {
    const alone = await values(browser, "", place), joined = await values(browser, "#countries=" + keys.join(","), place);
    if (alone.on.length || !keys.every((key) => joined.on.includes(key)) || alone.values.length !== joined.values.length) { console.log("FAILED: the countries were not switched as asked", alone.on, joined.on); wrong++; continue; }
    let left = 0, most = 0; const accepted = new Map();
    alone.values.forEach((before, tile) => {
      const now = joined.values[tile], loss = before < 0 ? 0 : now < 0 ? Infinity : now - before;
      if (loss <= LEAST) return;
      const latitude = alone.latitude[tile], longitude = alone.longitude[tile];
      const entry = ACCEPTED.find((area) => keys.includes(area.country) && loss <= area.minutes && latitude > area.south && latitude < area.north && longitude > area.west && longitude < area.east);
      if (entry) { const [count, least] = accepted.get(entry.name) || [0, 0]; accepted.set(entry.name, [count + 1, Math.max(least, loss)]); return; }
      left++; most = Math.max(most, loss);
      if (left <= 10) console.log(`    ${latitude.toFixed(4)}, ${longitude.toFixed(4)}: ${before.toFixed(1)} minutes alone, ${now < 0 ? "no connection" : now.toFixed(1)} with the countries`);
    });
    wrong += left;
    console.log(`${left ? "FAILED" : "ok"}: from ${place.join(", ")} with ${keys.join(", ")}: ${left} tiles of Germany slower${left ? `, at most ${most.toFixed(1)} minutes` : ""}` + [...accepted].map(([name, [count, loss]]) => `; accepted near ${name}: ${count}, at most ${loss.toFixed(2)} minutes`).join(""));
  }
  await browser.close(); server.kill();
  process.exit(wrong ? 1 : 0);
})().catch((error) => { console.log("FAILED:", error.message.slice(0, 400)); process.exit(1); });
