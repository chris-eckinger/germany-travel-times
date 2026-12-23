import { createRequire } from "module"; const pw=createRequire(import.meta.url)("playwright");
const [w,h,phone]=process.argv[2]==="phone"?[390,844,true]:[1400,900,false]; const view=JSON.parse(process.argv[3]||"[10.4,51.2,5.6]");
const cities={Frankfurt:[50.107,8.663],Hamburg:[53.553,10.006],Leipzig:[51.345,12.381],Munich:[48.14,11.558]};
for(const [name,at] of Object.entries(cities)){const b=await pw.chromium.launch({args:["--host-resolver-rules=MAP photon.komoot.io 127.0.0.1:9"]});
const p=await(await b.newContext({viewport:{width:w,height:h},hasTouch:phone,isMobile:phone})).newPage();
await p.goto(`http://localhost:${process.env.PORT}/trial/`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000});
await p.evaluate(v=>germanyTravelTimes.map.jumpTo({center:[v[0],v[1]],zoom:v[2]}),view);await p.waitForTimeout(3000);
await b.startTracing(p,{categories:["toplevel","disabled-by-default-devtools.timeline","devtools.timeline","__metadata"]});
const t0=Date.now();
await p.evaluate(async([lat,lng])=>{const g=germanyTravelTimes,r=g.regionMap;await r.tiles.bring([[lat,lng]]);const tile=r.tiles.at(lat,lng);g.state.places=[{identifierText:r.tiles.idText(tile),tile,name:"X",weight:1}];[...document.querySelectorAll("button")].find(x=>x.textContent.includes("→ to the places")).click();},at);
await p.waitForTimeout(150);await p.waitForFunction(()=>document.body.dataset.busy==="no",null,{timeout:120000,polling:20});const ms=Date.now()-t0;
const tr=JSON.parse((await b.stopTracing()).toString()).traceEvents;await b.close();
const names={};for(const e of tr)if(e.name==="thread_name")names[e.pid+":"+e.tid]=e.args.name;
const by={};let first=1/0;for(const e of tr)if(e.ph==="X"&&/RunTask|ThreadControllerImpl::RunTask|ThreadPool_RunTask/.test(e.name)&&/Worker|CrRendererMain/.test(names[e.pid+":"+e.tid]||"")){const k=e.pid+":"+e.tid;(by[k]??=[]).push([e.ts,e.ts+e.dur]);first=Math.min(first,e.ts);}
console.log(name,process.argv[2],"done after",ms,"ms");
for(const [k,l] of Object.entries(by)){l.sort((a,c)=>a[0]-c[0]);let busy=0,end=0,last=0;const slots=Array(Math.ceil(ms/200)+1).fill(0);for(const [s,e] of l){const f=Math.max(s,end);if(e>f){busy+=e-f;for(let x=f;x<e;){const i=Math.floor((x-first)/2e5),n=Math.min(e,first+(i+1)*2e5);if(i<slots.length)slots[i]+=n-x;x=n;}}end=Math.max(end,e);if(e-s>5000)last=e;}
 if(busy>20000)console.log("  ",names[k].slice(0,24).padEnd(24),k,"busy",Math.round(busy/1000),"last work",Math.round((last-first)/1000),slots.map(x=>" .:-=+*#%@"[Math.min(9,Math.floor(x/2e4))]).join(""));}}
