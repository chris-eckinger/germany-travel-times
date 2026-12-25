"""Idea 44, step 1: python3 -I first_level.py <page folder, docs/page of 29edef6> <new file.mjs>
Makes a Node program from the page's own regionhelper.js (nothing copied by hand). Then, for one country (numbers of its stops: Germany 0 247160, others after it in the order of countries.json):
  P=<page folder> node <file.mjs> FIRST END PLACES STEP WAY(1 from, 0 to) OUT
It searches the place's region, then the shared table, then every region with stops of the country, Monday to Thursday, "Overall", waiting included, without the set of Paris and Lyon, and writes
OUT.near (average time at every stop of the shared table), OUT.truth (at every STEP-th stop of the country after the full search) and OUT.json. Step 2: first_level_judge.py."""
import sys, pathlib
source = (pathlib.Path(sys.argv[1]) / "regionhelper.js").read_text(encoding="utf-8"); first, last = source.index("const DAY_SECONDS"), source.index("self.onmessage")
HEAD = r'''import fs from "fs"; const P=process.env.P;
const settings={tilesPerEvaluationStep:16384}, fetchDataFile=async f=>new Uint8Array(fs.readFileSync(P+"/"+f)), noteUsualSpeed=()=>{}, onTrickling=()=>{}, release=()=>{}, ofFeed=(a,b)=>b, walkFrom=()=>()=>1e8;
'''
TAIL = r'''
const r=JSON.parse(fs.readFileSync(P+"/regions.json")), un=async f=>new Uint8Array(await new Response(new Blob([await fetchDataFile(f)]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
const [,,FROM,HOME,PLACES,STEP,WAY,OUT]=process.argv, from=+FROM,home=+HOME, way=+WAY, reg=await un(r.partOfStation), num=new Int32Array(reg.length), cnt=new Int32Array(r.regions.length);
for(let s=0;s<reg.length;s++)num[s]=cnt[reg[s]]++;
await jobs.start({engineFile:r.engine,changeRows:r.rows,usualSpeed:0});
let seed=7; const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648, MOST=70000;
const partOf=n=>({file:r.regions[n].file,days:[0,0,0],ticket:0,isShared:false,mostEntries:MOST}), sharedPart={file:r.shared.all,days:[0,0,0],ticket:0,isShared:true,mostEntries:MOST};
const stopsAsTiles=list=>({count:list.length,latitudeE7:new Int32Array(list.length),longitudeE7:new Int32Array(list.length),isAbroad:new Uint8Array(list.length),offsets:Uint32Array.from({length:list.length+1},(x,i)=>i),stations:Int32Array.from(list),seconds:new Int32Array(list.length)});
const W=h=>h<6||h>19?0:h<10||h>15?.1:1/30;      // Overall: 2 x morning, 1 x day, 2 x evening, waiting included
const mean=m=>{const n=m.length/24,o=new Float32Array(n);for(let i=0;i<n;i++){let q=0;for(let h=6;h<20;h++)q+=Math.min(1440,m[24*i+h])*W(h);o[i]=q;}return o;};
const judge=[]; for(let s=from;s<home;s+=+STEP)judge.push(s);
const places=[],byReg=new Map(); while(places.length<+PLACES)places.push(from+Math.floor(rnd()*(home-from)));
const given=places.map(()=>null), after=places.map(()=>null), t={sur:0,sh:0,reg:0};
const need=[...new Set(judge.map(s=>reg[s]))];
const placesIn=new Map();places.forEach((s,i)=>{if(!placesIn.has(reg[s]))placesIn.set(reg[s],[]);placesIn.get(reg[s]).push(i);});
for(const [n,list] of placesIn){await load(partOf(n));for(const i of list){const a=await jobs.surroundings({part:partOf(n),direction:way,access:{stations:Int32Array.of(num[places[i]]),seconds:Int32Array.of(0)},tiles:null});given[i]=a.values;}}
const sh=await load(sharedPart), all=stopsAsTiles(Array.from({length:sh.stationCount},(x,i)=>i)), near=new Float32Array(places.length*sh.stationCount);
for(let i=0;i<places.length;i++){const t0=performance.now();const a=await jobs.shared({part:sharedPart,direction:way,given:[given[i]],regionsOfPairs:r.pairs});t.sh+=performance.now()-t0;after[i]=a.ofRegion;near.set(mean(evaluate(sh.room,all,{latitudeE7:0,longitudeE7:0,isAbroad:0,gaps:null})),i*sh.stationCount);}
const truth=new Float32Array(places.length*judge.length);
for(const n of need){const at=[];judge.forEach((s,k)=>{if(reg[s]===n)at.push(k);});const T=stopsAsTiles(at.map(k=>num[judge[k]]));const part=await load(partOf(n));
 for(let i=0;i<places.length;i++){const own=reg[places[i]]===n;search(part,way===1?1:0,way,own?{stations:Int32Array.of(num[places[i]]),seconds:Int32Array.of(0)}:null,after[i].get(n)?[after[i].get(n)]:[]);const m=mean(evaluate(part.room,T,{latitudeE7:0,longitudeE7:0,isAbroad:0,gaps:null}));at.forEach((k,q)=>{truth[i*judge.length+k]=m[q];});}}
fs.writeFileSync(OUT+".near",Buffer.from(near.buffer));fs.writeFileSync(OUT+".truth",Buffer.from(truth.buffer));
fs.writeFileSync(OUT+".json",JSON.stringify({places,judge,shared:sh.stationCount,regJudge:judge.map(s=>reg[s]),regPlace:places.map(s=>reg[s])}));
console.log("shared stations",sh.stationCount,"judged",judge.length,"regions",need.length,"shared search ms per place",(t.sh/places.length).toFixed(0));
'''
pathlib.Path(sys.argv[2]).write_text(HEAD + source[first:last] + TAIL, encoding="utf-8")
