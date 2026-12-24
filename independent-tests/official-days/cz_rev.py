# Trips of the map without an official trip on that kind of day: does the official timetable have them on another one?
import json,re,sys,unicodedata
from array import array
from collections import Counter,defaultdict
OUR,K=sys.argv[1:3]
def norm(s):
    s=unicodedata.normalize("NFKD",s);return re.sub(r"[^a-z0-9]","","".join(c for c in s if not unicodedata.combining(c)).lower())
last=lambda s:"~"+norm(s.rstrip(",").split(",")[-1])
ids={};I=lambda s:ids.setdefault(s,len(ids))
NM=json.load(open(OUR+"_names.json"));N=[tuple({I(norm(x[0])),I(last(x[0]))}) for x in NM];cache={}
def index(files,skip):
    E=defaultdict(lambda:array("i"));R=[]
    for d in files:
        for l in open(f"{OUR}_off_{d}.txt"):
            r=l.rstrip("\n").split("\t")
            if r[0] in skip:continue
            skip.add(r[0]);n=len(R);R.append((r[0],r[1],r[2],r[3][:60]));e=set()
            for x in r[5].split(";"):
                a,b,c=x.split("@")
                if a not in cache:cache[a]=tuple({ids.get(norm(a)),ids.get(last(a))}-{None})
                for t in(b,c):
                    if t:
                        for i in cache[a]:e.add(i*1440+int(t)%1440)
            for h in e:E[h].append(n)
    return E,R
def best(E,ev):
    c=Counter()
    for s,ts in ev:
        h=set()
        for t in ts:
            for i in N[s]:h.update(E.get(i*1440+t,()))
        c.update(h)
    if not c:return 0,None
    n,v=c.most_common(1)[0];return v/len(ev),n
skip=set();E,R=index([K],skip);bad=[];C=Counter()
for l in open(f"{OUR}_{K}.txt"):
    v=list(map(int,l.split()))
    ev=[(v[1],{v[2]//60%1440})]+[(v[i],{v[i+1]//60%1440,round(v[i+1]/60)%1440,v[i+2]//60%1440}) for i in range(3,len(v),3)]
    if v[0]==2:C["trains, not compared here"]+=1;continue
    q,_=best(E,ev);C["same" if q>=.8 else "partly" if q>=.4 else "none"]+=1
    if q<.8:bad.append((q,ev))
del E,R
E,R=index([x for x in("weekday","friday","saturday","sunday") if x!=K],skip);H=Counter();ex=[]
for q,ev in bad:
    if len(ev)<4:continue
    p,n=best(E,ev)
    if p>=.95 and p>q+.2:H[R[n][1],R[n][2]]+=1;ex.append([R[n],NM[ev[0][0]][0],min(ev[0][1]),NM[ev[-1][0]][0],round(q,2)])
print("==",K,dict(C),"| official only on another kind of day:",len(ex),H.most_common(14));json.dump(ex,open(f"{OUR}_wrong_{K}.json","w"))
for e in ex[::max(1,len(ex)//8)]:print("   ",e)
