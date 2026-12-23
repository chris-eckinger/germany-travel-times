import fs from "node:fs";import vm from "node:vm";
const m={exports:{}};vm.runInThisContext("(function(exports,module){"+fs.readFileSync("site/docs/vendor/h3-js.umd.js","utf8")+"\n;return typeof h3!=='undefined'?h3:module.exports})")(m.exports,m);const h=m.exports.latLngToCell?m.exports:globalThis.h3;
const b=fs.readFileSync("all/tiles.bin"),n=4395813,la=new Int32Array(b.buffer.slice(b.byteOffset+264,b.byteOffset+264+4*n)),lo=new Int32Array(b.buffer.slice(b.byteOffset+17583520,b.byteOffset+17583520+4*n));
const c=new Map(),o=new Int32Array(n);for(let i=0;i<n;i++){const k=h.latLngToCell(la[i]/1e7,lo[i]/1e7,7);if(!c.has(k))c.set(k,c.size);o[i]=c.get(k);}console.log("cells",c.size);fs.writeFileSync("eofeu/cell7.bin",Buffer.from(o.buffer));
