import { createRequire } from "module"; const pw=createRequire(import.meta.url)("playwright");
const phone=process.argv[2]==="phone",[w,h]=phone?[390,844]:[1400,900];
const F=["Frankfurt",50.107,8.663],H=["Hamburg",53.553,10.006];
for(const [label,plan] of [["F alone",[[0,F]]],["H alone",[[0,H]]],["F, H after 1.5 s",[[0,F],[1500,H]]],["F, H after 3 s",[[0,F],[3000,H]]],["both at once",[[0,F],[0,H]]]]){
const b=await pw.chromium.launch({args:["--host-resolver-rules=MAP photon.komoot.io 127.0.0.1:9"]});
const p=await(await b.newContext({viewport:{width:w,height:h},hasTouch:phone,isMobile:phone})).newPage();
await p.goto(`http://localhost:${process.env.PORT}/trial/`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000});
await p.evaluate(()=>germanyTravelTimes.map.jumpTo({center:[10.4,51.2],zoom:5.6}));await p.waitForTimeout(3000);
const log=await p.evaluate(async plan=>{const g=germanyTravelTimes,r=g.regionMap;await r.tiles.bring(plan.map(([,c])=>[c[1],c[2]]));
 const line=()=>[...document.querySelectorAll("#status,#mapStatus,#stateLine,[role=status],[aria-live]")].filter(e=>e.offsetParent).map(e=>e.textContent.trim()).filter(Boolean).join(" / ").slice(0,130);
 const t0=performance.now(),out=[];let last="";const now=()=>Math.round(performance.now()-t0);
 const add=c=>{const tile=r.tiles.at(c[1],c[2]);g.state.places=[...g.state.places,{identifierText:r.tiles.idText(tile),tile,name:c[0],weight:1}];[...document.querySelectorAll("button")].find(x=>x.textContent.includes(g.state.places.length%2?"→ to the places":"from the places →")||x.textContent.includes("→ to the places")).click();out.push(now()+" ADD "+c[0]);};
 const wait=plan.map(x=>[...x]);let seenBusy=false;
 while(performance.now()-t0<60000){while(wait.length&&now()>=wait[0][0])add(wait.shift()[1]);const s=line()+" ["+document.body.dataset.busy+"]";if(s!==last){out.push(now()+" "+s);last=s;}if(document.body.dataset.busy==="yes")seenBusy=true;if(seenBusy&&!wait.length&&document.body.dataset.busy==="no")break;await new Promise(f=>setTimeout(f,40));}
 return out;},plan);
console.log("== "+process.argv[2]+" "+label);const keep=log.filter((l,i)=>i<6||i>log.length-4||/ADD/.test(l)||i%Math.ceil(log.length/10)===0);console.log(keep.join("\n"));await b.close();}
