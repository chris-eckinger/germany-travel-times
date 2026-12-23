// for every tile of the page's index in the fitted regions: its number in the export (or -1), in the order region, class a b c, tile
import fs from "node:fs";import vm from "node:vm";import zlib from "node:zlib";
const m={exports:{}};vm.runInThisContext("(function(exports,module){"+fs.readFileSync("tn/docs/vendor/h3-js.umd.js","utf8")+"\n;return typeof h3!=='undefined'?h3:module.exports})")(m.exports,m);const h=m.exports.latLngToCell?m.exports:globalThis.h3;
const dir="tn/docs/trial/regions/",index=JSON.parse(fs.readFileSync(dir+"index.json")),about=JSON.parse(fs.readFileSync("patterns32/about.json")),b=fs.readFileSync(dir+"shapes.bin"),n=b.readUInt32LE(12),s=new Map();
for(let e=0;e<n;e++){const at=64+40*e;s.set(b.toString("latin1",at,at+24).replace(/\0.*$/,""),zlib.inflateSync(b.subarray(b.readUInt32LE(at+32),b.readUInt32LE(at+32)+b.readUInt32LE(at+36))));}
const tb=fs.readFileSync("all/tiles.bin"),N=4395813,arr=o=>new Int32Array(tb.buffer.slice(tb.byteOffset+o,tb.byteOffset+o+4*N)),la=arr(264),lo=arr(17583520),of=new Map();for(let i=0;i<N;i++)of.set(h.latLngToCell(la[i]/1e7,lo[i]/1e7,9),i);
const out=[],reg=[],pos=[],kinds={};let miss=0;for(const q of about.regions){const r=index.regions[q],y=s.get(String(q)),c=y.length/4,high=parseInt(r.cell.slice(0,7),16);let p=0;for(let t=0;t<c;t++){kinds[y[t]]=(kinds[y[t]]||0)+1;p+=y[c+t]|(y[2*c+t]<<8)|(y[3*c+t]<<16);
 const H=((high&0x000FFFF0)|0x08900000|(p>>>14))>>>0,L=(((p&0x3FFF)<<18)|0x3FFFF)>>>0,id=(H).toString(16)+L.toString(16).padStart(8,"0"),idOf0=H.toString(16)+((((p&0x3FF8)<<18)|0x3FFFF)>>>0).toString(16).padStart(8,'0'),o=of.get(id)??of.get(idOf0);if(o===undefined)miss++;out.push(o??-1);reg.push(q);pos.push(p);}}
console.log("tiles",out.length,"missing",miss,"kinds",kinds,"doubles",out.length-miss-new Set(out.filter(x=>x>=0)).size);
for(const [f,a] of [["off_tile.bin",out],["off_reg.bin",reg],["off_pos.bin",pos]])fs.writeFileSync(f,Buffer.from(Int32Array.from(a).buffer));
