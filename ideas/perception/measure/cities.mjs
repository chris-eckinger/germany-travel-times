// The rule for one name in several places together with the city in front of a stop.  PORT=... node cities.mjs   (needs a page with web/cities.json)
import { createRequire } from "module"; const pw=createRequire(import.meta.url)("playwright");
const b=await pw.chromium.launch({args:["--host-resolver-rules=MAP photon.komoot.io 127.0.0.1:9"]});const p=await(await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})).newPage();p.on("pageerror",e=>console.log("ERR",e.message));
await p.goto(`http://localhost:${process.env.PORT}/trial/`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000});
await p.locator("#searchInput").pressSequentially("Walheim",{delay:40});await p.waitForTimeout(9000);
const r=await p.evaluate(async()=>{const f=performance.getEntriesByType("resource").map(e=>e.name).find(n=>/\/search\.js/.test(n)),m=await import(f),st=await m.loadStations(),plain=Object.create(st),cities=m.readCities(await(await fetch("cities.json")).json());st.cities=cities;plain.cities=null;const out=[];
 const ask=(s,q)=>{m.searchStations(s,q,()=>true);const t=performance.now(),l=m.searchStations(s,q,()=>true);return [l,performance.now()-t];};
 const words=["Lens","Friedberg","Neustadt","Kehl","Walheim","Rathaus","Mairie","Frankfurt Hbf","Berlin","Oberursel Bahnhof","Dole","Marienplatz","Hauptbahnhof","Kirche","Schule","Church","Gare","Station Road","High Street","Bahnhof","Markt","Friedhof","Centrum","Nørreport","Nádraží","Universität","Museum","Friedrichstraße"];let twins=0,both=0;
 for(const q of words){const [l,t]=ask(st,q),[old,u]=ask(plain,q),same=l.filter((x,i)=>l.some((y,j)=>j!==i&&y.label===x.label&&y.detail===x.detail)).length;twins+=same;both+=l.filter(x=>x.label!==x.stopName&&/ near /.test(x.detail)).length;
  out.push(`${q}: ${t.toFixed(0)} ms (without cities ${u.toFixed(0)}), same places ${l.map(x=>x.latitude+","+x.longitude).join()===old.map(x=>x.latitude+","+x.longitude).join()}, still alike ${same} | `+l.map(x=>x.label+" ("+x.detail+")").join(" // "));}
 return [...out,`entries still alike ${twins}, entries with city and near ${both}`];});
console.log(r.join("\n"));await b.close();
