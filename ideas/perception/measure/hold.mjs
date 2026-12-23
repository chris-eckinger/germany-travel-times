import { createRequire } from "module"; const pw=createRequire("/opt/x.js")("playwright"); const port=process.env.PORT;
const b=await pw.chromium.launch({args:["--host-resolver-rules=MAP tiles.openfreemap.org 127.0.0.1:9, MAP photon.komoot.io 127.0.0.1:9"]});
const p=await (await b.newContext({viewport:{width:1366,height:900}})).newPage(); p.on("pageerror",e=>console.log("ERR",e.message));
await p.goto(`http://localhost:${port}/trial/`); await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:90000}); await p.waitForTimeout(3000);
const st=()=>p.evaluate(()=>{const s=germanyTravelTimes.state;return s.direction+" "+s.kindOfDay+" "+s.ticketMode+" on: "+[...document.querySelectorAll(".segments button.on")].filter(x=>x.offsetParent).map(x=>x.textContent.trim()+(x.getAttribute("aria-pressed")==="true"?"":"!")).join(", ");});
const box=(t)=>p.evaluate((t)=>{const r=[...document.querySelectorAll("button")].find(x=>x.offsetParent&&x.textContent.trim()===t).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];},t);
await p.evaluate(async()=>{const g=germanyTravelTimes,r=g.regionMap;g.map.jumpTo({center:[9.2,50.4],zoom:7.5});await r.tiles.bring([[50.107,8.663]]);const tile=r.tiles.at(50.107,8.663);g.state.places=[{identifierText:r.tiles.idText(tile),tile,name:"Frankfurt",weight:1}];});
let heard=0;const labels=["Saturday","Friday","Sunday"],keys=[];
await p.mouse.click(...await box("→ to the places"));
for(const t of labels){await p.waitForFunction(()=>!germanyTravelTimes.regionMap.isComplete(),null,{timeout:20000,polling:5}).catch(()=>{});const q=await box(t);await p.mouse.move(...q);await p.mouse.down();await p.waitForFunction(()=>{const r=germanyTravelTimes.regionMap,d=r.drawn();return r.isComplete()&&d.coloured===d.count},null,{timeout:60000,polling:20});await p.waitForTimeout(400);await p.mouse.up();await p.waitForTimeout(60);const s=await st();console.log(port,"held on",t,"->",s);}
await p.mouse.move(5,5);await p.waitForTimeout(9000);for(const t of ["← from the places","Friday","Saturday","Mon–Thu","→ to the places"]){await p.mouse.click(...await box(t));await p.waitForTimeout(300);}
await p.waitForTimeout(8000);console.log(port,"after five normal clicks:",await st(),"| focus:",await p.evaluate(()=>document.activeElement.textContent.trim().slice(0,20)));
await b.close();
