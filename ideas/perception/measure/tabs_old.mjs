// Lists and tabs in the harder cases: a tab with the page from before the update (served under /old/, same browser store), and a tab that sleeps.
//   PORT=... node tabs_old.mjs
import { createRequire } from "module"; const pw=createRequire(import.meta.url)("playwright");const b=await pw.chromium.launch({args:["--host-resolver-rules=MAP photon.komoot.io 127.0.0.1:9"]});
const c=await b.newContext({viewport:{width:1200,height:800}});let bad=0;
const ready=async p=>{await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:120000});await p.waitForTimeout(1500);};
const open=async where=>{const p=await c.newPage();p.on("pageerror",e=>{bad++;console.log("ERROR",e.message);});await p.goto(`http://localhost:${process.env.PORT}/${where}/`);await ready(p);return p;};
const lists=p=>p.evaluate(()=>germanyTravelTimes.state.ownLists.map(l=>l.name+" ("+l.places.length+(l.isAway?", away":"")+")").sort().join(", ")||"none");
const press=(p,t)=>p.evaluate(t=>[...document.querySelectorAll("button")].find(x=>x.textContent.includes(t)).click(),t?"→ to the places":"← from the places");
const mark=(p,P)=>p.evaluate(async P=>{const g=germanyTravelTimes,{map}=g;await g.regionMap.tiles.bring(P);for(const q of P){const lngLat={lng:q[1],lat:q[0]};map.fire("click",{lngLat,point:map.project(lngLat),originalEvent:new MouseEvent("click")});await new Promise(f=>setTimeout(f,1500));document.getElementById("addPlaceButton").click();await new Promise(f=>setTimeout(f,800));}},P);
const save=async(p,name)=>{await p.bringToFront();p.once("dialog",d=>d.accept(name));await p.evaluate(()=>document.getElementById("listSave").click());await p.waitForTimeout(800);};
const is=async(what,p,want)=>{const have=await lists(p);if(have!==want)bad++;console.log(`${have===want?"ok    ":"WRONG "} ${what}: ${have}${have===want?"":"   expected "+want}`);};
let old=await open("old"),now=await open("trial");
await mark(now,[[47.997,7.842],[54.078,12.131]]);await save(now,"New one");await press(old,true);await now.waitForTimeout(1000);
await is("old tab pressed To; the new page keeps its list",now,"New one (2)");await now.close();now=await open("trial");await is("new page opened again",now,"New one (2)");
await press(old,false);await now.close();await old.goto(`http://localhost:${process.env.PORT}/trial/`);await ready(old);await is("old tab wrote last, then loaded the new page",old,"New one (2)");await press(old,true);
now=old;old=await open("old");await is("an old tab opened now",old,"New one (2)");await mark(old,[[51.313,9.447]]);await save(old,"Saved in the old page");await now.waitForTimeout(1200);
await is("the new page takes over a list saved in the old one",now,process.env.OLDLIST||"New one (2), Saved in the old page (1)");await old.close();
// Asleep
const awake=await open("trial"),cdp=await c.newCDPSession(now);await cdp.send("Page.setWebLifecycleState",{state:"frozen"});await save(awake,"While asleep");await cdp.send("Page.setWebLifecycleState",{state:"active"});await press(now,false);await now.waitForTimeout(1000);
const all="New one (2), Saved in the old page (1), While asleep (1)";await is("a tab wakes up and is used at once",now,all);await is("the other one",awake,all);await awake.close();await now.reload();await ready(now);await is("loaded again",now,all);
// Asleep without having heard anything: the event is swallowed, only becoming visible tells
const deaf=await c.newPage();await deaf.addInitScript(()=>addEventListener("storage",e=>e.stopImmediatePropagation(),true));await deaf.goto(`http://localhost:${process.env.PORT}/trial/`);await ready(deaf);await now.bringToFront();await mark(now,[[51.313,9.447]]);await save(now,"Unheard");await is("saved while the other tab is deaf",now,all.replace(/, While/,", Unheard (1), While"));console.log("   deaf tab still:",await lists(deaf));await deaf.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));await press(deaf,true);await deaf.waitForTimeout(1000);await is("a tab that heard nothing becomes visible and is used",deaf,all.replace(/, While/,", Unheard (1), While"));await is("the other one",now,all.replace(/, While/,", Unheard (1), While"));
console.log("faults",bad);await b.close();
