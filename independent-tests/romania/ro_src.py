import zipfile,csv,io,json,sys
from collections import Counter,defaultdict
S=sys.argv[1];z=zipfile.ZipFile(S+"/ro_gtfs/r.zip");rd=lambda n:csv.DictReader(io.TextIOWrapper(z.open(n),"utf-8-sig"))
run=defaultdict(set)
for r in rd("calendar_dates.txt"):
    if r["exception_type"]=="1":run[r["service_id"]].add(r["date"])
R={r["route_id"]:r for r in rd("routes.txt")};sn={s["stop_id"]:s["stop_name"] for s in rd("stops.txt")};K={}
for t in rd("trips.txt"):
    d=run[t["service_id"]]
    if d&{"20270113","20270114"}:K[t["trip_id"]]=(d,R[t["route_id"]]["route_short_name"],R[t["route_id"]]["agency_id"])
st=defaultdict(list);m=lambda x:int(x[:2])*60+int(x[3:5])
for s in rd("stop_times.txt"):
    if s["trip_id"] in K:st[s["trip_id"]].append((int(s["stop_sequence"]),sn[s["stop_id"]],m(s["departure_time"]),m(s["arrival_time"])))
src=Counter();lab={}
for i,v in st.items():
    v.sort();k=(v[0][1],v[0][2]%1440,v[-1][1],v[-1][3]%1440)
    if "20270114" in K[i][0]:src[k]+=1;lab[k]=K[i][1:]
D=json.load(open(S+"/ro_trips.json"));N=D["names"];our=Counter();mo={}
for t in D["weekday"]:
    if not 3600<=t[1][2]<90000:continue
    k=(N[t[1][0]],t[1][2]//60%1440,N[t[-1][1]],t[-1][3]//60%1440);our[k]+=1;mo[k]=t[0]
f=lambda k:"%s %02d:%02d > %s %02d:%02d"%(k[0],k[1]//60,k[1]%60,k[2],k[3]//60,k[3]%60)
print("source",sum(src.values()),"ours",sum(our.values()),"same",sum((src&our).values()),"twice in ours",sum(v-1 for v in our.values() if v>1),"twice in source",sum(v-1 for v in src.values() if v>1))
a=list((our-src).elements());b=list((src-our).elements());print("only ours",len(a),Counter(mo[k] for k in a),Counter((k[0],k[2]) for k in a).most_common(12));[print("  ",f(k),"mode",mo[k]) for k in sorted(a)[::max(1,len(a)//25)]]
print("only source",len(b),Counter(lab[k][1] for k in b));[print("  ",f(k),*lab[k]) for k in sorted(b)[::max(1,len(b)//25)]]
print("=== which dates do our extra trips have in the source")
K2={}
for t in rd("trips.txt"):K2[t["trip_id"]]=(run[t["service_id"]],R[t["route_id"]]["route_short_name"])
fi={};la={}
for s in rd("stop_times.txt"):
    i=s["trip_id"];q=int(s["stop_sequence"])
    if i not in fi or q<fi[i][0]:fi[i]=(q,sn[s["stop_id"]],m(s["departure_time"])%1440)
    if i not in la or q>la[i][0]:la[i]=(q,sn[s["stop_id"]],m(s["arrival_time"])%1440)
by=defaultdict(set);nm={}
for i in fi:k=(*fi[i][1:],*la[i][1:]);by[k]|=K2[i][0];nm[k]=K2[i][1]
test=["20270104","20270105","20270106","20270107","20270108","20270111","20270112","20270113","20270114","20270121","20270204"]
c=Counter();ex=defaultdict(list)
for k in a:
    d=by.get(k)
    s="no such trip in the source" if not d else "%s; %s"%("runs on 7 Jan" if "20270107" in d else "not on 7 Jan","runs on 14 Jan" if "20270114" in d else "not on 14 Jan")
    c[s]+=1;ex[s].append(k)
print(c)
for s in ex:
    print("--",s)
    for k in ex[s][::max(1,len(ex[s])//10)]:print("  ",f(k),nm.get(k),[x[4:] for x in test if x in by.get(k,())])
print("source trips per day",{d:sum(d in v[0] for v in K2.values()) for d in test})
