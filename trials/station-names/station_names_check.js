// A tap on a main station names the spot after the station, whatever stop leads the list of its tile; a spot away from every station keeps its stop's name.
//     node checks/site/station_names_check.js <folder with the packed page, vendor/ in it> [phone|laptop]
// The places are the station buildings, written by hand, not taken from the page's own lists; the words are any of the station's names.
const { chromium } = require("playwright"), path = require("path"), { address, serve } = require("./serve.js"), [folder, size = "laptop"] = process.argv.slice(2); let failed = 0;
const STATIONS = [["Frankfurt", 50.1069, 8.6634, "Frankfurt.*(Hauptbahnhof|Hbf)"], ["Berlin", 52.5251, 13.3694, "Berlin (Hauptbahnhof|Hbf)"], ["München", 48.1402, 11.5583, "München.*(Hauptbahnhof|Hbf)"], ["Hamburg", 53.5528, 10.0067, "Hamburg.*Hbf"], ["Köln", 50.9430, 6.9589, "Köln Hbf"],
  ["Erfurt", 50.9725, 11.0379, "Erfurt,? (Hauptbahnhof|Hbf)"], ["Neuss", 51.2045, 6.6846, "Neuss Hauptbahnhof"], ["Paris Nord", 48.8809, 2.3553, "Gare du Nord"], ["Lyon Part-Dieu", 45.7606, 4.8594, "Part.Dieu"], ["Marseille", 43.3027, 5.3803, "Marseille.S(ain)?t.Charles"],
  ["Amsterdam", 52.3789, 4.9005, "Amsterdam.Centraal"], ["Bruxelles-Midi", 50.8357, 4.3361, "Midi|Zuid"], ["Luxembourg", 49.5999, 6.1342, "Luxembourg"], ["Praha", 50.0831, 14.4353, "Praha.*(Hlavní|hl)"], ["Bratislava", 48.1587, 17.1064, "Bratislava hl"],
  ["København", 55.6727, 12.5646, "København H"], ["Oslo", 59.9109, 10.7531, "Oslo S"], ["Stockholm", 59.3301, 18.0583, "Stockholm C"], ["Göteborg", 57.7089, 11.9735, "Göteborg"], ["Helsinki", 60.1719, 24.9414, "Helsinki"],
  ["Tallinn", 59.4401, 24.7373, "Tallinn|Balti"], ["Rīga", 56.9466, 24.1207, "Rīga"], ["Vilnius", 54.6704, 25.2843, "Vilnius"], ["Ljubljana", 46.0583, 14.5123, "Ljubljana"], ["Bolzano", 46.4967, 11.3582, "Bozen|Bolzano"],
  ["Madrid Atocha", 40.4066, -3.6893, "Atocha"], ["Barcelona Sants", 41.3793, 2.1403, "Sants"], ["London King's Cross", 51.5309, -0.1233, "Kings Cross|St Pancras"], ["Manchester", 53.4774, -2.2309, "Manchester Piccadilly"], ["Dublin Connolly", 53.3511, -6.2481, "Connolly"], ["București", 44.4461, 26.0743, "București Nord"]];
const AWAY = [["Berlin, Volkspark Friedrichshain", 52.5280, 13.4350], ["Paris, Buttes-Chaumont", 48.8790, 2.3830]];
(async () => {
  await serve(path.resolve(folder)); const browser = await chromium.launch(), page = await (await browser.newContext(size === "phone" ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } })).newPage(), errors = []; page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(address); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.isReady(), null, { timeout: 90000 });
  // A tapped spot is kept in view until the map is dragged: the jump says so first.
  const nameAt = async (latitude, longitude) => {
    await page.evaluate(([latitude, longitude]) => germanyTravelTimes.map.fire("dragstart").jumpTo({ center: [longitude, latitude], zoom: 14 }), [latitude, longitude]);
    await page.waitForFunction(([latitude, longitude]) => germanyTravelTimes.tileAtPoint(latitude, longitude) >= 0, [latitude, longitude], { timeout: 60000 }); await page.waitForTimeout(700);
    const [x, y] = await page.evaluate(([latitude, longitude]) => { const { left, top } = document.getElementById("map").getBoundingClientRect(), { x, y } = germanyTravelTimes.map.project([longitude, latitude]); return [left + x, top + y]; }, [latitude, longitude]);
    const read = () => page.evaluate(() => { const card = document.getElementById("selectionCard"), found = /Near [^\n]*/.exec(card.innerText); return found ? found[0] : card.innerText.slice(0, 60); }), before = await read();
    for (let attempt = 0; attempt < 8; attempt++) {      // the tiles of a new view may not be there yet
      if (size === "phone") await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
      await page.waitForTimeout(1500); if (await read() !== before) break;
    }
    await page.waitForTimeout(700); return read();
  };
  for (const [name, latitude, longitude, words] of STATIONS) { const shown = await nameAt(latitude, longitude), passed = new RegExp(words, "i").test(shown); if (!passed) failed++; console.log((passed ? "ok      " : "FAILED  ") + name + ": " + shown); }
  for (const [name, latitude, longitude] of AWAY) { const shown = await nameAt(latitude, longitude), passed = /^Near /.test(shown); if (!passed) failed++; console.log((passed ? "ok      " : "FAILED  ") + name + " keeps a stop: " + shown); }
  if (errors.length) failed++; console.log((errors.length ? "FAILED  " : "ok      ") + "no errors: " + JSON.stringify(errors)); console.log(failed ? "FAILED " + failed : "PASSED"); process.exit(failed ? 1 : 0);
})().catch((error) => { console.log("FAILED  the check ran to its end: " + error.message); process.exit(1); });
