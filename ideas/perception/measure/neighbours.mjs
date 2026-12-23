import { createRequire } from "module"; const pw=createRequire("/opt/x.js")("playwright");
const b=await pw.chromium.launch({args:["--host-resolver-rules=MAP tiles.openfreemap.org 127.0.0.1:9, MAP photon.komoot.io 127.0.0.1:9"]});
for(const [name,a,o,clat,clng] of [["Frankfurt",50.107,8.663,50.11,8.68],["Goettingen",51.5367,9.9266,51.53,9.93]]){
const p=await (await b.newContext({viewport:{width:1366,height:900}})).newPage(); p.on("pageerror",e=>console.log("ERR",e.message)); await p.goto("http://localhost:" + (process.env.PORT || 8561) + "/trial/"); await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:90000});
await p.evaluate(async([name,a,o,clat,clng])=>{const g=germanyTravelTimes,r=g.regionMap;g.map.jumpTo({center:[clng,clat],zoom:10});await r.tiles.bring([[a,o]]);const tile=r.tiles.at(a,o);g.state.places=[{identifierText:r.tiles.idText(tile),tile,name,weight:1}];[...document.querySelectorAll("button")].find(x=>x.textContent.includes("→ to the places")).click();},[name,a,o,clat,clng]);
const done=()=>p.waitForFunction(()=>{const r=germanyTravelTimes.regionMap,d=r.drawn();return r.isComplete()&&d.count>0&&d.coloured===d.count},null,{timeout:90000});
const read=()=>p.evaluate(([clat,clng])=>{const g=germanyTravelTimes,T=g.regionMap.tiles,o={};for(let i=-140;i<=140;i++)for(let j=-140;j<=140;j++){const t=T.at(clat+i*.0016,clng+j*.0025);if(t>=0){const v=g.valueOfTile(t);if(typeof v==="number"&&v===v)o[i+","+j]=[T.idText(t),v];}}return o;},[clat,clng]);
await p.waitForTimeout(800);await done();await p.waitForTimeout(500);const A=await read();
await p.evaluate(()=>[...document.querySelectorAll("button")].find(x=>x.textContent.trim()==="Friday").click());await p.waitForTimeout(1500);await done();await p.waitForTimeout(500);const F=await read();
const q=(d,x)=>{d.sort((a,b)=>a-b);return d.length?d[Math.floor(x*(d.length-1))].toFixed(1):"-"};
const val={},fri={};for(const k in A)val[A[k][0]]=A[k][1];for(const k in F)fri[F[k][0]]=F[k][1];
const pairs=new Map();for(const k in A){const [i,j]=k.split(",").map(Number);for(const [di,dj] of [[1,0],[0,1]]){const n=A[(i+di)+","+(j+dj)];if(n&&n[0]!==A[k][0]){const id=[n[0],A[k][0]].sort().join();if(!pairs.has(id))pairs.set(id,[A[k][1],n[1]]);}}}
console.log(name,"tiles",Object.keys(val).length,"pairs",pairs.size);
for(const [lo,hi] of [[0,30],[30,60],[60,120],[120,300]]){const n=[...pairs.values()].filter(([x])=>x>=lo&&x<hi).map(([x,y])=>Math.abs(x-y)),f=Object.keys(val).filter(k=>val[k]>=lo&&val[k]<hi&&k in fri).map(k=>Math.abs(val[k]-fri[k]));
console.log(`${lo}-${hi} min | neighbours n=${n.length} median ${q(n,.5)} p80 ${q(n,.8)}, within 1 min ${(100*n.filter(x=>x<1).length/n.length).toFixed(0)}% | Fri vs Mon-Thu n=${f.length} median ${q(f,.5)} p80 ${q(f,.8)} p95 ${q(f,.95)}`);}
await p.close();}
await b.close();
