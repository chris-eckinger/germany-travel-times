// The strip of a trial: every trial has a sentence and an example; "Show me" shows it, leaves the visitor's own places alone and brings them back; a link switches off
// the trials of earlier links; the strip says what is missing:   node checks/site/trial_guide_check.js <site folder> <page> phone|laptop [folder for pictures] [only=<key>]
const { chromium } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js"), [, , site, start = "", size = "laptop", ...rest] = process.argv;
const only = (rest.find((one) => one.startsWith("only=")) || "").slice(5), pictures = rest.find((one) => !one.startsWith("only="));
let failed = 0, count = 0; const check = (what, isGood, detail = "") => { count++; if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (detail ? "  (" + detail + ")" : "")); };
const place = (name, latitude, longitude) => ({ identifierText: "", name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] });
const OWN = [place("Riga", 56.9466, 24.1206), place("Jelgava", 56.6420, 23.7250)], KEY = "travel-times-trial-v1";
// What the example must show, beyond being outlined: words in the card or the legend, or something that stands on the page.
const WORDS = { when: ["#whenSheet", /from 16:00 to 18:59/], whenplace: ["#whenSheet", /from 16:00 to 18:59/], goodfor: ["#selectionValues", /for a day out|Good for|evening/], daylight: ["#selectionValues", /before sunset|does not rise/], overnight: ["#selectionValues", /if you leave by/], usual: ["#selectionValues", /than usual/], slow: ["#selectionValues", /Riding .*Waiting to depart/], without: ["#selectionValues", /Without the|Searching without/], openup: ["#openUpRow", /Within 2 h of Praha|Still counting/], 
  day: ["#dayRow", /Leaving/], leaveby: ["#tripLines", /All there by Friday 22:00: leave by \d/], company: ["#companyLine", /Looking who|half an hour/],
  together: ["#togetherLine", /together on a day out|plan a night/], suits: ["#suitsScale", /Hamburg.*Köln.*Leipzig/], second: ["#secondSentence", /Two meeting places: Köln/] };
