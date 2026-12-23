// Look-ahead: calculate the tapped tile while the visitor still reads its card. Original page against a patched copy of main.js.
const fs=require('fs'),path=require('path'),http=require('http'),{chromium}=require('playwright');
const site=process.argv[2], patched=process.argv[3]==='ahead', pauses=process.argv[4].split(',').map(Number), size=process.argv[5]||'laptop';
let main=fs.readFileSync(site+'/main.js','utf8');
const once=(a,b)=>{if(main.split(a).length!==2)throw Error('not once: '+a);main=main.replace(a,()=>b);};
if(patched){
 once('function targetOfPlaces(view) {','const aheadJobs = () => { const at = state.selection; if (!at || heldBack || refinement || state.places.some((place) => place.tile === at.tile)) return []; const job = jobOfPlace({ tile: at.tile, weight: 1, name: at.name, identifierText: tileIdentifierText(tiles, at.tile) }); return calculations.has(job) ? [] : [job]; };\nfunction targetOfPlaces(view) {');
 once('!wantedKeys.has(calculations.keyOf(job)))], target), !isLong);','!wantedKeys.has(calculations.keyOf(job)))], target).concat(aheadJobs()), !isLong);');
 once('if (calculations && timesToCalculate(targetOfPlaces()).length) refreshValuesSoon();','if (calculations) refreshValuesSoon();');
}
const T={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.wasm':'application/wasm'};
const server=http.createServer((q,r)=>{const u=decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html');const send=(e,d)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(u)]||'application/octet-stream'});r.end(e?'':d);};if(u==='/main.js')return send(null,main);fs.readFile(site+u,send);}).listen(0,'127.0.0.1');
const pts=[[50.1072,8.6638],[48.1402,11.558],[53.5528,10.0067],[51.0504,13.7373],[50.9413,6.9583]];
(async()=>{const b=await chromium.launch();
 for(const pause of pauses){const c=await b.newContext(size==='phone'?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1366,height:800}}),p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));
  await p.goto('http://127.0.0.1:'+server.address().port+'/'); await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000}); await p.waitForTimeout(3000);
  const out=[];
  for(let i=0;i<3;i++){
   const xy=await p.evaluate(([la,lo])=>{const m=germanyTravelTimes.map;m.jumpTo({center:[lo,la],zoom:11});const q=m.project([lo,la]),r=document.getElementById('map').getBoundingClientRect();return[q.x+r.left,q.y+r.top];},pts[i]);
   await p.waitForTimeout(300); if(process.argv[6]){await p.mouse.click(xy[0]+90,xy[1]+90);await p.waitForTimeout(Number(process.argv[6]));} await p.mouse.click(...xy); await p.waitForFunction(()=>germanyTravelTimes.state.selection,null,{timeout:10000}); await p.waitForTimeout(pause);
   const s=await p.evaluate(async n=>{const g=germanyTravelTimes,t=performance.now();document.getElementById('addPlaceButton').click();while(!(g.state.places.length===n&&g.isComplete()&&g.countedPlaces()===n&&!g.isCombining())){await new Promise(r=>setTimeout(r,10));if(performance.now()-t>60000)return -1;}let h=0;const v=g.allValues();for(let k=0;k<v.length;k+=97)h=(Math.imul(h,31)+Math.round(v[k]*10))|0;return [(performance.now()-t)/1000,h];},i+1);
   out.push(s); await p.waitForTimeout(500);}
  console.log(process.argv[6]?'wrong tap first':'',size,patched?'ahead ':'as now','pause',pause/1000,'s:',out.map(x=>x[0]?.toFixed(2)).join(' '),'marks',out.map(x=>x[1]).join(' '),err.join('|')); await c.close();}
 await b.close();server.close();process.exit();})().catch(e=>{console.log(String(e).slice(0,400));process.exit(1);});
