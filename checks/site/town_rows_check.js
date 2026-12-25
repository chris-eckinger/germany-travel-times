// What stands under the list of towns (web/townlist.js, createTowns): every town of the whole map with its exact time, each place's own time, the same values as the tiles of the map, and
// both forms on the clipboard.   node checks/site/town_rows_check.js <site folder> <page> phone|laptop <places: 1 to 6, 49>
const { chromium } = require("playwright"), path = require("path"), { execSync } = require("child_process"), { address, serve } = require("./serve.js"), [, , site, start, size, number = "3"] = process.argv, isPhone = size === "phone", places = Number(number);
const PLACES = [["Kassel", 51.3183, 9.4896], ["Lyon", 45.7606, 4.8595], ["Praha", 50.0833, 14.4357], ["Utrecht", 52.0893, 5.1097], ["Köln", 50.94303, 6.95873], ["Leipzig", 51.3456, 12.3815]];
let failed = 0, count = 0; const check = (what, isGood, detail = "") => { count++; if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (detail === "" ? "" : "  (" + (typeof detail === "string" ? detail : JSON.stringify(detail)).slice(0, 700) + ")")); };
(async () => {
  const server = await serve(path.resolve(site)), browser = await chromium.launch(), context = await browser.newContext({ ...(isPhone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 800 } }), permissions: ["clipboard-read", "clipboard-write"] }), tab = await context.newPage(), errors = [];
  tab.on("pageerror", (error) => errors.push(error.message)); await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
  const memory = () => Math.round(execSync("ps -eo pid,ppid,rss,args").toString().split("\n").filter((line) => line.includes("--type=renderer")).reduce((most, line) => Math.max(most, Number(line.trim().split(/\s+/)[2])), 0) / 1024);
  if (places < 49) await tab.addInitScript((kept) => { if (!localStorage.getItem("travel-times-trial-v1")) localStorage.setItem("travel-times-trial-v1", JSON.stringify(kept)); }, { places: PLACES.slice(0, places).map(([name, latitude, longitude]) => ({ identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] })), direction: "from", kindOfDay: "weekday" });
  await tab.goto(address + start + (places === 49 ? "#list=esn-germany" : ""));
  await tab.waitForFunction((places) => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === places && germanyTravelTimes.isComplete(), places, { timeout: 300000 }); const before = memory();
  const found = await tab.evaluate(async () => {
    const g = globalThis.germanyTravelTimes, towns = globalThis.towns = await g.townsOfMap(), began = performance.now(), out = { most: 0, changes: 0 }; let first = 0, inView = 0;
    await new Promise((resolve) => { const look = () => { out.changes++; const at = performance.now(), rows = towns.rows().length; out.most = Math.max(out.most, Math.round(performance.now() - at)); if (rows && !first) { first = performance.now() - began; inView = rows; } if (towns.state().isDone || towns.state().failure) resolve(); }; towns.open(look); setTimeout(resolve, 200000); });
    return { ...out, first: Math.round(first / 100) / 10, firstRows: inView, seconds: Math.round((performance.now() - began) / 100) / 10, rows: towns.rows().length, state: towns.state(), places: towns.places().slice(0, 3) };
  });
  check("every town of the whole map", found.state.isDone && !found.state.failure && found.rows > 59000, { ...found, megabytesBefore: before, megabytes: memory() });
  // The rows: their order, the same times as the tiles of the map, wherever they are there.
  const rows = await tab.evaluate(() => {
    const { regionMap } = germanyTravelTimes, list = towns.rows(); let same = 0, differ = 0, one = null, isInOrder = true;
    list.forEach(({ town, time }, at) => { if (at && (list[at - 1].time > time || list[at - 1].time === time && list[at - 1].town.people < town.people)) isInOrder = false; const value = regionMap.finalValueAt(town.tile); if (value === null) return; if ((value === value ? Math.round(value) : Infinity) === time) same++; else { differ++; one = [town.name, time, value]; } });
    const named = (name) => { const row = list.find((row) => row.town.name === name && row.town.people); return row ? { time: row.time, people: row.town.people, city: row.town.city } : null; };
    return { same, differ, one, isInOrder, isSame: towns.rows() === list, twice: list.filter(({ town }) => town.name === "Neustadt").map(({ town }) => town.region).slice(0, 3), named: { badVilbel: named("Bad Vilbel"), kassel: named("Kassel"), gelsenkirchen: named("Gelsenkirchen") }, first: list.slice(0, 3).map(({ town, time }) => [town.name, time]) };
  });
  check("the same times as the tiles of the map", rows.same > 300 && !rows.differ, rows); check("the quickest first, then by people; the same list until something changes", rows.isInOrder && rows.isSame, rows.first);
  check("the size as the filter counts it", rows.named.badVilbel.city.name === "Frankfurt" && rows.named.kassel.city === null, rows.named);
  const each = await tab.evaluate(async () => {
    const began = performance.now(), wanted = towns.rows().slice(0, 40), isReady = await towns.ready(wanted), seconds = Math.round(performance.now() - began) / 1000, again = performance.now(), many = towns.rows().slice(0, 3000), areMany = await towns.ready(many), names = towns.places();
    let isRight = true, one = null; for (const { town, time, times, longest } of [...wanted, ...many]) { const known = times.filter(Number.isFinite), sum = times.reduce((all, own, at) => all + own * names[at].weight, 0) / names.reduce((all, { weight }) => all + weight, 0); if (known.length === times.length && Math.abs(sum - time) > 1.01 || longest.time !== Math.max(...times) || times.length !== names.length) { isRight = false; one = [town.name, time, times]; } }
    return { isReady, seconds, areMany, secondsOfMany: Math.round(performance.now() - again) / 1000, isRight, one, sample: [wanted[5].town.name, wanted[5].time, wanted[5].times.slice(0, 6), wanted[5].longest] };
  });
  check("each place's own time and the longest, together the average", each.isReady && each.areMany && each.isRight, each);
  // The filter of the time and the hours that count are followed.
  const filtered = await tab.evaluate(async () => {
    const all = towns.rows().length, slider = document.getElementById("filterSlider"), { state } = germanyTravelTimes, wait = (test) => new Promise((resolve) => { const until = performance.now() + 60000, look = () => (test() || performance.now() > until ? resolve() : setTimeout(look, 50)); look(); });
    for (let at = Number(slider.max) - 1; at > 0 && !(state.filterMinutes && state.filterMinutes <= 240); at--) { slider.value = at; slider.dispatchEvent(new Event("input", { bubbles: true })); }
    await wait(() => towns.rows().length < all); const rows = towns.rows(), limit = state.filterMinutes; return { all, left: rows.length, limit, longest: rows.length ? rows.at(-1).time : 0 };
  });
  check("the filter of the time leaves out what is grey", filtered.left > 0 && filtered.left < filtered.all && filtered.longest <= filtered.limit, filtered);
  // Both forms on the clipboard, in a tap.
  await tab.evaluate(() => { const button = document.createElement("button"); button.id = "copyForCheck"; button.style.cssText = "position:fixed;left:0;top:0;z-index:99999;width:60px;height:60px"; document.body.append(button); import(new URL("townlist.js", document.querySelector("script[type=module][src]")?.src || location.href)).then(({ copyBoth }) => { button.onclick = () => copyBoth({ text: "Kassel 0:10\nGöttingen 0:40", heading: "Average trip <1>", cells: [["Town", "Time"], ["Kassel", "0:10"], ["Göttingen & more", "0:40"]] }).then((isGood) => { globalThis.isCopied = isGood; }); }); });
  await tab.waitForFunction(() => document.getElementById("copyForCheck").onclick); await tab.click("#copyForCheck"); await tab.waitForFunction(() => globalThis.isCopied !== undefined);
  const copied = await tab.evaluate(async () => { const [item] = await navigator.clipboard.read(); return { types: item.types, text: await (await item.getType("text/plain")).text(), html: await (await item.getType("text/html")).text() }; });
  check("text and table on the clipboard at once", copied.text === "Kassel 0:10\nGöttingen 0:40" && /<td>Göttingen &amp; more<\/td><td>0:40<\/td>/.test(copied.html) && /Average trip &lt;1&gt;/.test(copied.html), copied);
  await tab.evaluate(() => towns.close()); check("no error on the page", !errors.length, errors.join("; "));
  console.log(failed ? "FAILED: " + failed + " of " + count : "ALL " + count + " PASSED"); await browser.close(); server.kill(); process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 600)); process.exit(1); });
