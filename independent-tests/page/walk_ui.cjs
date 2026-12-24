// node walk_trials.cjs <served folder> <out folder> <phone|laptop> [keys]: opens each trial link, presses "Show me", takes pictures
const path=require("path"),fs=require("fs"),{chromium}=require("playwright"),{serve,address}=require("./serve.js");
const [folder,out,size,only=""]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
(async()=>{const server=await serve(path.resolve(folder)),browser=await chromium.launch(),V={phone:{viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true},laptop:{viewport:{width:1366,height:768}}}[size];
const {TRIALS}=await import(path.resolve(folder,"trial/settings.js"));
for(const t of TRIALS){if(only&&!only.split(",").includes(t.key))continue;const value=t.options.map(o=>o.key).filter(k=>k!==t.default).slice(-1)[0],errors=[];
 const page=await(await browser.newContext(V)).newPage();page.on("pageerror",e=>errors.push("ERR "+e.message.slice(0,120)));page.on("console",m=>{if(m.type()==="error"&&!/Failed to load|ERR_/.test(m.text()))errors.push(m.text().slice(0,120))});
 let line=t.key+"="+value;try{await page.goto(address+"trial/#trials=1&"+t.key+"="+value);await page.waitForFunction(()=>globalThis.germanyTravelTimes&&germanyTravelTimes.isReady(),null,{timeout:60000});await page.waitForTimeout(1200);
 await page.screenshot({path:`${out}/${t.key}-1.png`});const strip=()=>page.evaluate(()=>{const s=document.getElementById("trialStrip");return s.hidden?"NO STRIP":s.innerText.replace(/\s+/g," ")});line+=" | "+await strip();
 if(await page.locator("#trialStripShow").count()){const a=Date.now();await page.click("#trialStripShow",{timeout:8000});await page.waitForTimeout(500);
  const ok=await page.waitForFunction(()=>!/Calculating/.test(document.getElementById("trialStrip").innerText),null,{timeout:60000}).then(()=>1,()=>0);line+=` | ${ok?"ready":"NOT READY"} ${((Date.now()-a)/1000).toFixed(1)}s`;await page.waitForTimeout(2500);
  await page.screenshot({path:`${out}/${t.key}-2.png`});line+=" | "+await strip()+" | "+await page.evaluate(()=>{const q=s=>{const e=document.querySelector(s);return e&&!e.hidden&&e.offsetParent?s+": "+e.innerText.replace(/\s+/g," ").slice(0,330):""};return ["#selectionCard","#legendBefore","#legendFront","#compareLegend","#dayRow","#townListText","#finderNote"].map(q).filter(Boolean).join(" ## ")})}
 }catch(e){line+=" | FAILED "+e.message.slice(0,160)}console.log(line,errors.slice(0,2).join(" / "));await page.context().close()}
await browser.close();server.kill();process.exit(0)})().catch(e=>{console.log("BROKEN",e.message);process.exit(1)});
