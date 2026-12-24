"""Idea 44, hour by hour: python3 -I first_level_hours.py <page folder> <new file.mjs>: like first_level.py, but the program writes 14 whole-minute values (6 to 19 h, at most 1,440) instead of the average.
EXTRA=<JSON file with stop numbers> adds places of one's own after the random ones."""
import sys, pathlib, subprocess
subprocess.run([sys.executable, "-I", str(pathlib.Path(__file__).with_name("first_level.py")), sys.argv[1], sys.argv[2]], check=True)
file = pathlib.Path(sys.argv[2]); text = file.read_text(encoding="utf-8")
for old, new in (
    ("const mean=m=>{", "const hours=m=>{const n=m.length/24,o=new Uint16Array(14*n);for(let i=0;i<n;i++)for(let h=0;h<14;h++)o[14*i+h]=Math.min(1440,m[24*i+h+6]);return o;};\nconst mean=m=>{"),
    ("near=new Float32Array(places.length*sh.stationCount)", "near=new Uint16Array(14*places.length*sh.stationCount)"),
    ("near.set(mean(evaluate(sh.room,all,{latitudeE7:0,longitudeE7:0,isAbroad:0,gaps:null})),i*sh.stationCount)", "near.set(hours(evaluate(sh.room,all,{latitudeE7:0,longitudeE7:0,isAbroad:0,gaps:null})),14*i*sh.stationCount)"),
    ("truth=new Float32Array(places.length*judge.length)", "truth=new Uint16Array(14*places.length*judge.length)"),
    ("const m=mean(evaluate(", "const m=hours(evaluate("),
    ("{truth[i*judge.length+k]=m[q];}", "{for(let h=0;h<14;h++)truth[14*(i*judge.length+k)+h]=m[14*q+h];}"),
    ("const given=places.map", "if(process.env.EXTRA)places.push(...JSON.parse(fs.readFileSync(process.env.EXTRA)));const given=places.map")):
    assert old in text, old
    text = text.replace(old, new)
file.write_text(text, encoding="utf-8")