// The same for what is no words: run in the page once the example stands.
const SEEN = {};
(async () => {
  const server = await serve(path.resolve(site)), browser = await chromium.launch(), isPhone = size === "phone", errors = [];
  const context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 800 } }), tab = await context.newPage(); tab.on("pageerror", (error) => errors.push(error.message.slice(0, 200)));
  await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
  const ready = () => tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 200000 }), strip = () => tab.evaluate(() => { const one = document.getElementById("trialStrip"); return one.hidden ? "" : one.innerText.replace(/\s+/g, " "); });
  const kept = () => tab.evaluate((key) => { const all = JSON.parse(localStorage.getItem(key)); return all.places.map((one) => one.name).join() + " " + all.kindOfDay + " " + all.direction; }, KEY), go = async (hash) => { await tab.evaluate((hash) => { location.hash = hash; }, hash); await tab.waitForTimeout(1200); await ready(); };
  await tab.goto(address + start); await tab.evaluate(([key, own]) => localStorage.setItem(key, JSON.stringify({ places: own, direction: "to", kindOfDay: "friday" })), [KEY, OWN]); await tab.reload(); await ready();
  check("without a trial there is no strip", !(await strip()));
  const { TRIALS, GUIDES } = await tab.evaluate(async (folder) => { const [settings, guide] = await Promise.all([import(folder + "settings.js"), import(folder + "trialguide.js")]); return { TRIALS: settings.TRIALS, GUIDES: guide.GUIDES }; }, address + start);
  const bare = TRIALS.filter((entry) => !entry.look || entry.look.length > 130 || !GUIDES[entry.key]).map((entry) => entry.key); check("every trial has a sentence and an example", !bare.length, bare.join() || TRIALS.length + " trials");
  if (!only) {
    await tab.evaluate(() => { location.hash = "#trials=1&legendmark=on"; history.replaceState(null, "", location.pathname); }); await tab.waitForTimeout(800); check("a link the page writes over at once is not lost", /tapped tile/.test(await strip()), await strip());
    await go("#trials=1&legendmark=on&resultmaps=on"); let now = await strip(); check("a link with two trials: the first, and Next", /tapped tile/.test(now) && /Next \(1 of 2\)/.test(now) && !/Needs/.test(now), now || await tab.evaluate(() => "no strip at " + location.hash + ", " + germanyTravelTimes.trialChoice("legendmark")));
    await tab.click("#trialStripNext"); now = await strip(); check("Next shows the second", /Search results/.test(now) && /Next \(2 of 2\)/.test(now), now);
    await go("#trials=1&level=first"); const chosen = () => tab.evaluate(() => ["legendmark", "resultmaps", "level", "tidy"].map((key) => germanyTravelTimes.trialChoice(key)).join()); check("another link switches the earlier ones off", (await chosen()) === "off,off,first,off", await chosen());
    await tab.evaluate(() => document.querySelector("[data-trial=tidy] button:last-child").click()); await go("#trials=1&resultmaps=on"); check("what was chosen by hand stays", (await chosen()) === "off,on,all,on", await chosen());
    await tab.evaluate(() => { const own = JSON.parse(localStorage.getItem("travel-times-trial-v1")); own.places.push({ ...own.places[0], name: "Third", point: [571000000, 249000000] }); localStorage.setItem("travel-times-trial-v1", JSON.stringify(own)); }); await tab.goto("about:blank"); await tab.goto(address + start + "#trials=1&level=first"); await ready(); await tab.waitForTimeout(800);
    now = await strip(); check("it says what is missing", /Works without places. You have 3\./.test(now), now);
    await tab.click("#trialStripClose"); check("the cross closes it", !(await strip())); await tab.evaluate(() => document.getElementById("trialReset").click()); await tab.evaluate((own) => { localStorage.setItem("travel-times-trial-v1", JSON.stringify({ places: own, direction: "to", kindOfDay: "friday" })); }, OWN); await tab.goto("about:blank"); await tab.goto(address + start); await ready();
  }
  // The packed page keeps its choices under names of its own (prototype/pack_trial.py), apart from those of the older page on the same address.
  await go("#trials=1&" + (only === "legendmark" ? "resultmaps" : "legendmark") + "=on"); const names = await tab.evaluate(() => Object.keys(localStorage).filter((name) => /trials$/.test(name)).join()); check("the choices of trials are kept under the packed page's own name", names === KEY + "-trials", names); await tab.click("#trialStripClose");
  const before = await kept();
  for (const entry of TRIALS) {
    if (only && entry.key !== only) continue;
    const guide = GUIDES[entry.key], on = (guide.needs || {}).on; if (on && on !== size) continue;
    const errorsBefore = errors.length; await go("#trials=1&" + entry.key + "=" + entry.options.find((option) => option.key !== entry.default).key);
    for (let turn = 0; turn < 50 && !(await strip()).includes(entry.label); turn++) await tab.waitForTimeout(100);      // its code comes after the page
    if (!(await strip()).includes(entry.label)) { check(entry.key + ": the strip", false, await strip()); continue; }
    await tab.click("#trialStripShow"); await tab.waitForFunction(() => { const back = document.getElementById("trialStripBack"), show = document.getElementById("trialStripShow"); return back && !show; }, null, { timeout: 90000 }).catch(() => {}); await tab.waitForTimeout(400);
    // "Where does the time go?" (slow) takes some seconds.
    if (entry.key === "slow") await tab.waitForSelector(".spentParts", { timeout: 30000 }).catch(() => {});
    const seen = await tab.evaluate((selector) => { const one = selector && document.querySelector(selector), box = one && one.getBoundingClientRect(), top = box && document.elementFromPoint(box.left + box.width / 2, Math.min(innerHeight - 2, box.top + Math.min(box.height / 2, 14))); const strip = document.getElementById("trialStrip").getBoundingClientRect();
      return { isMarked: !selector || Boolean(one && one.classList.contains("pointedAt")), isThere: !selector || Boolean(one && one.checkVisibility() && box.top >= 0 && box.top < innerHeight - 10 && (one.contains(top) || top === one)), places: germanyTravelTimes.state.places.map((place) => place.name).join(), strip: Math.round(strip.height), words: one ? one.innerText.replace(/\s+/g, " ").slice(0, 170) : "", isBusy: Boolean(document.getElementById("trialStripShow")) }; }, guide.point || "");
    if (pictures) await tab.screenshot({ path: path.join(pictures, size + "-" + entry.key + ".png") });
    const [where, words] = WORDS[entry.key] || [], said = where ? await tab.evaluate((where) => { const one = document.querySelector(where); return one ? one.innerText.replace(/\s+/g, " ") : ""; }, where) : "", isSaid = (!where || words.test(said)) && (!SEEN[entry.key] || await tab.evaluate(SEEN[entry.key]));
    const during = await kept(); check(entry.key, isSaid && seen.isMarked && seen.isThere && !seen.isBusy && (guide.list ? seen.places.split(",").length >= 7 : seen.places === guide.places.join()) && during === before && errors.length === errorsBefore, [isSaid ? "" : "NOT SAID: " + said.slice(0, 200), seen.isMarked ? "" : "NOT OUTLINED", seen.isThere ? "" : "NOT IN VIEW", seen.isBusy ? "STILL BUSY" : "", during === before ? "" : "KEPT: " + during, ...errors.slice(errorsBefore), "strip " + seen.strip + " px", seen.words].filter(Boolean).join("; "));
    await tab.click("#trialStripClose"); await tab.waitForTimeout(300);
  }
  const after = await tab.evaluate(() => germanyTravelTimes.state.places.map((one) => one.name).join() + " " + germanyTravelTimes.state.kindOfDay + " " + germanyTravelTimes.state.direction); check("afterwards the own places and choices are back", after === before, after + " / " + before);
  // A link with &show=1 plays the example without a press; closed, the own places are back.
  await tab.goto("about:blank"); await tab.goto(address + start.split("#")[0] + "#trials=1&usual=on&show=1");
  const played = await tab.waitForFunction(() => /than usual/.test((document.querySelector(".usualLine") || {}).textContent || "") && document.querySelector(".pointedAt"), null, { timeout: 150000 }).then(() => true, () => false); check("a link with show=1 plays the example by itself", played);
  await tab.click("#trialStripClose"); await tab.waitForTimeout(500); const back = await tab.evaluate(() => germanyTravelTimes.state.places.map((one) => one.name).join()); check("closed, the own places are back", before.startsWith(back), back);
  // The example of a ready-made list waits for the lists, which come after the page.
  await context.route(/\/lists\.json/, async (route) => { await new Promise((resolve) => setTimeout(resolve, 3000)); return route.continue(); });
  await tab.goto("about:blank"); await tab.goto(address + start.split("#")[0] + "#trials=1&weeklist=on&show=1");
  check("the example of a list waits for the lists", await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.state.places.length >= 7 && document.querySelector(".pointedAt"), null, { timeout: 150000 }).then(() => true, () => false));
  check("no error on the page", !errors.length, errors.join("; "));
  console.log(failed ? "FAILED: " + failed + " of " + count : "ALL " + count + " PASSED"); await browser.close(); server.kill(); process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 400)); process.exit(1); });
