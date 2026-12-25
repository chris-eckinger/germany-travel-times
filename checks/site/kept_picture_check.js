// web/keptpicture.js, the colours of the last visit, in a real browser: first the module by itself, then the whole page with it.
//     node checks/site/kept_picture_check.js [chromium|firefox|webkit] [module]        module: only the module by itself
// The page part uses the published trial's data (docs/trial) with the files of web/. It makes the workers' values wait, so that what is on
// the map meanwhile can only be the picture, and compares it with the colours of the values afterwards.
const fs = require("fs"), os = require("os"), path = require("path"), playwright = require("playwright"), { serve, address, linkRegionMap } = require("./serve.js");
const engine = process.argv[2] || "chromium", root = path.join(__dirname, "../.."), web = path.join(root, "web"), docs = path.join(root, "docs"), trial = path.join(docs, "trial"), folder = fs.mkdtempSync(path.join(os.tmpdir(), "kept-picture-"));
// The trial's folder of regions has the mark of its data in its name.
const link = (from, name) => { const to = path.join(folder, /^regions-[0-9a-f]{16}/.test(name) ? "regions" : name); fs.rmSync(to, { force: true, recursive: true }); fs.symlinkSync(path.join(from, name), to); };
for (const name of fs.readdirSync(docs)) link(docs, name);
for (const name of fs.readdirSync(trial)) if (!/\.(js|html|css)$/.test(name)) link(trial, name);
link(path.join(root, "prototype"), "tiles.wasm");      // packed under a name by its content
for (const name of fs.readdirSync(web)) link(web, name);
linkRegionMap(web, trial, folder);
fs.writeFileSync(path.join(folder, "check.html"), "<!doctype html><title>check</title>");
let failed = 0, count = 0;
const check = (name, passed, detail) => { count++; if (!passed) failed++; console.log(`${passed ? "ok     " : "FAILED "} ${name}${detail === undefined ? "" : ": " + JSON.stringify(detail)}`); };

