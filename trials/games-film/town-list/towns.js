const {chromium}=require('playwright'),serve=require('../../../checks/site/yardstick/serve.js'),fs=require('fs');
(async()=>{const s=await serve(50,20),b=await chromium.launch();
const go=async(name,places,direction,center,zoom,hash='',max=null)=>{const c=await b.newContext({viewport:{width:1366,height:768},permissions:['clipboard-read','clipboard-write']}),p=await c.newPage();
 if(places)await p.addInitScript(k=>{const j=JSON.stringify(k);for(const n of ['germany-travel-times-v1','travel-times-v1','travel-times-trial-v1'])if(!localStorage.getItem(n))localStorage.setItem(n,j)},{places:places.map(([n,a,o])=>({identifierText:'',name:n,weight:1,point:[Math.round(a*1e7),Math.round(o*1e7)]})),prepareViews:false,direction,...(max?{filterMinutes:max}:{})});
 await p.goto(`http://localhost:${s.port}/trial/${hash}`);await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.countedPlaces()>=1,null,{timeout:150000});
 await p.evaluate(([c,z])=>germanyTravelTimes.map.jumpTo({center:c,zoom:z}),[center,zoom]);await p.waitForTimeout(3000);
 await p.waitForFunction(()=>germanyTravelTimes.isComplete(),null,{timeout:180000});await p.evaluate(()=>document.getElementById('townListButton').click());
 let last=-1,same=0;for(let i=0;i<60&&same<3;i++){await p.waitForTimeout(1500);const n=await p.evaluate(()=>document.getElementById('townListNote').textContent);same=(n===last&&!/Still|Loading/.test(n))?same+1:0;last=n}
 const r=await p.evaluate(()=>{const {rows,heading}=germanyTravelTimes.townRows();return{n:rows.length,heading,note:document.getElementById('townListNote').textContent,first:rows.slice(0,14).map(r=>[r.town.name,r.region,r.time,r.isAbout,r.town.nearby,r.town.people].join('|')),big:rows.filter(r=>r.town.people>=100000).slice(0,8).map(r=>r.town.name+' '+r.time)}});
 console.log('==',name,JSON.stringify(r,null,0));
 if(name==='three'){await p.screenshot({path:S0+'/list.png'});
  const t=await p.evaluate(async()=>{const m=await import('./townlist.js'),towns=await m.everyTown(),t0=performance.now(),rows=towns;const html='<table>'+rows.map(t=>`<tr><td>${t.name}</td><td>1:23</td><td>${t.nearby}</td><td>${t.people}</td></tr>`).join('')+'</table>',t1=performance.now();await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob(['chat words'],{type:'text/plain'}),'text/html':new Blob([html],{type:'text/html'})})]);const t2=performance.now(),i=(await navigator.clipboard.read())[0];return{rows:rows.length,types:i.types,make:Math.round(t1-t0),write:Math.round(t2-t1),MB:html.length/1e6,plain:await(await i.getType('text/plain')).text(),back:(await(await i.getType('text/html')).text()).split('<tr').length-1}}).catch(e=>e.message);console.log('clipboard',JSON.stringify(t))}
 await c.close()};
const S0=process.argv[2];
await go('three',[['Leipzig',51.345,12.382],['Kassel',51.3185,9.4905],['Hannover',52.377,9.741]],'from',[10.4,51.2],5.6).catch(e=>console.log(e.message.slice(0,300)));
await go('home',[['Work',52.5219,13.4132],['University',52.4009,13.0590]],'to',[13.3,52.45],8.5,'',60).catch(e=>console.log(e.message.slice(0,300)));

await b.close();s.close()})();
