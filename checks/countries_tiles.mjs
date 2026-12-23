// Countries with small tiles beside countries with the large ones only (web/countries.js, web/tiles.js): every tile has exactly the
// residents, stations and walks it has when all countries are fine, or all are coarse; Germany's too.
// Usage: node --max-old-space-size=5000 checks/countries_tiles.mjs <site folder with countries> [<country that is fine>]
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url"; import vm from "node:vm"; import assert from "node:assert/strict";
import os from "node:os"; import { projectFolder } from "./engine_host.mjs";
const S = path.resolve(process.argv[2]) + "/", W = path.join(projectFolder, "web") + "/", T = fs.mkdtempSync(path.join(os.tmpdir(), "countries-tiles-")) + "/";
process.on("exit", () => fs.rmSync(T, { recursive: true, force: true }));
for (const f of ["countries.js","tiles.js","data.js","settings.js","packed_tiles.js","tile_middles.js","unpack_tiles.js"]) fs.copyFileSync(W+f,T+f); fs.symlinkSync(S+"data",T+"data"); for (const f of ["countries.json","manifest.json"]) fs.copyFileSync(S+f,T+f);
globalThis.fetch = async (a) => new Response(fs.readFileSync(fileURLToPath(String(a)))); globalThis.self = globalThis;
const h=fs.readdirSync(S+"vendor").find((f)=>/^h3.*js$/.test(f) && !/LICEN/i.test(f)); const module_={exports:{}}; vm.runInThisContext("(function(exports,module){"+fs.readFileSync(S+"vendor/"+h,"utf8")+"\n;return typeof h3!=='undefined'?h3:module.exports})")(module_.exports,module_); globalThis.h3=module_.exports.latLngToCell?module_.exports:globalThis.h3;
const C=await import(pathToFileURL(T+"countries.js").href), X=await import(pathToFileURL(T+"tiles.js").href);
const manifest=JSON.parse(fs.readFileSync(T+"manifest.json")), index=await C.loadCountryIndex(manifest), keys=Object.keys(index.countries), FINE=process.argv[3]||keys[keys.length-1];
const make=async(isFine)=>{ const c=C.describeCountries(index,keys,manifest,isFine), canon=await C.loadCanonicalStations(c), home=await X.loadTiles(manifest,()=>{},"mixed"), t=await X.addCountryTiles(home,c,canon,()=>{}); 
 const first={}; let at=t.homeCount; for (const p of c.parts){ const {coarse,split}=p.tiles; first[p.key]=[at, at+=p.isFine?coarse.tiles-split.tiles/7+split.tiles:coarse.tiles]; } assert.equal(at,t.count); await C.addTicketLists(t,c,canon); return {t,first,mark:c.resultMark}; };
const fine=await make(true), coarse=await make(false), mixed=await make((k)=>k===FINE);
console.log(fine.mark,coarse.mark,mixed.mark, fine.t.count,coarse.t.count,mixed.t.count);
const same=(a,ra,b,rb)=>{ assert.equal(ra[1]-ra[0],rb[1]-rb[0]); for(const n of ["high","low","population"]) assert.deepEqual(a[n].subarray(...ra),b[n].subarray(...rb)); for(const n of ["accessStations","accessSeconds"]) assert.ok(Buffer.from(Int32Array.from(a[n].subarray(a.accessOffsets[ra[0]],a.accessOffsets[ra[1]])).buffer).equals(Buffer.from(Int32Array.from(b[n].subarray(b.accessOffsets[rb[0]],b.accessOffsets[rb[1]])).buffer)),n); };
same(mixed.t,[0,mixed.t.homeCount],fine.t,[0,fine.t.homeCount]);
for (const k of keys) { const o=k===FINE?fine:coarse; same(mixed.t,mixed.first[k],o.t,o.first[k]); }
// Going from large to small tiles in the page, one country after the other, ends with exactly what loading them so from the start gives.
{
  const plain = async (isFine) => { const c = C.describeCountries(index, keys, manifest, isFine), canonical = await C.loadCanonicalStations(c); return { c, canonical, t: await X.addCountryTiles(await X.loadTiles(manifest, () => {}, "mixed"), c, canonical, () => {}) }; };
  const fineNow = new Set();
  let { c: countries, canonical, t: inUse } = await plain(false);
  for (const key of [FINE, ...keys.filter((other) => other !== FINE)]) {
    fineNow.add(key);
    const next = C.describeCountries(index, keys, manifest, (other) => fineNow.has(other)), started = performance.now(), { tiles, newStart } = await X.refineCountryTiles(inUse, countries, next, canonical, () => {}), seconds = (performance.now() - started) / 1000;
    const wanted = (await plain((other) => fineNow.has(other))).t;
    assert.deepEqual(Object.keys(tiles).sort(), Object.keys(wanted).sort());
    for (const [name, value] of Object.entries(wanted)) if (ArrayBuffer.isView(value)) assert.ok(value.constructor === tiles[name].constructor && Buffer.from(value.buffer, value.byteOffset, value.byteLength).equals(Buffer.from(tiles[name].buffer, tiles[name].byteOffset, tiles[name].byteLength)), name); else if (name !== "levels") assert.deepEqual(tiles[name], value, name);
    assert.equal(tiles.levels.length, wanted.levels.length); assert.equal(newStart.length, inUse.count + 1);
    let small = 0; for (let tile = 0; tile < inUse.count; tile++) { const width = newStart[tile + 1] - newStart[tile]; assert.ok(width === 1 || width === 7); if (width === 7) small += 7; }
    assert.equal(small, index.countries[key].tiles.split.tiles);
    console.log(`${key} from large to small tiles: ${inUse.count.toLocaleString("en")} -> ${tiles.count.toLocaleString("en")} tiles in ${seconds.toFixed(1)} s, the same as loaded so`);
    inUse = tiles; countries = next;
  }
}
console.log("PASSED");
