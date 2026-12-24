# Czech trains: the official yearly file (JR2027.ZIP, without the later changes) against the map, matched by all times at the stops.
import zipfile,re,sys
from datetime import date
from collections import Counter,defaultdict
Z,OUR=sys.argv[1:3];D={"weekday":date(2027,1,7),"friday":date(2027,1,8),"saturday":date(2027,1,2),"sunday":date(2027,1,3)}
z=zipfile.ZipFile(Z);O=[]
for f in z.namelist():
    x=z.read(f).decode("utf8","replace");b=re.search(r"<BitmapDays>(\d+)",x);a=re.search(r"<StartDateTime>(\d{4})-(\d\d)-(\d\d)",x)
    if not b:continue
    start=date(*map(int,a.groups()));L=[]
    for l in x.split("<CZPTTLocation>")[1:]:
        if ">0001<" not in l:continue
        t={q:(int(h)*60+int(m)+1440*int(o)) for q,h,m,o in re.findall(r'TimingQualifierCode="(AL[AD])">\s*<Time>(\d\d):(\d\d)[^<]*</Time>\s*<Offset>(\d+)',l)}
        if t:L.append((re.search(r"<PrimaryLocationName>([^<]*)",l)[1],t.get("ALA",t.get("ALD")),t.get("ALD",t.get("ALA"))))
    if len(L)<2:continue
    n=re.search(r"<OperationalTrainNumber>(\d+)",x);days={k for k,d in D.items() if 0<=(d-start).days<len(b[1]) and b[1][(d-start).days]=="1"}
    wk=[Counter(),Counter()]
    for i,c in enumerate(b[1]):
        w=(start.toordinal()+i-1)%7+1;wk[1][w]+=1;wk[0][w]+=c=="1"
    O.append((n[1] if n else "",L,days,"".join(str(int(wk[0][i]*2>wk[1][i]>0)) for i in range(1,8))))
print("official trains",len(O),{k:sum(k in o[2] for o in O) for k in D})
key=lambda L:(L[0][2]%1440,L[-1][1]%1440)
tot=Counter()
for k in D:
    T=defaultdict(list)
    for l in open(f"{OUR}_{k}.txt"):
        v=list(map(int,l.split()))
        if v[0]!=2:continue
        s=[v[2]//60%1440]+[x//60%1440 for i in range(3,len(v),3) for x in v[i+1:i+3]];e={s[0]}
        for i in range(3,len(v),3):e|={v[i+1]//60%1440,v[i+2]//60%1440}
        T[v[2]//60%1440].append((e,v,[0]));
    al=[t for x in T.values() for t in x];E=defaultdict(list)
    for i,(e,v,h) in enumerate(al):
        for m in e:E[m].append(i)
    def best(L):
        c=Counter()
        for _,a,d in L:
            for i in set(E.get(a%1440,()))|set(E.get(d%1440,())):c[i]+=1
        return max(((n/len(L),n/max(len(L),(len(al[i][1])-2)//3+1),i) for i,n in c.most_common(6)),default=(0,0,None))
    C=Counter();P=defaultdict(Counter);wrong=[];missing=[]
    for o in O:
        if len(o[1])<4:continue
        q,r,i=best(o[1])
        if k in o[2]:
            a="same" if q>=.8 else "not found";C[a]+=1;P[o[3]][a]+=1
            if i is not None and q>=.8:al[i][2][0]=1
            if a!="same":missing.append(o)
    # trains of the map without an official one that day, but with one on other days
    R=defaultdict(list)
    for o in O:
        if k not in o[2] and len(o[1])>=4:R[key(o[1])].append(o)
    rest=[t for t in al if not t[2][0] and len(t[1])>=12]
    for e,v,h in rest:
        for o in R.get((v[2]//60%1440,v[-2]//60%1440),()):
            if sum((a%1440 in e or d%1440 in e) for _,a,d in o[1])>=.9*len(o[1]):wrong.append(o);break
    C["on the map, not matched"]=len(rest);C["official on another day only"]=len(wrong);print("==",k,"map",len(al),dict(C));print("  by week pattern, not found:",{p:dict(c) for p,c in sorted(P.items(),key=lambda x:-x[1]["not found"])[:9]})
    f=lambda t:"%02d:%02d"%(t//60%24,t%60)
    for o in wrong[:12]:print("    another day:",o[0],o[1][0][0],f(o[1][0][2]),o[1][-1][0],f(o[1][-1][1]),"week",o[3],sorted(o[2]))
    for o in missing[::max(1,len(missing)//6)][:6]:print("    not found:",o[0],o[1][0][0],f(o[1][0][2]),o[1][-1][0],f(o[1][-1][1]),"week",o[3])
