# Usage: python3 -I dk_cmp.py <dump prefix> <DSB timetable.pdf ...> ; the railway's printed timetable (columns with days of running) against the map
import subprocess,re,html,json,sys,unicodedata
from collections import Counter,defaultdict
P=sys.argv[1];N=json.load(open(P+"_names.json"))
def norm(s):return re.sub("[^a-zæøå0-9]","",re.sub(r"\(.*?\)| st\.?$","",s.lower()))
AL={"københavnh":"københavnh","aarhush":"aarhush"};nm=[norm(x[0]) for x in N]
kinds=[("weekday",4),("friday",5),("saturday",6),("sunday",7)];ix={};tr={}
for k,_ in kinds:
    d=defaultdict(set);T=[]
    for l in open(f"{P}_{k}.txt"):
        v=list(map(int,l.split()))
        if v[0]!=2:continue
        j=len(T);T.append(v);prev=v[1]
        for i in range(3,len(v),3):d[v[i+2]//60%1440].add((j,nm[prev]));d[v[i+1]//60%1440].add((j,nm[v[i]]));prev=v[i]
    ix[k]=d;tr[k]=T
cols=[]
for pdf in sys.argv[2:]:
    raw=subprocess.run(["pdftotext","-bbox",pdf,"-"],capture_output=True,text=True).stdout
    for pn,p in enumerate(raw.split("<page ")[1:],1):
        W=[(float(a),float(b),float(c),float(d),html.unescape(t)) for a,b,c,d,t in re.findall(r'<word xMin="([\d.-]+)" yMin="([\d.-]+)" xMax="([\d.-]+)" yMax="([\d.-]+)">(.*?)</word>',p)]
        W.sort(key=lambda w:((w[1]+w[3])/2,w[0]));rows=[]
        for w in W:
            y=(w[1]+w[3])/2
            if rows and abs(y-rows[-1][0])<2.5:rows[-1][1].append(w)
            else:rows.append([y,[w]])
        cur=last=None
        for y,r in rows:
            r.sort()
            if any(w[4]=="Køredage" for w in r):
                lab=[w[0] for w in r if w[4]=="Køredage"];cur=dict(lab=lab,y=y,hn=[],fn={},days=[((w[0]+w[2])/2,w[4]) for w in r if w[4]!="Køredage"],C={},pg=pn,pdf=pdf.split("/")[-1][:6]);cols.append(cur);continue
            if cur is None:
                if last:
                    for L in last["lab"]:
                        nx=min((x for x in last["lab"] if x>L),default=1e9);t=[w for w in r if L-6<=w[0]<nx-6]
                        if not t:continue
                        if re.fullmatch(r"\d{1,2}|[a-z]",t[0][4]) and t[0][0]<L+8:last["cn"][L]=t[0][4];last["fn"][L,t[0][4]]=" ".join(w[4] for w in t[1:])
                        elif L in last["cn"] and t[0][0]>L+8:last["fn"][L,last["cn"][L]]+=" "+" ".join(w[4] for w in t)
                continue
            if y-cur["y"]<14 and not cur["C"] and all(re.fullmatch(r"\d{1,2}",w[4]) for w in r):cur["hn"]+=[((w[0]+w[2])/2,w[4]) for w in r];continue
            tm=[w for w in r if re.fullmatch(r"\d{1,2}\.\d\d",w[4])]
            if any(w[4]=="Tognummer" for w in r):last=cur;last["cn"]={};cur=None;continue
            for w in tm:
                L=max((x for x in cur["lab"] if x<w[0]),default=None)
                if L is None:continue
                nxt=min((x for x in cur["lab"] if x>L),default=1e9);t0=min(x[0] for x in tm if L<x[0]<nxt)
                name=norm(" ".join(x[4] for x in r if L-3<=x[0]<t0 and x[4] not in("a",) and not re.fullmatch(r"\d|[a-z]",x[4])))
                note=any(0<w[0]-x[2]<9 and re.fullmatch(r"\d{1,2}|[a-z]",x[4]) for x in r if x is not w)
                xc=(w[0]+w[2])/2;key=next((k for k in cur["C"] if abs(k-xc)<8),xc);h,mi=w[4].split(".")
                cur["C"].setdefault(key,[]).append((name,int(h)%24*60+int(mi),note))
from datetime import date
DT={"weekday":date(2027,1,7),"friday":date(2027,1,8),"saturday":date(2027,1,2),"sunday":date(2027,1,3)}
def dt(t):
    d,m=map(int,t.split("/"));return date(2026 if m==12 and d>12 else 2027,m,d)
def note(t,day):
    """does a train with this footnote run on the day? None = not readable"""
    t=t.replace(" ,",",");wd=day.isoweekday();res=None;mode="base";rng=None;base=None
    for x in re.findall(r"ikke|samt|\d+/\d+-\d+/\d+|\d+/\d+|[1-7](?:-?[1-7])*|[^\s,]+",t):
        if x in("ikke","samt"):mode=x;rng=None;continue
        if re.fullmatch(r"\d+/\d+-\d+/\d+",x):
            a,b=map(dt,x.split("-"));rng=a<=day<=b;hit=rng
            if mode=="base":base=(base or False);pend=rng;res=res;R.append(["base",rng,None]);continue
            R.append([mode,hit,None]);continue
        if re.fullmatch(r"\d+/\d+",x):R.append([mode,dt(x)==day,"d"]);continue
        if re.fullmatch(r"[1-7](?:-?[1-7])*",x):
            ds=set()
            for a in re.findall(r"[1-7]-[1-7]|[1-7]",x):ds|=set(range(int(a[0]),int(a[-1])+1))
            if R and R[-1][2] is None and R[-1][0] in("base",mode):R[-1][1]=R[-1][1] and wd in ds;R[-1][2]="w"
            else:R.append([mode,wd in ds,"w"])
            continue
        return None
    b=[r for r in R if r[0]=="base"];v=any(r[1] for r in b) if b else True
    if any(r[1] for r in R if r[0]=="ikke"):v=False
    if any(r[1] for r in R if r[0]=="samt"):v=True
    return v
R=[]
def days(s):
    if not s:return set(range(1,8))
    if re.fullmatch(r"[1-7]-[1-7]",s):return set(range(int(s[0]),int(s[2])+1))
    if re.fullmatch(r"[1-7]+",s):return set(map(int,s))
def runs(b,x):
    """{kind: runs?} of a column, None if not readable"""
    q=[t for q,t in b["days"] if abs(q-x)<13];h=[t for q,t in b["hn"] if abs(q-x)<13]
    if len(q)>1 or len(h)>1:return None
    d=days(q[0] if q else "")
    if d is None:return None
    out={}
    for k,w in kinds:
        out[k]=w in d
        if h:
            L=max((l for l in b["lab"] if l<x),default=None);t=b["fn"].get((L,h[0]))
            if t is None:return None
            R.clear();v=note(t,DT[k])
            if v is None:return None
            out[k]=v if not q or "samt" in t and v else out[k] and v
    return out
ALL=[]
for b in cols:
    for x,ev in b["C"].items():
        q=runs(b,x)
        if q:ALL.append((q,{(n,t) for n,t,_ in ev}))
def twin(e,w,own):  # another column with other days that shares most of the times
    e=set(e);return any(q[w] and len(e&s)>=.6*len(e) for q,s in ALL)
known=set(nm);S=defaultdict(Counter);bad=defaultdict(list);un=Counter()
for b in cols:
    for x,ev in b["C"].items():
        d=runs(b,x)
        e=[(n,t) for n,t,no in ev if n in known];un.update(n for n,t,no in ev if n not in known)
        if d is None or len(e)<4 or any(no for *_,no in ev):S["skipped"][1]+=1;continue
        if e[0][1]<300 or e[-1][1]>1320 or e[-1][1]<e[0][1]:S["night, left out"][1]+=1;continue
        for k,w in kinds:
            c=Counter(j for n,t in e for j in {j for j,q in ix[k][t] if q==n});m=max(c.values(),default=0)/len(e);u=sum(any(q==n for j,q in ix[k][t]) for n,t in e)/len(e)
            r="there" if u>=.95 else "mostly" if u>=.7 else "not";exp="runs" if d[k] else "does not run"
            if exp!="runs" and r!="not" and twin(e,k,d):S[k]["does not run, but a twin column does"]+=1;continue
            S[k][exp+": "+r]+=1
            if (exp=="runs")!=(r!="not"):bad[k].append((b["pdf"],b["pg"],exp,round(u,2),e[0],e[-1],len(e)))
for k in S:print(k,dict(S[k]))
print("names unknown",un.most_common(25));f=lambda t:"%02d:%02d"%divmod(t,60)
for k in bad:
    print(k,len(bad[k]))
    for x in bad[k]:print("  ",x[:4],x[4][0],f(x[4][1]),x[5][0],f(x[5][1]),x[6])
