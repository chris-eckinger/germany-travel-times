"""Idea 45: python3 -I first_level_time.py <page folder> <new file.mjs>: like first_level.py, but the program only measures the time for a list, one core, second of two rounds counts."""
import sys, pathlib, subprocess
subprocess.run([sys.executable, "-I", str(pathlib.Path(__file__).with_name("first_level.py")), sys.argv[1], sys.argv[2]], check=True)
file = pathlib.Path(sys.argv[2]); text = file.read_text(encoding="utf-8"); at = text.index("const given=places.map"); file.write_text(text[:at] + r'''// time only: a list, one core, files already read once
const clock=()=>performance.now()/1000, acc=i=>({stations:Int32Array.of(num[places[i]]),seconds:Int32Array.of(0)});
const placesIn=new Map();places.forEach((s,i)=>{if(!placesIn.has(reg[s]))placesIn.set(reg[s],[]);placesIn.get(reg[s]).push(i);});
const allRegions=r.regions.map((x,i)=>i), home2=[...new Set(judge.map(s=>reg[s]))];
const wanted=n=>({...partOf(n)}), given=[], after=[];
for(let round=0;round<2;round++){
 let t0=clock(); for(const [n,list] of placesIn){const a=await jobs.surroundingsOfPlaces({part:partOf(n),direction:way,places:list.map(i=>({access:acc(i),given:[]}))});list.forEach((i,k)=>given[i]=a.values[k]);} const t1=clock();
 const part=await load(sharedPart,engine.places_at_once()), all=stopsAsTiles(Array.from({length:part.stationCount},(x,i)=>i)), list=Array.from({length:part.count},(x,i)=>i); const t2=clock();
 let ev=0; searchPlaces(part,0,way,places.map((p,i)=>({access:null,given:[given[i]]})),i=>{const v=valuesAt(part,way,list);after[i]=byRegion(v,way,r.pairs);const q=clock();mean(evaluate(part.room,all,{latitudeE7:0,longitudeE7:0,isAbroad:0,gaps:null}));ev+=clock()-q;}); const t3=clock();
 for(const [n,l] of placesIn){const p=await load(partOf(n),engine.places_at_once());searchPlaces(p,way===1?1:0,way,l.map(i=>({access:acc(i),given:after[i].get(n)?[after[i].get(n)]:[]})),()=>{});} const t4=clock();
 let load_=0; for(const n of home2){const q=clock();const p=await load(partOf(n),engine.places_at_once());load_+=clock()-q;searchPlaces(p,way===1?1:0,way,places.map((s,i)=>({access:reg[s]===n?acc(i):null,given:after[i].get(n)?[after[i].get(n)]:[]})),()=>{});} const t5=clock();
 console.log('places',places.length,'own regions',placesIn.size,'| 1 surroundings',(t1-t0).toFixed(2),'| 2 shared: load',(t2-t1).toFixed(2),'search',(t3-t2-ev).toFixed(2),'averages',ev.toFixed(2),'| 3 own regions again',(t4-t3).toFixed(2),'| first level together',(t4-t0).toFixed(2),'|| all',home2.length,'regions of the country for all places',(t5-t4).toFixed(2),'(loading',load_.toFixed(2)+')');
}
''', encoding="utf-8")
