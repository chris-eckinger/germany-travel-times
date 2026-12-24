// Measures the usual range for the trial "How quickly a place opens up": in every country homes drawn by lot, each resident with the same chance, and how many residents the page reaches from there.
//   node checks/site/open_up_times.js <served folder> <page in it> <result.json> [part] [of] [homes]          for example  0 3 ,  1 3  and  2 3  side by side; about 20 seconds for each home
// Then: node prototype/fit_open_up.mjs <result.json> [<result.json> ...]
// The same for every country. Mon-Thu, from the home, the page's own hours. The city networks of Paris and Lyon are left out: nothing made from their timetables may stand in another file.
const { chromium } = require("playwright"), { serve, address } = require("./serve.js"), fs = require("fs");
const [folder, page, result, part = 0, of = 1, homes = 24] = process.argv.slice(2), MINUTES = [30, 60, 90, 120, 180, 240, 300, 360];
(async () => {
  const server = await serve(folder), browser = await chromium.launch(), found = fs.existsSync(result) ? JSON.parse(fs.readFileSync(result, "utf8")) : {};
  const open = async (place) => {
    const context = await browser.newContext({ viewport: { width: 900, height: 700 } }), tab = await context.newPage(); await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    await tab.route(/\/countries\.json/, async (route) => { const answer = await route.fetch(), json = await answer.json(); json.sets = []; await route.fulfill({ response: answer, json }); });
    if (place) await tab.addInitScript((own) => { for (const key of ["travel-times-trial-v1", "germany-travel-times-v1"]) localStorage.setItem(key, JSON.stringify({ places: [own], direction: "from", kindOfDay: "weekday" })); }, { identifierText: "", name: "Home", weight: 1, point: place });
    await tab.goto(address + page); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 60000 }); return tab;
  };
  // The lot: the coarsest tiles of all regions with their residents, always in the same order and with the same numbers.
  const first = await open([500833000, 144357000]); await first.waitForFunction(() => { const all = germanyTravelTimes.regionMap.residentsWithin({ south: 30, north: 75, west: -30, east: 45 }, [60]); return all && all.isDone; }, null, { timeout: 90000 });
  const drawn = await first.evaluate(async (count) => {
    const { regionMap, countryIndex, tiles } = germanyTravelTimes, { countryAt, loadOutlinesAt } = await import("./countries.js"), of = new Map(), spots = [];
    for (const region of regionMap.index.regions.keys()) { const held = regionMap.chunks.get(region), chunk = held && held.a; if (!chunk || !chunk.geometry) continue; const { population, small, positions } = chunk.geometry; population.forEach((own, at) => { if (own) spots.push([...tiles.point(region * 2 ** 19 + positions[at] * 2 + (small[at] ? 1 : 0)), own * (small[at] ? 49 : 7)]); }); }
    await loadOutlinesAt(countryIndex(), spots.filter((_, at) => at % 5 === 0).map(([north, east]) => [north / 1e7, east / 1e7]));
    for (const spot of spots) { const [north, east] = [spot[0] / 1e7, spot[1] / 1e7], key = countryAt(countryIndex(), north, east) || "germany"; if (!of.has(key)) of.set(key, []); of.get(key).push(spot); }
    return Object.fromEntries([...of].map(([key, list]) => {
      const all = list.reduce((sum, one) => sum + one[2], 0), chosen = []; let sum = 0, next = 0;
      list.sort((one, other) => Math.sin(one[0] * 0.37 + one[1]) - Math.sin(other[0] * 0.37 + other[1]));
      for (const spot of list) { sum += spot[2]; while (next < count && sum >= (next + 0.5) / count * all) { chosen.push([spot[0], spot[1]]); next++; } }
      return [key, { residents: all, chosen }];
    }));
  }, +homes);
  await first.context().close(); const names = Object.keys(drawn).sort(); console.log(names.map((key) => key + " " + (drawn[key].residents / 1e6).toFixed(1)).join(", "));
  for (const key of names.filter((_, at) => at % of === +part)) {
    found[key] ||= []; const { chosen } = drawn[key];
    for (let at = found[key].length; at < chosen.length; at++) {
      let people = null;
      try {
        const tab = await open(chosen[at]);
        try { people = await (await tab.waitForFunction((minutes) => { if (germanyTravelTimes.countedPlaces() !== 1) return null; const all = germanyTravelTimes.regionMap.residentsWithin({ south: 30, north: 75, west: -30, east: 45 }, minutes); return all && all.isDone ? all.people : null; }, MINUTES, { timeout: 60000, polling: 500 })).jsonValue(); } finally { await tab.context().close(); }
      } catch (error) { console.log("STOPPED: " + key + " " + at + ": " + error.message.split("\n")[0]); }
      found[key].push(people); fs.writeFileSync(result, JSON.stringify(found));
    }
    console.log(key, found[key].filter(Boolean).length + " homes");
  }
  await browser.close(); server.kill(); console.log("DONE");
})();
