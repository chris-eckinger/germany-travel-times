// The small line in the legend that names the timetable sources of the countries in view, and the same in the saved picture's words.
//     node checks/site/sources_check.js <served folder> [page in it, e.g. trial/] [folder for pictures]
const playwright = require("playwright"), path = require("path"), { serve, address } = require("./serve.js"), [folder, page = "", pictures = ""] = process.argv.slice(2);
let failed = 0, count = 0;
const check = (name, passed, detail) => { count++; if (!passed) failed++; console.log(`${passed ? "ok     " : "FAILED "} ${name}: ${detail}`); };
// [name, middle, zoom, names that have to stand there, names that must not]
const VIEWS = [
  ["Kassel", [9.48, 51.31], 9, ["DELFI"], ["ODbL", "Rejseplan"]], ["Copenhagen and Malmö", [12.75, 55.65], 9, ["Rejseplan", "Trafiklab"], ["DELFI", "ODbL"]], ["Riga", [24.1, 56.95], 9, ["ATD"], ["DELFI"]],
  ["Marseille", [5.4, 43.35], 9, ["data.gouv.fr", "ODbL"], ["Mobility", "DELFI"]], ["Paris", [2.35, 48.86], 9, ["ODbL", "IDFM", "Mobility Data Licence"], ["TCL"]], ["Lyon", [4.85, 45.75], 9, ["ODbL", "TCL", "Mobility Data Licence"], ["IDFM"]],
  ["London", [-0.1, 51.5], 9, ["Network Rail"], ["DELFI"]], ["Oslo", [10.75, 59.9], 9, ["Entur"], ["DELFI"]], ["Reykjavík", [-21.9, 64.1], 9, ["ASHB"], ["DELFI"]], ["Aachen", [6.08, 50.77], 9, ["DELFI", "OVapi", "SNCB"], ["ODbL"]], ["Europe", [9, 52], 4, ["ODbL", "IDFM", "TCL", "Mobility Data Licence"], []],
];
(async () => {
  const server = await serve(folder), browser = await playwright.chromium.launch();
  for (const [width, height] of [[320, 640], [390, 844], [1366, 800]]) {
    const isPhone = width < 700, context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: isPhone, hasTouch: isPhone }), tab = await context.newPage(), errors = []; tab.on("pageerror", (error) => errors.push(error.message));
    await context.route((url) => !address.includes(url.hostname), (route) => route.abort());
    await tab.goto(address + page); await tab.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady() && /Timetables: |Data: /.test(document.getElementById("legendSources").textContent), null, { timeout: 90000 });
    await tab.waitForFunction(() => !germanyTravelTimes.regionMap.index.startMap || document.body.classList.contains("showsStartMap"), null, { timeout: 30000 });      // the start map brings a legend of its own, once
    const heights = new Set();
    for (const [name, center, zoom, wanted, unwanted] of VIEWS) {
      const seen = await tab.evaluate(async ([center, zoom]) => { const { map } = germanyTravelTimes; const moved = new Promise((done) => map.once("moveend", done)); map.jumpTo({ center, zoom }); await moved; await new Promise((done) => setTimeout(done, 150));
        const line = document.getElementById("legendSources"), credits = document.getElementById("legendCredits"), box = credits.getBoundingClientRect(); return { rows: Math.round(box.height / parseFloat(getComputedStyle(credits).lineHeight)), text: line.textContent, height: Math.round(box.height), isCut: line.scrollWidth > line.clientWidth, isInline: line.classList.contains("isLong"), links: line.querySelectorAll("a").length, legend: Math.round(document.getElementById("legend").getBoundingClientRect().height) }; }, [center, zoom]);
      heights.add(seen.legend);
      check(`${width}, ${name}`, wanted.every((one) => seen.text.includes(one)) && !unwanted.some((one) => seen.text.includes(one)) && !(seen.isCut && !seen.isInline) && (seen.rows <= (width === 320 ? 3 : 2) || (width !== 390 && seen.text.includes("Mobility"))), `${seen.text} [${seen.rows} lines, ${seen.height} px, ${seen.links} links]`);
      if (pictures && (name === "Paris" || name === "Europe" || name === "Aachen")) await tab.locator("#legend").screenshot({ path: path.join(pictures, `${width}-${name}.png`) });
    }
    check(width + ": the height of the legend", heights.size === 1 || width !== 390, [...heights].join(", "));
    check(width + ": nothing went wrong", !errors.length, errors.join("; ") || "no errors");
    if (width === 390) {
      const words = await tab.evaluate(async (folder) => { const [{ loadSourceOutlines, sourcesSeen, sourcesInWords }, index] = await Promise.all([import(folder + "sources.js"), fetch(folder + "countries.json").then((answer) => answer.json())]); await loadSourceOutlines(); return sourcesInWords(sourcesSeen([1.5, 45, 5.5, 49.2], [], ["germany", ...Object.keys(index.countries)], index.countries, index.sets)); }, address + page);
      check("on a picture of Paris and Lyon: both notices in full, with the addresses of the licences", ["transport.data.gouv.fr (ODbL)", "Contains information from Réseaux urbains et interurbains", "Contains information from Réseau urbain TCL", "Licence_mobilites", "opendatacommons.org"].every((one) => words.includes(one)), words);
    }
    await context.close();
  }
  await browser.close(); server.kill(); console.log(failed ? `FAILED: ${failed} of ${count}` : `ALL ${count} PASSED`); process.exit(failed ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
