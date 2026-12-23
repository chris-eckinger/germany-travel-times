// No tile may become slower when a country is switched on, whichever countries were on before. From the repository folder, with site/ packaged:
//     node checks/site/slower_tiles.js <countries,with,commas> <latitude> <longitude> [<latitude> <longitude> ...]
// For each starting place the page calculates with all these countries and with smaller selections of them: the country of the place
// alone, and all but one (Germany is always on). A place outside Germany does not exist on the page while its country is off, so
// selections without its country are left out. From the place on a weekday (DIRECTION=to, KIND=friday, saturday or sunday for the others), at phone size, because there every country
// keeps its large tiles: at laptop size a country's tiles get smaller as one looks at it, and other tiles cannot be compared.
// A new link cannot be judged this way when it brings a country along (Finland brings Sweden, the way to Germany). Then name a second
// site folder, the same without the link: SITE_BEFORE=<folder> compares all these countries there with all of them here.
// Every slower tile counts, however little, except those accepted by name in ACCEPTED. Exit code 1 if one is left.
const path = require("node:path");
const { chromium } = require("playwright");
const siteFolder = path.resolve(process.env.SITE_FOLDER || path.join(__dirname, "..", "..", "site")), { address, serve } = require("./serve.js");

// Accepted one by one, each with its entry in DECISIONS.md: the area, and by how many minutes at most. Never widen one to make the check pass.
const ACCEPTED = [
  { country: "czechia", name: "Zittau", south: 50.85, north: 50.97, west: 14.55, east: 14.80, minutes: 1.7 },
];
const DIRECTION = process.env.DIRECTION || "from", KIND = process.env.KIND || "weekday";
const LEAST = 0.01;      // minutes; below this it is rounding

const [, , list, ...numbers] = process.argv, keys = (list || "").split(",").filter(Boolean), places = [];
for (let i = 0; i + 1 < numbers.length; i += 2) places.push([+numbers[i], +numbers[i + 1]]);
if (!keys.length || !places.length || places.flat().some(Number.isNaN)) { console.error("node checks/site/slower_tiles.js <countries> <latitude> <longitude> ..."); process.exit(1); }

async function values(browser, chosen, [latitude, longitude]) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), page = await context.newPage();
  await context.addInitScript(([point, direction, kindOfDay]) => { if (location.protocol !== "about:") localStorage.setItem("germany-travel-times-v1", JSON.stringify({ direction, kindOfDay, places: [{ identifierText: "", name: "x", weight: 1, point }], lists: [] })); }, [[Math.round(latitude * 1e7), Math.round(longitude * 1e7)], DIRECTION, KIND]);
  await page.goto(address + (chosen.length ? "#countries=" + chosen.join(",") : ""));
  await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.calculations && germanyTravelTimes.state.places.length && germanyTravelTimes.isComplete() && !germanyTravelTimes.isCombining(), null, { timeout: 180000 }).catch(async (error) => {
    const isAway = await page.evaluate(() => !germanyTravelTimes.state.places.length).catch(() => false);
    throw isAway ? new Error(`${latitude}, ${longitude} lies in none of the countries switched on: ${["germany", ...chosen].join(", ")}`) : error;
  });
  const started = await page.evaluate(() => [germanyTravelTimes.state.direction, germanyTravelTimes.state.kindOfDay].join());
  if (started !== [DIRECTION, KIND].join()) throw new Error("the page shows " + started);
  // The values come as text of their bytes: as lists of millions of numbers they broke the page with Finland on.
  const found = await page.evaluate(async () => { const page = germanyTravelTimes, { tiles } = page, on = page.countries() ? page.countries().parts : [];
    const packed = async (list) => { const part = list.slice(0, tiles.count), address = await new Promise((resolve) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.readAsDataURL(new Blob([part])); }); return [part.constructor.name, address.slice(address.indexOf(",") + 1)]; };
    let end = tiles.homeCount || tiles.count; const starts = [["germany", 0]];                    // where the tiles of each country begin
    for (const part of on) { starts.push([part.key, end]); end += part.isFine ? NaN : part.tiles.coarse.tiles; }
    return { on: on.map((part) => part.key), place: page.state.places[0].tile, starts, end, count: tiles.count, high: await packed(tiles.high), low: await packed(tiles.low), values: await packed(page.allValues()), latitude: await packed(tiles.latitudeE7), longitude: await packed(tiles.longitudeE7) }; });
  await context.close();
  for (const name of ["high", "low", "values", "latitude", "longitude"]) { const [kind, text] = found[name], bytes = Buffer.from(text, "base64"); found[name] = new globalThis[kind](bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)); if (found[name].length !== found.count) throw new Error(`${name}: ${found[name].length} values for ${found.count} tiles`); }
  found.values = found.values.map((value) => (value === value ? value : -1));
  if (found.end !== found.count) throw new Error("a country has small tiles, so its tiles cannot be compared");
  found.countryOf = (tile) => { let name = ""; for (const [key, start] of found.starts) if (tile >= start) name = key; return name; };
  found.home = found.countryOf(found.place);
  return found;
}
const SAME = (one, other) => one.length === other.length && one.every((key) => other.includes(key));