async function moduleByItself(browser) {
  const open = async (before) => {
    const page = await (await browser.newContext()).newPage(); if (before) await page.addInitScript(before); await page.goto(address + "check.html");
    await page.evaluate(async () => {
      Object.assign(globalThis, await import("./keptsearches.js"), await import("./keptpicture.js"));
      globalThis.storeOf = (version, megabytes = 60) => openKeptSearches({ version, megabytes });
      globalThis.partsOf = (seed) => [[7, "a", 900], [7, "b", 5000], [12, "a", 1]].map(([region, className, length]) => ({ region, className, colours: Uint8Array.from({ length }, (nothing, tile) => (tile * seed) % 23) }));
      globalThis.isSame = (read, parts) => { if (!read) return false; const from = pictureFrom(read); return parts.every(({ region, className, colours }) => { const found = from.coloursOf(region, className, colours.length); return found && found.length === colours.length && found.every((number, tile) => number === colours[tile]); }); };
    });
    return page;
  };
  const page = await open(), ask = (work) => page.evaluate(work);
  check("nothing kept: nothing read", await ask(async () => (await openKeptPicture(storeOf("one")).read()) === null));
  check("a picture comes back with every colour", await ask(async () => { const kept = await openKeptPicture(storeOf("one")).keep("Berlin", partsOf(3)), read = await openKeptPicture(storeOf("one")).read(); return kept && read.name === "Berlin" && isSame(read, partsOf(3)); }));
  check("a part that is not there, or has another number of tiles, has no colours", await ask(async () => { const from = pictureFrom(await openKeptPicture(storeOf("one")).read()); return from.coloursOf(7, "c", 5) === null && from.coloursOf(8, "a", 900) === null && from.coloursOf(7, "a", 901) === null; }));
  check("the arrays may be given up as soon as keep() was called", await ask(async () => { const picture = openKeptPicture(storeOf("one")), parts = partsOf(5), keeping = picture.keep("given up", parts); for (const { colours } of parts) colours.fill(99); await keeping; return isSame(await picture.read(), partsOf(5)); }));
  check("a newer picture takes the place of the one before, also when both are kept at once", await ask(async () => { const store = storeOf("one"), picture = openKeptPicture(store); await Promise.all([picture.keep("first", partsOf(7)), picture.keep("second", partsOf(11))]); const read = await picture.read(); return read.name === "second" && isSame(read, partsOf(11)) && (await store.usage()).count === 1; }));
  check("another version of the data has no picture", await ask(async () => (await openKeptPicture(storeOf("two")).read()) === null));
  check("damaged data give no picture", await ask(async () => { const store = storeOf("three"), about = { format: 1, name: "x", parts: [[7, "a", 900]] }; const answers = []; for (const [bytes, text] of [[new Uint8Array(50).fill(7), about], [new Uint8Array(await new Response(new Blob([new Uint8Array(20)]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer()), about], [new Uint8Array(3), null]]) { await store.keep("picture", [bytes], text); answers.push(await openKeptPicture(store).read()); } return answers.every((answer) => answer === null); }));
  check("clearing removes it, also one that is just being kept, and it is not kept again", await ask(async () => { const store = storeOf("one"), picture = openKeptPicture(store); await picture.keep("before", partsOf(2)); const running = picture.keep("before", partsOf(3)); picture.forget("before"); await store.clear(); const late = await running, again = await picture.keep("before", partsOf(3)); return !late && !again && !(await picture.isKept()) && (await store.usage()).count === 0 && await picture.keep("another", partsOf(3)); }));
  check("the limit of the store holds: a picture that does not fit is not kept", await ask(async () => { const store = storeOf("four", 0.0001); return (await openKeptPicture(store).keep("large", partsOf(3))) === false && (await store.usage()).count === 0; }));
  for (const [name, before] of [["without storage", () => { Object.defineProperty(globalThis, "caches", { value: undefined }); }], ["without packing in the browser", () => { globalThis.CompressionStream = undefined; }], ["with a storage that refuses everything", () => { const refuse = () => Promise.reject(new DOMException("no", "SecurityError")); Object.defineProperty(globalThis, "caches", { value: { open: refuse, has: refuse, delete: refuse } }); }]])
    check(name + " every call answers", (await (await open(before)).evaluate(async () => { const picture = openKeptPicture(storeOf("one")); return [await picture.keep("a", partsOf(3)), await picture.read(), await picture.isKept()].join(); })) === "false,,false");
}

async function wholePage(browser) {
  const BERLIN = ["Berlin", 525251000, 133694000], HAMBURG = ["Hamburg", 535528000, 100067000];
  // Holds back every message with values from the workers until letGo() is called.
  const holdBack = () => { const Real = Worker; let isHeld = true; const waiting = []; globalThis.letGo = () => { isHeld = false; for (const deliver of waiting.splice(0)) deliver(); };
    globalThis.Worker = class extends Real { set onmessage(receive) { super.onmessage = (event) => { if (isHeld && event.data && event.data.type === "minutes") waiting.push(() => receive(event)); else receive(event); }; } }; };
  const newContext = async (places) => { const context = await browser.newContext({ viewport: { width: 1000, height: 700 } }); await context.route(/openfreemap|photon/, (route) => route.abort());
    await context.addInitScript((places) => { if (location.protocol !== "about:" && !localStorage.getItem("germany-travel-times-v1")) localStorage.setItem("germany-travel-times-v1", JSON.stringify({ places: places.map(([name, latitude, longitude]) => ({ identifierText: "", name, weight: 1, point: [latitude, longitude] })) })); }, places); return context; };
  const visit = async (context, isHeld) => { const page = await context.newPage(); page.errors = []; page.on("pageerror", (error) => page.errors.push(error.message)); if (isHeld) await page.addInitScript(holdBack); await page.goto(address); await page.waitForFunction(() => globalThis.germanyTravelTimes && germanyTravelTimes.regionMap, null, { timeout: 60000 }); return page; };
  const finished = (page) => page.waitForFunction(() => germanyTravelTimes.regionMap.state.isDone && germanyTravelTimes.regionMap.state.marks.finished, null, { timeout: 170000 });
  const coloured = (page) => page.evaluate(() => { const drawn = germanyTravelTimes.regionMap.drawn(); return drawn && drawn.count ? Math.round(1000 * drawn.coloured / drawn.count) / 1000 : 0; });
  const isWhole = (page) => page.waitForFunction(() => { const drawn = germanyTravelTimes.regionMap.drawn(); return drawn && drawn.count > 1000 && drawn.coloured === drawn.count; }, null, { timeout: 20000 }).then(() => true, () => false);
  // A part of the map without the panel, the legend and the buttons, and without the line "Who travels longer?", which needs the values themselves.
  const image = async (page) => { await page.waitForTimeout(1000); await page.evaluate(() => { const { map } = germanyTravelTimes; for (const id of ["front-edge", "front", "front-names"]) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "none"); }); await page.waitForTimeout(500); const bytes = await page.screenshot({ clip: { x: 400, y: 60, width: 500, height: 340 } }); return { bytes, size: bytes.length }; };
  const keepAll = async (page) => { await finished(page); await page.waitForTimeout(6000); };
  const press = (page, value) => page.evaluate((value) => document.querySelector(`[data-value="${value}"]`).click(), value);

  const context = await newContext([BERLIN, HAMBURG]), first = await visit(context); await keepAll(first);
  check("a first visit keeps the picture, and the note counts the places only", (await first.evaluate(async () => { const usage = await germanyTravelTimes.regionMap.usageOfKept(); return usage.count + "/" + (await (await caches.open("travel-times-kept-searches")).keys()).filter((request) => request.url.endsWith("search/picture")).length; })) === "2/1");
  await first.close();
  if (process.env.PICTURES) fs.mkdirSync(process.env.PICTURES, { recursive: true });
  const second = await visit(context, true), wasWhole = await isWhole(second), before = await image(second), wasDone = await second.evaluate(() => germanyTravelTimes.regionMap.state.isDone);
  await second.evaluate(() => letGo()); await finished(second); const after = await image(second);
  if (process.env.PICTURES) { fs.writeFileSync(path.join(process.env.PICTURES, "before.png"), before.bytes); fs.writeFileSync(path.join(process.env.PICTURES, "after.png"), after.bytes); }
  check("the next visit shows every colour before any value is there", wasWhole && !wasDone);
  check("and the finished map is the same, pixel by pixel", before.size > 20000 && before.bytes.equals(after.bytes), { bytesOfTheImages: [before.size, after.size] });
  await second.close();
  const other = await visit(context, true); await isWhole(other); await press(other, "friday"); await other.waitForTimeout(1500); const onFriday = await coloured(other);
  await press(other, "weekday"); await other.waitForTimeout(1500); const back = await coloured(other);
  check("another day has no colours of this one, and the day itself has them again", onFriday === 0 && back === 1, { onFriday, back });
  check("no errors", !other.errors.length && !second.errors.length, [...other.errors, ...second.errors]); await other.close();
  const changed = await context.newPage(); await changed.goto(address + "check.html"); await changed.evaluate(() => { const kept = JSON.parse(localStorage.getItem("germany-travel-times-v1")); kept.places[0].weight = 5; localStorage.setItem("germany-travel-times-v1", JSON.stringify(kept)); }); await changed.close();
  const weighted = await visit(context, true); await weighted.waitForTimeout(6000);
  check("another weight has no colours of the old one", await coloured(weighted) === 0); await weighted.evaluate(() => letGo()); await keepAll(weighted);
  await weighted.evaluate(() => document.getElementById("storedDelete").onclick()); await weighted.evaluate(() => germanyTravelTimes.map.jumpTo({ zoom: germanyTravelTimes.map.getZoom() + 0.4 })); await weighted.waitForTimeout(5000);
  check("\"Delete them\" removes the picture, and moving the map does not bring it back", await weighted.evaluate(async () => (await germanyTravelTimes.regionMap.usageOfKept()).count === 0 && !(await caches.has("travel-times-kept-searches"))));
  await weighted.close();
}
(async () => {
  const server = await serve(folder), browser = await playwright[engine].launch();
  try { await moduleByItself(browser); if (process.argv[3] !== "module") await wholePage(browser); }
  catch (error) { check("the check itself ran to its end", false, error.message.slice(0, 300)); }
  finally { await browser.close(); server.kill(); fs.rmSync(folder, { recursive: true, force: true }); }
  console.log(failed ? `FAILED: ${failed} of ${count}` : `PASSED in ${engine}: ${count} checks`); process.exitCode = failed ? 1 : 0;
})();
