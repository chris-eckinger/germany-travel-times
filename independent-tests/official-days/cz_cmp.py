import json,re,sys,unicodedata
from array import array
from collections import Counter,defaultdict
OUR,K=sys.argv[1:3]
def norm(s):
    s=unicodedata.normalize("NFKD",s);return re.sub(r"[^a-z0-9]","","".join(c for c in s if not unicodedata.combining(c)).lower())
last=lambda s:"~"+norm(s.split(",")[-1])
ids={};I=lambda s:ids.setdefault(s,len(ids))
N=[(I(norm(x[0])),I(last(x[0]))) for x in json.load(open(OUR+"_names.json"))]
E=defaultdict(lambda:array("i"));n=0
for l in open(f"{OUR}_{K}.txt"):
    v=list(map(int,l.split()));e={(v[1],v[2]//60%1440)}
    for i in range(3,len(v),3):e.add((v[i],round(v[i+1]/60)%1440));e.add((v[i],v[i+2]//60%1440))
    for s,t in e:
        for h in set(N[s]):E[h*1440+t].append(n)
    n+=1
cache={}
def ev(s):
    if s not in cache:cache[s]=(ids.get(norm(s)),ids.get(last(s.rstrip(","))))
    return cache[s]
def best(p):
    c=Counter();L=[x.split("@") for x in p.split(";")]
    for name,a,d in L:
        h=set()
        for t in {x for x in(a,d) if x}:
            for i in ev(name):
                if i is not None:h.update(E.get(i*1440+int(t)%1440,()))
        c.update(h)
    return c.most_common(1)[0][1]/len(L) if c else 0
keys=set();out=open(f"{OUR}_q_{K}.txt","w")
for d in [K]+[x for x in("weekday","friday","saturday","sunday") if x!=K]:
    for l in open(f"{OUR}_off_{d}.txt"):
        r=l.rstrip("\n").split("\t")
        if r[0] in keys:continue
        keys.add(r[0]);P=r[5].split(";")
        if d!=K and len(P)<5:continue
        out.write("\t".join([r[0],"runs" if d==K else "not",str(round(best(r[5]),3)),*r[1:5],str(len(P)),P[0],P[-1]])+"\n")
