// The tiles of a site with packed files (engine/TILE-FILE.md) against those of the same site before packing: every array that web/tiles.js
// gives the page, for Germany and every country, with the small tiles and with the large ones only. Both folders hold today's page.
//     node checks/site/packed_tiles_check.js <site before> <packed site> [chromium|firefox|webkit] [country ...]
const { serve, address } = require("./serve.js"), playwright = require("playwright"), path = require("path");
const [before, packed, engine = "chromium", ...wanted] = process.argv.slice(2);
const ARRAYS = ["high", "low", "latitudeE7", "longitudeE7", "population", "accessOffsets", "accessStations", "accessSeconds", "isFine", "sortedNumbers"];
async function digestsOf(folder) {
  const server = await serve(path.resolve(folder)), browser = await playwright[engine].launch(), all = {};
  try {
    const open = async () => { const page = await browser.newPage(); await page.goto(address + "legal-notice.html"); await page.addScriptTag({ url: address + "vendor/h3-js.umd.js" }); return page; };
    const list = await open(), keys = await list.evaluate(async () => Object.keys((await (await fetch("countries.json")).json()).countries)); await list.close();
    for (const key of ["germany", ...keys]) for (const isFine of [true, false]) {
      if (wanted.length && !wanted.includes(key)) continue;
      const page = await open();
      all[`${key}, ${isFine ? "small and large" : "large only"}`] = await page.evaluate(async ([key, isFine, ARRAYS]) => {
        const at = (file) => new URL(file, document.baseURI).href, { loadTiles, addCountryTiles } = await import(at("tiles.js")), { loadCountryIndex, describeCountries, loadCanonicalStations } = await import(at("countries.js"));
        const manifest = await (await fetch("manifest.json")).json(), started = performance.now();
        let tiles = await loadTiles(manifest, () => {}, isFine ? "mixed" : "coarse");
        if (key !== "germany") { const countries = describeCountries(await loadCountryIndex(manifest), [key], manifest, isFine); tiles = await addCountryTiles(tiles, countries, await loadCanonicalStations(countries), () => {}); }
        const seconds = (performance.now() - started) / 1000, digests = {};
        for (const name of ARRAYS) if (tiles[name]) digests[name] = tiles[name].constructor.name + " " + tiles[name].length + " " + [...new Uint8Array(await crypto.subtle.digest("SHA-256", tiles[name]))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
        const files = performance.getEntriesByType("resource").filter((entry) => entry.name.includes("/data/"));
        return { digests, count: tiles.count, mixedCount: tiles.mixedCount, resolutions: tiles.resolutions.join(), tileSet: tiles.tileSet, seconds, megabytes: files.reduce((sum, entry) => sum + entry.encodedBodySize, 0) / 1e6 };
      }, [key, isFine, ARRAYS]);
      await page.close();
    }
    return all;
  } finally { await browser.close(); server.kill(); }
}
(async () => {
  const old = await digestsOf(before), fresh = await digestsOf(packed);
  let different = 0;
  for (const [name, one] of Object.entries(old)) {
    const other = fresh[name], wrong = [...ARRAYS.filter((array) => one.digests[array] !== other.digests[array]), ...["count", "mixedCount", "resolutions", "tileSet"].filter((field) => one[field] !== other[field])];
    if (wrong.length || Object.keys(one.digests).length < 8) different++;
    console.log(`${name}: ${one.count.toLocaleString("en")} tiles, ${wrong.length ? "DIFFERENT: " + wrong.join(", ") : Object.keys(one.digests).length + " arrays the same"}; ${one.megabytes.toFixed(1)} -> ${other.megabytes.toFixed(1)} MB, ${one.seconds.toFixed(2)} -> ${other.seconds.toFixed(2)} s`);
  }
  console.log(different ? `FAILED: ${different} sets of tiles differ` : `PASSED in ${engine}: ${Object.keys(old).length} sets of tiles`);
  process.exitCode = different ? 1 : 0;
})();
