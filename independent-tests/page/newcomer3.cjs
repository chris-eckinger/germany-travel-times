// node newcomer.cjs <served folder> <pictures> phone|laptop: the ordinary page as somebody new would use it, with real taps and drags
const path=require("path"),fs=require("fs"),{chromium}=require("playwright"),{serve,address}=require("./serve.js");
const [folder,out,size]=process.argv.slice(2),phone=size==="phone";fs.mkdirSync(out,{recursive:true});
const P={Freiburg:[47.9977,7.8415],Bremen:[53.0831,8.8137],Bamberg:[49.9007,10.8996],Hannover:[52.3766,9.7417]};
(async()=>{const server=await serve(path.resolve(folder)),b=await chromium.launch(),c=await b.newContext({...(phone?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1366,height:768}}),permissions:["clipboard-read","clipboard-write"]}),p=await c.newPage(),errs=[];
p.on("pageerror",e=>errs.push(e.message.slice(0,140)));p.on("dialog",d=>{console.log("  dialog",d.type(),d.message().slice(0,140));d.type()==="prompt"?d.accept("My two"):d.accept()});
await p.route(u=>u.hostname==="photon.komoot.io",r=>{const q=new URL(r.request().url()).searchParams.get("q").trim(),f=P[q]?[[q,...P[q]]]:[];return r.fulfill({status:200,contentType:"application/json",body:JSON.stringify({type:"FeatureCollection",features:f.map(([name,x,y])=>({type:"Feature",geometry:{type:"Point",coordinates:[y,x]},properties:{name,country:"Germany",countrycode:"DE",osm_key:"place",osm_value:"town",type:"city"}}))})})});
let n=0;const shot=async t=>p.screenshot({path:`${out}/${size}-${String(++n).padStart(2,"0")}-${t}.png`}),wait=ms=>p.waitForTimeout(ms),ready=()=>p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000}),
done=async()=>{const a=Date.now();await wait(400);const ok=await p.waitForFunction(()=>!germanyTravelTimes.state.places.length||germanyTravelTimes.isComplete(),null,{timeout:60000}).then(()=>1,()=>0);return (ok?"":"NOT ")+"ready after "+((Date.now()-a)/1000).toFixed(1)+" s"},
st=()=>p.evaluate(()=>{const g=germanyTravelTimes.state,v=s=>{const e=document.querySelector(s);return e&&!e.hidden?e.innerText.replace(/\s+/g," ").trim().slice(0,330):"-"};return JSON.stringify({places:g.places.map(x=>x.name),day:g.kindOfDay,dir:g.direction,from:g.filterFrom,to:g.filterMinutes,status:v("#statusLine"),slider:v("#filterValue"),title:v("#legendTitle"),note:v("#legendNote"),card:v("#selectionCard"),finder:v("#finderNote")})}),
say=async t=>console.log(t,"|",await st()),panel=async open=>{if(phone&&(await p.evaluate(()=>document.getElementById("panel").classList.contains("collapsed")))===open){await p.click("#panelHeader");await wait(500)}},
tap=(x,y)=>phone?p.touchscreen.tap(x,y):p.mouse.click(x,y),btn=async t=>p.locator("button:visible",{hasText:t}).first().click({timeout:8000}),step=async(t,f)=>{try{await f()}catch(e){console.log("FAILED",t,e.message.split("\n")[0].slice(0,200));await shot("fail")}};
const cdp=await c.newCDPSession(p);
const drag=async(which,to)=>{const r=await p.evaluate(w=>{const e=document.getElementById(w),t=e.getBoundingClientRect();return{l:t.left,w:t.width,y:t.top+t.height/2,f:(e.value-e.min)/(e.max-e.min||1),v:e.value,max:e.max}},which),x0=r.l+8+(r.w-16)*r.f,x1=r.l+8+(r.w-16)*to;
 if(phone){await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:x0,y:r.y}]});for(let i=1;i<=12;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x0+(x1-x0)*i/12,y:r.y}]});await wait(25)}await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]})}
 else{await p.mouse.move(x0,r.y);await p.mouse.down();await p.mouse.move(x1,r.y,{steps:12});await p.mouse.up()}await wait(900);const q=await p.evaluate(()=>[filterFrom.value,filterSlider.value,filterSlider.max].join("/"));console.log(`  drag ${which} to ${to}: handles ${q}`)};
