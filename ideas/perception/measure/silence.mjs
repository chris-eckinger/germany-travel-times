// One place, first visit: how long does nothing on the page change while it calculates?  PORT=... node silence.mjs phone|laptop
import { createRequire } from "module"; const pw=createRequire(import.meta.url)("playwright");
const phone=process.argv[2]==="phone",[w,h]=phone?[390,844]:[1200,800],b=await pw.chromium.launch({args:["--host-resolver-rules=MAP photon.komoot.io 127.0.0.1:9"]});
for(const [name,at] of [["Frankfurt",[50.107,8.663]],["Rostock",[54.078,12.131]]]){
const c=await b.newContext({viewport:{width:w,height:h},isMobile:phone,hasTouch:phone}),p=await c.newPage();p.on("pageerror",e=>console.log("ERROR",e.message));
await p.goto(`http://localhost:${process.env.PORT}/trial/`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:120000});
await p.evaluate(async([name,at])=>{const g=germanyTravelTimes,r=g.regionMap;await r.tiles.bring([at]);globalThis.log=[];const t0=performance.now(),cl=document.getElementById("progressBar").classList;
 globalThis.timer=setInterval(()=>{let tiles=0,mark="";const view=new Set(r.chunksInView().map(String));for(const [region,held] of r.chunks)for(const k of ["a","b","c"]){const y=held[k];if(!y||!y.colours||!view.has(region+","+k))continue;tiles++;
   if(y.colours!==y.seenColours){y.seenColours=y.colours;const f=y.colours;let s=0;for(let i=0;i<f.length;i+=7)s=(s*31+(+f[i]||0))|0;y.seenMark=s;}mark+=y.seenMark;}
  log.push([(performance.now()-t0)/1000,cl.contains("busy")?(cl.contains("unknown")?"moving":document.getElementById("progressFill").style.width):"off",document.getElementById("statusLine").textContent,tiles,mark,view.size]);},100);
 const tile=r.tiles.at(...at);g.state.places=[{identifierText:r.tiles.idText(tile),tile,name,weight:1}];[...document.querySelectorAll("button")].find(x=>x.textContent.includes("→ to the places")).click();},[name,at]);
await p.waitForTimeout(500);await p.waitForFunction(()=>document.body.dataset.busy==="no",null,{timeout:300000});
const l=await p.evaluate(()=>{clearInterval(timer);return log;}),span=(f)=>{let best=[0,0],start=l[0];for(const x of l){if(f(x)!==f(start)||x[1]==="moving"&&f.length===1&&f.bar)start=x;if(x[0]-start[0]>best[0])best=[x[0]-start[0],start[0]];}return best.map(v=>v.toFixed(1)).join(" s from ");};
const end=l.at(-1)[0];console.log("  share of the parts in view that have colours, at 10, 20 ... 90% of the time: "+[1,2,3,4,5,6,7,8,9].map(k=>{const x=l.find(x=>x[0]>=k*end/10);return Math.round(100*x[3]/x[5]);}).join(" "));
const bar=(x)=>x[1];bar.bar=true;const all=(x)=>x[1]+x[2]+x[4];all.bar=true;
console.log(`${name} ${process.argv[2]}: done ${l.at(-1)[0].toFixed(1)} s | bar still ${span(bar)} | nothing at all changes ${span(all)} | map alone ${span((x)=>x[4])} | first colours ${(l.find(x=>x[3])||[0])[0].toFixed(1)} | parts of the map coloured ${[...new Set(l.map(x=>x[3]))].join(",").slice(0,120)}`);await c.close();}
await b.close();
