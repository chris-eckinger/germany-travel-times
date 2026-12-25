"""Idea 47: python3 -I first_level_own.py <page folder> <new file.mjs>: like first_level_hours.py (same arguments, same places), but the program writes OUT.one: the hours after the search of the place's own region alone, before the shared table."""
import sys, pathlib, subprocess
subprocess.run([sys.executable, "-I", str(pathlib.Path(__file__).with_name("first_level_hours.py")), sys.argv[1], sys.argv[2]], check=True)
file = pathlib.Path(sys.argv[2]); text = file.read_text(encoding="utf-8"); at = text.index("const given=places.map(()=>null)"); file.write_text(text[:at] + r'''const one=new Uint16Array(14*places.length*judge.length).fill(65535);
for(let i=0;i<places.length;i++){const s=places[i],n=reg[s],at=[];judge.forEach((q,k)=>{if(reg[q]===n)at.push(k);});if(!at.length)continue;
 const part=await load(partOf(n));search(part,way===1?1:0,way,{stations:Int32Array.of(num[s]),seconds:Int32Array.of(0)},[]);const T=stopsAsTiles(at.map(k=>num[judge[k]]));const m=hours(evaluate(part.room,T,{latitudeE7:0,longitudeE7:0,isAbroad:0,gaps:null}));
 at.forEach((k,q)=>{for(let h=0;h<14;h++)one[14*(i*judge.length+k)+h]=m[14*q+h];});}
fs.writeFileSync(OUT+".one",Buffer.from(one.buffer));fs.writeFileSync(OUT+".onejson",JSON.stringify(places));
''', encoding="utf-8")
