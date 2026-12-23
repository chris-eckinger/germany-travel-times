import { createRequire } from "module"; const pw=createRequire("/opt/x.js")("playwright");
const b=await pw.chromium.launch({args:["--host-resolver-rules=MAP photon.komoot.io 127.0.0.1:9"]});const p=await(await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})).newPage();p.on("pageerror",e=>console.log("ERR",e.message));
await p.goto(`http://localhost:${process.env.PORT}/trial/`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000});
await p.locator("#searchInput").pressSequentially("Walheim",{delay:40});await p.waitForTimeout(9000);
const r=await p.evaluate(async()=>{const f=performance.getEntriesByType("resource").map(e=>e.name).find(n=>/\/search\.js/.test(n)),m=await import(f),st=await m.loadStations();const out={};
 for(const q of ["Lens","Friedberg","Neustadt","Kehl","Walheim","Rathaus","Mairie","Frankfurt Hbf","Berlin","Oberursel Bahnhof","Dole"]){m.searchStations(st,q,()=>true);const t=performance.now(),l=m.searchStations(st,q,()=>true);out[q+" "+Math.round(performance.now()-t)+" ms"]=l.map(x=>x.label+" | "+x.detail+" | "+x.latitude.toFixed(1)+","+x.longitude.toFixed(1));}return out;});
console.log(JSON.stringify(r,null,1));
await b.close();
