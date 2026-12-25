const {chromium}=require('playwright'),serve=require('../../../checks/site/yardstick/serve.js'),fs=require('fs');
const all=JSON.parse(fs.readFileSync(process.env.SITE_FOLDER+'/page/lists.json')).lists.find(l=>/^ESN Germany: all/.test(l.name)).places;
const spot=[51.2075,10.4000],three=[['Leipzig',51.345,12.382],['Kassel',51.3185,9.4905],['Hannover',52.377,9.741]];
(async()=>{const s=await serve(50,20),b=await chromium.launch();
const run=async(places,direction,ask,hours)=>{const c=await b.newContext({viewport:{width:1366,height:768}}),p=await c.newPage();
 await p.addInitScript(k=>{const j=JSON.stringify(k);for(const n of ['germany-travel-times-v1','travel-times-v1'])if(!localStorage.getItem(n))localStorage.setItem(n,j)},{places:places.map(([n,a,o])=>({identifierText:'',name:n,weight:1,point:[Math.round(a*1e7),Math.round(o*1e7)]})),prepareViews:false,direction,...(hours?{nightApart:true,dayparts:[{name:'x',hours,weight:1}],activeDaypart:0}:{})});
 const t=Date.now();await p.goto(`http://localhost:${s.port}/`);await p.waitForFunction(()=>{const g=globalThis.germanyTravelTimes;return g&&g.tiles&&g.countedPlaces()>=1},null,{timeout:90000});
 await p.evaluate(()=>germanyTravelTimes.map.jumpTo({center:[10.4,51.2],zoom:8}));
 const out=[];for(const [n,a,o] of ask){await p.evaluate(([a,o])=>germanyTravelTimes.map.jumpTo({center:[o,a],zoom:11}),[a,o]);
  const v=await p.waitForFunction(([a,o])=>{const g=germanyTravelTimes,t=g.tileAtPoint(a,o);if(t<0)return 'no tile';const v=g.valueOfTile(t);return g.isComplete()&&v!=null&&v===v?'v'+v:0},[a,o],{timeout:60000}).then(h=>h.jsonValue()).catch(()=>'?');out.push(n+' '+v)}
 await c.close();return[Math.round((Date.now()-t)/1000)+' s',...out]};
 for(const h of [null,[15]]){for(const q of three)console.log('from',q[0],'to spot',h,await run([q],'from',[['spot',...spot]],h));
 console.log('spot, direction to',h,JSON.stringify(await run([['Spot',...spot]],'to',three,h)))}
 console.log('spot, from (way back)',JSON.stringify(await run([['Spot',...spot]],'from',three)));
 for(const d of ['to','from'])console.log('49, spot',d,JSON.stringify(await run([['Spot',...spot]],d,all.map(x=>[x.name,x.latitude,x.longitude]))));
 await b.close();s.close()})();
