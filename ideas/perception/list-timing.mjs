// Times five places one after the other and together. Usage: node list-timing.mjs 0, 1 or 2 (Germany, Hessen, Frankfurt).
// Needs a local server on port 8131 with docs/, whose trial/page.js hands out globalThis.probe = { search (the search worker), asks (its search messages), first() (regions in view) }.
import pw from "playwright"; const b=await pw.chromium.launch(); const c=await b.newContext({viewport:{width:1366,height:768}}); const p=await c.newPage(); p.on("console",m=>{if(m.text().startsWith("T "))console.log(m.text())}); p.on("pageerror",e=>console.log("ERR",e.message)); const pick=+process.argv[2];
await p.goto("http://localhost:8131/trial/index.html?probe=1&places=51.3184,9.4896;51.3455,12.3821;53.553,10.006;48.784,9.182;50.943,6.959"); await p.waitForTimeout(5000);
console.log(JSON.stringify(await p.evaluate(async(pick)=>{const {search,asks}=probe;search.onmessage=null;let id=100;const wait=ms=>new Promise(r=>setTimeout(r,ms));const N=asks.length;
 const go=(msg,onProfile)=>new Promise(r=>{const n=id++;const h=({data})=>{if(data.identifier!==n)return;if(data.type==="profiles"){if(msg.places)search.postMessage({type:"taken",identifier:n});if(data.isFinal)onProfile(data)}if(data.type==="searched"){search.removeEventListener("message",h);r()}if(data.type==="failed"){console.log("T failed "+data.text);r(data.text)}};search.addEventListener("message",h);search.postMessage({...msg,identifier:n})});
 const out=[];
 for(const [name,lat,lon,zoom] of [["Germany",51.2,10.4,5.6],["Hessen",50.6,9.2,7.6],["Frankfurt",50.11,8.68,9.5]].slice(pick,pick+1)){prototypePage.map.jumpTo({center:[lon,lat],zoom});await wait(300);const first=probe.first(),row={view:name,searchRegionsInView:first.length};
  for(const rep of [0,1]){
   const measure=async(run)=>{const t0=performance.now();let got=0,view=0,one=0,sum=0;const per={};const need=first.length*N;const on=(k)=>(d)=>{const pl=d.place??k;if(first.includes(d.region)){let h=(d.region*31+pl*7+1)>>>0;for(const x of [d.counts,d.pairs])for(let i=0;i<x.length;i++)h=(Math.imul(h,31)+x[i])>>>0;sum=(sum+h)%4294967296;if((per[d.region]=(per[d.region]||0)+1)===N&&!one)one=performance.now()-t0}if(first.includes(d.region)&&++got===need)view=performance.now()-t0};await run(on);const all=performance.now()-t0;console.log("T","firstRegionAllPlaces",Math.round(one),"view",Math.round(view),"all",Math.round(all),"sum",sum,"got",got+"/"+need);await wait(300);return [Math.round(view),Math.round(all)]};
   const A=await measure(async on=>{for(let k=0;k<N;k++)await go({...asks[k],firstRegions:first},on(k))});
   const B=await measure(async on=>{for(let k=0;k<N;k++)await go({...asks[k],firstRegions:first,onlyRegions:true},on(k))});
   const C=await measure(async on=>{await go({type:"search",direction:"from",places:asks.map(a=>({stations:a.stations,seconds:a.seconds})),firstRegions:first},on(0))});
   (row.placeByPlace||=[]).push(A);(row.viewFirstEach||=[]).push(B);(row.together||=[]).push(C);}
  out.push(row);}
 return out;},pick),null,1).replace(/\n\s+/g," ")); await b.close();
