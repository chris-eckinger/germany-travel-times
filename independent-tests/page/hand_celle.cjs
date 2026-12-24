// node hand_new.cjs <docs> <pictures> <phone|laptop>: the thirteen new trials used by hand with places of one's own, and their figures compared
const path=require("path"),fs=require("fs"),{chromium}=require("playwright"),{serve,address}=require("./serve.js"),[folder,out,size]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const T={Hannover:[9.7417,52.3766],Bremen:[8.8137,53.0831],Kassel:[9.4896,51.3183],Minden:[8.934,52.2905],Hameln:[9.3795,52.1005],Verden:[9.2349,52.9217],Soltau:[9.8433,52.9862],Celle:[10.0629,52.6212]};
(async()=>{const server=await serve(path.resolve(folder)),b=await chromium.launch(),C=size==="phone"?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1366,height:768}};
const run=async(key,places,f)=>{const c=await b.newContext(C),p=await c.newPage();p.on("pageerror",e=>console.log("  ERR",e.message.slice(0,140)));
 await p.route(u=>u.hostname==="photon.komoot.io",r=>{const q=new URL(r.request().url()).searchParams.get("q").trim();return r.fulfill({status:200,contentType:"application/json",body:JSON.stringify({type:"FeatureCollection",features:(T[q]?[q]:[]).map(n=>({type:"Feature",geometry:{type:"Point",coordinates:T[n]},properties:{name:n,country:"Germany",countrycode:"DE",osm_key:"place",osm_value:"town",type:"city"}}))})})});
 const h={p,wait:ms=>p.waitForTimeout(ms),
  done:async()=>{await p.waitForTimeout(500);await p.waitForFunction(()=>germanyTravelTimes.isComplete(),null,{timeout:90000}).catch(()=>console.log("  not complete"));await p.waitForTimeout(900)},
  find:async n=>{await p.fill("#searchInput","");await p.waitForTimeout(400);await p.fill("#searchInput",n);await p.locator("#searchResults .searchResult",{hasText:n}).first().click({timeout:15000});await p.waitForTimeout(1200)},
  tap:async n=>{await p.evaluate(()=>{const e=document.getElementById("selectionClose");if(e&&e.offsetParent)e.click()});await h.find(n);await p.waitForTimeout(2500)},
  card:()=>p.evaluate(()=>selectionCard.hidden?"-":selectionCard.innerText.replace(/\s+/g," ").replace(/ on average about.*?timetable| Where is it quicker.*?(More|around it)/g,"").slice(0,430)),
  text:s=>p.evaluate(q=>{const e=document.querySelector(q);return e&&!e.hidden?(e.value??e.innerText).replace(/\s+/g," "):"-"},s),
  panel:async open=>{if(size==="phone"&&(await p.evaluate(()=>panel.classList.contains("collapsed")))===open){await p.click("#panelHeader");await p.waitForTimeout(500)}},
  btn:async t=>p.locator("button:visible",{hasText:t}).first().click({timeout:8000}),shot:n=>p.screenshot({path:`${out}/${size}-${key}-${n}.png`})};
 try{await p.goto(address+"#trials=1&"+key+"=on");await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000});
  for(const n of places){await h.find(n);await p.click("#addPlaceButton");await h.done()}
  console.log("##",key,places.join("+"));await f(h)}catch(e){console.log("  FAILED",key,e.message.split("\n").slice(0,3).join(" ").slice(0,260));await h.shot("fail")}await c.close()};
const leave=async(h,from)=>{const r=await h.p.evaluate(v=>{const e=document.getElementById("daySlider");return[e.min,e.max,e.value]},0);return r};


await run("townlist",["Hannover"],async h=>{for(const z of[8.2,10,12]){await h.panel(false);await h.p.evaluate(z=>{germanyTravelTimes.map.jumpTo({center:z<9?[9.8,52.4]:[10.06,52.6],zoom:z})},z);await h.done();await h.p.evaluate(()=>{const c=[...Array(1)];const e=filterSlider;for(let v=0;v<=+e.max;v++){e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));if(germanyTravelTimes.state.filterMinutes>=60)break}});await h.wait(1500);await h.panel(true);await h.p.click("#townListButton");await h.wait(3000);if(!await h.p.locator("#townListText").isVisible()){await h.p.click("#townListButton");await h.wait(2500)}const t=(await h.p.evaluate(()=>townListText.value)).split("\n");console.log("   zoom",z,await h.text("#filterValue"),t.length,t.join(", ").slice(0,600));
console.log("   Celle centre tiles:",await h.p.evaluate(()=>{const g=germanyTravelTimes,o=[];for(let a=52.60;a<=52.645;a+=.0075)o.push([10.05,10.063,10.08,10.095].map(x=>Math.round(g.valueOfTile(g.tileAtPoint(a,x)))).join(" "));return o.join(" / ")}));await h.shot("celle"+z)}});
await b.close();server.kill();process.exit(0)})().catch(e=>{console.log("BROKEN",e.message.slice(0,300));process.exit(1)});
