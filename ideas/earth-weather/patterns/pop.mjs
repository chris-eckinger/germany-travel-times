import fs from "node:fs";import path from "node:path";import vm from "node:vm";import {fileURLToPath,pathToFileURL} from "node:url";
const site=path.resolve("site/docs")+"/";globalThis.self=globalThis;globalThis.fetch=async a=>{const f=fileURLToPath(String(a));return fs.existsSync(f)?new Response(fs.readFileSync(f)):new Response("",{status:404});};
const m={exports:{}};vm.runInThisContext("(function(exports,module){"+fs.readFileSync(site+"vendor/h3-js.umd.js","utf8")+"\n;return typeof h3!=='undefined'?h3:module.exports})")(m.exports,m);if(m.exports.latLngToCell)globalThis.h3=m.exports;
const T=await import(pathToFileURL(site+"tiles.js").href),manifest=JSON.parse(fs.readFileSync(site+"manifest.json","utf8"));const t=await T.loadTiles(manifest,()=>{},"mixed");
console.log(Object.keys(t),t.count);const p=t.population||t.residents;console.log(p&&p.constructor.name,p&&p.length);fs.writeFileSync("eof/pop.bin",Buffer.from(Float32Array.from(p).buffer));
// cell of resolution 7 of every tile, and whether it is the first
const h=globalThis.h3,c=new Map(),o=new Int32Array(t.count);for(let i=0;i<t.count;i++){const k=h.latLngToCell(t.latitudeE7[i]/1e7,t.longitudeE7[i]/1e7,7);if(!c.has(k))c.set(k,c.size);o[i]=c.get(k);}console.log("cells",c.size);fs.writeFileSync("eof/cell7.bin",Buffer.from(o.buffer));
