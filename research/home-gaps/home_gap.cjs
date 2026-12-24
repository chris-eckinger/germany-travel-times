// What the card says about missing timetables when the visitor's own place, not the tapped spot, lies where buses are missing.
// node home_gap.cjs <absolute path of a checkout with docs/trial/>
const W=process.argv[2]; const { serve, address }=require(W+"/checks/site/serve.js"), pw=require("playwright");
const HOMES={ "Terchová SK":[19.030,49.2585], "Žilina SK":[18.7462,49.2266], "Bratislava SK":[17.1077,48.1486], "Brno CZ":[16.607,49.195] }, SPOTS={ "Praha":[14.437,50.083], "Dresden":[13.732,51.040] };
(async()=>{ const server=await serve(W+"/docs"), browser=await pw.chromium.launch(); try{
 for(const hash of ["#countries=czechia,slovakia","#trials=1&gaps=near&countries=czechia,slovakia"]) for(const [home,p] of Object.entries(HOMES)){
  const tab=await (await browser.newContext({viewport:{width:1366,height:768}})).newPage(); await tab.goto(address+"trial/"+hash);
  const settled=n=>tab.waitForFunction(n=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady()&&germanyTravelTimes.countedPlaces()===n&&germanyTravelTimes.isComplete(),n,{timeout:180000}); await settled(0);
  const tap=([lng,lat])=>tab.evaluate(([lng,lat])=>{const{map}=germanyTravelTimes,lngLat={lng,lat};map.jumpTo({center:lngLat,zoom:9});map.fire("click",{lngLat,point:map.project(lngLat),originalEvent:new MouseEvent("click")});},[lng,lat]);
  await tap(p); await tab.waitForTimeout(8000); console.log("##",hash,home,"| own card before adding:",(await tab.locator("#selectionCard").innerText()).replace(/\s+/g," "));
  await tab.evaluate(()=>{document.getElementById("addPlaceButton").click();document.getElementById("selectionClose").click();}); await settled(1);
  for(const [n,s] of [["the home itself",p],...Object.entries(SPOTS)]){ await tap(s); await tab.waitForTimeout(6000); console.log("  ",n,":",(await tab.locator("#selectionCard").innerText()).replace(/\s+/g," ")); }
  await tab.close(); } }finally{await browser.close();server.kill();} })().catch(e=>{console.error(e);process.exit(1)});
