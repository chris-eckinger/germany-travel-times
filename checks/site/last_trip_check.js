// The sentence on the last trip under "More", there and back, for pairs of places over short and long distances, across borders and on rare lines, against the page's own single trips.
// The rule is written here a second time, from the clock times on the card: the trip named exists; it is of about the usual length; nobody finds a trip of that length in the two hours
// after it, unless none is known, nor before 3:00; the slower one exists, leaves later and is much slower. Usage: node last_trip_check.js <site folder> <page> [weekday|friday] [only these places, by a comma]
const path = require("path"), { chromium } = require("playwright"), { address, serve } = require("./serve.js");
const [, , site, start = "trial/", kind = "weekday", only = ""] = process.argv;
// name, latitude, longitude, name, latitude, longitude, how far their clocks are ahead of the page's, and what the card must not say or must say (there, back).
const PAIRS = [["Freiburg", 47.9977, 7.8421, "Todtnauberg", 47.8519, 7.9416, 0, 0, /^Last trip 19:3/, /^Last trip 19:3/], ["Calais", 50.9535, 1.8506, "Dover", 51.1257, 1.3053, 0, -1, /^$/, /^(?!.*13:18)/], ["Freiburg", 47.9977, 7.8421, "Colmar", 48.0728, 7.3469, 0, 0, /^(?!Last trip 23:07)/],
  ["Rovaniemi", 66.5039, 25.7294, "Inari", 68.905, 27.03, 1, 1], ["Köln", 50.943, 6.9587, "Bonn", 50.732, 7.0971, 0, 0], ["London", 51.5308, -0.1238, "Croydon", 51.3755, -0.0928, -1, -1], ["London", 51.5308, -0.1238, "Stranraer", 54.902, -5.027, -1, -1], ["London", 51.5308, -0.1238, "Paris", 48.8809, 2.3553, -1, 0],
  ["Helsinki", 60.1719, 24.9414, "Tampere", 61.4981, 23.773, 1, 1], ["Tallinn", 59.4401, 24.7374, "Tartu", 58.3737, 26.7067, 1, 1], ["Hannover", 52.3765, 9.741, "Hildesheim", 52.1505, 9.951, 0, 0], ["Hannover", 52.3765, 9.741, "Amsterdam", 52.3791, 4.9003, 0, 0], ["Berlin", 52.525, 13.3695, "Uckermark", 53.2, 13.75, 0, 0],
  ["Berlin", 52.525, 13.3695, "München", 48.1402, 11.558, 0, 0], ["Praha", 50.0831, 14.4353, "Český Krumlov", 48.8127, 14.3175, 0, 0], ["Oslo", 59.9111, 10.7528, "Lillehammer", 61.1151, 10.4662, 0, 0], ["Stockholm", 59.33, 18.0586, "Uppsala", 59.8586, 17.6389, 0, 0], ["Bratislava", 48.1587, 17.1069, "Košice", 48.7224, 21.2683, 0, 0],
  ["Ljubljana", 46.0584, 14.5108, "Bled", 46.3683, 14.1146, 0, 0], ["Bolzano", 46.4966, 11.3583, "Mals", 46.6870, 10.5450, 0, 0], ["Lairg", 58.0015, -4.3997, "Durness", 58.5680, -4.7460, -1, -1, /^Only trip 16:16/, /^Only trip/], ["Lairg", 58.0015, -4.3997, "Tongue", 58.4760, -4.4180, -1, -1, /^(?!Trips all)/, /^(?!Trips all)/], ["Inari", 68.905, 27.03, "Utsjoki", 69.9080, 27.0270, 1, 1, /^Last trip 14:03/, /^Only trip/], ["Barcelona", 41.379, 2.1404, "Girona", 41.9793, 2.8168, 0, 0, /^(?!.*next day)/, /^(?!.*next day)/], ["Den Helder", 52.9553, 4.7611, "Amsterdam", 52.3791, 4.9003, 0, 0, /^(?!.*next day)/, /^(?!.*next day)/], ["Luxembourg", 49.6, 6.1342, "Trier", 49.7567, 6.652, 0, 0]];
