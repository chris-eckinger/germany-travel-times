# New Romanian files by train number: days in the map, in the source, in the book; and all trains that cross midnight and do not run daily.
import gzip,io,contextlib,sys,re
from collections import defaultdict
S,B=sys.argv[1:3];h={"__name__":"x"};sys.argv=["x",S]
with contextlib.redirect_stdout(io.StringIO()):exec(open(S+"/ro_pat.py").read(),h)
F=defaultdict(lambda:defaultdict(list))
for i,k in enumerate(("weekday","friday","saturday","sunday")):
    for l in gzip.open(f"{B}/trip-facts-{k}.tsv.gz","rt"):
        r=l.rstrip("\n").split("\t")
        if r[0]!="trip_id":F[re.sub(r"\D","",r[2])]["RFSU"[i]].append(r[0])
g=h["g"];pat=lambda c:"".join(str(int(c[i]>0)) for i in range(1,8))
def show(n):
    ids=[i for i in g["fi"] if re.search(r"\d+",g["K2"][i][1]) and re.search(r"\d+",g["K2"][i][1])[0]==n]
    print(n,"map",{d:len(v) for d,v in F[n].items()},"source",pat(h["W"][n]),[(g["fi"][i][1:],g["la"][i][1:],len(g["K2"][i][0])) for i in ids][:3],"BOOK",[t[:150] for t in h["h"]["note"].get(n,())])
for n in "18323 9551 9557 1532 10608 4538 4537 2447 9479 2010 2092 11196 11198 18757 18756 6442 9119".split():show(n)
print("== across midnight, not daily")
raw={}
import zipfile,csv
z=zipfile.ZipFile(S+"/ro_gtfs/r.zip")
for s in csv.DictReader(io.TextIOWrapper(z.open("stop_times.txt"),"utf-8-sig")):
    if int(s["arrival_time"][:2] or 0)>=24:raw[s["trip_id"]]=1
done=set()
for i in raw:
    q=re.search(r"\d+",g["K2"][i][1]);n=q and q[0]
    if n and n not in done and 0<sum(v>0 for v in h["W"][n].values())<7:done.add(n);show(n)
