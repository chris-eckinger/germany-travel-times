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
  // The page starts with Germany alone and restarts with the countries, also with one it switches on by itself for the place: only a result that stands for five seconds counts.
  const isReady = (wanted) => Boolean(globalThis.germanyTravelTimes && germanyTravelTimes.calculations && germanyTravelTimes.state.places.length && germanyTravelTimes.isComplete() && !germanyTravelTimes.isCombining()
    && wanted.every((key) => germanyTravelTimes.countries() && germanyTravelTimes.countries().keys.includes(key)));
  for (let since = 0, start = Date.now(); !since || Date.now() - since < 5000; await page.waitForTimeout(200)) {
    // A place in a country that is not on is kept, but not calculated: nothing to compare.
    if (Date.now() - start > 60000 && await page.evaluate(() => Boolean(globalThis.germanyTravelTimes && germanyTravelTimes.calculations) && !germanyTravelTimes.state.places.length).catch(() => false)) { await context.close(); return null; }
    if (Date.now() - start > 180000) throw new Error("the page was not ready within 180 s");
    since = await page.evaluate(isReady, chosen).catch(() => false) ? since || Date.now() : 0;
  }
  const found = await page.evaluate(() => { const { tiles } = germanyTravelTimes, on = germanyTravelTimes.countries() ? germanyTravelTimes.countries().parts : [];
    let end = tiles.homeCount || tiles.count; const starts = [["germany", 0]];                    // where the tiles of each country begin
    for (const part of on) { starts.push([part.key, end]); end += part.isFine ? NaN : part.tiles.coarse.tiles; }
    return { on: on.map((part) => part.key), starts, end, count: tiles.count }; });
  // Several countries have millions of tiles: too much for one answer as text, so each list comes as bytes, a piece at a time.
  const listOf = async (name, Kind) => {
    const list = new Kind(found.count), bytes = Buffer.from(list.buffer), piece = 3 * (1 << 20);
    for (let from = 0; from < bytes.length; from += piece) {
      const text = await page.evaluate(([name, from, piece]) => {
        const page = germanyTravelTimes, { tiles } = page, whole = name === "values" ? Float32Array.from(page.allValues().subarray(0, tiles.count), (value) => (value === value ? value : -1)) : tiles[name].subarray(0, tiles.count);
        const part = new Uint8Array(whole.buffer, whole.byteOffset, whole.byteLength).subarray(from, from + piece); let text = "";
        for (let at = 0; at < part.length; at += 32768) text += String.fromCharCode.apply(null, part.subarray(at, at + 32768));
        return btoa(text);
      }, [name, from, piece]);
      Buffer.from(text, "base64").copy(bytes, from);
    }
    return list;
  };
  found.high = await listOf("high", Uint32Array); found.low = await listOf("low", Uint32Array); found.values = Array.from(await listOf("values", Float32Array));
  found.latitude = Array.from(await listOf("latitudeE7", Int32Array), (value) => value / 1e7); found.longitude = Array.from(await listOf("longitudeE7", Int32Array), (value) => value / 1e7);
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
    if (!joined || !SAME(keys, joined.on)) { console.log("FAILED: the countries were not switched as asked", joined && joined.on); wrong++; continue; }
    const now = new Map(joined.values.map((value, tile) => [joined.countryOf(tile) + joined.high[tile] + ":" + joined.low[tile], value]));
    for (const chosen of smaller) {
      const fewer = await values(browser, chosen, place);
      if (!fewer) { console.log(`left out: with ${["germany", ...chosen].join(", ")} the page does not calculate ${place.join(", ")}`); continue; }
      const added = keys.filter((key) => !fewer.on.includes(key));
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
