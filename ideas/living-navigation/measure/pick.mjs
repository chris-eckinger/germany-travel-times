// picks columns (middle tile of every resolution-7 cell), anchors candidates (best served tile of every res-5 cell), test places
import fs from "node:fs"; import vm from "node:vm";
const site=process.argv[2], inp=process.argv[3], out=process.argv[4];
const m={exports:{}}; const h3=vm.runInThisContext("(function(exports,module){"+fs.readFileSync(site+"/vendor/h3-js.umd.js","utf8")+"\n;return module.exports})")(m.exports,m)||m.exports; const H=m.exports.latLngToCell?m.exports:h3;
function rd(f){const b=fs.readFileSync(f),s={};for(let a=64;a<64+40*b.readUInt32LE(12);a+=40){const z=b[a+24],c=b.readUInt32LE(a+28),o=b.readUInt32LE(a+32);const ab=b.buffer.slice(b.byteOffset+o,b.byteOffset+o+z*c);s[b.toString("latin1",a,a+24).replace(/\0.*/,"")]=z===4?new Int32Array(ab):z===2?new Uint16Array(ab):new Uint8Array(ab);}return s;}
const t=rd(inp+"/tiles.bin"), d=rd(inp+"/weekday.bin"), n=t.latitude_e7.length;
const dep=new Float64Array(400000); d.hop_arrival_station.forEach(s=>dep[s]++);
const best7=new Map(), best5=new Map(), res=[];
for(let i=0;i<n;i++){const la=t.latitude_e7[i]/1e7, lo=t.longitude_e7[i]/1e7; const c7=H.latLngToCell(la,lo,7);
 const [a,b]=H.cellToLatLng(c7); const q=(la-a)**2+((lo-b)*0.63)**2; const x=best7.get(c7); if(!x||q<x[1])best7.set(c7,[i,q]);
 const c5=H.cellToParent(c7,5); let s=0; for(let e=t.access_offsets[i];e<t.access_offsets[i+1];e++) s=Math.max(s,dep[t.access_stations[e]]*Math.exp(-t.access_seconds[e]/300)); const y=best5.get(c5); if(!y||s>y[1])best5.set(c5,[i,s]);}
const cols=[...best7.values()].map(x=>x[0]).sort((a,b)=>a-b), anch=[...best5.values()].sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
let seed=99; const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648; const test=[]; 
for(let i=0;i<240;i++)test.push(Math.floor(rnd()*n));   // tiles are fine where people live, so this leans to where people live
const w=(f,a)=>fs.writeFileSync(out+"/"+f,Buffer.from(Int32Array.from(a).buffer)); w("cols.i32",cols);w("src.i32",[...test,...anch,...cols.filter((_, i)=>i%0===1)]);
fs.writeFileSync(out+"/meta.json",JSON.stringify({test:test.length,anchors:anch.length,cols:cols.length}));
const co=[],cl=[];for(const c of cols){co.push(t.latitude_e7[c]);cl.push(t.longitude_e7[c]);} w("collat.i32",co);w("collon.i32",cl);
w("srclat.i32",[...test,...anch].map(i=>t.latitude_e7[i]));w("srclon.i32",[...test,...anch].map(i=>t.longitude_e7[i]));
console.log(test.length,anch.length,cols.length);
