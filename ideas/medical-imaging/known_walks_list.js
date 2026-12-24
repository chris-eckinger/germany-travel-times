// Idea 5zzg: 6 places with every place kept, and the same 6 as a long list (settings.severalMostPlaces lowered to 3; only sums kept, web/listwork.js): the same value in every tile?
// node known_walks_list.js SITE REPO [PAGE]
const path=require('path'),{chromium}=require('playwright'),[,,site,repo,page='trial/']=process.argv,{serve,address}=require(path.join(repo,'checks/site/serve.js'));
const middles=[[52.442,4.829],[51.444,4.929]],spots=[];for(const [a,o] of middles)for(let i=0;i<3;i++)spots.push([a+.012*Math.sin(i),o+.02*Math.cos(2*i)]);
(async()=>{const s=await serve(site),got=[];try{const b=await chromium.launch();for(const most of [12,3]){const c=await b.newContext({viewport:{width:1280,height:900}}),p=await c.newPage();p.on('pageerror',e=>console.log('err',e.message));await c.route(u=>u.hostname!=='localhost',r=>r.abort());
let changed=0;await c.route(/\/settings\.js/,async r=>{const f=await r.fetch();r.fulfill({response:f,body:(await f.text()).replace(/severalMostPlaces: \d+/,()=>{changed++;return 'severalMostPlaces: '+most}).replace(/severalMostMegabytes: \d+/,'severalMostMegabytes: 900')})});
await c.addInitScript(l=>{if(location.protocol!=='about:')localStorage.setItem('travel-times-trial-v1',JSON.stringify({places:l.map(([a,o],i)=>({identifierText:'',name:'P'+i,weight:1+i%3,point:[Math.round(a*1e7),Math.round(o*1e7)]}))}))},spots);
await p.goto(address+page);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.drawn(),null,{timeout:30000});const all={};
for(const [a,o] of middles){await p.evaluate(([a,o])=>germanyTravelTimes.map.jumpTo({center:[o,a],zoom:12.2}),[a,o]);await p.waitForTimeout(700);await p.waitForFunction(()=>germanyTravelTimes.isComplete()&&germanyTravelTimes.countedPlaces()===6,null,{timeout:50000,polling:200});
Object.assign(all,await p.evaluate(([a,o])=>{const g=germanyTravelTimes,all={};for(let y=-20;y<=20;y++)for(let x=-20;x<=20;x++){const t=g.tiles.at(a+y*.0027,o+x*.0043);if(t>=0){const v=g.valueOfTile(t);if(v===v)all[t]=v}}return all},[a,o]))}
got.push(all);console.log('most',most,'setting found',changed>0,Object.keys(all).length,'tiles');await c.close()}
await b.close()}finally{s.kill()}
const keys=Object.keys(got[0]).filter(k=>k in got[1]),d=keys.map(k=>Math.abs(got[0][k]-got[1][k]));console.log(keys.length,'tiles in both, furthest apart',Math.max(...d),'minutes; over 0.01:',d.filter(x=>x>.01).length)})()
