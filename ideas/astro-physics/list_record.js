// Idea 52: size of what the page keeps per place of a long list. This is only the second half: put it behind the text of regionhelper.js
// in the way first_level.py does it (that program writes the first half), then: P=<page folder> EXTRA=<JSON file with station numbers> node file.mjs 0 250000 1 1 <1 from, 0 to> out
const r=JSON.parse(fs.readFileSync(P+"/regions.json")), un=async f=>new Uint8Array(await new Response(new Blob([await fetchDataFile(f)]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
const [,,FROM,HOME,PLACES,STEP,WAY,OUT]=process.argv, from=+FROM,home=+HOME, way=+WAY, reg=await un(r.partOfStation), num=new Int32Array(reg.length), cnt=new Int32Array(r.regions.length);
for(let s=0;s<reg.length;s++)num[s]=cnt[reg[s]]++;
await jobs.start({engineFile:r.engine,changeRows:r.rows,usualSpeed:0});
let seed=7; const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648, MOST=70000;
const partOf=n=>({file:r.regions[n].file,days:[0,0,0],ticket:0,isShared:false,mostEntries:MOST}), sharedPart={file:r.shared.all,days:[0,0,0],ticket:0,isShared:true,mostEntries:MOST};
const stopsAsTiles=list=>({count:list.length,latitudeE7:new Int32Array(list.length),longitudeE7:new Int32Array(list.length),isAbroad:new Uint8Array(list.length),offsets:Uint32Array.from({length:list.length+1},(x,i)=>i),stations:Int32Array.from(list),seconds:new Int32Array(list.length)});
const W=h=>h<6||h>19?0:h<10||h>15?.1:1/30;      // Overall: 2 x morning, 1 x day, 2 x evening, waiting included
const hours=m=>{const n=m.length/24,o=new Uint16Array(14*n);for(let i=0;i<n;i++)for(let h=0;h<14;h++)o[14*i+h]=Math.min(1440,m[24*i+h+6]);return o;};
const mean=m=>{const n=m.length/24,o=new Float32Array(n);for(let i=0;i<n;i++){let q=0;for(let h=6;h<20;h++)q+=Math.min(1440,m[24*i+h])*W(h);o[i]=q;}return o;};
const judge=[from];
const places=[],byReg=new Map(); while(places.length<+PLACES)places.push(from+Math.floor(rnd()*(home-from)));
if(process.env.EXTRA)places.push(...JSON.parse(fs.readFileSync(process.env.EXTRA)));const given=places.map(()=>null), after=places.map(()=>null), t={sur:0,sh:0,reg:0};
const need=[...new Set(judge.map(s=>reg[s]))];
const placesIn=new Map();places.forEach((s,i)=>{if(!placesIn.has(reg[s]))placesIn.set(reg[s],[]);placesIn.get(reg[s]).push(i);});
let tl=0,ts=0;for(const [n,list] of placesIn){let a0=performance.now();await load(partOf(n));tl+=performance.now()-a0;for(const i of list){a0=performance.now();const a=await jobs.surroundings({part:partOf(n),direction:way,access:{stations:Int32Array.of(num[places[i]]),seconds:Int32Array.of(0)},tiles:null});given[i]=a.values;ts+=performance.now()-a0;}}
const sh=await load(sharedPart), all=stopsAsTiles(Array.from({length:sh.stationCount},(x,i)=>i)), near=new Uint16Array(14*places.length*sh.stationCount);
for(let i=0;i<places.length;i++){const t0=performance.now();const a=await jobs.shared({part:sharedPart,direction:way,given:[given[i]],regionsOfPairs:r.pairs});t.sh+=performance.now()-t0;after[i]=a.ofRegion;near.set(hours(evaluate(sh.room,all,{latitudeE7:0,longitudeE7:0,isAbroad:0,gaps:null})),14*i*sh.stationCount);}

import zlib from "zlib"; let raw=0,def=0,entries=0,regs=0; const sizes=[],t1=performance.now();
const flat=(x,o)=>{ if(x==null)return; if(ArrayBuffer.isView(x)){o.push(x);return;} if(Array.isArray(x)){x.forEach(y=>flat(y,o));return;} if(x instanceof Map){for(const y of x.values())flat(y,o);return;} if(typeof x==="object")for(const y of Object.values(x))flat(y,o);};
if(process.env.SHOW){const [k,v]=[...after[0]][0];console.log("one region",k,JSON.stringify(v,(q,w)=>ArrayBuffer.isView(w)?w.constructor.name+"["+w.length+"] "+Array.from(w.slice(0,9)):w).slice(0,900));}
for(let i=0;i<places.length;i++){const o=[];let one=0,oner=0;for(const [reg2,v] of after[i]){const parts=[];flat(v,parts);regs++;for(const p of parts){oner+=p.byteLength;let b;
  if(p instanceof Float64Array||p instanceof Float32Array)b=Buffer.from(p.buffer,p.byteOffset,p.byteLength);
  else {const n=p.length,q=Buffer.alloc(4*n);let last=0;for(let k=0;k<n;k++){const d=p[k]-last;last=p[k];const z=((d<<1)^(d>>31))>>>0;q[k]=z&255;q[n+k]=z>>>8&255;q[2*n+k]=z>>>16&255;q[3*n+k]=z>>>24;}b=q;}
  o.push(b);}}
 one=zlib.deflateSync(Buffer.concat(o),{level:6}).length;sizes.push(one);raw+=oner;def+=one;}
sizes.sort((a,b)=>a-b);console.log("places",places.length,"regions each",(regs/places.length).toFixed(0),"raw KB each",(raw/places.length/1024).toFixed(0),"packed KB each",(def/places.length/1024).toFixed(0),"range",sizes[0],sizes.at(-1),"all MB",(def/1e6).toFixed(2),"packing ms each",((performance.now()-t1)/places.length).toFixed(0),"shared ms each",(t.sh/places.length).toFixed(0));

// only the arrivals: keys and moments are the same for every place and lie in the shared file; sorted by key and moment, value = travel time, difference to the one before
let best=0,unB=0,vals=0;const ta=performance.now();const bufs=[];
for(let i=0;i<places.length;i++){const o=[];for(const v of after[i].values()){const n=v.keys.length;vals+=n;const id=Uint32Array.from({length:n},(x,k)=>k).sort((a,b)=>Math.floor(v.keys[a]/2**22)-Math.floor(v.keys[b]/2**22)||v.moments[a]-v.moments[b]);const q=Buffer.alloc(3*n);let last=0;
 id.forEach((k,j)=>{const x=Math.abs(v.arrivals[k]-v.moments[k]),d=x-last;last=x;const z=((d<<1)^(d>>31))>>>0;q[j]=z&255;q[n+j]=z>>>8&255;q[2*n+j]=z>>>16&255;});o.push(q);}
 const b=zlib.deflateSync(Buffer.concat(o),{level:6});best+=b.length;bufs.push(b);}
const tu=performance.now();for(const b of bufs)unB+=zlib.inflateSync(b).length;
console.log("values per place",(vals/places.length).toFixed(0),"arrivals only: KB each",(best/places.length/1024).toFixed(0),"all MB",(best/1e6).toFixed(2),"unpack ms all",(performance.now()-tu).toFixed(0),"| own region: load ms all",tl.toFixed(0),"regions",placesIn.size,"search ms each",(ts/places.length).toFixed(0));
// how much of keys and moments is the same: moment = clock of the key plus whole days; rows (key, moment) of a region over all places
let wrong=0,rows2=0,identical=0,pairs2=0,union=0,dense=0;const byR=new Map();
for(const m of after)for(const [n,v] of m){if(!byR.has(n))byR.set(n,[]);byR.get(n).push(v);for(let k=0;k<v.keys.length;k+=7){rows2++;if(((Math.abs(v.moments[k])-v.keys[k]%2**20)%86400)!==0)wrong++;}}
for(const [n,l] of byR){const u=new Set();for(const v of l){pairs2++;for(let k=0;k<v.keys.length;k++)u.add(v.keys[k]*4+Math.floor((Math.abs(v.moments[k])-v.keys[k]%2**20)/86400)+1);if(v.keys.length===l[0].keys.length&&v.keys.every((x,k)=>x===l[0].keys[k])&&v.moments.every((x,k)=>x===l[0].moments[k]))identical++;}union+=u.size;dense+=u.size*l.length;}
console.log("clock wrong",wrong,"of",rows2,"| identical lists",identical,"of",pairs2,"| rows in union",union,"-> MB with one common list:",((union*12+dense*4)/1e6).toFixed(1),"against",(vals*16/1e6).toFixed(1));
