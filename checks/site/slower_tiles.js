// No tile may become slower when a country is switched on, whichever countries were on before. From the repository folder, with site/ packaged:
//     node checks/site/slower_tiles.js <countries,with,commas> <latitude> <longitude> [<latitude> <longitude> ...]
// For each starting place the page calculates with all these countries and with smaller selections of them: the country of the place
// alone, and all but one (Germany is always on; a place abroad needs its own country, so selections without it are left out). From the place on a weekday (DIRECTION=to, KIND=friday, saturday or sunday for the others), at phone size, because there every country
// keeps its large tiles: at laptop size a country's tiles get smaller as one looks at it, and other tiles cannot be compared.
// A new link cannot be judged this way when it brings a country along (Finland brings Sweden, the way to Germany). Then name a second
// site folder, the same without the link: SITE_BEFORE=<folder> compares all these countries there with all of them here.
// Every slower tile counts, however little, except those accepted by name in ACCEPTED. Exit code 1 if one is left.
const path = require("node:path");
const { chromium } = require("playwright");
const siteFolder = path.resolve(process.env.SITE_FOLDER || path.join(__dirname, "..", "..", "site")), { address, serve, chosenByHand } = require("./serve.js");

// Accepted one by one, each with its entry in DECISIONS.md: the area, and by how many minutes at most. Never widen one to make the check pass.
const ACCEPTED = [
  { country: "czechia", name: "Zittau", south: 50.85, north: 50.97, west: 14.55, east: 14.80, minutes: 1.7 },
];
const DIRECTION = process.env.DIRECTION || "from", KIND = process.env.KIND || "weekday";      // "to"; "friday", "saturday", "sunday"
const LEAST = 0.01;      // minutes; below this it is rounding

const [, , list, ...numbers] = process.argv, keys = (list || "").split(",").filter(Boolean), places = [];
for (let i = 0; i + 1 < numbers.length; i += 2) places.push([+numbers[i], +numbers[i + 1]]);
if (!keys.length || !places.length || places.flat().some(Number.isNaN)) { console.error("node checks/site/slower_tiles.js <countries> <latitude> <longitude> ..."); process.exit(1); }

async function values(browser, chosen, [latitude, longitude]) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), page = await context.newPage();
  // As the visitor's own choice: a phone asks before it switches on a large country that only a link names, and before the memory gets short (answered here).
  await context.addInitScript(([point, direction, kindOfDay, chosen]) => { if (location.protocol !== "about:") localStorage.setItem("germany-travel-times-v1", JSON.stringify({ direction, kindOfDay, places: [{ identifierText: "", name: "x", weight: 1, point }], lists: [] })); if (location.protocol !== "about:") localStorage.setItem("germany-travel-times-v1-countries", JSON.stringify(chosen)); if (location.protocol !== "about:") localStorage.setItem("germany-travel-times-v1-memory-agreed", "64000"); }, [[Math.round(latitude * 1e7), Math.round(longitude * 1e7)], DIRECTION, KIND, chosen]);
  await page.goto(address + (chosen.length ? "#countries=" + chosen.join(",") : ""));
  // With countries the page starts a second time; what it shows before that is Germany alone.
  await page.waitForFunction((abroad) => globalThis.germanyTravelTimes && germanyTravelTimes.calculations && (!abroad || germanyTravelTimes.countries()) && (germanyTravelTimes.state.awayPlaces.length || (germanyTravelTimes.state.places.length && germanyTravelTimes.isComplete() && !germanyTravelTimes.isCombining())), chosen.length > 0, { timeout: 180000 });
  const started = await page.evaluate(() => [germanyTravelTimes.state.direction, germanyTravelTimes.state.kindOfDay].join());
  if (started !== [DIRECTION, KIND].join()) throw new Error("the page shows " + started);
  if (await page.evaluate(() => !germanyTravelTimes.state.places.length)) { await context.close(); return null; }        // the place lies in a country that is off
  // The columns go out one by one as text: two million tiles as lists of numbers are too much for one answer of the browser.
  const found = await page.evaluate(() => { const page = germanyTravelTimes, { tiles } = page, on = page.countries() ? page.countries().parts : [];
    let end = tiles.homeCount || tiles.count; const starts = [["germany", 0]];                    // where the tiles of each country begin
    for (const part of on) { starts.push([part.key, end]); end += part.isFine ? NaN : part.tiles.coarse.tiles; }
    return { on: on.map((part) => part.key), place: (page.state.places[0] || {}).tile, starts, end, count: tiles.count }; });
  const column = async (name, Kind) => { const bytes = Buffer.from(await page.evaluate(async (name) => { const page = germanyTravelTimes, { tiles } = page;
    const list = name === "values" ? Float64Array.from(page.allValues().subarray(0, tiles.count)) : tiles[name].slice(0, tiles.count);
    return new Promise((resolve) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result.slice(reader.result.indexOf(",") + 1)); reader.readAsDataURL(new Blob([list])); }); }, name), "base64");
    const list = new Kind(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
    if (list.length !== found.count) throw new Error(name + " has another length than the tiles");
    return list; };
  found.high = await column("high", Uint32Array); found.low = await column("low", Uint32Array);
  found.values = (await column("values", Float64Array)).map((value) => (value === value ? value : -1));
  found.latitude = Float64Array.from(await column("latitudeE7", Int32Array), (value) => value / 1e7); found.longitude = Float64Array.from(await column("longitudeE7", Int32Array), (value) => value / 1e7);
  await context.close();
  if (found.end !== found.count) throw new Error("a country has small tiles, so its tiles cannot be compared");
  found.countryOf = (tile) => { let name = ""; for (const [key, start] of found.starts) if (tile >= start) name = key; return name; };
  return found;
}
const SAME = (one, other) => one.length === other.length && one.every((key) => other.includes(key));

