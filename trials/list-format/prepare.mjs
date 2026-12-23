// Prepares the measurements from the site's own files: the timetables, footpaths and mixed tiles without compression, the
// places of the lists, and the stations as tiles of their own (0 seconds from the station).
// Usage, from the repository folder: node trials/list-format/prepare.mjs OUTPUT_FOLDER   (writes OUTPUT_FOLDER/raw)
import fs from "node:fs"; import zlib from "node:zlib"; import path from "node:path"; import {createRequire} from "node:module";
const R=process.cwd()+"/", S=path.resolve(process.argv[2])+"/raw/"; fs.mkdirSync(S,{recursive:true});
const h3=createRequire(import.meta.url)(R+"docs/vendor/"+fs.readdirSync(R+"docs/vendor").find(n=>/h3.*js$/.test(n)));
const {listKeyOf}=await import(R+"web/storage.js").catch(e=>({}));
const M=JSON.parse(fs.readFileSync(R+"docs/manifest.json"));
const T={"1,0":Uint8Array,"2,0":Uint16Array,"4,0":Uint32Array,"4,1":Int32Array};
function read(f){const b=fs.readFileSync(R+"docs/"+f),v=new DataView(b.buffer,b.byteOffset,b.byteLength),out={},n=v.getUint32(12,true),comp=v.getUint32(16,true);
 for(let e=0;e<n;e++){const a=64+40*e,name=b.subarray(a,a+24).toString("latin1").replace(/\0+$/,""),eb=b[a+24],c=v.getUint32(a+28,true),o=v.getUint32(a+32,true),sb=v.getUint32(a+36,true);
  let d=b.subarray(o,o+sb); if(comp)d=zlib.inflateSync(d); const u=new Uint8Array(d.length);u.set(d); out[name]={dir:b.subarray(a,a+40),eb,c,u};} return {head:b.subarray(0,64),out};}
function write(name,head,out){const e=Object.values(out);let o=64+40*e.length;o=(o+7)&~7;const h=Buffer.alloc(o);head.copy(h);h.writeUInt32LE(o,8);h.writeUInt32LE(e.length,12);h.writeUInt32LE(0,16);h.writeUInt32LE(64+40*e.length,8);const parts=[h];
 e.forEach((s,i)=>{const a=64+40*i;s.dir.copy(h,a);h.writeUInt32LE(s.c,a+28);h.writeUInt32LE(o,a+32);h.writeUInt32LE(s.u.length,a+36);parts.push(Buffer.from(s.u));const p=(8-s.u.length%8)%8;parts.push(Buffer.alloc(p));o+=s.u.length+p;});fs.writeFileSync(S+name,Buffer.concat(parts));}
for(const [n,f] of [["stations",M.stations.file.file],["footpaths",M.footpaths.file.file],...Object.entries(M.days).map(([k,d])=>[k,d.file.file])]){const {head,out}=read(f);write(n+".raw",head,out);}
// mixed tiles
const arr=(s,A)=>new A(s.u.buffer,0,s.c);
function group(files){const g={high:[],low:[],lat:[],lon:[],pop:[],st:[],se:[]};let last;for(const f of files){const r=read(f);last=r;const o=r.out,off=arr(o.access_offsets,Uint32Array),st=arr(o.access_stations,Int32Array),se=arr(o.access_seconds,Uint16Array),hi=arr(o.h3_high,Uint32Array),lo=arr(o.h3_low,Uint32Array),la=arr(o.latitude_e7,Int32Array),ln=arr(o.longitude_e7,Int32Array);
 for(let i=0;i<hi.length;i++){g.high.push(hi[i]);g.low.push(lo[i]);g.lat.push(la[i]);g.lon.push(ln[i]);g.st.push(st.subarray(off[i],off[i+1]));g.se.push(se.subarray(off[i],off[i+1]));}}g.last=last;return g;}
