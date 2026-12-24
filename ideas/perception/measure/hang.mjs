// Does the page ever get stuck? Quick To/From, day, place added and removed, map moved, all while it calculates; then it has to finish, with the values of a calm page.
//   PORT=... node hang.mjs phone|laptop [rounds]      (a test page may pick the new order by globalThis.ownFirst; the patched page ignores it)
import { createRequire } from "module"; const pw=createRequire(import.meta.url)("playwright");
const phone=process.argv[2]==="phone",rounds=+process.argv[3]||10,[w,h]=phone?[390,844]:[1200,800],b=await pw.chromium.launch({args:["--host-resolver-rules=MAP photon.komoot.io 127.0.0.1:9"]});
let seed=7;const rnd=n=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)%n;},P=[[47.997,7.842],[54.078,12.131],[48.574,13.451],[51.313,9.447],[53.553,10.006],[48.14,11.558],[51.05,13.74],[50.94,6.96]];let bad=0,slowest=0;
const open=async()=>{const p=await(await b.newContext({viewport:{width:w,height:h},isMobile:phone,hasTouch:phone})).newPage();p.on("pageerror",e=>{bad++;console.log("ERROR",e.message);});await p.addInitScript(o=>{globalThis.ownFirst=o;},process.env.OWN!=="0");
 await p.goto(`http://localhost:${process.env.PORT}/trial/`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:120000});await p.evaluate(async P=>{const g=germanyTravelTimes;g.map.jumpTo({center:[10.4,51.2],zoom:innerWidth<500?4.7:5.6});await g.regionMap.tiles.bring(P);},P);await p.waitForTimeout(1500);return p;};
const set=(p,places,dir)=>p.evaluate(([places,dir])=>{const g=germanyTravelTimes,r=g.regionMap;g.state.places=places.map((q,i)=>{const tile=r.tiles.at(...q);return {identifierText:r.tiles.idText(tile),tile,name:"P"+i,weight:1};});[...document.querySelectorAll("button")].find(x=>x.textContent.includes(dir==="to"?"→ to the places":"← from the places")).click();},[places,dir]);
const press=(p,dir)=>p.evaluate(dir=>[...document.querySelectorAll("button")].find(x=>x.textContent.includes(dir==="to"?"→ to the places":"← from the places")).click(),dir);
const done=async(p)=>{const t=Date.now();await p.waitForFunction(()=>germanyTravelTimes.isComplete()&&document.body.dataset.busy==="no",null,{timeout:40000});return (Date.now()-t)/1000;};
const mark=p=>p.evaluate(()=>{const r=germanyTravelTimes.regionMap;let n=0,h=0;const view=new Set(r.chunksInView().map(String));for(const q of [...r.chunks.keys()].sort((x,y)=>x-y))for(const k of ["a","b","c"]){const y=r.chunks.get(q)[k];if(!view.has(q+","+k)||!y||!y.values)continue;const a=y.values;for(let i=0;i<a.length;i++){n++;h=(Math.imul(h,31)+(Number.isNaN(a[i])?-7:Math.round(a[i]*1000)))|0;}}return n+":"+h;});
console.log((await (async()=>{const p=await open();const x=await p.evaluate(()=>[...document.querySelectorAll("button")].map(x=>x.textContent.trim()).filter(x=>/to the|from the/.test(x)));await p.context().close();return x;})()).join(" | "));
const calm={};
for(let i=0;i<rounds;i++){const p=await open(),start=P[rnd(8)];let dir=rnd(2)?"to":"from",list=[start],did=[];await set(p,list,dir);
 for(let k=0,n=4+rnd(9);k<n;k++){await p.waitForTimeout([30,120,400,900,1500][rnd(5)]);const what=rnd(6);
  if(what<3){dir=dir==="to"?"from":"to";await press(p,dir);did.push(dir);}
  else if(what===3){list=list.length>1?[list[0]]:[list[0],P[(P.indexOf(list[0])+1)%8]];await set(p,list,dir);did.push(list.length+"p");}
  else if(what===4){list=[P[rnd(8)]];await set(p,list,dir);did.push("other");}
  else{await p.evaluate(([x,y])=>germanyTravelTimes.map.jumpTo({center:[10.4+x,51.2+y]}),[rnd(5)-2,rnd(3)-1]);did.push("move");}}
 await p.evaluate(()=>germanyTravelTimes.map.jumpTo({center:[10.4,51.2]}));
 let s;const busyAtEnd=await p.evaluate(()=>!germanyTravelTimes.isComplete());try{s=await done(p);}catch{bad++;console.log("STUCK after",did.join(" "),await p.evaluate(()=>document.getElementById("statusLine").textContent+" | "+JSON.stringify(germanyTravelTimes.regionMap.state.failure)));await p.context().close();continue;}
 slowest=Math.max(slowest,s);await p.waitForTimeout(300);const m=await mark(p),key=JSON.stringify([list,dir]);
 if(!calm[key]){const q=await open();await set(q,list,dir);await q.waitForTimeout(500);await done(q);await q.waitForTimeout(300);calm[key]=await mark(q);await q.context().close();}
 const same=calm[key]===m;if(!same)bad++;console.log(`${i+1}: ${did.join(" ")} -> ${busyAtEnd?"still calculating":"already finished"}, ${dir}, ${list.length} place(s): done after ${s.toFixed(1)} s, values ${same?"the same":"DIFFERENT "+m+" / "+calm[key]}`);await p.context().close();}
console.log(`slowest end ${slowest.toFixed(1)} s, faults ${bad}`);await b.close();
