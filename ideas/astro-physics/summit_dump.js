// Minutes of three places for every tile of a country, as the page works them out: node dump.js FOLDER NAME west,south,east,north OUT lat,lon lat,lon lat,lon
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const [folder,name,box,out,...at]=process.argv.slice(2),B=box.split(',').map(Number);
const T={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.wasm':'application/wasm'};
const P=at.map((x,i)=>{const [a,b]=x.split(',').map(Number);return {identifierText:'',name:'p'+i,weight:1,point:[Math.round(a*1e7),Math.round(b*1e7)]};});
(async()=>{const t0=Date.now();const file=fs.createWriteStream(out);
 const server=http.createServer((q,r)=>{if(q.method==='POST'){const c=[];q.on('data',d=>c.push(d));q.on('end',()=>{file.write(Buffer.concat(c));r.end();});return;}
  const f=path.join(folder,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(e?'':d);});}).listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));
 const b=await chromium.launch(),c=await b.newContext({viewport:{width:1000,height:900}}),p=await c.newPage();p.on('pageerror',e=>console.log(name,'ERR',e.message));p.on('crash',()=>{console.log(name,'CRASH');process.exit(1)});
 await c.addInitScript(P=>{if(location.protocol!=='about:')localStorage.setItem('travel-times-trial-v1',JSON.stringify({places:P,prepareViews:false}));},P);
 await p.goto(`http://127.0.0.1:${server.address().port}/trial/#${process.env.VIEW||''}`);
 await p.waitForFunction(()=>globalThis.germanyTravelTimes,null,{timeout:120000});
 await p.evaluate(B=>germanyTravelTimes.map.fitBounds([[B[0],B[1]],[B[2],B[3]]],{duration:0,padding:20}),B);await p.waitForTimeout(3000);
 await p.waitForFunction(()=>germanyTravelTimes.isComplete()&&germanyTravelTimes.countedPlaces()===3,null,{timeout:400000,polling:500});
 const r=await p.evaluate(async()=>{const G=germanyTravelTimes,R=G.regionMap;let tiles=0,skipped=0,keys=null,regions=new Set();
  for(const k of R.everyChunk()){if(!k.geometry||!k.sums||!R.shapeAt(k.region)){skipped++;continue;}const ks=G.state.places.map((_, i)=>i);const have=[...k.minutes.keys()];if(!keys)keys=have.slice().sort();if(!keys.every(x=>k.minutes.has(x))){skipped++;continue;}
   const n=k.geometry.positions.length,rows=new Float32Array(n*6),shape=R.shapeAt(k.region),own=k.geometry.positions;const small=new Map();for(let i=0;i<shape.positions.length;i++)small.set(shape.positions[i],shape.kinds[i]&1);
   for(let i=0;i<n;i++){const tile=k.region*2**19+own[i]*2+small.get(own[i]);const id=G.tiles.idText(tile),[a,o]=h3.cellToLatLng(id);rows[6*i]=a;rows[6*i+1]=o;rows[6*i+5]=k.region;
    for(let q=0;q<3;q++){const m=k.minutes.get(keys[q]);let s=0;for(let h=6;h<22;h++){const v=m[24*i+h];s+=v>=1440||v!==v?1440:v;}rows[6*i+2+q]=s/16;}}
   const ids=new Uint32Array(n);for(let i=0;i<n;i++)ids[i]=own[i]*2+small.get(own[i]);
   const head=new Uint32Array([n,k.region,"abc".indexOf(k.name)]);await fetch('/x',{method:'POST',body:new Blob([head,rows,ids])});tiles+=n;regions.add(k.region);}
  return {tiles,skipped,regions:regions.size,kind:R.everyChunk().next().value.minutes.values().next().value?.constructor.name,keys};});
 file.end();console.log(name,JSON.stringify(r).slice(0,300),Math.round((Date.now()-t0)/1000)+'s');await b.close();server.close();})().catch(e=>{console.log(name,'FAILED',e.message.slice(0,200));process.exit(1);});
