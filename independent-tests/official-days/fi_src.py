import zipfile,csv,io,sys
from collections import defaultdict
z=zipfile.ZipFile(sys.argv[1]);rd=lambda n:csv.DictReader(io.TextIOWrapper(z.open(n),"utf-8-sig"))
A={r["agency_id"]:r["agency_name"] for r in rd("agency.txt")}
R={r["route_id"]:r for r in rd("routes.txt") if r["route_type"]=="2" or 100<=int(r["route_type"])<118}
T={}
for t in rd("trips.txt"):
    if t["route_id"] in R:T[t["trip_id"]]=t
print(len(R),"rail routes",len(T),"trips")
sv={t["service_id"] for t in T.values()};D=defaultdict(set);C={}
for r in rd("calendar.txt"):
    if r["service_id"] in sv:C[r["service_id"]]=r
for r in rd("calendar_dates.txt"):
    if r["service_id"] in sv:D[r["service_id"]].add((r["date"],r["exception_type"]))
def runs(s,d,wd):
    if (d,"1") in D[s]:return True
    if (d,"2") in D[s]:return False
    c=C.get(s);return bool(c and c["start_date"]<=d<=c["end_date"] and c[wd]=="1")
K={i for i,t in T.items() if runs(t["service_id"],"20270108","friday")};print("on 8 Jan",len(K))
f=z.open("stop_times.txt");h=next(csv.reader([f.readline().decode("utf-8-sig")]));it,isq,idp,ist=(h.index(x) for x in("trip_id","stop_sequence","departure_time","stop_id"))
first={};last={}
for l in f:
    if l.count(b'"'):p=next(csv.reader([l.decode()]))
    else:p=l.decode().rstrip("\r\n").split(",")
    i=p[it]
    if i in K:
        q=int(p[isq])
        if i not in first or q<first[i][0]:first[i]=(q,p[idp].zfill(8)[:5],p[ist])
        if i not in last or q>last[i][0]:last[i]=(q,p[idp].zfill(8)[:5],p[ist])
N={r["stop_id"]:r["stop_name"] for r in rd("stops.txt")}
W={"05:51","05:55","06:51","06:55","07:51","07:55","08:20","08:22","02:06","02:18","02:48","03:18","03:48","26:06","26:18"}
for i in K:
    if first[i][1] in W:
        t=T[i];s=t["service_id"];r=R[t["route_id"]];x=sorted(d for d,e in D[s] if e=="1")
        print(first[i][1],N[first[i][2]],">",N[last[i][2]],last[i][1],"|",A.get(r["agency_id"]),r["route_short_name"],i,"svc",s,"dates",len(x),x[:3],x[-2:],{k:C[s][k] for k in C[s] if k!="service_id"} if s in C else "")
