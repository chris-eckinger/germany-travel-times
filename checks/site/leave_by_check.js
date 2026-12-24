// "To be there by 22:00: leave by …" on the card (trial leaveby, web/arriveby.js), both ways between 30 pairs of places over short and long distances, across borders, clocks and on rare lines.
// The rules are written here a second time, from the clock times on the card and the page's own single trips: the trip named exists and is there by 22:00; it is of usual length, and no
// later one of that length is; a slow one after it is named, and as slow; "tight" stands there exactly where no trip with longer changes leaves as late. Silent only where one is there within the hour.
//     node checks/site/leave_by_check.js <site folder> <page> [weekday|friday] [only=<places, by a comma>] [ask=<file>]
// ask: writes every trip named as a question for checks/arrivals_recount.c, "by <place> <spot> <there by, seconds> <seconds more for each change>", with what the page says beside it (<file>.page).
const path = require("path"), fs = require("fs"), { chromium } = require("playwright"), { address, serve } = require("./serve.js"), [site, start, ...options] = process.argv.slice(2);
const kind = options.includes("friday") ? "friday" : "weekday", value = (name) => (options.find((one) => one.startsWith(name + "=")) || "").slice(name.length + 1), only = value("only") ? value("only").split(",") : null;
const PAIRS = JSON.parse(fs.readFileSync(path.join(__dirname, "../leave_by_pairs.json"))), DAY = 86400, BY = 79200;       // [name, latitude, longitude, its clock ahead of the page's, the same of the other]
let failed = 0, count = 0, silent = 0, tight = 0, moved = 0, slow = 0, dayBefore = 0; const asked = [], check = (what, fault, more) => { count++; if (fault) failed++; console.log((fault ? "FAIL " : "ok   ") + what + ": " + more + (fault ? " | " + fault : "")); };
const clock = (seconds, ahead) => { const minutes = (Math.floor(seconds / 60) + 60 * ahead + 2880) % 1440; return Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0"); };
const pairsOf = (flat) => { const trips = []; for (let at = 0; at < flat.length; at += 2) trips.push([flat[at], flat[at + 1]]); return trips; };
function longestOf(trips) { const day = trips.filter(([one]) => one >= 21600 && one < 72000), all = (day.length ? day : trips.filter(([one]) => one >= 0 && one < DAY)).map(([one, other]) => other - one).sort((one, other) => one - other), middle = all[Math.floor((all.length - 1) / 2)]; return Math.max(1.5 * middle, middle + 1800); }
function faultOf(line, { trips: flat, careful: carefulFlat, directWalk, most }, starts, ends, ask) {
  const until = BY - 3600 * ends, inTime = (trips) => trips.flatMap(([one, other]) => (one >= DAY ? [] : kind === "weekday" && one >= 0 ? [[one, other], [one - DAY, other - DAY]] : [[one, other]])).filter(([one, other]) => other <= until && one >= until - DAY && (kind === "weekday" || one >= 0));
  if (!line) { silent++; return most <= 60 ? "" : "silent, though it takes up to " + most + " min"; } if (most <= 60) return "speaks, though it takes " + most + " min at most";
  const trips = pairsOf(flat), known = inTime(trips), longest = longestOf(trips), isSlow = ([one, other]) => other - one > longest;
  if (/leave the day before\.?$/.test(line)) { dayBefore++; return known.length || kind === "weekday" ? "there is a trip on the day" : ""; } if (/not within 24 hours/.test(line)) return known.length || directWalk < DAY ? "there is a trip" : "";
  const day = "( the day before)?", found = new RegExp("^To be there by (?:22:00 \\(Mon–Thu\\)|Friday 22:00): leave by (\\d+:\\d\\d)" + day + " at the latest, arrives (\\d+:\\d\\d)" + day + "(, on foot)?(, only a slow trip)?(?:, with a tight change\\.(?: Safer: (\\d+:\\d\\d)" + day + ", arrives (\\d+:\\d\\d)" + day + "\\.)?|\\.(?: Later only a slow one: (\\d+:\\d\\d)" + day + ", arrives (\\d+:\\d\\d)" + day + "\\.)?)$").exec(line);
  if (!found) return "not understood"; const [, leaves, before, arrives, beforeToo, onFoot, onlySlow, safeLeaves, safeBefore, safeArrives, safeArrivesBefore, slowLeaves, slowBefore, slowArrives, slowArrivesBefore] = found, isTight = /tight/.test(line);
  const find = (list, one, oneBefore, other, otherBefore) => list.find((trip) => clock(trip[0], starts) === one && clock(trip[1], ends) === other && trip[0] + 3600 * starts < 0 === Boolean(oneBefore) && trip[1] + 3600 * ends < 0 === Boolean(otherBefore));
  if (onFoot) return clock(until - directWalk, starts) === leaves && arrives === "22:00" && !known.some(([one]) => one > until - directWalk) ? "" : "not on foot";
  const others = pairsOf(carefulFlat), safe = inTime(others);
  // A safer trip less than 10 minutes before the tight last one stands there alone: it is safe, the tight one is not, and no word on either.
  const alone = !/tight|slow/.test(line) && find(safe, leaves, before, arrives, beforeToo), hidden = alone && known.filter((one) => one[0] > alone[0] && !isSlow(one)).at(-1);
  if (hidden && hidden[0] - alone[0] < 600 && !safe.some(([one]) => one > alone[0])) { moved++; ask(alone, 900); return ""; }
  const trip = find(known, leaves, before, arrives, beforeToo); if (!trip) return "no such trip in time"; ask(trip, 0);
  if (isSlow(trip) !== Boolean(onlySlow)) return "slow and usual mixed up"; if (onlySlow && known.some((one) => !isSlow(one))) return "one of usual length is there";
  const better = known.find((one) => one[0] > trip[0] && (onlySlow || !isSlow(one))); if (better) return "a later one is there too: " + clock(better[0], starts);
  const later = known.filter((one) => one[0] > trip[0]).at(-1) || null;
  if (slowLeaves) { slow++; const one = find(known, slowLeaves, slowBefore, slowArrives, slowArrivesBefore); if (!one || !isSlow(one) || one[0] !== later[0]) return "not the last slow one"; ask(one, 0); } else if (later && !isTight) return "the slow one after it is not named: " + clock(later[0], starts);
  const needsWord = !safe.some(([one]) => one >= trip[0] - 60); if (needsWord !== isTight) return needsWord ? "tight, without a word" : "not tight";
  if (isTight) tight++; if (safeLeaves) { const one = find(safe, safeLeaves, safeBefore, safeArrives, safeArrivesBefore), limit = longestOf(others); if (!one || one[0] >= trip[0]) return "no such safer trip"; if (trip[0] - one[0] < 600 && one[1] - trip[1] <= 1800) return "the safer one should stand alone"; if (one[1] - one[0] <= limit && safe.some((other) => other[0] > one[0] && other[1] - other[0] <= limit)) return "a later safe one"; ask(one, 900); } else if (isTight && safe.length) return "a safer one is not named";
  return "";
}
(async () => {
  // The rare cases by the rule alone: hours of leaving and arriving, one place or two.
  const { leaveByLine } = await import(path.resolve(__dirname, "../../web/arriveby.js")), at = (text) => { const [hour, minute] = text.split(":").map(Number); return 3600 * hour + 60 * minute; }, flat = (rows) => rows.split(" ").filter(Boolean).flatMap((row) => row.split("-").map(at));
  const one = (rows, careful = null, more = {}) => ({ name: "A", trips: flat(rows), directWalk: 1e9, start: 0, end: 0, careful: () => careful && flat(careful), ...more }), say = (places, kind = "friday") => leaveByLine(places, 22, kind, kind === "friday" ? "Friday" : "Mon–Thu").replace(/^.*?22:00( \(Mon–Thu\))?: /, "");
  for (const [what, line, wanted] of [
    ["the usual trip first, then the slow one", say([one("8:00-10:00 12:00-14:00 18:00-20:00 18:30-21:50 21:00-23:00")]), "leave by 18:00 at the latest, arrives 20:00. Later only a slow one: 18:30, arrives 21:50."],
    ["only a slow one is there in time", say([one("6:00-21:00 7:30-22:30 8:30-22:45 9:00-23:10 10:00-23:20 11:00-23:50 12:00-24:30", null)].map((place) => ({ ...place, trips: flat("6:00-21:00 18:00-23:00 19:00-24:00 19:30-24:30") }))), "leave by 6:00 at the latest, arrives 21:00, only a slow trip."],
    ["exactly 22:00 is in time, a minute later is not", say([one("18:00-20:00 20:00-22:00 20:01-22:01")]), "leave by 20:00 at the latest, arrives 22:00."],
    ["tight, and the safer one has to be there by 22:00 too", say([one("18:00-20:00 20:00-22:00", "18:00-20:00 20:00-22:20")]), "leave by 20:00 at the latest, arrives 22:00, with a tight change. Safer: 18:00, arrives 20:00."],
    ["tight, and the safer one leaves 9 minutes earlier: that one alone", say([one("18:00-20:00 20:00-21:30 20:30-22:00", "18:00-20:00 20:21-22:00")]), "leave by 20:21 at the latest, arrives 22:00."],
    ["the same 10 minutes earlier: both", say([one("18:00-20:00 20:00-21:30 20:30-22:00", "18:00-20:00 20:20-22:00")]), "leave by 20:30 at the latest, arrives 22:00, with a tight change. Safer: 20:20, arrives 22:00."],
    ["tight, and none is safer", say([one("20:00-22:00", "20:00-22:20")]), "leave by 20:00 at the latest, arrives 22:00, with a tight change."],
    ["Friday: the evening before is not known", say([one("8:00-23:00")]), "leave the day before"],
    ["Monday to Thursday: the evening before", say([one("8:00-23:00 23:00-34:00")], "weekday"), "leave by 23:00 the day before at the latest, arrives 10:00."],
    ["no trip at all", say([one("")], "weekday"), "not within 24 hours"],
    ["on foot", say([one("", null, { directWalk: 5400 })]), "leave by 20:30 at the latest, arrives 22:00, on foot."],
    ["two places, two clocks: the first to leave, on the clock there", say([one("18:00-20:00"), one("15:00-20:30", null, { name: "B", start: -1 })]), "leave by 14:00 at the latest (first: B, clock there), arrives 20:30."]]) check(what, line === wanted ? "" : "expected: " + wanted, line);
  const server = await serve(path.resolve(site)), browser = await chromium.launch();
  for (const pair of PAIRS.filter((pair) => !only || only.includes(pair[0][0]))) for (const [[name, latitude, longitude, starts], [other, otherLatitude, otherLongitude, ends]] of [pair, [...pair].reverse()]) {
    const context = await browser.newContext({ viewport: { width: 1200, height: 850 } }), tab = await context.newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message)); await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    try {
      await context.addInitScript(([place, kindOfDay]) => { if (location.protocol !== "about:") for (const key of ["travel-times-trial-v1", "travel-times-v1"]) localStorage.setItem(key, JSON.stringify({ places: [place], lists: [], kindOfDay, direction: "from" })); }, [{ identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] }, kind]); await tab.goto(address + start + "#trials=1&leaveby=on");
      const settled = async () => { await tab.waitForTimeout(400); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === 1 && germanyTravelTimes.isComplete(), null, { timeout: 240000 }); }; await settled();
      const tap = () => tab.evaluate(([lat, lng]) => { const { map } = germanyTravelTimes, at = { lng, lat }; map.jumpTo({ center: at, zoom: 11 }); map.fire("click", { lngLat: at, point: map.project(at), originalEvent: new MouseEvent("click") }); }, [otherLatitude, otherLongitude]);
      await tap(); await settled(); if (!await tab.evaluate(() => Boolean(germanyTravelTimes.state.selection))) { await tap(); await settled(); }      // where the tiles were not there yet, the tap found none
      const own = await tab.evaluate(async () => {
        const { regionMap, state, wantedNow } = germanyTravelTimes, key = wantedNow()[0].key, { tile } = state.selection, until = async (look, most) => { for (const began = Date.now(); Date.now() - began < most; await new Promise((resolve) => setTimeout(resolve, 150))) { const found = look(); if (found) return found; } return null; };
        const { trips, directWalk } = await until(() => regionMap.tripsAt(key, tile), 30000), most = Math.round(Math.max(...regionMap.hoursAt(key, tile))), lineNow = () => ([...document.querySelectorAll("#tripLines div")].map((one) => one.textContent.trim()).find((one) => /22:00/.test(one)) || ""); await until(lineNow, 5000);
        const asks = Boolean(lineNow()) && !/day before\.?$|24 hours|on foot/.test(lineNow()), careful = asks ? await until(() => { const other = regionMap.asideKeys().find((one) => /\|longer$/.test(one)); return other && regionMap.tripsAt(other, tile); }, 90000) : null; await new Promise((resolve) => setTimeout(resolve, 600));
        return { line: lineNow(), trips: [...trips], directWalk, most, careful: careful && [...careful.trips], isMissing: asks && !careful };
      });
      const ask = ([one, two], extra) => asked.push([`by ${name.replaceAll(" ", "_")} ${other.replaceAll(" ", "_")} ${two} ${extra}`, one, two].join(" "));
      check(name + " > " + other, own.isMissing ? "the search with longer changes did not come" : faultOf(own.line, own, starts, ends, ask) || errors[0], own.line || "no line");
    } catch (error) { check(name + " > " + other, error.message.slice(0, 160), "stopped"); }
    await context.close();
  }
  if (value("ask")) { fs.writeFileSync(value("ask"), asked.map((one) => one.split(" ").slice(0, 5).join(" ")).join("\n") + "\n"); fs.writeFileSync(value("ask") + ".page", asked.join("\n") + "\n"); }
  console.log(`${failed ? "FAILED: " + failed + " of " + count : "ALL " + count + " PASSED"}, ${silent} silent, ${tight} tight, ${moved} with the safer one alone, ${slow} with a slow one after it, ${dayBefore} the day before; ${asked.length} trips named`); await browser.close(); server.kill(); process.exit(failed ? 1 : 0);
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 400)); process.exit(1); });
