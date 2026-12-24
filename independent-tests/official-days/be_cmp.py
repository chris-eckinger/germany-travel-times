# Usage: python3 -I be_cmp.py <dump prefix> <unpacked KV1 export of De Lijn> ; De Lijn's buses and trams on the four days
import json,sys
from collections import defaultdict,Counter
from math import cos,radians,hypot
P,F=sys.argv[1:3];rd=lambda n:[l.rstrip("\n").split("|") for l in open(f"{F}/{n}.TMI",encoding="utf-8",errors="replace")][1:]
def wgs(x,y):
    dx=(x-155000)*1e-5;dy=(y-463000)*1e-5
    la=52.15517440+(dy*3235.65389+dx*dx*-32.58297+dy*dy*-0.2475+dx*dx*dy*-0.84978+dy**3*-0.0655+dx*dx*dy*dy*-0.01709+dx*-0.00738+dx**4*0.0053+dx*dx*dy**3*-0.00039+dx**4*dy*0.00033+dx*dy*-0.00012)/3600
    lo=5.38720621+(dx*5260.52916+dx*dy*105.94684+dx*dy*dy*2.45656+dx**3*-0.81885+dx*dy**3*0.05594+dx**3*dy*-0.05607+dy*0.01199+dx**3*dy*dy*-0.00256+dx*dy**4*0.00128+dy*dy*0.00022+dx*dx*-0.00022+dx**5*0.00026)/3600
    return la,lo
pt={r[4]:(*wgs(float(r[8]),float(r[9])),r[11]) for r in rd("POINTXXXXX")}
drive=defaultdict(dict);
for r in rd("TIMDEMRNTX"):drive[r[4],r[5],r[6]][int(r[7])]=(r[8],r[9],int(r[10] or 0),0)
valid={};
for r in rd("TIVEXXXXXX"):valid[r[4],r[5],r[6]]=(r[8],r[10])
line={r[4]:r[5] for r in rd("LINEXXXXXX")};J=rd("PUJOXXXXXX")
N=json.load(open(P+"_names.json"));near=lambda i,c:N[i][0]==pt[c][2] or hypot(N[i][1]-pt[c][0],(N[i][2]-pt[c][1])*cos(radians(51)))*111320<150
f=lambda t:"%02d:%02d"%(t//60%24,t%60)
for k,d,wd in(("weekday","2027-01-07",4),("friday","2027-01-08",5),("saturday","2027-01-02",6),("sunday","2027-01-03",7)):
    ours=[];ix=defaultdict(list)
    for l in open(f"{P}_{k}.txt"):
        v=list(map(int,l.split()))
        if v[0]==2:continue
        ix[round(v[2]/60)%1440].append(len(ours));ours.append(v)
    DV=Counter();END=Counter();lines=set();c=Counter();miss=[];ml=defaultdict(Counter)
    for r in J:
        a=valid.get((r[5],r[4],r[6]))
        if not a or not a[0]<=d<=a[1]:continue
        lines.add(r[9])
        if str(wd) not in r[8]:continue
        D=drive.get((r[9],r[12],r[11]))
        if not D:c["no driving times"]+=1;continue
        h,m,s=map(int,r[13].split(":"));t=h*3600+m*60+s;seq=[D[x] for x in sorted(D)];t0=t;arr=[]
        for a1,b,dr,wt in seq:t+=dr;arr.append((b,t));t+=wt
        first=seq[0][0];best=0;at=None
        for dd in(0,-1,1):
            for j in ix[(round(t0/60)+dd)%1440]:
                v=ours[j]
                if not near(v[1],first):continue
                mp={}
                q=sum(1 for b,ta in arr if any(near(v[i],b) and abs((v[i+1]-ta+43200)%86400-43200)<=60 for i in range(3,len(v),3)))/len(arr)
                if q>best or at is None:best=q;at=(v,mp)
        if at and best<.95:
            v=at[0];dv=[]
            for b,ta in arr:
                x=[(v[i+1]-ta+43200)%86400-43200 for i in range(3,len(v),3) if near(v[i],b)]
                if x:dv.append(min(x,key=abs)/60)
                else:DV["stop not served"]+=1
            for x in dv:DV[round(x)]+=1
            END[round(dv[-1]) if dv else None]+=1
        z="same" if best>=.95 else "mostly" if best>=.6 else "start only" if best else "not found";c[z]+=1;ml[line[r[9]]+" "+r[9]][z]+=1
        if z=="not found":miss.append((line[r[9]],pt[first][2],f(t0//60),pt[arr[-1][0]][2],f(arr[-1][1]//60)))
    print(k,d,"line directions valid",len(lines),"trips",sum(c.values()),dict(c))
    print("   lines with nothing found",[a for a,b in ml.items() if b["not found"]==sum(b.values())][:20],"by line",Counter({a:b["not found"] for a,b in ml.items()}).most_common(10))
    print("   unequal trips: minutes at the stops",DV.most_common(12),"| at the last stop",END.most_common(8))
    print("   e.g.",miss[::max(1,len(miss)//10)][:10])
