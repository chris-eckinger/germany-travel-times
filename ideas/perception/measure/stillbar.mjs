// How long does the bar stand still while a list is worked out?  PORT=... node stillbar.mjs 49 laptop
import { createRequire } from "module"; const pw=createRequire(import.meta.url)("playwright");
const n=+process.argv[2],phone=process.argv[3]==="phone",[w,h]=phone?[390,844]:[1200,800];
const b=await pw.chromium.launch({args:["--host-resolver-rules=MAP photon.komoot.io 127.0.0.1:9"]});
const spots=[];for(let i=0;i<49;i++)spots.push([47.9+(i*0.618034%1)*6.2,7.4+(i*0.7548777%1)*6.4]);
const p=await(await b.newContext({viewport:{width:w,height:h},isMobile:phone,hasTouch:phone})).newPage();p.on("pageerror",e=>console.log("ERROR",e.message));
await p.goto(`http://localhost:${process.env.PORT}/trial/`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000});
await p.evaluate(()=>germanyTravelTimes.map.jumpTo({center:[10.4,51.2],zoom:5.4}));await p.waitForTimeout(1500);
await p.evaluate(async l=>{const g=germanyTravelTimes,r=g.regionMap;await r.tiles.bring(l);globalThis.log=[];const t0=performance.now();globalThis.timer=setInterval(()=>{const c=document.getElementById("progressBar").classList;log.push([(performance.now()-t0)/1000,c.contains("busy")?(c.contains("unknown")?"moving":document.getElementById("progressFill").style.width):"off"]);},100);g.state.places=l.map(([a,o],i)=>{const tile=r.tiles.at(a,o);return tile<0||tile===undefined?null:{identifierText:r.tiles.idText(tile),tile,name:"P"+i,weight:1};}).filter(Boolean);[...document.querySelectorAll("button")].find(x=>x.textContent.includes("→ to the places")).click();},spots.slice(0,n));
await p.waitForTimeout(600);await p.waitForFunction(()=>document.body.dataset.busy==="no",null,{timeout:500000,polling:200});
const l=await p.evaluate(()=>{clearInterval(timer);return log;}),runs=[];for(const [t,s] of l){if(!runs.length||runs.at(-1)[0]!==s)runs.push([s,t,t]);runs.at(-1)[2]=t;}
const still=runs.filter(([s])=>/%/.test(s)).map(([s,a,z])=>[z-a,s,a]).sort((x,y)=>y[0]-x[0]);
console.log(`${n} ${process.argv[3]}: done ${l.at(-1)[0].toFixed(1)} s; moving ${runs.filter(r=>r[0]==="moving").map(r=>r[1].toFixed(1)+"-"+r[2].toFixed(1)).join(", ")}; longest standing still: ${still.slice(0,3).map(([d,s,a])=>d.toFixed(1)+" s at "+s+" (from "+a.toFixed(1)+")").join("; ")}`);await b.close();