(async () => {
  const browser = chosenByHand(await chromium.launch()), earlier = new Map(), folderBefore = process.env.SITE_BEFORE;
  if (folderBefore) {
    const server = await serve(path.resolve(folderBefore));
    for (const place of places) earlier.set(place, await values(browser, keys, place));
    await new Promise((resolve) => { server.once("exit", resolve); server.kill(); });      // the same port serves the other folder next
  }
  const server = await serve(siteFolder);
  // Germany alone, and all but one of the countries.
  const smaller = folderBefore ? [keys] : [[], ...(keys.length > 1 ? keys.map((key) => keys.filter((other) => other !== key)) : [])];
  let wrong = 0;
  for (const place of places) {
    const joined = await values(browser, keys, place);
    if (!joined) { console.log("FAILED: the place lies in none of the countries", place.join(", ")); wrong++; continue; }
    if (!SAME(keys, joined.on)) { console.log("FAILED: the countries were not switched as asked", joined.on); wrong++; continue; }
    const now = new Map(Array.from(joined.values, (value, tile) => [joined.countryOf(tile) + joined.high[tile] + ":" + joined.low[tile], value]));
    const home = joined.countryOf(joined.place), alone = home === "germany" ? [] : [home];
    const selections = folderBefore ? smaller : [alone, ...smaller.filter((chosen) => chosen.length && !SAME(chosen, alone))].filter((chosen) => !SAME(chosen, keys));
    if (!selections.length) { console.log(`FAILED: from ${place.join(", ")} in ${home} there is nothing to compare; name another country with it`); wrong++; continue; }
    for (const chosen of selections) {
      const fewer = folderBefore ? earlier.get(place) : await values(browser, chosen, place);
      if (!fewer) { console.log(`left out: the place lies in none of ${["germany", ...chosen].join(", ")}`); continue; }
      const added = folderBefore ? ["the new link"] : keys.filter((key) => !fewer.on.includes(key));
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
      console.log(`${count ? "FAILED" : "ok"}: ${KIND}, ${DIRECTION} ${place.join(", ")}, ${added.join(", ")} added to ${["germany", ...fewer.on].join(", ")}: ` + (missing ? missing + " tiles missing; " : "") +
        (left.size ? [...left].map(([country, found]) => `${found.length} tiles of ${country} slower, at most ${found[0][0].toFixed(1)} minutes`).join("; ") : "no tile slower") + [...accepted].map(([name, [number, loss]]) => `; accepted near ${name}: ${number}, at most ${loss.toFixed(2)} minutes`).join(""));
    }
  }
  await browser.close(); server.kill();
  process.exit(wrong ? 1 : 0);
})().catch((error) => { console.log("FAILED:", error.message.slice(0, 400)); process.exit(1); });
