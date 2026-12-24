// Measures what is usual for a distance (trial "Quicker than usual"): from each start below the times to up to 250 towns of the same country, as the page itself calculates them.
//   node checks/site/usual_times.js <served folder> <page in it> <result.json> [part] [of]          for example  0 2  and  1 2  side by side; about a minute for each start
// Then: node prototype/fit_usual.mjs <result.json> [<result.json> ...]
// The same for every country: two cities far apart and two or three towns of 5,000 to 40,000 residents drawn by lot; Mon-Thu, from the place, plain average from 6 to 22 h.
// The city networks of Paris and Lyon are left out: nothing made from their timetables may stand in another file.
const { chromium } = require("playwright"), { serve, address } = require("./serve.js"), fs = require("fs");
const STARTS = {
  "DE": [["Berlin", 13.41053, 52.52437], ["Hamburg", 9.99302, 53.55073], ["Heiligenhafen", 10.97628, 54.37037], ["Rottach-Egern", 11.77065, 47.68966]],
  "GB": [["London", -0.12574, 51.50853], ["Birmingham", -1.89983, 52.48142], ["Alexandria", -4.5864, 55.99379], ["Wednesfield", -2.08508, 52.5963]],
  "IE": [["Dublin", -6.24889, 53.33306], ["Cork", -8.47061, 51.89797], ["Wicklow", -6.04944, 52.975], ["Carrick-on-Suir", -7.41306, 52.34917]],
  "NL": [["Rotterdam", 4.47917, 51.9225], ["Groningen", 6.56667, 53.21917], ["Zutphen", 6.20139, 52.13833], ["Wervershoof", 5.15833, 52.73]],
  "BE": [["Brussels", 4.34878, 50.85045], ["Arlon", 5.81667, 49.68333], ["Boechout", 4.49195, 51.15959], ["Saint-Josse-ten-Noode", 4.37282, 50.8538]],
  "LU": [["Luxembourg", 6.13268, 49.60982], ["Esch-sur-Alzette", 5.98056, 49.49583], ["Petange", 5.88056, 49.55833], ["Soleuvre", 5.93781, 49.52148]],
  "DK": [["Copenhagen", 12.56553, 55.67594], ["Arhus", 10.21076, 56.15674], ["Hellerup", 12.57093, 55.73204], ["Hornslet", 10.32041, 56.3155]],
  "SE": [["Stockholm", 18.06871, 59.32938], ["Gothenburg", 11.96679, 57.70716], ["Mullsjoe", 13.87831, 57.9171], ["Nynaeshamn", 17.94793, 58.90337]],
  "NO": [["Oslo", 10.74609, 59.91273], ["Bergen", 5.32415, 60.39299], ["Klofta", 11.13805, 60.07407], ["Namsos", 11.49572, 64.46624]],
  "FI": [["Helsinki", 24.93545, 60.16952], ["Tampere", 23.78712, 61.49911], ["Ala-Malmi", 25.01332, 60.24818], ["Myyrmaeki", 24.84713, 60.26711]],
  "EE": [["Tallinn", 24.75353, 59.43696], ["Tartu", 26.72509, 58.38062], ["Valga", 26.0473, 57.77781], ["Tapa", 25.95861, 59.26056]],
  "LV": [["Riga", 24.10589, 56.946], ["Daugavpils", 26.53333, 55.88333], ["Adazi", 24.33678, 57.0708], ["Ulbroka", 24.30387, 56.9363]],
  "LT": [["Vilnius", 25.2798, 54.68916], ["Klaipeda", 21.13912, 55.7068], ["Plunge", 21.84417, 55.91139], ["Pasvalys", 24.39965, 56.06251]],
  "CZ": [["Prague", 14.42076, 50.08804], ["Brno", 16.60796, 49.19522], ["Kravare", 18.00472, 49.93203], ["Modrice", 16.60446, 49.11928]],
  "SK": [["Bratislava", 17.10674, 48.14816], ["Kosice", 21.25802, 48.71441], ["Stara Tura", 17.69433, 48.77721], ["Malacky", 17.02188, 48.43604]],
  "SI": [["Ljubljana", 14.50513, 46.05108], ["Ptuj", 15.87018, 46.42005], ["Grosuplje", 14.65891, 45.95579], ["Vrhnika", 14.29484, 45.9635]],
  "RO": [["Bucharest", 26.10626, 44.43225], ["Iasi", 27.6, 47.16667], ["Parscov", 26.55, 45.28333], ["Cernica", 26.28333, 44.41667]],
  "ES": [["Madrid", -3.70256, 40.4165], ["Barcelona", 2.15899, 41.38879], ["Alhaurin el Grande", -4.68728, 36.643], ["Cuevas del Almanzora", -1.88218, 37.29678]],
  "FR": [["Paris", 2.3488, 48.85341], ["Marseille", 5.38107, 43.29695], ["Saint-Yrieix-sur-Charente", 0.12706, 45.67521], ["Montrouge", 2.31393, 48.8162], ["Chalette-sur-Loing", 2.73587, 48.01337]],
  "IS": [["Reykjavik", -21.8954, 64.1355], ["Akureyri", -18.0885, 65.6835], ["Akranes", -21.9954, 64.3218]],
  "CY": [["Nicosia", 33.3643, 35.1753], ["Limassol", 33.0333, 34.6841]],
  "STT": [["Bolzano", 11.3548, 46.4983], ["Trento", 11.1211, 46.0679], ["Bressanone", 11.6572, 46.7176]],
};
const [folder, page, result, part = 0, of = 1] = process.argv.slice(2);
(async () => {
  const server = await serve(folder), browser = await chromium.launch(), found = {};
  for (const [name, starts] of Object.entries(STARTS).filter((_, at) => at % of === +part)) for (const [title, east, north] of starts) {
    const context = await browser.newContext({ viewport: { width: 1366, height: 900 } }), tab = await context.newPage();
    await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    await tab.route(/\/countries\.json/, async (route) => { const answer = await route.fetch(), json = await answer.json(); json.sets = []; await route.fulfill({ response: answer, json }); });
    try {
      await tab.addInitScript((own) => { for (const key of ["travel-times-trial-v1", "germany-travel-times-v1"]) localStorage.setItem(key, JSON.stringify({ places: [own], direction: "from", kindOfDay: "weekday" })); }, { identifierText: "", name: title, weight: 1, point: [Math.round(north * 1e7), Math.round(east * 1e7)] });
      await tab.goto(address + page); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 });
      await tab.evaluate((center) => germanyTravelTimes.map.jumpTo({ center, zoom: 7.5 }), [east, north]); await tab.waitForTimeout(2000);
      await tab.waitForFunction(() => germanyTravelTimes.countedPlaces() === 1 && germanyTravelTimes.isComplete(), null, { timeout: 60000 });
      const own = await tab.evaluate(async ([east, north]) => {
        const { tiles, regionMap, countryIndex, wantedNow } = germanyTravelTimes, { countryAt, loadOutlinesAt } = await import("./countries.js"), { allTowns } = await import("./towns.js"), { slowPartsOf } = await import("./slow.js"), { lastSameDay } = await import("./overnight.js");
        const turn = Math.PI / 180, kilometres = (town) => 2 * 6371 * Math.asin(Math.sqrt(Math.sin((town.latitude - north) * turn / 2) ** 2 + Math.cos(north * turn) * Math.cos(town.latitude * turn) * Math.sin((town.longitude - east) * turn / 2) ** 2));
        const points = (list) => list.map((one) => [one.latitude, one.longitude]), countryOf = (latitude, longitude) => (tiles.isHome(tiles.at(latitude, longitude)) ? "germany" : countryAt(countryIndex(), latitude, longitude));
        let towns = (await allTowns()).filter((one) => kilometres(one) < 900); await loadOutlinesAt(countryIndex(), [[north, east], ...points(towns)]); await tiles.bring([[north, east]]);
        const country = countryOf(north, east), isNear = (one) => { const key = countryAt(countryIndex(), one.latitude, one.longitude); return country === "germany" ? !key || key === "germany" : key === country; };
        towns = towns.filter(isNear).map((one) => [Math.sin(one.latitude * 9999 + one.longitude * 7777), one]).sort((one, other) => one[0] - other[0]).slice(0, 300).map((one) => one[1]);
        await tiles.bring(points(towns)); towns = towns.filter((one) => tiles.at(one.latitude, one.longitude) >= 0 && countryOf(one.latitude, one.longitude) === country).slice(0, 250);
        const [{ key, tile: own }] = wantedNow(), shares = Array.from({ length: 24 }, (_, hour) => (hour >= 6 && hour < 22 ? 1 / 16 : 0)), rows = [];
        for (const town of towns) {
          const tile = tiles.at(town.latitude, town.longitude); regionMap.watch([tile]); let waits, walks, hours;
          for (let tries = 0; tries < 40; tries++) { waits = regionMap.waitsAt(key, tile); walks = regionMap.endWalksAt(key, tile); hours = regionMap.hoursAt(key, tile); if (waits && walks && hours) break; await new Promise((done) => setTimeout(done, 50)); }
          if (!waits || !walks || !hours) continue;
          const { wait, walk, byStop } = slowPartsOf(waits, walks, shares), last = lastSameDay(walks.trips, walks.onFoot, germanyTravelTimes.aheadAt(own), germanyTravelTimes.aheadAt(tile));
          rows.push([town.name, +kilometres(town).toFixed(1), hours.reduce((sum, minutes, hour) => sum + shares[hour] * minutes, 0), wait / 60, walk / 60, byStop, 0, last && Math.round(last.leave / 60)]);
        }
        return { country, rows };
      }, [east, north]);
      found[name] ||= { key: own.country, rows: [] }; found[name].rows.push(...own.rows); console.log(own.country, title, own.rows.length + " towns");
    } catch (error) { console.log("STOPPED: " + name + ", " + title + ": " + error.message.split("\n")[0]); }
    await context.close(); fs.writeFileSync(result, JSON.stringify(found));
  }
  await browser.close(); server.kill(); console.log("DONE");
})();
