// No tile may become slower when a country is switched on, whichever countries were on before. From the repository folder, with site/ packaged:
//     node checks/site/slower_tiles.js <countries,with,commas> <latitude> <longitude> [<latitude> <longitude> ...]
// For each starting place the page calculates with all these countries and with each smaller selection of them: Germany alone, and
// all but one (Germany is always on). Weekday, both directions as the page starts, at phone size, because there every country
// keeps its large tiles: at laptop size a country's tiles get smaller as one looks at it, and other tiles cannot be compared.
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

async function values(browser, chosen, [latitude, longitude]) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), page = await context.newPage();
  await context.addInitScript((point) => { if (location.protocol !== "about:") localStorage.setItem("germany-travel-times-v1", JSON.stringify({ places: [{ identifierText: "", name: "x", weight: 1, point }], lists: [] })); }, [Math.round(latitude * 1e7), Math.round(longitude * 1e7)]);
  await page.goto(address + (chosen.length ? "#countries=" + chosen.join(",") : ""));
  await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.calculations && germanyTravelTimes.state.places.length && germanyTravelTimes.isComplete() && !germanyTravelTimes.isCombining(), null, { timeout: 180000 });
  const found = await page.evaluate(() => { const page = germanyTravelTimes, { tiles } = page, plain = (list) => Array.from(list.subarray(0, tiles.count)), on = page.countries() ? page.countries().parts : [];
    let end = tiles.homeCount || tiles.count; const starts = [["germany", 0]];                    // where the tiles of each country begin
    for (const part of on) { starts.push([part.key, end]); end += part.isFine ? NaN : part.tiles.coarse.tiles; }
    return { on: on.map((part) => part.key), starts, end, count: tiles.count, high: plain(tiles.high), low: plain(tiles.low), values: Array.from(page.allValues().subarray(0, tiles.count), (value) => (value === value ? value : -1)),
      latitude: plain(tiles.latitudeE7).map((value) => value / 1e7), longitude: plain(tiles.longitudeE7).map((value) => value / 1e7) }; });
  await context.close();
  if (found.end !== found.count) throw new Error("a country has small tiles, so its tiles cannot be compared");
  found.countryOf = (tile) => { let name = ""; for (const [key, start] of found.starts) if (tile >= start) name = key; return name; };
  return found;
}
const SAME = (one, other) => one.length === other.length && one.every((key) => other.includes(key));

(async () => {
  const server = await serve(siteFolder), browser = await chromium.launch();
  // Germany alone, and all but one of the countries.
  const smaller = [[], ...(keys.length > 1 ? keys.map((key) => keys.filter((other) => other !== key)) : [])];
  let wrong = 0;
  for (const place of places) {
    const joined = await values(browser, keys, place);
    if (!SAME(keys, joined.on)) { console.log("FAILED: the countries were not switched as asked", joined.on); wrong++; continue; }
    const now = new Map(joined.values.map((value, tile) => [joined.countryOf(tile) + joined.high[tile] + ":" + joined.low[tile], value]));
    for (const chosen of smaller) {
      const fewer = await values(browser, chosen, place), added = keys.filter((key) => !fewer.on.includes(key));
      if (!added.length) { console.log(`left out: ${chosen.join(", ")} switches on ${fewer.on.join(", ")} by itself`); continue; }
      const accepted = new Map(), left = new Map(); let missing = 0;
      fewer.values.forEach((before, tile) => {
        const country = fewer.countryOf(tile), after = now.get(country + fewer.high[tile] + ":" + fewer.low[tile]);
        if (after === undefined) { missing++; return; }
        const loss = before < 0 ? 0 : after < 0 ? Infinity : after - before;
        if (loss <= LEAST) return;
        const latitude = fewer.latitude[tile], longitude = fewer.longitude[tile];
        const entry = ACCEPTED.find((area) => added.includes(area.country) && loss <= area.minutes && latitude > area.south && latitude < area.north && longitude > area.west && longitude < area.east);
        if (entry) { const [count, least] = accepted.get(entry.name) || [0, 0]; accepted.set(entry.name, [count + 1, Math.max(least, loss)]); return; }
        const found = left.get(country) || []; left.set(country, found);
        found.push([loss, `    ${country} ${latitude.toFixed(4)}, ${longitude.toFixed(4)}: ${before.toFixed(1)} minutes before, ${after < 0 ? "no connection" : after.toFixed(1)} with ${added.join(", ")}`]);
      });
      const count = [...left.values()].reduce((sum, found) => sum + found.length, missing); wrong += count;
      for (const found of left.values()) for (const [, line] of found.sort(([one], [other]) => other - one).slice(0, 5)) console.log(line);
      console.log(`${count ? "FAILED" : "ok"}: from ${place.join(", ")}, ${added.join(", ")} added to ${["germany", ...fewer.on].join(", ")}: ` + (missing ? missing + " tiles missing; " : "") +
        (left.size ? [...left].map(([country, found]) => `${found.length} tiles of ${country} slower, at most ${found[0][0].toFixed(1)} minutes`).join("; ") : "no tile slower") + [...accepted].map(([name, [number, loss]]) => `; accepted near ${name}: ${number}, at most ${loss.toFixed(2)} minutes`).join(""));
    }
  }
  await browser.close(); server.kill();
  process.exit(wrong ? 1 : 0);
})().catch((error) => { console.log("FAILED:", error.message.slice(0, 400)); process.exit(1); });
