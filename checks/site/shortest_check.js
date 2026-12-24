// The browser check of the trial "window" (web/window.js): the second view for several places, whose colours start at the shortest time anywhere.
//     node checks/site/shortest_check.js <served folder> <page in it, "" for its root> [laptop|phone] [groups[=<part of a name>] | minutes]
// Without "groups": the switch, the ordinary colours until the shortest time is known, the legend, and that the value stays while the map moves.
// With "groups": for groups of places all over the map, whether the shortest time found around the places is that of the whole map (the coarsest
// tiles of all regions, then every tile of the 40 best ones). It takes one to three minutes a group.
// With "minutes": the towns with their minutes and the rings of the own places in that view: nothing of it without the trials, times that are those
// of the exact tiles, rings in the colour of their number, and a map that works without the files.
const playwright = require("playwright"), { serve, address } = require("./serve.js");
const [folder, page, ...options] = process.argv.slice(2); if (page === undefined) { console.log("Usage: see the first lines of this file"); process.exit(2); }
const isPhone = options.includes("phone"), groupsOption = options.find((one) => one.startsWith("groups")), outcomes = [];
const check = (name, isRight, more = "") => { outcomes.push(isRight); console.log((isRight ? "ok      " : "FAILED  ") + name + (more === "" ? "" : "  (" + more + ")")); };
const CITIES = { aachen: [6.0914, 50.7678], berlin: [13.3695, 52.525], munich: [11.558, 48.1402], hamburg: [10.0067, 53.5528], dresden: [13.732, 51.0403], lyon: [4.859, 45.7605], frankfurt: [8.663, 50.107], brussels: [4.3571, 50.8455], madrid: [-3.69, 40.4065], stockholm: [18.058, 59.3303], bergen: [5.333, 60.3905], umea: [20.267, 63.83], tromso: [18.955, 69.649], dublin: [-6.2463, 53.3527], edinburgh: [-3.189, 55.952], london: [-0.1277, 51.531], copenhagen: [12.5645, 55.6727], prague: [14.4353, 50.0831], barcelona: [2.14, 41.379], seville: [-5.976, 37.392] };
const GROUPS = [["five German cities", ["aachen", "berlin", "munich", "hamburg", "dresden"]], ["three countries", ["lyon", "frankfurt", "brussels"]], ["uneven weight 1 to 9", ["hamburg", "munich"], [1, 9]], ["far apart", ["madrid", "stockholm"]], ["a detour", ["bergen", "umea"]], ["around the sea", ["dublin", "edinburgh", "london"]], ["Copenhagen and Prague", ["copenhagen", "prague"]], ["Spain", ["barcelona", "seville"]]];

