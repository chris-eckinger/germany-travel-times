// The gap line for a visitor's own place without a stop near (trial gaps=near), on phone and laptop. node home_line_check.cjs <checkout with docs/trial/>
const W=process.argv[2]; const { serve, address }=require(W+"/checks/site/serve.js"), pw=require("playwright");
const T=[19.030,49.2585], Z=[18.7462,49.2266], B=[17.1077,48.1486], R=[16.607,49.195], PRAHA=[14.437,50.083], DRESDEN=[13.732,51.040], KOSICE=[21.2575,48.7205], LINE="Regional buses around";
const SENTENCES=/missing|may be missing/g;
const CASES=[["village",[T],"near",true],["city with trains",[Z],"near",false],["Bratislava",[B],"near",false],["Brno",[R],"near",false],["village and Brno",[T,R],"near",true],["village, trial off",[T],"off",false]];
let good=0, all=0; const say=(ok,text)=>{ all++; if(ok) good++; console.log(ok?"ok  ":"FAIL",text); };
(async()=>{ const server=await serve(W+"/docs"), browser=await pw.chromium.launch(); try{
 for(const [size,screen] of [["phone",{viewport:{width:390,height:844},isMobile:true,hasTouch:true}],["laptop",{viewport:{width:1366,height:768}}]]) for(const [name,homes,gaps,isSaid] of CASES){
  const tab=await (await browser.newContext(screen)).newPage(), errors=[]; tab.on("pageerror",(e)=>errors.push(e.message)); await tab.goto(address+"trial/#trials=1&gaps="+gaps+"&countries=czechia,slovakia");
  const settled=(n)=>tab.waitForFunction((n)=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady()&&germanyTravelTimes.countedPlaces()===n&&germanyTravelTimes.isComplete(),n,{timeout:180000}); await settled(0);
  const tap=([lng,lat])=>tab.evaluate(([lng,lat])=>{const{map}=germanyTravelTimes,lngLat={lng,lat};map.jumpTo({center:lngLat,zoom:9});map.fire("click",{lngLat,point:map.project(lngLat),originalEvent:new MouseEvent("click")});},[lng,lat]);
  for(const [i,p] of homes.entries()){ await tap(p); await tab.waitForFunction(()=>!document.getElementById("selectionCard").hidden&&!document.getElementById("addPlaceButton").disabled); await tab.waitForTimeout(1500); await tab.evaluate(()=>{document.getElementById("addPlaceButton").click();document.getElementById("selectionClose").click();}); await settled(i+1); }
  for(const [spot,s] of [["Praha",PRAHA],["Dresden",DRESDEN],["Košice",KOSICE]]){ await tap(s); await tab.waitForTimeout(5000); const text=(await tab.locator("#selectionCard").innerText()).replace(/\s+/g," "), count=(text.match(SENTENCES)||[]).length, wide=await tab.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   say(text.includes(LINE)===isSaid && count<=1 && wide<=0 && !errors.length, [size,name,"→",spot,"| sentences",count,errors.join(";")].join(" ")); if(size==="phone"||text.includes(LINE)!==isSaid) console.log("      ",text.slice(0,420)); }
  if(name==="village"){ await tap(PRAHA); await tab.waitForTimeout(3000); if(process.argv[3]) await tab.screenshot({path:process.argv[3]+"/home-"+size+".png"}); }
  await tab.close(); } console.log(good+" of "+all); }finally{await browser.close();server.kill();} })().catch((e)=>{console.error(e);process.exit(1)});
