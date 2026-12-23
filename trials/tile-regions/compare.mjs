// Unpacks all region files of the tiles prototype twice, as prototype/tileworker.js does and with middles.mjs and unpack_walks.c, compares and times both.
//     node --max-old-space-size=6000 trials/tile-regions/compare.mjs <folder written by prototype/build_regions.mjs>
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import vm from "node:vm"; import {facesOf,planeOf,middles} from "./middles.mjs"; const memory=new WebAssembly.Memory({initial:1024}),W=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(new URL("unpack_walks.wasm",import.meta.url))),{env:{memory}}).exports;const N={place:0,lists:0};let different=0,off=0,corner=0;
const dir=process.argv[2], V=new URL("../../docs/vendor/",import.meta.url).pathname; vm.runInThisContext(fs.readFileSync(V+fs.readdirSync(V).find(x=>/^h3.*js$/.test(x)),"utf8")); const h3=globalThis.h3;
const index=JSON.parse(fs.readFileSync(path.join(dir,"index.json")));
const cache=new Map(); const box=(f)=>{ if(!cache.has(f)){const b=fs.readFileSync(path.join(dir,f)),n=b.readUInt32LE(12),m={};for(let i=0;i<n;i++){const o=64+40*i;m[b.toString("latin1",o,o+24).replace(/\0.*/,"")]=b.subarray(b.readUInt32LE(o+32),b.readUInt32LE(o+32)+b.readUInt32LE(o+36));}cache.set(f,m);}return cache.get(f);};
const T={inflate:0,place:0,lists:0}; let tiles=0, entries=0; const now=()=>performance.now();
const highOf=(sh,p,r)=>((sh&0x000FFFF0)|0x08000000|(r<<20)|(p>>>14))>>>0, lowOf=(p,r)=>(((p&0x3FFF)<<18)|0x3FFFF|(r<9?7<<18:0)|(r<8?7<<21:0))>>>0;
const mid=(sh,p,r)=>{const[a,b]=h3.cellToLatLng([lowOf(p,r),highOf(sh,p,r)]);return[Math.round(a*1e7),Math.round(b*1e7)];};
const bytes_={};
for(let round=0;round<3;round++){ T.inflate=T.place=T.lists=N.place=N.lists=0;different=off=corner=0;const faces=facesOf(h3);tiles=entries=0;
for(const [r,R] of index.regions.entries()){ if(!R.tiles)continue;
 const s=zlib.inflateSync(box("shapes.bin")[r]),n=s.length/4,pos=new Uint32Array(n),num={a:[],b:[],c:[]};let p=0,l7=-1,l8=-1;for(let t=0;t<n;t++){p+=s[n+t]|s[2*n+t]<<8|s[3*n+t]<<16;pos[t]=p;const x=p>>>6,y=p>>>3;(x!==l7?num.a:y!==l8?num.b:num.c).push(t);l7=x;l8=y;}
 const high=parseInt(R.cell.slice(0,7),16);
 let q0=performance.now();const plane3=planeOf(h3,faces,(p)=>[lowOf(p,9),highOf(high,p,9)]),pent=!plane3;if(pent)corner++;N.place+=performance.now()-q0;
 for(const name of ["a","b","c"]){ if(!R[name])continue; const z=box(R[name])[name==="a"?r:"block"]; let t0=now(); const bytes=new Uint8Array(zlib.inflateSync(z)); T.inflate+=now()-t0;
  const number=(at)=>bytes[at]|bytes[at+3]<<8|bytes[at+6]<<16|bytes[at+9]<<24,count=number(0),entryCount=number(1),addedCount=number(2),numbers=Uint32Array.from(num[name]);let at=12;const plane=(l)=>{const q=at;at+=l;return q;};
  const residents=plane(3*count),counts=plane(count),codes=plane(entryCount),added=plane(3*addedCount),walks=plane(3*entryCount);
  t0=now(); const la=new Int32Array(count),lo=new Int32Array(count);for(let t=0;t<count;t++)[la[t],lo[t]]=mid(high,pos[numbers[t]],s[numbers[t]]&1?9:8); if(name!=="c")for(let t=0;t<count;t++)mid(high,pos[numbers[t]],8); if(name==="a")for(let t=0;t<count;t++)mid(high,pos[numbers[t]],7); T.place+=now()-t0;
  t0=now(); const needs=R.needs,starts=[];let before=0;for(const q of needs){starts.push(index.regions[q].firstStation-before);before+=index.regions[q].stations;}const ends=needs.map(q=>index.regions[q].firstStation+index.regions[q].stations),localOf=(st)=>{let q=0;while(st>=ends[q])q++;return st-starts[q];};
  const recent=new Int32Array(256),stations=new Int32Array(entryCount),seconds=new Int32Array(entryCount),offsets=new Int32Array(count+1);let rc=0,na=0,last=0;
  for(let t=0,e=0;t<count;t++){let walk=0;for(const end=e+bytes[counts+t];e<end;e++){const code=bytes[codes+e];let local;
   if(code===255){const step=bytes[added+na]|bytes[added+addedCount+na]<<8|bytes[added+2*addedCount+na]<<16;na++;last+=(step>>>1)^-(step&1);local=localOf(last);if(rc<250)rc++;for(let b=rc-1;b>0;b--)recent[b]=recent[b-1];}else{local=recent[code];for(let b=code;b>0;b--)recent[b]=recent[b-1];}
   recent[0]=local;stations[e]=local;const step=bytes[walks+e]|bytes[walks+entryCount+e]<<8|bytes[walks+2*entryCount+e]<<16;walk+=(step>>>1)^-(step&1);seconds[e]=walk;}offsets[t+1]=e;}
  T.lists+=now()-t0;
  { t0=now(); const A=new Int32Array(count),B=new Int32Array(count),own=new Uint32Array(count),go=(r,A,B)=>{ if(pent){for(let t=0;t<count;t++)[A[t],B[t]]=mid(high,pos[numbers[t]],r||(s[numbers[t]]&1?9:8));return;} for(let t=0;t<count;t++){const p=pos[numbers[t]];own[t]=r===7?p&~63:r===8||!(s[numbers[t]]&1)?p&~7:p;}middles(plane3,own,A,B);};
   go(0,A,B); if(name!=="c")go(8,new Int32Array(count),new Int32Array(count)); if(name==="a")go(7,new Int32Array(count),new Int32Array(count)); N.place+=now()-t0;
   for(let t=0;t<count;t++){const d=Math.max(Math.abs(A[t]-la[t]),Math.abs(B[t]-lo[t]));if(d){off++;if(d>1)throw new Error("place "+r+" "+d);}}
   t0=now(); const P=65536,need=needs.length,at1=P+(bytes.length+7&~7),at2=at1+4*need,at3=at2+4*need,at4=at3+4*(count+1),at5=at4+4*entryCount,end=at5+4*entryCount; if(end>memory.buffer.byteLength)memory.grow(Math.ceil((end-memory.buffer.byteLength)/65536));
   new Uint8Array(memory.buffer,P,bytes.length).set(bytes);new Int32Array(memory.buffer,at1,need).set(ends);new Int32Array(memory.buffer,at2,need).set(starts);
   if(W.unpack_walks(P,bytes.length,need,at1,at2,at3,at4,at5)!==count)throw new Error("block "+r);const O=new Int32Array(memory.buffer,at3,count+1).slice(),X=new Int32Array(memory.buffer,at4,entryCount).slice(),Y=new Int32Array(memory.buffer,at5,entryCount).slice(); N.lists+=now()-t0;
   for(let e=0;e<entryCount;e++)if(X[e]!==stations[e]||Y[e]!==seconds[e])different++; for(let t=0;t<=count;t++)if(O[t]!==offsets[t])different++; }
tiles+=count;entries+=entryCount;
 }}
 console.log("round",round,tiles,"tiles",entries,"entries; ms:",Object.fromEntries(Object.entries(T).map(([k,v])=>[k,Math.round(v)])),'new',Object.fromEntries(Object.entries(N).map(([k,v])=>[k,Math.round(v)])),'lists different',different,'places off by 1 cm',off,'regions at a corner',corner);}