(async () => {
  const browser = await chromium.launch(), earlier = new Map(), folderBefore = process.env.SITE_BEFORE;
  if (folderBefore) {
    const server = await serve(path.resolve(folderBefore));
    for (const place of places) earlier.set(place, await values(browser, keys, place));
    await new Promise((resolve) => { server.once("exit", resolve); server.kill(); });      // the same port serves the other folder next
  }
  const server = await serve(siteFolder);
  let wrong = 0;
  for (const place of places) {
    const joined = await values(browser, keys, place);
    if (!SAME(keys, joined.on)) { console.log("FAILED: the countries were not switched as asked", joined.on); wrong++; continue; }
    const now = new Map(Array.from(joined.values, (value, tile) => [joined.countryOf(tile) + joined.high[tile] + ":" + joined.low[tile], value]));
    // The country of the place alone, and all but one of the countries; each selection once, and none without the country of the place.
    const alone = joined.home === "germany" ? [] : [joined.home], allButOne = keys.length > 1 ? keys.map((key) => keys.filter((other) => other !== key)) : [];
    const smaller = folderBefore ? [keys] : [alone, ...allButOne.filter((chosen) => !SAME(chosen, alone) && (joined.home === "germany" || chosen.includes(joined.home)))].filter((chosen) => !SAME(chosen, keys));
    if (!smaller.length) { console.log(`FAILED: from ${place.join(", ")} in ${joined.home} there is nothing to compare; name another country with it`); wrong++; continue; }
    for (const chosen of smaller) {
      const fewer = earlier.get(place) || await values(browser, chosen, place), added = folderBefore ? ["the new link"] : keys.filter((key) => !fewer.on.includes(key));
      if (folderBefore) console.log(`from ${place.join(", ")}: ${fewer.values.filter((value) => value >= 0).length} tiles have a value before, ${joined.values.filter((value) => value >= 0).length} now, of ${joined.count}`);
      if (!added.length) { console.log(`left out: ${chosen.join(", ")} switches on ${fewer.on.join(", ")} by itself`); continue; }
      const accepted = new Map(), left = new Map(); let missing = 0;
      fewer.values.forEach((before, tile) => {
        const country = fewer.countryOf(tile), after = now.get(country + fewer.high[tile] + ":" + fewer.low[tile]);
        if (after === undefined) { missing++; return; }
        const loss = before < 0 ? 0 : after < 0 ? Infinity : after - before;
        if (loss <= LEAST) return;
        const latitude = fewer.latitude[tile] / 1e7, longitude = fewer.longitude[tile] / 1e7;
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