(async () => {
  const server = await serve(folder), browser = await playwright.chromium.launch();
  const asked = [], open = async (fragment, broken = null) => {
    const context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } }), tab = await context.newPage();
    tab.on("pageerror", (error) => check("no script errors", false, error.message));
    tab.on("request", (request) => asked.push(request.url())); if (broken) await tab.route(broken, (route) => route.abort());
    await tab.goto(address + page + fragment); await settled(tab, 0); return tab;
  };
  const settled = (tab, count) => tab.waitForFunction((count) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === count && germanyTravelTimes.isComplete(), count, { timeout: 180000 });
  const choose = (tab, label) => tab.evaluate((label) => [...document.querySelectorAll(".segments button")].find((one) => one.textContent === label).click(), label);
  const addPlaces = async (tab, names, weights) => {
    for (const [number, name] of names.entries()) {
      await tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, CITIES[name]);
      await tab.waitForFunction(() => !document.getElementById("selectionCard").hidden && !document.getElementById("addPlaceButton").disabled, null, { timeout: 20000 });
      await tab.evaluate(() => { document.getElementById("addPlaceButton").click(); document.getElementById("selectionClose").click(); }); await settled(tab, number + 1);
    }
    if (weights) { await tab.evaluate((weights) => [...document.querySelectorAll("#placesList input[type=number]")].forEach((input, number) => { input.value = weights[number]; input.dispatchEvent(new Event("input")); input.dispatchEvent(new Event("change")); }), weights); await tab.waitForTimeout(500); await settled(tab, names.length); }
  };
  const best = async (tab, seconds = 170) => { await tab.waitForFunction(() => germanyTravelTimes.regionMap.best() !== null, null, { timeout: seconds * 1000 }); return tab.evaluate(() => germanyTravelTimes.regionMap.best()); };
  const seen = (tab) => tab.evaluate(() => ({ isShown: document.body.classList.contains("showsWindow"), title: document.getElementById("legendTitle").textContent, times: [...document.querySelectorAll("#windowTimes span")].map((one) => one.textContent), note: document.getElementById("legendNote").textContent, isOffered: !document.getElementById("windowSwitch").hidden }));

  if (options.includes("minutes")) {
    const NAMES = ["aachen", "berlin", "munich", "hamburg", "dresden"], LINK = "#trials=1&window=on&dots=on&legendwords=clearer", ofMinutes = /summits\.json|\/s[.-][^/]*\.bin/;
    const features = (tab, source) => tab.evaluate((source) => { const one = germanyTravelTimes.map.getStyle().sources[source]; return one ? one.data.features.map(({ properties, geometry }) => ({ ...properties, at: geometry.coordinates })) : null; }, source);
    const exact = (tab, [lng, lat]) => tab.evaluate(([lng, lat]) => germanyTravelTimes.valueOfTile(germanyTravelTimes.regionMap.tiles.at(lat, lng)), [lng, lat]);
    const minutes = (text) => { const [, hours, rest] = /(?:(\d+) h ?)?(\d+)?/.exec(text); return 60 * (hours || 0) + Number(rest || 0); }, colourFor = (value, shortest, colours) => colours[[15, 30, 45, 60, 120].filter((end) => value - shortest >= end).length];
    let tab = await open(""); await addPlaces(tab, NAMES.slice(0, 2)); await tab.waitForTimeout(1500);
    check("without the trials: no file asked for, no layer", !asked.some((one) => ofMinutes.test(one)) && await tab.evaluate(() => !germanyTravelTimes.map.getLayer("summit-minutes") && !germanyTravelTimes.map.getSource("summits"))); await tab.context().close();
    tab = await open(LINK); await addPlaces(tab, NAMES); await tab.evaluate(() => germanyTravelTimes.map.jumpTo({ center: [10.4, 51.2], zoom: 5.3 })); await settled(tab, 5);
    check("usual colours: open rings, no minutes", !await features(tab, "summits") && (await features(tab, "place-dots")).every((one) => one.dot === "place-dot" && !one.time));
    // Every number a ring ever carries is written down: none may be the mean of only some of the places.
    await tab.evaluate(() => { globalThis.log = {}; setInterval(() => { const one = germanyTravelTimes.map.getStyle().sources["place-dots"]; for (const { properties, geometry } of one.data.features) if (properties.time) (log[geometry.coordinates.join()] = log[geometry.coordinates.join()] || {})[properties.time.trim()] = true; }, 20); });
    let began = Date.now(); await choose(tab, "Best areas in detail"); const shortest = await best(tab), seconds = (Date.now() - began) / 1000;
    // The work on the towns starts up to a second after the shortest time is known; until then the page still counts as finished.
    await tab.waitForFunction(() => germanyTravelTimes.map.getStyle().sources["place-dots"].data.features.every((one) => one.properties.time), null, { timeout: 60000 }).catch(() => {}); await settled(tab, 5); const untilTowns = (Date.now() - began) / 1000; await tab.waitForTimeout(2500);
    const log = await tab.evaluate(() => globalThis.log); check("a ring gets one number, the final one", Object.keys(log).length === 5 && Object.values(log).every((one) => Object.keys(one).length === 1), "shortest time after " + seconds.toFixed(1) + " s, everything after " + untilTowns.toFixed(1) + " s");
    const towns = await features(tab, "summits") || [], rings = await features(tab, "place-dots"), colours = await tab.evaluate(() => [...document.querySelectorAll("#windowLegend .legendBar span")].map((one) => "#" + one.style.background.match(/\d+/g).map((part) => Number(part).toString(16).padStart(2, "0")).join("")));
    check("the view brings towns and own places with their minutes", towns.length > 5 && rings.length === 5 && rings.every((one) => one.time), towns.slice(0, 5).map((one) => one.name + " " + one.text).join(", ") + " / " + rings.map((one) => one.time.trim()).join(", "));
    const values = []; for (const ring of rings) values.push(await exact(tab, ring.at));
    check("rings: the number is the exact time and the middle has its colour", rings.every((ring, at) => Math.abs(minutes(ring.time.trim()) - values[at]) <= 0.51 && ring.dot === "place-dot-" + colourFor(values[at], shortest, colours)), rings.map((ring, at) => values[at].toFixed(1) + " " + ring.dot.slice(10)).join(", "));
    // Zoomed out, a tap a little beside the dot of a town, or on the ring of a place, opens exactly that tile; the card then has the same time.
    const tapped = []; for (const { at, text, time } of [...towns.slice(0, 3), rings[1], rings[3]]) {
      const place = await tab.evaluate((at) => { const { map } = germanyTravelTimes, dot = map.project(at), box = map.getCanvas().getBoundingClientRect(); return [box.left + dot.x + 3, box.top + dot.y + 2]; }, at); await tab.evaluate(() => document.getElementById("selectionClose").click()); if (isPhone) await tab.touchscreen.tap(...place); else await tab.mouse.click(...place); await tab.waitForTimeout(1500); await settled(tab, 5);
      const card = await tab.evaluate(([lng, lat]) => ({ words: document.getElementById("selectionValues").innerText.replace(/\s+/g, " "), isIt: germanyTravelTimes.state.selection && germanyTravelTimes.state.selection.tile === germanyTravelTimes.regionMap.tiles.at(lat, lng) }), at); tapped.push(card.isIt && card.words.includes((text || time).trim().replace(/\s+/g, " "))); if (!tapped.at(-1)) console.log("        " + JSON.stringify(card), text || time);
    }
    check("a tap on a town or an own place opens exactly that tile, with the same time", tapped.every(Boolean), tapped.join());
    const look = () => tab.evaluate(() => { const top = (id) => document.getElementById(id).getBoundingClientRect().top; return { bars: [...new Set([...document.querySelectorAll("#selectionValues .eachBar i")].map((one) => getComputedStyle(one).backgroundColor))], muted: getComputedStyle(document.getElementById("selectionClose")).color, compareFirst: top("compareButton") < top("addPlaceButton") }; });
    await tab.evaluate((at) => { const { map } = germanyTravelTimes, point = map.project(at); map.fire("click", { point, lngLat: { lng: at[0], lat: at[1] }, originalEvent: new MouseEvent("click") }); }, towns[0].at); await tab.waitForTimeout(1500); let card = await look();
    check("the card in this view: grey bars, comparing before adding", card.bars.length === 1 && card.bars[0] === card.muted && card.compareFirst, card.bars.join(" "));
    await choose(tab, "Usual colours"); await tab.waitForTimeout(1200); card = await look(); check("the card in the usual colours is as before: coloured bars, adding first", card.bars.length > 1 && !card.compareFirst, card.bars.join(" "));
    await tab.evaluate(() => document.getElementById("selectionClose").click()); await choose(tab, "Best areas in detail"); await best(tab); await settled(tab, 5); await tab.waitForTimeout(500);
    let wrong = 0; for (const town of towns.slice(0, 6)) { await tab.evaluate((center) => germanyTravelTimes.map.jumpTo({ center, zoom: 11 }), town.at); await settled(tab, 5); const value = await exact(tab, town.at); if (value === null || Math.abs(minutes(town.text) - value) > 0.51 || town.dot !== "summit-" + colourFor(value, shortest, colours)) { wrong++; console.log("        " + town.name, town.text, value, town.dot); } }
    check("towns: number and colour are those of the exact tile, seen close up", towns.length > 5 && !wrong);
    await choose(tab, "Usual colours"); await tab.waitForTimeout(1500); check("back to the usual colours: no minutes", !(await features(tab, "summits")).length && (await features(tab, "place-dots")).every((one) => one.dot === "place-dot" && !one.time)); await tab.context().close();
    for (const [name, broken] of [["the list", "**/summits.json"], ["the tiles", "**/s.*.bin"]]) {
      tab = await open(LINK, broken); await addPlaces(tab, NAMES.slice(0, 3)); await choose(tab, "Best areas in detail"); await best(tab); await settled(tab, 3); await tab.waitForTimeout(1500);
      check("without " + name + " of the minutes the view works, only without towns", (await seen(tab)).isShown && !((await features(tab, "summits")) || []).length && !await tab.evaluate(() => germanyTravelTimes.regionMap.state.failure)); await tab.context().close();
    }
  } else if (groupsOption) {
    for (const [name, places, weights] of GROUPS.filter(([name]) => name.includes(groupsOption.split("=")[1] || ""))) {
      const tab = await open("#trials=1&window=on");
      try {
        await addPlaces(tab, places, weights);
        if (await tab.evaluate(() => /Nothing connects/.test(document.getElementById("legendApart").textContent))) { check(name + ": nothing connects them, so there is no shortest time", !(await seen(tab)).isShown); continue; }
        await choose(tab, "Best areas in detail"); let began = Date.now(); const near = await best(tab), nearSeconds = (Date.now() - began) / 1000;
        await tab.evaluate(() => { const { settings } = germanyTravelTimes; settings.roomAroundPlacesForBest = { degrees: 90, share: 0 }; settings.regionsLookedAtForBest = 40; germanyTravelTimes.regionMap.seekBest(null); }); await choose(tab, "Best areas in detail");
        began = Date.now(); const everywhere = await best(tab, 400);
        check(name + ": the shortest time around the places is that of the whole map", Math.abs(near - everywhere) < 0.01, near + " in " + nearSeconds.toFixed(1) + " s, whole map " + everywhere + " in " + ((Date.now() - began) / 1000).toFixed(0) + " s");
      } catch (error) { check(name, false, error.message.split("\n")[0]); } finally { await tab.context().close(); }
    }
  } else {
    let tab = await open(""); await addPlaces(tab, ["berlin", "munich"]); check("without the trial there is no switch", !(await seen(tab)).isOffered); await tab.context().close();
    tab = await open("#trials=1&window=on"); await addPlaces(tab, ["berlin"]); check("one place: no switch", !(await seen(tab)).isOffered);
    for (const name of ["munich", "hamburg"]) { await tab.evaluate(([lng, lat]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, CITIES[name]); await tab.waitForTimeout(1500); await tab.evaluate(() => { document.getElementById("addPlaceButton").click(); document.getElementById("selectionClose").click(); }); await settled(tab, name === "munich" ? 2 : 3); }
    check("several places: the switch is there, the ordinary colours first", (await seen(tab)).isOffered && !(await seen(tab)).isShown);
    // What is on the screen, every 20 ms from the choice on: the ordinary legend with its colours, then the new one, never an empty map.
    await tab.evaluate(() => { globalThis.log = []; setInterval(() => log.push([document.body.classList.contains("showsWindow"), getComputedStyle(document.getElementById("legendScale")).display !== "none", document.querySelectorAll("#windowTimes span").length]), 20); });
    await choose(tab, "Best areas in detail"); const value = await best(tab); await tab.waitForFunction(() => document.body.classList.contains("showsWindow"), null, { timeout: 15000 }); await tab.waitForTimeout(500);
    const log = await tab.evaluate(() => globalThis.log), changes = log.filter((one, number) => number && one[0] !== log[number - 1][0]).length;
    check("the ordinary legend stands until the new one has its times, and it changes once", changes <= 1 && log.every(([isShown, ordinary, times]) => isShown !== ordinary && (!isShown || times === 4)));
    let now = await seen(tab); check("the legend names places, day and hours, and four times", now.title === "Average from 3 places, Mon–Thu, except nights" && now.times.length === 4, now.title + " / " + now.times.join(" · "));
    const fits = await tab.evaluate(() => { const panel = document.getElementById("panel"); if (panel.classList.contains("collapsed")) document.getElementById("panelHeader").click(); const buttons = [...document.querySelectorAll("#windowSwitch button")], times = [...document.querySelectorAll("#windowTimes span")].map((one) => one.getBoundingClientRect()); return [buttons.every((one) => one.scrollWidth <= one.clientWidth), buttons[0].offsetHeight === document.querySelector("#directionSwitch button").offsetHeight, times.every((one, number) => !number || one.left > times[number - 1].right + 3)]; }); check("the words of the switch and the times have room", fits.every(Boolean), fits.join());
    const strength = await tab.evaluate(() => [getComputedStyle(document.querySelector("#windowLegend .legendBar span")).opacity, String(germanyTravelTimes.settings.hexagonOpacity)]); check("the legend shows the colours as strong as the map", strength[0] === strength[1], strength.join());
    for (const [lng, lat, zoom] of [[13.4, 52.5, 9], [2.3, 48.8, 7], [10, 51, 6]]) { await tab.evaluate(([lng, lat, zoom]) => germanyTravelTimes.map.jumpTo({ center: [lng, lat], zoom }), [lng, lat, zoom]); await settled(tab, 3); await tab.waitForTimeout(300); check("the shortest time stays while the map moves to " + lng + ", " + lat, await best(tab) === value && (await seen(tab)).isShown); }
    await choose(tab, "→ to the places"); await settled(tab, 3); await best(tab); await tab.waitForTimeout(2500); now = await seen(tab); check("to the places", now.title.startsWith("Average to 3 places"), now.title);
    await choose(tab, "Longest trip"); await best(tab); await tab.waitForTimeout(2500); now = await seen(tab); check("the longest trip", now.isShown && now.title.startsWith("Longest trip to 3 places"), now.title + " / " + now.times[0]);
    const ends = await tab.evaluate(() => [...document.querySelectorAll("#windowLegend .compareWords span")].map((one) => one.textContent).join()); check("the longest trip: the scale goes from best to worse", ends === "best,worse", ends);
    await choose(tab, "Usual colours"); await tab.waitForTimeout(800); check("back to the usual colours", !(await seen(tab)).isShown);
  }
  await browser.close(); server.kill();
  console.log(outcomes.every(Boolean) ? "\nALL " + outcomes.length + " PASSED" : "\nFAILED: " + outcomes.filter((one) => !one).length + " of " + outcomes.length); process.exit(outcomes.every(Boolean) ? 0 : 1);
})().catch((error) => { console.log("STOPPED: " + error.message); process.exit(1); });
