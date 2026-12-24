// What does each next press cost? bytes from the server, seconds to first colours and to the complete view.  node next.js <docs> phone|laptop places mbit
const { chromium, devices } = require("playwright"), http=require("http"), fs=require("fs"), path=require("path");
const [root,size,count,mbit]=process.argv.slice(2), T={".js":"text/javascript",".html":"text/html",".css":"text/css",".wasm":"application/wasm",".json":"application/json",".svg":"image/svg+xml"};
let bytes=0,files=[];
const server=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(q.url.split("?")[0]));if(f.endsWith("/"))f+="index.html";fs.stat(f,(e,s)=>{if(e||!s.isFile()){r.writeHead(404);return r.end();}const m=/bytes=(\d+)-(\d*)/.exec(q.headers.range||""),h={"content-type":T[path.extname(f)]||"application/octet-stream","accept-ranges":"bytes","cache-control":"max-age=3600"};let a=0,b=s.size-1;if(m){a=+m[1];if(m[2])b=Math.min(b,+m[2]);h["content-range"]=`bytes ${a}-${b}/${s.size}`;}h["content-length"]=b-a+1;bytes+=b-a+1;files.push(path.basename(f));r.writeHead(m?206:200,h);fs.createReadStream(f,{start:a,end:b}).pipe(r);});});
server.listen(0,async()=>{
 const b=await chromium.launch({args:["--host-resolver-rules=MAP tiles.openfreemap.org 127.0.0.1:9, MAP photon.komoot.io 127.0.0.1:9"]}), c=await b.newContext(size==="phone"?{...devices["Pixel 7"]}:{viewport:{width:1366,height:900}}), p=await c.newPage(); p.on("pageerror",e=>console.log("ERR",e.message));
 if(+mbit){const cdp=await c.newCDPSession(p);await cdp.send("Network.enable");await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:40,downloadThroughput:mbit*125000,uploadThroughput:mbit*125000});}
 await p.goto(`http://127.0.0.1:${server.address().port}/trial/`); await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:120000}); await p.waitForTimeout(3000);


 const A=[["Berlin",52.525,13.369],["Hamburg",53.5528,10.0067],["Muenchen",48.14,11.56],["Koeln",50.943,6.959],["Frankfurt",50.107,8.663],["Stuttgart",48.784,9.182],["Leipzig",51.345,12.381],["Hannover",52.377,9.741],["Nuernberg",49.446,11.082],["Bremen",53.083,8.814],["Dresden",51.04,13.732],["Freiburg",47.997,7.841],["Rostock",54.078,12.131],["Kassel",51.3127,9.4797],["Mannheim",49.479,8.469],["Erfurt",50.972,11.038],["Muenster",51.956,7.635],["Kiel",54.315,10.132],["Regensburg",49.012,12.1],["Aachen",50.768,6.091]];
 let seed=+count.split("x")[1];const rnd=()=>(seed=(seed*48271)%2147483647)/2147483647;for(let k=0;k<5;k++)rnd();const pool=A.slice(),L=[];while(L.length<parseInt(count))L.push(pool.splice(Math.floor(rnd()*pool.length),1)[0]);const W=count.includes("w")?L.map(()=>[1,1,1,2,5][Math.floor(rnd()*5)]):L.map(()=>1);
 const r=await p.evaluate(async ([L,W])=>{const g=germanyTravelTimes,r=g.regionMap;g.map.jumpTo({center:[10.3,51.1],zoom:innerWidth<600?4.9:5.7});await r.tiles.bring(L.map(x=>[x[1],x[2]]));
  g.state.places=L.map(([name,a,o],i)=>{const tile=r.tiles.at(a,o);return {identifierText:r.tiles.idText(tile),tile,name,weight:W[i]}});
  await new Promise(q=>setTimeout(q,1500));
  const G=[];for(let a=47.3;a<55;a+=.11)for(let l=5.9;l<15;l+=.17)G.push([a,l]);
  const at=performance.now(),S=[];[...document.querySelectorAll("#directionSwitch button")].find(b=>b.textContent.includes("to the")).click();let last=0;
  for(;;){await new Promise(q=>setTimeout(q,400));const now=performance.now()-at;S.push([now,G.map(([a,l])=>{const t=r.tiles.at(a,l);return t>=0&&r.countedAt(t).length?g.valueOfTile(t):NaN;})]);if(r.state.isDone&&now>1500){if(++last>3)break;}else last=0;if(now>110000)break;}
  const F=S[S.length-1][1],ok=F.map((v,i)=>i).filter(i=>isFinite(F[i]));let h=0;for(const i of ok)h=(h*31+Math.round(F[i]*10))|0;const best=Math.min(...ok.map(i=>F[i]));
  return {n:ok.length,h,order:g.wantedNow().map(x=>x.name),S:S.map(([t,V])=>{let c=0,m=Infinity,w=-1;for(const i of ok){if(Math.floor(V[i]/60)===Math.floor(F[i]/60))c++;if(V[i]<m){m=V[i];w=i;}}return [t,c/ok.length,w<0?NaN:F[w]-best];})};},[L,W]);
 const end=r.S.find(x=>x[1]===1)||r.S[r.S.length-1],when=q=>((r.S.find((x,i)=>r.S.slice(i).every(y=>y[1]>=q))||end)[0]/1000).toFixed(1),settled=((r.S.find((x,i)=>r.S.slice(i).every(y=>y[2]<=10))||end)[0]/1000).toFixed(1);
 console.log(`${count} ${size}: ${W.join("")} half right ${when(.5)}  70% right ${when(.7)}  90% ${when(.9)}  best tile within 10 min ${settled}  end ${(end[0]/1000).toFixed(1)}  at half time ${(100*r.S.find(x=>x[0]>=end[0]/2)[1]).toFixed(0)}% (${r.n}/${r.h}) ${r.order.join(" ")}`);
 await b.close();server.close();});
