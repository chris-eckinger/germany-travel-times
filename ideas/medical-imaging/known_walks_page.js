// Idea 5zzg: the 24 values of every tile near some places, from the trial page, for the comparison with the search without regions (checks/site/full_search.mjs).
// node known_walks_page.js SITE REPO OUT [to|from] [phone]     writes OUT/questions.json (for full_search.mjs) and OUT/page.json
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),[,,site,repo,out,direction='to',size]=process.argv,{serve,address}=require(path.join(repo,'checks/site/serve.js'));
const PLACES={Zaandam:[52.4420,4.8290],Baarle:[51.4440,4.9290],Aalesund:[62.4650,6.3000],Halden:[59.1000,11.2500],Nantes:[47.2000,-1.5700],Kehl:[48.5730,7.8150],Flensburg:[54.8100,9.4300],Dresden:[51.0700,13.7000]};
(async()=>{fs.mkdirSync(out,{recursive:true});const s=await serve(site),questions=[],found={};try{const b=await chromium.launch();
for(const [name,[a,o]] of Object.entries(PLACES)){const points={};for(let y=-20;y<=20;y++)for(let x=-20;x<=20;x++)points[y+'/'+x]=[a+y*.0027,o+x*.0043];
const c=await b.newContext(size==='phone'?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:900}}),p=await c.newPage();p.on('pageerror',e=>console.log('err',e.message));await c.route(u=>u.hostname!=='localhost',r=>r.abort());
await c.addInitScript(([a,o,direction])=>{if(location.protocol!=='about:')localStorage.setItem('travel-times-trial-v1',JSON.stringify({direction,places:[{identifierText:'',name:'P',weight:1,point:[Math.round(a*1e7),Math.round(o*1e7)]}]}))},[a,o,direction]);
await p.goto(address+(process.env.PAGE||'trial/'));await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.drawn()&&germanyTravelTimes.drawn().count>0,null,{timeout:60000});
await p.evaluate(([a,o])=>germanyTravelTimes.map.jumpTo({center:[o,a],zoom:12.2}),[a,o]);await p.waitForTimeout(500);await p.waitForFunction(()=>germanyTravelTimes.isComplete(),null,{timeout:90000});
const got=await p.evaluate(points=>{const g=germanyTravelTimes,[{key}]=g.wantedNow(),all={};for(const [name,[a,o]] of Object.entries(points)){const tile=g.tiles.at(a,o);if(tile<0)continue;const hours=g.regionMap.hoursAt(key,tile);if(hours)all[name]={id:g.tiles.idText(tile),hours:Array.from(hours)}}return{all,way:g.state.direction,kind:g.state.kindOfDay}},points);
found[name]=got.all;questions.push({kindOfDay:got.kind,ticketMode:'all',direction:got.way,place:[a,o],points});console.log(name,got.way,got.kind,Object.keys(got.all).length,'points,',new Set(Object.values(got.all).map(t=>t.id)).size,'tiles');await c.close()}
await b.close()}finally{s.kill()}
fs.writeFileSync(out+'/questions.json',JSON.stringify(questions));fs.writeFileSync(out+'/page.json',JSON.stringify(found))})()