const add=async name=>{await p.click("#searchInput");await p.keyboard.type(name,{delay:40});await p.waitForSelector("#searchResults .searchResult");await wait(900);await shot("search-"+name);await p.locator("#searchResults .searchResult").first().click();await wait(1500);await say("  chosen "+name);await shot("card-"+name);await p.click("#addPlaceButton");console.log("  "+await done())};
await p.goto(address+"trial/");await ready();await wait(2500);await say("1 start");await shot("start");
await step("one place",async()=>{await add("Freiburg");await say("2 one place");await wait(1200);await shot("one")});

const words=async t=>console.log(t,"|",await p.evaluate(()=>[...document.querySelectorAll("#legend > div")].filter(e=>!e.hidden&&e.offsetParent).map(e=>e.id+": "+e.innerText.replace(/\s+/g," ").trim().slice(0,150)).join(" || ")));

const more=()=>p.evaluate(()=>{const e=document.getElementById("moreButton");return e&&e.offsetParent?e.innerText:"no button"}),all=()=>p.evaluate(()=>[...document.querySelectorAll("button,[role=status],.note")].filter(e=>e.offsetParent&&/Nothing/.test(e.innerText)).map(e=>e.innerText.replace(/\s+/g," ")).slice(0,3).join(" || ")||"-");
const close=()=>p.click("#selectionClose",{timeout:3000}).catch(()=>{});
await close();await wait(5000);await drag("filterSlider",.5);await drag("filterFrom",.3);await words("A one place, range");await shot("A");
await p.reload();await ready();await done();await wait(2500);await say("B reload keeps the range");
await close();await panel(true);await p.click("#placesClear");await wait(700);await panel(false);await add("Bremen");await wait(4000);await close();await say("C new place after Clear");await shot("C");
await drag("filterSlider",.5);await drag("filterFrom",.3);await add("Bamberg");await wait(7000);await close();await wait(1500);await say("D second place with a short range");await words("D");console.log("  sentence:",await all());await shot("D");
const s=p.locator("button:visible",{hasText:"Show all"}).first();if(await s.count()){await s.click();await wait(2500);await say("E Show all pressed");await shot("E")}else console.log("E no button Show all");
await drag("filterSlider",.6);await drag("filterFrom",.3);await wait(1500);await words("F two places, range");await shot("F");

await p.evaluate(()=>germanyTravelTimes.map.jumpTo({center:[8.82,53.075],zoom:13}));await wait(5000);console.log("G only the view empty:",await p.locator("#filterValue").innerText(),"|",await all());await shot("G");
{const s=p.locator("button:visible",{hasText:"Show all"}).first();if(await s.count()){await s.click();await wait(2500);await say("  Show all pressed")}}
await drag("filterFrom",0);await drag("filterSlider",1);await p.evaluate(()=>germanyTravelTimes.map.jumpTo({center:[9.7,51.9],zoom:7}));await wait(4000);
const at=[[120,300],[250,420],[180,360]].map(([x,y])=>phone?[x,y]:[x+500,y]);
await tap(...at[0]);await wait(2000);console.log("H",await more());await p.click("#moreButton");await wait(500);console.log("  pressed:",await more());await close();await tap(...at[1]);await wait(2000);console.log("  next spot:",await more(),"|",(await p.locator("#selectionCard").innerText()).replace(/\s+/g," ").slice(0,60));await shot("H");
await p.click("#moreButton");await close();await p.fill("#searchInput","");await wait(300);await p.fill("#searchInput","Hannover");await wait(1500);await p.locator("#searchResults .searchResult",{hasText:"Hannover"}).first().click();await wait(2000);console.log("  spot from the search after More:",await more());
console.log("page errors",errs.length,errs.slice(0,4).join(" / "));await b.close();server.kill();process.exit(0)})().catch(e=>{console.log("BROKEN",e.message.slice(0,400));process.exit(1)});
