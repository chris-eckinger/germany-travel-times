// Two people live in a "Bahnhofstraße 5", one in Kassel, one in Göttingen; two come from a "Neustadt". Can the list of places, the card and the copied text tell them apart? The address search is simulated (its answers are made up in its own format).
const path=require('path'),{chromium}=require('playwright'),[,,site,repo,shot]=process.argv,{serve,address}=require(path.join(repo,'checks/site/serve.js'));
const F=(p,lat,lon)=>({type:'Feature',geometry:{type:'Point',coordinates:[lon,lat]},properties:{countrycode:'DE',country:'Germany',...p}});
const A={'Bahnhofstraße 5 Kassel':F({osm_key:'place',osm_value:'house',type:'house',street:'Bahnhofstraße',housenumber:'5',postcode:'34117',city:'Kassel',state:'Hesse'},51.318,9.49),
'Bahnhofstraße 5 Göttingen':F({osm_key:'place',osm_value:'house',type:'house',street:'Bahnhofstraße',housenumber:'5',postcode:'37073',city:'Göttingen',state:'Lower Saxony'},51.536,9.93),
'Neustadt Weinstraße':F({name:'Neustadt',osm_key:'place',osm_value:'town',type:'city',state:'Rhineland-Palatinate'},49.35,8.14),
'Neustadt Orla':F({name:'Neustadt',osm_key:'place',osm_value:'town',type:'city',state:'Thuringia'},50.736,11.746),
'Bahnhofstraße 7 Kassel':F({osm_key:'place',osm_value:'house',type:'house',street:'Bahnhofstraße',housenumber:'7',postcode:'34117',city:'Kassel',state:'Hesse'},51.33,9.51),
'Neustadt Holstein':F({name:'Neustadt',osm_key:'place',osm_value:'town',type:'city',state:'Schleswig-Holstein'},54.106,10.815)};
(async()=>{const s=await serve(site),b=await chromium.launch();try{const c=await b.newContext({viewport:{width:1280,height:900}}),p=await c.newPage();
await c.route(u=>u.hostname!=='localhost',r=>{const u=new URL(r.request().url());if(u.hostname!=='photon.komoot.io')return r.abort();const f=A[u.searchParams.get('q')];return r.fulfill({json:{type:'FeatureCollection',features:f?[f]:[]},headers:{'access-control-allow-origin':'*'}})});
await p.goto(address+'trial/'+(process.env.HASH||''));await p.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000}).catch(()=>{});
for(const q of Object.keys(A)){await p.fill('#searchInput',q);await p.waitForSelector('.addResult',{timeout:15000});await p.waitForTimeout(600);const row=await p.evaluate(()=>{const x=document.querySelector('.addResult');return x.parentElement.innerText.replace(/\s+/g,' ')});if(process.env.TAP){await p.click('.searchResult');await p.waitForTimeout(2500);await p.click('#addPlaceButton')}else await p.click('.addResult');await p.waitForTimeout(2500);console.log('result: '+row)}
await p.waitForTimeout(12000);
console.log('list: '+await p.evaluate(()=>[...document.querySelectorAll('input[aria-label^="Name of place"]')].map(x=>x.value).join(' / ')));
await p.reload();await p.waitForTimeout(6000);console.log('after loading again: '+await p.evaluate(()=>[...document.querySelectorAll('input[aria-label^="Name of place"]')].map(x=>x.value).join(' / ')));if(shot)await p.screenshot({path:shot});}finally{await b.close();s.kill()}})()
