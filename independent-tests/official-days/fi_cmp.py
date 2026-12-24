# Usage: python3 -I fi_cmp.py <dump prefix> <folder with digitraffic files> ; the map's Finnish trains against the railway's open interface (rata.digitraffic.fi), all stations of every passenger train
import json,sys
from collections import Counter,defaultdict
P,F=sys.argv[1:3];N=json.load(open(P+"_names.json"));st={s["stationShortCode"]:(s["stationName"],s["latitude"],s["longitude"]) for s in json.load(open(F+"/fi_st.json"))}
from math import hypot,cos,radians
f=lambda t:"%02d:%02d"%(t//60%24,t%60)
def near(i,c):
    a=N[i];b=st[c];return hypot(a[1]-b[1],(a[2]-b[2])*cos(radians(a[1])))*111<1.5
for k,d in(("weekday","2027-01-07"),("friday","2027-01-08"),("saturday","2027-01-02"),("sunday","2027-01-03")):
    off=[]
    for t in json.load(open(f"{F}/fi_{d}.json")):
        if t["trainCategory"] not in("Long-distance","Commuter") or t["cancelled"]:continue
        r=[(x["stationShortCode"],x["type"],(int(x["scheduledTime"][11:13])*60+int(x["scheduledTime"][14:16])+(int(x["scheduledTime"][8:10])-int(d[8:]))*1440+120)) for x in t["timeTableRows"] if x.get("commercialStop") and not x["cancelled"]]
        if len(r)>1:off.append((t["trainType"]+str(t["trainNumber"])+t.get("commuterLineID",""),r))
    ours=[]
    for l in open(f"{P}_{k}.txt"):
        v=list(map(int,l.split()))
        if v[0]==2:ours.append(v)
    ix=defaultdict(list)
    for j,v in enumerate(ours):ix[v[2]//60%1440].append(j)
    c=Counter();used=set();miss=[];part=[]
    for n,r in off:
        dep=next(x for x in r if x[1]=="DEPARTURE");arr=[x for x in r if x[1]=="ARRIVAL"][-1];best=None
        for j in ix[dep[2]%1440]:
            v=ours[j]
            if j in used or not near(v[1],dep[0]):continue
            ok=0;arrs=[x for x in r if x[1]=="ARRIVAL"];tm={}
            for i in range(3,len(v),3):tm.setdefault(v[i+1]//60%1440,[]).append(v[i])
            ok=sum(any(near(q,x[0]) for q in tm.get(x[2]%1440,())) for x in arrs)/len(arrs)
            if best is None or ok>best[0]:best=(ok,j)
        if not best:miss.append((n,dep[0],f(dep[2]),arr[0],f(arr[2])));continue
        used.add(best[1]);c["all arrivals equal" if best[0]==1 else "80%+" if best[0]>=.8 else "less"]+=1
        if best[0]<1:part.append((n,round(best[0],2),dep[0],f(dep[2])))
    ex=[v for j,v in enumerate(ours) if j not in used]
    print(k,d,"official",len(off),"map trains",len(ours),dict(c),"official only",len(miss),"map only",len(ex))
    print("   official only",miss[:14]);print("   partly",part[:8]);print("   map only",[(N[v[1]][0],f(v[2]//60),N[v[-3]][0],f(v[-2]//60)) for v in ex if not 3600<=v[2]<7200 and v[2]<90000])
