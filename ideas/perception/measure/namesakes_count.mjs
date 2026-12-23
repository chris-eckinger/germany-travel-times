import { createRequire } from "module"; const pw=createRequire("/opt/x.js")("playwright");
const b=await pw.chromium.launch({args:["--host-resolver-rules=MAP photon.komoot.io 127.0.0.1:9"]});const p=await(await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})).newPage();p.on("pageerror",e=>console.log("ERR",e.message));
await p.goto(`http://localhost:${process.env.PORT}/trial/`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000});
const type=async(q)=>{await p.fill("#searchInput","");await p.locator("#searchInput").pressSequentially(q,{delay:40});await p.waitForTimeout(9000);return p.evaluate(()=>[...document.querySelectorAll('[role=option],#searchResults li')].map(x=>x.innerText.replace(/\s+/g," ")).slice(0,12));};
for(const q of ["Neustadt","Friedberg"])console.log(q,JSON.stringify(await type(q)));
const r=await p.evaluate(async()=>{
  const file=performance.getEntriesByType("resource").map(e=>e.name).find(n=>/\/search\.js/.test(n)),m=await import(file),st=await m.loadStations();
  const all=new Map(),km=(a,c)=>Math.hypot((st.latitudeE7[a]-st.latitudeE7[c])/1e7*111.2,(st.longitudeE7[a]-st.longitudeE7[c])/1e7*111.2*Math.cos(st.latitudeE7[a]/1e7*Math.PI/180));
  const g=germanyTravelTimes;let trains=0;
  for(let s=0;s<st.count;s++){const t=!!st.trainStation[s];if(t)trains++;const k=(t?"T|":"S|")+st.nameOf(s);if(!all.has(k))all.set(k,[]);all.get(k).push(s);}
  const out={count:st.count,trains};
  for(const kind of ["T","S"]){let names=0,hidden=0,ex=[];for(const [k,l] of all){if(k[0]!==kind||l.length<2)continue;const far=[l[0]];for(const s of l)if(far.every(o=>km(o,s)>20))far.push(s);if(far.length>1){names++;hidden+=far.length-1;ex.push([k.slice(2),far.length,...far.slice(0,3).map(s=>(st.latitudeE7[s]/1e7).toFixed(1)+","+(st.longitudeE7[s]/1e7).toFixed(1))]);}}ex.sort((a,c)=>c[1]-a[1]);out[kind]={names,hidden,ex:ex.slice(0,kind==="T"?45:12).map(x=>x.join(" "))};}
  return out;});
console.log(JSON.stringify(r,null,1));await b.close();