let failed = 0, count = 0, silent = 0, tight = 0, moved = 0; const check = (what, isTrue, more = "") => { count++; if (!isTrue) failed++; console.log((isTrue ? "ok   " : "FAIL ") + what + (more ? ": " + more : "")); };
const clock = (seconds, ahead) => { const minutes = (Math.floor(seconds / 60) + 60 * ahead + 2880) % 1440; return Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0"); };
// Why a sentence is wrong, or "".
function faultOf(sentence, flat, starts, ends, carefulFlat, isFrom) {
  const trips = []; for (let at = 0; at < flat.length; at += 2) trips.push([flat[at], flat[at + 1]]);
  const [, leaves, arrives, , slowLeaves, slowArrives] = /^Last trip (\d+:\d\d), arrives (\d+:\d\d)( next day)?(?:, with a tight change)?\.(?: Safer: \d+:\d\d, arrives \d+:\d\d\.)?(?: Later only (?:a slow one:|slow ones, the next) (\d+:\d\d), arrives (\d+:\d\d))?/.exec(sentence) || []; if (!leaves) return "not understood";
  const find = (one, other) => trips.find((trip) => trip[0] >= 43200 && clock(trip[0], starts) === one && clock(trip[1], ends) === other) || trips.map((trip) => trip.map((time) => time + 86400)).find((trip) => clock(trip[0], starts) === one && clock(trip[1], ends) === other);
  const day = trips.filter(([one]) => one >= 21600 && one < 72000).map(([one, other]) => other - one).sort((one, other) => one - other), middle = day[Math.floor((day.length - 1) / 2)], longest = Math.max(1.5 * middle, middle + 1800);
  // With 15 more minutes for each change: whether the trip named is as good then, else there has to be a word, or the safer one stands alone (less than 10 minutes earlier).
  const nights = (all) => [...all, ...(kind === "weekday" ? all.filter(([one]) => one >= 0).map((trip) => trip.map((time) => time + 86400)) : [])], careful = []; for (let at = 0; at < carefulFlat.length; at += 2) careful.push([carefulFlat[at], carefulFlat[at + 1]]);
  const safe = isFrom ? nights(careful.filter(([one]) => one < 86400)) : careful, isSafe = ([one, other]) => safe.some(([from, to]) => from >= one - 60 && to <= other + 3600 && to + 3600 * ends < 104400), saferOf = (trip) => safe.filter(([from, to]) => from < trip[0] && to <= trip[1] + 1800).sort((one, other) => other[0] - one[0])[0];
  let last = find(leaves, arrives); const [, saferLeaves, saferArrives] = /Safer: (\d+:\d\d), arrives (\d+:\d\d)/.exec(sentence) || [];
  if (/tight/.test(sentence)) {
    tight++; if (!last) return "no such trip"; if (isSafe(last)) return "not tight"; const safer = saferOf(last); if (Boolean(safer) !== Boolean(saferLeaves)) return "a safer one is missing, or there is none";
    if (safer && (clock(safer[0], starts) !== saferLeaves || clock(safer[1], ends) !== saferArrives)) return "another one is safer: " + safer.map((time) => clock(time, starts)); if (safer && last[0] - safer[0] < 600) return "the safer one should stand alone";
  } else if (!last || !isSafe(last) || trips.some(([one]) => one > last[0] && one < last[0] + 600)) {
    const hidden = nights(trips).filter((trip) => trip[0] !== 86400 && trip[1] - trip[0] <= longest && !isSafe(trip) && saferOf(trip) && clock(saferOf(trip)[0], starts) === leaves && clock(saferOf(trip)[1], ends) === arrives && trip[0] - saferOf(trip)[0] < 600).at(-1);
    if (hidden) { moved++; if (slowLeaves) return "a slow one beside the safer one"; last = hidden; } else if (!last) return "no such trip"; else if (!isSafe(last)) return "tight, without a word";
  }
  if (last[1] - last[0] > longest) return "much slower than usual"; if (last[0] + 3600 * starts < 61200 && !trips.some(([one]) => one > last[0])) return "nothing known after it";
  const next = trips.find(([one, other]) => one > last[0] && one < last[0] + 7200 && one < 86400 && other - one <= longest); if (next) return "one of usual length leaves soon after it: " + next.map((time) => clock(time, starts));
  // The night after: from Monday to Thursday that of the same timetable. Trips joined at 24:00 have no true time of leaving.
  const early = [...trips, ...(kind === "weekday" ? trips.map((trip) => trip.map((time) => time + 86400)) : [])].find(([one, other]) => one > last[0] && one !== 86400 && one + 3600 * starts < 97200 && other - one <= longest); if (early) return "one of usual length leaves again before 3:00: " + early.map((time) => clock(time, starts));
  if (slowLeaves) { const slow = find(slowLeaves, slowArrives); if (!slow) return "no such slow trip"; if (slow[0] <= last[0] || slow[1] - slow[0] <= longest) return "the slow one is not slow or not later"; const between = trips.find(([one, other]) => one > last[0] && one < slow[0] && other - one > longest && one < 86400); if (between) return "a slow one leaves before that: " + between.map((time) => clock(time, starts)); }
  return "";
}
// "Only trip 16:16, arrives 18:09.": no other one leaves on that day, and none in the night after it arrives before 5:00.
function onlyFaultOf(sentence, flat, starts, ends) {
  const trips = []; for (let at = 0; at < flat.length; at += 2) trips.push([flat[at], flat[at + 1]]);
  const day = trips.filter(([one]) => one >= 0 && one < 86400), [, leaves, arrives] = /^Only trip (\d+:\d\d), arrives (\d+:\d\d)/.exec(sentence) || [];
  return day.length !== 1 ? day.length + " trips on that day" : clock(day[0][0], starts) !== leaves || clock(day[0][1], ends) !== arrives ? "not that trip" : trips.some(([one, other]) => one >= 86400 && other + 3600 * ends < 104400) ? "another in the night" : "";
}
// "Trips all night.": every two hours from 22:00 to 4:00 a trip of usual length leaves. "Trips go on after midnight.": one leaves after midnight and arrives soon.
function nightFaultOf(sentence, flat, starts) {
  const trips = []; for (let at = 0; at < flat.length; at += 2) trips.push([flat[at], flat[at + 1]]);
  if (/go on/.test(sentence)) return trips.some(([one, other]) => one >= 86400 && other < 104400) ? "" : "nothing leaves after midnight";
  const day = trips.filter(([one]) => one >= 21600 && one < 72000).map(([one, other]) => other - one).sort((one, other) => one - other), middle = day[Math.floor((day.length - 1) / 2)], longest = Math.max(1.5 * middle, middle + 1800);
  const all = [...trips, ...trips.map((trip) => trip.map((time) => time + 86400))].filter(([one, other]) => one !== 86400 && other - one <= longest).map(([one]) => one + 3600 * starts);
  for (let from = 79200; from <= 93600; from += 1800) if (!all.some((one) => one >= from && one < from + 7200)) return "no trip in the two hours from " + clock(from, 0);
  return "";
}
// The card says it in a row ("17:58 → 21:28. Later only slow ones, the next 19:03 → 0:29"); the rules above read whole sentences. "" where it names no last trip with certainty.
function sentenceOf(words) {
  if (words === "all night") return "Trips all night."; if (words === "after midnight too") return "Trips go on after midnight."; if (/^none, |, the last before midnight$/.test(words) || !words) return "";
  const isOnly = /^Only this one: /.test(words), text = words.replace(/^Only this one: /, "").replace(/ → /g, ", arrives ").replace(/ next day/g, ""); return /^\d/.test(text) ? (isOnly ? "Only trip " : "Last trip ") + text + "." : words;
}
// "23:10 → 0:40, the last before midnight": that trip exists, and none leaves after it on that day.
function beforeMidnightFaultOf(words, flat, starts, ends) {
  const [, leaves, arrives] = /^(\d+:\d\d) → (\d+:\d\d).*, the last before midnight$/.exec(words) || []; if (!leaves) return ""; const day = []; for (let at = 0; at < flat.length; at += 2) if (flat[at] >= 0 && flat[at] < 86400) day.push([flat[at], flat[at + 1]]);
  const last = day.at(-1); return last && clock(last[0], starts) === leaves && clock(last[1], ends) === arrives ? "" : "another one is the last before midnight";
}
// "next day" stands with a trip that leaves before midnight and arrives after 5:00, each by the clock there, and with no other.
function nextDayFaultOf(words, flat, starts, ends) {
  for (const [, leaves, arrives, says] of words.matchAll(/(\d+:\d\d) → (\d+:\d\d)( next day)?/g)) { const fits = []; for (let at = 0; at < flat.length; at += 2) if (clock(flat[at], starts) === leaves && clock(flat[at + 1], ends) === arrives) fits.push(flat[at] + 3600 * starts < 86400 && flat[at + 1] + 3600 * ends >= 104400); if (fits.length && !fits.includes(Boolean(says))) return says ? "not on the next day" : "the next day is not said"; }
  return "";
}
(async () => {
  const server = await serve(path.resolve(site)), browser = await chromium.launch();
  for (const [name, latitude, longitude, other, otherLatitude, otherLongitude, here, there, wantedThere, wantedBack] of PAIRS.filter((one) => !only || only.split(",").includes(one[0]))) {
    const context = await browser.newContext({ viewport: { width: 1200, height: 850 } }), tab = await context.newPage(); await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    try {
      await tab.goto(address + "privacy.html"); await tab.evaluate(([key, place]) => localStorage.setItem(key, JSON.stringify({ places: [place], lists: [] })), [start === "trial/" ? "travel-times-trial-v1" : "travel-times-v1", { identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] }]); await tab.goto(address + start);
      const settled = async () => { await tab.waitForTimeout(500); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === 1 && germanyTravelTimes.isComplete(), null, { timeout: 240000 }); await tab.waitForTimeout(400); }; await settled();
      if (kind !== "weekday") { await tab.evaluate((kind) => document.querySelector(`#kindOfDaySwitch [data-value="${kind}"]`).click(), kind); await settled(); }
      await tab.evaluate(([lat, lng]) => { const { map } = germanyTravelTimes, lngLat = { lng, lat }; map.jumpTo({ center: lngLat, zoom: 11 }); map.fire("click", { lngLat, point: map.project(lngLat), originalEvent: new MouseEvent("click") }); }, [otherLatitude, otherLongitude]); await settled();
      await tab.click("#moreButton"); await tab.waitForFunction(() => { const { spotTrips } = germanyTravelTimes.regionMap, { key } = germanyTravelTimes.wantedNow()[0]; return ["there", "back", "carefulThere", "carefulBack"].every((need) => spotTrips.tripsOf(key, need) || spotTrips.stateOf(need) === "failed"); }, null, { timeout: 120000 }); await tab.waitForTimeout(900);
      const found = await tab.evaluate(() => { const { regionMap: { spotTrips }, wantedNow } = germanyTravelTimes, { key } = wantedNow()[0], parts = [...document.querySelectorAll("#selectionCard .nd-partHead")], flat = (need) => { const one = spotTrips.tripsOf(key, need); return one ? [...one.trips] : null; };
        const said = (heading) => { const head = parts.find((one) => one.querySelector("h3").textContent === heading); let list = head; while (list && !list.matches("dl")) list = list.nextElementSibling; const name = list && [...list.querySelectorAll("dt")].find((one) => /^(Last trip|Trips)$/.test(one.textContent)); return name ? name.nextElementSibling.textContent.replace(/\s+/g, " ").trim() : head ? "" : "no part " + heading; };
        return [[said("The way here"), flat("there"), flat("carefulThere")], [said("The way back"), flat("back"), flat("carefulBack")]]; });
      for (const [at, [words, trips, careful]] of found.entries()) {
        const sentence = sentenceOf(words), before = beforeMidnightFaultOf(words, trips || [], at ? there : here, at ? here : there) || nextDayFaultOf(words, trips || [], at ? there : here, at ? here : there);
        const fault = !trips || !careful ? "the trips did not come" : /^Last/.test(sentence) ? faultOf(sentence, trips, at ? there : here, at ? here : there, careful, true) || before : /^Only/.test(sentence) ? onlyFaultOf(sentence, trips, at ? there : here, at ? here : there) || before : /^Trips/.test(sentence) ? nightFaultOf(sentence, trips, at ? there : here) || before : sentence ? "not understood" : before, wanted = kind === "weekday" && (at ? wantedBack : wantedThere); if (!sentence) silent++;
        check((at ? other + " > " + name : name + " > " + other), !fault && (!wanted || wanted.test(sentence)), (words || "no line") + (fault ? " | " + fault : ""));
      }
    } catch (error) { check(name + " and " + other, false, error.message.slice(0, 160)); }
    await context.close();
  }
  console.log((failed ? "FAILED: " + failed + " of " + count : "ALL " + count + " PASSED") + ", " + silent + " without a sentence, " + tight + " with a tight change, " + moved + " with the safer one alone"); await browser.close(); server.kill(); process.exit(failed ? 1 : 0);
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 400)); process.exit(1); });
