// The saved picture and the copied text say which trips they show, in the words of the title over the map ("D-Ticket only", "longer changes"), and nothing more with the usual ones:
//     node checks/site/shared_words_check.js <site folder> <page> [phone|laptop]
const { chromium } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js"), [, , site, start = "", size = "laptop"] = process.argv;
let failed = 0; const check = (what, isGood, detail = "") => { if (!isGood) failed++; console.log((isGood ? "ok      " : "FAILED  ") + what + (detail ? "  (" + detail + ")" : "")); };
(async () => {
  const server = await serve(path.resolve(site)), browser = await chromium.launch(), plain = (text) => text.replaceAll("\u2011", "-").replace(/\s+/g, " ");
  for (const [name, choice, words] of [["usual", {}, ""], ["ticket", { ticketMode: "deutschlandticket" }, "D-Ticket only"], ["longer", { changeTime: "longer" }, "longer changes"], ["both", { ticketMode: "deutschlandticket", changeTime: "longer" }, "D-Ticket only, longer changes"]]) {
    const context = await browser.newContext({ acceptDownloads: true, ...(size === "phone" ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 850 } }) }), tab = await context.newPage(), errors = [];
    tab.on("pageerror", (error) => errors.push(error.message)); await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    await tab.addInitScript((choice) => {
      for (const key of ["travel-times-trial-v1", "travel-times-v1", "germany-travel-times-v1"]) localStorage.setItem(key, JSON.stringify({ places: [{ identifierText: "", name: "Freiburg", weight: 1, point: [479977000, 78415000] }], ...choice }));
      globalThis.painted = []; for (const kind of [CanvasRenderingContext2D, globalThis.OffscreenCanvasRenderingContext2D]) if (kind) { const own = kind.prototype.fillText; kind.prototype.fillText = function (text, ...rest) { painted.push(text); return own.call(this, text, ...rest); }; }
    }, choice);
    await tab.goto(address + start); const done = () => tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && germanyTravelTimes.countedPlaces() === 1 && germanyTravelTimes.isComplete(), null, { timeout: 120000 }); await done();
    if (choice.changeTime && !(await tab.$("#longerChanges"))) { console.log("        " + name + ": this page has no longer changes"); await context.close(); continue; }
    const title = plain(await tab.innerText("#legendTitle")); check(name + ": the title of the map", words ? title.endsWith(words) : !/D-Ticket|longer/.test(title), title);
    await tab.evaluate(() => { const { map } = germanyTravelTimes, at = { lng: 6.9589, lat: 50.943 }; map.jumpTo({ center: at, zoom: 9 }); map.fire("click", { lngLat: at, point: map.project(at), originalEvent: new MouseEvent("click") }); }); await tab.waitForTimeout(500); await done(); await tab.waitForTimeout(800);
    if (!(await tab.isVisible("#textButton")) && (await tab.isVisible("#moreButton"))) await tab.click("#moreButton"); await tab.click("#textButton"); await tab.waitForTimeout(400);
    const text = await tab.evaluate(() => textToCopy.value), last = plain(text.split("\n").at(-1)); check(name + ": the copied text", words ? last.endsWith(", " + words) : !/D-Ticket|longer/.test(last), last);
    if (size === "phone") { await tab.click("#selectionClose"); await tab.click("#panelHeader"); await tab.waitForTimeout(500); }
    await tab.evaluate(() => { painted.length = 0; }); const [file] = await Promise.all([tab.waitForEvent("download", { timeout: 60000 }).catch(() => null), tab.click("#pictureButton")]), said = plain((await tab.evaluate(() => painted)).join(" "));
    check(name + ": the saved picture", file && /By public transport/.test(said) && (words ? said.includes(", " + words + ".") : !/D-Ticket|longer/.test(said)), (/By public transport.*?\.[^.]*\./.exec(said) || [said.slice(0, 200)])[0]);
    if (name === "usual") { const credits = await tab.evaluate(() => (/Map before the first place.*/.exec(document.getElementById("creditsText").textContent) || [""])[0]); check("the credits say that the start map was calculated without the additional sets", /without those of .*Paris.*Lyon.*\.$/.test(credits), credits); }
    check(name + ": no error on the page", !errors.length, errors.join("; ")); await context.close();
  }
  console.log(failed ? "FAILED: " + failed : "ALL PASSED"); await browser.close(); server.kill(); process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.log("STOPPED: " + error.message.slice(0, 400)); process.exit(1); });
