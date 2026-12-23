// A list of places searched together (message "search" with places) against the same places one by one: time, memory, and the hourly
// means of every station, worked out from the profiles by the engine's exact rule. Run in the folder with places.json: [{ stations, seconds }].
//   node profiles_list.js <site folder> <from|to> <places to compare, 0 for all> [helpers 3] [stop: ends the list after 40 messages]
const fs=require("node:fs"),{chromium}=require("playwright");const {address,serve}=require("../../checks/site/serve.js");const [site,direction,compared,helpers="3",stop]=process.argv.slice(2);
const places=JSON.parse(fs.readFileSync("places.json"));
(async()=>{const server=await serve(fs.realpathSync(site));const b=await chromium.launch(),p=await b.newPage();p.on("console",m=>console.log(m.text()));await p.route(u=>u.pathname==="/blank.html",r=>r.fulfill({contentType:"text/html",body:"<p>"}));await p.goto(address+"blank.html");
try{await p.evaluate(async({places,direction,compared,helpers,stop})=>{
 const regions=await(await fetch("regions.json")).json(),w=new Worker("regionsearch.js",{type:"module"}),e=(await WebAssembly.instantiate(await(await fetch(regions.engine)).arrayBuffer(),{})).instance.exports;
 const put=a=>{const at=e.allocate(Math.max(4,a.byteLength));new Uint8Array(e.memory.buffer).set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),at);return at;},dir=direction==="from"?1:0;
 // One "tile" per station, up to 15 minutes away from it.
 const means=({counts,pairs})=>{const n=counts.length;e.reset_engine();if(e.set_stations(n,put(new Int32Array(n+1)),put(new Int32Array(1)),put(new Int32Array(1)))||e.set_change_times(put(new Uint8Array(n)),regions.rows.length/4,put(new Int32Array(regions.rows))))throw new Error("stations");
  const tight=new Int32Array(pairs.length);let from=0,to=0;for(const c of counts){tight.set(pairs.subarray(from,from+2*c),to);from+=2*(c+(c&1));to+=2*c;}
  const all=Int32Array.from({length:n+1},(_,i)=>i),L=put(new Int32Array(counts)),P=put(tight),O=put(all),W=put(Int32Array.from({length:n},(_,i)=>i*37%900)),D=put(new Int32Array(n).fill(0x3fffffff)),M=e.allocate(48*n);e.clear_profiles(dir);if(e.put_profiles(0,n,L,P))throw new Error("profiles");e.evaluate_tiles(n,O,O,W,D,0,M);return new Uint16Array(e.memory.buffer,M,24*n).slice();};
 const run=(message,use)=>new Promise((yes,no)=>{let n=0;w.onerror=x=>no(new Error(x.message));w.onmessage=({data})=>{if(data.type==="failed")no(new Error(data.text));if(data.type==="profiles"&&data.isFinal){n++;use(data);if(message.places){w.postMessage({type:"taken",identifier:message.identifier});if(stop&&n===40)w.postMessage({type:"stop",identifier:message.identifier});}}if(data.type==="searched")yes({n,...data});};w.postMessage(message);});
 await new Promise((yes,no)=>{w.onmessage=({data})=>data.type==="ready"?yes():data.type==="failed"&&no(new Error(data.text));w.postMessage({type:"start",regions,countries:null,ticketMode:"all",tiles:null,tableKinds:["weekday","weekday","weekday"],helperCount:+helpers,usualSpeed:0});});
 const chosen=compared==="0"?places.map((_,i)=>i):places.map((_,i)=>i).filter(i=>i%Math.ceil(places.length/+compared)===0),kept=new Map();let first=0,bytes=0,id=1;
 const list=await run({type:"search",identifier:id++,direction,places},d=>{first||=d.seconds;bytes+=d.counts.byteLength+d.pairs.byteLength;if(chosen.includes(d.place))kept.set(d.place+"/"+d.region,d);});
 console.log(`${places.length} places ${direction}, ${helpers} helpers: together ${list.seconds.toFixed(1)} s (first ${first.toFixed(1)} s), engines ${Math.round(list.memoryBytes/1e6)} MB, handed over ${Math.round(bytes/1e6)} MB in ${list.n} messages, stopped ${list.isStopped}`);if(stop)return;
 let one=0,values=0,different=0,largest=0,quicker=0,missing=0;
 for(const place of chosen){const found=[];one+=(await run({type:"search",identifier:id++,direction,...places[place]},d=>found.push(d))).seconds;
  for(const d of found){const other=kept.get(place+"/"+d.region);if(!other){missing++;continue;}const x=means(d),y=means(other);values+=x.length;for(let i=0;i<x.length;i++)if(x[i]!==y[i]){different++;largest=Math.max(largest,Math.abs(x[i]-y[i]));if(y[i]<x[i])quicker++;}}}
 console.log(`one by one ${(one/chosen.length).toFixed(2)} s a place, so ${(one/chosen.length*places.length).toFixed(1)} s for all; ${chosen.length} places compared: ${values} hourly means, ${different} different (largest ${largest}, quicker ${quicker}), ${missing} parts missing`);
 if(different||missing)throw new Error("not the same");
},{places,direction,compared,helpers,stop});}catch(x){console.log(String(x).slice(0,400));process.exitCode=1;}await b.close();server.kill();process.exit();})();