const today=group(M.tiles.parts.map(p=>p.file.file)),split=group(M.finer_tiles.groups.split.parts.map(p=>p.file.file));
const parents=new Set();for(let c=0;c<split.high.length;c+=7)parents.add(h3.cellToParent(split.high[c].toString(16)+split.low[c].toString(16).padStart(8,"0"),8));
const pos=(h,l)=>(h&0xFFFFF)*16384+(l>>>18),all=[];
for(let i=0;i<split.high.length;i++)all.push([pos(split.high[i],split.low[i]),split,i]);
for(let i=0;i<today.high.length;i++)if(!parents.has(today.high[i].toString(16)+today.low[i].toString(16).padStart(8,"0")))all.push([pos(today.high[i],today.low[i]),today,i]);
all.sort((a,b)=>a[0]-b[0]);const N=all.length;let E=0;for(const [,g,i] of all)E+=g.st[i].length;
const hi=new Uint32Array(N),lo=new Uint32Array(N),la=new Int32Array(N),ln=new Int32Array(N),of=new Int32Array(N+1),st=new Int32Array(E),se=new Uint16Array(E);let at=0;const idx=new Map();
all.forEach(([,g,i],t)=>{hi[t]=g.high[i];lo[t]=g.low[i];la[t]=g.lat[i];ln[t]=g.lon[i];of[t]=at;st.set(g.st[i],at);se.set(g.se[i],at);at+=g.st[i].length;idx.set(hi[t].toString(16)+lo[t].toString(16).padStart(8,"0"),t);});of[N]=at;
const o=today.last.out,w=(n,a)=>({dir:o[n].dir,eb:0,c:a.length,u:new Uint8Array(a.buffer)});
write("tiles.raw",today.last.head,{h3_high:w("h3_high",hi),h3_low:w("h3_low",lo),latitude_e7:w("latitude_e7",la),longitude_e7:w("longitude_e7",ln),access_offsets:w("access_offsets",of),access_stations:w("access_stations",st),access_seconds:w("access_seconds",se)});
const L=JSON.parse(fs.readFileSync(R+"docs/lists.json")).lists.map(l=>{const m=new Map();for(const p of l.places){const f=h3.latLngToCell(p.latitude,p.longitude,9),id=idx.has(f)?f:h3.latLngToCell(p.latitude,p.longitude,8);m.set(id,(m.get(id)||0)+(p.weight??1));}
 const pl=[...m].map(([identifierText,weight])=>({identifierText,weight,tile:idx.get(identifierText)}));return{name:l.name,key:listKeyOf?listKeyOf(pl):"",places:pl};});
fs.writeFileSync(S+"lists.json",JSON.stringify(L));
const u=[...new Set(L.flatMap(l=>l.places.map(p=>p.tile)))];fs.writeFileSync(S+"places.txt",u.join(","));
console.log(N,E,u.length,L.map(l=>[l.name,l.key,l.places.length,l.places.reduce((a,p)=>a+p.weight,0)]));
{ // the stations as tiles
const b=fs.readFileSync(S+"tiles.raw"),v=new DataView(b.buffer,b.byteOffset,b.byteLength);
const get=(n)=>{for(let e=0;e<v.getUint32(12,true);e++){const a=64+40*e;if(b.subarray(a,a+24).toString("latin1").replace(/\0+$/,"")===n)return [a,v.getUint32(a+28,true),v.getUint32(a+32,true)];}};
const [as,c,o]=get("access_stations");const st=new Int32Array(b.buffer.slice(b.byteOffset+o,b.byteOffset+o+4*c));const used=[...new Set(st)].sort((x,y)=>x-y);const n=used.length;
fs.writeFileSync(S+"used_stations.i32",Buffer.from(Int32Array.from(used).buffer));
const z=new Int32Array(n),of=new Int32Array(n+1).map((_,i)=>i),se=new Uint16Array(n);const streams=[["latitude_e7",z],["longitude_e7",z],["access_offsets",of],["access_stations",Int32Array.from(used)],["access_seconds",se]];
let at=64+40*5;at=(at+7)&~7;const h=Buffer.alloc(at);b.copy(h,0,0,64);h.writeUInt32LE(64+200,8);h.writeUInt32LE(5,12);h.writeUInt32LE(0,16);const parts=[h];
streams.forEach(([name,a],i)=>{const [d]=get(name);b.copy(h,64+40*i,d,d+40);h.writeUInt32LE(a.length,64+40*i+28);h.writeUInt32LE(at,64+40*i+32);h.writeUInt32LE(a.byteLength,64+40*i+36);const B=Buffer.from(a.buffer,0,a.byteLength),p=(8-B.length%8)%8;parts.push(B,Buffer.alloc(p));at+=B.length+p;});
fs.writeFileSync(S+"stations_as_tiles.raw",Buffer.concat(parts));console.log("stations used",n);
const P=fs.readFileSync(S+"places.txt","utf8").split(",").map(Number);
fs.writeFileSync(S+"lists.txt",L.map(l=>l.key+" "+P.map(p=>(l.places.find(q=>q.tile===p)||{weight:0}).weight).join(" ")).join("\n")+"\n");
console.log("tiles and stations together",N+n,"places",P.length);
}
